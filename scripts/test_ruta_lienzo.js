/* Test de la ruta del viaje en la galaxia: nada se repinta por fotograma
   (mapa/js/via-lactea-app.js, mapa/js/via-lactea-viaje.js).

   El fallo que fija: en Zen 1.25.1b (Firefox 161) con GPU AMD, la ruta animada
   llevó Zen GPU Helper a 11-17 GB en 3-8 minutos; WindowServer dejó de
   responder 40 s, el watchdog lo reinició y la sesión del Mac se cerró. Pasó
   con cualquier viaje (79 y 4). Probado en Zen:
     - SVG dentro de #mw-content, repintado por fotograma: se dispara.
     - el mismo SVG sin drop-shadow: se dispara.
     - <canvas> de pantalla repintado por fotograma: se dispara.
     - ese canvas BORRADO por fotograma sin dibujar nada (?diag=vacia): se dispara.
     - «Reducir movimiento» (sin bucle): estable.
   La causa es subir a la GPU una superficie de pantalla entera por fotograma,
   no lo que se dibuja. Ahora el lienzo solo se repinta al cambiar de tramo o al
   mover el mapa, y la nave y su luz se mueven con transform.

   Sin seam para la memoria de la GPU (pide Zen + AMD reales): se fija la
   estructura que la evita, por patrón como test_ruta_perspectiva_canto.js, y se
   prueba de verdad trazarFondo.
   Sin framework:  node scripts/test_ruta_lienzo.js */

'use strict';

var fs = require('fs');
var app = fs.readFileSync(__dirname + '/../mapa/js/via-lactea-app.js', 'utf8');
var html = fs.readFileSync(__dirname + '/../mapa/mapa.html', 'utf8');
global.window = global;
var VLViaje = require('../mapa/js/via-lactea-viaje.js');

var fallos = 0;
function eq(a, b, et) {
  if (a === b) { console.log('  ok   ' + et); }
  else { fallos++; console.log('  FALLA ' + et + '\n         esperado ' + JSON.stringify(b) + '\n         obtenido ' + JSON.stringify(a)); }
}

console.log('la ruta vive fuera de la capa escalada:');
eq(/rutaLienzo = document\.createElement\('canvas'\)/.test(app), true, 'la ruta quieta es un <canvas>');
eq(/plano\.parentNode\.insertBefore\(rutaLienzo, plano\.nextSibling\)/.test(app), true,
   'en el visor, hermana de #mw-plano, no dentro de #mw-content');
eq(/img\.appendChild\(ruta/.test(app), false, 'nada de la ruta cuelga de #mw-content');
eq(/caja = viewer\.getBoundingClientRect\(\)/.test(app), true, 'los vértices se miden contra el visor');

console.log('por fotograma solo se mueve la nave, sin repintar:');
var pintar = app.slice(app.indexOf('function pintarRuta'), app.indexOf('function dibujarRuta'));
eq(/clearRect|trazarFondo|trazarCanvas/.test(pintar), false, 'pintarRuta no borra ni dibuja el lienzo él mismo');
eq(/if \(estado\.tramo !== tramoPintado\) pintarFondo\(estado\.tramo\)/.test(pintar), true,
   'el lienzo se repinta solo al cambiar de tramo');
eq(/moverNave\(partes\.cabeza, true\)/.test(pintar), true, 'y la nave se mueve aparte');
var mover = app.slice(app.indexOf('function moverNave'), app.indexOf('function pintarRuta'));
eq(/style\.transform = /.test(mover), true, 'moverNave usa transform');
eq(/setAttribute|innerHTML|getContext/.test(mover), false, 'y no toca nada que obligue a repintar');
eq(/#mw-ruta-nave, #mw-ruta-luz \{[^}]*will-change: transform/.test(html), true,
   'la nave y la luz llevan will-change: transform');
eq(/if \(!estado\) \{[\s\S]{0,160}return;\s*\}/.test(pintar), true, 'con movimiento reducido no hay bucle');

console.log('trazarFondo pinta la ruta quieta, sin nave:');
function ctxFalso() {
  var noop = function () {};
  var c = { trazos: [], transformaciones: 0,
    save: noop, restore: noop, beginPath: noop, moveTo: noop, lineTo: noop, closePath: noop, fill: noop,
    translate: function () { c.transformaciones++; }, rotate: function () { c.transformaciones++; },
    scale: function () { c.transformaciones++; },
    stroke: function () { c.trazos.push(c.strokeStyle); } };
  return c;
}
var puntos = [{ sx: 0, sy: 0 }, { sx: 100, sy: 0 }, { sx: 100, sy: 80 }, { sx: 30, sy: 80 }];
var c1 = ctxFalso();
VLViaje.trazarFondo(c1, puntos, 1);
eq(c1.trazos.length, 4, 'con tramo: futuro, pasado, estela y tramo encendido');
eq(c1.transformaciones, 0, 'sin nave (no se traslada ni se gira nada)');
eq(c1.trazos[3], 'rgba(' + VLViaje.ORO + ',' + VLViaje.BRILLO_LEJOS + ')',
   'el tramo encendido, al brillo de las puntas: el de bajo la nave lo pone su luz');
var c2 = ctxFalso();
VLViaje.trazarFondo(c2, puntos, null);
eq(c2.trazos.length, 2, 'sin tramo (movimiento reducido): estela y línea, la ruta entera');
eq(c2.trazos[1], 'rgba(' + VLViaje.ORO + ',' + VLViaje.BRILLO_NAVE + ')', 'con el brillo de siempre');
var c3 = ctxFalso();
VLViaje.trazarFondo(c3, [{ sx: 0, sy: 0 }], 0);
eq(c3.trazos.length, 0, 'un punto solo no es una ruta');

if (fallos) { console.log('\n' + fallos + ' fallo(s).'); process.exit(1); }
console.log('\nok · la ruta de la galaxia no repinta nada por fotograma');
