#!/usr/bin/env node
/* Dos ADR del mismo docs/adr/ no comparten número (docs/CONVENTIONS.md,
   «Nombre y numeración»). Los repetidos que ya existen se quedan como están
   («no se renumera nada»); un repetido nuevo pone esto en rojo.
   Retro de #785: dos ramas en paralelo cogieron el mismo «siguiente libre»
   (dos 0054); nadie lo vio hasta fusionar, y hubo que renumerar.
   Como main exige la rama al día, la PR que llega segunda sale en rojo.

   node scripts/test_adr_numeracion.js */
'use strict';
var cp = require('child_process'), path = require('path');
var RAIZ = path.join(__dirname, '..');

// Repetidos heredados: ruta del número → cuántos ficheros lo llevan hoy.
var HEREDADOS = {
  'simulador_ocular/docs/adr/0015': 2, 'simulador_ocular/docs/adr/0018': 2,
  'simulador_ocular/docs/adr/0030': 2
};

var cuenta = {};
cp.execFileSync('git', ['ls-files', '-z', '*docs/adr/*.md'], { cwd: RAIZ, encoding: 'utf8' })
  .split('\0').forEach(function (f) {
    var m = /^(.*docs\/adr)\/(\d{4})-[^/]*\.md$/.exec(f);
    if (m) cuenta[m[1] + '/' + m[2]] = (cuenta[m[1] + '/' + m[2]] || 0) + 1;
  });

var nuevos = Object.keys(cuenta).filter(function (k) { return cuenta[k] > (HEREDADOS[k] || 1); });
nuevos.forEach(function (k) { console.error('     ' + k + ': ' + cuenta[k] + ' ficheros; usa el siguiente libre del README de su ámbito'); });
// Autocomprobación: el filtro ve los heredados (si no, no vería nada).
var vistos = Object.keys(HEREDADOS).every(function (k) { return cuenta[k] >= 2; });
if (nuevos.length || !vistos) {
  console.error('  FALLA ' + (nuevos.length ? nuevos.length + ' número(s) de ADR repetido(s)' : 'no se ven los repetidos heredados: ¿cambió la ruta de los ADR?'));
  process.exit(1);
}
console.log('  ok   ' + Object.keys(cuenta).length + ' números de ADR, ninguno repetido de nuevo');
console.log('\ntodo ok');
