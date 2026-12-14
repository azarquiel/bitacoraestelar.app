#!/usr/bin/env node
/* ADR 0054 (#735) · Resumen criterio × modo desde las salidas de dr4_735/ (criterio<N>_<modo>.txt) y las
   conservaciones k = 75 versionadas (dr4_684, dr4_727). Escribe dr4_735/resumen.txt.
   node scripts/spike_735_resumen.js */
'use strict';
var fs = require('fs'), path = require('path');
var W = path.join(__dirname, '..'), V = path.join(W, 'simulador_ocular/docs/validacion'), O = path.join(V, 'dr4_735');
function lee(f) { return fs.readFileSync(f, 'utf8'); }
function num(s) { return +String(s).replace(',', '.'); }
function f3(x) { return x.toFixed(3); }
global.window = {};
require(path.join(W, 'resources/js/bitacora-cumulos-m10.js')); var TP = global.window.BitacoraM10;
require(path.join(V, 'dr4_735/m10_variante.js')); var TV = global.window.BitacoraM10;

var CUM = { m13: 'NGC 6205', ngc6752: 'NGC 6752', ngc5904: 'NGC 5904', ngc6397: 'NGC 6397' };
var ANI = ['≤0,25', '≤0,5', '≤1', '≤2', 'total'], RANGO = [[0, .25], [.25, .5], [.5, 1], [1, 2], null];
var TOPE = { m13: [1.155, 1.108, 1.082, 1.084, 1.049], ngc6752: [1.172, 1.165, 1.140, null, 1.091], ngc5904: [1.102, 1.092, 1.075, 1.072, 1.041] };
var COTA = { m13: 0.901, ngc6752: 0.817, ngc5904: 0.844 };
function q(txt) {   // fila «medida» de la conservación: ≤0,25 ≤0,5 ≤1 ≤2 ≤4 ≤8 total
  var l = txt.split('\n').filter(function (x) { return /^medida\s/.test(x); })[0].trim().split(/\s+/).slice(1);
  return [l[0], l[1], l[2], l[3], l[6]].map(function (v) { return v === '—' ? null : num(v); });
}
var BASE = {
  m13_dr3: q(lee(V + '/dr4_684/conservacion_m13_dr3_k75.txt')), m13_dr4: q(lee(V + '/dr4_684/conservacion_m13_dr4_k75.txt')),
  ngc6752_dr3: q(lee(V + '/dr4_684/conservacion_ngc6752_dr3_k75.txt')), ngc6752_dr4: q(lee(V + '/dr4_684/conservacion_ngc6752_dr4_k75.txt')),
  ngc5904_dr3: q(lee(V + '/dr4_727/conservacion_ngc5904_dr3_k75.txt')), ngc5904_dr4: q(lee(V + '/dr4_727/conservacion_ngc5904_dr4_k75.txt')),
  ngc6397_dr3: q(lee(V + '/dr4_727/conservacion_ngc6397_dr3_k75.txt'))
};
// «escala no verificada»: algún anillo de la tabla real que solapa [a, b] r_h con M10_DR4 < 17,5
function escala(T, id, r) {
  var t = T[CUM[id]] && T[CUM[id]].dr4; if (!t) return false;
  return t.m10.some(function (m, j) { return m < 17.5 && t.bordes[j] < r[1] && t.bordes[j + 1] > r[0]; });
}
function m(re, txt) { var x = txt.match(re); return x ? x[1] : null; }

function evalua(modo) {
  var T = /^variante/.test(modo) ? TV : TP, R = {}, notas = [];
  var c1 = lee(O + '/criterio1_' + modo + '.txt'), c23 = lee(O + '/criterio2y3_' + modo + '.txt'), c5 = lee(O + '/criterio5_' + modo + '.txt'), c3b = lee(O + '/criterio3b_' + modo + '.txt');
  var c4 = {}; lee(O + '/criterio4_' + modo + '.txt').split(/^### /m).slice(1).forEach(function (b) { c4[b.slice(0, b.indexOf('\n'))] = b; });
  R['1'] = { cifra: 'sesgo ' + m(/A  sesgo sin M13 \(\d+ celdas\): (\S+)/, c1) + ', rms M13 ' + m(/B  rms M13: (\S+)/, c1) +
             ', mejora ' + m(/mejora .*?: (\d+ celdas, rms_main \S+ ≥ 1,05 · rms_nueva \S+)/, c1),
             liston: '|sesgo| ≤ 3; rms ≤ 10; rms_main ≥ 1,05·rms_nueva (≥ 3 celdas)', pasa: /CRITERIO 1: pasa/.test(c1) };
  var m3 = c23.split('\n').filter(function (l) { return /NGC 5272 .* dr3 .*criterio 2/.test(l); }).map(function (l) { return l.trim().split(/\s+/)[8]; });
  R['2'] = { cifra: 'd M3 DR3 16-17 ' + m3[0] + ', 17-18 ' + m3[1], liston: '|d| < 10', pasa: /CRITERIO 2 .*: pasa/.test(c23) };
  var l3 = c23.split('\n').filter(function (l) { return /criterio 3:/.test(l); }).map(function (l) { var p = l.trim().split(/\s+/); return { n: p[0] + ' ' + p[1], d: num(p[8]) }; });
  var peor3 = l3.reduce(function (a, x) { return Math.abs(x.d) > Math.abs(a.d) ? x : a; });
  R['3'] = { cifra: 'peor |d| ' + Math.abs(peor3.d).toFixed(1) + ' (' + peor3.n + '); ' + (m(/CRITERIO 3 .*: (SUSPENDE en .*)/, c23) || 'ninguna'),
             liston: 'ninguna |d| ≥ 10 (N1: NGC 6397 solo si |d| ≥ 10 y > |d_main|)', pasa: /CRITERIO 3 .*: pasa/.test(c23) };
  var esc3b = c3b.split('\n').filter(function (l) { return /escala no verificada/.test(l) && !/NGC 5904|NGC 6397/.test(l); }).length;
  R['3b'] = { cifra: 'peor modelo − medida ' + m(/sin M5 ni NGC 6397 (\S+)/, c3b), liston: '≤ +10 (11 cúmulos)', pasa: /criterio 3b.*: pasa/.test(c3b),
              escala: esc3b ? esc3b + ' celdas' : '' };
  // 4a DR4, 4b DR3, 7
  var H = {}, tabla4 = [];
  ['m13', 'ngc6752', 'ngc5904', 'ngc6397'].forEach(function (id) {
    ['dr3', 'dr4'].forEach(function (rel) {
      var t = c4['h_' + id + '_' + rel];
      if (!t) return;
      var qs = q(t), cota = num(m(/q_total (\S+) ≥/, t));
      H[id + '_' + rel] = qs;
      if (id === 'ngc6397') { tabla4.push('    NGC 6397 dr3 (informa) q ' + qs.map(function (x) { return x == null ? '—' : f3(x); }).join(' | ')); return; }
      var fallos = [], escs = [];
      ANI.forEach(function (a, j) {
        if (TOPE[id][j] == null || qs[j] == null) return;
        if (qs[j] > TOPE[id][j]) fallos.push(a + ' ' + f3(qs[j]) + ' > ' + TOPE[id][j]);
        if (id !== 'ngc5904') {
          var dentro = Math.abs(qs[j] - 1) <= 0.1, b = BASE[id + '_' + rel][j];
          if (rel === 'dr4' && !dentro) fallos.push(a + ' fuera de 0,9-1,1');
          if (rel === 'dr3' && b != null) {
            if (Math.abs(b - 1) <= 0.1 && !dentro) fallos.push(a + ' sale de 0,9-1,1 (main ' + f3(b) + ')');
            if (Math.abs(b - 1) > 0.1 && Math.abs(qs[j] - 1) > Math.abs(b - 1)) fallos.push(a + ' |q−1| crece (main ' + f3(b) + ')');
          }
        }
        if (rel === 'dr4' && RANGO[j] && escala(T, id, RANGO[j])) escs.push(a);
      });
      if (!(cota >= COTA[id])) fallos.push('q_total ' + f3(cota) + ' < cota ' + COTA[id]);
      tabla4.push('    ' + CUM[id] + ' ' + rel + ' q ' + qs.map(function (x) { return x == null ? '—' : f3(x); }).join(' | ') +
                  ' → ' + (fallos.length ? 'SUSPENDE: ' + fallos.join('; ') : 'pasa') + (escs.length ? ' [escala no verificada: ' + escs.join(', ') + ']' : ''));
      (H[rel + '_fallos'] = H[rel + '_fallos'] || []).push(fallos.length ? CUM[id] : null);
      if (escs.length) (H[rel + '_esc'] = H[rel + '_esc'] || []).push(CUM[id] + ' ' + escs.join(','));
    });
  });
  function r4(rel) { var f = (H[rel + '_fallos'] || []).filter(Boolean); return f.length ? 'suspende ' + f.join(', ') : 'pasan los 3'; }
  R['4a'] = { cifra: r4('dr4'), liston: 'topes 1+2σ, cota, banda 0,9-1,1 (M13, NGC 6752)', pasa: !(H.dr4_fallos || []).some(Boolean),
              escala: (H.dr4_esc || []).join('; ') };
  R['4b'] = { cifra: r4('dr3'), liston: 'topes, cota, banda relativa a main', pasa: !(H.dr3_fallos || []).some(Boolean) };
  var c5v = num(m(/criterio 5 · .*c_modelo (\S+)/, c5));
  R['5'] = { cifra: 'c_modelo ' + c5v.toFixed(1) + ' (medida ' + m(/medida (\S+), c_modelo/, c5) + ')', liston: '[63,9; 83,9]',
             pasa: /criterio 5 ·.*: pasa/.test(c5), escala: escala(T, 'm13', [0, .25]) ? 'M13 núcleo' : '' };
  // 7
  var r7 = [], p7 = true;
  [['ngc5904', 3], ['ngc6752', 2]].forEach(function (x) {
    var n = H[x[0] + '_dr4'], b = BASE[x[0] + '_dr4'];
    var d = n.map(function (v, j) { return v == null || b[j] == null ? null : v - b[j]; });
    var ok = d[0] - d[x[1]] <= -0.02 && d[0] <= d[1];
    p7 = p7 && ok;
    r7.push(CUM[x[0]] + ' Δq ≤0,25 ' + d[0].toFixed(3) + ', ≤0,5 ' + d[1].toFixed(3) + ', ext(' + ANI[x[1]] + ') ' + d[x[1]].toFixed(3) + (ok ? ' pasa' : ' SUSPENDE'));
  });
  R['7'] = { cifra: r7.join('; '), liston: 'Δq(≤0,25) − Δq(ext) ≤ −0,02 y Δq(≤0,25) ≤ Δq(≤0,5)', pasa: p7 };
  // 8
  var s8 = [];
  function sig(nom, txt, re) { var d = num(m(re, txt)); s8.push({ n: nom, d: d, ok: d > 0.1 }); }
  sig('M13 A.1 core G15-17 DR3', c1, /M13 A\.1 core G15-17: .*\(Δc (\S+),/);
  sig('M13 HST G16-17 DR4', c5, /criterio 8 · M13 HST G16-17 DR4: .*\(Δc (\S+),/);
  sig('M3 G16-17 DR3', c23, /NGC 5272 .*criterio 8: \S+ \(Δc (\S+)\)/);
  sig('NGC 6397 G16-17 DR3', c23, /NGC 6397 .*criterio 8: \S+ \(Δc (\S+)\)/);
  var dq = H.m13_dr4[0] - BASE.m13_dr4[0]; s8.push({ n: 'q ≤0,25 M13 DR4 baja', d: dq, ok: dq < -0.001 });
  R['8'] = { cifra: s8.map(function (x) { return x.n + ' ' + (x.n[0] === 'q' ? x.d.toFixed(3) : x.d.toFixed(1)) + (x.ok ? '' : ' (AL REVÉS)'); }).join('; '),
             liston: 'Δc > 0,1 punto (sube); Δq < −0,001', pasa: s8.every(function (x) { return x.ok; }) };
  R.tabla4 = tabla4;
  R.m3dr4 = (c23.split('\n').filter(function (l) { return /informe M3 DR4/.test(l); })[0] || '').trim();
  return R;
}
var MODOS = ['principal', 'malo', 'frel1', 'variante', 'variante-malo'], CRIT = ['1', '2', '3', '3b', '4a', '4b', '5', '7', '8'];
var res = {}; MODOS.forEach(function (x) { res[x] = evalua(x); });
var out = ['ADR 0054 (#735) · resumen de criterios por modo. Generado por la corrida de ' + new Date().toISOString().slice(0, 10) + '.',
  'Modos: principal (tabla de resources/js/bitacora-cumulos-m10.js), malo (M10 = 21,1 en todo anillo, misma f_rel), frel1 (f_rel = 1, sin veredicto),',
  'variante (celda única 0-1,5′, dr4_735/m10_variante.js; se corre porque la principal suspende), variante-malo (su caso malo, criterio 6).',
  'Salidas: criterio1_<modo>.txt (1 y 8·A.1), criterio2y3_<modo>.txt (2, 3, 8·M3/NGC 6397, informe M3 DR4), criterio3b_<modo>.txt,',
  'criterio4_<modo>.txt (conservaciones, también 7 y 8·q), criterio5_<modo>.txt (5 y 8·HST). [E] = escala no verificada (M10_DR4 < 17,5; no cambia veredicto).', ''];
MODOS.forEach(function (x) {
  out.push('── ' + x + (x === 'frel1' ? ' (informe, sin veredicto)' : ''));
  CRIT.forEach(function (c) {
    var r = res[x][c];
    out.push('  ' + c.padEnd(3) + (x === 'frel1' ? '  ·   ' : r.pasa ? ' pasa ' : ' SUSP ') + (r.escala ? '[E: ' + r.escala + '] ' : '') + r.cifra + '   (listón: ' + r.liston + ')');
  });
  out.push('  conservación por anillo (≤0,25 | ≤0,5 | ≤1 | ≤2 | total):'); out = out.concat(res[x].tabla4);
  out.push('  informe M3 DR4: ' + res[x].m3dr4);
  out.push('');
});
var J = ['1', '2', '3', '3b', '4a', '4b', '5'];
function fallan(x, lista) { return lista.filter(function (c) { return !res[x][c].pasa; }); }
out.push('── Criterio 6 y veredicto global');
[['principal', 'malo'], ['variante', 'variante-malo']].forEach(function (p) {
  var fm = fallan(p[1], J), fr = fallan(p[0], CRIT);
  out.push('  ' + p[0] + ': suspende ' + (fr.length ? fr.join(', ') : 'ninguno') + '. Caso malo (' + p[1] + ') suspende ' + (fm.length ? fm.join(', ') : 'ninguno de 1-5') +
           ' → criterio 6 ' + (fm.length ? 'pasa' : 'SUSPENDE') + '. VEREDICTO: ' + (!fr.length && fm.length ? 'SE ADOPTA' : 'NO SE ADOPTA'));
});
var vp = !fallan('principal', CRIT).length && fallan('malo', J).length, vv = !fallan('variante', CRIT).length && fallan('variante-malo', J).length;
out.push('  Familia de dos (ADR 0054, «Variante»): ' + (vp ? 'se adopta la principal' : vv ? 'se adopta la variante' : 'ambas suspenden: límite declarado y fin.'));
out.push('  frel1: informe sin veredicto.');
out.push('', 'Lecturas literales (tomadas antes de ver cifras):',
  '  · Criterio 4 con los conos y órdenes del ADR 0053 (dr4_684, dr4_722: --corte-g 99, --rmax-rh y --q-ref de cada cúmulo); «sin pot.» cuenta.',
  '  · Banda 0,9-1,1 en todo anillo con cifra (≤0,25…≤2 y total) de M13 y NGC 6752; topes y cota en los tres; NGC 6397 solo informa.',
  '  · Mejora del criterio 1 sobre todas las celdas de la A.1 con cúmulo (M13 incluido); sin M13 se imprime como información.',
  '  · Criterio 2 y signos de M3/NGC 6397 desde spike_722 (cadena de spike_684_k, k = 75 en la rama sin tabla).',
  '  · Criterio 7: Δq contra las conservaciones k = 75 versionadas (dr4_727 M5, dr4_684 NGC 6752), DR4.',
  '  · Criterio 6 de la variante con su propio caso malo (variante-malo: M10 = 21,1, f_rel de la variante).',
  '  · [E] en 3b: celdas cuyo anillo interior (≤0,25 r_h, o la celda única de la variante) tiene M10_DR4 real < 17,5.',
  'No corrido: bootstrap de M10 (1000) e informe f(G, ext)/f(campo) y mCrowd («Informes sin veredicto»): fuera de la lista de esta corrida.');
fs.writeFileSync(path.join(V, 'dr4_735/resumen.txt'), out.join('\n') + '\n');
console.log(out.join('\n'));
