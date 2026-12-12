#!/usr/bin/env node
/* Regiones HII sin fotometría (ADR 0045 y 0046, #701). Sin red.

   Qué fija:
   - las 9 que pasan L3 del ADR 0045 llevan perfil gaussiano (n = 0,5) y
     μ_e 22,58: la del continuo de radio de NGC 1491 (ADR 0047, decisión del
     dueño); NGC 1491 con r_e = θ/2 de radio, 123″;
   - las 6 sin parche siguen con μ asumida = 20,0;
   - fuera: las que fallaron L3 (ADR 0045)
     y los nudos HII de otras galaxias (NGC 604 en M33).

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
function fila(n) { for (var i = 0; i < NEB.length; i++) if (NEB[i][0] === n) return NEB[i]; return null; }
/* Mismo cálculo que test_nebulosas_emision_reflexion.js (factorLuz exponencial). */
function muEfectivo(f) {
  var n = f[8], b = 2 * n - 1 / 3 + 0.009876 / n;
  return f[7] + 2.5 * Math.log10(f[4] * f[4] * 2 * Math.PI * n * Math.exp(b) / Math.pow(b, 2 * n) * f[5]);
}

console.log('Las 9 que pasan L3 son gaussianas con μ_e 22,58 (ADR 0047):');
['NGC1491', 'IC0417', 'IC1795', 'IC1871', 'IC2144', 'IC2162', 'IC4591', 'IC4954', 'NGC2359'].forEach(function (n) {
  var f = fila(n);
  ok(!!f && f[12] === 'HII' && f[8] === 0.5 && Math.abs(muEfectivo(f) - 22.58) < 0.01,
    n + ' n ' + (f && f[8]) + ' μ_e ' + (f ? muEfectivo(f).toFixed(3) : 'falta'));
});
ok(fila('NGC1491') && fila('NGC1491')[4] === 123, 'NGC 1491 con r_e de radio = 123″');
var cat = PS1.ps1CatalogoDifuso(GAL, NEB), f1491 = fila('NGC1491');
ok(!!f1491 && PS1.ps1GalaxiasDelCampo(cat, f1491[2], f1491[3], 20)
  .some(function (g) { return g.nombre === 'NGC1491'; }), 'NGC 1491 entra en la capa difusa de su campo (el bug de #701)');

console.log('Las 6 sin parche siguen con μ asumida = 20,0:');
['NGC0281', 'NGC1432', 'IC5068', 'IC2599', 'NGC2736', 'NGC3576'].forEach(function (n) {
  var f = fila(n);
  ok(!!f && Math.abs(muEfectivo(f) - 20.0) < 0.01, n + ' (' + (f ? muEfectivo(f).toFixed(3) : 'falta') + ')');
});

console.log('Fuera del catálogo:');
['IC0448', 'IC1274', 'IC1283', 'NGC7822',
 'NGC0604', 'NGC0595', 'IC0135', 'NGC1737', 'NGC1760', 'NGC1899', 'NGC1935', 'NGC2032'].forEach(function (n) {
  ok(!fila(n), n);
});

console.log('\n' + (fallos ? 'FALLOS: ' + fallos : 'todo en orden.'));
process.exit(fallos ? 1 : 0);
