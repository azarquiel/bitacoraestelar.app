#!/usr/bin/env node
/* EXPLORATORIO, NO prerregistrado (#701): la medida que motivó el ADR 0046.
   Fotometría PS1 g con punto cero (25 + 2,5·log10 EXPTIME, recorte nativo con
   wcs=1) frente al parche ANCLADO de producción, por anillos y por mediana.
   Sus cifras motivan el ADR 0046 y no lo validan.

   Uso:  node scripts/spike_701_exploratorio_ngc1491.js NGC7635 NGC1491 NGC2068 */
'use strict';
var https = require('https'), path = require('path');
var RAIZ = process.cwd();
global.window = {};
require(path.join(RAIZ, 'resources/js/bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources/js/bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular/resources/js/galaxias-datos.js'));
require(path.join(RAIZ, 'simulador_ocular/resources/js/nebulosas-datos.js'));
var PS1 = window.BitacoraPS1, NEB = window.BITACORA_NEBULOSAS;
var R = window.BitacoraGaiaRender;
var B = require(path.join(RAIZ, 'scripts/lib_bajar_parche.js'))(R);
var P = require(path.join(RAIZ, 'scripts/lib_parche_produccion.js'))(R);
var CAT = PS1.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, NEB);

function get(url) {
  return new Promise(function (res, rej) {
    https.get(url, { headers: { 'User-Agent': 'simulador-ocular/1.0' } }, function (r) {
      var t = []; if (r.statusCode !== 200) { r.resume(); return rej(new Error('HTTP ' + r.statusCode + ' ' + url)); }
      r.on('data', function (d) { t.push(d); }); r.on('end', function () { res(Buffer.concat(t)); });
    }).on('error', rej);
  });
}
function cabecera(buf) {
  var h = {}, i = 0;
  for (;;) {
    var card = buf.toString('latin1', i, i + 80); i += 80;
    var k = card.slice(0, 8).trim();
    if (k === 'END') break;
    if (card[8] === '=') h[k] = card.slice(10).split('/')[0].trim().replace(/'/g, '').trim();
  }
  return h;
}
function mediana(a) { var s = a.filter(function (v) { return v === v; }).sort(function (x, y) { return x - y; }); return s.length ? s[s.length >> 1] : NaN; }

/* Recorte NATIVO (0,25″/px) de una sola skycell, linealizado si viene en asinh. */
function nativo(ra, dec, ladoAs) {
  return get('https://ps1images.stsci.edu/cgi-bin/ps1filenames.py?ra=' + ra + '&dec=' + dec + '&filters=g').then(function (b) {
    var l = b.toString().trim().split('\n'); var cols = l[0].split(/\s+/), fila = l[1].split(/\s+/);
    var fn = fila[cols.indexOf('filename')];
    var size = Math.round(ladoAs / 0.25);
    return get('https://ps1images.stsci.edu/cgi-bin/fitscut.cgi?red=' + fn + '&format=fits&x=' + ra + '&y=' + dec + '&size=' + size + '&wcs=1');
  }).then(function (buf) {
    var h = cabecera(buf);
    var p = PS1.parseFITS(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
    var d = Float64Array.from(p.datos);
    var bs = parseFloat(h.BSOFTEN), bo = parseFloat(h.BOFFSET);
    if (bs === bs && bo === bo) for (var i = 0; i < d.length; i++) d[i] = bo + bs * 2 * Math.sinh(d[i] * Math.log(10) / 2.5);
    return { h: h, ancho: p.ancho, alto: p.alto, d: d, zpt: 25 + 2.5 * Math.log10(parseFloat(h.EXPTIME)), asinh: bs === bs, exptime: parseFloat(h.EXPTIME) };
  });
}

/* μ en mag/″² de la MEDIANA de píxeles en un anillo r1..r2 (″), cielo = mediana del marco. */
function perfil(F, escalaAs, cx, cy, anillos, cielo) {
  return anillos.map(function (a) {
    var v = [];
    for (var y = 0; y < F.alto; y++) for (var x = 0; x < F.ancho; x++) {
      var r = Math.hypot(x - cx, y - cy) * escalaAs;
      if (r >= a[0] && r < a[1]) v.push(F.d ? F.d[y * F.ancho + x] - cielo : F.datos[y * F.ancho + x] - cielo);
    }
    return mediana(v);
  });
}

function uno(nombre) {
  var f = NEB.filter(function (r) { return r[0] === nombre; })[0];
  var gal = PS1.ps1GalaxiasDelCampo(CAT, f[2], f[3], 20).filter(function (g) { return g.nombre === nombre; })[0];
  var lado = gal.ladoArcmin * 60;
  var ANILLOS = [[0, 15], [15, 30], [30, 60], [60, 90], [90, 120]];
  return Promise.all([nativo(gal.ra, gal.dec, lado), B.bajar(gal.ra, gal.dec, gal.ladoArcmin, PS1.cfg.salida)]).then(function (r) {
    var N = r[0], F = r[1];
    /* cielo del recorte nativo: mediana del 6 % del borde */
    var borde = [], m = Math.round(0.06 * N.ancho);
    for (var y = 0; y < N.alto; y++) for (var x = 0; x < N.ancho; x++)
      if (x < m || y < m || x >= N.ancho - m || y >= N.alto - m) borde.push(N.d[y * N.ancho + x]);
    var cieloN = mediana(borde);
    var flujoPS1 = perfil(N, 0.25, N.ancho / 2, N.alto / 2, ANILLOS, cieloN);
    var zp = N.zpt === N.zpt ? N.zpt : 25 + 2.5 * Math.log10(N.exptime);
    var muPS1 = flujoPS1.map(function (v) { return v > 0 ? zp - 2.5 * Math.log10(v / 0.0625) : NaN; });
    /* lo que pinta el simulador: parche anclado de producción (sin estrellas: ninguna, como mide #263) */
    var parche = P.montar(F, gal, [], CAT);
    var esc = gal.ladoArcmin * 60 / parche.ancho;
    var flujoSim = perfil({ ancho: parche.ancho, alto: parche.alto, datos: parche.datos }, esc, parche.afin.cx, parche.afin.cy, ANILLOS, 0);
    /* el parche anclado ya va en flujo por ″² (test_nebulosas_emision_reflexion: suma·areaPx = flujo total) */
    var muSim = flujoSim.map(function (v) { return v > 0 ? -2.5 * Math.log10(v) : NaN; });
    console.log(nombre + ' (mag fila ' + f[7] + ', r_e ' + f[4] + '″) zpt ' + zp.toFixed(3) + ' asinh ' + N.asinh + ' exptime ' + N.exptime);
    ANILLOS.forEach(function (a, i) {
      console.log('  r ' + a[0] + '–' + a[1] + '″   μ_g PS1 ' + (muPS1[i] === muPS1[i] ? muPS1[i].toFixed(2) : '—') +
        '   μ simulador ' + (muSim[i] === muSim[i] ? muSim[i].toFixed(2) : '—') +
        '   Δ(sim − PS1) ' + (muSim[i] - muPS1[i]).toFixed(2));
    });
  });
}
var cola = Promise.resolve();
process.argv.slice(2).forEach(function (n) { cola = cola.then(function () { return uno(n); }); });
cola.catch(function (e) { console.error(e.stack || e); process.exit(1); });
