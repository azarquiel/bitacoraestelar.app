#!/usr/bin/env node
/* Mide cuántas celdas independientes tiene el grano pintado de un globular, para
   la tolerancia por anillo de test_halo_v7_e1.js (E1.2 b). Corre N realizaciones
   del mismo caso y compara, por anillo, la media firmada de sNorm − 1 (sesgo) y su
   dispersión con la que predicen dos áreas de celda: r² y (π/2)·r², con r =
   radioImagenAs (#676).

     node scripts/medir_celda_grano_halo.js ['NGC 104'] [514] [20]

   Resultado del 2026-12-11 (NGC 104, 514×, 20 realizaciones, 200 mm, SQM 21,5,
   1024 px, campo 68°/M): ninguna media sale de 2 errores estándar; la dispersión
   media de los 8 anillos es 0,99× la de (π/2)·r² y 1,24× la de r². */
'use strict';
var H = require('./harness_halo_v7.js');
var id = process.argv[2] || 'NGC 104', M = +(process.argv[3] || 514), N = +(process.argv[4] || 20);
var cum = H.cumulo(id), filas = [], meta = null;
for (var s = 0; s < N; s++) {
  var m = H.medir(cum, { D: 200, sqm: 21.5, realization: s, size: 1024, MAG: M, arcmin: 68 * 60 / M });
  var an = m.granoEn(0.5 * m.rcAs, 3 * m.rcAs, 8).filter(function (a) {
    return a.n > 80 && a.Imodelo > 0 && a.sNorm > 0;
  });
  if (!meta) meta = { r: m.radioImagenAs, px: m.areaPx, anillos: an.map(function (a) { return [a.rAs, a.n]; }) };
  filas.push(an.map(function (a) { return a.sNorm - 1; }));
}
var razonR2 = 0, razonPi = 0;
meta.anillos.forEach(function (rg, k) {
  var xs = filas.map(function (f) { return f[k]; }), n = xs.length;
  var mu = xs.reduce(function (a, b) { return a + b; }, 0) / n;
  var sd = Math.sqrt(xs.reduce(function (a, b) { return a + (b - mu) * (b - mu); }, 0) / (n - 1));
  var pR2 = 1 / Math.sqrt(2 * rg[1] * meta.px / Math.max(meta.px, meta.r * meta.r));
  var pPi = 1 / Math.sqrt(2 * rg[1] * meta.px / Math.max(meta.px, Math.PI / 2 * meta.r * meta.r));
  razonR2 += sd / pR2 / meta.anillos.length; razonPi += sd / pPi / meta.anillos.length;
  console.log('r = ' + rg[0].toFixed(0) + '″  media ' + (100 * mu).toFixed(2) + ' % (2 EE ' +
    (200 * sd / Math.sqrt(n)).toFixed(2) + ')  dispersión ' + (100 * sd).toFixed(2) + ' %  predicha r²: ' +
    (100 * pR2).toFixed(2) + '  (π/2)·r²: ' + (100 * pPi).toFixed(2));
});
console.log('dispersión medida / predicha, media de anillos: r² ' + razonR2.toFixed(2) + '×, (π/2)·r² ' + razonPi.toFixed(2) + '×');
