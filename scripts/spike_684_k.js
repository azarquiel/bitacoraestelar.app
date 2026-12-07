#!/usr/bin/env node
/* #684 · k de la completitud de Gaia con DR4 (prerregistro: ADR 0048).

   La completitud de producción (pob.completitud, bitacora-cumulos.js) se compara
   con la medida contra HST/ACS en el núcleo (r ≤ 0,25 r_h) de M13 y NGC 6752,
   por celda de G de HST, la misma métrica del ADR 0044 (pareja a ≤ 0,4″ con
   |ΔG| ≤ 0,75), pero contando solo las filas de Gaia que cuenta `c`: astrometría
   5/6p y BP−RP (Tabla A.1 de Fabricius, #619, #621).

   Una mezcla cuenta como una sola fuente (ticket #684): la HST está en Gaia si
   hay una fuente que cuenta a ≤ 0,4″ y no más de 0,75 mag MÁS DÉBIL que ella;
   más brillante, sin límite (la fuente lleva su flujo dentro).

   El modelo se evalúa estrella a estrella de HST: c(V, r) con su radio y la V
   que da su G con el color sintético del tramo de la LF (el de `completitud`).

   node scripts/spike_684_k.js > simulador_ocular/docs/validacion/dr4_684/k.txt

   Conos: simulador_ocular/docs/validacion/dr4_684/<campo>_<release>.csv
   (scripts/spike_684_descargar.py). HST fuera del repo, como en spike_680_dr4.js. */
'use strict';
var fs = require('fs'), path = require('path');
var S = require('./spike_680_dr4.js');           // alineado HST → Gaia y pareja, sin tocar
var F = require('./flujo_hst.js');
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos;

// ── Listones del ADR 0048 (prerregistro): no se tocan después del commit ──
var K_REJILLA = []; for (var kk = 1; kk <= 400; kk++) K_REJILLA.push(kk);
var DCHI2 = 4;                    // 2σ con un parámetro, escalado por max(1, χ²_min/g.l.)
var CELDAS_MIN = 2;               // celdas con N ≥ 100 por campo; si no, k no se mueve
var REPLICAS = 20, MOVIMIENTOS_MAX = 2;   // caso malo B2: ruido de Poisson sobre DR3
var K_DR3 = C.config.gaiaCrowdingK; // 75, #595

var DIR684 = path.join(__dirname, '../simulador_ocular/docs/validacion/dr4_684');
function leerCono(c, fichero) {   // solo las filas que cuenta `c`: 5/6p y BP−RP
  return fs.readFileSync(fichero, 'utf8').trim().split('\n').slice(1).map(function (l) {
    var v = l.split(','), p = S.plano(c, +v[0], +v[1]);
    p.g = +v[2]; p.r = Math.hypot(p.x, p.y); p.cuenta = v[4] === '1' && v[3] !== '';
    return p;
  }).filter(function (p) { return p.cuenta; });
}
function bprp(Mv) { return Mv < 0 ? C.config.bprpGigante : Mv < 3.5 ? C.config.bprpSubgigante : C.config.bprpSecuencia; }
function vDeG(g, dm) {            // V con G = V + (G − V)(color del tramo): punto fijo, 4 pasadas
  var v = g + 0.3;
  for (var i = 0; i < 4; i++) v = g - R.gMenosV(bprp(v - dm));
  return v;
}

function enGaia(idx, s) {
  return F.vecinas(s, idx, S.R_M).some(function (p) {
    return Math.hypot(p.x - s.x, p.y - s.y) <= S.R_M && p.g - s.g <= 0.75;
  });
}
// Celdas medidas y, para cada una, las HST (V, r) con las que se evalúa el modelo.
function celdas(id, release) {
  var c = S.CAMPOS[id], h = S.prepararHst(c, S.leerGaia(c, path.join(S.DIR, id + '_dr3.csv')));
  var cat = leerCono(c, path.join(DIR684, id + '_' + release + '.csv'));
  var idx = F.indice(cat, S.R_M);
  var fila = global.window.BITACORA_GLOBULARES.filter(function (x) { return x[0] === c.harris; })[0];
  var pob = C.poblacion(C.fichaDeFila(fila));
  var nuc = h.hst.filter(function (s) { return s.r <= S.NUCLEO * c.rhAs; });
  return S.CELDAS_G.map(function (b) {
    var en = nuc.filter(function (s) { return s.g >= b[0] && s.g < b[1]; });
    var k = en.filter(function (s) { return enGaia(idx, s); }).length;
    return { id: id, g: b, n: en.length, obs: en.length ? k / en.length : NaN, pob: pob,
             hst: en.map(function (s) { return { v: vDeG(s.g, pob.dm), r: s.r }; }) };
  }).filter(function (x) { return x.n >= S.N_MIN_CELDA; });
}
function modelo(cel, k) {
  cel.cache = cel.cache || {};
  if (cel.cache[k] != null) return cel.cache[k];
  var guardado = C.config.gaiaCrowdingK;
  C.config.gaiaCrowdingK = k;
  try {
    return (cel.cache[k] = cel.hst.reduce(function (a, s) { return a + cel.pob.completitud(s.v, s.r); }, 0) / cel.hst.length);
  } finally { C.config.gaiaCrowdingK = guardado; }
}
function chi2(cs, k, obs) {
  return cs.reduce(function (a, cel, i) {
    var o = obs ? obs[i] : cel.obs;
    var var_ = (o * (1 - o) + 1 / cel.n) / cel.n;
    var d = modelo(cel, k) - o;
    return a + d * d / var_;
  }, 0);
}
function ajuste(cs, obs) {
  var t = K_REJILLA.map(function (k) { return { k: k, x: chi2(cs, k, obs) }; });
  var best = t.reduce(function (a, b) { return b.x < a.x ? b : a; });
  var escala = Math.max(1, best.x / Math.max(1, cs.length - 1));   // ajuste malo: intervalo más ancho
  var umbral = DCHI2 * escala;
  var dentro = t.filter(function (p) { return p.x - best.x <= umbral; });
  return { k: best.k, chi2: best.x, lo: dentro[0].k, hi: dentro[dentro.length - 1].k, tabla: t, umbral: umbral,
           en: function (k) { return t[k - 1].x; } };
}
function votan(cs) {              // cada campo aporta al menos CELDAS_MIN celdas
  return ['m13', 'ngc6752'].every(function (id) { return cs.filter(function (c) { return c.id === id; }).length >= CELDAS_MIN; });
}
// La regla entera: ¿mueve k desde k3 con estos datos?
function mueve(cs, k3, obs) {
  var a = ajuste(cs, obs);
  return { a: a, rechaza: a.en(k3) - a.chi2 > a.umbral, signo: a.k < k3 };
}
var semilla = 684;
function azar() { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; }
function binomial(n, p) { for (var i = 0, k = 0; i < n; i++) if (azar() < p) k++; return k; }
function f3(x) { return x.toFixed(3).replace('.', ','); }

var SOLO_MALOS = process.argv.indexOf('--solo-malos') > 0;   // solo DR3: los casos malos, antes de ver DR4
var RELEASES = SOLO_MALOS ? ['dr3'] : ['dr3', 'dr4'];
var datos = {}, aj = {};
RELEASES.forEach(function (rel) {
  datos[rel] = celdas('m13', rel).concat(celdas('ngc6752', rel));
  aj[rel] = ajuste(datos[rel]);
});

console.log('k de la completitud de Gaia (#684, ADR 0048). Núcleo r ≤ ' + S.NUCLEO + ' r_h, celdas con N_HST ≥ ' + S.N_MIN_CELDA + '.');
console.log('Filas de Gaia que cuentan: 5/6p y BP−RP. En Gaia: fuente a ≤ ' + S.R_M + '″ no más de 0,75 mag más débil (mezcla = una fuente). k en ' +
            K_REJILLA[0] + '-' + K_REJILLA[K_REJILLA.length - 1] + ' de 1 en 1.\n');
RELEASES.forEach(function (rel) {
  var a = aj[rel];
  console.log('── ' + rel.toUpperCase() + ': k = ' + a.k + '  (Δχ² ≤ ' + a.umbral.toFixed(1) + ': ' + a.lo + '-' + a.hi + ')  χ²_min = ' + a.chi2.toFixed(1) +
              ' con ' + (datos[rel].length - 1) + ' g.l.  χ²(75) = ' + a.en(75).toFixed(1));
  console.log('   campo     G      N_HST   medida   modelo k=75   modelo k=' + a.k);
  datos[rel].forEach(function (cel) {
    console.log('   ' + cel.id.padEnd(8) + ' ' + cel.g[0] + '-' + cel.g[1] + '  ' + String(cel.n).padStart(6) + '   ' + f3(cel.obs) +
                '        ' + f3(modelo(cel, 75)) + '         ' + f3(modelo(cel, a.k)));
  });
});
var k3 = aj.dr3.k;
var control = aj.dr3.lo <= K_DR3 && K_DR3 <= aj.dr3.hi;
console.log('\nControl DR3 (75 dentro del intervalo de DR3): ' + (control ? 'pasa' : 'no pasa'));

// Caso malo B1: DR4 = DR3. La regla no puede mover k.
var b1 = mueve(datos.dr3, k3);
console.log('Caso malo B1 (DR4 = DR3): mueve k → ' + (b1.rechaza && b1.signo ? 'sí: la regla no vale' : 'no'));
if (b1.rechaza && b1.signo) throw new Error('el caso malo B1 mueve k');
/* Caso malo B2: DR4 = DR3 más ruido de Poisson (cada celda, k ~ Binomial(N, c_DR3)).
   La regla no puede mover k por ruido: como mucho MOVIMIENTOS_MAX de REPLICAS. */
var movidas = 0;
for (var rep = 0; rep < REPLICAS; rep++) {
  var obs = datos.dr3.map(function (c) { return binomial(c.n, c.obs) / c.n; });
  var mr = mueve(datos.dr3, k3, obs);
  if (mr.rechaza && mr.signo) movidas++;
}
console.log('Caso malo B2 (DR3 con ruido de Poisson, ' + REPLICAS + ' réplicas): mueve k en ' + movidas + ' (listón ≤ ' + MOVIMIENTOS_MAX + ')');
if (movidas > MOVIMIENTOS_MAX) throw new Error('el caso malo B2 mueve k por ruido');
if (SOLO_MALOS) { console.log('\n(--solo-malos: sin DR4)'); return; }

// ── Regla del ADR 0048 ──
var k4 = aj.dr4.k;
var m4 = mueve(datos.dr4, k3);
var rechazaK3 = m4.rechaza, signo = m4.signo, votanTodos = votan(datos.dr3) && votan(datos.dr4);
console.log('\nCeldas por campo ≥ ' + CELDAS_MIN + ' en las dos releases: ' + (votanTodos ? 'sí' : 'no (k no se mueve)'));
console.log('DR4 rechaza k_DR3 = ' + k3 + ': Δχ² = ' + (aj.dr4.en(k3) - aj.dr4.chi2).toFixed(1) + ' contra ' + m4.a.umbral.toFixed(1) + ' → ' + (rechazaK3 ? 'sí' : 'no'));
console.log('Signo predicho (k_DR4 < k_DR3): ' + (signo ? 'sí' : 'no'));
var kNuevo = !(votanTodos && rechazaK3 && signo) ? K_DR3 : control ? k4 : Math.round(K_DR3 * k4 / k3);
console.log('VEREDICTO: k para DR4 = ' + kNuevo + (kNuevo === K_DR3 ? ' (se queda el de DR3)' : control ? ' (k_DR4 directo)' : ' (75 · k_DR4 / k_DR3)'));
