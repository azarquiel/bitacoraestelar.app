#!/usr/bin/env node
'use strict';
/* #807, ADR 0043 § Enmienda #807 (3): corrida del prerregistro. L551-2 con la
   FWHM física que incluye el píxel, FWHM_ref = √(FWHM_fís² + 8 ln 2 / 12), y la
   media de la FWHM lineal sobre la rejilla 4×4 de fases. Producción sin tocar.
   node scripts/spike_807_pixel.js > simulador_ocular/docs/validacion/pixel_807.txt */

var H = require('./harness_auditoria_estrellas.js');
var CFG = global.window.BitacoraGaiaRender.config;

var CELDAS = [[70, 700, 6, 752], [70, 700, 6, 827], [70, 700, 6, 909], [70, 700, 6, 1000],
  [70, 700, 10, 684], [70, 700, 10, 827], [70, 700, 10, 909], [70, 700, 10, 1000],
  [200, 1200, 10, 910], [200, 1200, 10, 1000]];
var ARBITRO = { rasterArea: false, recorte: false, lienzo: { degradado: 'area', submuestras: 16, redondeo: false } };
var MAIN = { rasterArea: false };
var CENTRO = { rasterArea: false, recorte: false, lienzo: { degradado: 'centro', submuestras: 16, redondeo: false } };
var AREA = { rasterArea: true, recorte: false };
var C2 = 8 * Math.LN2 / 12, BANDA = [0.85, 1.15];
var FASES10 = [[0, 0]].concat(H.DESPLAZAMIENTOS), DIAG = [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]];
var PRED = { '70/10 684': 1.1407, '200/10 910': 1.1292 }, TOL = 0.002;

function media(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
function mediana(a) { var b = a.slice().sort(function (x, y) { return x - y; }), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; }
function pasa(x) { return x >= BANDA[0] && x <= BANDA[1]; }
function t(x) { return x.toFixed(4); }
// FWHM lineal / FWHM_ref en cada fase.
function cocientes(c, modo, fases) {
  var op = Object.assign({ D: c[0], f: c[1], fe: c[1] / c[3], g: c[2] }, modo);
  var arcmin = H.medir(Object.assign({}, op, { pantalla: false })).arcmin;
  var airy = 1.03 * 550e-9 / (c[0] / 1000) * 206264.8;
  var fis = Math.sqrt(airy * airy + CFG.seeingArcsec * CFG.seeingArcsec) * H.REF.size / (arcmin * 60);
  var ref = Math.sqrt(fis * fis + C2);
  return H.fwhmFases(op, fases).map(function (fw) { return fw / ref; });
}

var verde = true, robusto = true, enTol = true, malo = 0, delta0 = null;
console.log('L551-2 con FWHM_ref = √(FWHM_fís² + ' + C2.toFixed(4) + ' px²); banda [0,85; 1,15]\n');
console.log('| celda | rama media 16 | mediana 16 | media 10 | δ = 0 | caso malo de fase | árbitro | main | ¿pasa? |\n|---|---|---|---|---|---|---|---|---|');
CELDAS.forEach(function (c) {
  var k = c[0] + '/' + c[2] + ' ' + c[3];
  var q = cocientes(c, {}, H.REJILLA4), m = media(q), md = mediana(q), m10 = media(cocientes(c, {}, FASES10));
  var d0 = cocientes(c, {}, [[0, 0]])[0];
  var qm = media(q.map(function (x, j) { var d = H.REJILLA4[j]; return DIAG.some(function (g) { return g[0] === d[0] && g[1] === d[1]; }) ? x * 1.10 : x; }));
  var a = media(cocientes(c, ARBITRO, H.REJILLA4)), mn = media(cocientes(c, MAIN, H.REJILLA4));
  if (!pasa(m)) verde = false;
  if (pasa(m) !== pasa(md) || pasa(m) !== pasa(m10)) robusto = false;
  if (!pasa(qm)) malo++;
  if (PRED[k] != null && Math.abs(m - PRED[k]) > TOL) enTol = false;
  if (k === '200/10 910') delta0 = d0;
  console.log('| ' + k + '× | ' + [m, md, m10, d0, qm, a, mn].map(t).join(' | ') + ' | ' + (pasa(m) ? 'sí' : 'NO') + ' |');
});
console.log('\n1. L551-2 (media 16, 10 celdas): ' + (verde ? 'verde' : 'ROJO'));
console.log('2. Robustez (mediana 16, media 10): ' + (robusto ? 'mismo veredicto' : 'CAMBIA'));
console.log('3. Cifra predicha (1,1407 y 1,1292 ± 0,002): ' + (enTol ? 'dentro' : 'FUERA'));
console.log('4. Caso malo de fase: ' + malo + ' de 10 rechazadas (predicho: 1 segura, la segunda indeterminada, 1,150 ± 0,001)' + (malo >= 1 ? '' : ' — SIN POTENCIA'));
var fisica = true;
console.log('\n7. Física del término: FWHM_área² − FWHM_centro² (media 16) predicha 0,433 px² (0,9375 · c²), banda [0,303; 0,563]; nula ≈ 0 ± 0,03\n');
console.log('| celda | FWHM área | FWHM centro | diferencia de cuadrados | ¿en [0,303; 0,563]? |\n|---|---|---|---|---|');
CELDAS.forEach(function (c) {
  var op = { D: c[0], f: c[1], fe: c[1] / c[3], g: c[2] };
  var fa = media(H.fwhmFases(Object.assign({}, op, AREA), H.REJILLA4)), fc = media(H.fwhmFases(Object.assign({}, op, CENTRO), H.REJILLA4));
  var d = fa * fa - fc * fc, P = 0.9375 * C2, en = d >= 0.7 * P && d <= 1.3 * P;
  if (!en) fisica = false;
  var lect = d < 0.1 ? ' (racionalización)' : en ? '' : ' (caja, magnitud no gaussiana)';
  console.log('| ' + c[0] + '/' + c[2] + ' ' + c[3] + '× | ' + t(fa) + ' | ' + t(fc) + ' | ' + t(d) + ' | ' + (en ? 'sí' : 'NO' + lect) + ' |');
});
console.log('\n7. Física del término: ' + (fisica ? 'dentro en las 10' : 'FUERA'));
console.log('5. Caso malo δ = 0, 200/10 910× (predicho 1,158, rojo): ' + t(delta0) + (pasa(delta0) ? ' — PASA' : ' — rojo'));
var acepta = verde && robusto && enTol && malo >= 1 && !pasa(delta0) && fisica;
console.log('\nVeredicto (condiciones 1-5 y 7; la 6 va con el commit del test): ' + (acepta ? 'se acepta' : 'NO se acepta'));
process.exitCode = acepta ? 0 : 1;
