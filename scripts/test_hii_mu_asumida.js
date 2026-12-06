#!/usr/bin/env node
/* Regiones HII sin fotometría con μ asumida (ADR 0045, #701). Sin red.

   Qué fija:
   - los NUDOS de otra galaxia no entran: NGC 604, NGC 595 e IC 135 son
     regiones HII de M33 y su luz ya es de la galaxia; con ellos dentro, el campo
     de M33 ganaría filas que duplican luz. Criterio 4 del ticket, por
     construcción.

   Uso:  node scripts/test_hii_mu_asumida.js */
'use strict';

var path = require('path');
var RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js'));
var NEB = window.BITACORA_NEBULOSAS, GAL = window.BITACORA_GALAXIAS, PS1 = window.BitacoraPS1;

var fallos = 0;
function ok(c, t) { console.log('  ' + (c ? 'ok  ' : 'FALLO') + '  ' + t); if (!c) fallos++; }
function fila(arr, n) { for (var i = 0; i < arr.length; i++) if (arr[i][0] === n) return arr[i]; return null; }

console.log('Los nudos HII de otra galaxia se quedan fuera:');
['NGC0604', 'NGC0595', 'IC0135', 'NGC1737', 'NGC1760', 'NGC1899', 'NGC1935', 'NGC2032'].forEach(function (n) {
  ok(!fila(NEB, n), n + ' no está en el catálogo de nebulosas');
});
var m33 = fila(GAL, 'NGC 598');
ok(!!m33, 'M33 (NGC 598) sigue en el catálogo de galaxias');
var cat = PS1.ps1CatalogoDifuso(GAL, NEB);
var enM33 = PS1.ps1GalaxiasDelCampo(cat, m33[2], m33[3], 60)
  .filter(function (g) { return g.clase === 'HII'; }).map(function (g) { return g.nombre; });
ok(enM33.indexOf('NGC0604') < 0 && enM33.indexOf('NGC0595') < 0 && enM33.indexOf('IC0135') < 0,
  'el campo de M33 no monta ninguno de sus nudos sin magnitud (HII en el campo: ' + (enM33.join(', ') || 'ninguna') + ')');

/* Mismo cálculo que test_nebulosas_emision_reflexion.js (factorLuz exponencial). */
function muEfectivo(f) {
  var n = f[8], b = 2 * n - 1 / 3 + 0.009876 / n;
  var factor = 2 * Math.PI * n * Math.exp(b) / Math.pow(b, 2 * n);
  return f[7] + 2.5 * Math.log10(f[4] * f[4] * factor * f[5]);
}

console.log('Las HII que pasaron el ADR 0045 entran con μ asumida = 20,0:');
var PASAN = ['NGC1491', 'IC0417', 'IC1795', 'IC1871', 'IC2144', 'IC2162', 'IC4591', 'IC4954', 'NGC2359'];
var SIN_JUICIO = ['NGC0281', 'NGC1432', 'IC5068', 'IC2599', 'NGC2736', 'NGC3576'];
PASAN.concat(SIN_JUICIO).forEach(function (n) {
  var f = fila(NEB, n);
  ok(!!f && f[12] === 'HII' && Math.abs(muEfectivo(f) - 20.0) < 0.01,
    n + ' está, es HII y su μ_e es 20,0 (' + (f ? muEfectivo(f).toFixed(3) : 'falta') + ')');
});
var f1491 = fila(NEB, 'NGC1491');
ok(!!f1491 && PS1.ps1GalaxiasDelCampo(cat, f1491[2], f1491[3], 20)
  .some(function (g) { return g.nombre === 'NGC1491'; }), 'NGC 1491 entra en la capa difusa de su campo (el bug de #701)');
SIN_JUICIO.slice(0, 3).forEach(function (n) {
  var f = fila(NEB, n);
  ok(!!f && PS1.ps1CabeEnParche(f) === false, n + ' entra al catálogo pero no se pinta (no cabe en el parche)');
});

console.log('Las que fallaron L3 se quedan fuera (HII_FUERA):');
['IC0448', 'IC1274', 'IC1283', 'NGC7822'].forEach(function (n) {
  ok(!fila(NEB, n), n + ' no está en el catálogo');
});

console.log('\n' + (fallos ? 'FALLOS: ' + fallos : 'todo en orden.'));
process.exit(fallos ? 1 : 0);
