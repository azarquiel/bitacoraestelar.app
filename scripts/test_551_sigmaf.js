#!/usr/bin/env node
'use strict';
/* #551, listón L551-1 del ADR 0043, con la medida de ΣF₀ de #674. Marco
   LINEAL: el aumento reparte, no crea luz. ΣF(M)/ΣF(M₀) ∈ [0,90; 1,10] en la
   rejilla (D 70 y 200 mm, g 6 y 10, d ≤ 1 mm hasta 1000×, razón ≤ 1,1).

   M₀ es el primer aumento cuyo sprite tiene Rtot ≥ 3 px: por debajo, el
   arnés mide hasta +10,6 % sobre el continuo (continuo_551_rama.txt) y ese
   sesgo de la referencia no es la ley. Las celdas por debajo se listan, pero
   no se juzgan. Una combinación sin celdas juzgadas falla.

   node scripts/test_551_sigmaf.js */

var H = require('./harness_auditoria_estrellas.js');
var S = require('./spike_551_medidas.js');

var UMBRAL_PX = 3;

var fallos = 0;
function ok(c, m) { if (c) console.log('  ok   ' + m); else { fallos++; console.error('  FALLA ' + m); } }
function t(x, n) { return x.toFixed(n == null ? 3 : n); }


S.EQUIPOS.forEach(function (e) { S.GS.forEach(function (g) {
  var k = e.D + '/' + g;
  var filas = S.aumentos(e.D).map(function (M) {
    var m = H.medir({ D: e.D, f: e.f, fe: e.f / M, g: g, pantalla: false });
    return { M: M, Rtot: m.plan.Rtot, sumaF: m.lineal.sumaF };
  });
  var j = S.juzgarSigmaF(filas, UMBRAL_PX);
  console.log('\n' + e.D + ' mm, g ' + g + ' (M₀ = ' + (j.M0 == null ? '—' : Math.round(j.M0) + '×') + '):');
  filas.forEach(function (f) {
    var linea = '  ' + Math.round(f.M) + '×  Rtot ' + t(f.Rtot, 2) + ' px  ΣF ' + t(f.sumaF, 1) + '  ';
    if (f.q == null) { console.log(linea + 'no se juzga (Rtot < ' + UMBRAL_PX + ' px)'); return; }
    console.log(linea + 'ΣF/ΣF₀ ' + t(f.q));
    if (f.q < 0.90 || f.q > 1.10) ok(false, 'L551-1 ' + k + ' a ' + Math.round(f.M) + '×: ΣF/ΣF₀ = ' + t(f.q));
  });
  ok(j.M0 != null && j.lo >= 0.90 && j.hi <= 1.10,
    'L551-1 ' + k + ': ΣF/ΣF₀ entre ' + t(j.lo) + ' y ' + t(j.hi));
}); });

console.log(fallos ? '\n✗ ' + fallos + ' fallo(s).' : '\n✓ Todo correcto.');
process.exit(fallos ? 1 : 0);
