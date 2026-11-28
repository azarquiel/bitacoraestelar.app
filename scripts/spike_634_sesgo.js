#!/usr/bin/env node
/* Spike #634 · Sesgo del criterio A de test_completitud_fabricius.js separado
   por G (≤ 19, régimen de crowding; > 19, codo del campo abierto). Corre
   sobre el código de 0bedd08 (diferencias con `pares`), así que se copia
   fuera antes de cambiar de commit:
     cp scripts/spike_634_sesgo.js /tmp/ && git checkout 0bedd08 && node /tmp/spike_634_sesgo.js
   Lee los ficheros desde el directorio actual. Solo mide. ADR 0039 (#634). */
var fs = require('fs'), path = require('path'), raiz = process.cwd();
var src = fs.readFileSync(path.join(raiz, 'scripts/test_completitud_fabricius.js'), 'utf8')
  .replace(/require\('\.\.\//g, "require('" + raiz + '/')
  .replace("path.join(__dirname, '../simulador", "path.join('" + raiz + "', 'simulador");
eval(src.slice(src.indexOf("'use strict';") + 13, src.indexOf('function media(')));
var pares = [];
filas.forEach(function (f) { if (f.n !== 'NGC6205') diferencias(f, pares); });
function sesgo(fl) {
  var d = pares.filter(fl).map(function (x) { return x[0] - x[1]; });
  return (d.reduce(function (a, x) { return a + x; }, 0) / d.length).toFixed(2) + ' puntos (' + d.length + ' celdas)';
}
console.log('k′ = ' + C.config.gaiaCrowdingKPoisson);
console.log('sesgo A, todas: ' + sesgo(function () { return true; }));
console.log('sesgo A, G ≤ 19: ' + sesgo(function (x) { return x[2] <= 19; }));
console.log('sesgo A, G > 19: ' + sesgo(function (x) { return x[2] > 19; }));
