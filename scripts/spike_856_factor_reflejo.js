#!/usr/bin/env node
/* ADR 0069, enmienda: por cuánto multiplica la ley el contraste de la luz débil, sin realce,
   si la pantalla refleja otra cosa que FOT.REFLEJO_PANTALLA: (Lb + ρ ley) / (Lb + ρ pantalla).
   SQM 21, T 0,9, D 200.
     node scripts/spike_856_factor_reflejo.js */
'use strict';
var path = require('path'), RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'scripts/lib_lienzo_software.js')).instalar();
require(path.join(RAIZ, 'resources/js/bitacora-gaia-render.js'));
var R = window.BitacoraGaiaRender, LEY = R.fot.REFLEJO_PANTALLA, BLANCO = Math.pow(10, -0.4 * R.fot.SB_CIELO_BLANCO);
/* Sin reflejo, norma IEC 61966-2-1 (0,2 cd/m² sobre 80) y oficina de su anexo D (5,57 sobre 80). */
var PANTALLAS = [0, 0.2 / 80, 5.57 / 80];
function es(x, d) { return x.toFixed(d).replace('.', ','); }
console.log('| Pupila | Lb | ' + PANTALLAS.map(function (r) { return 'ρ ' + es(r, 4); }).join(' | ') + ' |');
console.log('|---|---|---|---|---|');
[5, 2, 1].forEach(function (p) {
  var c = R.ctxFotometrico({ pupilaSalida: p, pupilaOjo: 7, sqm: 21, transmision: 0.9, aumentos: 200 / p, perceptual: true });
  var Lb = c.Fcielo * c.dim * c.T / BLANCO;
  console.log('| ' + p + ' mm | ' + es(Lb, 5) + ' | ' + PANTALLAS.map(function (r) { return es((Lb + LEY) / (Lb + r), 2); }).join(' | ') + ' |');
});
