#!/usr/bin/env node
/* Brillo de la nebulosa de un Cl+N medido en PS1 g con las estrellas Gaia
   ENMASCARADAS (NaN, sin relleno). ADR 0063, #785. Juzga los controles y las
   filas del régimen con los listones del ADR; no ajusta nada.

   Uso:  node scripts/harness_cln_ps1_mascara.js            (todo + juicio)
         BITACORA_FOT_DIR=./.tmp/785-ps1 por defecto (caché de PS1 y Gaia). */
'use strict';
var fs = require('fs'), path = require('path'), https = require('https');
var RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js'));
var PS1 = window.BitacoraPS1, CFG = PS1.cfg, NEB = window.BITACORA_NEBULOSAS;
var CACHE = process.env.BITACORA_FOT_DIR || path.join(RAIZ, '.tmp', '785-ps1');
fs.mkdirSync(CACHE, { recursive: true });

// Fijado en el ADR 0063 antes de medir.
var ESCALA = 0.25, B_N = 1.678;                 // ″/px nativo; b de Sérsic n = 1
var LADO_R = 5, CIELO_IN = 1.5, CIELO_OUT = 2.5, CAMPO_R = 4, N_CAMPOS = 8, CAMPOS_MIN = 5;
var W_MIN = 0.5, G_HALO = 6, MARGEN_SAT_AS = 5, G_LUZ = 19;
var POSITIVOS = ['IC0063', 'NGC1952', 'NGC6853'];
var NEGATIVOS = ['NGC1496', 'Berk55', 'SAC9916', 'Cr34', 'Tr6'];
var JUZGADAS = ['NGC1931'];   // NGC1624/6997/7129: fuera, sin control de su régimen (ADR 0063)
var K_1931 = 0.18, MAS_DEBIL = 2.5, HALO_R = 4.5;
var DELTA_MAX = 0.5, SIGMA_M_MAX = 0.2;          // listón 1
var K_MAX = 0.05, SIGMA_K_MAX = 0.02, NEG_MIN = 3; // listón 2
var SIGMA_TOT_MAX = 0.3, MAS_BRILLANTE = 0.3;    // listón 3
var REF = 'NGC1931';

function mediana(a) {
  var s = a.filter(function (v) { return v === v; }).sort(function (x, y) { return x - y; });
  if (!s.length) return NaN;
  var m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
function sd(a) {
  var m = a.reduce(function (s, v) { return s + v; }, 0) / a.length;
  return Math.sqrt(a.reduce(function (s, v) { return s + (v - m) * (v - m); }, 0) / (a.length - 1));
}
function gMenosV(x) {   // Riello et al. 2021, como scripts/harness_cln_doble_conteo.js
  if (typeof x !== 'number' || !(x > -0.5 && x < 5)) return null;
  return -0.02704 + 0.01424 * x - 0.2156 * x * x + 0.01426 * x * x * x;
}

/* ── red con caché ───────────────────────────────────────────────────── */
function clave(s) { return path.join(CACHE, require('crypto').createHash('md5').update(s).digest('hex')); }
function get(url, intento) {
  var f = clave(url);
  if (fs.existsSync(f)) return Promise.resolve(fs.readFileSync(f));
  intento = intento || 1;
  return new Promise(function (res, rej) {
    https.get(url, { headers: { 'User-Agent': 'simulador-ocular/1.0' } }, function (r) {
      var t = []; if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode)); }
      r.on('data', function (d) { t.push(d); });
      r.on('end', function () { var b = Buffer.concat(t); fs.writeFileSync(f, b); res(b); });
    }).on('error', rej);
  }).catch(function (e) {
    if (intento >= 4) throw e;
    return new Promise(function (ok) { setTimeout(ok, 4000 * intento); }).then(function () { return get(url, intento + 1); });
  });
}
async function gaia(ra, dec, radAs) {   // [ra, dec, G, bp−rp] con G ≤ mascaraProf (Gaia DR3, GAVO)
  var q = 'SELECT ra, dec, phot_g_mean_mag, phot_bp_mean_mag, phot_rp_mean_mag FROM gaia.dr3lite WHERE ' +
    'DISTANCE(POINT(ra,dec),POINT(' + ra + ',' + dec + ')) < ' + (radAs / 3600) + ' AND phot_g_mean_mag <= ' + CFG.mascaraProf;
  var f = clave(q);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  var txt;
  for (var i = 1; ; i++) {
    try {
      var r = await fetch('https://dc.g-vo.org/tap/sync', { method: 'POST', body: new URLSearchParams(
        { REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'csv', MAXREC: '500000', QUERY: q }) });
      txt = await r.text();
      if (r.ok && !/QUERY_STATUS" value="ERROR/.test(txt)) break;
    } catch (e) { if (i === 4) throw e; }
    if (i === 4) throw new Error('GAVO: ' + String(txt).slice(0, 300));
    await new Promise(function (ok) { setTimeout(ok, 5000 * i); });
  }
  var filas = txt.trim().split(/\r?\n/).slice(1).map(function (l) {
    var t = l.split(',').map(function (s) { return s === '' ? null : Number(s); });
    return [t[0], t[1], t[2], t[3] != null && t[4] != null ? t[3] - t[4] : null];
  });
  fs.writeFileSync(f, JSON.stringify(filas));
  return filas;
}
function cabecera(buf) {
  var h = {};
  for (var i = 0; ; i += 80) {
    var c = buf.toString('latin1', i, i + 80);
    if (c.slice(0, 8).trim() === 'END' || i > buf.length) break;
    if (c[8] === '=') h[c.slice(0, 8).trim()] = c.slice(10).split('/')[0].replace(/'/g, '').trim();
  }
  return h;
}
function recorte(ra, dec, ladoAs) {
  return get('https://ps1images.stsci.edu/cgi-bin/ps1filenames.py?ra=' + ra + '&dec=' + dec + '&filters=' + CFG.banda)
    .then(function (b) {
      var l = b.toString().trim().split('\n'), cols = l[0].split(/\s+/);
      if (l.length < 2) throw new Error('sin cobertura de PS1');
      var fn = l[1].split(/\s+/)[cols.indexOf('filename')];
      return get('https://ps1images.stsci.edu/cgi-bin/fitscut.cgi?red=' + fn + '&format=fits&x=' + ra + '&y=' + dec +
        '&size=' + Math.round(ladoAs / ESCALA) + '&wcs=1');
    }).then(function (buf) {
      var h = cabecera(buf), p = PS1.parseFITS(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
      var datos = p.datos, bs = parseFloat(h.BSOFTEN), bo = parseFloat(h.BOFFSET), sat = parseFloat(h.SATURATE);
      if (bs === bs && bo === bo) {   // asinh de los stacks: flujo = BOFFSET + BSOFTEN·2·sinh(x·ln10/2,5)
        datos = new Float32Array(p.datos.length);
        for (var i = 0; i < datos.length; i++) datos[i] = bo + bs * 2 * Math.sinh(p.datos[i] * Math.LN10 / 2.5);
      }
      return { ancho: p.ancho, alto: p.alto, datos: datos, escalaAs: ESCALA, wcs: p.wcs,
               zp: 25 + 2.5 * Math.log10(parseFloat(h.EXPTIME)), saturado: sat === sat ? sat : null };
    });
}

/* ── la medida (ADR 0063, «La medida») ───────────────────────────────── */
// obj: {nombre, ra, dec, R, re}. ajena: [[este″, norte″, rAs]] relativos al centro, o null.
async function flujo(obj, ajena) {
  var lado = LADO_R * obj.R;
  var F = await recorte(obj.ra, obj.dec, lado);
  var g = { ra: obj.ra, dec: obj.dec, ladoArcmin: lado / 60 };
  F.afin = PS1.ps1AfinParche(F, g);
  var est = await gaia(obj.ra, obj.dec, Math.max(lado * 0.75 + CFG.mascaraMaxAs, HALO_R * obj.R));
  var a = F.afin, cd = Math.cos(obj.dec * Math.PI / 180), escPx = 1 / Math.hypot(a.xn, a.yn);
  var halo = est.some(function (e) {
    return e[2] < G_HALO && Math.hypot((e[0] - obj.ra) * cd, e[1] - obj.dec) * 3600 < HALO_R * obj.R;
  });
  if (halo) return { medible: false, motivo: 'estrella G < 6 a < 4,5·R' };
  var masc = new Uint8Array(F.ancho * F.alto);
  function disco(x0, y0, rPx) {
    for (var y = Math.max(0, Math.floor(y0 - rPx)); y <= Math.min(F.alto - 1, Math.ceil(y0 + rPx)); y++)
      for (var x = Math.max(0, Math.floor(x0 - rPx)); x <= Math.min(F.ancho - 1, Math.ceil(x0 + rPx)); x++)
        if ((x - x0) * (x - x0) + (y - y0) * (y - y0) < rPx * rPx) masc[y * F.ancho + x] = 1;
  }
  PS1.ps1EstrellasEnPixeles(F, g, est).forEach(function (p) { disco(p.x, p.y, p.rPx); });
  (ajena || []).forEach(function (d) {
    disco(a.cx + a.xe * d[0] + a.xn * d[1], a.cy + a.ye * d[0] + a.yn * d[1], d[2] / escPx);
  });
  if (F.saturado != null) {
    var mPx = MARGEN_SAT_AS / escPx, sat = [];
    for (var i = 0; i < F.datos.length; i++) if (F.datos[i] >= F.saturado) sat.push(i);
    sat.forEach(function (i) { disco(i % F.ancho, Math.floor(i / F.ancho), mPx); });
  }
  var RPx = obj.R / escPx, h = obj.re / B_N / escPx, cielo = [], val = [], mod = [];
  var sumMod = 0, sumModVal = 0;
  for (var y = 0; y < F.alto; y++) for (var x = 0; x < F.ancho; x++) {
    var r = Math.hypot(x - a.cx, y - a.cy), k = y * F.ancho + x, v = F.datos[k];
    var ok = !masc[k] && v === v;
    if (r >= CIELO_IN * RPx && r <= CIELO_OUT * RPx) { if (ok) cielo.push(v); continue; }
    if (r >= RPx) continue;
    var m = Math.exp(-r / h); sumMod += m;
    if (ok) { sumModVal += m; val.push(v); }
  }
  var c = mediana(cielo), w = sumModVal / sumMod;
  if (!(w >= W_MIN) || !cielo.length) return { medible: false, motivo: 'w ' + w.toFixed(2) + ' < ' + W_MIN, w: w };
  var Fobs = val.reduce(function (s, v) { return s + v - c; }, 0);
  return { medible: true, F: Fobs / w * Math.pow(10, -0.4 * F.zp), w: w, zp: F.zp, sinSat: F.saturado == null, estrellas: est };
}
function radioFila(f) { return f[4] / ({ PN: 0.60, SNR: 0.60 }[f[12]] || 0.30); }
function sep(ra1, d1, ra2, d2) {
  var r = Math.PI / 180;
  return Math.acos(Math.min(1, Math.sin(d1 * r) * Math.sin(d2 * r) + Math.cos(d1 * r) * Math.cos(d2 * r) * Math.cos((ra1 - ra2) * r))) * 3600 / r;
}
// σ_F: desviación típica del mismo estadístico en 8 campos a 4·R; sesgo |media| > 2σ/√n ⇒ no medible.
async function sigmaF(obj, ajena) {
  var cd = Math.cos(obj.dec * Math.PI / 180), Fs = [];
  for (var i = 0; i < N_CAMPOS; i++) {
    var ang = i * 2 * Math.PI / N_CAMPOS, d = CAMPO_R * obj.R / 3600;
    var c = { nombre: obj.nombre + '#' + i, ra: obj.ra + d * Math.sin(ang) / cd, dec: obj.dec + d * Math.cos(ang), R: obj.R, re: obj.re };
    var toca = NEB.some(function (f) { return sep(f[2], f[3], c.ra, c.dec) < c.R + radioFila(f); });
    if (toca) continue;
    try { var m = await flujo(c, ajena); if (m.medible) Fs.push(m.F); } catch (e) { /* recorte sin datos: se descarta */ }
  }
  if (Fs.length < CAMPOS_MIN) return { sigma: NaN, n: Fs.length, sesgo: false };
  var med = Fs.reduce(function (a, v) { return a + v; }, 0) / Fs.length, s = sd(Fs);
  return { sigma: s, n: Fs.length, media: med, sesgo: Math.abs(med) > 2 * s / Math.sqrt(Fs.length) };
}
function luzV(est, obj) {
  var cd = Math.cos(obj.dec * Math.PI / 180), L = 0;
  est.forEach(function (e) {
    if (e[2] >= G_LUZ || Math.hypot((e[0] - obj.ra) * cd, e[1] - obj.dec) * 3600 >= obj.R) return;
    var c = gMenosV(e[3]);
    L += Math.pow(10, -0.4 * (c == null ? e[2] : e[2] - c));
  });
  return L;
}
function fila(n) { return NEB.filter(function (f) { return f[0] === n; })[0]; }
function obj(f) { return { nombre: f[0], ra: f[2], dec: f[3], R: radioFila(f), re: f[4], mag: f[7] }; }

/* autocomprobación de la corrección por máscara: con un modelo exacto, F_obs/w = F */
(function () {
  var h = 10, tot = 0, vis = 0;
  for (var x = -50; x <= 50; x++) for (var y = -50; y <= 50; y++) {
    var r = Math.hypot(x, y); if (r >= 50) continue;
    var m = Math.exp(-r / h); tot += m; if (x < 0) vis += m;
  }
  if (Math.abs((vis / (vis / tot)) / tot - 1) > 1e-12) throw new Error('corrección w rota');
})();

(async function () {
  var ref = obj(fila(REF));
  var refEst = await gaia(ref.ra, ref.dec, ref.R + CFG.mascaraMaxAs), cdR = Math.cos(ref.dec * Math.PI / 180);
  var ajenaBase = refEst.filter(function (e) {
    return Math.hypot((e[0] - ref.ra) * cdR, e[1] - ref.dec) * 3600 < ref.R;
  }).map(function (e) { return [(e[0] - ref.ra) * cdR * 3600, (e[1] - ref.dec) * 3600, PS1.ps1RadioMascaraAs(e[2])]; });
  console.log('Máscara de ' + REF + ': ' + ajenaBase.length + ' fuentes G ≤ ' + CFG.mascaraProf + ' a < R');

  console.log('\nListón 1 · control positivo (|Δ| ≤ ' + DELTA_MAX + ', σ_m ≤ ' + SIGMA_M_MAX + ')');
  var l1 = true;
  for (var n of POSITIVOS) {
    var o = obj(fila(n)), esc = o.R / ref.R;
    var ajena = ajenaBase.map(function (d) { return [d[0] * esc, d[1] * esc, d[2] * esc]; });
    var m = await flujo(o, null), mm = await flujo(o, ajena);
    if (!m.medible || !mm.medible) { l1 = false; console.log('  ' + n + '  NO MEDIBLE: ' + (m.motivo || mm.motivo)); continue; }
    var s = await sigmaF(o, null), sm = await sigmaF(o, ajena);
    var mag = -2.5 * Math.log10(m.F), magM = -2.5 * Math.log10(mm.F);
    var sig = 1.086 * s.sigma / m.F, sigM = 1.086 * sm.sigma / mm.F;
    var ok = !s.sesgo && !sm.sesgo && sig <= SIGMA_M_MAX && sigM <= SIGMA_M_MAX && Math.abs(mag - o.mag) <= DELTA_MAX && Math.abs(magM - o.mag) <= DELTA_MAX;
    l1 = l1 && ok;
    console.log('  ' + n + '  m ' + mag.toFixed(2) + ' (cat ' + o.mag + ')  Δ ' + (mag - o.mag).toFixed(2) + '  σ_m ' + sig.toFixed(2) +
      ' [' + s.n + ' campos]  w ' + m.w.toFixed(2) + '  |  Δ_masc ' + (magM - o.mag).toFixed(2) + '  σ ' + sigM.toFixed(2) +
      '  w ' + mm.w.toFixed(2) + (s.sesgo || sm.sesgo ? '  SESGO de campos' : '') + (m.sinSat ? '  (sin SATURATE)' : '') + '  → ' + (ok ? 'PASA' : 'FALLA'));
  }
  console.log('  listón 1 → ' + (l1 ? 'PASA' : 'FALLA'));

  console.log('\nListón 2 · control negativo con la apertura de ' + REF + ' (k ≤ ' + K_MAX + ' + 2σ_k, σ_k ≤ ' + SIGMA_K_MAX + ', ≥ ' + NEG_MIN + ')');
  var cum = fs.readFileSync(path.join(RAIZ, 'mapa', 'datos', 'cumulos_abiertos.csv'), 'utf8').trim().split('\n').slice(1)
    .map(function (l) { return l.split(','); });
  var conPotencia = 0, l2 = true;
  for (var c of NEGATIVOS) {
    var t = cum.filter(function (x) { return x[0] === c; })[0];
    var oc = { nombre: c, ra: +t[2], dec: +t[3], R: ref.R, re: ref.re };
    var mc = await flujo(oc, null);
    if (!mc.medible) { console.log('  ' + c + '  NO MEDIBLE: ' + mc.motivo); continue; }
    var sc = await sigmaF(oc, null), L = luzV(mc.estrellas, oc), k = mc.F / L, sk = sc.sigma / L;
    var pot = sk <= SIGMA_K_MAX && !sc.sesgo, okc = k <= K_MAX + 2 * sk;
    if (pot) { conPotencia++; l2 = l2 && okc; }
    console.log('  ' + c + '  k ' + k.toFixed(3) + '  σ_k ' + sk.toFixed(3) + ' [' + sc.n + ' campos]  w ' + mc.w.toFixed(2) +
      '  → ' + (!pot ? 'sin potencia' : okc ? 'PASA' : 'FALLA'));
  }
  l2 = l2 && conPotencia >= NEG_MIN;
  console.log('  con potencia ' + conPotencia + ' → listón 2 ' + (l2 ? 'PASA' : 'FALLA'));

  console.log('\nListón 3 · NGC 1931 (σ_m,tot ≤ ' + SIGMA_TOT_MAX + ', m_cat − ' + MAS_BRILLANTE + ' ≤ m ≤ m_cat + ' + MAS_DEBIL + ')');
  for (var j of JUZGADAS) {
    var oj = obj(fila(j)), mj = await flujo(oj, null);
    if (!mj.medible) { console.log('  ' + j + '  NO MEDIBLE: ' + mj.motivo); continue; }
    var sj = await sigmaF(oj, null), Lj = luzV(mj.estrellas, oj), magj = -2.5 * Math.log10(mj.F);
    var st = Math.hypot(1.086 * sj.sigma / mj.F, 1.086 * K_1931 * Lj / mj.F);
    var okj = !sj.sesgo && st <= SIGMA_TOT_MAX && magj >= oj.mag - MAS_BRILLANTE && magj <= oj.mag + MAS_DEBIL;
    console.log('  ' + j + '  m ' + magj.toFixed(2) + ' (cat ' + oj.mag + ')  σ_m,tot ' + st.toFixed(2) + ' [' + sj.n + ' campos]  w ' +
      mj.w.toFixed(2) + (sj.sesgo ? '  SESGO de campos' : '') + '  L_in/F ' + (Lj / mj.F).toFixed(2) + '  → ' + (l1 && l2 && okj ? 'ENTRA' : okj ? 'pasaría (controles fallan)' : 'FUERA'));
  }
  console.log('\nVeredicto: ' + (l1 && l2 ? 'controles PASAN' : 'controles FALLAN → Cl+N sigue cerrada (AC6)'));
})().catch(function (e) { console.error(e); process.exit(1); });
