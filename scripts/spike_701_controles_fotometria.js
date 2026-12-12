#!/usr/bin/env node
/* Controles de calibración de la fotometría PS1 (ADR 0046, #701), sin red.

   Regla (fijada en el ADR antes de medir): HII del catálogo CON magnitud de
   catálogo (no derivada), Dec > −30°, ps1CabeEnParche, no nudo (lo garantiza el
   generador: las de magnitud no pasan por la regla de nudos, así que aquí se
   aplica a mano con galaxias-datos.js a 3 r_e), y μ_e de la fila > MU_MIN + 0,01
   (las que tocan el suelo llevan una magnitud recortada, no medida).

   Galaxias (calibración del método): Dec > −30°, ps1CabeEnParche,
   9″ ≤ r_e ≤ 110″ (el rango de tamaño de las 9 HII que se pintan), sin
   ninguna otra difusa del catálogo en su campo PS1; 40, estratificadas en
   log10(r_e) (ver abajo).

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
  if (f[3] <= -30 || f[4] < 9 || f[4] > 110 || !PS1.ps1CabeEnParche(f)) return false;
  var campo = PS1.ps1GalaxiasDelCampo(PS1.ps1CatalogoDifuso(GAL, NEB), f[2], f[3], PS1.ps1LadoDeFila(f));
  return campo.length === 1 && campo[0].nombre === f[0];
}).sort(function (a, b) { return a[2] - b[2]; });
/* Estratificada en log10(r_e): 4 tramos de igual anchura entre 9″ y 110″, y en
   cada uno 10 a paso fijo en AR (índice round(i·N/10)). Da brazo de palanca a
   las pendientes de M1b y M1c (revisión de a016a24). */
var L0 = Math.log10(9), L1 = Math.log10(110), TRAMOS = 4, POR_TRAMO = 10, gal = [];
for (var t = 0; t < TRAMOS; t++) {
  var a = L0 + t * (L1 - L0) / TRAMOS, b = L0 + (t + 1) * (L1 - L0) / TRAMOS;
  var en = cand.filter(function (f) { var l = Math.log10(f[4]); return l >= a && (t === TRAMOS - 1 ? l <= b : l < b); });
  for (var k = 0; k < POR_TRAMO && en.length; k++) gal.push(en[Math.min(en.length - 1, Math.round(k * en.length / POR_TRAMO))]);
  console.log('tramo ' + Math.pow(10, a).toFixed(1) + '–' + Math.pow(10, b).toFixed(1) + '″: ' + en.length + ' candidatas');
}
console.log('\ngalaxias candidatas: ' + cand.length + '; elegidas: ' + gal.length);
console.log(gal.map(function (f) { return f[0]; }).join(', '));
function sd(a) { var m = a.reduce(function (x, y) { return x + y; }, 0) / a.length; return Math.sqrt(a.reduce(function (x, y) { return x + (y - m) * (y - m); }, 0) / (a.length - 1)); }
var mg = gal.map(muModelo), mh = ctl.map(muModelo), lr = gal.map(function (f) { return Math.log10(f[4]); });
var rR = Math.max.apply(null, lr) - Math.min.apply(null, lr), rM = Math.max.apply(null, mg) - Math.min.apply(null, mg);
console.log('r_e de la muestra: ' + Math.min.apply(null, gal.map(function (f) { return f[4]; })) + '–' +
  Math.max.apply(null, gal.map(function (f) { return f[4]; })) + '″ (' + rR.toFixed(2) + ' dex, sd ' + sd(lr).toFixed(2) + ')');
console.log('μ_modelo de la muestra: ' + Math.min.apply(null, mg).toFixed(2) + '–' + Math.max.apply(null, mg).toFixed(2) +
  ' (' + rM.toFixed(2) + ' mag/″², sd ' + sd(mg).toFixed(2) + ')');
console.log('σ_MAD de μ_modelo (caso malo de M1): galaxias ' + sigma(mg).toFixed(2) + ' (n ' + mg.length +
  '), HII ' + sigma(mh).toFixed(2) + ' (n ' + mh.length + ')');
/* Listones de pendiente: 0,5 mag de sesgo de punta a punta del rango; caso
   malo: 1 mag. Error típico de la pendiente con σ = 0,45 y n = 30 (el mínimo
   medible), por mínimos cuadrados. */
var n = 30, eR = 0.45 / (sd(lr) * Math.sqrt(n - 1)), eM = 0.45 / (sd(mg) * Math.sqrt(n - 1));
/* Theil-Sen: eficiencia asintótica ~91 % frente a mínimos cuadrados (Sen 1968),
   error típico ×1/√0,91 ≈ ×1,05. Tasas con aproximación normal. */
function Phi(z) { var t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2);
  var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
[['M1b', 0.5 / rR, 1 / rR, eR], ['M1c', 0.5 / rM, 1 / rM, eM]].forEach(function (c) {
  var e = c[3] / Math.sqrt(0.91), z = c[1] / e;
  console.log(c[0] + ' Theil-Sen: error típico ' + e.toFixed(3) + ', listón a ' + z.toFixed(2) + ' errores típicos de 0 y del caso malo; ' +
    'método bueno falla ' + (200 * (1 - Phi(z))).toFixed(0) + ' %, caso malo pasa ' + (100 * (1 - Phi((c[2] - c[1]) / e))).toFixed(1) + ' %');
});
console.log('M1b: listón ' + (0.5 / rR).toFixed(2) + ' mag/dex, caso malo ' + (1 / rR).toFixed(2) + ', error típico ' + eR.toFixed(2));
console.log('M1c: listón ' + (0.5 / rM).toFixed(3) + ' por mag/″², caso malo ' + (1 / rM).toFixed(3) + ', error típico ' + eM.toFixed(3));
