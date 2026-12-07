#!/usr/bin/env node
/* Spike #636 · AC5 con Δ libre: para cada Δ de la rejilla, k′ = k′(Δ) de la
   regla (tabla de docs/validacion/ajuste_636.txt), corre el arnés
   --atribucion y calcula χ²_forma (spike_636_forma.js). NB2 se dispara solo si
   el mínimo también rechaza (ADR 0039, «El umbral Δ propio del crowding de
   Gaia (#636)»). Imprime además ≤1 17-18 y 18-19 por Δ. ~10 s por Δ.

   Corre sobre el commit a41a4d0 (la forma de #636, retirada de main después);
   hacer checkout de ese commit antes.

   node scripts/spike_636_barrido.js */
'use strict';
var fs = require('fs'), path = require('path'), spawn = require('child_process').spawnSync;
// Sin la forma de a41a4d0 el arnés ignora --cfg y todos los puntos salen iguales.
if (require('fs').readFileSync(path.join(__dirname, 'harness_fusion_blending.js'), 'utf8').indexOf("'--cfg'") < 0 ||
    require('fs').readFileSync(path.join(__dirname, '../resources/js/bitacora-cumulos.js'), 'utf8').indexOf('gaiaCrowdingDmag') < 0)
  throw new Error('faltan --cfg o gaiaCrowdingDmag: hacer checkout de los ficheros de a41a4d0 (cabecera)');
var forma = require('./spike_636_forma.js');
var filas = fs.readFileSync(path.join(__dirname, '../simulador_ocular/docs/validacion/ajuste_636.txt'), 'utf8')
  .split('\n').filter(function (l) { return /^\d\.\d\d\s+\d/.test(l); })
  .map(function (l) { var f = l.trim().split(/\s+/); return { d: +f[0], k: +f[1] }; });
if (filas.length !== 41) throw new Error('ajuste_636.txt: ' + filas.length + ' filas de Δ (41)');

function celda(txt, tramo) {
  var b = txt.slice(txt.indexOf('\n≤1 r_h'));
  var f = b.split('\n').filter(function (l) { return l.indexOf(tramo + ' ') === 0; })[0].trim().split(/\s+/);
  return (+f[3]).toFixed(3) + ' ± ' + (+f[4]).toFixed(3);
}
var mejor = null, maxP = null;
console.log('Δ      k′(Δ)   χ²_forma  g.l.   p          ≤1 17-18         ≤1 18-19');
filas.forEach(function (x) {
  var r = spawn(process.execPath, [path.join(__dirname, 'harness_fusion_blending.js'), '--atribucion',
    '--cfg', 'gaiaCrowdingKPoisson=' + x.k + ',gaiaCrowdingDmag=' + x.d], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error('el arnés falla con Δ ' + x.d + ': ' + r.stderr);
  var f = forma(r.stdout, function () {});
  console.log(x.d.toFixed(2).padEnd(6) + String(x.k).padStart(7) + f.chi2.toFixed(2).padStart(10) + String(f.gl).padStart(6) + f.p.toExponential(2).padStart(11) +
    celda(r.stdout, '17.07–18.07').padStart(17) + celda(r.stdout, '18.07–19.07').padStart(17));
  if (!mejor || f.chi2 < mejor.chi2) mejor = { d: x.d, chi2: f.chi2, gl: f.gl, p: f.p };
  if (!maxP || f.p > maxP.p) maxP = { d: x.d, p: f.p };
});
console.log('p máximo (informativo): Δ = ' + maxP.d.toFixed(2) + ', p = ' + maxP.p.toExponential(2));
console.log('χ²_forma mínimo (regla): Δ = ' + mejor.d.toFixed(2) + ', χ² ' + mejor.chi2.toFixed(2) + ' con ' + mejor.gl + ' g.l., p = ' + mejor.p.toExponential(2) +
  ' → ' + (mejor.p < 0.01 ? 'RECHAZA también con Δ libre: NB2 se dispara' : 'no rechaza: NB2 no hace falta'));
