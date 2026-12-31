#!/usr/bin/env node
/* #898: en las planetarias, ¿qué fuentes de Gaia se borran, y qué deja el relleno?

   El prerregistro (regla, jueces y listones) es el ADR
   simulador_ocular/docs/adr/0075-preregistro-la-central-y-los-nudos-de-una-planetaria-no-se-borran.md.
   Aquí no se decide nada: cada modo escribe una tabla.

   Uso:  node scripts/harness_898_planetarias.js papel         bordes, límites y fuentes (sin red)
         node scripts/harness_898_planetarias.js jueces [js] [medido|todos]   los jueces con el código
             de [js]; por defecto resources/js/bitacora-ps1.js. Con el código sin cambiar es el caso
             malo. `medido`: Gaia de `indicador`, con la marca de nudo; `todos`: toda fuente es nudo
         node scripts/harness_898_planetarias.js azar <js>     mordida con marcas de nudo al azar: qué deja
             el relleno de <js> según la parte de las débiles que el indicador reconozca
         node scripts/harness_898_planetarias.js identidad <js viejo> [objetos] [control]
             NGC 6888 y galaxias, viejo contra nuevo, con TODAS las fuentes marcadas como nudo: cero
             píxeles de diferencia. `objetos`, separados por comas, reparte el trabajo en procesos;
             `control` añade los píxeles que cambian al mover el límite 3 mag (que el juez ve algo)
         node scripts/harness_898_planetarias.js fallos [corte]   dónde falla cada listón de `jueces`; solo
             informa. Con `corte`, además es nudo toda fuente con asimetría mayor que él, tenga los
             parámetros que tenga: exploratorio, NO es la regla del ADR ni la de producción
         node scripts/harness_898_planetarias.js fallos luz <f> [union]   igual de exploratorio: se queda toda
             fuente cuyo pico previsto sea menor que `f` veces la luz local, sin mirar Gaia; con `union`,
             también los nudos de la regla del ADR
         node scripts/harness_898_planetarias.js ojo           contraste con el que el ojo ve un punto del
             tamaño de una estrella sobre cada nebulosa, para dar una razón a `f` (sin red)
         node scripts/harness_898_planetarias.js indicador     Gaia DR4 (ESA, y ARI si ESA no contesta);
             guarda las filas en scripts/fixtures/gaia/898/ y no las vuelve a pedir
         Red (`jueces`, `identidad`, `indicador`): NODE_USE_ENV_PROXY=1 dentro del sandbox.
         Caché de imágenes: PS1_HARNESS_DIR. */
'use strict';

var fs = require('fs'), path = require('path'), v8 = require('v8'), crypto = require('crypto');
var RAIZ = path.join(__dirname, '..'), JS = path.join(RAIZ, 'simulador_ocular', 'resources', 'js');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.resolve(/^(jueces|azar)$/.test(process.argv[2]) && process.argv[3] || path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js')));
require(path.join(JS, 'galaxias-datos.js'));
require(path.join(JS, 'nebulosas-datos.js'));
var R = window.BitacoraGaiaRender, P = window.BitacoraPS1, PS1 = P.cfg;
var B = require('./lib_bajar_parche.js')(R), L = require('./lib_parche_produccion.js')(R);
var CAT = P.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);

var PN = ['NGC 7662', 'NGC 2392', 'NGC 7009', 'NGC 6720', 'NGC 3242', 'NGC 6210', 'NGC 6826'];
var AUMENTOS = [40, 100, 200], CORTE = 0.1, OTRO = process.argv[2] === 'fallos' && +process.argv[3] || Infinity,
  LUZ = process.argv[2] === 'fallos' && process.argv[3] === 'luz' ? +process.argv[4] : 0, DIR898 = path.join(__dirname, 'fixtures', 'gaia', '898');
/* 200 mm con SQM 21,0 y transmisión 0,9: el equipo que da el 13,73 y el 14,60 del ticket. */
function mlim200(x) { return R.magLimite({ apertura: 200, aumentos: x, sqm: 21.0, pupilaOjo: 7, transmision: 0.9 }); }

function clave(n) { return String(n || '').replace(/\s+/g, '').replace(/^(NGC)0*/, '$1'); }
function fila(n) { return window.BITACORA_NEBULOSAS.find(function (f) { return clave(f[0]) === clave(n) || clave(f[1]) === clave(n); }); }
/* Fila de la página: [ra, dec, G, BP−RP, de campo, más de 2 parámetros, nudo]. */
function estrellas(n, marca) {
  if (marca === 'medido') return medidas(n);
  if (marca === 'todos') return estrellas(n).map(function (e) { return [e[0], e[1], e[2], null, false, false, true]; });
  return fs.readFileSync(path.join(__dirname, 'fixtures', 'gaia', 'gaia_' + clave(n).toLowerCase() + '.csv'), 'utf8')
    .trim().split('\n').slice(1).map(function (l) { return l.split(',').map(Number); });
}
/* Las filas de `indicador` en el radio que pide la página (0,75 lados). Con G < 15 no hay marca: esas
   filas las sirve el Avance, que no la lleva. */
function medidas(n) {
  var g = L.galDeFila(fila(n));
  return fs.readFileSync(path.join(DIR898, 'gaia_' + clave(n).toLowerCase() + '.csv'), 'utf8').trim().split('\n').slice(1)
    .map(function (l) { var c = l.split(','); return [+c[0], +c[1], +c[2], null, false, false, +c[2] >= 15 && (+c[3] === 3 && parseFloat(c[4]) > CORTE || parseFloat(c[4]) > OTRO)]; })
    .filter(function (e) { return distAs(e[0], e[1], g.ra, g.dec) <= 0.75 * g.ladoArcmin * 60; });
}
function distAs(ra1, dec1, ra2, dec2) {
  var dra = ((((ra1 - ra2) + 540) % 360) - 180) * Math.cos(dec2 * Math.PI / 180);
  return Math.hypot(dra, dec1 - dec2) * 3600;
}
function mediana(v) { v = v.slice().sort(function (a, b) { return a - b; }); return v.length ? v[v.length >> 1] : NaN; }
function n2(v) { return v === v ? v.toFixed(2) : '—'; }

function papel() {
  console.log('Magnitud límite, 200 mm, SQM 21,0, transmisión 0,9, pupila 7 mm: ' +
    AUMENTOS.map(function (x) { return x + '× ' + mlim200(x).toFixed(2); }).join(', '));
  console.log('\nFuentes de Gaia DR4 (G ≤ 20) dentro del borde; «débiles», por debajo del límite a 40/100/200×');
  console.log('objeto\tre ″\tborde ″\tdentro\tdébiles\tG<15 dentro\tcentral: dist ″ / G');
  PN.forEach(function (n) {
    var g = L.galDeFila(fila(n)), borde = P.ps1RadioBordeAs(g), est = estrellas(n);
    var d = est.map(function (e) { return { d: distAs(e[0], e[1], g.ra, g.dec), g: e[2] }; })
      .filter(function (e) { return e.d <= borde; });
    var c = d.filter(function (e) { return e.d <= PS1.centroGalaxiaAs; }).sort(function (a, b) { return a.g - b.g; });
    console.log([n, g.reArcsec, borde.toFixed(1), d.length,
      AUMENTOS.map(function (x) { return d.filter(function (e) { return e.g > mlim200(x); }).length; }).join('/'),
      d.filter(function (e) { return e.g < 15; }).length,
      c.length ? c[0].d.toFixed(2) + ' / ' + c[0].g.toFixed(2) + ' (disco de ' + P.ps1RadioMascaraAs(c[0].g).toFixed(1) + '″ de radio)' : 'ninguna'].join('\t'));
  });
  console.log('(«central»: la más brillante a ' + PS1.centroGalaxiaAs + '″ o menos; distancia circular, sin b/a)');
  var gA = L.galDeFila(fila('NGC 6720'));
  console.log('\nNGC 6720, 15,4 < G < 15,8 dentro del borde:');
  estrellas('NGC 6720').forEach(function (e) {
    var d = distAs(e[0], e[1], gA.ra, gA.dec);
    if (e[2] > 15.4 && e[2] < 15.8 && d <= P.ps1RadioBordeAs(gA)) {
      console.log('  G ' + e[2].toFixed(2) + ' a ' + d.toFixed(2) + '″, máscara de ' + P.ps1RadioMascaraAs(e[2]).toFixed(1) + '″');
    }
  });
  /* Caso malo de llevar la regla de nudos a objetos grandes: una HII y una planetaria, con la tasa de los
     controles del ticket y suponiendo que todas las débiles son estrellas de campo. */
  [['NGC 6888', 'HII'], ['NGC 6853', 'PN']].forEach(function (o) {
    var h = L.galDeFila(fila(o[0])), fH = { ancho: 1200, alto: 1200, escalaAs: h.ladoArcmin * 60 / 1200 };
    var rH = P.ps1EscenaEnParche(fH, h, [h])[0].r25As;
    var area = Math.PI * rH * rH / 3600, dentro = estrellas(o[0]).filter(function (e) { return distAs(e[0], e[1], h.ra, h.dec) <= rH; });
    console.log('\n' + o[0] + ' (' + o[1] + ', ' + rH.toFixed(1) + '″): falsos nudos por arcmin² con tasa 4 y 6 %, contra estrellas visibles por arcmin²');
    [[457.2, 100, 21.2, 0.8], [200, 40, 21, 0.9], [200, 100, 21, 0.9]].forEach(function (q) {
      var m = R.magLimite({ apertura: q[0], aumentos: q[1], sqm: q[2], pupilaOjo: 7, transmision: q[3] });
      var deb = dentro.filter(function (e) { return e[2] > m; }).length / area;
      console.log('  ' + q[0] + ' mm ' + q[1] + '× (mlim ' + m.toFixed(2) + '): débiles ' + deb.toFixed(1) + ', falsos ' +
        (0.04 * deb).toFixed(2) + ' a ' + (0.06 * deb).toFixed(2) + ', visibles ' + ((dentro.length / area) - deb).toFixed(2));
    });
  });
  var bordes = window.BITACORA_NEBULOSAS.filter(function (f) { return f[12] === 'PN' && P.ps1GalaxiasDelCampo([f], f[2], f[3], P.ps1LadoArcmin(f[4])).length; }).map(function (f) { return P.ps1RadioBordeAs(L.galDeFila(f)); });
  var cuantas = function (vale) { return bordes.filter(vale).length; };
  console.log('\nPlanetarias de la capa: ' + bordes.length + '; con borde menor de 4″, ' + cuantas(function (b) { return b < 4; }) +
    '; de 4 a 26″, ' + cuantas(function (b) { return b >= 4 && b <= 26; }) + '; de más de 26″, ' + cuantas(function (b) { return b > 26; }) +
    ' (de más de 60″, ' + cuantas(function (b) { return b > 60; }) + ')');
  /* Lo que cuenta es cuántas falsas caen dentro del objeto, no su densidad. */
  console.log('\nEstrellas de campo tomadas por nudo dentro del borde, con tasa 4, 6 y 10 % (densidad del fixture entre 1,3 bordes y 0,75 lados)');
  var sinFixture = 0, falsas = [], densa = 0;
  window.BITACORA_NEBULOSAS.filter(function (f) { return f[12] === 'PN' && P.ps1GalaxiasDelCampo([f], f[2], f[3], P.ps1LadoArcmin(f[4])).length; }).forEach(function (f) {
    var g = L.galDeFila(f), b = P.ps1RadioBordeAs(g), r1 = 1.3 * b, r2 = 0.75 * g.ladoArcmin * 60, est;
    if (b > 26 && f[0] !== 'NGC 6853') return;
    try { est = estrellas(f[0]); } catch (e) { sinFixture++; return; }
    var den = est.filter(function (e) { var d = distAs(e[0], e[1], g.ra, g.dec); return d > r1 && d <= r2; }).length / (r2 * r2 - r1 * r1);
    if (b <= 26) densa = Math.max(densa, den);
    falsas.push([den * b * b, '  ' + f[0] + ' (' + b.toFixed(1) + '″): ' + n2(den * b * b) + ' de campo; ' + [0.04, 0.06, 0.1].map(function (t) { return n2(t * den * b * b); }).join(' / ')]);
  });
  falsas.sort(function (x, y) { return y[0] - x[0]; }).forEach(function (c) { console.log(c[1]); });
  console.log('  sin estrellas en el repo: ' + sinFixture + ' de las de borde ≤ 26″; peor caso, el campo más denso de las medidas en un borde de 26″: ' + n2(0.1 * densa * 26 * 26) + ' con el 10 %');
  console.log('\nEstrellas de campo esperadas dentro del borde (densidad del fixture entre 1,3 bordes y 0,75 lados)');
  PN.forEach(function (n) {
    var g = L.galDeFila(fila(n)), b = P.ps1RadioBordeAs(g), r1 = 1.3 * b, r2 = 0.75 * g.ladoArcmin * 60;
    var k = estrellas(n).filter(function (e) { var d = distAs(e[0], e[1], g.ra, g.dec); return d > r1 && d <= r2; }).length;
    console.log('  ' + n + ': ' + k + ' entre ' + r1.toFixed(0) + ' y ' + r2.toFixed(0) + '″, ' + n2(k * b * b / (r2 * r2 - r1 * r1)) + ' esperadas dentro');
  });
  console.log('\nDébiles a 200× a más de ' + PS1.centroGalaxiaAs + '″ del centro cuyo disco llega a los 2″ centrales (d − r < 2″), y área de los discos débiles / área del objeto');
  PN.forEach(function (n) {
    var g = L.galDeFila(fila(n)), b = P.ps1RadioBordeAs(g);
    var deb = estrellas(n).map(function (e) { return { d: distAs(e[0], e[1], g.ra, g.dec), r: P.ps1RadioMascaraAs(e[2]), g: e[2] }; })
      .filter(function (e) { return e.d <= b && e.g > mlim200(200) && e.d > PS1.centroGalaxiaAs; });
    console.log('  ' + n + ': ' + deb.filter(function (e) { return e.d - e.r < 2; }).length + ' de ' + deb.length +
      ', área ' + n2(deb.reduce(function (t, e) { return t + e.r * e.r; }, 0) / (b * b * g.ba)));
  });
  var ajenas = CAT.filter(function (f) { return f[12] !== 'PN' && P.ps1GalaxiasDelCampo([f], f[2], f[3], P.ps1LadoArcmin(f[4])).length; }).map(function (f) {
    var g = L.galDeFila(f), q = { ancho: 1200, alto: 1200, escalaAs: g.ladoArcmin * 60 / 1200 };
    var pn = P.ps1GalaxiasDelCampo(CAT, g.ra, g.dec, g.ladoArcmin).filter(function (v) { return v.clase === 'PN'; });
    return P.ps1EscenaEnParche(q, g, pn).length > (P.ps1EscenaEnParche(q, g, []).length) ? f[0] : null;
  }).filter(Boolean);
  console.log('\nObjetos que no son PN con una PN del catálogo en su escena: ' + (ajenas.join(', ') || 'ninguno') + ' (de ' + CAT.length + ' filas)');
  /* Potencia del listón de recuperación (≥ 0,5 del exceso): binomial exacta. */
  function pasa(n, p) { var t = 0, c = Math.pow(1 - p, n); for (var k = 0; k <= n; k++) { if (k >= n / 2) t += c; c *= (n - k) / (k + 1) * p / (1 - p); } return t; }
  console.log('\nProbabilidad de pasar «≥ 0,5 del exceso» según la fracción real de nudos y el exceso N');
  console.log('N\t' + [0.06, 0.3, 0.4, 0.5, 0.6, 0.73, 0.83, 0.91].join('\t'));
  [10, 14, 30, 40, 60, 95, 140].forEach(function (n) { console.log(n + '\t' + [0.06, 0.3, 0.4, 0.5, 0.6, 0.73, 0.83, 0.91].map(function (p) { return n2(pasa(n, p)); }).join('\t')); });
  return Promise.resolve();
}

/* Recorte de HiPS, el que pinta producción (#849). */
function hips(gal) {
  var ruta = path.join(B.dir, '898_' + crypto.createHash('sha256').update([gal.ra, gal.dec, gal.ladoArcmin, PS1.banda].join('|')).digest('hex').slice(0, 20));
  if (fs.existsSync(ruta)) return Promise.resolve(v8.deserialize(fs.readFileSync(ruta)));
  return B._interno.bajarHips(gal.ra, gal.dec, gal.ladoArcmin, P.ps1SalidaParche(gal.ladoArcmin), PS1.banda, true)
    .then(function (F) { fs.writeFileSync(ruta, v8.serialize(F)); return F; });
}
/* Luz sobre el cielo a r1 ″ o menos del centro, en la imagen limpia SIN anclar: el anclaje al catálogo
   reparte en el resto la luz que se borra, y escondería el borrado. Solo píxeles finitos de `ref`. */
function luz(m, ref, cielo, r1) {
  var a = m.afin, s = 0;
  for (var y = 0; y < m.alto; y++) for (var x = 0; x < m.ancho; x++) {
    var dx = x - a.cx, dy = y - a.cy, i = y * m.ancho + x, v = m.limpio[i];
    if (Math.hypot(a.ex * dx + a.ey * dy, a.nx * dx + a.ny * dy) <= r1 && ref.limpio[i] === ref.limpio[i] && v === v) s += v - cielo;
  }
  return s;
}
/* Píxeles del parche dentro de la elipse del objeto (el componente de la escena más cercano al centro). */
function dentroDe(m) {
  var a = m.afin, c = m.escena.slice().sort(function (p, q) { return Math.hypot(p.cx - a.cx, p.cy - a.cy) - Math.hypot(q.cx - a.cx, q.cy - a.cy); })[0], out = [];
  for (var y = 0; y < m.alto; y++) for (var x = 0; x < m.ancho; x++) if (P.ps1FuenteEnEscena([c], a, x, y)) out.push(y * m.ancho + x);
  return out;
}

/* Mordida: parte del objeto que pierde más del 20 % de su luz sobre el cielo. */
function mordida(m, ref, dentro, cielo) {
  return dentro.filter(function (i) {
    var r = ref.limpio[i] - cielo, v = m.limpio[i] - cielo;
    return r > 0 && !(v >= 0.8 * r);
  }).length / dentro.length;
}
/* Fuentes en las que la imagen y la capa de estrellas no dicen lo mismo: conservada en la imagen (quitarla a
   ella sola no cambia ningún píxel) y ausente de la lista de la capa, o al revés. `mCapa` es el
   límite con el que se pide la lista: con otro a propósito, el juez tiene que ver diferencias. */
function desacuerdos(F, gal, est, enPx, ref, mlim, mCapa) {
  var capa = P.ps1FuentesEnEscena(est, enPx, ref.afin, ref.escena, mCapa);
  var llena = F.datos.map(function (v, i) { return i; });   // sin huecos: sobre un píxel sin dato no se vería el borrado
  return enPx.filter(function (e) {
    if (e.x < 0 || e.y < 0 || e.x >= F.ancho || e.y >= F.alto) return false;
    var q = P.ps1QuitarEstrellas(llena, F.ancho, F.alto, [e], { afin: ref.afin, ba: gal.ba, pa: gal.pa, escena: ref.escena, mlim: mlim });
    var borrada = false, r = Math.ceil(e.rPx), x0 = Math.round(e.x), y0 = Math.round(e.y);
    for (var y = Math.max(0, y0 - r); y <= Math.min(F.alto - 1, y0 + r) && !borrada; y++) {
      for (var x = Math.max(0, x0 - r); x <= Math.min(F.ancho - 1, x0 + r); x++) {
        var i = y * F.ancho + x;
        if (q[i] !== llena[i]) { borrada = true; break; }
      }
    }
    return borrada === (capa.indexOf(est[e.i]) >= 0);
  }).length;
}

/* Negro: sin dato en la imagen, y pintado por debajo de la mitad de la mediana de lo que lo rodea
   (ventana de 9×9, que se dobla hasta tener 8 píxeles con dato). */
function negros(F, m, sinDato, cielo) {
  return sinDato.filter(function (i) {
    var x0 = i % F.ancho, y0 = (i - x0) / F.ancho, v = [];
    for (var h = 4; v.length < 8 && h < F.ancho; h *= 2) {
      v = [];
      for (var dy = -h; dy <= h; dy++) for (var dx = -h; dx <= h; dx++) {
        var xx = x0 + dx, yy = y0 + dy, j = yy * F.ancho + xx;
        if (xx >= 0 && yy >= 0 && xx < F.ancho && yy < F.alto && F.datos[j] === F.datos[j]) v.push(F.datos[j] - cielo);
      }
    }
    return !(m.limpio[i] - cielo >= 0.5 * mediana(v));
  });
}
/* Jueces de una planetaria con el Gaia de `est` (con la marca de nudo o sin ella). */
function juzga(n, F, est) {
  var gal = L.galDeFila(fila(n)), ref = L.montar(F, gal, est, CAT), cielo = P.ps1Cielo(F.datos, F.ancho, F.alto);
  var dentro = dentroDe(ref), sinDato = dentro.filter(function (i) { return F.datos[i] !== F.datos[i]; });
  var enPx = P.ps1EstrellasEnPixeles({ ancho: F.ancho, alto: F.alto, afin: ref.afin, wcs: F.wcs || null }, gal, est);
  console.log([n, 'todo', enPx.length, ref.enEscena.length, '1.00', '0.00', sinDato.length, negros(F, ref, sinDato, cielo).length, '—', '—', '—', '—'].join('\t'));
  AUMENTOS.forEach(function (x) {
    var mlim = mlim200(x), m = L.montar(F, gal, est, CAT, mlim);
    var mord = mordida(m, ref, dentro, cielo);
    /* Relleno en vacío: las débiles de la escena, giradas 90, 180 y 270° sobre el centro, se quitan de la imagen
       y el relleno se compara con lo que había. Ahí también hay gas y nudos: mide cuánto se aparta el relleno
       de la imagen real, no de una nebulosa lisa. Sin marca de nudo, y solo los píxeles a más de 4″ del
       centro: los mismos para cualquier ley de relleno. */
    var a = ref.afin, r4 = PS1.centroGalaxiaAs * Math.hypot(a.xn, a.yn), cuantas = 0;
    var errs = [[0, 1], [-1, 0], [0, -1]].map(function (g) {
      var giradas = enPx.filter(function (e) { return e.g > mlim && P.ps1FuenteEnEscena(ref.escena, a, e.x, e.y); })
        .map(function (e) { var dx = e.x - a.cx, dy = e.y - a.cy; return { x: a.cx + g[0] * dx - g[1] * dy, y: a.cy + g[1] * dx + g[0] * dy, rPx: e.rPx, rAs: e.rAs, g: e.g, i: e.i }; })
        .filter(function (e) { return Math.hypot(e.x - a.cx, e.y - a.cy) > r4; });
      var vacio = P.ps1QuitarEstrellas(F.datos, F.ancho, F.alto, giradas, { afin: a, ba: gal.ba, pa: gal.pa, escena: ref.escena, mlim: mlim }), err = [];
      dentro.forEach(function (i) { if (Math.hypot(i % F.ancho - a.cx, Math.floor(i / F.ancho) - a.cy) > r4 && vacio[i] !== F.datos[i] && F.datos[i] - cielo > 0) err.push(Math.abs(vacio[i] - F.datos[i]) / (F.datos[i] - cielo)); });
      cuantas = giradas.length;
      return mediana(err);
    });
    console.log([n, x, enPx.length, m.enEscena.length, n2(luz(m, ref, cielo, 2) / luz(ref, ref, cielo, 2)), n2(mord), sinDato.length, negros(F, m, sinDato, cielo).length, cuantas,
      errs.map(n2).join(' / '), n2(mediana(errs)), desacuerdos(F, gal, est, enPx, ref, mlim, mlim) + ' (' + desacuerdos(F, gal, est, enPx, ref, mlim) + ')'].join('\t'));
  });
  return ref;
}
/* La estrella de G 15,56 de NGC 6720, a 33,92″ del centro: luz de su disco entre la que da el anillo de
   la nebulosa a la misma distancia del centro (mediana por radio, sin los discos quitados), en la mitad del
   disco que mira al centro y en la otra. Control nulo: el mismo disco girado sobre el centro cada 15°, en
   los sitios donde no pisa ninguna estrella quitada: ahí el cociente mide solo la asimetría de la nebulosa. */
function disco6720(F, est) {
  var gal = L.galDeFila(fila('NGC 6720')), cielo = P.ps1Cielo(F.datos, F.ancho, F.alto);
  [100, 200].forEach(function (x) {
    var mlim = mlim200(x), m = L.montar(F, gal, est, CAT, mlim), a = m.afin, esc = 1 / Math.hypot(a.xn, a.yn);
    var enPx = P.ps1EstrellasEnPixeles({ ancho: F.ancho, alto: F.alto, afin: a, wcs: F.wcs || null }, gal, est);
    var quitadas = enPx.filter(function (e) { return m.enEscena.indexOf(est[e.i]) < 0; });
    var e = enPx.find(function (s) { return Math.abs(s.g - 15.56) < 0.005 && Math.hypot(s.x - a.cx, s.y - a.cy) * esc < 38; });
    var pisa = function (q, y) { return quitadas.some(function (s) { return Math.hypot(q - s.x, y - s.y) <= s.rPx; }); };
    var anillo = {}, perfil = {};
    for (var y = 0; y < m.alto; y++) for (var q = 0; q < m.ancho; q++) {
      var v = m.limpio[y * m.ancho + q], k = Math.round(Math.hypot(q - a.cx, y - a.cy) * esc);
      if (v === v && k <= 45 && !pisa(q, y)) (anillo[k] = anillo[k] || []).push(v - cielo);
    }
    Object.keys(anillo).forEach(function (k) { perfil[k] = mediana(anillo[k]); });
    var mide = function (cx, cy) {
      var r0 = Math.hypot(cx - a.cx, cy - a.cy), s = [0, 0], t = [0, 0];
      for (var y = 0; y < m.alto; y++) for (var q = 0; q < m.ancho; q++) {
        if (Math.hypot(q - cx, y - cy) > e.rPx) continue;
        var r = Math.hypot(q - a.cx, y - a.cy), v = m.limpio[y * m.ancho + q], h = r < r0 ? 0 : 1;
        if (v !== v || !(perfil[Math.round(r * esc)] === perfil[Math.round(r * esc)])) continue;
        s[h] += v - cielo; t[h] += perfil[Math.round(r * esc)];
      }
      return [s[0] / t[0], s[1] / t[1]];
    };
    var en = mide(e.x, e.y), nulo = [[], []], angulos = [];
    for (var g = 15; g < 360; g += 15) {
      var c = Math.cos(g * Math.PI / 180), w = Math.sin(g * Math.PI / 180), dx = e.x - a.cx, dy = e.y - a.cy;
      var gx = a.cx + c * dx - w * dy, gy = a.cy + w * dx + c * dy;
      if (quitadas.some(function (s) { return Math.hypot(gx - s.x, gy - s.y) < s.rPx + e.rPx; })) continue;
      var u = mide(gx, gy); nulo[0].push(u[0]); nulo[1].push(u[1]); angulos.push(g);
    }
    console.log('NGC 6720, G ' + e.g.toFixed(2) + ', ' + x + '×, conservada ' + (quitadas.indexOf(e) < 0 ? 'sí' : 'no') +
      ': mitad de dentro ' + n2(en[0]) + ' (nulo por ángulo ' + nulo[0].map(function (v, k) { return angulos[k] + '°:' + n2(v); }).join(' ') + '), mitad de fuera ' + n2(en[1]) +
      ' (nulo ' + nulo[1].map(n2).sort().join(' ') + ')');
  });
}
function jueces() {
  return Promise.all(PN.map(function (n) { return hips(L.galDeFila(fila(n))); })).then(function (Fs) {
    console.log('código: ' + (process.argv[3] || 'resources/js/bitacora-ps1.js') + '; imagen HiPS; Gaia DR4 de scripts/fixtures/gaia' + (process.argv[4] ? ', nudos: ' + process.argv[4] : ''));
    console.log('(«todo»: sin límite de magnitud, no se borra nada dentro del objeto; es la referencia)');
    console.log('objeto\t×\tfuentes\tconservadas\tcentro 2″\tmordida\tsin dato\tnegros\tgiradas\terror del relleno a 90 / 180 / 270°\tel del medio\tveredictos distintos imagen/capa (control: lista pedida sin límite)');
    PN.forEach(function (n, i) { juzga(n, Fs[i], estrellas(n, process.argv[4])); });
    disco6720(Fs[PN.indexOf('NGC 6720')], estrellas('NGC 6720', process.argv[4]));
  });
}

/* ¿Cuánto muerde el relleno si el indicador reconoce solo una parte de las fuentes? Marcas al azar sobre
   scripts/fixtures/gaia, con semilla fija; no usa las columnas del indicador. */
function azar() {
  var PARTES = [0, 0.3, 0.5, 0.6, 0.73, 0.83, 0.91, 1], SORTEOS = 41, todas = PARTES.map(function () { return 1; });
  /* Listón V2: la mitad de la mordida de hoy a 100× (jueces_hoy.txt); en NGC 6720, que no suba. */
  var V2 = { 'NGC 7662': 0.49 / 2, 'NGC 2392': 0.13 / 2, 'NGC 7009': 0.55 / 2, 'NGC 6720': 0.04, 'NGC 3242': 0.43 / 2, 'NGC 6210': 0.41 / 2, 'NGC 6826': 0.36 / 2 };
  return Promise.all(PN.map(function (n) { return hips(L.galDeFila(fila(n))); })).then(function (Fs) {
    console.log('código: ' + (process.argv[3] || 'resources/js/bitacora-ps1.js') + '; 200 mm, 100×; mordida mediana (mín-máx) de ' + SORTEOS + ' sorteos, según la parte de las fuentes marcada nudo');
    console.log('objeto\tlistón V2\t' + PARTES.join('\t') + '\t(tras la barra, parte de los sorteos que pasa V2)');
    PN.forEach(function (n, i) {
      var gal = L.galDeFila(fila(n)), cielo = P.ps1Cielo(Fs[i].datos, Fs[i].ancho, Fs[i].alto), est = estrellas(n, 'todos'), a = 898;
      var ref = L.montar(Fs[i], gal, est, CAT), dentro = dentroDe(ref);
      var rnd = function () { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; };
      console.log(n + '\t' + V2[n].toFixed(3) + '\t' + PARTES.map(function (p, ip) {
        var v = [];
        for (var k = 0; k < (p > 0 && p < 1 ? SORTEOS : 1); k++) {
          v.push(mordida(L.montar(Fs[i], gal, est.map(function (e) { return e.slice(0, 6).concat([rnd() < p]); }), CAT, mlim200(100)), ref, dentro, cielo));
        }
        var pasa = v.filter(function (m) { return m <= V2[n]; }).length / v.length;
        todas[ip] *= pasa;
        return n2(mediana(v)) + (v.length > 1 ? ' (' + n2(Math.min.apply(null, v)) + '-' + n2(Math.max.apply(null, v)) + ')' : '') + ' | ' + n2(pasa);
      }).join('\t'));
    });
    console.log('las siete a la vez\t\t' + todas.map(n2).join('\t'));
  });
}

/* NGC 6888 y galaxias con Gaia fijado: el cambio es solo de las PN, y no puede mover nada aquí. */
var IGUALES = ['NGC 6888', 'NGC 3031', 'NGC 4594', 'NGC 5194', 'NGC 5457', 'NGC 205', 'NGC 221', 'NGC 4374', 'NGC 4486', 'NGC 1068'];
function identidad() {
  var nuevo = window.BitacoraPS1;
  require(path.resolve(process.argv[3]));
  var viejo = window.BitacoraPS1;
  if (viejo === nuevo) throw new Error('identidad: hace falta la ruta del bitacora-ps1.js viejo');
  var lista = process.argv[4] ? process.argv[4].split(',') : IGUALES, control = process.argv[5] === 'control';
  var filas = lista.map(function (n) { return CAT.find(function (f) { return clave(f[0]) === clave(n) || clave(f[1]) === clave(n); }); });
  return Promise.all(filas.map(function (f) { return hips(L.galDeFila(f)); })).then(function (Fs) {
    console.log('objeto\t×\tfuentes\tpíxeles distintos\tlista de la capa distinta\tcontrol: píxeles que cambian con otro límite');
    lista.forEach(function (n, i) {
      var gal = L.galDeFila(filas[i]), est = estrellas(n, 'todos');
      var con = function (cod, m) { window.BitacoraPS1 = cod; return L.montar(Fs[i], gal, est, CAT, m); };
      var difs = function (p, q) { var k = 0; for (var j = 0; j < p.datos.length; j++) if (!Object.is(p.datos[j], q.datos[j]) || !Object.is(p.limpio[j], q.limpio[j])) k++; return k; };
      AUMENTOS.forEach(function (x) {
        var v = con(viejo, mlim200(x)), w = con(nuevo, mlim200(x));
        console.log([n, x, est.length, difs(v, w), v.enEscena.length !== w.enEscena.length || v.enEscena.some(function (e, k) { return e !== w.enEscena[k]; }) ? 'sí' : 'no',
          control ? difs(v, con(viejo, mlim200(x) + 3)) : '—'].join('\t'));
      });
    });
  });
}

/* Gaia DR4 con las dos columnas del indicador, 300″ alrededor de cada objeto (NGC 6888, 700″). */
var TAP = ['https://gea.esac.esa.int/tap-server/tap/sync', 'https://gaia.ari.uni-heidelberg.de/tap/sync'];
function gaia898(n, radio) {
  var ruta = path.join(DIR898, 'gaia_' + clave(n).toLowerCase() + '.csv');
  if (fs.existsSync(ruta)) return Promise.resolve(fs.readFileSync(ruta, 'utf8'));
  var g = L.galDeFila(fila(n));
  var q = 'SELECT ra, dec, phot_g_mean_mag, astrometric_params, ipd_gof_harmonic_amplitude FROM gaiadr4.gaia_source WHERE 1 = CONTAINS(POINT(ra, dec), CIRCLE(' +
    g.ra + ', ' + g.dec + ', ' + (radio / 3600).toFixed(6) + ')) AND phot_g_mean_mag <= 20';
  var intento = function (k) {
    return fetch(TAP[k % 2], { method: 'POST', signal: AbortSignal.timeout(25000),
      body: new URLSearchParams({ REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'csv', QUERY: q }) })
      .then(function (r) { return r.text().then(function (t) { if (!r.ok || !/^ra,dec/.test(t)) throw new Error(r.status + ' ' + t.slice(0, 160)); return t; }); })
      .then(function (t) { fs.mkdirSync(DIR898, { recursive: true }); fs.writeFileSync(ruta, t.trim() + '\n'); console.error(n + ': ' + new URL(TAP[k % 2]).host); return t; })
      .catch(function (e) {
        if (k >= 5) throw new Error(n + ': ' + e.message);
        return new Promise(function (s) { setTimeout(s, 3000); }).then(function () { return intento(k + 1); });
      });
  };
  return intento(0);
}
function indicador() {
  var nombres = PN.concat('NGC 6888');
  return Promise.allSettled(nombres.map(function (n) { return gaia898(n, n === 'NGC 6888' ? 700 : 300); })).then(function (rs) {
    var campoN = 0, campoK = 0, campo = [];
    var esNudo = function (e, corte) { return e.g >= 15 && e.par === 3 && e.amp > corte; };   // con G < 15 la página no tiene la marca
    console.log('Gaia DR4, G ≤ 20. Nudo: G ≥ 15, astrometric_params = 3 y ipd_gof_harmonic_amplitude > ' + CORTE);
    console.log('objeto\tdentro\tcampo esperado\texceso\tnudos\tnudos en exceso / exceso\tcampo: nudos/fuentes\tserían nudo con G<15\tG de los nudos (mín, mediana, máx)');
    rs.forEach(function (r, i) {
      var n = nombres[i], hii = n === 'NGC 6888';
      if (r.status !== 'fulfilled') { console.log(n + '\tsin respuesta: ' + r.reason.message); return; }
      var g = L.galDeFila(fila(n)), b = hii ? 451.6 : P.ps1RadioBordeAs(g), r1 = hii ? 500 : 120, r2 = hii ? 700 : 300;
      var est = r.value.trim().split('\n').slice(1).map(function (l) {
        var c = l.split(','); return { d: distAs(+c[0], +c[1], g.ra, g.dec), g: +c[2], par: +c[3], amp: c[4] === '' || c[4] === undefined ? NaN : parseFloat(c[4]) };
      });
      var den = est.filter(function (e) { return e.d <= b; }), fue = est.filter(function (e) { return e.d > r1 && e.d <= r2; });
      var razon = b * b / (r2 * r2 - r1 * r1), nud = den.filter(function (e) { return esNudo(e, CORTE); }), fal = fue.filter(function (e) { return esNudo(e, CORTE); });
      var exc = den.length - fue.length * razon, gs = nud.map(function (e) { return e.g; }).sort(function (p, q) { return p - q; });
      if (!hii) { campoN += fue.length; campoK += fal.length; campo = campo.concat(fue); }
      console.log([n, den.length, n2(fue.length * razon), n2(exc), nud.length, exc >= 10 ? n2((nud.length - fal.length * razon) / exc) : 'no se juzga',
        fal.length + '/' + fue.length + ' = ' + n2(fal.length / fue.length), den.filter(function (e) { return e.g < 15 && e.par === 3 && e.amp > CORTE; }).length,
        gs.length ? [gs[0], mediana(gs), gs[gs.length - 1]].map(n2).join(', ') : '—'].join('\t'));
      console.log('  corte (solo informa): ' + [0.05, 0.075, 0.1, 0.125, 0.15, 0.2, 0.3].map(function (c) {
        return c + ' → ' + den.filter(function (e) { return esNudo(e, c); }).length + ' dentro, ' + n2(fue.filter(function (e) { return esNudo(e, c); }).length / fue.length) + ' campo';
      }).join('; '));
    });
    var faltan = PN.filter(function (n, i) { return rs[i].status !== 'fulfilled'; });
    if (faltan.length) { console.log('controles juntos: no concluye, falta ' + faltan.join(', ')); return; }
    console.log('controles juntos (siete campos, 120-300″): ' + campoK + '/' + campoN + ' = ' + (campoK / campoN).toFixed(3));
  });
}

/* Por qué falla un listón de `jueces`: separa los píxeles que PS1 trae con dato de los que trae sin él, donde
   también la referencia es un relleno. Solo informa: no cambia ningún veredicto. */
/* Escala entre G y el pico en la imagen, con estrellas de campo aisladas de los siete recortes juntos: en
   cada uno hay muy pocas. Toma g ≈ G. Devuelve, por fuente, pico previsto / luz local (mediana de 1,5 a 3″). */
function partesDeLuz(Fs) {
  var campos = PN.map(function (n, k) {
    var F = Fs[k], gal = L.galDeFila(fila(n)), est = estrellas(n, 'medido'), r = L.montar(F, gal, est, CAT), a = r.afin, esc = 1 / Math.hypot(a.xn, a.yn);
    var px = P.ps1EstrellasEnPixeles({ ancho: F.ancho, alto: F.alto, afin: a, wcs: F.wcs || null }, gal, est);
    var anillo = function (e, r1, r2) {
      var v = [], q = Math.ceil(r2 / esc), x0 = Math.round(e.x), y0 = Math.round(e.y);
      for (var y = Math.max(0, y0 - q); y <= Math.min(F.alto - 1, y0 + q); y++) for (var x = Math.max(0, x0 - q); x <= Math.min(F.ancho - 1, x0 + q); x++) {
        var d = Math.hypot(x - e.x, y - e.y) * esc, z = F.datos[y * F.ancho + x];
        if (d >= r1 && d <= r2 && z === z) v.push(z);
      }
      return v;
    };
    var escala = [];
    px.forEach(function (e) {
      if (Math.hypot(e.x - a.cx, e.y - a.cy) * esc < 1.3 * P.ps1RadioBordeAs(gal) || e.g < 15.5 || e.g > 19.5 || e.nudo) return;
      if (px.some(function (o) { return o !== e && Math.hypot(o.x - e.x, o.y - e.y) * esc < 5 && o.g < e.g + 2; })) return;
      var c = anillo(e, 0, 1), f = anillo(e, 4, 6), pico = c.length >= 3 && f.length >= 20 ? Math.max.apply(null, c) - mediana(f) : 0;
      if (pico > 0) escala.push(Math.log10(pico) + 0.4 * e.g);
    });
    return { px: px, anillo: anillo, escala: escala, cielo: P.ps1Cielo(F.datos, F.ancho, F.alto) };
  });
  var k = mediana([].concat.apply([], campos.map(function (c) { return c.escala; })));
  console.log('escala común log10(pico) + 0,4 G = ' + k.toFixed(2) + '; por objeto (estrellas): ' +
    campos.map(function (c, i) { return PN[i] + ' ' + (c.escala.length ? mediana(c.escala).toFixed(2) : '—') + ' (' + c.escala.length + ')'; }).join(', '));
  return campos.map(function (c) {
    var parte = {};
    c.px.forEach(function (e) { var v = c.anillo(e, 1.5, 3), l = v.length ? mediana(v) - c.cielo : 0; parte[e.i] = l > 0 ? Math.pow(10, k - 0.4 * e.g) / l : Infinity; });
    return parte;
  });
}
function fallos() {
  return Promise.all(PN.map(function (n) { return hips(L.galDeFila(fila(n))); })).then(function (Fs) {
    console.log('200 mm, 100×, nudos medidos');
    if (LUZ) {
      console.log('EXPLORATORIO, después de ver los datos: se queda toda fuente con pico previsto < ' + LUZ + ' de la luz local' + (process.argv[5] === 'union' ? ', y los nudos de la regla del ADR' : ''));
      var partes = partesDeLuz(Fs);
    }
    if (OTRO < Infinity) {
      var campo = [].concat.apply([], PN.map(function (n) {
        var g = L.galDeFila(fila(n));
        return fs.readFileSync(path.join(DIR898, 'gaia_' + clave(n).toLowerCase() + '.csv'), 'utf8').trim().split('\n').slice(1).map(function (l) { return l.split(','); })
          .filter(function (c) { var d = distAs(+c[0], +c[1], g.ra, g.dec); return +c[2] >= 15 && d > 120 && d <= 300; });
      }));
      var falsas = campo.filter(function (c) { return +c[3] === 3 && parseFloat(c[4]) > CORTE || parseFloat(c[4]) > OTRO; }).length;
      console.log('EXPLORATORIO, después de ver los datos: también es nudo toda fuente con asimetría > ' + OTRO +
        '; estrellas de campo tomadas por nudo (siete campos, 120-300″): ' + falsas + '/' + campo.length + ' = ' + (falsas / campo.length).toFixed(3));
    }
    console.log('objeto\tpíxeles en 2″ (sin dato)\tcentro: con dato\tcentro: sin dato\tmordida\tmordida solo con dato\tsin dato en el objeto (a más de 4″)\tborradas dentro');
    var nudos = [];
    PN.forEach(function (n, k) {
      var gal = L.galDeFila(fila(n)), F = Fs[k], est = estrellas(n, 'medido'), cielo = P.ps1Cielo(F.datos, F.ancho, F.alto);
      if (LUZ) {
        var ag = L.montar(F, gal, est, CAT), sitios = P.ps1EstrellasEnPixeles({ ancho: F.ancho, alto: F.alto, afin: ag.afin, wcs: F.wcs || null }, gal, est)
          .filter(function (e) { return P.ps1FuenteEnEscena(ag.escena, ag.afin, e.x, e.y) && Math.hypot(e.x - ag.afin.cx, e.y - ag.afin.cy) / Math.hypot(ag.afin.xn, ag.afin.yn) > 4 && partes[k][e.i] < Infinity; })
          .map(function (e) { return e.g + 2.5 * Math.log10(partes[k][e.i] / LUZ); }).sort(function (x, y) { return x - y; });
        console.log('  G desde la que una fuente se queda, en los sitios de Gaia dentro de ' + n + ' (mínimo, mediana, máximo): ' + [sitios[0], mediana(sitios), sitios[sitios.length - 1]].map(function (v) { return v.toFixed(1); }).join(' / '));
      }
      if (LUZ) est.forEach(function (e, i) { e[6] = partes[k][i] < LUZ || process.argv[5] === 'union' && e[6]; });
      var ref = L.montar(F, gal, est, CAT), m = L.montar(F, gal, est, CAT, mlim200(100)), a = ref.afin, esc = 1 / Math.hypot(a.xn, a.yn);
      var d = function (i) { return Math.hypot(i % F.ancho - a.cx, Math.floor(i / F.ancho) - a.cy) * esc; };
      var hay = function (i) { return F.datos[i] === F.datos[i]; }, no = function (i) { return !hay(i); };
      var dentro = dentroDe(ref), c2 = dentro.filter(function (i) { return d(i) <= 2; }), sin = dentro.filter(no);
      var razon = function (is) { var s = function (q) { return is.reduce(function (t, i) { return t + q.limpio[i] - cielo; }, 0); }; return is.length ? (s(m) / s(ref)).toFixed(3) : '—'; };
      var enPx = P.ps1EstrellasEnPixeles({ ancho: F.ancho, alto: F.alto, afin: a, wcs: F.wcs || null }, gal, est);
      var borradas = enPx.filter(function (e) { return P.ps1FuenteEnEscena(ref.escena, a, e.x, e.y) && m.enEscena.indexOf(est[e.i]) < 0; });
      console.log([n, c2.length + ' (' + c2.filter(no).length + ')', razon(c2.filter(hay)), razon(c2.filter(no)), mordida(m, ref, dentro, cielo).toFixed(4),
        (mordida(m, ref, dentro.filter(hay), cielo) * dentro.filter(hay).length / dentro.length).toFixed(4), sin.length + ' (' + sin.filter(function (i) { return d(i) > 4; }).length + ')', borradas.length].join('\t'));
      /* Nudos conservados a más de 4″: luz en 1″, solo píxeles con dato y sin el disco de una estrella de fuera del
         objeto (su relleno por isofotas cambia con lo que se borre dentro). Sin disco borrado encima tiene que dar 1. */
      var deFuera = enPx.filter(function (e) { return !P.ps1FuenteEnEscena(ref.escena, a, e.x, e.y); });
      var bajo = function (lista, i) { var x = i % F.ancho, y = Math.floor(i / F.ancho); return lista.some(function (e) { return Math.hypot(e.x - x, e.y - y) <= Math.max(1, e.rPx); }); };
      var tapados = [], libres = [], ciegos = 0;
      enPx.forEach(function (e) {
        if (!e.nudo || m.enEscena.indexOf(est[e.i]) < 0 || Math.hypot(e.x - a.cx, e.y - a.cy) * esc <= 4) return;
        var is = dentro.filter(function (i) { return hay(i) && Math.hypot(i % F.ancho - e.x, Math.floor(i / F.ancho) - e.y) * esc <= 1 && !bajo(deFuera, i); });
        if (!is.length) { ciegos++; return; }
        (is.some(function (i) { return bajo(borradas, i); }) ? tapados : libres).push(+razon(is));
      });
      var menos = function (q) { return tapados.filter(function (v) { return v < q; }).length; };
      nudos.push([n, tapados.length + libres.length + ciegos, ciegos, libres.length, libres.length ? Math.min.apply(null, libres).toFixed(3) + ' a ' + Math.max.apply(null, libres).toFixed(3) : '—',
        tapados.length, tapados.length ? mediana(tapados.slice()).toFixed(2) : '—', menos(0.9), menos(0.5)]);
      negros(F, m, sin, cielo).forEach(function (i) {
        var x = i % F.ancho, y = Math.floor(i / F.ancho);
        console.log('  negro a ' + d(i).toFixed(2) + '″: ' + (m.limpio[i] - cielo).toFixed(0) + ', referencia ' + (ref.limpio[i] - cielo).toFixed(0) + '; discos borrados encima: ' +
          (borradas.filter(function (e) { return Math.hypot(e.x - x, e.y - y) <= e.rPx; }).map(function (e) { return 'G ' + e.g.toFixed(2) + ' a ' + d(Math.round(e.y) * F.ancho + Math.round(e.x)).toFixed(2) + '″, radio ' + e.rAs.toFixed(1) + '″'; }).join('; ') || 'ninguno'));
      });
    });
    console.log('\nNudos conservados a más de 4″ del centro: luz en 1″ contra la referencia, solo píxeles con dato y sin disco de una estrella de fuera');
    console.log('objeto\tnudos\tsin ningún píxel así\tsin disco borrado encima\tsu luz (nulo: 1)\tcon disco borrado encima\tmediana de su luz\tpierden > 10 %\tpierden > 50 %');
    nudos.concat([nudos.reduce(function (t, r) { return t.map(function (v, q) { return typeof v === 'number' ? v + r[q] : v; }); }, ['total', 0, 0, 0, '', 0, '', 0, 0])])
      .forEach(function (r) { console.log(r.join('\t')); });
  });
}

/* Brillo de cada nebulosa a 4-9″ del centro, en mag/″²: simulador_ocular/docs/referencias/nudos-y-relleno-en-planetarias.md, § 3. */
async function ojo() {
  var SB = { 'NGC 7009': 14.6, 'NGC 3242': 15.0, 'NGC 7662': 15.2, 'NGC 6826': 15.6, 'NGC 2392': 16.2, 'NGC 6210': 16.2, 'NGC 6720': 18.6 };
  var X = [40, 100, 200, 400], todos = [];
  console.log('Contraste umbral (Cmin de ctxFotometrico, ley H2c) de un punto de 1,2″ con la nebulosa como fondo; entre paréntesis, brillo del fondo en el ojo');
  [200, 400].forEach(function (ap) {
    console.log('\n' + ap + ' mm\tmag/″²\t' + X.map(function (x) { return x + '×'; }).join('\t'));
    Object.keys(SB).forEach(function (n) {
      console.log([n, SB[n].toFixed(1)].concat(X.map(function (x) {
        var c = R.ctxFotometrico({ sqm: SB[n], pupilaOjo: 7, pupilaSalida: ap / x, aumentos: x, transmision: 0.9 }, 1.2 / 60);
        todos.push(c.Cmin);
        return c.Cmin.toFixed(2) + ' (' + c.SBe.toFixed(1) + ')';
      })).join('\t'));
    });
  });
  console.log('\nmínimo ' + Math.min.apply(null, todos).toFixed(2) + ', máximo ' + Math.max.apply(null, todos).toFixed(2));
}

var modo = { ojo: ojo, papel: papel, jueces: jueces, azar: azar, identidad: identidad, indicador: indicador, fallos: fallos }[process.argv[2]];
if (!modo) { console.error('modo: ojo, papel, jueces, azar, identidad, indicador o fallos'); process.exit(2); }
modo().catch(function (e) { console.error(e); process.exit(1); });
