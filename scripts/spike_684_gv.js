#!/usr/bin/env node
/* #684 · criterio 2: ¿sigue valiendo para DR4 la G − V de EDR3 que usa magVGaia?
   Prerregistro: ADR 0048.

   EDR3 (producción, gMenosV): Riello et al. 2021, doc. CU5 tabla 5.7, en BP−RP,
   σ = 0,030 mag.
   DR4: la documentación (GDR4, §5.5.1, tabla 5.3) no publica G − V en BP−RP; sí
   G − G_BP y V − G_RP en G_BP − G_RP. Se componen:
     G − V = (G − G_BP) + (G_BP − G_RP) − (V − G_RP)
   https://gea.esac.esa.int/archive/documentation/GDR4/Data_processing/chap_cu5pho/cu5pho_sec_photSystem/cu5pho_ssec_photRelations.html

   La diferencia se pesa con los colores de las filas que magVGaia convierte en
   el núcleo de los dos globulares: conos DR4 de M13 y NGC 6752, G ≤ 20, con
   BP−RP dentro del rango de validez de las dos relaciones (−0,5 a 4,2).

   node scripts/spike_684_gv.js > simulador_ocular/docs/validacion/dr4_684/g_v.txt */
'use strict';
var fs = require('fs'), path = require('path');
global.window = {};
require('../resources/js/bitacora-gaia-render.js');
var R = global.window.BitacoraGaiaRender;

var SIGMA_EDR3 = 0.030, FRACCION = 0.90, X0 = -0.5, X1 = 4.2;   // listones del ADR 0048

function gvDr4(x) {
  var gGbp = 0.00290 - 0.31481 * x - 0.10157 * x * x + 0.00533 * x * x * x;
  var vGrp = -0.00035 + 0.72659 * x + 0.06687 * x * x;
  return gGbp + x - vGrp;
}
var DIR = path.join(__dirname, '../simulador_ocular/docs/validacion/dr4_684');
var xs = [];
['m13', 'ngc6752'].forEach(function (id) {
  fs.readFileSync(path.join(DIR, id + '_dr4.csv'), 'utf8').trim().split('\n').slice(1).forEach(function (l) {
    var v = l.split(',');
    if (v[3] !== '' && +v[2] <= 20 && +v[3] > X0 && +v[3] < X1) xs.push(+v[3]);
  });
});
var d = xs.map(function (x) { return R.gMenosV(x) - gvDr4(x); });
var rms = Math.sqrt(d.reduce(function (a, y) { return a + y * y; }, 0) / d.length);
var dentro = d.filter(function (y) { return Math.abs(y) <= SIGMA_EDR3; }).length / d.length;
function f3(x) { return (x >= 0 ? '+' : '') + x.toFixed(3).replace('.', ','); }

console.log('G − V: EDR3 (producción) frente a DR4 compuesta (GDR4 §5.5.1, tabla 5.3). #684, ADR 0048.\n');
console.log('BP−RP    EDR3     DR4      EDR3 − DR4');
[-0.5, 0, 0.5, 0.75, 1.0, 1.35, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0].forEach(function (x) {
  console.log(x.toFixed(2).padStart(5) + '  ' + f3(R.gMenosV(x)) + '  ' + f3(gvDr4(x)) + '   ' + f3(R.gMenosV(x) - gvDr4(x)));
});
var orden = xs.slice().sort(function (a, b) { return a - b; });
console.log('\nFilas DR4 (M13 + NGC 6752, G ≤ 20, BP−RP en ' + X0 + '..' + X1 + '): ' + xs.length +
            '; BP−RP p5/p50/p95 = ' + [0.05, 0.5, 0.95].map(function (q) { return orden[Math.floor(q * (orden.length - 1))].toFixed(2); }).join(' / '));
console.log('rms(EDR3 − DR4) = ' + rms.toFixed(3) + ' mag; |EDR3 − DR4| ≤ ' + SIGMA_EDR3 + ': ' + (100 * dentro).toFixed(1) + ' % de las filas');
console.log('Corrección de pasabanda de DR4 (G_true = G_archivo + 0,0036): informativa, no entra en la regla.');
var vale = rms <= SIGMA_EDR3 && dentro >= FRACCION;
console.log('VEREDICTO: ' + (vale ? 'la G − V de EDR3 sigue valiendo para DR4' : 'se sustituye por la DR4 compuesta'));
