#!/usr/bin/env node
/* #887, diagnóstico POST HOC (no vota): por qué las galaxias con isofota de tamaño 0 salen
   tan por encima del umbral en harness_411_h2c_80mm.js, y qué daría el simulador si
   ps1RadioIsofota hiciera lo que dice su comentario («0 si ni en el centro llega»; hoy da 0
   en cuanto el brillo EN r_e no llega). r25Real es esa misma cuenta con la guarda en el centro.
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
function sg(x) { return (x >= 0 ? '+' : '') + x.toFixed(2); }

var cambian = 0, total = 0, razones = [], filas = [];
window.BITACORA_GALAXIAS.forEach(function (g) {
  var gal = { reArcsec: g[4], ba: g[5], pa: g[6], magV: g[7], n: g[8], bt: g[9] };
  var comps = P.ps1ComponentesSersic(gal);
  if (!comps.length) return;
  total++;
  var q = gal.ba > 0 && gal.ba <= 1 ? gal.ba : 1;
  var hoy = P.ps1ThetaIntArcmin(comps, gal.ba);
  var r = Math.max.apply(null, comps.map(r25Real)), real = 2 * r / 60 * Math.sqrt(q);
  if (real > hoy * (1 + 1e-9)) { cambian++; if (hoy > 0) razones.push(real / hoy); }
  if (hoy > 0) return;
  var mu = [0, 5, 15, 30, 60].map(function (x) {   // sobre el eje mayor
    var a = gal.pa * Math.PI / 180;
    return mag(P.ps1FlujoModelo(comps, gal.pa, x * Math.cos(a), x * Math.sin(a)));
  });
  var disco = comps.filter(function (c) { return c.n !== 4; })[0];
  var medio = gal.magV + 2.5 * Math.log10(Math.PI * (2 * r / 60) * (2 * r / 60) * q / 4) + 8.89;   // = ps1BrilloMedio
  filas.push([g[0] || g[1], mu.map(function (x) { return x.toFixed(2); }).join('  '), r.toFixed(0) + '″',
    sg(mejorMargen(mu[0], 0)),
    disco ? sg(mejorMargen(mag(P.ps1FlujoModelo([disco], gal.pa, 0, 0)), 0)) : '—',
    sg(mejorMargen(medio, real))]);
});
console.log('nombre · μ del modelo a 0, 5, 15, 30 y 60″ del centro · r25 real · margen (dex) con el brillo central,');
console.log('con el centro del disco solo, y con la ley H2c y el tamaño real');
filas.forEach(function (f) {
  console.log('  ' + (f[0] + '            ').slice(0, 12) + f[1] + '  ' + ('    ' + f[2]).slice(-5) + '   ' + f.slice(3).join('   '));
});
razones.sort(function (a, b) { return a - b; });
console.log('\nFilas del catálogo con modelo: ' + total + '. Su θint crece con la guarda en el centro: ' + cambian +
  ' (' + filas.length + ' pasan de 0 a tener tamaño' + (razones.length ? '; en las otras ' + razones.length + ', mediana ×' +
  razones[razones.length >> 1].toFixed(2) + ' y máximo ×' + razones[razones.length - 1].toFixed(2) : '') + ').');
