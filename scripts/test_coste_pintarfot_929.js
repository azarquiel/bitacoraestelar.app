#!/usr/bin/env node
/* #929 · pintarFot no repite cuentas: un píxel sin luz no gasta logaritmos ni
   potencias, y la luz difusa se convierte una vez, no una por canal.
   Cuenta llamadas a Math, no tiempos: el tiempo depende de la máquina
   (scripts/medir_coste_chrome.js).

   node scripts/test_coste_pintarfot_929.js */
'use strict';

global.window = {};
// Desenfoque identidad, como en test_glow_luminancia_780.js.
global.document = { createElement: function () {
  var el = { px: null };
  el.getContext = function () {
    return {
      createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
      putImageData: function (d) { el.px = d.data; },
      drawImage: function (src) { el.px = src.px; },
      getImageData: function () { return { data: el.px }; }
    };
  };
  return el;
} };
require('../resources/js/bitacora-gaia-render.js');
var R = global.window.BitacoraGaiaRender;

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) console.log('  ok   ' + etiqueta);
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}

var CARAS = ['log', 'log10', 'log2', 'log1p', 'pow', 'exp', 'expm1'], cuenta = 0;
CARAS.forEach(function (k) {
  var original = Math[k];
  Math[k] = function (a, b) { cuenta++; return original(a, b); };
});

// Llamadas por píxel: la diferencia entre dos tamaños quita las que se hacen una vez por render.
function porPixel(M, F, conEstrellas, nivelEstrella, luzCruz) {
  function llamadas(SIZE) {
    var n = SIZE * SIZE, capa = null;
    if (conEstrellas) { capa = new Float32Array(n * 3).fill(nivelEstrella || 0); capa.cruz = new Float32Array(n * 3).fill(luzCruz || 0); }
    var ctx = { canvas: { width: SIZE, height: SIZE },
                createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
                putImageData: function () {} };
    var cielo = { pupilaSalida: 200 / M, pupilaOjo: 7, sqm: 21, transmision: 0.8, aumentos: M, perceptual: true };
    cuenta = 0;
    R.pintarFot(new Float32Array(n).fill(F), ctx, cielo, capa, 30);
    return cuenta;
  }
  return (llamadas(16) - llamadas(8)) / (16 * 16 - 8 * 8);
}

var c30 = R.ctxFotometrico({ pupilaSalida: 200 / 30, pupilaOjo: 7, sqm: 21, transmision: 0.8, aumentos: 30, perceptual: true });
var c200 = R.ctxFotometrico({ pupilaSalida: 1, pupilaOjo: 7, sqm: 21, transmision: 0.8, aumentos: 200, perceptual: true });
ok(c30.FcieloEstrella === c30.FcieloPintado && c200.FcieloEstrella !== c200.FcieloPintado,
   'los dos casos cubren un solo cielo (30×) y dos cielos (200×)');

[30, 200].forEach(function (M) {
  var vacio = porPixel(M, 0, true);
  ok(vacio === 0, M + '×, píxel sin luz: ' + vacio + ' logaritmos y potencias (0)');
  var niebla = 3 * c30.Fcielo, tres = porPixel(M, niebla, true), uno = porPixel(M, niebla, false);
  ok(uno > 0 && tres === uno, M + '×, niebla sin estrella: ' + tres + ' con tres canales, igual que con uno (' + uno + ')');
  // Por canal, una cuenta para pasar la estrella a flujo y otra para volver a niveles.
  var estrella = porPixel(M, 0, true, 40);
  ok(estrella === 6, M + '×, estrella sin luz difusa: ' + estrella + ' (6, ninguna por la luz difusa que no hay)');
});
// Por canal: la estrella a flujo, la cruz sobre el cielo y a flujo (2), y la suma a niveles.
var cruzada = porPixel(30, 0, true, 40, 1);
ok(cruzada === 12, '30×, cruz sobre estrella: ' + cruzada + ' (12, sin pasar la estrella a niveles para volver)');
// Sin estrella debajo queda la conversión a sRGB de cada canal.
var sola = porPixel(30, 0, true, 0, 1);
ok(sola === 3, '30×, cruz sin estrella: ' + sola + ' (3, sin pasar la cruz a flujo para volver)');

if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
console.log('\nOK');
