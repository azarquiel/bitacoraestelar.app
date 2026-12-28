#!/usr/bin/env node
/* #799 · Las placas (DSS/HiPS) siguen con la ley de contraste, píxel a píxel.

   ADR 0059 (#786) pinta como luminancia el difuso con máscara; ADR 0064 (#799)
   lo amplía a la niebla y al velo espacial con cielo calibrado (`perceptual`).
   Las placas quedan fuera: su flujo sale de la rampa heurística de flujoDePlaca,
   no de catálogo, y la ley de luminancia necesita F absoluto. Hasta hoy solo lo
   garantizaba el código (renderPlaca no pasa `perceptual` ni máscara); este test
   lo fija recorriendo renderPlaca entero con una placa sintética:

     DN = nivelFondo + valorDeFlujo(F·s, FcieloPintado, rango),
     s  = visibilidadDifusa(F, Fcielo·Cmin, false),  F = flujoDePlaca(luma)

   en tres pupilas de salida. Control no vacuo (ADR 0005): con `perceptual` la
   misma placa pinta otra cosa, así que el test vería el cambio si renderPlaca
   empezara a pasarlo.

   node scripts/test_placa_ley_contraste_799.js */
'use strict';

var SIZE = 16;
var LUMAS = new Float32Array(SIZE * SIZE);
for (var i = 0; i < LUMAS.length; i++) LUMAS[i] = (i * 7) % 256;   // rampa 0-255 sin orden

/* Lienzo postizo. drawImage de una placa escribe LUMAS en gris; de un lienzo,
   copia (desenfoque identidad: adaptacionLocal no cambia nada, como en
   test_glow_luminancia_780.js). putImageData guarda lo pintado. */
function lienzo() {
  var el = { width: SIZE, height: SIZE, px: null, pintado: null };
  var ctx = {
    canvas: el,
    createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData: function (d) { el.px = d.data; el.pintado = d.data; },
    drawImage: function (src) {
      if (src.esPlaca) {
        el.px = new Uint8ClampedArray(SIZE * SIZE * 4);
        for (var j = 0; j < LUMAS.length; j++) {
          el.px[4 * j] = el.px[4 * j + 1] = el.px[4 * j + 2] = LUMAS[j]; el.px[4 * j + 3] = 255;
        }
      } else el.px = src.px;
    },
    getImageData: function () { return { data: el.px }; },
    fillRect: function () {}, save: function () {}, restore: function () {}
  };
  el.getContext = function () { return ctx; };
  return el;
}
global.window = {};
global.document = { createElement: function () { return lienzo(); } };
/* Image postiza: DSS2-red carga, DSS1 falla (sin fusión: una sola placa). */
global.Image = function () { this.esPlaca = true; };
Object.defineProperty(global.Image.prototype, 'src', {
  set: function (u) {
    var im = this;
    setTimeout(function () { if (/DSS2-red/.test(u)) im.onload(); else im.onerror(); }, 0);
  }
});
require('../resources/js/bitacora-gaia-render.js');
var R = global.window.BitacoraGaiaRender;

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) console.log('  ok   ' + etiqueta);
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}

function esperado(cielo) {
  var c = R.ctxFotometrico(cielo), F = R.flujoDePlaca(LUMAS, false);
  var out = new Uint8ClampedArray(SIZE * SIZE);
  for (var j = 0; j < F.length; j++) {
    var s = R.visibilidadDifusa(F[j], c.Fcielo * c.Cmin, false);
    out[j] = c.nivelFondo + R.valorDeFlujo(F[j] * s, c.FcieloPintado, c.rango);
  }
  return out;
}

var D = 200, cadena = Promise.resolve();
[5, 2, 1].forEach(function (p) {
  cadena = cadena.then(function () {
    var canvas = lienzo();
    var o = { pupilaSalida: p, pupilaOjo: 7, sqm: 21, transmision: 0.9, aumentos: D / p,
              ra: 83.6, dec: 22.0, arcmin: 10, conGaia: false, dssProxy: 'https://placa-de-mentira/' };
    return R.renderPlaca(canvas, o).then(function () {
      var cielo = { pupilaSalida: p, pupilaOjo: 7, sqm: 21, transmision: 0.9, aumentos: D / p };
      var e = esperado(cielo), distintos = 0;
      for (var j = 0; j < e.length; j++) if (canvas.pintado[4 * j] !== e[j]) distintos++;
      ok(distintos === 0, 'pupila ' + p + ' mm: renderPlaca = ley de contraste en ' +
         (e.length - distintos) + '/' + e.length + ' píxeles');

      // Control: la misma placa con cielo calibrado y máscara 0 pinta otra cosa.
      cielo.perceptual = true;
      cielo.difusoMask = new Float32Array(SIZE * SIZE);
      var ctx = lienzo().getContext('2d');
      R.pintarFot(R.flujoDePlaca(LUMAS, false), ctx, cielo);
      var cambian = 0;
      for (j = 0; j < e.length; j++) if (ctx.canvas.pintado[4 * j] !== e[j]) cambian++;
      ok(cambian > e.length / 4, 'pupila ' + p + ' mm: con perceptual y máscara cambian ' +
         cambian + '/' + e.length + ' píxeles (el test no es vacuo)');
    });
  });
});

cadena.then(function () {
  if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
  console.log('\nTodo en verde');
}, function (e) { console.error(e); process.exit(2); });
