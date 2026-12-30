#!/usr/bin/env node
'use strict';
/* #664 y #810 (ADR 0061): guardián de la fase subpíxel en la rejilla entera —g 6, 10 y 12,5
   sin araña, g 8 y 9,5 con ella, × los 10 oculares de H.OCULARES—, moviendo la estrella
   δ ∈ {0,25; 0,5; 0,75} px en x, en y y en diagonal (H.faseMag).

   - ΣF lineal: ≤ 2 % en las 50 celdas.
   - Σ de pantalla: ≤ 0,1 mag entre fases, sin excepciones (H.cumpleFase).
   - Caso malo: el lienzo de Chrome (rasterArea false) en g 10 a f_e 40 no pasa ninguna de las dos.

   Lento: va en LENTOS de scripts/bateria.js. El subconjunto rápido está en
   test_arnes_auditoria_estrellas.js.
   node scripts/test_fase_rejilla_664.js */

var H = require('./harness_auditoria_estrellas.js');

var fallos = 0;
function ok(c, m) { if (c) console.log('  ok   ' + m); else { fallos++; console.error('  FALLA ' + m); } }

[[6, false], [10, false], [12.5, false], [8, true], [9.5, true]].forEach(function (c) { H.OCULARES.forEach(function (fe) {
  var k = c[0] + '/' + fe + (c[1] ? ' con araña' : ''), f = H.faseMag({ g: c[0], fe: fe, arana: c[1] }), v = H.cumpleFase(f);
  ok(Math.abs(f.F) <= 2, k + ': ΣF lineal con la fase varía ' + f.F.toFixed(2) + ' % (≤ 2 %)');
  ok(v.ok, k + ': Σ de pantalla con la fase varía ' + v.texto);
}); });

var f = H.faseMag({ g: 10, fe: 40, rasterArea: false }), malo = H.cumpleFase(f);
ok(Math.abs(f.F) > 2 && !malo.ok, 'caso malo, lienzo de Chrome en g 10 a f_e 40: ΣF ' + f.F.toFixed(2) + ' %, pantalla ' + malo.texto + ' (el guardián lo vería)');

console.log('\n' + (fallos === 0 ? '✓ Todo correcto.' : '✗ ' + fallos + ' fallo(s).'));
process.exit(fallos === 0 ? 0 : 1);
