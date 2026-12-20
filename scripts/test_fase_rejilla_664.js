#!/usr/bin/env node
'use strict';
/* #664, criterio 5 (ADR 0061): guardián de la fase subpíxel en la rejilla entera
   del criterio 2 —g ∈ {6; 10; 12,5} × los 10 oculares de H.OCULARES—, moviendo
   la estrella δ ∈ {0,25; 0,5; 0,75} px en x, en y y en diagonal (H.fase).

   - ΣF lineal: ≤ 2 % en las 30 celdas.
   - Σ de pantalla: ≤ 2 %, salvo las celdas de EXCEPCIONES, medidas sobre la rama
     y congeladas con su cifra: no pueden empeorar más de 0,1 puntos. El exceso
     viene de pintarFot (no lineal) sobre una forma que cambia con la fase,
     aunque ΣF se conserve (fase_664.txt). El criterio 2 queda parcial ahí.
   - Caso malo: el lienzo de Chrome (rasterArea false) en g 10 a f_e 40 pasa del
     2 % en ΣF y en pantalla (−6,8 y −10,1 %); el guardián lo vería.

   Lento (≈ 4 min): va en LENTOS de scripts/bateria.js. El subconjunto rápido
   está en test_arnes_auditoria_estrellas.js.
   node scripts/test_fase_rejilla_664.js */

var H = require('./harness_auditoria_estrellas.js');

var fallos = 0;
function ok(c, m) { if (c) console.log('  ok   ' + m); else { fallos++; console.error('  FALLA ' + m); } }

// 'g/f_e': |ΔΣ pantalla| medido sobre la rama (%). Origen: esta misma rejilla, fase_664.txt.
var EXCEPCIONES = {
  '10/12': 2.51, '10/9': 4.66, '10/6': 4.79, '10/2.5': 2.00,
  '12.5/55': 4.55, '12.5/40': 2.66, '12.5/25': 2.87, '12.5/17': 2.75, '12.5/12': 3.02, '12.5/9': 2.40
};

[6, 10, 12.5].forEach(function (g) { H.OCULARES.forEach(function (fe) {
  var k = g + '/' + fe, f = H.fase({ g: g, fe: fe });
  ok(Math.abs(f.F) <= 2, k + ': ΣF lineal con la fase varía ' + f.F.toFixed(2) + ' % (≤ 2 %)');
  var tope = EXCEPCIONES[k] != null ? EXCEPCIONES[k] + 0.1 : 2;
  ok(Math.abs(f.P) <= tope, k + ': Σ de pantalla con la fase varía ' + f.P.toFixed(2) + ' % (≤ ' + tope.toFixed(2) + ' %' +
    (EXCEPCIONES[k] != null ? ', excepción congelada' : '') + ', peor en ' + f.peor + ')');
}); });

var malo = H.fase({ g: 10, fe: 40, rasterArea: false });
ok(Math.abs(malo.F) > 2 && Math.abs(malo.P) > 2, 'caso malo, lienzo de Chrome en g 10 a f_e 40: ΣF ' + malo.F.toFixed(2) +
  ' %, pantalla ' + malo.P.toFixed(2) + ' % (> 2 %, el guardián lo vería)');

console.log('\n' + (fallos === 0 ? '✓ Todo correcto.' : '✗ ' + fallos + ' fallo(s).'));
process.exit(fallos === 0 ? 0 : 1);
