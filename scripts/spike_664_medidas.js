#!/usr/bin/env node
'use strict';
/* #664, ADR 0061: cifras del ADR que no salen de `posicion` ni del guardián.
     1. L551-2: FWHM lineal (px) del rasterizado, del árbitro (lienzo con el
        degradado promediado 16×16, sin redondeo ni tope) y del lienzo de main.
     2. L551-2, 70/10: FWHM lineal/física por aumento, rasterizado y lienzo.
     3. g 12,5 a f_e 55: Σ de pantalla con la fase, con y sin el redondeo a 8 bits del lienzo.
     4. Estrellas con araña, g 6, por el lienzo, como iban en #664 (desde #808 no pasan por él).
   node scripts/spike_664_medidas.js > simulador_ocular/docs/validacion/spike_664.txt */

var H = require('./harness_auditoria_estrellas.js');
var L = require('./lib_lienzo_software.js');
var CFG = global.window.BitacoraGaiaRender.config;

var ARBITRO = { rasterArea: false, recorte: false, lienzo: { degradado: 'area', submuestras: 16, redondeo: false } };
console.log('1. FWHM lineal (px), g 10\n\n| celda | rasterizado | árbitro | lienzo (main) |\n|---|---|---|---|');
[[70, 700, 684], [200, 1200, 910]].forEach(function (c) {
  var op = { D: c[0], f: c[1], fe: c[1] / c[2], g: 10, pantalla: false };
  var fw = function (x) { return H.medir(Object.assign({}, op, x)).lineal.fwhmPx.toFixed(3); };
  console.log('| ' + c[0] + '/10 a ' + c[2] + '× | ' + fw({}) + ' | ' + fw(ARBITRO) + ' | ' + fw({ rasterArea: false }) + ' |');
});

console.log('\n2. 70/10: FWHM lineal/física por aumento\n\n| M | rasterizado | lienzo (main) |\n|---|---|---|');
[684, 827, 909, 1000].forEach(function (M) {
  var airy = 1.03 * 550e-9 / 0.07 * 206264.8, fis = Math.sqrt(airy * airy + CFG.seeingArcsec * CFG.seeingArcsec);
  var q = function (x) { var m = H.medir(Object.assign({ D: 70, f: 700, fe: 700 / M, g: 10, pantalla: false }, x)); return (m.lineal.fwhmPx / (fis * H.REF.size / (m.arcmin * 60))).toFixed(3); };
  console.log('| ' + M + ' | ' + q({}) + ' | ' + q({ rasterArea: false }) + ' |');
});

console.log('\n3. g 12,5 a f_e 55: máx |ΔΣ pantalla| con la fase\n');
console.log('8 bits: ' + H.fase({ g: 12.5, fe: 55 }).P.toFixed(2) + ' %');
var antes = Object.assign({}, L.opciones);
L.opciones.redondeo = false;   // la pantalla también usa el lienzo de software
try { console.log('sin redondeo del lienzo: ' + H.fase({ g: 12.5, fe: 55 }).P.toFixed(2) + ' %'); }
finally { Object.assign(L.opciones, antes); }

console.log('\n4. Araña (fuera de alcance, #808), g 6: máx |ΔΣF| y |ΔΣ pantalla| con la fase\n');
[55, 12].forEach(function (fe) { var r = H.fase({ g: 6, fe: fe, arana: true, rasterArea: false }); console.log('f_e ' + fe + ': ΣF ' + r.F.toFixed(1) + ' %, pantalla ' + r.P.toFixed(1) + ' %'); });
