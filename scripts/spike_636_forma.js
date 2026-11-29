#!/usr/bin/env node
/* Spike #636 · AC5, independencia: χ²_forma de los residuos de M13
   Corre sobre el commit a41a4d0 (la forma de #636, retirada de main después);
   hacer checkout de ese commit antes.
   z = (cat/num·c − 1)/σ en los anillos ≤0,25, ≤0,5 y ≤1 y los tramos V
   17,07-18,07 y 18,07-19,07, celdas con ∫Σ·num·c ≥ 5; n − 2 grados de
   libertad; rechazo con p < 0,01. Prerregistro: ADR 0039, «El umbral Δ propio
   del crowding de Gaia (#636)». Lee la salida de
   `harness_fusion_blending.js --atribucion` guardada en un fichero.

   node scripts/spike_636_forma.js <salida del arnés> */
'use strict';
var fs = require('fs');

// P(χ² > x) con k grados de libertad: 1 − P(k/2, x/2), serie de la gamma incompleta.
function lgamma(z) {
  var g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  var y = z, t = z + 5.5, s = 1.000000000190015;
  t -= (z + 0.5) * Math.log(t);
  for (var i = 0; i < 6; i++) s += g[i] / ++y;
  return -t + Math.log(2.5066282746310005 * s / z);
}
function pCola(x, k) {
  var a = k / 2, xx = x / 2, pre = Math.exp(-xx + a * Math.log(xx) - lgamma(a)), n;
  if (xx < a + 1) {                                  // serie de P; aquí 1 − P no cancela
    var sum = 1 / a, term = 1 / a;
    for (n = 1; n < 500; n++) { term *= xx / (a + n); sum += term; if (term < sum * 1e-15) break; }
    return 1 - pre * sum;
  }
  // Q por fracción continua (Lentz): sin la cancelación de 1 − P en la cola.
  var b = xx + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (n = 1; n < 500; n++) {
    var an = -n * (n - a);
    b += 2; d = an * d + b; c = b + an / c; d = 1 / d;
    var del = d * c; h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return pre * h;
}

var ANILLOS = ['≤0,25', '≤0,5', '≤1'], TRAMOS = ['17.07–18.07', '18.07–19.07'];
function forma(txt, log) {
var chi2 = 0, n = 0;
log('anillo  tramo V        cat/mod    σ       z     ∫Σ·num·c');
ANILLOS.forEach(function (a) {
  var bloque = txt.slice(txt.indexOf('\n' + a + ' r_h'));
  bloque = bloque.slice(0, bloque.indexOf('\n\n', 2));
  TRAMOS.forEach(function (t) {
    var l = bloque.split('\n').filter(function (x) { return x.indexOf(t + ' ') === 0; })[0];
    if (!l) throw new Error('falta ' + a + ' ' + t + ' en la salida del arnés');
    var f = l.trim().split(/\s+/), mod = +f[2], q = +f[3], sd = +f[4];
    var entra = mod >= 5, z = (q - 1) / sd;
    log(a.padEnd(8) + t.padEnd(14) + q.toFixed(3).padStart(8) + sd.toFixed(3).padStart(8) + z.toFixed(2).padStart(8) + mod.toFixed(1).padStart(10) + (entra ? '' : '  fuera (< 5)'));
    if (entra) { chi2 += z * z; n++; }
  });
});
var gl = n - 2, p = pCola(chi2, gl);
log('χ²_forma = ' + chi2.toFixed(2) + ' con ' + gl + ' g.l. (' + n + ' celdas − 2): p = ' + p.toExponential(2) + ' → ' + (p < 0.01 ? 'RECHAZA' : 'no rechaza') + ' (p < 0,01)');
return { chi2: chi2, gl: gl, p: p };
}
module.exports = forma;
if (require.main === module) forma(fs.readFileSync(process.argv[2], 'utf8'), console.log);
// Autocomprobación de la cola de χ²: P(χ²₄ > 13,277) = 0,01.
if (Math.abs(pCola(13.277, 4) - 0.01) > 1e-4) throw new Error('pCola mal: ' + pCola(13.277, 4));
// Y en la cola profunda, donde 1 − P cancelaba: P(χ²₂ > 148,5) = e^−74,25.
if (Math.abs(pCola(148.5, 2) / Math.exp(-74.25) - 1) > 1e-9) throw new Error('pCola mal en la cola: ' + pCola(148.5, 2));
