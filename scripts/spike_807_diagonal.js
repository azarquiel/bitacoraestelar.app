#!/usr/bin/env node
'use strict';
/* #807, ADR 0043 (enmienda #807): lo que ya se había visto antes de escribir el
   prerregistro. FWHM lineal/física de las dos celdas rojas de L551-2 en tres
   fases diagonales, para el rasterizado (rama), el lienzo de main y el árbitro.
   node scripts/spike_807_diagonal.js > simulador_ocular/docs/validacion/fase_807_diagonal.txt */

var H = require('./harness_auditoria_estrellas.js');
var CFG = global.window.BitacoraGaiaRender.config;

var MODOS = {
  rama: {},
  main: { rasterArea: false },
  'árbitro': { rasterArea: false, recorte: false, lienzo: { degradado: 'area', submuestras: 16, redondeo: false } }
};
var D = [0, 0.25, 0.5];

console.log('FWHM lineal/física, g 10, fase en diagonal δ = dx = dy (px)\n');
console.log('| celda | pintado | δ 0 | δ 0,25 | δ 0,5 | media | máx − mín |\n|---|---|---|---|---|---|---|');
[[70, 700, 684], [200, 1200, 910]].forEach(function (c) {
  var airy = 1.03 * 550e-9 / (c[0] / 1000) * 206264.8;
  var fisAs = Math.sqrt(airy * airy + CFG.seeingArcsec * CFG.seeingArcsec);
  Object.keys(MODOS).forEach(function (k) {
    var q = D.map(function (d) {
      var m = H.medir(Object.assign({ D: c[0], f: c[1], fe: c[1] / c[2], g: 10, pantalla: false, dx: d, dy: d }, MODOS[k]));
      return m.lineal.fwhmPx / (fisAs * H.REF.size / (m.arcmin * 60));
    });
    var media = q.reduce(function (a, b) { return a + b; }, 0) / q.length;
    console.log('| ' + c[0] + '/10 a ' + c[2] + '× | ' + k + ' | ' + q.map(function (x) { return x.toFixed(3); }).join(' | ') +
      ' | ' + media.toFixed(3) + ' | ' + (Math.max.apply(null, q) - Math.min.apply(null, q)).toFixed(3) + ' |');
  });
});
