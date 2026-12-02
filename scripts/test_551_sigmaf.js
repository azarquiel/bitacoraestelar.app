#!/usr/bin/env node
'use strict';
/* #551, listón L551-1 del ADR 0043 (enmienda tras #547), marco LINEAL: el
   aumento reparte, no crea luz. ΣF(M)/ΣF(M₀) ∈ [0,90; 1,10] en toda la rejilla
   (D 70 y 200 mm, g 6 y 10, d ≤ 1 mm hasta 1000×, razón ≤ 1,1).

   Rojo conocido en 70 mm, g 10 (0,864 a 352×): el ΣF continuo es constante
   (continuo_551_rama.txt); lo que se sale es el muestreo del sprite de M₀,
   de 2,24 px. Va aparte de L551-2 y L551-3 para que ESPERADOS no los tape.

   node scripts/test_551_sigmaf.js */

var H = require('./harness_auditoria_estrellas.js');
var S = require('./spike_551_medidas.js');


var fallos = 0;
function ok(c, m) { if (c) console.log('  ok   ' + m); else { fallos++; console.error('  FALLA ' + m); } }
function t(x, n) { return x.toFixed(n == null ? 3 : n); }


S.EQUIPOS.forEach(function (e) { S.GS.forEach(function (g) {
  var k = e.D + '/' + g, F0 = null, peor1 = [Infinity, -Infinity];
  console.log('\n' + e.D + ' mm, g ' + g + ':');
  S.aumentos(e.D).forEach(function (M) {
    var m = H.medir({ D: e.D, f: e.f, fe: e.f / M, g: g, pantalla: false });
    if (F0 == null) F0 = m.lineal.sumaF;
    var q = m.lineal.sumaF / F0;
    peor1 = [Math.min(peor1[0], q), Math.max(peor1[1], q)];
    if (q < 0.90 || q > 1.10) ok(false, 'L551-1 ' + k + ' a ' + Math.round(M) + '×: ΣF/ΣF₀ = ' + t(q));
  });
  ok(peor1[0] >= 0.90 && peor1[1] <= 1.10, 'L551-1 ' + k + ': ΣF/ΣF₀ entre ' + t(peor1[0]) + ' y ' + t(peor1[1]));
}); });

console.log(fallos ? '\n✗ ' + fallos + ' fallo(s).' : '\n✓ Todo correcto.');
process.exit(fallos ? 1 : 0);
