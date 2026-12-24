#!/usr/bin/env node
/* ADR 0068, listón de signo: sin luz difusa debajo, disco, núcleo y cobertura no bajan respecto a hoy.
     node scripts/spike_856_signo.js <salida del arnés, hoy> <salida del arnés, ley>
   Sale con 1 si alguna celda baja, si falta alguna o si no hay ninguna. Lee las cifras impresas, con dos
   decimales en disco y cobertura y ninguno en el núcleo. */
'use strict';
var fs = require('fs');
function lee(f) {
  var d = {};
  fs.readFileSync(f, 'utf8').split('\n').forEach(function (l) {
    var c = l.split('|').map(function (x) { return x.trim(); });
    if (c.length < 19 || c[1] === 'Objeto' || c[1].indexOf('---') === 0 || / \+\d/.test(c[1])) return;
    d[[c[1], c[2], c[3], c[5]].join(', ')] = [c[8], c[9], c[11]].map(function (x) { return x === '—' ? null : Number(x.replace(',', '.')); });
  });
  return d;
}
var hoy = lee(process.argv[2]), ley = lee(process.argv[3]), k = Object.keys(hoy), mal = [];
k.forEach(function (c) {
  if (!ley[c]) { mal.push(c + ': falta en la ley'); return; }
  ['disco', 'núcleo', 'cobertura'].forEach(function (n, i) {
    var a = hoy[c][i], b = ley[c][i];
    if (a !== null && !(b !== null && b >= a - [0.01, 0.5, 0.005][i] - 1e-9)) mal.push(c + ': ' + n + ' ' + a + ' a ' + b);
  });
});
Object.keys(ley).forEach(function (c) { if (!hoy[c]) mal.push(c + ': falta en hoy'); });
console.log('Signo: ' + k.length + ' celdas, ' + mal.length + ' fallos.' + mal.map(function (m) { return '\n- ' + m; }).join(''));
process.exit(k.length && !mal.length ? 0 : 1);
