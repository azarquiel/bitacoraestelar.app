#!/usr/bin/env node
'use strict';
/* #807, ADR 0043 § Enmienda #807: corrida del prerregistro.
   L551-2 con la FWHM lineal/física promediada sobre la rejilla 4×4 de fases,
   en las 10 celdas congeladas, para la rama, main y el árbitro. Robustez
   (mediana de 16, media de las 10 fases de #664), dispersión y caso malo de fase.
   node scripts/spike_807_fases.js > simulador_ocular/docs/validacion/fases_807.txt */

var H = require('./harness_auditoria_estrellas.js');
var CFG = global.window.BitacoraGaiaRender.config;

var CELDAS = [[70, 700, 6, 752], [70, 700, 6, 827], [70, 700, 6, 909], [70, 700, 6, 1000],
  [70, 700, 10, 684], [70, 700, 10, 827], [70, 700, 10, 909], [70, 700, 10, 1000],
  [200, 1200, 10, 910], [200, 1200, 10, 1000]];
var MODOS = {
  rama: {},
  main: { rasterArea: false },
  'árbitro': { rasterArea: false, recorte: false, lienzo: { degradado: 'area', submuestras: 16, redondeo: false } }
};
var FASES10 = [[0, 0]].concat(H.DESPLAZAMIENTOS);
var DIAG = [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]];   // caso malo de fase: ×1,10 solo aquí
var BANDA = [0.85, 1.15];

function media(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
function mediana(a) { var b = a.slice().sort(function (x, y) { return x - y; }), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; }
function pasa(x) { return x >= BANDA[0] && x <= BANDA[1]; }
function t(x) { return x.toFixed(3); }
function cociente(c, modo, fases) {
  var op = Object.assign({ D: c[0], f: c[1], fe: c[1] / c[3], g: c[2] }, MODOS[modo]);
  var arcmin = H.medir(Object.assign({}, op, { pantalla: false })).arcmin;
  var airy = 1.03 * 550e-9 / (c[0] / 1000) * 206264.8;
  var fis = Math.sqrt(airy * airy + CFG.seeingArcsec * CFG.seeingArcsec) * H.REF.size / (arcmin * 60);
  return H.fwhmFases(op, fases).map(function (fw) { return fw / fis; });
}

var rojos = { rama: 0, main: 0, 'árbitro': 0 }, robusto = true, malo = [], hip = [], rMax = 0;
console.log('L551-2: FWHM lineal/física, rejilla 4×4 (16 fases); banda [0,85; 1,15]\n');
console.log('| celda | pintado | δ 0 | media 16 | mediana 16 | media 10 (#664) | máx − mín 16 | ¿pasa? |\n|---|---|---|---|---|---|---|---|');
CELDAS.forEach(function (c) {
  var disp = {};
  Object.keys(MODOS).forEach(function (k) {
    var q = cociente(c, k, H.REJILLA4);
    var q10 = cociente(c, k, FASES10);
    var m16 = media(q), md = mediana(q), m10 = media(q10);
    disp[k] = Math.max.apply(null, q) - Math.min.apply(null, q);
    rMax = Math.max(rMax, disp[k] / m16);
    if (!pasa(m16)) rojos[k]++;
    if (k === 'rama') {
      if (pasa(m16) !== pasa(md) || pasa(m16) !== pasa(m10)) robusto = false;
      var qm = q.map(function (x, i) { var d = H.REJILLA4[i]; return DIAG.some(function (g) { return g[0] === d[0] && g[1] === d[1]; }) ? x * 1.10 : x; });
      malo.push(c[0] + '/' + c[2] + ' a ' + c[3] + '×: ' + t(media(qm)) + (pasa(media(qm)) ? ' pasa' : ' RECHAZADO'));
    }
    console.log('| ' + c[0] + '/' + c[2] + ' a ' + c[3] + '× | ' + k + ' | ' + t(q[0]) + ' | ' + t(m16) + ' | ' + t(md) + ' | ' + t(m10) + ' | ' + t(disp[k]) + ' | ' + (pasa(m16) ? 'sí' : 'NO') + ' |');
  });
  hip.push(c[0] + '/' + c[2] + ' a ' + c[3] + '×: rama ' + t(disp.rama) + ', árbitro ' + t(disp['árbitro']) + ', |Δ| ' + t(Math.abs(disp.rama - disp['árbitro'])));
});
console.log('\nCeldas fuera de banda (media 16): rama ' + rojos.rama + ', main ' + rojos.main + ', árbitro ' + rojos['árbitro'] + ' de 10');
console.log('Robustez (rama: mismo veredicto con media 16, mediana 16 y media 10): ' + (robusto ? 'sí' : 'NO'));
console.log('\nCaso malo de fase (rama, ×1,10 en las 3 diagonales no nulas), media 16:\n' + malo.join('\n'));
console.log('\nCasos malos 1 y 2: r máx = ' + (100 * rMax).toFixed(1) + ' %; 0,832 × (1 + r) = ' + t(0.832 * (1 + rMax)) + (0.832 * (1 + rMax) < 0.85 ? ' < 0,85: siguen rechazados' : ' ≥ 0,85: sin potencia demostrada con la media'));
console.log('\nEstimador frente a sprite: dispersión 16 (máx − mín)\n' + hip.join('\n'));
