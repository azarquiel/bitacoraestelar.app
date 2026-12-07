#!/usr/bin/env node
/* #684 · k de la completitud de Gaia con DR4 (prerregistro: ADR 0048).

   La completitud de producción (pob.completitud, bitacora-cumulos.js) se compara
   con la medida contra HST/ACS en el núcleo (r ≤ 0,25 r_h) de M13 y NGC 6752,
   por celda de G de HST, la misma métrica del ADR 0044 (pareja a ≤ 0,4″ con
   |ΔG| ≤ 0,75), pero contando solo las filas de Gaia que cuenta `c`: astrometría
   5/6p y BP−RP (Tabla A.1 de Fabricius, #619, #621).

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
var DCHI2 = 4;                    // 2σ con un parámetro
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
    var k = en.filter(function (s) { return S.pareja(idx, s, S.R_M); }).length;
    return { id: id, g: b, n: en.length, obs: en.length ? k / en.length : NaN, pob: pob,
             hst: en.map(function (s) { return { v: vDeG(s.g, pob.dm), r: s.r }; }) };
  }).filter(function (x) { return x.n >= S.N_MIN_CELDA; });
}
function modelo(cel, k) {
  var guardado = C.config.gaiaCrowdingK;
  C.config.gaiaCrowdingK = k;
  try {
    return cel.hst.reduce(function (a, s) { return a + cel.pob.completitud(s.v, s.r); }, 0) / cel.hst.length;
  } finally { C.config.gaiaCrowdingK = guardado; }
}
function chi2(cs, k) {
  return cs.reduce(function (a, cel) {
    var var_ = (cel.obs * (1 - cel.obs) + 1 / cel.n) / cel.n;
    var d = modelo(cel, k) - cel.obs;
    return a + d * d / var_;
  }, 0);
}
function ajuste(cs) {
  var t = K_REJILLA.map(function (k) { return { k: k, x: chi2(cs, k) }; });
  var best = t.reduce(function (a, b) { return b.x < a.x ? b : a; });
  var dentro = t.filter(function (p) { return p.x - best.x <= DCHI2; });
  return { k: best.k, chi2: best.x, lo: dentro[0].k, hi: dentro[dentro.length - 1].k, tabla: t,
           en: function (k) { return t[k - 1].x; } };
}
function f3(x) { return x.toFixed(3).replace('.', ','); }

var datos = {};
['dr3', 'dr4'].forEach(function (rel) {
  datos[rel] = celdas('m13', rel).concat(celdas('ngc6752', rel));
});
var aj = { dr3: ajuste(datos.dr3), dr4: ajuste(datos.dr4) };

console.log('k de la completitud de Gaia con DR4 (#684, ADR 0048). Núcleo r ≤ ' + S.NUCLEO + ' r_h, celdas con N_HST ≥ ' + S.N_MIN_CELDA + '.');
console.log('Filas de Gaia que cuentan: 5/6p y BP−RP. Pareja a ≤ ' + S.R_M + '″ con |ΔG| ≤ 0,75. k en ' + K_REJILLA[0] + '-' + K_REJILLA[K_REJILLA.length - 1] + ' de 1 en 1.\n');
['dr3', 'dr4'].forEach(function (rel) {
  var a = aj[rel];
  console.log('── ' + rel.toUpperCase() + ': k = ' + a.k + '  (Δχ² ≤ ' + DCHI2 + ': ' + a.lo + '-' + a.hi + ')  χ²_min = ' + a.chi2.toFixed(1) +
              ' con ' + (datos[rel].length - 1) + ' g.l.  χ²(75) = ' + a.en(75).toFixed(1));
  console.log('   campo     G      N_HST   medida   modelo k=75   modelo k=' + a.k);
  datos[rel].forEach(function (cel) {
    console.log('   ' + cel.id.padEnd(8) + ' ' + cel.g[0] + '-' + cel.g[1] + '  ' + String(cel.n).padStart(6) + '   ' + f3(cel.obs) +
                '        ' + f3(modelo(cel, 75)) + '         ' + f3(modelo(cel, a.k)));
  });
});

// ── Regla del ADR 0048 ──
var k3 = aj.dr3.k, k4 = aj.dr4.k;
var control = aj.dr3.lo <= K_DR3 && K_DR3 <= aj.dr3.hi;
var rechazaK3 = aj.dr4.en(k3) - aj.dr4.chi2 > DCHI2;
var signo = k4 < k3;
console.log('\nControl DR3 (75 dentro del intervalo de DR3): ' + (control ? 'pasa' : 'no pasa'));
console.log('DR4 rechaza k_DR3 = ' + k3 + ': Δχ² = ' + (aj.dr4.en(k3) - aj.dr4.chi2).toFixed(1) + ' → ' + (rechazaK3 ? 'sí' : 'no'));
console.log('Signo predicho (k_DR4 < k_DR3): ' + (signo ? 'sí' : 'no'));
var kNuevo = !(rechazaK3 && signo) ? K_DR3 : control ? k4 : Math.round(K_DR3 * k4 / k3);
console.log('VEREDICTO: k para DR4 = ' + kNuevo + (kNuevo === K_DR3 ? ' (se queda el de DR3)' : control ? ' (k_DR4 directo)' : ' (75 · k_DR4 / k_DR3)'));

// Caso malo B1: DR4 = DR3. La regla no puede mover k.
var b1 = aj.dr3.en(k3) - aj.dr3.chi2 > DCHI2;
console.log('Caso malo B1 (DR4 = DR3): rechaza k_DR3 → ' + (b1 ? 'sí: la regla no vale' : 'no (k no se mueve)'));
if (b1) throw new Error('el caso malo B1 mueve k');
