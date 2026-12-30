#!/usr/bin/env node
/* El aviso de penumbra y su prueba visual (#908): una sola fuente para el
   simulador, el registro y la ficha del mapa. Los textos, los grises y los
   contrastes esperados salen del ticket, no del módulo.

   node scripts/test_penumbra.js */
'use strict';

global.window = {};
require('../resources/js/bitacora-gaia-render.js');
var R = global.window.BitacoraGaiaRender;
var P = require('../resources/js/bitacora-penumbra.js');

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) console.log('  ok    ' + etiqueta);
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}

console.log('— 1. La línea —');
var h = P.html();
ok(/<details\b/.test(h) && !/<details[^>]*\bopen\b/.test(h), 'es un <details> y nace cerrado');
ok(h.indexOf('>Mejor en penumbra · comprueba tu pantalla</summary>') > 0, 'el rótulo ya da el consejo');
ok(h.indexOf('Simulación') < 0 && !/<svg/.test(h), 'en el simulador y el registro no dice «Simulación» ni lleva icono');
ok(h.indexOf('Mira estas imágenes en penumbra y sin luces que se reflejen en la pantalla. Con la sala iluminada se pierde lo más tenue.') > 0, 'al abrir, el consejo');
ok(h.indexOf('Deberías distinguir los tres cuadrados. Si falta alguno, baja la luz de la sala o sube el brillo de la pantalla.') > 0, 'y cómo leer la prueba');

// El tema de WordPress pone `summary { display: block }` y con eso se pierde el triángulo.
ok(/\.mw-penumbra summary\{display:list-item/.test(h), 'conserva el triángulo con el tema de WordPress');
ok(/summary:hover\{text-decoration:underline\}/.test(h) && /summary:focus-visible\{outline:2px solid/.test(h),
  'responde al ratón y el foco del teclado se ve');

console.log('\n— 2. Los grises —');
var grises = (h.match(/background:rgb\((\d+),\1,\1\)/g) || []).map(function (s) { return +s.match(/\d+/)[0]; });
ok(grises.join() === '4,7,12,20', 'fondo 4 y cuadrados 7, 12 y 20 (' + grises.join() + ')');
ok(R.nivelFondo({ pupilaSalida: 2, pupilaOjo: 7, sqm: 21, transmision: 1, aumentos: 100 }) === grises[0],
  'el fondo es el de un ocular con 2 mm de pupila de salida a SQM 21');
// Tabla del ticket: contraste con el fondo, en %, por reflejo de la pantalla.
function luz(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
[[0.0025, [24, 66, 156]], [0.01, [8, 22, 52]], [0.07, [1.3, 3.5, 8]]].forEach(function (f) {
  var c = grises.slice(1).map(function (g) { return 100 * (luz(g) - luz(4)) / (luz(4) + f[0]); });
  ok(c.every(function (x, i) { return Math.abs(x - f[1][i]) <= Math.max(0.05, 0.03 * f[1][i]); }),
    'reflejo ' + 100 * f[0] + ' %: ' + c.map(function (x) { return x.toFixed(1); }).join(' / ') + ' %');
});

console.log('\n— 3. La ficha del mapa —');
// Las formas de `img` que emite el plugin (bitacora_datos_publico_js).
var sim = { archivo: 'a.webp', etiqueta: '', origen: 'simulada' }, sub = { archivo: 'b.webp', etiqueta: 'boceto', origen: 'subida' };
[['sin imagen', { img: null }],
 ['un boceto como cadena', { img: 'b.webp' }],
 ['bocetos y anexo subidos', { img: [sub, sub], anexos: [{ img: 'c.webp', origen: 'subida' }] }],
 ['datos anteriores a `origen`', { img: [{ archivo: 'b.webp', etiqueta: 'x' }], anexos: [{ img: 'c.webp' }] }]
].forEach(function (c) { ok(P.deEntrada(c[1]) === '', c[0] + ': no aparece'); });
[['una simulada sola', { img: [sim] }],
 ['boceto y simulada', { img: [sub, sim] }],
 ['boceto con anexo simulado', { img: 'b.webp', anexos: [{ img: 'c.webp', origen: 'simulada' }] }]
].forEach(function (c) {
  ok(P.deEntrada(c[1]).indexOf('<span>Simulación · comprueba tu pantalla</span>') > 0, c[0] + ': aparece y lo dice');
});
var m = P.deEntrada({ img: [sim] });
function abierto(x) { return x.slice(x.indexOf('</summary>')); }
ok(abierto(m) === abierto(h), 'al abrir, el mismo consejo y los mismos grises que en los otros dos sitios');
ok(/<details class="mw-penumbra mw-penumbra-ficha">/.test(m) && /\.mw-penumbra-ficha\{[^}]*text-align:center/.test(m),
  'nace cerrado y va centrado, como el resto de la columna de la imagen');
// Sin el triángulo nativo, la flecha es lo que dice que se despliega.
var dibujos = m.match(/<svg[^>]*>/g) || [];
ok(dibujos.length === 2 && dibujos.every(function (d) { return /aria-hidden="true"/.test(d); }), 'icono y flecha, mudos para el lector de pantalla');
ok(/\.mw-penumbra-ficha\[open\] summary [^{]*\{transform:rotate\(180deg\)\}/.test(m), 'la flecha gira al abrir');

console.log(fallos ? '\n' + fallos + ' fallo(s)' : '\nTodo correcto');
process.exit(fallos ? 1 : 0);
