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

echo $fallos ? "\n$fallos FALLOS\n" : "\nTodo OK\n";
exit($fallos ? 1 : 0);
