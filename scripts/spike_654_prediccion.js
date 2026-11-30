#!/usr/bin/env node
/* Spike #654 · Densidad PREDICHA de miembros de Gaia por anillo de r_h, solo
   del modelo (no lee ningún banco): se puede correr antes del prerregistro.

   Para cada uno de los 7 globulares (M13 + los 6 externos) y cada anillo:
     sin techo   ∫Σ(r)·N(G ≤ 20) / área        (Trager × LF × corte del banco)
     c de main   ∫Σ(r)·Σ_m num·c(m, r, 20) / área  (caso malo: el crowding
                 que ya hay, sigmoide con m_crowd, también aplana el centro)
     f_débil     fracción de miembros con G > G_med(0,5-1 r_h), en ≤0,25 y en
                 0,5-1, sin techo y con c de main.
   El fondo de campo NO entra aquí: sale del banco (marca de campo) y se suma
   en scripts/spike_techo_gaia.py, después del prerregistro.

   G = V + (G−V)(BP−RP sintético del tramo), con el corte G ≤ 20 interpolado
   dentro del bin como `completitud(m, r, gCorte)`.

   node scripts/spike_654_prediccion.js [--json] */
'use strict';
global.window = {};
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../simulador_ocular/resources/js/globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos;

var IDS = ['NGC 6205', 'NGC 104', 'NGC 6397', 'NGC 7078', 'NGC 6656', 'NGC 5139', 'NGC 6752'];
var BORDES = [0, 0.25, 0.5, 1, 2, 4];
// (k′, Δ) de #634 y de #636: el caso malo «Poisson sin techo» (la c que vuelve).
var POISSON = [[26.3, 0.75], [9.55, 2.0]];
var G_MAX = 20, PASOS = 400, AS2_DEG2 = 3600 * 3600;

function bprp(Mv) { return Mv < 0 ? C.config.bprpGigante : Mv < 3.5 ? C.config.bprpSubgigante : C.config.bprpSecuencia; }

function prediccion(id) {
  var fila = global.window.BITACORA_GLOBULARES.filter(function (e) { return e[0] === id; })[0];
  if (!fila) throw new Error(id + ': no está en globulares-datos.js');
  var ficha = C.fichaDeFila(fila), pob = C.poblacion(ficha);
  if (!ficha.trager) throw new Error(id + ': sin Trager');
  var mAp = pob.magnitudes, num = pob.estrellasPorBin, n = mAp.length;
  var paso = mAp[1] - mAp[0];
  var g = new Float64Array(n), corte = new Float64Array(n);
  for (var i = 0; i < n; i++) {
    g[i] = mAp[i] + R.gMenosV(bprp(mAp[i] - pob.dm));
    corte[i] = Math.max(0, Math.min(1, (G_MAX - g[i]) / paso + 0.5));
  }
  var rhAs = ficha.rh * 60;
  // Poisson sin techo (5065ebd): c_campo · exp(−k′·Σ·N(≥ m+Δ)·Ω_Gaia), N interpolado en el bin.
  var omega = Math.PI * Math.pow(C.config.gaiaFwhmAs / 2, 2);
  function cPoisson(kd, m, s) {
    var brill = 0;
    for (var j = 0; j < n; j++) brill += num[j] * Math.max(0, Math.min(1, (m + kd[1] - mAp[j]) / paso + 0.5));
    return Math.exp(-kd[0] * s * brill * omega) / (1 + Math.pow(10, (m - C.config.gaiaM50) / C.config.gaiaAncho));
  }
  // Por anillo: estrellas por bin (sin techo y con c), integradas en el anillo.
  var anillos = BORDES.slice(1).map(function (b, j) {
    var a = BORDES[j], r0 = a * rhAs, r1 = b * rhAs, h = (r1 - r0) / PASOS;
    var sin = new Float64Array(n), con = new Float64Array(n);
    var poi = POISSON.map(function () { return new Float64Array(n); });
    for (var k = 0; k < PASOS; k++) {
      var r = r0 + (k + 0.5) * h, w = 2 * Math.PI * r * h * pob.sigma(r);
      for (i = 0; i < n; i++) {
        if (!(corte[i] > 0)) continue;
        sin[i] += w * num[i] * corte[i];
        con[i] += w * num[i] * pob.completitud(mAp[i], r, G_MAX);
        for (var q = 0; q < POISSON.length; q++) poi[q][i] += w * num[i] * corte[i] * cPoisson(POISSON[q], mAp[i], pob.sigma(r));
      }
    }
    var area = Math.PI * (r1 * r1 - r0 * r0) / AS2_DEG2;
    return { a: a, b: b, area: area, sin: sin, con: con, poi: poi };
  });
  // f_débil: G_med de los miembros SIN techo en 0,5-1 r_h (mediana ponderada,
  // interpolada en G) y la fracción más débil que ella en ≤0,25 y 0,5-1.
  function total(v) { var s = 0; for (var i = 0; i < n; i++) s += v[i]; return s; }
  var ref = anillos[2].sin, tot = total(ref), acu = 0, gMed = null;
  var orden = Array.prototype.map.call(g, function (x, i) { return i; }).sort(function (p, q) { return g[p] - g[q]; });
  for (var o = 0; o < n; o++) {
    var ii = orden[o];
    if (acu + ref[ii] >= tot / 2) { gMed = g[ii]; break; }
    acu += ref[ii];
  }
  function fDebil(v) { var s = 0; for (var i = 0; i < n; i++) if (g[i] > gMed) s += v[i]; return s / total(v); }
  return {
    id: id, rh: ficha.rh, gMed: gMed,
    anillos: anillos.map(function (x) {
      return { a: x.a, b: x.b, sin: total(x.sin) / x.area, con: total(x.con) / x.area,
               poi: x.poi.map(function (v) { return total(v) / x.area; }) };
    }),
    fDebil: { sin: [fDebil(anillos[0].sin), fDebil(anillos[2].sin)], con: [fDebil(anillos[0].con), fDebil(anillos[2].con)],
              poi: POISSON.map(function (k, q) { return [fDebil(anillos[0].poi[q]), fDebil(anillos[2].poi[q])]; }) }
  };
}

var res = IDS.map(prediccion);
if (process.argv.indexOf('--json') >= 0) { console.log(JSON.stringify(res)); return; }

var m13 = res[0].anillos[2].sin;
console.log('Densidad predicha de miembros, G ≤ 20, sin fondo de campo (M/deg²). Solo modelo, ningún banco.');
console.log('Admisión (#654): sin techo en ≤0,25 ≥ 2 × M13 sin techo en 0,5-1 = ' + (2 * m13 / 1e6).toFixed(2) + ' M/deg²\n');
console.log('cúmulo      r_h′   anillo     sin techo   c de main');
res.forEach(function (p) {
  p.anillos.forEach(function (x, j) {
    console.log((j ? '' : p.id).padEnd(10) + (j ? '' : p.rh.toFixed(2)).padStart(6) + ('  ' + x.a + '-' + x.b).padEnd(11) +
      (x.sin / 1e6).toFixed(3).padStart(10) + (x.con / 1e6).toFixed(3).padStart(12));
  });
});
console.log('\ncúmulo      admite  meseta sin  meseta c   coc. sin  coc. c   ½·coc. sin  c pasa 2?   f_débil sin (≤0,25 / 0,5-1)   f_débil c');
res.forEach(function (p) {
  var s0 = p.anillos[0].sin, s2 = p.anillos[2].sin, c0 = p.anillos[0].con, c2 = p.anillos[2].con;
  var cs = s0 / s2, cc = c0 / c2;
  console.log(p.id.padEnd(10) + (p.id === 'NGC 6205' ? '  —   ' : s0 >= 2 * m13 ? '  sí  ' : '  NO  ') +
    (s0 / 1e6).toFixed(2).padStart(11) + (c0 / 1e6).toFixed(2).padStart(10) + cs.toFixed(2).padStart(10) + cc.toFixed(2).padStart(9) +
    (cs / 2).toFixed(2).padStart(12) + (cc <= cs / 2 ? '   sí' : '   no').padEnd(12) +
    (p.fDebil.sin[0].toFixed(3) + ' / ' + p.fDebil.sin[1].toFixed(3)).padStart(20) +
    (p.fDebil.con[0].toFixed(3) + ' / ' + p.fDebil.con[1].toFixed(3)).padStart(26));
});

console.log('\nCaso malo «Poisson sin techo» (5065ebd), miembros G ≤ 20, sin fondo:');
console.log('cúmulo      (k′; Δ)       meseta   coc.   ½·coc.sin  pasa 2?   f_débil ≤0,25 / 0,5-1');
res.forEach(function (p) {
  POISSON.forEach(function (kd, q) {
    var c0 = p.anillos[0].poi[q], c2 = p.anillos[2].poi[q], cs = p.anillos[0].sin / p.anillos[2].sin;
    console.log((q ? '' : p.id).padEnd(10) + ('(' + kd[0] + '; ' + kd[1] + ')').padStart(13) + (c0 / 1e6).toFixed(3).padStart(9) +
      (c0 / c2).toFixed(2).padStart(7) + (cs / 2).toFixed(2).padStart(11) + (c0 / c2 <= cs / 2 ? '   sí' : '   no').padEnd(10) +
      (p.fDebil.poi[q][0].toFixed(3) + ' / ' + p.fDebil.poi[q][1].toFixed(3)).padStart(22));
  });
});

// Cifras del prerregistro que no son del modelo, para que tengan fichero.
var adm = res.filter(function (p) { return p.id !== 'NGC 6205' && p.anillos[0].sin >= 2 * m13; });
var mes = adm.map(function (p) { return p.anillos[0].sin; }).sort(function (a, b) { return a - b; });
var med = (mes[1] + mes[2]) / 2;
console.log('\nCaso malo de la universalidad 1 (sin techo, sin fondo): mediana ' + (med / 1e6).toFixed(1) + ' M/deg², banda ±25 % [' +
  (0.75 * med / 1e6).toFixed(1) + '; ' + (1.25 * med / 1e6).toFixed(1) + '], dentro ' +
  mes.filter(function (x) { return Math.abs(x / med - 1) <= 0.25; }).length + ' de ' + mes.length);
console.log('ω Cen sale de la admisión si el fondo de M13 en 0,5-1 supera ' + ((adm.filter(function (p) { return p.id === 'NGC 5139'; })[0].anillos[0].sin / 2 - m13) / 1e6).toFixed(2) + ' M/deg² (sin contar su propio fondo)');
function binom(N, k, p) { var s = 0; for (var j = k; j <= N; j++) { var c = 1; for (var t = 0; t < j; t++) c = c * (N - t) / (t + 1); s += c * Math.pow(p, j) * Math.pow(1 - p, N - j); } return s; }
function erfc(x) { var t = 1 / (1 + 0.5 * x); return t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); }
var p2s = erfc(2 / Math.SQRT2) / 2;
console.log('Signo, techo plano: P(pasa un cúmulo) sin margen 0,5, con 2σ ' + p2s.toFixed(4) + '; P(≥ 3 de 4) ' + binom(4, 3, 0.5).toFixed(4) + ' y ' + binom(4, 3, p2s).toExponential(2));
// P(χ²₅ > x) = erfc(√(x/2)) + √(2x/π)·e^(−x/2)·(1 + x/3)
var q5 = function (x) { return erfc(Math.sqrt(x / 2)) + Math.sqrt(2 * x / Math.PI) * Math.exp(-x / 2) * (1 + x / 3); };
console.log('D en M13, 5 g.l.: P(χ²₅ > 15,09) = ' + q5(15.09).toFixed(4) + ' (listón p < 0,01)');
res.forEach(function (p) {
  var f = global.window.BITACORA_GLOBULARES.filter(function (e) { return e[0] === p.id; })[0];
  console.log('r_t ' + p.id + ' = ' + (f[4] * Math.pow(10, f[6]) / 60).toFixed(2) + '° (r_c·10^c, globulares-datos.js)');
});
