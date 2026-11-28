#!/usr/bin/env node
/* Spike #634 · Ajuste de k′ (gaiaCrowdingKPoisson) con la regla prerregistrada
   en el ADR 0039, «El crowding de Gaia es una probabilidad de Poisson (#634)»:
   mínimo rms de c_modelo − c_tabla (puntos) en las celdas de la Tabla A.1 SIN
   M13 con el bin acabando en G ≤ 19. Barrido logarítmico. Reutiliza
   `diferencias` del test (se evalúa su cabecera para no duplicar el promedio
   sobre el campo ACS). Solo mide.

   node scripts/spike_634_ajuste.js */
// Sin 'use strict': el eval directo tiene que dejar sus var en este ámbito.
var fs = require('fs'), path = require('path');
var src = fs.readFileSync(path.join(__dirname, 'test_completitud_fabricius.js'), 'utf8');
eval(src.slice(src.indexOf("'use strict';") + 13, src.indexOf('function media(')));
function rms(k) {
  var g = C.config.gaiaCrowdingKPoisson; C.config.gaiaCrowdingKPoisson = k;
  try {
    var pares = [];
    filas.forEach(function (f) { if (f.n !== 'NGC6205') diferencias(f, pares); });
    var d = pares.filter(function (p) { return p[2] <= 19; }).map(function (p) { return p[0] - p[1]; });
    return { rms: Math.sqrt(d.reduce(function (a, x) { return a + x * x; }, 0) / d.length), n: d.length };
  } finally { C.config.gaiaCrowdingKPoisson = g; }
}
var mejor = null;
console.log('k′        rms (puntos)  celdas');
for (var e = 0; e <= 3.0001; e += 0.01) {
  var k = Math.pow(10, e), m = rms(k);
  if (Math.round(e * 100) % 10 === 0) console.log(k.toPrecision(3).padEnd(10) + m.rms.toFixed(3).padStart(12) + String(m.n).padStart(8));
  if (!mejor || m.rms < mejor.rms) mejor = { k: k, rms: m.rms };
}
console.log('mínimo: k′ = ' + mejor.k.toPrecision(3) + ', rms ' + mejor.rms.toFixed(3));
