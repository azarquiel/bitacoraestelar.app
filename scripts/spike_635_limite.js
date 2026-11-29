#!/usr/bin/env node
/* Spike #635 · Límite del campo abierto de la completitud de Gaia contra la
   Tabla A.1 de Fabricius, en las celdas sin crowding (conjuntoCampoAbierto de
   scripts/test_completitud_fabricius.js). Solo mide; no cambia CFG.
     node scripts/spike_635_limite.js --conjunto   el conjunto y el caso malo (20 / 0,4)
     node scripts/spike_635_limite.js --ajuste     barrido de gaiaM50 × gaiaAncho, mínimo rms
   ADR 0039 (#635). */
var fs = require('fs'), path = require('path');
var src = fs.readFileSync(path.join(__dirname, 'test_completitud_fabricius.js'), 'utf8')
  .replace(/require\('\.\.\//g, "require('" + path.join(__dirname, '..') + '/');
// shortcut: corta el test por dos marcas de texto; si el test cambia de orden, mover el corte.
eval(src.slice(src.indexOf("'use strict';") + 13, src.indexOf('ok(filas.length')));
var claves = conjuntoCampoAbierto();
function mideCon(m50, ancho) {
  return conCfg({ gaiaM50: m50, gaiaAncho: ancho }, function () {
    var d = enConjunto(claves).map(function (x) { return x.mod - x.tab; });
    return { sesgo: media(d), rms: rms(d), n: d.length };
  });
}
function cifra(r) { return 'sesgo ' + r.sesgo.toFixed(2) + ', rms ' + r.rms.toFixed(2) + ' puntos (' + r.n + ' celdas)'; }

if (process.argv.includes('--conjunto')) {
  var porBin = {}, porReg = {};
  Object.keys(claves).forEach(function (k) {
    var p = k.split(' '), g = (G0 + +p[2]) + '-' + (G0 + +p[2] + 2);
    porBin[g] = (porBin[g] || 0) + 1; porReg[p[1]] = (porReg[p[1]] || 0) + 1;
  });
  console.log('conjunto: ' + Object.keys(claves).length + ' celdas, de ' + Object.keys(porReg).length + ' regiones', porReg);
  console.log('por bin de G:', porBin);
  console.log('caso malo (gaiaM50 20, gaiaAncho 0,4): ' + cifra(mideCon(20, 0.4)));
  // c_campo en G 18,5 (corte del fixture de M13), para la predicción de AC4.
  [[20, 0.4], [19.5, 0.6], [21, 2.36]].forEach(function (p) {
    console.log('c_campo(G 18,5) con ' + p[0] + ' / ' + p[1] + ': ' + (1 / (1 + Math.pow(10, (18.5 - p[0]) / p[1]))).toFixed(3));
  });
}
if (process.argv.includes('--ajuste')) {
  /* Rápido: `completitud` es la sigmoide con m50 = min(gaiaM50, m_crowd(r)), y
     m_crowd no depende de gaiaM50 ni de gaiaAncho. Se guarda, por celda, el
     peso Σ·num de cada (m, m_crowd) una vez y cada punto de la rejilla es una
     suma. Se comprueba contra `celdas` del test en 20 / 0,4 y en el mínimo. */
  var omega = Math.PI * Math.pow(C.config.gaiaFwhmAs / 2, 2), pre = [];
  filas.forEach(function (t) {
    if (t.n === 'NGC6205') return;
    var pob = C.poblacion(C.fichaDeFila(t.fila)), mAp = pob.magnitudes, nb = pob.estrellasPorBin, dm = pob.dm;
    var bin = Array.prototype.map.call(mAp, function (m) { return Math.floor(m + R.gMenosV(bprp(m - dm)) - G0); });
    Object.keys(REGIONES).forEach(function (reg) {
      var lim = REGIONES[reg], porMc = new Map();
      for (var x = -LADO / 2 + H / 2; x < LADO / 2; x += H) for (var y = -LADO / 2 + H / 2; y < LADO / 2; y += H) {
        var r = Math.hypot(x, y);
        if (r < lim[0] || r >= lim[1]) continue;
        var mc = pob.mCrowd(r, omega, C.config.gaiaCrowdingKSigmoide);
        porMc.set(mc, (porMc.get(mc) || 0) + pob.sigma(r));
      }
      tabla[t.n][reg].forEach(function (o, b) {
        if (o == null || !claves[t.n + ' ' + reg + ' ' + b]) return;
        var w = [], sn = 0;
        porMc.forEach(function (s, mc) {
          for (var i = 0; i < mAp.length; i++) if (bin[i] === b || bin[i] === b + 1) { w.push(s * nb[i], mAp[i], mc); sn += s * nb[i]; }
        });
        pre.push({ w: w, sn: sn, tab: o, clave: t.n + ' ' + reg + ' ' + b });
      });
    });
  });
  function rapido(m50, a) {
    return pre.map(function (p) {
      var sc = 0, w = p.w;
      for (var j = 0; j < w.length; j += 3) sc += w[j] / (1 + Math.pow(10, (w[j + 1] - Math.min(m50, w[j + 2])) / a));
      return 100 * sc / p.sn - p.tab;
    });
  }
  function mideRapido(m50, a) { var d = rapido(m50, a); return { sesgo: media(d), rms: rms(d), n: d.length }; }
  function compruebaContraTest(m50, a) {
    var lento = mideCon(m50, a), r = mideRapido(m50, a);
    if (r.n !== lento.n || Math.abs(r.sesgo - lento.sesgo) > 1e-6 || Math.abs(r.rms - lento.rms) > 1e-6)
      throw new Error('el atajo no reproduce celdas() en ' + m50 + ' / ' + a + ': ' + cifra(r) + ' contra ' + cifra(lento));
    console.log('  ok   atajo = celdas() del test en ' + m50.toFixed(2) + ' / ' + a.toFixed(2));
  }
  compruebaContraTest(20, 0.4);
  function barre(m0, m1, a0, a1, paso) {
    var mejor = null;
    for (var m50 = m0; m50 <= m1 + 1e-9; m50 += paso) for (var a = a0; a <= a1 + 1e-9; a += paso) {
      if (a <= 0) continue;
      var r = mideRapido(m50, a);
      if (!mejor || r.rms < mejor.r.rms) mejor = { m50: m50, a: a, r: r };
    }
    return mejor;
  }
  // Prerregistro: si el mínimo grueso cae en un borde, se amplía ese lado 1 mag (no el conjunto).
  var M0 = 19, M1 = 21, A1 = 1.5, g;
  for (;;) {
    g = barre(M0, M1, 0.1, A1, 0.1);
    console.log('gruesa (gaiaM50 ' + M0 + '-' + M1 + ' × gaiaAncho 0,1-' + A1 + ', paso 0,1): gaiaM50 ' + g.m50.toFixed(2) + ', gaiaAncho ' + g.a.toFixed(2) + ': ' + cifra(g.r));
    var bajo = g.m50 < M0 + 0.05, alto = g.m50 > M1 - 0.05, ancho = g.a > A1 - 0.05;
    if (!bajo && !alto && !ancho) break;
    console.log('  borde: se amplía la rejilla');
    if (bajo) M0 -= 1; if (alto) M1 += 1; if (ancho) A1 += 1;
    if (A1 > 10 || M1 > 30) { console.log('AVISO: sin mínimo interior hasta gaiaAncho ' + A1 + ', gaiaM50 ' + M1); break; }
  }
  var f = barre(g.m50 - 0.1, g.m50 + 0.1, g.a - 0.1, g.a + 0.1, 0.02);
  console.log('fina (±0,1, paso 0,02): gaiaM50 ' + f.m50.toFixed(2) + ', gaiaAncho ' + f.a.toFixed(2) + ': ' + cifra(f.r));
  compruebaContraTest(f.m50, f.a);
  console.log('caso malo (20 / 0,4): ' + cifra(mideRapido(20, 0.4)));
}
