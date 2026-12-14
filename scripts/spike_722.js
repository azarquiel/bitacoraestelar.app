#!/usr/bin/env node
/* #722 · ¿El desvío del núcleo de M13 aparece en otros globulares densos?
   Prerregistro: simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md

   Solo mide: no ajusta k ni toca `c(m, r)`.

   node scripts/spike_722.js --campos > simulador_ocular/docs/validacion/dr4_722/campos.txt   (y escribe campos.json)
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
var G_REGIMEN = 16.1;           // G de aglomeración del núcleo (r = 15″) con `main`, redondeada a 0,1 como en ADR 0049 «Mismo régimen»
var R_REGIMEN = 15;             // ″
var FUERA = { 'NGC 6205': 1, 'NGC 6752': 1 };
var UMBRAL = 10;                // puntos: modelo más de 10 por debajo de la medida
var MARGEN = 0.10;              // H0 del p: c_verdad = c_modelo + 0,10 (el borde del umbral, no d = 0)
var ALFA = 0.05;                // error de familia, Bonferroni: p < ALFA/N_med
var CONTROL_MIN = 30;           // parejas de control de la G de HST (ajusteG, 3 parámetros)
var POT_DELTA = 0.25, POT_MIN = 0.8, POT_SORTEOS = 10000;   // ±0,004 en 0,8   // potencia por cúmulo: P(marca | c_modelo + 0,25) ≥ 0,8 para votar «no»
var CELDA = [16, 17];           // la que vota; G 17-18 y DR4 se imprimen
var MEDIBLES_MIN = 2;           // ticket, criterio 2
var RADIO_CONO = 0.06;          // °, el de dr4_680/campos.json

// ACS Globular Cluster Survey en MAST /pub/hlsp/acsggct/ (71 directorios el 2026-12-08), nombre de Harris.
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
function gCrowd(fila, rAs) {
  var pob = C.poblacion(C.fichaDeFila(fila));
  var v = pob.mCrowd(rAs || R_REGIMEN, Math.PI * Math.pow(CFG.gaiaFwhmAs / 2, 2), CFG.gaiaCrowdingK);
  return isFinite(v) ? v + R.gMenosV(bprp(v - pob.dm)) : Infinity;
}
// Regla de elección: ACS GCS, en Harris, G_crowd a 15″ o a 0,125 r_h redondeada a 0,1 ≤ 16,1, y ni M13 ni NGC 6752.
function enRegimen(g) { return Math.round(g * 10) / 10 <= G_REGIMEN; }
// Revisión N2: también a 0,125 r_h (la mitad de la celda que vota); entra si cualquiera de las dos cumple.
function eleccion() {
  return ACS.map(function (h) {
    var fila = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === h; })[0];
    return { harris: h, fila: fila, g: fila ? gCrowd(fila) : NaN, gNuc: fila ? gCrowd(fila, 0.125 * fila[5] * 60) : NaN };
  });
}
function dentroDe(e) { return e.fila && (enRegimen(e.g) || enRegimen(e.gNuc)) && !FUERA[e.harris]; }
function elegidos() {
  return eleccion().filter(dentroDe);
}


/* Desvío como M13: d = c_medida − c_modelo (puntos) > UMBRAL y p < ALFA/N.
   p es exacto bajo H0 «c_verdad = c_modelo + 0,10» (revisión H1: con H0 en el
   modelo, 21 cúmulos con +7,5 como NGC 6752 salían marcados en 0,76-0,998), con la medida de spike_684_k:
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
  var c0 = Math.min(1, cMod + MARGEN);   // H0: el desvío verdadero es exactamente el umbral
  // El suelo es una medida (4N HST desplazadas): p es el mayor con s en suelo ± 2σ.
  var ss = 2 * Math.sqrt(suelo * (1 - suelo) / (4 * n)) || 2 / (4 * n);
  var p = Math.max(pValor(cMed, c0, n, suelo), pValor(cMed, c0, n, Math.max(0, suelo - ss)), pValor(cMed, c0, n, Math.min(0.99, suelo + ss)));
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
    var dentro = dentroDe(e);
    console.log(e.harris.padEnd(10) + (e.fila ? 'G_crowd(15″) ' + f2(e.g) + '   G_crowd(0,125 r_h) ' + f2(e.gNuc) : 'sin fila de Harris') +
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
// P(lo marca) de un cúmulo con desvío verdadero cV − cMod, dentro de una familia de nMed.
function potencia(cMod, cV, n, s, nMed, reps) {
  for (var r = 0, veces = 0; r < reps; r++) { var m = sorteo(cV, n, s); if (desvio(m.c, cMod, n, m.suelo, nMed).desvia) veces++; }
  return veces / reps;
}
function f3(x) { return x.toFixed(3).replace('.', ','); }
var nEl = elegidos().length;
console.log('Desvío del núcleo fuera de muestra (#722, ADR 0050). Celda que vota: núcleo r ≤ ' + S.NUCLEO + ' r_h, G ' +
            CELDA[0] + '-' + CELDA[1] + ', DR3, N_HST ≥ ' + S.N_MIN_CELDA + '.');
console.log('Desvío: d = medida − modelo > ' + UMBRAL + ' puntos y p < ' + ALFA + '/N_med, p exacto con H0 c_verdad = c_modelo + ' +
            f2(MARGEN) + '.\n');
console.log('Casos malos: la medida se sortea alrededor de c_verdad con la cadena de spike_684_k; ' + REPS + ' familias de N_med.');
console.log('   caso                  N_med  c_mod  c_verdad  N_HST  suelo   P(≥1 desvío) regla   P(≥1) solo «> 10 puntos»');
[['modelo correcto', nEl, 0.5, 0.5, 100, 0.09], ['modelo correcto', nEl, 0.3, 0.3, 100, 0.03], ['modelo correcto', nEl, 0.1, 0.1, 100, 0.09],
 ['modelo correcto', nEl, 0.02, 0.02, 100, 0.30], ['modelo correcto', 2, 0.5, 0.5, 100, 0.09],
 ['como NGC 6752 (+7,5)', nEl, 0.009, 0.084, 422, 0.03], ['como NGC 6752 (+7,5)', nEl, 0.009, 0.084, 100, 0.03],
 ['+5', nEl, 0.0, 0.05, 200, 0.05], ['en el borde (+10)', nEl, 0.0, 0.10, 100, 0.09], ['en el borde (+10)', nEl, 0.2, 0.30, 400, 0.06],
 ['en el borde (+10)', 2, 0.0, 0.10, 100, 0.30], ['en el borde (+10)', nEl, 0.0, 0.10, 1000, 0.30]].forEach(function (q) {
  console.log('   ' + q[0].padEnd(21) + String(q[1]).padStart(5) + '  ' + f2(q[2]).padStart(5) + '  ' + f3(q[3]).padStart(8) + String(q[4]).padStart(7) +
              '  ' + f2(q[5]) + '   ' + f3(familia(q[1], q[2], q[3], q[4], q[5])).padStart(17) + '   ' + f2(familia(q[1], q[2], q[3], q[4], q[5], true)).padStart(10));
});
console.log('   listón de la regla: ≤ ' + f2(ALFA) + ' en todas las filas');
console.log('\nPotencia: un cúmulo con modelo en 0 dentro de una familia de ' + nEl + ' (1000 sorteos por celda):');
var SUELOS = []; for (var sx = 3; sx <= 30; sx += 3) SUELOS.push(sx / 100);
console.log('   c_verdad  N_HST   ' + SUELOS.map(function (x) { return 's ' + f2(x); }).join('  '));
[[0.306, 130], [0.25, 100], [0.20, 100], [0.15, 100], [0.25, 400]].forEach(function (q) {
  console.log('   ' + f3(q[0]).padStart(8) + String(q[1]).padStart(7) + '   ' +
              SUELOS.map(function (x) { return f2(potencia(0, q[0], q[1], x, nEl, 1000)).padStart(6); }).join('  '));
});
console.log('   Un medible vota «no se desvía» solo con P(marca | c_modelo + ' + f2(POT_DELTA) + ') ≥ ' + f2(POT_MIN) + ' a su N y su suelo (' + POT_SORTEOS + ' sorteos).');

function controlVisto(id, dG) {
  K.celdas(id, 'dr3');                                   // llena el alineado de la caché
  var h = K.hstCache[id].hst;
  h.forEach(function (x) { x.g += dG; });
  try {
    var cel = K.celdas(id, 'dr3').filter(function (x) { return x.g[0] === CELDA[0]; })[0];
    var mod = K.modelo(cel, K.K_DR3), d = desvio(cel.obs, mod, cel.n, cel.suelo, nEl);
    console.log('   ' + id.padEnd(8) + (dG ? ' δG ' + (dG > 0 ? '+' : '') + f2(dG) : '         ') + '  N ' + String(cel.n).padStart(4) + '  medida ' + f1(100 * cel.obs).padStart(4) +
                '  modelo ' + f1(100 * mod).padStart(4) + '  d ' + f1(d.d).padStart(5) + '  p ' + d.p.toExponential(1) + '  -> ' + (d.desvia ? 'desvía' : 'no desvía'));
  } finally { h.forEach(function (x) { x.g -= dG; }); }
}
console.log('\nControl con lo ya visto (dr4_684, DR3, k = ' + K.K_DR3 + '), regla con N = ' + nEl + ', y la G de HST movida ±0,1 mag (revisión H4):');
['m13', 'ngc6752'].forEach(function (id) { [0, -0.1, 0.1].forEach(function (dG) { controlVisto(id, dG); }); });
if (arg('solo-malos')) { console.log('\n(--solo-malos: sin conos de los elegidos)'); return; }

// ── Medida ──
var CAMPOS = JSON.parse(fs.readFileSync(path.join(DIR, 'campos.json'), 'utf8'));
var filas = Object.keys(CAMPOS).map(function (id) {
  var e = CAMPOS[id];
  var fila = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === e.harris; })[0];
  var c = { harris: e.harris, ra: e.ra, dec: e.dec, rhAs: fila[5] * 60, hst: path.join(HST, id + '.zpt') };
  var campo = { c: c, cono: function (rel) { return path.join(DIR, id + '_' + rel + '.csv'); } };
  var out = { id: id, harris: e.harris, rh: c.rhAs, gReg: gCrowd(fila), dm: C.poblacion(C.fichaDeFila(fila)).dm };
  // Medible depende solo de HST y DR3 (revisión H3): sin DR4 se mide igual y DR4 no se imprime.
  var falta = [c.hst, campo.cono('dr3')].filter(function (f) { return !fs.existsSync(f); });
  if (falta.length) { out.motivo = 'sin fichero: ' + falta.map(function (f) { return path.basename(f); }).join(', '); return out; }
  try { out.dr3 = K.celdas(id, 'dr3', campo); } catch (err) { out.motivo = 'alineado o lectura: ' + err.message; return out; }
  out.nControl = K.hstCache[id].nControl;
  out.dr4 = [];
  if (fs.existsSync(campo.cono('dr4'))) {
    try { out.dr4 = K.celdas(id, 'dr4', campo); } catch (err) { out.avisoDr4 = err.message; }   // DR4 no vota
  }
  if (out.nControl < CONTROL_MIN) { out.motivo = 'G de HST con ' + out.nControl + ' parejas de control (< ' + CONTROL_MIN + ')'; return out; }
  out.cel = out.dr3.filter(function (x) { return x.g[0] === CELDA[0]; })[0];
  if (!out.cel) out.motivo = 'N_HST < ' + S.N_MIN_CELDA + ' en el núcleo G ' + CELDA.join('-');
  return out;
});
var med = filas.filter(function (f) { return !f.motivo; });
console.log('\nMedida: ' + filas.length + ' elegidos, ' + med.length + ' medibles (p < ' + (ALFA / Math.max(1, med.length)).toExponential(1) + ').');
filas.filter(function (f) { return f.avisoDr4; }).forEach(function (f) { console.log('   ' + f.harris.padEnd(9) + ' DR4 sin leer (no vota): ' + f.avisoDr4); });
filas.filter(function (f) { return f.motivo; }).forEach(function (f) {
  console.log('   ' + f.harris.padEnd(9) + ' G_crowd(15″) ' + f2(f.gReg) + '  no medible: ' + f.motivo);
});
console.log('\n   cúmulo     r_h″  control  celda   N_HST  rel  bruta  suelo  medida  modelo     d        p');
var desvian = [], noConPot = [], sinPot = [], negativos = [];
med.forEach(function (f) {
  ['dr3', 'dr4'].forEach(function (rel) {
    f[rel].forEach(function (cel) {
      if (cel.g[0] > 17) return;
      var mod = K.modelo(cel, K.K_DR3), d = desvio(cel.obs, mod, cel.n, cel.suelo, med.length);
      var vota = rel === 'dr3' && cel.g[0] === CELDA[0], txt = '';
      if (vota) {
        var pot = potencia(mod, Math.min(1, mod + POT_DELTA), cel.n, cel.suelo, med.length, POT_SORTEOS);
        if (d.desvia) { desvian.push(f.harris); txt = '   VOTA: desvía'; }
        else if (pot >= POT_MIN) { noConPot.push(f.harris + ' (M_G de la celda ≈ ' + f1(16.5 - f.dm) + ')'); txt = '   VOTA: no desvía (potencia ' + f2(pot) + ')'; }
        else { sinPot.push(f.harris); txt = '   sin potencia (' + f2(pot) + '): no vota «no»'; }
        if (d.d < -UMBRAL) negativos.push(f.harris);
      }
      console.log('   ' + f.harris.padEnd(9) + String(Math.round(f.rh)).padStart(5) + String(f.nControl).padStart(8) + '  ' + cel.g.join('-') +
                  String(cel.n).padStart(8) + '  ' + rel + '  ' + f2(cel.bruta) + '   ' + f2(cel.suelo) + '   ' + f1(100 * cel.obs).padStart(5) +
                  '  ' + f1(100 * mod).padStart(6) + ' ' + f1(d.d).padStart(6) + '  ' + d.p.toExponential(1).padStart(7) + txt);
    });
  });
});
if (K.M.modo) criterios0054();
console.log('');
if (negativos.length) console.log('Modelo más de 10 puntos POR ENCIMA de la medida (no es el desvío de M13, no vota): ' + negativos.join(', '));
if (med.length < MEDIBLES_MIN) console.log('VEREDICTO: no se decide (' + med.length + ' medibles, hacen falta ' + MEDIBLES_MIN + ').');
else if (desvian.length) console.log('VEREDICTO: se desvían como M13: ' + desvian.join(', ') + '. Se levanta la congelación del ADR 0039 (punto 2) para DR4; ' +
                                     'conjunto fuera de muestra de #721, con ' + (noConPot.concat(sinPot).join(', ') || 'ninguno') + ' como controles negativos.');
else if (noConPot.length >= MEDIBLES_MIN) console.log('VEREDICTO: ninguno se desvía en ' + (POT_DELTA * 100) + ' puntos o más; entre ' + UMBRAL + ' y ' + (POT_DELTA * 100) +
                                                     ' sin potencia. Con potencia: ' + noConPot.join(', ') + '. El 1,218 de M13 queda como límite declarado (ADR 0048 y 0049); #721 se cierra con este motivo, con ese alcance.');
else console.log('VEREDICTO: no se decide: ninguno se desvía, pero solo ' + noConPot.length + ' medible(s) con potencia (hacen falta ' + MEDIBLES_MIN + ').');

/* ADR 0054 (#735), con --modo: criterio 2 (M3 DR3), 3 (G 16-17 DR3 de los medibles menos M3, excepción N1 en
   NGC 6397), signos del 8 (M3 y NGC 6397) e informe M3 DR4. d = medida − modelo, puntos. */
function criterios0054() {
  console.log('\nADR 0054 · modo ' + K.M.modo + ' · pares con tabla: ' + K.M.pares());
  console.log('   cúmulo     celda  rel  medida  c_main  c_nueva  d_main  d_nueva');
  var malos3 = [], n3 = 0, malos2 = [];
  med.forEach(function (f) {
    ['dr3', 'dr4'].forEach(function (rel) {
      f[rel].forEach(function (cel) {
        if (cel.g[0] > 17) return;
        var ob = 100 * cel.obs, mm = 100 * K.modelo(cel, K.K_DR3), mn = 100 * K.modelo(cel, K.K_DR3, true);
        var dm = ob - mm, dn = ob - mn, txt = '';
        if (rel === 'dr3' && f.harris === 'NGC 5272') {
          var p2 = Math.abs(dn) < 10; if (!p2) malos2.push(cel.g.join('-'));
          txt = '   criterio 2: ' + (p2 ? 'pasa' : 'SUSPENDE');
          if (cel.g[0] === 16) txt += '; criterio 8: ' + (mn - mm > 0.1 ? 'pasa' : 'SUSPENDE') + ' (Δc ' + f1(mn - mm) + ')';
        } else if (rel === 'dr3' && cel.g[0] === 16) {
          n3++;
          var falla = f.harris === 'NGC 6397' ? Math.abs(dn) >= 10 && Math.abs(dn) > Math.abs(dm) : Math.abs(dn) >= 10;
          if (falla) malos3.push(f.harris);
          txt = '   criterio 3: ' + (falla ? 'SUSPENDE' : 'pasa') + (f.harris === 'NGC 6397' ? ' (excepción N1)' : '');
          if (f.harris === 'NGC 6397') txt += '; criterio 8: ' + (mn - mm > 0.1 ? 'pasa' : 'SUSPENDE') + ' (Δc ' + f1(mn - mm) + ')';
        } else if (rel === 'dr4' && f.harris === 'NGC 5272' && cel.g[0] === 16) txt = '   informe M3 DR4 (sin veredicto)';
        console.log('   ' + f.harris.padEnd(9) + '  ' + cel.g.join('-') + '  ' + rel + '  ' + f1(ob).padStart(6) + '  ' + f1(mm).padStart(6) +
                    '  ' + f1(mn).padStart(7) + '  ' + f1(dm).padStart(6) + '  ' + f1(dn).padStart(7) + txt);
      });
    });
  });
  console.log('CRITERIO 2 (M3 DR3, G 16-17 y 17-18, |d| < 10): ' + (malos2.length ? 'SUSPENDE en ' + malos2.join(', ') : 'pasa'));
  console.log('CRITERIO 3 (' + n3 + ' celdas G 16-17 DR3, ninguna |d| ≥ 10): ' + (malos3.length ? 'SUSPENDE en ' + malos3.join(', ') : 'pasa'));
}
