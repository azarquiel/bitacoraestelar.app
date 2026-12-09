#!/usr/bin/env node
/* #716 · Forma de la completitud de Gaia en el núcleo (prerregistro: ADR 0049).

   Forma: c = c_campo(m) · 1 / (1 + 10^((m − m_crowd(r; k)) / w))
   (`gaiaAnchoCrowding` = w; c_campo con gaiaM50 20 y gaiaAncho 0,4, sin tocar).

   Regla: (k, w) = mínimo del rms de c_modelo − c_tabla (puntos) en las celdas
   de la Tabla A.1 SIN M13 NI NGC 6752 con el bin acabando en G ≤ 19. Rejilla
   log k 0-3 paso 0,01 × w 0,10-3,00 paso 0,05.

   AC1 (fuera de muestra): |modelo − medida| < 10 puntos en las 8 celdas del
   núcleo de M13 y NGC 6752: Tabla A.1 «core» G 15-17 y 16-18, y la medida HST
   de dr4_684 con DR3 (r ≤ 0,25 r_h) en G 16-17 y 17-18.

   Atajo de velocidad del ajuste: m_crowd(r; k) se redondea a 0,01 mag por
   píxel del campo ACS; se comprueba contra `celdas()` de fabricius_tabla.js.

   Corre sobre el commit 72dd428 (gaiaAnchoCrowding, retirado de main después:
   no se adoptó, ADR 0049). Hacer checkout de ese commit antes.

   node scripts/spike_716.js --solo-malos   (casos malos, antes de ajustar)
   node scripts/spike_716.js                (regla, AC1, forma, A y B) */
'use strict';
var F = require('./fabricius_tabla.js');
var K = require('./spike_684_k.js');
var R = F.R, C = F.C, conCfg = F.conCfg, media = F.media, rms = F.rms, bprp = F.bprp;

// ── Listones del ADR 0049 (prerregistro): no se tocan después del commit ──
var LISTON_AC1 = 10;                  // puntos, el del ticket
var G_MAX_AJUSTE = 19;                // bin acabando en G ≤ 19 (#634: G > 19 es el codo del campo abierto)
var FUERA = { NGC6205: 1, NGC6752: 1 }; // los dos juzgados en AC1
var LOGK = [], ANCHOS = [];
for (var j = 0; j <= 300; j++) LOGK.push(j / 100);
for (j = 0; j <= 58; j++) ANCHOS.push(Math.round((0.10 + j * 0.05) * 100) / 100);
var DEGENERA = 1.05;                  // rms(w) ≤ 1,05 · rms_min en todo w: la tabla no fija w (el de #636)
var ATAJO_MAX = 0.5;                  // puntos: el atajo en el mínimo, o no se adopta
var A_MAX = 3, B_MAX = 10, MALO_K = 0.4;
var CELDAS_FAB_AC1 = [4, 5];          // b de G 15-17 y 16-18 (G0 = 11)
var G0 = 11, BMAX = G_MAX_AJUSTE - G0 - 2, LADO = 202, H = 4, REGIONES = { core: [0, 30], out: [30, 132] };
var OMEGA = Math.PI * Math.pow(C.config.gaiaFwhmAs / 2, 2);

function p1(x) { return (x >= 0 ? ' ' : '') + x.toFixed(1); }

// ── AC1 ──
var hst = K.celdas('m13', 'dr3').concat(K.celdas('ngc6752', 'dr3'))
  .filter(function (c) { return c.g[0] === 16 || c.g[0] === 17; });
var fabJ = F.filas.filter(function (t) { return FUERA[t.n]; });
function ac1(cfg, fijo) {
  return conCfg(cfg, function () {
    var out = [];
    fabJ.forEach(function (t) {
      F.celdas(t).forEach(function (x) {
        if (x.reg === 'core' && CELDAS_FAB_AC1.indexOf(x.b) >= 0)
          out.push({ q: t.n + ' Tabla A.1 core G' + (G0 + x.b) + '-' + (G0 + x.b + 2), mod: fijo != null ? 100 * fijo : x.mod, med: x.tab });
      });
    });
    hst.forEach(function (c) {
      var mod = fijo != null ? fijo : c.hst.reduce(function (a, s) { return a + c.pob.completitud(s.v, s.r); }, 0) / c.hst.length;
      out.push({ q: c.id + ' HST dr4_684 DR3 G' + c.g[0] + '-' + c.g[1], mod: 100 * mod, med: 100 * c.obs });
    });
    if (out.length !== 8) throw new Error('AC1 necesita 8 celdas y hay ' + out.length + ': no se decide');
    out.forEach(function (x) { x.pasa = Math.abs(x.mod - x.med) < LISTON_AC1; });
    return out;
  });
}
function imprimeAC1(titulo, filas) {
  console.log(titulo);
  filas.forEach(function (x) {
    console.log('   ' + x.q.padEnd(36) + ' modelo ' + x.mod.toFixed(1).padStart(5) + '  medida ' + x.med.toFixed(1).padStart(5) +
                '  dif ' + p1(x.mod - x.med).padStart(6) + (x.pasa ? '' : '   FUERA'));
  });
  var n = filas.filter(function (x) { return x.pasa; }).length;
  console.log('   → ' + n + ' de ' + filas.length + ' a menos de ' + LISTON_AC1 + ': ' + (n === filas.length ? 'PASA' : 'NO PASA'));
  return n === filas.length;
}

// Medida HST con DR4 (sin voto): se imprime junto a AC1.
var hst4 = K.celdas('m13', 'dr4').concat(K.celdas('ngc6752', 'dr4'))
  .filter(function (c) { return c.g[0] === 16 || c.g[0] === 17; });
function imprimeDR4(cfg) {
  conCfg(cfg, function () {
    hst4.forEach(function (c) {
      var mod = c.hst.reduce(function (a, s) { return a + c.pob.completitud(s.v, s.r); }, 0) / c.hst.length;
      console.log('   (sin voto) ' + (c.id + ' HST dr4_684 DR4 G' + c.g[0] + '-' + c.g[1]).padEnd(32) + ' modelo ' + (100 * mod).toFixed(1).padStart(5) +
                  '  medida ' + (100 * c.obs).toFixed(1).padStart(5));
    });
  });
}

// ── A y B de la Tabla A.1 (test_completitud_fabricius.js, A con G ≤ 19) ──
function AB(cfg) {
  return conCfg(cfg, function () {
    var resto = [], m13 = [], todas = [];
    F.filas.forEach(function (t) {
      F.celdas(t).forEach(function (x) {
        if (t.n === 'NGC6205') { if (x.b <= BMAX) m13.push(x.mod - x.tab); }
        else { todas.push(x.mod - x.tab); if (x.b <= BMAX) resto.push(x.mod - x.tab); }
      });
    });
    var d = F.enConjunto(F.conjuntoCampoAbierto()).map(function (x) { return x.mod - x.tab; });
    return { A: media(resto), nA: resto.length, B: rms(m13), nB: m13.length, Atodas: media(todas), nAt: todas.length, D: media(d), nD: d.length };
  });
}

// ── Precálculo del ajuste ──
var datos = F.filas.filter(function (t) { return !FUERA[t.n]; }).map(function (t) {
  var pob = C.poblacion(C.fichaDeFila(t.fila)), mAp = pob.magnitudes, nb = pob.estrellasPorBin, n = mAp.length;
  var bin = [], cc = [];
  for (var i = 0; i < n; i++) {
    bin.push(Math.floor(mAp[i] + R.gMenosV(bprp(mAp[i] - pob.dm)) - G0));
    cc.push(1 / (1 + Math.pow(10, (mAp[i] - C.config.gaiaM50) / C.config.gaiaAncho)));
  }
  var tabla = F.tabla[t.n];
  var regiones = Object.keys(REGIONES).map(function (reg) {
    var lim = REGIONES[reg], porR = {};
    for (var x = -LADO / 2 + H / 2; x < LADO / 2; x += H) for (var y = -LADO / 2 + H / 2; y < LADO / 2; y += H) {
      var r2 = x * x + y * y, r = Math.sqrt(r2);
      if (r < lim[0] || r >= lim[1]) continue;
      porR[r2] = (porR[r2] || 0) + 1;
    }
    var rs = Object.keys(porR).map(function (r2) { return Math.sqrt(+r2); });
    var w = Object.keys(porR).map(function (r2) { return porR[r2] * pob.sigma(Math.sqrt(+r2)); });
    var sn = new Float64Array(10);
    for (var k = 0; k < rs.length; k++) for (i = 0; i < n; i++)
      for (var b = Math.max(0, bin[i] - 1); b <= bin[i] && b < 10; b++) sn[b] += w[k] * nb[i];
    var celdas = [];
    (tabla[reg] || []).forEach(function (o, b) { if (o != null && sn[b] > 0 && b <= BMAX) celdas.push({ b: b, tab: o }); });
    return { rs: rs, w: w, sn: sn, celdas: celdas };
  }).filter(function (g) { return g.celdas.length; });
  return { pob: pob, mAp: mAp, nb: nb, bin: bin, cc: cc, regiones: regiones };
});
var NCELDAS = datos.reduce(function (a, d) { return a + d.regiones.reduce(function (s, g) { return s + g.celdas.length; }, 0); }, 0);

/* Celdas modelo de un cúmulo para (k, w): m_crowd por píxel redondeado a 0,01
   mag, y el factor de aglomeración por nivel distinto. */
function celdasRapidas(d, k, w) {
  var out = [];
  d.regiones.forEach(function (g) {
    var porNivel = {};
    for (var q = 0; q < g.rs.length; q++) {
      var mc = d.pob.mCrowd(g.rs[q], OMEGA, k);
      var nivel = isFinite(mc) ? Math.round(mc * 100) : 'inf';
      porNivel[nivel] = (porNivel[nivel] || 0) + g.w[q];
    }
    var sc = new Float64Array(10);
    Object.keys(porNivel).forEach(function (nv) {
      var peso = porNivel[nv], mc = nv === 'inf' ? Infinity : nv / 100;
      for (var i = 0; i < d.mAp.length; i++) {
        if (d.bin[i] - 1 > BMAX) break;
        var c = d.cc[i] / (1 + Math.pow(10, (d.mAp[i] - mc) / w));
        for (var b = Math.max(0, d.bin[i] - 1); b <= d.bin[i] && b < 10; b++) sc[b] += peso * d.nb[i] * c;
      }
    });
    g.celdas.forEach(function (x) { out.push({ mod: 100 * sc[x.b] / g.sn[x.b], tab: x.tab }); });
  });
  return out;
}
function rmsAjuste(k, w) {
  var s = 0, n = 0;
  datos.forEach(function (d) { celdasRapidas(d, k, w).forEach(function (x) { s += (x.mod - x.tab) * (x.mod - x.tab); n++; }); });
  return Math.sqrt(s / n);
}
// Atajo contra la ruta de producción (fabricius_tabla.celdas), en G ≤ 19.
function compruebaAtajo(k, w) {
  var peor = 0;
  datos.forEach(function (d, i) {
    var t = F.filas.filter(function (f) { return !FUERA[f.n]; })[i];
    var exacto = conCfg({ gaiaCrowdingK: k, gaiaAnchoCrowding: w }, function () { return F.celdas(t); })
      .filter(function (x) { return x.b <= BMAX; });
    var rap = celdasRapidas(d, k, w);
    if (exacto.length !== rap.length) throw new Error(t.n + ': celdas distintas ' + exacto.length + ' / ' + rap.length);
    exacto.forEach(function (x, q) { peor = Math.max(peor, Math.abs(x.mod - rap[q].mod)); });
  });
  return peor;
}

console.log('Completitud de Gaia en el núcleo (#716, ADR 0049). Ajuste: ' + datos.length + ' cúmulos de la Tabla A.1 sin M13 ni NGC 6752, ' +
            NCELDAS + ' celdas con G ≤ ' + G_MAX_AJUSTE + '.');
console.log('Forma: c_campo(m) · 1/(1 + 10^((m − m_crowd(r; k))/w)).  Atajo: m_crowd redondeado a 0,01 mag.\n');

if (process.argv.indexOf('--solo-malos') > 0) {
  [[75, 0.4], [75, 1.5]].forEach(function (p) {
    console.log('atajo contra celdas() en (k ' + p[0] + ', w ' + p[1] + '): máx |Δ| ' + compruebaAtajo(p[0], p[1]).toExponential(1) + ' puntos');
  });
  console.log('');
  imprimeAC1('Caso malo: forma de main (k 75, gaiaAncho 0,4, un solo codo)', ac1({ gaiaAnchoCrowding: null }));
  imprimeAC1('Caso malo: c = 0 en el núcleo', ac1({}, 0));
  imprimeAC1('Caso malo: c = 1 en el núcleo', ac1({}, 1));
  imprimeAC1('Extremo de la rejilla: k 75, w 0,10', ac1({ gaiaAnchoCrowding: 0.1 }));
  imprimeAC1('Extremo de la rejilla: k 75, w 3,00', ac1({ gaiaAnchoCrowding: 3 }));
  imprimeDR4({ gaiaAnchoCrowding: null });
  console.log('\nA (sin M13, G ≤ 19) y B (M13, G ≤ 19); caso malo k = 75 × 0,4 = 30:');
  [[75, null], [30, null], [75, 0.1], [30, 0.1], [75, 3], [30, 3]].forEach(function (p) {
    var ab = AB({ gaiaCrowdingK: p[0], gaiaAnchoCrowding: p[1] });
    console.log('   k ' + String(p[0]).padStart(2) + ', w ' + (p[1] == null ? 'main' : p[1].toFixed(2)).padEnd(4) + ':  A ' + ab.A.toFixed(2).padStart(6) + ' (' + ab.nA +
                ')  B ' + ab.B.toFixed(1).padStart(5) + ' (' + ab.nB + ')   informativo: A todas las G ' + ab.Atodas.toFixed(2) + ' (' + ab.nAt + '), D ' + ab.D.toFixed(2) + ' (' + ab.nD + ')');
  });
  return;
}

// ── Regla ──
var t0 = Date.now(), mejor = { rms: Infinity }, perfil = {};
ANCHOS.forEach(function (w) {
  var mw = { rms: Infinity };
  LOGK.forEach(function (lk) {
    var r = rmsAjuste(Math.pow(10, lk), w);
    if (r < mw.rms) mw = { rms: r, lk: lk, w: w };
  });
  perfil[w] = mw;
  if (mw.rms < mejor.rms) mejor = mw;
});
var kHat = Math.round(Math.pow(10, mejor.lk) * 100) / 100, wHat = mejor.w;
console.log('Ajuste (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s): k = ' + kHat + ' (log ' + mejor.lk.toFixed(2) + '), w = ' + wHat.toFixed(2) +
            ', rms ' + mejor.rms.toFixed(2) + ' puntos');
var errAtajo = compruebaAtajo(kHat, wHat), atajoOk = errAtajo <= ATAJO_MAX;
console.log('atajo contra celdas() en el mínimo: máx |Δ| ' + errAtajo.toExponential(1) + ' puntos (≤ ' + ATAJO_MAX + ': ' + (atajoOk ? 'vale' : 'NO VALE') + ')');
var bordeK = mejor.lk === LOGK[0] || mejor.lk === LOGK[LOGK.length - 1];
var bordeW = wHat === ANCHOS[0] || wHat === ANCHOS[ANCHOS.length - 1];
console.log('perfil rms(w) con k libre:');
ANCHOS.forEach(function (w) { console.log('   w ' + w.toFixed(2) + '  k ' + Math.pow(10, perfil[w].lk).toFixed(1).padStart(7) + '  rms ' + perfil[w].rms.toFixed(2) + '  ×' + (perfil[w].rms / mejor.rms).toFixed(3)); });
var degenera = ANCHOS.every(function (w) { return perfil[w].rms <= DEGENERA * mejor.rms; });
// Signo: ŵ > 0,4 y todo w ≤ 0,40 peor que el mínimo en más de un 5 %.
var signo = wHat > 0.4 && ANCHOS.filter(function (w) { return w <= 0.4; }).every(function (w) { return perfil[w].rms > DEGENERA * mejor.rms; });
console.log('borde de k: ' + (bordeK ? 'SÍ' : 'no') + '   borde de w: ' + (bordeW ? 'SÍ' : 'no') + '   degenerado: ' + (degenera ? 'SÍ' : 'no') +
            '   signo (w > 0,4 y todo w ≤ 0,4 > 1,05·mín): ' + (signo ? 'sí' : 'NO') + '\n');

var cfg = { gaiaCrowdingK: kHat, gaiaAnchoCrowding: wHat };
var pasaAC1 = imprimeAC1('AC1 con (k ' + kHat + ', w ' + wHat.toFixed(2) + ')', ac1(cfg));
imprimeDR4(cfg);

// Forma frente a amplitud: con el ancho de main, ¿algún k pasa AC1?
function ksQuePasan(form) {
  return LOGK.filter(function (lk) {
    return ac1({ gaiaCrowdingK: Math.pow(10, lk), gaiaAnchoCrowding: form }).every(function (x) { return x.pasa; });
  }).map(function (lk) { return Math.round(Math.pow(10, lk)); });
}
var amp1 = ksQuePasan(null), amp2 = ksQuePasan(0.4);
console.log('\nAmplitud sola (k 1-1000, w fijo): forma de main → ' + amp1.length + ' k pasan AC1' + (amp1.length ? ' (' + amp1[0] + '-' + amp1[amp1.length - 1] + ')' : '') +
            '; producto con w 0,4 → ' + amp2.length + ' k pasan' + (amp2.length ? ' (' + amp2[0] + '-' + amp2[amp2.length - 1] + ')' : ''));
var forma = !amp1.length && !amp2.length;

var ab = AB(cfg), abm = AB({ gaiaCrowdingK: kHat * MALO_K, gaiaAnchoCrowding: wHat });
var pasaA = Math.abs(ab.A) <= A_MAX, pasaB = ab.B <= B_MAX, maloA = Math.abs(abm.A) > A_MAX, maloB = abm.B > B_MAX;
console.log('informativo: A con todas las G ' + ab.Atodas.toFixed(2) + ' (' + ab.nAt + '), D ' + ab.D.toFixed(2) + ' (' + ab.nD + ')');
console.log('A sesgo sin M13, G ≤ 19 (' + ab.nA + '): ' + ab.A.toFixed(2) + ' (±' + A_MAX + ': ' + (pasaA ? 'pasa' : 'NO PASA') + '); caso malo k × 0,4: ' +
            abm.A.toFixed(2) + (maloA ? ' rechazado' : ' NO rechazado'));
console.log('B rms de M13, G ≤ 19 (' + ab.nB + '): ' + ab.B.toFixed(1) + ' (≤ ' + B_MAX + ': ' + (pasaB ? 'pasa' : 'NO PASA') + '); caso malo k × 0,4: ' +
            abm.B.toFixed(1) + (maloB ? ' rechazado' : ' NO rechazado'));

var adopta = atajoOk && !bordeK && !bordeW && !degenera && signo && pasaAC1 && forma && pasaA && pasaB && maloA && maloB;
console.log('\nVEREDICTO (regla del ADR 0049, sin el arnés de AC2): ' + (adopta ? 'se adopta (k ' + kHat + ', w ' + wHat.toFixed(2) + ')' : 'NO se adopta'));
