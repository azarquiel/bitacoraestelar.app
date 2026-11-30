#!/usr/bin/env node
/* #660 · La casilla «Halo de los globulares» apaga el campo estadístico.

   Con `campoEstadistico: false`, pintarCumulo no deposita luz en `difuso` ni marca la
   máscara difusa, pero devuelve las mismas estrellas dibujadas: el mando quita
   el velo, no el cúmulo. Marco lineal (antes de pintarFot).

   Lo que se comprueba, en M13 con 200 mm a 100×:
     1. Encendido (por defecto): el campo pinta luz y marca máscara (no vacuo).
     2. Apagado: suma de `difuso` = 0 y ningún píxel de máscara marcado.
     3. Apagado: las estrellas son las mismas, en el mismo orden.
     4. El mando del módulo (`campoEstadistico`) arranca en true y se puede cambiar.

   node scripts/test_campo_estadistico_apagado.js */
'use strict';

global.window = {};
global.document = undefined;
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../simulador_ocular/resources/js/globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var R = global.window.BitacoraGaiaRender;

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) console.log('  ok   ' + etiqueta);
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}

var e = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === 'NGC 6205'; })[0];
var M13 = { id: e[0], ra: e[2], dec: e[3], rc: e[4], rh: e[5], c: e[6], muV0: e[7], Vt: e[8], dkpc: e[9],
  ebv: e[10], feh: e[11], elip: e[12], pa: null, trager: e[13] || null };
var D = 200, MAG = 100, SQM = 21, ARC = 40, SIZE = 240;
var mlim = R.magLimite({ apertura: D, aumentos: MAG, transmision: 0.9, sqm: SQM, pupilaOjo: 7 });
var cos0 = Math.cos(M13.dec * Math.PI / 180);
// Filas de catálogo de 2′ a 8′, G 11-13: el equipo las resuelve y deben salir.
var catalogo = [];
for (var k = 0; k < 200; k++) {
  var r = 2 + 6 * ((k * 0.618034) % 1), ang = k * 2.39996;
  catalogo.push([M13.ra + r / 60 * Math.cos(ang) / cos0, M13.dec + r / 60 * Math.sin(ang),
    11 + 2 * ((k * 0.414214) % 1), null]);
}

function pintar(campo) {
  var cielo = { pupilaSalida: D / MAG, pupilaOjo: 7, sqm: SQM, transmision: 0.9, aumentos: MAG, perceptual: true };
  var difuso = new Float32Array(SIZE * SIZE);
  var o = { ra0: M13.ra, dec0: M13.dec, arcmin: ARC, size: SIZE, cielo: cielo, apertura: D, estrellas: catalogo, mlim: mlim };
  if (campo !== undefined) o.campoEstadistico = campo;
  var cum = R.pintarCumulo(difuso, M13, o);
  var suma = 0, marcados = 0, mask = cielo.difusoMask;
  for (var i = 0; i < difuso.length; i++) {
    suma += difuso[i];
    if (mask && mask[i] >= 0) marcados++;
  }
  return { suma: suma, marcados: marcados, estrellas: cum.estrellas, difuso: difuso, mask: mask };
}

function igualBits(a, b) {
  if (a.length !== b.length) return false;
  for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

var on = pintar(), off = pintar(false), onExplicito = pintar(true);
// Encendido = ruta de main: sin el parámetro, como llamaba main.
ok(igualBits(onExplicito.difuso, on.difuso) && igualBits(onExplicito.mask, on.mask) &&
  JSON.stringify(onExplicito.estrellas) === JSON.stringify(on.estrellas),
  'encendido explícito: difuso, máscara y estrellas idénticos bit a bit a la llamada sin parámetro');
console.log('encendido: Σdifuso ' + on.suma.toExponential(3) + ', máscara ' + on.marcados + ' px, ' + on.estrellas.length + ' estrellas');
console.log('apagado:   Σdifuso ' + off.suma.toExponential(3) + ', máscara ' + off.marcados + ' px, ' + off.estrellas.length + ' estrellas');
ok(on.suma > 0 && on.marcados > 0, 'encendido: el campo pinta luz y marca máscara (no vacuo)');
ok(off.suma === 0, 'apagado: Σdifuso = 0');
ok(off.marcados === 0, 'apagado: ningún píxel de máscara marcado');
ok(on.estrellas.length > 0 && JSON.stringify(off.estrellas) === JSON.stringify(on.estrellas),
  'apagado: mismas estrellas dibujadas');

ok(R.campoEstadistico === true, 'campoEstadistico arranca encendido');
R.campoEstadistico = false;
ok(R.campoEstadistico === false, 'campoEstadistico se apaga');
R.campoEstadistico = true;

if (fallos) { console.error(fallos + ' fallos'); process.exit(1); }
console.log('test_campo_estadistico_apagado: todo ok');
