<?php
declare(strict_types=1);

// Servimos gzip con Content-Encoding + Content-Length manuales; evita que el SAPI
// (zlib.output_compression) recomprima la salida y la corrompa.
@ini_set('zlib.output_compression', 'Off');

/* ════════════════════════════════════════════════════════════════════════════
   PROXY DE GAIA CON CACHÉ LRU EN DISCO  (respaldo servidor del simulador)
   ────────────────────────────────────────────────────────────────────────────
   Recibe ra/dec/rad/mag, consulta Gaia (DR4 en ARI, AIP, ESA y GAVO; DR3 en
   CDS: ver GAIA_PROVEEDORES) con failover entre proveedores y cachea la
   respuesta en disco. Sirve para esquivar CORS (p. ej. el archivo ESA)
   y para descargar a los TAP públicos: una vez cacheada una región, se sirve del
   disco sin volver a preguntar.

   Características:
     · Caché LRU en disco con tope de tamaño (1,5 GB). Las respuestas son
       inmutables dentro de una release (cada release de Gaia es un catálogo
       fijo), así que no caducan: el LRU por tamaño acota el disco. La clave
       lleva GAIA_RELEASE: al cambiar de release, lo cacheado con la anterior
       deja de servirse y el LRU lo expulsa (#681).
     · Cuantización de ra/dec/rad/mag → más aciertos de caché (regiones cercanas
       comparten entrada).
     · Compresión gzip en disco; negociación por Accept-Encoding (sirve gzip si el
       cliente lo acepta, si no descomprime).
     · Cabeceras ETag + Cache-Control; responde 304 ante If-None-Match.
     · Timeouts de conexión y de petición separados.
     · Bloqueo de concurrencia (flock) para evitar estampidas y escrituras a medias.
     · Limpieza LRU incremental (no en cada petición; acotada por pasada).
     · Creación automática del directorio de caché.
     · Log de una línea JSON por petición (hit/miss/304/error) con rotación por
       tamaño, la traza de cada intento al TAP (etapa, proveedor, http, ms) y
       endpoint ?stats=1 de solo lectura para leerlo agregado.

   Endpoints:
     GET ?ra=..&dec=..&rad=..&mag=..   → datos Gaia (JSON); 202 {pendiente,
                                         reintentar_en} mientras un campo denso
                                         corre como job asíncrono (ADR 0014, #505)
         [&desde=15]                   → solo el complemento débil, 15 ≤ G ≤ mag
                                         (ADR 0033, #518); otro valor da 400
         [&excl=ra,dec,r]              → solo la franja: fuera del círculo que
                                         sirve el banco del globular (ADR 0041,
                                         #583); entra en la clave
     GET ?stats=1                      → estado de la caché y agregado del log
   ════════════════════════════════════════════════════════════════════════════ */

// ───────────────────────────── CONFIGURACIÓN ─────────────────────────────────
/* BITACORA_GAIA_CACHE la pone el servidor o un test (#743), nunca la petición:
   los tests del régimen escriben .job, .relevo y la cookie de ESA en un temporal. */
define('GAIA_CACHE_DIR', getenv('BITACORA_GAIA_CACHE') ?: __DIR__ . '/cache_gaia');
/* 1,5 GB (#518): con `desde`, las entradas del complemento conviven con las de
   siempre hasta que el cliente (#519) deje de pedir estas y el LRU las expulse. */
const GAIA_CACHE_MAX_BYTES = 1536 * 1024 * 1024;  // objetivo de tamaño de la caché (1,5 GB, best-effort: se aplica en la limpieza incremental)
const GAIA_CACHE_LOWWATER  = 0.90;                // tras evict, bajar hasta el 90% del tope
/* Timeout TOTAL de la petición al TAP. Era 25 s, y en campos hacia el bulbo
   (M6, M7) una consulta legítima tarda ~23 s: se abortaba a un pelo del final,
   se TIRABA el trabajo ya hecho, se probaba el segundo proveedor -que tarda lo
   mismo y responde "Query timed out"- y el usuario recibía un 502. Cortar ahí
   es el peor negocio posible: la respuesta es INMUTABLE y queda cacheada para
   siempre, así que pagar el minuto una vez vale infinitamente más que fallar en
   25 s y volver a empezar. El cliente reintenta una vez, así que con 25 s el
   observador ya esperaba ~56 s para acabar SIN datos. */
const GAIA_REQUEST_TIMEOUT = 55;                  // s: timeout TOTAL de la petición
// shortcut: 40 s heredado de ARI, sin medir ESA en densos; revisar con la traza «esa» del log (ADR 0042, enmienda #692). (#693)
const GAIA_ESA_TIMEOUT     = 40;                  // s: ESA en la sonda; dispersos, mediana 8,75 s el 2026-12-03
const GAIA_ARI_TIMEOUT     = 40;                  // s: ARI en la sonda (#697); M13, mediana 0,87 s el 2026-12-07; densos en frío hasta 28,56 s (docs/validacion/sonda_ari_697.txt)
const GAIA_QUANT_RADEC     = 0.001;               // ° : cuantización del centro (~3,6")
const GAIA_QUANT_RAD       = 0.01;                // ° : cuantización del radio (se redondea ↑)
const GAIA_QUANT_MAG       = 0.5;                 // mag: cuantización del límite (se redondea ↑)
const GAIA_MAX_ROWS        = 40000;              // TOP N de la consulta SEGURA (campos densos)
/* Techo COMPUTACIONAL de la sonda sin ORDER BY. No es un parámetro físico: el
   límite físico es el `mag` que manda el cliente (magConsultaGaia). Referencia
   medida (2026-08): ~199 000 filas sin ORDER BY llegan en ~2 s del TAP de CDS.
   175 000 y no 200 000: ARI no responde con MAXREC ≥ 199 999 y sí en 1-2,5 s con
   175 000 (#679, #691); ARI vuelve a la sonda con DR4 (#697).
   Es el mismo para todos: gaia_truncada lo compara con él. El proxy no es del
   plugin: cambiarlo no pide subir `Version:` de bitacora-registro.php. */
const GAIA_TECHO_FILAS     = 175000;
/* Release que pide el proxy (#681, ADR 0044). La tabla de cada proveedor está
   en GAIA_PROVEEDORES: el ÚNICO sitio con nombres de tabla. CDS (caído desde
   2026-12-02, DR4 sin comprobar, #679) sigue con DR3 y su
   respuesta sale anotada con `release` (gaia_anotar_release). `marca` son la
   5ª y la 6ª columna. 5ª (#623): DR4 la llama astrometric_params, con los mismos códigos
   3/31/95 (M13, `docs/validacion/dr4_681/astrometric_params_m13.txt`); se renombra para que el cliente no
   cambie. 6ª (#898): lo poco redonda que sale la imagen; con la 5ª distingue un nudo de
   nebulosa de una estrella. GAVO (gaia.dr4lite) solo tiene la 5ª y CDS no las pide (ver gaia_consultas). */
const GAIA_RELEASE = 'dr4'; // ADR 0044 (#680) decide migrar; ADR 0042, enmienda #681
/* Una sonda que solo contestó CDS sale en DR3, pero los demás la habrían
   servido en DR4. Se cachea como provisional y, pasado este plazo, se vuelve a
   pedir (#681). Una segura de CDS no se marca. */
const GAIA_PROVISIONAL_TTL = 86400; // s: = GAIA_CLIENT_MAXAGE
/* Ficheros de cache_gaia/ fuera del LRU que caducan solos (#712): la marca de
   relevo solo vale un día (gaia_cadena_lanzar); pasado, la limpieza la borra. */
const GAIA_CACHE_CADUCAN = ['*.relevo' => GAIA_PROVISIONAL_TTL, '*.corte' => 6 * 3600];   // = GAIA_AIP_CORTE y GAIA_ARI_CORTE, que se definen después
const GAIA_DR4     = ['tabla' => 'gaiadr4.gaia_source', 'release' => 'dr4', 'marca' => 'astrometric_params AS astrometric_params_solved,ipd_gof_harmonic_amplitude'];
/* Granularidad del agregado ESPACIAL del velo (ADR 0029): celdas de 1/N grados.
   0,125° (N=8) fijada por el barrido previo — la más gruesa que conserva el
   perfil radial de la niebla (coincide con 0,0625°, con 3,4× menos celdas). */
const GAIA_ESPACIAL_N      = 8;
const GAIA_MAX_RAD         = 4.5;                // ° : radio máximo aceptado (6° de lado + margen)
const GAIA_MAX_MAG         = 20.0;               // mag: límite máximo aceptado (= GAIA_MAG_TOPE en bitacora-gaia-render.js)
const GAIA_CLIENT_MAXAGE   = 86400;              // s: Cache-Control max-age que se anuncia al navegador
const GAIA_LOG_FILE        = GAIA_CACHE_DIR . '/.hits.log';   // log de aciertos (US-1: medir antes de tocar)
/* Campos densos (#505): cuando ni la sonda ni la segura síncronas terminan
   (GAVO corta a ~20 s con «use TAP's async mode», CDS se cuelga hasta los
   55 s), el campo se pide como una cadena de jobs UWS en GAVO (ver
   gaia_cadena_consulta). Medido el 2026-10-24 sobre M7: el histograma del cono
   acabó en 280 s. El cliente vuelve a preguntar cada GAIA_ASYNC_REINTENTAR s, y
   cada pregunta cuesta un GET de la fase a GAVO. */
/* Desde #703 la cadena va primero a ESA (DR4) y, si ESA no puede seguir, se
   rehace entera en GAVO. ESA medido el 2026-12-06: un GROUP BY de nivel
   2 en 7,9 s (docs/validacion/avance_dr4_683.txt). El job anónimo de ESA
   aborta a 60 s; con cuenta, 7200 s (ver GAIA_ESA_LOGIN). Las URL de los jobs
   están en GAIA_PROVEEDORES (`async`). */
const GAIA_ASYNC_REINTENTAR = 15;                 // s: `reintentar_en` del 202; los pasos duran minutos
const GAIA_UWS_TIMEOUT      = 8;                  // s: crear el job, arrancarlo, preguntar su fase y leer su XML (nrows, #773) (se hace con el lock tomado)
const GAIA_ASYNC_TTL        = 7200 + 600;         // s: el executionduration que anuncia GAVO, más margen; pasado, el .job caduca
/* ESA aborta a los 60 s los jobs anónimos (M6 y M7 no terminan el histograma);
   con cuenta registrada el plazo es 7200 s (medido el 2026-12-07,
   docs/validacion/cadena_dr4_703.txt). Sin cuenta, la cadena va directa a GAVO.
   El .ini (usuario=, clave=) vive fuera de la web: en BITACORA_ESA_INI, junto
   a la raíz web, o en ~/.config/bitacora/ (CLI). La cookie de sesión va a la
   caché, que no se sirve por HTTP. */
const GAIA_ESA_LOGIN        = 'https://gea.esac.esa.int/tap-server/login';
const GAIA_ESA_SESION       = GAIA_CACHE_DIR . '/.esa_sesion';
const GAIA_ESA_SESION_TTL   = 900;                // s: se renueva antes de que caduque la de ESA, que dura entre 30 y 60 min (medido el 2026-12-10, dos repeticiones: simulador_ocular/docs/validacion/sesion_esa_711.txt); 900 s = 50 % de la cota baja, bajo el tope del 80 % (1440 s) (#711)
const GAIA_ESA_ASYNC_TTL    = 600;                // s: un paso de ESA sin acabar pasado esto cae al relevo GAVO (ADR 0014, enmienda #703): el histograma de M7 tardó 3277 s en ESA y la cadena entera 480-862 s en GAVO
/* AIP (#726): primer proveedor de la cadena, DR4 sin cuenta. Su TAP no sirve
   JSON (400): el resultado se pide en CSV y se pasa al JSON del TAP al bajarlo.
   La duración del job la fija la cola (`QUEUE`): 30s por defecto, 5m = 300 s,
   2h = 7200 s; EXECUTIONDURATION no la cambia (medido el 2026-12-11). Bajar el
   resultado tardó ~55 s incluso con 25 KB (#710) y 60 s el 2026-12-11. */
const GAIA_AIP_COLA         = '5m';               // M7 ejecuta en 7-10 s (#710); 300 s dejan margen sin pedir la cola de 2 h
const GAIA_AIP_ASYNC_TTL    = 200;                // s: plazo de un paso en AIP = 600 s del objetivo de #726 entre los 3 pasos; pasado, la cadena DR4 ya llega tarde y cae al relevo
const GAIA_AIP_DESCARGA     = 120;                // s: plazo de curl al bajar el resultado; el de GAVO (55 s) cortaría la descarga típica
const GAIA_AIP_CORTE        = 6 * 3600;           // s: corte general tras un paso de AIP caducado sin resultado; decisión del dueño (#726, 2026-12-12)
const GAIA_ARI_CORTE        = 6 * 3600;           // s: ARI fuera de la sonda tras agotar GAIA_ARI_TIMEOUT (#870, ADR 0042)
/* Lo que se sabe de cada proveedor TAP de Gaia, en un solo sitio (#744).
   El ORDEN es el de la sonda (ARI, ESA, GAVO, CDS; ADR 0042); la segura y la
   cadena lo filtran sin reordenar (GAVO, CDS; ESA, GAVO: ADR 0014). Claves:
     host          patrón del host de sus URL (gaia_proveedor); ESA y ARI exactos
     sync, params  endpoint TAP síncrono y su query (%s: MAXREC, ADQL)
     tabla, release, marca   ver GAIA_RELEASE
     timeout       plazo de curl en la sonda y la segura (s)
     segura        entra en la segura (ESA y ARI no: ORDER BY sin medir, ADR 0042)
     filas_objeto  puede servir filas objeto: se pasan a posicionales
     plazo_denso   su 500 «timed out» dice «campo denso» y corta el failover
     tras_plazo    sigue en la cola tras ese corte
     async, async_ttl  endpoint UWS de la cadena y caducidad de un paso
     formato, cola, descarga  FORMAT y QUEUE del job, plazo de curl al bajar
                   el resultado (por defecto json, sin cola, GAIA_REQUEST_TIMEOUT)
     cuenta        la cadena va con la cookie de la cuenta (GAIA_ESA_SESION)
     relevo        si no puede seguir, la cadena se rehace en los proveedores
                   que vienen detrás (_gaia_cadena_provs con `tras`)
     corte         s: un paso suyo caducado sin resultado (cadena, AIP) o su
                   plazo agotado (sonda, ARI) lo saca de TODOS los conos ese
                   tiempo (marca `<prov>.corte`, gaia_cortado)
   Sin `sync`, el proveedor solo está en la cadena (AIP, #726). */
const GAIA_TAP_PARAMS = '?REQUEST=doQuery&LANG=ADQL&FORMAT=json%s&QUERY=%s';
const GAIA_PROVEEDORES = [
    'aip'  => [...GAIA_DR4,   // #726: misma tabla y marca que ESA, 39 475 filas exactas en M7 (#710)
        'host' => '/^gaia\.aip\.de\z/',
        'async' => 'https://gaia.aip.de/tap/async', 'async_ttl' => GAIA_AIP_ASYNC_TTL,
        'formato' => 'csv', 'cola' => GAIA_AIP_COLA, 'descarga' => GAIA_AIP_DESCARGA, 'relevo' => true,
        'corte' => GAIA_AIP_CORTE,
    ],
    'ari'  => [...GAIA_DR4,   // #697: misma tabla que ESA; la marca, con el nombre de DR4 (con el de DR3, 400 en #691)
        'host' => '/^gaia\.ari\.uni-heidelberg\.de\z/',   // antes que GAVO: los dos son uni-heidelberg.de
        'sync' => 'https://gaia.ari.uni-heidelberg.de/tap/sync', 'params' => GAIA_TAP_PARAMS,
        'timeout' => GAIA_ARI_TIMEOUT, 'segura' => false, 'filas_objeto' => true, 'corte' => GAIA_ARI_CORTE,
    ],
    'esa'  => [...GAIA_DR4,
        'host' => '/^gea\.esac\.esa\.int\z/',
        'sync' => 'https://gea.esac.esa.int/tap-server/tap/sync', 'params' => GAIA_TAP_PARAMS,
        'timeout' => GAIA_ESA_TIMEOUT, 'segura' => false, 'filas_objeto' => true, 'tras_plazo' => true,
        'async' => 'https://gea.esac.esa.int/tap-server/tap/async', 'async_ttl' => GAIA_ESA_ASYNC_TTL,
        'cuenta' => true, 'relevo' => true,
    ],
    'gavo' => [
        'tabla' => 'gaia.dr4lite', 'release' => 'dr4', 'marca' => null,   // #870, #898: dr4lite tiene astrometric_params, pero ninguna ipd_*
        // El job UWS se crea en dc.zah.uni-heidelberg.de pero vive en dc.g-vo.org.
        'host' => '/uni-heidelberg\.de|g-vo\.org/',
        'sync' => 'https://dc.zah.uni-heidelberg.de/tap/sync', 'params' => GAIA_TAP_PARAMS,
        'timeout' => GAIA_REQUEST_TIMEOUT, 'segura' => true, 'plazo_denso' => true,
        'async' => 'https://dc.zah.uni-heidelberg.de/tap/async', 'async_ttl' => GAIA_ASYNC_TTL,
    ],
    'cds'  => [
        'tabla' => '"I/355/gaiadr3"', 'release' => 'dr3', 'marca' => null,
        'host' => '/cds\.unistra\.fr/',
        'sync' => 'https://tapvizier.cds.unistra.fr/TAPVizieR/tap/sync', 'params' => '?request=doQuery&lang=adql&format=json%s&query=%s',
        'timeout' => GAIA_REQUEST_TIMEOUT, 'segura' => true,
    ],
];
/* Pista de densidad (#517, ADR 0033 punto 2): el proxy suma el histograma de
   profundidad de las celdas del Avance que tocan el cono, cada una ponderada
   por la fracción de su área que cae dentro, y, si la previsión pasa del
   umbral, va directo a la cadena asíncrona sin gastar ~41-150 s en una sonda
   y una segura que en los densos fallan 33 de cada 34 veces. Medido con el
   Avance (G < 15, 18 conos de ≥ 2000 filas): la ponderada da ×0,86-1,04 de
   las filas reales del cono (las celdas enteras daban ×1,3-18,7). El umbral
   es el techo entre 1,1. Es solo una pista: si se equivoca, la salvaguarda de
   la cadena (gaia_cadena_avance) hace que cueste tiempo, nunca estrellas. */
const GAIA_AVANCE_DIR       = __DIR__ . '/avance';
const GAIA_AVANCE_NIVEL     = 6;
const GAIA_AVANCE_CABECERA  = 188;               // B: lo único que el proxy lee de cada celda
const GAIA_AVANCE_TRAMOS    = 42;                // tramos de 0,5 mag, G 0-21
const GAIA_PISTA_UMBRAL     = 159090;            // filas previstas: GAIA_TECHO_FILAS / 1,1
const GAIA_PISTA_PUNTOS     = 4000;              // muestras del cono para las fracciones (error ~2 %)
const GAIA_AVANCE_PASO_MIL  = 500;               // milésimas de mag por tramo
const GAIA_CIELO_DEG2       = 41253.0;           // área de la esfera en grados²
/* Complemento débil (#518, ADR 0033 punto 3): la frontera del Avance (G < 15).
   Es el único `desde` que se admite; la consulta pide entonces G ≥ 15, la
   negación exacta del filtro del Avance (gen_avance_gaia.py, ESA DR4 desde #683:
   la release de GAIA_RELEASE; el cliente no junta releases distintas). */
const GAIA_DESDE            = 15.0;

// ───────────────────────── FUNCIONES PURAS (testables) ───────────────────────

/**
 * Valida el parámetro `desde` tal como llega de $_GET: null si no viene (el
 * contrato de hoy), GAIA_DESDE si es exactamente «15», y false en cualquier
 * otro caso (400). `mixed` porque `desde[]=15` llega como array. Pura.
 */
function gaia_desde(mixed $v): float|false|null {
    if ($v === null) {
        return null;
    }
    return $v === '15' ? GAIA_DESDE : false;
}

/** Condición ADQL de la frontera sobre la columna G, con el AND detrás, o
    vacía sin `desde`: así la consulta sin `desde` es byte a byte la de hoy. */
function gaia_filtro_desde(string $col, ?float $desde): string {
    return $desde === null ? '' : $col . '>=' . $desde . ' AND ';
}

/**
 * Valida el parámetro `excl` (#583, ADR 0041): «ra,dec,r» del círculo que ya
 * sirve el banco del globular. null si no viene, false si no vale (400), o
 * [ra, dec, r] con el centro al 0,001° y el radio redondeado HACIA ABAJO a
 * 0,01°: excluir de menos solo repite filas que el cliente recorta; excluir de
 * más abriría un hueco entre la franja y el banco. Pura.
 */
function gaia_excl(mixed $v): array|false|null {
    if ($v === null) {
        return null;
    }
    if (!is_string($v)) {
        return false;
    }
    $p = explode(',', $v);
    if (count($p) !== 3) {
        return false;
    }
    foreach ($p as $x) {
        if (!is_numeric($x)) {
            return false;
        }
    }
    [$ra, $dec, $r] = array_map('floatval', $p);
    $r = round(floor($r / GAIA_QUANT_RAD + 1e-9) * GAIA_QUANT_RAD, 2);
    if ($ra < 0 || $ra > 360 || $dec < -90 || $dec > 90 || $r <= 0 || $r > GAIA_MAX_RAD) {
        return false;
    }
    $q = static fn(float $x): float => round(round($x / GAIA_QUANT_RADEC) * GAIA_QUANT_RADEC, 3);
    return [$q($ra), $q($dec), $r];
}

/** Condición ADQL que deja fuera el círculo de `excl`, con el AND delante, o
    vacía sin él: la consulta sin `excl` es byte a byte la de hoy. */
function gaia_filtro_excl(string $ra_col, string $dec_col, ?array $excl): string {
    return $excl === null ? '' : ' AND 0=CONTAINS(POINT(\'ICRS\',' . $ra_col . ',' . $dec_col . '),'
        . ' CIRCLE(\'ICRS\',' . $excl[0] . ',' . $excl[1] . ',' . $excl[2] . '))';
}

/** ¿El cono cabe entero en el círculo excluido? Entonces la franja está vacía
    y no se pregunta al TAP. Pura. */
function gaia_franja_vacia(float $ra, float $dec, float $rad, ?array $excl): bool {
    if ($excl === null) {
        return false;
    }
    $c = sin(deg2rad($dec)) * sin(deg2rad($excl[1]))
        + cos(deg2rad($dec)) * cos(deg2rad($excl[1])) * cos(deg2rad($ra - $excl[0]));
    return rad2deg(acos(max(-1.0, min(1.0, $c)))) + $rad <= $excl[2];
}

/**
 * Cuantiza los parámetros para agrupar consultas cercanas en la misma entrada de
 * caché. El CENTRO se redondea (desplazamiento ≤ medio cuanto, despreciable frente
 * al radio). El RADIO y la MAGNITUD se redondean HACIA ARRIBA, para que la región
 * cacheada sea siempre un SUPERCONJUNTO de la pedida (el cliente recorta de más).
 * Devuelve [ra, dec, rad, mag] cuantizados.
 */
function gaia_cuantizar(float $ra, float $dec, float $rad, float $mag): array {
    $q_centro = static fn(float $x): float => round($x / GAIA_QUANT_RADEC) * GAIA_QUANT_RADEC;
    // El epsilon evita que un valor ya múltiplo del cuanto (p. ej. 0.36) salte al
    // siguiente por el error de coma flotante de ceil() → mantiene la idempotencia.
    $q_arriba = static fn(float $x, float $q): float => ceil($x / $q - 1e-9) * $q;
    return [
        round($q_centro($ra), 3),
        round($q_centro($dec), 3),
        round($q_arriba($rad, GAIA_QUANT_RAD), 2),
        round($q_arriba($mag, GAIA_QUANT_MAG), 2),
    ];
}

/* La política de caché LRU (qué se evicta y cuándo se limpia) es la misma que la
   del proxy del DSS y vive en el módulo compartido. */
require_once __DIR__ . '/bitacora-cache-lru.php';

/** Clave de caché determinista a partir de los parámetros ya cuantizados. Con
    `desde` es otra entrada (y otro ETag, que es la clave); sin él, la de hoy.
    Lleva GAIA_RELEASE (#681): una región cacheada con otra release no se sirve.
    `_ipd` (#898): ni una guardada sin la 6ª columna. */
function gaia_clave(float $ra, float $dec, float $rad, float $mag, ?float $desde = null, ?array $excl = null): string {
    return sha1(sprintf('%.3f_%.3f_%.2f_%.2f', $ra, $dec, $rad, $mag)
        . ($desde === null ? '' : sprintf('_d%.2f', $desde))
        . ($excl === null ? '' : sprintf('_x%.3f_%.3f_%.2f', $excl[0], $excl[1], $excl[2]))
        . '_r' . GAIA_RELEASE . '_ipd');
}

/** Release que anota una respuesta («dr3», «dr4»), o null. Solo mira el
    principio: gaia_anotar_release la pone delante. Pura. */
function gaia_release_de(string $json): ?string {
    return preg_match('/^\{"release":"(dr\d)"/', substr($json, 0, 24), $m) ? $m[1] : null;
}

/** Ruta de la marca de una entrada provisional (gaia_es_provisional). */
function gaia_ruta_provisional(string $clave): string {
    return GAIA_CACHE_DIR . '/' . $clave . '.provisional';
}

/** ¿Toca volver a pedir una entrada provisional de esta edad? Pura. */
function gaia_provisional_caducada(int $edad): bool {
    return $edad >= GAIA_PROVISIONAL_TTL;
}

/** Entrada de respaldo (gaia_es_provisional): pasado el plazo se borran la
    entrada y su marca, y la petición vuelve a pedirla. Solo acepta una clave
    de gaia_clave (sha1, 40 hex): nunca una ruta armada con la petición. */
function gaia_purgar_provisional(string $clave): void {
    if (preg_match('/^[0-9a-f]{40}$/', $clave) !== 1) {
        return;
    }
    $marca = gaia_ruta_provisional($clave);
    if (is_file($marca) && gaia_provisional_caducada(time() - (int) @filemtime($marca))) {
        @unlink(GAIA_CACHE_DIR . '/' . $clave . '.json.gz');
        @unlink($marca);
    }
}

/** Ruta del fichero de caché (gzip) de una clave. */
function gaia_ruta(string $clave): string {
    return GAIA_CACHE_DIR . '/' . $clave . '.json.gz';
}

/**
 * Pareja de consultas ADQL [CDS, GAVO] para una región. Dos modos con el MISMO
 * WHERE (mismo conjunto físico, acotado por el `mag` del cliente):
 *   · sonda  ($segura=false): sin ORDER BY —el coste medido del TAP es la
 *     ordenación— y TOP en el techo computacional. Si la respuesta no lo toca,
 *     es el conjunto COMPLETO y no hay truncamiento.
 *   · segura ($segura=true): la histórica ORDER BY + TOP 40000. Si hay que
 *     truncar, que caiga lo más débil.
 * Con `$desde` (#518) las dos piden solo el complemento débil, G ≥ desde: el
 * TOP 40000 de la segura se aplica entonces al complemento (ADR 0033 punto 4).
 */
function gaia_consultas(float $ra, float $dec, float $rad, float $mag, bool $segura, ?float $desde = null, ?array $excl = null): array {
    $top   = $segura ? GAIA_MAX_ROWS : GAIA_TECHO_FILAS;
    $orden = $segura ? ' ORDER BY ' : '';
    /* 5ª columna (#623), solo en ARI y ESA: la marca de astrometría
       (astrometric_params_solved: 3 = 2p, 31 = 5p, 95 = 6p). 6ª (#898): la
       asimetría de la imagen, sin redondear, que el corte está en 0,1. A GAVO no se le pide
       ninguna: con DR4 el cliente dibuja todas las filas (ADR 0066), y la 5ª sin la 6ª no
       dice si es un nudo.
       CDS no la pide: en VizieR se llama `Solved` por ASU, pero en su TAP no
       se pudo comprobar (apagado por el incidente del CDS de 2026-11), y una
       columna desconocida tumbaría el respaldo entero. Sus filas llegan sin
       marca y el cliente no les aplica el criterio. */
    $cds = 'SELECT TOP ' . $top . ' RA_ICRS, DE_ICRS, Gmag, "BP-RP" FROM ' . GAIA_PROVEEDORES['cds']['tabla']
        . ' WHERE ' . gaia_filtro_desde('Gmag', $desde) . 'Gmag<=' . $mag . ' AND 1=CONTAINS(POINT(\'ICRS\',RA_ICRS,DE_ICRS),'
        . ' CIRCLE(\'ICRS\',' . $ra . ',' . $dec . ',' . $rad . '))' . gaia_filtro_excl('RA_ICRS', 'DE_ICRS', $excl) . ($orden ? $orden . 'Gmag' : '');
    // GAVO y ESA/ARI (#692, #697): misma consulta, cambian la tabla y la marca.
    $gaia = static fn(string $p): string => 'SELECT TOP ' . $top . ' ra,dec,phot_g_mean_mag,phot_bp_mean_mag-phot_rp_mean_mag AS bprp'
        . gaia_columna_marca($p) . ' FROM ' . GAIA_PROVEEDORES[$p]['tabla'] . ' WHERE ' . gaia_filtro_desde('phot_g_mean_mag', $desde) . 'phot_g_mean_mag<=' . $mag
        . ' AND 1=CONTAINS(POINT(\'ICRS\',ra,dec),'
        . ' CIRCLE(\'ICRS\',' . $ra . ',' . $dec . ',' . $rad . '))' . gaia_filtro_excl('ra', 'dec', $excl) . ($orden ? $orden . 'phot_g_mean_mag' : '');
    // Por proveedor: CDS (VizieR) con sus columnas, los demás con las de Gaia.
    $q = ['cds' => $cds];
    foreach (GAIA_PROVEEDORES as $p => $_) {
        $q[$p] ??= $gaia($p);
    }
    return $q;
}

/** Las columnas de `marca` al final del SELECT, con su coma; '' si
    al proveedor no se le piden (GAVO, CDS). Pura. */
function gaia_columna_marca(string $prov): string {
    $marca = GAIA_PROVEEDORES[$prov]['marca'];
    return $marca === null ? '' : ',' . $marca;
}

/** URL del TAP síncrono de `$prov` para la consulta `$adql`; `$maxrec` es
    '' o '&MAXREC=n'. Pura. */
function gaia_url_sync(string $prov, string $adql, string $maxrec = ''): string {
    $p = GAIA_PROVEEDORES[$prov];
    return $p['sync'] . sprintf($p['params'], $maxrec, rawurlencode($adql));
}

/* Sonda: ARI delante, ~9 veces más rápido que ESA en los dispersos (#697, ADR
   0042); luego ESA y GAVO, también con DR4 (#870), y CDS, con DR3. GAVO antes que CDS (#429): CDS se cuelga de forma errática
   hasta el timeout de 55 s (4 de 6 campos el 2026-10-11) y GAVO responde en
   ≤3,4 s. Un 429 de ESA («cola llena») falla al momento y cae a GAVO. La
   segura no lleva ESA (#505, ADR 0042): GAVO y CDS.
   Las consultas devuelven ra, dec, G, BP-RP en el mismo orden; ARI y ESA
   añaden la marca de astrometría como 5ª (#623) y la asimetría como 6ª (#898). El orden es el de
   GAIA_PROVEEDORES; devuelve las URL por nombre de proveedor. */
function gaia_proveedores_en_orden(float $ra, float $dec, float $rad, float $mag, bool $segura, ?float $desde = null, ?array $excl = null): array {
    $q = gaia_consultas($ra, $dec, $rad, $mag, $segura, $desde, $excl);
    // MAXREC en la sonda: si el servidor recorta por su cuenta, que recorte
    // exactamente en el techo y el recorte sea detectable (filas == techo).
    $maxrec = $segura ? '' : '&MAXREC=' . GAIA_TECHO_FILAS;
    $urls = [];
    foreach (GAIA_PROVEEDORES as $p => $d) {
        if (isset($d['sync']) && (!$segura || $d['segura'])) {
            $urls[$p] = gaia_url_sync($p, $q[$p], $maxrec);
        }
    }
    return $urls;
}

/** URLs que siguen tras el 500 de plazo síncrono de GAVO: solo ESA. CDS
    tampoco termina (#505). Desde #681 ESA (y desde #697 ARI) va antes que
    GAVO, así que en la sonda ya se probó y no queda nadie (ADR 0042). Pura. */
function gaia_tras_plazo(array $restantes): array {
    return array_values(array_filter($restantes, static fn(string $u): bool => !empty(GAIA_PROVEEDORES[gaia_proveedor($u)]['tras_plazo'])));
}

/** Plazo de curl por proveedor. ESA y ARI llevan uno propio y más corto
    (ADR 0042). Pura. */
function gaia_timeout(string $proveedor): int {
    return GAIA_PROVEEDORES[$proveedor]['timeout'] ?? GAIA_REQUEST_TIMEOUT;
}

/**
 * El cliente y gaia_corte leen filas posicionales [ra, dec, G, bprp,
 * astrometric_params_solved, ipd_gof_harmonic_amplitude]. ESA ya las da así y pasan tal cual; filas objeto
 * ({"ra": …}, como sirve ARI) se ordenan por `metadata[].name` (una clave
 * ausente es null). Devuelve null si no es una respuesta TAP válida. Pura.
 */
function gaia_filas_posicionales(string $json): ?string {
    $j = json_decode($json, true);
    if (!is_array($j) || !isset($j['data'], $j['metadata']) || !is_array($j['data']) || !is_array($j['metadata'])) {
        return null;
    }
    $cols = array_column($j['metadata'], 'name');
    $j['data'] = array_map(static fn($f) => is_array($f) && array_is_list($f) ? $f : array_map(static fn($c) => $f[$c] ?? null, $cols), $j['data']);
    return json_encode($j);
}

/**
 * Momentos de la BANDA TRUNCADA (corte, mag] de un campo denso: número de
 * fuentes, flujo G total (en unidades de una estrella G=0) y segundo momento
 * (para SBF). Sin ORDER BY: agrega el servidor, no viaja una fila por estrella.
 */
function gaia_fondo_consultas(float $ra, float $dec, float $rad, float $mag, float $corte, ?array $excl = null): array {
    $cds = 'SELECT COUNT(*) AS n, SUM(POWER(10,-0.4*Gmag)) AS flujo, SUM(POWER(10,-0.8*Gmag)) AS m2'
        . ' FROM ' . GAIA_PROVEEDORES['cds']['tabla'] . ' WHERE Gmag>' . $corte . ' AND Gmag<=' . $mag
        . ' AND 1=CONTAINS(POINT(\'ICRS\',RA_ICRS,DE_ICRS), CIRCLE(\'ICRS\',' . $ra . ',' . $dec . ',' . $rad . '))'
        . gaia_filtro_excl('RA_ICRS', 'DE_ICRS', $excl);
    $gavo = 'SELECT COUNT(*) AS n, SUM(POWER(10,-0.4*phot_g_mean_mag)) AS flujo, SUM(POWER(10,-0.8*phot_g_mean_mag)) AS m2'
        . ' FROM ' . GAIA_PROVEEDORES['gavo']['tabla'] . ' WHERE phot_g_mean_mag>' . $corte . ' AND phot_g_mean_mag<=' . $mag
        . ' AND 1=CONTAINS(POINT(\'ICRS\',ra,dec), CIRCLE(\'ICRS\',' . $ra . ',' . $dec . ',' . $rad . '))'
        . gaia_filtro_excl('ra', 'dec', $excl);
    return ['cds' => $cds, 'gavo' => $gavo];
}

/** URLs de proveedores del agregado (failover), en orden de preferencia. GAVO
    primero (#505): los pide la petición que recoge el job con el lock tomado, y
    en GAVO cuestan ~0,7 s; un CDS colgado costaría 55 s. */
function gaia_fondo_urls(float $ra, float $dec, float $rad, float $mag, float $corte, ?array $excl = null): array {
    ['cds' => $cds, 'gavo' => $gavo] = gaia_fondo_consultas($ra, $dec, $rad, $mag, $corte, $excl);
    return [
        'gavo' => gaia_url_sync('gavo', $gavo),
        'cds'  => gaia_url_sync('cds', $cds),
    ];
}

/** Gmag de la estrella más débil servida (máximo de la columna 2), o null. */
function gaia_corte(string $json): ?float {
    $j = json_decode($json, true);
    if (!is_array($j) || empty($j['data']) || !is_array($j['data'])) {
        return null;
    }
    $max = null;
    foreach ($j['data'] as $f) {
        if (isset($f[2]) && ($max === null || $f[2] > $max)) {
            $max = $f[2];
        }
    }
    return $max;
}

/**
 * Inyecta los momentos de la banda truncada como clave `fondo` hermana de
 * `data` (el cliente actual solo lee `data`: no se rompe). Pura. Devuelve la
 * respuesta INTACTA si no hay banda (corte ≥ mag) o los momentos no valen:
 * servir sin fondo es la degradación correcta, nunca bloquea los datos.
 */
function gaia_mezclar_fondo(string $json, ?array $fila, float $corte, float $rad, float $mag): string {
    if ($corte >= $mag || !is_array($fila) || !isset($fila[1]) || !($fila[1] > 0)) {
        return $json;
    }
    $j = json_decode($json, true);
    if (!is_array($j)) {
        return $json;
    }
    $j['fondo'] = [
        'corte' => $corte, 'n' => (int) $fila[0],
        'flujo' => (float) $fila[1], 'm2' => (float) ($fila[2] ?? 0), 'rad' => $rad,
    ];
    return json_encode($j);
}

/* ═══════════ Velo espacial por celdas (ADR 0029) ═══════════
   El velo de campo denso (ADR 0014) es uniforme porque el fondo escalar no
   lleva estructura. Aquí se piden los MISMOS momentos (n, Σf, Σf²) agrupados
   por celda de la rejilla RA×Dec (1/N grados), sin ORDER BY: agrega el servidor
   por celda, no viaja una fila por estrella. El cliente mapea cada celda a
   flujo/arcsec² local y el velo deja de ser uniforme (bifurcación velo↔niebla). */

/**
 * Pareja de consultas ADQL [CDS, GAVO] del agregado espacial de la banda
 * truncada (corte, mag], agrupado por celda. Mismo WHERE que el fondo escalar:
 * el conjunto físico es idéntico, solo cambia el agrupamiento (Σ celdas ==
 * fondo.flujo, listón L1 del prerregistro).
 */
function gaia_espacial_consultas(float $ra, float $dec, float $rad, float $mag, float $corte, int $N, ?array $excl = null): array {
    $cds = 'SELECT FLOOR(RA_ICRS*' . $N . ') AS rx, FLOOR(DE_ICRS*' . $N . ') AS dy,'
        . ' COUNT(*) AS n, SUM(POWER(10,-0.4*Gmag)) AS flujo, SUM(POWER(10,-0.8*Gmag)) AS m2'
        . ' FROM ' . GAIA_PROVEEDORES['cds']['tabla'] . ' WHERE Gmag>' . $corte . ' AND Gmag<=' . $mag
        . ' AND 1=CONTAINS(POINT(\'ICRS\',RA_ICRS,DE_ICRS), CIRCLE(\'ICRS\',' . $ra . ',' . $dec . ',' . $rad . '))'
        . gaia_filtro_excl('RA_ICRS', 'DE_ICRS', $excl) . ' GROUP BY rx, dy';
    $gavo = 'SELECT FLOOR(ra*' . $N . ') AS rx, FLOOR(dec*' . $N . ') AS dy,'
        . ' COUNT(*) AS n, SUM(POWER(10,-0.4*phot_g_mean_mag)) AS flujo, SUM(POWER(10,-0.8*phot_g_mean_mag)) AS m2'
        . ' FROM ' . GAIA_PROVEEDORES['gavo']['tabla'] . ' WHERE phot_g_mean_mag>' . $corte . ' AND phot_g_mean_mag<=' . $mag
        . ' AND 1=CONTAINS(POINT(\'ICRS\',ra,dec), CIRCLE(\'ICRS\',' . $ra . ',' . $dec . ',' . $rad . '))'
        . gaia_filtro_excl('ra', 'dec', $excl) . ' GROUP BY rx, dy';
    return ['cds' => $cds, 'gavo' => $gavo];
}

/** URLs de proveedores del agregado espacial (failover), GAVO primero como el fondo. */
function gaia_espacial_urls(float $ra, float $dec, float $rad, float $mag, float $corte, int $N, ?array $excl = null): array {
    ['cds' => $cds, 'gavo' => $gavo] = gaia_espacial_consultas($ra, $dec, $rad, $mag, $corte, $N, $excl);
    return [
        'gavo' => gaia_url_sync('gavo', $gavo),
        'cds'  => gaia_url_sync('cds', $cds),
    ];
}

/**
 * Inyecta las celdas del agregado espacial bajo `fondo.espacial` (hermana de
 * los momentos escalares). Pura: sin celdas o sin `fondo`, devuelve la
 * respuesta intacta — degradación, no bloqueo (misma regla que el fondo).
 */
function gaia_mezclar_espacial(string $json, ?string $esp_json, int $N): string {
    if ($esp_json === null) {
        return $json;
    }
    $e = json_decode($esp_json, true);
    if (!is_array($e) || empty($e['data']) || !is_array($e['data'])) {
        return $json;
    }
    $j = json_decode($json, true);
    if (!is_array($j) || !isset($j['fondo'])) {
        return $json;
    }
    $celdas = [];
    foreach ($e['data'] as $f) {
        $celdas[] = [(int) $f[0], (int) $f[1], (int) $f[2], (float) $f[3], (float) ($f[4] ?? 0)];
    }
    $j['fondo']['espacial'] = ['N' => $N, 'celdas' => $celdas];
    return json_encode($j);
}

/** Anota en la respuesta de qué release viene (#681, criterio 5): añade
    `"release"` delante, sin decodificar (la sonda puede traer ~14 MB). Lo que
    no es un objeto JSON, o de un proveedor sin tabla, pasa tal cual. Pura. */
function gaia_anotar_release(string $json, string $proveedor): string {
    $rel = GAIA_PROVEEDORES[$proveedor]['release'] ?? null;
    if ($rel === null || !str_starts_with($json, '{')) {
        return $json;
    }
    return '{"release":"' . $rel . '",' . substr($json, 1);
}

/** Proveedor TAP de una URL, por su host (`host` de GAIA_PROVEEDORES, en su
    orden): `ari`, `esa`, `gavo`, `cds` o el host tal cual. Puro. */
function gaia_proveedor(string $url): string {
    $host = (string) parse_url($url, PHP_URL_HOST);
    foreach (GAIA_PROVEEDORES as $p => $d) {
        if (preg_match($d['host'], $host) === 1) {
            return $p;
        }
    }
    return $host;
}

/** ¿Va la cookie de la cuenta en esta petición? Solo en la cadena (crear,
    fase, resultado) de un proveedor con cuenta; su TAP síncrono es anónimo. Pura. */
function gaia_lleva_cookie(string $url): bool {
    $d = GAIA_PROVEEDORES[gaia_proveedor($url)] ?? [];
    return !empty($d['cuenta']) && !str_starts_with($url, $d['sync']);
}

/* ═══════════ Job asíncrono de los campos densos (#505) ═══════════ */

/** Ruta del fichero con la URL del job UWS de una clave. */
function gaia_ruta_job(string $clave): string {
    return GAIA_CACHE_DIR . '/' . $clave . '.job';
}

/** ¿Es el 500 del límite síncrono del TAP («Query timed out… use TAP's async
    mode»)? Entonces el campo es denso y el otro proveedor síncrono tampoco
    termina: se corta el failover y se va al job. Pura. */
function gaia_es_plazo_sync(int $http, string $body): bool {
    return $http >= 500 && stripos($body, 'timed out') !== false;
}

/* La cadena (#505). La segura ordenada no terminó ni en 2 h de job sobre M7
   (2026-10-24), y un agregado del cono entero sí (280 s). Así que nada lleva
   ORDER BY: un histograma por centésima de G da el corte del TOP y los momentos
   del fondo; luego el velo espacial de la banda; al final las filas por debajo
   del corte. Los tres pasos usan la MISMA celda, FLOOR(G·100), en el mismo
   servidor: la partición filas/fondo es exacta. El resultado es el de la
   segura de siempre salvo que el corte cae en un borde de centésima en vez de
   en la estrella 40 000. */
const GAIA_CADENA_PASOS = ['hist' => 1, 'espacial' => 2, 'datos' => 3];

/** Consulta ADQL de un paso de la cadena en `$prov` (AIP, ESA o GAVO: cambian la
    tabla y el nombre de la marca). `$b` = celda de corte, o null
    si el campo cabe entero en el TOP. Con `$desde` (#518) los tres pasos, hist
    incluido, cuentan solo el complemento: el corte sale del complemento. Pura. */
function gaia_cadena_consulta(string $paso, float $ra, float $dec, float $rad, float $mag, ?int $b, ?float $desde = null, ?array $excl = null, string $prov = 'gavo'): string {
    $donde = ' FROM ' . GAIA_PROVEEDORES[$prov]['tabla'] . ' WHERE ' . gaia_filtro_desde('phot_g_mean_mag', $desde) . 'phot_g_mean_mag<=' . $mag
        . ' AND 1=CONTAINS(POINT(\'ICRS\',ra,dec), CIRCLE(\'ICRS\',' . $ra . ',' . $dec . ',' . $rad . '))'
        . gaia_filtro_excl('ra', 'dec', $excl);
    $celda = 'FLOOR(phot_g_mean_mag*100)';
    switch ($paso) {
        case 'hist':
            return 'SELECT ' . $celda . ' AS g100, COUNT(*) AS n, SUM(POWER(10,-0.4*phot_g_mean_mag)) AS flujo,'
                . ' SUM(POWER(10,-0.8*phot_g_mean_mag)) AS m2' . $donde . ' GROUP BY g100';
        case 'espacial':
            $N = GAIA_ESPACIAL_N;
            return 'SELECT FLOOR(ra*' . $N . ') AS rx, FLOOR(dec*' . $N . ') AS dy, COUNT(*) AS n,'
                . ' SUM(POWER(10,-0.4*phot_g_mean_mag)) AS flujo, SUM(POWER(10,-0.8*phot_g_mean_mag)) AS m2'
                . $donde . ' AND ' . $celda . '>=' . $b . ' GROUP BY rx, dy';
        default:
            return 'SELECT TOP ' . gaia_cadena_top($b) . ' ra,dec,phot_g_mean_mag,phot_bp_mean_mag-phot_rp_mean_mag AS bprp' . gaia_columna_marca($prov)
                . $donde . ($b === null ? '' : ' AND ' . $celda . '<' . $b);
    }
}

/** TOP (y MAXREC) del paso de datos: con corte, el de la segura (40 000); sin
    corte, el techo de la sonda, porque un campo que cabe bajo el techo se trae
    entero (salvaguarda de la pista, #517). Pura. */
function gaia_cadena_top(?int $b): int {
    return $b === null ? GAIA_TECHO_FILAS : GAIA_MAX_ROWS;
}

/** Parámetros del POST que crea el job de un paso. MAXREC va explícito porque
    el del servidor queda vacío en el job; FORMAT y QUEUE, los del proveedor. Pura. */
function gaia_job_parametros(string $paso, float $ra, float $dec, float $rad, float $mag, ?int $b, ?float $desde = null, ?array $excl = null, string $prov = 'gavo'): array {
    $d = GAIA_PROVEEDORES[$prov];
    return [
        'REQUEST' => 'doQuery', 'LANG' => 'ADQL', 'FORMAT' => $d['formato'] ?? 'json',
        // Los agregados no se recortan: un espacial de 4,5° a |dec| alto pasa de 10 000 celdas.
        'MAXREC' => $paso === 'datos' ? gaia_cadena_top($b) : GAIA_TECHO_FILAS,
        'QUERY' => gaia_cadena_consulta($paso, $ra, $dec, $rad, $mag, $b, $desde, $excl, $prov),
    ] + (isset($d['cola']) ? ['QUEUE' => $d['cola']] : []);
}

/** CSV de un resultado TAP (cabecera + filas) pasado al JSON del TAP que leen
    gaia_cadena_avance y el cliente: `metadata` con los nombres y `data` con
    filas posicionales. NULL (así lo escribe AIP), vacío o NaN es null, lo
    numérico es número. Devuelve
    null si no es un CSV completo (vacío, sin cabecera, una fila cortada, o
    menos filas que `$nrows`, el recuento del XML del job, #773):
    AIP ha dado 200 con el cuerpo vacío (#710). Pura. */
function gaia_csv_a_tap(string $csv, ?int $nrows = null): ?string {
    $lineas = preg_split('/\r\n|\n|\r/', rtrim($csv, "\r\n"));
    $cab = str_getcsv((string) array_shift($lineas), ',', '"', '');
    // Cada nombre de columna es un identificador ADQL: una página HTML de mantenimiento con 200 no pasa por CSV.
    if (array_filter($cab, static fn($c) => preg_match('/^\w+$/', (string) $c) !== 1) !== []) {
        return null;
    }
    // Un cuerpo cortado justo en un fin de línea solo se ve contando filas (#773).
    if ($nrows !== null && count($lineas) < $nrows) {
        return null;
    }
    $data = [];
    foreach ($lineas as $l) {
        $f = str_getcsv($l, ',', '"', '');
        if (count($f) !== count($cab)) {
            return null;
        }
        $data[] = array_map(static fn($v) => (is_numeric($v) ? $v + 0 : (in_array(strtolower((string) $v), ['', 'null', 'nan'], true) ? null : $v)), $f);
    }
    return json_encode(['metadata' => array_map(static fn($n) => ['name' => $n], $cab), 'data' => $data], JSON_PRESERVE_ZERO_FRACTION);   // 10.0 sigue siendo float, como en el JSON del TAP
}

/** Filas del resultado según el XML del job de AIP (`<uws:parameter id="nrows">`),
    o null si no viene. Pura. */
function gaia_job_nrows(string $xml): ?int {
    return preg_match('#<uws:parameter id="nrows">\s*(\d+)\s*<#', $xml, $m) === 1 ? (int) $m[1] : null;
}

/**
 * Corte del TOP a partir del histograma [[celda, n, flujo, m2], …]: la celda
 * más alta tal que lo de debajo cabe en `$max`. Devuelve ['b', 'n', 'fondo']:
 * `n` filas que traerá el paso de datos y `fondo` = [n, flujo, m2] de las
 * celdas ≥ b. Si todo cabe, b y fondo son null. Pura.
 */
function gaia_cadena_corte(array $hist, int $max): array {
    usort($hist, static fn($x, $y) => $x[0] <=> $y[0]);
    $n = 0;
    foreach ($hist as $i => $f) {
        if ($n + (int) $f[1] > $max) {
            $fondo = [0, 0.0, 0.0];
            foreach (array_slice($hist, $i) as $g) {
                $fondo = [$fondo[0] + (int) $g[1], $fondo[1] + (float) $g[2], $fondo[2] + (float) ($g[3] ?? 0)];
            }
            return ['b' => (int) $f[0], 'n' => $n, 'fondo' => $fondo];
        }
        $n += (int) $f[1];
    }
    return ['b' => null, 'n' => $n, 'fondo' => null];
}

/** [usuario, clave] del .ini de la cuenta de ESA, o null si no hay. */
function gaia_esa_credenciales(?string $ruta): ?array {
    $c = ($ruta !== null && is_readable($ruta)) ? @parse_ini_file($ruta, false, INI_SCANNER_RAW) : false;
    return (is_array($c) && ($c['usuario'] ?? '') !== '' && ($c['clave'] ?? '') !== '') ? [$c['usuario'], trim($c['clave'], '"')] : null;
}

/** Ruta del .ini de ESA, la primera legible de: BITACORA_ESA_INI, junto a la
    raíz web (su directorio padre) y ~/.config/bitacora/ (CLI). */
function gaia_esa_ini(): ?string {
    $raiz = $_SERVER['DOCUMENT_ROOT'] ?? '';
    $home = getenv('HOME') ?: '';
    foreach ([getenv('BITACORA_ESA_INI') ?: '', $raiz !== '' ? dirname($raiz) . '/esa_gaia.ini' : '', $home !== '' ? $home . '/.config/bitacora/esa_gaia.ini' : ''] as $r) {
        // nosemgrep: php.lang.security.injection.tainted-filename.tainted-filename — DOCUMENT_ROOT, HOME y BITACORA_ESA_INI los pone el servidor, no la petición; el nombre del fichero es fijo
        if ($r !== '' && is_readable($r)) {
            return $r;
        }
    }
    return null;
}

/** ¿Hay que esperar antes de volver a entrar en ESA? `$edad` del último login
    fallido, en s: repetirlo en cada petición podría bloquear la cuenta. Pura. */
function gaia_esa_login_en_espera(int $edad): bool {
    return $edad <= GAIA_ESA_SESION_TTL;
}

/** ¿Hay que volver a entrar en ESA? `$edad` de la cookie, en s. Pura. */
function gaia_esa_sesion_caducada(int $edad): bool {
    return $edad > GAIA_ESA_SESION_TTL;
}

/** Sesión de ESA lista en GAIA_ESA_SESION: entra si no la hay o caducó, o
    siempre con `$forzar` (ESA la cortó antes de tiempo: 401/403, #711). */
function gaia_esa_sesion(bool $forzar = false): bool {
    $edad = is_file(GAIA_ESA_SESION) ? time() - (int) filemtime(GAIA_ESA_SESION) : PHP_INT_MAX;
    if (!$forzar && !gaia_esa_sesion_caducada($edad)) {
        return true;
    }
    $fallo = GAIA_ESA_SESION . '.fallo';
    $cred = gaia_esa_credenciales(gaia_esa_ini());
    if ($cred === null || gaia_esa_login_en_espera(is_file($fallo) ? time() - (int) filemtime($fallo) : PHP_INT_MAX)) {
        return false;
    }
    $tmp = GAIA_ESA_SESION . '.tmp' . getmypid();
    $umask = umask(0077);   // la cookie nace 0600
    $t0 = microtime(true);
    $ch = curl_init(GAIA_ESA_LOGIN);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => CACHE_LRU_CONNECT_TIMEOUT,
        CURLOPT_TIMEOUT        => GAIA_UWS_TIMEOUT,
        CURLOPT_USERAGENT      => 'simulador-ocular/1.0',
        CURLOPT_COOKIEJAR      => $tmp,
        CURLOPT_POSTFIELDS     => http_build_query(['username' => $cred[0], 'password' => $cred[1]]),
    ]);
    curl_exec($ch);
    $http = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    unset($ch);   // escribe el COOKIEJAR
    umask($umask);
    cache_lru_traza('async', 'esa', $http, $t0);
    // tmp + rename: dos logins a la vez no se pisan la cookie.
    if ($http !== 200 || !@rename($tmp, GAIA_ESA_SESION)) {
        @unlink($tmp);
        @touch($fallo);
        return false;
    }
    @unlink($fallo);
    return true;
}

/** Mediana de una lista de números (0.0 si está vacía). */
function gaia_mediana(array $v): float {
    sort($v);
    $n = count($v);
    if ($n === 0) {
        return 0.0;
    }
    $m = ($n % 2) ? $v[intdiv($n, 2)] : ($v[intdiv($n, 2) - 1] + $v[intdiv($n, 2)]) / 2;
    return (float) $m;
}

/**
 * Agregado de un log de aciertos ya leído (una línea JSON por petición).
 * Puro. Las líneas ilegibles se IGNORAN: el fichero se rota por tamaño y un
 * corte a mitad de línea no puede tumbar `?stats=1`. El ratio se calcula sobre
 * las peticiones que sirvieron cuerpo (hit+miss): un 304 no es ni acierto ni
 * fallo de la caché de disco, solo del navegador.
 */
function gaia_log_agregado(string $texto): array {
    $estados = ['hit', 'miss', '304', 'error', 'pendiente'];
    $r  = ['peticiones' => 0, 'hit' => 0, 'miss' => 0, '304' => 0, 'error' => 0, 'pendiente' => 0, 'ratio' => null, 'bytes' => 0, 'pista' => 0];
    $ms = [];
    foreach (explode("\n", $texto) as $linea) {
        if ($linea === '') {
            continue;
        }
        $e = json_decode($linea, true);
        /* Lista blanca EXPLÍCITA, no las claves de $r: si se valida contra el
           acumulador, una línea corrupta con estado "bytes" suma en el contador
           de bytes. El log se rota por tamaño, así que la basura no es teórica. */
        if (!is_array($e) || !isset($e['estado']) || !in_array((string) $e['estado'], $estados, true)) {
            continue;
        }
        $estado = (string) $e['estado'];
        $r['peticiones']++;
        $r[$estado]++;
        $r['bytes'] += (int) ($e['bytes'] ?? 0);
        $r['pista'] += (($e['pista'] ?? false) === true) ? 1 : 0;   // #517; las líneas viejas no la llevan
        $etapa = ($estado === 'miss') ? (string) ($e['etapa'] ?? 'desconocida') : $estado;
        $ms[$etapa][] = (float) ($e['ms'] ?? 0);
    }
    $servidas = $r['hit'] + $r['miss'];
    if ($servidas > 0) {
        $r['ratio'] = round($r['hit'] / $servidas, 4);
    }
    $r['ms_mediano'] = [];
    foreach ($ms as $etapa => $v) {
        $r['ms_mediano'][$etapa] = round(gaia_mediana($v), 1);
    }
    return $r;
}

/** ¿La sonda pudo quedar truncada? Tocar el techo = no hay garantía de conjunto completo. */
function gaia_truncada(int $filas): bool {
    return $filas >= GAIA_TECHO_FILAS;
}

/** Nº de filas del JSON del TAP, o null si no es un JSON con `data`. */
function gaia_num_filas(string $json): ?int {
    $j = json_decode($json, true);
    return (is_array($j) && isset($j['data']) && is_array($j['data'])) ? count($j['data']) : null;
}

/**
 * ipix HEALPix NESTED de (ra, dec) en grados (Górski et al. 2005). Port escalar
 * de ang2pix_nest de scripts/gen_avance_gaia.py: misma celda que el Avance.
 */
function gaia_ang2pix_nest(int $nivel, float $ra, float $dec): int {
    $nside = 1 << $nivel;
    $z = sin(deg2rad($dec));
    $za = abs($z);
    $tt = fmod(fmod(fmod($ra, 360.0) + 360.0, 360.0) / 90.0, 4.0);   // 2φ/π en [0, 4)
    if ($za <= 2.0 / 3.0) {
        $t1 = $nside * (0.5 + $tt);
        $t2 = $nside * ($z * 0.75);
        $jp = (int) floor($t1 - $t2);
        $jm = (int) floor($t1 + $t2);
        $ifp = $jp >> $nivel;
        $ifm = $jm >> $nivel;
        $face = ($ifp === $ifm) ? ($ifp & 3) + 4 : (($ifp < $ifm) ? $ifp & 3 : ($ifm & 3) + 8);
        $ix = $jm & ($nside - 1);
        $iy = $nside - 1 - ($jp & ($nside - 1));
    } else {
        $ntt = min((int) floor($tt), 3);
        $tp = $tt - $ntt;
        $tmp = $nside * sqrt(3.0 * (1.0 - $za));
        $jp = min((int) floor($tp * $tmp), $nside - 1);
        $jm = min((int) floor((1.0 - $tp) * $tmp), $nside - 1);
        if ($z >= 0) {
            $face = $ntt; $ix = $nside - $jm - 1; $iy = $nside - $jp - 1;
        } else {
            $face = $ntt + 8; $ix = $jp; $iy = $jm;
        }
    }
    $pix = 0;
    for ($b = 0; $b < $nivel; $b++) {
        $pix |= (($ix >> $b) & 1) << (2 * $b);
        $pix |= (($iy >> $b) & 1) << (2 * $b + 1);
    }
    return $face * $nside * $nside + $pix;
}

/**
 * Fracción de cada celda de `$nivel` que cae dentro del cono: ipix →
 * área(celda ∩ cono) / área(celda). Se reparten ~GAIA_PISTA_PUNTOS puntos en
 * una rejilla uniforme del cono (distancia y rumbo desde el centro, girados
 * como vectores 3D sobre la base local norte/este: sin singularidad en el
 * polo, donde el rumbo esférico colapsaba la RA), se cuentan por celda y se escala para que la suma de
 * áreas sea exactamente la del cono. Una celda que solo roza el cono puede no
 * recibir puntos: su área es despreciable para una previsión. Pura.
 */
function gaia_fracciones_cono(float $ra, float $dec, float $rad, int $nivel = GAIA_AVANCE_NIVEL, ?array $excl = null): array {
    // Con `excl` (#583) un punto dentro del círculo cuenta en el área del cono pero no en su celda.
    $ex = $excl === null ? null : [cos(deg2rad($excl[1])) * cos(deg2rad($excl[0])),
        cos(deg2rad($excl[1])) * sin(deg2rad($excl[0])), sin(deg2rad($excl[1])), cos(deg2rad($excl[2]))];
    [$sa, $ca, $sd, $cd] = [sin(deg2rad($ra)), cos(deg2rad($ra)), sin(deg2rad($dec)), cos(deg2rad($dec))];
    $centro = [$cd * $ca, $cd * $sa, $sd];
    $norte = [-$sd * $ca, -$sd * $sa, $cd];
    $este = [-$sa, $ca, 0.0];
    $paso = sqrt(M_PI * $rad * $rad / GAIA_PISTA_PUNTOS);
    $n = (int) ceil($rad / $paso);
    $cuenta = [];
    $total = 0;
    for ($i = -$n; $i <= $n; $i++) {
        for ($j = -$n; $j <= $n; $j++) {
            $rho = hypot($i * $paso, $j * $paso);
            if ($rho > $rad) {
                continue;
            }
            $p = deg2rad($rho);
            $theta = atan2($i * $paso, $j * $paso);
            [$cp, $sn, $se] = [cos($p), sin($p) * cos($theta), sin($p) * sin($theta)];
            $v = [];
            for ($k = 0; $k < 3; $k++) {
                $v[$k] = $cp * $centro[$k] + $sn * $norte[$k] + $se * $este[$k];
            }
            $total++;
            if ($ex !== null && $v[0] * $ex[0] + $v[1] * $ex[1] + $v[2] * $ex[2] >= $ex[3]) {
                continue;
            }
            $c = gaia_ang2pix_nest($nivel, rad2deg(atan2($v[1], $v[0])), rad2deg(asin(max(-1.0, min(1.0, $v[2])))));
            $cuenta[$c] = ($cuenta[$c] ?? 0) + 1;
        }
    }
    $area_cono = 2 * M_PI * (1 - cos(deg2rad($rad))) * (180 / M_PI) ** 2;
    $escala = $area_cono / (GAIA_CIELO_DEG2 / (12 * 4 ** $nivel)) / $total;
    ksort($cuenta);
    return array_map(static fn(int $k): float => $k * $escala, $cuenta);
}

/**
 * Histograma de profundidad de la cabecera de una celda del Avance (formato en
 * scripts/gen_avance_gaia.py), o null si no es la cabecera íntegra de `$ipix`.
 */
function gaia_avance_hist(string $cab, int $ipix): ?array {
    if (strlen($cab) < GAIA_AVANCE_CABECERA) {
        return null;
    }
    $c = unpack('a4firma/vver/Cnivel/Ccero/Vipix/Vn/vtramos/vpaso', $cab);
    if ($c === false || $c['firma'] !== 'BAVG' || $c['ver'] !== 1 || $c['nivel'] !== GAIA_AVANCE_NIVEL
        || $c['ipix'] !== $ipix || $c['tramos'] !== GAIA_AVANCE_TRAMOS || $c['paso'] !== GAIA_AVANCE_PASO_MIL) {
        return null;
    }
    $h = unpack('V' . GAIA_AVANCE_TRAMOS, $cab, GAIA_AVANCE_CABECERA - 4 * GAIA_AVANCE_TRAMOS);
    return $h === false ? null : array_values($h);
}

/** Filas previstas en [desde, mag]: tramos k de [2·desde, 2·mag). Con `mag` ya
    cuantizada a 0,5 (GAIA_QUANT_MAG) los tramos casan sin interpolar. */
function gaia_pista_tramos(array $hist, float $desde, float $mag): int {
    $hasta = min(count($hist), (int) floor($mag * 2 + 1e-9));
    $suma = 0;
    for ($k = max(0, (int) ceil($desde * 2 - 1e-9)); $k < $hasta; $k++) {
        $suma += (int) $hist[$k];
    }
    return $suma;
}

/** Previsión de filas en [desde, mag]: Σ tramos(celda) × fracción(celda),
    con los histogramas y las fracciones indexados por ipix. Pura. */
function gaia_pista_suma(array $hists, array $fracciones, float $desde, float $mag): int {
    $suma = 0.0;
    foreach ($fracciones as $ipix => $f) {
        $suma += gaia_pista_tramos($hists[$ipix], $desde, $mag) * $f;
    }
    return (int) round($suma);
}

/** ¿La pista manda el campo directo a la cadena asíncrona? Sin previsión, no. */
function gaia_pista_densa(?int $prevision): bool {
    return $prevision !== null && $prevision > GAIA_PISTA_UMBRAL;
}

/** Campos de la pista en la línea del log (AC4). `fallida`: la pista dijo
    «denso» pero la cadena no se pudo lanzar y se siguió el flujo de siempre;
    sin la marca, esa sonda contaría como un fallo de la pista en el AC5.
    `cono`: previsión del cono entero (G ≤ 21), lo que GAVO tiene que recorrer;
    es el dato para recalibrar la pista por coste (#526). */
function gaia_pista_log(?int $prevision, bool $usada, bool $fallida = false, ?int $cono = null): array {
    return ['prevision' => $prevision, 'pista' => $usada] + ($fallida ? ['pista_fallida' => true] : [])
        + ['prevision_cono' => $cono];
}

/** `mag` (cuantizada) y `desde` de la petición en la línea del log (#518, AC6):
    con ellos se mide el ahorro real del complemento. Pura. */
function gaia_log_peticion(float $mag, ?float $desde, ?array $excl = null): array {
    return ['mag' => $mag, 'desde' => $desde] + ($excl === null ? [] : ['excl' => $excl]);
}

// ───────────────────────── EFECTOS (disco / red) ─────────────────────────────

/**
 * Pista de densidad: filas previstas del cono en [desde, mag] según los
 * histogramas de las celdas del Avance, ponderados por la fracción de cada
 * celda dentro del cono (#517). Lee SOLO los 188 B de cabecera
 * de cada celda. null —sin pista, flujo de hoy— si falta el manifiesto, su
 * ruta no es la de una celda, o alguna celda falta o es ilegible: nunca una
 * suma parcial. No lanza: una pista rota no puede ser un 500. En `$cono`
 * deja, con las mismas cabeceras, la previsión del cono entero (G ≤ 21, #526).
 */
function gaia_pista_prevision(float $ra, float $dec, float $rad, float $mag, float $desde = 0.0, string $dir = GAIA_AVANCE_DIR, ?int &$cono = null, ?array $excl = null): ?int {
    $cono = null;
    try {
        $m = json_decode((string) @file_get_contents($dir . '/manifiesto.json'), true);
        $ruta = is_array($m) ? (string) ($m['ruta'] ?? '') : '';
        if (($m['nivel'] ?? null) !== GAIA_AVANCE_NIVEL || !preg_match('#^[a-z0-9_]+/\{ipix\}\.bin$#', $ruta)) {
            return null;
        }
        $fracciones = gaia_fracciones_cono($ra, $dec, $rad, GAIA_AVANCE_NIVEL, $excl);
        $hists = [];
        foreach (array_keys($fracciones) as $ipix) {
            $fh = @fopen($dir . '/' . str_replace('{ipix}', (string) $ipix, $ruta), 'rb');
            if ($fh === false) {
                return null;
            }
            $cab = (string) @fread($fh, GAIA_AVANCE_CABECERA);
            fclose($fh);
            $h = gaia_avance_hist($cab, $ipix);
            if ($h === null) {
                return null;
            }
            $hists[$ipix] = $h;
        }
        $cono = gaia_pista_suma($hists, $fracciones, 0.0, GAIA_AVANCE_TRAMOS / 2);
        return gaia_pista_suma($hists, $fracciones, $desde, $mag);
    } catch (\Throwable) {
        return null;
    }
}

/** Estado del directorio de caché: entradas, bytes y antigüedad. Solo lectura. */
function gaia_cache_estado(string $dir, string $patron): array {
    $n = 0; $bytes = 0; $min = null; $max = null;
    foreach (glob($dir . '/' . $patron) ?: [] as $f) {
        $n++;
        $bytes += (int) @filesize($f);
        $m = @filemtime($f);
        if ($m === false) {
            continue;
        }
        if ($min === null || $m < $min) { $min = $m; }
        if ($max === null || $m > $max) { $max = $m; }
    }
    return ['entradas' => $n, 'bytes' => $bytes, 'mtime_min' => $min, 'mtime_max' => $max];
}

/** Bloque `cache` de ?stats=1: entradas del LRU, ocupación y marcas .relevo
    (#712: el disparador de su limpieza, visible sin entrar al servidor). */
function gaia_stats_cache(string $dir): array {
    $cache = gaia_cache_estado($dir, '*.json.gz');
    $cache['max_bytes'] = GAIA_CACHE_MAX_BYTES;
    $cache['ocupacion'] = round($cache['bytes'] / GAIA_CACHE_MAX_BYTES, 4);
    $cache['relevos'] = gaia_cache_estado($dir, '*.relevo')['entradas'];
    return $cache;
}

/** Cabeceras comunes de una respuesta JSON del proxy (incl. CORS). */
function gaia_json_headers(): void {
    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Origin: *');
}

/**
 * Adquisición por régimen de densidad:
 *   1ª pasada, SONDA (sin ORDER BY): si la respuesta no toca el techo, es el
 *      conjunto completo hasta el `mag` físico — sin truncamiento y sin pagar
 *      la ordenación (que es el coste dominante medido del TAP).
 *   2ª pasada, SEGURA (ORDER BY + TOP 40000), síncrona y GAVO primero: solo si
 *      la sonda tocó techo (campo denso) o falló. Con el servidor sano es la
 *      vía rápida de siempre (~38 s la única densa que terminó en producción).
 *   3º, si la segura tampoco termina, CADENA ASÍNCRONA en ESA, con GAVO de relevo (#505, #703): se lanza
 *      su primer job, se apunta en `<clave>.job` y se devuelve false (el proxy
 *      responde 202). Las peticiones siguientes entran por el .job y la hacen
 *      avanzar paso a paso hasta servir el mismo JSON de siempre.
 * Con `$desde` (#518) todas las vías piden solo el complemento débil.
 * Devuelve el JSON, false si la cadena sigue en marcha, o null si falla.
 */
function gaia_fetch(float $ra, float $dec, float $rad, float $mag, string $ruta_job, ?string &$etapa = null, ?int $prevision = null, ?float $desde = null, ?array $excl = null, ?callable $pedir = null): string|false|null {
    $etapa = 'async';
    $cono = compact('ra', 'dec', 'rad', 'mag', 'desde', 'excl');
    if (is_file($ruta_job)) {
        return gaia_cadena_avanzar($ruta_job, $cono, $pedir);
    }
    /* Pista de densidad (#517): previsión > umbral → directo a la cadena, sin
       sonda ni segura. Si no se puede lanzar, el flujo de siempre: la pista
       solo ahorra tiempo, nunca quita la vía síncrona. */
    if (gaia_pista_densa($prevision)) {
        $lanzada = is_writable(dirname($ruta_job))
            && gaia_cadena_lanzar($ruta_job, $cono, $pedir);
        // Se fusiona: el resto del extra (mag, desde) sigue en la línea del log.
        $GLOBALS['cache_lru_extra'] = gaia_pista_log($prevision, $lanzada, !$lanzada, $GLOBALS['cache_lru_extra']['prevision_cono'] ?? null)
            + ($GLOBALS['cache_lru_extra'] ?? []);
        if ($lanzada) {
            return false;
        }
    }
    $etapa = 'densa';
    $json = gaia_fetch_urls(gaia_proveedores_en_orden($ra, $dec, $rad, $mag, false, $desde, $excl), 'sonda', true, $pedir);
    $denso = $json !== null;   // si la sonda contestó y se llega a la segura, es que tocó techo
    if ($json !== null) {
        $filas = gaia_num_filas($json);
        if ($filas !== null && !gaia_truncada($filas)) {
            $etapa = 'sonda';
            return gaia_marcar_provisional($json, $ruta_job, true);
        }
        unset($json);   // libera el cuerpo de la sonda (~14 MB) antes de la 2ª pasada
    }
    $json = gaia_fetch_urls(gaia_proveedores_en_orden($ra, $dec, $rad, $mag, true, $desde, $excl), 'segura', true, $pedir);
    if ($json !== null) {
        // Con desde, las filas son todas G ≥ 15: el corte (la más débil) también,
        // así que el fondo (corte, mag] no necesita la frontera.
        $json = gaia_completar_densa($json, $ra, $dec, $rad, $mag, $excl, $pedir);
        return gaia_marcar_provisional($json, $ruta_job, !$denso);
    }
    // Sin .job escrito nadie volvería a preguntar por la cadena: no se lanza.
    $etapa = 'async';
    if (!is_writable(dirname($ruta_job))) {
        return null;
    }
    return gaia_cadena_lanzar($ruta_job, $cono, $pedir) ? false : null;
}

/** ¿Es una respuesta de respaldo, que hay que volver a pedir? En DR3 (CDS, #681), siempre.
    En DR4 sin ipd_gof_harmonic_amplitude (GAVO, #898), salvo en un campo denso
    (`$sonda` false): trae hasta GAIA_TECHO_FILAS filas y pedirlo cada día es demasiada carga. Pura. */
function gaia_es_provisional(string $json, bool $sonda): bool {
    return gaia_release_de($json) !== GAIA_RELEASE || ($sonda && !str_contains($json, '"ipd_gof_harmonic_amplitude"'));
}

/** La entrada de una respuesta de respaldo caduca. Devuelve el JSON tal cual. */
function gaia_marcar_provisional(string $json, string $ruta_job, bool $sonda = false): string {
    $prov = substr($ruta_job, 0, -4) . '.provisional';
    if (gaia_es_provisional($json, $sonda)) {
        @touch($prov);
    } else {
        @unlink($prov);
    }
    return $json;
}

/* ═══════════ La Cadena (#505, #703, #766) ═══════════
   UWS en 3 pasos (GAIA_CADENA_PASOS), su `.job`, el relevo AIP → ESA → GAVO y la
   marca `.relevo`. Desde fuera solo se usan las 3 funciones de la interface;
   lo de debajo es interno: las `_gaia_cadena_*` no se llaman desde fuera, y
   gaia_job_decision y gaia_cadena_avance tienen sus tests puros porque ahí
   hay lógica. `$cono` = ['ra', 'dec', 'rad', 'mag', 'desde', 'excl'], ya
   cuantizado; con `desde` (#518) la cadena pide solo el complemento. */

/**
 * Lanza una cadena nueva: AIP, ESA (solo con cuenta) y GAVO, cada uno si el
 * anterior no crea el job (429 «cola llena», 5xx, plazo) (#703, #726). Si el
 * cono cayó al relevo hace menos de un día, directa a GAVO: ni AIP ni ESA
 * terminarán ahora. false si nadie lo crea.
 */
function gaia_cadena_lanzar(string $ruta_job, array $cono, ?callable $pedir = null): bool {
    return _gaia_cadena_crear($ruta_job, ['paso' => 'hist'], $cono, _gaia_cadena_provs($cono), $pedir);
}

/**
 * Una pregunta a la cadena de `$ruta_job`: false si sigue en marcha (también
 * cuando un paso acaba y se lanza el siguiente), null si acabó mal (se borra el
 * .job y la siguiente petición podrá lanzar otra), o el JSON final. El .job de
 * una cadena terminada lo borra cache_lru_flujo DESPUÉS de escribir la entrada.
 */
function gaia_cadena_avanzar(string $ruta_job, array $cono, ?callable $pedir = null): string|false|null {
    $e = _gaia_cadena_estado($ruta_job);
    if ($e === null) {
        // También el .job de una versión anterior (una URL suelta): un 502 y el
        // reintento del cliente lanza la cadena nueva.
        @unlink($ruta_job);
        return null;
    }
    $job = $e['job'];
    $prov = _gaia_cadena_prov($e);
    $cuenta = !empty(GAIA_PROVEEDORES[$prov]['cuenta']);
    // El job es de la cuenta: fase y resultado van con su cookie; sin sesión, relevo.
    $sin_sesion = $cuenta && !gaia_esa_sesion();
    [$http, $fase] = gaia_uws($job . '/phase', null, GAIA_UWS_TIMEOUT, $pedir);
    // En ESA un 401/403 es la sesión de la cuenta perdida: el job no sigue sin ella (relevo, sin esperar el plazo).
    $decision = ($sin_sesion || ($cuenta && ($http === 401 || $http === 403))) ? 'error' : gaia_job_decision($http, $fase);
    /* La caducidad solo cuenta mientras no hay respuesta definitiva: un paso
       COMPLETED se recoge aunque nadie preguntara en horas (GAVO guarda el
       resultado ~48 h). */
    if ($decision !== 'listo' && $decision !== 'error' && _gaia_cadena_caducado($ruta_job, $prov)) {
        $decision = 'error';
    }
    if ($decision === 'arrancar') {
        gaia_uws($job . '/phase', ['PHASE' => 'RUN'], GAIA_UWS_TIMEOUT, $pedir);
        return false;
    }
    if ($decision === 'pendiente') {
        return false;
    }
    $res = null;
    if ($decision === 'listo') {
        $d = GAIA_PROVEEDORES[$prov];
        [$http, $res] = gaia_uws($job . '/results/result', null, $d['descarga'] ?? GAIA_REQUEST_TIMEOUT, $pedir);
        if ($res !== '' && ($d['formato'] ?? 'json') === 'csv') {
            // El recuento del job caza un CSV cortado en un fin de línea (#773); sin XML, sin recuento.
            // Un cuerpo de error (504 con HTML) no pide el XML: no pasaría por CSV de todos modos.
            [$hx, $xml] = ($http >= 200 && $http < 300) ? gaia_uws($job, null, GAIA_UWS_TIMEOUT, $pedir) : [0, ''];
            $res = gaia_csv_a_tap($res, $hx === 200 ? gaia_job_nrows((string) $xml) : null);
        }
        $res = ($res === '') ? null : $res;
        // Tropiezo al descargar (red, 5xx, o 2xx vacío o ilegible, como AIP en #726): se reintenta
        // en la siguiente pregunta, pero no para siempre (GAVO guarda el resultado ~48 h).
        $bajada = gaia_descarga_decision($http, $res, _gaia_cadena_caducado($ruta_job, $prov));
        if ($bajada === 'reintentar') {
            return false;
        }
        if ($bajada === 'fallo') {
            $res = null;
        }
    }
    $a = gaia_cadena_avance($e, $res, $cono['rad'], $cono['mag']);
    if (isset($a['listo'])) {
        return gaia_marcar_provisional($a['listo'], $ruta_job);
    }
    if (isset($a['lanzar']) && _gaia_cadena_crear($ruta_job, $a['estado'], $cono, [$prov], $pedir)) {
        return false;
    }
    /* AIP o ESA no pueden seguir (#703, #726): la cadena se rehace en los de
       detrás desde el histograma (el corte de un proveedor no vale para otro),
       sin error visible. Desde GAVO no hay relevo: 502, como antes de #703. */
    if (!empty(GAIA_PROVEEDORES[$prov]['relevo'])) {
        gaia_uws($job, ['ACTION' => 'DELETE'], GAIA_UWS_TIMEOUT, $pedir);   // no deja el job ocupando la cola
        // Paso caducado sin resultado: el proveedor no entrega hoy, corte general (#726). Un ERROR no corta.
        if (isset(GAIA_PROVEEDORES[$prov]['corte']) && _gaia_cadena_caducado($ruta_job, $prov)) {
            gaia_cortar($prov);
        }
        $sigue = _gaia_cadena_crear($ruta_job, ['paso' => 'hist'], $cono, _gaia_cadena_provs($cono, $prov), $pedir);
        // La marca va DESPUÉS de relanzar, para que ESA conserve su turno detrás de AIP;
        // la siguiente cadena del cono (la completa sin `desde`) ya va directa a GAVO.
        @touch(_gaia_cadena_ruta_relevo($cono));
        if ($sigue) {
            return false;
        }
    }
    @unlink($ruta_job);
    return null;
}

/** Nº de paso (1 a 3) para el cuerpo del 202; 1 si no hay cadena legible. */
function gaia_cadena_paso(string $ruta_job): int {
    return GAIA_CADENA_PASOS[_gaia_cadena_estado($ruta_job)['paso'] ?? 'hist'];
}

/* ── Internos de la Cadena ── */

/**
 * Crea el job del paso de `$e` en el primero de `$provs` que lo acepte, lo
 * arranca y guarda el estado (con la URL del job) en `$ruta_job`, de forma
 * atómica: cada paso renueva el mtime, que es el reloj de la caducidad. La URL
 * es la del `Location` del 303 (en GAVO el job vive en otro host; en ESA, en el
 * mismo). Los dos dejan el job en PENDING al crearlo (GAVO probado el
 * 2026-10-24, ESA el 2026-12-07), así que el RUN va en un segundo POST; si se
 * pierde, la fase PENDING lo reenvía.
 */
function _gaia_cadena_crear(string $ruta_job, array $e, array $cono, array $provs, ?callable $pedir): bool {
    foreach ($provs as $prov) {
        if (!empty(GAIA_PROVEEDORES[$prov]['cuenta']) && !gaia_esa_sesion()) {
            continue;
        }
        $param = gaia_job_parametros($e['paso'], $cono['ra'], $cono['dec'], $cono['rad'], $cono['mag'], $e['b'] ?? null, $cono['desde'], $cono['excl'], $prov);
        [$http, , $job] = gaia_uws(GAIA_PROVEEDORES[$prov]['async'], $param, GAIA_UWS_TIMEOUT, $pedir);
        if ($http === 0) {
            // Sin respuesta en el plazo (AIP pasó de 8 s en 7 de 36 peticiones, #726): una vez más, no con 429 ni 5xx.
            [$http, , $job] = gaia_uws(GAIA_PROVEEDORES[$prov]['async'], $param, GAIA_UWS_TIMEOUT, $pedir);
        }
        if ($http !== 303 || gaia_proveedor($job) !== $prov) {
            continue;
        }
        gaia_uws($job . '/phase', ['PHASE' => 'RUN'], GAIA_UWS_TIMEOUT, $pedir);
        $tmp = $ruta_job . '.tmp' . getmypid();
        return @file_put_contents($tmp, json_encode(['job' => $job] + $e)) !== false && @rename($tmp, $ruta_job);
    }
    return false;
}

/** Proveedores de la cadena del cono, en orden: AIP, ESA (solo con cuenta) y
    GAVO. Con `$tras`, solo los que van detrás de ese (relevo). Si el cono cayó
    al relevo hace menos de un día, solo los que no tienen relevo detrás (GAVO).
    Un proveedor con su marca `.corte` reciente no entra (#726). */
function _gaia_cadena_provs(array $cono, ?string $tras = null): array {
    $cortados = array_values(array_filter(array_keys(GAIA_PROVEEDORES), 'gaia_cortado'));
    return gaia_cadena_orden(gaia_esa_credenciales(gaia_esa_ini()) !== null,
        gaia_marca_reciente(_gaia_cadena_ruta_relevo($cono), GAIA_PROVISIONAL_TTL), $tras, $cortados);
}

/** La regla del orden de _gaia_cadena_provs, sin disco. Pura. */
function gaia_cadena_orden(bool $esa_con_cuenta, bool $relevo_reciente = false, ?string $tras = null, array $cortados = []): array {
    $orden = array_keys(array_filter(GAIA_PROVEEDORES, static fn(array $d): bool => isset($d['async'])));
    $detras = $tras === null ? $orden : array_slice($orden, (int) array_search($tras, $orden, true) + 1);
    return array_values(array_filter($detras, static fn(string $p): bool =>
        (empty(GAIA_PROVEEDORES[$p]['cuenta']) || $esa_con_cuenta) && !($relevo_reciente && !empty(GAIA_PROVEEDORES[$p]['relevo']))
        && !in_array($p, $cortados, true)));
}

/** Qué hacer con la descarga del resultado de un paso terminado. `$res` es el
    cuerpo ya legible (JSON del TAP) o null. Pura.
      ok          bajó y se lee
      reintentar  red, 5xx, o 2xx vacío o ilegible (AIP, #710, #726): se vuelve
                  a pedir en la siguiente pregunta, mientras el paso no caduque
      fallo       404 (resultado destruido) o caducado: el paso falla */
function gaia_descarga_decision(int $http, ?string $res, bool $caducado): string {
    if ($http === 404) {
        return 'fallo';
    }
    if ($http >= 200 && $http < 300 && $res !== null) {
        return 'ok';
    }
    return $caducado ? 'fallo' : 'reintentar';
}

/** Estado guardado en `$ruta_job`, o null si no se puede leer o su job no es
    de la cadena: a un .job vacío, roto o de otro host no se le pregunta. */
function _gaia_cadena_estado(string $ruta_job): ?array {
    $e = json_decode((string) @file_get_contents($ruta_job), true);
    return (is_array($e) && isset($e['paso'], GAIA_CADENA_PASOS[$e['paso']], GAIA_PROVEEDORES[gaia_proveedor((string) ($e['job'] ?? ''))]['async'])) ? $e : null;
}

/** Proveedor de la cadena por el host de su job: `aip`, `esa` o `gavo` (un
    estado sin job, o de antes de #703, es GAVO). Pura. */
function _gaia_cadena_prov(array $e): string {
    $p = gaia_proveedor((string) ($e['job'] ?? ''));
    return isset(GAIA_PROVEEDORES[$p]['async']) ? $p : 'gavo';
}

/** Un paso que sigue sin acabar pasado el plazo de su proveedor caduca: sin
    esto, con GAVO fallando sin parar la clave daría 202 para siempre. En ESA
    el plazo es corto porque detrás queda el relevo (#703). */
function _gaia_cadena_caducado(string $ruta_job, string $prov): bool {
    return time() - (int) @filemtime($ruta_job) > (GAIA_PROVEEDORES[$prov]['async_ttl'] ?? GAIA_ASYNC_TTL);
}

/** Marca de «este cono cayó al relevo»: sin `desde`, para que la valgan la
    cadena del complemento y la completa que el cliente pide después. En la caché, fuera del patrón del LRU; la
    limpieza la borra pasado GAIA_PROVISIONAL_TTL (GAIA_CACHE_CADUCAN). */
function _gaia_cadena_ruta_relevo(array $cono): string {
    return GAIA_CACHE_DIR . '/' . gaia_clave($cono['ra'], $cono['dec'], $cono['rad'], $cono['mag'], null, $cono['excl']) . '.relevo';
}

/**
 * Qué hacer con la respuesta a la fase del job. Pura.
 *   listo     COMPLETED: recoger el resultado.
 *   arrancar  PENDING: el RUN no llegó (GAVO ignora PHASE=RUN al crear); reenviarlo.
 *   pendiente en cola o ejecutándose, o la pregunta falló por red/5xx: el job
 *             puede seguir vivo y se vuelve a preguntar. Borrarlo por un tropiezo
 *             de GAVO relanzaría la consulta entera.
 *   error     404 (destruido: caducado) o fase terminal sin resultado.
 */
function gaia_job_decision(int $http, string $fase): string {
    if ($http === 404) {
        return 'error';
    }
    if ($http < 200 || $http >= 300) {
        return 'pendiente';
    }
    return match (strtoupper(trim($fase))) {
        'COMPLETED' => 'listo',
        'PENDING' => 'arrancar',
        'QUEUED', 'EXECUTING', 'HELD', 'SUSPENDED' => 'pendiente',
        default => 'error',
    };
}

/**
 * Un paso de la cadena terminado: con su resultado (`$res`, null si el job
 * acabó en ERROR) decide el siguiente. Pura. Devuelve uno de
 *   ['lanzar' => paso, 'estado' => …]  siguiente job
 *   ['listo' => json]                   la respuesta final, la de siempre
 *   ['error' => true]                   502
 * Un espacial fallido degrada a velo uniforme, como en la vía síncrona.
 */
function gaia_cadena_avance(array $e, ?string $res, float $rad, float $mag): array {
    $paso = $e['paso'] ?? '';
    if ($res === null && $paso !== 'espacial') {
        return ['error' => true];
    }
    $j = ($res === null) ? null : json_decode($res, true);
    if ($paso === 'hist') {
        if (!is_array($j) || !isset($j['data']) || !is_array($j['data'])) {
            return ['error' => true];
        }
        /* Salvaguarda de la pista (#517): la pista es una estimación (×0,86-1,04
           medido, más error en conos pequeños) y puede traer aquí un campo que
           la sonda habría servido entero. Si el cono cabe
           bajo el techo de la sonda, se trae entero, como haría ella: una pista
           errónea solo cuesta tiempo, nunca estrellas (ADR 0033). */
        $total = array_sum(array_map(static fn($f) => (int) ($f[1] ?? 0), $j['data']));
        $c = gaia_cadena_corte($j['data'], gaia_truncada($total) ? GAIA_MAX_ROWS : GAIA_TECHO_FILAS);
        $sig = ($c['b'] === null) ? 'datos' : 'espacial';
        return ['lanzar' => $sig, 'estado' => ['paso' => $sig] + $c];
    }
    if ($paso === 'espacial') {
        $esp = (is_array($j) && !empty($j['data']) && is_array($j['data'])) ? $j['data'] : null;
        return ['lanzar' => 'datos', 'estado' => ['paso' => 'datos', 'esp' => $esp] + $e];
    }
    // datos: lo que llega tiene que ser exactamente lo que contó el histograma.
    if (gaia_num_filas((string) $res) !== ($e['n'] ?? -1)) {
        return ['error' => true];
    }
    $b = $e['b'] ?? null;
    $res = gaia_anotar_release((string) $res, _gaia_cadena_prov($e));
    if ($b === null) {
        return ['listo' => $res];
    }
    $json = gaia_mezclar_fondo($res, $e['fondo'] ?? null, $b / 100, $rad, $mag);
    $esp = isset($e['esp']) ? json_encode(['data' => $e['esp']]) : null;
    return ['listo' => gaia_mezclar_espacial($json, $esp, GAIA_ESPACIAL_N)];
}

/** `$pedir()` y, si da 401/403 (ESA cortó la sesión de la cuenta) y
    `$renovar()` vuelve a entrar, una segunda vez; nunca más: sin bucle de
    logins (#711). Devuelve la última respuesta [http, cuerpo, Location]. */
function gaia_uws_esa_reintento(callable $pedir, callable $renovar): array {
    $r = $pedir();
    return (($r[0] === 401 || $r[0] === 403) && $renovar()) ? $pedir() : $r;
}

/** Petición de control UWS (crear, arrancar, fase, resultado) con su traza en
    la etapa `async`. Devuelve [http, cuerpo, Location]; sin seguir redirecciones.
    En ESA, un 401/403 renueva la sesión una vez y repite (#711). `$pedir` es
    la red (gaia_red; los tests del régimen ponen un doble, #743) y `$renovar`
    el login de ESA, que solo cambian los tests. */
function gaia_uws(string $url, ?array $post, int $timeout, ?callable $pedir = null, ?callable $renovar = null): array {
    $pedir ??= 'gaia_red';
    $una = static function () use ($pedir, $url, $post, $timeout): array {
        $t0 = microtime(true);
        $r = $pedir($url, $timeout, $post);
        cache_lru_traza('async', gaia_proveedor($url), (int) $r[0], $t0);
        return $r;
    };
    return !empty(GAIA_PROVEEDORES[gaia_proveedor($url)]['cuenta'])
        ? gaia_uws_esa_reintento($una, $renovar ?? static fn(): bool => gaia_esa_sesion(true))
        : $una();
}

/** Añade a la respuesta segura de un campo denso el fondo y el velo espacial
    de la banda que el TOP dejó fuera. */
function gaia_completar_densa(string $json, float $ra, float $dec, float $rad, float $mag, ?array $excl = null, ?callable $pedir = null): string {
    /* Campo denso: el TOP recortó una banda cuya luz es físicamente relevante
       (en M7, SB ~21 mag/arcsec², más brillante que un cielo oscuro). Se piden
       sus momentos agregados (medidos: ~39 s en M7, una vez por región, caché
       inmutable). Si el agregado falla se sirve sin fondo: degradación, no error. */
    $corte = gaia_corte($json);
    if ($corte === null || $corte >= $mag) {
        return $json;
    }
    $agg = gaia_fetch_urls(gaia_fondo_urls($ra, $dec, $rad, $mag, $corte, $excl), 'fondo', true, $pedir);
    $fila = ($agg !== null) ? (json_decode($agg, true)['data'][0] ?? null) : null;
    $json = gaia_mezclar_fondo($json, is_array($fila) ? $fila : null, $corte, $rad, $mag);
    /* ADR 0029: velo espacial por celdas. Un fallo aquí degrada a velo uniforme
       (el escalar ya está servido), nunca bloquea los datos. */
    $esp = gaia_fetch_urls(gaia_espacial_urls($ra, $dec, $rad, $mag, $corte, GAIA_ESPACIAL_N, $excl), 'espacial', true, $pedir);
    return gaia_mezclar_espacial($json, $esp, GAIA_ESPACIAL_N);
}

/** La red del proxy (#743): una petición al TAP, GET o, con `$post`, POST;
    sin seguir redirecciones ni reintentar. Devuelve [http, cuerpo ('' si
    falla), Location, plazo de petición agotado]. Es el adapter de producción de la costura `$pedir`. */
function gaia_red(string $url, int $timeout, ?array $post = null): array {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => CACHE_LRU_CONNECT_TIMEOUT,
        CURLOPT_TIMEOUT        => $timeout,
        CURLOPT_ENCODING       => '',   // acepta gzip del TAP y lo descomprime
        CURLOPT_USERAGENT      => 'simulador-ocular/1.0',
    ]);
    if (gaia_lleva_cookie($url)) {
        curl_setopt($ch, CURLOPT_COOKIEFILE, GAIA_ESA_SESION);
    }
    if ($post !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($post));
    }
    // Sin curl_close(): no-op desde PHP 8, y en PHP 8.5 emite un deprecation
    // notice que se cuela en la respuesta JSON si display_errors está On.
    $body = curl_exec($ch);
    // Bytes enviados: el plazo agotado es el de la petición, no el de conectar (PRETRANSFER_TIME no vale: es > 0 sin conexión).
    $agotado = curl_errno($ch) === CURLE_OPERATION_TIMEDOUT && curl_getinfo($ch, CURLINFO_REQUEST_SIZE) > 0;
    return [(int) curl_getinfo($ch, CURLINFO_HTTP_CODE), is_string($body) ? $body : '', (string) curl_getinfo($ch, CURLINFO_REDIRECT_URL), $agotado];
}

function gaia_marca_reciente(string $f, int $ttl): bool {
    return is_file($f) && time() - (int) filemtime($f) < $ttl;
}

/** ¿`$prov` está fuera por su corte general? (AIP en la cadena, #726; ARI en la sonda, #870) */
function gaia_cortado(string $prov): bool {
    $ttl = GAIA_PROVEEDORES[$prov]['corte'] ?? null;
    return $ttl !== null && gaia_marca_reciente(GAIA_CACHE_DIR . '/' . $prov . '.corte', $ttl);
}

function gaia_cortar(string $prov): void {
    @touch(GAIA_CACHE_DIR . '/' . $prov . '.corte');
}

/**
 * Recorre URLs de TAP en orden (failover) con timeouts de conexión y de petición
 * separados. Devuelve el primer cuerpo de una respuesta 2xx no vacía, o null.
 * Cada intento se anota en $GLOBALS['cache_lru_traza'] (#429): sin él, un CDS que
 * agota los 55 s y un GAVO que responde en 1 s se ven como una sonda de 56 s.
 * Con `$cortar_en_plazo`, un 500 por el límite síncrono del TAP deja en la cola
 * solo a ESA (#505, ADR 0042): CDS tampoco terminaría.
 * Un proveedor con `corte` que agota su plazo queda fuera ese tiempo para todos
 * los campos (ARI, #870); mientras dura, se salta sin preguntarle.
 * `$pedir(url, timeout)` → [http, cuerpo, …] es la costura de la red (gaia_red).
 */
function gaia_fetch_urls(array $urls, string $etapa, bool $cortar_en_plazo = false, ?callable $pedir = null): ?string {
    $pedir ??= 'gaia_red';
    while (($url = array_shift($urls)) !== null) {
        $prov = gaia_proveedor($url);
        if (gaia_cortado($prov)) {
            continue;
        }
        $d = GAIA_PROVEEDORES[$prov] ?? [];
        $t0 = microtime(true);
        $r = $pedir($url, gaia_timeout($prov));
        [$http, $body] = $r;
        if (isset($d['corte']) && ($r[3] ?? false)) {
            gaia_cortar($prov);
        }
        cache_lru_traza($etapa, $prov, (int) $http, $t0);
        if ($http >= 200 && $http < 300 && $body !== false && $body !== '') {
            $body = !empty($d['filas_objeto']) ? gaia_filas_posicionales($body) : $body;
            if ($body !== null) {
                return gaia_anotar_release($body, $prov);
            }
            continue;   // ESA o ARI con 200 que no es TAP: siguiente proveedor
        }
        // Solo el plazo de GAVO dice «campo denso»: el de ARI o ESA, que van primero, no salta a GAVO (#681).
        if ($cortar_en_plazo && !empty($d['plazo_denso']) && gaia_es_plazo_sync((int) $http, (string) $body)) {
            $urls = gaia_tras_plazo($urls);
        }
    }
    return null;
}

/** ¿El cliente acepta gzip? */
function gaia_cliente_acepta_gzip(): bool {
    return stripos($_SERVER['HTTP_ACCEPT_ENCODING'] ?? '', 'gzip') !== false;
}

/**
 * Sirve el contenido gzip de una entrada de caché con ETag/Cache-Control y
 * negociación de Accept-Encoding. Responde 304 si el ETag del cliente coincide.
 * Termina la ejecución.
 */
function gaia_servir(string $ruta_gz, string $clave, string $estado = 'hit', ?string $etapa = null): void {
    // ETag = la clave. El acierto de caché hace touch() (para el LRU), que cambia
    // mtime; por eso el ETag NO puede depender de mtime o nunca habría 304. El
    // contenido de una región es inmutable (cada release de Gaia es un catálogo fijo y la
    // consulta es determinista), así que la clave identifica el contenido de forma
    // estable entre touches y reescrituras.
    $etag = '"' . $clave . '"';

    gaia_json_headers();
    header('Vary: Accept-Encoding');
    header('Cache-Control: public, max-age=' . GAIA_CLIENT_MAXAGE);
    header('ETag: ' . $etag);

    if (($_SERVER['HTTP_IF_NONE_MATCH'] ?? '') === $etag) {
        http_response_code(304);
        /* El estado es 304 (AC3) pero la etapa se CONSERVA: un fallo que acaba
           en 304 -entrada evictada y el cliente todavía con su ETag- es justo
           la adquisición cara que no se puede perder de vista. */
        cache_lru_log_registrar(GAIA_LOG_FILE, $clave, '304', $etapa, 0);
        exit;
    }

    $gz = file_get_contents($ruta_gz);
    if ($gz === false) {
        http_response_code(500);
        exit(json_encode(['error' => 'No se pudo leer la caché']));
    }
    if (gaia_cliente_acepta_gzip()) {
        header('Content-Encoding: gzip');
        header('Content-Length: ' . strlen($gz));
        echo $gz;
        $bytes = strlen($gz);
    } else {
        $plano = gzdecode($gz);
        if ($plano === false) {
            http_response_code(500);
            exit(json_encode(['error' => 'Caché corrupta']));
        }
        header('Content-Length: ' . strlen($plano));
        echo $plano;
        $bytes = strlen($plano);
    }
    cache_lru_log_registrar(GAIA_LOG_FILE, $clave, $estado, $etapa, $bytes);
    exit;
}

// ───────────────────────────────── FLUJO ─────────────────────────────────────
// En CLI (tests) solo se cargan las funciones puras; el manejo de la petición web
// no se ejecuta. El proxy real corre bajo SAPI web (fpm/apache).
if (PHP_SAPI === 'cli') {
    return;
}

/* Una consulta a un campo denso (hacia el bulbo) tarda más que el
   max_execution_time por defecto (30 s) y el proceso moría a mitad. Con margen
   sobre GAIA_REQUEST_TIMEOUT manda el timeout de curl, no el de PHP. Lo más
   largo es la vía síncrona de un campo denso: sonda + segura + fondo +
   espacial, con failover a CDS si GAVO falla de otra forma que por su plazo. */
@set_time_limit(GAIA_REQUEST_TIMEOUT * 8 + 60);
/* Si el navegador se cansa y corta, el trabajo NO se tira: PHP termina la
   consulta y la ESCRIBE en la caché, así el reintento del cliente -o el
   siguiente observador que mire el mismo objeto- la encuentra ya hecha en
   disco. Sin esto un campo lento no se cacheaba NUNCA: cada intento moría antes
   del rename() y el objeto quedaba roto para siempre, por caro que fuera. */
@ignore_user_abort(true);

/* ── ?stats=1 ── Solo lectura: mira el directorio y agrega el log. No toca la
   política de caché, no escribe y NO consulta al TAP. Es la cifra sobre la que
   se decide si hay que partir la caché o colapsar `mag` (épica de la caché).
   Va ANTES del mkdir del directorio: pedir la cifra no puede crear nada. */
if (isset($_GET['stats'])) {
    $cache = gaia_stats_cache(GAIA_CACHE_DIR);
    // Se agregan el log activo y su rotación: si no, rotar borraría la historia.
    $log = gaia_log_agregado((string) @file_get_contents(GAIA_LOG_FILE . '.1')
        . (string) @file_get_contents(GAIA_LOG_FILE));
    $log['bytes_log'] = (int) @filesize(GAIA_LOG_FILE) + (int) @filesize(GAIA_LOG_FILE . '.1');
    $log['ms_mediano'] = (object) $log['ms_mediano'];   // objeto también cuando está vacío
    gaia_json_headers();
    exit(json_encode(['cache' => $cache, 'log' => $log], JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT));
}

if (!is_dir(GAIA_CACHE_DIR)) {
    @mkdir(GAIA_CACHE_DIR, 0775, true);
}


$ra  = $_GET['ra']  ?? null;
$dec = $_GET['dec'] ?? null;
$rad = $_GET['rad'] ?? null;
$mag = $_GET['mag'] ?? 16;

if (!is_numeric($ra) || !is_numeric($dec) || !is_numeric($rad) || !is_numeric($mag)) {
    http_response_code(400);
    gaia_json_headers();
    exit(json_encode(['error' => 'Parámetros incorrectos (ra, dec, rad, mag numéricos)']));
}

/* Cotas del lado servidor. El endpoint es público y una consulta TAP de radio o
   magnitud arbitrarios es cara para el archivo de origen y para la caché: el
   cliente ya se acota, pero eso no es una defensa. */
if ($rad <= 0 || $rad > GAIA_MAX_RAD || $mag <= 0 || $mag > GAIA_MAX_MAG
    || $ra < 0 || $ra > 360 || $dec < -90 || $dec > 90) {
    http_response_code(400);
    gaia_json_headers();
    exit(json_encode(['error' => 'Parámetros fuera de rango (rad ≤ ' . GAIA_MAX_RAD
        . '°, mag ≤ ' . GAIA_MAX_MAG . ', ra 0-360, dec ±90)']));
}

/* Complemento débil (#518): solo `desde=15`; cualquier otro valor, 400 antes
   de tocar la caché, la pista o el TAP. */
$desde = gaia_desde($_GET['desde'] ?? null);
if ($desde === false) {
    http_response_code(400);
    gaia_json_headers();
    exit(json_encode(['error' => 'Parámetro desde incorrecto (solo se admite desde=15)']));
}

/* Franja (#583, ADR 0041): `excl=ra,dec,r` deja fuera el círculo que sirve el
   banco del globular. Mal formado, 400; si el cono cabe dentro, la franja está
   vacía y se responde sin tocar caché ni TAP. */
$excl = gaia_excl($_GET['excl'] ?? null);
if ($excl === false) {
    http_response_code(400);
    gaia_json_headers();
    exit(json_encode(['error' => 'Parámetro excl incorrecto (ra,dec,r en grados)']));
}

[$qra, $qdec, $qrad, $qmag] = gaia_cuantizar((float) $ra, (float) $dec, (float) $rad, (float) $mag);
if (gaia_franja_vacia($qra, $qdec, $qrad, $excl)) {
    gaia_json_headers();
    exit('{"data":[]}');
}
$clave = gaia_clave($qra, $qdec, $qrad, $qmag, $desde, $excl);
$ruta = gaia_ruta($clave);
$ruta_job = gaia_ruta_job($clave);
gaia_purgar_provisional($clave);
/* Pista de densidad (#517): en toda petición, para que el log la registre
   (AC4); solo la usa gaia_fetch al lanzar un campo nuevo. Con `desde` prevé
   solo el complemento, que es lo que se le pide al TAP. */
$prevision = gaia_pista_prevision($qra, $qdec, $qrad, $qmag, $desde ?? 0.0, GAIA_AVANCE_DIR, $prevision_cono, $excl);
$GLOBALS['cache_lru_extra'] = gaia_pista_log($prevision, false, false, $prevision_cono) + gaia_log_peticion($qmag, $desde, $excl);

cache_lru_flujo(
    [
        'ruta' => $ruta, 'clave' => $clave, 'dir' => GAIA_CACHE_DIR, 'patron' => '*.json.gz',
        'max_bytes' => GAIA_CACHE_MAX_BYTES, 'lowwater' => GAIA_CACHE_LOWWATER, 'log' => GAIA_LOG_FILE,
        'caducan' => GAIA_CACHE_CADUCAN,
        'codificar' => static fn(string $json) => gzencode($json, 6),
        'job' => $ruta_job,
        // Contrato 202 (ADR 0014): sin ETag y sin caché, que la respuesta cambia.
        'pendiente' => static function () use ($ruta_job): void {
            http_response_code(202);
            gaia_json_headers();
            header('Cache-Control: no-store');
            header('Retry-After: ' . GAIA_ASYNC_REINTENTAR);
            // nosemgrep: php.lang.security.injection.echoed-request.echoed-request — JSON de constantes y un paso interno, servido como application/json
            echo json_encode(['pendiente' => true, 'reintentar_en' => GAIA_ASYNC_REINTENTAR,
                'paso' => gaia_cadena_paso($ruta_job), 'pasos' => count(GAIA_CADENA_PASOS)]);
            exit;
        },
    ],
    static function (?string &$etapa) use ($qra, $qdec, $qrad, $qmag, $ruta_job, $prevision, $desde, $excl): string|false|null {
        return gaia_fetch($qra, $qdec, $qrad, $qmag, $ruta_job, $etapa, $prevision, $desde, $excl);
    },
    static fn(string $estado, ?string $etapa) => gaia_servir($ruta, $clave, $estado, $etapa),
    static function (string $json): void {
        gaia_json_headers();
        echo $json;
        exit;
    },
    static function (): void {
        http_response_code(502);
        gaia_json_headers();
        echo json_encode(['error' => 'No hay respuesta de Gaia (CDS/GAVO)']);
        exit;
    }
);
