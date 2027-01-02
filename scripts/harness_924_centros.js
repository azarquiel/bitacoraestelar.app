#!/usr/bin/env node
'use strict';
/* #924: el centro de quince galaxias, puesto en su núcleo. La regla, los listones y los controles son del
   prerregistro simulador_ocular/docs/adr/0074-preregistro-el-centro-de-una-galaxia-va-en-su-nucleo.md y de su
   enmienda, el 0077; aquí no se decide nada: cada modo escribe una tabla y dice qué sale de ella.

     node scripts/harness_924_centros.js posiciones   F, HyperLEDA, NED e ICRF2 (regla 1); escribe el fixture de F
     node scripts/harness_924_centros.js estrella     ¿es F una estrella? (regla 2, Gaia DR3)
     node scripts/harness_924_centros.js simetria     el centro según la foto y NGC 3313 (regla 3)
     node scripts/harness_924_centros.js nucleo       luz que pierden los 2″ de F (regla 4)

   --catalogo <galaxias-datos.js>  otro catálogo (el de antes); --dso <dir>  otras fichas publicadas (con su
   manifiesto.js); --gaia <carpeta>  en `nucleo`, deja ahí el gaia.json que lee spike_915_catalogo.js.
   Las distancias al RC3 de `posiciones` y la rejilla de `simetria` piden el catálogo de antes.
   Red: NODE_USE_ENV_PROXY=1 dentro del sandbox. Caché: PS1_HARNESS_DIR. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), v8 = require('v8');
const RAIZ = path.join(__dirname, '..');
const op = n => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : path.resolve(process.argv[i + 1]); };
require('./lib_lienzo_software.js').instalar();
['resources/js/bitacora-gaia-color.js', 'resources/js/bitacora-gaia-render.js', 'resources/js/bitacora-ps1.js',
  'resources/js/bitacora-png16.js', 'simulador_ocular/resources/js/galaxias-datos.js',
  'simulador_ocular/resources/js/nebulosas-datos.js', 'simulador_ocular/resources/js/dso-texturas-datos.js']
  .forEach(f => require(path.resolve(RAIZ, f)));
const R = window.BitacoraGaiaRender, P = window.BitacoraPS1, PS1 = P.cfg;
const L = require('./lib_parche_produccion.js')(R), B = require('./lib_bajar_parche.js')(R);
const PUB = require('./lib_parche_publicado.js')(RAIZ, P, window.BitacoraPNG16, op('dso') ? [op('dso')] : []);
if (op('catalogo')) require(op('catalogo'));   // después de las librerías: lib_banco_dso.js carga el del repo encima
const CAT = P.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);
if (op('catalogo')) {                          // ya pasó: la opción no hacía nada y se medía el del repo sin aviso
  const w = {}; new Function('window', fs.readFileSync(op('catalogo'), 'utf8'))(w);
  require('assert').ok(JSON.stringify(window.BITACORA_GALAXIAS) === JSON.stringify(w.BITACORA_GALAXIAS), 'el catálogo en uso no es el de --catalogo');
}
const FIXTURE = path.join(RAIZ, 'scripts/fixtures/gaia/nucleos_924.csv');

// [alt del catálogo, G de F, distancia de F al RC3 en ″]: tabla del #924 y, en las dos últimas de las catorce, posthoc.txt.
const QUINCE = [['UGC 6132', 13.37, 4.6], ['UGC 9149', 14.39, 7.6], ['UGC 7166', 13.37, 8.5], ['UGC 3973', 15.19, 7.4],
  ['UGC 2669', 14.24, 4.8], ['UGC 4645', 14.96, 5.3], ['UGC 2188', 14.99, 7.6], ['UGC 7786', 14.47, 4.6],
  ['UGC 5318', 15.19, 5.2], ['UGC 1935', 15.08, 8.2], ['UGC 6150', 15.10, 7.6], ['UGC 2847', 15.00, 7.3],
  ['UGC 6985', 16.2, 4.9], ['UGC 4091', 16.1, 6.1], ['ESO 501- 50', 13.72, 4.5]];
const DUDOSA = 'ESO 501- 50', DEBILES = ['UGC 6985', 'UGC 4091'], ACTIVAS = ['UGC 7166', 'UGC 9149', 'UGC 2669', 'UGC 6132'];
const FUERA = 'UGC 4091', DE_ICRF2 = ['UGC 6132', 'UGC 2669'];      // ADR 0077: la F de NGC 2470 es una estrella; las dos que mueve ICRF2
const TOLERANCIA = 2, RAD = Math.PI / 180;

const gals = QUINCE.map(([alt, G, d]) => {
  const id = window.BITACORA_GALAXIAS.findIndex(f => f[1] === alt), f = window.BITACORA_GALAXIAS[id];
  if (!f) throw new Error('no está en el catálogo: ' + alt);
  return { id, f, alt, G, d, nombre: f[0] || f[1], g: L.galDeFila(f) };
});
const distAs = (ra1, dec1, ra2, dec2) => Math.hypot((((ra1 - ra2 + 540) % 360) - 180) * Math.cos(dec2 * RAD), dec1 - dec2) * 3600;
const espera = ms => new Promise(s => setTimeout(s, ms));
async function insiste(f, n = 6) {
  for (let k = 1; ; k++) { try { return await f(); } catch (e) { if (k === n) throw e; await espera(4000); } }
}
async function cache(nombre, f) {
  const ruta = path.join(B.dir, '924_' + crypto.createHash('sha256').update(nombre).digest('hex').slice(0, 20));
  if (fs.existsSync(ruta)) return v8.deserialize(fs.readFileSync(ruta));
  const r = await insiste(f);
  fs.writeFileSync(ruta, v8.serialize(r));
  return r;
}
const TOPE = 200000;                          // la ESA corta en 50.000 sin avisar si no va MAXREC (#896)
// La ESA y, si no contesta, un espejo del mismo catálogo: GAVO para DR4 y ARI para DR3.
async function primero(urls, f) {
  let fallo;
  for (const u of urls) { try { const r = await f(u); console.error('  [' + new URL(u).host + ']'); return r; } catch (e) { fallo = e; } }
  throw fallo;
}
const gaia = adql => cache(adql, () => primero(['https://gea.esac.esa.int/tap-server/tap/sync',
  /gaiadr4/.test(adql) ? 'https://dc.g-vo.org/tap/sync' : 'https://gaia.ari.uni-heidelberg.de/tap/sync'], async url => {
  const r = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(30000), body: new URLSearchParams({ REQUEST: 'doQuery',
    LANG: 'ADQL', FORMAT: 'json', MAXREC: TOPE, QUERY: /g-vo/.test(url) ? adql.replace('gaiadr4.gaia_source', 'gaia.dr4lite') : adql }) });
  if (!r.ok) throw new Error('Gaia HTTP ' + r.status);
  const filas = (await r.json()).data;
  if (!Array.isArray(filas)) throw new Error('Gaia sin tabla');
  if (filas.length >= TOPE || filas.length === 50000) throw new Error('consulta de Gaia cortada en ' + filas.length + ' filas');
  return filas;
}));
const cono = (ra, dec, grados) => "1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS'," + ra + ',' + dec + ',' + grados + '))';

/* ---- Regla 1 ---- */
const sexa = (t, horas) => {                  // «hh mm ss.s» o grados → grados
  const c = String(t).trim().split(/[\s:]+/), s = /^-/.test(c[0]) ? -1 : 1;
  return c.length < 3 ? +t : s * (Math.abs(+c[0]) + c[1] / 60 + c[2] / 3600) * (horas ? 15 : 1);
};
const dos = v => String(v).padStart(2, '0');
function redondea(ra, dec) {                  // a 0,1 s y 1″, como va en posiciones_hyperleda.tsv
  const t = Math.round(ra / 15 * 36000), a = Math.round(Math.abs(dec) * 3600), s = dec < 0 ? '-' : '+';
  const txt = [dos(Math.floor(t / 36000)) + ' ' + dos(Math.floor(t / 600) % 60) + ' ' + ((t % 600) / 10).toFixed(1).padStart(4, '0'),
    s + dos(Math.floor(a / 3600)) + ' ' + dos(Math.floor(a / 60) % 60) + ' ' + dos(a % 60)];
  return { ra: t / 36000 * 15, dec: (dec < 0 ? -1 : 1) * a / 3600, txt };
}
const vizier = (tabla, resto) => cache('vizier|' + tabla + resto, () => primero(['https://vizier.idia.ac.za', 'https://vizier.china-vo.org'], async url => {
  const r = await fetch(url + '/viz-bin/asu-tsv?-source=' + tabla + resto, { signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('VizieR HTTP ' + r.status);
  const t = await r.text(), lin = t.split('\n').filter(l => l && l[0] !== '#').map(l => l.split('\t').map(c => c.trim()));
  if (!/^#Column/m.test(t)) throw new Error('VizieR sin tabla: ' + tabla + resto);   // con #Column y sin filas, es que no hay ninguna
  return !lin.length ? [] : lin.slice(3).map(l => Object.fromEntries(lin[0].map((c, i) => [c, l[i]])));
}));
const ned = pgc => cache('ned|' + pgc, async () => {
  const r = await fetch('https://ned.ipac.caltech.edu/srs/ObjectLookup?json=' + encodeURIComponent(JSON.stringify({ name: { v: 'PGC ' + pgc } })),
    { signal: AbortSignal.timeout(60000) });
  if (!r.ok) throw new Error('NED HTTP ' + r.status);
  const j = await r.json();
  if (!j.Preferred || !j.Preferred.Position) throw new Error('NED sin posición: ' + JSON.stringify(j).slice(0, 200));
  return j.Preferred;
});

const conoV = (g, as) => '&-c=' + encodeURIComponent(g.ra + (g.dec < 0 ? ' ' : ' +') + g.dec) + '&-c.rs=' + as;

async function posiciones() {
  const fix = ['# Fuente de Gaia DR4 del núcleo de cada galaxia (F del ADR 0074; la de NGC 3313 está sin decidir y la de NGC 2470, UGC 4091, es una estrella: ADR 0077). Lo escribe scripts/harness_924_centros.js posiciones', 'alt,ra,dec,G'];
  console.log('galaxia       PGC     F: G, ″ al RC3   HyperLEDA (redondeada)        ″ a F   NED (redondeada)              ″ a F   RefCode NED           ICRF2 (redondeada)            ″ a F   se escribe');
  const todas = await gaia('SELECT ra, dec, phot_g_mean_mag FROM gaiadr4.gaia_source WHERE ' + gals.map(o => cono(o.g.ra, o.g.dec, 15 / 3600)).join(' OR '));
  const una = async o => {
    const cerca = todas.filter(e => Math.abs(e[2] - o.G) <= 0.1 && Math.abs(distAs(e[0], e[1], o.g.ra, o.g.dec) - o.d) <= 0.15);
    if (cerca.length !== 1) return o.nombre.padEnd(13) + ' F no es única: ' + cerca.length + ' fuentes';
    const F = cerca[0];
    o.linea = [o.alt, F[0].toFixed(7), F[1].toFixed(7), F[2].toFixed(3)].join();
    const rc3 = (await vizier('VII/155/rc3', '&-out=PGC,name,altname' + conoV(o.g, 5)));
    if (rc3.length !== 1) return o.nombre.padEnd(13) + ' el RC3 da ' + rc3.length + ' filas';
    const pgc = rc3[0].PGC.replace(/\D/g, '');
    const fuentes = await Promise.all([
      vizier('VII/237/pgc', '&-out=PGC,RAJ2000,DEJ2000&PGC=' + pgc).then(l => l.length ? { ra: sexa(l[0].RAJ2000, true), dec: sexa(l[0].DEJ2000) } : { hay: 0 }),
      ned(pgc).then(p => ({ ra: p.Position.RA, dec: p.Position.Dec, ref: p.Position.RefCode || '' })),
      vizier('I/323/icrf2', '&-out=RAJ2000,DEJ2000' + conoV(o.g, 15)).then(l => l.length === 1 ? { ra: sexa(l[0].RAJ2000, true), dec: sexa(l[0].DEJ2000) } : { hay: l.length })
    ].map(p => p.then(e => { if ('hay' in e) return { txt: [e.hay + ' fuentes', ''], d: Infinity }; const q = redondea(e.ra, e.dec); return Object.assign(q, { ref: e.ref, d: distAs(q.ra, q.dec, F[0], F[1]) }); },
      e => ({ txt: [e.message.slice(0, 26), ''], d: Infinity, falla: true }))));
    const [h, n, i] = fuentes, nVale = n.d <= TOLERANCIA && parseInt(n.ref, 10) < 2016;
    const e = h.falla || n.falla || i.falla ? 'REPETIR' : h.d <= TOLERANCIA ? 'HyperLEDA'   // un servicio caído no es un «no cumple»
      : nVale ? 'NED' : i.d <= TOLERANCIA && o.alt !== DUDOSA && o.alt !== FUERA ? 'ICRF2' : 'NINGUNA';
    return (o.nombre.padEnd(13) + ' ' + pgc.padEnd(7) + ' ' + F[2].toFixed(2) + ' ' + distAs(F[0], F[1], o.g.ra, o.g.dec).toFixed(2).padStart(6) + '      ' +
      h.txt.join(' ').padEnd(29) + ' ' + h.d.toFixed(2).padStart(5) + '   ' + n.txt.join(' ').padEnd(29) + ' ' + n.d.toFixed(2).padStart(5) + '   ' +
      (n.ref || 'sin RefCode').padEnd(20) + '  ' + i.txt.join(' ').padEnd(29) + ' ' + i.d.toFixed(2).padStart(5).replace('Infinity', '    —') + '   ' + e);
  };
  for (let i = 0; i < gals.length; i += 5) (await Promise.all(gals.slice(i, i + 5).map(una))).forEach(l => console.log(l));
  gals.forEach(o => { if (o.linea) fix.push(o.linea); });
  if (fix.length !== gals.length + 2) throw new Error('faltan núcleos: el fixture se queda como estaba');
  fs.writeFileSync(FIXTURE, fix.join('\n') + '\n');
}
function leeF() {
  const m = new Map(fs.readFileSync(FIXTURE, 'utf8').trim().split('\n').filter(l => l[0] !== '#').slice(1).map(l => l.split(',')).map(c => [c[0], c.slice(1).map(Number)]));
  gals.forEach(o => { o.F = m.get(o.alt); });
  return gals;
}

/* ---- Regla 2 ---- */
const COLS = 'ra, dec, phot_g_mean_mag, astrometric_params_solved, ruwe, parallax_over_error, pmra, pmdec, pmra_error, pmdec_error, pmra_pmdec_corr';
function clase(e) {
  const [, , , par, ruwe, plx, a, d, sa, sd, c] = e;
  const S = Math.sqrt(((a / sa) ** 2 - 2 * c * (a / sa) * (d / sd) + (d / sd) ** 2) / (1 - c * c));   // S² = μᵀ C⁻¹ μ
  const juzga = (par === 31 || par === 95) && ruwe !== null && ruwe < 1.4;
  return { S, clase: !juzga ? 'sin dato' : plx >= 5 || S >= 5 ? 'estrella' : 'quieta' };
}
async function estrella() {
  console.log('galaxia        G DR3   parám.  RUWE    paralaje/error    S      F es');
  const sale = {};
  for (const o of leeF()) {
    const e = (await gaia('SELECT ' + COLS + ' FROM gaiadr3.gaia_source WHERE ' + cono(o.F[0], o.F[1], 0.5 / 3600)))
      .filter(x => Math.abs(x[2] - o.F[2]) <= 0.5).sort((a, b) => distAs(a[0], a[1], o.F[0], o.F[1]) - distAs(b[0], b[1], o.F[0], o.F[1]))[0];
    const c = e ? clase(e) : { S: NaN, clase: 'sin dato' }, n = (v, d) => (v === null || v === undefined || v !== v ? '—' : v.toFixed(d));
    sale[o.alt] = c.clase;
    console.log(o.nombre.padEnd(13) + ' ' + (e ? n(e[2], 2).padStart(6) + ' ' + String({ 3: 2, 31: 5, 95: 6 }[e[3]]).padStart(6) + '   ' + n(e[4], 2).padStart(6) + ' ' + n(e[5], 1).padStart(12) + ' ' + n(c.S, 1).padStart(9) : '  no hay fuente en DR3'.padEnd(46)) + '    ' + c.clase);
  }
  const campo = (await Promise.all(gals.map(o => gaia('SELECT ' + COLS + ' FROM gaiadr3.gaia_source WHERE phot_g_mean_mag BETWEEN 13 AND 16.5 AND ' + cono(o.g.ra, o.g.dec, 600 / 3600))
    .then(l => l.filter(e => distAs(e[0], e[1], o.g.ra, o.g.dec) >= 60))))).flat();
  const buenas = campo.filter(e => e[4] !== null && e[4] < 1.4), si = buenas.filter(e => clase(e).clase === 'estrella').length;
  const pos = buenas.length >= 100 && si >= 0.9 * buenas.length;
  const neg = ACTIVAS.every(a => sale[a] !== 'estrella') && ACTIVAS.filter(a => sale[a] === 'quieta').length >= 2;
  console.log('\nControl positivo: ' + si + ' de ' + buenas.length + ' estrellas de campo salen «estrella» (' + (100 * si / buenas.length).toFixed(1) + ' %; listón, 90 % de 100 o más): ' + (pos ? 'pasa' : 'FALLA') +
    '\n  con RUWE ≥ 1,4 o sin él: ' + (campo.length - buenas.length) + ' de ' + campo.length + ' (' + (100 * (1 - buenas.length / campo.length)).toFixed(1) + ' %)' +
    '\nControl negativo: ' + ACTIVAS.map(a => a + ' ' + sale[a]).join(', ') + ': ' + (neg ? 'pasa' : 'FALLA') + '\nLa regla 2 ' + (pos && neg ? 'juzga' : 'NO juzga'));
}

/* ---- Fotos y estrellas de campo, como en producción ---- */
const foto = o => (P.ps1FilaTextura(o.nombre) || [])[1] === 'imagen' ? PUB.fuenteProduccion(o.f)
  : cache(['hips', o.g.ra, o.g.dec, o.g.ladoArcmin, PS1.banda].join('|'), () =>
    B._interno.bajarHips(o.g.ra, o.g.dec, o.g.ladoArcmin, P.ps1SalidaParche(o.g.ladoArcmin), PS1.banda, true));
const campoDe = o => gaia('SELECT ra, dec, phot_g_mean_mag FROM gaiadr4.gaia_source WHERE phot_g_mean_mag <= ' + PS1.mascaraProf + ' AND ' +
  cono(o.g.ra, o.g.dec, Math.max(o.g.ladoArcmin * 0.75 / 60, P.ps1MedidasHalo(o.g, P.ps1ComponentesSersic(o.g)).aArcmin / 120)))
  .then(l => l.sort((a, b) => a[2] - b[2]));
const cieloDe = F => isFinite(F.cieloVecino) ? F.cieloVecino : P.ps1Cielo(F.datos, F.ancho, F.alto);
const enPixel = (F, g, e) => P.ps1EstrellasEnPixeles(F, g, [e])[0];

/* ---- Regla 3 ---- */
/* Centro de simetría a 180° en ″ (este, norte) del centro del catálogo. `tapa`: [{x, y, r en ″}]. */
function centro(F, a, I, tapa) {
  const px = Math.hypot(a.xn, a.yn), J = Float64Array.from(I);
  tapa.forEach(t => {
    const m = Math.ceil(t.r * px) + 1;
    for (let y = Math.max(0, Math.floor(t.y) - m); y <= Math.min(F.alto - 1, t.y + m); y++) {
      for (let x = Math.max(0, Math.floor(t.x) - m); x <= Math.min(F.ancho - 1, t.x + m); x++) if (Math.hypot(x - t.x, y - t.y) <= t.r * px) J[y * F.ancho + x] = NaN;
    }
  });
  const lee = (x, y) => {                     // bilineal; NaN si falta alguno de los cuatro
    const x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0, v = y - y0, i = y0 * F.ancho + x0;
    if (x0 < 0 || y0 < 0 || x0 + 1 >= F.ancho || y0 + 1 >= F.alto) return NaN;
    return (J[i] * (1 - u) + J[i + 1] * u) * (1 - v) + (J[i + F.ancho] * (1 - u) + J[i + F.ancho + 1] * u) * v;
  };
  const ds = [], M = Math.ceil(20 * px);
  for (let j = 0; j <= M; j++) for (let i = j ? -M : 1; i <= M; i++) { const r = Math.hypot(i, j) / px; if (r >= 5 && r <= 20) ds.push([i, j]); }
  let mejor = { q: Infinity };
  for (let n = -8; n <= 8; n += 0.25) {
    for (let e = -8; e <= 8; e += 0.25) {
      if (Math.hypot(e, n) > 8) continue;
      const cx = a.cx + a.xe * e + a.xn * n, cy = a.cy + a.ye * e + a.yn * n;
      let dif = 0, sum = 0;
      for (const [i, j] of ds) { const p = lee(cx + i, cy + j), q = lee(cx - i, cy - j); if (p === p && q === q) { dif += Math.abs(p - q); sum += p + q; } }
      if (sum > 0 && dif / sum < mejor.q) mejor = { q: dif / sum, e, n, x: cx, y: cy };
    }
  }
  return mejor;
}
async function simetria() {
  const prep = async o => {
    const F = await foto(o), est = await campoDe(o), a = P.ps1AfinParche(F, o.g), cielo = cieloDe(F), f = enPixel(F, o.g, o.F);
    const I = Float64Array.from(F.datos, v => v - cielo), otras = P.ps1EstrellasEnPixeles(F, o.g, est.filter(e => distAs(e[0], e[1], o.F[0], o.F[1]) > 0.3));
    return { F, est, a, I, f, px: Math.hypot(a.xn, a.yn), otras: otras.map(e => ({ x: e.x, y: e.y, r: 3 })) };
  };
  const lejos = (c, p) => Math.hypot(c.x - p.f.x, c.y - p.f.y) / p.px;
  let bien = 0, debiles = 0, falsas = 0, pruebas = 0;
  console.log('Controles de C (″ de C a F)\ngalaxia        F tapada   estrella de G 13,72 a 4,5″ al N, S, E y O');
  for (const o of leeF().filter(x => x.alt !== DUDOSA)) {
    const p = await prep(o), d = lejos(centro(p.F, p.a, p.I, p.otras.concat({ x: p.f.x, y: p.f.y, r: 5 })), p), linea = [];
    if (d <= TOLERANCIA) { bien++; if (DEBILES.includes(o.alt)) debiles++; }
    const m = L.montar(p.F, o.g, p.est.filter(e => distAs(e[0], e[1], o.F[0], o.F[1]) > 0.3), CAT);   // F cuenta como galaxia, no como estrella
    let hi = -1, lo = -1;                     // k: la escala del anclaje, de dos píxeles de la foto anclada
    m.datos.forEach((v, i) => { if (v > 0) { if (hi < 0 || v > m.datos[hi]) hi = i; if (lo < 0 || v < m.datos[lo]) lo = i; } });
    const k = (m.datos[hi] - m.datos[lo]) / (m.limpio[hi] - m.limpio[lo]);
    const s = PS1.seeingAs / (2 * Math.sqrt(Math.pow(2, 2 / 3) - 1)), A = Math.pow(10, -0.4 * 13.72) / (2 * Math.PI * s * s * k);
    for (const [e, n] of [[0, 4.5], [0, -4.5], [4.5, 0], [-4.5, 0]]) {
      const x = p.f.x + p.a.xe * e + p.a.xn * n, y = p.f.y + p.a.ye * e + p.a.yn * n;
      const I = p.I.map((v, i) => v + A * Math.pow(1 + (((i % p.F.ancho) - x) ** 2 + (Math.floor(i / p.F.ancho) - y) ** 2) / (p.px * s) ** 2, -1.5));
      const q = lejos(centro(p.F, p.a, I, p.otras.concat({ x: p.f.x, y: p.f.y, r: 3 }, { x, y, r: 5 })), p);
      pruebas++; if (q <= TOLERANCIA) falsas++;
      linea.push(q.toFixed(2).padStart(6));
    }
    console.log(o.nombre.padEnd(13) + ' ' + d.toFixed(2).padStart(7) + '   ' + linea.join(' '));
  }
  const c1 = bien >= 12 && debiles === 2, c2 = falsas >= 0.85 * pruebas;
  console.log('F es el núcleo: ' + bien + ' de 14 a 2,0″ o menos (listón, 12 y las dos débiles; débiles, ' + debiles + '): ' + (c1 ? 'pasa' : 'FALLA') +
    '\nF no es el núcleo: ' + falsas + ' de ' + pruebas + ' (' + (100 * falsas / pruebas).toFixed(0) + ' %; listón, 85 %): ' + (c2 ? 'pasa' : 'FALLA'));
  if (!c1 || !c2) { console.log('C NO juzga: NGC 3313 va al caso 4, sin decidir'); return; }
  const o = gals.find(x => x.alt === DUDOSA), p = await prep(o), c = centro(p.F, p.a, p.I, p.otras.concat({ x: p.f.x, y: p.f.y, r: 5 }));
  const ra = o.g.ra + c.e / 3600 / Math.cos(o.g.dec * RAD), dec = o.g.dec + c.n / 3600;
  console.log('\nNGC 3313: C a ' + lejos(c, p).toFixed(2) + '″ de F y a ' + Math.hypot(c.e, c.n).toFixed(2) + '″ del centro del RC3, en ' + redondea(ra, dec).txt.join(' ') + ' (' + ra.toFixed(5) + ', ' + dec.toFixed(5) + ')');
}

/* ---- Regla 4 ---- */
/* Luz media y máximo de `p.limpio`, sin cielo, a 2″ o menos de F, en los píxeles con dato de `ref`. */
function luz(p, ref, cielo, f) {
  const px = Math.hypot(p.afin.xn, p.afin.yn); let s = 0, n = 0, max = 0;
  ref.limpio.forEach((r, i) => {
    if (r !== r || Math.hypot((i % p.ancho) - f.x, Math.floor(i / p.ancho) - f.y) > 2 * px) return;
    const v = p.limpio[i] - cielo;
    n++; if (v === v) { s += v; max = Math.max(max, v); }
  });
  return { media: s / n, max };
}
async function nucleo() {
  const m80 = R.magLimite({ apertura: 80, aumentos: 30, transmision: 0.8, sqm: 21.5, pupilaOjo: 7 });     // el del #915
  const m300 = R.magLimite({ apertura: 300, aumentos: 300, sqm: 21.5, pupilaOjo: 7 });                    // el del #869
  const m120 = R.magLimite({ apertura: 300, aumentos: 120, transmision: 0.8, sqm: 21.5, pupilaOjo: 7 });   // el de la regla 5
  console.log('galaxia        equipo         llega a G   F al centro     P       pico   P nula   listón 5 %\n');
  const json = []; let mal = 0;
  for (const o of leeF().filter(x => x.alt !== FUERA && (x.alt !== DUDOSA || distAs(x.F[0], x.F[1], x.g.ra, x.g.dec) <= PS1.centroGalaxiaAs))) {
    const F = await foto(o), est = await campoDe(o), cielo = cieloDe(F), f = enPixel(F, o.g, o.F);
    est.forEach(e => json.push([o.id, ...e]));
    const px = P.ps1AfinParche(F, o.g), esc = Math.hypot(px.xn, px.yn);
    const toca = P.ps1EstrellasEnPixeles(F, o.g, est).filter(e => Math.hypot(e.x - f.x, e.y - f.y) / esc - e.rAs <= 2);
    const lejanas = est.filter((e, i) => !toca.some(t => t.i === i));
    const mide = (lista, mlim) => {
      const ref = L.montar(F, o.g, lista, CAT), p = L.montar(F, o.g, lista, CAT, mlim), a = luz(p, ref, cielo, f), b = luz(ref, ref, cielo, f);
      return { P: 1 - a.media / b.media, pico: a.max / b.max };
    };
    for (const [eq, mlim] of [['80mm 30x', m80]].concat(DEBILES.includes(o.alt) ? [['300mm 300x', m300]] : DE_ICRF2.includes(o.alt) ? [['300mm 120x', m120]] : [])) {
      const m = mide(est, mlim), nula = mide(lejanas, mlim), otras = toca.filter(t => distAs(est[t.i][0], est[t.i][1], o.F[0], o.F[1]) > 0.3 && t.g > mlim);
      const juzga = Math.abs(nula.P) <= 0.01, pasa = juzga && m.P < 0.05;
      if (!pasa) mal++;
      console.log(o.nombre.padEnd(13) + ' ' + eq.padEnd(12) + ' ' + mlim.toFixed(2).padStart(9) + ' ' + distAs(o.F[0], o.F[1], o.g.ra, o.g.dec).toFixed(2).padStart(11) + '″ ' + (100 * m.P).toFixed(1).padStart(7) + ' % ' +
        (100 * m.pico).toFixed(0).padStart(5) + ' % ' + (100 * nula.P).toFixed(2).padStart(6) + ' %   ' + (pasa ? 'pasa' : juzga ? 'NO PASA' : 'NO JUZGA: la nula no cumple') +
        (otras.length ? '  otras que tocan los 2″: ' + otras.map(t => 'G ' + t.g.toFixed(1) + ' a ' + distAs(est[t.i][0], est[t.i][1], o.g.ra, o.g.dec).toFixed(1) + '″ del centro').join(', ') : ''));
    }
  }
  console.log('\n' + mal + ' filas no pasan o no juzgan');
  if (op('gaia')) fs.writeFileSync(path.join(op('gaia'), 'gaia.json'), JSON.stringify(json));
}

const modo = { posiciones, estrella, simetria, nucleo }[process.argv[2]];
if (!modo) { console.error('modo: posiciones | estrella | simetria | nucleo'); process.exit(2); }
modo().catch(e => { console.error(e); process.exit(1); });
