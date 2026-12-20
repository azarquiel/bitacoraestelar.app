#!/usr/bin/env node
/* #684 · k de la completitud de Gaia con DR4 (prerregistro: ADR 0048).

   Medida: completitud contra HST/ACS en el núcleo (r ≤ 0,25 r_h) de M13 y
   NGC 6752, por celda de G de HST (las del ADR 0044), contando solo las filas de
   Gaia que cuenta `c`: astrometría 5/6p y BP−RP (Tabla A.1 de Fabricius, #619).

   Una mezcla cuenta como una sola fuente (ticket #684): la HST está en Gaia si
   hay una fuente que cuenta a ≤ 0,4″ y no más de 0,75 mag MÁS DÉBIL que ella;
   más brillante, sin límite. Esa pareja de una cola acierta también por
   casualidad: el suelo f se mide con las HST desplazadas 3″ en cuatro
   direcciones, y c = (c_bruta − f) / (1 − f).

   Lo que se transfiere es el CAMBIO de DR3 a DR4 en logit, sobre el modelo de
   producción anclado en k = 75 (#595):
     logit(objetivo_i) = logit(c_modelo,i(75)) + logit(c_DR4,i) − logit(c_DR3,i)
   (el modelo es una sigmoide; en logit el cambio no depende del nivel). Solo
   celdas informativas: bruta > suelo + 2σ en las dos releases. Con DR4 = DR3 el
   objetivo es el modelo en 75 y k no se mueve por construcción.

   node scripts/spike_684_k.js --solo-malos > simulador_ocular/docs/validacion/dr4_684/k_malos.txt   (solo DR3)
   node scripts/spike_684_k.js > simulador_ocular/docs/validacion/dr4_684/k.txt

   Conos: simulador_ocular/docs/validacion/dr4_684/<campo>_<release>.csv
   (scripts/spike_684_descargar.py). HST fuera del repo, como en spike_680_dr4.js. */
'use strict';
var fs = require('fs'), path = require('path');
var S = require('./spike_680_dr4.js');           // alineado HST → Gaia, sin tocar
var F = require('./flujo_hst.js');
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos;
var M = require('./m10_modo.js');                // ADR 0054: tabla de M10 bajo --modo

// ── Listones del ADR 0048 (prerregistro): no se tocan después del commit ──
var K_REJILLA = []; for (var kk = 1; kk <= 400; kk++) K_REJILLA.push(kk);
var DCHI2 = 4;                    // 2σ con un parámetro, escalado por max(1, χ²_min/g.l.)
var DESPLAZA = 3;                 // ″ de las HST desplazadas para medir el suelo casual
var REPLICAS = 20;
var MOVIDAS_MAX_B2 = 2;           // B2 (ruido): mueve k en ≤ 2 de 20
var MOVIDAS_MIN_P = 18;           // P y P2: mueven k en ≥ 18 de 20
var SUBIDA_P2 = 0.20;             // P2: +0,20 de completitud medida en cada celda informativa
var INFORMATIVAS_MIN = 1;         // celdas informativas por campo; si no, k no se mueve
var K_INYECTADO = 30;             // el k de antes de #595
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
function enGaia(idx, s, dx, dy) {
  var q = { x: s.x + dx, y: s.y + dy };
  return F.vecinas(q, idx, S.R_M).some(function (p) {
    return Math.hypot(p.x - q.x, p.y - q.y) <= S.R_M && p.g - s.g <= 0.75;
  });
}
var DESPLAZAMIENTOS = [[DESPLAZA, 0], [-DESPLAZA, 0], [0, DESPLAZA], [0, -DESPLAZA]];

var hstCache = {};
/* `campo` (opcional, #722): { c, cono(release) } para un cúmulo que no está en
   dr4_680/campos.json; alinea HST con su propio cono DR3. */
function celdas(id, release, campo) {
  var c = campo ? campo.c : S.CAMPOS[id];
  var dr3 = campo ? campo.cono('dr3') : path.join(S.DIR, id + '_dr3.csv');
  var h = hstCache[id] || (hstCache[id] = S.prepararHst(c, S.leerGaia(c, dr3)));
  var idx = F.indice(leerCono(c, campo ? campo.cono(release) : path.join(DIR684, id + '_' + release + '.csv')), S.R_M);
  var fila = global.window.BITACORA_GLOBULARES.filter(function (x) { return x[0] === c.harris; })[0];
  var pob = C.poblacion(C.fichaDeFila(fila));
  var nuc = h.hst.filter(function (s) { return s.r <= S.NUCLEO * c.rhAs; });
  return S.CELDAS_G.map(function (b) {
    var en = nuc.filter(function (s) { return s.g >= b[0] && s.g < b[1]; });
    var bruta = en.filter(function (s) { return enGaia(idx, s, 0, 0); }).length / en.length;
    var suelo = DESPLAZAMIENTOS.reduce(function (a, d) {
      return a + en.filter(function (s) { return enGaia(idx, s, d[0], d[1]); }).length / en.length;
    }, 0) / DESPLAZAMIENTOS.length;
    var sb = Math.sqrt(suelo * (1 - suelo) / (DESPLAZAMIENTOS.length * en.length) + bruta * (1 - bruta) / en.length);
    return { id: id, release: release, g: b, n: en.length, bruta: bruta, suelo: suelo, obs: corrige(bruta, suelo), pob: pob, sb: sb,
             informa: bruta > suelo + 2 * sb,
             hst: en.map(function (s) { return { v: vDeG(s.g, pob.dm), r: s.r }; }) };
  }).filter(function (x) { return x.n >= S.N_MIN_CELDA; });
}
function corrige(bruta, suelo) { return Math.max(0, (bruta - suelo) / (1 - suelo)); }
// c del modelo en la celda con la release de la celda; conM10 (ADR 0054) usa la tabla del modo, si no la c de main con k.
function modelo(cel, k, conM10) {
  cel.cache = cel.cache || {};
  var clave = k + (conM10 ? '|' + M.modo : '');
  if (cel.cache[clave] != null) return cel.cache[clave];
  var g3 = C.config.gaiaCrowdingK, g4 = C.config.gaiaCrowdingKDr4;
  C.config.gaiaCrowdingK = C.config.gaiaCrowdingKDr4 = k;
  try {
    return (cel.cache[clave] = M.conTabla(!!conM10, function () {
      return cel.hst.reduce(function (a, s) { return a + cel.pob.completitud(s.v, s.r, undefined, cel.release); }, 0) / cel.hst.length;
    }));
  } finally { C.config.gaiaCrowdingK = g3; C.config.gaiaCrowdingKDr4 = g4; }
}
function varianza(o, n) { return (o * (1 - o) + 1 / n) / n; }
function logit(c) { c = Math.min(1 - 1e-6, Math.max(1e-6, c)); return Math.log(c / (1 - c)); }
function expit(x) { return 1 / (1 + Math.exp(-x)); }

/* La regla con c3 y c4 (completitudes corregidas por celda; mismas celdas de HST
   en las dos releases): ajusta k al objetivo y dice si lo mueve. */
function regla(csTodas, c3t, c4t, informa) {
  // Solo las celdas informativas en las dos releases (`informa[i]`).
  var sel = csTodas.map(function (_, i) { return i; }).filter(function (i) { return informa[i]; });
  var cs = sel.map(function (i) { return csTodas[i]; });
  var c3 = sel.map(function (i) { return c3t[i]; }), c4 = sel.map(function (i) { return c4t[i]; });
  var porCampo = ['m13', 'ngc6752'].every(function (id) {
    return cs.filter(function (c) { return c.id === id; }).length >= INFORMATIVAS_MIN;
  });
  if (!porCampo || !cs.length) return { k: K_DR3, mueve: false, sinCeldas: true, n: cs.length, obj: [], sel: sel };
  var obj = cs.map(function (cel, i) { return expit(logit(modelo(cel, K_DR3)) + logit(c4[i]) - logit(c3[i])); });
  // σ del objetivo: la de c4 − c3 llevada a la escala del objetivo con la derivada del logit.
  var vr = cs.map(function (cel, i) {
    var o = obj[i], d3 = o * (1 - o) / Math.max(1e-6, c3[i] * (1 - c3[i])), d4 = o * (1 - o) / Math.max(1e-6, c4[i] * (1 - c4[i]));
    return d3 * d3 * varianza(c3[i], cel.n) + d4 * d4 * varianza(c4[i], cel.n);
  });
  var t = K_REJILLA.map(function (k) {
    return cs.reduce(function (a, cel, i) { var d = modelo(cel, k) - obj[i]; return a + d * d / vr[i]; }, 0);
  });
  var best = 0;
  t.forEach(function (x, i) { if (x < t[best]) best = i; });
  var umbral = DCHI2 * Math.max(1, t[best] / Math.max(1, cs.length - 1));
  var dentro = K_REJILLA.filter(function (k, i) { return t[i] - t[best] <= umbral; });
  var k = K_REJILLA[best];
  var rechaza = t[K_DR3 - 1] - t[best] > umbral;
  var borde = k === K_REJILLA[0] || k === K_REJILLA[K_REJILLA.length - 1];
  return { k: k, chi2: t[best], umbral: umbral, lo: dentro[0], hi: dentro[dentro.length - 1], obj: obj, sel: sel, n: cs.length,
           dchi75: t[K_DR3 - 1] - t[best], rechaza: rechaza, signo: k < K_DR3, borde: borde,
           mueve: rechaza && k < K_DR3 && !borde };
}

var semilla = 684;
function azar() { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; }
function binomial(n, p) { for (var i = 0, k = 0; i < n; i++) if (azar() < p) k++; return k; }
function f3(x) { return x.toFixed(3).replace('.', ','); }

// #716 y #722: las mismas celdas, el modelo y el alineado en caché, sin correr la regla.
module.exports = { celdas: celdas, corrige: corrige, modelo: modelo, K_DR3: K_DR3, hstCache: hstCache, M: M };
if (require.main !== module) return;
/* ADR 0054, criterio 5 y la celda M13 HST DR4 del 8: M13 G 16-17 DR4, c_modelo con la tabla en [63,9; 83,9]. */
function criterio5(cs4) {
  console.log('\nADR 0054 · modo ' + M.modo + ' · pares con tabla: ' + M.pares());
  cs4.filter(function (x) { return x.id === 'm13' && x.g[0] === 16; }).forEach(function (x) {
    var n = 100 * modelo(x, K_DR3, true), m = 100 * modelo(x, K_DR3);
    console.log('  criterio 5 · M13 HST G16-17 DR4: medida ' + (100 * x.obs).toFixed(1) + ', c_modelo ' + n.toFixed(1)
      + ' (en [63,9; 83,9]): ' + (n >= 63.9 && n <= 83.9 ? 'pasa' : 'SUSPENDE'));
    console.log('  criterio 8 · M13 HST G16-17 DR4: c_main ' + m.toFixed(1) + ' → c_nueva ' + n.toFixed(1) + ' (Δc ' + (n - m).toFixed(1)
      + ', predicho sube): ' + (n - m > 0.1 ? 'pasa' : 'SUSPENDE'));
  });
  if (M.tabla['NGC 6205'] && M.tabla['NGC 6205'].dr4) console.log('  M10 DR4 de M13 por anillo: ' + M.tabla['NGC 6205'].dr4.m10.join(' ')
    + '  (centros ' + M.tabla['NGC 6205'].dr4.centros.join(' ') + ' r_h)');
}
var SOLO_MALOS = process.argv.indexOf('--solo-malos') > 0;   // solo DR3: los casos malos, antes de ver DR4
var cs = celdas('m13', 'dr3').concat(celdas('ngc6752', 'dr3'));
var c3 = cs.map(function (c) { return c.obs; });
var inf3 = cs.map(function (c) { return c.informa; });

console.log('k de la completitud de Gaia (#684, ADR 0048). Núcleo r ≤ ' + S.NUCLEO + ' r_h, celdas con N_HST ≥ ' + S.N_MIN_CELDA + '.');
console.log('Cuentan las filas 5/6p con BP−RP. En Gaia: fuente a ≤ ' + S.R_M + '″ no más de 0,75 mag más débil.');
console.log('Suelo casual: HST desplazadas ' + DESPLAZA + '″ en 4 direcciones; c = (bruta − suelo)/(1 − suelo). k en 1-400.\n');
function tabla(rel, cel) {
  console.log('   ' + cel.id.padEnd(8) + ' ' + cel.g[0] + '-' + cel.g[1] + '  ' + String(cel.n).padStart(6) + '   ' + rel +
              '  bruta ' + f3(cel.bruta) + '  suelo ' + f3(cel.suelo) + '  c ' + f3(cel.obs) + '   modelo k=75 ' + f3(modelo(cel, K_DR3)) +
              (M.modo ? '   M10 ' + M.modo + ' ' + f3(modelo(cel, K_DR3, true)) : '') + (cel.informa ? '   informa' : ''));
}
cs.forEach(function (cel) { tabla('DR3', cel); });

/* Ruido de Poisson sobre una completitud corregida: se sortea la bruta y se
   corrige con el mismo suelo. */
function ruido(cel, c) {
  var nS = DESPLAZAMIENTOS.length * cel.n, suelo = binomial(nS, cel.suelo) / nS;   // el suelo también se sortea (N8)
  return corrige(binomial(cel.n, c * (1 - cel.suelo) + cel.suelo) / cel.n, suelo);
}

// B1: DR4 = DR3.
var b1 = regla(cs, c3, c3, inf3);
console.log('\nCaso malo B1 (DR4 = DR3): k = ' + b1.k + ', mueve → ' + (b1.mueve ? 'sí: la regla no vale' : 'no'));
if (b1.mueve) throw new Error('B1 mueve k');
// B2: DR4 = DR3 más ruido de Poisson.
var movidasB2 = 0;
for (var rep = 0; rep < REPLICAS; rep++) {
  if (regla(cs, c3, cs.map(function (cel, i) { return ruido(cel, c3[i]); }), inf3).mueve) movidasB2++;
}
console.log('Caso malo B2 (DR4 = DR3 con ruido de Poisson): mueve k en ' + movidasB2 + ' de ' + REPLICAS + ' (listón ≤ ' + MOVIDAS_MAX_B2 + ')');
if (movidasB2 > MOVIDAS_MAX_B2) throw new Error('B2 mueve k por ruido');
// P: control positivo. DR4 = DR3 con el cambio que daría k = 30, más ruido.
var movidasP = 0, ksP = [];
for (rep = 0; rep < REPLICAS; rep++) {
  var c4p = cs.map(function (cel, i) {
    var c = Math.min(1, Math.max(0, c3[i] + modelo(cel, K_INYECTADO) - modelo(cel, K_DR3)));
    return ruido(cel, c);
  });
  var rp = regla(cs, c3, c4p, inf3);
  if (rp.mueve) movidasP++;
  ksP.push(rp.k);
}
ksP.sort(function (a, b) { return a - b; });
console.log('Control positivo P (k = ' + K_INYECTADO + ' inyectado con ruido): mueve k en ' + movidasP + ' de ' + REPLICAS +
            ' (listón ≥ ' + MOVIDAS_MIN_P + '); k recuperado mediana ' + ksP[REPLICAS >> 1] + ', rango ' + ksP[0] + '-' + ksP[REPLICAS - 1]);
// P2: el cambio fijado sobre la MEDIDA, no con la forma del modelo: +0,20 en cada celda informativa.
var movidasP2 = 0, ksP2 = [];
for (rep = 0; rep < REPLICAS; rep++) {
  var rp2 = regla(cs, c3, cs.map(function (cel, i) { return ruido(cel, Math.min(1, c3[i] + (inf3[i] ? SUBIDA_P2 : 0))); }), inf3);
  if (rp2.mueve) movidasP2++;
  ksP2.push(rp2.k);
}
ksP2.sort(function (a, b) { return a - b; });
console.log('Control positivo P2 (+' + SUBIDA_P2.toFixed(2) + ' de completitud medida en las celdas informativas): mueve k en ' + movidasP2 + ' de ' + REPLICAS +
            ' (listón ≥ ' + MOVIDAS_MIN_P + '); k mediana ' + ksP2[REPLICAS >> 1] + ', rango ' + ksP2[0] + '-' + ksP2[REPLICAS - 1]);
console.log('Celdas informativas con DR3: ' + inf3.filter(Boolean).length + ' de ' + cs.length);
var potencia = movidasP >= MOVIDAS_MIN_P && movidasP2 >= MOVIDAS_MIN_P;
console.log('Potencia: ' + (potencia ? 'sí' : 'NO: un cambio medido de +0,20 (P2) no mueve k; k no se puede recalibrar con estas celdas y sigue en 75'));
if (SOLO_MALOS) { console.log('\n(--solo-malos: sin DR4)'); return; }

// ── Medida DR4 y veredicto ──
var cs4 = celdas('m13', 'dr4').concat(celdas('ngc6752', 'dr4'));
console.log('');
cs4.forEach(function (cel) { tabla('DR4', cel); });
if (M.modo) criterio5(cs4);
var c4 = cs4.map(function (c) { return c.obs; });
var inf = cs.map(function (c, i) { return inf3[i] && cs4[i].informa; });
var r = regla(cs, c3, c4, inf);
if (r.sinCeldas) { console.log('\nMenos de ' + INFORMATIVAS_MIN + ' celda informativa por campo: k no se mueve.\nVEREDICTO: k para DR4 = ' + K_DR3); return; }
console.log('\nObjetivo por celda (modelo(75) + c_DR4 − c_DR3) y modelo en k = ' + r.k + ':');
r.sel.forEach(function (j, i) {
  var cel = cs[j];
  console.log('   ' + cel.id.padEnd(8) + ' ' + cel.g[0] + '-' + cel.g[1] + '   objetivo ' + f3(r.obj[i]) + '   modelo ' + f3(modelo(cel, r.k)));
});
console.log('k_DR4 = ' + r.k + '  (Δχ² ≤ ' + r.umbral.toFixed(1) + ': ' + r.lo + '-' + r.hi + ')  χ²_min = ' + r.chi2.toFixed(1) +
            ' con ' + (r.n - 1) + ' g.l.;  Δχ²(75) = ' + r.dchi75.toFixed(1));
console.log('Rechaza 75: ' + (r.rechaza ? 'sí' : 'no') + '   signo k < 75: ' + (r.signo ? 'sí' : 'no') + '   en el borde de la rejilla: ' + (r.borde ? 'sí' : 'no'));
var kNuevo = potencia && r.mueve ? r.k : K_DR3;
console.log('VEREDICTO: k para DR4 = ' + kNuevo + (kNuevo === K_DR3 ? ' (se queda el de DR3)' : ''));
