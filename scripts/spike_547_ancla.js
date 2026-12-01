#!/usr/bin/env node
/* #547: θ_sep antes y después de pasar radioImagenEstelar a HWHM.
   Antes: thetaSepRadios 1,0 × √((1,22λ/D)² + (seeing/2)²), la fórmula vieja.
   Después: thetaSepHwhm × radioImagenEstelar(D), la de producción.
   Salida guardada en simulador_ocular/docs/validacion/ancla_thetasep_547.txt.
   node scripts/spike_547_ancla.js */
'use strict';
global.window = {};
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../simulador_ocular/resources/js/globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos;
var A = R.config.airyArcsec, S = R.config.seeingArcsec;
function viejo(D) { return Math.hypot(A / D, S / 2); }

console.log('seeing ' + S + '″, thetaSepHwhm ' + C.config.thetaSepHwhm);
console.log('457 mm: radio viejo ' + viejo(457).toFixed(4) + '″, HWHM ' +
  R.radioImagenEstelar(457).toFixed(4) + '″, cociente ' + (viejo(457) / R.radioImagenEstelar(457)).toFixed(4));
console.log('D (mm) | θ_sep viejo (″) | θ_sep nuevo (″) | diferencia');
[457, 200, 114, 70].forEach(function (D) {
  var n = C.config.thetaSepHwhm * R.radioImagenEstelar(D);
  console.log(D + ' | ' + viejo(D).toFixed(3) + ' | ' + n.toFixed(3) + ' | ' +
    (100 * (n / viejo(D) - 1)).toFixed(2) + ' %');
});
// La FWHM del telescopio que usan ps1ThetaAdd (bitacora-ps1.js) y lib_psf_parche.
console.log('\nFWHM del telescopio, 2·radioImagenEstelar (PS1 y parche PSF)');
console.log('D (mm) | antes (″) | ahora (″)');
[457, 200, 114, 70].forEach(function (D) {
  console.log(D + ' | ' + (2 * viejo(D)).toFixed(3) + ' | ' + (2 * R.radioImagenEstelar(D)).toFixed(3));
});
