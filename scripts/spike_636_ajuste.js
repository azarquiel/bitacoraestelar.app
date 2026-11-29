#!/usr/bin/env node
/* Spike #636 · Ajuste de (k′, Δ) del crowding de Gaia de Poisson con la regla
   prerregistrada en el ADR 0039, «El umbral Δ propio del crowding de Gaia
   (#636)»: mínimo rms de c_modelo − c_tabla (puntos) en las celdas de la
   Tabla A.1 SIN M13 con el bin acabando en G ≤ 19. Rejilla log k′ 0-3 en
   pasos de 0,01 × Δ 0-2 en pasos de 0,05. Solo mide.

   Atajo de velocidad: c = c_campo(m)·exp(−k′·Σ(r)·L_Δ(m)), con
   L_Δ(m) = N(≥ m + Δ)·Ω_Gaia. L_Δ se lee de producción una vez por cúmulo y
   Δ (k′ = 1, un radio con Σ > 0); los píxeles del campo ACS se agrupan por
   radio. Se comprueba contra `celdas()` del test en dos puntos.

   Corre sobre el commit a41a4d0 (la forma de #636, retirada de main después);
   hacer checkout de ese commit antes.

   node scripts/spike_636_ajuste.js */
// Sin 'use strict': el eval directo tiene que dejar sus var en este ámbito.
// shortcut: corta el test por dos marcas ('use strict'; y ok(filas.length); si el test cambia de orden, mover el corte; exportar celdas() a un módulo si un tercer spike lo necesita.
var fs = require('fs'), path = require('path');
var src = fs.readFileSync(path.join(__dirname, 'test_completitud_fabricius.js'), 'utf8');
eval(src.slice(src.indexOf("'use strict';") + 13, src.indexOf("ok(filas.length")));

var DELTAS = [], LOGK = [];
for (var j = 0; j <= 40; j++) DELTAS.push(j * 0.05);
for (j = 0; j <= 300; j++) LOGK.push(j * 0.01);
var BMAX = 19 - G0 - 2;                                   // último bin con G ≤ 19

// Precálculo por cúmulo (sin M13): radios únicos por región, c_campo y L_Δ.
var datos = filas.filter(function (f) { return f.n !== 'NGC6205'; }).map(function (t) {
  var pob = C.poblacion(C.fichaDeFila(t.fila));
  var mAp = pob.magnitudes, nb = pob.estrellasPorBin, dm = pob.dm, n = mAp.length;
  var bin = Array.prototype.map.call(mAp, function (m) { return Math.floor(m + R.gMenosV(bprp(m - dm)) - G0); });
  var cc = Array.prototype.map.call(mAp, function (m) { return campoAbierto(pob, m); });
  var r0 = 10, s0 = pob.sigma(r0);
  if (!(s0 > 0)) throw new Error(t.n + ': Σ(10″) = 0');
  var L = DELTAS.map(function (d) {
    return conCfg({ gaiaCrowdingKPoisson: 1, gaiaCrowdingDmag: d }, function () {
      return Array.prototype.map.call(mAp, function (m, i) { return -Math.log(pob.completitud(m, r0) / cc[i]) / s0; });
    });
  });
  var regiones = Object.keys(REGIONES).map(function (reg) {
    var lim = REGIONES[reg], porR = {};
    for (var x = -LADO / 2 + H / 2; x < LADO / 2; x += H) for (var y = -LADO / 2 + H / 2; y < LADO / 2; y += H) {
      var r = Math.hypot(x, y);
      if (r < lim[0] || r >= lim[1]) continue;
      var r2 = x * x + y * y;                         // entero: agrupa radios iguales
      porR[r2] = (porR[r2] || 0) + 1;
    }
    var rs = Object.keys(porR).map(function (r2) { return Math.hypot(Math.sqrt(+r2), 0); });
    var w = Object.keys(porR).map(function (r2) { return porR[r2]; }), s = rs.map(function (r) { return pob.sigma(r); });
    var sn = new Float64Array(NB);
    for (var k = 0; k < rs.length; k++) for (var i = 0; i < n; i++)
      for (var b = Math.max(0, bin[i] - 1); b <= bin[i] && b < NB; b++) sn[b] += w[k] * s[k] * nb[i];
    var celdasOk = [];
    tabla[t.n][reg].forEach(function (o, b) { if (o != null && sn[b] > 0 && b <= BMAX) celdasOk.push({ b: b, tab: o }); });
    return { reg: reg, s: s, w: w, sn: sn, celdas: celdasOk };
  });
  return { n: t.n, nb: nb, bin: bin, cc: cc, L: L, regiones: regiones, nm: n };
});

// Celdas modelo/tabla con (k′, índice de Δ), por el atajo.
// Bucle caliente fuera del ámbito del eval directo, que desoptimiza sus
// variables libres (~15× más lento).
var nucleo = new Function('s', 'w', 'L', 'nb', 'cc', 'bin', 'k', 'bmax', 'nbins', [
  'var sc = new Float64Array(nbins);',
  'for (var q = 0; q < s.length; q++) {',
  '  var sq = s[q], ws = w[q] * sq;',
  '  for (var i = 0; i < L.length; i++) {',
  '    var bi = bin[i];',
  '    if (bi - 1 > bmax || bi < 0) continue;',
  '    var v = ws * nb[i] * cc[i] * Math.exp(-k * sq * L[i]);',
  '    for (var b = Math.max(0, bi - 1); b <= bi && b < nbins; b++) sc[b] += v;',
  '  }',
  '}',
  'return sc;'].join('\n'));
function celdasRapidas(k, jd) {
  var out = [];
  datos.forEach(function (d) {
    d.regiones.forEach(function (g) {
      if (!g.celdas.length) return;
      var sc = nucleo(g.s, g.w, d.L[jd], d.nb, d.cc, d.bin, k, BMAX, NB);
      g.celdas.forEach(function (x) { out.push({ n: d.n, reg: g.reg, b: x.b, mod: 100 * sc[x.b] / g.sn[x.b], tab: x.tab }); });
    });
  });
  return out;
}
function rmsDe(cs) { return rms(cs.map(dif)); }
// Lo mismo por el test (lento): las celdas que entran en la regla.
function celdasTest(k, d) {
  return conCfg({ gaiaCrowdingKPoisson: k, gaiaCrowdingDmag: d }, function () {
    var out = [];
    filas.forEach(function (f) { if (f.n !== 'NGC6205') celdas(f).filter(hasta19).forEach(function (x) { out.push(x); }); });
    return out;
  });
}

var t0 = Date.now(), porDelta = [], mejor = null;
DELTAS.forEach(function (d, jd) {
  var m = null;
  LOGK.forEach(function (e) {
    var k = Math.pow(10, e), v = rmsDe(celdasRapidas(k, jd));
    if (!m || v < m.rms) m = { k: k, e: e, rms: v };
  });
  porDelta.push({ d: d, k: m.k, e: m.e, rms: m.rms });
  if (!mejor || m.rms < mejor.rms) mejor = { d: d, jd: jd, k: m.k, e: m.e, rms: m.rms };
});
console.log('Regla #636: mínimo rms en (log k′, Δ), Tabla A.1 sin M13, G ≤ 19 (' + celdasRapidas(1, 0).length + ' celdas)');
console.log('Δ      k′(Δ)    rms(Δ)   rms/rms_min');
porDelta.forEach(function (p) {
  console.log(p.d.toFixed(2).padEnd(6) + p.k.toPrecision(4).padStart(7) + p.rms.toFixed(3).padStart(10) + (p.rms / mejor.rms).toFixed(3).padStart(12) + (p.e === 0 || p.e === 3 ? '  BORDE de log k′' : ''));
});
console.log('mínimo: Δ̂ = ' + mejor.d.toFixed(2) + ', k̂′ = ' + mejor.k.toPrecision(4) + ' (log ' + mejor.e.toFixed(2) + '), rms ' + mejor.rms.toFixed(3));
var degenerado = porDelta.every(function (p) { return p.rms <= 1.05 * mejor.rms; });
console.log('degeneración (rms(Δ) ≤ 1,05·rms_min en todo [0; 2]): ' + (degenerado ? 'SÍ' : 'no'));
console.log('rejilla: ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');

// Comprobación del atajo contra el test.
[[mejor.k, mejor.d, mejor.jd], [26.3, 0.75, 15]].forEach(function (p) {
  var a = celdasRapidas(p[0], p[2]), b = celdasTest(p[0], p[1]);
  var maxd = 0;
  a.forEach(function (x, i) { maxd = Math.max(maxd, Math.abs(x.mod - b[i].mod)); });
  console.log('atajo contra celdas() del test en (' + p[0].toPrecision(4) + '; ' + p[1] + '): ' + a.length + '/' + b.length + ' celdas, máx |Δmod| ' + maxd.toExponential(1) +
    ' puntos; rms ' + rmsDe(a).toFixed(3) + ' / ' + rmsDe(b).toFixed(3) + '; sesgo ' + media(b.map(dif)).toFixed(2));
});
