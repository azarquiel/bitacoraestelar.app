'use strict';
/* Lienzo 2D por software para medir el render REAL de las estrellas en Node (#544,
   ADR 0008). Implementa solo lo que usan planEstrellas/pintarPlan, capaEstrellas
   y pintarFot (con adaptacionLocal → desenfocar): degradado radial concéntrico,
   arc + fill, fillRect, drawImage (escalado, con transformación afín y con
   filter blur), globalAlpha, 'source-over' / 'lighter' / 'source-in',
   save/restore/translate/rotate y create/get/putImageData.

   Como el del navegador, guarda RGBA de 8 bits sin premultiplicar y redondea
   tras cada operación: el recorte y la cuantización de 'lighter' son parte de
   lo que se mide. Lo que no implementa lanza un error con su nombre, en vez
   de pintar nada en silencio.

   Medido contra Chrome 159 con GPU (scripts/comparar_lienzo_chrome.js; cifras en
   simulador_ocular/docs/validacion/lienzo_frente_a_chrome_663.txt). Desde #664 y
   #808 la capa de estrellas se rasteriza entera en JS y sale igual: por aquí solo
   pasa el blur. Lo demás queda para rasterArea: false y para dibujar().
   Diferencias de implementación (el test es scripts/test_lienzo_software.js):
     · arc + fill evalúa el degradado en el centro de cada píxel y antialiasa
       el borde con 4×4 submuestras: en el disco y la aureola, ≤ 2 v por píxel
       y hasta el 1,72 % de ΣF, con GPU y sin ella;
     · blur es una gaussiana exacta separable: en estrellas normales, saturadas
       o no, ≤ 1 DN por píxel y hasta el 0,78 % de la Σ de pantalla (g 10 a
       f_e 12);
     · drawImage muestrea bilineal en el centro del píxel destino y pinta entero
       el que lo tiene en [x0, x1). Chrome, en (x0, x1], y con GPU lo pesa por
       lo que cubre el rectángulo;
     · shortcut: ese desenfoque no cumple el listón (≤ 0,5 %, ≤ 3 DN); si un
       arnés juzga por debajo, medirlo en Chrome (#863). Con rasterArea: false
       tampoco lo cumple el glow (hasta el 10,5 % de la Σ de pantalla de uno
       suelto y el 0,9 % de la de M13). Las espigas ya no pasan por aquí (#882).

   opciones.recorte = false (#546) quita el tope de 255 de los lienzos que se
   creen a partir de ese momento: guardan en coma flotante, 'lighter' suma sin
   techo y getImageData lo devuelve tal cual. Sigue redondeando a entero, así
   que la diferencia con el lienzo normal es solo el recorte. Es la referencia
   del arnés para medir lo que se pierde en 255; ningún navegador lo hace. */

/* Interruptores de diagnóstico de la fase subpíxel (#664); los valores por
   defecto son el lienzo de Chrome. redondeo: false guarda sin redondear (con
   recorte: false, coma flotante de verdad). submuestras: lado de la rejilla de
   cobertura del borde del arco. degradado: 'centro' muestrea el color en el
   centro del píxel; 'area' lo promedia en las submuestras del arco. blur
   multiplica el radio del desenfoque: el arnés mide una ventana del lienzo y
   producción lo saca del lado del lienzo que recibe (#810). */
var opciones = { recorte: true, redondeo: true, submuestras: 4, degradado: 'centro', blur: 1 };
function bufer(n) { return opciones.recorte ? new Uint8ClampedArray(n) : new Float64Array(n); }

function analizarColor(s) {
  s = String(s).trim();
  var m;
  if ((m = /^#([0-9a-f]{3})$/i.exec(s))) {
    return [0, 1, 2].map(function (i) { return parseInt(m[1][i] + m[1][i], 16); }).concat(1);
  }
  if ((m = /^#([0-9a-f]{6})$/i.exec(s))) {
    return [0, 2, 4].map(function (i) { return parseInt(m[1].substr(i, 2), 16); }).concat(1);
  }
  if ((m = /^rgba?\(([^)]*)\)$/i.exec(s))) {
    var p = m[1].split(',').map(Number);
    return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  }
  throw new Error('lienzo_software: color no soportado: ' + s);
}

function DegradadoRadial(x0, y0, r0, x1, y1, r1) {
  if (r0 !== 0 || x0 !== x1 || y0 !== y1) throw new Error('lienzo_software: solo degradado radial concéntrico desde r0 = 0');
  this.x = x1; this.y = y1; this.r = r1; this.stops = [];
}
DegradadoRadial.prototype.addColorStop = function (t, color) {
  var c = analizarColor(color);
  // Interpolación premultiplicada, como pide la especificación de canvas.
  this.stops.push({ t: t, p: [c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]] });
  this.stops.sort(function (a, b) { return a.t - b.t; });
};
// Color premultiplicado [r·a, g·a, b·a, a] en el punto (px, py).
DegradadoRadial.prototype.en = function (px, py) {
  var st = this.stops, t = this.r > 0 ? Math.hypot(px - this.x, py - this.y) / this.r : 1;
  if (t <= st[0].t) return st[0].p;
  for (var k = 1; k < st.length; k++) {
    if (t <= st[k].t) {
      var a = st[k - 1], b = st[k], u = (t - a.t) / ((b.t - a.t) || 1);
      return [0, 1, 2, 3].map(function (i) { return a.p[i] + (b.p[i] - a.p[i]) * u; });
    }
  }
  return st[st.length - 1].p;
};

// Matriz afín [a, b, c, d, e, f]: x' = a·x + c·y + e, y' = b·x + d·y + f.
function multiplicar(m, n) {
  return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
          m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
          m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
}
function invertir(m) {
  var det = m[0] * m[3] - m[1] * m[2];
  return [m[3] / det, -m[1] / det, -m[2] / det, m[0] / det,
          (m[2] * m[5] - m[3] * m[4]) / det, (m[1] * m[4] - m[0] * m[5]) / det];
}
function aplicar(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }

// Gaussiana separable sobre RGBA premultiplicado en coma flotante, con el exterior
// transparente (lo que hace el filtro de canvas en el borde del lienzo).
function desenfocarRGBA(px, W, H, sigma) {
  var n = W * H, P = new Float32Array(n * 4), i, ch;
  for (i = 0; i < n; i++) {
    var a = px[i * 4 + 3] / 255;
    for (ch = 0; ch < 3; ch++) P[i * 4 + ch] = px[i * 4 + ch] * a;
    P[i * 4 + 3] = a;
  }
  var R = Math.ceil(3 * sigma), ker = new Float32Array(2 * R + 1), s = 0, k;
  for (k = -R; k <= R; k++) s += (ker[k + R] = Math.exp(-k * k / (2 * sigma * sigma)));
  for (k = 0; k < ker.length; k++) ker[k] /= s;
  function pasada(src, horizontal) {
    var dst = new Float32Array(n * 4), x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var acc0 = 0, acc1 = 0, acc2 = 0, acc3 = 0;
      for (k = -R; k <= R; k++) {
        var xx = horizontal ? x + k : x, yy = horizontal ? y : y + k;
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        var q = (yy * W + xx) * 4, w = ker[k + R];
        acc0 += src[q] * w; acc1 += src[q + 1] * w; acc2 += src[q + 2] * w; acc3 += src[q + 3] * w;
      }
      var o = (y * W + x) * 4;
      dst[o] = acc0; dst[o + 1] = acc1; dst[o + 2] = acc2; dst[o + 3] = acc3;
    }
    return dst;
  }
  return pasada(pasada(P, true), false);
}

function Contexto2D(el) {
  this.canvas = el;
  this.globalAlpha = 1;
  this.globalCompositeOperation = 'source-over';
  this.fillStyle = '#000';
  this.filter = 'none';
  this._m = [1, 0, 0, 1, 0, 0];
  this._pila = [];
  this._arcos = [];
}
var P2 = Contexto2D.prototype;
P2._px = function () {
  var el = this.canvas, n = el.width * el.height * 4;
  if (!el._px || el._px.length !== n) el._px = bufer(n);   // redimensionar borra, como en el navegador
  return el._px;
};
// Compone en el píxel (x, y) un color premultiplicado c = [r·a, g·a, b·a, a] (r, g, b en 0..255).
P2._componer = function (px, x, y, c) {
  var k = (y * this.canvas.width + x) * 4, da = px[k + 3] / 255, sa = c[3], op = this.globalCompositeOperation;
  var d = [px[k] * da, px[k + 1] * da, px[k + 2] * da], o = [0, 0, 0], oa;
  if (op === 'lighter') { o = [c[0] + d[0], c[1] + d[1], c[2] + d[2]]; oa = Math.min(1, sa + da); }
  else if (op === 'source-over') { o = [c[0] + d[0] * (1 - sa), c[1] + d[1] * (1 - sa), c[2] + d[2] * (1 - sa)]; oa = sa + da * (1 - sa); }
  else if (op === 'source-in') { o = [c[0] * da, c[1] * da, c[2] * da]; oa = sa * da; }
  else throw new Error('lienzo_software: globalCompositeOperation no soportada: ' + op);
  var tope = px instanceof Uint8ClampedArray ? 255 : Infinity;
  var red = opciones.redondeo ? Math.round : Number;
  for (var ch = 0; ch < 3; ch++) px[k + ch] = oa > 0 ? red(Math.min(tope, o[ch] / oa)) : 0;
  px[k + 3] = red(255 * oa);
};
P2._colorRelleno = function () {
  if (this.fillStyle instanceof DegradadoRadial) return this.fillStyle;
  var c = analizarColor(this.fillStyle);
  return { en: function () { return [c[0] * c[3], c[1] * c[3], c[2] * c[3], c[3]]; } };
};
P2._identidad = function () {
  var m = this._m;
  return m[0] === 1 && m[1] === 0 && m[2] === 0 && m[3] === 1;
};
var ESTADO = ['globalAlpha', 'globalCompositeOperation', 'fillStyle', 'filter'];
P2.save = function () {
  var s = { m: this._m.slice() }, self = this;
  ESTADO.forEach(function (k) { s[k] = self[k]; });
  this._pila.push(s);
};
P2.restore = function () {
  var s = this._pila.pop(), self = this;
  if (!s) return;
  this._m = s.m;
  ESTADO.forEach(function (k) { self[k] = s[k]; });
};
P2.translate = function (x, y) { this._m = multiplicar(this._m, [1, 0, 0, 1, x, y]); };
P2.rotate = function (a) { var c = Math.cos(a), s = Math.sin(a); this._m = multiplicar(this._m, [c, s, -s, c, 0, 0]); };
P2.setTransform = function (a, b, c, d, e, f) { this._m = [a, b, c, d, e, f]; };
P2.beginPath = function () { this._arcos = []; };
P2.arc = function (x, y, r, a0, a1) {
  if (!this._identidad()) throw new Error('lienzo_software: arc con transformación no soportado');
  if (!(Math.abs(a1 - a0) >= 2 * Math.PI)) throw new Error('lienzo_software: solo arcos de círculo completo');
  this._arcos.push({ x: x, y: y, r: r });
};
P2.fill = function () {
  var px = this._px(), W = this.canvas.width, H = this.canvas.height, col = this._colorRelleno(), ga = this.globalAlpha;
  for (var a = 0; a < this._arcos.length; a++) {
    var arc = this._arcos[a];
    var x0 = Math.max(0, Math.floor(arc.x - arc.r)), x1 = Math.min(W - 1, Math.ceil(arc.x + arc.r));
    var y0 = Math.max(0, Math.floor(arc.y - arc.r)), y1 = Math.min(H - 1, Math.ceil(arc.y + arc.r));
    var N = opciones.submuestras, area = opciones.degradado === 'area';
    for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
      var dentro = 0, sc = [0, 0, 0, 0];
      for (var sy = 0; sy < N; sy++) for (var sx = 0; sx < N; sx++) {
        var qx = x + (sx + 0.5) / N, qy = y + (sy + 0.5) / N;
        if (Math.hypot(qx - arc.x, qy - arc.y) > arc.r) continue;
        dentro++;
        if (area) { var cs = col.en(qx, qy); for (var j = 0; j < 4; j++) sc[j] += cs[j]; }
      }
      if (!dentro) continue;
      var c = area ? sc.map(function (v) { return v / dentro; }) : col.en(x + 0.5, y + 0.5), f = ga * dentro / (N * N);
      this._componer(px, x, y, [c[0] * f, c[1] * f, c[2] * f, c[3] * f]);
    }
  }
};
P2.fillRect = function (rx, ry, rw, rh) {
  if (!this._identidad()) throw new Error('lienzo_software: fillRect con transformación no soportado');
  var px = this._px(), W = this.canvas.width, H = this.canvas.height, col = this._colorRelleno(), ga = this.globalAlpha;
  var x0 = Math.max(0, Math.round(rx)), x1 = Math.min(W, Math.round(rx + rw));
  var y0 = Math.max(0, Math.round(ry)), y1 = Math.min(H, Math.round(ry + rh));
  for (var y = y0; y < y1; y++) for (var x = x0; x < x1; x++) {
    var c = col.en(x + 0.5, y + 0.5);
    this._componer(px, x, y, [c[0] * ga, c[1] * ga, c[2] * ga, c[3] * ga]);
  }
};
P2.createRadialGradient = function (x0, y0, r0, x1, y1, r1) { return new DegradadoRadial(x0, y0, r0, x1, y1, r1); };
P2.createImageData = function (w, h) { return { width: w, height: h, data: bufer(w * h * 4) }; };
P2.getImageData = function (x, y, w, h) {
  var px = this._px(), W = this.canvas.width, out = this.createImageData(w, h);
  for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
    var s = ((y + yy) * W + x + xx) * 4, t = (yy * w + xx) * 4;
    out.data[t] = px[s]; out.data[t + 1] = px[s + 1]; out.data[t + 2] = px[s + 2]; out.data[t + 3] = px[s + 3];
  }
  return out;
};
P2.putImageData = function (im, x, y) {
  var px = this._px(), W = this.canvas.width, H = this.canvas.height;
  for (var yy = 0; yy < im.height; yy++) for (var xx = 0; xx < im.width; xx++) {
    var X = x + xx, Y = y + yy;
    if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
    var s = (yy * im.width + xx) * 4, t = (Y * W + X) * 4;
    px[t] = im.data[s]; px[t + 1] = im.data[s + 1]; px[t + 2] = im.data[s + 2]; px[t + 3] = im.data[s + 3];
  }
};
P2.drawImage = function (img, dx, dy, dw, dh) {
  if (arguments.length > 5) throw new Error('lienzo_software: drawImage con recorte de origen no soportado');
  var sw = img.width, sh = img.height, spx = img._px || new Uint8ClampedArray(sw * sh * 4);
  if (dw == null) { dw = sw; dh = sh; }
  var blur = /^blur\(([\d.]+)px\)$/.exec(this.filter || '');
  var fuente;   // premultiplicado en coma flotante
  if (blur && +blur[1] > 0) fuente = desenfocarRGBA(spx, sw, sh, +blur[1] * opciones.blur);
  else if (this.filter && this.filter !== 'none' && !blur) throw new Error('lienzo_software: filter no soportado: ' + this.filter);
  else {
    fuente = new Float32Array(sw * sh * 4);
    for (var i = 0; i < sw * sh; i++) {
      var a = spx[i * 4 + 3] / 255;
      fuente[i * 4] = spx[i * 4] * a; fuente[i * 4 + 1] = spx[i * 4 + 1] * a; fuente[i * 4 + 2] = spx[i * 4 + 2] * a; fuente[i * 4 + 3] = a;
    }
  }
  function muestra(u, v) {   // bilineal en coordenadas de píxel de origen; fuera, transparente
    var x = u - 0.5, y = v - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, r = [0, 0, 0, 0];
    for (var j = 0; j < 2; j++) for (var i2 = 0; i2 < 2; i2++) {
      var xx = Math.min(sw - 1, Math.max(0, x0 + i2)), yy = Math.min(sh - 1, Math.max(0, y0 + j));
      var w = (i2 ? fx : 1 - fx) * (j ? fy : 1 - fy), q = (yy * sw + xx) * 4;
      for (var ch = 0; ch < 4; ch++) r[ch] += fuente[q + ch] * w;
    }
    return r;
  }
  var m = this._m, inv = invertir(m), W = this.canvas.width, H = this.canvas.height, px = this._px(), ga = this.globalAlpha;
  var esquinas = [aplicar(m, dx, dy), aplicar(m, dx + dw, dy), aplicar(m, dx, dy + dh), aplicar(m, dx + dw, dy + dh)];
  var xs = esquinas.map(function (p) { return p[0]; }), ys = esquinas.map(function (p) { return p[1]; });
  var X0 = Math.max(0, Math.floor(Math.min.apply(null, xs))), X1 = Math.min(W - 1, Math.ceil(Math.max.apply(null, xs)));
  var Y0 = Math.max(0, Math.floor(Math.min.apply(null, ys))), Y1 = Math.min(H - 1, Math.ceil(Math.max.apply(null, ys)));
  for (var Y = Y0; Y <= Y1; Y++) for (var X = X0; X <= X1; X++) {
    var p = aplicar(inv, X + 0.5, Y + 0.5), u = (p[0] - dx) / dw, v = (p[1] - dy) / dh;
    if (u < 0 || v < 0 || u >= 1 || v >= 1) continue;
    var c = muestra(u * sw, v * sh);
    if (!(c[3] > 0)) continue;
    this._componer(px, X, Y, [c[0] * ga, c[1] * ga, c[2] * ga, c[3] * ga]);
  }
};

function crearLienzo(w, h) {
  var el = { width: w || 300, height: h || 150 };
  el.getContext = function () { return el._ctx || (el._ctx = new Contexto2D(el)); };
  return el;
}

// Cuelga window y document.createElement('canvas') del global, para cargar los
// módulos de resources/js tal cual.
function instalar() {
  if (!global.window) global.window = {};
  global.document = { createElement: function (tag) {
    if (tag !== 'canvas') throw new Error('lienzo_software: createElement(' + tag + ') no soportado');
    return crearLienzo();
  } };
}

module.exports = { crearLienzo: crearLienzo, instalar: instalar, opciones: opciones };
