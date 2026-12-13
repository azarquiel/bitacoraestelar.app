#!/usr/bin/env node
/* #737 · La completitud `c` sabe con qué release se dibuja el campo (ADR 0053).

   Por la interfaz pública (pob.completitud, pob.sinteticas, pintarCumulo):
     1  con release 'dr4', c usa k_DR4 (config.gaiaCrowdingKDr4); sin release o
        con 'dr3', la c de hoy (k = 75), número a número.
     2  sinteticas({release: 'dr4'}) sale de la c de DR4; sin release, idéntica
        a la de hoy (misma semilla, mismas filas).
     3  pintarCumulo: un campo cuyas filas traen release = 'dr4' llega a la c de
        DR4; el mismo campo sin marca, a la de DR3.

   node scripts/test_completitud_release.js */
'use strict';

global.window = {};
global.document = undefined;
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../simulador_ocular/resources/js/globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos;

var fallos = 0;
function ok(cond, msg) {
  if (cond) console.log('  ok   ' + msg);
  else { fallos++; console.error('  FALLA ' + msg); }
}

var M13 = C.fichaDeFila(global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === 'NGC 6205'; })[0]);
var pob = C.poblacion(M13);
var K3 = C.config.gaiaCrowdingK, K4 = C.config.gaiaCrowdingKDr4;

console.log('0  k por release en config');
ok(K3 === 75, 'k_DR3 = 75 (ADR 0039, sin tocar): ' + K3);
ok(typeof K4 === 'number' && K4 > 0, 'k_DR4 existe: ' + K4);

// La c "a mano" con un k dado: la de hoy cambiando solo el k global.
function cConK(k, m, r) {
  var g = C.config.gaiaCrowdingK;
  C.config.gaiaCrowdingK = k;
  try { return pob.completitud(m, r); } finally { C.config.gaiaCrowdingK = g; }
}

console.log('1  c(m, r, ·, release)');
var malla = [];
[14, 16, 17, 18, 19, 20].forEach(function (m) { [5, 20, 60, 200, 600].forEach(function (r) { malla.push([m, r]); }); });
var hoy = malla.map(function (p) { return cConK(75, p[0], p[1]); });
ok(malla.every(function (p, i) { return pob.completitud(p[0], p[1]) === hoy[i]; }), 'sin release = la c de hoy');
ok(malla.every(function (p, i) { return pob.completitud(p[0], p[1], undefined, 'dr3') === hoy[i]; }), "'dr3' = la c de hoy");
ok(malla.every(function (p) { return pob.completitud(p[0], p[1], undefined, 'dr4') === cConK(K4, p[0], p[1]); }), "'dr4' = la c con k_DR4");
// Con un k_DR4 distinto de 75 la rama se ve: en el núcleo, a G 17, la c cambia.
var g4 = C.config.gaiaCrowdingKDr4;
C.config.gaiaCrowdingKDr4 = 30;
ok(pob.completitud(17, 20, undefined, 'dr4') > pob.completitud(17, 20), 'k_DR4 = 30 sube c en el núcleo (signo físico, ADR 0053)');
C.config.gaiaCrowdingKDr4 = g4;

console.log('2  sinteticas({release})');
function firma(l) { return l.map(function (e) { return e.slice(0, 3).join(','); }).join(';'); }
var s0 = pob.sinteticas({ ra: M13.ra, dec: M13.dec });
var s3 = pob.sinteticas({ ra: M13.ra, dec: M13.dec, release: 'dr3' });
ok(firma(s0) === firma(s3), "sin release = 'dr3' (" + s0.length + ' sintéticas)');
C.config.gaiaCrowdingKDr4 = 30;
var s4 = pob.sinteticas({ ra: M13.ra, dec: M13.dec, release: 'dr4' });
var s0b = pob.sinteticas({ ra: M13.ra, dec: M13.dec });
C.config.gaiaCrowdingKDr4 = g4;
ok(s4.length < s0.length, "'dr4' con k_DR4 = 30 da menos sintéticas: " + s4.length + ' < ' + s0.length);
ok(firma(s0b) === firma(s0), 'k_DR4 no toca la realización de DR3');

console.log('3  pintarCumulo: la release llega desde las filas');
function filas(dr4) {
  // Un catálogo mínimo: dos filas en el campo, con o sin la marca de DR4.
  return [[M13.ra, M13.dec + 0.05, 12.5, 1.2], [M13.ra + 0.05, M13.dec, 13.0, 1.0]].map(function (f) {
    if (dr4) f.release = 'dr4';
    return f;
  });
}
// Espía sobre la población que usa pintarCumulo (la cacheada): qué release le llega.
var pobR = C.poblacionCacheada(M13, 0), sintOrig = pobR.sinteticas, vistas = [];
pobR.sinteticas = function (op) { vistas.push(op && op.release); return sintOrig.apply(this, arguments); };
function releasePintada(dr4) {
  vistas = [];
  R.pintarCumulo(new Float32Array(64 * 64), M13, {
    ra0: M13.ra, dec0: M13.dec, arcmin: 20, size: 64, apertura: 200, estrellas: filas(dr4), realization: 0,
    cielo: { pupilaSalida: 2, pupilaOjo: 7, sqm: 21.5, transmision: 0.9, aumentos: 100, perceptual: true }
  });
  return vistas;
}
var v4 = releasePintada(true), v3 = releasePintada(false);
pobR.sinteticas = sintOrig;
ok(v4.length > 0 && v4.every(function (r) { return r === 'dr4'; }), "filas DR4 → sinteticas con release 'dr4': " + JSON.stringify(v4));
ok(v3.length > 0 && v3.every(function (r) { return r === undefined; }), 'filas sin marca → sinteticas sin release (la c de DR3): ' + JSON.stringify(v3));

if (fallos) { console.error(fallos + ' fallo(s)'); process.exit(1); }
console.log('todo ok');
