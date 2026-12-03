'use strict';
/* Regla de L551-1 (ADR 0043, enmienda de #674). Marco LINEAL.

   Se juzgan las celdas cuyo sprite tiene Rtot ≥ umbral; ΣF₀ es el ΣF de la
   de menor aumento entre ellas. Verde si hay al menos MIN_CELDAS juzgadas y
   todas dan ΣF/ΣF₀ dentro de BANDA. Con una sola celda, el cociente es 1 por
   construcción y no prueba nada. */

var BANDA = [0.90, 1.10];
var UMBRAL_PX = 3;
var MIN_CELDAS = 2;

/* filas: [{M, Rtot, sumaF}] de una combinación, en cualquier orden.
   Devuelve { M0, q, n, lo, hi, verde }; q[i] es ΣF/ΣF₀ de filas[i], o null si no se juzga. */
function juzgar(filas, umbral) {
  var ref = null;
  filas.forEach(function (f) { if (f.Rtot >= umbral && (ref == null || f.M < ref.M)) ref = f; });
  var q = filas.map(function (f) { return ref != null && f.Rtot >= umbral ? f.sumaF / ref.sumaF : null; });
  var juzgadas = q.filter(function (x) { return x != null; });
  var lo = Math.min.apply(null, juzgadas), hi = Math.max.apply(null, juzgadas);
  return {
    M0: ref && ref.M, q: q, n: juzgadas.length, lo: lo, hi: hi,
    verde: juzgadas.length >= MIN_CELDAS && lo >= BANDA[0] && hi <= BANDA[1]
  };
}

/* Umbrales del barrido: de 2,5 a 4 px en pasos de 0,01 px. */
function umbralesBarrido() {
  var u = [];
  for (var c = 250; c <= 400; c++) u.push(c / 100);
  return u;
}

/* Lee un volcado en tabla Markdown (rejilla_551_main.txt, continuo_551_rama.txt):
   columnas por cabecera, Rtot y ΣF/Fref o ΣF medido. Devuelve { 'D mm, g G': filas }. */
function leerVolcado(fichero) {
  var iR = -1, iF = -1, por = {};
  require('fs').readFileSync(fichero, 'utf8').split('\n').forEach(function (l) {
    var c = l.split('|').map(function (x) { return x.trim(); });
    if (c[1] === 'D') { iR = c.indexOf('Rtot'); iF = c.indexOf('ΣF/Fref'); if (iF < 0) iF = c.indexOf('ΣF medido'); return; }
    if (iR < 0 || iF < 0 || !/^\d/.test(c[1])) return;
    var k = c[1] + ' mm, g ' + c[2];
    (por[k] = por[k] || []).push({ M: +c[3], Rtot: +c[iR], sumaF: +c[iF] });
  });
  return por;
}

module.exports = { BANDA: BANDA, UMBRAL_PX: UMBRAL_PX, MIN_CELDAS: MIN_CELDAS,
  juzgar: juzgar, umbralesBarrido: umbralesBarrido, leerVolcado: leerVolcado };
