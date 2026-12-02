#!/usr/bin/env node
'use strict';
/* El lienzo software (lib_lienzo_software.js) frente al canvas de Chrome (#544, criterio 4).

   Lanza scripts/comparar_lienzo_chrome.html en Chrome headless, que pinta una estrella con
   capaEstrellas + pintarFot de producción, y repite lo mismo en Node con el lienzo
   software. Compara, en una ventana de 20×20 px alrededor de la estrella:
     · marco LINEAL: v de la capa, ΣV, ΣF/Fref y pico v;
     · marco PANTALLA: DN tras pintarFot (con adaptacionLocal), menos el fondo.
   No es un test de la batería: necesita Chrome instalado.

   node scripts/comparar_lienzo_chrome.js [--fe 40] [--g 10] [--dy 0.5] [--ventana 40] [--chrome /ruta/al/binario]
     --dy  desplaza la estrella dy px al norte: fase subpíxel (#546)
     --ventana  semiancho de la ventana en px (10 por defecto); con aureola crecida (#666), 40 */
var path = require('path'), execFileSync = require('child_process').execFileSync;
var L = require('./lib_lienzo_software.js');
L.instalar();
require('../resources/js/bitacora-gaia-color.js');
require('../resources/js/bitacora-gaia-render.js');
var R = global.window.BitacoraGaiaRender;

function argumento(nombre, defecto) {
  var i = process.argv.indexOf('--' + nombre);
  return i > 0 ? process.argv[i + 1] : defecto;
}
var fe = +argumento('fe', 40), g = +argumento('g', 10), dy = +argumento('dy', 0), ventana = +argumento('ventana', 10);
var CHROME = argumento('chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');

// 1. Chrome.
var url = 'file://' + path.join(__dirname, 'comparar_lienzo_chrome.html') + '?fe=' + fe + '&g=' + g + '&dy=' + dy + '&v=' + ventana;
var dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files',
  '--virtual-time-budget=10000', '--dump-dom', url], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 });
var m = /<pre id="out">(\{[\s\S]*?\})<\/pre>/.exec(dom);
if (!m) throw new Error('Chrome no devolvió la medida (¿error de JS en la página?)');
var C = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));

// 2. Node, mismos objetos que la página (y que medir() del arnés).
var D = 200, f = 1200, SIZE = 720, M = f / fe, d = D / M, arcmin = 68 * 60 / M;
var cielo = { pupilaSalida: d, pupilaOjo: 7, sqm: 21, transmision: 0.8, aumentos: M, perceptual: true };
var mlim = R.magLimite({ apertura: D, aumentos: M, transmision: 0.8, sqm: 21, pupilaOjo: 7 });
var opEst = { ra: 100, dec: 20, arcmin: arcmin, mlim: mlim, afov: 68, apertura: D,
              conGlow: true, carbono: false, carbonoMag: null, arana: false };
var fila = [100, 20 + dy * arcmin / 60 / SIZE, g, null];
var capa = R.capaEstrellas([fila], opEst, SIZE);
var lienzo = L.crearLienzo(SIZE, SIZE), ctx = lienzo.getContext('2d');
R.pintarFot(new Float32Array(SIZE * SIZE), ctx, cielo, capa, 0);
var px = ctx.getImageData(0, 0, SIZE, SIZE).data;
var cf = R.ctxFotometrico(cielo);

// 3. Comparación en la ventana de la página.
function media3(a) { return (a[0] + a[1] + a[2]) / 3; }
var fondoC = media3(C.esquina), fondoN = (px[4 * (SIZE + 1)] + px[4 * (SIZE + 1) + 1] + px[4 * (SIZE + 1) + 2]) / 3;
var s = { VC: 0, VN: 0, FC: 0, FN: 0, picoC: 0, picoN: 0, DNC: 0, DNN: 0, dnPicoC: 0, dnPicoN: 0, difV: 0, difDN: 0, nV: 0 };
var mapaV = [], mapaDN = [];
for (var k = 0; k < C.n * C.n; k++) {
  var x = C.x0 + k % C.n, y = C.y0 + Math.floor(k / C.n), i = y * SIZE + x;
  var vC = media3(C.capa[k]), vN = (capa[i * 3] + capa[i * 3 + 1] + capa[i * 3 + 2]) / 3;
  var eC = media3(C.dn[k]) - fondoC, eN = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 3 - fondoN;
  s.VC += vC; s.VN += vN;
  s.FC += R.flujoDeValor(vC, cf.Fref, cf.rango) / cf.Fref; s.FN += R.flujoDeValor(vN, cf.Fref, cf.rango) / cf.Fref;
  s.picoC = Math.max(s.picoC, vC); s.picoN = Math.max(s.picoN, vN);
  s.DNC += eC; s.DNN += eN; s.dnPicoC = Math.max(s.dnPicoC, eC); s.dnPicoN = Math.max(s.dnPicoN, eN);
  if (vC || vN) { s.nV++; s.difV = Math.max(s.difV, Math.abs(vC - vN)); }
  s.difDN = Math.max(s.difDN, Math.abs(eC - eN));
  if (Math.abs(x + 0.5 - C.plan.x) < 4 && Math.abs(y + 0.5 - C.plan.y) < 4) {
    (mapaV[y] || (mapaV[y] = [])).push(vC + '/' + vN);
    (mapaDN[y] || (mapaDN[y] = [])).push(eC.toFixed(0) + '/' + eN.toFixed(0));
  }
}
function pct(a, b) { return (b ? (100 * (b / a - 1)).toFixed(1) : '—') + ' %'; }
function fila5(cols) { return '| ' + cols.join(' | ') + ' |'; }
console.log(C.navegador.replace(/^.*(HeadlessChrome\/\S+).*$/, '$1') + ' frente a lib_lienzo_software.js; g ' + g + ', D 200 mm, f_e ' + fe
  + ' mm, dy ' + dy + ' px; ventana ' + C.n + '×' + C.n + ' px desde (' + C.x0 + ', ' + C.y0 + ')\n');
console.log(fila5(['marco', 'magnitud', 'Chrome', 'lienzo software', 'software − Chrome']));
console.log(fila5(['---', '---', '---', '---', '---']));
console.log(fila5(['lineal', 'ΣV', s.VC.toFixed(0), s.VN.toFixed(0), pct(s.VC, s.VN)]));
console.log(fila5(['lineal', 'ΣF/Fref', s.FC.toFixed(1), s.FN.toFixed(1), pct(s.FC, s.FN)]));
console.log(fila5(['lineal', 'pico v', s.picoC.toFixed(0), s.picoN.toFixed(0), pct(s.picoC, s.picoN)]));
console.log(fila5(['lineal', 'máx |Δv| por píxel (' + s.nV + ' px con señal)', '', '', s.difV.toFixed(0) + ' v']));
console.log(fila5(['pantalla', 'fondo (DN)', fondoC.toFixed(0), fondoN.toFixed(0), '']));
console.log(fila5(['pantalla', 'Σ(DN − fondo) en la ventana', s.DNC.toFixed(0), s.DNN.toFixed(0), pct(s.DNC, s.DNN)]));
console.log(fila5(['pantalla', 'pico − fondo', s.dnPicoC.toFixed(0), s.dnPicoN.toFixed(0), pct(s.dnPicoC, s.dnPicoN)]));
console.log(fila5(['pantalla', 'máx |ΔDN| por píxel', '', '', s.difDN.toFixed(0) + ' DN']));
console.log('\nv de la capa alrededor del centro (Chrome/software):');
Object.keys(mapaV).forEach(function (y) { console.log('  y ' + y + ': ' + mapaV[y].join('  ')); });
console.log('\nDN − fondo alrededor del centro (Chrome/software):');
Object.keys(mapaDN).forEach(function (y) { console.log('  y ' + y + ': ' + mapaDN[y].join('  ')); });
