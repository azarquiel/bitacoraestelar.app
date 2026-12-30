#!/usr/bin/env node
/* El lienzo software de scripts/lib_lienzo_software.js rasteriza lo que usa el
   pintado de estrellas por el lienzo (#544; desde #808, dibujar() y rasterArea: false): degradado radial, 'lighter', globalAlpha,
   drawImage escalado y girado, source-in, put/getImageData y filter blur.

   Cada caso compara contra una integral o una propiedad analítica, no contra lo
   que «salía antes»: si el lienzo miente, el arnés de la auditoría mide mal. El 10
   no tiene fórmula que lo juzgue: compara con bytes leídos en Chrome.

   node scripts/test_lienzo_software.js */
'use strict';
var L = require('./lib_lienzo_software.js');

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) console.log('  ok   ' + etiqueta);
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}
function lienzo(w, h) { var c = L.crearLienzo(w, h || w); return { c: c, ctx: c.getContext('2d') }; }
function suma(ctx, ch) {
  var d = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data, s = 0;
  for (var i = ch || 0; i < d.length; i += 4) s += d[i];
  return s;
}
function negro(ctx) { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }

// 1. Degradado radial lineal 1→0 en un disco de radio R, alpha 0,5, 'lighter' sobre negro:
//    Σ = 255·0,5·∫(1 − r/R)·2πr dr = 255·0,5·πR²/3.
(function () {
  var t = lienzo(64), R = 20;
  negro(t.ctx);
  var gr = t.ctx.createRadialGradient(32, 32, 0, 32, 32, R);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  t.ctx.globalCompositeOperation = 'lighter'; t.ctx.globalAlpha = 0.5;
  t.ctx.fillStyle = gr; t.ctx.beginPath(); t.ctx.arc(32, 32, R, 0, 7); t.ctx.fill();
  var s = suma(t.ctx), esperado = 255 * 0.5 * Math.PI * R * R / 3;
  ok(Math.abs(s / esperado - 1) < 0.01, 'degradado radial: Σ ' + s + ' = πR²/3·127,5 = ' + esperado.toFixed(0) + ' (±1 %)');
})();

// 2. 'lighter' suma y recorta a 255; source-over mezcla.
(function () {
  var t = lienzo(4);
  negro(t.ctx);
  t.ctx.globalCompositeOperation = 'lighter';
  t.ctx.fillStyle = 'rgba(255,255,255,0.6)'; t.ctx.fillRect(0, 0, 4, 4); t.ctx.fillRect(0, 0, 4, 4);
  var v = t.ctx.getImageData(0, 0, 1, 1).data[0];
  ok(v === 255, "'lighter' recorta a 255 (0,6 + 0,6 → " + v + ')');
  t.ctx.globalCompositeOperation = 'source-over';
  negro(t.ctx); t.ctx.fillStyle = 'rgba(200,100,0,0.5)'; t.ctx.fillRect(0, 0, 4, 4);
  var d = t.ctx.getImageData(0, 0, 1, 1).data;
  ok(d[0] === 100 && d[1] === 50 && d[2] === 0 && d[3] === 255, 'source-over sobre negro opaco: (' + [d[0], d[1], d[2], d[3]] + ') = (100,50,0,255)');
})();

// 3. put/getImageData ida y vuelta, con desplazamiento.
(function () {
  var t = lienzo(8), im = t.ctx.createImageData(2, 2);
  for (var i = 0; i < 16; i++) im.data[i] = i * 10;
  t.ctx.putImageData(im, 3, 5);
  var d = t.ctx.getImageData(3, 5, 2, 2).data, igual = true;
  for (i = 0; i < 16; i++) if (d[i] !== i * 10) igual = false;
  ok(igual, 'putImageData/getImageData devuelven los mismos bytes');
})();

// 4. drawImage escalado: un sprite 2×2 blanco opaco en un rectángulo 10×10 cubre 100 px a 255.
(function () {
  var s = lienzo(2); s.ctx.fillStyle = '#fff'; s.ctx.fillRect(0, 0, 2, 2);
  var t = lienzo(20); negro(t.ctx);
  t.ctx.drawImage(s.c, 5, 5, 10, 10);
  var n = 0, d = t.ctx.getImageData(0, 0, 20, 20).data;
  for (var i = 0; i < d.length; i += 4) if (d[i] === 255) n++;
  ok(n === 100, 'drawImage escalado 2×2 → 10×10: ' + n + ' píxeles a 255');
})();

// 5. Transformación: translate + rotate 90° lleva un brazo horizontal a vertical (las espigas).
(function () {
  var s = lienzo(8, 2); s.ctx.fillStyle = '#fff'; s.ctx.fillRect(0, 0, 8, 2);
  var t = lienzo(20); negro(t.ctx);
  t.ctx.save(); t.ctx.translate(10, 10); t.ctx.rotate(Math.PI / 2);
  t.ctx.drawImage(s.c, 0, -1, 8, 2);
  t.ctx.restore();
  var d = t.ctx.getImageData(0, 0, 20, 20).data;
  function px(x, y) { return d[(y * 20 + x) * 4]; }
  ok(px(9, 15) === 255 && px(10, 15) === 255 && px(15, 9) === 0, 'rotate(90°) gira el brazo hacia +y (' + px(9, 15) + ',' + px(10, 15) + ',' + px(15, 9) + ')');
  t.ctx.fillStyle = '#fff'; t.ctx.fillRect(0, 0, 1, 1);
  ok(t.ctx.getImageData(0, 0, 1, 1).data[0] === 255, 'restore() deja la transformación identidad');
})();

// 6. source-in tiñe respetando el alpha del destino (spriteSpikeColor, hasta #882).
(function () {
  var t = lienzo(2), im = t.ctx.createImageData(2, 1);
  im.data.set([255, 255, 255, 128, 255, 255, 255, 0]);
  t.ctx.putImageData(im, 0, 0);
  t.ctx.globalCompositeOperation = 'source-in';
  t.ctx.fillStyle = 'rgb(255,0,0)'; t.ctx.fillRect(0, 0, 2, 1);
  var d = t.ctx.getImageData(0, 0, 2, 1).data;
  ok(d[0] === 255 && d[1] === 0 && d[3] === 128 && d[7] === 0, 'source-in: rojo con el alpha del destino (' + [d[0], d[1], d[3], d[7]] + ')');
})();

// 7. filter blur(σ) (desenfocar → adaptacionLocal): conserva la suma lejos del borde y
//    su segundo momento da σ (±5 %). Un bloque de 9×9 a 255 y no una delta: el lienzo
//    guarda 8 bits, como el del navegador, y una delta desenfocada se redondearía a 0.
//    El bloque aporta (9² − 1)/12 a la varianza por eje, que se resta.
(function () {
  var N = 128, sigma = 6, B = 9, src = lienzo(N), im = src.ctx.createImageData(N, N);
  var c = N / 2, h = (B - 1) / 2, x, y;
  for (var i = 0; i < N * N; i++) im.data[i * 4 + 3] = 255;
  for (y = c - h; y <= c + h; y++) for (x = c - h; x <= c + h; x++) {
    var k = (y * N + x) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255;
  }
  src.ctx.putImageData(im, 0, 0);
  var t = lienzo(N); t.ctx.filter = 'blur(' + sigma + 'px)'; t.ctx.drawImage(src.c, 0, 0);
  var d = t.ctx.getImageData(0, 0, N, N).data, s = 0, m2 = 0;
  for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
    var v = d[(y * N + x) * 4];
    s += v; m2 += v * (x - c) * (x - c);
  }
  var s0 = 255 * B * B, sMed = Math.sqrt(m2 / s - (B * B - 1) / 12);
  ok(Math.abs(s / s0 - 1) < 0.01, 'blur conserva la suma (' + (s / s0).toFixed(4) + ')');
  ok(Math.abs(sMed / sigma - 1) < 0.05, 'blur(' + sigma + 'px): σ medido ' + sMed.toFixed(2));
})();

// 8. document.createElement('canvas') queda instalado para el módulo de render.
(function () {
  L.instalar();
  var el = global.document.createElement('canvas');
  el.width = el.height = 3;
  var ctx = el.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = 'rgb(9,9,9)'; ctx.fillRect(0, 0, 3, 3);
  ok(ctx.canvas === el && ctx.getImageData(2, 2, 1, 1).data[0] === 9, 'instalar(): document.createElement da un lienzo software dimensionable');
})();

// 9. Sin recorte (#546): la referencia de lo que se pierde en 255. 'lighter' suma
//    sin tope y getImageData lo devuelve; sigue redondeando, así que la diferencia
//    con el lienzo normal es SOLO el recorte. Al volver a recorte: true, recorta.
(function () {
  L.opciones.recorte = false;
  var v, d;
  try {
    var t = lienzo(4);
    negro(t.ctx);
    t.ctx.globalCompositeOperation = 'lighter';
    t.ctx.fillStyle = 'rgba(255,255,255,0.6)'; t.ctx.fillRect(0, 0, 4, 4); t.ctx.fillRect(0, 0, 4, 4);
    v = t.ctx.getImageData(0, 0, 1, 1).data[0];
    t.ctx.fillStyle = 'rgba(255,255,255,0.001)'; t.ctx.fillRect(0, 0, 4, 4);
    d = t.ctx.getImageData(0, 0, 1, 1).data[0];
  } finally { L.opciones.recorte = true; }
  ok(v === 306, "sin recorte, 'lighter' suma por encima de 255 (0,6 + 0,6 → " + v + ')');
  ok(d === 306, 'sin recorte sigue redondeando a entero (306 + 0,255 → ' + d + ')');
  var t2 = lienzo(4);
  negro(t2.ctx); t2.ctx.globalCompositeOperation = 'lighter';
  t2.ctx.fillStyle = 'rgba(255,255,255,0.6)'; t2.ctx.fillRect(0, 0, 4, 4); t2.ctx.fillRect(0, 0, 4, 4);
  ok(t2.ctx.getImageData(0, 0, 1, 1).data[0] === 255, 'con recorte: true vuelve a recortar a 255');
})();

// 10. drawImage con globalAlpha redondea al más cercano, como Chrome con GPU (el glow, #663).
//     Trampa: con --disable-gpu Chrome redondea hacia arriba y da 1, 1, 2, 11 y 48. El lienzo no
//     se ajusta a eso. Valores de scripts/spike_663_alpha_chrome.js.
(function () {
  [[1, 1, 0], [5, 10, 0], [26, 13, 1], [132, 20, 10], [220, 55, 47]].forEach(function (c) {
    var s = lienzo(1); s.ctx.fillStyle = 'rgba(255,255,255,' + c[0] / 255 + ')'; s.ctx.fillRect(0, 0, 1, 1);
    var t = lienzo(1); negro(t.ctx);
    t.ctx.globalCompositeOperation = 'lighter'; t.ctx.globalAlpha = c[1] / 255;
    t.ctx.drawImage(s.c, 0, 0);
    var d = t.ctx.getImageData(0, 0, 1, 1).data[0];
    ok(d === c[2], 'drawImage de opacidad ' + c[0] + ' con globalAlpha ' + c[1] + '/255: ' + d + ' (Chrome con GPU ' + c[2] + ')');
  });
})();

console.log('\n' + (fallos === 0 ? '✓ Todo correcto.' : '✗ ' + fallos + ' fallo(s).'));
process.exit(fallos === 0 ? 0 : 1);
