#!/usr/bin/env node
/* Spike del prerregistro de #785 (ADR 0063): aplica las reglas de selección
   del control positivo y del alcance SOLO con el catálogo. No baja ni un
   píxel de PS1. Cada cifra del ADR sobre «qué filas» sale de aquí.

   Uso:  node scripts/spike_785_controles.js */
'use strict';
var path = require('path');
var RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js'));
var NEB = window.BITACORA_NEBULOSAS, P = window.BitacoraPS1;

var RE_SOBRE_SEMIEJE = { PN: 0.60, SNR: 0.60 };  // gen_nebulosas.py: COMPACTAS
var ABIERTAS = ['PN', 'HII', 'EmN', 'RfN', 'SNR'];
var MU_MEDIDA = ['NGC1491', 'IC2162', 'IC4591', 'IC4954', 'IC0417', 'IC1871', 'NGC2359',
  'IC1795', 'IC2144'];                          // HII_GAUSS/HII_MU_MEDIDA: medidas con PS1, circulares
var DECISIVAS = ['IC1848', 'NGC1333', 'NGC1624', 'NGC1931', 'NGC6997', 'NGC7129'];
var R_MIN = 60, R_MAX = 300, B_MAX = 10;        // régimen: el de las decisivas medibles

function bGal(ra, dec) {
  var r = Math.PI / 180, rag = 192.85948 * r, decg = 27.12825 * r;
  ra *= r; dec *= r;
  return Math.asin(Math.sin(dec) * Math.sin(decg) + Math.cos(dec) * Math.cos(decg) * Math.cos(ra - rag)) / r;
}
function radio(f) { return f[4] / (RE_SOBRE_SEMIEJE[f[12]] || 0.30); }
// Magnitud cruda del OpenNGC (V, o B − 0,30 como el generador). La fila es
// «medida» si existe y la fila no la ha bajado (recorte MU_MIN: fila > cruda + 0,05).
var cruda = {};
['ongc_nebulosas.csv', 'abell_pn.csv'].forEach(function (fn) {
  var l = require('fs').readFileSync(path.join(RAIZ, 'mapa', 'datos', fn), 'utf8').split('\n');
  var h = l[0].split(';'), iN = h.indexOf('Name'), iV = h.indexOf('V-Mag'), iB = h.indexOf('B-Mag');
  l.slice(1).forEach(function (x) {
    var t = x.split(';'); if (!t[iN]) return;
    var v = parseFloat(t[iV]), b = parseFloat(t[iB]);
    cruda[t[iN].replace(/^(NGC|IC)(\d+)$/, function (_, c, d) { return c + ('000' + d).slice(c === 'IC' ? -4 : -4); })] =
      isFinite(v) ? v : (isFinite(b) ? b - 0.30 : NaN);
  });
});
function medida(f) { var c = cruda[f[0]]; return isFinite(c) && f[7] <= c + 0.05; }

console.log('Decisivas (filas Cl+N de ADR 0056):');
DECISIVAS.forEach(function (n) {
  var f = NEB.filter(function (x) { return x[0] === n; })[0];
  var R = radio(f), dentro = R >= R_MIN && R <= R_MAX && Math.abs(bGal(f[2], f[3])) <= B_MAX;
  console.log('  ' + n + '  R ' + R.toFixed(0) + '″  b ' + bGal(f[2], f[3]).toFixed(1) +
    '  mag ' + f[7] + '  cruda ' + cruda[f[0]] + '  cabe ' + P.ps1CabeEnParche(f) + '  ' + (dentro ? 'EN RÉGIMEN' : 'fuera de régimen'));
});

console.log('\nControl positivo: clase abierta, Dec > −30, cabe, magnitud de catálogo sin recortar,');
console.log('no medida con PS1, ' + R_MIN + ' ≤ R ≤ ' + R_MAX + '″, |b| ≤ ' + B_MAX + '°:');
var n = 0;
NEB.forEach(function (f) {
  if (ABIERTAS.indexOf(f[12]) < 0 || f[3] <= -30 || !P.ps1CabeEnParche(f)) return;
  if (MU_MEDIDA.indexOf(f[0]) >= 0 || !medida(f)) return;
  var R = radio(f), b = bGal(f[2], f[3]);
  if (R < R_MIN || R > R_MAX || Math.abs(b) > B_MAX) return;
  console.log('  ' + f[0] + ' (' + f[12] + ')  R ' + R.toFixed(0) + '″  b ' + b.toFixed(1) + '  mag ' + f[7]);
  n++;
});
console.log('  total: ' + n);

/* Control negativo: cúmulo abierto sin nebulosa con el campo Gaia de NGC 1931.
   Regla (ADR 0063): mapa/datos/cumulos_abiertos.csv, Dec > −30, |b| ≤ B_MAX,
   ninguna fila de nebulosas-datos.js (de cualquier clase) a < 30′, y en el
   círculo A = 183″ de NGC 1931: N(G < 19) entre 0,5× y 2× el de NGC 1931 y
   G más brillante a ±1,5 mag del de NGC 1931. Consulta Gaia DR3 en GAVO,
   caché en ./.tmp/785-gaia/. */
var fs = require('fs');
var DIR = path.join(RAIZ, '.tmp', '785-gaia'), A_AS = 1.27 * 144;
async function gaia(clave, ra, dec) {
  var fich = path.join(DIR, clave + '.json');
  if (fs.existsSync(fich)) return JSON.parse(fs.readFileSync(fich, 'utf8'));
  var q = 'SELECT phot_g_mean_mag FROM gaia.dr3lite WHERE DISTANCE(POINT(ra,dec),POINT(' + ra + ',' + dec +
    ')) < ' + (A_AS / 3600) + ' AND phot_g_mean_mag < 19';
  var txt;
  for (var i = 1; i <= 4; i++) {
    try {
      var r = await fetch('https://dc.g-vo.org/tap/sync', { method: 'POST', body: new URLSearchParams(
        { REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'csv', MAXREC: '200000', QUERY: q }) });
      txt = await r.text();
      if (r.ok && !/QUERY_STATUS" value="ERROR/.test(txt)) break;
    } catch (e) { if (i === 4) throw e; }
    await new Promise(function (ok) { setTimeout(ok, 4000 * i); });
  }
  var g = txt.trim().split(/\r?\n/).slice(1).map(Number).filter(isFinite);
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(fich, JSON.stringify(g));
  return g;
}
function sep(ra1, d1, ra2, d2) {
  var r = Math.PI / 180;
  return Math.acos(Math.min(1, Math.sin(d1 * r) * Math.sin(d2 * r) + Math.cos(d1 * r) * Math.cos(d2 * r) * Math.cos((ra1 - ra2) * r))) / r;
}
(async function () {
  var ref = await gaia('NGC1931', 82.85563, 34.24656);
  var nRef = ref.length, gRef = Math.min.apply(null, ref);
  console.log('\nControl negativo. NGC 1931 en A = ' + A_AS.toFixed(0) + '″: N(G<19) ' + nRef + ', G más brillante ' + gRef.toFixed(2));
  var cum = fs.readFileSync(path.join(RAIZ, 'mapa', 'datos', 'cumulos_abiertos.csv'), 'utf8').trim().split('\n').slice(1)
    .map(function (l) { var t = l.split(','); return [t[0], +t[2], +t[3]]; });
  var pasan = [];
  for (var k = 0; k < cum.length; k++) {
    var c = cum[k];
    if (c[2] <= -30 || Math.abs(bGal(c[1], c[2])) > B_MAX) continue;
    var neb = NEB.filter(function (f) { return sep(f[2], f[3], c[1], c[2]) < 0.5; });
    if (neb.length) { console.log('  ' + c[0] + '  fuera: nebulosa a < 30′ (' + neb.map(function (f) { return f[0]; }).join(' ') + ')'); continue; }
    var g = await gaia(c[0], c[1], c[2]), gmin = Math.min.apply(null, g);
    var ok = g.length >= 0.5 * nRef && g.length <= 2 * nRef && Math.abs(gmin - gRef) <= 1.5;
    console.log('  ' + c[0] + '  b ' + bGal(c[1], c[2]).toFixed(1) + '  N ' + g.length + '  Gmin ' + gmin.toFixed(2) + '  ' + (ok ? 'PASA' : 'no'));
    if (ok) pasan.push([c[0], Math.abs(Math.log(g.length / nRef))]);
  }
  console.log('  pasan ' + pasan.length + ': ' + pasan.map(function (x) { return x[0]; }).join(' '));
  pasan.sort(function (a, b) { return a[1] - b[1] || (a[0] < b[0] ? -1 : 1); });
  console.log('  juzgados (los 5 con N más cercano al de NGC 1931): ' + pasan.slice(0, 5).map(function (x) { return x[0]; }).join(' '));

  // w de NGC 1931: fracción del modelo exponencial (r_e 43,2″) dentro de R = 144″
  // que la máscara Gaia G ≤ 20 deja ver. Caso malo «sin corregir w».
  var Q = 'SELECT ra,dec,phot_g_mean_mag FROM gaia.dr3lite WHERE DISTANCE(POINT(ra,dec),POINT(82.85563,34.24656)) < ' +
    (204 / 3600) + ' AND phot_g_mean_mag <= 20';
  var fich = path.join(DIR, 'NGC1931_pos.json'), st;
  if (fs.existsSync(fich)) st = JSON.parse(fs.readFileSync(fich, 'utf8'));
  else {
    var t = await (await fetch('https://dc.g-vo.org/tap/sync', { method: 'POST', body: new URLSearchParams(
      { REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'csv', MAXREC: '200000', QUERY: Q }) })).text();
    st = t.trim().split(/\r?\n/).slice(1).map(function (l) { return l.split(',').map(Number); });
    fs.writeFileSync(fich, JSON.stringify(st));
  }
  var cd = Math.cos(34.24656 * Math.PI / 180), h = 43.2 / 1.678, tot = 0, val = 0;
  var D = st.map(function (e) { return [(e[0] - 82.85563) * cd * 3600, (e[1] - 34.24656) * 3600, Math.min(60, 1.1 * Math.pow(10, 0.4 * (22 - e[2]) / 3))]; });
  for (var x = -144; x <= 144; x++) for (var y = -144; y <= 144; y++) {
    var r = Math.hypot(x, y); if (r > 144) continue;
    var m = Math.exp(-r / h); tot += m;
    if (!D.some(function (d) { return Math.hypot(x - d[0], y - d[1]) < d[2]; })) val += m;
  }
  // Estrella central: fuente Gaia a < 5″ con G < m_cat + 0,75 ⇒ la magnitud es de la estrella
  for (var nombre of ['IC0063', 'NGC1952', 'M 1-67', 'NGC6853']) {
    var f = NEB.filter(function (x) { return x[0] === nombre; })[0];
    var t2 = await (await fetch('https://dc.g-vo.org/tap/sync', { method: 'POST', body: new URLSearchParams(
      { REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'csv', QUERY: 'SELECT phot_g_mean_mag FROM gaia.dr3lite WHERE DISTANCE(POINT(ra,dec),POINT(' +
        f[2] + ',' + f[3] + ')) < ' + (5 / 3600) + ' AND phot_g_mean_mag < ' + (f[7] + 0.75) }) })).text();
    var gs = t2.trim().split(/\r?\n/).slice(1);
    console.log('  ' + nombre + ': ' + (gs.length ? 'FUERA, estrella central G ' + (+gs[0]).toFixed(2) : 'sin estrella central') );
  }
  // Revisión de b583632 (huecos 4, 10, 2): cifras para el cierre.
  async function tap(q, nombre) {
    var fi = path.join(DIR, nombre + '.json');
    if (fs.existsSync(fi)) return JSON.parse(fs.readFileSync(fi, 'utf8'));
    var tx = await (await fetch('https://dc.g-vo.org/tap/sync', { method: 'POST', body: new URLSearchParams(
      { REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'csv', MAXREC: '200000', QUERY: q }) })).text();
    var fl = tx.trim().split(/\r?\n/).slice(1).map(function (l) { return l.split(',').map(function (v) { return v === '' ? null : +v; }); });
    fs.writeFileSync(fi, JSON.stringify(fl));
    return fl;
  }
  function gV(x) { return x == null || !(x > -0.5 && x < 5) ? null : -0.02704 + 0.01424 * x - 0.2156 * x * x + 0.01426 * x * x * x; }
  var e1931 = await tap('SELECT ra,dec,phot_g_mean_mag,phot_bp_mean_mag,phot_rp_mean_mag FROM gaia.dr3lite WHERE ' +
    'DISTANCE(POINT(ra,dec),POINT(82.85563,34.24656)) < ' + (144 / 3600) + ' AND phot_g_mean_mag < 20', 'NGC1931_R_g20');
  var Lin = 0, est19 = [];
  e1931.forEach(function (e) {
    if (e[2] >= 19) return;
    var c = gV(e[3] != null && e[4] != null ? e[3] - e[4] : null), L = Math.pow(10, -0.4 * (c == null ? e[2] : e[2] - c));
    Lin += L; est19.push([(e[0] - 82.85563) * cd * 3600, (e[1] - 34.24656) * 3600, L]);
  });
  console.log('\nNGC 1931: L_in(R = 144″, G < 19) / L_ancla(V 10,1) = ' + (Lin / Math.pow(10, -0.4 * 10.1)).toFixed(3));
  // Sesgo por nebulosa concentrada en las estrellas: modelo ∝ Σ L_i/(d² + 10″²) en vez de la exponencial.
  var totC = 0, valC = 0;
  for (var x2 = -144; x2 <= 144; x2 += 2) for (var y2 = -144; y2 <= 144; y2 += 2) {
    if (Math.hypot(x2, y2) > 144) continue;
    var mc = 0; est19.forEach(function (e) { mc += e[2] / ((x2 - e[0]) * (x2 - e[0]) + (y2 - e[1]) * (y2 - e[1]) + 100); });
    totC += mc;
    if (!D.some(function (d) { return Math.hypot(x2 - d[0], y2 - d[1]) < d[2]; })) valC += mc;
  }
  console.log('  w con nebulosa ∝ Σ L_i/(d² + 10″²): ' + (valC / totC).toFixed(3) + ' → sesgo hacia más débil ' +
    (2.5 * Math.log10((val / tot) / (valC / totC))).toFixed(2) + ' mag');
  var n1920 = function (fl) { return fl.filter(function (e) { return e[2] >= 19 && e[2] < 20; }).length; };
  var ref1920 = n1920(e1931);
  console.log('  N(19 ≤ G < 20) a < 144″: NGC 1931 ' + ref1920);
  for (var cj of pasan.slice(0, 5)) {
    var tc = cum.filter(function (x) { return x[0] === cj[0]; })[0];
    var fc = await tap('SELECT ra,dec,phot_g_mean_mag FROM gaia.dr3lite WHERE DISTANCE(POINT(ra,dec),POINT(' + tc[1] + ',' + tc[2] +
      ')) < ' + (144 / 3600) + ' AND phot_g_mean_mag < 20', cj[0] + '_R_g20');
    var r1920 = n1920(fc) / ref1920;
    console.log('  ' + cj[0] + ': N(19–20) ' + n1920(fc) + ' (× ' + r1920.toFixed(2) + ') → ' + (r1920 >= 0.5 && r1920 <= 2 ? 'sigue' : 'FUERA'));
  }
  console.log('\nNGC 1931: ' + st.length + ' fuentes G ≤ 20 a < 204″; w = ' + (val / tot).toFixed(3) +
    '; sin corregir w, Δ = ' + (2.5 * Math.log10(tot / val)).toFixed(2));
})();
