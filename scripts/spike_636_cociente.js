#!/usr/bin/env node
/* Spike #636 · Cociente λ(18,5)/λ(17,5) = N(≥ 18,57 + Δ)/N(≥ 17,57 + Δ) en
   M13 con la LF de producción, la tabla del ticket que cita el prerregistro
   (ADR 0039, «El umbral Δ propio del crowding de Gaia (#636)»). Corre sobre
   main: lee N de aCrowd, −ln a = Σ·N(≥ m + dmagCrowd)·π·θ², con dmagCrowd = Δ.

   node scripts/spike_636_cociente.js */
'use strict';
global.window = {};
global.document = undefined;
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../simulador_ocular/resources/js/globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var C = global.window.BitacoraCumulos;
var pob = C.poblacion(C.fichaDeFila(global.window.BITACORA_GLOBULARES.filter(function (x) { return x[0] === 'NGC 6205'; })[0]));
var guardado = C.config.dmagCrowd, base = null;
console.log('Δ      cociente   / cociente(0,75)');
try {
  [0.75, 0, 0.25, 0.5, 0.75, 1, 2].forEach(function (d) {
    C.config.dmagCrowd = d;
    var q = Math.log(pob.aCrowd(18.57, 60, 1)) / Math.log(pob.aCrowd(17.57, 60, 1));
    if (base === null) { base = q; return; }
    console.log(d.toFixed(2).padEnd(6) + q.toFixed(2).padStart(9) + (q / base).toFixed(2).padStart(12));
  });
} finally { C.config.dmagCrowd = guardado; }
