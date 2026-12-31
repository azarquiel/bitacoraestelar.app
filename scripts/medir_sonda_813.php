<?php
/* RETIRADA SIN CORRER (2026-12-31): la regla es anterior a #870, cuando GAVO aún servía DR3. Antes de
   usarla (#817), prerregistro nuevo y poner al día qué cono es «perjudicable» ($perj).
   Medida del prerregistro #813 (ADR 0033, enmienda #813): ¿sirve la sonda síncrona cada cono,
   según su pista? Solo la sonda (gaia_fetch_urls(..., 'sonda', true)), sin segura ni cadena.
   Uso: BITACORA_GAIA_CACHE=<tmp> php scripts/medir_sonda_813.php <dir_avance> [--solo-conos]
   S813_FALSO=<P>: sin red, perjudicable ⇔ pista < P (prueba de la regla).
   --solo-conos: lista la muestra y el control positivo y sale, sin red.
   Regla y cifras: ADR 0033, enmienda #813. Salida esperada en docs/validacion/sonda_pista_813.txt. */
$avance = $argv[1] ?? exit("uso: medir_sonda_813.php <dir_avance> [--solo-conos]\n");
printf("# orden: %s php %s\n# repo: %s", getenv('BITACORA_GAIA_CACHE') ? 'BITACORA_GAIA_CACHE=' . getenv('BITACORA_GAIA_CACHE') : '', implode(' ', $argv),
    (string) shell_exec('git -C ' . escapeshellarg(__DIR__) . ' log -1 --format="%h %cI" 2>/dev/null'));
$solo_conos = in_array('--solo-conos', $argv, true);
$_SERVER['DOCUMENT_ROOT'] = '';
putenv('BITACORA_ESA_INI');
require __DIR__ . '/../simulador_ocular/gaia_proxy.php';

const S813_RAD = 0.5, S813_MAG = 19.5, S813_DESDE = 15.0, S813_N = 80, S813_MIN = 20000;
const S813_EVITAR = [[265.069, -32.253], [268.463, -34.793], [250.423, 36.461]];   // M6, M7, M13

/* Galácticas → ICRS (polo norte galáctico J2000: 192,85948 +27,12825; l del polo celeste 122,93192). */
function s813_gal_a_ecu(float $l, float $b): array {
    [$ap, $dp, $lp] = [deg2rad(192.85948), deg2rad(27.12825), deg2rad(122.93192)];
    [$l, $b] = [deg2rad($l), deg2rad($b)];
    $sd = sin($dp) * sin($b) + cos($dp) * cos($b) * cos($lp - $l);
    $y = cos($b) * sin($lp - $l);
    $x = cos($dp) * sin($b) - sin($dp) * cos($b) * cos($lp - $l);
    return [fmod(rad2deg($ap + atan2($y, $x)) + 360.0, 360.0), rad2deg(asin($sd))];
}
function s813_sep(float $ra1, float $de1, float $ra2, float $de2): float {
    [$ra1, $de1, $ra2, $de2] = array_map('deg2rad', [$ra1, $de1, $ra2, $de2]);
    return rad2deg(acos(min(1.0, sin($de1) * sin($de2) + cos($de1) * cos($de2) * cos($ra1 - $ra2))));
}
// Comprobación: el centro galáctico (0, 0) está en 266,405 −28,936.
[$cra, $cde] = s813_gal_a_ecu(0, 0);
if (abs($cra - 266.405) > 0.01 || abs($cde + 28.936) > 0.01) { exit("conversión galáctica rota: $cra $cde\n"); }

/* Muestra: rejilla l × b, fuera de M6/M7/M13, 20 000 ≤ pista < umbral de hoy, 80 repartidos en log(pista). */
$cand = [];
foreach (range(0, 355, 5) as $l) {
    foreach ([-8, -4, -2, 0, 2, 4, 8] as $b) {
        [$ra, $de] = s813_gal_a_ecu($l, $b);
        foreach (S813_EVITAR as [$ea, $ed]) { if (s813_sep($ra, $de, $ea, $ed) < 2.0) { continue 2; } }
        [$qra, $qde, $qrad, $qmag] = gaia_cuantizar($ra, $de, S813_RAD, S813_MAG);
        $cono = null;
        $p = gaia_pista_prevision($qra, $qde, $qrad, $qmag, S813_DESDE, $avance, $cono);
        if ($p !== null && $p >= S813_MIN && $p < 159090) { $cand[] = compact('l', 'b', 'qra', 'qde', 'qrad', 'qmag', 'p', 'cono'); }
    }
}
usort($cand, fn($a, $b) => $a['p'] <=> $b['p']);
$muestra = [];
[$lo, $hi] = [log(S813_MIN), log(159090)];
for ($i = 0; $i < S813_N && $cand; $i++) {
    $obj = $lo + ($hi - $lo) * ($i + 0.5) / S813_N;
    $mejor = null;
    foreach ($cand as $k => $c) { if ($mejor === null || abs(log($c['p']) - $obj) < abs(log($cand[$mejor]['p']) - $obj)) { $mejor = $k; } }
    $muestra[] = $cand[$mejor];
    unset($cand[$mejor]);
}
if (count($muestra) < S813_N) { exit("# menos de " . S813_N . " candidatos: la tirada no decide\n"); }
usort($muestra, fn($a, $b) => $a['p'] <=> $b['p']);
/* Control positivo: los 9 conos de la rejilla con pista más cercana a 15 000 (fuera de la muestra), uno por pasada. */
$pos = [];
foreach (range(0, 355, 5) as $l) {
    foreach ([-8, -4, -2, 0, 2, 4, 8] as $b) {
        [$ra, $de] = s813_gal_a_ecu($l, $b);
        foreach (S813_EVITAR as [$ea, $ed]) { if (s813_sep($ra, $de, $ea, $ed) < 2.0) { continue 2; } }
        [$qra, $qde, $qrad, $qmag] = gaia_cuantizar($ra, $de, S813_RAD, S813_MAG);
        $cono = null;
        $p = gaia_pista_prevision($qra, $qde, $qrad, $qmag, S813_DESDE, $avance, $cono);
        if ($p !== null && $p < S813_MIN) { $pos[] = compact('l', 'b', 'qra', 'qde', 'qrad', 'qmag', 'p', 'cono'); }
    }
}
usort($pos, fn($a, $b) => abs($a['p'] - 15000) <=> abs($b['p'] - 15000));
$pos = array_slice($pos, 0, 9);
foreach ($pos as $c) { printf("# control positivo: l=%d b=%+d ra=%s dec=%s pista=%d\n", $c['l'], $c['b'], $c['qra'], $c['qde'], $c['p']); }
printf("# muestra: %d conos (de la rejilla, %d candidatos sobrantes)  %s\n", count($muestra), count($cand), date('c'));
if ($solo_conos) {
    foreach ($muestra as $i => $c) { printf("%2d  l=%3d b=%+2d  ra=%s dec=%s  pista=%d  cono=%s\n", $i + 1, $c['l'], $c['b'], $c['qra'], $c['qde'], $c['p'], $c['cono']); }
    exit(0);
}

/* Puerta de salud: TOP 1 en ARI y ESA, 200 con datos en ≤ 10 s. */
function s813_salud(): bool {
    if (getenv('S813_FALSO')) { return true; }
    $ok = true;
    foreach (['ari' => 'https://gaia.ari.uni-heidelberg.de/tap/sync', 'esa' => 'https://gea.esac.esa.int/tap-server/tap/sync'] as $p => $u) {
        $t = microtime(true);
        $r = gaia_red("$u?REQUEST=doQuery&LANG=ADQL&FORMAT=json&QUERY=" . rawurlencode('SELECT TOP 1 ra FROM gaiadr4.gaia_source'), 10);
        $bien = $r[0] === 200 && gaia_num_filas($r[1]) === 1;
        printf("# salud %s: http %d %.1f s %s\n", $p, $r[0], microtime(true) - $t, $bien ? 'OK' : 'FALLA');
        $ok = $ok && $bien;
    }
    return $ok;
}
if (!s813_salud()) { exit("# puerta de salud cerrada al empezar: no se corre\n"); }

$medir = static function (array $c): array {
    // Prueba sin red de la regla: S813_FALSO=<P> hace perjudicable (por ESA) todo cono con pista < P.
    if ($f = (int) getenv('S813_FALSO')) { return $c['p'] < $f ? [true, 10.0, 'esa dr4 1 filas', 'falso'] : [false, 100.0, '-', 'falso']; }
    $traza = [];
    $T = microtime(true);
    $pedir = static function (string $url, int $timeout, ?array $post = null) use (&$traza): array {
        $t = microtime(true);
        $r = gaia_red($url, $timeout, $post);
        $traza[] = sprintf('%s %d %.1fs', gaia_proveedor($url), $r[0], microtime(true) - $t);
        return $r;
    };
    $json = gaia_fetch_urls(gaia_proveedores_en_orden($c['qra'], $c['qde'], $c['qrad'], $c['qmag'], false, S813_DESDE, null), 'sonda', true, $pedir);
    $t = microtime(true) - $T;
    $n = $json === null ? null : gaia_num_filas($json);
    $servido = $n !== null && $n > 0 && !gaia_truncada($n);
    $prov = $servido ? explode(' ', end($traza))[0] : '-';
    // Perjudicable (prerregistro): servido sin truncar por ARI o ESA (DR4), o por cualquiera en ≤ 86 s.
    $perj = $servido && (in_array($prov, ['ari', 'esa'], true) || $t <= 86.0);
    return [$perj, $t, $servido ? "$prov " . gaia_release_de($json) . " $n filas" : ($n ? "truncado $n" : '-'), implode(' → ', $traza)];
};
$positivo = static function () use ($medir, &$pos): void {
    $c = array_shift($pos);
    [$s, $t, $rel, $tr] = $medir($c);
    printf("P   pista %d  %s  %.1f  %s  %s\n", $c['p'], $s ? 'PERJ' : 'no', $t, $rel, $tr);
    if (!preg_match('/^(ari|esa) /', $rel)) { exit("# control positivo fallido (no lo sirven ARI ni ESA): la tirada no vale\n"); }
};
$orden = array_keys($muestra);
mt_srand(813);
shuffle($orden);
$perj = $serv = [];
echo "# n(por pista)  l b  ra dec  pista  cono  perjudicable  s  servido  traza\n";
foreach ($orden as $j => $k) {
    if ($j % 10 === 0) { $positivo(); }
    $c = $muestra[$k];
    [$s, $t, $rel, $tr] = $medir($c);
    $perj[$k] = $s;
    $serv[$k] = $rel !== '-' && !str_starts_with($rel, 'truncado');
    printf("%2d  %3d %+2d  %s %s  %d  %s  %s  %.1f  %s  %s\n", $k + 1, $c['l'], $c['b'], $c['qra'], $c['qde'], $c['p'], $c['cono'], $s ? 'PERJ' : 'no', $t, $rel, $tr);
}
$positivo();
/* Regla 1-2: P* y confirmación de la frontera (P* y sus 3 siguientes, 2 veces más). */
$ks = array_keys(array_filter($perj));
if (!$ks) { exit("# ningún perjudicable: la tirada no vale\n"); }
$kp = max($ks);
$hechos = [];
do {
    $sube = false;
    foreach (range($kp, min($kp + 3, count($muestra) - 1)) as $k) {
        if (isset($hechos[$k])) { continue; }
        $hechos[$k] = true;
        foreach ([1, 2] as $rep) {
            [$s, $t, $rel, $tr] = $medir($muestra[$k]);
            printf("F%d %2d  pista %d  %s  %.1f  %s  %s\n", $rep, $k + 1, $muestra[$k]['p'], $s ? 'PERJ' : 'no', $t, $rel, $tr);
            $perj[$k] = $perj[$k] || $s;
            if ($s && $k > $kp) { $kp = $k; $sube = true; }
        }
    }
} while ($sube);
if (!s813_salud()) { exit("# puerta de salud cerrada al terminar: la tirada no vale\n"); }
/* Regla 3-6. */
$pstar = $muestra[$kp]['p'];
$u2 = (int) (ceil(max(24000, 1.1 * $pstar) / 1000) * 1000);
$franja = count(array_filter($muestra, fn($c) => $c['p'] >= $u2));
$alto = count(array_filter($muestra, fn($c, $k) => $c['p'] > 100000 && $perj[$k], ARRAY_FILTER_USE_BOTH));
$bajo = count(array_filter($muestra, fn($c, $k) => $c['p'] < 30000 && !$serv[$k], ARRAY_FILTER_USE_BOTH));
printf("# P* = %d (cono %d)  U2 = %d  conos en [U2, 159090): %d  perjudicables > 100 000: %d  no servidos < 30 000: %d\n", $pstar, $kp + 1, $u2, $franja, $alto, $bajo);
// Un solo veredicto, tras todas las cláusulas.
echo $alto && $bajo ? "# VEREDICTO: B SE RECHAZA (sin separación): opción C\n"
    : ($franja >= 36 && $u2 < 70000 ? "# VEREDICTO: B PASA: GAIA_PISTA_UMBRAL = $u2\n" : "# VEREDICTO: B SE RECHAZA (potencia < 36 o U2 >= 70 000): opción C\n");
