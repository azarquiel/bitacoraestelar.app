#!/usr/bin/env node
/* ADR 0068 y 0069, listón de signo: sin luz difusa debajo, ninguna de las columnas pedidas baja de A a B.
     node scripts/spike_856_signo.js <salida del arnés A> <salida del arnés B>
          [--col "disco,núcleo,cobertura,área px"] [--k 5,2,1] [--min 1]
   `--min` pide B ≥ min · A. Lee las cifras impresas, con dos decimales en disco y cobertura y ninguno en
   las otras dos, y admite de margen 0,01 en el disco, 0,5 en el núcleo y 0,005 en la cobertura. Sale con
   1 si algo baja, si falta una celda o si no hay ninguna. */
'use strict';
var fs = require('fs');
function arg(n, d) { var i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }
var MARGEN = { 'disco': 0.01, 'núcleo': 0.5, 'cobertura': 0.005, 'área px': 0 };
var COL = arg('col', Object.keys(MARGEN).join(',')).split(','), K = arg('k', '5,2,1').split(',').map(Number), MIN = +arg('min', 1);
function num(x) { return x === '—' ? null : x === '' ? NaN : Number(x.replace(',', '.')); }   // vacía: celda sin pintar
function lee(f) {
  var d = {}, cab = null;
  fs.readFileSync(f, 'utf8').split('\n').forEach(function (l) {
    var c = l.split('|').map(function (x) { return x.trim(); });
    if (c[1] === 'Objeto') { cab = c.indexOf('pupila') > 0 ? c : null; return; }
    if (!cab || c.length !== cab.length || c[1].indexOf('---') === 0 || / \+\d/.test(c[1])) return;
    if (K.indexOf(num(c[cab.indexOf('pupila')])) < 0) return;
    d[[c[1], c[2], c[3], c[5]].join(', ')] = COL.map(function (n) { return num(c[cab.indexOf(n)]); });
  });
  return d;
}
var a = lee(process.argv[2]), b = lee(process.argv[3]), k = Object.keys(a), mal = [], peor = Infinity;
k.forEach(function (c) {
  if (!b[c]) { mal.push(c + ': falta en B'); return; }
  COL.forEach(function (n, i) {
    var x = a[c][i], y = b[c][i];
    if (x !== x || y !== y) { mal.push(c + ': ' + n + ', sin pintar'); return; }
    if (x === null) return;
    if (y !== null && x > 0) peor = Math.min(peor, y / x);
    if (!(y !== null && y >= x * MIN - MARGEN[n] - 1e-9)) mal.push(c + ': ' + n + ' de ' + x + ' a ' + y);
  });
});
Object.keys(b).forEach(function (c) { if (!a[c]) mal.push(c + ': falta en A'); });
console.log('Signo (' + COL.join(', ') + '; pupila ' + K.join(', ') + '; B ≥ ' + MIN + ' · A): ' + k.length + ' celdas, ' + mal.length + ' fallos, peor B/A ' + peor.toFixed(2) + '.' +
  mal.map(function (m) { return '\n- ' + m; }).join(''));
process.exit(k.length && !mal.length ? 0 : 1);
