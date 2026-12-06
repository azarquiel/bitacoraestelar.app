#!/usr/bin/env node
/* Fotometría PS1 de una fila de catálogo contra el modelo con el que se pinta
   (ADR 0046, #701). Para cada objeto:

     Δ = μ_PS1 − μ_modelo, en mag/″², donde
       μ_PS1    = mediana de los píxeles de PS1 g dentro de r < r_e, con TODAS las
                  estrellas de Gaia quitadas (escena nula) y el cielo restado; el
                  cielo es la misma mediana en el vacío NORTE de L3 (ADR 0045):
                  Dec + k lados, primer k de 3 a 6 con los dos vacíos limpios.
                  Punto cero de un stack de PS1: 25 + 2,5·log10(EXPTIME), cada
                  recorte con el suyo. Recorte NATIVO (0,25″/px) de una sola
                  skycell, de lado 2·r_e, con WCS (`wcs=1`).
       μ_modelo = mediana de ps1PerfilEnParche (el modelo de producción de la
                  fila: magnitud, r_e, n, b/a, PA) sobre los MISMOS píxeles.

   Δ no depende de la magnitud de la fila más que por un desplazamiento: si la
   fila fuese Δ mag más débil, el modelo coincidiría con PS1. Δ < 0 = PS1 más
   brillante que el modelo; Δ > 0 = el modelo pinta de más.

   Objeto NO MEDIBLE si dentro de r < r_e hay menos del 70 % de píxeles válidos
   (objeto o vacío), o no hay vacío limpio.

   Uso:  node scripts/harness_hii_fotometria.js NOMBRE…        (galaxias: 'NGC 5194')
         node scripts/harness_hii_fotometria.js --json f.json NOMBRE…
         node scripts/harness_hii_fotometria.js --juicio galaxias.json hii.json
           → M1 (mín. 30 galaxias medibles, σ_MAD ≤ 0,45), M1b (|pendiente Δ/log10 r_e|
             ≤ 0,47), M1c (|pendiente Δ/μ_modelo| ≤ 0,114), y por fila HII: dentro
             del rango de μ_PS1 y de r_e de las galaxias medibles, y mag nueva =
             mag + (Δ − δ_gal) con el suelo de μ_e = 20,0 (ADR 0046). */
'use strict';

var fs = require('fs'), path = require('path'), os = require('os'), https = require('https');
var RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js'));
var PS1 = window.BitacoraPS1, CFG = PS1.cfg;
var CAT = PS1.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);
var CACHE = process.env.BITACORA_FOT_DIR || path.join(os.tmpdir(), 'bitacora-fot-701');
fs.mkdirSync(CACHE, { recursive: true });

var VALIDOS_MIN = 0.70, DESPLAZ = 3, DESPLAZ_MAX = 6, DEC_MIN_PS1 = -30, ESCALA = 0.25;

var args = process.argv.slice(2), iJ = args.indexOf('--json');
var iJuicio = args.indexOf('--juicio');
if (iJuicio >= 0) { juicio(JSON.parse(fs.readFileSync(args[iJuicio + 1], 'utf8')), JSON.parse(fs.readFileSync(args[iJuicio + 2], 'utf8'))); process.exit(0); }

/* Pendiente de Theil-Sen: mediana de las pendientes de todos los pares (robusta
   a atípicos; ADR 0046, cierre de la revisión de f75ec25). */
function pendiente(xs, ys) {
  var p = [];
  for (var i = 0; i < xs.length; i++) for (var j = i + 1; j < xs.length; j++)
    if (xs[j] !== xs[i]) p.push((ys[j] - ys[i]) / (xs[j] - xs[i]));
  return mediana(p);
}
/* autocomprobación: recta exacta con un atípico enorme */
if (Math.abs(pendiente([1, 2, 3, 4, 5], [2, 4, 6, 8, 100]) - 2) > 1e-9) throw new Error('Theil-Sen roto');
function juicio(gal, hii) {
  var MU_MIN = 20.0;
  var g = gal.filter(function (r) { return r.medible; });
  var d = g.map(function (r) { return r.delta; });
  var delta = mediana(d), sigma = 1.4826 * mediana(d.map(function (x) { return Math.abs(x - delta); }));
  var pR = pendiente(g.map(function (r) { return Math.log10(r.reArcsec); }), d);
  var pM = pendiente(g.map(function (r) { return r.muModelo; }), d);
  var lo = Math.min.apply(null, g.map(function (r) { return r.muPS1; }));
  var hi = Math.max.apply(null, g.map(function (r) { return r.muPS1; }));
  var reLo = Math.min.apply(null, g.map(function (r) { return r.reArcsec; }));
  var reHi = Math.max.apply(null, g.map(function (r) { return r.reArcsec; }));
  var m1 = g.length >= 30 && sigma <= 0.45, m1b = Math.abs(pR) <= 0.47, m1c = Math.abs(pM) <= 0.114;
  console.log('galaxias medibles ' + g.length + '/' + gal.length + ' · δ_gal ' + delta.toFixed(2) + ' · σ_gal ' + sigma.toFixed(2) +
    ' → M1 ' + (m1 ? 'PASA' : 'FALLA'));
  console.log('pendiente Δ/log10 r_e ' + pR.toFixed(2) + ' → M1b ' + (m1b ? 'PASA' : 'FALLA') +
    ' · pendiente Δ/μ_modelo ' + pM.toFixed(3) + ' → M1c ' + (m1c ? 'PASA' : 'FALLA'));
  console.log('rango calibrado: μ_PS1 ' + lo.toFixed(2) + '–' + hi.toFixed(2) + ' · r_e ' + reLo + '–' + reHi + '″');
  if (!(m1 && m1b && m1c)) { console.log('VÍA DE ESCAPE: las 15 HII sin magnitud salen del catálogo'); return; }
  hii.forEach(function (r) {
    if (!r.medible) { console.log('  ' + r.nombre.padEnd(9) + ' FUERA (no medible: ' + r.motivo + ')'); return; }
    if (r.muPS1 < lo || r.muPS1 > hi) { console.log('  ' + r.nombre.padEnd(9) + ' FUERA (μ_PS1 ' + r.muPS1.toFixed(2) + ' fuera del rango)'); return; }
    if (r.reArcsec < reLo || r.reArcsec > reHi) { console.log('  ' + r.nombre.padEnd(9) + ' FUERA (r_e ' + r.reArcsec + '″ fuera del rango)'); return; }
    var corr = r.delta - delta;
    var muE = Math.max(MU_MIN, MU_MIN + corr);   // las filas juzgadas entran con μ_e asumida = 20,0
    console.log('  ' + r.nombre.padEnd(9) + ' Δ ' + r.delta.toFixed(2) + ' · Δ−δ_gal ' + corr.toFixed(2) +
      ' → μ_e ' + muE.toFixed(2) + ' · mag ' + r.mag.toFixed(2) + ' → ' + (r.mag + (muE - MU_MIN)).toFixed(2));
  });
}
var SALIDA = iJ >= 0 ? args.splice(iJ, 2)[1] : null;

function fila(nombre) {
  var todas = window.BITACORA_NEBULOSAS.concat(window.BITACORA_GALAXIAS);
  for (var i = 0; i < todas.length; i++) if (todas[i][0] === nombre) return todas[i];
  return null;
}
function mediana(a) {
  var s = a.filter(function (v) { return v === v; }).sort(function (x, y) { return x - y; });
  if (!s.length) return NaN;
  var m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/* ── red con caché en disco ──────────────────────────────────────────── */
function get(url) {
  var f = path.join(CACHE, require('crypto').createHash('md5').update(url).digest('hex'));
  if (fs.existsSync(f)) return Promise.resolve(fs.readFileSync(f));
  return new Promise(function (res, rej) {
    https.get(url, { headers: { 'User-Agent': 'simulador-ocular/1.0' } }, function (r) {
      var t = []; if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode)); }
      r.on('data', function (d) { t.push(d); });
      r.on('end', function () { var b = Buffer.concat(t); fs.writeFileSync(f, b); res(b); });
    }).on('error', rej);
  });
}
function gaia(ra, dec, radAs) {
  var adql = 'SELECT TOP 175000 ra, dec, phot_g_mean_mag FROM gaiadr4.gaia_source WHERE phot_g_mean_mag <= ' +
    CFG.mascaraProf + ' AND 1=CONTAINS(POINT(\'ICRS\', ra, dec), CIRCLE(\'ICRS\',' + ra + ',' + dec + ',' + (radAs / 3600) + '))';
  var esa = 'https://gea.esac.esa.int/tap-server/tap/sync?REQUEST=doQuery&LANG=ADQL&FORMAT=json&QUERY=';
  var ari = 'https://gaia.ari.uni-heidelberg.de/tap/sync?REQUEST=doQuery&LANG=ADQL&FORMAT=json&MAXREC=175000&QUERY=';
  return get(esa + encodeURIComponent(adql)).catch(function () { return get(ari + encodeURIComponent(adql)); })
    .then(function (b) {
      var j = JSON.parse(b.toString('utf8')), cols = (j.metadata || []).map(function (m) { return m.name; });
      return j.data.map(function (d) {
        if (!Array.isArray(d)) { var o = d; d = cols.map(function (c) { return o[c]; }); }
        return [+d[0], +d[1], +d[2]];
      }).filter(function (e) { return e[2] === e[2]; });
    });
}
function cabecera(buf) {
  var h = {};
  for (var i = 0; ; i += 80) {
    var c = buf.toString('latin1', i, i + 80);
    if (c.slice(0, 8).trim() === 'END') break;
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
      /* Si el recorte llega comprimido en asinh (BSOFTEN/BOFFSET, convención de
         los stacks de PS1), se linealiza: flujo = BOFFSET + BSOFTEN·2·sinh(x·ln10/2,5). */
      var datos = p.datos, bs = parseFloat(h.BSOFTEN), bo = parseFloat(h.BOFFSET);
      if (bs === bs && bo === bo) {
        datos = new Float32Array(p.datos.length);
        for (var i = 0; i < datos.length; i++) datos[i] = bo + bs * 2 * Math.sinh(p.datos[i] * Math.LN10 / 2.5);
      }
      return { ancho: p.ancho, alto: p.alto, datos: datos, escalaAs: ESCALA, wcs: p.wcs, asinh: bs === bs,
               zp: 25 + 2.5 * Math.log10(parseFloat(h.EXPTIME)) };
    });
}

/* Flujo por ″² (mag 0 = 1) de los píxeles válidos dentro de r < r_e, sin estrellas. */
function medida(F, g, estrellas) {
  F.afin = PS1.ps1AfinParche(F, g);
  var limpio = PS1.ps1QuitarEstrellas(F.datos, F.ancho, F.alto, PS1.ps1EstrellasEnPixeles(F, g, estrellas),
    { afin: F.afin, ba: g.ba, pa: g.pa, escena: null });
  var modelo = PS1.ps1PerfilEnParche(PS1.ps1ComponentesSersic(g), g.pa || 0, F.ancho, F.alto, F.afin);
  var esc = Math.pow(10, -0.4 * F.zp) / (ESCALA * ESCALA);
  var rPx = g.reArcsec / ESCALA, dat = [], mod = [], n = 0;
  for (var y = 0; y < F.alto; y++) for (var x = 0; x < F.ancho; x++) {
    if (Math.hypot(x - F.afin.cx, y - F.afin.cy) > rPx) continue;
    n++;
    var v = limpio[y * F.ancho + x];
    if (v === v) { dat.push(v * esc); mod.push(modelo[y * F.ancho + x]); }
  }
  return { flujo: mediana(dat), modelo: mediana(mod), frac: n ? dat.length / n : 0 };
}

function vacioNorte(g) {
  for (var k = DESPLAZ; k <= DESPLAZ_MAX; k++) {
    var d = k * g.ladoArcmin / 60;
    var limpio = [g.dec + d, g.dec - d].every(function (dec) {
      return dec >= DEC_MIN_PS1 && !PS1.ps1GalaxiasDelCampo(CAT, g.ra, dec, g.ladoArcmin).length;
    });
    if (limpio) { var v = {}; for (var c in g) v[c] = g[c]; v.dec = g.dec + d; return v; }
  }
  return null;
}

function uno(nombre) {
  var f = fila(nombre);
  if (!f) return Promise.resolve({ nombre: nombre, error: 'no está en el catálogo' });
  var g = PS1.ps1GalaxiasDelCampo([f], f[2], f[3], PS1.ps1LadoDeFila(f))[0];
  if (!g) return Promise.resolve({ nombre: nombre, error: 'no se mapea' });
  var v = vacioNorte(g);
  if (!v) return Promise.resolve({ nombre: nombre, medible: false, motivo: 'sin vacío limpio' });
  var lado = 2 * g.reArcsec;
  return Promise.all([recorte(g.ra, g.dec, lado), gaia(g.ra, g.dec, lado * 0.75),
                      recorte(v.ra, v.dec, lado), gaia(v.ra, v.dec, lado * 0.75)])
    .then(function (r) {
      var o = medida(r[0], g, r[1]), s = medida(r[2], v, r[3]);
      var res = { nombre: nombre, clase: f[12] || 'galaxia', mag: f[7], reArcsec: g.reArcsec,
                  fracObjeto: o.frac, fracVacio: s.frac };
      res.medible = o.frac >= VALIDOS_MIN && s.frac >= VALIDOS_MIN && o.flujo - s.flujo > 0;
      if (!res.medible) { res.motivo = 'válidos ' + (100 * o.frac).toFixed(0) + '/' + (100 * s.frac).toFixed(0) + '%, señal ' + (o.flujo - s.flujo); return res; }
      res.muPS1 = -2.5 * Math.log10(o.flujo - s.flujo);
      res.muModelo = -2.5 * Math.log10(o.modelo);
      res.delta = res.muPS1 - res.muModelo;
      return res;
    }).catch(function (e) { return { nombre: nombre, medible: false, motivo: 'ERROR ' + (e && e.message || e) }; });
}

var out = [], cola = Promise.resolve();
args.forEach(function (n) {
  cola = cola.then(function () { return uno(n); }).then(function (r) {
    out.push(r);
    console.log(r.nombre.padEnd(10) + ' ' + (r.medible
      ? 'μ_PS1 ' + r.muPS1.toFixed(2) + '  μ_modelo ' + r.muModelo.toFixed(2) + '  Δ ' + r.delta.toFixed(2) +
        '  (válidos ' + (100 * r.fracObjeto).toFixed(0) + '/' + (100 * r.fracVacio).toFixed(0) + '%)'
      : 'NO MEDIBLE (' + (r.motivo || r.error) + ')'));
  });
});
cola.then(function () { if (SALIDA) fs.writeFileSync(SALIDA, JSON.stringify(out, null, 1)); });
