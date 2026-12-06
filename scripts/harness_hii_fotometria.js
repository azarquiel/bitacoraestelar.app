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
         node scripts/harness_hii_fotometria.js --json f.json NOMBRE… */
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
      if (h.BSOFTEN) throw new Error('recorte en asinh: no previsto');
      return { ancho: p.ancho, alto: p.alto, datos: p.datos, escalaAs: ESCALA, wcs: p.wcs,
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
