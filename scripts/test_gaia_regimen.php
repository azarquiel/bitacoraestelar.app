<?php
declare(strict_types=1);
/* Régimen de adquisición del proxy de Gaia (#743): pista → sonda → segura →
   cadena UWS, relevo ESA → GAVO y marca de provisional, con la red sustituida
   por un doble (`$pedir`) y el disco en un temporal (BITACORA_GAIA_CACHE).
   Fija la conducta de gaia_fetch tal como estaba; ninguna petición sale a la red.
   Sin framework:  php scripts/test_gaia_regimen.php */

$TMP = sys_get_temp_dir() . '/gaia_regimen_' . getmypid();
@mkdir("$TMP/cache", 0700, true);
@mkdir("$TMP/home", 0700, true);
putenv("BITACORA_GAIA_CACHE=$TMP/cache");
putenv("HOME=$TMP/home");          // nunca el ~/.config/bitacora/esa_gaia.ini real
putenv('BITACORA_ESA_INI');
$_SERVER['DOCUMENT_ROOT'] = '';
require __DIR__ . '/../simulador_ocular/gaia_proxy.php';

$fallos = 0;
function eq($a, $b, string $et): void {
    global $fallos;
    if ($a === $b) { echo "  ok   $et\n"; }
    else { $fallos++; echo "  FALLA $et\n         esperado " . var_export($b, true) . "\n         obtenido " . var_export($a, true) . "\n"; }
}
function ok(bool $c, string $et): void {
    global $fallos;
    if ($c) { echo "  ok   $et\n"; } else { $fallos++; echo "  FALLA $et\n"; }
}

if (!str_starts_with(GAIA_CACHE_DIR, $TMP)) {
    fwrite(STDERR, "GAIA_CACHE_DIR no es el temporal: el test no toca la caché real\n");
    exit(1);
}

/* Etiqueta de una petición: proveedor y qué es («gavo sonda», «esa crear hist»,
   «gavo fase»…). Es lo que los casos comparan. */
function etiqueta(string $url, ?array $post): string {
    $p = gaia_proveedor($url);
    if ($post === null && str_contains($url, '/tap/sync')) {
        $q = rawurldecode($url);
        $que = str_contains($q, 'GROUP BY') ? 'espacial' : (str_contains($q, 'COUNT(*)') ? 'fondo' : (str_contains($q, 'ORDER BY') ? 'segura' : 'sonda'));
        return "$p $que";
    }
    if (isset($post['QUERY'])) {
        $paso = str_contains($post['QUERY'], 'g100') ? 'hist' : (str_contains($post['QUERY'], 'GROUP BY') ? 'espacial' : 'datos');
        return "$p crear $paso";
    }
    if (isset($post['PHASE'])) { return "$p run"; }
    if (($post['ACTION'] ?? '') === 'DELETE') { return "$p delete"; }
    if (str_ends_with($url, '/phase')) { return "$p fase"; }
    if (str_ends_with($url, '/results/result')) { return "$p resultado"; }
    return "$p ?";
}

/* Doble de la red: `$resp[etiqueta]` es una respuesta [http, cuerpo, Location]
   o una lista de ellas (se gastan en orden). Lo no previsto es un fallo de
   red, [0, '', '']. Anota cada etiqueta en $GLOBALS['red_log']. */
function red(array $resp): callable {
    $GLOBALS['red_log'] = [];
    return static function (string $url, int $timeout, ?array $post = null) use (&$resp): array {
        $et = etiqueta($url, $post);
        $GLOBALS['red_log'][] = $et;
        $r = $resp[$et] ?? [0, '', ''];
        if (isset($r[0]) && is_array($r[0])) {
            $r = array_shift($resp[$et]) ?? [0, '', ''];
        }
        return $r + [2 => ''];
    };
}

function limpiar(): void {
    foreach (glob(GAIA_CACHE_DIR . '/{,.}*', GLOB_BRACE) ?: [] as $f) {
        if (is_file($f)) { unlink($f); }
    }
    $GLOBALS['cache_lru_traza'] = [];
    $GLOBALS['cache_lru_extra'] = [];
}

/* Cuenta de ESA: .ini temporal y, salvo `$cookie = false`, una sesión recién
   hecha, así gaia_esa_sesion() no entra. Sin cuenta: ni .ini ni cookie. */
function con_cuenta(bool $cookie = true): void {
    global $TMP;
    file_put_contents("$TMP/esa.ini", "usuario=u\nclave=c\n");
    putenv("BITACORA_ESA_INI=$TMP/esa.ini");
    if ($cookie) { touch(GAIA_ESA_SESION); }
}
function sin_cuenta(): void {
    putenv('BITACORA_ESA_INI');
}
/* Login de ESA fallido hace un momento: gaia_esa_sesion() devuelve false sin red. */
function login_en_espera(): void {
    touch(GAIA_ESA_SESION . '.fallo');
}
function envejecer(string $f, int $s): void {
    touch($f, time() - $s);
}

// Un cono cualquiera, ya cuantizado.
[$RA, $DEC, $RAD, $MAG] = [10.0, 10.0, 0.1, 16.0];
$CLAVE = gaia_clave($RA, $DEC, $RAD, $MAG);
$JOB = gaia_ruta_job($CLAVE);
$PROV = substr($JOB, 0, -4) . '.provisional';
$RELEVO = gaia_ruta_relevo($RA, $DEC, $RAD, $MAG, null);
$SIN_DIR = "$TMP/no_existe/$CLAVE.job";
$JOB_G = GAIA_PROVEEDORES['gavo']['async'] . '/J1';
$JOB_E = GAIA_PROVEEDORES['esa']['async'] . '/E1';
$PISTA_DENSA = GAIA_PISTA_UMBRAL + 1;

function tap(array $filas): string {
    $meta = [['name' => 'ra'], ['name' => 'dec'], ['name' => 'phot_g_mean_mag'], ['name' => 'bprp'], ['name' => 'astrometric_params_solved']];
    return json_encode(['metadata' => $meta, 'data' => $filas]);
}
$FILAS = [[10.0, 10.0, 12.0, 0.8, 31], [10.01, 10.0, 15.0, 1.1, 31]];
$OK = [200, tap($FILAS)];
$CAIDA = [0, ''];
$fetch = static function (?int $prevision, callable $pedir, ?string $ruta = null) use ($RA, $DEC, $RAD, $MAG, $JOB): array {
    $etapa = null;
    $r = gaia_fetch($RA, $DEC, $RAD, $MAG, $ruta ?? $JOB, $etapa, $prevision, null, null, $pedir);
    return [$r, $etapa];
};
$estado = static fn(): ?array => is_file($JOB) ? json_decode((string) file_get_contents($JOB), true) : null;
$sembrar = static function (array $e) use ($JOB): void { file_put_contents($JOB, json_encode($e)); };
$avanzar = static fn(callable $pedir) => gaia_cadena_avanzar($JOB, $RA, $DEC, $RAD, $MAG, null, null, $pedir);
$crea_g = ['gavo crear hist' => [303, '', $JOB_G], 'gavo run' => [200, '']];

echo "1. Pista densa (#517): directo a la cadena, sin sonda ni segura\n";
limpiar(); sin_cuenta();
[$r, $etapa] = $fetch($PISTA_DENSA, red($crea_g));
eq([$r, $etapa], [false, 'async'], 'devuelve false (202) en la etapa async');
eq($GLOBALS['red_log'], ['aip crear hist', 'aip crear hist', 'gavo crear hist', 'gavo run'], 'AIP sin respuesta (dos veces): el histograma en GAVO; ninguna petición síncrona');
eq([$estado()['job'] ?? null, $estado()['paso'] ?? null], [$JOB_G, 'hist'], '.job escrito con la URL del job y el paso');
eq($GLOBALS['cache_lru_extra']['pista'] ?? null, true, 'el log anota la pista usada');

echo "2. Pista densa sin directorio escribible: el flujo de siempre\n";
limpiar(); sin_cuenta();
[$r, $etapa] = $fetch($PISTA_DENSA, red(['ari sonda' => $OK]), $SIN_DIR);
eq($etapa, 'sonda', 'cae a la sonda');
eq($GLOBALS['red_log'], ['ari sonda'], 'sin intentar crear el job');
eq(json_decode((string) $r, true)['release'] ?? null, 'dr4', 'sirve la sonda de ARI');
eq($GLOBALS['cache_lru_extra']['pista_fallida'] ?? null, true, 'el log anota la pista fallida');

echo "3. Sonda completa: se sirve; la marca de provisional sigue a la release (#681)\n";
limpiar(); sin_cuenta();
touch($PROV);
[$r, $etapa] = $fetch(null, red(['ari sonda' => $OK]));
eq([$etapa, json_decode((string) $r, true)['release'] ?? null], ['sonda', 'dr4'], 'ARI responde: DR4 en la etapa sonda');
ok(!is_file($PROV), 'DR4 borra la marca de provisional');
limpiar();
[$r, $etapa] = $fetch(null, red(['esa sonda' => [429, 'cola llena'], 'gavo sonda' => $OK]));
eq($GLOBALS['red_log'], ['ari sonda', 'esa sonda', 'gavo sonda'], 'ARI caído, ESA con la cola llena: GAVO');
eq([$etapa, json_decode((string) $r, true)['release'] ?? null], ['sonda', 'dr3'], 'GAVO responde: DR3 en la etapa sonda');
ok(is_file($PROV), 'DR3 de respaldo deja la marca de provisional');

echo "4. Sonda truncada: segura, más fondo y velo espacial (ADR 0014, 0029)\n";
$TRUNCADA = [200, tap(array_fill(0, GAIA_TECHO_FILAS, [10.0, 10.0, 18.0, 1.0, 31]))];
$SEGURA = [200, tap([[10.0, 10.0, 12.0, 0.8, 31], [10.0, 10.0, 15.2, 1.0, 31]])];
limpiar(); sin_cuenta();
[$r, $etapa] = $fetch(null, red(['ari sonda' => $TRUNCADA, 'gavo segura' => $SEGURA,
    'gavo fondo' => [200, '{"data":[[500,0.0001,1e-9]]}'], 'gavo espacial' => [200, '{"data":[[80,80,500,0.0001,1e-9]]}']]));
eq($GLOBALS['red_log'], ['ari sonda', 'gavo segura', 'gavo fondo', 'gavo espacial'], 'sonda en el techo → segura en GAVO → fondo → espacial');
$j = json_decode((string) $r, true);
eq([$etapa, $j['fondo']['corte'] ?? null, $j['fondo']['n'] ?? null], ['densa', 15.2, 500], 'etapa densa; fondo desde el corte de la segura');
eq($j['fondo']['espacial']['N'] ?? null, GAIA_ESPACIAL_N, 'velo espacial por celdas');
limpiar();
[$r, $etapa] = $fetch(null, red(['ari sonda' => $TRUNCADA, 'gavo segura' => $SEGURA]));
$j = json_decode((string) $r, true);
eq([$etapa, count($j['data'] ?? []), isset($j['fondo'])], ['densa', 2, false], 'fondo y espacial caídos: se sirve la segura sin fondo (degrada, no falla)');
limpiar();
[$r, $etapa] = $fetch(null, red(['ari sonda' => $TRUNCADA, 'gavo segura' => $SEGURA, 'gavo fondo' => [200, '{"data":[[500,0.0001,1e-9]]}']]));
$j = json_decode((string) $r, true);
eq([$j['fondo']['n'] ?? null, isset($j['fondo']['espacial'])], [500, false], 'espacial caído: fondo escalar, velo uniforme (ADR 0029)');

echo "5. Sonda y segura fallan: la cadena asíncrona\n";
limpiar(); sin_cuenta();
[$r, $etapa] = $fetch(null, red($crea_g));
eq([$r, $etapa], [false, 'async'], 'lanza la cadena: false en la etapa async');
eq($GLOBALS['red_log'], ['ari sonda', 'esa sonda', 'gavo sonda', 'cds sonda', 'gavo segura', 'cds segura', 'aip crear hist', 'aip crear hist', 'gavo crear hist', 'gavo run'],
    'sonda (4 proveedores) y segura (GAVO, CDS) fallan, AIP no crea el job: el histograma en GAVO');
eq($estado()['paso'] ?? null, 'hist', '.job escrito');
limpiar();
[$r, $etapa] = $fetch(null, red($crea_g), $SIN_DIR);
eq([$r, $etapa], [null, 'async'], 'sin directorio escribible: null (502), sin lanzar nada');
ok(!in_array('gavo crear hist', $GLOBALS['red_log'], true), 'ningún job creado sin .job donde apuntarlo');

echo "6. La cadena por fases (ADR 0014)\n";
limpiar(); sin_cuenta();
$sembrar(['job' => $JOB_G, 'paso' => 'hist']);
eq($avanzar(red(['gavo fase' => [200, 'PENDING']])), false, 'PENDING: sigue (false)');
eq($GLOBALS['red_log'], ['gavo fase', 'gavo run'], 'PENDING reenvía el RUN');
eq($avanzar(red(['gavo fase' => [200, 'EXECUTING']])), false, 'EXECUTING: sigue (false)');
eq($GLOBALS['red_log'], ['gavo fase'], 'EXECUTING solo pregunta');
$hist = [200, '{"data":[[1200,1,1e-5,1e-10],[1500,1,1e-6,1e-12]]}'];
eq($avanzar(red(['gavo fase' => [200, 'COMPLETED'], 'gavo resultado' => $hist, 'gavo crear datos' => [303, '', $JOB_G . 'd'], 'gavo run' => [200, '']])),
    false, 'histograma COMPLETED: lanza el siguiente paso (false)');
eq($GLOBALS['red_log'], ['gavo fase', 'gavo resultado', 'gavo crear datos', 'gavo run'], 'todo cabe bajo el techo: directo a datos');
eq([$estado()['paso'] ?? null, $estado()['n'] ?? null, $estado()['job'] ?? null], ['datos', 2, $JOB_G . 'd'], '.job: paso datos, 2 filas previstas');
$r = $avanzar(red(['gavo fase' => [200, 'COMPLETED'], 'gavo resultado' => $OK]));
eq([json_decode((string) $r, true)['release'] ?? null, count(json_decode((string) $r, true)['data'] ?? [])], ['dr3', 2], 'datos COMPLETED: el JSON final, DR3 de GAVO');

echo "7. El resultado no baja: se reintenta, salvo job caducado\n";
limpiar(); sin_cuenta();
$sembrar(['job' => $JOB_G, 'paso' => 'hist']);
eq($avanzar(red(['gavo fase' => [200, 'COMPLETED'], 'gavo resultado' => [503, '']])), false, '5xx al bajar: sigue (false)');
ok(is_file($JOB), 'el .job se conserva para la siguiente pregunta');
envejecer($JOB, GAIA_ASYNC_TTL + 10);
eq($avanzar(red(['gavo fase' => [200, 'COMPLETED'], 'gavo resultado' => [503, '']])), null, '5xx con el job caducado: null (502)');
ok(!is_file($JOB), 'y el .job se borra');

echo "8. ESA no puede seguir: relevo a GAVO desde el histograma (#703)\n";
$relevo = ['gavo crear hist' => [303, '', $JOB_G], 'gavo run' => [200, ''], 'esa delete' => [200, '']];
$casos = [
    'ESA caduca' => [static function () use ($JOB): void { con_cuenta(); envejecer($JOB, GAIA_ESA_ASYNC_TTL + 10); }, ['esa fase' => [200, 'EXECUTING']]],
    'ESA falla'  => [static function (): void { con_cuenta(); }, ['esa fase' => [200, 'ERROR']]],
    'ESA sin sesión' => [static function (): void { con_cuenta(false); login_en_espera(); }, ['esa fase' => [200, 'EXECUTING']]],
    'ESA 401 y el login no vuelve' => [static function (): void { con_cuenta(); login_en_espera(); }, ['esa fase' => [401, '']]],
];
foreach ($casos as $nombre => [$preparar, $resp]) {
    limpiar();
    // Sembrado en `datos`: el relevo tiene que volver a empezar desde `hist` (el corte de DR4 no vale para DR3).
    $sembrar(['job' => $JOB_E, 'paso' => 'datos', 'b' => null, 'n' => 2]);
    $preparar();
    $r = $avanzar(red($resp + $relevo));
    eq($r, false, "$nombre: la cadena sigue (false), sin error visible");
    eq(array_values(array_diff($GLOBALS['red_log'], ['esa fase'])), ['esa delete', 'gavo crear hist', 'gavo run'], "$nombre: borra el job de ESA y rehace el histograma en GAVO");
    ok(is_file($RELEVO), "$nombre: deja la marca de relevo");
    eq([$estado()['job'] ?? null, $estado()['paso'] ?? null], [$JOB_G, 'hist'], "$nombre: el .job apunta al job de GAVO");
}

echo "9. GAVO no puede seguir: null y se borra el .job\n";
limpiar(); sin_cuenta();
$sembrar(['job' => $JOB_G, 'paso' => 'hist']);
eq($avanzar(red(['gavo fase' => [404, '']])), null, 'job destruido (404): null (502)');
ok(!is_file($JOB), 'el .job se borra: la siguiente petición lanza otra');
eq($GLOBALS['red_log'], ['gavo fase'], 'sin relevo desde GAVO');

echo "10. Cadena nueva con cuenta: ESA primero, salvo relevo reciente (#703)\n";
limpiar(); con_cuenta();
$fetch($PISTA_DENSA, red(['esa crear hist' => [303, '', $JOB_E], 'esa run' => [200, '']]));
eq($GLOBALS['red_log'], ['aip crear hist', 'aip crear hist', 'esa crear hist', 'esa run'], 'con cuenta y AIP caído: el histograma en ESA');
eq($estado()['job'] ?? null, $JOB_E, '.job apunta a ESA');
limpiar(); con_cuenta();
touch($RELEVO);
$fetch($PISTA_DENSA, red($crea_g + ['esa crear hist' => [303, '', $JOB_E]]));
eq($GLOBALS['red_log'], ['gavo crear hist', 'gavo run'], 'relevo reciente: directo a GAVO, sin pasar por AIP ni ESA');
limpiar(); con_cuenta();
envejecer($RELEVO, GAIA_PROVISIONAL_TTL + 10);
$fetch($PISTA_DENSA, red(['esa crear hist' => [303, '', $JOB_E], 'esa run' => [200, '']]));
eq($GLOBALS['red_log'][2] ?? null, 'esa crear hist', 'relevo de hace más de un día: vuelve a AIP y ESA');

echo "11. AIP primero (#726): DR4 sin cuenta, CSV y relevo detrás\n";
$JOB_A = GAIA_PROVEEDORES['aip']['async'] . '/A1';
$CSV_DATOS = "ra,dec,phot_g_mean_mag,bprp,astrometric_params_solved\n10.0,10.0,12.0,0.8,31\n10.01,10.0,15.0,1.1,31\n";
limpiar(); sin_cuenta();
$fetch($PISTA_DENSA, red(['aip crear hist' => [303, '', $JOB_A], 'aip run' => [200, '']]));
eq($GLOBALS['red_log'], ['aip crear hist', 'aip run'], 'cadena nueva: el histograma en AIP, sin cuenta');
eq($estado()['job'] ?? null, $JOB_A, '.job apunta a AIP');
$sembrar(['job' => $JOB_A, 'paso' => 'hist']);
eq($avanzar(red(['aip fase' => [200, 'COMPLETED'], 'aip resultado' => [200, "g100,n,flujo,m2\n1200,1,1e-5,1e-10\n1500,1,1e-6,1e-12\n"],
    'aip crear datos' => [303, '', $JOB_A . 'd'], 'aip run' => [200, '']])), false, 'histograma en CSV: lanza datos en AIP');
eq([$estado()['paso'] ?? null, $estado()['n'] ?? null, $estado()['job'] ?? null], ['datos', 2, $JOB_A . 'd'], '.job: datos en AIP, 2 filas previstas');
$r = $avanzar(red(['aip fase' => [200, 'COMPLETED'], 'aip resultado' => [200, $CSV_DATOS]]));
$j = json_decode((string) $r, true);
eq([$j['release'] ?? null, $j['data'] ?? null], ['dr4', $FILAS], 'datos en CSV: la respuesta final de siempre, en DR4');
// Descarga vacía (AIP, #710): se reintenta, no se cae al relevo.
limpiar(); sin_cuenta();
$sembrar(['job' => $JOB_A, 'paso' => 'hist']);
eq($avanzar(red(['aip fase' => [200, 'COMPLETED'], 'aip resultado' => [200, '']])), false, '200 vacío al bajar: sigue (false)');
eq([$GLOBALS['red_log'], $estado()['job'] ?? null], [['aip fase', 'aip resultado'], $JOB_A], 'sin relevo: el .job sigue en AIP para reintentar');
eq($avanzar(red(['aip fase' => [200, 'COMPLETED'], 'aip resultado' => [0, '']])), false, 'http 0 al bajar: sigue (false)');
// AIP no puede seguir: relevo detrás, sin marca de cono (la marca es de ESA).
$casos = [
    'sin cuenta → GAVO' => [static function (): void { sin_cuenta(); }, ['gavo crear hist' => [303, '', $JOB_G], 'gavo run' => [200, '']], ['aip delete', 'gavo crear hist', 'gavo run'], $JOB_G],
    'con cuenta → ESA'  => [static function (): void { con_cuenta(); }, ['esa crear hist' => [303, '', $JOB_E], 'esa run' => [200, '']], ['aip delete', 'esa crear hist', 'esa run'], $JOB_E],
];
foreach ($casos as $nombre => [$preparar, $resp, $log, $job]) {
    limpiar();
    $sembrar(['job' => $JOB_A, 'paso' => 'datos', 'b' => null, 'n' => 2]);
    $preparar();
    envejecer($JOB, GAIA_PROVEEDORES['aip']['async_ttl'] + 10);
    eq($avanzar(red(['aip fase' => [200, 'EXECUTING'], 'aip delete' => [303, '']] + $resp)), false, "AIP caduca, $nombre: la cadena sigue (false)");
    eq(array_values(array_diff($GLOBALS['red_log'], ['aip fase'])), $log, "AIP caduca, $nombre: borra el job de AIP y rehace el histograma");
    eq([$estado()['job'] ?? null, $estado()['paso'] ?? null], [$job, 'hist'], "AIP caduca, $nombre: el .job apunta al relevo, desde hist");
    ok(is_file($RELEVO), "AIP caduca, $nombre: marca el cono después de relanzar (la cadena completa irá directa a GAVO)");
}
// Creación sin respuesta: un reintento, no con 429.
limpiar(); sin_cuenta();
$fetch($PISTA_DENSA, red(['aip crear hist' => [[0, ''], [303, '', $JOB_A]], 'aip run' => [200, '']]));
eq($GLOBALS['red_log'], ['aip crear hist', 'aip crear hist', 'aip run'], 'AIP sin respuesta al crear: se reintenta una vez y sigue en AIP');
limpiar(); sin_cuenta();
$fetch($PISTA_DENSA, red(['aip crear hist' => [429, ''], 'gavo crear hist' => [303, '', $JOB_G], 'gavo run' => [200, '']]));
eq($GLOBALS['red_log'], ['aip crear hist', 'gavo crear hist', 'gavo run'], 'AIP 429: sin reintento, al siguiente');

echo "La traza de la cadena la anota el module, no la red\n";
limpiar(); sin_cuenta();
$fetch($PISTA_DENSA, red($crea_g));
eq(array_map(static fn($t) => [$t[0], $t[1], $t[2]], $GLOBALS['cache_lru_traza']), [['async', 'aip', 0], ['async', 'aip', 0], ['async', 'gavo', 303], ['async', 'gavo', 200]], 'una línea de traza por petición UWS');

limpiar();
@unlink("$TMP/esa.ini");
@rmdir("$TMP/cache"); @rmdir("$TMP/home"); @rmdir($TMP);

echo $fallos === 0 ? "\nTodo ok\n" : "\n$fallos FALLOS\n";
exit($fallos === 0 ? 0 : 1);
