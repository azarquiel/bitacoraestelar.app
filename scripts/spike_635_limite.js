#!/usr/bin/env node
/* Spike #635 · Límite del campo abierto de la completitud de Gaia contra la
   Tabla A.1 de Fabricius, en las celdas sin crowding (conjuntoCampoAbierto de
   scripts/test_completitud_fabricius.js). Solo mide; no cambia CFG.
     node scripts/spike_635_limite.js --conjunto   el conjunto y el caso malo (20 / 0,4)
     node scripts/spike_635_limite.js --ajuste     barrido de gaiaM50 × gaiaAncho, mínimo rms
   ADR 0039 (#635). */
var fs = require('fs'), path = require('path');
var src = fs.readFileSync(path.join(__dirname, 'test_completitud_fabricius.js'), 'utf8')
  .replace(/require\('\.\.\//g, "require('" + path.join(__dirname, '..') + '/');
eval(src.slice(src.indexOf("'use strict';") + 13, src.indexOf('ok(filas.length')));
var claves = conjuntoCampoAbierto();
function mideCon(m50, ancho) {
  return conCfg({ gaiaM50: m50, gaiaAncho: ancho }, function () {
    var d = enConjunto(claves).map(function (x) { return x.mod - x.tab; });
    return { sesgo: media(d), rms: rms(d), n: d.length };
  });
}
function cifra(r) { return 'sesgo ' + r.sesgo.toFixed(2) + ', rms ' + r.rms.toFixed(2) + ' puntos (' + r.n + ' celdas)'; }

if (process.argv.includes('--conjunto')) {
  var porBin = {}, porReg = {};
  Object.keys(claves).forEach(function (k) {
    var p = k.split(' '), g = (G0 + +p[2]) + '-' + (G0 + +p[2] + 2);
    porBin[g] = (porBin[g] || 0) + 1; porReg[p[1]] = (porReg[p[1]] || 0) + 1;
  });
  console.log('conjunto: ' + Object.keys(claves).length + ' celdas, de ' + Object.keys(porReg).length + ' regiones', porReg);
  console.log('por bin de G:', porBin);
  console.log('caso malo (gaiaM50 20, gaiaAncho 0,4): ' + cifra(mideCon(20, 0.4)));
}
if (process.argv.includes('--ajuste')) {
  // shortcut: rejilla fija de 0,02 mag, refinar si el mínimo cae en un borde.
  var mejor = null;
  for (var m50 = 19; m50 <= 21.001; m50 += 0.02) for (var a = 0.1; a <= 1.501; a += 0.02) {
    var r = mideCon(m50, a);
    if (!mejor || r.rms < mejor.r.rms) mejor = { m50: m50, a: a, r: r };
  }
  console.log('rejilla gaiaM50 19-21 × gaiaAncho 0,1-1,5, pasos 0,02');
  console.log('mínimo rms: gaiaM50 ' + mejor.m50.toFixed(2) + ', gaiaAncho ' + mejor.a.toFixed(2) + ': ' + cifra(mejor.r));
  console.log('caso malo (20 / 0,4): ' + cifra(mideCon(20, 0.4)));
}
