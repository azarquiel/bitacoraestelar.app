#!/usr/bin/env node
'use strict';
/* Coste de capaEstrellas en campos densos (#666, criterio 6): mediana de N
   ejecuciones en Node (el lienzo software, solo para árboles anteriores a #808). No es un test: el tiempo depende
   de la máquina; se compara la rama con otro árbol en la MISMA máquina.

   node scripts/medir_coste_capa_estrellas.js [--raiz <árbol>] [--n 20] [--sub 8] [--arana] [--color]
     --raiz  directorio con resources/js de otro árbol (p. ej. un `git archive`
             de main); por defecto, este.
     --arana  con espigas en las estrellas de g < 10 (#808).
     --color  con un BP−RP puesto, de −0,2 a 3: el catálogo de M45 no lo trae. En
              M13 ningún píxel de la capa sale en color, ni con esto (#808).

   Campos: M45 (Alcyone, g 2,9: pasa el tope de la aureola con 406 mm, no con
   200 mm) y M13 (denso, ninguna estrella llega al tope). Imprime también cuántas
   estrellas llevan aureola crecida y la huella de la capa: dos árboles con la misma
   huella pintan lo mismo, bit a bit. */
var fs = require('fs'), path = require('path'), crypto = require('crypto');
function argumento(nombre, defecto) {
  var i = process.argv.indexOf('--' + nombre);
  return i > 0 ? process.argv[i + 1] : defecto;
}
var raiz = path.resolve(argumento('raiz', path.join(__dirname, '..'))), N = +argumento('n', 20), ARANA = process.argv.indexOf('--arana') > 0, COLOR = process.argv.indexOf('--color') > 0;
var L = require('./lib_lienzo_software.js');
L.instalar();
require(path.join(raiz, 'resources/js/bitacora-gaia-color.js'));
require(path.join(raiz, 'resources/js/bitacora-gaia-render.js'));
var R = global.window.BitacoraGaiaRender, CFG = R.config;
if (argumento('sub')) CFG.subRaster = +argumento('sub');   // #807: submuestras de rasterizarEstrella

function csv(f) {
  var l = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').trim().split('\n'), cab = l.shift().split(',');
  var ig = cab.indexOf('phot_g_mean_mag') >= 0 ? cab.indexOf('phot_g_mean_mag') : cab.indexOf('g'), ib = cab.indexOf('bp_rp');
  return l.map(function (s, i) { var c = s.split(','); return [+c[0], +c[1], +c[ig], COLOR ? (i * 37 % 33) / 10 - 0.2 : ib >= 0 && c[ib] !== '' ? +c[ib] : null]; });
}
var M45 = csv('scripts/fixtures/gaia/niebla_m45.csv'), M13 = csv('simulador_ocular/docs/validacion/m13_gaia_dr3.csv');
var CAMPOS = [
  ['M45, 200 mm, 30×', M45, 56.75, 24.117, 200, 30],
  ['M45, 406 mm, 52×', M45, 56.75, 24.117, 406, 52],
  ['M13, 406 mm, 52×', M13, 250.4234, 36.4613, 406, 52]
];
var SIZE = 720, AFOV = 68;
console.log('Árbol: ' + raiz + '; mediana de ' + N + ' ejecuciones de capaEstrellas (' + (ARANA ? 'con araña, ' : '') + (COLOR ? 'con color, ' : '') + 'lienzo ' + SIZE + ' px, AFOV ' + AFOV + '°)\n');
console.log('| campo | estrellas en el plan | aureola > aureolaRadio | mediana (ms) | mín (ms) | huella de la capa |');
console.log('| --- | --- | --- | --- | --- | --- |');
CAMPOS.forEach(function (c) {
  var D = c[4], M = c[5];
  var op = { ra: c[2], dec: c[3], arcmin: AFOV * 60 / M, afov: AFOV, apertura: D, conGlow: true, carbono: false, carbonoMag: null,
             arana: ARANA, mlim: R.magLimite({ apertura: D, aumentos: M, transmision: 0.8, sqm: 21, pupilaOjo: 7 }) };
  var plan = R.planEstrellas(c[1], op, SIZE), base = CFG.aureolaRadio * R.escalaEstrellas(AFOV, SIZE);
  var crecidas = plan.filter(function (e) { return e.Ra > base + 1e-9; }).length;
  var capa = R.capaEstrellas(c[1], op, SIZE);   // calentamiento
  var huella = crypto.createHash('sha256').update(new Uint8Array(capa.buffer, capa.byteOffset, capa.byteLength)).digest('hex').slice(0, 16);
  var t = [];
  for (var k = 0; k < N; k++) {
    var t0 = process.hrtime.bigint();
    R.capaEstrellas(c[1], op, SIZE);
    t.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  t.sort(function (a, b) { return a - b; });
  console.log('| ' + [c[0], plan.length, crecidas, t[N >> 1].toFixed(1), t[0].toFixed(1), huella].join(' | ') + ' |');
});
