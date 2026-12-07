/* Sesgo modelo − Tabla A.1 de Fabricius (puntos de completitud, bins G ≤ 19)
   por cúmulo y región, con el CFG de main, ordenado por la c de King de Harris.
   Diagnóstico de la sesión de alcance (ADR 0039, «Alcance y regla de parada»).
   node scripts/sesgo_por_cumulo.js > simulador_ocular/docs/validacion/sesgo_por_cumulo_alcance.txt */
'use strict';
var F = require('./fabricius_tabla.js');
console.log('cumulo\tc_King\tmu_V0\tnucleo<30"(celdas)\tfuera30-132"(celdas)');
F.filas.map(function (f) {
  var d = F.celdas(f);
  function s(reg) {
    var x = d.filter(function (e) { return e.reg === reg && e.b <= 8; });
    return x.length ? F.media(x.map(function (e) { return e.mod - e.tab; })).toFixed(1) + '(' + x.length + ')' : '-';
  }
  return [f.n, f.fila[6], f.fila[7], s('core'), s('out')];
}).sort(function (a, b) { return b[1] - a[1]; }).forEach(function (r) { console.log(r.join('\t')); });
