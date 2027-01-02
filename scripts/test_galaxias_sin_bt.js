#!/usr/bin/env node
/* Una galaxia sin BT en el RC3 entra igual en el catálogo.

   gen_galaxias.py tiraba toda fila del RC3 sin BT, y con ella las Antennae
   (NGC 4038/4039, Bmag 10,91/11,0): el render de Gaia no las pintaba aunque el
   parche de PanSTARRS sí las traía. Esta prueba falla si la capa difusa vuelve
   a no ver su campo. Comprueba también que las compañeras débiles (#418) salen en
   el campo de su anfitriona, y que ninguna lleva una posición redondeada (#867).

   Uso:  node scripts/test_galaxias_sin_bt.js */
'use strict';

var path = require('path');
var RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js'));
var P = global.window.BitacoraPS1;

var fallos = 0;
function ok(c, t) { console.log('  ' + (c ? 'ok  ' : 'FALLA') + '  ' + t); if (!c) fallos++; }

var catalogo = P.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);
var nombres = P.ps1GalaxiasDelCampo(catalogo, 180.47, -18.87, 30).map(function (g) { return g.nombre; });
ok(nombres.indexOf('NGC 4038') >= 0, 'NGC 4038 entra en el campo de las Antennae (' + nombres.join(', ') + ')');
ok(nombres.indexOf('NGC 4039') >= 0, 'NGC 4039 también');

// Las compañeras de NGC 7331 (B 14,4–15,2) entran por la regla de compañeras (#418).
var grupo = P.ps1GalaxiasDelCampo(catalogo, 339.267, 34.4156, 30).map(function (g) { return g.nombre; });
['NGC 7335', 'NGC 7337', 'NGC 7340'].forEach(function (n) {
  ok(grupo.indexOf(n) >= 0, n + ' entra en el campo de NGC 7331 (' + grupo.join(', ') + ')');
});
ok(grupo.filter(function (n) { return n === 'NGC 7331'; }).length === 1, 'y NGC 7331 no sale repetida');

// #854: con BT medida el corte llega a 14. NGC 3187 (BT 13,91) completa el grupo de NGC 3190.
var leo = P.ps1GalaxiasDelCampo(catalogo, 154.5235, 21.8323, 30).map(function (g) { return g.nombre; });
['NGC 3185', 'NGC 3187', 'NGC 3190', 'NGC 3193'].forEach(function (n) {
  ok(leo.filter(function (m) { return m === n; }).length === 1, n + ' sale una vez en el campo de NGC 3190 (' + leo.join(', ') + ')');
});
function fila(n) { return window.BITACORA_GALAXIAS.filter(function (g) { return g[0] === n; })[0]; }
ok(fila('NGC 3187')[6] === 96, 'NGC 3187 lleva el ángulo de HyperLEDA, no 0°');
ok((fila('NGC 2623') || [])[6] === 50, 'NGC 2623, sin ángulo en HyperLEDA, entra con el de Siena (#886)');
ok(window.BITACORA_GALAXIAS.some(function (g) { return g[1] === 'UGC 8872' && g[6] === 35; }), 'UGC 8872, sin ángulo en HyperLEDA, entra con el de NED (#886)');
ok((fila('NGC 7594') || [])[6] === 80, 'NGC 7594 entra con el de NED, que la llama IC 5306 (#886)');
ok(!fila('NGC 2744'), 'NGC 2744, alargada y sin ángulo fiable en ninguna fuente, no entra');

// #859: con mB el corte llega también a 14, y con la misma regla para las alargadas sin ángulo.
ok((fila('NGC 931') || [])[6] === 76, 'NGC 931 (solo mB, 13,57) entra con el ángulo de HyperLEDA');
ok((fila('NGC 3654') || [])[6] === 45, 'NGC 3654 (solo mB), sin ángulo en HyperLEDA, entra con el de NED (#886)');
ok((fila('A 1353+18') || [])[6] === 121, 'A 1353+18 (solo mB), sin ángulo en HyperLEDA, entra con el de NED (#886)');
// #418: una débil del RC3 (B hasta 15,5) entra si está a 10′ o menos de una galaxia del corte general.
var quinteto = P.ps1GalaxiasDelCampo(catalogo, 339.0, 33.965, 20).map(function (g) { return g.nombre; });
['NGC 7317', 'NGC 7318A', 'NGC 7318B', 'NGC 7319', 'NGC 7320'].forEach(function (n) {
  ok(quinteto.filter(function (m) { return m === n; }).length === 1, n + ' sale una vez en el Quinteto de Stephan');
});
/* B de cada fila, de los TSV del RC3; las de los dos «debiles» son las compañeras. */
var fs = require('fs'), debil = {}, magB = {}, sinAngulo = {};
['rc3_brillantes.tsv', 'rc3_mb.tsv', 'rc3_debiles.tsv', 'rc3_debiles_mb.tsv'].forEach(function (f) {
  var l = fs.readFileSync(path.join(RAIZ, 'mapa', 'datos', f), 'latin1').split(/\r?\n/);
  l.slice(l.findIndex(function (x) { return x.indexOf('---') === 0; }) + 1).forEach(function (x) {
    var c = x.split('\t'), limpia = function (t) { return (t || '').trim().split(/\s+/).join(' '); };
    if (c.length < 11 || (/_mb/.test(f) && c[8].trim())) return;
    var k = limpia(c[0]) + '|' + limpia(c[1]);
    magB[k] = +(c[8].trim() || c[11]);
    sinAngulo[k] = !c[7].trim();
    if (/debiles/.test(f)) debil[k] = magB[k];
  });
});
function clave(g) { return g[0] + '|' + g[1]; }
function lejos(a, b) {   // separación en ′
  var dRa = ((a[2] - b[2] + 540) % 360 - 180) * Math.cos(a[3] * Math.PI / 180);
  return Math.hypot(dRa, a[3] - b[3]) * 60;
}
var comp = window.BITACORA_GALAXIAS.filter(function (g) { return clave(g) in debil; });
var corte = window.BITACORA_GALAXIAS.filter(function (g) { return !(clave(g) in debil); });
var solas = [], repetidas = [], ausentes = [];
comp.forEach(function (g) {
  var anf = corte.slice().sort(function (a, b) { return lejos(g, a) - lejos(g, b); })[0];
  // 10′ y un margen: el catálogo redondea la posición.
  if (lejos(g, anf) > 10.01 || g[3] <= -30 || debil[clave(g)] > 15.5) solas.push(clave(g));
  var campo = P.ps1GalaxiasDelCampo(catalogo, anf[2], anf[3], 20).map(function (x) { return x.nombre; });
  var veces = function (f) { return campo.filter(function (x) { return x === (f[0] || f[1]); }).length; };
  if (veces(g) !== 1) ausentes.push(clave(g));
  // Al sur de −30° o sin caber en su parche (M31, M33), la anfitriona no la da el campo.
  if (veces(anf) !== (anf[3] > -30 && P.ps1CabeEnParche(anf) ? 1 : 0)) repetidas.push(clave(anf));
});
ok(comp.length > 100 && !solas.length, comp.length + ' compañeras, todas con B hasta 15,5, al norte de −30° y a 10′ de su anfitriona; fuera: ' + solas.length);
ok(!ausentes.length, 'cada una sale una vez en el campo de su anfitriona; no: ' + ausentes.slice(0, 5).join(', '));
ok(!repetidas.length, 'y la anfitriona no sale repetida; sí: ' + repetidas.slice(0, 5).join(', '));
// Una alargada de B 13,5 o más que el RC3 trae sin ángulo lo lleva de HyperLEDA o de NED, o no entra: a 0° sería inventado.
// Estas dos llevan un ángulo de HyperLEDA con más de 20° de error: aceptado por el dueño el 2026-12-30 (#893, angulos_886.txt).
var SIN_OTRA_FUENTE = ['A 1300-17', 'A 0327-04'];
var conAngulo = {}, dudosas = [];
['pa_hyperleda.tsv', 'pa_ned.tsv'].forEach(function (f) {
  fs.readFileSync(path.join(RAIZ, 'mapa', 'datos', f), 'utf8').split('\n').forEach(function (x) {
    var c = x.split('\t');
    if (x[0] === '#' || c.length < 3) return;
    conAngulo[c[0] + '|' + c[1]] = +c[2];
    if (f === 'pa_hyperleda.tsv' && +c[3] > 20 && SIN_OTRA_FUENTE.indexOf(c[0] || c[1]) < 0) dudosas.push(c[0] || c[1]);
  });
});
var inventadas = window.BITACORA_GALAXIAS.filter(function (g) { return g[5] < 0.7 && magB[clave(g)] >= 13.5 && sinAngulo[clave(g)] && conAngulo[clave(g)] !== g[6]; });
ok(!inventadas.length, 'ninguna alargada de B 13,5 o más va a un ángulo inventado; sí: ' + inventadas.slice(0, 5).map(clave).join(', '));
ok(!dudosas.length, 'ni a uno que HyperLEDA da con más de 20° de error; sí: ' + dudosas.join(', '));
ok(fila('NGC 7340')[6] === 175 && fila('NGC 7318B')[6] === 24, 'NGC 7340 lleva el ángulo de NED y NGC 7318B el de HyperLEDA');
ok(!fila('NGC 3799') && !fila('NGC 4864') && !fila('NGC 4410A') && !fila('A 0936-04B'),
  'NGC 3799 (medidas que se contradicen), NGC 4864 (casi redonda), NGC 4410A y A 0936-04B (una sola fuente sin confirmar) no entran');
// #867: el RC3 da algunas posiciones redondeadas a 0,1 min de AR y 1′ de declinación; el generador las cambia por las de HyperLEDA o NED.
function entero(x) { return Math.abs(x - Math.round(x)) < 0.002; }
var redondeadas = window.BITACORA_GALAXIAS.filter(function (g) { return entero(g[2] / 0.025) && entero(g[3] * 60); });
ok(!redondeadas.length, 'ninguna galaxia lleva la posición redondeada del RC3; sí, ' + redondeadas.length + ': ' + redondeadas.slice(0, 5).map(clave).join(', '));
function grados(t) { var p = t.split(' ').map(function (x) { return Math.abs(+x); }); return (t[0] === '-' ? -1 : 1) * (p[0] + p[1] / 60 + p[2] / 3600); }
var sitio = {}, movidas = 0, malPuestas = [];
fs.readFileSync(path.join(RAIZ, 'mapa', 'datos', 'posiciones_hyperleda.tsv'), 'utf8').split('\n').forEach(function (l) {
  var c = l.split('\t');
  if (l[0] !== '#' && c.length > 4) sitio[c[0] + '|' + c[1]] = [grados(c[2]) * 15, grados(c[3])];
});
window.BITACORA_GALAXIAS.forEach(function (g) {
  var s = sitio[clave(g)];
  if (!s) return;
  movidas++;
  if (Math.abs(g[2] - s[0]) > 1e-4 || Math.abs(g[3] - s[1]) > 1e-4) malPuestas.push(clave(g));
});
ok(movidas > 200 && !malPuestas.length, 'las ' + movidas + ' galaxias de posiciones_hyperleda.tsv están donde dice la tabla; no, ' + malPuestas.length + ': ' + malPuestas.slice(0, 5).join(', '));
function porAlt(a) { return window.BITACORA_GALAXIAS.filter(function (g) { return g[1] === a; })[0]; }
ok(['UGC 4856', 'MCG 5-22- 20'].every(function (a) { return porAlt(a) && sitio[clave(porAlt(a))]; }), 'UGC 4856 y MCG 5-22- 20, mal sin estar redondeadas, también salen de la tabla');
ok((porAlt('MCG 3-30- 83') || [])[6] === 158, 'MCG 3-30- 83, que con su posición buena queda a 10′ de NGC 3861, entra con el ángulo de HyperLEDA');
// #924: el simulador toma por núcleo la fuente de Gaia a centroGalaxiaAs (4″) o menos del centro. Se compara con esa fuente, no con
// la tabla de donde sale el centro (ADR 0074, regla 7). No entran NGC 3313 (ESO 501- 50), sin
// decidir, ni NGC 2470 (UGC 4091): su fuente es una estrella y su núcleo ya está a menos de 4″ del centro (ADR 0077).
var nucleos = 0;
fs.readFileSync(path.join(RAIZ, 'scripts', 'fixtures', 'gaia', 'nucleos_924.csv'), 'utf8').split('\n').forEach(function (l) {
  var c = l.split(','), g = porAlt(c[0]);
  if (l[0] === '#' || c.length < 4 || c[0] === 'alt' || c[0] === 'ESO 501- 50' || c[0] === 'UGC 4091') return;
  nucleos++;
  var d = g ? Math.hypot((g[2] - c[1]) * Math.cos(c[2] * Math.PI / 180), g[3] - c[2]) * 3600 : Infinity;
  // Una línea por galaxia: ESPERADOS cuenta las FALLA, y si una corregida se estropea la cuenta sube y el rojo es nuevo.
  ok(d <= P.cfg.centroGalaxiaAs, '#924: ' + (g ? clave(g) : c[0]) + ' tiene el centro a 4″ o menos de su núcleo; está a ' + d.toFixed(1) + '″');
});
ok(nucleos === 13, 'el #924 vigila trece galaxias; son ' + nucleos);
console.log(fallos ? '\n' + fallos + ' fallo(s).' : '\ntodo en orden.');
process.exit(fallos ? 1 : 0);
