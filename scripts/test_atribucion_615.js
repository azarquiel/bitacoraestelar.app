#!/usr/bin/env node
/* #615 · Las reglas de la atribución del déficit de 1-4 r_h rechazan sus casos
   malos. Prerregistro: ADR 0039, «El déficit de flujo en 1-4 r_h».

   Regla 1 (muestreo): un déficit real tiene que salir «no es muestreo».
     - el truncado de la consulta (--corte-g 99), ≤4, V 18,07-19,07;
     - lo ya visto en ≤2, V 14,07-16,07 (0,743) y 16,07-17,07 (1,261).
   Regla 3 (rama horizontal): «RGB sin azules» lo rechaza (c) aunque pase (a);
     «no hay HB que quitar» (modelo con pico) lo rechaza (a).
   Corre el arnés dos veces (~20 s).

   node scripts/test_atribucion_615.js */
'use strict';
var path = require('path');
var spawn = require('child_process').spawnSync;

var fallos = 0;
function ok(cond, msg) {
  if (cond) console.log('  ok   ' + msg);
  else { fallos++; console.error('  FALLA ' + msg); }
}

function bloque(extra) {
  var r = spawn(process.execPath, [path.join(__dirname, 'harness_fusion_blending.js'), '--atribucion'].concat(extra),
                { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error('el arnés falla (' + extra.join(' ') + '): ' + r.stderr);
  var i = r.stdout.indexOf('── #615, regla 1');
  if (i < 0) throw new Error('el arnés ya no imprime el bloque de #615');
  return r.stdout.slice(i).split('\n');
}
function linea(ls, re) {
  var l = ls.filter(function (x) { return re.test(x); })[0];
  if (!l) throw new Error('falta la línea ' + re);
  return l;
}

var hoy = bloque([]), sinCorte = bloque(['--corte-g', '99']);

console.log('Regla 1: un déficit real no es muestreo');
ok(/ no es muestreo$/.test(linea(sinCorte, /^  ≤4 +18\.07–19\.07 /)), 'caso malo (--corte-g 99): ≤4, V 18,07-19,07');
ok(/ no es muestreo$/.test(linea(hoy, /^  ≤2 +14\.07–16\.07 /)), '≤2, V 14,07-16,07');
ok(/ no es muestreo$/.test(linea(hoy, /^  ≤2 +16\.07–17\.07 /)), '≤2, V 16,07-17,07');

console.log('Regla 3: los casos malos de la rama horizontal');
var rgb = linea(hoy, /caso malo «RGB sin azules»/), sinHb = linea(hoy, /caso malo «no hay HB que quitar»/);
ok(/\(a\) sí/.test(rgb) && /\(c\) no/.test(rgb), '«RGB sin azules» pasa (a) y lo rechaza (c)');
ok(/\(a\) no/.test(sinHb), '«no hay HB que quitar» lo rechaza (a)');

if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
console.log('\nTodo verde.');
