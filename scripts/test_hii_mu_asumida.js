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

console.log('\n' + (fallos ? 'FALLOS: ' + fallos : 'todo en orden.'));
process.exit(fallos ? 1 : 0);
