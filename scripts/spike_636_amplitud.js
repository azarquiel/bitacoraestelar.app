#!/usr/bin/env node
/* Spike #636 bis · ¿El rechazo de χ²_forma es forma o amplitud? Diagnóstico
   DENTRO DE MUESTRA, declarado: k′ y Δ se ajustan a las celdas de M13 (lo que
   el prerregistro de #636 prohíbe para el veredicto; aquí solo se pregunta si
   la forma de Poisson PUEDE dar el patrón con algún (k′, Δ)).

   Celdas fijadas antes de correr: las 5 con ∫Σ·num·c ≥ 5 en #634
   (forma_634.txt): ≤0,25 17-18, ≤0,5 17-18, ≤0,5 18-19, ≤1 17-18, ≤1 18-19.
   Estadísticos, con 5 − 2 = 3 g.l. (k′ y Δ ajustados aquí):
     D     desviación de Poisson 2Σ[mod − obs + obs·ln(obs/mod)];
     G5    Σ (obs − mod)² / (mod + (0,05·mod)²), suelo sistemático del 5 %;
     G10   lo mismo con el 10 %.
   Rejilla log k′ 0,5-2,0 en pasos de 0,05 × Δ 0-2 en pasos de 0,25.

   Corre sobre el commit a41a4d0 (forma de #636 y --cfg en el arnés); hacer
   checkout de sus ficheros antes. ~10 s por punto, 4 en paralelo.

   node scripts/spike_636_amplitud.js */
'use strict';
var path = require('path'), spawn = require('child_process').spawn;

// Sin la forma de a41a4d0 el arnés ignora --cfg y todos los puntos salen iguales.
if (require('fs').readFileSync(path.join(__dirname, 'harness_fusion_blending.js'), 'utf8').indexOf("'--cfg'") < 0 ||
    require('fs').readFileSync(path.join(__dirname, '../resources/js/bitacora-cumulos.js'), 'utf8').indexOf('gaiaCrowdingDmag') < 0)
  throw new Error('faltan --cfg o gaiaCrowdingDmag: hacer checkout de los ficheros de a41a4d0 (cabecera)');
var CELDAS = [['≤0,25', '17.07–18.07'], ['≤0,5', '17.07–18.07'], ['≤0,5', '18.07–19.07'], ['≤1', '17.07–18.07'], ['≤1', '18.07–19.07']];
var PARALELO = 4, puntos = [];
for (var d = 0; d <= 2.0001; d += 0.25) for (var e = 0.5; e <= 2.0001; e += 0.05) puntos.push({ d: +d.toFixed(2), k: +Math.pow(10, e).toPrecision(4) });

function leer(txt) {
  return CELDAS.map(function (c) {
    var b = txt.slice(txt.indexOf('\n' + c[0] + ' r_h'));
    b = b.slice(0, b.indexOf('\n\n', 2));
    var l = b.split('\n').filter(function (x) { return x.indexOf(c[1] + ' ') === 0; })[0];
    if (!l) throw new Error('falta ' + c.join(' '));
    var f = l.trim().split(/\s+/);
    return { obs: +f[1], mod: +f[2] };
  });
}
function estad(cs) {
  var D = 0, g5 = 0, g10 = 0;
  cs.forEach(function (c) {
    D += 2 * (c.mod - c.obs + (c.obs > 0 ? c.obs * Math.log(c.obs / c.mod) : 0));
    g5 += Math.pow(c.obs - c.mod, 2) / (c.mod + Math.pow(0.05 * c.mod, 2));
    g10 += Math.pow(c.obs - c.mod, 2) / (c.mod + Math.pow(0.10 * c.mod, 2));
  });
  return { D: D, G5: g5, G10: g10 };
}
// P(χ²₃ > x) cerrada: erfc(√(x/2)) + √(2x/π)·e^(−x/2).
function erfc(x) {
  var t = 1 / (1 + 0.5 * x), y = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 +
    t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return y;
}
function p3(x) { return erfc(Math.sqrt(x / 2)) + Math.sqrt(2 * x / Math.PI) * Math.exp(-x / 2); }
if (Math.abs(p3(11.345) - 0.01) > 2e-4) throw new Error('p3 mal: ' + p3(11.345));

var res = [], siguiente = 0, activos = 0;
function lanzar() {
  while (activos < PARALELO && siguiente < puntos.length) {
    (function (pt) {
      activos++;
      var out = '', pr = spawn(process.execPath, [path.join(__dirname, 'harness_fusion_blending.js'), '--atribucion',
        '--cfg', 'gaiaCrowdingKPoisson=' + pt.k + ',gaiaCrowdingDmag=' + pt.d]);
      pr.stdout.on('data', function (x) { out += x; });
      pr.on('close', function (code) {
        if (code !== 0) throw new Error('el arnés falla en ' + JSON.stringify(pt));
        var cs = leer(out);
        res.push({ d: pt.d, k: pt.k, cs: cs, s: estad(cs) });
        activos--;
        if (res.length === puntos.length) fin(); else lanzar();
      });
    })(puntos[siguiente++]);
  }
}
function fin() {
  console.log('Diagnóstico dentro de muestra: (k′, Δ) ajustados a 5 celdas de M13, 3 g.l. (' + res.length + ' puntos)');
  ['D', 'G5', 'G10'].forEach(function (s) {
    var m = res.reduce(function (a, r) { return !a || r.s[s] < a.s[s] ? r : a; }, null);
    console.log('\n' + s + ': mínimo ' + m.s[s].toFixed(2) + ' en k′ = ' + m.k + ', Δ = ' + m.d + ' → p = ' + p3(m.s[s]).toExponential(2) + (p3(m.s[s]) < 0.01 ? '  RECHAZA (p < 0,01)' : '  no rechaza'));
    console.log('  celda              obs      mod   obs/mod');
    m.cs.forEach(function (c, i) { console.log('  ' + (CELDAS[i][0] + ' ' + CELDAS[i][1]).padEnd(18) + String(c.obs).padStart(5) + c.mod.toFixed(1).padStart(9) + (c.obs / c.mod).toFixed(3).padStart(9)); });
  });
  console.log('\nMínimo de D por Δ (k′ libre):');
  var porD = {};
  res.forEach(function (r) { if (!porD[r.d] || r.s.D < porD[r.d].s.D) porD[r.d] = r; });
  Object.keys(porD).sort(function (a, b) { return a - b; }).forEach(function (k) {
    var r = porD[k];
    console.log('  Δ ' + (+k).toFixed(2) + '  k′ ' + String(r.k).padStart(6) + '  D ' + r.s.D.toFixed(2).padStart(7) + '  G10 ' + r.s.G10.toFixed(2).padStart(7) +
      '  obs/mod: ' + r.cs.map(function (c) { return (c.obs / c.mod).toFixed(2); }).join(' '));
  });
}
lanzar();
