#!/usr/bin/env node
/* #684 · criterio 2: ¿sigue valiendo para DR4 la G − V de EDR3 que usa magVGaia?
   Prerregistro: ADR 0048.

   EDR3 (producción, gMenosV): Riello et al. 2021, doc. CU5 tabla 5.7, en BP−RP,
   σ = 0,030 mag.
   DR4: la documentación (GDR4, §5.5.1, tabla 5.3) no publica G − V en BP−RP; sí
   G − G_BP y V − G_RP en G_BP − G_RP. Se componen:
     G − V = (G − G_BP) + (G_BP − G_RP) − (V − G_RP)
   https://gea.esac.esa.int/archive/documentation/GDR4/Data_processing/chap_cu5pho/cu5pho_sec_photSystem/cu5pho_ssec_photRelations.html

   Dos condiciones (ADR 0048), las dos con la σ publicada de EDR3 (0,030):
     a) rms(EDR3 − DR4) ≤ σ sobre los colores de las filas de los conos DR4 de
        M13 y NGC 6752, G ≤ 20, BP−RP en −0,5..4,2 (validez de las dos);
     b) |EDR3 − DR4| ≤ 2σ en toda la rejilla de BP−RP −0,5..4,2 (paso 0,01):
        magVGaia convierte todo el cielo, no solo los globulares.
   De 4,2 a 5 DR4 no publica relación: allí sigue EDR3.

   node scripts/spike_684_gv.js --solo-malos   (caso malo, sin la curva DR4)

   node scripts/spike_684_gv.js > simulador_ocular/docs/validacion/dr4_684/g_v.txt */
'use strict';
var fs = require('fs'), path = require('path');
global.window = {};
require('../resources/js/bitacora-gaia-render.js');
var R = global.window.BitacoraGaiaRender;

var SIGMA_EDR3 = 0.030, X0 = -0.5, X1 = 4.2;   // listones del ADR 0048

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
function rmsDe(f) { return Math.sqrt(xs.reduce(function (a, x) { var y = f(x); return a + y * y; }, 0) / xs.length); }
// gMenosV vale en −0,5 < BP−RP (intervalo abierto): la rejilla empieza en −0,49.
var rejilla = []; for (var x = X0 + 0.01; x <= X1 + 1e-9; x += 0.01) rejilla.push(x);
function maxDe(f) { return Math.max.apply(null, rejilla.map(function (x) { return Math.abs(f(x)); })); }
function f3(x) { return (x >= 0 ? '+' : '') + x.toFixed(3).replace('.', ','); }
function juzga(f) { return { rms: rmsDe(f), max: maxDe(f), vale: rmsDe(f) <= SIGMA_EDR3 && maxDe(f) <= 2 * SIGMA_EDR3 }; }

console.log('G − V: EDR3 (producción) frente a DR4 compuesta (GDR4 §5.5.1, tabla 5.3). #684, ADR 0048.');
console.log('Filas (M13 + NGC 6752 DR4, G ≤ 20, BP−RP en ' + X0 + '..' + X1 + '): ' + xs.length + '\n');
// Caso malo: G como V (#574). Tiene que salir «no vale» con la misma regla.
var malo = juzga(function (x) { return R.gMenosV(x); });
console.log('Caso malo (G como V): rms ' + malo.rms.toFixed(3) + ', máx en la rejilla ' + malo.max.toFixed(3) + ' → ' + (malo.vale ? 'vale: la regla no sirve' : 'no vale'));
if (malo.vale) throw new Error('el caso malo pasa la regla');
if (process.argv.indexOf('--solo-malos') > 0) return;

console.log('\nBP−RP    EDR3     DR4      EDR3 − DR4');
[-0.4, 0, 0.5, 0.75, 1.0, 1.35, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0].forEach(function (x) {
  console.log(x.toFixed(2).padStart(5) + '  ' + f3(R.gMenosV(x)) + '  ' + f3(gvDr4(x)) + '   ' + f3(R.gMenosV(x) - gvDr4(x)));
});
var j = juzga(function (x) { return R.gMenosV(x) - gvDr4(x); });
console.log('\na) rms(EDR3 − DR4) sobre las filas = ' + j.rms.toFixed(3) + ' (listón ' + SIGMA_EDR3 + ')');
console.log('b) máx |EDR3 − DR4| en la rejilla = ' + j.max.toFixed(3) + ' (listón ' + (2 * SIGMA_EDR3).toFixed(3) + ')');
console.log('Corrección de pasabanda de DR4 (G_true = G_archivo + 0,0036): informativa, no entra en la regla.');
console.log('VEREDICTO: ' + (j.vale ? 'la G − V de EDR3 sigue valiendo para DR4' : 'se sustituye por la DR4 compuesta en las filas de DR4'));
