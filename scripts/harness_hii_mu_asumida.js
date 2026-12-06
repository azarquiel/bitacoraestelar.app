#!/usr/bin/env node
/* Listones del prerregistro ADR 0045 (#701): μ asumida en regiones HII sin
   fotometría. Mide, objeto a objeto, con las funciones de producción:

   L1 — el parche llega entero: `halo.mordida` (ps1MascaraMuerdeEscena) falso y
        ningún NaN al lienzo, con el montaje de producción (lib_parche_produccion).
   L2 — la luz integrada del parche anclado devuelve la mag de la fila con su
        fracción de parche, dentro de 0,3 mag (el listón de M78 en
        test_nebulosas_emision_reflexion.js).
   L3 — PS1 ve la nebulosa: significancia Z de la mediana del objeto contra un
        campo vacío. Diseño exigido por el ADR 0038 para todo control negativo:
          · TODAS las estrellas de Gaia quitadas (escena nula: ninguna se ampara);
          · la referencia es un campo ENTERO fuera del objeto, no un anillo:
            el mismo lado y la misma descarga, desplazado 3 lados en Dec;
          · el umbral no es «% de píxeles > kσ» sino la significancia de una
            mediana de apertura contra la dispersión de esa misma mediana en el
            campo vacío, que no depende de la σ por píxel de la descarga.
        Z = (med(r < r_e del objeto) − med(medianas del vacío)) / (1,4826·MAD(medianas del vacío)),
        con 9 aperturas de radio r_e en rejilla 3×3 de paso 2·r_e en el vacío.
        Una apertura con menos del 30 % de píxeles válidos (máscara) no cuenta;
        con menos de 7 aperturas o con el interior del objeto bajo el 30 %, el
        objeto es NO MEDIBLE.

   Sin veredicto aquí: imprime las cifras; los listones y su vía de escape viven
   en el ADR. Red: PS1 (lib_bajar_parche, caché en el temporal) y Gaia DR4 (ESA,
   ARI de respaldo; caché en $BITACORA_GAIA_DIR o el temporal).

   Uso:  node scripts/harness_hii_mu_asumida.js NGC7635 NGC6888 …
         node scripts/harness_hii_mu_asumida.js --catalogo <nebulosas-datos.js> NGC1491 */
'use strict';

var fs = require('fs'), path = require('path'), os = require('os'), https = require('https');
var RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));

var args = process.argv.slice(2);
var iCat = args.indexOf('--catalogo');
var catJs = iCat >= 0 ? path.resolve(args.splice(iCat, 2)[1])
  : path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js');
require(catJs);
var NOMBRES = args;
if (!NOMBRES.length) { console.error('Uso: node scripts/harness_hii_mu_asumida.js [--catalogo f.js] NOMBRE…'); process.exit(2); }

var R = window.BitacoraGaiaRender, PS1 = window.BitacoraPS1, CFG = PS1.cfg;
var B = require('./lib_bajar_parche.js')(R);
var P = require('./lib_parche_produccion.js')(R);
var CAT = PS1.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);
var GAIA_DIR = process.env.BITACORA_GAIA_DIR || path.join(os.tmpdir(), 'bitacora-gaia-701');
fs.mkdirSync(GAIA_DIR, { recursive: true });

var VALIDOS_MIN = 0.30, APERTURAS_MIN = 7, DESPLAZ_LADOS = 3;

function filaNeb(n) {
  var t = window.BITACORA_NEBULOSAS;
  for (var i = 0; i < t.length; i++) if (t[i][0] === n) return t[i];
  return null;
}

/* ── Gaia DR4, misma consulta que gen_fixtures_gaia.js ────────────────── */
function pedir(url, adql) {
  return new Promise(function (res, rej) {
    https.get(url + encodeURIComponent(adql), { headers: { 'User-Agent': 'simulador-ocular/1.0' } }, function (r) {
      var t = [];
      if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode)); }
      r.on('data', function (d) { t.push(d); });
      r.on('end', function () { try { res(JSON.parse(Buffer.concat(t).toString('utf8'))); } catch (e) { rej(e); } });
    }).on('error', rej);
  });
}
function gaia(ra, dec, ladoArcmin) {
  var f = path.join(GAIA_DIR, [ra.toFixed(5), dec.toFixed(5), ladoArcmin.toFixed(2)].join('_') + '.json');
  if (fs.existsSync(f)) return Promise.resolve(JSON.parse(fs.readFileSync(f, 'utf8')));
  var radDeg = ladoArcmin * 0.75 / 60;
  var adql = 'SELECT TOP 175000 ra, dec, phot_g_mean_mag FROM gaiadr4.gaia_source WHERE phot_g_mean_mag <= ' +
    CFG.mascaraProf + ' AND 1=CONTAINS(POINT(\'ICRS\', ra, dec), CIRCLE(\'ICRS\',' + ra + ',' + dec + ',' +
    radDeg + ')) ORDER BY phot_g_mean_mag';
  return pedir('https://gea.esac.esa.int/tap-server/tap/sync?REQUEST=doQuery&LANG=ADQL&FORMAT=json&QUERY=', adql)
    .catch(function () {
      return pedir('https://gaia.ari.uni-heidelberg.de/tap/sync?REQUEST=doQuery&LANG=ADQL&FORMAT=json&MAXREC=175000&QUERY=', adql);
    })
    .then(function (j) {
      var cols = (j.metadata || []).map(function (m) { return m.name; });
      var out = [];
      j.data.forEach(function (d) {
        if (!Array.isArray(d)) { var o = d; d = cols.map(function (c) { return o[c]; }); }
        if (d[2] != null) out.push([+d[0], +d[1], +d[2]]);
      });
      fs.writeFileSync(f, JSON.stringify(out));
      return out;
    });
}

/* ── Medidas ─────────────────────────────────────────────────────────── */
function mediana(a) {
  if (!a.length) return NaN;
  var s = a.slice().sort(function (x, y) { return x - y; });
  var m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/* Píxeles válidos dentro de un círculo de radio rPx centrado en (cx, cy). */
function apertura(datos, ancho, alto, cx, cy, rPx) {
  var v = [], n = 0;
  var x0 = Math.max(0, Math.floor(cx - rPx)), x1 = Math.min(ancho - 1, Math.ceil(cx + rPx));
  var y0 = Math.max(0, Math.floor(cy - rPx)), y1 = Math.min(alto - 1, Math.ceil(cy + rPx));
  for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
    if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > rPx * rPx) continue;
    n++;
    var d = datos[y * ancho + x];
    if (d === d) v.push(d);
  }
  return { valores: v, frac: n ? v.length / n : 0 };
}

/* El parche con TODAS las estrellas quitadas (escena nula). */
function sinEstrellas(F, gal, estrellas) {
  var fits = { ancho: F.ancho, alto: F.alto, datos: F.datos, escalaAs: F.escalaAs, wcs: F.wcs || null };
  fits.afin = PS1.ps1AfinParche(fits, gal);
  var enPx = PS1.ps1EstrellasEnPixeles(fits, gal, estrellas);
  var limpio = PS1.ps1QuitarEstrellas(F.datos, F.ancho, F.alto, enPx,
    { afin: fits.afin, ba: gal.ba, pa: gal.pa, escena: null });
  return { datos: limpio, afin: fits.afin };
}

function vacioDe(gal) {
  /* Dec + 3 lados; si ahí cae otra difusa del catálogo, Dec − 3 lados. */
  var d = DESPLAZ_LADOS * gal.ladoArcmin / 60;
  var arriba = { ra: gal.ra, dec: gal.dec + d };
  var hay = PS1.ps1GalaxiasDelCampo(CAT, arriba.ra, arriba.dec, gal.ladoArcmin).length;
  var pos = hay ? { ra: gal.ra, dec: gal.dec - d } : arriba;
  var g = {}; for (var k in gal) g[k] = gal[k];
  g.ra = pos.ra; g.dec = pos.dec; g.nombre = gal.nombre + '·vacío';
  return g;
}

function L3(gal) {
  var vac = vacioDe(gal);
  return Promise.all([
    B.bajar(gal.ra, gal.dec, gal.ladoArcmin, CFG.salida), gaia(gal.ra, gal.dec, gal.ladoArcmin),
    B.bajar(vac.ra, vac.dec, vac.ladoArcmin, CFG.salida), gaia(vac.ra, vac.dec, vac.ladoArcmin)
  ]).then(function (r) {
    var o = sinEstrellas(r[0], gal, r[1]);
    var v = sinEstrellas(r[2], vac, r[3]);
    var rPx = gal.reArcsec / r[0].escalaAs;
    var ap = apertura(o.datos, r[0].ancho, r[0].alto, o.afin.cx, o.afin.cy, rPx);
    var meds = [];
    var paso = 2 * gal.reArcsec / r[2].escalaAs, rV = gal.reArcsec / r[2].escalaAs;
    for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) {
      var a = apertura(v.datos, r[2].ancho, r[2].alto, v.afin.cx + i * paso, v.afin.cy + j * paso, rV);
      if (a.frac >= VALIDOS_MIN) meds.push(mediana(a.valores));
    }
    var c = mediana(meds);
    var mad = 1.4826 * mediana(meds.map(function (m) { return Math.abs(m - c); }));
    var medible = ap.frac >= VALIDOS_MIN && meds.length >= APERTURAS_MIN && mad > 0;
    return {
      Z: medible ? (mediana(ap.valores) - c) / mad : NaN, medible: medible,
      fracInterior: ap.frac, aperturas: meds.length, mad: mad, vacioDec: vac.dec,
      ZvacioMax: medible ? Math.max.apply(null, meds.map(function (m) { return Math.abs(m - c) / mad; })) : NaN,
      F: r[0], estrellas: r[1]
    };
  });
}

function L1L2(gal, F, estrellas) {
  var parche = P.montar(F, gal, estrellas, CAT);
  var suma = 0, nan = 0, k;
  for (k = 0; k < parche.datos.length; k++) { var x = parche.datos[k]; if (x !== x) nan++; else suma += x; }
  var areaPx = gal.ladoArcmin * 60 / parche.ancho; areaPx *= areaPx;
  var frac = Math.max(PS1.ps1FraccionLuz(gal.n, (gal.ladoArcmin * 60 / 2) / gal.reArcsec), 0.02);
  var esperada = gal.magV - 2.5 * Math.log10(frac);
  var integrada = -2.5 * Math.log10(suma * areaPx);
  var cielo = { pupilaSalida: 457.2 / 190, pupilaOjo: 7, sqm: 21.2, aumentos: 190,
                realceMax: CFG.realceMax, perceptual: true };
  var o = { ra0: gal.ra, dec0: gal.dec, arcmin: 70 / 190 * 60, size: 720, cielo: cielo, apertura: 457.2 };
  var difuso = new Float32Array(720 * 720);
  PS1.ps1PintarParche(difuso, parche, o);
  var enc = 0, nanD = 0;
  for (k = 0; k < difuso.length; k++) { if (difuso[k] > 0) enc++; if (difuso[k] !== difuso[k]) nanD++; }
  return { mordida: !!parche.halo.mordida, nanLienzo: nanD, encendidos: enc,
           nanParche: nan / parche.datos.length, integrada: integrada, esperada: esperada };
}

function uno(nombre) {
  var f = filaNeb(nombre);
  if (!f) { console.log(nombre + ': no está en el catálogo'); return Promise.resolve(); }
  var gal = null, campo = PS1.ps1GalaxiasDelCampo(CAT, f[2], f[3], 20);
  for (var i = 0; i < campo.length; i++) if (campo[i].nombre === nombre) gal = campo[i];
  if (!gal) { console.log(nombre + ': no entra en la capa difusa (puerta de tamaño o de clase)'); return Promise.resolve(); }
  return L3(gal).then(function (m) {
    var l = L1L2(gal, m.F, m.estrellas);
    console.log([
      nombre.padEnd(9), f[12].padEnd(4), 'mag ' + f[7].toFixed(2), 'lado ' + gal.ladoArcmin.toFixed(1) + '′',
      '| L1 mordida ' + l.mordida + ' NaN-lienzo ' + l.nanLienzo + ' px ' + l.encendidos,
      '| L2 ' + l.integrada.toFixed(2) + ' vs ' + l.esperada.toFixed(2) + ' (Δ ' + (l.integrada - l.esperada).toFixed(2) + ')',
      '| L3 Z ' + (m.medible ? m.Z.toFixed(1) : 'NO MEDIBLE') + ' (interior ' + (100 * m.fracInterior).toFixed(0) +
        '% válido, ' + m.aperturas + ' aperturas, |Z| máx del vacío ' + (m.ZvacioMax === m.ZvacioMax ? m.ZvacioMax.toFixed(1) : '—') +
        ', vacío en Dec ' + m.vacioDec.toFixed(3) + ')'
    ].join('  '));
  }).catch(function (e) { console.log(nombre + ': ERROR ' + (e && e.message || e)); });
}

var cola = Promise.resolve();
NOMBRES.forEach(function (n) { cola = cola.then(function () { return uno(n); }); });
cola.then(function () { process.exit(0); });
