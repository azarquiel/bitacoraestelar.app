/* #596 · ¿El exceso de M13 en 4-8 r_h es perfil o campo?
   Prerregistro: ADR 0039, «El exceso de 4-8 r_h: perfil o campo».

   Medida decisiva: densidad del campo que imita al cúmulo en movimiento
   propio y paralaje (caja centrada con los miembros de 2-4 r_h), contada en
   r_t-25′ con VB21 y llevada al área de 4-8 r_h. Se compara con el exceso E
   del catálogo sobre ∫Σ·num·c en 4-8, V ≤ borde de c = 1.

   node scripts/spike_596_exceso.js > simulador_ocular/docs/validacion/exceso_596.txt
   (datos: scripts/gen_m13_vb21_astrometria.py) */
global.window = global;
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../simulador_ocular/resources/js/globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var fs = require('fs'), path = require('path');
var R = window.BitacoraGaiaRender, C = window.BitacoraCumulos;
var VAL = path.join(__dirname, '../simulador_ocular/docs/validacion/');
function csv(f) { return fs.readFileSync(VAL + f, 'utf8').trim().split('\n').slice(1).map(function (l) { return l.split(','); }); }

/* ── Mismo cúmulo, fixture, pertenencia y criterio que el arnés ─────────── */
var e = window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === 'NGC 6205'; })[0];
var CUM = { id: e[0], ra: e[2], dec: e[3], rc: e[4], rh: e[5], c: e[6], muV0: e[7],
            Vt: e[8], dkpc: e[9], ebv: e[10], feh: e[11], elip: e[12], pa: null, trager: e[13] || null };
var rhAs = CUM.rh * 60, G_CORTE = 18.5;
var CAMPO = new Set(csv('m13_vb21_campo.csv').map(function (c) { return c[0] + ',' + c[1]; }));
var RUWE = new Set(csv('m13_gaia_dr3_mezcla.csv').filter(function (c) { return c[2] !== ''; }).map(function (c) { return c[0] + ',' + c[1]; }));
var gaia = csv('m13_gaia_dr3.csv').map(function (c) {
  var f = [+c[0], +c[1], +c[2], c[3] === '' ? null : +c[3]];
  if (CAMPO.has(c[0] + ',' + c[1])) f.push(true);
  f.clave = c[0] + ',' + c[1];
  return f;
});
var res = R.pintarCumulo(new Float32Array(720 * 720), CUM, {
  ra0: CUM.ra, dec0: CUM.dec, arcmin: 0.47 * 60, size: 720,
  cielo: { pupilaSalida: 467 / 173, pupilaOjo: 7, sqm: 21, transmision: 0.9, aumentos: 173, perceptual: true },
  apertura: 467, estrellas: gaia
});
var pob = res.poblacion, num = pob.estrellasPorBin, mAp = pob.magnitudes, NB = mAp.length;
var cOrig = pob.completitud;
function compl(m, r) { return cOrig(m, r, G_CORTE, 'dr3'); }
var MCUT = C.config.mCutGeneracion, MBORDE = MCUT;
for (var b = 0; b + 1 < NB; b++) if (mAp[b] <= MCUT && mAp[b + 1] > MCUT) MBORDE = (mAp[b] + mAp[b + 1]) / 2;
var rtAs = pob.rtAs, cos0 = Math.cos(CUM.dec * Math.PI / 180);
function radio(ra, dec) { return pob.radioPropio((((ra - CUM.ra + 540) % 360) - 180) * cos0 * 3600, (dec - CUM.dec) * 3600); }
function cortes(g, bprp) { return g <= G_CORTE && bprp != null && R.magVGaia([0, 0, g, bprp]) <= MBORDE; }

/* ── VB21 en r ≥ 2 r_h, cruce por posición (< 0,05″, #575) ────────────── */
var vb = csv('m13_vb21_astrometria_596.csv').map(function (c) {
  return { ra: +c[0], dec: +c[1], rVb: Math.hypot(+c[2], +c[3]) * 3600, plx: +c[4], pmra: +c[5], pmdec: +c[6],
           plxe: +c[7], g: +c[8], bprp: c[9] === 'nan' || c[9] === '' ? null : +c[9], p: +c[11] };
});
var rej = {};
vb.forEach(function (v, i) { var k = Math.round(v.ra * 1000) + ',' + Math.round(v.dec * 1000); (rej[k] = rej[k] || []).push(i); });
function pareja(f) {
  var best = null, bd = 0.05;
  for (var di = -1; di <= 1; di++) for (var dj = -1; dj <= 1; dj++) {
    (rej[(Math.round(f[0] * 1000) + di) + ',' + (Math.round(f[1] * 1000) + dj)] || []).forEach(function (i) {
      var v = vb[i], d = Math.hypot((v.ra - f[0]) * Math.cos(f[1] * Math.PI / 180), v.dec - f[1]) * 3600;
      if (d < bd) { bd = d; best = v; }
    });
  }
  return best;
}
/* Miembros del catálogo del arnés (no campo, 5/6p + BP−RP), con los cortes */
function miembros(r0, r1) {
  var out = [];
  gaia.forEach(function (f) {
    if (R.esCampo(f) || !RUWE.has(f.clave) || !cortes(f[2], f[3])) return;
    var r = radio(f[0], f[1]);
    if (r > r0 && r <= r1 && r < rtAs) out.push({ f: f, r: r, v: pareja(f) });
  });
  return out;
}
function mediana(a) { a = a.slice().sort(function (x, y) { return x - y; }); var n = a.length; return n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2; }
function pct(a, q) { a = a.slice().sort(function (x, y) { return x - y; }); return a[Math.min(a.length - 1, Math.floor(q * a.length))]; }

var m24 = miembros(2 * rhAs, 4 * rhAs), m24v = m24.filter(function (s) { return s.v; });
var cl = { pmra: mediana(m24v.map(function (s) { return s.v.pmra; })), pmdec: mediana(m24v.map(function (s) { return s.v.pmdec; })),
           plx: mediana(m24v.map(function (s) { return s.v.plx; })) };
function dmu(v) { return Math.hypot(v.pmra - cl.pmra, v.pmdec - cl.pmdec); }
var dmu24 = m24v.map(function (s) { return dmu(s.v); }), RMU = pct(dmu24, 0.95);
function enCajaR(v, rmu) { return dmu(v) <= rmu && Math.abs(v.plx - cl.plx) <= 3 * v.plxe; }
function enCaja(v) { return enCajaR(v, RMU); }

/* ── Control: VB21 en r_t-25′ (radio de VB21, centro de VB21) ─────────── */
var R_VB = 25 * 60;
var ctrl = vb.filter(function (v) { return v.rVb >= rtAs && v.rVb <= R_VB && cortes(v.g, v.bprp); });
var ctrlCaja = ctrl.filter(enCaja);
var A_ctrl = Math.PI * (R_VB * R_VB - rtAs * rtAs) / 3600;           // arcmin²
var A48 = Math.PI * (Math.pow(8 * rhAs, 2) - Math.pow(4 * rhAs, 2)) / 3600;
var Nc = ctrlCaja.length, rho = Nc / A_ctrl, F = rho * A48, sF = Math.sqrt(Math.max(Nc, 1)) * A48 / A_ctrl;
// Validez: extratidales (densidad en la caja r_t-23′ contra 23-25′, Poisson de las dos)
var a1 = ctrlCaja.filter(function (v) { return v.rVb < 23 * 60; }).length, a2 = Nc - a1;
var A1 = Math.PI * (Math.pow(23 * 60, 2) - rtAs * rtAs) / 3600, A2 = A_ctrl - A1;
var dExt = a1 / A1 - a2 / A2, sExt = Math.sqrt(Math.max(a1, 1) / (A1 * A1) + Math.max(a2, 1) / (A2 * A2));

/* ── Exceso E: catálogo contra ∫Σ·num·c en 4-8 (y en subanillos) ──────── */
function modelo(r0, r1) {
  var NT = 400, h = (r1 - r0) / NT, s = 0;
  for (var i = 0; i <= NT; i++) {
    var rr = r0 + i * h, sg = pob.sigma(rr) * (i === 0 || i === NT ? 0.5 : 1) * 2 * Math.PI * rr * h;
    for (var k = 0; k < NB; k++) if (mAp[k] <= MBORDE) s += sg * num[k] * compl(mAp[k], rr);
  }
  return s;
}
var m48 = miembros(4 * rhAs, 8 * rhAs), N48 = m48.length, M48 = modelo(4 * rhAs, 8 * rhAs);
var E = N48 - M48, sE = Math.sqrt(N48), sig = Math.hypot(sE, sF), T = 2 * Math.sqrt(M48);
if (Math.abs(E - 130.9) > 0.5) throw new Error('E = ' + E + ': no reproduce el arnés (130,9, atribucion_596.txt)');

// Regla del prerregistro, en su orden: la primera fila que se cumple decide.
var veredicto;
if (F - E > 2 * sig) veredicto = 'SIN VEREDICTO (F supera a E: la caja o el control no valen)';
else if (dExt > 2 * sExt) veredicto = 'SIN VEREDICTO (gradiente extratidal en el control)';
else if (Math.abs(E - F) <= 2 * sig) veredicto = 'CAMPO';
else if (F <= T) veredicto = 'NO CAMPO';
else veredicto = 'AMBOS';

function f(x, d) { return x.toFixed(d === undefined ? 1 : d).replace('.', ','); }
var L = [];
L.push('#596 · exceso de 4-8 r_h: perfil o campo (ADR 0039). node scripts/spike_596_exceso.js');
L.push('borde V de c = 1 (MBORDE) ' + f(MBORDE, 2) + ', G ≤ ' + f(G_CORTE) + ', r_t ' + f(rtAs, 0) + '″, r_h ' + f(rhAs, 1) + '″');
L.push('');
L.push('── Caja (miembros del catálogo en 2-4 r_h: ' + m24.length + ', con pareja en VB21 ' + m24v.length + ')');
L.push('centro pmra ' + f(cl.pmra, 3) + ' pmdec ' + f(cl.pmdec, 3) + ' mas/a, ϖ ' + f(cl.plx, 3) + ' mas; R_μ (p95) ' + f(RMU, 3) + ' mas/a; |Δϖ| ≤ 3σ_ϖ');
L.push('');
L.push('── Control r_t-25′: área ' + f(A_ctrl) + ' arcmin²; filas con cortes ' + ctrl.length + ', en la caja N_ctrl = ' + Nc);
L.push('ρ = ' + f(rho, 4) + ' /arcmin²; área 4-8 r_h ' + f(A48) + ' arcmin²; F = ' + f(F) + ' ± ' + f(sF));
L.push('');
L.push('── Exceso 4-8 r_h, V ≤ ' + f(MBORDE, 2) + ': N_cat ' + N48 + ', ∫Σ·num·c ' + f(M48) + ', E = ' + f(E) + ' ± ' + f(sE));
L.push('E − F = ' + f(E - F) + ', σ = ' + f(sig) + ' → ' + f((E - F) / sig, 2) + 'σ; T = 2√M = ' + f(T));
L.push('extratidales: densidad en la caja r_t-23′ ' + f(a1 / A1, 4) + ' (' + a1 + ') − 23-25′ ' + f(a2 / A2, 4) + ' (' + a2 + ') = ' +
       f(dExt, 4) + ' ± ' + f(sExt, 4) + ' /arcmin² (' + f(dExt / sExt, 2) + 'σ)');
L.push('VEREDICTO: ' + veredicto);
L.push('');
L.push('── Informativo, sin voto');
var m48v = m48.filter(function (s) { return s.v; });
L.push('fracción en la caja de los miembros de 4-8 con pareja: ' + m48v.filter(function (s) { return enCaja(s.v); }).length + '/' + m48v.length +
       ' (de 2-4: ' + m24v.filter(function (s) { return enCaja(s.v); }).length + '/' + m24v.length + ')');
[0.90, 0.99].forEach(function (q) {
  var rq = pct(dmu24, q), nq = ctrl.filter(function (v) { return enCajaR(v, rq); }).length;
  L.push('sensibilidad: R_μ p' + Math.round(q * 100) + ' = ' + f(rq, 3) + ' → N_ctrl ' + nq + ', F = ' + f(nq / A_ctrl * A48));
});
L.push('memberprob de los de la caja en el control: ' + ctrlCaja.filter(function (v) { return v.p >= 0.5; }).length + ' con p ≥ 0,5 de ' + Nc);
L.push('forma radial: subanillo  N_cat  modelo  (obs−mod)/arcmin²  campo predicho/arcmin² ' + f(rho, 4));
[4, 5, 6, 7].forEach(function (a) {
  var n = miembros(a * rhAs, (a + 1) * rhAs).length, md = modelo(a * rhAs, (a + 1) * rhAs);
  var ar = Math.PI * (Math.pow((a + 1) * rhAs, 2) - Math.pow(a * rhAs, 2)) / 3600;
  L.push('  ' + a + '-' + (a + 1) + ' r_h  ' + String(n).padStart(5) + f(md).padStart(8) + f((n - md) / ar, 4).padStart(10) + ' ± ' + f(Math.sqrt(n) / ar, 4));
});
var BR = [-Infinity, MBORDE - 4, MBORDE - 2, MBORDE - 1, MBORDE];
L.push('LF: rango V   imitadores del control   miembros 2-4 (fracción)');
for (var q = 0; q < 4; q++) {
  var enR = function (V) { return V > BR[q] && V <= BR[q + 1]; };
  var ic = ctrlCaja.filter(function (v) { return enR(R.magVGaia([0, 0, v.g, v.bprp])); }).length;
  var im = m24.filter(function (s) { return enR(R.magVGaia(s.f)); }).length;
  L.push('  ' + (isFinite(BR[q]) ? f(BR[q], 2) : '') + '–' + f(BR[q + 1], 2) + '   ' + String(ic).padStart(4) + ' (' + f(Nc ? ic / Nc : 0, 2) + ')   ' +
         String(im).padStart(5) + ' (' + f(im / m24.length, 2) + ')');
}
console.log(L.join('\n'));
