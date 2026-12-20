#!/usr/bin/env node
'use strict';
/* #551, listones L551-2 y L551-3 del ADR 0043 (enmienda tras #547), marco
   LINEAL, con el arnés de #544 sobre el render de producción.

   L551-2  FWHM lineal / física ∈ [0,84; 1,16], media sobre la rejilla de fase 4×4
           (H.REJILLA4), en las 10 celdas congeladas (ADR 0043, Enmienda #807 (4)).
   L551-3  −0,02 ≤ Δln FWHM ≤ Δln M + 0,02 entre pasos (70 mm g 6 y 10; 200 mm g 10).

   Rejilla: D 70 y 200 mm, g 6 y 10, desde d = 1 mm hasta 1000× con razón ≤ 1,1
   (scripts/spike_551_medidas.js). L551-1 va en test_551_sigmaf.js y L551-4
   (pantalla) en test_551_no_desaparece.js.

   node scripts/test_551_reparto.js */

var H = require('./harness_auditoria_estrellas.js');
var S = require('./spike_551_medidas.js');
var R = global.window.BitacoraGaiaRender, CFG = R.config;

var fallos = 0;
function ok(c, m) { if (c) console.log('  ok   ' + m); else { fallos++; console.error('  FALLA ' + m); } }
function t(x, n) { return x.toFixed(n == null ? 3 : n); }

// Celdas congeladas de L551-2 (ADR 0043, enmienda): M redondeado.
var CELDAS_L2 = { '70/6': [752, 827, 909, 1000], '70/10': [684, 827, 909, 1000], '200/10': [910, 1000] };  // #751: la regla del ADR 0043, reaplicada con 30/6,8
// L551-3 deja fuera 200 mm g 6 (salto del estimador, ADR 0043).
var L3 = { '70/6': true, '70/10': true, '200/10': true };

S.EQUIPOS.forEach(function (e) { S.GS.forEach(function (g) {
  var k = e.D + '/' + g, prev = null, pasosMal = [];
  if (!CELDAS_L2[k] && !L3[k]) return;
  console.log('\n' + e.D + ' mm, g ' + g + ':');
  S.aumentos(e.D).forEach(function (M) {
    var m = H.medir({ D: e.D, f: e.f, fe: e.f / M, g: g, pantalla: false });
    var Mr = Math.round(M);
    if ((CELDAS_L2[k] || []).indexOf(Mr) >= 0) {
      var airy = 1.03 * 550e-9 / (e.D / 1000) * 206264.8;
      var fis = Math.sqrt(airy * airy + CFG.seeingArcsec * CFG.seeingArcsec) * H.REF.size / (m.arcmin * 60);
      var fw = H.fwhmFases({ D: e.D, f: e.f, fe: e.f / M, g: g }, H.REJILLA4);
      var r2 = fw.reduce(function (a, b) { return a + b; }, 0) / fw.length / fis;
      ok(r2 >= 0.84 && r2 <= 1.16, 'L551-2 ' + k + ' a ' + Mr + '×: FWHM lineal/física (media de fase) = ' + t(r2, 4));
    }
    if (prev && L3[k]) {
      var dl = Math.log(m.lineal.fwhmPx / prev.fw), dM = Math.log(M / prev.M);
      if (dl < -0.02 || dl > dM + 0.02) pasosMal.push(Mr + '× (Δln ' + t(dl, 4) + ', Δln M ' + t(dM, 4) + ')');
    }
    prev = { fw: m.lineal.fwhmPx, M: M };
  });
  if (L3[k]) ok(!pasosMal.length, 'L551-3 ' + k + ': ningún paso encoge ni crece más que M' + (pasosMal.length ? ': ' + pasosMal.join(', ') : ''));
}); });

console.log(fallos ? '\n✗ ' + fallos + ' fallo(s).' : '\n✓ Todo correcto.');
process.exit(fallos ? 1 : 0);
