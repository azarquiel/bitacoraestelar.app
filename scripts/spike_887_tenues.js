#!/usr/bin/env node
/* #887, diagnóstico POST HOC (no vota): por qué las galaxias con isofota de tamaño 0 salen
   tan por encima del umbral en harness_411_h2c_80mm.js, y qué daría el simulador si
   ps1RadioIsofota hiciera lo que dice su comentario («0 si ni en el centro llega»; daba 0
   en cuanto el brillo EN r_e no llegaba). r25Real es esa misma cuenta con la guarda en el centro.
   Desde el #896 el simulador ya la hace así: para repetir las cifras, commit 39b3155.
   Condiciones: las 27 de (a) del arnés, 80 mm; se queda el mejor caso.

   node scripts/spike_887_tenues.js [galaxias-datos.js]
   Salida guardada en simulador_ocular/docs/validacion/tenues_887.txt */
'use strict';
var path = require('path'), RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(process.argv[2] ? path.resolve(process.argv[2])
                        : path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
var R = window.BitacoraGaiaRender, P = window.BitacoraPS1, D = 80;
var AUMENTOS = [13, 20, 30, 40, 60, 80, 100, 120, 160], CIELOS = [21.0, 21.5, 22.0];

function mag(f) { return -2.5 * Math.log10(f); }
function r25Real(c) {
  var x = 1 + Math.log(c.Ie / Math.pow(10, -0.4 * 25)) / c.b;
  return x > 0 ? c.re * Math.pow(x, c.n) : 0;
}
function mejorMargen(mu, th) {
  var m = -Infinity;
  AUMENTOS.forEach(function (M) { CIELOS.forEach(function (sqm) {
    var c = R.ctxFotometrico({ pupilaSalida: D / M, pupilaOjo: 7, sqm: sqm, aumentos: M }, th);
    m = Math.max(m, 0.4 * (R.sbUmbralContraste(c) - mu));
  }); });
  return m;
}
/* Fracción de la luz del modelo que cae dentro de la elipse de semieje mayor r (″). ps1BrilloMedio
   reparte ahí la luz TOTAL, así que cuanto menor es la fracción, más brillante sale de lo que es. */
function fraccionDentro(comps, gal, r, q) {
  var a = gal.pa * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), N = 200, K = 16, suma = 0;
  for (var i = 0; i < N; i++) {
    var u = (i + 0.5) / N, x = r * Math.pow(u, 4), dx = 4 * r * Math.pow(u, 3) / N;   // denso en el pico
    for (var k = 0; k < K; k++) {
      var f = 2 * Math.PI * (k + 0.5) / K, l = x * Math.cos(f), t = q * x * Math.sin(f);
      suma += P.ps1FlujoModelo(comps, gal.pa, l * ca - t * sa, l * sa + t * ca) * q * x * dx * 2 * Math.PI / K;
    }
  }
  return suma / Math.pow(10, -0.4 * gal.magV);
}
function sg(x) { return (x >= 0 ? '+' : '') + x.toFixed(2); }

var cambian = 0, total = 0, razones = [], filas = [], dentroResto = [];
window.BITACORA_GALAXIAS.forEach(function (g) {
  var gal = { reArcsec: g[4], ba: g[5], pa: g[6], magV: g[7], n: g[8], bt: g[9] };
  var comps = P.ps1ComponentesSersic(gal);
  if (!comps.length) return;
  total++;
  var q = gal.ba > 0 && gal.ba <= 1 ? gal.ba : 1;
  var hoy = P.ps1ThetaIntArcmin(comps, gal.ba);
  var r = Math.max.apply(null, comps.map(r25Real)), real = 2 * r / 60 * Math.sqrt(q);
  if (real > hoy * (1 + 1e-9)) { cambian++; if (hoy > 0) razones.push(real / hoy); }
  var dentro = fraccionDentro(comps, gal, r, q);
  if (hoy > 0) { dentroResto.push(dentro); return; }
  var mu = [0, 5, 15, 30, 60].map(function (x) {   // sobre el eje mayor
    var a = gal.pa * Math.PI / 180;
    return mag(P.ps1FlujoModelo(comps, gal.pa, x * Math.cos(a), x * Math.sin(a)));
  });
  var disco = comps.filter(function (c) { return c.n !== 4; })[0];
  var medio = P.ps1BrilloMedio(gal.magV, 2 * r / 60, 2 * r / 60 * q);
  filas.push([g[0] || g[1], mu.map(function (x) { return x.toFixed(2); }).join('  '), r.toFixed(0) + '″',
    sg(mejorMargen(mu[0], 0)),
    disco ? sg(mejorMargen(mag(P.ps1FlujoModelo([disco], gal.pa, 0, 0)), 0)) : '—',
    sg(mejorMargen(medio, real)), (100 * dentro).toFixed(0) + ' %', sg(mejorMargen(medio + mag(dentro), real))]);
});
console.log('nombre · μ del modelo a 0, 5, 15, 30 y 60″ del centro · r25 real · margen (dex) con el brillo central,');
console.log('con el centro del disco solo, y con la ley H2c y el tamaño real · luz que cae dentro de ese tamaño ·');
console.log('margen H2c contando solo esa luz');
filas.forEach(function (f) {
  console.log('  ' + (f[0] + '            ').slice(0, 12) + f[1] + '  ' + ('    ' + f[2]).slice(-5) + '   ' + f.slice(3).join('   '));
});
razones.sort(function (a, b) { return a - b; });
console.log('\nFilas del catálogo con modelo: ' + total + '. Su θint crece con la guarda en el centro: ' + cambian +
  ' (' + filas.length + ' pasan de 0 a tener tamaño' + (razones.length ? '; en las otras ' + razones.length + ', mediana ×' +
  razones[razones.length >> 1].toFixed(2) + ' y máximo ×' + razones[razones.length - 1].toFixed(2) : '') + ').');
dentroResto.sort(function (a, b) { return a - b; });
if (dentroResto.length) console.log('Luz dentro de la isofota de 25 en las demás: mediana ' +
  (100 * dentroResto[dentroResto.length >> 1]).toFixed(0) + ' %, percentil 5 ' +
  (100 * dentroResto[Math.floor(dentroResto.length * 0.05)]).toFixed(0) + ' %.');
