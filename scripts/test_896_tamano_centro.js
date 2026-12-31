#!/usr/bin/env node
/* #896 · el tamaño de una galaxia sale de su brillo en el CENTRO, no en el radio efectivo.

   node scripts/test_896_tamano_centro.js */
'use strict';
var path = require('path'), RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
var R = window.BitacoraGaiaRender, P = window.BitacoraPS1, todas = window.BITACORA_GALAXIAS;

var fallos = 0;
function ok(cond, msg) {
  if (cond) console.log('  ok   ' + msg);
  else { fallos++; console.error('  FALLA ' + msg); }
}
function I(mu) { return Math.pow(10, -0.4 * mu); }
function theta(gal) { return P.ps1ThetaIntArcmin(P.ps1ComponentesSersic(gal), gal.ba); }

// Disco exponencial redondo con brillo central mu0: su radio a 25 es h·ln10·0,4·(25 − mu0).
function disco(mu0, h) {
  return { magV: mu0 - 2.5 * Math.log10(2 * Math.PI * h * h), reArcsec: 1.67834699 * h, n: 1, ba: 1, pa: 0, bt: 0 };
}
// En r_e brilla 1,82 mag menos que en el centro: con 24 en el centro, en r_e ya no llega a 25.
var esperado = 2 * 60 * Math.log(10) * 0.4 * (25 - 24) / 60;
ok(Math.abs(theta(disco(24, 60)) / esperado - 1) < 0.01,
  'centro a 24 y r_e a 25,8: tamaño ' + theta(disco(24, 60)).toFixed(3) + '′, esperado ' + esperado.toFixed(3) + '′');
ok(theta(disco(25.2, 60)) === 0, 'centro a 25,2: tamaño 0, y no NaN');
ok(P.ps1ComponentesSersic(disco(28, 60)).length === 1, 'centro a 28 y halo a 28,5: el componente cuenta');
ok(P.ps1ComponentesSersic(disco(28.7, 60)).length === 0, 'centro a 28,7: no cuenta');

// La cuenta de antes, con la comparación en r_e: donde ya contaba todo, nada cambia.
function radioAntes(c, mu) {
  if (!(c.Ie > I(mu))) return 0;
  return c.re * Math.pow(1 + Math.log(c.Ie / I(mu)) / c.b, c.n);
}
var iguales = 0, distintas = [], sinTamano = [], deCero = [];
todas.forEach(function (g) {
  var gal = { reArcsec: g[4], ba: g[5], pa: g[6], magV: g[7], n: g[8], bt: g[9] };
  var comps = P.ps1ComponentesSersic(gal), th = P.ps1ThetaIntArcmin(comps, gal.ba);
  var centro = comps.some(function (c) { return c.Ie * Math.exp(c.b) > I(25); });
  if (centro && !(th > 0)) sinTamano.push(g[0] || g[1]);
  var q = gal.ba > 0 && gal.ba <= 1 ? gal.ba : 1;
  var r = Math.max.apply(null, comps.map(function (c) { return radioAntes(c, 25); }).concat(0));
  if (th > 0 && r === 0) deCero.push(gal);
  if (!comps.length || !comps.every(function (c) { return c.Ie > I(25); })) return;
  if (th === Math.sqrt((2 * r / 60) * (2 * r / 60 * q))) iguales++; else distintas.push(g[0] || g[1]);
});
ok(sinTamano.length === 0, 'ninguna galaxia del catálogo cuyo centro llega a 25 sale con tamaño 0' +
  (sinTamano.length ? ': ' + sinTamano.join(', ') : ''));
ok(iguales > 0 && distintas.length === 0, 'las ' + iguales + ' cuyos componentes ya contaban miden exactamente lo mismo' +
  (distintas.length ? '; cambian ' + distintas.slice(0, 5).join(', ') : ''));

// Con tamaño, el umbral es el de la ley H2c y no el de la anterior, solo de los aumentos.
var o = { pupilaSalida: 80 / 40, pupilaOjo: 7, sqm: 21.5, aumentos: 40 };
ok(deCero.concat(disco(24, 60)).every(function (gal) {
  return R.ctxFotometrico(o, theta(gal)).Cmin !== R.ctxFotometrico(o, 0).Cmin;
}), 'el disco de arriba y las ' + deCero.length + ' del catálogo que medían 0 se juzgan con la ley H2c');

if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
