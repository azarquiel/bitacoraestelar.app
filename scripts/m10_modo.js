/* ADR 0054 (#735) · Tabla de M10 y f_rel para los arneses, bajo un modo.

   --modo <m> o MODO_M10=<m>, con m en:
     principal  la tabla tal cual (resources/js/bitacora-cumulos-m10.js)
     malo       M10 = 21,1 en todos los anillos, misma f_rel (criterio 6)
     frel1      f_rel = 1 (informe sin veredicto)
     variante   la tabla de la variante (celda única 0-1,5′; dr4_735/m10_variante.js)
     variante-malo  la variante con M10 = 21,1 (criterio 6 de la variante)
   Sin modo no se carga nada: la c de hoy. Se requiere después de `global.window = …`;
   `completitud` lee window.BitacoraM10 en cada llamada.

   var M = require('./m10_modo.js');  M.modo, M.conTabla(false, fn) */
'use strict';
var path = require('path');
var i = process.argv.indexOf('--modo');
var MODO = i > 0 ? process.argv[i + 1] : (process.env.MODO_M10 || '');
var FICHERO = {
  principal: '../resources/js/bitacora-cumulos-m10.js', malo: '../resources/js/bitacora-cumulos-m10.js',
  frel1: '../resources/js/bitacora-cumulos-m10.js',
  variante: '../simulador_ocular/docs/validacion/dr4_735/m10_variante.js',
  'variante-malo': '../simulador_ocular/docs/validacion/dr4_735/m10_variante.js'
};
if (MODO && !FICHERO[MODO]) throw new Error('modo M10 desconocido: ' + MODO + ' (principal|malo|frel1|variante|variante-malo)');
var tabla = null;
if (MODO) {
  global.window = global.window || {};
  var previa = global.window.BitacoraM10;
  require(path.join(__dirname, FICHERO[MODO]));
  tabla = global.window.BitacoraM10;
  global.window.BitacoraM10 = previa;
  Object.keys(tabla).forEach(function (id) {
    Object.keys(tabla[id]).forEach(function (rel) {
      var t = tabla[id][rel];
      t.m10Real = t.m10.slice();   // la de la tabla, para la etiqueta «escala no verificada» (M10_DR4 < 17,5)
      if (/malo$/.test(MODO)) t.m10 = t.m10.map(function () { return 21.1; });
      if (MODO === 'frel1') t.fRel = t.fRel.map(function (fa) { return fa.map(function () { return 1; }); });
    });
  });
}
// Con tabla (true) o sin ella (false, la c de `main`) mientras corre fn.
function conTabla(si, fn) {
  var antes = global.window.BitacoraM10;
  global.window.BitacoraM10 = si ? tabla : undefined;
  try { return fn(); } finally { global.window.BitacoraM10 = antes; }
}
if (tabla) global.window.BitacoraM10 = tabla;
function pares() {
  return tabla ? Object.keys(tabla).map(function (id) { return id + ' ' + Object.keys(tabla[id]).join('/'); }).join(', ') : '';
}
// M10 real más brillante de los anillos con centro ≤ xMax r_h (null sin tabla para el par).
function m10Min(id, rel, xMax) {
  var t = tabla && tabla[id] && tabla[id][rel];
  if (!t) return null;
  return Math.min.apply(null, t.m10Real.filter(function (m, j) { return j === 0 || t.centros[j] <= xMax; }));   // el primero siempre: la celda de la variante centra en 0,75′
}
module.exports = { m10Min: m10Min, modo: MODO, tabla: tabla, conTabla: conTabla, pares: pares,
                   etiqueta: MODO ? ' · M10 ' + MODO : '' };
