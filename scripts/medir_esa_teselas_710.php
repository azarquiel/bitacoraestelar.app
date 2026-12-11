<?php
/* Spike #710: ¿puede ESA servir la cadena de M6 y M7 en DR4? Mide con la red real
   y las consultas del proxy (gaia_cadena_consulta), desde=15 y mag 19,5.
   Uso: php scripts/medir_esa_teselas_710.php MODO [args]
     area R [reps]       histograma ESA en un cono de radio R° centrado en M7 (pregunta 1)
     paralelo R N...     N histogramas ESA a la vez, conos de R° dentro de M7 (pregunta 2);
                         para en el primer N con un 429 al crear
     cono RA DEC R [reps] histograma ESA de un cono suelto (¿lento por sitio o por orden?)
     datos B [reps] [aip] paso de datos en M7 con la celda de corte B, en ESA o AIP (pregunta 3)
     aip [reps]          histograma de M7 en AIP (pregunta 4); imprime la B del corte
     limpiar [borrar]    cuenta los jobs de la cuenta de ESA y cuántos lanzó este script; con `borrar`,
                         borra solo esos (la cuenta es la de producción: los demás son cadenas del proxy, #733)
   ESA necesita la cuenta (gaia_esa_ini). Cada job lanzado se borra al acabar (ACTION=DELETE); los de ESA
   llevan RUNID = MARCA_710, que es lo que `limpiar` reconoce si el script murió antes de borrarlos.
   Una línea TSV por job: proveedor, cono, rep, http, fase, total s, cola s, ejecución s, filas. */
require __DIR__ . '/../simulador_ocular/gaia_proxy.php';

const M7_710   = [268.463, -34.793, 0.89];
const AIP_710  = 'https://gaia.aip.de/tap/async';
const PLAZO_710 = 3 * 3600;   // s: más que el histograma de M7 en ESA (3277 s, #703)
const MARCA_710 = 'bitacora-medir-710';   // RUNID de los jobs de ESA de este script

/** ¿Lanzó este script el job de ESA con este XML? ESA guarda el RUNID como parámetro
    `runid` (su <uws:runId/> queda vacío; medido el 2026-12-10). Sin marca exacta, no es nuestro. Pura. */
function es_propio_710(string $xml): bool {
    return preg_match('#<uws:parameter id="runid">(?:<!\[CDATA\[)?([^<\]]*)#', $xml, $m) === 1 && $m[1] === MARCA_710;
}

/** Texto de la etiqueta UWS `$tag` del XML del job, o ''. Pura. */
function uws_710(string $xml, string $tag): string {
    return preg_match('#<uws:' . $tag . '[^>]*>([^<]*)<#', $xml, $m) ? trim($m[1]) : '';
}

/** Segundos entre dos instantes ISO del job, o '-' si falta alguno. Pura. */
function dif_710(string $a, string $b): string {
    $t = static fn($s) => (float) (new DateTimeImmutable($s))->format('U.u');
    return ($a === '' || $b === '') ? '-' : (string) round($t($b) - $t($a), 1);
}

/** Filas del resultado: `data` del JSON (ESA) o líneas del CSV sin cabecera (AIP). Pura. */
function filas_710(string $res): array {
    $j = json_decode($res, true);
    if (is_array($j) && isset($j['data'])) {
        return $j['data'];
    }
    $l = array_values(array_filter(explode("\n", trim($res)), 'strlen'));
    return array_map(static fn($x) => str_getcsv($x, ',', '"', ''), array_slice($l, 1));
}

/** Crea y arranca un job; devuelve [http de creación, URL del job, instante]. */
function crear_710(string $async, array $param): array {
    $t0 = microtime(true);
    [$http, , $job] = gaia_uws($async, $param, 30);
    if ($http === 303 && $job !== '') {
        gaia_uws($job . '/phase', ['PHASE' => 'RUN'], 30);
    }
    return [$http, $http === 303 ? $job : '', $t0];
}

/** Crea un job, lo espera y devuelve su fila. */
function uno_710(string $async, array $param): array {
    return esperar_710(['u' => crear_710($async, $param)])['u'];
}

/** Espera a los jobs [clave => [http, job, t0]] hasta que acaben o pase el plazo; luego
    descarga el resultado, lee tiempos del XML y borra cada job. Devuelve [clave => fila]. */
function esperar_710(array $jobs): array {
    $fin = [];
    foreach ($jobs as $k => [$http, $job]) {
        if ($job === '') {
            $fin[$k] = [$http, 'NO CREADO', '-', '-', '-', '-', null];
        }
    }
    while (count($fin) < count($jobs)) {
        sleep(3);
        foreach ($jobs as $k => [$http, $job, $t0]) {
            if (isset($fin[$k])) {
                continue;
            }
            [, $fase] = gaia_uws($job . '/phase', null, 30);
            $fase = trim($fase);
            $acabado = in_array($fase, ['COMPLETED', 'ERROR', 'ABORTED'], true);
            if (!$acabado && microtime(true) - $t0 < PLAZO_710) {
                continue;
            }
            $total = round(microtime(true) - $t0, 1);
            [, $xml] = gaia_uws($job, null, 30);
            $res = '';
            for ($i = 0; $fase === 'COMPLETED' && $res === '' && $i < 2; $i++) {   // un reintento: la descarga de AIP tarda ~55 s y una vez llegó vacía
                [$hr, $res] = gaia_uws($job . '/results/result', null, 600);
                if ($hr !== 200) {
                    fwrite(STDERR, "# descarga de $job: http $hr\n");
                    $res = '';
                }
            }
            if ($fase === 'COMPLETED') {
                $total = round(microtime(true) - $t0, 1);   // incluye la descarga, como el proxy
            }
            gaia_uws($job, ['ACTION' => 'DELETE'], 30);
            $fin[$k] = [$http, $acabado ? $fase : "PLAZO($fase)", $total,
                dif_710(uws_710($xml, 'creationTime'), uws_710($xml, 'startTime')),
                dif_710(uws_710($xml, 'startTime'), uws_710($xml, 'endTime')),
                $res === '' ? '-' : count(filas_710($res)), $res === '' ? null : $res];
        }
    }
    return $fin;
}

function fila_710(string $prov, string $cono, $rep, array $f): void {
    echo implode("\t", array_merge([$prov, $cono, $rep], array_slice($f, 0, 6))), "\n";
    flush();
}

/** Cono de radio `$r` número `$k` de `$n`: en anillo a medio radio de M7, o en su centro si n = 1. Pura. */
function cono_710(float $r, int $k, int $n): array {
    [$ra, $dec] = M7_710;
    if ($n === 1) {
        return [$ra, $dec];
    }
    $a = 2 * M_PI * $k / $n;
    $d = 0.45;
    return [round($ra + $d * cos($a) / cos(deg2rad($dec)), 4), round($dec + $d * sin($a), 4)];
}

function param_710(string $paso, float $ra, float $dec, float $r, ?int $b, string $prov): array {
    $p = gaia_job_parametros($paso, $ra, $dec, $r, 19.5, $b, 15.0, null, $prov === 'aip' ? 'esa' : $prov);
    if ($prov === 'esa') {
        $p['RUNID'] = MARCA_710;
    }
    if ($prov === 'aip') {
        $p['FORMAT'] = 'csv';   // AIP no admite json (400 «This response format is not supported»)
        $p['EXECUTIONDURATION'] = PLAZO_710;
    }
    return $p;
}

if (realpath($argv[0] ?? '') !== __FILE__) {
    return;   // cargado con require (test): solo las funciones
}
$modo = $argv[1] ?? '';
if ($modo === 'datos' && !ctype_digit($argv[2] ?? '')) {
    fwrite(STDERR, "uso: php scripts/medir_esa_teselas_710.php datos B [reps] [aip]   (B: celda de corte, entero)\n");
    exit(2);
}
if ($modo !== 'aip' && ($argv[4] ?? '') !== 'aip' && !gaia_esa_sesion()) {
    fwrite(STDERR, "sin sesión de ESA: falta la cuenta (gaia_esa_ini) o el login falló\n");
    exit(1);
}
$esa = GAIA_PROVEEDORES['esa']['async'];
echo '# ' . gmdate('Y-m-d H:i:s') . " UTC · php scripts/medir_esa_teselas_710.php " . implode(' ', array_slice($argv, 1)) . "\n";
echo "# proveedor\tcono\trep\thttp\tfase\ttotal_s\tcola_s\tejecucion_s\tfilas\n";
switch ($modo) {
    case 'area':
        $r = (float) ($argv[2] ?? 0.1);
        for ($i = 1; $i <= (int) ($argv[3] ?? 3); $i++) {
            [$ra, $dec] = cono_710($r, 0, 1);
            fila_710('esa', "M7 r=$r", $i, uno_710($esa, param_710('hist', $ra, $dec, $r, null, 'esa')));
        }
        break;
    case 'cono':   // cono RA DEC R [reps]: histograma ESA de un cono suelto (¿es el sitio o el orden de lanzado?)
        [$ra, $dec, $r] = array_map('floatval', array_slice($argv, 2, 3));
        for ($i = 1; $i <= (int) ($argv[5] ?? 1); $i++) {
            fila_710('esa', "$ra $dec r=$r", $i, uno_710($esa, param_710('hist', $ra, $dec, $r, null, 'esa')));
        }
        break;
    case 'paralelo':
        $r = (float) ($argv[2] ?? 0.2);
        foreach (array_map('intval', array_slice($argv, 3) ?: ['1', '2', '4', '8']) as $n) {
            $jobs = [];
            for ($k = 0; $k < $n; $k++) {
                [$ra, $dec] = cono_710($r, $k, $n);
                $jobs[$k] = crear_710($esa, param_710('hist', $ra, $dec, $r, null, 'esa'));
                if ($jobs[$k][0] === 429) {
                    break;
                }
            }
            $t0 = microtime(true);
            $fin = esperar_710($jobs);
            foreach ($fin as $k => $f) {
                fila_710('esa', "N=$n k=$k r=$r", 1, $f);
            }
            echo "# N=$n: pared " . round(microtime(true) - $jobs[0][2], 1) . " s\n";
            if (in_array(429, array_column($fin, 0), true)) {
                echo "# 429 con N=$n: se para la subida\n";
                break;
            }
        }
        break;
    case 'datos':
        [$ra, $dec, $r] = M7_710;
        for ($i = 1; $i <= (int) ($argv[3] ?? 1); $i++) {
            $p = ($argv[4] ?? 'esa') === 'aip' ? 'aip' : 'esa';
            fila_710($p, "M7 datos b={$argv[2]}", $i, uno_710($p === 'aip' ? AIP_710 : $esa, param_710('datos', $ra, $dec, $r, (int) $argv[2], $p)));
        }
        break;
    case 'aip':
        [$ra, $dec, $r] = M7_710;
        for ($i = 1; $i <= (int) ($argv[2] ?? 1); $i++) {
            $f = uno_710(AIP_710, param_710('hist', $ra, $dec, $r, null, 'aip'));
            fila_710('aip', 'M7 hist', $i, $f);
            if ($f[6] !== null) {
                $hist = filas_710($f[6]);
                $c = gaia_cadena_corte($hist, GAIA_MAX_ROWS);
                echo '# M7 DR4: ' . array_sum(array_map(static fn($h) => (int) $h[1], $hist)) . " estrellas G 15-19,5; corte b={$c['b']} (filas bajo el corte {$c['n']})\n";
            }
        }
        break;
    case 'limpiar':
        [, $xml] = gaia_uws($esa, null, 60);
        preg_match_all('#<uws:jobref id="([^"]+)"#', $xml, $m);
        // La cuenta es la de producción: solo son nuestros los jobs con la marca; el resto son cadenas del proxy.
        $propios = [];
        foreach ($m[1] as $id) {
            [$http, $job] = gaia_uws("$esa/$id", null, 30);
            if ($http !== 200) {
                fwrite(STDERR, "# job $id: http $http, no se pudo leer; no se toca\n");   // sin leerlo no se sabe de quién es
            } elseif (es_propio_710($job)) {
                $propios[] = $id;
            }
        }
        echo '# jobs de la cuenta: ' . count($m[1]) . '; de este script: ' . count($propios) . "\n";
        if (($argv[2] ?? '') === 'borrar') {
            $n = 0;
            foreach ($propios as $id) {
                $n += in_array(gaia_uws("$esa/$id", ['ACTION' => 'DELETE'], 30)[0], [200, 303], true) ? 1 : 0;   // ESA contesta 303
            }
            echo "# borrados: $n de " . count($propios) . "\n";
        }
        break;
    default:
        fwrite(STDERR, "uso: php scripts/medir_esa_teselas_710.php area|paralelo|cono|datos|aip|limpiar [args]\n");
        exit(2);
}
