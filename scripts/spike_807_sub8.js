#!/usr/bin/env node
'use strict';
/* #807, ADR 0043 § Enmienda #807 (2): corrida del prerregistro.
   L551-2 (media de la FWHM lineal/física sobre la rejilla 4×4 de fases) con
   rasterizarEstrella a 8×8 submuestras, con 4×4 de control y el árbitro para el
   signo; después el coste de capaEstrellas con 4, 8 y 16 frente a main.
   node scripts/spike_807_sub8.js --raiz <git archive de c84a521> > simulador_ocular/docs/validacion/sub8_807.txt
   Congelado: desde #810 subRaster cuenta submuestras por lado de una huella de 2×2 px, no de un píxel. Para
   repetirlo, sobre un `git archive 68934ef`. */

var cp = require('child_process'), path = require('path');
var H = require('./harness_auditoria_estrellas.js');
var CFG = global.window.BitacoraGaiaRender.config;
var i = process.argv.indexOf('--raiz'), raiz = i > 0 ? process.argv[i + 1] : null;

var CELDAS = [[70, 700, 6, 752], [70, 700, 6, 827], [70, 700, 6, 909], [70, 700, 6, 1000],
  [70, 700, 10, 684], [70, 700, 10, 827], [70, 700, 10, 909], [70, 700, 10, 1000],
  [200, 1200, 10, 910], [200, 1200, 10, 1000]];
var ARBITRO = { rasterArea: false, recorte: false, lienzo: { degradado: 'area', submuestras: 16, redondeo: false } };
var FASES10 = [[0, 0]].concat(H.DESPLAZAMIENTOS), BANDA = [0.85, 1.15];

function media(a) { return a.reduce(function (s, x) { return s + x; }, 0) / a.length; }
function mediana(a) { var b = a.slice().sort(function (x, y) { return x - y; }), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; }
function pasa(x) { return x >= BANDA[0] && x <= BANDA[1]; }
function t(x, d) { return x.toFixed(d || 4); }
function cocientes(c, modo, sub, fases) {
  CFG.subRaster = sub;
  var op = Object.assign({ D: c[0], f: c[1], fe: c[1] / c[3], g: c[2] }, modo);
  var arcmin = H.medir(Object.assign({}, op, { pantalla: false })).arcmin;
  var airy = 1.03 * 550e-9 / (c[0] / 1000) * 206264.8;
  var fis = Math.sqrt(airy * airy + CFG.seeingArcsec * CFG.seeingArcsec) * H.REF.size / (arcmin * 60);
  return H.fwhmFases(op, fases).map(function (fw) { return fw / fis; });
}

var verde8 = true, robusto = true, rojo4 = false, signo = [], malo = 0, cond5 = true;
var DIAG = [[0.25, 0.25], [0.5, 0.5], [0.75, 0.75]];
console.log('1. L551-2: FWHM lineal/física, media de la rejilla 4×4; banda [0,85; 1,15]\n');
console.log('| celda | árbitro | rama 16×16 | 4×4 | 8×8 | 8×8 mediana 16 | 8×8 media 10 | ¿pasa 8×8? |\n|---|---|---|---|---|---|---|---|');
CELDAS.forEach(function (c) {
  var a = media(cocientes(c, ARBITRO, 4, H.REJILLA4));
  var m16 = media(cocientes(c, {}, 16, H.REJILLA4));
  var m4 = media(cocientes(c, {}, 4, H.REJILLA4));
  var q8 = cocientes(c, {}, 8, H.REJILLA4), m8 = media(q8), md8 = mediana(q8), m10 = media(cocientes(c, {}, 8, FASES10));
  if (!pasa(m8)) verde8 = false;
  if (pasa(m8) !== pasa(md8) || pasa(m8) !== pasa(m10)) robusto = false;
  if (!pasa(m4)) rojo4 = true;
  var roja = (c[2] === 10 && c[3] === 684) || (c[3] === 910);
  if (roja && !(m4 - m8 > 0.0005)) cond5 = false;
  var qm = q8.map(function (x, j) { var d = H.REJILLA4[j]; return DIAG.some(function (g) { return g[0] === d[0] && g[1] === d[1]; }) ? x * 1.10 : x; });
  if (!pasa(media(qm))) malo++;
  signo.push(c[0] + '/' + c[2] + ' a ' + c[3] + '×: 8×8 − 4×4 = ' + t(m8 - m4) + (m4 - m8 > 0.0005 ? ' (baja)' : ' (NO BAJA)') + '; 8×8 − rama16 = ' + t(m8 - m16) + '; rama16 − árbitro = ' + t(m16 - a) + (roja ? '  [roja]' : ''));
  console.log('| ' + c[0] + '/' + c[2] + ' a ' + c[3] + '× | ' + [a, m16, m4, m8, md8, m10].map(function (x) { return t(x); }).join(' | ') + ' | ' + (pasa(m8) ? 'sí' : 'NO') + ' |');
});
CFG.subRaster = 4;
console.log('\nL551-2 con 8×8 (media 16, 10 celdas): ' + (verde8 ? 'verde' : 'ROJO'));
console.log('Robustez (mediana 16, media 10): ' + (robusto ? 'mismo veredicto' : 'CAMBIA'));
console.log('Caso malo (4×4) rechazado: ' + (rojo4 ? 'sí' : 'NO'));
console.log('Condición 5 (las dos rojas bajan > 0,0005): ' + (cond5 ? 'sí' : 'NO'));
console.log('Condición 6 (caso malo de fase ×1,10 en diagonales, 8×8): ' + malo + ' de 10 rechazadas' + (malo >= 1 ? '' : ' — SIN POTENCIA'));
console.log('\nSigno (predicho: baja en las 10, entre 4×4 y rama16):\n' + signo.join('\n'));

if (!raiz) { console.log('\n2. Coste: falta --raiz'); process.exit(0); }
console.log('\n2. Coste: node scripts/medir_coste_capa_estrellas.js --n 10, mediana (ms); listón ≤ 1,10 × main\n');
function coste(args) {
  var out = cp.execFileSync(process.execPath, [path.join(__dirname, 'medir_coste_capa_estrellas.js'), '--n', '10'].concat(args), { encoding: 'utf8' });
  return out.split('\n').filter(function (l) { return /^\| (M45|M13)/.test(l); }).map(function (l) { return +l.split('|')[4]; });
}
var base = coste(['--raiz', raiz]), filas = { 'main': base };
[4, 8, 16].forEach(function (s) { filas[s + '×' + s] = coste(['--sub', String(s)]); });
var ESC = ['M45 200 mm 30×', 'M45 406 mm 52×', 'M13 406 mm 52×'];
console.log('| pintado | ' + ESC.join(' | ') + ' | ¿≤ 1,10 × main? |\n|---|---|---|---|---|');
console.log('(entre paréntesis: × main / × rama 4×4, informativo)');
Object.keys(filas).forEach(function (k) {
  var ok = filas[k].every(function (x, j) { return x <= 1.10 * base[j]; });
  console.log('| ' + k + ' | ' + filas[k].map(function (x, j) { return t(x, 1) + ' (' + t(x / base[j], 2) + '× / ' + t(x / filas['4×4'][j], 2) + '×)'; }).join(' | ') + ' | ' + (ok ? 'sí' : 'NO') + ' |');
});
