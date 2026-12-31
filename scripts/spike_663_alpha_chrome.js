#!/usr/bin/env node
'use strict';
/* #663: cómo redondea Chrome el producto por globalAlpha en drawImage, que es de lo que vivía el
   glow (1 a 11 v), y qué píxeles pinta en el borde del rectángulo. Lo decide quién compone el
   lienzo, y --disable-gpu lo cambia.

   Pinta los 65 536 pares (opacidad v, globalAlpha a/255) de un píxel blanco, en 'lighter' sobre
   negro opaco, con y sin GPU y con cada cruce de willReadFrequently (wRF) entre el lienzo de origen
   y el de destino, y cuenta en cuántos falla cada regla. Hasta #808 producción pintaba sprites sin wRF sobre una
   capa que lo lleva (spriteGlow, spriteSpike y capaEstrellas de bitacora-gaia-render.js);
   hoy, solo el glow con rasterArea: false (spriteSpike se borró en #882).
   El borde, solo en ese cruce: un sprite blanco opaco recto, como el glow, y otro girado 90°, como
   los brazos de las espigas.
   Necesita Chrome; no es un test de la batería.

   node scripts/spike_663_alpha_chrome.js [--chrome /ruta/al/binario] */
var PARES = [[1, 1], [5, 10], [26, 13], [132, 20], [220, 55]];   // los del bloque 10 de test_lienzo_software.js

function pagina(PARES) {
  var wRF = { willReadFrequently: true }, lineas = [];
  function lienzo(w, h, op) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', op); }
  var gl = document.createElement('canvas').getContext('webgl'), x = gl && gl.getExtension('WEBGL_debug_renderer_info');
  lineas.push(navigator.userAgent.replace(/^.*(HeadlessChrome\/\S+).*$/, '$1') + ', ' + (gl ? gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) : 'sin WebGL'),
    '| origen | destino | fallos «hacia arriba» | fallos «al más cercano» | bytes de ' + PARES.map(function (p) { return p.join('×'); }).join(', ') + ' |', '| --- | --- | --- | --- | --- |');
  [['normal', 'wRF (producción)', undefined, wRF], ['wRF', 'wRF', wRF, wRF], ['normal', 'normal'], ['wRF', 'normal', wRF]].forEach(function (cruce) {
    var tira = lienzo(256, 1, cruce[2]), im = tira.createImageData(256, 1), a, v, arriba = 0, cerca = 0;
    for (v = 0; v < 256; v++) im.data.set([255, 255, 255, v], v * 4);
    tira.putImageData(im, 0, 0);
    var c = lienzo(256, 256, cruce[3]);
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); c.globalCompositeOperation = 'lighter';
    for (a = 0; a < 256; a++) { c.globalAlpha = a / 255; c.drawImage(tira.canvas, 0, a); }
    var d = c.getImageData(0, 0, 256, 256).data;
    function byte(v, a) { return d[(a * 256 + v) * 4]; }
    for (a = 0; a < 256; a++) for (v = 0; v < 256; v++) {
      if (byte(v, a) !== (v * a + 255) >> 8) arriba++;
      if (byte(v, a) !== Math.round(v * a / 255)) cerca++;
    }
    lineas.push('| ' + [cruce[0], cruce[1], arriba, cerca, PARES.map(function (p) { return byte(p[0], p[1]); }).join(', ')].join(' | ') + ' |');
  });
  var blanco = lienzo(32, 32); blanco.fillStyle = '#fff'; blanco.fillRect(0, 0, 32, 32);
  function borde(x0, girado) {
    var c = lienzo(32, 32, wRF);
    c.fillStyle = '#000'; c.fillRect(0, 0, 32, 32); c.globalCompositeOperation = 'lighter';
    if (girado) { c.translate(x0 + 1.5, 10); c.rotate(Math.PI / 2); c.drawImage(blanco.canvas, 0, -1.5, 10, 3); }
    else c.drawImage(blanco.canvas, x0, 10, 4, 10);
    var d = c.getImageData(9, 15, 7, 1).data;
    return [0, 1, 2, 3, 4, 5, 6].map(function (i) { return d[i * 4]; }).join(' ');
  }
  lineas.push('', '| x0 | recto, de x0 a x0 + 4: v de los píxeles 9 a 15 | girado, de x0 a x0 + 3: v de los píxeles 9 a 15 |', '| --- | --- | --- |');
  [10, 10.25, 10.5, 10.75].forEach(function (x0) { lineas.push('| ' + [x0, borde(x0), borde(x0, true)].join(' | ') + ' |'); });
  document.getElementById('out').textContent = lineas.join('\n');
}

var i = process.argv.indexOf('--chrome');
var CHROME = i > 0 ? process.argv[i + 1] : '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
var html = '<meta charset="utf-8"><pre id="out"></pre><script>(' + pagina + ')(' + JSON.stringify(PARES) + ')</script>';
[[], ['--disable-gpu']].forEach(function (gpu) {
  var dom = require('child_process').execFileSync(CHROME, ['--headless=new', '--virtual-time-budget=10000', '--dump-dom'].concat(gpu,
    'data:text/html;charset=utf-8,' + encodeURIComponent(html)), { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  var m = /<pre id="out">([^<]+)<\/pre>/.exec(dom);
  if (!m) throw new Error('Chrome no devolvió la medida');
  console.log(process.arch + (gpu.length ? ', --disable-gpu, ' : ', GPU permitida, ') + m[1] + '\n');
});
