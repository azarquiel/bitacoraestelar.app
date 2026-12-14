<?php
declare(strict_types=1);
/* Test de la parte pura de scripts/spike_704_pista.php (regla prerregistrada
   en la enmienda #704 del ADR 0033).  php scripts/test_spike_704_pista.php */

require __DIR__ . '/spike_704_pista.php';

$fallos = 0;
function ok(bool $c, string $et): void {
    global $fallos;
    echo ($c ? '  ok   ' : '  FALLA ') . "$et\n";
    $fallos += $c ? 0 : 1;
}
$cinco = fn(float $x): array => array_merge([$x], array_fill(0, 4, 1.0));

echo "p704_regla (un tramo):\n";
$r = p704_regla($cinco(1.10));
ok($r['medible'] && !$r['dispara'] && $r['umbral'] === 159090, '1,10 en el borde: no dispara, U = 159 090');
$r = p704_regla($cinco(1.11));
ok($r['dispara'] && $r['umbral'] === intdiv(175000 * 100, 111), '1,11: dispara, U′ = ⌊175 000 / 1,11⌋');
$r = p704_regla($cinco(0.86));
ok(!$r['dispara'] && !$r['bajo'], '0,86 en el borde: no dispara');
$r = p704_regla($cinco(0.85));
ok($r['bajo'] && !$r['dispara'] && $r['umbral'] === 159090, '0,85 solo: lado bajo, U no se mueve');
$r = p704_regla(array_fill(0, 4, 2.0));
ok(!$r['medible'] && !$r['dispara'] && $r['umbral'] === 159090, '4 celdas: no medible, U no cambia');

echo "p704_decision (tramos):\n";
ok(p704_decision([p704_regla($cinco(1.2)), p704_regla($cinco(1.15))]) === intdiv(175000 * 10, 12), 'manda el max mayor');
ok(p704_decision([p704_regla($cinco(1.0)), p704_regla(array_fill(0, 4, 9.0))]) === 159090, 'tramo no medible no decide');

echo "p704_juzgada:\n";
ok(p704_juzgada(0.89, 2000), '0,89° con 2000 filas');
ok(!p704_juzgada(0.89, 1999), '1999 filas: fuera');
ok(!p704_juzgada(0.25, 50000), '0,25°: compacto, fuera');

echo "p704_cruza:\n";
ok(p704_cruza(159090, 159091), 'DR3 en el umbral, DR4 encima');
ok(p704_cruza(159091, 159090), 'al revés también');
ok(!p704_cruza(159091, 200000), 'los dos encima: no');
ok(!p704_cruza(100, 159090), 'los dos debajo: no');
ok(!p704_cruza(null, 200000), 'sin previsión: no');

echo "p704_centro / P704_RADIO_CELDA (HEALPix n6):\n";
$dist = fn(float $r1, float $d1, float $r2, float $d2): float => rad2deg(2 * asin(sqrt(min(1.0,
    sin(deg2rad($d2 - $d1) / 2) ** 2 + cos(deg2rad($d1)) * cos(deg2rad($d2)) * sin(deg2rad($r2 - $r1) / 2) ** 2))));
$ncel = 12 * 4 ** GAIA_AVANCE_NIVEL;
$mal = 0;
for ($i = 0; $i < $ncel; $i++) {
    [$ra, $dec] = p704_centro($i);
    $mal += gaia_ang2pix_nest(GAIA_AVANCE_NIVEL, $ra, $dec) === $i ? 0 : 1;
}
ok($mal === 0, "ang2pix(centro(i)) = i en las $ncel celdas");
// Todo punto está a ≤ P704_RADIO_CELDA del centro de su celda: rejilla (paso 0,1° cerca de
// los polos y de la frontera de casquete dec = ±41,8°, RA 0/360 incluida) más aleatorios.
$peor = 0.0;
$n = 0;
$mide = function (float $ra, float $dec) use (&$peor, &$n, $dist): void {
    [$rc, $dc] = p704_centro(gaia_ang2pix_nest(GAIA_AVANCE_NIVEL, $ra, $dec));
    $peor = max($peor, $dist($ra, $dec, $rc, $dc));
    $n++;
};
foreach ([[-90, -86], [-44, -39], [39, 44], [86, 90]] as [$d0, $d1]) {
    for ($dec = $d0; $dec <= $d1; $dec += 0.1) {
        for ($ra = 0; $ra < 360; $ra += 0.1 / max(cos(deg2rad($dec)), 0.05)) { $mide($ra, $dec); }
    }
}
mt_srand(704);
for ($k = 0; $k < 200000; $k++) { $mide(mt_rand() / mt_getrandmax() * 360, rad2deg(asin(2 * mt_rand() / mt_getrandmax() - 1))); }
ok($peor <= P704_RADIO_CELDA && $peor > 0.95 * P704_RADIO_CELDA, sprintf('máx. punto–centro %.4f° ≤ %.4f°, y la cota no es holgada (%d puntos)', $peor, P704_RADIO_CELDA, $n));

echo "p704_rangos (la cota por source_id no pierde celdas del cono):\n";
$d = 4 ** (12 - GAIA_AVANCE_NIVEL) * 2 ** 35;
$en = function (array $c, array $celdas) use ($d): int {
    preg_match_all('/BETWEEN (\d+) AND (\d+)/', p704_rangos($c), $m, PREG_SET_ORDER);
    $fuera = 0;
    foreach ($celdas as $i) {
        $dentro = false;
        foreach ($m as [, $lo, $hi]) {
            $dentro = $dentro || ((int) $lo <= $i * $d && ($i + 1) * $d - 1 <= (int) $hi);
        }
        $fuera += $dentro ? 0 : 1;
    }
    return $fuera;
};
// La cota vieja (muestreo + 0,2°) con la que se midió #704 cabe en la nueva: las cuentas archivadas valen.
$fuera = 0;
foreach (P704_CONOS as $c) { $fuera += $en($c, array_keys(gaia_fracciones_cono($c[1], $c[2], $c[3] + 0.2))); }
ok($fuera === 0, 'los 24 conos: la cota vieja de #704 cabe en la nueva');
// Conos que el muestreo no cubría (#747): polo, radio grande, RA 0/360. Muestreo independiente
// denso del disco (paso 0,02°) y de su borde (paso 0,005°).
// Punto a `rho` grados de (ra, dec) con rumbo `th` (trigonometría esférica directa).
$punto = function (float $ra, float $dec, float $rho, float $th): array {
    [$d, $p] = [deg2rad($dec), deg2rad($rho)];
    $d2 = asin(max(-1.0, min(1.0, sin($d) * cos($p) + cos($d) * sin($p) * cos($th))));
    return [$ra + rad2deg(atan2(sin($th) * sin($p) * cos($d), cos($p) - sin($d) * sin($d2))), rad2deg($d2)];
};
$denso = function (float $ra, float $dec, float $r) use ($punto): array {
    $c = [];
    $anillos = range(0.0, $r, 0.02);
    $anillos[] = $r;
    foreach ($anillos as $rho) {
        $n = max(1, (int) ceil(2 * M_PI * sin(deg2rad($rho)) / deg2rad($rho === $r ? 0.005 : 0.02)));
        for ($j = 0; $j < $n; $j++) {
            [$pr, $pd] = $punto($ra, $dec, $rho, 2 * M_PI * $j / $n);
            $c[gaia_ang2pix_nest(GAIA_AVANCE_NIVEL, $pr, $pd)] = true;
        }
    }
    return array_keys($c);
};
foreach ([['polo', 10.0, 89.5, 1.5], ['polo sur', 200.0, -89.9, 0.89], ['radio 5°', 120.0, 20.0, 5.0],
          ['RA 0/360', 359.9, 0.3, 1.0], ['frontera casquete', 45.0, 41.81, 1.5], ['Cygnus 0,89°', 305.008, 40.0, 0.89]] as $c) {
    $f = $en($c, $denso($c[1], $c[2], $c[3]));
    ok($f === 0, "{$c[0]}: celdas del muestreo denso dentro de la cota" . ($f ? " ($f fuera)" : ''));
}

echo "p704_malo (casos malos sobre los datos versionados):\n";
$dir = P704_DIR . '/avance';
if (is_file("$dir/manifiesto.json")) {
    $c = P704_CONOS[0];
    $prev = gaia_pista_prevision($c[1], $c[2], $c[3], 15.0, 0.0, $dir);
    ok(p704_malo('enteras', $c, $dir, 0.0, 15.0) > 2 * $prev, 'enteras > 2 × previsión a 0,89°');
    ok(p704_malo('parciales', $c, $dir, 0.0, 15.0) < $prev, 'parciales < previsión');
    ok(p704_malo('enteras', [$c[0], $c[1], $c[2], 0.0001], $dir, 0.0, 15.0) > 0, 'cono diminuto: enteras cuenta su celda');
}

echo $fallos ? "\n$fallos FALLOS\n" : "\nTodo OK\n";
exit($fallos ? 1 : 0);
