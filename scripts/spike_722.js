#!/usr/bin/env node
/* #722 · ¿El desvío del núcleo de M13 aparece en otros globulares densos?
   Prerregistro: simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md

   Solo mide: no ajusta k ni toca `c(m, r)`.

   node scripts/spike_722.js --campos     > (escribe dr4_722/campos.json y lista la elección)
   node scripts/spike_722.js --solo-malos > simulador_ocular/docs/validacion/dr4_722/malos.txt
   node scripts/spike_722.js              > simulador_ocular/docs/validacion/dr4_722/medida.txt

   Conos: dr4_722/<id>_<release>.csv (scripts/spike_722_descargar.py).
   HST/ACS GCS fuera del repo: ~/datos-externos/hst722/<id>.zpt. */
'use strict';
var fs = require('fs'), path = require('path'), os = require('os');
var K = require('./spike_684_k.js');        // métrica de #684 sin tocar (celdas, suelo, modelo)
var S = require('./spike_680_dr4.js');
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos, CFG = C.config;

// ── Listones del ADR 0050 (prerregistro): no se tocan después del commit ──
var G_REGIMEN = 16.10;          // G de aglomeración del núcleo (r = 15″) con `main`, ADR 0049 «Mismo régimen»
var R_REGIMEN = 15;             // ″
var FUERA = { 'NGC 6205': 1, 'NGC 6752': 1 };
var UMBRAL = 10;                // puntos: modelo más de 10 por debajo de la medida
var ALFA = 0.05;                // error de familia: con N medibles, z_B = Φ⁻¹(1 − ALFA/N)
var CELDA = [16, 17];           // la que vota; G 17-18 y DR4 se imprimen
var MEDIBLES_MIN = 2;           // ticket, criterio 2
var RADIO_CONO = 0.06;          // °, el de dr4_680/campos.json

// ACS Globular Cluster Survey en MAST /pub/hlsp/acsggct/ (listado del 2026-12-08), nombre de Harris.
var ACS = ['Arp 2', 'E 3', 'IC 4499', 'Lynga 7', 'NGC 104', 'NGC 288', 'NGC 362', 'NGC 1261', 'NGC 1851',
  'NGC 2298', 'NGC 2808', 'NGC 3201', 'NGC 4147', 'NGC 4590', 'NGC 4833', 'NGC 5024', 'NGC 5053', 'NGC 5139',
  'NGC 5272', 'NGC 5286', 'NGC 5466', 'NGC 5904', 'NGC 5927', 'NGC 5986', 'NGC 6093', 'NGC 6101', 'NGC 6121',
  'NGC 6144', 'NGC 6171', 'NGC 6205', 'NGC 6218', 'NGC 6254', 'NGC 6304', 'NGC 6341', 'NGC 6352', 'NGC 6362',
  'NGC 6366', 'NGC 6388', 'NGC 6397', 'NGC 6426', 'NGC 6441', 'NGC 6496', 'NGC 6535', 'NGC 6541', 'NGC 6584',
  'NGC 6624', 'NGC 6637', 'NGC 6652', 'NGC 6656', 'NGC 6681', 'NGC 6715', 'NGC 6717', 'NGC 6723', 'NGC 6752',
  'NGC 6779', 'NGC 6809', 'NGC 6838', 'NGC 6934', 'NGC 6981', 'NGC 7006', 'NGC 7078', 'NGC 7089', 'NGC 7099',
  'Pal 1', 'Pal 12', 'Pal 15', 'Pal 2', 'Pyxis', 'Rup 106', 'Terzan 7', 'Terzan 8'];

var DIR = path.join(__dirname, '../simulador_ocular/docs/validacion/dr4_722');
var HST = path.join(os.homedir(), 'datos-externos/hst722');
function idDe(harris) { var m = /^NGC (\d+)$/.exec(harris); return m ? 'ngc' + ('000' + m[1]).slice(-4) : null; }

function bprp(Mv) { return Mv < 0 ? CFG.bprpGigante : Mv < 3.5 ? CFG.bprpSubgigante : CFG.bprpSecuencia; }
function gCrowd(fila) {
  var pob = C.poblacion(C.fichaDeFila(fila));
  var v = pob.mCrowd(R_REGIMEN, Math.PI * Math.pow(CFG.gaiaFwhmAs / 2, 2), CFG.gaiaCrowdingK);
  return isFinite(v) ? v + R.gMenosV(bprp(v - pob.dm)) : Infinity;
}
// Regla de elección: ACS GCS, en Harris, G_crowd(15″) ≤ 16,10 y ni M13 ni NGC 6752.
function eleccion() {
  return ACS.map(function (h) {
    var fila = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === h; })[0];
    return { harris: h, fila: fila, g: fila ? gCrowd(fila) : NaN };
  });
}
function elegidos() {
  return eleccion().filter(function (e) { return e.fila && e.g <= G_REGIMEN && !FUERA[e.harris]; });
}


/* Desvío como M13: d = c_medida − c_modelo (puntos) > UMBRAL y p < ALFA/N.
   p es exacto bajo «el modelo es correcto», con la medida de spike_684_k:
   bruta ~ Bin(N, p₀), p₀ = c_modelo·(1 − s) + s, y suelo ~ Bin(4N, s)/(4N), con
   s el suelo medido. p = P(c_corregida ≥ c_medida). Las aproximaciones normales
   no pasaban el caso malo con N = 100: Wald 0,06 (c = 0,5), score 0,08 (c = 0,1);
   con el suelo medido como verdad, 0,06 (c = 0,1). */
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
function pValor(cMed, cMod, n, suelo) {
  var pb = pmf(n, cMod * (1 - suelo) + suelo), ps = pmf(4 * n, suelo);
  var cola = new Float64Array(n + 2);          // cola[b] = P(bruta·N ≥ b)
  for (var b = n; b >= 0; b--) cola[b] = cola[b + 1] + pb[b];
  var p = 0;
  for (var j = 0; j <= 4 * n; j++) {
    if (ps[j] < 1e-15) continue;
    var sh = j / (4 * n);
    if (sh >= 1) continue;
    var bmin = Math.max(0, Math.ceil(n * (sh + cMed * (1 - sh)) - 1e-9));
    p += ps[j] * (bmin > n ? 0 : cola[bmin]);
  }
  return Math.min(1, p);
}
function desvio(cMed, cMod, n, suelo, nMed) {
  // El suelo es una medida (4N HST desplazadas): p es el mayor con s en suelo ± 2σ.
  var ss = 2 * Math.sqrt(suelo * (1 - suelo) / (4 * n)) || 2 / (4 * n);
  var p = Math.max(pValor(cMed, cMod, n, suelo), pValor(cMed, cMod, n, Math.max(0, suelo - ss)), pValor(cMed, cMod, n, Math.min(0.99, suelo + ss)));
  var d = 100 * (cMed - cMod);
  return { d: d, p: p, desvia: d > UMBRAL && p < ALFA / nMed };
}

function f1(x) { return x.toFixed(1).replace('.', ','); }
function f2(x) { return x.toFixed(2).replace('.', ','); }
var arg = function (n) { return process.argv.indexOf('--' + n) > 0; };

// ── --campos: la elección y el fichero de centros (Harris) para el descargador ──
if (arg('campos')) {
  var campos = {};
  eleccion().forEach(function (e) {
    var dentro = e.fila && e.g <= G_REGIMEN && !FUERA[e.harris];
    console.log(e.harris.padEnd(10) + (e.fila ? 'G_crowd(15″) ' + f2(e.g) : 'sin fila de Harris') +
                (FUERA[e.harris] ? '   fuera (juzgado en #716)' : dentro ? '   ELEGIDO' : ''));
    if (dentro) campos[idDe(e.harris)] = { harris: e.harris, ra: e.fila[2], dec: e.fila[3], radio: RADIO_CONO };
  });
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, 'campos.json'), JSON.stringify(campos, null, 1) + '\n');
  console.log('\n' + Object.keys(campos).length + ' elegidos -> dr4_722/campos.json');
  return;
}

// ── Casos malos (antes de bajar nada de los elegidos) ──
var semilla = 722;
// mulberry32: el LCG de spike_684_k multiplica por encima de 2⁵³ y pierde bits en un double.
function azar() {
  semilla = (semilla + 0x6D2B79F5) | 0;
  var t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function binomial(n, p) { for (var i = 0, k = 0; i < n; i++) if (azar() < p) k++; return k; }
/* Una celda sintética con completitud verdadera cV, N HST y suelo casual s,
   medida igual que spike_684_k (bruta, suelo con 4 desplazamientos, corrección). */
function sorteo(cV, n, s) {
  var bruta = binomial(n, cV * (1 - s) + s) / n, suelo = binomial(4 * n, s) / (4 * n);
  return { c: K.corrige(bruta, suelo), suelo: suelo };
}
var REPS = 4000;
function familia(nMed, cMod, cV, n, s, soloUmbral) {
  var veces = 0;
  for (var r = 0; r < REPS; r++) {
    for (var j = 0; j < nMed; j++) {
      var m = sorteo(cV, n, s), d = desvio(m.c, cMod, n, m.suelo, nMed);
      if (soloUmbral ? d.d > UMBRAL : d.desvia) { veces++; break; }
    }
  }
  return veces / REPS;
}
var nEl = elegidos().length;
console.log('Desvío del núcleo fuera de muestra (#722, ADR 0050). Celda que vota: núcleo r ≤ ' + S.NUCLEO + ' r_h, G ' +
            CELDA[0] + '-' + CELDA[1] + ', DR3, N_HST ≥ ' + S.N_MIN_CELDA + '.');
console.log('Desvío: d = medida − modelo > ' + UMBRAL + ' puntos y p < ' + ALFA + '/N_medibles (p exacto con el modelo como verdad).\n');
console.log('Casos malos (modelo correcto: medida sorteada alrededor del modelo; ' + REPS + ' réplicas de la familia):');
console.log('   N_med  c      N_HST  suelo   P(≥1 desvío) regla   P(≥1) solo «> 10 puntos»');
[[nEl, 0.5, 100, 0.09], [nEl, 0.3, 100, 0.03], [nEl, 0.1, 100, 0.09], [nEl, 0.02, 100, 0.09], [nEl, 0.3, 400, 0.06], [2, 0.5, 100, 0.09]].forEach(function (q) {
  console.log('   ' + String(q[0]).padStart(5) + '  ' + f2(q[1]) + '   ' + String(q[2]).padStart(5) + '  ' + f2(q[3]) +
              '   ' + familia(q[0], q[1], q[1], q[2], q[3]).toFixed(3).replace('.', ',').padStart(17) + '   ' + f2(familia(q[0], q[1], q[1], q[2], q[3], true)).padStart(10));
});
console.log('   listón de la regla: ≤ ' + f2(ALFA));
console.log('\nPotencia (desvío verdadero, modelo en 0; un solo cúmulo dentro de la familia de ' + nEl + '):');
console.log('   c_verdad  N_HST  suelo   P(lo marca)');
[[0.306, 130, 0.025], [0.20, 100, 0.09], [0.15, 100, 0.03]].forEach(function (q) {
  var veces = 0;
  for (var r = 0; r < REPS; r++) { var m = sorteo(q[0], q[1], q[2]); if (desvio(m.c, 0, q[1], m.suelo, nEl).desvia) veces++; }
  console.log('   ' + f2(q[0]).padStart(8) + '  ' + String(q[1]).padStart(5) + '  ' + f2(q[2]) + '   ' + f2(veces / REPS));
});
console.log('\nControl con lo ya visto (dr4_684, DR3, k = ' + K.K_DR3 + '), regla con N = ' + nEl + ':');
['m13', 'ngc6752'].forEach(function (id) {
  var cel = K.celdas(id, 'dr3').filter(function (x) { return x.g[0] === CELDA[0]; })[0];
  var d = desvio(cel.obs, K.modelo(cel, K.K_DR3), cel.n, cel.suelo, nEl);
  console.log('   ' + id.padEnd(8) + ' medida ' + f1(100 * cel.obs) + '  modelo ' + f1(100 * K.modelo(cel, K.K_DR3)) +
              '  d ' + f1(d.d) + '  p ' + d.p.toExponential(1) + '  -> ' + (d.desvia ? 'desvía' : 'no desvía'));
});
if (arg('solo-malos')) { console.log('\n(--solo-malos: sin conos de los elegidos)'); return; }

// ── Medida ──
var CAMPOS = JSON.parse(fs.readFileSync(path.join(DIR, 'campos.json'), 'utf8'));
var filas = Object.keys(CAMPOS).map(function (id) {
  var e = CAMPOS[id];
  var fila = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === e.harris; })[0];
  var c = { harris: e.harris, ra: e.ra, dec: e.dec, rhAs: fila[5] * 60, hst: path.join(HST, id + '.zpt') };
  var campo = { c: c, cono: function (rel) { return path.join(DIR, id + '_' + rel + '.csv'); } };
  var out = { id: id, harris: e.harris, rh: c.rhAs };
  var falta = [c.hst, campo.cono('dr3'), campo.cono('dr4')].filter(function (f) { return !fs.existsSync(f); });
  if (falta.length) { out.motivo = 'sin fichero: ' + falta.map(function (f) { return path.basename(f); }).join(', '); return out; }
  try {
    out.dr3 = K.celdas(id, 'dr3', campo); out.dr4 = K.celdas(id, 'dr4', campo);
    out.nControl = K.hstCache[id].nControl;
  } catch (err) { out.motivo = 'alineado: ' + err.message; return out; }
  out.cel = out.dr3.filter(function (x) { return x.g[0] === CELDA[0]; })[0];
  if (!out.cel) out.motivo = 'N_HST < ' + S.N_MIN_CELDA + ' en el núcleo G ' + CELDA.join('-');
  return out;
});
var med = filas.filter(function (f) { return !f.motivo; });
console.log('\nMedida: ' + filas.length + ' elegidos, ' + med.length + ' medibles (p < ' + (ALFA / Math.max(1, med.length)).toExponential(1) + ').');
filas.filter(function (f) { return f.motivo; }).forEach(function (f) { console.log('   ' + f.harris.padEnd(9) + ' no medible: ' + f.motivo); });
console.log('\n   cúmulo     r_h″  control  celda   N_HST  rel  bruta  suelo  medida  modelo     d        p');
var desvian = [];
med.forEach(function (f) {
  ['dr3', 'dr4'].forEach(function (rel) {
    f[rel].forEach(function (cel) {
      if (cel.g[0] > 17) return;
      var mod = K.modelo(cel, K.K_DR3), d = desvio(cel.obs, mod, cel.n, cel.suelo, med.length);
      var vota = rel === 'dr3' && cel.g[0] === CELDA[0];
      if (vota && d.desvia) desvian.push(f.harris);
      console.log('   ' + f.harris.padEnd(9) + String(Math.round(f.rh)).padStart(5) + String(f.nControl).padStart(8) + '  ' + cel.g.join('-') +
                  String(cel.n).padStart(8) + '  ' + rel + '  ' + f2(cel.bruta) + '   ' + f2(cel.suelo) + '   ' + f1(100 * cel.obs).padStart(5) +
                  '  ' + f1(100 * mod).padStart(6) + ' ' + f1(d.d).padStart(6) + '  ' + d.p.toExponential(1).padStart(7) +
                  (vota ? (d.desvia ? '   VOTA: desvía' : '   VOTA: no desvía') : ''));
    });
  });
});
console.log('');
if (med.length < MEDIBLES_MIN) console.log('VEREDICTO: no se decide (' + med.length + ' medibles, hacen falta ' + MEDIBLES_MIN + ').');
else if (desvian.length) console.log('VEREDICTO: se desvían como M13: ' + desvian.join(', ') + '. Se levanta la congelación del ADR 0039 (punto 2) para DR4; conjunto fuera de muestra de #721.');
else console.log('VEREDICTO: ninguno se desvía. El 1,218 de M13 queda como límite declarado (ADR 0048 y 0049); #721 se cierra con este motivo.');
