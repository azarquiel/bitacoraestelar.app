#!/usr/bin/env node
/* #716 · Cifras del ADR 0049 que salen de la forma de main (sin gaiaAnchoCrowding):
   las celdas «core» de M13 y NGC 6752 en la Tabla A.1, y A / B del test de #595
   (todas las G) con k = 75 y k = 50.

   node scripts/spike_716_main.js > simulador_ocular/docs/validacion/dr4_716/main.txt */
'use strict';
var F = require('./fabricius_tabla.js');
console.log('Tabla A.1, región core, modelo de main (k = 75) frente a la tabla (puntos):');
F.filas.forEach(function (t) {
  if (t.n !== 'NGC6205' && t.n !== 'NGC6752') return;
  F.celdas(t).forEach(function (x) {
    if (x.reg === 'core') console.log('   ' + t.n + '  G' + (F.G0 + x.b) + '-' + (F.G0 + x.b + 2) + '   modelo ' + x.mod.toFixed(1).padStart(5) + '   tabla ' + x.tab);
  });
});
console.log('\nA y B de test_completitud_fabricius.js (todas las G), forma de main:');
[75, 50].forEach(function (k) {
  F.conCfg({ gaiaCrowdingK: k }, function () {
    var resto = [], m13 = [];
    F.filas.forEach(function (t) { var d = F.diferencias(t); if (t.n === 'NGC6205') m13 = d; else resto = resto.concat(d); });
    console.log('   k ' + k + ':  A ' + F.media(resto).toFixed(2) + ' (' + resto.length + ' celdas, listón ±3)   B ' + F.rms(m13).toFixed(1) + ' (listón ≤ 10)');
  });
});
