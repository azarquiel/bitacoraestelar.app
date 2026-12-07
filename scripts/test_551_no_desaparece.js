#!/usr/bin/env node
'use strict';
/* #551, criterio 7 y listón L551-4 del ADR 0043: la estrella no desaparece de
   la pantalla a mucho aumento. Marco PANTALLA (DN tras pintarFot), aparte del
   marco lineal de test_551_reparto.js.

   En toda celda de la rejilla (D 70 y 200 mm, g 6 y 10, d ≤ 1 mm hasta 1000×,
   razón ≤ 1,1) con g ≤ mlim − 2: pico − fondo ≥ 15 DN. Antes de #551 la guarda
   de pintado (SB_SUELO_PINTADO, que lleva dim) dejaba la g 10 en 0 DN con 70 mm
   a 700×.

   node scripts/test_551_no_desaparece.js */

var H = require('./harness_auditoria_estrellas.js');
var S = require('./spike_551_medidas.js');

var fallos = 0, celdas = 0, peor = { dn: Infinity };
S.EQUIPOS.forEach(function (e) { S.GS.forEach(function (g) {
  S.aumentos(e.D).forEach(function (M) {
    var m = H.medir({ D: e.D, f: e.f, fe: e.f / M, g: g });
    if (!(g <= m.mlim - 2)) return;
    celdas++;
    var dn = m.pantalla.pico;
    if (dn < peor.dn) peor = { dn: dn, D: e.D, g: g, M: Math.round(M) };
    if (dn < 15) { fallos++; console.error('  FALLA ' + e.D + ' mm, g ' + g + ', ' + Math.round(M) + '×: pico − fondo = ' + dn.toFixed(0) + ' DN'); }
  });
}); });
console.log('  ' + (fallos ? 'FALLA' : 'ok  ') + ' L551-4: pico − fondo ≥ 15 DN en ' + celdas + ' celdas; la más débil, '
  + peor.D + ' mm, g ' + peor.g + ', ' + peor.M + '×: ' + peor.dn.toFixed(0) + ' DN');
console.log(fallos ? '\n✗ ' + fallos + ' fallo(s).' : '\n✓ Todo correcto.');
process.exit(fallos ? 1 : 0);
