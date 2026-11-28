#!/usr/bin/env node
/* Spike #635 · Límite del campo abierto de la completitud de Gaia contra la
   Tabla A.1 de Fabricius, en las celdas sin crowding (conjuntoCampoAbierto de
   scripts/test_completitud_fabricius.js). Solo mide; no cambia CFG.
     node scripts/spike_635_limite.js --conjunto   el conjunto y el caso malo (20 / 0,4)
     node scripts/spike_635_limite.js --ajuste     barrido de gaiaM50 × gaiaAncho, mínimo rms (≈ 4 min)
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
  // Gruesa a 0,1 y fina a 0,02 alrededor del mínimo: la rejilla entera a 0,02 son 55 min.
  function barre(m0, m1, a0, a1, paso) {
    var mejor = null;
    for (var m50 = m0; m50 <= m1 + 1e-9; m50 += paso) for (var a = a0; a <= a1 + 1e-9; a += paso) {
      if (a <= 0) continue;
      var r = mideCon(m50, a);
      if (!mejor || r.rms < mejor.r.rms) mejor = { m50: m50, a: a, r: r };
    }
    return mejor;
  }
  var g = barre(19, 21, 0.1, 1.5, 0.1);
  console.log('gruesa (gaiaM50 19-21 × gaiaAncho 0,1-1,5, paso 0,1): gaiaM50 ' + g.m50.toFixed(2) + ', gaiaAncho ' + g.a.toFixed(2) + ': ' + cifra(g.r));
  var borde = g.m50 < 19.05 || g.m50 > 20.95 || g.a < 0.15 || g.a > 1.45;
  if (borde) console.log('AVISO: el mínimo grueso cae en un borde de la rejilla');
  var f = barre(g.m50 - 0.1, g.m50 + 0.1, g.a - 0.1, g.a + 0.1, 0.02);
  console.log('fina (±0,1, paso 0,02): gaiaM50 ' + f.m50.toFixed(2) + ', gaiaAncho ' + f.a.toFixed(2) + ': ' + cifra(f.r));
  console.log('caso malo (20 / 0,4): ' + cifra(mideCon(20, 0.4)));
}
