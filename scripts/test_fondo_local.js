/* #591: el fondo local por estrella (scripts/fondo_local.js) no cuenta la propia luz, acota la solución
   por los dos lados y distingue los arranques cuando dos vecinas se tapan una a otra. */
'use strict';
var assert = require('assert'), FL = require('./fondo_local.js');
function ley(I) { return 10 - I; }                       // más fondo, menos límite
function s(x, m, F) { return { x: x, y: 0, m: m, F: F, velo: 0 }; }
var AREA = Math.PI * 100;
function corre(S, arranque, extra) { return FL.fondoLocal(S, Object.assign({ radio: 10, mRes: ley, arranque: arranque, pasadas: 20 }, extra)); }

// Sola: se ve desde los dos arranques; si contase su propia luz, desde −∞ no se vería nunca.
var sola = [s(0, 9.5, AREA)];
assert.deepStrictEqual([].concat(corre(sola, Infinity).vista[0], corre(sola, -Infinity).vista[0]), [1, 1]);
assert.deepStrictEqual([].concat(corre(sola, Infinity, { conPropia: true }).vista[0], corre(sola, -Infinity, { conPropia: true }).vista[0]), [1, 0]);

// Pareja que se tapa: dos soluciones. Separadas más que el radio: una.
var cerca = [s(0, 9.5, AREA), s(5, 9.5, AREA)], lejos = [s(0, 9.5, AREA), s(11, 9.5, AREA)];
assert.deepStrictEqual(Array.from(corre(cerca, Infinity).vista), [1, 1]);
assert.deepStrictEqual(Array.from(corre(cerca, -Infinity).vista), [0, 0]);
assert.deepStrictEqual(Array.from(corre(lejos, -Infinity).vista), [1, 1]);

// El borde de la apertura entra, también con coordenadas negativas y al cruzar de celda.
assert.deepStrictEqual(FL.vecinas([s(-4, 9, 1), s(6, 9, 1), s(6.1, 9, 1)], 10), [[1], [0, 2], [1]]);

// Cadena: hacen falta varias pasadas, y con menos se declara que no llegó.
var cadena = [s(0, 20, AREA), s(9, 9.5, AREA), s(18, 9.5, AREA), s(27, 9.5, AREA)];
var fin = corre(cadena, Infinity);
assert.deepStrictEqual([Array.from(fin.vista), fin.pasadas, fin.cambian], [[0, 0, 0, 0], 4, 0]);
var corta = corre(cadena, Infinity, { pasadas: 2 });
assert.ok(corta.pasadas === Infinity && corta.cambian > 0);
console.log('test_fondo_local: OK');
