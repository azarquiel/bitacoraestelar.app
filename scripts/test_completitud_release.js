#!/usr/bin/env node
/* #737 · La completitud `c` sabe con qué release se dibuja el campo (ADR 0053).

   Por la interfaz pública (pob.completitud, pob.sinteticas, pintarCumulo):
     1  con release 'dr4', c usa k_DR4 (config.gaiaCrowdingKDr4); sin release o
        con 'dr3', la c de hoy (k = 75), número a número.
     2  sinteticas({release: 'dr4'}) sale de la c de DR4; sin release, idéntica
        a la de hoy (misma semilla, mismas filas).
     3  pintarCumulo: un campo cuyas filas traen release = 'dr4' llega a la c de
        DR4; el mismo campo sin marca, a la de DR3. Si la marca la trae la LISTA
        (catálogo servido de DR4), no se pide ninguna sintética (ADR 0066).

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
function releasePintada(estrellas) {
  vistas = [];
  R.pintarCumulo(new Float32Array(64 * 64), M13, {
    ra0: M13.ra, dec0: M13.dec, arcmin: 20, size: 64, apertura: 200, estrellas: estrellas, realization: 0,
    cielo: { pupilaSalida: 2, pupilaOjo: 7, sqm: 21.5, transmision: 0.9, aumentos: 100, perceptual: true }
  });
  return vistas;
}
function servida(l) { l.release = 'dr4'; return l; }
var v4 = releasePintada(filas(true)), v3 = releasePintada(filas(false)), v0 = releasePintada([]);
var vLista = releasePintada(servida(filas(true))), vVacia = releasePintada(servida([]));
pobR.sinteticas = sintOrig;
ok(v4.length > 0 && v4.every(function (r) { return r === 'dr4'; }), "filas DR4 → sinteticas con release 'dr4': " + JSON.stringify(v4));
ok(v3.length > 0 && v3.every(function (r) { return r === 'dr3'; }), "filas sin marca → sinteticas con release 'dr3' (ADR 0054): " + JSON.stringify(v3));
ok(vLista.length === 0 && vVacia.length === 0, 'lista servida de DR4 → ninguna sintética, tampoco con la vista vacía (ADR 0066)');
ok(v0.length > 0 && v0.every(function (r) { return r === 'dr3'; }), 'vista vacía sin release → las sintéticas de siempre: ' + JSON.stringify(v0));

console.log('4  tabla M10 (ADR 0054)');
// Fixture de S: dos funciones de gaiaunlimited 7472a9a (dr4_735/fixture_s.txt).
[[16.5, 17.2, 0.863887], [17.5, 19.0, 0.978768], [20.5, 21.1, 0.998197]].forEach(function (t) {
  ok(Math.abs(C.selTCG(t[0], t[1]) - t[2]) < 1e-6, 'S(' + t[0] + ' | ' + t[1] + ') = ' + t[2]);
});
// Tabla de mentira (no la de un par juzgado): M10 y f_rel lineales en r, una sola celda de G.
global.window.BitacoraM10 = { 'NGC 6205': { dr3: { centros: [0.1, 1], m10: [17, 21], bordesG: [], fRel: [[0.5], [1]] } } };
var rh = M13.rh * 60, cCampo = function (m) { return 1 / (1 + Math.pow(10, (m - C.config.gaiaM50) / C.config.gaiaAncho)); };
var gDe = function (m) { return m + R.gMenosV(C.config.bprpSecuencia); };
var mT = 19, rT = 0.55 * rh, gT = gDe(mT);   // a medio camino: M10 19, f_rel 0,75
var esperado = Math.min(1, 0.75 * Math.min(cCampo(mT), C.selTCG(gT, 19)));
ok(Math.abs(pob.completitud(mT, rT, undefined, 'dr3') - esperado) < 1e-9, 'con tabla: c = min(1, f_rel·min(c_campo, S)) interpolada en r: ' + esperado.toFixed(4));
ok(pob.completitud(mT, rT, undefined, 'dr4') === cConK(K4, mT, rT), 'par sin tabla (dr4) = la c de hoy');
ok(pob.completitud(mT, rT) === hoy[0] || pob.completitud(mT, rT) === cConK(75, mT, rT), 'sin release = la c de hoy aunque haya tabla');
ok(pob.completitud(mT, 0, undefined, 'dr3') === pob.completitud(mT, 0.05 * rh, undefined, 'dr3'), 'constante por dentro del primer centro');
delete global.window.BitacoraM10;

if (fallos) { console.error(fallos + ' fallo(s)'); process.exit(1); }
console.log('todo ok');
