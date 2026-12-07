#!/usr/bin/env node
/* Δ de las galaxias de control del ADR 0046 por tipo (n y B/T de la fila). Sin red.
   Uso:  node scripts/spike_701_tipo_morfologico.js fot_gal.json   (salida de harness_hii_fotometria.js --json) */
'use strict';
var path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
var G = {}; window.BITACORA_GALAXIAS.forEach(function (f) { G[f[0]] = f; });
var g = require(path.resolve(process.argv[2])).filter(function (r) { return r.medible; });
function med(x) { var s = x.slice().sort(function (a, b) { return a - b; }), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
function sig(x) { var m = med(x); return 1.4826 * med(x.map(function (v) { return Math.abs(v - m); })); }
var grupos = {};
g.forEach(function (r) {
  var f = G[r.nombre], k = f[8] >= 4 ? 'n=4 (E/S0)' : f[9] >= 0.3 ? 'espiral B/T>=0.3' : 'espiral B/T<0.3';
  (grupos[k] = grupos[k] || []).push(r.delta);
});
Object.keys(grupos).forEach(function (k) {
  console.log(k.padEnd(18) + ' N ' + grupos[k].length + '  mediana ' + med(grupos[k]).toFixed(2) + '  σ ' + sig(grupos[k]).toFixed(2));
});
