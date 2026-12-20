#!/usr/bin/env node
'use strict';
/* #807: qué separa rasterizarEstrella (rama) del árbitro (lienzo con degradado
   'area', 16×16, sin redondeo ni recorte) en L551-2, una vez visto que no es el
   submuestreo (sub8_807.txt). Diagnóstico, sin regla nueva: no toca producción.
   Carga bitacora-gaia-render.js con interruptores (global.__V807) y quita las
   diferencias una a una; la última fila tiene que caer sobre el árbitro.
   node scripts/spike_807_diagnostico.js > simulador_ocular/docs/validacion/diagnostico_807.txt
   Congelado: los parches buscan el rasterizarEstrella de 46fcd1e; las mejoras de coste de #664
   (criterio 6) lo cambiaron. Para repetirlo, sobre un `git archive 46fcd1e`. */

var fs = require('fs'), path = require('path'), Module = require('module');
var FICH = path.resolve(__dirname, '../resources/js/bitacora-gaia-render.js');
function parche(s, a, b) { if (s.split(a).length !== 2) throw new Error('parche no único: ' + a.slice(0, 50)); return s.replace(a, b); }
var cargar = Module._extensions['.js'];
Module._extensions['.js'] = function (m, f) {
  if (f !== FICH) return cargar(m, f);
  var s = fs.readFileSync(f, 'utf8');
  s = parche(s, 'v = [0, 0, 0];\n    var R = Math.max(e.Rtot, e.Ra || 0)',
    'v = [0, 0, 0], V = global.__V807 || {}, NTAB = V.ntab || 96;\n    var R = Math.max(e.Rtot, e.Ra || 0)');
  s = parche(s, 'tab[i * 3 + ch] = v[ch] > 0 ? flujoDeValor(v[ch], 1, rango) : 0;',
    'tab[i * 3 + ch] = V.modo ? Math.max(0, v[ch]) : v[ch] > 0 ? flujoDeValor(v[ch], 1, rango) : 0;');
  s = parche(s, 'F[p + ch] += tab[t + ch] + f * (tab[t + 3 + ch] - tab[t + ch]);',
    '{ var it = tab[t + ch] + f * (tab[t + 3 + ch] - tab[t + ch]); F[p + ch] += V.modo === "Fv" ? (it > 0 ? flujoDeValor(it, 1, rango) : 0) : it; }');
  s = parche(s, 'poner(q + ch, valorDeFlujo(F[p + ch] * esc[ch], 1, rango));',
    'poner(q + ch, V.modo === "mv" ? F[p + ch] : valorDeFlujo(F[p + ch] * (V.sinEsc ? 1 : esc[ch]), 1, rango));');
  m._compile(s, f);
};
var H = require('./harness_auditoria_estrellas.js');
var CFG = global.window.BitacoraGaiaRender.config;

var CELDAS = [[70, 700, 6, 752], [70, 700, 6, 827], [70, 700, 6, 909], [70, 700, 6, 1000],
  [70, 700, 10, 684], [70, 700, 10, 827], [70, 700, 10, 909], [70, 700, 10, 1000],
  [200, 1200, 10, 910], [200, 1200, 10, 1000]];
var ARBITRO = { rasterArea: false, recorte: false, lienzo: { degradado: 'area', submuestras: 16, redondeo: false } };
// [nombre, opciones de medir, interruptores, submuestras]; cada fila quita una diferencia más.
var FILAS = [
  ['R0 rama (producción)', {}, {}, 4],
  ['R1 − tope 255', { recorte: false }, {}, 4],
  ['R2 − tabla 96 → 768', { recorte: false }, { ntab: 768 }, 4],
  ['R3 − tabla en flujo (interpola v, F por submuestra)', { recorte: false }, { ntab: 768, modo: 'Fv' }, 4],
  ['R4 − escala a flujoContinuo', { recorte: false }, { ntab: 768, modo: 'Fv', sinEsc: true }, 4],
  ['R5 − media en flujo (media de v por píxel)', { recorte: false }, { ntab: 768, modo: 'mv' }, 4],
  ['R6 = R5 con 16×16', { recorte: false }, { ntab: 768, modo: 'mv' }, 16]
];
function media(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
function cociente(c, op, V, sub) {
  global.__V807 = V; CFG.subRaster = sub;
  try {
    var o = Object.assign({ D: c[0], f: c[1], fe: c[1] / c[3], g: c[2] }, op);
    var arcmin = H.medir(Object.assign({}, o, { pantalla: false })).arcmin;
    var airy = 1.03 * 550e-9 / (c[0] / 1000) * 206264.8;
    var fis = Math.sqrt(airy * airy + CFG.seeingArcsec * CFG.seeingArcsec) * H.REF.size / (arcmin * 60);
    return media(H.fwhmFases(o, H.REJILLA4)) / fis;
  } finally { global.__V807 = null; CFG.subRaster = 4; }
}
console.log('L551-2 (FWHM lineal/física, media de la rejilla 4×4). Celdas: valor del árbitro y, por fila, valor − árbitro.\n');
var cab = CELDAS.map(function (c) { return c[0] + '/' + c[2] + ' ' + c[3] + '×'; });
console.log('| fila | ' + cab.join(' | ') + ' | máx |Δ| |\n|---|' + cab.map(function () { return '---|'; }).join('') + '---|');
var arb = CELDAS.map(function (c) { return cociente(c, ARBITRO, {}, 4); });
console.log('| árbitro | ' + arb.map(function (x) { return x.toFixed(4); }).join(' | ') + ' | — |');
FILAS.forEach(function (fl) {
  var d = CELDAS.map(function (c, j) { return cociente(c, fl[1], fl[2], fl[3]) - arb[j]; });
  var mx = Math.max.apply(null, d.map(Math.abs));
  console.log('| ' + fl[0] + ' | ' + d.map(function (x) { return (x >= 0 ? '+' : '') + x.toFixed(4); }).join(' | ') + ' | ' + mx.toFixed(4) + ' |');
});
