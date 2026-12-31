#!/usr/bin/env node
/* #898: en las planetarias, ¿qué fuentes de Gaia se borran, y qué deja el relleno?

   El prerregistro (regla, jueces y listones) es el ADR
   simulador_ocular/docs/adr/0075-preregistro-la-central-y-los-nudos-de-una-planetaria-no-se-borran.md y, para
   `umbral`, el 0076-preregistro-una-fuente-debil-que-no-destaca-sobre-la-planetaria-no-se-borra.md.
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
         node scripts/harness_898_planetarias.js reserva       planetarias NO vistas: brillo de catálogo y
             recuentos de Gaia DR4 (GAVO, solo posición y G), sin abrir su imagen
         node scripts/harness_898_planetarias.js umbral <f> [lista] [vacias|js viejo]   los jueces del ADR 0076: una fuente débil
             se queda si su pico previsto es menor que `f` veces la luz local. Sin lista, las siete vistas
         node scripts/harness_898_planetarias.js codigo [lista]   comprobaciones C2, C3 y C4 del ADR 0076 con la regla ya
             escrita en resources/js/bitacora-ps1.js. Sin lista, las siete vistas y las once reservadas (C1 es `identidad`)
         node scripts/harness_898_planetarias.js potencia      qué podrá distinguir el juez de estrellas visibles en la
             reserva, y cuánto exagera el papel en las vistas (tras `reserva`; sin red ni imágenes)
         node scripts/harness_898_planetarias.js tapadas       qué parte de cada reservada y suplente tapa el disco de
             una estrella ancha: con 0,6 o más, producción no la pinta de la foto (tras `reserva`; sin red ni imágenes)
         node scripts/harness_898_planetarias.js escala        G → pico con las estrellas de campo de cada imagen
         node scripts/harness_898_planetarias.js nulo          exceso en sitios sin fuente, y con una estrella puesta
         node scripts/harness_898_planetarias.js origen        la misma textura en STScI y en HiPS
         node scripts/harness_898_planetarias.js indicador     Gaia DR4 (ESA, y ARI si ESA no contesta);
             guarda las filas en scripts/fixtures/gaia/898/ y no las vuelve a pedir
         `umbral`, `azar`, `fallos` y `jueces` con marca simulan las reglas con la marca de nudo, que producción ya no
         lee: solo se repiten con PS1_JS=<resources/js/bitacora-ps1.js del commit d63df82>, y sin él se paran.
         Red (todos menos `papel` y `ojo`): NODE_USE_ENV_PROXY=1 dentro del sandbox.
         Caché de imágenes: PS1_HARNESS_DIR. */
'use strict';

var fs = require('fs'), path = require('path'), v8 = require('v8'), crypto = require('crypto');
var RAIZ = path.join(__dirname, '..'), JS = path.join(RAIZ, 'simulador_ocular', 'resources', 'js');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.resolve(/^(jueces|azar)$/.test(process.argv[2]) && process.argv[3] || process.env.PS1_JS || path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js')));
require(path.join(JS, 'galaxias-datos.js'));
require(path.join(JS, 'nebulosas-datos.js'));
var R = window.BitacoraGaiaRender, P = window.BitacoraPS1, PS1 = P.cfg;
if ((/^(umbral|azar|fallos)$/.test(process.argv[2]) || process.argv[2] === 'jueces' && process.argv[4]) && !PS1.nudoBordeMaxAs) {
  console.error(process.argv[2] + ': hace falta el bitacora-ps1.js del commit d63df82, que aún lee la marca de nudo (ver la cabecera)'); process.exit(2);
}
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
    .map(function (l) { var c = l.split(','); return [+c[0], +c[1], +c[2], null, false, false, +c[2] >= 15 && (+c[3] === 3 && parseFloat(c[4]) > CORTE || parseFloat(c[4]) > OTRO), +c[3], c[4] === '' || c[4] === undefined ? NaN : parseFloat(c[4])]; })
    .filter(function (e) { return distAs(e[0], e[1], g.ra, g.dec) <= 0.75 * g.ladoArcmin * 60; });
}
function distAs(ra1, dec1, ra2, dec2) {
  var dra = ((((ra1 - ra2) + 540) % 360) - 180) * Math.cos(dec2 * Math.PI / 180);
  return Math.hypot(dra, dec1 - dec2) * 3600;
}
function mediana(v) { v = v.slice().sort(function (a, b) { return a - b; }); return v.length ? v[v.length >> 1] : NaN; }
/* mulberry32. El producto a·1103515245 en coma flotante pasa de 2^53 y se repite cada 10 466 números. */
function sorteador(a) {
  return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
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
  var escalas = window.BITACORA_NEBULOSAS.filter(function (f) { return f[12] === 'PN' && P.ps1GalaxiasDelCampo([f], f[2], f[3], P.ps1LadoArcmin(f[4])).length; }).map(function (f) { var l = P.ps1LadoArcmin(f[4]); return l * 60 / P.ps1SalidaParche(l); });
  console.log('Escala de sus parches: de ' + Math.min.apply(null, escalas).toFixed(3) + ' a ' + Math.max.apply(null, escalas).toFixed(3) + '″ por píxel');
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
      var gal = L.galDeFila(fila(n)), cielo = P.ps1Cielo(Fs[i].datos, Fs[i].ancho, Fs[i].alto), est = estrellas(n, 'todos'), rnd = sorteador(898);
      var ref = L.montar(Fs[i], gal, est, CAT), dentro = dentroDe(ref);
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
    return fetch(TAP[k % 2], { method: 'POST', signal: AbortSignal.timeout(90000),
      body: new URLSearchParams({ REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'csv', MAXREC: '20001', QUERY: q }) })
      .then(function (r) { return r.text().then(function (t) { if (!r.ok || !/^ra,dec/.test(t)) throw new Error(r.status + ' ' + t.slice(0, 160)); if (t.trim().split('\n').length > 20001) throw new Error('cortada en MAXREC'); return t; }); })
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

/* Planetarias nuevas para el ADR del umbral local, elegidas sin ver ni su imagen ni las columnas del indicador:
   brillo medio del catálogo y recuentos de Gaia DR4 (GAVO, solo posición y G ≤ 20). Una estrella tiene parte ≥ 0,25
   si G ≤ SB + 0,6 y < 0,10 si G > SB + 1,6 (0,50″/px, brillo central ≈ G + 0,9 mag/″²). */
async function reserva() {
  var dir = process.env.PS1_HARNESS_DIR || path.join(require('os').tmpdir(), 'bitacora-ps1-harness'), lim = mlim200(100), filas = [], sin = [];
  var cola = window.BITACORA_NEBULOSAS.filter(function (f) {
    if (f[12] !== 'PN' || PN.some(function (n) { return clave(n) === clave(f[0]); }) || !P.ps1GalaxiasDelCampo([f], f[2], f[3], P.ps1LadoArcmin(f[4])).length) return false;
    var g = L.galDeFila(f); return g.dec > -28 && g.magV > 0 && P.ps1RadioBordeAs(g) > 6;
  });
  var total = cola.length;
  function pide(g) {
    var ruta = path.join(dir, 'reserva_' + clave(g.nombre).replace(/\W/g, '_') + '.csv');
    if (fs.existsSync(ruta)) return Promise.resolve(fs.readFileSync(ruta, 'utf8'));
    var q = "SELECT ra, dec, phot_g_mean_mag FROM gaia.dr4lite WHERE 1 = CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS', " + g.ra + ', ' + g.dec + ', ' + (200 / 3600).toFixed(6) + ')) AND phot_g_mean_mag <= 20';
    return fetch('https://dc.g-vo.org/tap/sync', { method: 'POST', signal: AbortSignal.timeout(30000), body: new URLSearchParams({ REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'csv', MAXREC: '20001', QUERY: q }) })
      .then(function (r) { return r.text().then(function (t) { if (!r.ok || !/^ra,dec/.test(t)) throw new Error(r.status + ' ' + t.slice(0, 80)); if (t.trim().split('\n').length > 20001) throw new Error('cortada'); fs.writeFileSync(ruta, t); return t; }); });
  }
  await Promise.all([0, 1, 2, 3, 4, 5].map(async function () {
    for (var f; (f = cola.shift());) {
      var g = L.galDeFila(f), b = P.ps1RadioBordeAs(g), sb = g.magV + 2.5 * Math.log10(2 * Math.PI * g.reArcsec * g.reArcsec), t;
      try { t = await pide(g); } catch (e) { sin.push(f[0] + ' (' + e.message + ')'); continue; }
      var est = t.trim().split('\n').slice(1).map(function (l) { var c = l.split(',').map(Number); return { d: distAs(c[0], c[1], g.ra, g.dec), g: c[2] }; }).filter(function (e) { return e.g > lim; });
      var r1 = Math.max(1.3 * b, 40), area = (b * b - 16) * g.ba / (200 * 200 - r1 * r1);
      var campo = function (vale) { return est.filter(function (e) { return e.d > r1 && vale(e); }).length * area; };
      filas.push({ n: f[0], b: b, ba: g.ba, sb: sb, hay: est.filter(function (e) { return e.d > 4 && e.d <= b * Math.sqrt(g.ba); }).length, todas: campo(function () { return true; }),
        alta: campo(function (e) { return e.g <= sb + 0.6; }), punto: campo(function (e) { return e.g <= sb - 0.25; }), borra: est.filter(function (e) { return e.d > 4 && e.d <= b * Math.sqrt(g.ba) && e.g <= sb + 1.6; }).length, baja: campo(function (e) { return e.g > sb + 1.6; }) });
    }
  }));
  console.log('Planetarias de la capa fuera de las siete, con dec > −28°, magnitud y borde > 6″: ' + total + '; sin respuesta ' + sin.length + (sin.length ? ': ' + sin.join(', ') : ''));
  console.log('Fuentes con G > ' + lim.toFixed(2) + ' (el límite a 100×) a más de 4″ del centro; «campo», las esperadas por la densidad de fuera');
  console.log('objeto\tborde ″\tb/a\tSB mag/″²\tdentro\tcampo\tcampo con parte ≥ 0,55\tcampo con parte ≥ 0,25\tcampo con parte < 0,10\tde dentro, con parte ≥ 0,10 (las borra el umbral)');
  filas.sort(function (p, q) { return q.alta - p.alta; }).forEach(function (r) { console.log([r.n, r.b.toFixed(1), n2(r.ba), r.sb.toFixed(1), r.hay, n2(r.todas), n2(r.punto), n2(r.alta), n2(r.baja), r.borra].join('\t')); });
}

/* log10(pico) + 0,4 G de las estrellas de campo aisladas de un objeto, de menor a mayor: recorte de 8′. */
async function logsDeCampo(n, suma) {
  var gal = L.galDeFila(fila(n)), F = await hips({ ra: gal.ra, dec: gal.dec, ladoArcmin: 8 }), c0 = Math.cos(gal.dec * Math.PI / 180), b = P.ps1RadioBordeAs(gal);
  var q = fs.readFileSync(path.join(DIR898, 'gaia_' + clave(n).toLowerCase() + '.csv'), 'utf8').trim().split('\n').slice(1).map(function (l) {
    var f = l.split(',').map(Number);
    return { ra: f[0], dec: f[1], x: (F.ancho - 1) / 2 - (f[0] - gal.ra) * c0 * 3600 / F.escalaAs, y: (F.alto - 1) / 2 + (f[1] - gal.dec) * 3600 / F.escalaAs, g: f[2], d: distAs(f[0], f[1], gal.ra, gal.dec) };
  });
  var mide = function (gira) {
    var v = [];
    q.forEach(function (e) {
      if (e.d < Math.max(60, 1.3 * b) || e.d > 230 || e.g < 15.5 || e.g > 19.5) return;
      if (q.some(function (o) { return o !== e && Math.hypot(o.x - e.x, o.y - e.y) * F.escalaAs < 6 && o.g < e.g + 2; })) return;
      var s = { x: e.x, y: gira ? F.alto - 1 - e.y : e.y }, c = corona(F, s, F.escalaAs, 0, 1.2), f = corona(F, s, F.escalaAs, 4, 6);
      var pico = c.length >= 3 && f.length >= 20 ? Math.max.apply(null, c) - mediana(f) : 0;
      var mas = suma ? suma(e) : 0;
      if (pico > 0 && mas === mas) v.push(Math.log10(pico) + 0.4 * e.g + mas);
    });
    return v.sort(function (x, y) { return x - y; });
  };
  var u = mide(false), w = mide(true); return mediana(u.slice()) > mediana(w.slice()) ? u : w;   // el FITS puede venir con el norte abajo
}
/* ¿Explica el color la escala? Gaia DR4 de GAVO (gaia.dr4lite: posición, G, BP y RP). g − G con la relación publicada
   de Gaia (Riello et al. 2021, tabla C.2: G − g de SDSS en función de BP−RP), sin ajustar nada aquí. */
function gMenosG(c) { return -(0.2199 - 0.6365 * c - 0.1548 * c * c + 0.0064 * c * c * c); }
async function colores(n) {
  var ruta = path.join(DIR898, 'color_' + clave(n).toLowerCase() + '.csv'), g = L.galDeFila(fila(n));
  if (!fs.existsSync(ruta)) {
    var q = "SELECT ra, dec, phot_g_mean_mag, phot_bp_mean_mag, phot_rp_mean_mag FROM gaia.dr4lite WHERE 1 = CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS', " +
      g.ra + ', ' + g.dec + ', ' + (230 / 3600).toFixed(6) + ')) AND phot_g_mean_mag <= 20';
    for (var k = 0; ; k++) {
      try {
        var t = await (await fetch('https://dc.g-vo.org/tap/sync', { method: 'POST', signal: AbortSignal.timeout(25000), body: new URLSearchParams({ REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'csv', MAXREC: '20001', QUERY: q }) })).text();
        if (!/^ra,dec/.test(t) || t.trim().split('\n').length > 20001) throw new Error(t.slice(0, 160));
        fs.writeFileSync(ruta, t.trim() + '\n'); break;
      } catch (e) { if (k >= 5) throw new Error(n + ': ' + e.message); await new Promise(function (s) { setTimeout(s, 3000); }); }
    }
  }
  return fs.readFileSync(ruta, 'utf8').trim().split('\n').slice(1).map(function (l) { var c = l.split(','); return { ra: +c[0], dec: +c[1], g: +c[2], c: c[3] && c[4] ? c[3] - c[4] : NaN }; });
}
async function color() {
  var tablas = {}, r2 = function (x) { return x === undefined || x !== x ? '—' : x.toFixed(2); };
  await Promise.all(PN.map(async function (n) { tablas[n] = await colores(n); }));
  var de = function (n, e) { var o = tablas[n].find(function (q) { return distAs(q.ra, q.dec, e.ra, e.dec) < 0.3; }); return o ? o.c : NaN; };
  var resume = function (v) { v = v.slice().sort(function (a, b) { return a - b; }); return [v.length, r2(v[Math.floor(v.length / 2)]), v.length ? ((v[Math.floor(v.length * 0.84)] - v[Math.floor(v.length * 0.16)]) / 2).toFixed(3) : '—'].join('\t'); };
  console.log('log10(pico) + 0,4 G (cruda) y + 0,4 g (con color); dispersión = (p84 − p16) / 2. Estrellas aisladas de campo, HiPS');
  console.log('objeto\testrellas\tcruda\tdispersión\testrellas\tcon color\tdispersión\tBP−RP mediano\tdentro con color / dentro (G > 13,73)\tBP−RP mediano dentro');
  var todos = [[], []], porObjeto = [[], []];
  for (var n of PN) {
    var cru = await logsDeCampo(n, function (e) { return de(n, e) * 0; }), con = await logsDeCampo(n, function (e) { return 0.4 * gMenosG(de(n, e)); }), cs = [];
    await logsDeCampo(n, function (e) { cs.push(de(n, e)); return 0; });
    var g = L.galDeFila(fila(n)), b = P.ps1RadioBordeAs(g), d = tablas[n].filter(function (e) { var x = distAs(e.ra, e.dec, g.ra, g.dec); return x > 4 && x <= b && e.g > 13.73; }), dc = d.filter(function (e) { return e.c === e.c; });
    console.log([n, resume(cru), resume(con), r2(mediana(cs.filter(function (c) { return c === c; }))), dc.length + ' / ' + d.length, dc.length ? r2(mediana(dc.map(function (e) { return e.c; }))) : '—'].join('\t'));
    todos[0].push.apply(todos[0], cru); todos[1].push.apply(todos[1], con); porObjeto[0].push(mediana(cru.slice())); porObjeto[1].push(mediana(con.slice()));
  }
  console.log(['juntas', resume(todos[0]), resume(todos[1])].join('\t'));
  [0, 1].forEach(function (k) { console.log((k ? 'con color' : 'cruda') + ': mediana de las siete ' + mediana(porObjeto[k].slice()).toFixed(3) + ', de ' + Math.min.apply(null, porObjeto[k]).toFixed(3) + ' a ' + Math.max.apply(null, porObjeto[k]).toFixed(3)); });
  console.log('Por color, las siete juntas:\nBP−RP\testrellas\tcruda\tdispersión\testrellas\tcon color\tdispersión');
  for (var t of [[-1, 0.8], [0.8, 1.2], [1.2, 1.6], [1.6, 2], [2, 2.5], [2.5, 5]]) {
    var va = [], vb = [];
    for (var m of PN) {
      var en = function (e) { var c = de(m, e); return c >= t[0] && c < t[1] ? c : NaN; };
      va.push.apply(va, await logsDeCampo(m, function (e) { return en(e) * 0; })); vb.push.apply(vb, await logsDeCampo(m, function (e) { return 0.4 * gMenosG(en(e)); }));
    }
    console.log([t.join(' a '), resume(va), resume(vb)].join('\t'));
  }
  /* Escala prevista por el color del campo, sin imagen: mismas estrellas aisladas que logsDeCampo. */
  console.log('Escala cruda prevista = mediana con color de las siete − 0,4 (g − G) mediano del campo; sin abrir ninguna imagen');
  console.log('objeto\testrellas\tBP−RP mediano\tprevista\tmedida');
  await Promise.all(RESERVA.map(async function (n) { tablas[n] = await colores(n); }));
  PN.concat(RESERVA).forEach(function (n, i) {
    var g = L.galDeFila(fila(n)), b = P.ps1RadioBordeAs(g), q = tablas[n].map(function (e) { return Object.assign({ d: distAs(e.ra, e.dec, g.ra, g.dec) }, e); });
    var c = q.filter(function (e) { return e.c === e.c && e.d >= Math.max(60, 1.3 * b) && e.d <= 230 && e.g >= 15.5 && e.g <= 19.5 && !q.some(function (o) { return o !== e && distAs(o.ra, o.dec, e.ra, e.dec) < 6 && o.g < e.g + 2; }); }).map(function (e) { return e.c; });
    console.log([n, c.length, r2(mediana(c)), (mediana(porObjeto[1].slice()) - 0.4 * mediana(c.map(gMenosG))).toFixed(2), i < PN.length ? porObjeto[0][i].toFixed(2) : 'sin medir'].join('\t'));
  });
}
async function escala() {
  console.log('log10(pico) + 0,4 G, estrellas aisladas de 60 a 230″ del centro, 15,5 ≤ G ≤ 19,5, HiPS de 8′');
  console.log('objeto\testrellas\tmediana\tp16\tp84');
  var rs = await Promise.all(PN.map(function (n) { return logsDeCampo(n); })), ms = rs.map(function (v) { return mediana(v.slice()); });
  PN.forEach(function (n, i) { var v = rs[i]; console.log([n, v.length, ms[i].toFixed(3), v[Math.floor(v.length * 0.16)].toFixed(2), v[Math.floor(v.length * 0.84)].toFixed(2)].join('\t')); });
  console.log('mediana de las siete: ' + mediana(ms.slice()).toFixed(3) + '; de ' + Math.min.apply(null, ms).toFixed(3) + ' a ' + Math.max.apply(null, ms).toFixed(3) + '; estrellas ' + rs.reduce(function (t, v) { return t + v.length; }, 0));
}
function corona(F, e, esc, r1, r2, suma) {
  var v = [], q = Math.ceil(r2 / esc), x0 = Math.round(e.x), y0 = Math.round(e.y);
  for (var y = Math.max(0, y0 - q); y <= Math.min(F.alto - 1, y0 + q); y++) for (var x = Math.max(0, x0 - q); x <= Math.min(F.ancho - 1, x0 + q); x++) {
    var d = Math.hypot(x - e.x, y - e.y) * esc, z = F.datos[y * F.ancho + x];
    if (d >= r1 && d <= r2 && z === z) v.push(z + (suma ? suma(d) : 0));
  }
  return v;
}

/* Juez de «estrella visible»: exceso observado = (máximo en 1″ − mediana de 1,5 a 3″) / (esa mediana − cielo).
   Nulo: los sitios de Gaia de dentro girados 90, 180 y 270°, lejos de toda fuente. Potencia: una estrella
   gaussiana de 1,2″ de anchura puesta en esos mismos sitios. Solo las siete planetarias ya vistas. */
async function nulo() {
  var Fs = await Promise.all(PN.map(function (n) { return hips(L.galDeFila(fila(n))); })), PARTES = [0, 0.1, 0.25, 0.55, 1, 2], todos = PARTES.map(function () { return []; });
  console.log('Exceso observado en sitios sin fuente, con una estrella de esa parte de la luz local añadida: fracción con exceso ≥ 0,25 / ≥ 0,55');
  console.log('objeto\tsitios\t' + PARTES.map(function (q) { return q ? '+' + q : 'nulo'; }).join('\t'));
  var par = function (v) { return [0.25, 0.55].map(function (u) { return (v.filter(function (z) { return z >= u; }).length / v.length).toFixed(2); }).join(' / '); };
  PN.forEach(function (n, k) {
    var F = Fs[k], gal = L.galDeFila(fila(n)), est = estrellas(n, 'medido'), r = L.montar(F, gal, est, CAT), a = r.afin, esc = 1 / Math.hypot(a.xn, a.yn), cielo = P.ps1Cielo(F.datos, F.ancho, F.alto);
    var px = P.ps1EstrellasEnPixeles({ ancho: F.ancho, alto: F.alto, afin: a, wcs: F.wcs || null }, gal, est), v = PARTES.map(function () { return []; });
    px.forEach(function (e) {
      if (!P.ps1FuenteEnEscena(r.escena, a, e.x, e.y) || Math.hypot(e.x - a.cx, e.y - a.cy) * esc <= 4) return;
      var dx = e.x - a.cx, dy = e.y - a.cy;
      [[-dy, dx], [-dx, -dy], [dy, -dx]].forEach(function (g) {
        var s = { x: a.cx + g[0], y: a.cy + g[1] };
        if (!P.ps1FuenteEnEscena(r.escena, a, s.x, s.y) || px.some(function (o) { return Math.hypot(o.x - s.x, o.y - s.y) * esc < 2; })) return;
        var an = corona(F, s, esc, 1.5, 3), l = an.length ? mediana(an) - cielo : 0; if (!(l > 0)) return;
        PARTES.forEach(function (q, i) {
          var psf = function (d) { return q * l * Math.exp(-4 * Math.LN2 * d * d / 1.44); }, c = corona(F, s, esc, 0, 1, psf);
          if (c.length) { var z = (Math.max.apply(null, c) - mediana(corona(F, s, esc, 1.5, 3, psf))) / l; v[i].push(z); todos[i].push(z); }
        });
      });
    });
    console.log([n, v[0].length].concat(v[0].length ? v.map(par) : []).join('\t'));
  });
  console.log(['juntos', todos[0].length].concat(todos.map(par)).join('\t'));
}

/* ¿Da STScI el mismo brillo que HiPS? Texturas publicadas (STScI) contra el recorte de HiPS del mismo campo:
   mediana de la razón, restado el cielo, en el 10 % de píxeles más brillantes. */
async function origen() {
  if (!window.BitacoraPNG16) window.BitacoraPNG16 = require('../resources/js/bitacora-png16.js');
  var dir = path.join(__dirname, 'fixtures/dso'), red = global.fetch;
  global.fetch = function (u, o) {
    if (!/^file:/.test(u)) return red(u, o);
    var b = fs.readFileSync(u.slice(5));
    return Promise.resolve({ ok: true, arrayBuffer: function () { return Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }, json: function () { return Promise.resolve(JSON.parse(b)); } });
  };
  console.log('textura (STScI)\tclase\trazón HiPS/STScI\tcorrelación');
  await Promise.all(fs.readdirSync(dir).filter(function (f) { return /\.png$/.test(f); }).map(async function (f) {
    var base = path.join(dir, f.slice(0, -4)), sc = JSON.parse(fs.readFileSync(base + '.json')), cl = (window.BITACORA_NEBULOSAS.find(function (q) { return clave(q[0]) === clave(sc.nombre); }) || [])[12] || 'galaxia';
    try {
      var T = await P.ps1LeerTextura('file:' + base + '.png', 'file:' + base + '.json', {}), H = await B._interno.bajarHips(sc.ra, sc.dec, sc.ladoArcmin, T.ancho, PS1.banda, true), w = T.ancho, h = T.alto, mejor = null;
      [-1, 0, 1].forEach(function (dx) { [-1, 0, 1].forEach(function (dy) { [1, -1].forEach(function (s) {
        var A = [], C = [], q = function (x, y) { return H.datos[((s > 0 ? y : h - 1 - y) + dy) * w + x + dx]; };
        for (var y = 2; y < h - 2; y++) for (var x = 2; x < w - 2; x++) { var t = T.datos[y * w + x], z = q(x, y); if (t === t && z === z) { A.push(t); C.push(z); } }
        var ma = A.reduce(function (u, v) { return u + v; }, 0) / A.length, mc = C.reduce(function (u, v) { return u + v; }, 0) / C.length, xy = 0, xx = 0, yy = 0;
        for (var i = 0; i < A.length; i++) { xy += (A[i] - ma) * (C[i] - mc); xx += (A[i] - ma) * (A[i] - ma); yy += (C[i] - mc) * (C[i] - mc); }
        var c = xy / Math.sqrt(xx * yy); if (!mejor || c > mejor.c) mejor = { c: c, A: A, C: C };
      }); }); });
      var ct = P.ps1Cielo(T.datos, w, h), ch = P.ps1Cielo(H.datos, w, h), u = mejor.A.slice().sort(function (p, q) { return p - q; })[Math.floor(mejor.A.length * 0.9)], z = [];
      mejor.A.forEach(function (t, i) { if (t > u) z.push((mejor.C[i] - ch) / (t - ct)); });
      console.log([f.slice(0, -4), cl, mediana(z).toFixed(3), mejor.c.toFixed(3)].join('\t'));
    } catch (e) { console.log(f.slice(0, -4) + '\t' + cl + '\tsin respuesta: ' + e.message); }
  }));
}

/* Jueces del umbral local sobre una lista de planetarias. Reglas: A (umbral), B (umbral o nudo del ADR 0075), la del ADR 0075 y «conservar todo».
   «Estrella» = Gaia le da astrometría (astrometric_params ≠ 3) y asimetría ≤ 0,2. La parte propia usa la escala que dan
   las estrellas de campo de ESE objeto, no la constante de la regla. La mordida se cuenta contra una imagen ideal, sin las
   estrellas de parte propia ≥ 0,10: lo que falta de más es nebulosa. */
var ESCALA = 11.0, VISIBLE = 0.25, DEBILES = ['NGC6781', 'IC1295'];
/* Los listones del ADR 0076 sobre lo medido: `todo[regla|aumentos]` = [{n, c, propia, nCampo}], con c = las columnas de la tabla. */
function listones(todo, regla, x) {
  var v = todo[regla + '\t' + x], t = todo['conservar todo\t' + x], debil = function (o) { return DEBILES.indexOf(clave(o.n)) >= 0; }, no = function (f) { return function (o) { return !f(o); }; };
  var gas = v.filter(function (o) { return !debil(o) && o.c[9] >= 10; }), suma = function (l, i) { return l.reduce(function (s, o) { return s + o.c[i]; }, 0); };
  var peor = Math.min.apply(null, gas.map(function (o) { return o.c[8] / o.c[9]; })), juntas = suma(gas, 8) / suma(gas, 9), exceso = function (l) { return suma(l, 10) - suma(l, 12); };
  var dice = function (mide, vale) { return !mide ? 'no concluye' : vale ? 'pasa' : 'FALLA'; };
  var ptos = function (f, tope) { var d = exceso(t.filter(f)), q = exceso(v.filter(f)) / d; return n2(q) + ' de ' + d.toFixed(1) + ' (≤ ' + tope + ') ' + dice(d >= 10, q <= tope); };
  var mord = Math.max.apply(null, v.map(function (o) { return o.c[4]; })), neg = suma(v, 5), conEsc = v.filter(function (o) { return o.nCampo >= 10; }), escalas = conEsc.map(function (o) { return o.propia; }), alta = Math.max.apply(null, escalas), baja = Math.min.apply(null, escalas);
  return [regla, x,
    'U1 enteras ' + n2(juntas) + ' juntas, ' + n2(peor) + ' la peor, ' + suma(gas, 9) + ' en ' + gas.length + ' (≥ 0,95 y ≥ 0,90) ' + dice(gas.length >= 3 && suma(gas, 9) >= 100, juntas >= 0.95 && peor >= 0.9),
    'U2 mordida ' + mord.toFixed(4) + ' (≤ 0,05) ' + dice(true, mord <= 0.05), 'U3 negros ' + neg + ' ' + dice(true, neg === 0),
    'U4 (solo informa) puntos visibles ' + ptos(no(debil), 0.5), 'U5 en la débil ' + ptos(debil, 0.1),
    'U6 escala más alta ' + alta.toFixed(3) + ' en ' + conEsc.length + ' (≤ 11,40) ' + dice(conEsc.length >= 10, alta <= ESCALA + 0.4) + '; la más baja, ' + baja.toFixed(3) + ' (solo informa)',
    'U7 conservadas que pierden > 10 % ' + n2(suma(v, 2) / suma(v, 3)) + ' de ' + suma(v, 3) + ' (≤ 0,05) ' + dice(suma(v, 3) >= 100, suma(v, 2) / suma(v, 3) <= 0.05)].join('\t');
}
async function umbral() {
  var F0 = parseFloat(process.argv[3]), lista = process.argv[4] ? process.argv[4].split(',') : PN, tope = PS1.nudoBordeMaxAs;
  var vacias = process.argv[5] === 'vacias';   // solo informa: la fuente sin asimetría en Gaia cuenta como estrella
  var nuevo = window.BitacoraPS1, viejo = null;   // solo informa: la regla `hoy` monta con otro bitacora-ps1.js
  if (process.argv[5] && !vacias) { require(path.resolve(process.argv[5])); viejo = window.BitacoraPS1; window.BitacoraPS1 = nuevo; }
  var reglas = { 'A umbral': function (q) { return q.parte < F0; }, 'B umbral o nudo': function (q) { return q.nudo || q.parte < F0; }, 'ADR 0075': function (q) { return q.nudo; }, 'conservar todo': function () { return true; } };
  if (viejo) reglas.hoy = function () { return false; };
  PS1.nudoBordeMaxAs = Infinity;   // la marca e[6] ya trae el veredicto entero; el tope de los nudos se aplica aquí
  console.log('200 mm, SQM 21,0, transmisión 0,9; se queda lo que tiene pico previsto < ' + F0 + ' de la luz local; escala de la regla ' + ESCALA.toFixed(1) + (vacias ? '; SOLO INFORMA, después de ver los datos: las fuentes sin asimetría cuentan como estrellas' : ''));
  console.log('objeto\tregla\taumentos\tfuentes bajo el límite\tborradas\tconservadas que pierden > 10 %\tmordida\tnegros\testrellas de parte propia ≥ ' + VISIBLE + '\tde ellas, conservadas\tno estrellas, enteras\testrellas conservadas con aspecto de punto\tlas que daría el azar');
  var suma = {}, todo = {};
  await Promise.all(lista.map(function (n) { return gaia898(n, 300); }));
  await Promise.all(lista.map(async function (n) {
    var gal = L.galDeFila(fila(n)), rs = await Promise.all([hips(gal), logsDeCampo(n)]), F = rs[0], propia = mediana(rs[1].slice()), est = estrellas(n, 'medido');
    var ref = L.montar(F, gal, est, CAT), a = ref.afin, esc = 1 / Math.hypot(a.xn, a.yn), cielo = P.ps1Cielo(F.datos, F.ancho, F.alto), b = P.ps1RadioBordeAs(gal);
    var filas = medidas(n), dentro = dentroDe(ref), hay = function (i) { return F.datos[i] === F.datos[i]; }, sin = dentro.filter(function (i) { return !hay(i); });
    var px = P.ps1EstrellasEnPixeles({ ancho: F.ancho, alto: F.alto, afin: a, wcs: F.wcs || null }, gal, est).map(function (e) {
      var an = corona(F, e, esc, 1.5, 3), l = an.length ? mediana(an) - cielo : 0, f = filas[e.i];
      return { e: e, i: e.i, dentro: P.ps1FuenteEnEscena(ref.escena, a, e.x, e.y), d: Math.hypot(e.x - a.cx, e.y - a.cy) * esc, nudo: !!est[e.i][6] && b <= tope,
        parte: l > 0 ? Math.pow(10, ESCALA - 0.4 * e.g) / l : Infinity, propia: l > 0 ? Math.pow(10, propia - 0.4 * e.g) / l : Infinity, estrella: f[7] !== 3 && (f[8] <= 0.2 || vacias && isNaN(f[8])) };
    });
    var monta = function (queda, mlim) { return L.montar(F, gal, est.map(function (s, i) { var t = s.slice(); t[6] = queda[i]; return t; }), CAT, mlim); };
    /* ¿Se ve un punto ahí? Exceso ≥ 0,55 de la luz local, medido en la imagen final: no usa ni G ni la escala. */
    var punto = function (datos, s) {
      var G = { ancho: F.ancho, alto: F.alto, datos: datos }, an = corona(G, s, esc, 1.5, 3), l = an.length ? mediana(an) - cielo : 0, c = corona(G, s, esc, 0, 1);
      return l > 0 && c.length ? (Math.max.apply(null, c) - mediana(an)) / l >= 0.55 : null;
    };
    var sitios = [];
    px.forEach(function (q) {
      var dx = q.e.x - a.cx, dy = q.e.y - a.cy;
      if (q.dentro && q.d > 4) [[-dy, dx], [-dx, -dy], [dy, -dx]].forEach(function (g) {
        var s = { x: a.cx + g[0], y: a.cy + g[1] };
        if (P.ps1FuenteEnEscena(ref.escena, a, s.x, s.y) && !px.some(function (o) { return Math.hypot(o.e.x - s.x, o.e.y - s.y) * esc < 2; })) sitios.push(s);
      });
    });
    var lineas = [], borra = [], frente = [];
    AUMENTOS.forEach(function (x) {
      var mlim = mlim200(x), queda = {}, mias = px.filter(function (q) { return q.dentro && q.d > 4 && q.e.g > mlim; });
      px.forEach(function (q) { queda[q.i] = !(q.estrella && q.propia >= 0.1); });
      var ideal = monta(queda, mlim), entera = monta(px.reduce(function (t, q) { t[q.i] = true; return t; }, {}), mlim);
      Object.keys(reglas).forEach(function (r) {
        px.forEach(function (q) { queda[q.i] = reglas[r](q); });
        if (r === 'hoy') window.BitacoraPS1 = viejo;
        var m = monta(queda, mlim);
        window.BitacoraPS1 = nuevo;
        var van = mias.filter(function (q) { return !queda[q.i]; }), quedan = mias.filter(function (q) { return queda[q.i]; });
        var luzDe = function (q) {
          var is = corona({ ancho: F.ancho, alto: F.alto, datos: F.datos.map(function (v, i) { return v === v ? i : NaN; }) }, q.e, esc, 0, 1), s = function (w) { return is.reduce(function (t, i) { return t + w.limpio[i] - cielo; }, 0); };
          return is.length ? s(m) / s(ideal) : null;
        }, vale = function (v) { return v !== null; }, pierden = quedan.map(luzDe).filter(vale);
        var gas = mias.filter(function (q) { return !q.estrella && luzDe(q) !== null; }), enteras = gas.filter(function (q) { return queda[q.i] && luzDe(q) >= 0.9; });
        var vis = mias.filter(function (q) { return q.estrella && q.propia >= VISIBLE; });
        var esNo = function (v) { return v !== null; }, ven = quedan.filter(function (q) { return q.estrella; }).map(function (q) { return punto(m.limpio, q.e); }).filter(esNo);
        var nul = sitios.map(function (s) { return punto(m.limpio, s); }).filter(esNo), si = function (v) { return v.filter(Boolean).length; };
        var c = [mias.length, van.length, pierden.filter(function (v) { return v < 0.9; }).length, pierden.length, mordida(m, ideal, dentro, cielo), negros(F, m, sin, cielo).length, vis.length, vis.filter(function (q) { return queda[q.i]; }).length, enteras.length, gas.length, si(ven), ven.length, nul.length ? ven.length * si(nul) / nul.length : 0];
        var k = r + '\t' + x + '×', t = suma[k] = suma[k] || [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
        (todo[k] = todo[k] || []).push({ n: n, c: c, propia: propia, nCampo: rs[1].length });
        if (r === 'A umbral') frente.push(mordida(m, entera, dentro, cielo).toFixed(4));
        if (r === 'A umbral' && x === 100) borra = van.map(function (q) { return q.e.g.toFixed(2) + ' a ' + q.d.toFixed(1) + '″, parte ' + n2(q.parte); });
        c.forEach(function (v, i) { t[i] = i === 4 ? Math.max(t[i], v) : t[i] + v; });
        lineas.push([n, r, x + '×', c[0], c[1], c[2] + ' de ' + c[3], c[4].toFixed(4), c[5], c[6], c[7], c[8] + ' de ' + c[9], c[10] + ' de ' + c[11], c[12].toFixed(1)].join('\t'));
      });
    });
    console.log(lineas.join('\n') + '\n  ' + n + ': escala propia ' + propia.toFixed(3) + ' con ' + rs[1].length + ' estrellas; A borra a 100× (G, distancia): ' + (borra.join(' · ') || 'nada') + '\n  ' + n + ': mordida de A frente a conservar todo (solo informa), a ' + AUMENTOS.join(', ') + '×: ' + frente.join(', '));
  }));
  console.log('\njuntas (la mordida, la peor)');
  Object.keys(suma).forEach(function (k) { var c = suma[k]; console.log(['juntas', k, c[0], c[1], c[2] + ' de ' + c[3], c[4].toFixed(4), c[5], c[6], c[7], c[8] + ' de ' + c[9], c[10] + ' de ' + c[11], c[12].toFixed(1)].join('\t')); });
  console.log('\nlistones del ADR 0076');
  AUMENTOS.forEach(function (x) { Object.keys(reglas).forEach(function (r) { console.log(listones(todo, r, x + '×')); }); });
}

var RESERVA = ['NGC6445', 'NGC6751', 'NGC6629', 'NGC6818', 'IC4673', 'NGC2440', 'NGC7027', 'NGC6543', 'NGC6804', 'NGC6369', 'NGC6781'];
/* La regla A ya en producción. C2: lo que hace la imagen, leído en el píxel del centro de cada fuente con todas a la vez, contra
   la lista de la capa. C4: lo que borra el código contra la parte calculada aquí. C3: el disco de NGC 6720. */
async function codigo() {
  var lista = process.argv[3] ? process.argv[3].split(',') : PN.concat(RESERVA), quita = P.ps1QuitarEstrellas, px = null, tot = {};
  P.ps1QuitarEstrellas = function (d, w, h, e) { px = e; return quita.apply(this, arguments); };   // montar() no devuelve sus fuentes en píxeles
  console.log('objeto\t×\tbajo el límite\tborra el código\tborra el arnés\tC4 distintas\tC2 juzgadas\tC2 distintas\tcontrol: distintas con la lista de otro límite\tsin juzgar: sin dato / bajo el disco de otra');
  for (var n of lista) {
    var gal = L.galDeFila(fila(n)), F = await hips(gal), est = estrellas(n, 'medido'), cielo = P.ps1Cielo(F.datos, F.ancho, F.alto);
    AUMENTOS.forEach(function (x) {
      var mlim = mlim200(x), m = L.montar(F, gal, est, CAT, mlim), a = m.afin, esc = 1 / Math.hypot(a.xn, a.yn), pn = m.escena.filter(function (c) { return c.planetaria; });
      var capa = new Set(m.enEscena), otra = new Set(P.ps1FuentesEnEscena(est, px, a, m.escena, mlim + 3)), c = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      px.forEach(function (e) {
        if (!P.ps1FuenteEnEscena(pn, a, e.x, e.y)) return;
        var queda = capa.has(est[e.i]);
        if (e.g > mlim && Math.hypot(e.x - a.cx, e.y - a.cy) * esc > 4) {
          var an = corona(F, e, esc, 1.5, 3), l = an.length ? mediana(an) - cielo : 0, borra = !(l > 0 && Math.pow(10, ESCALA - 0.4 * e.g) / l < 0.1);
          c[0]++; c[1] += !queda; c[2] += borra; c[3] += borra === queda;
        }
        var j = Math.round(e.y) * F.ancho + Math.round(e.x);
        if (e.x < 0 || e.y < 0 || e.x > F.ancho - 1 || e.y > F.alto - 1 || F.datos[j] !== F.datos[j]) { c[7]++; return; }
        if (queda && px.some(function (o) { return o !== e && !capa.has(est[o.i]) && Math.hypot(o.x - Math.round(e.x), o.y - Math.round(e.y)) <= Math.max(1, o.rPx); })) { c[8]++; return; }
        var igual = m.limpio[j] === Math.fround(F.datos[j]);
        c[4]++; c[5] += igual !== queda; c[6] += igual !== otra.has(est[e.i]);
      });
      var t = tot[x] = tot[x] || c.map(function () { return 0; });
      c.forEach(function (v, i) { t[i] += v; });
      console.log([n, x].concat(c.slice(0, 7), c[7] + ' / ' + c[8]).join('\t'));
    });
    if (clave(n) === 'NGC6720') disco6720(F, est);
  }
  AUMENTOS.forEach(function (x) { var c = tot[x]; console.log(['juntas', x].concat(c.slice(0, 7), c[7] + ' / ' + c[8]).join('\t')); });
}
/* Cobertura de mordida de producción (`ps1CoberturaMordida`) con las filas de `reserva` y el tamaño del parche, sin imagen. */
async function tapadas() {
  var dir = process.env.PS1_HARNESS_DIR || path.join(require('os').tmpdir(), 'bitacora-ps1-harness'), cat = P.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);
  console.log('Parte de la elipse tapada por discos de estrellas anchas; con ' + PS1.mordidaCobMin + ' o más, producción la deja sin dato y la pinta con el modelo');
  console.log('objeto\ttapada\testrella más brillante a menos de 60″ (G, distancia ″)');
  RESERVA.concat(['NGC7026', 'NGC2438', 'NGC6905', 'IC1295']).forEach(function (n) {
    var g = L.galDeFila(fila(n)), lado = P.ps1SalidaParche(g.ladoArcmin), F = { ancho: lado, alto: lado, escalaAs: g.ladoArcmin * 60 / lado, wcs: null };
    F.afin = P.ps1AfinParche(F, g);
    var est = fs.readFileSync(path.join(dir, 'reserva_' + n + '.csv'), 'utf8').trim().split('\n').slice(1).map(function (l) { return l.split(',').map(Number); });
    var cob = P.ps1CoberturaMordida(P.ps1EstrellasEnPixeles(F, g, est), F.afin, P.ps1EscenaEnParche(F, g, P.ps1GalaxiasDelCampo(cat, g.ra, g.dec, g.ladoArcmin)));
    var m = est.map(function (e) { return [e[2], distAs(e[0], e[1], g.ra, g.dec)]; }).filter(function (e) { return e[1] < 60; }).sort(function (x, y) { return x[0] - y[0]; })[0];
    console.log([n, cob.map(n2).join(', '), m ? n2(m[0]) + ', ' + m[1].toFixed(0) : '—'].join('\t'));
  });
}
/* Solo catálogo y Gaia: cuánto exagera el papel en las vistas, y con qué probabilidad concluyen y aciertan U4 y U5 en la reserva. */
async function potencia() {
  var lim = mlim200(100), dir = process.env.PS1_HARNESS_DIR || path.join(require('os').tmpdir(), 'bitacora-ps1-harness');
  var brillo = function (g) { return g.magV + 2.5 * Math.log10(2 * Math.PI * g.reArcsec * g.reArcsec); };
  console.log('Lo que borraría el 10 % según el catálogo (G ≤ SB + 1,6); lo que borra de verdad está en umbral_vistas_0.1.txt');
  console.log('objeto\tSB mag/″²\tfuentes bajo el límite\tborraría');
  var tot = 0;
  PN.forEach(function (n) {
    var g = L.galDeFila(fila(n)), b = P.ps1RadioBordeAs(g), sb = brillo(g);
    var e = medidas(n).filter(function (c) { var d = distAs(c[0], c[1], g.ra, g.dec); return c[2] > lim && d > 4 && d <= b * Math.sqrt(g.ba); }), v = e.filter(function (c) { return c[2] <= sb + 1.6; }).length;
    tot += v; console.log([n, sb.toFixed(1), e.length, v].join('\t'));
  });
  console.log('juntas\t\t\t' + tot);
  var campos = RESERVA.map(function (n) {
    var g = L.galDeFila(fila(n)), b = P.ps1RadioBordeAs(g), r1 = Math.max(1.3 * b, 40);
    var est = fs.readFileSync(path.join(dir, 'reserva_' + n + '.csv'), 'utf8').trim().split('\n').slice(1).map(function (l) { return l.split(',').map(Number); });
    return { n: n, sb: brillo(g), area: (b * b - 16) * g.ba / (200 * 200 - r1 * r1), g: est.filter(function (c) { return c[2] > lim && distAs(c[0], c[1], g.ra, g.dec) > r1; }).map(function (c) { return c[2]; }) };
  });
  var azar = sorteador(898);
  var X = [0, 0.1, 0.25, 0.55, 1], Y = [0.25, 0.27, 0.33, 0.62, 0.99];   // nulo.txt, «juntos», columna ≥ 0,55
  var ve = function (p) { for (var i = 1; i < X.length; i++) if (p <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (p - X[i - 1]) / (X[i] - X[i - 1]); return 0.99; };
  console.log('\nU4 (diez) y U5 (NGC 6781), 4000 sorteos: estrellas de campo al azar según su densidad; se ven con la frecuencia de nulo.txt. «Más luz»: cuánto supera la nebulosa junto a las fuentes al brillo de catálogo. «Escala»: pico de verdad / previsto');
  console.log('más luz (mag)\tescala\tpuntos visibles sin borrar, U4 / U5\tconcluye U4 / U5\tpasa la regla, si concluye, U4 / U5\tpasa «borrar una de cada dos», U4 / U5');
  [0, 1, 2, 3].forEach(function (mas) { [0.65, 1, 1.9].forEach(function (k) {
    var r = [[0, 0, 0, 0], [0, 0, 0, 0]], N = 4000;
    for (var v = 0; v < N; v++) {
      var D = [0, 0], A = [0, 0], M = [0, 0];
      campos.forEach(function (c) {
        var j = c.n === 'NGC6781' ? 1 : 0;
        c.g.forEach(function (g) {
          if (azar() >= c.area) return;
          var prev = Math.pow(10, 0.4 * (c.sb - mas - g - 0.9)), x = (azar() < ve(prev * k) ? 1 : 0) - 0.25;
          D[j] += x; if (prev < 0.1) A[j] += x; if (azar() < 0.5) M[j] += x;
        });
      });
      [0, 1].forEach(function (j) { var t = j ? 0.1 : 0.5; r[j][0] += D[j]; if (D[j] >= 10) { r[j][1]++; if (A[j] / D[j] <= t) r[j][2]++; if (M[j] / D[j] <= t) r[j][3]++; } });
    }
    var par = function (f) { return f(r[0]) + ' / ' + f(r[1]); };
    console.log([mas, k, par(function (q) { return (q[0] / N).toFixed(1); }), par(function (q) { return n2(q[1] / N); }), par(function (q) { return n2(q[2] / q[1]); }), par(function (q) { return n2(q[3] / q[1]); })].join('\t'));
  }); });
  /* Hasta qué `f` deja pasar U5: la misma simulación, solo NGC 6781, con reglas que borran a partir de otra parte. */
  var FS = [0.1, 0.25, 0.5, 1], debil = campos.filter(function (c) { return c.n === 'NGC6781'; })[0];
  console.log('\nU5 con otros valores de f, 4000 sorteos: probabilidad de que lo apruebe si concluye');
  console.log('más luz (mag)\tescala\tconcluye\t' + FS.map(function (f) { return 'f = ' + f; }).join('\t'));
  [0.3, 1].forEach(function (k) { [0, 1, 2, 3].forEach(function (mas) {
    var N = 4000, si = 0, pasa = FS.map(function () { return 0; });
    for (var v = 0; v < N; v++) {
      var D = 0, Q = FS.map(function () { return 0; });
      debil.g.forEach(function (g) {
        if (azar() >= debil.area) return;
        var prev = Math.pow(10, 0.4 * (debil.sb - mas - g - 0.9)), x = (azar() < ve(prev * k) ? 1 : 0) - 0.25;
        D += x; FS.forEach(function (f, i) { if (prev < f) Q[i] += x; });
      });
      if (D >= 10) { si++; Q.forEach(function (q, i) { if (q / D <= 0.1) pasa[i]++; }); }
    }
    console.log([mas, k, n2(si / N)].concat(pasa.map(function (q) { return si ? n2(q / si) : '—'; })).join('\t'));
  }); });
}

var modo = { codigo: codigo, tapadas: tapadas, potencia: potencia, reserva: reserva, umbral: umbral, escala: escala, color: color, nulo: nulo, origen: origen, ojo: ojo, papel: papel, jueces: jueces, azar: azar, identidad: identidad, indicador: indicador, fallos: fallos }[process.argv[2]];
if (!modo) { console.error('modo: codigo, tapadas, potencia, reserva, umbral, escala, color, nulo, origen, ojo, papel, jueces, azar, identidad, indicador o fallos'); process.exit(2); }
modo().catch(function (e) { console.error(e); process.exit(1); });
