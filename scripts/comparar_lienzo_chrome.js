#!/usr/bin/env node
'use strict';
/* El lienzo software (lib_lienzo_software.js) frente al canvas de Chrome (#544, criterio 4).

   Lanza scripts/comparar_lienzo_chrome.html en Chrome headless, que pinta una estrella o un
   campo con capaEstrellas + pintarFot de producción, y repite lo mismo en Node con el lienzo
   software. Compara, en una ventana alrededor de la estrella o en todo el campo:
     · marco LINEAL: v de la capa, ΣV, ΣF/Fref y pico v;
     · marco PANTALLA: DN tras pintarFot (con adaptacionLocal), menos el fondo.
   No es un test de la batería: necesita Chrome instalado.

   node scripts/comparar_lienzo_chrome.js [--fe 40] [--g 10] [--dy 0.5] [--arana] [--por-lienzo] [--campo m45] [--ventana 40] [--sin-gpu] [--chrome /ruta/al/binario]
     --dy  desplaza la estrella dy px al norte: fase subpíxel (#546)
     --g   por encima de la magnitud límite, la estrella solo tiene glow (#663)
     --arana  espigas de la araña; solo las llevan las de g < 10 (#663)
     --por-lienzo  pasa también por el lienzo el disco y la aureola de las estrellas sin espigas, como
                van los de las que las tienen: mide esa parte sola (#663)
     --campo  m45 (satura) o m13 (denso): un campo de Gaia real en vez de una estrella (#663)
     --ventana  semiancho de la ventana en px (10 por defecto; con --campo, todo el lienzo); con
                aureola crecida (#666), 40; con espigas, lo que midan
     --sin-gpu  arranca Chrome con --disable-gpu. Redondea el glow de otra forma que el Chrome
                normal, y hasta #663 se comparaba siempre así: no vale para juzgar el lienzo

   Desde #664 el disco y la aureola se rasterizan en JS y salen iguales aquí y en Chrome: al lienzo
   solo van el glow, las estrellas con espigas (enteras) y el desenfoque de adaptacionLocal. */
var fs = require('fs'), path = require('path'), execFileSync = require('child_process').execFileSync;
var L = require('./lib_lienzo_software.js');
L.instalar();
require('../resources/js/bitacora-gaia-color.js');
require('../resources/js/bitacora-gaia-render.js');
var R = global.window.BitacoraGaiaRender;

function argumento(nombre, defecto) {
  var i = process.argv.indexOf('--' + nombre);
  return i > 0 ? process.argv[i + 1] : defecto;
}
var CAMPOS = {
  m45: { csv: 'scripts/fixtures/gaia/niebla_m45.csv', ra: 56.75, dec: 24.117 },
  m13: { csv: 'simulador_ocular/docs/validacion/m13_gaia_dr3.csv', ra: 250.4234, dec: 36.4613 }
};
var SIZE = 720, fe = +argumento('fe', 40), g = +argumento('g', 10), dy = +argumento('dy', 0), campo = CAMPOS[argumento('campo')];
if (process.argv.indexOf('--campo') > 0 && !campo) throw new Error('--campo solo conoce ' + Object.keys(CAMPOS).join(' y '));
var ventana = +argumento('ventana', campo ? SIZE / 2 : 10);
var CHROME = argumento('chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'), sinGpu = process.argv.indexOf('--sin-gpu') > 0;

R.config.rasterArea = process.argv.indexOf('--por-lienzo') < 0;

// 1. La escena, montada una sola vez: la página la recibe hecha, así lo que difiera es del lienzo.
var D = 200, f = 1200, M = f / fe, d = D / M, arcmin = 68 * 60 / M;
var cielo = { pupilaSalida: d, pupilaOjo: 7, sqm: 21, transmision: 0.8, aumentos: M, perceptual: true };
var mlim = R.magLimite({ apertura: D, aumentos: M, transmision: 0.8, sqm: 21, pupilaOjo: 7 });
var opEst = { ra: campo ? campo.ra : 100, dec: campo ? campo.dec : 20, arcmin: arcmin, mlim: mlim, afov: 68, apertura: D,
              conGlow: true, carbono: false, carbonoMag: null, arana: process.argv.indexOf('--arana') > 0 };
var filas = campo
  ? fs.readFileSync(path.join(__dirname, '..', campo.csv), 'utf8').trim().split('\n').slice(1).map(function (l) {
      var p = l.split(','); return [+p[0], +p[1], +p[2], p[3] ? +p[3] : null];
    }).filter(function (s) { return R.planEstrellas([s], opEst, SIZE).length; })   // la escena viaja en la URL: solo lo que se pinta
  : [[100, 20 + dy * arcmin / 60 / SIZE, g, null]];
var plan = R.planEstrellas(filas, opEst, SIZE);
var glow = plan.filter(function (e) { return e.aGlow != null; }), espigas = plan.filter(function (e) { return e.L; });
if (!plan.length) throw new Error('No se pinta nada: g ' + g + ' queda por debajo hasta del glow (magnitud límite ' + mlim.toFixed(2) + ')');
if (opEst.arana && !espigas.length) throw new Error('--arana sin ninguna espiga: solo las llevan las estrellas de g < 10');
var centro = campo ? { x: SIZE / 2, y: SIZE / 2 } : plan[0], n = Math.min(SIZE, 2 * ventana);
function inicioVentana(p) { return Math.max(0, Math.min(SIZE - n, Math.floor(p) - ventana)); }
var escena = { SIZE: SIZE, rasterArea: R.config.rasterArea, cielo: cielo, opEst: opEst, filas: filas, x0: inicioVentana(centro.x), y0: inicioVentana(centro.y), n: n };

// 2. Chrome.
var url = 'file://' + path.join(__dirname, 'comparar_lienzo_chrome.html') + '?escena=' + encodeURIComponent(JSON.stringify(escena));
var dom = execFileSync(CHROME, ['--headless=new', '--allow-file-access-from-files',
  '--virtual-time-budget=10000', '--dump-dom'].concat(sinGpu ? ['--disable-gpu'] : [], url), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26 });
var m = /<pre id="out">(\{[\s\S]*?\})<\/pre>/.exec(dom);
if (!m) throw new Error('Chrome no devolvió la medida (¿error de JS en la página?)');
var C = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
if (C.testigo !== (sinGpu ? 2 : 1)) throw new Error('El testigo del redondeo da ' + C.testigo + ' (1 con GPU, 2 sin ella): este Chrome no compone '
  + (sinGpu ? 'como con --disable-gpu' : 'con GPU, que es como pinta el normal; para medirlo igualmente, --sin-gpu'));

// 3. Node, la misma escena con el lienzo software.
var capa = R.capaEstrellas(filas, opEst, SIZE);
var lienzo = L.crearLienzo(SIZE, SIZE), ctx = lienzo.getContext('2d');
R.pintarFot(new Float32Array(SIZE * SIZE), ctx, cielo, capa, 0);
var px = ctx.getImageData(0, 0, SIZE, SIZE).data;
var cf = R.ctxFotometrico(cielo);

// 4. Comparación en la ventana.
function media3(a) { return (a[0] + a[1] + a[2]) / 3; }
var fondoC = media3(C.esquina), fondoN = (px[4 * (SIZE + 1)] + px[4 * (SIZE + 1) + 1] + px[4 * (SIZE + 1) + 2]) / 3;
var s = { VC: 0, VN: 0, FC: 0, FN: 0, picoC: 0, picoN: 0, DNC: 0, DNN: 0, dnPicoC: 0, dnPicoN: 0, difV: 0, difCanal: 0, difDN: 0, nV: 0, fuera: 0 };
var mapaV = [], mapaDN = [];
for (var k = 0; k < n * n; k++) {
  var x = escena.x0 + k % n, y = escena.y0 + Math.floor(k / n), i = y * SIZE + x;
  var vC = media3(C.capa[k]), vN = (capa[i * 3] + capa[i * 3 + 1] + capa[i * 3 + 2]) / 3;
  var eC = media3(C.dn[k]) - fondoC, eN = (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 3 - fondoN;
  s.VC += vC; s.VN += vN;
  s.FC += R.flujoDeValor(vC, cf.Fref, cf.rango) / cf.Fref; s.FN += R.flujoDeValor(vN, cf.Fref, cf.rango) / cf.Fref;
  s.picoC = Math.max(s.picoC, vC); s.picoN = Math.max(s.picoN, vN);
  s.DNC += eC; s.DNN += eN; s.dnPicoC = Math.max(s.dnPicoC, eC); s.dnPicoN = Math.max(s.dnPicoN, eN);
  if (vC || vN) { s.nV++; s.difV = Math.max(s.difV, Math.abs(vC - vN)); }
  for (var c = 0; c < 3; c++) s.difCanal = Math.max(s.difCanal, Math.abs(C.capa[k][c] - capa[i * 3 + c]));
  var difDN = Math.abs(eC - eN);
  if (difDN > s.difDN) { s.difDN = difDN; s.xMax = x; s.yMax = y; }
  if (difDN > 3) s.fuera++;
  if (Math.abs(x + 0.5 - centro.x) < 4 && Math.abs(y + 0.5 - centro.y) < 4) {
    (mapaV[y] || (mapaV[y] = [])).push(vC + '/' + vN);
    (mapaDN[y] || (mapaDN[y] = [])).push(eC.toFixed(0) + '/' + eN.toFixed(0));
  }
}
function pct(a, b) { return (b ? (100 * (b / a - 1)).toFixed(2) : '—') + ' %'; }
function fila5(cols) { return '| ' + cols.join(' | ') + ' |'; }
console.log(C.navegador.replace(/^.*(HeadlessChrome\/\S+).*$/, '$1') + (sinGpu ? ' sin GPU' : ' con GPU') + ' frente a lib_lienzo_software.js; ' + (campo ? argumento('campo') : 'g ' + g) + ', D 200 mm, f_e ' + fe
  + ' mm, dy ' + dy + ' px; ventana ' + n + '×' + n + ' px desde (' + escena.x0 + ', ' + escena.y0 + ')'
  + (glow.length || espigas.length ? '\nen el lienzo: ' + glow.length + ' con glow y ' + espigas.length + ' con espigas (hasta '
    + Math.max.apply(null, espigas.map(function (e) { return e.L; }).concat(0)).toFixed(0) + ' px), de ' + plan.length + '; magnitud límite ' + mlim.toFixed(2) : '') + '\n');
console.log(fila5(['marco', 'magnitud', 'Chrome', 'lienzo software', 'software − Chrome']));
console.log(fila5(['---', '---', '---', '---', '---']));
console.log(fila5(['lineal', 'ΣV', s.VC.toFixed(0), s.VN.toFixed(0), pct(s.VC, s.VN)]));
console.log(fila5(['lineal', 'ΣF/Fref', s.FC.toFixed(1), s.FN.toFixed(1), pct(s.FC, s.FN)]));
console.log(fila5(['lineal', 'pico v', s.picoC.toFixed(0), s.picoN.toFixed(0), pct(s.picoC, s.picoN)]));
console.log(fila5(['lineal', 'máx |Δv| por píxel (' + s.nV + ' px con señal)', '', '', s.difV.toFixed(0) + ' v']));
console.log(fila5(['lineal', 'máx |Δv| en un canal, sin redondear', '', '', s.difCanal + ' v']));
console.log(fila5(['pantalla', 'fondo (DN)', fondoC.toFixed(0), fondoN.toFixed(0), '']));
console.log(fila5(['pantalla', 'Σ(DN − fondo) en la ventana', s.DNC.toFixed(0), s.DNN.toFixed(0), pct(s.DNC, s.DNN)]));
console.log(fila5(['pantalla', 'pico − fondo', s.dnPicoC.toFixed(0), s.dnPicoN.toFixed(0), pct(s.dnPicoC, s.dnPicoN)]));
console.log(fila5(['pantalla', 'máx |ΔDN| por píxel', '', '', s.difDN.toFixed(0) + ' DN'
  + (s.difDN ? ' en (' + s.xMax + ', ' + s.yMax + '), a ' + Math.hypot(s.xMax + 0.5 - centro.x, s.yMax + 0.5 - centro.y).toFixed(0) + ' px del centro' : '')]));
if (s.fuera) console.log(fila5(['pantalla', 'píxeles con |ΔDN| > 3', '', '', s.fuera]));
console.log('\nv de la capa alrededor del centro (Chrome/software):');
Object.keys(mapaV).forEach(function (y) { console.log('  y ' + y + ': ' + mapaV[y].join('  ')); });
console.log('\nDN − fondo alrededor del centro (Chrome/software):');
Object.keys(mapaDN).forEach(function (y) { console.log('  y ' + y + ': ' + mapaDN[y].join('  ')); });
