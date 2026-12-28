#!/usr/bin/env node
/* #859, criterio 2: ¿cuántas galaxias nuevas se ven PINTADAS con 300 mm?

   Parche real de PS1, estrellas de Gaia DR4 y montaje de producción
   (lib_parche_produccion + ps1PintarParche) sobre un lienzo vacío. La rampa de
   opacidad vale 0 bajo el umbral H2c (deltaMin = 0), así que un píxel con luz
   difusa (más de 1e-6 del cielo) es un píxel que supera el umbral.

   El parche sale siempre de HiPS: es lo que pinta producción (#849) desde que PS1
   no sirve recortes FITS (#848), y así no se mezclan dos fuentes si PS1 vuelve.

   Prerregistro (2026-12-28), fijado ANTES de medir ninguna nueva. Las cifras, en
   simulador_ocular/docs/validacion/catalogo_mb14_859.txt.
   - Muestra: las 100 primeras nuevas con Dec > −30 por sha256 de
     `859|nombre|alt`. Una sola corrida. Se juzga solo a 0 mag; −0,33 y +0,51 (los
     que pide el ticket) y −0,51 y +0,33 (lo que BT se aparta de mB, porque
     mB − BT va de −0,33 a +0,51 entre los percentiles 10 y 90) se informan.
   - «Se ve»: 500 px o más con luz en el mejor de los nueve aumentos. A 4,33′
     aparentes por píxel, un disco de 1,8°. Con 50 px el caso malo pasaría el
     mínimo el 44 % de las veces; con 1000 px, el 17 % de las nuevas no llegaría
     solo por pequeñas. Se eligió con el control y con el tamaño de catálogo de las
     nuevas, sin pintar ninguna.
   - Control del mismo régimen: las 414 del #854 con Dec > −30, medidas hoy con
     este arnés. Se ven 370 (89,4 %). Comparten RC3, parche, Gaia y V (mediana 12,99
     frente a 13,00). No comparten la magnitud, BT frente a mB, que es lo que se
     juzga, ni el tamaño: las nuevas son más pequeñas.
   - Mínimo, con n juzgadas: f − 2,326·√(f(1 − f)(1/414 + 1/n)), f = 370/414. Con
     n = 100, 82. Fallo de red: se reintenta y no cuenta. Menos de 80 juzgadas:
     no concluyente, criterio no cumplido. HiPS sin imagen de ese campo: no se ve.
   - Caso malo, medido antes: las mismas 414 una magnitud más débiles. Se ven 214
     (51,7 %) y pasan el mínimo el 0,00 % de las veces. Potencia: una tasa real del
     85 % pasa el 84 % de las veces; del 79 % (la primera tanda del control a +0,5
     mag), el 27 %; del 70 %, el 0,5 %.
   - Control nulo: las cuatro tandas del control (100, 100, 100 y 114) dan 89, 98,
     83 y 100 y pasan las cuatro; 100 al azar de las 414 suspenden el 0,26 %.
   - Signo predicho: a −0,33 y −0,51 se ven más; a +0,33 y +0,51, menos. Y las
     nuevas, al menos tantas como el control: son más pequeñas (r_e mediana 17,9″
     frente a 25,3″) pero 0,9 mag/″² más brillantes de superficie. Eso se miró en
     el catálogo antes de fijar nada; pintarlas, no.
   - El área con luz mezcla tamaño y brillo, así que se da siempre aparte cuántas
     fallan solo por tamaño: a 600×, la elipse de r_e no llega a 500 px en el 8,1 %
     de las 924 nuevas ni en el 2,9 % del control.
   - Si suspenden, no se cambian el umbral ni la muestra: se dice además cuántas
     fallan por brillo y cuántas por una estrella que el anclaje cuenta como luz de
     la galaxia (fallo previo de main, IC 5078). Decide el dueño del ticket.
   - Fuera de alcance: al sur de −30°, B > 14 (#418) y otras aperturas y cielos.
     El render usa la misma mB que juzga, así que no dice si mB acierta: para eso
     están los desplazamientos.

   Uso:  node scripts/harness_859_visibilidad.js <viejo.js> <nuevo.js>
           [--desde 0] [--n 100] [--desplaza 0,-0.33,0.51] [--lista]
         Los dos ficheros son galaxias-datos.js; se miden las filas de <nuevo>
         que no están en <viejo>. --lista solo escribe la muestra.
         Red: NODE_USE_ENV_PROXY=1 dentro del sandbox. Caché: PS1_HARNESS_DIR. */
'use strict';

var fs = require('fs'), path = require('path'), crypto = require('crypto');
var RAIZ = path.join(__dirname, '..'), JS = path.join(RAIZ, 'simulador_ocular', 'resources', 'js');
var arg = { desde: '0', n: '100', desplaza: '0' };
process.argv.slice(4).forEach(function (a, i, v) { if (a.slice(0, 2) === '--') arg[a.slice(2)] = v[i + 1] || true; });

global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(JS, 'nebulosas-datos.js'));
var R = window.BitacoraGaiaRender, P = window.BitacoraPS1, PS1 = P.cfg;
var B = require('./lib_bajar_parche.js')(R), L = require('./lib_parche_produccion.js')(R);

function galaxias(f) { require(path.resolve(f)); return window.BITACORA_GALAXIAS; }
function clave(g) { return g[0] + '|' + g[1] + '|' + g[2]; }
function sha(t) { return crypto.createHash('sha256').update(t).digest('hex'); }
function orden(g) { return sha('859|' + g[0] + '|' + g[1]); }

var viejas = {};
galaxias(process.argv[2]).forEach(function (g) { viejas[clave(g)] = true; });
var GAL = galaxias(process.argv[3]), CAT = P.ps1CatalogoDifuso(GAL, window.BITACORA_NEBULOSAS);
var todas = GAL.filter(function (g) { return !viejas[clave(g)] && g[3] > PS1.decMin; });
var muestra = todas.slice().sort(function (a, b) { return orden(a) < orden(b) ? -1 : 1; }).slice(+arg.desde, +arg.desde + +arg.n);

/* Condiciones: las del #854 a 300 mm (sqm 21,5 y las mismas nueve pupilas), y
   el lienzo y el campo del #856. PX_MIN sale del control: ver arriba. */
var D = 300, SQM = 21.5, POJO = 7, AFOV = 52, S = 720, PX_MIN = 500;
var AUMENTOS = [13, 20, 30, 40, 60, 80, 100, 120, 160].map(function (m) { return m * D / 80; });

/* Estrellas de Gaia DR4 de cada galaxia, pedidas de 25 en 25: la ESA pone las
   consultas en cola y una por galaxia tarda minutos. Con la cola llena contesta
   503 al momento, así que se insiste; si no hay manera, no hay medida. */
var ESA = 'https://gea.esac.esa.int/tap-server/tap/sync', LOTE = 25;
function pedir(adql, quedan) {
  var f = path.join(B.dir, 'gaia_' + sha(adql).slice(0, 16) + '.json');
  if (fs.existsSync(f)) return Promise.resolve(JSON.parse(fs.readFileSync(f, 'utf8')));
  return fetch(ESA, { method: 'POST', signal: AbortSignal.timeout(60000),
    body: new URLSearchParams({ REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'json', QUERY: adql }) })
    .then(function (r) { if (!r.ok) throw new Error('Gaia HTTP ' + r.status); return r.json(); })
    .then(function (j) { fs.writeFileSync(f, JSON.stringify(j.data)); return j.data; })
    .catch(function (e) {
      if (quedan <= 1) throw e;
      return new Promise(function (s) { setTimeout(s, 4000); }).then(function () { return pedir(adql, quedan - 1); });
    });
}
function vector(ra, dec) {
  var a = ra * Math.PI / 180, d = dec * Math.PI / 180;
  return [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
}
function estrellas(gals) {
  function radio(g) { return g.ladoArcmin * 0.75 / 60; }     // el de scripts/gen_fixtures_gaia.js
  var lotes = [];
  for (var i = 0; i < gals.length; i += LOTE) lotes.push(gals.slice(i, i + LOTE));
  return Promise.all(lotes.map(function (l) {
    return pedir('SELECT TOP 175000 ra, dec, phot_g_mean_mag FROM gaiadr4.gaia_source WHERE phot_g_mean_mag <= ' +
      PS1.mascaraProf + ' AND (' + l.map(function (g) {
        return "1=CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS'," + g.ra + ',' + g.dec + ',' + radio(g) + '))';
      }).join(' OR ') + ')', 15);
  })).then(function (r) {
    var todas = [].concat.apply([], r).map(function (e) { return { e: e, v: vector(e[0], e[1]) }; });
    return gals.map(function (g) {
      var c = vector(g.ra, g.dec), min = Math.cos(radio(g) * Math.PI / 180), id = {};
      return todas.filter(function (t) {           // un par de galaxias vecinas trae la estrella dos veces
        var k = t.e.join();
        return c[0] * t.v[0] + c[1] * t.v[1] + c[2] * t.v[2] >= min && !id[k] && (id[k] = true);
      }).map(function (t) { return t.e; }).sort(function (a, b) { return a[2] - b[2]; });
    });
  });
}

var SIN_COBERTURA = 'HiPS no cubre ese campo';
function parcheHips(gal, quedan) {
  return B._interno.bajarHips(gal.ra, gal.dec, gal.ladoArcmin, P.ps1SalidaParche(gal.ladoArcmin), PS1.banda, true)
    .catch(function (e) {
      if (quedan > 1 && e.message !== SIN_COBERTURA) return parcheHips(gal, quedan - 1);
      return { error: e.message };
    });
}

/* Píxeles de la galaxia sobre el umbral: dentro de su elipse de r_e y fuera de
   las estrellas que el parche conserva (el resto ya las borra producción). */
function pixeles(difuso, gal, conservadas, e, Fc) {
  var pa = gal.pa * Math.PI / 180, s = Math.sin(pa), c = Math.cos(pa), re = gal.reArcsec, n = 0;
  var cosd = Math.cos(gal.dec * Math.PI / 180);
  var est = conservadas.map(function (h) {
    return [(h[0] - gal.ra) * cosd * 3600, (h[1] - gal.dec) * 3600, P.ps1RadioMascaraAs(h[2])];
  });
  var r = Math.ceil(re * e), x0 = Math.max(0, S / 2 - r), x1 = Math.min(S - 1, S / 2 + r);
  for (var y = x0; y <= x1; y++) for (var x = x0; x <= x1; x++) {
    if (!(difuso[y * S + x] > 1e-6 * Fc)) continue;
    var este = (S / 2 - x) / e, norte = (S / 2 - y) / e;
    if (Math.hypot(este * s + norte * c, (norte * s - este * c) / gal.ba) > re) continue;
    if (!est.some(function (h) { return Math.hypot(este - h[0], norte - h[1]) < h[2]; })) n++;
  }
  return n;
}

/* El aumento con más píxeles visibles; «se ve» = llega a PX_MIN. Mover la magnitud
   es cambiar la fila: así cambian el anclaje, el modelo y la escena a la vez. */
function medir(f, F, est, d) {
  var fila = f.slice(); fila[7] += d;
  var cat = CAT.map(function (h) { return h === f ? fila : h; }), gal = L.galDeFila(fila);
  return AUMENTOS.map(function (M) {
    var arcmin = AFOV * 60 / M;
    var cielo = { pupilaSalida: D / M, pupilaOjo: POJO, sqm: SQM, aumentos: M, realceMax: PS1.realceMax, perceptual: true };
    var parche = L.montar(F, gal, est, cat, R.magLimite({ apertura: D, aumentos: M, sqm: SQM, pupilaOjo: POJO }));
    var difuso = P.ps1PintarParche(new Float32Array(S * S), parche,
      { ra0: gal.ra, dec0: gal.dec, arcmin: arcmin, size: S, cielo: cielo, apertura: D });
    return { M: M, px: pixeles(difuso, gal, parche.enEscena, S / (arcmin * 60), R.ctxFotometrico(cielo).Fcielo) };
  }).reduce(function (a, b) { return b.px > a.px ? b : a; });
}

console.log('nuevas con Dec > ' + PS1.decMin + '°: ' + todas.length + '; muestra: ' + muestra.length);
if (arg.lista) {
  muestra.forEach(function (g) { console.log([g[0], g[1], g[7], g[4], g[5], g[6]].join('\t')); });
  process.exit(0);
}

var DESP = String(arg.desplaza).split(',').map(Number), gals = muestra.map(L.galDeFila), parches = [];
function obrero() {
  var i = parches.length;
  if (i >= gals.length) return;
  parches.push(null);
  return parcheHips(gals[i], 3).then(function (F) { parches[i] = F; return obrero(); });
}
Promise.all([estrellas(gals), obrero(), obrero(), obrero(), obrero()]).then(function (r) {
  var juzgadas = 0, vistas = DESP.map(function () { return 0; });
  console.log('nombre\talt\tV\tr_e\t' + DESP.map(function (d) { return 'px/aumentos a ' + d; }).join('\t'));
  muestra.forEach(function (f, i) {
    var F = parches[i], cab = [f[0], f[1], f[7], f[4]].join('\t');
    if (F.error && F.error !== SIN_COBERTURA) { console.log(cab + '\tSIN DATO: ' + F.error); return; }
    juzgadas++;
    console.log(cab + '\t' + DESP.map(function (d, k) {
      if (F.error) return F.error;                         // producción no pinta nada: no se ve
      var m = medir(f, F, r[0][i], d);
      if (m.px >= PX_MIN) vistas[k]++;
      return m.px + '/' + m.M;
    }).join('\t'));
  });
  DESP.forEach(function (d, k) {
    console.log('mag ' + (d < 0 ? '' : '+') + d + ': se ven ' + vistas[k] + ' de ' + juzgadas +
      ' (' + (100 * vistas[k] / juzgadas).toFixed(1) + ' %)');
  });
});
