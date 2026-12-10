#!/usr/bin/env node
/* #721 · k de la completitud de Gaia por régimen (ADR 0051), por la interfaz
   pública de BitacoraCumulos.poblacion: kGaia, gRegimen y completitud.

   node scripts/test_completitud_regimen.js */
'use strict';
var F = require('./fabricius_tabla.js');
var C = F.C, conCfg = F.conCfg;

var fallos = 0;
function ok(cond, msg) {
  if (cond) console.log('  ok   ' + msg);
  else { fallos++; console.error('  FALLA ' + msg); }
}
function pob(nombre) {
  return C.poblacion(C.fichaDeFila(global.window.BITACORA_GLOBULARES.filter(function (x) { return x[0] === nombre; })[0]));
}
var RADIOS = []; for (var r = 0.5; r <= 600; r += 0.5) RADIOS.push(r);

// Sin k denso, un solo k: la completitud es la de siempre en todo radio.
conCfg({ gaiaCrowdingKDenso: null }, function () {
  var p = pob('NGC 6205');
  ok(RADIOS.every(function (r) { return p.kGaia(r) === C.config.gaiaCrowdingK; }), 'sin k denso, kGaia = ' + C.config.gaiaCrowdingK + ' en todo radio');
});

conCfg({ gaiaCrowdingKDenso: 50 }, function () {
  var p = pob('NGC 6205'), g0 = C.config.gaiaGRegimen, w = C.config.gaiaRampaRegimen, kc = C.config.gaiaCrowdingK;
  var denso = RADIOS.filter(function (r) { return p.gRegimen(r) <= g0 - w / 2; });
  var campo = RADIOS.filter(function (r) { return p.gRegimen(r) >= g0 + w / 2; });
  ok(denso.length > 0 && denso.every(function (r) { return Math.abs(p.kGaia(r) - 50) < 1e-9; }),
     'G_reg ≤ ' + (g0 - w / 2) + ': k = 50 (' + denso.length + ' radios de M13)');
  ok(campo.length > 0 && campo.every(function (r) { return p.kGaia(r) === kc; }),
     'G_reg ≥ ' + (g0 + w / 2) + ': k = ' + kc + ' (' + campo.length + ' radios)');
  // Continuidad (invariante 7): sin saltos de k entre radios a 0,5″.
  var salto = 0;
  for (var i = 1; i < RADIOS.length; i++) salto = Math.max(salto, Math.abs(Math.log(p.kGaia(RADIOS[i]) / p.kGaia(RADIOS[i - 1]))));
  ok(salto < 0.05, 'k continuo en r: mayor salto entre radios a 0,5″ ' + (100 * salto).toFixed(2) + ' % (< 5 %)');
  // Signo: bajar k en el núcleo sube c; fuera del régimen no la toca.
  var rNuc = denso[denso.length - 1], rFuera = campo[0];
  var cNuc = p.completitud(16.5, rNuc), cFuera = p.completitud(16.5, rFuera);
  var base = conCfg({ gaiaCrowdingKDenso: null }, function () { return [p.completitud(16.5, rNuc), p.completitud(16.5, rFuera)]; });
  ok(cNuc > base[0], 'núcleo (' + rNuc + '″): c sube de ' + base[0].toExponential(2) + ' a ' + cNuc.toExponential(2));
  ok(cFuera === base[1], 'fuera del régimen (' + rFuera + '″): c igual que con un solo k');
});

if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
console.log('\ntodo ok');
