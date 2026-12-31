#!/usr/bin/env node
/* ¿Es redonda una estrella, y salen sus espigas del centro?

   El observador ve el halo "más grande por un lado" y sospecha de la cruz de
   difracción. Aquí se mide, no se opina: un contexto de Canvas falso que
   ACUMULA la matriz de transformación (save/restore/translate/rotate) y anota
   dónde cae de verdad cada capa —núcleo, aureola y glow— en coordenadas del
   lienzo. La cruz se mide en la capa de estrellas (capa.cruz): sale del vértice
   de píxel más cercano, no del centro exacto (#808), y aquí la estrella está en uno.

   Lo que se comprueba:
     1. Núcleo y aureola son círculos concéntricos con la estrella (nada de
        centros desplazados entre capas).
     2. Las cuatro espigas de la araña salen del centro y son iguales entre sí y
        a su reflejo, así que no pueden alargar el halo por un lado.

   Sin dependencias:  node scripts/test_simetria_estrella.js */
'use strict';

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) { console.log('  ok   ' + etiqueta); }
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}
function casi(a, b, tol, etiqueta) {
  ok(Math.abs(a - b) <= tol, etiqueta + ' (' + a.toFixed(4) + ' vs ' + b.toFixed(4) + ')');
}

/* ── Canvas falso con matriz de transformación ─────────────────────────────── */
function ctxConMatriz(el) {
  var m = [1, 0, 0, 1, 0, 0], pila = [];
  var reg = { arcos: [], imagenes: [], gradientes: [] };
  var estado = { globalAlpha: 1 };
  function punto(x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
  var api = {
    canvas: el,
    save: function () { pila.push(m.slice()); },
    restore: function () { if (pila.length) m = pila.pop(); },
    translate: function (tx, ty) { m[4] += m[0] * tx + m[2] * ty; m[5] += m[1] * tx + m[3] * ty; },
    rotate: function (t) {
      var c = Math.cos(t), s = Math.sin(t);
      var a = m[0] * c + m[2] * s, b = m[1] * c + m[3] * s;
      var cc = -m[0] * s + m[2] * c, d = -m[1] * s + m[3] * c;
      m[0] = a; m[1] = b; m[2] = cc; m[3] = d;
    },
    createRadialGradient: function (x0, y0, r0, x1, y1, r1) {
      var g = { x0: x0, y0: y0, r0: r0, x1: x1, y1: y1, r1: r1, stops: [] };
      g.addColorStop = function (p, c) { g.stops.push([p, c]); };
      api._ultimoGradiente = g;
      reg.gradientes.push(g);
      return g;
    },
    createImageData: function (w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    getImageData: function (x, y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    beginPath: function () {},
    fill: function () {},
    fillRect: function () {},
    arc: function (x, y, r) {
      reg.arcos.push({ centro: punto(x, y), r: r, alpha: estado.globalAlpha, grad: api._ultimoGradiente });
    },
    drawImage: function (img, dx, dy, dw, dh) {
      if (dw == null) return;
      reg.imagenes.push({
        // Los dos extremos del eje horizontal del sprite.
        arranque: punto(dx, dy + dh / 2), final: punto(dx + dw, dy + dh / 2),
        w: dw, h: dh, alpha: estado.globalAlpha
      });
    },
    _reg: reg
  };
  return new Proxy(api, {
    get: function (t, p) { return (p in t) ? t[p] : function () {}; },
    set: function (t, p, v) { estado[p] = v; t[p] = v; return true; }
  });
}

global.window = {};
var CTXS = [];             // un contexto por canvas de sprite creado
global.document = {
  createElement: function () {
    var el = { width: 64, height: 64 };
    el.getContext = function () {
      if (!el._ctx) { el._ctx = ctxConMatriz(el); CTXS.push(el._ctx); }
      return el._ctx;
    };
    return el;
  }
};
require('../resources/js/bitacora-gaia-color.js');
require('../resources/js/bitacora-gaia-render.js');
var R = global.window.BitacoraGaiaRender;

/* ── Una sola estrella brillante, centrada, con araña ──────────────────────── */
var SIZE = 720;
var lienzo = { width: SIZE, height: SIZE };
var ctx = ctxConMatriz(lienzo);
lienzo.getContext = function () { return ctx; };
var RA0 = 100, DEC0 = 20;
var estrella = [[RA0, DEC0, 2.0, 0.5]], opciones = {
  ra: RA0, dec: DEC0, arcmin: 45, mlim: 13, apertura: 200, afov: 100,
  arana: true, conGlow: true
};
R.dibujar(ctx, estrella, opciones);
var reg = ctx._reg;
var CX = SIZE / 2, CY = SIZE / 2;

console.log('1. Núcleo y aureola: círculos concéntricos con la estrella');
ok(reg.arcos.length >= 2, 'se dibujan al menos dos capas circulares (' + reg.arcos.length + ')');
reg.arcos.forEach(function (a, i) {
  casi(a.centro[0], CX, 1e-9, 'capa ' + i + ': centro X en la estrella');
  casi(a.centro[1], CY, 1e-9, 'capa ' + i + ': centro Y en la estrella');
  ok(a.grad && a.grad.x0 === a.grad.x1 && a.grad.y0 === a.grad.y1,
    'capa ' + i + ': el gradiente es radial concéntrico, no desplazado');
});

console.log('\n2. Las cuatro espigas salen del centro de la estrella y son iguales');
var cruz = R.capaEstrellas(estrella, opciones, SIZE).cruz || new Float32Array(SIZE * SIZE * 3);
function luz(x, y) { return cruz[(y * SIZE + x) * 3]; }
var total = 0, giro = 0, reflejo = 0;
for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
  total += luz(x, y);
  giro = Math.max(giro, Math.abs(luz(x, y) - luz(SIZE - 1 - y, x)));
  reflejo = Math.max(reflejo, Math.abs(luz(x, y) - luz(SIZE - 1 - x, y)));
}
ok([[0, 0], [-1, 0], [0, -1], [-1, -1]].every(function (d) { return luz(CX + d[0], CY + d[1]) > 0; }), 'los cuatro píxeles que tocan el centro llevan luz de la cruz');
ok(total > 0 && giro === 0, 'al girar la cruz un cuarto de vuelta no cambia ningún píxel (peor ' + giro + ')');
ok(total > 0 && reflejo === 0, 'y al reflejarla, tampoco (peor ' + reflejo + ')');

console.log('\n3. El glow de las que no llegan al límite también es redondo y centrado');
/* Es la capa que se ve como "halo" alrededor de las tenues: un sprite cuadrado
   con gradiente radial, estampado por su esquina. Si el gradiente no cayera en
   el centro geométrico del sprite, o el radio no llegara igual a los cuatro
   lados, el halo saldría más largo por un sitio -que es justo la sospecha-. */
var ctxTenue = ctxConMatriz(lienzo);
R.dibujar(ctxTenue, [[RA0, DEC0, 15.0, 0.5]], {
  ra: RA0, dec: DEC0, arcmin: 45, mlim: 13, apertura: 200, afov: 100,
  arana: true, conGlow: true
});
var glows = ctxTenue._reg.imagenes.filter(function (im) { return im.w === im.h; });
ok(glows.length === 1, 'la tenue dibuja una sola capa de glow (' + glows.length + ')');
glows.forEach(function (gl) {
  // arranque y final son los dos extremos del eje horizontal del sprite: su
  // punto medio es el centro del cuadrado estampado.
  casi((gl.arranque[0] + gl.final[0]) / 2, CX, 1e-9, 'glow: centro X en la estrella');
  casi(gl.arranque[1], CY, 1e-9, 'glow: centro Y en la estrella');
});
var ctxGlow = CTXS.filter(function (c) {
  return c.canvas.width === c.canvas.height && c._reg.gradientes.length === 1;
})[0];
ok(!!ctxGlow, 'se capturó el sprite del glow');
if (ctxGlow) {
  var S = ctxGlow.canvas.width, gr = ctxGlow._reg.gradientes[0];
  casi(gr.x0, S / 2, 1e-9, 'glow: el gradiente arranca en el centro geométrico del sprite (X)');
  casi(gr.y0, S / 2, 1e-9, 'glow: el gradiente arranca en el centro geométrico del sprite (Y)');
  ok(gr.x0 === gr.x1 && gr.y0 === gr.y1, 'glow: gradiente concéntrico, no desplazado');
  casi(gr.r1, S / 2, 1e-9, 'glow: el radio llega igual a los cuatro lados del sprite');
}

console.log('\n' + (fallos === 0 ? '✓ Todo correcto.' : '✗ ' + fallos + ' fallo(s).'));
process.exit(fallos === 0 ? 0 : 1);
