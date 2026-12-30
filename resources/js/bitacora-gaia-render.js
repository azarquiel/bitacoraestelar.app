/* ===========================================================================
 * BITÁCORA ESTELAR · Render de estrellas de Gaia DR3 (Canvas 2D) · COMPARTIDO
 * ---------------------------------------------------------------------------
 * Motor de dibujo de la vista "Estrellas de Gaia" del simulador de ocular,
 * extraído a un módulo DOM-agnóstico para poder reutilizarlo desde otros
 * formularios (p. ej. generar la imagen de una observación con el equipo de la
 * flota del observador). Fuente única para el simulador y para el formulario de
 * registro; el color vive en el módulo hermano BitacoraGaiaColor.
 *
 * No depende de ningún DOM concreto: recibe un <canvas> (o su contexto) y los
 * parámetros físicos (coordenadas, campo, apertura, aumento, cielo…). El TAMAÑO
 * de render es el del propio canvas (cuadrado); así sirve igual para el lienzo
 * del simulador (720 px) que para una imagen de 900 px.
 *
 * API:
 *   BitacoraGaiaRender.render(canvas, opts) → Promise
 *       Pinta el fondo de cielo + las estrellas. opts:
 *         { ra, dec,            // grados (J2000)
 *           arcmin,             // lado del campo real
 *           apertura,           // D (mm)
 *           aumentos,           // magnificación
 *           transmision,        // t (0..1); si falta, se deduce de 'optica'
 *           optica,             // tipo óptico (para transmisión y araña)
 *           arana,              // bool: dibuja spikes (si falta, se deduce de 'optica')
 *           sqm,                // brillo de cielo (mag/arcsec²)
 *           pupilaSalida, pupilaOjo,  // para el gris de fondo
 *           carbono,            // bool: realce rojo de la estrella central
 *           conGlow,            // bool (def. true): glow de estrellas no resueltas
 *           alPendiente,        // fn(info): campo denso pedido por partes
 *           alAvance }          // fn(r): vista provisional ya en el lienzo (#529)
 *   BitacoraGaiaRender.renderPlaca(canvas, opts) → Promise<{fuente}>
 *       La MISMA vista, pero con la placa fotográfica del DSS (vía dss-proxy.php)
 *       en vez del catálogo: mismas opts, más { dssProxy, fuente, conGaia }.
 *   BitacoraGaiaRender.urlPlaca({ base, survey, ra, dec, arcmin, fuente }) → URL del proxy
 *   BitacoraGaiaRender.centroDesplazado({ ra, dec, arcmin, pasoX, pasoY }) → { ra, dec }
 *       El centro movido pasos del 10 % del campo; el paso de RA lleva /cos(dec).
 *   BitacoraGaiaRender.rotuloDesplazamiento({ pasoX, pasoY, arcmin }) → 'desplazado 0,3° E, 0,1° N'
 *   BitacoraGaiaRender.marcaBorde({ pasoX, pasoY, arcmin }) → null | { angulo, grados, texto }
 *   BitacoraGaiaRender.radioMarca({ ancho, alto, circulo, caja }) → % del lado donde cabe la marca
 *   BitacoraGaiaRender.consultar(ra, dec, arcmin, mag) → Promise<estrellas[]>  (prefetch)
 *       Con el Avance de Gaia publicado (avance/manifiesto.json, ADR 0033) es
 *       Avance ∪ complemento débil (desde=15); sin él, la consulta de siempre.
 *   BitacoraGaiaRender.cacheAvance / reiniciarAvance(m) → celdas del Avance en memoria
 *   BitacoraGaiaRender.cacheBanco / reiniciarBanco(m)   → banco del globular en memoria (#583)
 *   BitacoraGaiaRender.precalentar(opts) → void   (la consulta de render(), disparada antes)
 *   BitacoraGaiaRender.dibujar(ctx, estrellas, opts)   (dibujo puro, sin fondo ni query)
 *   BitacoraGaiaRender.magLimite({ apertura, aumentos, transmision, sqm }) → number|null
 *   BitacoraGaiaRender.magConsultaGaia(apertura, transmision, aumentos) → number (profundidad de consulta)
 *   BitacoraGaiaRender.radioConsulta(arcmin) → number (radio del cono a Gaia, °; lo lee el spike #601)
 *   BitacoraGaiaRender.profundidadConsulta(apertura, transmision, aumentos, paraCapa) → number
 *   BitacoraGaiaRender.nivelFondo({ pupilaSalida, pupilaOjo, sqm }) → 0..255
 *   BitacoraGaiaRender.transmisionOptica(optica) → number|null
 *   BitacoraGaiaRender.opticaTieneArana(optica) → bool
 *   BitacoraGaiaRender.config      → ajustes del render (mutable; = GAIA_CFG del simulador)
 *
 * Va SUBIDO POR FTP a /wp-content/uploads/bitacora/.
 * =========================================================================== */
(function () {
  'use strict';
  var GColor = window.BitacoraGaiaColor;

  /* ── Consulta a Gaia ── */
  // Profundidad de la consulta. Historial: 16,5 se quedaba corto para un 18" bajo
  // cielo rural, se subió a 17 fijo... y un 20" ya lo volvía a agotar. El fallo de
  // raíz era usar una profundidad IGUAL para cualquier equipo: un 8" nunca necesita
  // llegar tan lejos como un 20", y un 20" siempre se queda corto con un tope
  // pensado para uno más pequeño. magConsultaGaia() la calcula por APERTURA (más
  // el margen de la cola de glow, ver CFG.glowCorte), así cada equipo trae lo que
  // de verdad puede usar, ni más (tráfico) ni menos (estrellas que faltan).
  var GAIA_MAG_MIN        = 12.0;   // suelo: ni el equipo más modesto pide menos
  var GAIA_MAG_TOPE       = 20.0;   // techo de seguridad (mismo valor que GAIA_MAX_MAG en gaia_proxy.php)
  var GAIA_MAG_DEFECTO    = 17.0;   // sin apertura conocida (p. ej. sin equipo elegido aún)
  var GAIA_SQM_MAS_OSCURO = 22.0;   // el máximo del <input id="sim-sqm"> del simulador
  // Radio máximo de consulta: 4,32°, o sea 6° de lado, que cubre los oculares de
  // campo ancho y los binoculares. Antes eran 1,44° heredados del tope de 2° del
  // DSS, un límite de PLACA que no aplica a un catálogo. Lo que sí acota de verdad
  // es el TOP de la consulta: en campos ricos la muestra se trunca a magnitudes
  // más brillantes. No es un fallo silencioso — el ORDER BY garantiza que se
  // quedan fuera las más débiles, no las más brillantes.
  var GAIA_RADIO_MAX      = (360 / 60) * 0.72;
  var GAIA_RADIO_MIN      = 0.12;
  var GAIA_ARCMIN_DEFECTO = 60;
  // Por encima de GAIA_REQUEST_TIMEOUT del proxy (55s, gaia_proxy.php): si el
  // cliente aborta antes que el propio servidor, una consulta profunda que el
  // servidor SÍ habría terminado se ve como "error de conexión" sin serlo.
  // Sube con él: hacia el bulbo (M6, M7) una consulta legítima tarda ~23 s y
  // con 28 s se abortaba a un pelo del final. Aun si el cliente se cansa, el
  // proxy termina y cachea (ignore_user_abort), así que el reintento acierta.
  // #726: una pregunta a la cadena en AIP baja el resultado con hasta 120 s
  // (GAIA_AIP_DESCARGA; tarda 60-105 s medidos), más fase y creación (8 s cada
  // una): con 60 s el cliente abortaba, gastaba su único reintento y el
  // segundo paso daba error en pantalla.
  var GAIA_FETCH_TIMEOUT  = 180000;
  var PROXY_URL           = '/wp-content/uploads/bitacora/gaia_proxy.php';

  /* ── Transmisión y araña por tipo óptico (fuente única) ──
     Refractor 0,9 y reflector (2 espejos, sin corrector) 0,7 siguen a Torres
     Lapasió; los catadióptricos, con lámina/menisco corrector y obstrucción
     central, pierden algo más (~0,65-0,68). Los tipos no listados devuelven null
     y el llamador decide su valor por defecto.
     La araña de brazos del secundario es la que produce los diffraction spikes:
     los refractores no tienen obstrucción y los SC/Mak sujetan el secundario en
     la lámina/menisco, sin brazos. El simulador de oculares consume las dos
     desde aquí; antes tenía su propia copia de ambas tablas. */
  var TRANSMISION_DEFECTO = 0.8;
  var TRANSMISION_OPTICA = {
    'refractor': 0.9, 'newtonian': 0.7, 'cassegrain': 0.7, 'ritchey-chretien': 0.7,
    'dall-kirkham': 0.7, 'schmidt-cassegrain': 0.65, 'mak-cassegrain': 0.65,
    'schmidt-newtonian': 0.68, 'mak-newtonian': 0.68, 'schmidt camera': 0.65
  };
  var OPTICA_ARANA = {
    'newtonian': true, 'schmidt-newtonian': true, 'mak-newtonian': true,
    'cassegrain': true, 'ritchey-chretien': true, 'dall-kirkham': true,
    'refractor': false, 'schmidt-cassegrain': false, 'mak-cassegrain': false, 'schmidt camera': false
  };
  function transmisionOptica(optica) {
    if (!optica) return null;
    var t = TRANSMISION_OPTICA[String(optica).trim().toLowerCase()];
    return t != null ? t : null;
  }
  function opticaTieneArana(optica) {
    return !!(optica && OPTICA_ARANA[String(optica).trim().toLowerCase()]);
  }

  /* ── Curvas de la fotometría (fuente única; = FOT del simulador) ──
     Antes vivían duplicadas aquí y en bitacora-ocular.js, y había que
     sincronizarlas a mano. Ahora el simulador hace `var FOT = …render.fot`. */
  var FOT = {
    SB_OBJ_MAX: 14.0, SB_OBJ_MIN: 24.0, SB_NEGRO: 25.5, SB_BLANCO: 14.0,
    C_MIN: 0.08, C_EXP: 0.35, GAMMA_HIPS: 2.0,
    /* C_EXP = 0,35 es un ANCLAJE EMPÍRICO, no la pendiente de Crumey 2014. Su
       meseta tiene pendiente −0,289 y su rama puntual −0,616: 0,35 no es ninguna
       de las dos. Consecuencia medida: el factor de campo implícito (Cmin/C∞)
       deriva de 1,60 a 2,30 entre SBe 19 y 25, cuando por construcción debería
       ser constante. NO se corrige: C_MIN y C_EXP forman un par anclado a SBe 21
       (K = 2,005); re-anclar es re-calibrar, y ADR 0001:37 congela H2c (la deriva
       además es invisible en el rango calibrado: 12 obs < 1 mag de SBe).
       Predicción falsable: con observaciones de rango amplio de SBe, el desajuste
       de H2c debería crecer con el fondo — repo demasiado estricto en cielo malo,
       demasiado laxo en cielo bueno.
       Ver simulador_ocular/docs/referencias/crumey-2014-umbral-de-contraste.md. */
    /* LEY HISTÓRICA C_MAG — hoy VÍA MUERTA: solo corre si H2C se apaga a mano
       (H2C = null), y se conserva únicamente como regresión histórica. En
       producción manda H2c (ver H2C más abajo). El razonamiento original:

       Dependencia del umbral de contraste con el TAMAÑO APARENTE del objeto.
       Sin esto, el umbral solo dependía del brillo del fondo, y entonces cambiar
       de un 12" a un 18" no mejoraba nada en objetos extensos: a igual pupila de
       salida el brillo superficial es idéntico —eso es física—, así que la imagen
       quedaba igual salvo por las estrellas.

       Lo que sí cambia es el tamaño en la retina. Más apertura permite más
       aumentos a igual pupila, y un objeto mayor se detecta con MUCHO menos
       contraste (datos de Blackwell, en los que Clark basa su método). Para un
       objeto fijo del cielo el tamaño aparente crece con los aumentos, así que
       se usan los aumentos como medida.

       C_MAG_MIN/MAX acotan el factor: el beneficio satura cuando el objeto ya
       llena el campo, y por abajo no tiene sentido penalizar sin límite.

       C_MAG_EXP era 0,5, y con eso la ley salía con el SIGNO CAMBIADO. A
       apertura fija, subir aumentos encoge la pupila de salida, así que el
       término de luminancia empeora el umbral como MAG^(2·C_EXP); el término de
       tamaño lo mejora como MAG^(−C_MAG_EXP). El neto es MAG^(2·C_EXP−C_MAG_EXP),
       o sea que hace falta C_MAG_EXP > 2·C_EXP = 0,70 solo para empatar. Con 0,5
       el neto era MAG^0,20: subir aumentos APAGABA el objeto. Antes no se notaba
       porque ps1Opacidad medía contra SBe y ahí la pupila entraba otra vez, con
       el signo contrario; al unificar la ley en Cmin el fallo quedó al aire.

       1,0 es la pendiente log-log del umbral con el tamaño en los datos de
       Blackwell, y deja el neto en 0,75 mag/dex. El clamp C_MAG_MIN corta el
       término de tamaño en MAG = C_MAG_REF·C_MAG_MIN^(−1/C_MAG_EXP) = 222x, y
       desde ahí solo queda la pupila: la curva tiene un máximo ahí, que en un
       18" cae en pupila 2,06 mm. Que exista ese óptimo es lo que impide que más
       aumentos mejoren para siempre. Medido en scripts/barrido_cmagexp.js.

       ponytail: el término de tamaño usa los AUMENTOS como medida, no el tamaño
       aparente real (diámetro del objeto × aumentos). Por eso el óptimo sale en
       el mismo aumento para una galaxia de 30' y una de 2', que es falso. El
       dato existe (reArcsec del catálogo); meterlo es la mejora de verdad. */
    C_MAG_REF: 100, C_MAG_EXP: 1.0, C_MAG_MIN: 0.45, C_MAG_MAX: 2.0,
    /* Ley H2c del umbral por tamaño — LEY DE PRODUCCIÓN (Blackwell 1946,
       ajuste conjunto medido en scripts/harness_ricco_seeing.js):
         Cmin *= (1 + θR(SBe) / θapp)²,  θapp = θeff·aumentos (arcmin),
         θeff = √(θint² + θseeing²),     log10 θR = THETA_R_A + THETA_R_B·SBe.
       Corrige el defecto documentado arriba (ponytail): usa el tamaño aparente
       real del objeto (θint·aumentos), no los aumentos solos. Sustituye al
       bloque C_MAG completo cuando está activa Y el objeto trae θint; los
       clamps C_MAG_MIN/MAX sobran porque el plateau (factor→1 en objetos
       grandes) y la ley de flujo (pendiente −2 en pequeños) acotan solos.
       El nivel absoluto (K≈2 = conservar C_MIN) quedó validado en campo:
       12 observaciones reales, 10/12 acordes, y los márgenes ordenan
       visto/lateral/no_visto (scripts/campo_h2c.js, simulador_ocular/docs/experimentos/ricco/campo/).
       SEEING_AS = 2″ fijo: sin modelo por noche, a propósito.
       H2C = null la apaga y recupera la vía C_MAG histórica, bit a bit:
       solo para regresión. */
    H2C: null, // el literal no puede autorreferirse: se fija a H2C_DEFECTO justo tras el objeto
    H2C_DEFECTO: { THETA_R_A: 0.094, THETA_R_B: 0.081, SEEING_AS: 2.0 },
    /* Curva del FONDO DE CIELO (independiente del tono del objeto): el fondo se
       pinta en función de su brillo superficial en el ocular (SBe, mag/arcsec²,
       atenuado por la pupila de salida y la transmisión). Un cielo de
       SB_CIELO_BLANCO llega a blanco puro; a partir de ahí la LUMINANCIA de
       pantalla baja con el flujo del cielo, y esa luminancia se codifica en
       sRGB (ver nivelCielo). Único parámetro: el anclaje.

       Antes había también SB_CIELO_NEGRO (24,5) y la rampa era lineal en
       magnitudes sobre los CÓDIGOS 0-255. Ese era el bug: un código sRGB no es
       luminancia (vale ~L^(1/2,2)), así que repartir magnitudes sobre códigos
       deja el extremo oscuro muy por encima de su luminancia. Con sqm 22 y
       pupila de salida 7,5 mm (18" a 61x, dim=1) el fondo salía en el código 70
       —6,4 % de la luminancia del blanco: un gris franco— cuando 22 mag/arcsec²
       es de los mejores cielos de la Tierra. El desfase NO era un punto cero
       mal puesto: las dos curvas coinciden exactamente en SB_CIELO_BLANCO y se
       separan más cuanto más oscuro es el cielo (SBe 18: 207 vs 135; SBe 20:
       143 vs 60; SBe 22,3: 70 vs 15). Ver simulador_ocular/docs/adr/0009-fondo-cielo-luminancia.md.

       ponytail: SB_CIELO_BLANCO sigue siendo la perilla artística —depende de
       la luz ambiente de quien mire la pantalla—, pero ahora es un anclaje, no
       una forma: subirlo o bajarlo desplaza toda la curva sin deformarla. */
    SB_CIELO_BLANCO: 16.5,
    /* Guarda de saturación del pintado (mag/arcsec²), aplicada SOLO al Fcielo
       con el que se pinta. valorDeFlujo divide por Fcielo, así que con un
       cielo irreal (SQM 30) el divisor tiende a cero y el contraste de
       cualquier objeto explota: la escena sale blanca. No es una cantidad
       física: comparte valor con el corte de fondo cero de magLimite
       (SB_FONDO_NULO) para que "fondo en ocular" y "magnitud límite" cuenten
       la misma historia en la UI (ADR-0010, enmendado por ADR-0030). Son dos
       claves separadas: el A/B las mueve juntas. 27 = valor histórico; null
       = sin guarda. No toca Cmin, ni H2c, ni magLimite. */
    SB_SUELO_PINTADO: 25.08,
    /* Fondo efectivamente nulo de Crumey 2014 (§2.1, B ≲ 10⁻⁵ cd/m²), Q2 del
       ADR-0030, en mag/arcsec². Fija el corte de fondo cero de magLimite por
       la Ec. 70 (ver fondoMagLimite). null = ley histórica: el corte lo pone
       el techo de 27 de la Ec. 5 (A/B: SB_FONDO_NULO = null y
       SB_SUELO_PINTADO = 27). No toca Cmin ni H2c (ADR 0001). */
    SB_FONDO_NULO: 25.08,
    /* Luz ambiente que refleja la pantalla, en fracción de su blanco: el «viewing
       flare» del 1 % del sRGB (https://www.w3.org/Graphics/Color/sRGB.html). */
    REFLEJO_PANTALLA: 0.01,
    // Ganancia del lado OSCURO en la adaptación local (relativa a REALCE, el lado
    // brillante). 1 = simétrico → las siluetas oscuras recortan contra el fondo.
    REALCE_OSCURO: 1.0,
    /* Gamma PERCEPTUAL de las capas difusas calibradas. La curva reparte 11,5
       magnitudes linealmente sobre 0–255, así que un objeto 0,4 mag por encima
       del cielo recibe 9 niveles: 3,5 % de gris sobre negro, invisible en un
       monitor. Pero un ojo adaptado a la oscuridad detecta contrastes del 1–5 %,
       y ese 45 % de diferencia lo ve con claridad. O sea: el reparto lineal pinta
       el contraste FÍSICO, no el PERCIBIDO.

       Se aplica SOLO donde el flujo está calibrado de verdad (las capas
       sintéticas del Canvas-2D). Las placas del DSS y PanSTARRS no la llevan: su
       heurístico luma→brillo mapea un píxel brillante a μ=14, más brillante que
       cualquier objeto real, así que ya van sobradas de brillo y la gamma solo
       las empeoraría. Con 1 se recupera el reparto lineal exacto. */
    GAMMA_PERCEPTUAL: 0.45,
    /* Anchura y margen (en dex de flujo) del desvanecido por umbral de contraste
       en las capas calibradas. El desvanecido original, suave((F/Fumbral−1)/1,5),
       barre de 0 a 1 en un factor 2,5 de flujo: sobre un objeto extenso eso no
       atenúa, RECORTA. Donde la banda de polvo de una espiral de canto baja el
       flujo bajo el umbral, la zona se iba a negro puro y la banda salía como una
       cuña negra en vez de una línea. Aquí barre ~5 magnitudes y no deja borde.
       Las placas conservan el desvanecido original. */
    UMBRAL_MARGEN: 0.4, UMBRAL_ANCHURA: 1.4,
    /* GANANCIA de la niebla, antes PARCHE ESTÉTICO (épica #330, US-4). Multiplica
       el flujo que la niebla deposita ANTES de visibilidadDifusa.

       Por defecto es 1 (fotometría limpia): la conservación del ADR 0003 es
       exacta y no se introduce ningún parámetro cuyo único criterio sea el
       aspecto (ADR 0004). El valor histórico 1,5 se percibía "flojo" en el
       caso nominal y bajaba el umbral efectivo 0,44 mag rompiendo la ley
       perceptual compartida (Q4). Si la niebla necesita más presencia, la vía
       correcta es GAMMA_PERCEPTUAL (perceptual, no flujo) con prerregistro —
       no resubir este mando.

       Ajustable en caliente desde la consola del navegador, sin recompilar:
         BitacoraGaiaRender.fot.NIEBLA_GANANCIA_ESTETICA = 1.5;  // A/B del viejo aspecto
         BitacoraGaiaRender.fot.NIEBLA_GANANCIA_ESTETICA = 1.0;  // fotometría limpia */
    NIEBLA_GANANCIA_ESTETICA: 1.0,
    /* El recorte a cero de `pintarCumulo` (el campo no puede quitar luz) manda a
       negro el 50-70 % del campo cuando el grano se enciende y regala al cúmulo
       un 2-7 % de flujo que crece con el aumento (issue #98, medido en
       exp_sgrano con s_grano constante 0,25/0,50 a 61-250×). Se descuenta por
       ANILLO radial —la misma malla de `tablaCumulo`— reescalando lo pintado en
       cada anillo para que su flujo vuelva a ser el de sin grano (Im·sHalo).
       true en producción: hoy es inerte porque S2 real deja sGrano en 0 (ver
       test_grano_sbf.js G2), y solo actúa cuando algo enciende el grano. */
    RENORM_ANILLO_GRANO: true,
    /* Hook de arnés (issue #98): sustituye la P(ver) del grano sin tocar
       `sHalo`, que sigue leyendo `visibilidadDifusa` directo. null = ley real.
       La ley de umbral del grano no está decidida (ADR 0015); la conservación
       de flujo se comprueba forzando P(ver) = 1 con este hook, que entra por
       el mismo punto que producción, no por una copia (ADR 0008). */
    GRANO_FORZAR: null
  };
  FOT.H2C = FOT.H2C_DEFECTO; // H2c activa por defecto (validada en campo)

  /* Codificación sRGB (IEC 61966-2-1) de una luminancia relativa 0-1 al código
     0-255 que hay que escribir en el canvas. Se usa el tramo lineal de la norma
     y no el 1/2,2 a secas justo porque el problema vive en el extremo oscuro,
     que es donde las dos expresiones se separan. */
  function codigoSRGB(L) {
    if (!(L > 0)) return 0;
    if (L >= 1) return 255;
    return 255 * (L <= 0.0031308 ? 12.92 * L : 1.055 * Math.pow(L, 1 / 2.4) - 0.055);
  }

  /* Nivel de gris (0-255) del fondo de cielo. La luminancia de pantalla es
     proporcional al FLUJO del cielo —que es lo que mide una mag/arcsec²—, con
     SB_CIELO_BLANCO anclado al blanco, y se codifica en sRGB para escribirla en
     el canvas. Monótona y sin suelo duro: dos cielos distintos nunca colapsan
     en el mismo negro, solo se acercan. */
  function nivelCielo(SBe) {
    return codigoSRGB(Math.pow(10, -0.4 * (SBe - FOT.SB_CIELO_BLANCO)));
  }

  // Escalón suave (smoothstep) usado como desvanecido de visibilidad.
  function suave(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  /* ── Cadena fotométrica, compartida por TODOS los motores ──────────────────
     ctxFotometrico() concentra el cielo y la óptica: flujo del cielo, umbral de
     contraste Cmin y nivel de gris del fondo, atenuados por la pupila de salida
     (dim) y la transmisión del tubo (T).

     El fondo se pinta con la curva empinada nivelCielo() (puede ir a negro bajo
     cielos oscuros); el objeto se suma encima como INCREMENTO de contraste
     (Δmag = 2,5·log10(1 + Fobj·s / Fcielo)), que se conserva intacto. Como el
     objeto se pinta como nivelFondo + incremento, la atenuación oscurece fondo y
     objeto por igual: conserva el contraste y baja el suelo.

     AQUÍ vive el término de pupila (−2,5·log10(dim·T)). Ningún motor que produzca
     un Fobj debe volver a aplicarlo, o lo contaría dos veces. Excepción: el difuso
     con máscara (PS1 0, glow del globular 1) se codifica como luminancia y la pupila
     entra en su codificación, una sola vez, dentro de pintarFot (ADR 0057, 0059). */
  /* `thetaIntArcmin` (opcional): diámetro intrínseco del objeto en MINUTOS DE
     ARCO —la isofota μ=25 circularizada, ver ps1ThetaIntArcmin—. Solo lo usa la
     ley H2c y solo con FOT.H2C activa; sin ella se ignora y la cadena es la de
     siempre. */
  /* θ_R de la ley H2c, en minutos de arco de CIELO: la escala en la que el
     término de Ricco de Cmin vale 1 y, por tanto, la escala de integración del
     sistema visual una vez dividida por los aumentos. Vive aparte de
     ctxFotometrico porque hay quien necesita la escala sin necesitar un Cmin —el
     grano del cúmulo, que la usa para decidir SOBRE QUÉ parche se juzga—, y
     duplicarla habría dejado dos copias de la misma constante. Sin FOT.H2C no
     hay ley de tamaño: devuelve 0 y quien la use cae en su propio suelo. */
  function thetaRiccoArcmin(SBe) {
    return FOT.H2C ? Math.pow(10, FOT.H2C.THETA_R_A + FOT.H2C.THETA_R_B * SBe) : 0;
  }

  function ctxFotometrico(o, thetaIntArcmin) {
    var pOjo = o.pupilaOjo || 7, pEf = Math.min(o.pupilaSalida, pOjo);
    // veloSB (fondo agregado de un campo denso) entra aquí y TODO lo derivado
    // (SBe, Cmin, nivel de fondo, suelo de pintado) lo hereda sin ley nueva.
    var sqm = sumaSB((o.sqm != null) ? o.sqm : 21, o.veloSB);
    var T = (o.transmision > 0) ? o.transmision : TRANSMISION_DEFECTO;
    var dim = Math.pow(pEf / pOjo, 2);
    var Fcielo = Math.pow(10, -0.4 * sqm);
    var Fref = Math.pow(10, -0.4 * 21);
    var Cmin = FOT.C_MIN * Math.pow(Fref / (Fcielo * dim), FOT.C_EXP);
    // SBe = brillo superficial del cielo TAL COMO LLEGA AL OJO (mag/arcsec²),
    // ya atenuado por la pupila de salida y por la transmisión del tubo. Es el
    // "negro perceptual" de la escena: lo que pinta el fondo y contra lo que se
    // mide el contraste del halo extrapolado (ver ps1Opacidad). Se expone para
    // no recalcularlo en ningún otro sitio.
    var SBe = sqm - 2.5 * Math.log10(dim) - 2.5 * Math.log10(T);
    // Un objeto mayor en la retina se detecta con menos contraste: los aumentos
    // fijan su tamaño aparente. Aquí es donde la apertura extra se nota en los
    // objetos extensos, ya que el brillo superficial no puede subir.
    if (FOT.H2C && thetaIntArcmin > 0 && o.aumentos > 0) {
      /* Ley H2c (ver FOT.H2C). El seeing entra en cuadratura —mismo patrón que
         radioImagenEstelar (Airy+seeing)— y pone el suelo de θeff: un objeto
         bajo el seeing no gana resolución, gana la del seeing. Sin PSF aquí:
         la detección no depende de ella (invariancia F). */
      var thEff = Math.sqrt(thetaIntArcmin * thetaIntArcmin
        + Math.pow(FOT.H2C.SEEING_AS / 60, 2));
      var thR = thetaRiccoArcmin(SBe);
      var raz = 1 + thR / (thEff * o.aumentos);
      Cmin *= raz * raz;
    } else if (o.aumentos > 0) {
      Cmin *= Math.max(FOT.C_MAG_MIN, Math.min(FOT.C_MAG_MAX,
        Math.pow(FOT.C_MAG_REF / o.aumentos, FOT.C_MAG_EXP)));
    }
    /* Fcielo del PINTADO: el mismo cielo, pero sin dejar que baje del suelo de
       detección del ojo (FOT.SB_SUELO_PINTADO). Fcielo va en unidades "antes de
       la pupila", así que el tope se pone sobre SBe y se devuelve a esas
       unidades dividiendo por dim*T. Con cielos reales SBe < 27 y esto es
       exactamente Fcielo. Solo lo consume la línea que escribe el píxel; el
       umbral (Cmin, visibilidadDifusa, sbUmbralContraste) sigue con Fcielo. */
    var FcieloPintado = Fcielo;
    if (FOT.SB_SUELO_PINTADO != null && SBe > FOT.SB_SUELO_PINTADO) {
      FcieloPintado = Math.pow(10, -0.4 * FOT.SB_SUELO_PINTADO) / (dim * T);
    }
    /* La estrella no lleva esa guarda (ADR 0043, P4): una fuente puntual con
       d ≤ P_eye no pierde luz con dim, así que comprimirla con un cielo que sí
       la pierde contaba dos veces el fondo oscuro, que ya está en mlim. Su tope
       contra un cielo irreal va sobre sqm, sin dim. */
    var FcieloEstrella = (FOT.SB_SUELO_PINTADO != null && sqm > FOT.SB_SUELO_PINTADO)
      ? Math.pow(10, -0.4 * FOT.SB_SUELO_PINTADO) : Fcielo;
    return {
      Fcielo: Fcielo, FcieloPintado: FcieloPintado, FcieloEstrella: FcieloEstrella, Fref: Fref, Cmin: Cmin, dim: dim, T: T,
      SBe: SBe, nivelFondo: nivelCielo(SBe),
      rango: FOT.SB_NEGRO - FOT.SB_BLANCO
    };
  }

  // Nivel de gris del fondo de cielo (0–255). Mismo cálculo que ctxFotometrico,
  // redondeado, para quien solo necesita rellenar el lienzo.
  function nivelFondo(o) { return Math.round(ctxFotometrico(o).nivelFondo); }

  /* Píxeles a los que dibujar un lienzo que se enseña a `anchoCss` píxeles CSS
     en una pantalla de densidad `dpr`: los que de verdad tiene el hueco. Con
     720 fijos, una pantalla Retina a pantalla completa ampliaba x2 y la imagen
     salía borrosa. Todo el render sale de ctx.canvas.width (la escala, el radio
     de desenfoque, el tamaño de las estrellas), así que subirlo no descoloca
     nada; lo que sube es el coste, con el CUADRADO del lado, y por eso el techo
     lo pone quien llama: el de Gaia es solo CPU (el catálogo ya está bajado) y
     el de las placas son bytes de un servidor ajeno. El suelo de 720 es el
     tamaño con el que se ajustó el render: por debajo no se baja. */
  var TAM_LIENZO_MIN = 720;
  function tamLienzo(anchoCss, dpr, tope) {
    var px = Math.round((anchoCss || 0) * (dpr > 0 ? dpr : 1));
    return Math.max(TAM_LIENZO_MIN, Math.min(tope || TAM_LIENZO_MIN, px));
  }

  /* Desenfoque gaussiano de un array de GRISES (0–255) usando el filtro nativo
     del canvas. Ojo: recorta a 0–255, así que no sirve para arrays de flujo. */
  function desenfocar(v, radio, SIZE) {
    var c = document.createElement('canvas'); c.width = c.height = SIZE;
    var ctx = c.getContext('2d'); var im = ctx.createImageData(SIZE, SIZE); var i, j;
    for (i = 0, j = 0; j < v.length; i += 4, j++) {
      var o = Math.max(0, Math.min(255, v[j]));
      im.data[i] = im.data[i + 1] = im.data[i + 2] = o; im.data[i + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
    var c2 = document.createElement('canvas'); c2.width = c2.height = SIZE;
    var ctx2 = c2.getContext('2d', { willReadFrequently: true });
    ctx2.filter = 'blur(' + radio + 'px)'; ctx2.drawImage(c, 0, 0);
    var dd = ctx2.getImageData(0, 0, SIZE, SIZE).data;
    var out = new Float32Array(v.length);
    for (i = 0, j = 0; j < v.length; i += 4, j++) out[j] = dd[i];
    return out;
  }

  /* Realce de un detalle respecto a su entorno, con RODILLA SUAVE.

     El umbral existe para no amplificar ruido de fondo. Aplicado como corte duro
     (`|dif| > umbral ? ganancia·(|dif|−umbral) : 0`) la función es continua pero
     su PENDIENTE salta de golpe en el umbral. Sobre un degradado suave —el halo
     de un cúmulo— |dif| cruza el umbral a varios radios, y cada cruce deja un
     borde: círculos concéntricos, muy visibles con pupila de salida pequeña,
     cuando el fondo es negro y el halo es lo único en pantalla.

     Con el factor suave() la transición es C1 y, en cuanto |dif| pasa del doble
     del umbral, coincide EXACTAMENTE con la fórmula anterior: solo cambia la
     banda de detalle débil, no el realce de lo que ya destacaba. */
  var REALCE = 0.5, UMBRAL_DETALLE = 12;
  function realceDetalle(dif, ganancia) {
    var abs = Math.abs(dif), sobre = abs - UMBRAL_DETALLE;
    if (sobre <= 0) return 0;
    return ganancia * Math.sign(dif) * sobre * suave(sobre / UMBRAL_DETALLE);
  }

  /* Compresión de lo que se suma en el hueco que queda libre: u/(1 + u) con u = luz/hueco,
     la curva de Reinhard et al. 2002 (ec. 3). Con poca luz es la suma de siempre; con
     mucha se acerca al blanco sin llegar (ADR 0069). */
  function enHueco(luz, hueco) { return hueco > 0 ? luz * hueco / (hueco + luz) : 0; }

  // Adaptación local del ojo: realza el detalle respecto al entorno desenfocado.
  /* `parche` (cielo.difusoParche): con imagen de PS1 en la vista el realce solo
     aclara, y en los píxeles con luz de la imagen lo que suma se comprime en lo que
     queda hasta 255, para no quemar los objetos compactos (ADR 0069). Sin él, el de
     siempre. */
  function adaptacionLocal(v, SIZE, parche) {
    var borroso = desenfocar(v, Math.round(SIZE / 60), SIZE);
    var out = new Float32Array(v.length);
    for (var j = 0; j < v.length; j++) {
      var dif = v[j] - borroso[j];
      var gana = realceDetalle(dif, dif >= 0 ? REALCE : parche ? 0 : REALCE * FOT.REALCE_OSCURO);
      out[j] = v[j] + (parche && parche[j] > 0 ? enHueco(gana, 255 - v[j]) : gana);
    }
    return out;
  }

  /* ══════════════════ CADENA DE LA PLACA (luma 8-bit → flujo) ══════════════════
     El otro motor que produce un Fobj para pintarFot: en vez de sintetizarlo de
     un catálogo, lo estima de la LUMA de una placa fotográfica (DSS o PanSTARRS).
     Vivía dentro de la clausura del simulador, sin test, aunque son tres reglas
     numéricas con parámetros a ojo que deciden lo que se ve.
     Nada de esto es fotometría calibrada: es un mapeo heurístico luma → brillo
     superficial. Lo que los tests fijan son sus INVARIANTES (monotonía, no
     inventar luz donde no hay), no los valores. */

  /* Fusión HDR de dos placas del mismo campo: una PROFUNDA (DSS2-red, que llega a
     objetos débiles pero quema los núcleos) y una CORTA (DSS1, que conserva los
     núcleos sin saturar). Ajusta por mínimos cuadrados la recta corta → profunda
     usando solo los píxeles de la zona lineal común (luma 120-215 en la profunda,
     con señal en la corta) y, donde la profunda empieza a saturar, cede el paso a
     la corta reescalada.
     Si no hay bastantes píxeles en común (n < 500) o el ajuste sale con pendiente
     no positiva, devuelve la profunda TAL CUAL: mejor una placa buena que una
     fusión con una recta inventada. */
  function fusionarPlacas(vd, vs) {
    var sx = 0, sy = 0, sxx = 0, sxy = 0, n = 0, i;
    for (i = 0; i < vd.length; i++) {
      if (vd[i] >= 120 && vd[i] <= 215 && vs[i] > 8) {
        sx += vs[i]; sy += vd[i]; sxx += vs[i] * vs[i]; sxy += vs[i] * vd[i]; n++;
      }
    }
    if (n < 500) return vd;
    var a = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    var b = (sy - a * sx) / n;
    /* isFinite además de > 0: si los 500 píxeles comunes tienen la MISMA luma en
       la corta (una placa plana, o un error del servidor servido como imagen),
       el denominador es 0 y la pendiente sale ±Infinity, que pasa el `> 0`. Con
       ella b sale −Infinity y la fusión pinta NaN en toda la placa. Sin recta
       fiable se devuelve la profunda tal cual, que es lo que dice el rótulo. */
    if (!(a > 0) || !isFinite(a) || !isFinite(b)) return vd;
    var out = new Float32Array(vd.length);
    for (i = 0; i < vd.length; i++) {
      var t = suave((vd[i] - 210) / 40);
      out[i] = (1 - t) * vd[i] + t * Math.max(vd[i], a * vs[i] + b);
    }
    return out;
  }

  /* Regla del núcleo hundido: en los mosaicos de PanSTARRS el centro de una
     estrella brillante llega a veces vacío (el pixel saturado se marca como sin
     dato), y queda un agujero negro rodeado de halo. Si el ENTORNO está claro y el
     píxel está muy por debajo de él, se rellena con algo más que el entorno —era
     el punto más brillante, no el más oscuro—.
     PURA y probada aparte del desenfoque: la regla es el umbral, no el kernel.
     MODIFICA v y lo devuelve (el array es de PROC² floats; copiarlo no aporta). */
  function rellenarNucleo(v, entorno) {
    for (var i = 0; i < v.length; i++) {
      if (entorno[i] > 140 && v[i] < 0.5 * entorno[i]) {
        v[i] = Math.min(300, entorno[i] * 1.25);
      }
    }
    return v;
  }
  function repararNucleos(v, SIZE) { return rellenarNucleo(v, desenfocar(v, 4, SIZE)); }

  /* Flujo de objeto a partir de la luma de la placa. La luma 0-255 se lee como un
     brillo superficial entre SB_OBJ_MIN (píxel apagado) y SB_OBJ_MAX (píxel
     saturado), y de ahí a flujo con la definición de magnitud.
     Un píxel a 0 se queda a flujo 0: donde la placa no registró nada no se
     inventa luz, que es lo que separa el fondo de cielo del objeto.
     Las placas de PanSTARRS (HiPS) llegan con más rango y otra respuesta, así que
     antes pasan por una gamma y se recortan a 512. */
  function flujoDePlaca(v, esHips) {
    var Fobj = new Float32Array(v.length);
    for (var i = 0; i < v.length; i++) {
      var vi = v[i];
      if (vi > 0) {
        if (esHips) { vi = 255 * Math.pow(Math.min(vi, 512) / 255, FOT.GAMMA_HIPS); }
        var sb = FOT.SB_OBJ_MIN - (vi / 255) * (FOT.SB_OBJ_MIN - FOT.SB_OBJ_MAX);
        Fobj[i] = Math.pow(10, -0.4 * sb);
      }
    }
    return Fobj;
  }

  /* Pinta un contexto a partir de un array de FLUJO DE OBJETO por píxel (Fobj, en
     las mismas unidades que Fcielo). Cadena de contraste + adaptación local,
     compartida por todos los motores que sepan producir un Fobj: el de placas del
     simulador y las capas difusas sintéticas del Canvas-2D.
     El lienzo debe venir ya dimensionado (cuadrado). */
  /* Curva de tono y su inversa. El incremento sobre el fondo de cielo en niveles
     de pantalla es Δ = 255·2,5·log10(1 + F/Fcielo)/rango; flujoDeValor la
     invierte. Que sean inversas exactas es lo que permite meter las estrellas en
     la cadena sin mover de sitio nada que no estuviera ya saturado. */
  function valorDeFlujo(F, Fcielo, rango) {
    return 255 * 2.5 * Math.log10(1 + F / Fcielo) / rango;
  }
  function flujoDeValor(v, Fcielo, rango) {
    return Fcielo * (Math.pow(10, v * rango / (255 * 2.5)) - 1);
  }

  /* Desvanecido de un objeto extenso al acercarse al umbral de contraste del ojo.
     En las capas calibradas barre suavemente en escala logarítmica; en las placas
     conserva el desvanecido original, más abrupto, para no moverlas. */
  function visibilidadDifusa(F, Fumbral, perceptual) {
    if (!perceptual) return suave((F / Fumbral - 1) / 1.5);
    if (!(F > 0)) return 0;
    return suave((Math.log10(F / Fumbral) + FOT.UMBRAL_MARGEN) / FOT.UMBRAL_ANCHURA);
  }

  /* Mismo cálculo que `visibilidadDifusa`, salvo que un arnés puede forzar su
     salida vía `FOT.GRANO_FORZAR` (ver comentario junto al hook) sin tocar
     `sHalo`, que sigue llamando a la función de base directamente. */
  function visibilidadGrano(sgAten, Fumbral, perceptual) {
    if (typeof FOT.GRANO_FORZAR === 'function') return FOT.GRANO_FORZAR(sgAten, Fumbral, perceptual);
    return visibilidadDifusa(sgAten, Fumbral, perceptual);
  }

  /* Brillo superficial (mag/arcsec²) al que un objeto extenso llega al UMBRAL de
     detección del ojo: el flujo Fcielo·Cmin que ya calcula ctxFotometrico. Cmin
     lleva las dos vías por las que la apertura influye en una fuente extensa —la
     luminancia que llega al ojo, vía pupila de salida, y el tamaño aparente, vía
     aumentos— y ninguna de las dos toca el brillo superficial del objeto, que es
     invariante con D. Es el umbral que usa TODA capa difusa (ver
     visibilidadDifusa en pintarFot); aquí se expresa en magnitudes. */
  function sbUmbralContraste(c) { return -2.5 * Math.log10(c.Fcielo * c.Cmin); }

  /* Máscara difusa (`cielo.difusoMask`, Float32Array, centinela -1):

       mask[i] <  0  → flujo no evaluado por ningún modelo difuso propio
       mask[i] >= 0  → ya evaluado; el valor ES la t de realzarPerceptual

     Un solo array para todas las capas difusas con desvanecido propio, y el
     valor lleva información en vez de un simple sí/no: el cúmulo escribe 1
     (lineal, #535) donde pinta luz. PS1 ya no marca aquí: su luz va aparte, en
     `difusoParche` (ADR 0069). La convención vive aquí y no copiada a mano en
     cada harness. */
  function difusoMarcado(mask, i) {
    return !!(mask && mask[i] >= 0);
  }

  /* La máscara vive en el objeto `cielo` porque es el mismo que luego recibe
     pintarFot, y dura lo que el render: cada capa que llega marca sobre la
     misma. Se rellena con el centinela solo al crearla; reutilizarla sin
     limpiar es lo que se hacía y lo que se sigue haciendo. */
  function difusoMaskDe(cielo, n) {
    if (!(cielo.difusoMask && cielo.difusoMask.length === n)) {
      cielo.difusoMask = new Float32Array(n).fill(-1);
    }
    return cielo.difusoMask;
  }

  /* Luz del parche de PS1 (`cielo.difusoParche`, Float32Array, unidades de Fobj): la
     parte de Fobj que viene de la imagen, con su rampa ya aplicada. Vive donde la
     máscara y dura lo mismo. pintarFot la pinta con su contraste (ADR 0069). */
  function difusoParcheDe(cielo, n) {
    if (!(cielo.difusoParche && cielo.difusoParche.length === n)) cielo.difusoParche = new Float32Array(n);
    return cielo.difusoParche;
  }

  /* Realce perceptual de un flujo difuso: expande su nivel en pantalla con
     FOT.GAMMA_PERCEPTUAL y lo devuelve a flujo, para que la suma con la capa de
     estrellas siga siendo aditiva y los núcleos sigan comprimiendo. Devuelve el
     flujo tal cual si la gamma es 1. Ver FOT.GAMMA_PERCEPTUAL para el porqué.

     `techo` (opcional, factor máximo) nació para la IMAGEN REAL de PanSTARRS, que
     tiene luz a todos los brillos y a la que el boost inflaba hasta ×13. La imagen
     ya no pasa por aquí (ADR 0069); el techo sigue puesto en la niebla y el velo
     que se repintan bajo ella (PS1.realceMax). Sin `techo`, la cadena es la de
     siempre: las placas, los globulares y el caso de NGC 891 no se mueven. */
  function realzarPerceptual(F, Fcielo, rango, s, techo) {
    if (FOT.GAMMA_PERCEPTUAL === 1 || !(F > 0)) return F;
    // s = visibilidadDifusa ya calculada en pintarFot (0 = justo en el umbral,
    // 1 = ya totalmente visible). Sin ella (llamadas antiguas), boost completo
    // como siempre. Con ella, el boost decae hacia gamma=1 (sin boost) según
    // crece s: rescata lo que roza el umbral, no infla lo que ya se ve bien.
    // El cúmulo globular ya no usa este decaimiento: pasa t = 1 (#535).
    var t = (s == null) ? 0 : Math.max(0, Math.min(1, s));
    var gammaEfectiva = 1 + (FOT.GAMMA_PERCEPTUAL - 1) * (1 - t);
    var nivel = valorDeFlujo(F, Fcielo, rango);
    var realzado = flujoDeValor(255 * Math.pow(nivel / 255, gammaEfectiva), Fcielo, rango);
    return (techo > 0 && realzado > F * techo) ? F * techo : realzado;
  }

  /* `thetaDifusaArcmin` (opcional): escala de la capa difusa SIN máscara propia
     que haya en Fobj —hoy solo la niebla del ADR 0022—, para que su umbral se
     juzgue con la ley H2c y no con la C_MAG heredada (ADR 0023). Sin ella,
     ctxFotometrico no ve tamaño y H2c no puede entrar: ese era el bug H1, y por
     eso el argumento es explícito y no un campo de `o` que se pueda quedar
     rancio entre renders. El cúmulo (difusoMask) y el parche de PS1
     (difusoParche) no pasan por aquí: traen su desvanecido hecho con su propia θ. */
  function pintarFot(Fobj, ctx, o, estrellas, thetaDifusaArcmin) {
    var SIZE = ctx.canvas.width, n = Fobj.length;
    var c = ctxFotometrico(o, thetaDifusaArcmin);
    var canales = estrellas ? 3 : 1;
    var perceptual = !!o.perceptual && FOT.GAMMA_PERCEPTUAL !== 1;
    var salida = [new Float32Array(n), null, null];
    if (canales === 3) { salida[1] = new Float32Array(n); salida[2] = new Float32Array(n); }
    var blanco = Math.pow(10, -0.4 * FOT.SB_CIELO_BLANCO);
    for (var i = 0; i < n; i++) {
      // El desvanecido por umbral de contraste es para objetos EXTENSOS. A una
      // fuente puntual no se le aplica: su visibilidad la fija la magnitud
      // límite, que dibujar() ya ha aplicado.
      /* Píxel que ya trae su desvanecido hecho por un modelo difuso propio
         (o.difusoMask, ver difusoMarcado): sin s, y con el realce a la t que ese
         modelo haya escrito (1 en el cúmulo = lineal, #535). Si otra capa difusa
         cae en el mismo píxel, su luz entra en este trato; son unos pocos píxeles
         y ninguno decide nada. */
      var t = o.difusoMask ? o.difusoMask[i] : -1;
      var marcado = (t >= 0);
      /* Fp, la luz de la imagen de PS1, no pasa por s ni por el realce. Su
         desvanecido es la rampa de ps1Opacidad, que mide contra ESTE MISMO umbral
         (Fcielo·Cmin): pasarla otra vez por visibilidadDifusa es contar dos veces
         el mismo umbral, y entre las dos la dejaban en 0 DN sobre el cielo en
         cualquier pupila. El resto de Fobj sigue su ley de siempre. */
      var Fp = o.difusoParche ? o.difusoParche[i] : 0, resto = Math.max(0, Fobj[i] - Fp);
      var s = marcado ? 1 : visibilidadDifusa(resto, c.Fcielo * c.Cmin, perceptual);
      var difuso = resto * s;
      /* Realce perceptual del difuso: se expande su nivel en pantalla y se
         devuelve a flujo, para que la suma con las estrellas siga siendo aditiva
         y los núcleos sigan comprimiendo en vez de recortarse. Solo cuando el
         motor declara que su flujo está calibrado (o.perceptual): las placas
         entran por aquí con su heurístico y no deben tocarse. */
      if (perceptual && difuso > 0) {
        difuso = realzarPerceptual(difuso, c.Fcielo, c.rango, marcado ? t : s, o.realceMax);
      }
      /* Difuso con máscara (glow del globular, 1), imagen de PS1 y, con flujo calibrado
         (perceptual), también el sin máscara (niebla y exceso del velo, con su s):
         luminancia sumada a la del cielo con la codificación del fondo (ADR 0009),
         así cae con la pupila de salida como en la retina. Se devuelve a flujo
         equivalente para que la suma con las estrellas siga la cadena de ADR 0043
         (P4). ADR 0057 (#780), ADR 0059 (#786), ADR 0064 (#799).
         shortcut: las placas (sin perceptual) siguen la ley de contraste (dos leyes,
         ADR 0007); unificar cuando su flujo salga de catálogo y se mida su forma (#822). */
      /* La pantalla refleja luz (REFLEJO_PANTALLA) y se come el contraste de lo que
         va cerca del negro. La imagen de PS1 lo recupera: su contraste con el cielo,
         Fp/Fcielo, se conserva sobre ese reflejo, comprimido en lo que queda hasta el
         blanco para que un objeto compacto no se queme (ADR 0069, #856). */
      if (Fp > 0 || ((marcado || perceptual) && difuso > 0)) {
        var base = (c.Fcielo + difuso) * c.dim * c.T / blanco;
        var dn = codigoSRGB(base + enHueco(Fp * (c.dim * c.T / blanco + FOT.REFLEJO_PANTALLA / c.Fcielo), 1 - base));
        difuso = dn > c.nivelFondo ? flujoDeValor(dn - c.nivelFondo, c.FcieloPintado, c.rango) : 0;
      }
      for (var ch = 0; ch < canales; ch++) {
        var F = difuso;
        if (estrellas) {
          var v = estrellas[i * 3 + ch];
          /* BUG (contaminación lumínica): v ya es un valor de pantalla (el
             alpha-ramp de dibujar(), calibrado contra mlim, no contra el
             cielo de ESTA escena). Si aquí se invierte con c.Fcielo -el de la
             escena actual- y dos líneas más abajo se vuelve a pasar por
             valorDeFlujo con ese MISMO c.Fcielo, las dos conversiones son
             funciones exactamente inversas y se cancelan: v llega intacto
             pase lo que pase con la contaminación, así que su contraste
             sobre nivelFondo nunca decrece y una estrella se ve IGUAL de
             marcada da igual lo mal que esté el cielo -y como nivelFondo sí
             sube con la contaminación, ese contraste fijo se vuelve más
             visible sobre un fondo claro que sobre uno negro: parece que
             "aparecen" estrellas nuevas al empeorar el cielo.
             Arreglo: invertir v contra un cielo de REFERENCIA fijo (Fref,
             sqm=21, el mismo que ya usa Cmin más arriba) en vez del de la
             escena. Así v dejar de ser un número de pantalla y pasa a ser un
             flujo real comparable a Fcielo; el valorDeFlujo de más abajo, con
             el Fcielo de la escena, SÍ comprime el contraste cuando el cielo
             actual es más brillante que la referencia -y lo expande cuando es
             más oscuro-, en vez de cancelarse siempre. */
          if (v > 0) F += flujoDeValor(v, c.Fref, c.rango);
        }
        /* El difuso, sobre FcieloPintado; lo que la estrella añade encima, sobre
           FcieloEstrella (ADR 0043, P4). Si son el mismo cielo, es
           valorDeFlujo(F, Fcielo) de siempre. */
        salida[ch][i] = c.nivelFondo + (c.FcieloEstrella === c.FcieloPintado
          ? valorDeFlujo(F, c.FcieloPintado, c.rango)
          : valorDeFlujo(difuso, c.FcieloPintado, c.rango)
            + valorDeFlujo(F, c.FcieloEstrella, c.rango) - valorDeFlujo(difuso, c.FcieloEstrella, c.rango));
      }
    }
    var im = ctx.createImageData(SIZE, SIZE), k, j;
    if (canales === 1) {
      var final = adaptacionLocal(salida[0], SIZE, o.difusoParche);
      for (k = 0, j = 0; j < n; k += 4, j++) {
        var g = Math.max(0, Math.min(255, final[j]));
        im.data[k] = im.data[k + 1] = im.data[k + 2] = g; im.data[k + 3] = 255;
      }
    } else {
      /* La adaptación local se calcula sobre la LUMINANCIA y su corrección se
         aplica igual a los tres canales: así realza el detalle sin desviar el
         color de las estrellas, y con un solo desenfoque en vez de tres. */
      var lum = new Float32Array(n);
      for (j = 0; j < n; j++) lum[j] = (salida[0][j] + salida[1][j] + salida[2][j]) / 3;
      var adaptada = adaptacionLocal(lum, SIZE, o.difusoParche);
      for (k = 0, j = 0; j < n; k += 4, j++) {
        var delta = adaptada[j] - lum[j];
        im.data[k] = Math.max(0, Math.min(255, salida[0][j] + delta));
        im.data[k + 1] = Math.max(0, Math.min(255, salida[1][j] + delta));
        im.data[k + 2] = Math.max(0, Math.min(255, salida[2][j] + delta));
        im.data[k + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0); return true;
  }

  /* ── Fondo agregado de campos densos (ADR 0014 fase 2) ──
     En un campo denso el proxy trunca a las 40 000 más brillantes y manda en la
     clave `fondo` los momentos de la banda truncada, agregados por el TAP
     ({corte, n, flujo, m2, rad}; flujo en unidades de una estrella G=0, rad =
     radio del círculo agregado en grados). Esa luz es físicamente relevante
     (en M7, SB ~21 mag/arcsec², más brillante que un cielo oscuro) y NO debe
     desaparecer por el límite computacional: entra como VELO uniforme, es
     decir, como cielo extra (`veloSB` en el objeto cielo). Aproximaciones
     asumidas: uniforme sobre el campo (velo estadístico, sin estructura) y
     G ≈ V frente a la escala del sqm. */

  // SB media del velo (mag/arcsec²) a partir del fondo del proxy, o null.
  function veloSB(fondo) {
    if (!fondo || !(fondo.flujo > 0) || !(fondo.rad > 0)) return null;
    return -2.5 * Math.log10(fondo.flujo / (Math.PI * Math.pow(fondo.rad * 3600, 2)));
  }

  // Suma fotométrica de dos brillos superficiales: los FLUJOS se suman.
  function sumaSB(sb, velo) {
    if (velo == null) return sb;
    return -2.5 * Math.log10(Math.pow(10, -0.4 * sb) + Math.pow(10, -0.4 * velo));
  }

  /* ── Magnitud límite (método del umbral, Torres Lapasió) ── */
  function magLimite(o) {
    var SB0T = fondoMagLimite(o);
    if (SB0T == null) return null;
    var D = o.apertura, MAG = o.aumentos;
    var t = (o.transmision > 0) ? o.transmision : TRANSMISION_DEFECTO;
    // Apertura efectiva: si la pupila de salida (d_ep = D/MAG) supera la del ojo,
    // el ojo recorta el haz y se desperdicia apertura → D_eff = D·min(1, d_eye/d_ep).
    // Solo en la captación de luz (D²). El fondo SB0T se congela aparte en
    // d = P_eye (fondoMagLimite, #549): son dos términos distintos, sin doble recorte.
    var dEye = o.pupilaOjo || 7;
    var Deff = D * Math.min(1, dEye / (D / MAG));
    return -22.81 + 1.792 * SB0T - 0.02949 * SB0T * SB0T + 2.5 * Math.log10(Deff * Deff * t);
  }

  // SB0T de magLimite: fondo tras el ocular (Ec. 5 de Torres Lapasió) con su
  // suelo y su techo. Aparte para que los harness lo lean sin copiar la ley.
  function fondoMagLimite(o) {
    var D = o.apertura, MAG = o.aumentos;
    var t = (o.transmision > 0) ? o.transmision : TRANSMISION_DEFECTO;
    if (!(D > 0) || !(MAG > 0)) return null;
    // El velo de un campo denso es cielo extra: empeora el límite igual que
    // cualquier fondo más brillante (ver Fondo agregado más arriba).
    var sqm = sumaSB((o.sqm != null) ? o.sqm : 21, o.veloSB);
    /* Corte de fondo cero (Q2 del ADR-0030), Ec. 70 de Crumey 2014:
         d0 = p·√(10⁻⁵·F_t / B)
       es la pupila de salida en la que el fondo que llega al ojo cae al nulo
       de 10⁻⁵ cd/m² (FOT.SB_FONDO_NULO en mag/arcsec²; el punto cero se
       cancela y queda d0 = p·10^(−0,2·(SB_FONDO_NULO − sqm))/√t). Con d < d0
       el fondo se congela en el que hay en d0: subir aumentos ya no sube el
       límite. Solo congela el FONDO; la apertura efectiva de magLimite sigue
       con el aumento real, así que cuando d0 > p (cielos más oscuros que
       ~25) un cielo mejor no puede enseñar menos estrellas.
       Prerregistro: simulador_ocular/docs/experimentos/prerregistro_corte_crumey.md. */
    /* Con d > P_eye el ojo recorta el haz y el fondo ya no se aclara: se
       congela en el de d = P_eye (#549). La Ec. 5 lleva su 7,5 mm propio y sin
       esto se saturaba en 7,5/√t, no en P_eye: mlim caía 0,21 mag de más. Va
       antes del min de Crumey para no deshacer su plano cuando d0 > P_eye. */
    var MAGfondo = Math.max(MAG, D / (o.pupilaOjo || 7));
    if (FOT.SB_FONDO_NULO != null) {
      var d0 = (o.pupilaOjo || 7) * Math.pow(10, -0.2 * (FOT.SB_FONDO_NULO - sqm)) / Math.sqrt(t);
      MAGfondo = Math.min(MAGfondo, D / d0);
    }
    var SB0T = sqm + 5 * Math.log10(7.5 * MAGfondo / (D * Math.sqrt(t)));
    /* Suelo = SB0 (el ocular no oscurece el fondo por debajo del de ojo
       desnudo) y techo = 27, el suelo de detección del ojo de Torres Lapasió
       (Q1, LM 8,5). Era el corte de fondo cero hasta #342; con
       FOT.SB_FONDO_NULO activo ese corte lo pone la Ec. 70 de arriba y este
       techo solo actúa con cielos de sqm > 27. Con sqm > 27 los dos se contradicen y gana el TECHO. El orden
       importa —`max(sqm, min(27, …))` deja que el max deshaga el min— y con él
       SB0T se salía del dominio del ajuste de Torres Lapasió: la parábola de la
       Ec. 6 tiene el vértice en 30,4, así que con sqm 40 el límite caía a 14,5,
       por debajo del de un cielo de sqm 21. Ver test_difuso.js §9b. */
    SB0T = Math.min(27, Math.max(sqm, SB0T));
    return SB0T;
  }

  /* ── Ajustes del render (idénticos a GAIA_CFG del simulador) ── */
  var CFG = {
    /* Halo del sprite: dCore = 1/(1+blur) fija cuánto del radio es núcleo duro
       frente a borde difuso. Antes era un valor único para toda estrella, así
       que hasta la más tenue del límite salía con el mismo borde suave que
       Sirio. Ahora depende del brillo ABSOLUTO (reusa alfaAureola, que ya está
       calibrada por flujo + apertura, no por mlim: el halo es un fenómeno físico
       del fotón, no de lo que ese equipo concreto es capaz de detectar).
       blur = el tope (estrellas brillantes); blurMin = el suelo (al límite). */
    blur: 1.1, blurMin: 0.15,
    /* Banco del globular (#583): si en el cono pasa de techoBanco filas, se
       sirve como la segura del proxy, las topBanco más brillantes y el resto
       como fondo. Son GAIA_TECHO_FILAS y GAIA_MAX_ROWS de gaia_proxy.php. */
    techoBanco: 175000, topBanco: 40000,
    // Ver fraccionFlujo(): potencia que levanta la fracción de flujo compartida
    // por blur y saturación de color para brillos medios (cúmulos típicos),
    // sin tocar los extremos ni la calibración de aureolaAlfaMax/AlfaK.
    fraccionGamma: 0.35,
    // Margen (mag) por debajo del límite de detección al que aparece el color.
    // Ver color: antes era CFG.magColor fijo, así que un 24" no mostraba color
    // más allá de lo que mostraba un 4" con el mismo cielo. El umbral de color SÍ
    // depende del equipo -como la propia detección-, así que ahora se mide desde
    // `mlim` (que ya integra apertura, aumentos, transmisión y cielo) en vez de
    // ser una magnitud absoluta.
    margenColorMag: 4.5, tinteNucleo: 0.8,
    // capaEstrellas sin lienzo: disco y aureola por área (#664); glow y espigas, centrados en un
    // vértice de píxel (#808). false: todo por el lienzo, como antes (diagnóstico).
    rasterArea: true,
    // Submuestras por lado de la huella de 2×2 px de rasterizarEstrella; par (#807, ADR 0043 § Enmienda #807 (2); huella, #810).
    subRaster: 4,
    // Tope de valor de capa de rasterizarEstrella: el de 'lighter' en un lienzo de 8 bits. Infinity solo para diagnóstico (#546).
    topeCapa: 255,
    // Núcleo de estrella de carbono: tinteNucleo normal (0.8) mezcla 80% color +
    // 20% blanco, y a magnificaciones altas Rtot es tan chico que ese núcleo
    // ocupa casi todo el disco -"corazón blanco" reportado (2026-08-01, V Aql,
    // 475x)-. Para estas SÍ importa que el color domine el centro: casi sin
    // blanqueo.
    tinteNucleoCarbono: 0.95,
    carbono: { bprpOffset: 0.9, bprpMin: 3.0 },
    /* Suelo de visibilidad del tamaño de estrella, en píxeles de lienzo (antes de
       la escala del campo aparente y del halo del blur). Las más brillantes
       crecen por encima de este mínimo -convención de atlas, así se ve la
       imagen a través del ocular-, pero el crecimiento NO reabre el bug de los
       pares apretados: ese recorte lo sigue haciendo el `sep` más abajo, que
       gana siempre que hay doble de por medio, se dibuje del tamaño base que
       se dibuje. Ver simulador_ocular/notas-separacion-dobles-dibujo.md.
       El crecimiento es proporcional al FLUJO ABSOLUTO de la estrella
       (factorApertura·10^-0,4g, misma fórmula que alfaAureola/blurEstrella),
       no a lo lejos que está de mlim: probado con "delta relativo a mlim" y
       descartado -con un mlim bajo (equipo de poco aumento) casi TODO el campo
       queda a pocas magnitudes de su propio límite y "engorda" en bloque, no
       solo las pocas estrellas realmente brillantes de un cúmulo. Con flujo
       absoluto, una mag 12 se queda puntual da igual el mlim del equipo -solo
       crecen las que de verdad son brillantes-, y un aperture mayor SÍ muestra
       más gorda la MISMA estrella (más fotones recogidos), que es lo que se
       quería conservar. */
    radioSuelo: 2.0,
    /* Cuánto engorda una estrella por su brillo. Es convención de atlas, no
       física: el disco real (Airy+seeing) es el mismo para todas las del campo,
       y el tope lo alcanza cualquier estrella a simple vista, así que de ahí
       hacia arriba TODAS se dibujan iguales. 40/8,0 dejaba a las brillantes en
       3,8× el radio de una del límite —bolas, no estrellas—; con 24/6,0 el
       extremo brillante adelgaza un 25 % y la escala baja a 2,9×, mientras las
       débiles (que viven en radioSuelo) se quedan donde estaban. #751 sube a
       30/6,8: en el ocular las intermedias (g 6-11) se ven más gruesas. Los
       techos los fija la sección 11 de scripts/test_estrella_fisica.js
       (ADR 0043, enmienda #751). */
    radioSueloMag: 30,      // escala del término extra sobre el flujo relativo, elevado a radioSueloExp
    radioSueloExp: 0.5,
    radioSueloMax: 6.8,    // tope de seguridad; en la práctica solo lo tocan objetos extremos (Venus, la Luna...)
    brillo: 1.0,
    /* ponytail: suelo de opacidad por estrella, SIN conciencia de densidad. En
       un campo disperso evita que la más débil se apague del todo; en un campo
       MUY rico (miles de estrellas al límite, tipo NGC 2158) el 'lighter'
       aditivo las suma y el suelo × recuento puede superar a un cúmulo cercano
       con pocas estrellas brillantes. Mantenlo bajo (probado hasta 0.02–0.05);
       si un campo extremo lo sigue rompiendo, la mejora real es ponderar este
       suelo por densidad local (o quitarlo y fiar la visibilidad solo al
       tamaño, que ya tiene su propio suelo en radioSuelo). */
    alfaMin: 0.05,
    /* A/B del alpha del disco (ver alfaEstrella): false = rampa histórica
       anclada a mlim; true = flujo absoluto por la cadena fotométrica común. */
    alfaPorFlujo: false,
    // Rango de magnitudes (por debajo del límite) que recorre el alpha de 0 a 1.
    // FIJO, no escala con apertura: la detectabilidad es contraste relativo a mlim
    // (Weber-Fechner), y mlim ya integra la apertura. Probado y confirmado: 12 da
    // aspecto más realista que valores más bajos (ver feedback_verify... memoria:
    // ensanchar esto para saturar antes a las estrellas brillantes de un campo
    // concreto "engorda" TODO el campo -la mayoría de estrellas tenues también
    // se acercan más rápido a alfaMin/saturación-, no es la corrección correcta.
    //
    // DERIVADO, no un número suelto: era 12 a ojo, y `flujoDeValor()` lee ese
    // mismo intervalo 0-1 como FOT.SB_NEGRO-SB_BLANCO = 11,5 mag. Con 12 la
    // rampa mete 12 magnitudes donde la conversión de vuelta espera 11,5, así
    // que cada magnitud real se pintaba como 0,958: el salto de brillo entre
    // dos estrellas salía comprimido un 4 % por magnitud (mag 8 vs mag 10 daba
    // 5,84x en vez de 6,31x). La aureola, que usa 10^(-0,4g) directo sin rampa,
    // sí daba 6,31x -disco y aureola de la MISMA estrella en escalas distintas.
    // Igualadas, el render es lineal en flujo por construcción y el salto entre
    // dos magnitudes no depende del equipo (el mlim se cancela al restar).
    // Son la misma cantidad física: cuántas magnitudes caben en los 0-255 de la
    // pantalla. Si se toca SB_NEGRO/SB_BLANCO, esto acompaña solo.
    rangoBrillo: FOT.SB_NEGRO - FOT.SB_BLANCO,
    /* Rama C (ADR 0019). Cuántas magnitudes por debajo de mlim pintan BLANCO en
       el disco de una estrella. Nace valiendo `rangoBrillo` -producción no se
       mueve ni un bit-, pero es un número DISTINTO y por eso tiene nombre
       propio: `rangoBrillo` es el rango de la CADENA (lo que `flujoDeValor`
       espera al releer la capa en pintarFot), y esto es la PENDIENTE DEL
       PINTADO.
       Separarlos es lo único que mueve el nivel en pantalla de una estrella.
       Con la lectura emparejada a la pendiente las dos conversiones son
       inversas exactas y la pendiente se cancela: el nivel final no cambia
       (medido, test_alfa_magblanco.js T2). Como pintarFot lee con `c.rango`
       FIJO, el flujo codificado queda Fref·(10^(0,4·Δmag·rango/magBlanco) − 1)
       y el nivel sobre el fondo va ~como 255·Δmag/magBlanco: bajar esto aclara
       TODO el campo de estrellas.
       El precio, medido: (a) el disco deja de estar en la misma escala de flujo
       que la aureola (que usa 10^(-0,4g) directo), y (b) por debajo del margen
       (mlim − g) de la estrella más brillante, esa estrella satura a 1 y deja
       de responder a la apertura -ahí falla el guardián test_alfa_apertura.js-.
       El valor es una calibración contra notas de observación, no una
       constante física: `node scripts/harness_alfa_estrellas.js <objeto> ... --blanco`
       imprime el barrido. 9,5 es el elegido tras ese A/B contra las notas de
       NGC 1245 / NGC 1664 / NGC 2266; queda justo por encima del margen
       (mlim − g) de la más brillante con el 18", que es donde empieza a quemar
       el pico y a perderse el orden de brillos del cúmulo. */
    magBlanco: 9.5,
    /* Exponente β de la ley de potencia de Stevens para el brillo PERCIBIDO de
       una fuente puntual (ver rampaEstrella y ADR 0019). La rampa del disco es
       (10^(0,4·β·(mlim−g)) − 1)/(10^(0,4·β·magBlanco) − 1):
         β=0   → límite lineal de Fechner, (mlim−g)/magBlanco (producción actual);
         β≈0,5 → exponente clásico de Stevens para fuente PUNTUAL (0,33 extensa),
                 hunde el extremo tenue y expande el contraste con las brillantes.
       Base física (Stevens 1957/1961; Naka-Rushton 1966; Crumey 2014 MNRAS para
       la visibilidad de puntuales), no un número estético: el valor de producción
       se decide con el A/B de harness_alfa_estrellas.js --beta contra las notas,
       igual que magBlanco. β=0 deja el render bit a bit como estaba. */
    alfaBeta: 0,
    /* El glow de las estrellas por debajo de la magnitud límite es lo que da
       textura al halo de un globular, así que va calibrado en las mismas unidades
       aparentes: ~1,4 px de radio en pantalla. Su intensidad en g=mlim ANCLA a
       alfaMin (ver dibujar()): no lleva constante propia porque si las dos
       ramas (resuelta/no resuelta) no coinciden exactamente en el cruce, una
       estrella salta de alfaMin a un valor mayor justo al cruzar mlim -viendo
       más contaminación, más estrellas cruzan ese límite hacia abajo y se ven
       "aparecer" más brillantes en vez de apagarse. */
    glowRadio: 5.0,
    /* Corte de invisibilidad del glow: por debajo de este alpha no se dibuja.
       0,004 daba ~2,74 mag de cola y se comía casi todo el catálogo Gaia de
       ENTONCES (tope fijo 17,0 para cualquier apertura): un 8" y un 20"
       acababan viendo el mismo número de estrellas. 0,02 la recortó a ~1 mag.
       Desde entonces el tope de catálogo subió a 20,0 y magConsultaGaia() ya
       escala con la apertura real (18" pide 18,3; 6" pide 15,9) -hay margen de
       sobra bajo el tope incluso con cola más larga-, así que el recorte a 1
       mag ya no hace falta para separar aperturas: solo dejaba pobre el
       granulado de campos densos (cúmulos globulares), con muy pocas
       estrellas por debajo de mlim visibles como textura. 0,006 amplía la cola
       a ~2,3 mag (18" queda en 19,6, sigue bajo el tope de 20 con margen).
       ponytail: valor artístico, ajustar si un campo real sigue viéndose
       pobre o si una apertura extrema roza el tope de 20. Ver
       magConsultaGaia(), misma constante decide cuánto pedir a Gaia. */
    glowCorte: 0.006,
    /* Campo aparente (grados) al que corresponde radioSuelo tal cual: con un ocular
       de este campo el suelo sale a su tamaño nominal, y con uno más estrecho sale
       proporcionalmente mayor en el lienzo. Ver escalaEstrellas() para el por qué.
       Es la perilla del tamaño de estrella a aumentos normales, donde manda el
       suelo; con 60 las estrellas de un globular salen a ~1,8 px de radio en
       pantalla. Subirla las engorda a todas por igual. */
    escalaMagAfov: 60,
    /* Radio del primer anillo oscuro del disco de Airy: 1,22·λ/D en segundos de
       arco, con λ = 550 nm (el verde al que el ojo adaptado es más sensible), ya
       convertido para recibir la apertura en mm. */
    airyArcsec: 138.4,
    /* Seeing en segundos de arco (FWHM). Perilla del sitio y de la noche: 2″ es un
       cielo decente, 1″ excepcional, 4-5″ una noche mala. Con apertura grande es
       esto —y no la óptica— lo que fija el tamaño de la estrella. */
    seeingArcsec: 2.0,
    /* Tope del suelo SOLO para las dos componentes de una doble catalogada (ver
       radioEstrella): a poco aumento el suelo manda igual que en cualquier otro
       campo, pero según sube el aumento y el hueco en pantalla crece, el suelo se
       recorta a esta fracción de ese hueco para no comérselo entero. Es la parte
       de radioSuelo que SÍ decrece con el aumento -el resto (cúmulos, campo
       suelto) se queda exactamente igual que antes, porque no traen `sep`-. Ver
       simulador_ocular/notas-separacion-dobles-dibujo.md. */
    margenSuelo: 0.33,
    radioSueloMin: 0.5,   // px: ni recortado por margenSuelo desaparece del todo
    /* Aureola de dispersión (glare) alrededor de estrellas resueltas muy
       brillantes: dispersión óptica + difusión intraocular, no el anillo de
       difracción (ese queda fuera, ver notas-separacion-dobles-dibujo.md).
       Proporcional al flujo absoluto de la estrella (no al límite del
       equipo, a diferencia del glow de las no resueltas): mismo aspecto en
       cualquier telescopio para la misma estrella. Sin corte duro de
       magnitud -se apaga sola, 10^(-0,4·mag)-, con un techo de intensidad
       para que nunca parezca un disco sólido. aureolaAlfaK/Max son perillas
       nuevas sin más anclaje que "Sirio/Vega asoman aureola visible pero
       translúcida, Albireo A ya casi no". */
    aureolaRadio: 14.0,
    aureolaAlfaK: 2.0,
    aureolaAlfaMax: 0.35,
    // Apertura (mm) a la que está calibrado aureolaAlfaK: la aureola representa luz
    // dispersada, proporcional a lo que recoge el objetivo (∝ D²), así que se escala
    // por (apertura/aureolaAperturaRef)². Sin dato de apertura, factor 1 (sin cambio).
    aureolaAperturaRef: 200,
    /* #666: por encima del tope (aureolaAlfaMax) la aureola crece en RADIO,
       r = aureolaRadio·√exceso, comprimido sin codo a partir de este umbral.
       En unidades de aureolaRadio (lienzo 720 px, AFOV escalaMagAfov), no en
       px de lienzo: ver radioAureola() y ADR 0043 § «Prerregistro», L666-3. */
    aureolaUmbral: 28,
    /* longRef son los px de brazo de una estrella justo en magMax, y la ley que
       lo estira es L ∝ √flujo = 10^(0,2·(magMax − g)) -ver dibujarSpikes-, no
       la rampa lineal en magnitud de antes (longMag, retirada): la envolvente
       del sinc² del brazo cae como 1/u², así que la espiga llega hasta donde esa
       cola supera el umbral y multiplicar el flujo por 10 la alarga √10, no 10.
       6 es la perilla del conjunto: toda la curva a la vez, conservando la ley
       (8,5 clavaba una mag 5 en los 85 px de la rampa anterior, pero en pantalla
       salían demasiado largas). De ahí arriba la potencia hace lo que la rampa
       no hacía: separar de verdad a las dos o tres brillantes del campo. longMax
       320 solo muerde por debajo de mag 1,5 -Vega, Sirio, Arturo-, que es donde
       el brazo ya cruzaría el lienzo.
       Lo fijan las secciones 3 y 4 de scripts/test_dobles_spikes.js. */
    spikes: {
      magMax: 10, rango: 5, brazos: 4, angulo: 0,
      longRef: 6, longMax: 320, grosor: 3, lobulos: 2, intensidad: 0.8
    }
  };


  /* Cuánto por debajo de mlim sigue habiendo glow visible (mag), derivado del
     MISMO par de constantes que decide el corte en dibujar(): así la consulta
     y el render siempre están de acuerdo en qué profundidad hace falta. */
  function colaGlowMag() {
    return -2.5 * Math.log10(CFG.glowCorte / CFG.alfaMin);
  }

  /* Profundidad de consulta a Gaia para un equipo dado: el mlim que ese equipo
     alcanza bajo el cielo más oscuro que admite la UI, más la cola de glow, más
     un margen de seguridad. El sqm sigue fijado al extremo oscuro para cubrir
     todo el rango del slider sin re-consultar.

     El AUMENTO, en cambio, entra de verdad. Antes se pasaba `1e6` (el techo del
     tubo, donde Deff y SB0T ya saturan) con la idea de no re-consultar al mover
     el slider; el precio era pedir la profundidad de 400x cuando se está a 66x.
     Y como campo ancho implica pocos aumentos, esa profundidad de más caía
     justo sobre el radio más grande: en M7 (rad 0,89°, hacia el bulbo) la
     consulta pedía Gmag<=19,6 -2,76 millones de estrellas que el TAP tiene que
     ORDENAR- para devolver, tras el TOP, exactamente las mismas 40000 filas
     hasta G=15,18 que devuelve pidiendo Gmag<=15,5. 28 s contra 4,7 s por el
     mismo dato, y con los DOS proveedores agotando su timeout ("Query timed
     out" en GAVO) el proxy devolvía 502.

     Re-consultar al cambiar de ocular no cuesta: más aumento es campo más
     pequeño, o sea radio menor, o sea consulta más barata aunque sea más
     profunda. `aumentos` ausente conserva el comportamiento del techo. */
  function magConsultaGaia(apertura, transmision, aumentos) {
    var mag = (aumentos > 0) ? aumentos : 1e6;
    var techo = magLimite({ apertura: apertura, aumentos: mag, transmision: transmision, sqm: GAIA_SQM_MAS_OSCURO });
    if (techo == null) return GAIA_MAG_DEFECTO;
    return Math.max(GAIA_MAG_MIN, Math.min(GAIA_MAG_TOPE, techo + colaGlowMag() + 0.3));
  }

  /* ── Niebla sub-mlim de un campo ordinario (ADR 0022) ──
     Tercer caso del invariante de conservación: en un globular la población
     sub-m_res entra como <I>(r)=Σ·S1campo (ADR 0012) y en un campo denso la
     banda truncada entra como veloSB (ADR 0014), pero en el campo ordinario
     las estrellas catalogadas con g > mlim + colaGlow se descartaban enteras
     (dibujar(): aGlow < glowCorte) y su flujo no iba a ningún sitio. Aquí esa
     banda perdida se acumula en el campo difuso repartiendo cada estrella con un
     núcleo tienda a la escala de Ricco en cielo (θ_R/aumentos, la escala de
     integración del ojo: por debajo de ella el ojo no resuelve estructura, así
     que suavizar ahí no borra nada real), y pintarFot la juzga con el Cmin de
     siempre. Nada de rejilla de celdas: una rejilla pinta cuadrados de borde
     duro y fase arbitraria, y ese escalón SÍ es estructura visible. Cortes
     disjuntos por construcción: (mlim, mlim+cola] es del glow, (magConsulta,∞)
     del veloSB. Los cúmulos globulares NO pasan por aquí (su sub-umbral ya lo
     conserva S1campo; sumar el catálogo encima sería doble conteo).
     Prerregistro y medida: harness_niebla_abiertos.js — la mancha es real en
     M11/NGC 7789 (exceso local sobre el campo) y nula en Pléyades/NGC 1664.
     Devuelve el flujo total enrutado SIN el parche estético (unidades de
     estrella V=0, #579): el contador sigue siendo fotometría real, y lo que se
     desvía de ella es solo lo pintado. Ver FOT.NIEBLA_GANANCIA_ESTETICA. */
  /* Escala a la que la niebla se suaviza Y se juzga: θ_R(SBe) proyectada al
     cielo (ADR 0023). Es la misma regla que ya usa el grano SBF en
     pintarCumulo —el término de Riccò vale 1 justo ahí—, y aquí además es la
     escala del propio núcleo tienda: por debajo de ella la capa no tiene
     estructura que juzgar. Vive aparte para que la use quien suaviza
     (nieblaCampo) y quien decide el umbral (pintarFot) sin dos copias, y para
     que el harness la importe en vez de reimplementarla (ADR 0008). */
  function thetaNieblaArcmin(cielo) {
    if (!(cielo && cielo.aumentos > 0)) return 0;
    return thetaRiccoArcmin(ctxFotometrico(cielo).SBe) / cielo.aumentos;
  }

  /* Ganancia del parche estético de la niebla (FOT.NIEBLA_GANANCIA_ESTETICA).
     Se lee en cada render, no se cachea, para que valga cambiarla por consola. */
  function gananciaNiebla() {
    var k = FOT.NIEBLA_GANANCIA_ESTETICA;
    return (k > 0) ? k : 1;
  }

  function nieblaCampo(difuso, estrellas, o) {
    if (!FOT.H2C) return 0;                 // la vía C_MAG no tiene ley de tamaño
    var thSkyArcmin = thetaNieblaArcmin(o.cielo);
    if (!(thSkyArcmin > 0)) return 0;
    var SIZE = o.size;
    var escv = SIZE / (o.arcmin / 60);      // px por grado
    var hPx = Math.max(1, (thSkyArcmin / 60) * escv);   // semiancho del núcleo
    var corte = o.mlim + colaGlowMag();     // por debajo ya lo pinta el glow
    var cos0 = Math.cos(o.dec0 * Math.PI / 180);
    var asPorPx = (o.arcmin * 60) / SIZE;
    var areaPxAs2 = asPorPx * asPorPx;
    var wx = new Float64Array(2 * Math.ceil(hPx) + 1), wy = new Float64Array(wx.length);
    var total = 0, total2 = 0;   // Σf y Σf² (segundo momento SBF, épica #330)
    /* Momento de segundo orden de la niebla, para su ESCALA DE JUICIO (R50,
       ADR 0023 v2). Se acumula en la misma pasada: Σf, Σfx, Σfy y Σf(x²+y²),
       que dan ⟨r²⟩ sin necesitar el centroide de antemano ni una segunda
       vuelta. Es la escala a la que se juzga, NO a la que se suaviza: el
       núcleo tienda sigue siendo θ_R/M (por debajo de ahí no hay estructura),
       y esto solo decide con qué Cmin se mira lo ya suavizado. */
    var mx = 0, my = 0, mr2 = 0;
    for (var i = 0; i < estrellas.length; i++) {
      // En V, como el glow de planEstrellas (#579): si no, una fila con
      // G ≤ corte < V no la pintaría ninguno de los dos.
      var g = magVGaia(estrellas[i]);
      if (!(g > corte)) continue;
      var x = SIZE / 2 - (((estrellas[i][0] - o.ra0 + 540) % 360) - 180) * cos0 * escv;
      var y = SIZE / 2 - (estrellas[i][1] - o.dec0) * escv;
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
      var f = Math.pow(10, -0.4 * g);
      total += f;                           // el total devuelto es el flujo REAL
      total2 += f * f;                      // Σf²: varianza SBF (Q2), real sin parche
      mx += f * x; my += f * y; mr2 += f * (x * x + y * y);
      f *= gananciaNiebla();                // ...y lo pintado lleva el parche
      /* Reparto en tienda separable de semiancho hPx: los pesos se normalizan
         a 1 en cada eje, así que el flujo se conserva EXACTO incluso cuando el
         núcleo se sale del lienzo (lo que sobresale se reparte hacia dentro en
         vez de perderse). */
      var x0 = Math.max(0, Math.ceil(x - hPx)), x1 = Math.min(SIZE - 1, Math.floor(x + hPx));
      var y0 = Math.max(0, Math.ceil(y - hPx)), y1 = Math.min(SIZE - 1, Math.floor(y + hPx));
      var sx = 0, sy = 0, px, py;
      for (px = x0; px <= x1; px++) { var w = 1 - Math.abs(px + 0.5 - x) / hPx; if (w < 0) w = 0; wx[px - x0] = w; sx += w; }
      for (py = y0; py <= y1; py++) { var v = 1 - Math.abs(py + 0.5 - y) / hPx; if (v < 0) v = 0; wy[py - y0] = v; sy += v; }
      if (!(sx > 0) || !(sy > 0)) { if (difuso) difuso[Math.floor(y) * SIZE + Math.floor(x)] += f / areaPxAs2; continue; }
      var k = f / (sx * sy * areaPxAs2);
      for (py = y0; py <= y1; py++) {
        var fila = py * SIZE, ky = wy[py - y0] * k;
        if (ky <= 0) continue;
        for (px = x0; px <= x1; px++) { if (difuso) difuso[fila + px] += wx[px - x0] * ky; }
      }
    }
    o.thetaJuicioArcmin = thetaJuicioNiebla(thSkyArcmin, total, mx, my, mr2, asPorPx);
    o.sumaF2 = total2;                      // Σf², para N_eff y la coherencia Q2/Q3
    return total;
  }

  /* Escala a la que se JUZGA la niebla (ADR 0023 v2): max(θ_R/M, R50), con R50
     estimado del momento de segundo orden del flujo, no de un percentil
     ordenado —mismo resultado en O(n) y sin guardar la lista—. El 0,832 es
     exacto para una gaussiana 2D (R50 = σ√(2·ln2), ⟨r²⟩ = 2σ²) y es una
     HIPÓTESIS DE FORMA declarada: un perfil más picudo tiene un R50 real menor
     que este estimado. El max mantiene el suelo del v1: nunca se juzga a una
     escala menor que aquella a la que se suavizó. */
  function thetaJuicioNiebla(thSkyArcmin, total, mx, my, mr2, asPorPx) {
    if (!(total > 0)) return thSkyArcmin;
    var cx = mx / total, cy = my / total;
    var r2 = mr2 / total - (cx * cx + cy * cy);   // px²
    if (!(r2 > 0)) return thSkyArcmin;
    var r50 = 0.832 * Math.sqrt(r2) * asPorPx / 60;   // px → arcsec → arcmin
    return Math.max(thSkyArcmin, r50);
  }

  /* ── Realimentación de la niebla al cielo (H2, épica #330) ──
     La niebla de un campo ordinario es la misma luz física que el velo de un
     campo denso (ADR 0014), pero hoy no entra en `cieloEfectivo`: el `total`
     que nieblaCampo devuelve se descarta en vistaGaia. Aquí se cierra la
     asimetría con la opción (a) del #186 —el escalar de campo—: el flujo de la
     banda perdida se reparte sobre el campo del ocular y entra por sumaSB como
     un `veloSB` más, con punto fijo porque la banda crece cuando mlim baja. */

  /* SB media de la niebla (mag/arcsec²): flujo total repartido sobre el campo
     cuadrado del ocular (arcmin × arcmin). Es una aproximación uniforme de una
     capa en realidad concentrada; subestima el brillo local, que es justo lo
     que el techo espacial (opción b del #186) acotaría por arriba. */
  function sbNiebla(total, arcmin) {
    if (!(total > 0) || !(arcmin > 0)) return null;
    return -2.5 * Math.log10(total / Math.pow(arcmin * 60, 2));
  }

  /* Punto fijo niebla→mlim→niebla. `o` = { ra0, dec0, arcmin, size, mlim,
     cielo, apertura }. Mide con nieblaCampo(null, …) —la misma ley de
     producción, sin pintar—, suma el escalar al `cielo.veloSB` y rehace mlim.
     El lazo es contractivo (cada vuelta añade una banda cada vez más débil),
     medido en harness_h2_realimentacion.js; `tol`/`maxIt` acotan la parada.
     Devuelve el mlim final y deja `o.cielo.veloSB` actualizado para que
     pintarFot vea el cielo más brillante. */
  function mlimNiebla(estrellas, o, tol, maxIt) {
    if (!FOT.H2C) return o.mlim;
    var mlim = o.mlim, veloBase = o.cielo.veloSB || null, veloFinal = veloBase;
    for (var it = 0; it < (maxIt || 8); it++) {
      var op = { ra0: o.ra0, dec0: o.dec0, arcmin: o.arcmin, size: o.size, mlim: mlim, cielo: o.cielo };
      var total = nieblaCampo(null, estrellas, op);
      var sb = sbNiebla(total, o.arcmin);
      if (sb == null) break;
      // El velo base (TAP) es fijo: cada vuelta suma SOLO la niebla de ESTA
      // vuelta. sumaSB no admite primer argumento null, de ahí el ternario.
      var nuevoVelo = (veloBase == null) ? sb : sumaSB(veloBase, sb);
      var nuevo = magLimite({
        apertura: o.apertura, aumentos: o.cielo.aumentos, transmision: o.cielo.transmision,
        sqm: o.cielo.sqm, pupilaOjo: o.cielo.pupilaOjo, veloSB: nuevoVelo
      });
      if (Math.abs(nuevo - mlim) < (tol || 0.001)) { mlim = nuevo; veloFinal = nuevoVelo; break; }
      mlim = nuevo; veloFinal = nuevoVelo;
    }
    o.cielo.veloSB = veloFinal;
    return mlim;
  }

  /* ── Velo espacial por celdas (U3-full, ADR 0029) ──
     El velo de campo denso (ADR 0014) es uniforme porque el proxy solo traía
     los momentos escalares. Ahora `fondo.espacial` trae esos momentos POR
     CELDA (0,125°). Aquí se pinta el EXCESO POSITIVO de cada celda sobre la
     media escalar (veloSB): la media queda en el cielo (nivelFondo, vía
     cielo.veloSB) y el exceso es la estructura espacial que se suma al difuso,
     con el mismo núcleo tienda que la niebla. Lo negativo (celdas más dispersas
     que la media) se queda en la media: es la misma aproximación uniforme del
     ADR 0014, pero con el positivo resuelto. Devuelve lo depositado y la θ de
     juicio (tamaño de celda); null si no hay celdas. */
  function veloEspacial(difuso, espacial, o) {
    if (!espacial || !(espacial.N > 0) || !espacial.celdas || !espacial.celdas.length) return null;
    if (!(o.veloSB != null)) return null;
    var N = espacial.N, SIZE = o.size;
    var escv = SIZE / (o.arcmin / 60);
    var cos0 = Math.cos(o.dec0 * Math.PI / 180);
    var cellDeg = 1 / N, cellPx = cellDeg * escv, hPx = cellPx;
    var meanAs2 = Math.pow(10, -0.4 * o.veloSB);         // flujo/arcsec² de la media
    var asPorPx = (o.arcmin * 60) / SIZE, areaPxAs2 = asPorPx * asPorPx;
    var wx = new Float64Array(2 * Math.ceil(hPx) + 1), wy = new Float64Array(wx.length);
    var depositado = 0, excesoTotal = 0;
    for (var i = 0; i < espacial.celdas.length; i++) {
      var c = espacial.celdas[i];
      var raC = (c[0] + 0.5) / N, decC = (c[1] + 0.5) / N;
      var x = SIZE / 2 - (((raC - o.ra0 + 540) % 360) - 180) * cos0 * escv;
      var y = SIZE / 2 - (decC - o.dec0) * escv;
      if (x < -hPx || y < -hPx || x >= SIZE + hPx || y >= SIZE + hPx) continue;
      var cellAreaAs2 = Math.pow(cellDeg * 3600, 2) * Math.cos(decC * Math.PI / 180);
      var exceso = c[3] / cellAreaAs2 - meanAs2;          // SB local − media
      if (!(exceso > 0)) continue;
      var fExceso = exceso * cellAreaAs2;                 // flujo del exceso (G=0)
      excesoTotal += fExceso;
      var x0 = Math.max(0, Math.ceil(x - hPx)), x1 = Math.min(SIZE - 1, Math.floor(x + hPx));
      var y0 = Math.max(0, Math.ceil(y - hPx)), y1 = Math.min(SIZE - 1, Math.floor(y + hPx));
      var sx = 0, sy = 0, px, py;
      for (px = x0; px <= x1; px++) { var w = 1 - Math.abs(px + 0.5 - x) / hPx; if (w < 0) w = 0; wx[px - x0] = w; sx += w; }
      for (py = y0; py <= y1; py++) { var v = 1 - Math.abs(py + 0.5 - y) / hPx; if (v < 0) v = 0; wy[py - y0] = v; sy += v; }
      if (!(sx > 0) || !(sy > 0)) continue;
      var k = fExceso / (sx * sy * areaPxAs2);
      for (py = y0; py <= y1; py++) {
        var fila = py * SIZE, ky = wy[py - y0] * k;
        if (ky <= 0) continue;
        for (px = x0; px <= x1; px++) difuso[fila + px] += wx[px - x0] * ky;
      }
      depositado += fExceso;
    }
    return { depositado: depositado, exceso: excesoTotal, thetaArcmin: cellDeg * 60 };
  }

  /* ── Consulta a Gaia vía proxy (cache por coord+radio+profundidad) ── */
  var cacheGaia = {};
  // Un campo denso trae hasta GAIA_MAX_ROWS (40 000) filas del proxy; sin tope,
  // una sesión larga recorriendo campos acumula cientos de MB.
  var GAIA_CACHE_MAX = 30;
  function radioConsulta(arcmin) {
    return Math.min(GAIA_RADIO_MAX, Math.max(GAIA_RADIO_MIN, (arcmin / 60) * 0.72));
  }
  /* `cancel`: el AbortController de la ENTRADA de caché (no el del intento).
     Abortarlo es cancelar, y cancelar no es un fallo de red: el error sale con
     `cancelada` y sin `falloRed`, y no se reintenta. El timeout de 60 s sí es
     red, y se reintenta. */
  function fetchGaiaUnaVez(ra, dec, rad, mag, cancel, desde, excl) {
    var ctrl = new AbortController();
    var id = setTimeout(function () { ctrl.abort(); }, GAIA_FETCH_TIMEOUT);
    var alCancelar = function () { ctrl.abort(); };
    if (cancel) {
      if (cancel.signal.aborted) ctrl.abort();
      else cancel.signal.addEventListener('abort', alCancelar, { once: true });
    }
    function suelta() {
      clearTimeout(id);
      if (cancel) cancel.signal.removeEventListener('abort', alCancelar);
    }
    var url = PROXY_URL + '?ra=' + encodeURIComponent(ra) + '&dec=' + encodeURIComponent(dec) +
              '&rad=' + encodeURIComponent(rad) + '&mag=' + encodeURIComponent(mag) +
              (desde ? '&desde=' + desde : '') + (excl ? '&excl=' + excl.join(',') : '');
    return fetch(url, { signal: ctrl.signal }).then(function (r) {
      suelta();
      if (!r.ok) throw new Error('gaia_proxy ' + r.status);
      return r.json().then(filasProxy);
    }, function (err) { suelta(); throw err; }).catch(function (err) {
      err = err || new Error('gaia_proxy');
      if (cancel && cancel.signal.aborted) { err.cancelada = true; throw err; }
      // Todo lo de aquí es red o proxy (también un JSON roto): quien pinta
      // lo distingue de un error de código con esFalloRed (#462).
      err.falloRed = true;
      throw err;
    });
  }
  /* Fila del proxy [ra, dec, G, BP−RP, astrometric_params_solved] → la del
     cliente [ra, dec, G, BP−RP, campo, 5/6p] (#623): 3 es 2p; 31 y 95, 5/6p.
     Una respuesta de 4 columnas (caché anterior a #623) se queda igual: sin
     marca, que es «se desconoce». */
  function filasProxy(jj) {
    if (jj && Array.isArray(jj.data)) {
      jj.data = jj.data.map(function (f) {
        return f.length > 4 && typeof f[4] === 'number' ? [f[0], f[1], f[2], f[3], false, f[4] > 3] : f;
      });
    }
    return jj;
  }
  function esFalloRed(err) { return !!(err && err.falloRed); }
  function esCancelada(err) { return !!(err && err.cancelada); }
  /* Espera de un 202 (#505): resuelve a los `s` segundos y rechaza como
     cancelada si se cancela antes. */
  function esperarPendiente(s, cancel) {
    return new Promise(function (resolver, rechazar) {
      var id = setTimeout(function () {
        if (cancel) cancel.signal.removeEventListener('abort', alCancelar);
        resolver();
      }, (s > 0 ? s : 10) * 1000);
      function alCancelar() {
        clearTimeout(id);
        rechazar(cancelada());
      }
      if (!cancel) return;
      if (cancel.signal.aborted) alCancelar();
      else cancel.signal.addEventListener('abort', alCancelar, { once: true });
    });
  }
  // Un reintento: el proxy hace failover entre proveedores TAP (ver
  // gaia_proxy.php), así un fallo puntual del primero suele resolverse solo
  // en el segundo intento, sin que el usuario tenga que volver a pedirlo.
  // Lo cancelado no se reintenta.
  // Un campo denso responde 202 `{pendiente, reintentar_en, paso, pasos}`
  // mientras su cadena asíncrona corre en el TAP (ADR 0014): se vuelve a
  // preguntar, sin gastar el reintento, hasta que llegan los datos. Es `r.ok`:
  // sin esto llegaba como una lista vacía. `alPendiente(info)` se llama en
  // cada 202.
  // `desde` ('15' o nada): con él, solo el complemento débil (#518).
  // `excl` ([ra, dec, r] o nada): con él, solo la franja fuera del banco (#583).
  function fetchGaia(ra, dec, rad, mag, cancel, alPendiente, desde, excl) {
    var reintentado = false;
    function intento() {
      return fetchGaiaUnaVez(ra, dec, rad, mag, cancel, desde, excl).then(function (jj) {
        if (!jj || !jj.pendiente) return marcarRelease(jj, jj && jj.data);
        if (alPendiente) alPendiente(jj);
        return esperarPendiente(jj.reintentar_en, cancel).then(intento);
      }, function (err) {
        if (esCancelada(err) || reintentado) throw err;
        reintentado = true;
        return intento();
      });
    }
    return intento();
  }
  /* Una petición de caché la comparten todas las vistas que piden lo mismo (y el
     precalentado del formulario), así que abortarla porque UNA vista quedó
     superada dejaría sin respuesta a las demás. `ent` lleva la cuenta: cada
     `signal` que se une suma un usuario y su abort lo resta; solo el último
     aborta el fetch. Quien se une SIN signal (precalentado, harnesses) la hace
     inabortable: nadie puede decidir por él. */
  /* Aviso de campo denso: lo pinta cada página donde quiera, el texto es uno.
     El progreso solo avanza mientras alguien vuelve a preguntar, de ahí lo de
     la página abierta. «Hasta 10 min» es la espera máxima que fija el dueño
     para un campo denso, sea cual sea el proveedor (#726, decisión 2026-12-12). */
  function textoPendiente(info) {
    return 'Campo muy denso: Gaia no lo sirve al momento y se está pidiendo por partes (paso ' +
      ((info && info.paso) || 1) + ' de ' + ((info && info.pasos) || 3) + '). La primera vez puede tardar ' +
      'hasta 10 min: deja esta página abierta y las estrellas aparecerán solas. Después queda guardado.';
  }
  /* Quien espera una entrada pendiente quiere saberlo, se uniera antes o
     después del primer 202 (el precalentado suele ser quien la lanzó). */
  function avisarPendiente(ent, alPendiente) {
    if (!alPendiente) return;
    ent.avisos.push(alPendiente);
    if (ent.pendiente) alPendiente(ent.pendiente);
  }
  function unirse(ent, signal) {
    if (!signal) { ent.n = Infinity; return; }
    if (signal.aborted) return;
    ent.n++;
    signal.addEventListener('abort', function () {
      if (--ent.n <= 0) ent.ctrl.abort();
    }, { once: true });
  }
  /* Profundidad a la que se consulta Gaia para UNA vista. Estaba copiada en
     cuatro sitios (vistaGaia, renderPlaca, el precalentado del simulador y el
     del formulario) y la copia es justo lo que no puede divergir: un
     precalentado solo acierta en el caché si pide EXACTAMENTE lo que pedirá la
     vista, y pedir de más encarece el ORDER BY del TAP para esas coordenadas el
     resto de la sesión (scripts/test_precalentado_gaia.js).

     `paraCapa`: solo la vista de Gaia pinta la capa de galaxias, y su máscara
     quiere todas las estrellas que PanSTARRS registra. El realce sobre una
     placa no pinta capa y no paga esa profundidad. */
  function profundidadConsulta(apertura, transmision, aumentos, paraCapa) {
    var mag = magConsultaGaia(apertura, transmision, aumentos);
    if (!paraCapa) return mag;
    var P = window.BitacoraPS1;
    if (!P) throw new Error('profundidadConsulta(paraCapa) necesita BitacoraPS1; carga bitacora-ps1.js');
    return P.ps1MagConsulta(mag);
  }

  /* Precalentado: dispara la MISMA consulta que hará render(), antes de que se
     pida el render (al apuntar al botón de generar). La consulta a Gaia es lo
     más lento de la cadena —una vuelta al TAP, segundos en frío— y no depende
     de nada que el observador decida después en el modal: la profundidad sale
     de la apertura y los aumentos, que ya están elegidos.

     No cuesta nada de más: consultar() cachea por coordenada, radio y
     profundidad (superconjunto monotónico), así que si luego se genera la
     imagen se reutiliza la promesa ya en vuelo, y si no se genera se queda una
     entrada en la caché. Un fallo aquí borra su entrada y lo reintenta render().

     UNA salvedad, y no es gratis: se precalienta a la profundidad de la vista
     de Gaia, que es la fuente por defecto del modal, porque al apuntar al botón
     la fuente todavía no está elegida. Si el observador cambia a DSS, el realce
     de esa vista solo necesitaba la profundidad sin capa, y lo pedido de más se
     queda fundido en el caché encareciendo el ORDER BY del TAP para esas
     coordenadas el resto de la sesión. Se acepta a sabiendas: adivinar la
     fuente no se puede, y la de por defecto es la que casi siempre se genera. */
  function precalentar(o) {
    if (!window.BitacoraPS1 || !o || o.ra == null || o.dec == null || !(o.apertura > 0)) return;
    var t = (o.transmision > 0) ? o.transmision : (transmisionOptica(o.optica) || TRANSMISION_DEFECTO);
    consultar(o.ra, o.dec, o.arcmin, profundidadConsulta(o.apertura, t, o.aumentos, true))
      .catch(function () {});
  }

  /* ── Avance de Gaia (ADR 0033, #516/#519) ──────────────────────────────────
     Gaia DR3 con G < 15 en ficheros estáticos, uno por celda HEALPix nested de
     nivel 6 (formato en la cabecera de scripts/gen_avance_gaia.py). Con él,
     consultar() pide a la vez las celdas que tocan el cono y el COMPLEMENTO
     DÉBIL al proxy (desde=15), y resuelve el CONJUNTO COMPLETO (la unión): lo
     único que entra en la física. Las filas del Avance solas son la VISTA
     PROVISIONAL, que solo se entrega por `alAvance` y nunca se cachea aquí.
     Sin manifiesto, o con una celda caída o ilegible, se pide sin `desde`,
     como antes del Avance. */
  var AVANCE_URL       = '/wp-content/uploads/bitacora/avance/';
  var AVANCE_NIVEL     = 6;
  var AVANCE_FRONTERA  = 15;          // G < 15 en el Avance; el proxy solo admite «15»
  var AVANCE_CABECERA  = 188;
  var AVANCE_FILA      = 12;
  var AVANCE_SIN_BPRP  = -32768;
  var AVANCE_MAX_CELDAS = 2000;       // celdas en memoria (~10 kB de media cada una)
  var avanceManifiesto;               // undefined: sin saber; null: no hay; objeto: publicado
  var avanceManifiestoPromesa = null;
  /* Caché de celdas en window (regla de red): ipix → {promise<ArrayBuffer>, n,
     ctrl, lista}. Se comparte entre vistas con la misma cuenta de usuarios que
     cacheGaia (`unirse`): una celda solo se aborta cuando la deja el último. */
  var cacheAvance = new Map();

  function manifiestoAvance() {
    if (avanceManifiesto !== undefined) return Promise.resolve(avanceManifiesto);
    if (avanceManifiestoPromesa) return avanceManifiestoPromesa;
    avanceManifiestoPromesa = Promise.resolve().then(function () {
      return fetch(AVANCE_URL + 'manifiesto.json');
    }).then(function (r) {
      if (!r || !r.ok) return null;              // 404: Avance no publicado
      return r.json().then(function (m) {
        return (m && m.version === 1 && m.nivel === AVANCE_NIVEL && m.frontera === AVANCE_FRONTERA &&
                typeof m.ruta === 'string' && m.ruta.indexOf('{ipix}') >= 0) ? m : null;
      });
    }).then(function (m) { avanceManifiesto = m; return m; }, function () {
      avanceManifiestoPromesa = null;            // red: lo reintenta la próxima consulta
      return null;
    });
    return avanceManifiestoPromesa;
  }

  /* ipix HEALPix NESTED (Górski et al. 2005): port de gaia_ang2pix_nest
     (gaia_proxy.php) y de ang2pix_nest (gen_avance_gaia.py), misma celda. */
  function ang2pixNest(nivel, ra, dec) {
    var nside = 1 << nivel, z = Math.sin(dec * Math.PI / 180), za = Math.abs(z);
    var tt = ((((ra % 360) + 360) % 360) / 90) % 4;
    var face, ix, iy;
    if (za <= 2 / 3) {
      var t1 = nside * (0.5 + tt), t2 = nside * (z * 0.75);
      var jp = Math.floor(t1 - t2), jm = Math.floor(t1 + t2);
      var ifp = jp >> nivel, ifm = jm >> nivel;
      face = (ifp === ifm) ? (ifp & 3) + 4 : ((ifp < ifm) ? ifp & 3 : (ifm & 3) + 8);
      ix = jm & (nside - 1);
      iy = nside - 1 - (jp & (nside - 1));
    } else {
      var ntt = Math.min(Math.floor(tt), 3), tp = tt - ntt;
      var tmp = nside * Math.sqrt(3 * (1 - za));
      var jpp = Math.min(Math.floor(tp * tmp), nside - 1), jmp = Math.min(Math.floor((1 - tp) * tmp), nside - 1);
      if (z >= 0) { face = ntt; ix = nside - jmp - 1; iy = nside - jpp - 1; }
      else { face = ntt + 8; ix = jpp; iy = jmp; }
    }
    var pix = 0;
    for (var b = 0; b < nivel; b++) {
      pix |= ((ix >> b) & 1) << (2 * b);
      pix |= ((iy >> b) & 1) << (2 * b + 1);
    }
    return face * nside * nside + pix;
  }
  function vectorDe(ra, dec) {
    var a = ra * Math.PI / 180, d = dec * Math.PI / 180;
    return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  }
  /* Celdas que tocan el cono: rejilla de paso lado/32 girada como vectores 3D
     sobre la base local norte/este (la de gaia_fracciones_cono, sin
     singularidad en el polo), hasta 3 pasos MÁS ALLÁ del radio: una celda que
     solo roza el borde cae siempre en algún punto. Sobran celdas, no faltan;
     las filas se recortan luego al cono exacto. */
  function celdasDelCono(ra, dec, rad) {
    var paso = Math.sqrt(41253 / (12 * Math.pow(4, AVANCE_NIVEL))) / 32;
    var r = rad + 3 * paso;
    var a = ra * Math.PI / 180, d = dec * Math.PI / 180;
    var sa = Math.sin(a), ca = Math.cos(a), sd = Math.sin(d), cd = Math.cos(d);
    var c = [cd * ca, cd * sa, sd], no = [-sd * ca, -sd * sa, cd], es = [-sa, ca, 0];
    var n = Math.ceil(r / paso), vistas = {}, lista = [];
    for (var i = -n; i <= n; i++) {
      for (var j = -n; j <= n; j++) {
        var rho = Math.sqrt(i * i + j * j) * paso;
        if (rho > r) continue;
        var p = rho * Math.PI / 180, th = Math.atan2(i, j);
        var cp = Math.cos(p), sn = Math.sin(p) * Math.cos(th), se = Math.sin(p) * Math.sin(th);
        var x = cp * c[0] + sn * no[0] + se * es[0], y = cp * c[1] + sn * no[1] + se * es[1];
        var zz = Math.max(-1, Math.min(1, cp * c[2] + sn * no[2] + se * es[2]));
        var ip = ang2pixNest(AVANCE_NIVEL, Math.atan2(y, x) * 180 / Math.PI, Math.asin(zz) * 180 / Math.PI);
        if (!vistas[ip]) { vistas[ip] = true; lista.push(ip); }
      }
    }
    return lista.sort(function (u, v) { return u - v; });
  }
  /* El cono que de verdad consulta el proxy (gaia_cuantizar): centro al
     0,001° más cercano (PHP round: mitades lejos del cero) y radio al 0,01°
     por arriba. El Avance se recorta a ESTE cono, o la unión no coincidiría
     en el borde con la consulta sin `desde`. */
  function conoProxy(ra, dec, rad) {
    return { ra: centro3(ra), dec: centro3(dec), rad: +(Math.ceil(rad / 0.01 - 1e-9) * 0.01).toFixed(2) };
  }
  // Nº de filas de una celda íntegra de `ipix`, o -1.
  function filasCeldaAvance(buf, ipix) {
    if (!buf || buf.byteLength < AVANCE_CABECERA) return -1;
    var v = new DataView(buf);
    if (v.getUint32(0, false) !== 0x42415647 || v.getUint16(4, true) !== 1 ||   // 'BAVG', versión 1
        v.getUint8(6) !== AVANCE_NIVEL || v.getUint32(8, true) !== ipix) return -1;
    var filas = v.getUint32(12, true);
    return buf.byteLength === AVANCE_CABECERA + AVANCE_FILA * filas ? filas : -1;
  }
  function celdaAvance(man, ipix, signal) {
    var ent = cacheAvance.get(ipix);
    if (!ent || (!ent.lista && ent.ctrl.signal.aborted)) {
      var nueva = ent = { n: 0, ctrl: new AbortController(), lista: false };
      ent.promise = fetch(AVANCE_URL + man.ruta.replace('{ipix}', ipix), { signal: ent.ctrl.signal }).then(function (r) {
        if (!r.ok) throw new Error('avance ' + r.status);
        return r.arrayBuffer();
      }).then(function (buf) {
        if (filasCeldaAvance(buf, ipix) < 0) throw new Error('avance ilegible ' + ipix);
        nueva.lista = true;
        // La más reciente al final; se expulsan las listas más viejas.
        cacheAvance.delete(ipix); cacheAvance.set(ipix, nueva);
        for (var k of cacheAvance.keys()) {
          if (cacheAvance.size <= AVANCE_MAX_CELDAS) break;
          if (cacheAvance.get(k).lista) cacheAvance.delete(k);
        }
        return buf;
      });
      ent.promise.catch(function () { if (cacheAvance.get(ipix) === nueva) cacheAvance.delete(ipix); });
      cacheAvance.set(ipix, ent);
    }
    unirse(ent, signal);
    return ent.promise;
  }
  /* Marca cada fila de DR4 con su release (#684): magVGaia elige con ella la
     G − V. Las de DR3 (GAVO, banco o proxy viejos) van sin marca. La lista la
     lleva también: es la release del catálogo aunque la vista salga vacía
     (ADR 0066); quien rehace la lista la copia. Devuelve `x`. */
  function marcarRelease(x, filas, release) {
    if ((release || (x && x.release)) === 'dr4' && filas) {
      filas.forEach(function (f) { f.release = 'dr4'; });
      filas.release = 'dr4';
    }
    return x;
  }
  /* Filas del Avance dentro del cono del proxy, con la forma de las del proxy:
     [ra, dec, G, BP−RP|null]. Rechaza si falta o no se lee alguna celda. */
  function avanceDelCono(man, ra, dec, rad, signal) {
    var cono = conoProxy(ra, dec, rad);
    var celdas = celdasDelCono(cono.ra, cono.dec, cono.rad);
    return Promise.all(celdas.map(function (ip) { return celdaAvance(man, ip, signal); })).then(function (bufs) {
      var c = vectorDe(cono.ra, cono.dec), cosR = Math.cos(cono.rad * Math.PI / 180), filas = [];
      bufs.forEach(function (buf) {
        var v = new DataView(buf), n = (buf.byteLength - AVANCE_CABECERA) / AVANCE_FILA;
        for (var k = 0, off = AVANCE_CABECERA; k < n; k++, off += AVANCE_FILA) {
          var ra1 = v.getFloat32(off, true), de1 = v.getFloat32(off + 4, true);
          var p = vectorDe(ra1, de1);
          if (p[0] * c[0] + p[1] * c[1] + p[2] * c[2] < cosR) continue;
          var bprp = v.getInt16(off + 10, true);
          filas.push([ra1, de1, v.getUint16(off + 8, true) / 1000, bprp === AVANCE_SIN_BPRP ? null : bprp / 1000]);
        }
      });
      return marcarRelease(filas, filas, man.release);
    });
  }
  /* Conjunto completo = Avance ∪ complemento. La frontera G = 15 los separa por
     construcción; el filtro del complemento solo blinda contra un proxy que
     ignorase `desde` (devolvería también las brillantes: saldrían dos veces). */
  function unirConjunto(brillantes, jj) {
    var debiles = (jj.data || []).filter(function (f) { return f[2] != null && f[2] >= AVANCE_FRONTERA; });
    var arr = brillantes.concat(debiles);
    arr.release = brillantes.release;
    arr.fondo = jj.fondo || null;
    return arr;
  }
  /* La frontera G = 15 solo parte bien una release (#683): en otra, la misma
     estrella tiene otra posición (saldría dos veces) y otra G (cruzaría la
     frontera y faltaría). El proxy anota su `release`; el manifiesto, la suya
     (sin ella, el Avance de DR3 de antes de #683). Una respuesta sin anotar
     no se puede comprobar y vale como hasta ahora. */
  function mismaRelease(man, jj) {
    return !jj.release || jj.release === (man.release || 'dr3');
  }
  function cancelada() { var e = new Error('gaia_proxy cancelada'); e.cancelada = true; return e; }
  /* Quien espera una entrada aún sin resolver recibe la provisional, se uniera
     antes o después de que llegase (como avisarPendiente). */
  function avisarAvance(ent, alAvance) {
    if (!alAvance || ent.asentada) return;
    ent.alAvance.push(alAvance);
    if (ent.avance) alAvance(ent.avance);
  }

  /* ── Banco del globular (ADR 0041, #583) ────────────────────────────────────
     Gaia con G ≤ 20 hasta R_MAX = 1,08° de cada globular, con la marca de
     estrella de campo de VB21, un fichero por globular (formato en la cabecera
     de scripts/gen_banco_globulares.py). Su release la dice el manifiesto
     (`release`, ADR 0065); sin ella, DR3. Si el cono toca el círculo de un
     banco, lo de dentro sale del fichero y al proxy solo se le pide la franja
     de fuera (`excl`); si el cono cabe dentro, no se pide nada a Gaia. Sin
     manifiesto, sin fichero o con uno ilegible, el camino de siempre.
     El fichero va ordenado por G: se pide por Range solo hasta la magnitud de
     la vista. La ruta lleva regla, formato y release (r1v2_dr4/…), así que
     cada .bin es inmutable y lo invalida el manifiesto (criterio 7). */
  var BANCO_URL      = '/wp-content/uploads/bitacora/banco_globular/';
  var BANCO_CABECERA = 212;
  var BANCO_MARGEN   = 0.01;          // °: el círculo excluido queda dentro del banco pese a cuantizar su centro
  var BANCO_CAMPO    = 0x8000;        // bit alto de G: estrella de campo
  var BANCO_ESPACIAL_N = 8;           // celdas del velo espacial: GAIA_ESPACIAL_N del proxy
  var bancoManifiesto;                // undefined: sin saber; null: no hay; objeto: publicado
  var bancoManifiestoPromesa = null;
  /* Caché en window (regla de red): archivo → {tramos, promise<{v: DataView,
     n}>}. Superconjunto por magnitud: una vista más honda vuelve a pedir. */
  var cacheBanco = new Map();

  function manifiestoBanco() {
    if (bancoManifiesto !== undefined) return Promise.resolve(bancoManifiesto);
    if (bancoManifiestoPromesa) return bancoManifiestoPromesa;
    bancoManifiestoPromesa = Promise.resolve().then(function () {
      return fetch(BANCO_URL + 'manifiesto.json');
    }).then(function (r) {
      if (!r || !r.ok) return null;
      return r.json().then(function (m) {
        return (m && (m.version === 1 || m.version === 2) && m.formato === 'BGLO' && m.rmax > BANCO_MARGEN &&
                typeof m.ruta === 'string' && m.ruta.indexOf('{archivo}') >= 0 && Array.isArray(m.globulares)) ? m : null;
      });
    }).then(function (m) { bancoManifiesto = m; return m; }, function () {
      bancoManifiestoPromesa = null;
      return null;
    });
    return bancoManifiestoPromesa;
  }
  function centro3(x) { var y = x / 0.001; return +((y < 0 ? -1 : 1) * Math.round(Math.abs(y)) * 0.001).toFixed(3); }
  function separacion(ra1, de1, ra2, de2) {
    var a = vectorDe(ra1, de1), b = vectorDe(ra2, de2);
    return Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) * 180 / Math.PI;
  }
  /* El globular cuyo banco toca el cono, el más cercano, con su círculo
     excluido [ra, dec, r]. shortcut: un solo banco por vista; en las parejas
     del bulbo (NGC 6522/6528, a 0,27°) el segundo llega por la franja sin
     marca de campo. Si molesta, unir varios círculos excluidos. */
  function bancoDelCono(man, cono) {
    var mejor = null, dmin = Infinity, r = man.rmax - BANCO_MARGEN;
    man.globulares.forEach(function (g) {
      var ex = [centro3(g.ra), centro3(g.dec), +r.toFixed(2)];
      var d = separacion(cono.ra, cono.dec, ex[0], ex[1]);
      if (d - cono.rad < ex[2] && d < dmin) { dmin = d; mejor = { g: g, excl: ex, dentro: d + cono.rad <= ex[2] }; }
    });
    return mejor;
  }
  /* ¿Toca el cono el círculo de R_MAX de algún globular del catálogo Harris
     (window.BITACORA_GLOBULARES: [id, nombre, ra, dec, …])? Sin catálogo
     cargado, no: la página no tiene globulares que pintar. */
  var BANCO_RMAX_PREVIO = 1.08;       // ° (ADR 0041), hasta que llega el manifiesto
  function cercaDeGlobular(cono) {
    var cat = window.BITACORA_GLOBULARES;
    if (!cat || !cat.length) return false;
    for (var i = 0; i < cat.length; i++) {
      if (separacion(cono.ra, cono.dec, cat[i][2], cat[i][3]) < cono.rad + BANCO_RMAX_PREVIO) return true;
    }
    return false;
  }
  /* Cabecera íntegra y de la misma regla de pertenencia que anuncia el
     manifiesto (criterio 7): una marca de otra regla no se usa. El formato 2
     (#623) añade a la fila un byte con la marca de astrometría 5/6p; el 1 no
     la trae y sus filas llegan sin ella (se desconoce). */
  function cabeceraBanco(buf, regla) {
    if (!buf || buf.byteLength < BANCO_CABECERA) return null;
    var v = new DataView(buf), ver = v.getUint16(4, true);
    if (v.getUint32(0, false) !== 0x42474C4F || (ver !== 1 && ver !== 2) ||   // 'BGLO', versión 1 o 2
        v.getUint16(6, true) !== regla || v.getUint16(40, true) !== 42 || v.getUint16(42, true) !== 500) return null;
    var hist = [];
    for (var k = 0; k < 42; k++) hist.push(v.getUint32(44 + 4 * k, true));
    return { n: v.getUint32(32, true), hist: hist, fila: ver === 2 ? 13 : 12 };
  }
  /* Filas del banco hasta el tramo `tramos` (excluido): DataView cuya fila 0
     empieza en el byte `off`. Dos Range; un servidor sin Range (200) da el
     fichero entero, y vale igual. Rechaza si falta o no se lee. */
  function filasBanco(man, g, tramos) {
    var ent = cacheBanco.get(g.archivo);
    if (ent && ent.tramos >= tramos) return ent.promise;
    var url = BANCO_URL + man.ruta.replace('{archivo}', g.archivo);
    function pedir(desde, hasta) { return fetch(url, { headers: { Range: 'bytes=' + desde + '-' + hasta } }); }
    var nueva = { tramos: tramos };
    nueva.promise = pedir(0, BANCO_CABECERA - 1).then(function (r) {
      if (!r.ok) throw new Error('banco ' + r.status);
      return r.arrayBuffer().then(function (buf) {
        var cab = cabeceraBanco(buf, man.regla);
        if (!cab) throw new Error('banco ilegible ' + g.archivo);
        if (r.status !== 206) {                      // sin Range: ya está entero
          if (buf.byteLength !== BANCO_CABECERA + cab.fila * cab.n) throw new Error('banco truncado ' + g.archivo);
          nueva.tramos = 42;
          return { v: new DataView(buf), off: BANCO_CABECERA, n: cab.n, fila: cab.fila };
        }
        var n = 0;
        for (var k = 0; k < Math.min(tramos, 42); k++) n += cab.hist[k];
        if (n === 0) return { v: null, off: 0, n: 0, fila: cab.fila };
        return pedir(BANCO_CABECERA, BANCO_CABECERA + cab.fila * n - 1).then(function (r2) {
          if (r2.status !== 206 && !r2.ok) throw new Error('banco ' + r2.status);
          return r2.arrayBuffer().then(function (b2) {
            var off = r2.status === 206 ? 0 : BANCO_CABECERA;
            if (b2.byteLength < off + cab.fila * n) throw new Error('banco truncado ' + g.archivo);
            return { v: new DataView(b2), off: off, n: n, fila: cab.fila };
          });
        });
      });
    });
    nueva.promise.catch(function () { if (cacheBanco.get(g.archivo) === nueva) cacheBanco.delete(g.archivo); });
    cacheBanco.set(g.archivo, nueva);
    return nueva.promise;
  }
  /* Filas del banco dentro del cono Y del círculo excluido, con G < mag (mag
     ya cuantizada a 0,5, como el proxy), en la forma del proxy más la marca:
     [ra, dec, G, BP−RP|null] o [ra, dec, G, BP−RP|null, true] si es de campo;
     con el formato 2, [ra, dec, G, BP−RP|null, campo, 5/6p] (#623).
     Ordenadas por G (las trae así el fichero). Por encima de techoBanco se
     corta como la segura del proxy: las topBanco más brillantes, y el resto
     en `fondo` (momentos y velo espacial, mismas unidades que el proxy). */
  function bancoEnCono(datos, cono, excl, mag) {
    var c = vectorDe(cono.ra, cono.dec), cosR = Math.cos(cono.rad * Math.PI / 180);
    var e = vectorDe(excl[0], excl[1]), cosE = Math.cos(excl[2] * Math.PI / 180);
    var filas = [], gTope = Math.round(mag * 1000), v = datos.v;
    var fondo = null, celdas = null, N = BANCO_ESPACIAL_N;
    for (var k = 0, off = datos.off; k < datos.n; k++, off += datos.fila) {
      var gc = v.getUint16(off + 8, true), gm = gc & 0x7FFF;
      if (gm >= gTope) break;                         // ordenado por G
      var ra1 = v.getFloat32(off, true), de1 = v.getFloat32(off + 4, true), p = vectorDe(ra1, de1);
      if (p[0] * c[0] + p[1] * c[1] + p[2] * c[2] < cosR || p[0] * e[0] + p[1] * e[1] + p[2] * e[2] < cosE) continue;
      var G = gm / 1000;
      if (filas.length < CFG.topBanco || !fondo && filas.length < CFG.techoBanco) {
        var bprp = v.getInt16(off + 10, true);
        var f = [ra1, de1, G, bprp === AVANCE_SIN_BPRP ? null : bprp / 1000];
        if (datos.fila === 13) f.push((gc & BANCO_CAMPO) !== 0, v.getUint8(off + 12) === 1);
        else if (gc & BANCO_CAMPO) f.push(true);
        filas.push(f);
        continue;
      }
      if (!fondo) {
        // Pasa del techo: lo de detrás de las topBanco primeras pasa a fondo.
        fondo = { corte: 0, n: 0, flujo: 0, m2: 0, rad: cono.rad };
        celdas = {};
        filas.splice(CFG.topBanco).forEach(function (x) { acumular(x[0], x[1], x[2]); });
      }
      acumular(ra1, de1, G);
    }
    function acumular(ra, dec, G) {
      var fl = Math.pow(10, -0.4 * G), cl = Math.floor(ra * N) + ',' + Math.floor(dec * N);
      fondo.n++; fondo.flujo += fl; fondo.m2 += fl * fl;
      var x = celdas[cl] || (celdas[cl] = [Math.floor(ra * N), Math.floor(dec * N), 0, 0, 0]);
      x[2]++; x[3] += fl; x[4] += fl * fl;
    }
    if (fondo) {
      fondo.corte = filas.length ? filas[filas.length - 1][2] : 0;
      fondo.espacial = { N: N, celdas: Object.keys(celdas).map(function (k) { return celdas[k]; }) };
    }
    filas.fondo = fondo;
    return filas;
  }
  /* Une el fondo del banco y el de la franja: los momentos se suman (misma
     área, el cono) y las celdas del velo se suman por celda. */
  function unirFondos(a, b) {
    if (!a || !b) return a || b || null;
    var u = { corte: Math.min(a.corte, b.corte), n: a.n + b.n, flujo: a.flujo + b.flujo, m2: (a.m2 || 0) + (b.m2 || 0), rad: a.rad };
    var esp = {};
    [a, b].forEach(function (f) {
      ((f.espacial && f.espacial.celdas) || []).forEach(function (c) {
        var k = c[0] + ',' + c[1], x = esp[k] || (esp[k] = [c[0], c[1], 0, 0, 0]);
        x[2] += c[2]; x[3] += c[3]; x[4] += c[4] || 0;
      });
    });
    var celdas = Object.keys(esp).map(function (k) { return esp[k]; });
    if (celdas.length) u.espacial = { N: BANCO_ESPACIAL_N, celdas: celdas };
    return u;
  }

  /* `o.signal` (opcional): aborta la petición si se queda sin usuarios (ver
     `unirse`). Sin él, la consulta no se cancela nunca.
     `o.alAvance(filas)` (opcional): las filas del Avance recortadas al cono,
     ANTES de que llegue el complemento; solo para pintar la provisional. La
     promesa resuelve siempre el conjunto completo. */
  function consultar(ra0, dec0, arcmin, mag, o) {
    var signal = o && o.signal;
    var rad = radioConsulta(arcmin || GAIA_ARCMIN_DEFECTO);
    var prof = (mag > 0) ? mag : GAIA_MAG_DEFECTO;
    var clave = ra0.toFixed(3) + ',' + dec0.toFixed(3);
    var ent = cacheGaia[clave];
    // Reutiliza el caché solo si YA cubre el radio Y la profundidad pedidos:
    // sin el segundo chequeo, cambiar a un equipo más grande sobre el mismo
    // objeto se quedaba con el catálogo más somero que trajo el equipo chico.
    // Una entrada abortada no se reutiliza (como celdaAvance): sigue en la
    // caché hasta que su rechazo se asienta, y unirse daría «cancelada».
    if (ent && !ent.ctrl.signal.aborted && ent.rad >= rad - 1e-6 && ent.mag >= prof - 1e-6) {
      unirse(ent, signal);
      avisarPendiente(ent, o && o.alPendiente);
      avisarAvance(ent, o && o.alAvance);
      return ent.promise;
    }
    // Superconjunto monotónico (ADR 0014): funde con lo ya cacheado ANTES de
    // fetchear, para que una escritura tardía (precalentado somero llegando
    // después de la vista honda) nunca pise profundidad ya conseguida.
    if (ent) {
      rad = Math.max(rad, ent.rad);
      prof = Math.max(prof, ent.mag);
    }
    var nueva = { rad: rad, mag: prof, n: 0, ctrl: new AbortController(), avisos: [], pendiente: null,
                  alAvance: [], avance: null, asentada: false };
    unirse(nueva, signal);
    avisarPendiente(nueva, o && o.alPendiente);
    avisarAvance(nueva, o && o.alAvance);
    /* Se pide ya cuantizado como gaia_cuantizar: la URL es entonces la clave
       del disco, y la caché del navegador (Cache-Control del proxy) acierta
       lo mismo que la del servidor (lección 5 de eliminar-cache-proxy.md).
       Radio y mag por arriba: superconjunto de lo pedido. */
    var cono = conoProxy(ra0, dec0, rad), magQ = Math.ceil(prof / 0.5 - 1e-9) * 0.5;
    var sRa = cono.ra.toFixed(3), sDec = cono.dec.toFixed(3), sRad = cono.rad.toFixed(2), sMag = magQ.toFixed(2);
    function alPendiente(info) {
      nueva.pendiente = info;
      nueva.avisos.forEach(function (f) { f(info); });
    }
    function sinAvance() {
      return fetchGaia(sRa, sDec, sRad, sMag, nueva.ctrl, alPendiente).then(function (jj) {
        var arr = (jj.data || []).filter(function (f) { return f[2] != null; });
        arr.release = jj.release;
        // Campo denso: el proxy manda los momentos de la banda truncada
        // (ADR 0014). Cuelgan del array para que viajen con las estrellas
        // sin cambiar la firma de nadie.
        arr.fondo = jj.fondo || null;
        return arr;
      });
    }
    /* Avance y complemento salen A LA VEZ. El complemento lleva su propio
       controlador, encadenado al de la entrada, para poder descartarlo solo él
       si el Avance cae (y pedir entonces sin `desde`). */
    function conAvance(man) {
      if (!man) return sinAvance();
      if (nueva.ctrl.signal.aborted) return Promise.reject(cancelada());
      var ctrlDesde = new AbortController();
      nueva.ctrl.signal.addEventListener('abort', function () { ctrlDesde.abort(); }, { once: true });
      var listo = false;
      var complemento = fetchGaia(sRa, sDec, sRad, sMag, ctrlDesde, alPendiente, String(AVANCE_FRONTERA));
      complemento.then(function () { listo = true; }, function () {});
      var brillantes = avanceDelCono(man, +sRa, +sDec, +sRad, nueva.ctrl.signal);
      return brillantes.then(function (filas) {
        if (!listo && !nueva.ctrl.signal.aborted) {
          nueva.avance = filas;
          nueva.alAvance.forEach(function (f) { f(filas); });
        }
        return complemento.then(function (jj) {
          return mismaRelease(man, jj) ? unirConjunto(filas, jj) : sinAvance();
        });
      }, function () {
        if (nueva.ctrl.signal.aborted) throw cancelada();
        ctrlDesde.abort();
        complemento.catch(function () {});
        return sinAvance();
      });
    }
    /* El Avance solo vale si la vista pide más allá de su frontera; por debajo
       el complemento estaría vacío y la consulta de siempre es más corta.
       Con el manifiesto ya conocido todo sale en este mismo turno (el
       precalentado y `lanzar` cuentan con ello); la primera vez espera a él. */
    function caminoDeSiempre() {
      return (prof <= AVANCE_FRONTERA) ? sinAvance()
        : (avanceManifiesto !== undefined) ? conAvance(avanceManifiesto)
        : manifiestoAvance().then(conAvance);
    }
    /* Banco del globular (#583): dentro de su círculo, las filas del fichero
       (con la marca de campo); fuera, solo la franja al proxy, sin `desde`:
       es campo lejano y el núcleo no se pide nunca. Las filas del banco son
       la vista provisional mientras llega la franja (sustituyen al Avance:
       traen hasta G ≤ 20 al instante). Un banco que falla → el camino de
       siempre. */
    function conBanco(man) {
      var b = man && bancoDelCono(man, cono);
      if (!b) return caminoDeSiempre();
      var tramos = Math.ceil(magQ * 2 - 1e-9), dr4 = man.release === 'dr4';
      // DR4 pide un tramo más (0,5 mag): el color estimado de la fila más débil mira hasta magQ + 0,25.
      return filasBanco(man, b.g, dr4 ? Math.min(tramos + 1, 42) : tramos).then(function (datos) {
        if (nueva.ctrl.signal.aborted) throw cancelada();
        var dentro = bancoEnCono(datos, cono, b.excl, magQ);
        marcarRelease(dentro, dentro, man.release);
        if (dr4) dentro.banco = { datos: datos, mag: magQ + 0.5 };   // la caché puede traer más
        if (b.dentro) return dentro;
        nueva.avance = dentro;
        nueva.alAvance.forEach(function (f) { f(dentro); });
        return fetchGaia(sRa, sDec, sRad, sMag, nueva.ctrl, alPendiente, null, b.excl).then(function (jj) {
          /* Solo lo de fuera del círculo: blinda contra un proxy viejo que
             ignore `excl` (devolvería el cono entero y el núcleo saldría dos
             veces), como unirConjunto con `desde`. */
          var e = vectorDe(b.excl[0], b.excl[1]), cosE = Math.cos(b.excl[2] * Math.PI / 180);
          var arr = dentro.concat((jj.data || []).filter(function (f) {
            var p = vectorDe(f[0], f[1]);
            return f[2] != null && p[0] * e[0] + p[1] * e[1] + p[2] * e[2] < cosE;
          }));
          arr.release = dentro.release;
          arr.banco = dentro.banco;
          arr.fondo = unirFondos(dentro.fondo, jj.fondo || null);
          return arr;
        });
      }, function () {
        if (nueva.ctrl.signal.aborted) throw cancelada();
        return caminoDeSiempre();
      });
    }
    /* Con el manifiesto aún en vuelo solo espera una vista que toca un
       globular: las demás salen en este mismo turno, a la vez que la placa
       (scripts/test_peticion_vista.js). */
    nueva.promise = ((bancoManifiesto !== undefined) ? conBanco(bancoManifiesto)
      : cercaDeGlobular(cono) ? manifiestoBanco().then(conBanco)
      : caminoDeSiempre()).then(function (arr) {
        /* Corte del catálogo (#594): lo que se PIDIÓ, magQ, por todos los
           caminos. Con banco por encima del techo NO es fondo.corte: la banda
           (fondo.corte, magQ] ya entra por veloSB y el velo (1 − c) no puede
           llevarla otra vez. */
        arr.corte = magQ;
        return arr;
      });
    // La más reciente al final (las claves no son enteros: orden de inserción);
    // se expulsan las asentadas más viejas. Las pendientes tienen vistas esperando.
    delete cacheGaia[clave]; cacheGaia[clave] = nueva;
    var claves = Object.keys(cacheGaia);
    for (var i = 0, n = claves.length; i < claves.length && n > GAIA_CACHE_MAX; i++) {
      if (cacheGaia[claves[i]].asentada) { delete cacheGaia[claves[i]]; n--; }
    }
    // Resuelta (o caída), ya no está pendiente: una vista posterior no debe
    // recibir el aviso viejo ni la provisional, ni la entrada retener oyentes.
    var asentar = function () {
      nueva.pendiente = null; nueva.avisos = [];
      nueva.avance = null; nueva.alAvance = []; nueva.asentada = true;
    };
    nueva.promise.then(asentar, asentar);
    nueva.promise.catch(function () { if (cacheGaia[clave] === nueva) delete cacheGaia[clave]; });
    return nueva.promise;
  }
  // En el navegador el manifiesto sale ya al cargar, para que la primera vista
  // no lo espere. (Los tests cargan el módulo sin fetch en window.)
  if (typeof window.fetch === 'function') { manifiestoAvance(); manifiestoBanco(); }

  /* ── Placas del DSS: URL del proxy ──────────────────────────────────────────
     Fuente única de la petición a dss-proxy.php, compartida por el simulador y
     por el formulario de registro. El proxy valida las coordenadas con
     /^[0-9+\-.: ]{1,24}$/, así que aquí NO caben ni "h" ni "°": los grados se
     escriben en sexagesimal llano. Una coordenada que ya viene en texto (el
     catálogo del simulador) pasa tal cual. */
  var DSS_PROXY_URL   = '/wp-content/uploads/bitacora/dss-proxy.php';
  // Casilla «Halo de los globulares» (#660): false apaga el campo estadístico.
  var CAMPO_ESTADISTICO = true;
  /* Tope de campo por fuente, medido sobre M42 el 2026-09-26 (#383). SkyView
     une las placas en su servidor y sirve 3° de cielo limpio; a 4° ya se ve la
     costura. El ESO, que es el respaldo, devuelve HTML de error por encima de
     120′. El proxy repite los dos topes del lado del servidor. */
  var DSS_MAX_ARCMIN  = 180;
  var ESO_MAX_ARCMIN  = 120;
  var DSS_MIN_ARCMIN  = 1;

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function gradosAHms(deg) {
    var h = (((deg % 360) + 360) % 360) / 15, hh = Math.floor(h), m = (h - hh) * 60, mm = Math.floor(m), ss = Math.round((m - mm) * 60);
    if (ss === 60) { ss = 0; mm++; } if (mm === 60) { mm = 0; hh = (hh + 1) % 24; }
    return pad2(hh) + ' ' + pad2(mm) + ' ' + pad2(ss);
  }
  function gradosADms(deg) {
    var sign = deg < 0 ? '-' : '+', a = Math.abs(deg), dd = Math.floor(a), m = (a - dd) * 60, mm = Math.floor(m), ss = Math.round((m - mm) * 60);
    if (ss === 60) { ss = 0; mm++; } if (mm === 60) { mm = 0; dd++; }
    return sign + pad2(dd) + ' ' + pad2(mm) + ' ' + pad2(ss);
  }
  /* Centro del campo movido un número entero de pasos, con un paso = 10 % del
     campo real DIBUJADO (el `arcmin` que se le pasa al render, que en la placa
     del DSS puede venir recortado). Fuente única del encuadre desplazado para
     el simulador y para el formulario de registro, que son las dos páginas que
     cargan este módulo.

     El paso vale lo mismo EN CIELO en las dos direcciones, así que el de RA se
     divide por cos(dec): los meridianos se juntan hacia el polo y sin esa
     división el 10 % se encogería con la declinación. pasoX cuenta hacia RA
     creciente (Este, la IZQUIERDA del lienzo) y pasoY hacia el norte.

     El coseno es el de la declinación DE PARTIDA, no el de la ya desplazada:
     así el paso en RA de un clic en diagonal vale lo mismo que el de un clic
     al este puro desde el mismo centro.

     Quien llama debe guardar los pasos ACUMULADOS y pedir el centro de una sola
     vez desde el original, no encadenar llamadas sobre el centro ya movido: el
     coseno cambia con la declinación, así que ir clic a clic hace que el
     encuadre dependa del orden en que se pulsaron los botones. */
  function centroDesplazado(o) {
    var paso = 0.10 * (o.arcmin || 0) / 60;                        // grados
    var dec  = Math.max(-90, Math.min(90, o.dec + (o.pasoY || 0) * paso));
    // Junto al polo el coseno tiende a cero y el paso en RA se dispara; el
    // suelo lo deja en el de 89,9°, donde un campo ya abarca todos los husos.
    var cos  = Math.max(Math.cos(o.dec * Math.PI / 180), Math.cos(89.9 * Math.PI / 180));
    var ra   = o.ra + (o.pasoX || 0) * paso / cos;
    // La normalización solo cuando hace falta: el resto sobre 360 de una RA que
    // ya está en rango le mete error de coma flotante, y con paso cero el
    // centro tiene que volver idéntico.
    if (ra < 0 || ra >= 360) { ra = ((ra % 360) + 360) % 360; }
    return { ra: ra, dec: dec };
  }

  /* Rótulo del desplazamiento, en el idioma del observador: «desplazado 0,3° E,
     0,1° N». Los pasos son los ACUMULADOS y el campo, el realmente dibujado (el
     mismo `arcmin` que come centroDesplazado), así que el grado que sale es el
     que se ve. pasoX cuenta hacia el Este (izquierda del lienzo) y pasoY hacia
     el norte. Sin desplazamiento devuelve cadena vacía: quien llama decide si
     eso es un hueco o un «centrado en el objeto». */
  function rotuloDesplazamiento(o) {
    var paso = 0.10 * (o.arcmin || 0) / 60;
    function grados(n) { return (Math.abs(n) * paso).toFixed(1).replace('.', ',') + '\u00b0'; }
    var partes = [];
    if (o.pasoX) partes.push(grados(o.pasoX) + ' ' + (o.pasoX > 0 ? 'E' : 'O'));
    if (o.pasoY) partes.push(grados(o.pasoY) + ' ' + (o.pasoY > 0 ? 'N' : 'S'));
    return partes.length ? 'desplazado ' + partes.join(', ') : '';
  }

  /* Dónde quedó el objeto cuando el desplazamiento lo saca del campo (#269).
     Devuelve null mientras se vea —el campo es el DIÁMETRO, así que el radio son
     5 pasos del 10 %— y, cuando no, el ángulo EN PANTALLA hacia él y su
     separación al centro, ya redactada.

     El ángulo se mide como los de CSS (0° a la derecha, creciendo hacia abajo) y
     sale directamente de los pasos: mover el campo al Este deja el objeto a la
     derecha y moverlo al Norte lo deja abajo, porque lo que se ve corre al revés
     que la ventana. Ese mismo número vale para un rotate().

     Quien llama pinta la marca donde tenga el borde (el círculo del simulador o
     la vista del modal): aquí solo está la regla, que es la que no puede
     divergir entre las dos páginas. */
  function marcaBorde(o) {
    var px = o.pasoX || 0, py = o.pasoY || 0;
    var pasos = Math.sqrt(px * px + py * py);
    if (pasos <= 5 || !(o.arcmin > 0)) return null;
    var grados = pasos * 0.10 * o.arcmin / 60;
    return {
      angulo: Math.atan2(py, px) * 180 / Math.PI,
      grados: grados,
      // El redondeo decide la unidad, no el valor crudo: 0,996° son 60\u2032, que
      // en minutos no se escribe.
      texto: Math.round(grados * 60) < 60 ? Math.round(grados * 60) + '\u2032'
                                          : grados.toFixed(1).replace('.', ',') + '\u00b0'
    };
  }

  /* A qué distancia del centro va la marca, en % del lado de la CAJA que la
     contiene (el % que se le pone a left/top). Tan cerca del borde del círculo
     como quepa ENTERA: el círculo recorta lo que se salga y encoge con el campo
     aparente del ocular, así que un radio fijo se comería el número justo con
     los oculares estrechos. Se mide por la diagonal porque en las diagonales lo
     primero que toca el borde es la esquina de la marca.

     `circulo` es el lado del campo dibujado y `caja` el del elemento sobre el
     que se posiciona; en el simulador son el mismo (el círculo ES la vista), y
     en el modal del registro el círculo es solo una parte del lienzo. */
  function radioMarca(o) {
    var caja = o.caja || o.circulo;
    if (!(caja > 0)) return 0;
    var media = Math.sqrt(o.ancho * o.ancho + o.alto * o.alto) / 2 + 4;   // +4: sin pegarse al filo
    return Math.max(0, 50 * (o.circulo / caja) - 100 * media / caja);
  }

  /* Lado que de verdad cubre la placa de `fuente` (SkyView por defecto). */
  function ladoPlaca(arcmin, fuente) {
    var max = (fuente === 'eso') ? ESO_MAX_ARCMIN : DSS_MAX_ARCMIN;
    return Math.min(max, Math.max(DSS_MIN_ARCMIN, arcmin || DSS_MIN_ARCMIN));
  }
  function urlPlaca(o) {
    var ra  = (typeof o.ra === 'number')  ? gradosAHms(o.ra)  : String(o.ra);
    var dec = (typeof o.dec === 'number') ? gradosADms(o.dec) : String(o.dec);
    var lado = ladoPlaca(o.arcmin, o.fuente).toFixed(1);
    return (o.base || DSS_PROXY_URL) +
      '?ra=' + encodeURIComponent(ra) + '&dec=' + encodeURIComponent(dec) +
      '&equinox=J2000&name=' +
      '&x=' + lado + '&y=' + lado +
      '&Sky-Survey=' + encodeURIComponent(o.survey || 'DSS2-red') +
      '&fuente=' + encodeURIComponent(o.fuente || 'skyview') +
      '&mime-type=download-gif';
  }

  /* Carga una placa; resuelve a null si el servidor no responde (para poder
     decidir el respaldo en vez de dejar el lienzo negro). Sigue sin rechazar
     nunca: el timeout (`o.timeout`, ms) y la cancelación (`o.signal`) también
     resuelven a null, que para quien llama es lo mismo que una placa caída. Al
     cancelar se suelta la imagen (src vacío) para que el navegador corte la
     descarga. */
  function cargarPlaca(url, o) {
    o = o || {};
    return new Promise(function (res) {
      var im = new Image(), t;
      function fin(v) {
        clearTimeout(t);
        if (o.signal) o.signal.removeEventListener('abort', corta);
        res(v);
      }
      function corta() { im.onload = im.onerror = null; im.src = ''; fin(null); }
      im.crossOrigin = 'anonymous';
      im.onload = function () { fin(im); };
      im.onerror = function () { fin(null); };
      if (o.signal) {
        if (o.signal.aborted) { res(null); return; }
        o.signal.addEventListener('abort', corta, { once: true });
      }
      if (o.timeout > 0) t = setTimeout(corta, o.timeout);
      im.src = url;
    });
  }
  // Luma (0-255) por píxel de una placa ya cargada; null si el navegador
  // bloquea la lectura (CORS).
  function lumasDePlaca(imagen, SIZE) {
    var c = document.createElement('canvas'); c.width = c.height = SIZE;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(imagen, 0, 0, SIZE, SIZE);
    var dd;
    try { dd = ctx.getImageData(0, 0, SIZE, SIZE).data; } catch (e) { return null; }
    var v = new Float32Array(SIZE * SIZE);
    for (var i = 0, j = 0; j < v.length; i += 4, j++) v[j] = (dd[i] + dd[i + 1] + dd[i + 2]) / 3;
    return v;
  }

  // Ganancia global del dibujo actual (ver capaEstrellas).
  var ganActual = 1;

  /* ── Sprites (glow, brazo de difracción) ──
     Solo los usan dibujar() y capaEstrellas con rasterArea: false (#808).
     El núcleo de la estrella YA NO usa un sprite cacheado: el halo (blur)
     depende del brillo de cada estrella (ver blurEstrella), así que se dibuja
     con un gradiente propio por estrella en dibujarEstrellaColor (blanca o de
     color, mismo camino). */
  var GLOW_SPRITE = null, SPIKE_SPRITE = null, SPIKE_TINT = {};
  var STOPS_GLOW = [[0, 0.9], [0.5, 0.3], [1, 0]];   // compartidos con capaEstrellas (#808)
  function spriteGlow() {
    if (GLOW_SPRITE) return GLOW_SPRITE;
    var S = 32, m = S / 2;
    var c = document.createElement('canvas'); c.width = c.height = S;
    var g = c.getContext('2d'), gr = g.createRadialGradient(m, m, 0, m, m, m);
    STOPS_GLOW.forEach(function (s) { gr.addColorStop(s[0], 'rgba(255,255,255,' + s[1] + ')'); });
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    return (GLOW_SPRITE = c);
  }
  // Alfa del brazo de difracción: u, de la estrella (0) a la punta (1); t, del eje (0) al borde (±1).
  function perfilSpike(u, t) {
    var arg = Math.max(1, CFG.spikes.lobulos) * Math.PI * u;
    var s = arg < 1e-6 ? 1 : Math.sin(arg) / arg;
    var g0 = Math.min(1, u / 0.12);
    return s * s * (1 - u) * (g0 * g0 * (3 - 2 * g0)) * Math.exp(-(t * t) * 10);
  }
  function spriteSpike() {
    if (SPIKE_SPRITE) return SPIKE_SPRITE;
    var W = 256, H = 32, m = H / 2;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var ctx = c.getContext('2d'), im = ctx.createImageData(W, H);
    for (var x = 0; x < W; x++) {
      for (var y = 0; y < H; y++) {
        /* y+0,5 es el CENTRO de la fila: sin ese medio píxel el eje del brazo
           cae en la frontera entre filas y no en mitad del sprite, así que el
           perfil transversal queda descentrado (centro de masa en 16,5 de 32) y
           los cuatro brazos salen desviados en el mismo sentido de giro: la
           cruz en molinete. Lo mide scripts/test_simetria_estrella.js. */
        var a = perfilSpike(x / (W - 1), (y + 0.5 - m) / m), idx = (y * W + x) * 4;
        im.data[idx] = im.data[idx + 1] = im.data[idx + 2] = 255;
        im.data[idx + 3] = Math.round(255 * Math.max(0, Math.min(1, a)));
      }
    }
    ctx.putImageData(im, 0, 0);
    return (SPIKE_SPRITE = c);
  }
  /* Un sprite por color redondeado a entero, y el color de una estrella es
     continuo: una sesión larga (zoom, pan, cambios de equipo) va dejando un
     lienzo de 256x32 por tono nuevo y no suelta ninguno. Se topa como la caché
     del grano —vaciar entera al llegar al tope, que es O(1); el patrón real
     (pocas estrellas con spikes por campo) reconstruye enseguida lo que hace
     falta—. */
  var SPIKE_TINT_TOPE = 512;
  function spriteSpikeColor(rgb) {
    if (!rgb) return spriteSpike();
    var r = Math.round(rgb[0]), gc = Math.round(rgb[1]), b = Math.round(rgb[2]), key = r + ',' + gc + ',' + b;
    if (SPIKE_TINT[key]) return SPIKE_TINT[key];
    if (Object.keys(SPIKE_TINT).length >= SPIKE_TINT_TOPE) { SPIKE_TINT = {}; }
    var base = spriteSpike();
    var c = document.createElement('canvas'); c.width = base.width; c.height = base.height;
    var g = c.getContext('2d');
    g.drawImage(base, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = 'rgb(' + r + ',' + gc + ',' + b + ')';
    g.fillRect(0, 0, c.width, c.height);
    return (SPIKE_TINT[key] = c);
  }
  /* Largo de cada brazo en píxeles de lienzo; 0 si la estrella no lleva espigas. */
  function largoSpikes(g, escala) {
    var cf = CFG.spikes, sobre = cf.magMax - g;
    if (sobre <= 0) return 0;
    /* L ∝ √flujo. El brazo difracta como una rendija (Babinet) y la envolvente
       del sinc² cae como 1/u², así que la espiga se ve hasta donde esa cola
       supera el umbral: ×10 de flujo alarga ×√10, no ×10. 10^(0,2·sobre) es
       justo √(10^(0,4·sobre)) = la raíz del flujo relativo a magMax.
       Como el radio: el tope, sobre la longitud nominal; la escala, después. */
    var L = Math.min(cf.longMax, cf.longRef * Math.pow(10, 0.2 * sobre)) * escala;
    return (L < 3) ? 0 : L;
  }
  function alfaSpikes(g) {
    var cf = CFG.spikes;
    return Math.min(1, cf.intensidad * ((cf.magMax - g) / cf.rango));
  }
  /* L: el de largoSpikes, calculado una vez en planEstrellas (el mismo que
     fija el radio de solape de la estrella). */
  function dibujarSpikes(ctx, x, y, g, L, rgb) {
    var cf = CFG.spikes;
    if (!L) return;
    var alpha = alfaSpikes(g);
    var sp = spriteSpikeColor(rgb), H = cf.grosor, paso = 2 * Math.PI / cf.brazos;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(cf.angulo * Math.PI / 180);
    ctx.globalAlpha = alpha * ganActual;
    for (var k = 0; k < cf.brazos; k++) { ctx.drawImage(sp, 0, -H / 2, L, H); ctx.rotate(paso); }
    ctx.restore();
  }

  /* ── Tamaño y color de cada estrella ──

     El tamaño con que se dibuja una estrella es un tamaño APARENTE: lo que el ojo
     ve en el ocular. Y el tamaño aparente NO depende de cuánto cielo entra en el
     campo, solo del aumento y del brillo de la estrella. Dos oculares de la misma
     focal (mismo aumento) tienen que dibujarla igual: el de campo más ancho
     enseña MÁS CIELO alrededor, no estrellas más gordas.

     Quien consume esto (el simulador y el generador del registro) dibuja el
     lienzo y luego lo muestra a un diámetro proporcional al campo aparente del
     ocular —un ocular de 100° ocupa más ventana que uno de 50°—. Por eso, para
     que el tamaño en PANTALLA no dependa del campo aparente, el radio en píxeles
     del lienzo tiene que ir con 1/afov: lo que la ventana estira, la escala lo
     encoge, y queda solo el aumento.

     Antes esta escala se calculaba con el campo REAL en arcmin
     (`sqrt(90/arcmin)`, acotada a 2×), que es justo la variable equivocada: con
     el mismo aumento, un Ethos de 100° y un AstroPhysics de ~46° dan campos
     reales distintos, así que la misma estrella salía casi el doble de grande en
     pantalla con el Ethos. Y como el par de una doble sí caía a la separación
     correcta, el par se fundía en una mancha con un ocular y se separaba con el
     otro: la separación parecía depender del campo aparente.

     Ojo: la ventana del simulador deja de crecer a partir de AFOV_REF (110°), así
     que por encima de ese campo aparente la compensación ya no es exacta. Es un
     límite de la página, no de esta ley. */
  /* El segundo factor es la RESOLUCIÓN del lienzo: los tamaños "artísticos"
     (suelo de visibilidad, glow, aureola, spikes) están en píxeles calibrados
     al lienzo de TAM_LIENZO_MIN, pero el lienzo se enseña siempre al mismo
     diámetro en pantalla, así que a pantalla completa (1200/1440 px) esos
     píxeles valen menos ángulo. Sin este factor las estrellas salían más
     pequeñas Y más apagadas —el término físico de radioEstrella sí va en
     píxeles de lienzo, así que la dilución hundía el alfa de pico—.

     Solo AMPLÍA: tamLienzo nunca baja de TAM_LIENZO_MIN, así que por debajo de
     esa cifra no hay caso real que compensar —y encogerlo cambiaría el dibujo
     de los lienzos pequeños que usan los tests y los sprites—. */
  function escalaLienzo(size) { return (size > 0) ? Math.max(1, size / TAM_LIENZO_MIN) : 1; }
  function escalaEstrellas(afov, size) {
    var a = (afov > 0) ? afov : CFG.escalaMagAfov;
    return CFG.escalaMagAfov / a * escalaLienzo(size);
  }

  /* null / '' → null, y NO 0: el catálogo deja en null lo que no sabe, y `+null`
     es 0, que como magnitud sería una estrella falsa deslumbrante. */
  function numONulo(v) {
    if (v == null || v === '') return null;
    var n = +v;
    return isFinite(n) ? n : null;
  }
  /* ── ¿La orientación de esta doble es una suposición? (issue #133) ───────────
     El catálogo de estrellas que Gaia DR3 no trae declara en cada fila su
     `origen`: 'medida' (astrometría propia de Hipparcos), 'derivada'
     (compañera colocada a un ángulo medido, WDS o Hipparcos) o 'asumida'
     (compañera colocada al ángulo por defecto de 55°, porque nadie publica
     el suyo). Sólo ese último escalón se le confiesa al observador: si el
     aviso saliera también con un ángulo medido, dejaría de significar algo.

     El vínculo entre la fila y la doble es POSICIONAL, con el mismo ancla de
     40″ del generador (gen_hipparcos.py, RADIO_ANCLA_ARCSEC): cubre el
     desajuste de época entre el catálogo de dobles —J2000, con AR redondeada
     a segundos enteros de tiempo— y estas filas, ya propagadas a 2016.0.

     Pero la fila 'asumida' es la COMPAÑERA, no la primaria, así que cae a la
     separación del par de la posición del catálogo, y el ángulo al que cae es
     justo lo que no se sabe. La zona buscada es por eso un ANILLO de radio
     `sep` y no un disco de radio `sep`: con el disco, un par de 3705″ —los
     hay— barría un grado entero de cielo y cualquier fila asumida ajena caía
     dentro. El centro se acepta también, por si el catálogo diera la posición
     de la compañera en vez de la de la primaria. */
  var RADIO_ASUMIDA = 40;   // ″ el mismo ancla que usa el generador
  function orientacionAsumida(o) {
    var filas = (typeof window !== 'undefined') && window.BITACORA_ESTRELLAS_BRILLANTES;
    if (!o || !filas || !filas.length) return false;
    var ra0 = numONulo(o.ra), dec0 = numONulo(o.dec);
    if (ra0 == null || dec0 == null) return false;
    var sep = numONulo(o.sep) || 0;
    var cos0 = Math.cos(dec0 * Math.PI / 180);
    for (var i = 0; i < filas.length; i++) {
      var f = filas[i];
      if (f[5] !== 'asumida') continue;
      var dra = (((f[0] - ra0 + 540) % 360) - 180) * cos0, ddec = f[1] - dec0;
      var d = Math.sqrt(dra * dra + ddec * ddec) * 3600;         // ″
      if (d <= RADIO_ASUMIDA || Math.abs(d - sep) <= RADIO_ASUMIDA) return true;
    }
    return false;
  }

  /* ── La imagen estelar de VERDAD: disco de Airy + seeing ─────────────────────
     Una estrella es una fuente puntual: lo que se ve en el ocular es su patrón de
     difracción. El radio del primer anillo oscuro (criterio de Rayleigh) es
     1,22·λ/D, que a 550 nm son 138″/D(mm) — para un 114 mm, 1,21″; su límite de
     Dawes (116/D = 1,02″) es un 19 % más apretado, como debe ser.

     De ahí salen las dos cosas que el modelo anterior no tenía:
       · va como 1/D  → más apertura, estrellas más apretadas al mismo aumento;
       · es un ángulo de CIELO fijo → el aumento lo agranda, así que las estrellas
         ENGORDAN con el aumento. Es la sensación del ocular, y es real.

     `radioAiry` es ese radio de Rayleigh; `radioImagenEstelar`, abajo, la HWHM.

     El seeing entra en cuadratura porque son dos borrones independientes. Con
     apertura grande es el que manda: es lo que impide que un 400 mm dé estrellas
     cuatro veces más finas que un 100 mm. */
  function radioAiry(aperturaMm) {
    var D = (aperturaMm > 0) ? aperturaMm : 0;
    if (!D) return null;
    return CFG.airyArcsec / D;
  }
  /* Devuelve la HWHM (semianchura a media altura) de la imagen estelar, en ″: el
     doble es su FWHM. Los dos términos de la cuadratura son HWHM: la del perfil
     de Airy (su FWHM es 1,029·λ/D, Born & Wolf §8.5.2, frente a 1,22·λ/D del radio
     de Rayleigh) y la del seeing. Hasta #547 se sumaba el radio de Rayleigh con la
     HWHM del seeing, dos clases distintas: +70 % a 70 mm, +17 % a 200 mm. */
  var AIRY_FWHM_SOBRE_RAYLEIGH = 1.029 / 1.22;
  function radioImagenEstelar(aperturaMm) {
    var rAiry = radioAiry(aperturaMm);
    if (rAiry == null) return null;
    var hAiry = rAiry * AIRY_FWHM_SOBRE_RAYLEIGH / 2;                  // HWHM de Airy
    var hSeeing = (CFG.seeingArcsec > 0 ? CFG.seeingArcsec : 0) / 2;   // HWHM del seeing
    return Math.sqrt(hAiry * hAiry + hSeeing * hSeeing);
  }

  /* Radio con el que se DIBUJA una estrella, en píxeles del lienzo.

     Dos términos, sumados en cuadratura porque cada uno manda en un régimen:

       · el FÍSICO, la imagen estelar de arriba llevada a píxeles con la escala de
         placa del campo. Es el que crece con el aumento y se aprieta con la
         apertura;
       · el SUELO DE VISIBILIDAD, el tamaño aparente por magnitud de siempre. Existe
         porque la ventana tiene ~500 px para 72-100° de campo aparente: a aumentos
         normales la imagen estelar real cae MUY por debajo del píxel (una mag 13 de
         M13 a 133× son 0,23 px) y sin suelo el globular desaparece.

     Por eso a poco aumento el dibujo lo gobierna el suelo —y no cambia nada de lo
     ya calibrado— y a mucho aumento lo gobierna la física, que es justo donde el
     observador nota que las estrellas engordan y que enfocar cuesta más.

     La cuadratura, y no un max(), para que el paso de un régimen a otro sea suave:
     un salto en el tamaño al cambiar de ocular se vería como un parpadeo. */
  function sueloEstrella(o) {
    var blur = (o.blur != null) ? o.blur : CFG.blur;
    var D = (o.apertura > 0) ? o.apertura : CFG.aureolaAperturaRef;
    var factorApertura = Math.pow(D / CFG.aureolaAperturaRef, 2);
    var flujoRel = (o.g != null) ? factorApertura * Math.pow(10, -0.4 * o.g) : 0;
    var sueloBase = Math.min(CFG.radioSueloMax, CFG.radioSuelo + CFG.radioSueloMag * Math.pow(flujoRel, CFG.radioSueloExp));
    var suelo = sueloBase * (1 + blur) * escalaEstrellas(o.afov, o.size);
    var sep = +o.sep, arcmin = +o.arcmin, size = +o.size;
    if (sep > 0 && arcmin > 0 && size > 0) {
      var sepPx = sep * size / (arcmin * 60);                           // ″ → px de lienzo
      suelo = Math.min(suelo, Math.max(CFG.radioSueloMin * escalaLienzo(size), sepPx * CFG.margenSuelo));
    }
    return suelo;
  }
  /* Perfil del sprite de una estrella: stops [ρ, alpha] del gradiente radial,
     con ρ en fracción del radio dibujado. Lo usan el dibujo
     (dibujarEstrellaColor) y la fotometría de imagenEstrella, para que no se
     separen. dCore al cuadrado, no lineal: ver dibujarEstrellaColor. */
  function perfilSprite(blur) {
    var d = 1 / Math.pow(1 + (blur != null ? blur : CFG.blur), 2);
    return [[0, 1], [d * 0.55, 0.9], [d, 0.6], [d + (1 - d) * 0.35, 0.18], [1, 0]];
  }
  // Flujo de la capa por unidad de v/255·alpha: F/Fref = 10^(K·a·p) − 1 (pintarFot).
  function kFlujoCapa() { return (FOT.SB_NEGRO - FOT.SB_BLANCO) / 2.5; }
  /* Flujo del sprite por unidad de área del disco, en Fref:
     G(a) = ∫₀¹ (10^(K·a·p(ρ)) − 1)·2ρ dρ. Cerrada por tramos (p lineal en ρ):
     ∫ρ·e^(bρ) dρ = e^(bρ)·(ρ/b − 1/b²); con |b| pequeño, la serie, para no
     restar dos números enormes. */
  function flujoSprite(a, stops) {
    var c = a * kFlujoCapa() * Math.LN10, total = 0;
    for (var i = 1; i < stops.length; i++) {
      var r0 = stops[i - 1][0], p0 = stops[i - 1][1], r1 = stops[i][0], p1 = stops[i][1];
      if (!(r1 > r0)) continue;
      var m = (p1 - p0) / (r1 - r0), b = c * m, A = Math.exp(c * (p0 - m * r0));
      total += A * (Math.abs(b) < 1e-3
        ? (r1 * r1 - r0 * r0) / 2 + b * (r1 * r1 * r1 - r0 * r0 * r0) / 3 + b * b * (Math.pow(r1, 4) - Math.pow(r0, 4)) / 8
        : Math.exp(b * r1) * (r1 / b - 1 / (b * b)) - Math.exp(b * r0) * (r0 / b - 1 / (b * b)));
    }
    return 2 * total - 1;
  }
  /* Radio (en fracción del sprite) donde el FLUJO de la capa cae a la mitad del
     central. Con a alto, flujoDeValor es muy convexa y el perfil lineal sale
     mucho más estrecho que el de v (ADR 0043, enmienda de #551). a → 0 da el
     de v (p = 0,5). */
  function rhoMediaFlujo(a, stops) {
    var x = a * kFlujoCapa();
    var pm = (x > 1e-6) ? Math.log10(1 + (Math.pow(10, x) - 1) / 2) / x : 0.5;
    for (var i = 1; i < stops.length; i++) {
      var p0 = stops[i - 1][1], p1 = stops[i][1];
      if (pm >= p1) return stops[i - 1][0] + (pm - p0) * (stops[i][0] - stops[i - 1][0]) / (p1 - p0);
    }
    return 1;
  }
  /* Tamaño y alpha de una estrella resuelta (ADR 0043, P3 y enmienda de #551).

     · Tamaño: Rtot = √(suelo² + (r_fís/ρ½(a))²). r_fís es la HWHM física en px de
       lienzo; dividida por ρ½(a) pasa a radio de sprite, así que donde manda la
       física la media altura LINEAL del sprite cae en r_fís (FWHM física). El
       suelo sigue siendo el radio dibujado de siempre.
     · Alpha: conserva ΣF. G(a)·Rtot² = G(a_rampa)·suelo²: el aumento reparte la
       luz que tendría un sprite de radio suelo, no la crea ni la destruye.

     Hay un solo a en (0, a_rampa] que cumple las dos: φ(a) = G0/G(a) − suelo² −
     (r_fís/ρ½(a))² baja con a. Bisección.

     `o.mlim` y `o.g` dan a_rampa (rama A). Sin ellos, o con la rama B, no hay
     perfil lineal que calibrar: Rtot = √(suelo² + r_fís²), como antes de #551,
     y el alpha no se toca. */
  function imagenEstrella(o) {
    var suelo = sueloEstrella(o);
    var blur = (o.blur != null) ? o.blur : CFG.blur, stops = perfilSprite(blur);
    var arcmin = +o.arcmin, size = +o.size, theta = radioImagenEstelar(o.apertura);
    var conRampa = !CFG.alfaPorFlujo && o.g != null && o.mlim != null;
    var aR = conRampa ? alfaEstrella(o.g, o.mlim, 0) : null;
    if (theta == null || !(arcmin > 0) || !(size > 0)) return { suelo: suelo, Rtot: suelo, alfa: aR };   // sin equipo, como antes
    var rf = theta * size / (arcmin * 60);                                // HWHM física, px de lienzo
    if (!conRampa) return { suelo: suelo, Rtot: Math.sqrt(suelo * suelo + rf * rf), alfa: null };
    var G0 = flujoSprite(aR, stops) * suelo * suelo, lo = 0, hi = aR;
    for (var i = 0; i < 30; i++) {   // 2^-30: a exacto a 1e-9
      var m = (lo + hi) / 2, rm = rf / rhoMediaFlujo(m, stops);
      if (G0 / flujoSprite(m, stops) - suelo * suelo - rm * rm > 0) lo = m; else hi = m;
    }
    var a = (lo + hi) / 2, r = rf / rhoMediaFlujo(a, stops);
    return { suelo: suelo, Rtot: Math.sqrt(suelo * suelo + r * r), alfa: a };
  }
  function radioEstrella(o) { return imagenEstrella(o).Rtot; }
  /* Alpha del DISCO de una estrella resuelta, antes del reparto (la rampa).
     radioArcsec es el radio DIBUJADO (Rtot) en segundos de arco; solo lo usa la
     rama B. El reparto por el aumento lo hace imagenEstrella conservando ΣF.

     Rama A (por defecto): rampa lineal en el margen de detección (mlim - g).
     Es un margen, no un brillo: la misma estrella cambia de alpha cuando cambia
     el cielo, y el blanco puro cae en g = mlim - 11,5, una magnitud que no
     existe en un cúmulo abierto. De ahí el campo "apagado" que solo se anima
     falseando el SQM (que en realidad añade estrellas, no brillo).

     Rama B (CFG.alfaPorFlujo): INCORRECTA, banco de comparación, no candidata
     -ver ADR 0018 y scripts/test_alfa_apertura.js-. Es puro contraste, y el
     contraste estrella/cielo no depende de la apertura a igualdad de aumentos:
     pinta un 18" más apagado que un 8". Además reparte el flujo sobre el disco
     DIBUJADO, cuyo tamaño ya lleva (D/Dref)² por sueloEstrella, así que cancela
     el D² una segunda vez. La ganancia del tubo grande es de umbral (mlim), que
     es justo lo que esta rama deja de mirar.

     La misma cadena que todo lo demás. El flujo de
     la estrella repartido en el disco que se dibuja, medido contra el cielo de
     REFERENCIA (Fref, sqm 21) -el mismo con el que pintarFot vuelve a leer esta
     capa: flujoDeValor(v, c.Fref, c.rango)-. Lo que se pinta y lo que se lee
     pasan a ser la misma magnitud, y el alpha deja de depender del cielo de la
     escena. La dilución NO se aplica aparte: el área del disco ya la lleva.

     ponytail: el sprite tiene perfil radial, no es un disco plano, así que esto
     es el techo de brillo, no el flujo integrado exacto; si hiciera falta
     conservar flujo al píxel, el factor perfil/plano entra aquí. */
  /* Curva de la rampa del disco resuelto (ADR 0019). x = mlim − g, margen en
     magnitudes. (10^(0,4·β·x) − 1)/(10^(0,4·β·magBlanco) − 1):
       · β=0   → x/magBlanco, el límite lineal de Fechner (producción);
       · β≈0,5 → ley de potencia de Stevens para fuente PUNTUAL: comprime el
         extremo tenue y expande el contraste frente a las brillantes.
     Normalizada a 1 en x = magBlanco; el recorte a 1 lo hace alfaEstrella. */
  function rampaEstrella(x) {
    if (x <= 0) return 0;
    var b = CFG.alfaBeta;
    if (!b) return x / CFG.magBlanco;
    return (Math.pow(10, 0.4 * b * x) - 1) / (Math.pow(10, 0.4 * b * CFG.magBlanco) - 1);
  }
  function alfaEstrella(g, mlim, radioArcsec) {
    if (!CFG.alfaPorFlujo) {
      return Math.min(1, Math.max(CFG.alfaMin, CFG.brillo * rampaEstrella(mlim - g)));
    }
    var area = Math.PI * radioArcsec * radioArcsec;
    if (!(area > 0)) return CFG.alfaMin;
    var Fref = Math.pow(10, -0.4 * 21);
    var a = CFG.brillo * valorDeFlujo(Math.pow(10, -0.4 * g) / area, Fref, CFG.rangoBrillo) / 255;
    return Math.min(1, Math.max(CFG.alfaMin, a));
  }
  /* Opacidad de la aureola de dispersión (glare) de una estrella RESUELTA,
     proporcional a su flujo absoluto (mag Gaia g), no al margen sobre el
     límite del equipo -a diferencia del glow de las no resueltas-. Sin
     corte duro: se apaga sola con la magnitud, con techo en aureolaAlfaMax.
     Ver CFG.aureolaRadio/AlfaK/AlfaMax y notas-separacion-dobles-dibujo.md. */
  function alfaAureola(g, apertura) {
    var D = (apertura > 0) ? apertura : CFG.aureolaAperturaRef;
    var factorApertura = Math.pow(D / CFG.aureolaAperturaRef, 2);
    return Math.min(CFG.aureolaAlfaMax, CFG.aureolaAlfaK * factorApertura * Math.pow(10, -0.4 * g));
  }
  /* Radio de la aureola (#666) en unidades de CFG.aureolaRadio; Ra = esto ·
     escalaEstrellas. Por debajo del tope de opacidad (exceso ≤ 1) es
     aureolaRadio; por encima crece con √exceso (área ∝ flujo) y, pasado
     aureolaUmbral, se comprime con u + 2(√(1 + r − u) − 1): el factor 2 deja
     pendiente 1 a los dos lados del empalme (la de Stellarium, ½, hace codo).
     Perceptual: codifica el brillo, no conserva el flujo (ADR 0043). */
  function radioAureola(g, apertura) {
    var D = (apertura > 0) ? apertura : CFG.aureolaAperturaRef;
    var exceso = CFG.aureolaAlfaK * Math.pow(D / CFG.aureolaAperturaRef, 2) * Math.pow(10, -0.4 * g) / CFG.aureolaAlfaMax;
    if (!(exceso > 1)) return CFG.aureolaRadio;
    var r = CFG.aureolaRadio * Math.sqrt(exceso), u = CFG.aureolaUmbral;
    return (r <= u) ? r : u + 2 * (Math.sqrt(1 + r - u) - 1);
  }
  /* Fracción de flujo (0-1) que comparten blurEstrella y colorEstrella, con una
     curva de potencia (CFG.fraccionGamma < 1) que levanta los valores bajos:
     alfaAureola/aureolaAlfaMax está calibrada para saturar al techo con
     brillo tipo Sirio/Vega (mag 0-3), así que la más brillante de un cúmulo
     típico (mag 6-8) apenas rozaba el 5-7% de la escala -halo casi pinpoint y
     color casi sin saturar aun siendo la estrella más notable del campo-. La
     potencia sube esa cola sin tocar los extremos (0→0, 1→1) ni recalibrar
     aureolaAlfaMax/AlfaK (ya validados con Albireo). */
  function fraccionFlujo(g, apertura) {
    return Math.pow(Math.min(1, alfaAureola(g, apertura) / CFG.aureolaAlfaMax), CFG.fraccionGamma);
  }
  /* Halo del sprite (dCore, ver CFG.blur/blurMin) según el brillo ABSOLUTO de
     la estrella, reusando la misma escala de flujo que la aureola: al límite
     de detección (aAur≈0) sale con blurMin (borde duro, pinpoint); una
     brillante que ya toca el techo de la aureola (aAur=aureolaAlfaMax) sale
     con blur (borde suave). No depende de mlim: el halo es del fotón, no del
     equipo. */
  function blurEstrella(g, apertura) {
    return CFG.blurMin + (CFG.blur - CFG.blurMin) * fraccionFlujo(g, apertura);
  }
  /* La saturación del color escala con el flujo ABSOLUTO de la estrella -misma
     fracción f que blurEstrella/alfaAureola-, no es constante: una estrella
     brillante se ve claramente azul/naranja, una tenue casi al límite se ve
     deslavada hacia blanco (efecto tipo Purkinje: los conos necesitan señal
     para dar color, ver README). f=1 (techo de la aureola) → saturacion
     completa; f=0 (al límite de detección) → neutro (1, sin empuje). */
  function colorEstrella(bprp, carbono, g, apertura) {
    var v = bprp;
    if (carbono) {
      v = (bprp == null) ? CFG.carbono.bprpMin
                         : Math.max(CFG.carbono.bprpMin, bprp + CFG.carbono.bprpOffset);
    }
    var f = (g != null) ? fraccionFlujo(g, apertura) : 1;
    var sat = 1 + (GColor.config.saturacion - 1) * f;
    return GColor.colorPorBpRp(v, sat);
  }
  // Color del stop central del sprite: el núcleo tira a blanco (tinteNucleo).
  function centroEstrella(rgb, esCarbono) {
    var tn = esCarbono ? CFG.tinteNucleoCarbono : CFG.tinteNucleo;
    return [0, 1, 2].map(function (c) { return Math.round(255 + tn * (rgb[c] - 255)); });
  }
  function dibujarEstrellaColor(ctx, x, y, Rtot, rgb, blur, esCarbono) {
    var col = rgb[0] + ',' + rgb[1] + ',' + rgb[2], centro = centroEstrella(rgb, esCarbono).join(',');
    /* Aquí había una rama `puntual` (disco plano sin gradiente) que solo usaba
       la amortiguación del halo de globular, eliminada en la Fase 0. */
    /* dCore al cuadrado, no lineal: con 1/(1+blur) el disco denso (alfa
       0,6-0,9) llegaba a ocupar HALF el radio en una estrella brillante
       (dCore≈0,5) -se veía como un disco "quemado" tipo foto de larga
       exposición, no como el punto minúsculo + halo amplio que ve el ojo por
       el ocular-. Elevar al cuadrado empuja el núcleo denso muy por debajo
       solo cuando blur es alto (brillantes), y apenas toca a las tenues -su
       Rtot ya es tan pequeño que la diferencia no se nota-. */
    var st = perfilSprite(blur);   // los stops, compartidos con la fotometría de imagenEstrella
    var gr = ctx.createRadialGradient(x, y, 0, x, y, Rtot);
    /* Sin este stop intermedio, dCore→1 es UN solo tramo lineal: con blur alto
       (18"+brillante) dCore ronda 0,5, así que medio radio -3/4 del área del
       disco- queda ≥0,6 de alfa y el resto cae en línea recta, muy por encima
       de la caída real de un glare (≈1/r²). Se ve disco sólido con anillo, no
       halo. Este stop dobla la curva: cae deprisa nada más pasar dCore y deja
       una cola larga y tenue hasta Rtot. */
    for (var k = 0; k < st.length; k++) gr.addColorStop(st[k][0], 'rgba(' + (k ? col : centro) + ',' + st[k][1] + ')');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, Rtot, 0, 7); ctx.fill();
  }
  /* Aureola (glare) teñida del color de la estrella -mismos stops que el
     sprite blanco de spriteGlow(), pero con el rgb real-. Solo la dibujan las
     pocas estrellas con aAur apreciable (ver dibujar()), así que un gradiente
     por estrella (en vez de reusar un sprite bitmap) no cuesta nada extra. */
  /* ═══════════ PERFIL DE KING 1962 (geometría del cúmulo) ═════════════════════
     Σ(r) = I0·[1/√(1+(r/rc)²) − 1/√(1+(rt/rc)²)]², normalizado a 1 en r=0 y a 0
     en r=rt (radio de marea). rc, rt, r en las mismas unidades (aquí, arcsec).
     rt = rc·10^c, con c = concentración de Harris (log10(rt/rc)) — el catálogo
     NO trae rt directo, su columna r_h es el radio de media luz, otra cosa.

     ATENCIÓN: esto es la FORMA del cúmulo (su PDF radial y su área), NO un mapa
     de iluminación. El halo continuo que pintaba este perfil con alpha-blending
     -haloGlobular, pintarHaloGlobular, gammaHalo y la amortiguación puntual de
     las estrellas de dentro- se eliminó en la Fase 0 del modelo de observación
     de cúmulos: producía un disco difuso con borde visible que no se parece a
     la vista al ocular. Lo sustituye un campo estadístico derivado de la función
     de luminosidad (ver especificacion_modelo_observacion_cumulos.md y
     simulador_ocular/docs/adr/0002). No volver a sumar este perfil a `difuso`. */
  function perfilKing(r, rc, rt) {
    if (!(rc > 0) || !(rt > rc) || r >= rt) return 0;
    var a = 1 / Math.sqrt(1 + (r / rc) * (r / rc));
    var b = 1 / Math.sqrt(1 + (rt / rc) * (rt / rc));
    var v0 = 1 - b;
    return Math.pow((a - b) / v0, 2);
  }

  /* Área efectiva del perfil normalizado: ∫0^rt perfilKing(r)·2πr dr = rc²·areaKing(k),
     k=rt/rc. Cerrada por integración directa; cruzada con integración numérica
     en scripts/test_globulares.js (un signo mal aquí ya coló un error una vez
     en este hilo de trabajo, ver f(k) del historial de la conversación). */
  function areaKing(k) {
    var b = 1 / Math.sqrt(1 + k * k);
    var f = Math.log(1 + k * k) - 4 + 4 / Math.sqrt(1 + k * k) + (k * k) / (1 + k * k);
    return Math.PI * f / ((1 - b) * (1 - b));
  }

  /* ═══════════════ CÚMULOS GLOBULARES · CAPAS 2-4 (pintarCumulo) ═══════════════
     La población la da bitacora-cumulos.js (Capa 1: qué estrellas hay y dónde).
     Aquí se decide qué se resuelve con ESTE instrumento y ESTE cielo, se pinta la
     parte no resuelta como campo estadístico y se le aplica la ley visual. La
     frontera es la de ADR 0002: el módulo no sabe de Cmin ni de canvas, y el
     render no reimplementa nada de la población.

     Cadena, sin ningún parámetro de "contraste de grano" que tocar:

       a(m,r)      ← población (P_solo: geometría pura, sin cielo dentro)
       <I>(r)      = Sigma(r) · S1campo(m_res, r)    flujo por arcsec²
       sigma(r)²   = Sigma(r) · S2campo(m_res, r) / Ω_beam
       m_lim,sky(r) ← magLimite contra el fondo LOCAL (cielo + velo del cúmulo)
       m_res(r)    = m_lim,sky, iterado hasta el punto fijo

     Ya NO hay listón de crowding ni banda de transición (ADR 0012). Cada estrella
     de la LF se dibuja con probabilidad a(m,r) y se va al velo con 1−a, y la que
     sobrevive a la mezcla todavía tiene que llegar al cielo. Ese segundo término
     es el que acopla el velo con m_res y obliga al punto fijo.

     Todo lo que se ve emerge de ahí: más apertura hunde m_res, S1 y S2 caen, y el
     halo se deshace en estrellas; el núcleo aglomera, m_res sube y queda lechoso. */

  /* Ruido del grano. Anclado al CIELO (offsets en ″ desde el centro del cúmulo),
     no al lienzo: hacer zoom agranda el grano, nunca lo redibuja. Cada impulso
     sale de un hash de (cúmulo, realización, celda, índice), así que no hay
     array que guardar y el campo es el mismo en cualquier orden de pintado.

     Convolución dispersa (ruido de Gabor), no la malla cuadrada bilineal de
     antes: esa interpolaba ALTURAS en los nodos de una rejilla cuadrada y a ×6
     se veían las cadenas curvas y los anillos de nudos brillantes de la propia
     rejilla (issue #96, medido en exp_sgrano — bloqueante de ADR 0015). Aquí los
     impulsos caen en posiciones CON JITTER dentro de cada celda de una rejilla
     de búsqueda —la rejilla es solo para encontrar vecinos rápido, no una malla
     de valores— y se combinan con un núcleo gaussiano suave: sin nodos fijos no
     hay eje que seguir con el ojo. */
  var GRANO_TABLA = null;
  function granoTabla() {
    if (GRANO_TABLA) return GRANO_TABLA;
    // Tabla grande a propósito: cada punto suma ~150 impulsos, y con una tabla
    // de pocos miles el índice de dos impulsos distintos coincide a menudo (el
    // cumpleaños), lo que les da el MISMO peso y rompe la independencia que
    // hace exacta la suma. Con 2^18 la colisión es despreciable.
    var n = 1 << 18, v = new Float64Array(n), suma = 0, suma2 = 0, k;
    for (k = 0; k < n; k++) {
      var u1 = (k + 0.5) / n, u2 = ((Math.imul(k, 2654435761) >>> 0) % n + 0.5) / n;
      v[k] = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);   // Box-Muller
      suma += v[k];
    }
    var media = suma / n;
    for (k = 0; k < n; k++) { v[k] -= media; suma2 += v[k] * v[k]; }
    var esc = 1 / Math.sqrt(suma2 / n);
    for (k = 0; k < n; k++) v[k] *= esc;
    GRANO_TABLA = v;
    return v;
  }

  var GRANO_LAMBDA = 3, GRANO_RADIO = 2;   // impulsos/celda ESPERADOS, radio de búsqueda en celdas

  function granoHash(semilla, i, j, k, sal) {
    var h = semilla ^ Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263)
      ^ Math.imul(k | 0, 2246822519) ^ sal;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  }

  /* Número de impulsos de la celda (i,j): Poisson(λ), no un conteo fijo. Con un
     conteo fijo por celda la DENSIDAD de impulsos queda modulada a la frecuencia
     de la propia rejilla de búsqueda —una regularidad tan visible como la malla
     que este ticket quita—; con conteo Poisson no hay periodo que detectar.
     Algoritmo de Knuth: multiplicar uniformes hasta bajar de e^-λ. */
  function granoCeldaN(semilla, i, j) {
    var s = granoHash(semilla, i, j, 0, 0x27D4EB2F);
    var limite = Math.exp(-GRANO_LAMBDA), p = 1, n = 0;
    do {
      n++;
      s = Math.imul(s ^ (s >>> 15), 2246822519);
      s = (s ^ (s >>> 13)) >>> 0;
      p *= ((s >>> 8) + 0.5) / 16777216;   // uniforme (0,1) de 24 bits
    } while (p > limite && n < 24);
    return n - 1;
  }

  // Posición del impulso k dentro de la celda (i,j): jitter uniforme en [0,1)².
  function granoImpPos(semilla, i, j, k) {
    var h = granoHash(semilla, i, j, k, 0x9E3779B9);
    return [(h & 0xFFFF) / 0x10000, ((h >>> 16) & 0xFFFF) / 0x10000];
  }

  function granoImpPeso(semilla, i, j, k) {
    var tabla = granoTabla();
    return tabla[granoHash(semilla, i, j, k, 0x85EBCA6B) % tabla.length];
  }

  /* Caché de impulsos por celda: `pintarCumulo` llama a granoEn una vez por
     píxel, y cada celda de búsqueda cae en el vecindario de ~(2·GRANO_RADIO+1)²
     píxeles distintos — sin caché se rehacía el sorteo de Poisson y el hash de
     cada impulso esa misma cantidad de veces por celda. FIFO con tope: una
     sesión que hace zoom/pan sobre muchos cúmulos no debe crecer sin límite. */
  // Dos niveles: la clave exterior (semilla+paso) se arma una vez por llamada a
  // granoEn, no una vez por celda vecina; la interior es un entero (i,j
  // empaquetados), sin concatenar strings en el camino caliente. Tope sobre el
  // número total de celdas cacheadas: un barrido de coordenadas disperso (p.
  // ej. la autocorrelación de test_grano_malla.js) casi no repite celda, así
  // que llenaría la caché sin límite si solo se topara la tabla exterior. Se
  // vacía TODA la caché al llegar al tope en vez de desalojar la más vieja: un
  // FIFO con .shift() es O(n) por desalojo, y con un tope alto y muchos fallos
  // de caché (ese mismo barrido disperso) eso es O(n²) — se midió: colgaba el
  // proceso. Vaciar entero es O(1) amortizado y aquí el patrón real de uso
  // (píxeles contiguos de un cúmulo) reconstruye rápido lo que hace falta.
  var GRANO_CACHE = new Map(), GRANO_CACHE_N = 0, GRANO_CACHE_TOPE = 20000;
  /* La clave exterior se arma "una vez por llamada a granoEn"... que es una vez
     por PIXEL: en un cumulo que ocupa medio lienzo son cientos de miles de
     concatenaciones (semilla es un entero, cell un flotante: las dos se pasan a
     cadena) y otras tantas busquedas en el Map. Se recuerda la ultima tabla: el
     patron real -pixeles contiguos del mismo cumulo, misma semilla y mismo
     paso- la acierta siempre menos la primera vez. */
  var GRANO_ULT_SEMILLA = null, GRANO_ULT_CELL = null, GRANO_ULT_TABLA = null;
  function granoTablaCelda(semilla, cell) {
    if (GRANO_ULT_TABLA && semilla === GRANO_ULT_SEMILLA && cell === GRANO_ULT_CELL) {
      return GRANO_ULT_TABLA;
    }
    var clave = semilla + '_' + cell;
    var tabla = GRANO_CACHE.get(clave);
    if (!tabla) { tabla = new Map(); GRANO_CACHE.set(clave, tabla); }
    GRANO_ULT_SEMILLA = semilla; GRANO_ULT_CELL = cell; GRANO_ULT_TABLA = tabla;
    return tabla;
  }
  /* Los impulsos van en un Float64Array PLANO de tripletes (x, y, w), no en un
     array de objetos: granoEn recorre los de ~(2*GRANO_RADIO+1)^2 celdas por
     pixel y en cada uno leia tres propiedades de un objeto distinto. Mismos
     valores y mismo orden de suma -un Float64 es exactamente un number de JS-,
     pero contiguos en memoria. */
  function granoCelda(tabla, semilla, i, j, cell) {
    var claveInterna = (i + 32768) * 65536 + (j + 32768);
    var impulsos = tabla.get(claveInterna);
    if (impulsos) return impulsos;
    var n = granoCeldaN(semilla, i, j);
    impulsos = new Float64Array(n * 3);
    for (var k = 0; k < n; k++) {
      var pos = granoImpPos(semilla, i, j, k);
      impulsos[k * 3]     = (i + pos[0]) * cell;
      impulsos[k * 3 + 1] = (j + pos[1]) * cell;
      impulsos[k * 3 + 2] = granoImpPeso(semilla, i, j, k);
    }
    if (GRANO_CACHE_N >= GRANO_CACHE_TOPE) { GRANO_CACHE.clear(); GRANO_CACHE_N = 0; tabla.clear(); GRANO_CACHE.set(semilla + '_' + cell, tabla); }
    tabla.set(claveInterna, impulsos);
    GRANO_CACHE_N++;
    return impulsos;
  }

  /* `campoLognormal` (más abajo) da por hecho que g es N(0,1) EXACTA: mu =
     ln(<I>) − s²/2 solo deja la media pintada exacta si E[e^{s·g}] = e^{s²/2},
     la identidad de la MGF normal. El campo es una combinación LINEAL de pesos
     gaussianos independientes (`granoImpPeso`) con coeficientes fijos por punto
     (el núcleo `c`, que solo depende de la distancia): eso lo hace exactamente
     N(0,1) en cada punto, igual que la malla bilineal de antes, sin heredar su
     rejilla de valores. */
  function campoLognormal(mu, s, g) {
    return Math.exp(mu + s * g);
  }

  /* Cada punto suma los impulsos de las celdas vecinas pesados por un núcleo
     gaussiano de ancho `bw`, y se normaliza por la norma EXACTA de esos pesos
     en ESE punto (raíz de Σc²) — la misma idea que la malla bilineal de antes
     (normalizar con el peso real, no una constante), pero con vecinos en
     posiciones libres en vez de las 4 esquinas de una celda. */
  function granoEn(semilla, xAs, yAs, pasoAs) {
    var bw = pasoAs / 2, cell = bw;
    var i0 = Math.floor(xAs / cell), j0 = Math.floor(yAs / cell);
    var suma = 0, sumaC2 = 0;
    var tabla = granoTablaCelda(semilla, cell);
    for (var di = -GRANO_RADIO; di <= GRANO_RADIO; di++) {
      var i = i0 + di;
      for (var dj = -GRANO_RADIO; dj <= GRANO_RADIO; dj++) {
        var j = j0 + dj;
        var impulsos = granoCelda(tabla, semilla, i, j, cell);
        for (var k = 0; k < impulsos.length; k += 3) {
          var dx = (xAs - impulsos[k]) / bw, dy = (yAs - impulsos[k + 1]) / bw, d2 = dx * dx + dy * dy;
          if (d2 > GRANO_RADIO * GRANO_RADIO) continue;
          var c = Math.exp(-0.5 * d2);
          suma += impulsos[k + 2] * c;
          sumaC2 += c * c;
        }
      }
    }
    return sumaC2 > 0 ? suma / Math.sqrt(sumaC2) : 0;
  }

  function hashCadena(texto) {
    var h = 2166136261;
    for (var i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  /* ═══════ LEY DE UMBRAL DE TEXTURA (ADR 0015, simulador_ocular/docs/adr/0015-textura/prerregistro.md) ═══════
     El grano SBF de un globular no es una mancha uniforme (eso lo juzga Cmin,
     ver H2c): es RUIDO ESPACIAL, y la literatura dice que ahí el detector no es
     un umbral de contraste sino la CSF evaluada a la frecuencia retiniana del
     grano, en régimen de filtro adaptado (Rovamo/Van Nes & Bouman, bibliografía
     completa en el documento citado). d′ = amplitud de la señal (RMS relativo
     del grano en el anillo) por la ganancia del observador a esa frecuencia y
     esa iluminancia; P(ver) es la salida psicométrica de Quick 1974.

     TEXTURA.ACTIVO en false dejar sGrano tal como salía antes (visibilidadDifusa
     · Cmin, ver tablaCumulo): con el canal a cero el render es bit a bit el de
     hoy. La calibración de K contra el ancla de M13 —y el interruptor de
     producción— es el ticket #99; aquí K es SOLO provisional. */
  var TEXTURA = {
    ACTIVO: false,     // producción apagada (#99 decide el veredicto)
    K: 1,              // provisional, sin calibrar
    BETA: 3.5,         // Quick 1974, fijo (prohibido tocarlo, ver §5 del prerregistro)
    // 'energia' (default, listones §2/§3) o 'minkowski' (vía de escape única,
    // §5): cuál d′ usa tablaCumulo. Nunca los dos "activos" en producción.
    ESTADISTICO: 'energia',
    // CSF paso-bajo: ganancia y frecuencia de corte crecen con √iluminancia
    // (De Vries–Rose / Van Nes & Bouman 1967); a iluminancia de referencia I0
    // el corte cae en FC0 c/deg — "corte escotópico a pocos c/deg" (bibliografía
    // §2). Todas provisionales: el nivel absoluto es K, no estas dos.
    // I0 ancla la escala al mismo cielo de referencia que usa Cmin (Fref, sqm
    // 21) con pupila de salida 7 mm: sin esto, FC0/S0/K viven en unidades
    // arbitrarias y ni el orden de magnitud de K (#99) tendría sentido.
    FC0: 3, I0: Math.pow(10, -0.4 * 21) * 49, S0: 1
  };

  /* Frecuencia retiniana única del grano: medio ciclo por elemento de grano
     (θ_grano) proyectado a M aumentos. f = 1 / (2 · θ_grano_deg · M); con
     θ_grano = 1″ da f = 1800/M, el número de la bibliografía §1.3 (61× → 30
     c/deg, 250× → 7 c/deg). */
  function frecuenciaGranoCdeg(thetaGranoAs, aumentos) {
    return (thetaGranoAs > 0 && aumentos > 0) ? 1800 / (thetaGranoAs * aumentos) : 0;
  }

  /* CSF escotópica/mesópica a una frecuencia y una iluminancia retiniana
     (proxy relativo, no trolands calibrados: K absorbe la escala real). */
  function csfTextura(fCdeg, iluminancia) {
    if (!(iluminancia > 0)) return 0;
    var raiz = Math.sqrt(iluminancia / TEXTURA.I0);
    var fc = Math.max(TEXTURA.FC0 * raiz, 1e-6);
    return TEXTURA.S0 * raiz * Math.exp(-fCdeg / fc);
  }

  /* d′ de energía filtrada (Rovamo 1993: SNR constante en régimen limitado por
     ruido externo, no contraste por píxel): la amplitud RMS relativa del grano
     multiplicada por la ganancia del observador a su frecuencia retiniana.

       rmsRelativo     sigma(r)/<I>(r) del anillo (adimensional)
       thetaGranoAs    escala angular del grano en el CIELO, en ″ (thGranoAs)
       aumentos        los del cielo
       fondoLocalFlujo fondo local tal como llega al ojo, ANTES de pupila —
                        mismas unidades que Fcielo (cGrano.Fcielo + <I>(r))
       pupilaSalidaMm  pupila de salida del equipo, en mm

     La iluminancia retiniana es proxy: fondo × pupila², la misma dependencia
     de área que un troland real sin calibrar la constante (la calibra K). */
  function dPrimeTextura(rmsRelativo, thetaGranoAs, aumentos, fondoLocalFlujo, pupilaSalidaMm) {
    if (!(rmsRelativo > 0)) return 0;
    var f = frecuenciaGranoCdeg(thetaGranoAs, aumentos);
    var iluminancia = Math.max(0, fondoLocalFlujo) * pupilaSalidaMm * pupilaSalidaMm;
    return rmsRelativo * csfTextura(f, iluminancia);
  }

  /* Salida psicométrica de Quick 1974: P(ver) = 1 − exp(−(d′/K)^β). */
  function pVerTextura(rmsRelativo, thetaGranoAs, aumentos, fondoLocalFlujo, pupilaSalidaMm) {
    var d = dPrimeTextura(rmsRelativo, thetaGranoAs, aumentos, fondoLocalFlujo, pupilaSalidaMm);
    return 1 - Math.exp(-Math.pow(d / TEXTURA.K, TEXTURA.BETA));
  }

  /* Vía de escape única del prerregistro (§5, simulador_ocular/docs/prerregistro_umbral_
     textura.md): d′ de SUMA MINKOWSKI sobre la distribución de δI en vez de la
     energía filtrada (RMS de anillo). Quick 1974 ES un modelo de suma de
     probabilidad con exponente β: P = 1 − exp(−Σ(d_i/K)^β); tratar el anillo
     como UN d′ (energía) colapsa esa suma a un solo término. Aquí se integra
     sobre la distribución real del grano —lognormal, sigma sLn ya tabulada— con
     cuadratura de Gauss-Hermite (determinista, sin muestreo), y se pondera por
     N_ef = área del anillo / Ω_beam elementos independientes. Ni K ni β
     cambian de papel: K sigue siendo el ancla, β sigue fijo en 3,5. */
  var GH_X = [-3.889724897869782, -3.020637625111485, -2.279507080501060,
    -1.597682635152605, -0.9477883912401637, -0.3142403762543591,
    0.3142403762543591, 0.9477883912401637, 1.597682635152605,
    2.279507080501060, 3.020637625111485, 3.889724897869782];
  var GH_W = [2.658551684356232e-7, 8.573687043587876e-5, 0.003905390584629068,
    0.05160798561588414, 0.2604923102641612, 0.5701352362624796,
    0.5701352362624796, 0.2604923102641612, 0.05160798561588414,
    0.003905390584629068, 8.573687043587876e-5, 2.658551684356232e-7];

  function pVerTexturaMinkowski(sLn, nEf, atenGrano, thetaGranoAs, aumentos, fondoLocalFlujo, pupilaSalidaMm) {
    if (!(sLn > 0) || !(nEf > 0)) return 0;
    var suma = 0;
    for (var i = 0; i < GH_X.length; i++) {
      var g = -sLn * sLn / 2 + Math.SQRT2 * sLn * GH_X[i];
      // Misma atenuación de patch de integración que la rama de energía (ver
      // tablaCumulo): el elemento que se juzga es el parche, no el píxel crudo.
      var contraste = atenGrano * Math.abs(Math.exp(g) - 1);
      var d = dPrimeTextura(contraste, thetaGranoAs, aumentos, fondoLocalFlujo, pupilaSalidaMm);
      suma += GH_W[i] * Math.pow(d / TEXTURA.K, TEXTURA.BETA);
    }
    suma /= Math.sqrt(Math.PI);   // normalización de la cuadratura Gauss-Hermite
    return 1 - Math.exp(-nEf * suma);
  }

  /* Tabla radial del cúmulo: m_res, <I>, sigma y los dos desvanecidos, tabulados
     en el radio PROPIO y interpolados por píxel. Por anillos y no por píxel por
     dos razones que van juntas: cuesta 512 evaluaciones en vez de 500.000, y el
     desvanecido del grano tiene que juzgar la textura (amplitud sigma), no la
     excursión de cada píxel —si no, las fluctuaciones grandes sobreviven
     proporcionalmente más y deforman el mismísimo S2/S1² que sale de la LF—. */
  var TRAMOS_R = 512;

  /* `radioImagenAs` es el tamaño de la imagen estelar (Airy ⊕ seeing) y manda en
     a(m,r); `omegaBeam` puede ser mayor —el píxel del lienzo— y solo entra en σ
     del grano. Ver pintarCumulo. */
  function tablaCumulo(pob, o, cHalo, cGrano, perceptual, omegaBeam, atenGrano, radioImagenAs, thGranoAs) {
    var C = window.BitacoraCumulos;
    var pasadas = C.config.pasadasPuntoFijo;
    var n = TRAMOS_R + 1, paso = pob.rtAs / TRAMOS_R;
    var r = new Float64Array(n), mRes = new Float64Array(n), Im = new Float64Array(n);
    var sg = new Float64Array(n), sHalo = new Float64Array(n), sGrano = new Float64Array(n);
    var lnS = new Float64Array(n);
    var granoActivo = false;   // ver uso más abajo: evita la pasada de renormalización si es inútil
    for (var i = 0; i < n; i++) {
      var rAs = i * paso;
      var s = pob.sigma(rAs);
      r[i] = rAs;
      if (!(s > 0)) { mRes[i] = -Infinity; continue; }
      /* Circularidad velo ↔ m_lim,sky: punto fijo con N FIJO de pasadas. Se
         arranca en m_res = +∞ —todo resuelto salvo lo que la mezcla se lleva, la
         única cota que no depende del cielo— y se itera. MEDIDO: contrae, el
         punto fijo es único (2e-13 mag entre arranques opuestos a 30 pasadas) y
         una sola pasada deja 0,281 mag, 28 veces el listón de 0,01. N y no
         tolerancia: el criterio de parada no puede vivir dentro de la imagen.
         simulador_ocular/docs/adr/0012-crowding/punto_fijo.md */
      var m = Infinity;
      for (var it = 0; it < pasadas; it++) {
        var mSky = magLimite({
          apertura: o.apertura, aumentos: o.cielo.aumentos, transmision: o.cielo.transmision,
          sqm: -2.5 * Math.log10(cHalo.Fcielo + s * pob.S1campo(m, rAs, radioImagenAs)),
          pupilaOjo: o.cielo.pupilaOjo
        });
        m = (mSky == null) ? -Infinity : mSky;
      }
      mRes[i] = m;
      Im[i] = s * pob.S1campo(m, rAs, radioImagenAs);
      sg[i] = Math.sqrt(s * pob.S2campo(m, rAs, radioImagenAs) / omegaBeam);
      sHalo[i] = visibilidadDifusa(Im[i], cHalo.Fcielo * cHalo.Cmin, perceptual);
      /* El grano compite contra el fondo LOCAL, que incluye el propio velo del
         cúmulo: en el núcleo se aplana solo y queda lechoso, sin ninguna perilla.
         Y se juzga con la AMPLITUD PROMEDIADA sobre el parche de integración
         (`atenGrano`, ver pintarCumulo), no con la del beam. σ(r) sale intacta a
         la tabla: lo que se pinta es la física, y la atenuación solo entra en el
         desvanecido. */
      /* Anchura de la lognormal (ver campoLognormal). Se tabula ella y no mu,
         porque mu = ln(<I>) - s²/2 se va a -inf donde el perfil se acaba y ahí la
         interpolación daría NaN a un paso del borde; con <I> ya interpolado sale
         el mismo número y el borde queda limpio. Se calcula ANTES de sGrano
         porque la vía de escape Minkowski (ver abajo) la necesita. */
      var s2 = (Im[i] > 0 && sg[i] > 0) ? Math.log(1 + (sg[i] * sg[i]) / (Im[i] * Im[i])) : 0;
      lnS[i] = Math.sqrt(s2);
      /* TEXTURA.ACTIVO en false (producción, hasta que #99 calibre K): sGrano
         sigue saliendo de visibilidadGrano (== visibilidadDifusa·Cmin salvo
         que un arnés fuerce FOT.GRANO_FORZAR) —render bit a bit idéntico. En
         true (ley de umbral, #97), ESTADISTICO decide la forma: 'energia'
         (§2/§3 del prerregistro) usa un solo d′ de RMS de anillo; 'minkowski'
         (vía de escape única, §5) integra sobre la distribución real del
         grano. Ambas comparten la MISMA amplitud (sg·atenGrano) y el MISMO
         fondo local: la señal física no se toca. */
      sGrano[i] = TEXTURA.ACTIVO
        ? (TEXTURA.ESTADISTICO === 'minkowski'
            ? pVerTexturaMinkowski(lnS[i], (2 * Math.PI * rAs * paso) / omegaBeam, atenGrano,
                thGranoAs, o.cielo.aumentos, cGrano.Fcielo + Im[i], o.cielo.pupilaSalida)
            : pVerTextura(Im[i] > 0 ? (sg[i] * atenGrano) / Im[i] : 0, thGranoAs,
                o.cielo.aumentos, cGrano.Fcielo + Im[i], o.cielo.pupilaSalida))
        : visibilidadGrano(sg[i] * atenGrano,
            (cGrano.Fcielo + Im[i]) * cGrano.Cmin, perceptual);
      if (sGrano[i] > 0) granoActivo = true;
    }
    return { paso: paso, r: r, mRes: mRes, I: Im, sigma: sg, sHalo: sHalo, sGrano: sGrano,
             lnS: lnS, granoActivo: granoActivo };
  }

  function interpTabla(tabla, v, rAs) {
    if (!(rAs >= 0) || rAs >= tabla.r[tabla.r.length - 1]) return 0;
    var u = rAs / tabla.paso, i = Math.floor(u), t = u - i;
    return v[i] * (1 - t) + v[i + 1] * t;
  }

  /* m_res(r) por interpolación aparte: es una MAGNITUD, no un flujo, y fuera de
     r_t no vale 0 sino "no hay aglomeración" (todo se resuelve). */
  function mResEn(tabla, rAs) {
    var ult = tabla.r.length - 1;
    if (!(rAs >= 0) || rAs >= tabla.r[ult]) return Infinity;
    var u = rAs / tabla.paso, i = Math.floor(u), t = u - i;
    var a = tabla.mRes[i], b = tabla.mRes[i + 1];
    if (!isFinite(a)) return b;
    if (!isFinite(b)) return a;
    return a * (1 - t) + b * t;
  }

  /* Pinta el campo no resuelto del cúmulo sobre `difuso` (flujo por arcsec², las
     mismas unidades que la capa de galaxias) y devuelve la lista de estrellas a
     dibujar: las de Gaia que ESTE equipo resuelve, con la banda de transición
     atenuada vía m_eff, más las sintéticas que Gaia no trae (con DR4,
     ninguna: ADR 0066).

       o = { ra0, dec0, arcmin, size, cielo, apertura, estrellas, realization }

     `o.campoCrudo` (opcional, Float32Array del tamaño del lienzo) recibe el campo
     ANTES de la ley visual. Es una salida de medida —el Nivel 2 compara su media
     y su varianza con Sigma·S1 y Sigma·S2/Ω_beam—, no una variante de dibujo: lo
     que se pinta no depende de que se pase o no.

     `cumulo` es la ficha de Harris que espera bitacora-cumulos.js, más ra/dec.
     Devuelve null si falta el módulo de población: es una protección de
     integración, no un camino alternativo que dibuje un cúmulo distinto. */
  function pintarCumulo(difuso, cumulo, o) {
    var C = window.BitacoraCumulos;
    if (!C || !o.cielo) return null;
    var pob = C.poblacionCacheada(cumulo, o.realization);
    if (!pob) return null;
    /* La escala del beam es la HWHM de la imagen estelar, Airy ⊕ seeing, el
       mismo `radioImagenEstelar` con el que se dibujan las estrellas; el doble
       es su FWHM. Antes de #547 su término de Airy era el radio de Rayleigh, no
       una HWHM. Ver simulador_ocular/docs/adr/0012-crowding/ancla_thetasep.md. */
    var radioImagenAs = radioImagenEstelar(o.apertura);
    if (!(radioImagenAs > 0)) return null;

    var SIZE = o.size, escv = SIZE / (o.arcmin / 60);   // px por grado
    var pxPorAs = escv / 3600, asPorPx = 1 / pxPorAs;
    var areaPx = asPorPx * asPorPx;                     // arcsec² por píxel
    var cos0 = Math.cos(o.dec0 * Math.PI / 180);
    var cx = SIZE / 2 - (((cumulo.ra - o.ra0 + 540) % 360) - 180) * cos0 * escv;
    var cy = SIZE / 2 - (cumulo.dec - o.dec0) * escv;

    var perceptual = !!o.cielo.perceptual && FOT.GAMMA_PERCEPTUAL !== 1;
    /* Dos escalas angulares, una sola ley (H2c). La mancha se juzga con el tamaño
       del cúmulo; el grano, con su escala de INTEGRACIÓN (más abajo), y como Cmin
       penaliza al elemento pequeño el grano tiene siempre el listón más alto de
       los dos.

       Lo que no se sigue de ahí —y v7 daba por hecho— es que el grano muera antes
       que la mancha al empeorar el cielo. Medido en v8: no. El umbral no es lo
       único que se mueve; con el cielo sucio `m_lim,sky` se hunde, las estrellas
       del halo dejan de resolverse y caen al campo, así que S2 sube más deprisa
       que el umbral y el grano se ACERCA al suyo mientras la mancha se aleja del
       suyo. Está medido en test_grano_sbf.js (G5), con la ley de v7 dando el
       mismo signo: no lo trae este cambio. */
    var elip = cumulo.elip || 0;
    var thetaCumulo = 2 * cumulo.rh * Math.sqrt(1 - elip);     // arcmin, circularizado
    var cHalo = ctxFotometrico(o.cielo, thetaCumulo);

    /* La celda del grano es el beam... salvo cuando el píxel del lienzo es más
       grande que él. Un píxel integra todo lo que cae dentro, así que muestrear
       ahí un campo más fino no dibuja grano: dibuja aliasing, con la varianza del
       beam en un píxel que ya la ha promediado. Con Ω = max(beam, píxel) el grano
       se ve más suave al alejar el zoom, que es lo que hace la naturaleza.

       Pero SOLO para el grano. La aglomeración (m_crowd, y con ella qué
       estrellas se resuelven) es física del telescopio y de la atmósfera: si
       lee el píxel del lienzo, el tamaño de la ventana decide cuántas estrellas
       tiene el cúmulo —medido en M13 a 173×, el píxel de 2,35″ ganaba a la Ω
       óptica y hundía m_res 0,54 mag en el núcleo, 86 estrellas de 1071
       (harness_halo_estrellas.js). De ahí las dos Ω. */
    var omegaRes = Math.PI * radioImagenAs * radioImagenAs;
    var omegaBeam = Math.max(omegaRes, areaPx);
    var thBeamAs = 2 * Math.sqrt(omegaBeam / Math.PI);   // diámetro equivalente

    /* ESCALA A LA QUE SE JUZGA EL GRANO. Hasta v7 era el beam, y ahí `s_grano`
       salía 0 en todas las corridas: la textura se juzgaba como si fuese UN
       elemento aislado de 2,4″, y a ese tamaño H2c pide contrastes de 10²-10³.
       Pero una textura no es un elemento: es un campo aleatorio que el ojo
       integra sobre un parche. Promediar n = (θ/θ_beam)² celdas independientes
       divide la amplitud por √n —de ahí `atenGrano`— y a la vez baja el umbral,
       porque Cmin favorece al elemento grande. El compromiso tiene un máximo, y
       está donde el término de Ricco vale 1: θ* = θ_R/M. Ni barrido de escalas ni
       parámetro de parche: θ_R y los aumentos ya estaban en la ley.

       Dos consecuencias que se comprueban en test_grano_sbf.js: el grano deja de
       depender del seeing (mejor seeing sube σ y encoge el beam en la misma
       proporción, y θ* no se mueve) y empieza a responder al aumento. Lo que NO
       cambia es que siga sin verse: con S2 real la textura se queda en el 15 %
       de su umbral en el mejor cúmulo del catálogo con el mejor equipo. */
    var thGranoAs = Math.max(thBeamAs,
      (o.cielo.aumentos > 0) ? 60 * thetaRiccoArcmin(cHalo.SBe) / o.cielo.aumentos : 0);
    var cGrano = ctxFotometrico(o.cielo, thGranoAs / 60);
    var atenGrano = thBeamAs / thGranoAs;

    var tabla = tablaCumulo(pob, o, cHalo, cGrano, perceptual, omegaBeam, atenGrano, radioImagenAs, thGranoAs);

    var mascara = difusoMaskDe(o.cielo, difuso.length);
    var semilla = hashCadena([cumulo.id, C.versionLF(), o.realization || 0, 'grano'].join('|'));
    /* El PASO de la malla no depende del zoom: es la escala de la PSF, y con eso
       el patrón queda clavado al cielo. Lo que sí cambia con el zoom es la
       AMPLITUD, porque un píxel grande promedia el grano y lo aplana; de eso se
       encarga la Ω de tablaCumulo. Mover el paso también rompería el anclaje. */
    var pasoGrano = radioImagenAs;
    var alcance = pob.rtAs * pxPorAs;
    var x0 = Math.max(0, Math.floor(cx - alcance)), x1 = Math.min(SIZE - 1, Math.ceil(cx + alcance));
    var y0 = Math.max(0, Math.floor(cy - alcance)), y1 = Math.min(SIZE - 1, Math.ceil(cy + alcance));
    /* Campo estadístico apagado (#660): caja vacía, así que ni luz en `difuso` ni máscara.
       Las estrellas siguen saliendo de estrellasCumulo, que no lee la caja. */
    if (o.campoEstadistico === false) y1 = y0 - 1;
    var Fmedio = 0, Fpintado = 0, Fsingrano = 0, FpintadoGrano = 0;
    var renormGrano = FOT.RENORM_ANILLO_GRANO && tabla.granoActivo;
    /* Renormalización por anillo (issue #98). El recorte `if (!(I > 0)) I = 0`
       de más abajo descarta SOLO la cola negativa del campo; como el campo es
       simétrico en dI, eso regala flujo. Se descuenta con un factor POR
       ANILLO (la misma malla radial de `tablaCumulo`, `tabla.paso`) que no
       depende del píxel: escalar todo el anillo por igual no toca la FORMA de
       la textura ahí dentro (ADR 0006), solo su amplitud media. Primera pasada
       para medir el objetivo (Im·sHalo, sin grano) y lo realmente pintado
       (recortado) por anillo; la segunda pinta con el factor ya calculado.
       `campoLognormal`/`granoEn` son deterministas en (semilla, r), así que
       repetir el cálculo en dos pasadas daría el mismo campo. Se guarda igual:
       `granoEn` es ~75 exponenciales por píxel y es lo más caro del render de
       un cúmulo, así que recalcularlo costaba el doble de todo. La caja son
       Float64 (no Float32: el valor tiene que ser el MISMO bit a bit que el de
       la primera pasada) y solo se reserva cuando la renormalización está
       activa. */
    var nAnillos = tabla.r.length, factorAnillo = null;
    function kAnillo(rAs) { return Math.min(nAnillos - 1, Math.floor(rAs / tabla.paso)); }
    var anchoCaja = x1 - x0 + 1, crudoCaja = null;
    if (renormGrano) {
      var sumObjetivo = new Float64Array(nAnillos), sumRecorte = new Float64Array(nAnillos);
      crudoCaja = new Float64Array(anchoCaja * (y1 - y0 + 1));
      for (var y1p = y0; y1p <= y1; y1p++) {
        var norte1p = -(y1p - cy) * asPorPx;
        for (var x1p = x0; x1p <= x1; x1p++) {
          var este1p = -(x1p - cx) * asPorPx;
          var rAs1p = pob.radioPropio(este1p, norte1p);
          if (rAs1p >= pob.rtAs) continue;
          var Im1p = interpTabla(tabla, tabla.I, rAs1p);
          if (!(Im1p > 0)) continue;
          var sH1p = interpTabla(tabla, tabla.sHalo, rAs1p);
          var sG1p = interpTabla(tabla, tabla.sGrano, rAs1p);
          var sLn1p = interpTabla(tabla, tabla.lnS, rAs1p);
          var crudo1p = campoLognormal(Math.log(Im1p) - sLn1p * sLn1p / 2, sLn1p,
            granoEn(semilla, este1p, norte1p, pasoGrano));
          crudoCaja[(y1p - y0) * anchoCaja + (x1p - x0)] = crudo1p;
          var I1p = Im1p * sH1p + (crudo1p - Im1p) * sG1p;
          var k1p = kAnillo(rAs1p);
          sumObjetivo[k1p] += Im1p * sH1p * areaPx;
          sumRecorte[k1p] += (I1p > 0 ? I1p : 0) * areaPx;
        }
      }
      factorAnillo = new Float64Array(nAnillos);
      for (var k2 = 0; k2 < nAnillos; k2++) {
        factorAnillo[k2] = sumRecorte[k2] > 0 ? sumObjetivo[k2] / sumRecorte[k2] : 1;
      }
    }
    for (var y = y0; y <= y1; y++) {
      var norte = -(y - cy) * asPorPx;
      for (var x = x0; x <= x1; x++) {
        var este = -(x - cx) * asPorPx;
        var rAs = pob.radioPropio(este, norte);
        if (rAs >= pob.rtAs) continue;
        var Im = interpTabla(tabla, tabla.I, rAs);
        if (!(Im > 0)) continue;
        var sH = interpTabla(tabla, tabla.sHalo, rAs);
        var sG = interpTabla(tabla, tabla.sGrano, rAs);
        var sLn = interpTabla(tabla, tabla.lnS, rAs);
        // Lo que ya calculó la pasada de medida: descarta los mismos píxeles
        // que esta (mismas condiciones sobre los mismos valores), así que
        // cuando hay caja, el valor guardado existe.
        var crudo = crudoCaja
          ? crudoCaja[(y - y0) * anchoCaja + (x - x0)]
          : campoLognormal(Math.log(Im) - sLn * sLn / 2, sLn,
              granoEn(semilla, este, norte, pasoGrano));
        var dI = crudo - Im;
        var I = Im * sH + dI * sG;
        if (!(I > 0)) I = 0;                      // el campo no puede quitar luz
        if (renormGrano) I *= factorAnillo[kAnillo(rAs)];
        Fmedio += Im * areaPx;
        Fpintado += crudo * areaPx;
        Fsingrano += Im * sH * areaPx;
        FpintadoGrano += I * areaPx;
        var idx = y * SIZE + x;
        if (o.campoCrudo) o.campoCrudo[idx] = crudo;
        if (o.campoGranoI) o.campoGranoI[idx] = I;
        difuso[idx] += I;
        /* t = 1 (sin realce, lineal) donde el cúmulo pinta luz (#535): la gamma
           con t = s_halo entraba entera donde el halo roza el umbral y lo
           pintaba ×10 sobre su nivel lineal a 6′. Un píxel bajo el umbral no se
           pinta por encima de su nivel lineal. Solo donde I > 0: marcar con 0
           un píxel sin luz del cúmulo le daría a la de otra capa la gamma
           completa sin pasar por el umbral (ver difusoMarcado). */
        if (I > 0) mascara[idx] = 1;
      }
    }

    return {
      tabla: tabla, poblacion: pob, radioImagenAs: radioImagenAs, cHalo: cHalo, cGrano: cGrano,
      omegaBeam: omegaBeam, omegaRes: omegaRes, thBeamAs: thBeamAs, thGranoAs: thGranoAs, atenGrano: atenGrano,
      Fmedio: Fmedio, Fpintado: Fpintado, Fsingrano: Fsingrano, FpintadoGrano: FpintadoGrano,
      estrellas: estrellasCumulo(pob, cumulo, tabla, o, C, radioImagenAs),
      // Filas del catálogo que entran en G por falta de color válido (#574).
      filasEnG: (o.estrellas || []).filter(function (f) { return gMenosV(f[3]) == null; }).length
    };
  }

  /* G − V de Gaia EDR3 con BP−RP (doc. CU5, tabla 5.7; Riello et al. 2021),
     σ = 0,030 mag, válida en −0,5 < BP−RP < 5. Sin color o fuera de rango no
     hay conversión publicada: null, y la fila se queda en G (#574). */
  function gMenosV(x) {
    if (typeof x !== 'number' || !(x > -0.5 && x < 5)) return null;
    return -0.02704 + 0.01424 * x - 0.2156 * x * x + 0.01426 * x * x * x;
  }
  /* G − V de Gaia DR4. La documentación (GDR4 §5.5.1, tabla 5.3) no la publica en
     BP−RP; sí G − G_BP y V − G_RP en G_BP − G_RP, que se componen:
     G − V = (G − G_BP) + (G_BP − G_RP) − (V − G_RP). Válida en −0,5 < BP−RP < 4,2;
     fuera, la de EDR3. Difiere de EDR3 hasta 0,07 mag en el extremo azul (ADR 0048).
     shortcut: con 4,2 ≤ BP−RP < 5 una fila de DR4 usa la G − V de EDR3, porque DR4
     no publica relación ahí; cambiarla cuando la documentación de DR4 la publique. */
  function gMenosVDr4(x) {
    if (typeof x !== 'number' || !(x > -0.5 && x < 4.2)) return gMenosV(x);
    return (0.00290 - 0.31481 * x - 0.10157 * x * x + 0.00533 * x * x * x) + x -
           (-0.00035 + 0.72659 * x + 0.06687 * x * x);
  }
  /* V de una fila de Gaia [ra, dec, G, BP−RP]: la banda de la LF de los cúmulos.
     La fila de DR4 lleva `release = 'dr4'` (la marca quien la recibe: proxy y
     Avance, #684); sin marca, EDR3. */
  function magVGaia(fila) {
    var d = fila.release === 'dr4' ? gMenosVDr4(fila[3]) : gMenosV(fila[3]);
    return d == null ? fila[2] : fila[2] - d;
  }

  /* Fila de Gaia [ra, dec, G, BP−RP, campo?]: `true` en la 5ª casilla marca una
     estrella que NO es del cúmulo (pertenencia de Vasiliev & Baumgardt 2021,
     simulador_ocular/docs/notas/pertenencia-vb21.md, #575). Sin marca, miembro. */
  function esCampo(fila) { return fila[4] === true; }

  /* ¿Cuenta la fila en la completitud `c`? Astrometría 5/6p (6ª casilla) y
     BP−RP, el criterio de la Tabla A.1 de Fabricius (ADR 0039, #619, #621).
     null si la fila no trae la marca (banco del formato 1, Avance, caché del
     proxy anterior a #623): se desconoce y no se aplica el criterio; tratarla
     como «no cumple» borraría el catálogo entero de los bancos viejos. */
  function cuentaEnC(fila) {
    return typeof fila[5] === 'boolean' ? fila[5] && fila[3] != null : null;
  }

  /* De dos filas de DR4 a ≤ 0,20″ queda la más brillante (a igual G, la primera):
     en el núcleo trae estrellas dos veces (ADR 0066). Una quitada sigue quitando y
     las de campo cuentan, lo mismo que sinRepetidas() de
     scripts/spike_842_todas_las_filas.js. Barrido por declinación, con el coseno
     del CÚMULO: el resultado no depende de adónde apunte la vista. */
  var REPETIDA_AS = 0.2;
  function sinRepetidas(filas, cumulo) {
    var cos0 = Math.cos(cumulo.dec * Math.PI / 180), sobra = [];
    var p = filas.map(function (f, i) {
      return { i: i, g: f[2], x: (((f[0] - cumulo.ra + 540) % 360) - 180) * cos0 * 3600, y: (f[1] - cumulo.dec) * 3600 };
    }).sort(function (a, b) { return a.y - b.y; });
    p.forEach(function (a, k) {
      for (var j = k + 1, b; (b = p[j]) && b.y - a.y <= REPETIDA_AS; j++) {
        if (Math.abs(b.x - a.x) > REPETIDA_AS || Math.hypot(b.x - a.x, b.y - a.y) > REPETIDA_AS) continue;
        sobra[(a.g - b.g || a.i - b.i) > 0 ? a.i : b.i] = true;
      }
    });
    return filas.filter(function (f, i) { return !sobra[i]; });
  }

  /* Color ESTIMADO de las filas de DR4 sin BP−RP (ADR 0066): la mediana de las que
     sí lo traen a ≤ 132″ del centro del cúmulo DIBUJADO y a ±0,25 mag de su G; si no
     hay ninguna, el de la más cercana en G. Sale del banco y no de la vista: una
     estrella no cambia de color al mover el ocular. Si el banco falló, sale de las
     filas recibidas. Las estimadas son COPIAS: `catalogo` es de la caché, y otra
     vista lo pinta con otro cúmulo o sin ninguno. */
  var COLOR_RADIO = 132 / 3600, COLOR_DG = 250;   // °, milésimas de mag
  function estimarColor(filas, catalogo, cumulo) {
    var b = catalogo.banco, disco = { ra: cumulo.ra, dec: cumulo.dec, rad: COLOR_RADIO };
    var ref = (b ? bancoEnCono(b.datos, disco, [disco.ra, disco.dec, disco.rad], b.mag) : catalogo).filter(function (f) {
      return f[3] != null && separacion(disco.ra, disco.dec, f[0], f[1]) <= disco.rad;
    }).sort(function (x, y) { return x[2] - y[2]; });
    if (!ref.length) return filas;
    var color = {}, ventana = [], desde = 0, hasta = 0;
    function mili(f) { return Math.round(f[2] * 1000); }
    function falta(f) { return f[3] == null && f.release === 'dr4'; }
    function puesto(c) {                              // `ventana` va ordenada por color
      var a = 0, z = ventana.length;
      while (a < z) { var m = (a + z) >> 1; if (ventana[m] < c) a = m + 1; else z = m; }
      return a;
    }
    filas.filter(falta).map(mili).sort(function (x, y) { return x - y; }).forEach(function (g) {
      for (; hasta < ref.length && mili(ref[hasta]) <= g + COLOR_DG; hasta++) ventana.splice(puesto(ref[hasta][3]), 0, ref[hasta][3]);
      for (; desde < hasta && mili(ref[desde]) < g - COLOR_DG; desde++) ventana.splice(puesto(ref[desde][3]), 1);
      var n = ventana.length;
      // Ventana vacía: `hasta` parte las más brillantes de las más débiles, y la más cercana es una de esas dos.
      var debil = hasta < ref.length && (!hasta || mili(ref[hasta]) - g < g - mili(ref[hasta - 1]));
      color[g] = n ? (ventana[(n - 1) >> 1] + ventana[n >> 1]) / 2 : ref[debil ? hasta : hasta - 1][3];
    });
    return filas.map(function (f) {
      if (!falta(f)) return f;
      var c = f.slice();
      c[3] = color[mili(f)];
      c.release = f.release;
      return c;
    });
  }

  /* Las estrellas del cúmulo que este equipo dibuja. Se juzga por estrella y CON
     SU RADIO: la misma m=16 puede resolverse a 8′ del centro y fundirse a 0,5′.

     Dos filtros distintos, y conviene no confundirlos (ADR 0012):

       la mezcla   se dibuja con probabilidad a(m,r) = P_solo   ← SORTEO
       el cielo    hace falta m <= m_res(r)                     ← umbral

     El sorteo es Bernoulli, no una atenuación. Atenuar restaba 2,5·log10(a) mag
     y la estrella cruzaba la magnitud límite, así que un efecto de VECINDAD se
     convertía en un corte por MAGNITUD: MEDIDO, se llevaba el 100 % del cuartil
     débil contra el 50 % de la verdad geométrica
     (simulador_ocular/docs/adr/0012-crowding/atenuacion_vs_bernoulli.md). Y como ya no hay magnitud
     efectiva, tampoco hace falta la 5ª casilla que la llevaba: la estrella entra
     entera y capaEstrellas cobra mlim una sola vez.

     `C.sorteo` es determinista en las coordenadas: la misma estrella sale o no
     sale siempre igual. Cambiar de ocular NO la hace parpadear —a(m,r) no lleva
     aumentos dentro, MEDIDO a 61/120/173/250×: 0 parpadeos de 1971—. */
  function estrellasCumulo(pob, cumulo, tabla, o, C, radioImagenAs) {
    var cos0 = Math.cos(o.dec0 * Math.PI / 180);
    var catalogo = o.estrellas || [];
    // Catálogo de DR4 (lo dice la LISTA, marcarRelease): todas sus filas y ninguna inventada (ADR 0066).
    var todas = catalogo.release === 'dr4';
    if (todas) catalogo = estimarColor(sinRepetidas(catalogo, cumulo), catalogo, cumulo);
    var nCatalogo = catalogo.length;
    // La c de las sintéticas es la de la release del catálogo (#737, ADR 0053); sin marca, DR3
    // (banco viejo): así llega la tabla M10 de DR3 (ADR 0054).
    var dr4 = catalogo.some(function (f) { return f.release === 'dr4'; });
    var lista = todas ? catalogo : catalogo.concat(pob.sinteticas({
      ra: cumulo.ra, dec: cumulo.dec, realization: o.realization, release: dr4 ? 'dr4' : 'dr3'
    }));
    var fuera = [];
    for (var i = 0; i < lista.length; i++) {
      // El catálogo, a V: m_res y aCrowd salen de la LF, que está en V (#574).
      var e = lista[i], m = i < nCatalogo ? magVGaia(e) : e[2];
      /* Lo que sale va a planEstrellas, que pasa a V toda fila con magVGaia
         (#579). La sintética nace en V: sale en G (V + (G − V)) para que esa
         conversión le devuelva su V y no la convierta dos veces. */
      var sale = i < nCatalogo ? e : [e[0], e[1], e[2] + (gMenosV(e[3]) || 0), e[3]];
      var dxAs = (((e[0] - cumulo.ra + 540) % 360) - 180) * cos0 * 3600;
      var dyAs = (e[1] - cumulo.dec) * 3600;
      var rAs = pob.radioPropio(dxAs, dyAs);
      var mRes = mResEn(tabla, rAs);
      if (!isFinite(mRes)) { fuera.push(sale); continue; }    // fuera del cúmulo: ni velo ni mezcla
      /* Fila de CAMPO (5º elemento `true`, pertenencia de Vasiliev & Baumgardt
         2021, #575): no es luz del cúmulo, sale como fuera de r_t. Es una
         propiedad de la estrella, no del ocular: no cambia de canal (#575). */
      if (i < nCatalogo && esCampo(e)) { fuera.push(sale); continue; }
      /* Fila miembro que `c` no cuenta (2p o sin BP−RP, #623): su luz ya la
         ponen las sintéticas y el velo por (1 − c); dibujarla como catálogo
         la contaba dos veces. Sin marca, se desconoce: sigue el camino. Con
         `todas` no hay sintéticas que la pongan: se dibuja (ADR 0066). */
      if (!todas && i < nCatalogo && cuentaEnC(e) === false) continue;
      /* La cola del glow (m > mlim) de una fila de CATÁLOGO pasa como fuera de
         r_t (#570): Gaia no separa miembros de campo, y cortarla dibujaba un
         disco oscuro del tamaño de r_t. Los miembros de esa cola ya están en
         S1campo y se cuentan dos veces: riesgo asumido y medido en #570
         (scripts/harness_doble_conteo_cola.js). Las sintéticas son miembros
         por construcción y siguen cortándose. Sin `o.mlim` (arneses que
         llaman a pintarCumulo a pelo) `m > undefined` es false: corte viejo. */
      // En V, el mismo corte que la rama del glow de planEstrellas (#579).
      var colaCampo = i < nCatalogo && m > o.mlim;
      if (m > mRes && !colaCampo) continue;                // el cielo local no la levanta
      if (!(C.sorteo(e[0], e[1], o.realization) < pob.aCrowd(m, rAs, radioImagenAs))) continue;
      fuera.push(sale);                                    // entera: sin m_eff, sin banda
    }
    return fuera;
  }

  /* La capa de galaxias desde imagen real (la ley PS1) vive en su propio
     módulo: resources/js/bitacora-ps1.js (window.BitacoraPS1, ADR 0020). */

  var STOPS_AUREOLA = [[0, 0.9], [0.15, 0.4], [0.35, 0.1], [1, 0]];   // compartidos con flujoContinuo (#664)
  function dibujarAureola(ctx, x, y, radio, rgb, alpha) {
    var col = rgb[0] + ',' + rgb[1] + ',' + rgb[2];
    var gr = ctx.createRadialGradient(x, y, 0, x, y, radio);
    /* Antes 3 stops (0→0,9, 0,5→0,3, 1→0): lineal en TODO el radio, así que a
       r=0,8·radio todavía quedaba alfa≈0,12 (visible a simple vista) — por
       eso las estrellas muy brillantes se veían como un círculo grande casi
       sólido y sin apenas difuminado, en vez de un glare que se apaga rápido
       cerca del núcleo (ver captura del usuario, 2026-08-01). Se adelanta el
       pico y se acelera la caída: mismo brillo central, cola larga y tenue. */
    for (var k = 0; k < STOPS_AUREOLA.length; k++) gr.addColorStop(STOPS_AUREOLA[k][0], 'rgba(' + col + ',' + STOPS_AUREOLA[k][1] + ')');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, radio, 0, 7); ctx.fill();
  }

  /* ── Dibujo de las estrellas (tamaño = ctx.canvas.width, cuadrado) ──
     planEstrellas decide QUÉ se pinta y dónde: una entrada por estrella con su
     centro, `r` (radio del sprite más grande: glow, aureola, disco o espigas) y
     lo que necesita pintarEstrella. La ganancia (ganActual) se aplica al pintar,
     no al planear. dibujar() pinta el plan entero en un lienzo; capaEstrellas()
     lo reparte en capas sin solape para sumar las estrellas en flujo (#541). */
  /* Las filas del catálogo aparte que este catálogo de Gaia no trae. El fichero
     se cruzó con DR3; DR4 sí trae 40 de las 108 (#684), y el cliente recibe una
     u otra release según el camino. Sobra la fila con una fuente de Gaia G < 10,5
     a ≤ 2″: el radio y el corte con que gen_hipparcos.py cruzó DR3 (ADR 0018,
     decisión 5; ADR 0048). */
  var BRILLANTE_RADIO = 2 / 3600, BRILLANTE_G = 10.5;
  function brillantesQueFaltan(estrellas) {
    var filas = window.BITACORA_ESTRELLAS_BRILLANTES || [];
    var gaia = estrellas.filter(function (s) { return s[2] != null && s[2] < BRILLANTE_G; });
    if (!gaia.length) return filas;
    return filas.filter(function (f) {
      var cos = Math.cos(f[1] * Math.PI / 180);
      return !gaia.some(function (s) {
        var dra = (((s[0] - f[0] + 540) % 360) - 180) * cos, dde = s[1] - f[1];
        return dra * dra + dde * dde <= BRILLANTE_RADIO * BRILLANTE_RADIO;
      });
    });
  }

  function planEstrellas(estrellas, o, SIZE) {
    // Estrellas que Gaia DR3 no trae (satura por arriba: Vega, Arturo, Rigel...)
    // se concatenan aquí, no en consultar() -esa alimenta también la capa
    // difusa, y meterle otro catálogo rompería su función de luminosidad-.
    // Sin solapamiento que arbitrar: el fichero solo trae lo que Gaia no trae.
    // Issue #130 (azarquiel/bitacoraestelar.app).
    estrellas = estrellas.concat(brillantesQueFaltan(estrellas));
    var ra0 = o.ra, dec0 = o.dec, arcmin = o.arcmin, mlim = o.mlim;
    var conGlow = (o.conGlow !== false), objetoCarbono = !!o.carbono, arana = !!o.arana;
    var escv = SIZE / (arcmin / 60);
    var cos0 = Math.cos(dec0 * Math.PI / 180);
    function deltaRA(ra) { return ((ra - ra0 + 540) % 360) - 180; }
    // Umbral de color relativo al límite de ESTE equipo/cielo, no una magnitud
    // absoluta: ver CFG.margenColorMag.
    var magColorEfectivo = mlim - CFG.margenColorMag;
    var idxCarbono = -1;
    if (objetoCarbono) {
      /* Bug (2026-08-01, SZ Sgr con "corazón blanco"): el catálogo de
         estrellas de carbono (Astronomical League) da RA/Dec redondeado al
         arcsec, así que en un campo con más de una estrella candidata dos
         pueden quedar a una distancia en píxeles casi idéntica por puro
         redondeo -aquí ganaba por 0,3" una vecina bastante más tenue-, y la
         real quedaba sin `esCarbono`, mostrando su color natural (más pálido)
         en vez del rojo intenso forzado. Con `o.carbonoMag` (magnitud del
         catálogo) disponible, dentro de una tolerancia de posición generosa
         se desempata por CERCANÍA DE MAGNITUD, mucho más discriminante entre
         candidatas próximas que un redondeo de coordenadas. Sin `carbonoMag`
         (llamadas antiguas), cae al criterio de siempre: la más cercana. */
      var TOL_ARCSEC = 30;
      var tolPx2 = Math.pow(TOL_ARCSEC * escv / 3600, 2);
      var mejorD2 = Infinity, mejorDMag = Infinity;
      for (var c = 0; c < estrellas.length; c++) {
        var vC = magVGaia(estrellas[c]);   // carbonoMag es visual: se empata en V
        if (vC >= magColorEfectivo) continue;
        var cx = SIZE / 2 - deltaRA(estrellas[c][0]) * cos0 * escv;
        var cy = SIZE / 2 - (estrellas[c][1] - dec0) * escv;
        var d2 = (cx - SIZE / 2) * (cx - SIZE / 2) + (cy - SIZE / 2) * (cy - SIZE / 2);
        if (o.carbonoMag != null) {
          if (d2 > tolPx2) continue;
          var dMag = Math.abs(vC - o.carbonoMag);
          if (dMag < mejorDMag) { mejorDMag = dMag; idxCarbono = c; }
        } else if (d2 < mejorD2) { mejorD2 = d2; idxCarbono = c; }
      }
    }
    // Tamaños APARENTES: van con el campo aparente del ocular, no con el real.
    var escala = escalaEstrellas(o.afov, SIZE);
    // El glow de las que no llegan a la magnitud límite se queda en el suelo
    // aparente: representa estrellas que NO se resuelven, así que darles el tamaño
    // físico de una resuelta sería contarlas dos veces.
    var Rg = CFG.glowRadio * escala;
    var spikesOn = conGlow && arana;
    var plan = [];
    for (var i = 0; i < estrellas.length; i++) {
      // `g` es la V de la fila (#579): mlim es visual, y alfa, tamaño, blur,
      // aureola y espigas son brillo para el ojo. Sin color, se queda en G.
      var ra = estrellas[i][0], dec = estrellas[i][1], g = magVGaia(estrellas[i]), bprp = estrellas[i][3];
      if (g > mlim && !conGlow) continue;
      var x = SIZE / 2 - deltaRA(ra) * cos0 * escv;
      var y = SIZE / 2 - (dec - dec0) * escv;
      if (x < -3 || y < -3 || x > SIZE + 3 || y > SIZE + 3) continue;
      if (g > mlim) {
        // Ancla en alfaMin (el suelo de la rama resuelta) para que el cruce en
        // g=mlim sea continuo: nada de "aparecer" más brillante al cruzar.
        var aGlow = CFG.alfaMin * Math.pow(10, -0.4 * (g - mlim));
        if (aGlow < CFG.glowCorte) continue;
        plan.push({ x: x, y: y, r: Rg, aGlow: aGlow });
        continue;
      }
      // Halo (blur) según el brillo ABSOLUTO -ver blurEstrella()-, no relativo
      // al límite: una estrella tenue sale pinpoint da igual lo profundo que
      // llegue el equipo.
      var blurG = blurEstrella(g, o.apertura);
      /* Aquí vivía la amortiguación puntual de las estrellas de dentro de un
         globular (comparaba mu(r) del halo de King con la magnitud de la
         estrella y forzaba blur y aureola a cero en el núcleo). Se eliminó con
         el halo continuo en la Fase 0: sin halo no hay fondo contra el que
         comparar. Su papel lo hace la banda de transición del nuevo modelo,
         que atenúa por magnitud efectiva (simulador_ocular/docs/adr/0002). */
      // Tamaño = imagen estelar física (Airy + seeing, que crece con el aumento y
      // se aprieta con la apertura) en cuadratura con el suelo de visibilidad.
      var oRadio = { afov: o.afov, apertura: o.apertura, arcmin: arcmin, size: SIZE, sep: o.sep, g: g, blur: blurG, mlim: mlim };
      var img = imagenEstrella(oRadio), Rtot = img.Rtot;
      var esCarbono = (i === idxCarbono);
      var colEstrella = ((g < magColorEfectivo && bprp != null) || esCarbono)
        ? colorEstrella(bprp, esCarbono, g, o.apertura) : [255, 255, 255];
      // Aureola de dispersión (glare): debajo del disco, se apaga sola en las
      // tenues -ver alfaAureola()-. Teñida con el color de la propia estrella
      // -antes un sprite blanco fijo-: en las pocas realmente brillantes (las
      // únicas con aureola apreciable) esa aureola blanca se sumaba ADITIVA
      // ('lighter') al disco de color y lo lavaba hacia blanco -justo las
      // estrellas donde más se nota el color real (p. ej. las B/A de M39)-.
      var aAur = alfaAureola(g, o.apertura);
      var Ra = (aAur > 0.004) ? radioAureola(g, o.apertura) * escala : 0;
      var L = (spikesOn && g < CFG.spikes.magMax) ? largoSpikes(g, escala) : 0;
      plan.push({
        x: x, y: y, g: g, Rtot: Rtot, blur: blurG, col: colEstrella, carbono: esCarbono,
        aAur: aAur, Ra: Ra, L: L,
        alfa: (img.alfa != null) ? img.alfa : alfaEstrella(g, mlim, Rtot * arcmin * 60 / SIZE),
        // El brazo es un rectángulo de L × grosor que arranca en el centro.
        r: Math.max(Rtot, Ra, L ? Math.sqrt(L * L + CFG.spikes.grosor * CFG.spikes.grosor / 4) : 0)
      });
    }
    return plan;
  }

  function pintarEstrella(ctx, e, glow) {
    if (e.aGlow != null) {
      ctx.globalAlpha = Math.min(1, e.aGlow) * ganActual;
      ctx.drawImage(glow, e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
      return;
    }
    if (e.Ra) dibujarAureola(ctx, e.x, e.y, e.Ra, e.col, e.aAur * ganActual);
    ctx.globalAlpha = e.alfa * ganActual;
    dibujarEstrellaColor(ctx, e.x, e.y, e.Rtot, e.col, e.blur, e.carbono);
    if (e.L) dibujarSpikes(ctx, e.x, e.y, e.g, e.L, e.col);
  }

  function pintarPlan(ctx, plan) {
    var glow = spriteGlow();
    ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < plan.length; i++) pintarEstrella(ctx, plan[i], glow);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function dibujar(ctx, estrellas, o) {
    // Ganancia global del dibujo (o.ganancia, 1 por defecto).
    ganActual = (o.ganancia > 0) ? o.ganancia : 1;
    pintarPlan(ctx, planEstrellas(estrellas, o, ctx.canvas.width));
  }

  /* ═══════════ CAPA DE ESTRELLAS EN RANGO EXTENDIDO ═══════════════════════════
     Las estrellas se rasterizan sin lienzo, en coma flotante (#664, #808). Antes
     de #541 todo el campo iba a un lienzo de 8 bits y en el núcleo de un cúmulo
     la suma se RECORTABA a 255; hoy el solape se suma en flujo y lo único que
     recorta es el centro de una estrella muy brillante (disco + aureola). Con
     rasterArea: false vuelven al lienzo, por capasSinSolape. El rescate HDR de
     ese recorte (segunda pasada a 1/16) se borró en #667: metía +12-17 % de
     ΣF sin rescatar nada visible (recorte_estrellas_546.txt). */

  /* ═══════════ SOLAPE ENTRE ESTRELLAS: SE SUMA EN FLUJO (#541) ════════════════
     La capa está en dominio logarítmico (pintarFot la relee con flujoDeValor),
     así que sumar DN con 'lighter' entre dos estrellas es MULTIPLICAR flujos:
     el solape salía más brillante que en el ocular. Entre estrellas se suma en
     flujo. DENTRO de una estrella, disco y aureola se suman en v, como con
     'lighter', que es como están calibrados; las espigas entran en flujo, como
     otra fuente (#808).

     capasSinSolape reparte el plan en capas donde ningún par comparte píxel:
     dos sprites no se tocan si sus centros distan más que la suma de radios +
     MARGEN_SOLAPE cada uno (el antialias alcanza ~0,71 px fuera del radio). La
     rejilla solo sirve para encontrar vecinas. */
  var MARGEN_SOLAPE = 1, CELDA_SOLAPE = 32;
  function capasSinSolape(plan, SIZE) {
    var nc = Math.ceil(SIZE / CELDA_SOLAPE) + 2, rej = new Array(nc * nc), capas = [];
    function celda(v) { return Math.max(0, Math.min(nc - 1, Math.floor(v / CELDA_SOLAPE) + 1)); }
    for (var i = 0; i < plan.length; i++) {
      var e = plan[i], r = e.r + MARGEN_SOLAPE, ocupada = [];
      var cx0 = celda(e.x - r), cx1 = celda(e.x + r), cy0 = celda(e.y - r), cy1 = celda(e.y + r), cx, cy, k;
      for (cy = cy0; cy <= cy1; cy++) for (cx = cx0; cx <= cx1; cx++) {
        var lista = rej[cy * nc + cx];
        if (!lista) continue;
        for (k = 0; k < lista.length; k++) {
          var f = lista[k], d = r + f.r + MARGEN_SOLAPE, dx = e.x - f.x, dy = e.y - f.y;
          if (dx * dx + dy * dy < d * d) ocupada[f.capa] = true;
        }
      }
      for (k = 0; ocupada[k]; k++) {}
      e.capa = k;
      (capas[k] || (capas[k] = [])).push(e);
      for (cy = cy0; cy <= cy1; cy++) for (cx = cx0; cx <= cx1; cx++) (rej[cy * nc + cx] || (rej[cy * nc + cx] = [])).push(e);
    }
    return capas;
  }

  /* Devuelve valores de pantalla por canal RGB, que pintarFot convierte a flujo.
     Con rasterArea: false, cada capa sin solape se pinta en el MISMO lienzo
     (negro opaco), se lee solo su recuadro y se vuelve a dejar en negro. La
     primera capa entra tal cual; las siguientes se suman en flujo donde caen
     sobre algo ya pintado.
     Un píxel de una sola estrella sale con el mismo DN que con 'lighter', y el
     solape ya no se recorta a 255 (el valor puede pasar de 255: pintarFot lo
     decodifica igual). */
  /* Valor de capa (v, por canal, tope 255) del perfil que pinta pintarEstrella
     —aureola + disco sumados en 'lighter'— a ρ px del centro. `st` y `cen` son
     perfilSprite(e.blur) y centroEstrella(e.col, e.carbono). Escribe en v. */
  var NUC = [0, -1], AUR = [0, -1];   // tramoStops escribe aquí: sin arrays nuevos por llamada (coste, #664)
  function valorEstrella(e, st, cen, rho, v) {
    var nuc = false, aur = false, Ra = e.Ra || 0;
    if (rho < e.Rtot) nuc = tramoStops(st, rho / e.Rtot, NUC);
    if (Ra && rho < Ra) aur = tramoStops(STOPS_AUREOLA, rho / Ra, AUR);
    for (var ch = 0; ch < 3; ch++) {
      var x = 0;
      if (nuc) x += e.alfa * NUC[0] * (NUC[1] >= 0 ? cen[ch] + NUC[1] * (e.col[ch] - cen[ch]) : e.col[ch]);
      if (aur) x += e.aAur * AUR[0] * e.col[ch];
      v[ch] = Math.min(CFG.topeCapa, x);
    }
  }
  // En out: [alpha del degradado en t ∈ [0,1], fracción dentro del primer tramo o −1] (el color va del centro al de la estrella en el primero).
  function tramoStops(stops, t, out) {
    out[0] = 0; out[1] = -1;
    for (var k = 1; k < stops.length; k++) if (t <= stops[k][0]) {
      var f = (t - stops[k - 1][0]) / (stops[k][0] - stops[k - 1][0]);
      out[0] = stops[k - 1][1] + f * (stops[k][1] - stops[k - 1][1]); out[1] = k === 1 ? f : -1;
      break;
    }
    return true;
  }
  /* ΣF continuo de una estrella del plan, por canal, en unidades de
     flujoDeValor(v, 1, rango)·px²: ∫ F(v(ρ))·2πρ dρ. Gauss-Legendre de 4 puntos
     por tramo entre stops (el perfil es lineal en cada uno): error ~1e-6. */
  var GL4 = [[-0.8611363116, 0.3478548451], [-0.3399810436, 0.6521451549], [0.3399810436, 0.6521451549], [0.8611363116, 0.3478548451]];
  function flujoContinuo(e, rango, st, cen) {
    var Ra = e.Ra || 0, v = [0, 0, 0];
    var cortes = st.map(function (s) { return s[0] * e.Rtot; });
    if (Ra) STOPS_AUREOLA.forEach(function (s) { cortes.push(s[0] * Ra); });
    cortes.sort(function (a, b) { return a - b; });
    var T = [0, 0, 0];
    for (var i = 1; i < cortes.length; i++) {
      var r0 = cortes[i - 1], r1 = cortes[i];
      if (!(r1 > r0)) continue;
      for (var j = 0; j < 4; j++) {
        var rho = (r0 + r1) / 2 + GL4[j][0] * (r1 - r0) / 2, w = GL4[j][1] * (r1 - r0) / 2 * 2 * Math.PI * rho;
        valorEstrella(e, st, cen, rho, v);
        for (var ch = 0; ch < 3; ch++) T[ch] += w * flujoDeValor(v[ch], 1, rango);
      }
    }
    return T;
  }
  /* Rasterizado de una estrella, o del glow de una no resuelta (e.stops), por
     ÁREA, en flujo (#664, #808). El lienzo muestrea el degradado en el centro
     del píxel y antialiasa el borde por cobertura: el ΣF y la forma cambiaban
     con la fase subpíxel (hasta −8 % de ΣF y −10 % en pantalla a medio píxel).
     Aquí cada píxel es la media del flujo en 4×4 submuestras (CFG.subRaster por
     lado) de una huella de 2×2 px con peso en tienda, 1 en el centro del píxel y
     0 en el centro de los vecinos. Con la huella de 1 px el núcleo salía más o
     menos picudo según la fase y pintarFot, que no es lineal, lo convertía en
     hasta un 6 % de brillo en pantalla (#810). F(ρ) va tabulada en NTAB tramos
     por estrella, nada de pow por submuestra, y el total se lleva a
     flujoContinuo: ΣF no depende de la fase ni de la rejilla. Suma cada píxel y canal a la capa out (en v) con sumarFlujo. */
  var bufTab = new Float64Array(0), bufF = new Float64Array(0), bufFila = new Float64Array(0);   // reusados entre estrellas (coste, #664)
  // Suma el flujo F al valor de capa out[q]: solo un píxel ya ocupado paga el pow (coste, #664).
  function sumarFlujo(out, q, F, rango) {
    var prev = out[q];
    out[q] = valorDeFlujo(prev > 0 ? flujoDeValor(prev, 1, rango) + F : F, 1, rango);
  }
  function rasterizarEstrella(e, rango, SIZE, out) {
    var st = e.stops || perfilSprite(e.blur), cen = centroEstrella(e.col, e.carbono), v = [0, 0, 0];
    // Tramos de la tabla: 8 por píxel de radio, entre 16 y 96. Con 24 por píxel (mín. 48), M45 a 52× cuesta +15 % en Chrome; la pantalla con la fase baja en unas celdas y sube en otras, hasta +1,1 puntos (fase_664.txt) (coste, #664).
    var R = Math.max(e.Rtot, e.Ra || 0), NTAB = Math.min(96, Math.max(16, Math.ceil(8 * R))), paso = R / NTAB;
    if (bufTab.length < (NTAB + 2) * 3) bufTab = new Float64Array((NTAB + 2) * 3);
    // El glow (e.stops) es blanco: sus tres canales son el mismo número y se calcula uno (coste, #808).
    var tab = bufTab, NC = e.stops ? 1 : 3;
    for (var i = 0; i <= NTAB; i++) {
      valorEstrella(e, st, cen, i * paso, v);
      for (var ch = 0; ch < NC; ch++) tab[i * 3 + ch] = v[ch] > 0 ? flujoDeValor(v[ch], 1, rango) : 0;
    }
    var x0 = Math.max(0, Math.floor(e.x - R - 0.5)), x1 = Math.min(SIZE, Math.ceil(e.x + R + 0.5));
    var y0 = Math.max(0, Math.floor(e.y - R - 0.5)), y1 = Math.min(SIZE, Math.ceil(e.y + R + 0.5));
    var w = x1 - x0, h = y1 - y0;
    if (w <= 0 || h <= 0) return;
    if (bufF.length < w * h * 3) bufF = new Float64Array(w * h * 3);
    if (bufFila.length < (w + 2) * 3) bufFila = new Float64Array((w + 2) * 3);
    var F = bufF.fill(0, 0, w * h * 3), B = bufFila, S = [0, 0, 0], R2 = R * R, ip = 1 / paso, p;
    // M submuestras por píxel y lado, en una rejilla común: cada una se calcula una vez y se reparte
    // entre los 2×2 píxeles cuya huella la cubre, con el peso de la tienda (coste, #810).
    var M = CFG.subRaster / 2, xs = x0 - 0.5 - e.x, ys = y0 - 0.5 - e.y;
    for (var j = 0; j < (h + 1) * M; j++) {
      var cy = j / M | 0, dy = ys + (j + 0.5) / M, ty = (j + 0.5) / M - cy, c2 = R2 - dy * dy;
      if (c2 <= 0) continue;
      var c = Math.sqrt(c2), i0 = Math.max(0, Math.ceil((-c - xs) * M - 0.5)), i1 = Math.min((w + 1) * M - 1, Math.floor((c - xs) * M - 0.5));
      B.fill(0, 0, (w + 2) * 3);
      for (i = i0; i <= i1; i++) {
        var cx = i / M | 0, dx = xs + (i + 0.5) / M, tx = (i + 0.5) / M - cx, b = cx * 3;   // B[b]: píxel cx − 1; B[b + 3]: píxel cx
        var u = Math.sqrt(dx * dx + dy * dy) * ip, k = u | 0, f = u - k, t = k * 3, g = tab[t] + f * (tab[t + 3] - tab[t]);
        B[b] += (1 - tx) * g; B[b + 3] += tx * g;
        if (NC === 1) continue;
        g = tab[t + 1] + f * (tab[t + 4] - tab[t + 1]); B[b + 1] += (1 - tx) * g; B[b + 4] += tx * g;
        g = tab[t + 2] + f * (tab[t + 5] - tab[t + 2]); B[b + 2] += (1 - tx) * g; B[b + 5] += tx * g;
      }
      for (var fila = cy - 1; fila <= cy; fila++) {
        if (fila < 0 || fila >= h) continue;
        var wy = (fila === cy ? ty : 1 - ty) / (M * M);
        for (i = 0, p = fila * w * 3; i < w * 3; i++, p++) F[p] += wy * B[i + 3];
      }
    }
    for (p = 0; p < w * h * 3; p += 3) { S[0] += F[p]; S[1] += F[p + 1]; S[2] += F[p + 2]; }
    // Recortada por el borde del lienzo: sin escala (su ΣF continuo no cabe entero).
    var dentro = e.x - R >= 0.5 && e.y - R >= 0.5 && e.x + R <= SIZE - 0.5 && e.y + R <= SIZE - 0.5;
    var T = dentro ? flujoContinuo(e, rango, st, cen) : S;
    var e0 = S[0] > 0 ? T[0] / S[0] : 0, e1 = S[1] > 0 ? T[1] / S[1] : 0, e2 = S[2] > 0 ? T[2] / S[2] : 0;
    for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
      p = (yy * w + xx) * 3;
      var q = ((y0 + yy) * SIZE + x0 + xx) * 3;
      if (NC === 1) {   // común es el flujo, no el valor: debajo puede haber una estrella de color
        if (F[p] > 0) for (ch = 0; ch < 3; ch++) sumarFlujo(out, q + ch, F[p] * e0, rango);
        continue;
      }
      if (F[p] > 0) sumarFlujo(out, q, F[p] * e0, rango);
      if (F[p + 1] > 0) sumarFlujo(out, q + 1, F[p + 1] * e1, rango);
      if (F[p + 2] > 0) sumarFlujo(out, q + 2, F[p + 2] * e2, rango);
    }
  }

  /* Espigas de una estrella, sin lienzo (#808, ADR 0061 § Enmienda #808). La cruz
     se centra en el vértice de píxel más cercano y se evalúa una vez por píxel, en
     su centro: con la fase no cambian ni su luz ni su forma, y la cruz centrada es
     la que daba el lienzo. Por área y en su sitio, el brazo de 3 px saldría más
     apagado o más vivo según la fase, porque la pantalla no es lineal. Cada brazo
     suma en flujo, como otra fuente (#541). */
  function rasterizarSpikes(e, rango, SIZE, out) {
    var cf = CFG.spikes, m = cf.grosor / 2, X = Math.round(e.x), Y = Math.round(e.y), alfa = 255 * alfaSpikes(e.g);
    for (var k = 0; k < cf.brazos; k++) {
      var ang = cf.angulo * Math.PI / 180 + k * 2 * Math.PI / cf.brazos, c = Math.cos(ang), s = Math.sin(ang);
      var ax = Math.abs(m * s), ay = Math.abs(m * c), px = X + e.L * c, py = Y + e.L * s;
      var x0 = Math.max(0, Math.floor(Math.min(X, px) - ax)), x1 = Math.min(SIZE, Math.ceil(Math.max(X, px) + ax));
      var y0 = Math.max(0, Math.floor(Math.min(Y, py) - ay)), y1 = Math.min(SIZE, Math.ceil(Math.max(Y, py) + ay));
      for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) {
        var dx = x + 0.5 - X, dy = y + 0.5 - Y, u = (dx * c + dy * s) / e.L, t = (dy * c - dx * s) / m;
        if (u < 0 || u > 1 || Math.abs(t) > 1 - 1e-9) continue;   // el margen: cos(90°) no da 0 exacto y tres brazos cogerían una fila más
        var a = alfa * perfilSpike(u, t);
        for (var ch = 0; ch < 3; ch++) {
          var v = a * e.col[ch] / 255;
          if (v > 0) sumarFlujo(out, (y * SIZE + x) * 3 + ch, flujoDeValor(v, 1, rango), rango);
        }
      }
    }
  }

  function capaEstrellas(estrellas, o, SIZE) {
    // out guarda v; el solape se suma en flujo (sumarFlujo).
    var rango = FOT.SB_NEGRO - FOT.SB_BLANCO, out = new Float32Array(SIZE * SIZE * 3);
    var plan = planEstrellas(estrellas, o, SIZE), lienzo = [];
    for (var i = 0; i < plan.length; i++) {
      var e = plan[i];
      if (!CFG.rasterArea) { lienzo.push(e); continue; }
      // El glow se centra en el vértice de píxel más cercano, como las espigas: es tan tenue que en su sitio la pantalla cambiaría con la fase (#808).
      if (e.aGlow != null) e = { x: Math.round(e.x), y: Math.round(e.y), Rtot: e.r, col: [255, 255, 255], alfa: Math.min(1, e.aGlow), stops: STOPS_GLOW };
      rasterizarEstrella(e, rango, SIZE, out);
      if (e.L) rasterizarSpikes(e, rango, SIZE, out);
    }
    if (!lienzo.length) return out;
    var capas = capasSinSolape(lienzo, SIZE);
    var c = document.createElement('canvas'); c.width = c.height = SIZE;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, SIZE, SIZE);
    var ganPrevia = ganActual;
    function leer(capa, x0, y0, w, h, ganancia) {
      ganActual = ganancia;
      pintarPlan(ctx, capa);
      var d = ctx.getImageData(x0, y0, w, h).data;
      ctx.fillStyle = '#000'; ctx.fillRect(x0, y0, w, h);
      return d;
    }
    // ganActual es global del módulo: si algo lanza a medias, no puede quedarse
    // con la ganancia de esta lectura y cambiar el siguiente dibujar().
    try {
    for (var k = 0; k < capas.length; k++) {
      var capa = capas[k], x0 = SIZE, y0 = SIZE, x1 = 0, y1 = 0;
      for (i = 0; i < capa.length; i++) {
        e = capa[i]; var r = e.r + MARGEN_SOLAPE;
        x0 = Math.min(x0, Math.floor(e.x - r)); x1 = Math.max(x1, Math.ceil(e.x + r));
        y0 = Math.min(y0, Math.floor(e.y - r)); y1 = Math.max(y1, Math.ceil(e.y + r));
      }
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(SIZE, x1); y1 = Math.min(SIZE, y1);
      var w = x1 - x0, h = y1 - y0;
      if (w <= 0 || h <= 0) continue;
      var alta = leer(capa, x0, y0, w, h, 1);
      for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
        var p = (yy * w + xx) * 4;
        if (!(alta[p] | alta[p + 1] | alta[p + 2])) continue;   // casi todo el recuadro es negro
        var q = ((y0 + yy) * SIZE + x0 + xx) * 3;
        for (var ch = 0; ch < 3; ch++) {
          var v = alta[p + ch];
          if (!(v > 0)) continue;
          var prev = out[q + ch];
          out[q + ch] = prev > 0 ? valorDeFlujo(flujoDeValor(prev, 1, rango) + flujoDeValor(v, 1, rango), 1, rango) : v;
        }
      }
    }
    } finally { ganActual = ganPrevia; }
    return out;
  }

  /* ── La vista de Gaia: el pipeline completo del Canvas-2D ──
     Módulo hondo dueño del ORDEN de la cadena: fondo → consulta → velo →
     magnitud límite → cúmulo → capa de estrellas → pintado fotométrico → capa
     de galaxias. Los dos llamadores (render() del formulario y el simulador de
     oculares) no conocen la secuencia: pasan DATOS y reciben resultado.

     Interfaz (campos planos, el idioma de magLimite/nivelFondo):
       ctx  contexto 2D ya dimensionado (size × size)
       o    { ra, dec, arcmin, size, apertura, aumentos, transmision|optica,
              arana, sqm, pupilaSalida, pupilaOjo, afov, conGlow,
              carbono, carbonoMag, cumulo, catalogo, vivo, signal }
     Devuelve una promesa de:
       { estrellas, estrellasDibujo, mlim, fondo, avisoCampo, galaxias }
     `galaxias` es LA PROMESA de la capa PS1 ({aviso}): el formulario la espera
     (la imagen que sube debe llevar la galaxia) y el simulador pinta estrellas
     ya y engancha el aviso cuando llegue. Nunca rechaza.
     `signal` (opcional) corta las descargas pendientes (Gaia, parche PS1) cuando
     la vista queda superada; sin él nada se aborta. `vivo` sigue mandando sobre
     el resultado.
     `alPendiente(info)` (opcional, también en render y renderPlaca): campo
     denso que el proxy está pidiendo por partes (#505); el texto para el
     observador lo da textoPendiente(info). La promesa sigue esperando.
     `alAvance(r)` (opcional, solo el simulador): con el Avance de Gaia (ADR
     0033) pinta antes la VISTA PROVISIONAL —las G < 15 del cono, solo
     estrellas: sin capa difusa, sin velo y con la magnitud límite del equipo—
     y la entrega con `r.provisional`. La completa la sustituye entera; la
     promesa sigue significando «vista completa». Una vista superada (`vivo()`
     falso) no pinta ninguna de las dos.
     Con `vivo()` falso resuelve { cancelada: true } sin volver a tocar el ctx:
     cancelar NO es un error — el rechazo de esta promesa significa «Gaia no
     responde» y en el simulador dispara el respaldo DSS.
     El cúmulo entra como DATO ya preparado (la ficha física del catálogo):
     aquí no se lee nada de bitacora-cumulos.js (ADR 0002 del simulador).
     Dependencias implícitas, documentadas: los catálogos de datos cargados por
     <script defer> — BITACORA_ESTRELLAS_BRILLANTES (lo concatena dibujar()) y
     BITACORA_GALAXIAS/BITACORA_NEBULOSAS (catálogo difuso por defecto de
     ps1CapaGalaxias). Las dos páginas los cargan igual. */
  function vistaGaia(ctx, o) {
    var SIZE = o.size || ctx.canvas.width;
    var vivo = o.vivo || function () { return true; };
    var t = (o.transmision > 0) ? o.transmision : (transmisionOptica(o.optica) || TRANSMISION_DEFECTO);
    var arana = (typeof o.arana === 'boolean') ? o.arana : opticaTieneArana(o.optica);
    function limite(veloSB) {
      return magLimite({
        apertura: o.apertura, aumentos: o.aumentos, transmision: t,
        sqm: o.sqm, pupilaOjo: o.pupilaOjo, veloSB: veloSB
      });
    }
    var cielo = {
      pupilaSalida: o.pupilaSalida, pupilaOjo: o.pupilaOjo, sqm: o.sqm, transmision: t,
      aumentos: o.aumentos, perceptual: true   // el Canvas-2D produce flujo calibrado, no luma heurística
    };
    var fondo = nivelFondo(cielo);
    ctx.fillStyle = 'rgb(' + fondo + ',' + fondo + ',' + fondo + ')';
    ctx.fillRect(0, 0, SIZE, SIZE);
    var mlim = limite();
    var P = window.BitacoraPS1;
    if (!P) throw new Error('BitacoraGaiaRender necesita BitacoraPS1 (capa de galaxias desde imagen); carga bitacora-ps1.js');
    function opEstrellas(m) {
      return {
        ra: o.ra, dec: o.dec, arcmin: o.arcmin, mlim: m, afov: o.afov,
        apertura: o.apertura,   // el disco de Airy va como 1/D
        conGlow: (o.conGlow !== false), carbono: !!o.carbono,
        carbonoMag: (o.carbono && o.carbonoMag != null) ? o.carbonoMag : null,
        arana: arana
      };
    }
    /* Vista provisional (ADR 0033 punto 5): el Avance solo, al instante. Solo
       estrellas: sin capa difusa (ni niebla, ni cúmulo, ni galaxias), sin velo
       y con la magnitud límite DEL EQUIPO, la que no sale de las filas. Es
       parcial y quien la recibe lo dice. La sustituye entera la completa, que
       repinta todo el lienzo. */
    var mlimEquipo = mlim, fondoEquipo = fondo;
    var alAvance = o.alAvance && function (filas) {
      if (!vivo()) return;
      var capa = capaEstrellas(filas, opEstrellas(mlimEquipo), SIZE);
      pintarFot(new Float32Array(SIZE * SIZE), ctx, {
        pupilaSalida: cielo.pupilaSalida, pupilaOjo: cielo.pupilaOjo, sqm: cielo.sqm,
        transmision: t, aumentos: cielo.aumentos, perceptual: true
      }, capa, 0);
      o.alAvance({ provisional: true, estrellas: filas, estrellasDibujo: filas,
                   mlim: mlimEquipo, fondo: fondoEquipo, avisoCampo: '' });
    };
    return consultar(o.ra, o.dec, o.arcmin, profundidadConsulta(o.apertura, t, o.aumentos, true),
                     { signal: o.signal, alPendiente: o.alPendiente, alAvance: alAvance }).then(function (estrellas) {
      if (!vivo()) return { cancelada: true };
      /* Campo denso: la banda truncada llega como momentos y entra como velo
         (cielo extra) en toda la cadena, incluida la magnitud límite (ADR
         0014): un fondo más brillante también quita estrellas del límite. */
      var velo = veloSB(estrellas.fondo);
      if (velo != null) {
        cielo.veloSB = velo;
        mlim = limite(velo);
        fondo = nivelFondo(cielo);
      }
      /* Aviso del catálogo agotado: si el TOP de la consulta se quedó antes de
         la magnitud límite del equipo, faltan estrellas que SÍ se verían.
         Texto redactado aquí (fuente única con el formulario); cada pantalla
         decide dónde pintarlo y con qué prioridad. */
      var avisoCampo = '';
      var mcorte = -Infinity;
      for (var e = 0; e < estrellas.length; e++) if (estrellas[e][2] > mcorte) mcorte = estrellas[e][2];
      if (mlim != null && isFinite(mcorte) && mcorte < mlim - 0.1) {
        avisoCampo = velo != null
          ? 'Campo muy rico: por debajo de magnitud ' + mcorte.toFixed(1) + ' las estrellas no se dibujan una a una; su luz entra como resplandor de fondo.'
          : 'Campo muy rico: el catálogo se agotó en magnitud ' + mcorte.toFixed(1) +
            ', por debajo de la límite de tu equipo (' + mlim.toFixed(1) + '). Faltan las más débiles; reduce el campo para verlas.';
      }
      /* Componente difusa del campo: la llenan las capas que la tengan (el
         campo no resuelto de un cúmulo, la imagen de una galaxia). Sin ninguna
         queda a cero y las estrellas van sobre el nivel de cielo tal cual. */
      var difuso = new Float32Array(SIZE * SIZE);
      var estrellasDibujo = estrellas;
      /* Cúmulo globular: lo que el equipo NO resuelve se pinta como campo
         estadístico (media + grano de la función de luminosidad) y lo que sí,
         como estrellas — las de Gaia más, si el catálogo no es DR4 (ADR 0066),
         las sintéticas que no trae en el núcleo aglomerado. */
      var cum = o.cumulo
        ? pintarCumulo(difuso, o.cumulo, {
            ra0: o.ra, dec0: o.dec, arcmin: o.arcmin, size: SIZE,
            cielo: cielo, apertura: o.apertura, estrellas: estrellasDibujo, mlim: mlim,
            campoEstadistico: CAMPO_ESTADISTICO
          })
        : null;
      if (cum) estrellasDibujo = cum.estrellas;
      /* Campo ordinario: la banda que ni el glow ni el veloSB representan se
         conserva como niebla (ADR 0022). Con cúmulo no: S1campo ya la lleva. */
      var thNiebla = 0;
      if (!cum) {
        var opNiebla = {
          ra0: o.ra, dec0: o.dec, arcmin: o.arcmin, size: SIZE, mlim: mlim, cielo: cielo,
          apertura: o.apertura
        };
        /* H2 (épica #330): la niebla realimenta el cielo como el velo (ADR
           0014). Punto fijo niebla→mlim→niebla; deja `cielo.veloSB` actualizado
           y rehace mlim antes de pintar, igual que hace el velo en :2622-2625. */
        mlim = mlimNiebla(estrellas, opNiebla);
        opNiebla.mlim = mlim;
        nieblaCampo(difuso, estrellas, opNiebla);
        /* La niebla es la única capa difusa sin máscara propia (la imagen de PS1
           va aparte, en difusoParche, y no pasa por ese umbral), así que su
           escala tiene que viajar hasta pintarFot o su umbral cae en C_MAG
           (bug H1, ADR 0023). La escribe nieblaCampo en la misma pasada que
           deposita el flujo. Con cúmulo se queda en 0: el halo trae su
           desvanecido hecho y marca difusoMask. */
        thNiebla = opNiebla.thetaJuicioArcmin || 0;
      }
      /* Velo espacial (U3-full, ADR 0029): en campo denso, el exceso positivo de
         cada celda sobre la media se pinta como capa difusa; la media queda en
         el cielo (cielo.veloSB). Mutuamente excluyente con la niebla (un campo
         denso no tiene estrellas en la banda de niebla). */
      /* Con cúmulo no: su luz ya la pinta pintarCumulo y aquí salía dos veces, en
         bloques de celda y con un arco en el borde de r_t (M22 a 52×, medido en
         el navegador: apagarlo entero es lo único que lo deja limpio). */
      if (!cum && velo != null && estrellas.fondo && estrellas.fondo.espacial) {
        var rVelo = veloEspacial(difuso, estrellas.fondo.espacial, {
          ra0: o.ra, dec0: o.dec, arcmin: o.arcmin, size: SIZE, veloSB: velo
        });
        if (rVelo && !(thNiebla > 0)) thNiebla = rVelo.thetaArcmin;
      }
      var opEst = opEstrellas(mlim);
      var capaEst = capaEstrellas(estrellasDibujo, opEst, SIZE);
      pintarFot(difuso, ctx, cielo, capaEst, thNiebla);
      var galaxias = P.ps1CapaGalaxias(difuso, ctx, cielo, capaEst, {
        ra0: o.ra, dec0: o.dec, arcmin: o.arcmin, size: SIZE,
        estrellas: estrellas, estrellasDibujo: estrellasDibujo, opEstrellas: opEst,
        catalogo: o.catalogo || null,
        apertura: o.apertura,   // la PSF del parche va como 1/D, igual que el disco de Airy
        mlim: mlim,             // profundidad del grano del parche dentro de la escena (#210)
        vivo: vivo, signal: o.signal
      });
      return { estrellas: estrellas, estrellasDibujo: estrellasDibujo, mlim: mlim,
               fondo: fondo, avisoCampo: avisoCampo, galaxias: galaxias };
    });
  }

  /* ── Entrada de alto nivel del formulario: envoltorio de vistaGaia que
     ESPERA la capa de galaxias — la imagen que el formulario sube es la que se
     ve, y si resolviera antes de llegar el parche subiría el campo sin la
     galaxia. Si el parche no llega, resuelve igual (la capa nunca rechaza). ── */
  function render(canvas, o) {
    return vistaGaia(canvas.getContext('2d'), {
      ra: o.ra, dec: o.dec, arcmin: o.arcmin, size: canvas.width,
      apertura: o.apertura, aumentos: o.aumentos, transmision: o.transmision,
      optica: o.optica, arana: o.arana, sqm: o.sqm,
      pupilaSalida: o.pupilaSalida, pupilaOjo: o.pupilaOjo, afov: o.afov,
      conGlow: o.conGlow, carbono: o.carbono, carbonoMag: o.carbonoMag, alPendiente: o.alPendiente,
      // Ficha Harris del globular (BitacoraCumulos.globularEn): sin ella, el cúmulo
      // se pinta como un campo de Gaia más, sin velo ni grano.
      cumulo: o.cumulo || null,
      /* Vista provisional en el lienzo (#529): el modal la enseña mientras
         llega el resto. La promesa sigue esperando la completa con su capa de
         galaxias, que es la única que se sube. */
      alAvance: o.alAvance
    }).then(function (r) {
      if (r.cancelada) return r;
      return r.galaxias.then(function (capa) {
        return { estrellas: r.estrellas, mlim: r.mlim, fondo: r.fondo,
                 aviso: capa.aviso, avisoCampo: r.avisoCampo };
      });
    });
  }

  /* ── Entrada de alto nivel: la MISMA vista, pero con la placa del DSS ──
     El gemelo fotográfico de render(): en vez de dibujar las estrellas de Gaia
     sobre el fondo de cielo, pinta la placa del DSS pasada por la cadena
     fotométrica (fusión HDR de la profunda con la corta → flujo → pintarFot) y
     realza encima las estrellas brillantes de Gaia, igual que la vista DSS del
     simulador. Las nebulosas oscuras (los Barnard) y la nebulosidad tenue salen
     mucho mejor así: es una foto de verdad, no un catálogo de puntos.

     Devuelve Promise<{fuente, arcmin}>: 'skyview' (norte arriba) o 'eso' (la
     misma placa, algo girada) si SkyView no respondió, y el lado que cubre la
     placa (el ESO no pasa de 2°). Rechaza si no hay placa o si el navegador
     bloquea la lectura de píxeles. */
  function renderPlaca(canvas, o) {
    var SIZE = canvas.width;
    var ctx = canvas.getContext('2d');
    var t = (o.transmision > 0) ? o.transmision : (transmisionOptica(o.optica) || TRANSMISION_DEFECTO);
    var arana = (typeof o.arana === 'boolean') ? o.arana : opticaTieneArana(o.optica);
    var arcmin;
    var cielo = {
      pupilaSalida: o.pupilaSalida, pupilaOjo: o.pupilaOjo, sqm: o.sqm,
      transmision: t, aumentos: o.aumentos
    };
    function pedir(fuente) {
      arcmin = ladoPlaca(o.arcmin, fuente);
      function url(survey) {
        return urlPlaca({ base: o.dssProxy, survey: survey, ra: o.ra, dec: o.dec, arcmin: arcmin, fuente: fuente });
      }
      return Promise.all([cargarPlaca(url('DSS2-red')), cargarPlaca(url('DSS1'))]).then(function (res) {
        var profunda = res[0], corta = res[1];
        if (!profunda && !corta) {
          // SkyView caído: se reintenta UNA vez con el archivo del ESO, que es la
          // misma placa girada respecto al norte. Antes eso que un círculo negro.
          if (fuente === 'skyview') return pedir('eso');
          throw new Error('sin placa');
        }
        var v = lumasDePlaca(profunda || corta, SIZE);
        if (!v) throw new Error('cors');
        if (profunda && corta) {
          var vs = lumasDePlaca(corta, SIZE);
          if (vs) v = fusionarPlacas(v, vs);
        }
        pintarFot(flujoDePlaca(v, false), ctx, cielo);
        return { fuente: fuente, arcmin: arcmin };
      });
    }
    return pedir(o.fuente || 'skyview').then(function (r) {
      // Realce de las brillantes con Gaia: la placa las quema y pierde su color.
      // El límite es mucho más brillante que la magnitud límite del equipo (que
      // sí manda en la vista de Gaia): aquí el campo débil ya lo trae la placa.
      /* urlPlaca acepta ra/dec en sexagesimal (texto); consultar() hace
         ra0.toFixed(3) y con texto lanza un TypeError DENTRO del .then, donde
         el respaldo de abajo ya no lo atrapa: la placa quedaba pintada y aun
         así renderPlaca rechazaba. Sin coordenadas numéricas no hay realce,
         que es justo lo que el respaldo haría con la consulta caída. */
      if (o.conGaia === false || !(o.apertura > 0)) return r;
      if (typeof o.ra !== 'number' || typeof o.dec !== 'number') return r;
      var mlim = 7.7 + 5 * Math.log10(o.apertura / 100);
      return consultar(o.ra, o.dec, arcmin, profundidadConsulta(o.apertura, t, o.aumentos, false), { alPendiente: o.alPendiente }).then(function (estrellas) {
        dibujar(ctx, estrellas, {
          ra: o.ra, dec: o.dec, arcmin: arcmin, mlim: mlim, afov: o.afov,
          apertura: o.apertura, conGlow: false,
          carbono: !!o.carbono, carbonoMag: o.carbonoMag, arana: arana
        });
        return r;
      }, function () { return r; });   // sin Gaia se queda la placa, que ya vale
    });
  }

  /* ¿Copia drawImage de canvas a canvas en este lienzo? Firefox 160 + GPU AMD
     no (#587): el destino se queda como estaba. Se prueba con la reproducción
     del issue (cuadrado rojo de 50 px) sobre el propio lienzo, una vez por
     lienzo; el negro de después borra la prueba. */
  var drawImageCopia = new WeakMap();
  function copiaDrawImage(ctx) {
    if (!drawImageCopia.has(ctx)) {
      var sana = false;
      try {
        var p = document.createElement('canvas'); p.width = p.height = 50;
        var pc = p.getContext('2d'); pc.fillStyle = '#f00'; pc.fillRect(0, 0, 50, 50);
        ctx.drawImage(p, 0, 0);
        sana = ctx.getImageData(10, 10, 1, 1).data[0] > 200;
      } catch (e) { /* sin prueba posible: el camino por píxeles siempre vale */ }
      drawImageCopia.set(ctx, sana);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 50, 50);
    }
    return drawImageCopia.get(ctx);
  }

  /* Vuelca el lienzo de trabajo `off` (D×D) al círculo del ocular, centrado en
     el lienzo de 900 px del modal, sobre negro. Con drawImage si el navegador
     copia; si no (#587), por píxeles: el borde lleva medio píxel de suavizado,
     como el clip con arc, y la transparencia de `off` se compone sobre negro.
     Por píxeles cuesta ~30 ms en escritorio con D = 900; drawImage, < 1 ms. */
  function volcarCirculo(ctx, off, D) {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 900, 900);
    var r = D / 2;
    if (copiaDrawImage(ctx)) {
      ctx.save(); ctx.beginPath(); ctx.arc(450, 450, r, 0, 7); ctx.clip();
      ctx.drawImage(off, 450 - r, 450 - r);
      ctx.restore();
      return;
    }
    var im = off.getContext('2d').getImageData(0, 0, D, D), d = im.data;
    for (var j = 0; j < D; j++) {
      for (var i = 0; i < D; i++) {
        var k = (j * D + i) * 4;
        var a = Math.min(1, Math.max(0, r + 0.5 - Math.hypot(i + 0.5 - r, j + 0.5 - r))) * d[k + 3] / 255;
        d[k] *= a; d[k + 1] *= a; d[k + 2] *= a; d[k + 3] = 255;
      }
    }
    ctx.putImageData(im, Math.round(450 - r), Math.round(450 - r));
  }

  window.BitacoraGaiaRender = {
    volcarCirculo: volcarCirculo,
    config: CFG,
    fot: FOT,
    consultar: consultar,
    esFalloRed: esFalloRed,
    textoPendiente: textoPendiente,
    esCancelada: esCancelada,
    unirse: unirse,
    precalentar: precalentar,
    profundidadConsulta: profundidadConsulta,
    cacheGaia: cacheGaia,
    cacheAvance: cacheAvance,
    manifiestoAvance: manifiestoAvance,
    celdasDelCono: celdasDelCono,
    ang2pixNest: ang2pixNest,
    conoProxy: conoProxy,
    /* Olvida el manifiesto y las celdas (sin argumento: se vuelve a preguntar,
       p. ej. tras publicar el Avance con la página abierta) o fija uno ya
       sabido (`null`: sin Avance). Para tests y consola. */
    reiniciarAvance: function (m) { avanceManifiesto = m; avanceManifiestoPromesa = null; cacheAvance.clear(); },
    /* Lo mismo para el banco del globular (#583). */
    cacheBanco: cacheBanco,
    reiniciarBanco: function (m) { bancoManifiesto = m; bancoManifiestoPromesa = null; cacheBanco.clear(); },
    dibujar: dibujar,
    planEstrellas: planEstrellas,
    vistaGaia: vistaGaia,
    render: render,
    magLimite: magLimite, fondoMagLimite: fondoMagLimite,
    veloSB: veloSB,
    nieblaCampo: nieblaCampo,
    sbNiebla: sbNiebla,
    mlimNiebla: mlimNiebla,
    veloEspacial: veloEspacial,
    sumaSB: sumaSB,
    magConsultaGaia: magConsultaGaia,
    radioConsulta: radioConsulta,
    nivelFondo: nivelFondo,
    tamLienzo: tamLienzo,
    capaEstrellas: capaEstrellas,
    magVGaia: magVGaia,
    gMenosV: gMenosV,
    esCampo: esCampo,
    cuentaEnC: cuentaEnC,
    escalaEstrellas: escalaEstrellas,
    radioAiry: radioAiry,
    radioImagenEstelar: radioImagenEstelar,
    radioEstrella: radioEstrella,
    imagenEstrella: imagenEstrella,
    sueloEstrella: sueloEstrella,
    perfilSprite: perfilSprite,
    flujoSprite: flujoSprite,
    rhoMediaFlujo: rhoMediaFlujo,
    alfaEstrella: alfaEstrella,
    rampaEstrella: rampaEstrella,
    alfaAureola: alfaAureola,
    radioAureola: radioAureola,
    blurEstrella: blurEstrella,
    colorEstrella: colorEstrella,
    orientacionAsumida: orientacionAsumida,
    valorDeFlujo: valorDeFlujo,
    flujoDeValor: flujoDeValor,
    realzarPerceptual: realzarPerceptual,
    visibilidadDifusa: visibilidadDifusa,
    difusoMarcado: difusoMarcado,
    difusoMaskDe: difusoMaskDe, difusoParcheDe: difusoParcheDe,
    ctxFotometrico: ctxFotometrico,
    thetaRiccoArcmin: thetaRiccoArcmin, thetaNieblaArcmin: thetaNieblaArcmin,
    textura: TEXTURA,
    frecuenciaGranoCdeg: frecuenciaGranoCdeg,
    csfTextura: csfTextura,
    dPrimeTextura: dPrimeTextura,
    pVerTextura: pVerTextura,
    pintarFot: pintarFot,
    perfilKing: perfilKing,
    areaKing: areaKing,
    pintarCumulo: pintarCumulo,
    granoEn: granoEn,
    desenfocar: desenfocar,
    fusionarPlacas: fusionarPlacas,
    rellenarNucleo: rellenarNucleo,
    repararNucleos: repararNucleos,
    flujoDePlaca: flujoDePlaca,
    realceDetalle: realceDetalle,
    transmisionOptica: transmisionOptica,
    opticaTieneArana: opticaTieneArana,
    urlPlaca: urlPlaca,
    centroDesplazado: centroDesplazado,
    marcaBorde: marcaBorde,
    radioMarca: radioMarca,
    rotuloDesplazamiento: rotuloDesplazamiento,
    cargarPlaca: cargarPlaca,
    renderPlaca: renderPlaca,
    sbUmbralContraste: sbUmbralContraste,
    dssMaxArcmin: DSS_MAX_ARCMIN,
    esoMaxArcmin: ESO_MAX_ARCMIN,
    ladoPlaca: ladoPlaca,
    set dssProxyUrl(u) { DSS_PROXY_URL = u; },
    get dssProxyUrl() { return DSS_PROXY_URL; },
    set campoEstadistico(v) { CAMPO_ESTADISTICO = !!v; },
    get campoEstadistico() { return CAMPO_ESTADISTICO; }
  };
})();
