#!/usr/bin/env node
/* #721 · k de la completitud de Gaia por régimen (prerregistro: ADR 0051).

   Ley (`kGaia` de bitacora-cumulos.js en a88df99, retirada de main): log k va de 75 a k_d con una
   rampa de 0,5 mag centrada en G_reg = 16,1, con G_reg(r) la G de aglomeración
   con k = 75 y el G − V de las subgigantes. Un solo parámetro libre: k_d.

   Regla: k_d = mínimo del rms (puntos) de modelo − medida en las celdas de la
   Tabla A.1 SIN NGC 5272, 104 ni 6397 (M3 y controles de #722) y las 4 HST
   del núcleo de M13 y NGC 6752 con DR3 (dr4_684, G 16-17 y 17-18). Rejilla
   log k_d 0,00-3,00 paso 0,01 y 75 (revisión H2).

   Criterio 1: A y B de test_completitud_fabricius.js con k̂_d.
   Criterios 2 y 3: núcleo (r ≤ 0,25 r_h), DR3, métrica de spike_684_k sin tocar.
   Una celda queda FUERA si |d| ≥ 10 puntos (pasa con |d| < 10, ticket; H3, N3).
   Un control ya fuera con main solo rechaza si la ley lo aleja (N1). Se imprime el p
   exacto contra el borde del lado de d (H0: c_verdad = c_modelo ± 0,10). M3 en
   G 16-17 y 17-18; los 12 controles de #722 en G 16-17.
   Criterio 4 no está aquí: harness_fusion_blending.js con k̂_d en producción.

   Corre sobre la ley de a88df99 (retirada de main: no se adoptó, ADR 0051):
     git checkout a88df99 -- resources/js/bitacora-cumulos.js
     node scripts/spike_721.js ...
     git checkout HEAD -- resources/js/bitacora-cumulos.js
   Sin la ley, se para (sin ella cada k_d daría main en silencio).

   node scripts/spike_721.js --solo-malos   (casos malos y potencia, antes de ajustar)
   node scripts/spike_721.js --info         (además, residuo por cúmulo en el régimen; no vota)
   node scripts/spike_721.js                (ajuste y criterios 1-3)

   HST fuera del repo: ~/datos-externos/hst617, hst680 y hst722. */
'use strict';
var fs = require('fs'), path = require('path'), os = require('os');
var F = require('./fabricius_tabla.js');
var K = require('./spike_684_k.js');           // métrica de #684 sin tocar
var C = F.C, conCfg = F.conCfg, media = F.media, rms = F.rms;
if (typeof F.C.poblacion(C.fichaDeFila(global.window.BITACORA_GLOBULARES[0])).kGaia !== 'function')
  throw new Error('bitacora-cumulos.js sin la ley de #721: git checkout a88df99 -- resources/js/bitacora-cumulos.js (cabecera)');

// ── Listones del ADR 0051 (prerregistro): no se tocan después del commit ──
var K_CAMPO = C.config.gaiaCrowdingK;          // 75, #595
// log k_d 0-3 paso 0,01 y 75 (revisión H2: k̂ ≥ 75 vota en contra del signo; 75 es main).
var LOGK = []; for (var j = 0; j <= 300; j++) LOGK.push(j / 100);
LOGK.push(Math.log10(K_CAMPO)); LOGK.sort(function (a, b) { return a - b; });
var FUERA_AJUSTE = { NGC5272: 1, NGC0104: 1, NGC6397: 1 };   // M3 y controles de #722 en la Tabla A.1
var A_MAX = 3, B_MAX = 10;
var UMBRAL = 10, MARGEN = 0.10, ALFA = 0.05;
var DEGENERA = 1.05;                           // H1: en las celdas del régimen, rms(75) ≤ 1,05·rms(k̂): no mejora a main
var MUEVE = 1;                                 // puntos: celda del régimen si |mod(k_d 1) − mod(75)| > 1
var M3 = 'ngc5272';
var CON_VOZ = ['ngc6397', 'ngc5904', 'ngc6541', 'ngc6715'];
var SIN_VOZ = ['ngc0104', 'ngc0362', 'ngc2808', 'ngc6341', 'ngc6388', 'ngc6441', 'ngc7078', 'ngc7089'];
var N_CELDAS = 14;                             // M3 × 2 + 12 controles × 1

function f1(x) { return x.toFixed(1).replace('.', ','); }
function f2(x) { return x.toFixed(2).replace('.', ','); }
function ley(kd) { return { gaiaCrowdingKDenso: kd }; }
function modeloHst(cel) { return cel.hst.reduce(function (a, s) { return a + cel.pob.completitud(s.v, s.r); }, 0) / cel.hst.length; }

// ── Ajuste ──
var hstAjuste = K.celdas('m13', 'dr3').concat(K.celdas('ngc6752', 'dr3'))
  .filter(function (c) { return c.g[0] === 16 || c.g[0] === 17; });
if (hstAjuste.length !== 4) throw new Error('el ajuste necesita 4 celdas HST y hay ' + hstAjuste.length);
var filasAjuste = F.filas.filter(function (t) { return !FUERA_AJUSTE[t.n]; });
function rmsAjuste(cfg) {
  return conCfg(cfg, function () {
    var d = [];
    filasAjuste.forEach(function (t) { d = d.concat(F.diferencias(t)); });
    hstAjuste.forEach(function (c) { d.push(100 * (modeloHst(c) - c.obs)); });
    return { rms: rms(d), n: d.length, d: d };
  });
}
// A y B como test_completitud_fabricius.js (todas las G).
function AB(cfg) {
  return conCfg(cfg, function () {
    var resto = [], m13 = null;
    F.filas.forEach(function (t) { var d = F.diferencias(t); if (t.n === 'NGC6205') m13 = d; else resto = resto.concat(d); });
    return { A: media(resto), B: rms(m13) };
  });
}

// ── Criterios 2 y 3: p exacto contra el borde (pmf y pValor copiados de spike_722.js) ──
function pmf(n, q) {
  var out = new Float64Array(n + 1);
  if (q <= 0) { out[0] = 1; return out; }
  if (q >= 1) { out[n] = 1; return out; }
  var lc = 0, lq = Math.log(q), l1 = Math.log(1 - q);
  for (var k = 0; k <= n; k++) {
    if (k > 0) lc += Math.log(n - k + 1) - Math.log(k);
    out[k] = Math.exp(lc + k * lq + (n - k) * l1);
  }
  return out;
}
// P(c_corregida ≥ cMed) si arriba, P(c_corregida ≤ cMed) si no, con c_verdad = c0.
function pValor(cMed, c0, n, suelo, arriba) {
  var pb = pmf(n, c0 * (1 - suelo) + suelo), ps = pmf(4 * n, suelo);
  var acu = new Float64Array(n + 2);           // arriba: P(b ≥ i); abajo: P(b ≤ i − 1)
  if (arriba) for (var b = n; b >= 0; b--) acu[b] = acu[b + 1] + pb[b];
  else for (b = 0; b <= n; b++) acu[b + 1] = acu[b] + pb[b];
  var p = 0;
  for (var j = 0; j <= 4 * n; j++) {
    if (ps[j] < 1e-15) continue;
    var sh = j / (4 * n);
    if (sh >= 1) continue;
    var x = n * (sh + cMed * (1 - sh));
    if (arriba) { var bmin = Math.max(0, Math.ceil(x - 1e-9)); p += ps[j] * (bmin > n ? 0 : acu[bmin]); }
    else { var bmax = Math.min(n, Math.floor(x + 1e-9)); p += ps[j] * (bmax < 0 ? 0 : acu[bmax + 1]); }
  }
  return Math.min(1, p);
}
function juicio(cMed, cMod, n, suelo) {
  var d = 100 * (cMed - cMod), arriba = d > 0;
  var c0 = Math.max(0, Math.min(1, cMod + (arriba ? MARGEN : -MARGEN)));
  var ss = 2 * Math.sqrt(suelo * (1 - suelo) / (4 * n)) || 2 / (4 * n);   // suelo ± 2σ: el mayor p
  var p = Math.max(pValor(cMed, c0, n, suelo, arriba), pValor(cMed, c0, n, Math.max(0, suelo - ss), arriba),
                   pValor(cMed, c0, n, Math.min(0.99, suelo + ss), arriba));
  return { d: d, p: p, fuera: Math.abs(d) >= UMBRAL };   // H3/N3: pasa con |d| < 10, como dice el ticket; p impreso
}

var DIR722 = path.join(__dirname, '../simulador_ocular/docs/validacion/dr4_722');
var HST722 = path.join(os.homedir(), 'datos-externos/hst722');
var CAMPOS = JSON.parse(fs.readFileSync(path.join(DIR722, 'campos.json'), 'utf8'));
function celdasDe(id) {
  var e = CAMPOS[id];
  var fila = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === e.harris; })[0];
  var c = { harris: e.harris, ra: e.ra, dec: e.dec, rhAs: fila[5] * 60, hst: path.join(HST722, id + '.zpt') };
  return K.celdas(id, 'dr3', { c: c, cono: function (rel) { return path.join(DIR722, id + '_' + rel + '.csv'); } });
}
var juzgadas = null;
function cargarJuzgadas() {
  if (juzgadas) return juzgadas;
  juzgadas = [];
  [M3].concat(CON_VOZ, SIN_VOZ).forEach(function (id) {
    celdasDe(id).forEach(function (cel) {
      if (cel.g[0] === 16 || (id === M3 && cel.g[0] === 17))
        juzgadas.push({ id: id, harris: CAMPOS[id].harris, voz: id === M3 ? 'M3' : CON_VOZ.indexOf(id) >= 0 ? 'con voz' : 'sin voz', cel: cel });
    });
  });
  if (juzgadas.length !== N_CELDAS) throw new Error('hacen falta ' + N_CELDAS + ' celdas juzgadas y hay ' + juzgadas.length + ': no se decide');
  return juzgadas;
}
var MAIN = { gaiaCrowdingK: K_CAMPO, gaiaCrowdingKDenso: null };
function criterios23(cfg, titulo) {
  var dMain = conCfg(MAIN, function () { return cargarJuzgadas().map(function (x) { return 100 * (x.cel.obs - modeloHst(x.cel)); }); });
  var filas = conCfg(cfg, function () {
    return cargarJuzgadas().map(function (x, i) {
      var mod = modeloHst(x.cel), j = juicio(x.cel.obs, mod, x.cel.n, x.cel.suelo);
      // N1: un control ya fuera con main solo rechaza la ley si ella lo aleja.
      if (x.voz !== 'M3' && Math.abs(dMain[i]) >= UMBRAL) j.fuera = Math.abs(j.d) >= UMBRAL && Math.abs(j.d) > Math.abs(dMain[i]);
      return { x: x, mod: mod, j: j, dMain: dMain[i] };
    });
  });
  console.log(titulo + ' (fuera: |d| ≥ ' + UMBRAL + '; p contra el borde, impreso)');
  console.log('   cúmulo     grupo     celda   N_HST  suelo  medida  modelo      d        p');
  filas.forEach(function (f) {
    var c = f.x.cel;
    console.log('   ' + f.x.harris.padEnd(9) + '  ' + f.x.voz.padEnd(8) + '  ' + c.g.join('-') + String(c.n).padStart(8) + '   ' + f2(c.suelo) +
                '   ' + f1(100 * c.obs).padStart(5) + '  ' + f1(100 * f.mod).padStart(6) + ' ' + f1(f.j.d).padStart(6) + '  ' +
                f.j.p.toExponential(1).padStart(7) + (f.x.voz !== 'M3' && Math.abs(f.dMain) >= UMBRAL ? '   (fuera con main: ' + f1(f.dMain) + ')' : '') + (f.j.fuera ? '   FUERA' : ''));
  });
  var c2 = filas.filter(function (f) { return f.x.voz === 'M3'; }).every(function (f) { return !f.j.fuera; });
  var c3 = filas.filter(function (f) { return f.x.voz !== 'M3'; }).every(function (f) { return !f.j.fuera; });
  console.log('   criterio 2 (M3): ' + (c2 ? 'pasa' : 'NO PASA') + '   criterio 3 (controles): ' + (c3 ? 'pasa' : 'NO PASA'));
  return c2 && c3;
}

// ── Potencia de la regla de los criterios 2 y 3 ──
var semilla = 721;
function azar() {   // mulberry32, como spike_722.js
  semilla = (semilla + 0x6D2B79F5) | 0;
  var t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function binomial(n, p) { for (var i = 0, k = 0; i < n; i++) if (azar() < p) k++; return k; }
function sorteo(cV, n, s) {
  var bruta = binomial(n, cV * (1 - s) + s) / n, suelo = binomial(4 * n, s) / (4 * n);
  return { c: K.corrige(bruta, suelo), suelo: suelo };
}
function pFuera(cMod, cV, n, s, reps) {
  for (var r = 0, v = 0; r < reps; r++) { var m = sorteo(cV, n, s); if (juicio(m.c, cMod, n, m.suelo).fuera) v++; }
  return v / reps;
}
function pFamilia(cMod, cV, n, s, reps) {   // P(≥ 1 de 14 celdas fuera)
  for (var r = 0, v = 0; r < reps; r++) {
    for (var q = 0; q < N_CELDAS; q++) { var m = sorteo(cV, n, s); if (juicio(m.c, cMod, n, m.suelo).fuera) { v++; break; } }
  }
  return v / reps;
}

console.log('k de la completitud de Gaia por régimen (#721, ADR 0051). Ley: log k de ' + K_CAMPO + ' a k_d, rampa ' +
            C.config.gaiaRampaRegimen + ' mag en G_reg = ' + C.config.gaiaGRegimen + '.');
console.log('Ajuste: ' + filasAjuste.length + ' cúmulos de la Tabla A.1 (sin NGC 5272, 104 ni 6397) + 4 celdas HST de M13 y NGC 6752 (DR3).\n');

if (process.argv.indexOf('--solo-malos') > 0) {
  console.log('Criterio 1 y rms del ajuste (puntos):');
  [['k global 75 (main)', { gaiaCrowdingK: 75, gaiaCrowdingKDenso: null }],
   ['k global 50', { gaiaCrowdingK: 50, gaiaCrowdingKDenso: null }],
   ['k global 30 (malo del test)', { gaiaCrowdingK: 30, gaiaCrowdingKDenso: null }],
   ['ley, k_d = 1 (borde)', ley(1)],
   ['ley, k_d = 75 (= main)', ley(75)],
   ['ley, k_d = 1000 (borde; fila añadida tras el ajuste)', ley(1000)]].forEach(function (q) {
    var ab = AB(q[1]), r = rmsAjuste(q[1]);
    console.log('   ' + q[0].padEnd(52) + ' A ' + f2(ab.A).padStart(6) + (Math.abs(ab.A) <= A_MAX ? ' pasa   ' : ' NO PASA') +
                '  B ' + f1(ab.B).padStart(5) + (ab.B <= B_MAX ? ' pasa   ' : ' NO PASA') + '  rms ajuste ' + f2(r.rms) + ' (' + r.n + ' celdas)');
  });
  console.log('');
  criterios23({ gaiaCrowdingK: 75, gaiaCrowdingKDenso: null }, 'Criterios 2 y 3 con k global 75 (main; cifras ya vistas en #722)');
  console.log('\nP(fuera) de la regla |d| ≥ 10 (una celda, 10⁴ sorteos; c_modelo 0,30):');
  console.log('   desvío verdadero   N 209 s 0,03   N 100 s 0,03   N 100 s 0,30   N 400 s 0,06');
  [-25, -15, -10, 0, 10, 15, 20, 25].forEach(function (dv) {
    var cV = Math.max(0, Math.min(1, 0.30 + dv / 100));
    console.log('   ' + ((dv > 0 ? '+' : '') + dv).padStart(8) + '        ' + [[209, 0.03], [100, 0.03], [100, 0.30], [400, 0.06]].map(function (q) {
      return f2(pFuera(0.30, cV, q[0], q[1], 10000)).padStart(13);
    }).join('  '));
  });
  console.log('\nFalsa alarma de |d| ≥ 10 en cada celda juzgada, con su N y su suelo, c_verdad = c_modelo = su medida con k 75 y = 0,30 (10⁴ sorteos);');
  console.log('y G_reg (no depende de k_d) a 15″ y a 0,25 r_h (revisiones H4 y H5):');
  var pf = 1, pf3 = 1, v3;
  cargarJuzgadas().forEach(function (x) {
    var c = x.cel, cV = c.obs;
    for (var r = 0, v = 0; r < 10000; r++) { var m = sorteo(cV, c.n, c.suelo); if (juicio(m.c, cV, c.n, m.suelo).fuera) v++; }
    pf *= 1 - v / 10000;
    for (r = 0, v3 = 0; r < 10000; r++) { m = sorteo(0.30, c.n, c.suelo); if (juicio(m.c, 0.30, c.n, m.suelo).fuera) v3++; }   // N2
    pf3 *= 1 - v3 / 10000;
    var rh = CAMPOS[x.id] ? global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === x.harris; })[0][5] * 60 : 0;
    console.log('   ' + x.harris.padEnd(9) + ' ' + c.g.join('-') + '  N ' + String(c.n).padStart(4) + '  c ' + f2(cV) + '  s ' + f2(c.suelo) +
                '  P(fuera) ' + f2(v / 10000) + ', con c 0,30 ' + f2(v3 / 10000) + '   G_reg 15″ ' + f2(c.pob.gRegimen(15)) + '  0,25 r_h ' + f2(c.pob.gRegimen(0.25 * rh)) +
                '  (G_reg − 16,5 a 0,25 r_h ' + f2(c.pob.gRegimen(0.25 * rh) - 16.5) + ')');
  });
  console.log('   familia de 14 celdas: P(≥ 1 fuera) con el modelo exacto ' + f2(1 - pf) + '; con c 0,30 en todas (N2) ' + f2(1 - pf3));
  [['NGC 6205', 'm13'], ['NGC 6752', 'ngc6752']].forEach(function (q) {
    var fila = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === q[0]; })[0], pob = C.poblacion(C.fichaDeFila(fila));
    console.log('   ' + q[0].padEnd(9) + ' (ajuste)  G_reg 15″ ' + f2(pob.gRegimen(15)) + '  0,25 r_h ' + f2(pob.gRegimen(0.25 * fila[5] * 60)));
  });
  console.log('\nCriterio 2 (M3, pasa con |d| < 10, sin p): P(rechaza) con N 209, s 0,03, c_modelo 0,30 (10⁴ sorteos):');
  console.log('   ' + [-20, -15, -10, -5, 0, 5, 10, 15, 20].map(function (dv) {
    for (var r = 0, v = 0; r < 10000; r++) { var m = sorteo(0.30 + dv / 100, 209, 0.03); if (juicio(m.c, 0.30, 209, m.suelo).fuera) v++; }
    return (dv > 0 ? '+' : '') + dv + ': ' + f2(v / 10000);
  }).join('   '));
  console.log('\nFamilias genéricas de 14 celdas iguales (4000 sorteos), P(≥ 1 fuera):');
  [[0.30, 0.30, 100, 0.03], [0.02, 0.02, 100, 0.30], [0.00, 0.10, 100, 0.09], [0.30, 0.40, 400, 0.06], [0.30, 0.20, 400, 0.06]].forEach(function (q) {
    console.log('   c_modelo ' + f2(q[0]) + '  c_verdad ' + f2(q[1]) + '  N ' + q[2] + '  s ' + f2(q[3]) + ':  P(≥ 1 fuera) ' + f2(pFamilia(q[0], q[1], q[2], q[3], 4000)));
  });
  return;
}

// ── Regla ──
var t0 = Date.now(), todas = LOGK.map(function (lk) { return rmsAjuste(ley(Math.pow(10, lk))); });
var curva = todas.map(function (x) { return x.rms; });
var d1 = todas[0].d, d75 = rmsAjuste(ley(K_CAMPO)).d;
var regimen = d1.map(function (_, i) { return i; }).filter(function (i) { return Math.abs(d1[i] - d75[i]) > MUEVE; });
if (!regimen.length) throw new Error('ninguna celda del ajuste en el régimen: no se decide');   // N4
function rmsReg(d) { return rms(regimen.map(function (i) { return d[i]; })); }
var best = 0; curva.forEach(function (x, i) { if (x < curva[best]) best = i; });
var kHat = Math.round(Math.pow(10, LOGK[best]) * 100) / 100;
console.log('Ajuste (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s): k_d = ' + kHat + ' (log ' + LOGK[best].toFixed(3) + '), rms ' + f2(curva[best]) + ' puntos');
console.log('curva rms(k_d), cada 0,05 en log:');
LOGK.forEach(function (lk, i) { if (i % 5 === 0 || i === best || i === LOGK.length - 1) console.log('   k_d ' + Math.pow(10, lk).toFixed(1).padStart(6) + '  rms ' + f2(curva[i]) + '  ×' + (curva[i] / curva[best]).toFixed(3)); });
var borde = best === 0 || best === LOGK.length - 1;
var dentro = LOGK.filter(function (lk, i) { return curva[i] <= DEGENERA * curva[best]; }).map(function (lk) { return Math.pow(10, lk); });
console.log('celdas del régimen (|Δ| > ' + MUEVE + ' entre k_d 1 y 75): ' + regimen.length + ';  rms ahí: k̂_d ' + f2(rmsReg(todas[best].d)) + ', main ' + f2(rmsReg(d75)));
console.log('informativo: k_d con rms ≤ 1,05·mín en las 295: ' + dentro[0].toFixed(1) + '-' + dentro[dentro.length - 1].toFixed(1));
var degenera = rmsReg(d75) <= DEGENERA * rmsReg(todas[best].d);
var signo = kHat < K_CAMPO;
console.log('borde: ' + (borde ? 'SÍ' : 'no') + '   no mejora a main en el régimen (> 5 %): ' + (degenera ? 'SÍ' : 'no') + '   signo (k̂_d < ' + K_CAMPO + '): ' + (signo ? 'sí' : 'NO') + '\n');

var ab = AB(ley(kHat)), c1 = Math.abs(ab.A) <= A_MAX && ab.B <= B_MAX;
console.log('Criterio 1 con k̂_d: A ' + f2(ab.A) + ' (±' + A_MAX + ')  B ' + f1(ab.B) + ' (≤ ' + B_MAX + '): ' + (c1 ? 'pasa' : 'NO PASA') + '\n');
var c23 = criterios23(ley(kHat), 'Criterios 2 y 3 con k̂_d = ' + kHat);
var listo = !borde && !degenera && signo && c1 && c23;
console.log('\nVEREDICTO (criterios 1-3; el 4 con harness_fusion_blending.js y k̂_d en producción): ' +
            (listo ? 'k_d = ' + kHat + ' pasa 1-3; falta el 4' : 'NO se adopta'));

// ── Informativo, sin voto (añadido después del veredicto): quién tira de k_d en el régimen ──
if (process.argv.indexOf('--info') > 0) {
  console.log('\nInformativo: celdas del régimen por cúmulo, media de modelo − medida (puntos) con main y con k̂_d = ' + kHat + ':');
  var porC = {}, nombres = [];
  filasAjuste.forEach(function (t) { F.celdas(t).forEach(function () { nombres.push(t.n); }); });
  hstAjuste.forEach(function (c) { nombres.push(c.id + ' HST'); });
  var dk = todas[best].d;
  regimen.forEach(function (i) { (porC[nombres[i]] = porC[nombres[i]] || []).push([d75[i], dk[i]]); });
  var med0 = function (x, k) { return media(x.map(function (y) { return y[k]; })); };
  Object.keys(porC).sort(function (a, b) { return med0(porC[a], 0) - med0(porC[b], 0); }).forEach(function (n) {
    console.log('   ' + n.padEnd(13) + ' ' + String(porC[n].length).padStart(2) + ' celdas   main ' + f1(med0(porC[n], 0)).padStart(6) + '   k̂_d ' + f1(med0(porC[n], 1)).padStart(6));
  });
}
