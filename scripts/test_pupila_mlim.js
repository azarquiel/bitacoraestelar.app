#!/usr/bin/env node
/* #549: con la pupila de salida mayor que la del ojo, mlim cae lo que recorta
   la pupila, 5·log10(d/P_eye), y nada más (ADR 0043, P1: se mide en mlim).
   El esperado sale de fuera del código: la apertura efectiva D·P_eye/d en la
   Ec. 6 con el fondo congelado en d = P_eye.

   node scripts/test_pupila_mlim.js */
'use strict';
var path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'resources', 'js', 'bitacora-gaia-render.js'));
var R = global.window.BitacoraGaiaRender;

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) console.log('  ok   ' + etiqueta);
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}

// Equipo de referencia de la épica #543.
var D = 200, P = 7, T = 0.8;
function mlim(d, sqm) {
  return R.magLimite({ apertura: D, aumentos: D / d, transmision: T, sqm: sqm, pupilaOjo: P });
}
function fondo(d, sqm) {
  return R.fondoMagLimite({ apertura: D, aumentos: D / d, transmision: T, sqm: sqm, pupilaOjo: P });
}

console.log('Criterio 1: Δmlim = −5·log10(d/7) ± 0,05 mag con d > P_eye (sqm 21):');
[8, 9.17, 10.8].forEach(function (d) {
  var dm = mlim(d, 21) - mlim(P, 21), esp = -5 * Math.log10(d / P);
  ok(Math.abs(dm - esp) <= 0.05, 'd ' + d + ': Δmlim ' + dm.toFixed(3) + ' frente a ' + esp.toFixed(3) + ' (main: error −0,16 a −0,21)');
});

console.log('Criterio 4: el fondo no se mueve con d > P_eye:');
[8, 9.17, 10.8].forEach(function (d) {
  ok(Math.abs(fondo(d, 21) - fondo(P, 21)) < 1e-9, 'd ' + d + ': SB0T ' + fondo(d, 21).toFixed(3) + ' = el de d = P_eye');
  // El fondo que pinta el render (SBe) sigue saturado en sqm − 2,5·log10(T).
  var sbe = R.ctxFotometrico({ pupilaSalida: d, pupilaOjo: P, sqm: 21, transmision: T, aumentos: D / d }).SBe;
  ok(Math.abs(sbe - (21 - 2.5 * Math.log10(T))) < 1e-9, 'd ' + d + ': SBe del render ' + sbe.toFixed(3) + ' = sqm − 2,5·log10(T)');
});

/* Criterio 3, opción 2: con d ≤ P_eye mlim no cambia (0,000). Valores de main
   antes del cambio, incluido un cielo oscuro (sqm 26) donde el corte de Crumey
   (d0 > P_eye) congela el fondo: un max mal ordenado lo deshacía. */
console.log('Criterio 3: con d ≤ P_eye, mlim igual que en main:');
var MAIN = [
  [21, 7, 13.29224], [21, 6.67, 13.34753], [21, 2, 14.51659], [21, 0.42, 14.89303],
  [26, 7, 15.10963], [26, 2, 15.10963], [26, 0.42, 15.10963]
];
MAIN.forEach(function (c) {
  var v = mlim(c[1], c[0]);
  ok(Math.abs(v - c[2]) < 5e-5, 'sqm ' + c[0] + ', d ' + c[1] + ': ' + v.toFixed(5) + ' frente a ' + c[2]);
});

if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
console.log('\nTodo bien.');
