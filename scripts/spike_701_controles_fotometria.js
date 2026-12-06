#!/usr/bin/env node
/* Controles de calibración de la fotometría PS1 (ADR 0046, #701), sin red.

   Regla (fijada en el ADR antes de medir): HII del catálogo CON magnitud de
   catálogo (no derivada), Dec > −30°, ps1CabeEnParche, no nudo (lo garantiza el
   generador: las de magnitud no pasan por la regla de nudos, así que aquí se
   aplica a mano con galaxias-datos.js a 3 r_e), y μ_e de la fila > MU_MIN + 0,01
   (las que tocan el suelo llevan una magnitud recortada, no medida).

   Galaxias (calibración del método): Dec > −30°, ps1CabeEnParche,
   30″ ≤ r_e ≤ 110″ (el rango de tamaño de las HII juzgadas con r_e ≥ 30″), sin
   ninguna otra difusa del catálogo en su campo PS1; ordenadas por AR y tomadas
   20 a paso fijo (índice round(i·N/20)).

   Imprime las listas y la σ_MAD del μ mediano del MODELO dentro de r < r_e:
   es la σ de Δ que daría una fotometría que no mide nada (caso malo de M1).

   Uso:  node scripts/spike_701_controles_fotometria.js */
'use strict';
var path = require('path');
var RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js'));
var PS1 = window.BitacoraPS1, NEB = window.BITACORA_NEBULOSAS, GAL = window.BITACORA_GALAXIAS;

var MU_MIN = 20.0, DIST_NUDO_RE = 3.0;
/* Las 15 HII con μ asumida (ADR 0045) no son controles: su magnitud es derivada. */
var DERIVADAS = ['NGC1491', 'IC0417', 'IC1795', 'IC1871', 'IC2144', 'IC2162', 'IC4591', 'IC4954', 'NGC2359',
                 'NGC0281', 'NGC1432', 'IC5068', 'IC2599', 'NGC2736', 'NGC3576'];

function sep(a, b, c, d) {
  var r = Math.PI / 180;
  return Math.acos(Math.min(1, Math.sin(b * r) * Math.sin(d * r) + Math.cos(b * r) * Math.cos(d * r) * Math.cos((a - c) * r))) / r * 3600;
}
function muEfectivo(f) {
  var n = f[8], b = 2 * n - 1 / 3 + 0.009876 / n;
  return f[7] + 2.5 * Math.log10(f[4] * f[4] * 2 * Math.PI * n * Math.exp(b) / Math.pow(b, 2 * n) * f[5]);
}
function mediana(a) { var s = a.slice().sort(function (x, y) { return x - y; }); var m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }

var ctl = NEB.filter(function (f) {
  if (f[12] !== 'HII' || DERIVADAS.indexOf(f[0]) >= 0) return false;
  if (f[3] <= -30 || !PS1.ps1CabeEnParche(f)) return false;
  if (GAL.some(function (g) { return sep(f[2], f[3], g[2], g[3]) < DIST_NUDO_RE * g[4]; })) return false;
  return muEfectivo(f) > MU_MIN + 0.01;
});
ctl.forEach(function (f) {
  console.log(f[0].padEnd(8) + ' mag ' + f[7].toFixed(2) + '  r_e ' + String(f[4]).padStart(6) + '″  dec ' +
    f[3].toFixed(1).padStart(6) + '  μ_e cat ' + muEfectivo(f).toFixed(2));
});

/* μ mediano del modelo de producción dentro de r < r_e (rejilla de r_e/40). */
function muModelo(f) {
  var g = PS1.ps1GalaxiasDelCampo([f], f[2], f[3], PS1.ps1LadoDeFila(f))[0];
  var comps = PS1.ps1ComponentesSersic(g), paso = g.reArcsec / 40, v = [];
  for (var y = -40; y <= 40; y++) for (var x = -40; x <= 40; x++) {
    if (x * x + y * y > 1600) continue;
    v.push(PS1.ps1FlujoModelo(comps, g.pa || 0, y * paso, x * paso));
  }
  return -2.5 * Math.log10(mediana(v));
}
function sigma(a) { var m = mediana(a); return 1.4826 * mediana(a.map(function (x) { return Math.abs(x - m); })); }

var cand = GAL.filter(function (f) {
  if (f[3] <= -30 || f[4] < 30 || f[4] > 110 || !PS1.ps1CabeEnParche(f)) return false;
  var campo = PS1.ps1GalaxiasDelCampo(PS1.ps1CatalogoDifuso(GAL, NEB), f[2], f[3], PS1.ps1LadoDeFila(f));
  return campo.length === 1 && campo[0].nombre === f[0];
}).sort(function (a, b) { return a[2] - b[2]; });
var gal = [];
for (var i = 0; i < 20 && cand.length; i++) gal.push(cand[Math.min(cand.length - 1, Math.round(i * cand.length / 20))]);
console.log('\ngalaxias candidatas: ' + cand.length + '; elegidas: ' + gal.length);
console.log(gal.map(function (f) { return f[0]; }).join(', '));
var mg = gal.map(muModelo), mh = ctl.map(muModelo);
console.log('σ_MAD de μ_modelo (caso malo de M1): galaxias ' + sigma(mg).toFixed(2) + ' (n ' + mg.length +
  '), HII ' + sigma(mh).toFixed(2) + ' (n ' + mh.length + ')');
