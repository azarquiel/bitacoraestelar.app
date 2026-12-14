#!/usr/bin/env node
/* #780, #786 · El difuso con máscara se pinta como luminancia sumada a la del cielo
   (simulador_ocular/docs/adr/0057-el-glow-del-globular-se-pinta-como-luminancia.md,
   simulador_ocular/docs/adr/0058-el-difuso-con-mascara-se-pinta-como-luminancia.md).

   Píxel con difusoMask t ≥ 0 (1 pintarCumulo, 0 PS1), con F' = realzarPerceptual(F, …, t):
     DN = codigoSRGB((Fcielo + F')·dim·T / F_blanco),  F_blanco = 10^(−0,4·SB_CIELO_BLANCO)
   Píxel sin máscara (−1): la ley de contraste de siempre.
   Se mide la salida real de pintarFot sin estrellas (canal único) en tres pupilas,
   la de 1 mm con la guarda SB_SUELO_PINTADO activa.

   node scripts/test_glow_luminancia_780.js */
'use strict';

global.window = {};
// Desenfoque identidad: adaptacionLocal no cambia nada (como test_halo_exterior_lineal.js).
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
function srgb(L) {
  if (!(L > 0)) return 0;
  if (L >= 1) return 255;
  return 255 * (L <= 0.0031308 ? 12.92 * L : 1.055 * Math.pow(L, 1 / 2.4) - 0.055);
}

var SIZE = 3, D = 200, SQM = 21;
var F_BLANCO = Math.pow(10, -0.4 * 16.5);   // SB_CIELO_BLANCO
var MARGEN = 1e-3;

[5, 2, 1].forEach(function (p) {
  var M = D / p;
  var cielo = { pupilaSalida: p, pupilaOjo: 7, sqm: SQM, transmision: 0.9, aumentos: M, perceptual: true };
  var c = R.ctxFotometrico(cielo);
  [0.3, 3, 30].forEach(function (x) {                       // F en unidades de Fcielo
    var F = Math.fround(x * c.Fcielo);
    var Fobj = new Float32Array(SIZE * SIZE).fill(F);
    cielo.difusoMask = new Float32Array(SIZE * SIZE).fill(-1);
    cielo.difusoMask[0] = 1; cielo.difusoMask[1] = 0;
    var im = null;
    var ctx = { canvas: { width: SIZE, height: SIZE },
      createImageData: function (w, h) { return { data: new Float64Array(w * h * 4) }; },
      putImageData: function (d) { im = d; } };
    R.pintarFot(Fobj, ctx, cielo);
    var px = function (i) { return im.data[i * 4]; };

    var ley = srgb((c.Fcielo + F) * c.dim * c.T / F_BLANCO);
    var ley0 = Math.max(c.nivelFondo, srgb((c.Fcielo + R.realzarPerceptual(F, c.Fcielo, c.rango, 0)) * c.dim * c.T / F_BLANCO));
    var s = R.visibilidadDifusa(F, c.Fcielo * c.Cmin, true);
    var d1 = F * s; if (d1 > 0) d1 = R.realzarPerceptual(d1, c.Fcielo, c.rango, s);
    var contraste1 = c.nivelFondo + R.valorDeFlujo(d1, c.FcieloPintado, c.rango);
    var et = 'pupila ' + p + ' mm, F = ' + x + '·Fcielo';
    ok(Math.abs(px(0) - ley) < MARGEN, et + ': máscara 1 sigue la ley (' + px(0).toFixed(3) + ' frente a ' + ley.toFixed(3) + ')');
    ok(Math.abs(px(1) - ley0) < MARGEN, et + ': máscara 0 (PS1) sigue la ley tras su gamma (' + px(1).toFixed(3) + ' frente a ' + ley0.toFixed(3) + ')');
    ok(Math.abs(px(2) - Math.min(255, contraste1)) < MARGEN, et + ': sin máscara sin cambio (' + px(2).toFixed(3) + ')');
  });
});

// Signo predicho (ADR 0057): el incremento del glow sobre el fondo cae con la pupila de salida.
var inc = [5, 2, 1].map(function (p) {
  var cielo = { pupilaSalida: p, pupilaOjo: 7, sqm: SQM, transmision: 0.9, aumentos: D / p, perceptual: true };
  var c = R.ctxFotometrico(cielo);
  cielo.difusoMask = new Float32Array(SIZE * SIZE).fill(1);
  var im = null;
  var ctx = { canvas: { width: SIZE, height: SIZE },
    createImageData: function (w, h) { return { data: new Float64Array(w * h * 4) }; },
    putImageData: function (d) { im = d; } };
  R.pintarFot(new Float32Array(SIZE * SIZE).fill(3 * c.Fcielo), ctx, cielo);
  return im.data[0] - c.nivelFondo;
});
ok(inc[0] > inc[1] && inc[1] > inc[2] && inc[2] <= 0.5 * inc[0],
  'el glow cae con la pupila: ' + inc.map(function (v) { return v.toFixed(2); }).join(' → ') + ' DN (D/1 ≤ 0,5·D/5)');

if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
console.log('\nTodo en verde');
