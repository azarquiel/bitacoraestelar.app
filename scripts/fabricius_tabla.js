/* Tabla A.1 de Fabricius et al. 2021 contra la completitud de producción:
   celdas modelo/tabla por cúmulo, región y bin de G, más el conjunto de
   campo abierto de #635. Lo usan test_completitud_fabricius.js y los spikes
   que miden sobre la tabla, con require (no eval: retro de #636).

   var F = require('./fabricius_tabla.js');  F.celdas(F.filas[0]) */
'use strict';

global.window = {};
global.document = undefined;
var fs = require('fs'), path = require('path');
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../simulador_ocular/resources/js/globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos;


var tabla = {};
fs.readFileSync(path.join(__dirname, '../simulador_ocular/docs/validacion/fabricius2021_tabla_a1.csv'), 'utf8')
  .trim().split('\n').slice(1).forEach(function (l) {
    var c = l.split(',');
    (tabla[c[0]] = tabla[c[0]] || {})[c[1]] = c.slice(2).map(function (x) { return x === '' ? null : +x; });
  });
function nombre(n) {
  var m = n.match(/^NGC0*(\d+)$/);
  return m ? 'NGC ' + m[1] : n.replace(/^PAL0*/, 'Pal ');
}
var LADO = 202, H = 4, REGIONES = { core: [0, 30], out: [30, 132] }, G0 = 11, NB = 10;

function bprp(Mv) { return Mv < 0 ? C.config.bprpGigante : Mv < 3.5 ? C.config.bprpSubgigante : C.config.bprpSecuencia; }

// Celdas de un cúmulo con el CFG del momento: modelo y tabla (puntos %),
// región y bin b (G de G0 + b a G0 + b + 2). `release` (ADR 0054) va a pob.completitud.
function celdas(t, release) {
  var fila = t.fila;
  var pob = C.poblacion(C.fichaDeFila(fila));
  var mAp = pob.magnitudes, nb = pob.estrellasPorBin, dm = pob.dm, d = [];
  var bin = Array.prototype.map.call(mAp, function (m) {
    return Math.floor(m + R.gMenosV(bprp(m - dm)) - G0);   // bin de 2 mag empieza en G0 + b
  });
  Object.keys(REGIONES).forEach(function (reg) {
    var lim = REGIONES[reg], sn = new Float64Array(NB), sc = new Float64Array(NB);
    for (var x = -LADO / 2 + H / 2; x < LADO / 2; x += H) for (var y = -LADO / 2 + H / 2; y < LADO / 2; y += H) {
      var r = Math.hypot(x, y);
      if (r < lim[0] || r >= lim[1]) continue;
      var s = pob.sigma(r);
      for (var i = 0; i < mAp.length; i++) {
        var c = null;
        for (var b = Math.max(0, bin[i] - 1); b <= bin[i] && b < NB; b++) {   // los bins se solapan
          if (c === null) c = pob.completitud(mAp[i], r, undefined, release);
          sn[b] += s * nb[i]; sc[b] += s * nb[i] * c;
        }
      }
    }
    tabla[t.n][reg].forEach(function (o, b) {
      if (o != null && sn[b] > 0) d.push({ mod: 100 * sc[b] / sn[b], tab: o, reg: reg, b: b });
    });
  });
  return d;
}
var filas = Object.keys(tabla).map(function (n) {
  var f = global.window.BITACORA_GLOBULARES.filter(function (x) { return x[0] === nombre(n); })[0];
  return f && { fila: f, n: n };
}).filter(Boolean);
function diferencias(t) { return celdas(t).map(function (x) { return x.mod - x.tab; }); }
// Corre fn con constantes de CFG cambiadas y las restaura.
function conCfg(cambios, fn) {
  var guardado = {};
  Object.keys(cambios).forEach(function (k) { guardado[k] = C.config[k]; C.config[k] = cambios[k]; });
  try { return fn(); } finally { Object.assign(C.config, guardado); }
}
function media(d) { return d.reduce(function (a, x) { return a + x; }, 0) / d.length; }
function rms(d) { return Math.sqrt(media(d.map(function (x) { return x * x; }))); }
/* #635 · Celdas del campo abierto: sin M13 y con factor de crowding ≥ 0,9,
   factor = c_modelo / c_modelo sin crowding (k = 0: m_crowd = ∞). Se eligen con
   el modelo vigente al prerregistrar (k 75, gaiaM50 20, gaiaAncho 0,4) y no con
   el CFG del momento: ajustar el límite no puede mover el conjunto (ADR 0039). */
var SELECCION_635 = { gaiaCrowdingK: 75, gaiaM50: 20, gaiaAncho: 0.4 };
function conjuntoCampoAbierto() {
  return conCfg(SELECCION_635, function () {
    var claves = {};
    filas.forEach(function (f) {
      if (f.n === 'NGC6205') return;
      var con = celdas(f), sin = conCfg({ gaiaCrowdingK: 0 }, function () { return celdas(f); });
      con.forEach(function (x, i) { if (x.mod / sin[i].mod >= 0.9) claves[f.n + ' ' + x.reg + ' ' + x.b] = true; });
    });
    return claves;
  });
}
// Celdas del conjunto con el CFG del momento.
function enConjunto(claves) {
  var out = [];
  filas.forEach(function (f) {
    celdas(f).forEach(function (x) { if (claves[f.n + ' ' + x.reg + ' ' + x.b]) out.push(x); });
  });
  return out;
}

module.exports = { R: R, C: C, tabla: tabla, filas: filas, celdas: celdas, diferencias: diferencias,
  conCfg: conCfg, media: media, rms: rms, bprp: bprp, LADO: LADO, H: H, REGIONES: REGIONES, G0: G0, NB: NB,
  SELECCION_635: SELECCION_635, conjuntoCampoAbierto: conjuntoCampoAbierto, enConjunto: enConjunto };
