#!/usr/bin/env node
/* #868: el radio de una galaxia sin radio medido es su semieje de catálogo por
   la mediana de su tipo.

   Antes se buscaba el radio que ponía la isofota de 25 en el borde, y salían
   galaxias de hasta 2,7 semiejes o de casi nada. Se parte de los TSV del RC3 y
   se deshace el ajuste del disco (`ajustar_re_disco`), que el catálogo ya lleva.

   Uso:  node scripts/test_radio_deducido.js */
'use strict';

var fs = require('fs'), path = require('path');
var RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'dso-texturas-datos.js'));
var P = global.window.BitacoraPS1, GAL = global.window.BITACORA_GALAXIAS;

var fallos = 0;
function ok(c, t) { console.log('  ' + (c ? 'ok  ' : 'FALLO') + '  ' + t); if (!c) fallos++; }
function num(s) { s = (s || '').trim(); return s === '' || isNaN(+s) ? null : +s; }
function limpia(s) { return (s || '').trim().split(/\s+/).join(' '); }
function mediana(a) {
  a = a.slice().sort(function (x, y) { return x - y; });
  var m = a.length >> 1;
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

var rc3 = {};
/* El último que trae la fila manda. rc3_mb.tsv va primero: tiene galaxias con mB < 14 y
   BT de 14 o más, que entran como compañeras y no por el corte. */
['rc3_mb.tsv', 'rc3_debiles_mb.tsv', 'rc3_debiles.tsv', 'rc3_brillantes.tsv'].forEach(function (f) {
  var lineas = fs.readFileSync(path.join(RAIZ, 'mapa', 'datos', f), 'latin1').split(/\r?\n/);
  var ini = lineas.findIndex(function (l) { return l.indexOf('---') === 0; });
  lineas.slice(ini + 1).filter(function (l) { return l.trim(); }).forEach(function (l) {
    var c = l.split('\t');
    // log D25 y log Ae: diámetros en 0,1′, o sea 3″ de semieje por unidad.
    rc3[limpia(c[0]) + '|' + limpia(c[1])] = {
      semieje: Math.pow(10, num(c[5])) * 3, logAe: num(c[9]),
      companera: f.indexOf('rc3_debiles') === 0,   // #418: no cuentan para la mediana
      q: Math.min(1, Math.max(0.1, Math.pow(10, -(num(c[6]) || 0))))
    };
  });
});

/* Radio del objeto entero / radio del disco: donde bulbo+disco encierran la
   mitad de la luz, con los topes de la bisección del generador (0,5 a 4). Repite a propósito el
   modelo de ajustar_re_disco (gen_galaxias.py) para contrastarlo (ADR 0008). */
function enteroEntreDisco(n, bt, q) {
  if (bt >= 1) return 1;
  var lo = 0.25, hi = 2;
  for (var i = 0; i < 50; i++) {
    var x = (lo + hi) / 2;
    var luz = (1 - bt) * P.ps1FraccionLuz(n, x) +
              bt * q / Math.max(q, 0.6) * P.ps1FraccionLuz(4, x / 0.2);
    if (luz < 0.5) lo = x; else hi = x;
  }
  return (lo + hi) / 2;
}

var medidas = { 1: [], 4: [] }, deducidas = [], sinCruce = 0;
GAL.forEach(function (g) {
  var r = rc3[g[0] + '|' + g[1]];
  if (!r) { sinCruce++; return; }
  if (r.logAe !== null) { if (!r.companera) medidas[g[8]].push(Math.pow(10, r.logAe) * 3 / Math.sqrt(r.q) / r.semieje); }
  else deducidas.push({ g: g, r: r });
});
ok(sinCruce === 0 && deducidas.length > 2000 && medidas[1].length > 1000 && medidas[4].length > 500,
  'todas las filas cruzan con el RC3 (' + deducidas.length + ' deducidas; medidas ' +
  medidas[1].length + ' y ' + medidas[4].length + ')');

var med = { 1: mediana(medidas[1]), 4: mediana(medidas[4]) };
var malas = deducidas.filter(function (d) {
  var esperado = d.r.semieje * med[d.g[8]];
  var hay = d.g[4] * enteroEntreDisco(d.g[8], d.g[9], d.r.q);
  d.error = Math.abs(hay / esperado - 1);
  // 1 %: el generador integra el bulbo a pasos; 0,005″: el redondeo del catálogo.
  return Math.abs(hay - esperado) > 0.01 * esperado + 0.005;
});
ok(malas.length === 0, 'radio deducido = semieje × mediana de su tipo (' + med[1].toFixed(4) + ' y ' +
  med[4].toFixed(4) + '); fuera: ' + malas.length +
  malas.slice(0, 3).map(function (d) { return ' ' + (d.g[0] || d.g[1]) + ' ' + (100 * d.error).toFixed(1) + ' %'; }).join(','));

function fila(n) { return GAL.filter(function (g) { return g[0] === n; })[0]; }
function luz(g) { return P.ps1FraccionLuz(g[8], P.ps1LadoArcmin(g[4]) * 30 / g[4]); }
['NGC 3630', 'NGC 4441', 'NGC 984'].forEach(function (n) {
  var f = luz(fila(n));
  ok(f >= 0.75, n + ': su imagen abarca el ' + (100 * f).toFixed(0) + ' % de su luz (≥ 75 %)');
});

/* Las que no caben, al norte de −30°: la lista que citan bitacora-ps1.js y el README. */
var fuera = GAL.filter(function (g) { return g[3] > -30 && !P.ps1CabeEnParche(g); })
  .map(function (g) { return g[0]; }).sort();
ok(fuera.join(', ') === 'NGC 224, NGC 598', 'solo M31 y M33 se quedan sin imagen por tamaño: ' + fuera.join(', '));

/* Con el manifiesto publicado, las tres que antes no cabían piden su imagen; M31, no. */
var urls = [];
P.proxyUrl = 'https://proxy-de-mentira/ps1-proxy.php';
global.fetch = function (u) { urls.push(String(u)); return Promise.reject(new Error('sin red')); };
function pide(n) {
  var g = fila(n), S = 32;
  var ctx = { canvas: { width: S, height: S },
              createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
              putImageData: function () {} };
  urls = [];
  return Promise.resolve(P.ps1CapaGalaxias(new Float32Array(S * S), ctx,
    { sqm: 21.5, pupilaSalida: 2, pupilaOjo: 7, transmision: 0.8, aumentos: 150 }, null,
    { ra0: g[2], dec0: g[3], arcmin: 20.8, size: S, estrellas: [], catalogo: P.ps1CatalogoDifuso([g], []), apertura: 300 }))
    .catch(function () {}).then(function () { return urls.length > 0; });
}
(async function () {
  for (var n of ['IC 342', 'Draco', 'Ursa Minor']) ok(await pide(n), n + ' pide su imagen');
  ok(!(await pide('NGC 224')), 'M31 no la pide');
  console.log(fallos ? '\n' + fallos + ' fallo(s).' : '\ntodo en orden.');
  process.exit(fallos ? 1 : 0);
})();
