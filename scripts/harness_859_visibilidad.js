#!/usr/bin/env node
/* #859, criterio 2: ¿cuántas galaxias nuevas se ven PINTADAS con 300 mm?

   Parche real de PS1, estrellas de Gaia DR4 y montaje de producción
   (lib_parche_produccion + ps1PintarParche) sobre un lienzo vacío. La rampa de
   opacidad vale 0 bajo el umbral H2c (deltaMin = 0), así que un píxel con luz
   difusa (más de 1e-6 del cielo) es un píxel que supera el umbral.

   El parche sale siempre de HiPS: es lo que pinta producción (#849) desde que PS1
   no sirve recortes FITS (#848), y así no se mezclan dos fuentes si PS1 vuelve.

   Prerregistro (2026-12-28), fijado ANTES de pintar ninguna nueva. Las cifras, en
   simulador_ocular/docs/validacion/catalogo_mb14_859.txt.
   - Catálogo congelado en c17221b (sha256 de galaxias-datos.js, 4141ab69…). Muestra:
     las 100 primeras nuevas con Dec > −30 por sha256 de `859|nombre|alt`. Una sola
     corrida, que se juzga solo a 0 mag.
   - «Se ve»: 500 px o más con luz en el mejor de los nueve aumentos, casi siempre
     600×. A 4,33′ aparentes por píxel, un disco de 1,8°. Con 50 px el caso malo
     pasaría el mínimo el 15 % de las veces; con 1000 px, el 17 % de las nuevas no
     llegaría solo por pequeñas.
   - No es la vara del #854. Allí se ve la galaxia cuyo brillo MEDIO de catálogo pasa
     el umbral H2c, y con 300 mm lo pasan 225 de 414 (54,3 %). Aquí basta con que lo
     pase un disco de 1,8°, normalmente el centro, y de esas mismas 414 se ven 370
     (89,4 %). El PR da las dos: la de aquí, sobre las 100 de la muestra, que es la que se
     juzga, y la del #854, sobre las 924 nuevas.
   - Control del mismo régimen: de esas 414 (Dec > −30), las 116 sin Ae en el RC3. Su
     r_e se deduce de D25 y V, como en 918 de las 924 nuevas, y se les parecen en
     tamaño (mediana 16,1″ y 17,9″) y en brillo superficial (20,45 y 20,68 mag/″²). Las
     otras 298 lo traen medido y son mayores y más tenues. No comparten la magnitud: BT
     frente a mB. Se ven 96 de 116 (82,8 %).
   - Mínimo, con n juzgadas: f − 2,326·√(f(1 − f)(1/116 + 1/n)), f = 96/116. Son 71 de
     100, 64 de 90 y 56 de 80. Fallo de red: se reintenta y no cuenta. Menos de 80
     juzgadas: no concluyente, criterio no cumplido. HiPS sin imagen: no se ve.
   - Enmienda, POST-HOC: el primer prerregistro (a8ddf68) usaba las 414 y pedía 82 de
     100. Su revisión vio que no eran del mismo régimen. El 71 se eligió sin haber
     pintado ninguna nueva, pero con los resultados del control ya vistos, y baja el
     listón: una tasa real del 75 % pasa ahora el 85 % de las veces y antes, el 6 %. Con
     82 o más, el criterio se cumple con los dos. Entre 71 y 81 solo lo cumple por la
     enmienda, y queda pendiente de que el dueño del ticket la acepte: a unas galaxias
     iguales que las del control les pasa el 36 % de las veces.
   - Caso malo, medido antes: las mismas 116 una magnitud más débiles (solo V; con el
     r_e rehecho serían aún más tenues). Se ven 48 (41,4 %) y pasan el 0,00 % de las
     veces. Potencia: una tasa real del 80 % pasa el 99 % de las veces; del 70 %, el
     46 %; del 60 %, el 1,5 %.
   - Control nulo: las cuatro tandas del control dan 24 de 32, 30 de 31, 18 de 24 y 24
     de 29, y pasan todas. Repetir una tanda dio las mismas galaxias vistas: lo que
     cambia de una tanda a otra son las galaxias, no la medida.
   - Signo predicho: tantas como las 116 y menos que las 414. A +0,33 y +0,51, menos. A
     −0,33 y −0,51 no se predice: brillan más, pero r_e encoge (× 0,90 y × 0,86) y las
     que no llegan por tamaño pasan de 75 a 106 y 126 de las 924.
   - Desplazamientos: −0,33 y +0,51, los del ticket, y −0,51 y +0,33, lo que BT se
     aparta de mB (mB − BT va de −0,33 a +0,51 entre los percentiles 10 y 90). Se mueve
     la mB dentro del generador (harness_859_mover_mb.py), porque r_e también sale de
     ella. Informan, no juzgan.
   - Causa de cada fallo, la primera que valga: «tamaño», su elipse de r_e a 600× no
     llega a 500 px (el 8,1 % de las 924); «estrella», el parche conserva una más
     brillante que la galaxia y el anclaje la cuenta como luz suya (fallo previo de
     main, IC 5078); «brillo», el resto.
   - Si suspenden, no se cambian el umbral ni la muestra: decide el dueño del ticket.
   - Fuera de alcance: al sur de −30°, B > 14 (#418) y otras aperturas y cielos. El
     render usa la misma mB que juzga, así que no dice si mB acierta: para eso están
     los desplazamientos.

   Uso:  node scripts/harness_859_visibilidad.js <viejo.js> <nuevo.js>
           [--desde 0] [--n 100] [--desplaza 0,1] [--lista]
         Los dos son galaxias-datos.js; se miden las filas de <nuevo> que no están en
         <viejo>. --lista solo escribe la muestra; --desplaza mueve solo la V.
         La muestra es <viejo> = ec614df y <nuevo> = c17221b; los desplazamientos, lo
         mismo con cada <nuevo> que escribe harness_859_mover_mb.py.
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

/* Píxeles de la elipse de r_e entera al aumento mayor: lo más que puede contar. */
function area(g) { return Math.PI * g[4] * g[4] * g[5] * Math.pow(S * AUMENTOS[AUMENTOS.length - 1] / (AFOV * 3600), 2); }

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
    return { M: M, px: pixeles(difuso, gal, parche.enEscena, S / (arcmin * 60), R.ctxFotometrico(cielo).Fcielo),
             causa: area(fila) < PX_MIN ? 'tamaño' : parche.enEscena.some(function (h) { return h[2] < fila[7]; }) ? 'estrella' : 'brillo' };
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
  var juzgadas = 0, vistas = DESP.map(function () { return 0; }), causas = DESP.map(function () { return {}; });
  console.log('nombre\talt\tV\tr_e\tb/a\tárea\t' + DESP.map(function (d) { return 'px/aumentos a ' + d; }).join('\t'));
  muestra.forEach(function (f, i) {
    var F = parches[i], cab = [f[0], f[1], f[7], f[4], f[5], Math.round(area(f))].join('\t');
    if (F.error && F.error !== SIN_COBERTURA) { console.log(cab + '\tSIN DATO: ' + F.error); return; }
    juzgadas++;
    console.log(cab + '\t' + DESP.map(function (d, k) {
      var m = F.error ? { px: 0, M: '-', causa: 'sin imagen' } : medir(f, F, r[0][i], d);   // sin imagen producción no pinta nada
      if (m.px >= PX_MIN) { vistas[k]++; return m.px + '/' + m.M; }
      causas[k][m.causa] = (causas[k][m.causa] || 0) + 1;
      return m.px + '/' + m.M + ' ' + m.causa;
    }).join('\t'));
  });
  DESP.forEach(function (d, k) {
    console.log('mag ' + (d < 0 ? '' : '+') + d + ': se ven ' + vistas[k] + ' de ' + juzgadas +
      ' (' + (100 * vistas[k] / juzgadas).toFixed(1) + ' %); no se ven, por causa: ' + JSON.stringify(causas[k]));
  });
});
