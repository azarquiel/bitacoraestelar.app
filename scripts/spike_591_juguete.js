#!/usr/bin/env node
/* Campo de juguete del #591: ¿la condición «los arranques +∞ y −∞ dan el mismo reparto» suspende cuando
   debe, y con qué frecuencia suspende en un campo sano? Va ANTES del prerregistro y no abre ninguna fila
   de M13: sortea estrellas del modelo (perfil + LF). V ≤ mCutGeneracion entran como estrellas; lo más
   débil, como velo liso (c = 0). No imprime cuentas de estrellas dibujadas (ADR 0004).

   Tres trozos independientes, a la vez (minuto y medio):
   for p in 1 2 3; do node scripts/spike_591_juguete.js --parte $p > $TMPDIR/j591_$p.txt & done; wait
   cat $TMPDIR/j591_[123].txt > simulador_ocular/docs/validacion/juguete_591.txt
   Sin --parte corre los tres seguidos; --campos N cambia los 200 campos.

   --dr4: la mezcla que trae la web con DR4 (ADR 0066) en vez de todo lo débil liso. Por debajo de
   mCutGeneracion salen también las estrellas que la completitud de DR4 deja pasar hasta G 20 y el velo es
   solo lo que falta. Salida aparte: simulador_ocular/docs/validacion/juguete_591_dr4.txt, con dos trozos más,
   --parte 4 (parejas que se tapan, medidas con T) y --parte 5 (campo sano con los huecos de DR4 en V ≤ 18). */
'use strict';
global.window = {};
global.document = undefined;
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../simulador_ocular/resources/js/globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
require('../resources/js/bitacora-cumulos-m10.js');
var FL = require('./fondo_local.js');
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos;
function arg(n, d) { var i = process.argv.indexOf('--' + n); return i > 0 ? +process.argv[i + 1] : d; }
var CAMPOS = arg('campos', 200), D = 467, MAG = 173, SQM = 21, TOPE = 60, PARTE = arg('parte', 0);
var DR4 = process.argv.indexOf('--dr4') > 0 || require.main !== module, GTOPE = 20;   // gmax del banco DR4
function toca(p) { return require.main === module && (!PARTE || PARTE === p); }

var e = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === 'NGC 6205'; })[0];
var CUM = { id: e[0], ra: e[2], dec: e[3], rc: e[4], rh: e[5], c: e[6], muV0: e[7],
            Vt: e[8], dkpc: e[9], ebv: e[10], feh: e[11], elip: 0, pa: null, trager: e[13] || null };
var rh = CUM.rh * 60, cielo = { pupilaSalida: D / MAG, pupilaOjo: 7, sqm: SQM, transmision: 0.9, aumentos: MAG, perceptual: true };
var res = R.pintarCumulo(new Float32Array(720 * 720), CUM,
  { ra0: CUM.ra, dec0: CUM.dec, arcmin: 28.2, size: 720, cielo: cielo, apertura: D, estrellas: [] });
var pob = res.poblacion, FC = res.cHalo.Fcielo, L = res.thGranoAs, RADIO = L / 2, MCUT = C.config.mCutGeneracion;
function mRes(I) {
  var m = R.magLimite({ apertura: D, aumentos: MAG, transmision: 0.9, sqm: -2.5 * Math.log10(FC + I), pupilaOjo: 7 });
  return m == null ? -Infinity : m;
}
var ANILLOS = [0, 0.25, 0.5, 1, 2, 4, 8], RMAX = 8 * rh + RADIO;
function anillo(s) { for (var a = 1; a < ANILLOS.length; a++) if (s.r <= ANILLOS[a] * rh) return a; return 0; }

function azar(sem) { return function () { sem = (sem + 0x6D2B79F5) | 0; var t = Math.imul(sem ^ (sem >>> 15), 1 | sem);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function flujo(m) { return Math.pow(10, -0.4 * m); }

// Radio: CDF de 2πr·σ(r) hasta RMAX, y la fracción de la población que cae dentro.
var NP = 4000, cdf = new Float64Array(NP + 1), h = RMAX / NP;
for (var j = 0; j < NP; j++) cdf[j + 1] = cdf[j] + 2 * Math.PI * h * (pob.sigma(j * h) * j * h + pob.sigma((j + 1) * h) * (j + 1) * h) / 2;
var DENTRO = cdf[NP];
function radio(u) { u *= DENTRO; var a = 0, b = NP; while (b - a > 1) { var c = (a + b) >> 1; if (cdf[c] <= u) a = c; else b = c; }
  return (a + (u - cdf[a]) / (cdf[b] - cdf[a] || 1)) * h; }
// Con DR4, c y el velo van tabulados en la rejilla de la CDF (0,2″) e interpolados: exactos, cada estrella recorre toda la LF.
function enRejilla(f) {
  var t = new Float64Array(NP + 1); for (var j = 0; j <= NP; j++) t[j] = f(j * h);
  return function (r) { var j = Math.min(NP - 1, Math.floor(r / h)); return t[j] + (r / h - j) * (t[j + 1] - t[j]); };
}
var cBin = {}, falta = null;
function cDr4(m, r) { return pob.completitud(m, r, GTOPE, 'dr4'); }
function c(m, r) { return (cBin[m] = cBin[m] || enRejilla(function (q) { return cDr4(m, q); }))(r); }
function velo(r) {
  if (!DR4) return pob.sigma(r) * pob.velo(r, 1, function () { return 0; }, MCUT);
  falta = falta || enRejilla(function (q) { return pob.velo(q, 1, cDr4, MCUT); });
  return pob.sigma(r) * falta(r);
}
function estrella(x, y, m) { var r = Math.hypot(x, y); return { x: x, y: y, r: r, m: m, F: flujo(m), velo: velo(r) }; }
function campo(sem, huecos) {
  var z = azar(sem), S = [], mk = pob.magnitudes, paso = mk[1] - mk[0];
  for (var k = 0; k < mk.length && (DR4 || mk[k] <= MCUT); k++) {
    if (mk[k] > MCUT + 3) break;   // G 20 queda a menos de 3 mag de V 18: más allá c = 0
    var esp = pob.estrellasPorBin[k] * DENTRO, n = Math.floor(esp) + (z() < esp % 1 ? 1 : 0);
    while (n--) { var r = radio(z()), t = 2 * Math.PI * z();
      if ((mk[k] > MCUT || huecos) && z() >= c(mk[k], r)) continue;
      S.push(estrella(r * Math.cos(t), r * Math.sin(t), mk[k] + (z() - 0.5) * paso)); }
  }
  return DR4 ? preparar(S) : S;
}
// La luz de V ≤ 18 en 0,5-8 r_h, el denominador de T, se cuenta antes de apartar las que nunca se ven.
function preparar(S) {
  var Q = FL.apartar(S, mRes(0), RADIO);
  Q.luz = S.reduce(function (l, s) { return l + (anillo(s) >= 3 && s.m <= MCUT ? s.F : 0); }, 0);
  return Q;
}
function dos(S, extra, v) {
  v = v || FL.vecinas(S, RADIO);
  return [Infinity, -Infinity].map(function (a) {
    return FL.fondoLocal(S, Object.assign({ radio: RADIO, mRes: mRes, arranque: a, vecinas: v, pasadas: TOPE }, extra));
  });
}
/* T: luz que cambia de lado entre arranques, sobre la luz de V ≤ 18 en 0,5-8 r_h. */
function T(S, extra, v) {
  var d = dos(S, extra, v), dif = 0, tot = 0;
  S.forEach(function (s, n) { if (anillo(s) >= 3) { tot += s.F; if (d[0].vista[n] !== d[1].vista[n]) dif += s.F; } });
  return dif / (S.luz || tot);
}
/* Dos vecinas a 1 r_h y ángulo t, cada una en mitad de la banda en la que solo se ve si se ve la otra. */
var AREA = Math.PI * RADIO * RADIO;
function pareja(S, vista, t) {
  var ux = Math.cos(t), uy = Math.sin(t);
  var P = [estrella(rh * ux, rh * uy, 0), estrella(rh * ux + RADIO / 2 * ux, rh * uy + RADIO / 2 * uy, 0)], fondo = P.map(function (s) {
    return s.velo + S.reduce(function (l, q, k) { return l + (!vista[k] && Math.hypot(q.x - s.x, q.y - s.y) <= RADIO ? q.F : 0); }, 0) / AREA; });
  P.forEach(function (s, k) { s.m = mRes(fondo[k]); s.F = flujo(s.m); });
  for (var it = 0; it < 5; it++) P.forEach(function (s, k) {
    s.m = (mRes(fondo[k]) + mRes(fondo[k] + P[1 - k].F / AREA)) / 2; s.F = flujo(s.m); });
  return P;
}
function cuantil(v, q) { v = v.slice().sort(function (a, b) { return a - b; }); return v.length ? v[Math.min(v.length - 1, Math.floor(q * v.length))] : NaN; }
function pct(x, n) { return (100 * x / n).toFixed(1) + ' %'; }
/* Resumen de un juego de campos: por anillo, en cuántos campos difieren los arranques, y cuánto pesa lo que difiere. */
function resumen(titulo, extra) {
  var malos = new Array(7).fill(0), dominio = 0, luz = new Array(7).fill(0).map(function () { return []; }), dm = [], pas = [[], []], alReves = 0;
  for (var i = 0; i < CAMPOS; i++) {
    var S = campo(1000 + i), d = dos(S, extra), difF = new Float64Array(7), totF = new Float64Array(7), hay = new Uint8Array(7);
    S.forEach(function (s, n) {
      var a = anillo(s); totF[a] += s.F;
      if (d[0].vista[n] !== d[1].vista[n]) { hay[a] = 1; difF[a] += s.F; dm.push(d[0].mRes[n] - d[1].mRes[n]); if (d[1].vista[n]) alReves++; }
    });
    for (var a = 1; a < 7; a++) { malos[a] += hay[a]; luz[a].push(difF[a] / totF[a]); }
    if (hay[3] || hay[4] || hay[5] || hay[6]) dominio++;
    pas[0].push(d[0].pasadas); pas[1].push(d[1].pasadas);
  }
  console.log('\n## ' + titulo);
  console.log('Campos en los que los dos arranques difieren en r ≥ 0,5 r_h: ' + pct(dominio, CAMPOS));
  console.log('Pasadas hasta quedarse quieto: desde +∞ mediana ' + cuantil(pas[0], .5) + ', máx ' + Math.max.apply(null, pas[0]) +
              '; desde −∞ mediana ' + cuantil(pas[1], .5) + ', máx ' + Math.max.apply(null, pas[1]));
  console.log('|Δm_res| donde difieren: mediana ' + cuantil(dm, .5).toFixed(3) + ', máx ' + (dm.length ? Math.max.apply(null, dm).toFixed(3) : '-') +
              ' mag; diferencias con el signo imposible: ' + alReves);
  console.log('anillo r/r_h | campos que difieren | luz del anillo que cambia de lado: media, p95');
  for (a = 1; a < 7; a++) console.log('≤' + String(ANILLOS[a]).padEnd(11) + '| ' + pct(malos[a], CAMPOS).padEnd(20) + '| ' +
    (100 * luz[a].reduce(function (x, y) { return x + y; }, 0) / CAMPOS).toFixed(4) + ' %, ' + (100 * cuantil(luz[a], .95)).toFixed(4) + ' %');
}

if (toca(1)) {
console.log('# Campo de juguete del #591 — M13 del MODELO, sin filas de Gaia');
if (DR4) console.log('Mezcla de DR4: estrellas sueltas hasta G 20 con su completitud; liso, solo lo que falta (V > ' + MCUT + ')');
console.log('D ' + D + ' mm, ' + MAG + '×, SQM ' + SQM + '; apertura circular de diámetro θ_R/M = ' + L.toFixed(2) + '″; ' + CAMPOS + ' campos, semillas 1000 en adelante');
var ant = -Infinity, mono = true;
for (var I = 30 * FC; I > 1e-4 * FC; I *= 0.99) { var mm = mRes(I); if (mm < ant) mono = false; ant = mm; }
console.log('m_res no baja nunca al oscurecer el fondo (de 30 cielos a 0): ' + (mono ? 'sí' : 'NO'));
console.log('\n## Banda dudosa por radio (fondo liso del modelo)');
console.log('r/r_h | m_res | cuánto lo empeora una estrella en el límite que no se ve');
[0.5, 1, 2, 4, 8].forEach(function (x) {
  var r = x * rh, m = mRes(velo(r)); for (var i = 0; i < 40; i++) m = mRes(pob.sigma(r) * pob.S1(m));
  var b = pob.sigma(r) * pob.S1(m);
  console.log(String(x).padEnd(6) + '| ' + m.toFixed(2) + ' | ' + (m - mRes(b + flujo(m) / (Math.PI * RADIO * RADIO))).toFixed(3) + ' mag');
});
resumen('La ley: fondo centrado, sin la propia estrella (campo sano)', {});
resumen('Caso malo 1: cada estrella cuenta en su propio fondo', { conPropia: true });
}
if (toca(2)) {
var cazadas = 0;
for (var i = 0; i < CAMPOS; i++) {
  var S = campo(1000 + i), n = S.length, d = dos(S.concat(pareja(S, dos(S, {})[0].vista, 0)), {});
  if (d[0].vista[n] !== d[1].vista[n] && d[0].vista[n + 1] !== d[1].vista[n + 1]) cazadas++;
}
console.log('\n## Caso malo 2: pareja plantada a 1 r_h, cada una en mitad de su banda dudosa');
console.log('Parejas en las que los dos arranques difieren: ' + pct(cazadas, CAMPOS));
console.log('\n## Caso malo 3: parar antes de tiempo desde +∞ (ley)');
console.log('pasadas | campos con alguna estrella que cambia en la pasada siguiente (r ≥ 0,5 r_h) | luz mal puesta en 0,5-1 r_h, media');
var PS = [1, 2, 3, 4, 5, 6, 8, 10], mal = PS.map(function () { return 0; }), luzMal = mal.slice();
for (i = 0; i < CAMPOS; i++) {
  S = campo(1000 + i);
  var o = { radio: RADIO, mRes: mRes, arranque: Infinity, vecinas: FL.vecinas(S, RADIO) }, x = {};
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, TOPE].forEach(function (p) { x[p] = FL.fondoLocal(S, Object.assign({ pasadas: p }, o)).vista; });
  PS.forEach(function (p, k) {
    var hay = 0, f = 0, t = 0;
    S.forEach(function (s, n) { var a = anillo(s); if (a >= 3 && x[p][n] !== x[p + 1][n]) hay = 1; if (a === 3) { t += s.F; if (x[p][n] !== x[TOPE][n]) f += s.F; } });
    mal[k] += hay; luzMal[k] += f / t;
  });
}
PS.forEach(function (p, k) { console.log(String(p).padEnd(8) + '| ' + pct(mal[k], CAMPOS).padEnd(10) + '| ' + (100 * luzMal[k] / CAMPOS).toFixed(4) + ' %'); });
}
if (toca(3)) {
/* Alternativa a la igualdad exacta: T. El listón es el p95 de campos sanos (semillas 1000…); falsos suspensos y potencia, en otros campos (50000…). */
var CASOS = [['sano (falso suspenso)', {}], ['cuenta su propia luz', { conPropia: true }], ['para en 1 pasada', { pasadas: 1 }], ['para en 2 pasadas', { pasadas: 2 }],
  ['para en 3 pasadas', { pasadas: 3 }], ['para en 4 pasadas', { pasadas: 4 }], ['para en 5 pasadas', { pasadas: 5 }]];
var sano = [], Ts = CASOS.map(function () { return []; });
for (i = 0; i < CAMPOS; i++) {
  sano.push(T(campo(1000 + i), {}));
  S = campo(50000 + i); var vec = FL.vecinas(S, RADIO);
  CASOS.forEach(function (c, k) { Ts[k].push(T(S, c[1], vec)); });
}
var liston = DR4 ? 0.003 : cuantil(sano, .95);   // con DR4, el que aceptó el dueño: no se vuelve a elegir
console.log('\n## Alternativa: T, luz que cambia de lado en 0,5-8 r_h');
console.log((DR4 ? 'Listón: 0,30 %, fijado antes. p95 de los campos sanos: ' : 'Listón = p95 de los campos sanos: ') + (100 * cuantil(sano, .95)).toFixed(4) + ' % (mediana ' + (100 * cuantil(sano, .5)).toFixed(4) + ' %, máx ' + (100 * Math.max.apply(null, sano)).toFixed(4) + ' %)');
console.log('caso, en campos nuevos | suspende | T mediana');
CASOS.forEach(function (c, k) {
  console.log(c[0].padEnd(23) + '| ' + pct(Ts[k].filter(function (x) { return x > liston; }).length, CAMPOS).padEnd(9) + '| ' + (100 * cuantil(Ts[k], .5)).toFixed(4) + ' %');
});
}
if (DR4 && toca(4)) {
var NS = [0, 1, 2, 3, 5, 8], Tp = NS.map(function () { return []; }), pesa = [];
for (i = 0; i < CAMPOS; i++) {
  S = campo(50000 + i); var vis = dos(S, {})[0].vista, PP = [];
  for (var q = 0; q < 8; q++) PP.push(pareja(S, vis, q * Math.PI / 4));   // a 45°: ninguna pareja entra en la apertura de otra
  NS.forEach(function (n, k) {
    var X = S.concat.apply(S, PP.slice(0, n)); X.luz = S.luz;
    Tp[k].push(T(X, {}));
  });
  pesa.push((PP[0][0].F + PP[0][1].F) / S.luz);
}
console.log('\n## Caso malo 4: parejas que se tapan, plantadas a 1 r_h en campos sanos, medidas con T');
console.log('Luz de una pareja, sobre la de V ≤ 18 en 0,5-8 r_h: mediana ' + (100 * cuantil(pesa, .5)).toFixed(4) + ' %');
console.log('parejas | suspende | T mediana');
NS.forEach(function (n, k) { console.log(String(n).padEnd(8) + '| ' + pct(Tp[k].filter(function (x) { return x > 0.003; }).length, CAMPOS).padEnd(9) + '| ' + (100 * cuantil(Tp[k], .5)).toFixed(4) + ' %'); });
}
if (DR4 && toca(5)) {
var Th = [[], []];
for (i = 0; i < CAMPOS; i++) { S = campo(50000 + i, true); vec = FL.vecinas(S, RADIO); Th[0].push(T(S, {}, vec)); Th[1].push(T(S, { pasadas: 2 }, vec)); }
console.log('\n## Campo sano con los huecos de DR4: las V ≤ 18 que su completitud no ve no están ni como estrella ni como velo');
console.log('caso | suspende | T mediana');
['sano', 'para en 2 pasadas'].forEach(function (n, k) { console.log(n.padEnd(18) + '| ' + pct(Th[k].filter(function (x) { return x > 0.003; }).length, CAMPOS).padEnd(9) + '| ' + (100 * cuantil(Th[k], .5)).toFixed(4) + ' %'); });
}

module.exports = { azar: azar, radio: radio, DENTRO: DENTRO, FL: FL, R: R, CUM: CUM, cielo: cielo, D: D, rh: rh, RADIO: RADIO, RMAX: RMAX, MCUT: MCUT, ANILLOS: ANILLOS, TOPE: TOPE,
                   mRes: mRes, estrella: estrella, preparar: preparar, anillo: anillo, dos: dos, T: T, cuantil: cuantil };
