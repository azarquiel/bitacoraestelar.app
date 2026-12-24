#!/usr/bin/env node
/* ADR 0068: qué globulares pueden compartir campo con un parche de PS1.
     node scripts/spike_856_globulares.js [--radio 90] [--salida f]
   Mira las filas que la capa puede pintar (catálogo difuso, declinación y tamaño),
   no solo las que tienen textura en el manifiesto: sin fila en él, la pide al proxy. */
'use strict';
var fs = require('fs'), path = require('path'), RAIZ = path.join(__dirname, '..');
function arg(n, d) { var i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }
global.window = {};
['resources/js/bitacora-gaia-render.js', 'resources/js/bitacora-ps1.js', 'resources/js/lf-globulares-datos.js']
  .concat(['globulares', 'dso-texturas', 'galaxias', 'nebulosas'].map(function (x) { return 'simulador_ocular/resources/js/' + x + '-datos.js'; }))
  .forEach(function (f) { require(path.join(RAIZ, f)); });
var PS1 = window.BitacoraPS1, r = Math.PI / 180, RADIO = +arg('radio', 90), decl = {};
window.BITACORA_DSO_TEXTURAS.forEach(function (t) { decl[t[0]] = t[1]; });
var filas = PS1.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS).filter(function (g) {
  return g[3] > PS1.cfg.decMin && PS1.ps1CabeEnParche(g) && decl[g[0]] !== 'fila';
});
var sal = [], con = {};
window.BITACORA_GLOBULARES.forEach(function (c) {
  filas.forEach(function (g) {
    var x = Math.sin(g[3] * r) * Math.sin(c[3] * r) + Math.cos(g[3] * r) * Math.cos(c[3] * r) * Math.cos((g[2] - c[2]) * r);
    var d = Math.acos(Math.max(-1, Math.min(1, x))) / r * 60;
    if (d < RADIO) { sal.push([d, c[0], g[0], decl[g[0]] || 'proxy']); con[c[0]] = 1; }
  });
});
sal.sort(function (a, b) { return a[0] - b[0]; });
var txt = 'filas que la capa puede pintar: ' + filas.length + '; globulares: ' + window.BITACORA_GLOBULARES.length +
  '; con alguna a menos de ' + RADIO + '′: ' + Object.keys(con).length + '\n| Globular | Objeto | Separación, ′ | Textura |\n|---|---|---|---|\n' +
  sal.map(function (s) { return '| ' + [s[1], s[2], s[0].toFixed(1).replace('.', ','), s[3]].join(' | ') + ' |'; }).join('\n') + '\n';
if (arg('salida', null)) fs.writeFileSync(arg('salida'), txt); else process.stdout.write(txt);
