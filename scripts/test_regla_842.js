#!/usr/bin/env node
/* #842 · La regla del ADR 0066 con casos sintéticos: qué fila repetida se quita
   y qué veredicto sale. La medida está en scripts/spike_842_todas_las_filas.js.
   node scripts/test_regla_842.js */
'use strict';
var assert = require('assert');
var M = require('./spike_842_todas_las_filas.js');

function fila(x, g) { return { x: x, y: 0, g: g }; }
function gs(filas) { return filas.map(function (p) { return p.g; }); }

// Repetidas: a < 0,2″ queda solo la más brillante; más lejos, las dos.
assert.deepStrictEqual(gs(M.sinRepetidas([fila(0, 16), fila(0.15, 15)], 0.2)), [15]);
assert.deepStrictEqual(gs(M.sinRepetidas([fila(0, 16), fila(0.25, 15)], 0.2)), [16, 15]);
assert.strictEqual(M.sinRepetidas([fila(0, 15), fila(0.1, 15)], 0.2).length, 1);   // empate: queda una, no cero

// Veredicto: los límites 0,8 y 1,2 entran; basta un anillo fuera; con pocas estrellas no se decide.
function anillo(t, n) { return { id: 'ngc0000', anillo: [0, 30], t: t, n: n || 100 }; }
assert.ok(/^PASA/.test(M.veredicto([anillo(0.8), anillo(1), anillo(1.2)])));
assert.ok(/^NO PASA/.test(M.veredicto([anillo(1), anillo(1.201)])));
assert.ok(/^NO PASA/.test(M.veredicto([anillo(0.799), anillo(1)])));
assert.ok(/^NO PASA/.test(M.veredicto([anillo(NaN)])));
assert.ok(/^NO SE PUEDE DECIDIR/.test(M.veredicto([anillo(1), anillo(1, 99)])));

console.log('ok: regla del ADR 0066 (#842)');
