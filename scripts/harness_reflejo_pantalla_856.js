#!/usr/bin/env node
/* Arnés de #856 / ADR 0067, 0068 y 0069: cómo se ve en pantalla lo que H2c da por visible en
   un parche de galaxia o nebulosa.

     node scripts/harness_reflejo_pantalla_856.js [--conjunto derivacion|reserva|reserva68|reserva69|central69|campo|todo]
          [--obj "NGC 5194,NGC6888"] [--k 5,2,1] [--d 200] [--sqm 21] [--t 0.9]
          [--size 720] [--pedestal x] [--render f] [--ps1 f] [--git SHA]
          [--texturas dir] [--gaia dir] [--juicio 0.01] [--contraste 0.06]
          [--salida f] [--estrellas] [--limite-t 0.9] [--png dir] [--sin-manifiesto] [--seco]

   Entra por ps1CapaGalaxias, como el simulador: el techo del realce y la lista
   de Gaia que quita estrellas van dentro. El arnés del ADR 0059
   (harness_ley_difusa_786.js) monta el parche a mano y se deja las dos cosas.

   No reimplementa ninguna ley (ADR 0008): el conjunto que H2c da por visible es
   `difuso > 0` (con 10⁻⁶ del cielo de margen) tras pintar el parche sobre un lienzo vacío, porque la rampa de
   opacidad vale 0 bajo el umbral (deltaMin = 0). Los DN salen de pintarFot.

   `--estrellas` pinta además las de la lista de Gaia, como vistaGaia, e imprime qué cambia
   entre el primer pintado y el repintado que trae el parche: el lienzo fuera de él y el
   pico de las estrellas que caen dentro.

   `--limite-t T` borra estrellas desde el límite de magnitud con esa transmisión, como
   vistaGaia. Sin ella ni `--estrellas`, ps1CapaGalaxias usa la suya por omisión (0,8): así
   están las salidas guardadas de #856, menos las `limite09_*`.

   `--png dir` guarda además el lienzo de cada celda sin luz debajo. No cambia ninguna cifra.

   `--seco` no pinta: dice cuántos píxeles puede llegar a contar L3 en cada celda, solo con la
   geometría del parche y las máscaras de Gaia. Vale para una reserva sin medir.

   `--git SHA` mide el render y la capa PS1 de ese commit (ce2525fc = anterior
   a #786). `--render`/`--ps1` miden un fichero suelto: así se generan los casos
   malos (scripts/spike_856_casos.js). `--texturas` y `--gaia` añaden carpetas
   para los objetos cuya textura o lista de estrellas no va en git.

   Un objeto sin textura publicada entra por el respaldo de producción, ps1-proxy.php: en
   `--texturas` va la carpeta `cache-ps1` de una copia local del proxy. `--sin-manifiesto`
   manda por ahí también a los publicados. */
'use strict';
var fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
var RAIZ = path.join(__dirname, '..');

function arg(n, d) { var i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }
function nums(s) { return String(s).split(',').map(Number); }

var AFOV = 52, POJO = 7;
/* Umbral de visibilidad EN PANTALLA: contraste contra el fondo del lienzo, con
   el reflejo del visor sumado a los dos. 0,06 y 1 % (propuesta de sRGB de 1996,
   «encoding viewing flare»; la norma da el 0,25 %): ADR 0067 y enmienda del 0069. */
var REFLEJO_JUICIO = +arg('juicio', 0.01), C_PANTALLA = +arg('contraste', 0.06);
/* ADR 0068, segundo juez de L1: un píxel está enseñado si pasa del fondo en 1, 2, 3 o
   4 DN (el L0 del ADR 0059 pide 2). No comparte el reflejo de 0,01 con la ley. */
var JUECES_DN = [1, 2, 3, 4];
/* ADR 0069: lo que vale un escalón del lienzo de 8 bits en contraste, con un reflejo del
   1 %: de 0,024 a 0,031 según el fondo. L1 exige lo que pide el juez más un escalón; con
   menos, lo que falte puede ponerlo el redondeo y no la ley. */
var ESCALON = 0.03;
/* Listones: r mínima por objeto (L1), cobertura mínima por fila de campo (L2), cuota
   máxima de píxeles ≥ 250 (L3), costura máxima (DN) y píxeles que hacen falta para
   juzgar: 50 en L1 y L2, 100 en L3. El 0067 pedía 500 en L3, y así no miraba los
   objetos compactos a 5 mm, que es donde antes se quema. El lienzo es el del simulador
   (PROC). Salidas con las reglas del ADR 0068: este fichero en 07f63b5f. */
var R_MIN = 0.70, COB_MIN = 0.50, PX_MIN = 50, CUOTA_MAX = 2, PX_CUOTA = 100, SALTO_MAX = 1;
var SIZE = +arg('size', 720), SQM = +arg('sqm', 21), T = +arg('t', 0.9), D = +arg('d', 200), LIMITE_T = +arg('limite-t', 0);
var ESTRELLAS = process.argv.indexOf('--estrellas') > 0, SECO = process.argv.indexOf('--seco') > 0;
var GIT = arg('git', null), F_RENDER = arg('render', null), F_PS1 = arg('ps1', null), PNG = arg('png', null);
if (PNG) fs.mkdirSync(PNG, { recursive: true });

var CONJUNTOS = {
  derivacion: ['NGC 5194', 'NGC 3031', 'NGC 5457', 'NGC 4594', 'NGC1952', 'NGC2068', 'NGC6888', 'NGC7635'],
  /* Reservados: sin medir hasta después del commit del prerregistro. NGC 1931 no
     entra: su textura es de IPHAS (ADR 0060), no de PS1, y no está en el banco. */
  reserva: ['NGC6720', 'NGC7008', 'Abell 12', 'NGC 891', 'NGC 7331', 'NGC 4565', 'NGC 253', 'NGC 4826', 'NGC 1068'],
  /* ADR 0068. NGC 5195 y NGC 3034 quedan fuera: en su campo entran NGC 5194 y
     NGC 3031, ya medidos. NGC 4406 también: a 17,0' de NGC 4374, a 5 mm entran las
     dos y contarían dos veces. Su textura no se pone en --texturas, y así no se pinta. */
  reserva68: ['NGC7026', 'NGC6543', 'NGC 3310', 'NGC2023', 'NGC 404', 'NGC 4374', 'NGC6853', 'NGC 3377',
    'NGC 4486', 'NGC 4125', 'NGC3587', 'NGC 205', 'NGC7293', 'NGC1360'],
  /* ADR 0069: fuera del banco, sin nadie más en su campo y las más brillantes en V de su
     clase. La lista la saca scripts/reserva_856_0069.js. */
  reserva69: ['NGC 5236', 'NGC 221', 'NGC 4736', 'NGC 2403', 'NGC 5055', 'NGC 6946', 'NGC 3521', 'NGC 247', 'NGC 185', 'IC 1613',
    'NGC1535', 'NGC2392', 'NGC7009', 'NGC6210', 'NGC0650', 'NGC1514', 'NGC3242', 'NGC6826', 'IC4591', 'NGC1491'],
  /* ADR 0069, control de L3 y no reserva: planetarias de V ≤ 12 y r_e ≤ 16″, solas en su campo, con una
     estrella a menos de 0,1' del centro que da entre 0,1 y 1 veces la luz del objeto, como NGC 6826. */
  central69: ['M 1-77', 'IC4593', 'NGC6891', 'NGC6629', 'NGC6751', 'IC3568']
};
/* Filas de observaciones.csv con capa de imagen (M33 no cabe en su parche). */
var CAMPO = { M101: 'NGC 5457', NGC891: 'NGC 891', NGC6946: 'NGC 6946' };

/* ---- fuentes a medir ---- */
function deGit(sha, rel) {
  var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'h856-')), f = path.join(dir, path.basename(rel));
  process.on('exit', function () { fs.rmSync(dir, { recursive: true, force: true }); });
  fs.writeFileSync(f, require('child_process').execFileSync('git', ['-C', RAIZ, 'show', sha + ':' + rel], { maxBuffer: 1 << 26 }));
  return f;
}
function fuente(suelto, rel) { return suelto ? path.resolve(suelto) : (GIT ? deGit(GIT, rel) : path.join(RAIZ, rel)); }
var RENDER = fuente(F_RENDER, 'resources/js/bitacora-gaia-render.js');
var PS1JS = fuente(F_PS1, 'resources/js/bitacora-ps1.js');

/* ---- navegador de mentira y texturas ---- */
var DIRS = [path.join(__dirname, 'fixtures/dso'), path.join(RAIZ, 'simulador_ocular/dso')];
if (arg('texturas', null)) DIRS.push(path.resolve(arg('texturas', null)));
var BASE = 'https://textura-de-mentira/dso/', actual = null, sinTextura = {};
function texto(b) { return Promise.resolve(b.toString('utf8')); }
global.window = { location: { hostname: '' }, BITACORA_DSO_TEXTURAS_URL: BASE };
/* El proxy guarda cada parche con el md5 de lo que se le pide (ps1_clave). */
function delProxy(url) {
  var q = new URL(url, BASE).searchParams;
  return crypto.createHash('md5').update(['ra', 'dec', 'lado', 'salida', 'banda'].map(function (k) { return q.get(k); }).join('|')).digest('hex') + '.fits';
}
global.fetch = function (url) {
  var nombre = decodeURIComponent(String(url).split('?')[0].split('/').pop()), proxy = nombre === 'ps1-proxy.php';
  if (proxy) nombre = delProxy(url);
  for (var i = 0; i < DIRS.length; i++) {
    var f = path.join(DIRS[i], nombre);
    if (fs.existsSync(f)) {
      var b = fs.readFileSync(f);
      return Promise.resolve({
        ok: true, status: 200, text: function () { return texto(b); },
        json: function () { return texto(b).then(JSON.parse); },
        arrayBuffer: function () { return Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }
      });
    }
  }
  /* Solo cuenta la del propio objeto: una vecina sin textura no se pinta. */
  if (actual && (proxy ? url === PS1.ps1UrlParche(porNombre[actual]) : nombre.indexOf(actual.replace(/ /g, '_') + '.') === 0)) sinTextura[actual] = nombre;
  return Promise.resolve({ ok: false, status: 404, text: function () { return Promise.resolve(''); }, arrayBuffer: function () { return Promise.resolve(new ArrayBuffer(0)); } });
};
var L = require('./lib_lienzo_software.js');
L.instalar();
require(path.join(RAIZ, 'resources/js/bitacora-gaia-color.js'));
require(RENDER);
require(PS1JS);
require(path.join(RAIZ, 'resources/js/bitacora-png16.js'));
['galaxias', 'nebulosas', 'dso-texturas'].forEach(function (x) {
  require(path.join(RAIZ, 'simulador_ocular/resources/js/' + x + '-datos.js'));
});
if (process.argv.indexOf('--sin-manifiesto') > 0) window.BITACORA_DSO_TEXTURAS = [];
var R = window.BitacoraGaiaRender, PS1 = window.BitacoraPS1;
/* ps1CapaGalaxias se traga la excepción de un parche para no tumbar el campo.
   Cada parche que llega repinta una vez, así que contarlos la delata. */
var repintes = 0, pintarFot = R.pintarFot;
R.pintarFot = function () { var v = pintarFot.apply(this, arguments); repintes++; return v; };
var porNombre = {};
PS1.texturasUrl = BASE;
var B = require('./lib_banco_dso.js')(R), BANCO = B.banco();
BANCO.objetos.forEach(function (o) { porNombre[o.nombre] = o.gal; });
BANCO.catalogo.forEach(function (g) { if (CONJUNTOS.reserva69.concat(CONJUNTOS.central69).indexOf(g[0]) >= 0) porNombre[g[0]] = B.gal(g); });

/* Estrellas del campo, de los fixtures o de --gaia. Sin lista el objeto se mide
   con las estrellas dentro y la fila lo dice («sin Gaia»). */
function estrellasDe(n) {
  var csv = 'gaia_' + n.replace(/ /g, '').toLowerCase() + '.csv';
  var f = [path.join(__dirname, 'fixtures/gaia')].concat(arg('gaia', [])).map(function (d) { return path.join(d, csv); })
    .filter(function (x) { return fs.existsSync(x); })[0];
  if (!f) return null;
  return fs.readFileSync(f, 'utf8').trim().split('\n').slice(1).map(function (l) { return l.split(',').slice(0, 3).map(Number); });
}

/* ¿Hay en los 0,3' centrales una estrella que da más luz que el objeto entero? L3
   cuenta esos 0,3' aunque haya una fuente encima, porque Gaia da los núcleos como
   fuentes; con una estrella así mediría la estrella, y su máscara vale como la de
   cualquier otra (ADR 0069). */
function mandaLaEstrella(est, gal) {
  var cosd = Math.cos(gal.dec * Math.PI / 180);
  return (est || []).some(function (s) { return s[2] < gal.magV && Math.hypot((s[0] - gal.ra) * cosd, s[1] - gal.dec) * 60 < 0.3; });
}

/* Píxeles bajo la máscara de una estrella de la lista, con el radio que usa el
   render para quitarla (ps1RadioMascaraAs). L3 no los cuenta: en la derivación
   satura la estrella que queda ahí, no el objeto (ADR 0067). */
function bajoEstrella(est, gal, S, ppa) {
  var m = new Uint8Array(S * S), c = S / 2 - 0.5, e = ppa / 60, cosd = Math.cos(gal.dec * Math.PI / 180);
  (est || []).forEach(function (s) {
    var r = PS1.ps1RadioMascaraAs(s[2]) * e;
    var px = c - (s[0] - gal.ra) * cosd * 3600 * e, py = c - (s[1] - gal.dec) * 3600 * e;
    for (var y = Math.max(0, Math.ceil(py - r)); y <= Math.min(S - 1, py + r); y++)
      for (var x = Math.max(0, Math.ceil(px - r)); x <= Math.min(S - 1, px + r); x++)
        if ((x - px) * (x - px) + (y - py) * (y - py) <= r * r) m[y * S + x] = 1;
  });
  return m;
}

/* Cota superior de los píxeles libres de L3 en una celda, sin pintar: dentro del campo y del
   cuadrado del parche (sin su giro) y fuera de las máscaras. H2c solo puede quitar. */
function seco(gal, est, S, arcmin) {
  var ppa = S / arcmin, m = bajoEstrella(est, gal, S, ppa), centro = mandaLaEstrella(est, gal) ? 0 : 0.3 * ppa, lado = gal.ladoArcmin / 2 * ppa, n = 0;
  for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
    var dx = x - S / 2 + 0.5, dy = y - S / 2 + 0.5, rr = Math.sqrt(dx * dx + dy * dy);
    if (rr <= S / 2 && Math.abs(dx) <= lado && Math.abs(dy) <= lado && (!m[y * S + x] || rr < centro)) n++;
  }
  return n;
}

function lin(dn) { var v = dn / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }

function aPng(ctx, S, ruta) {
  var p = ctx.getImageData(0, 0, S, S).data, rgb = new Uint8Array(S * S * 3);
  for (var i = 0; i < S * S; i++) for (var c = 0; c < 3; c++) rgb[3 * i + c] = Math.max(0, Math.min(255, Math.round(p[4 * i + c])));
  require('./lib_png.js').escribir(ruta, rgb, S, S);
}

/* Una celda: el objeto entrando por la ruta de producción. `pedestal` es luz
   difusa uniforme (niebla, velo) en unidades del cielo, puesta antes. */
function celda(nombre, d, k, sqm, t, pedestal) {
  var gal = porNombre[nombre], M = d / k, S = SIZE, arcmin = AFOV * 60 / M;
  if (!gal) return Promise.resolve({ obj: nombre, d: d, k: k, sqm: sqm, falta: 'sin fila en el banco' });
  actual = nombre;
  var est = estrellasDe(nombre);
  if (SECO) return Promise.resolve({ obj: nombre, d: d, k: k, libres: seco(gal, est, S, arcmin), gaia: !!est, estrella: mandaLaEstrella(est, gal), borde: gal.ladoArcmin < arcmin });
  var cielo = { pupilaSalida: k, pupilaOjo: POJO, sqm: sqm, transmision: t, aumentos: M, perceptual: true };
  var Fc = R.ctxFotometrico(cielo).Fcielo;
  var difuso = new Float32Array(S * S);
  if (pedestal) difuso.fill(pedestal * Fc);
  var ctx = L.crearLienzo(S, S).getContext('2d');
  /* Con estrellas, los mismos datos que opEstrellas de vistaGaia; las listas no traen color. */
  var opE = null, capaEst = null;
  function limite(tr) { return R.magLimite({ apertura: d, aumentos: M, transmision: tr, sqm: sqm, pupilaOjo: POJO }); }
  if (ESTRELLAS && est) {
    opE = { ra: gal.ra, dec: gal.dec, arcmin: arcmin, afov: AFOV, apertura: d, conGlow: true, carbono: false, carbonoMag: null, arana: false,
      mlim: limite(t) };
    capaEst = R.capaEstrellas(est, opE, S);
  }
  R.pintarFot(difuso, ctx, cielo, capaEst, 0);
  function dn() {
    var p = ctx.getImageData(0, 0, S, S).data, a = new Float64Array(S * S);
    for (var i = 0; i < a.length; i++) a[i] = (p[4 * i] + p[4 * i + 1] + p[4 * i + 2]) / 3;
    return a;
  }
  var antes = dn(), base = Float32Array.from(difuso);
  repintes = 0;
  return PS1.ps1CapaGalaxias(difuso, ctx, cielo, capaEst, {
    ra0: gal.ra, dec0: gal.dec, arcmin: arcmin, size: S, estrellas: est || [], apertura: d, catalogo: null,
    estrellasDibujo: est, opEstrellas: opE, mlim: opE ? opE.mlim : LIMITE_T ? limite(LIMITE_T) : undefined
  }).then(function (r) {
    var on = dn(), visto = new Uint8Array(S * S), i, pintado = 0;
    /* Una millonésima del cielo de margen: con luz debajo, un píxel con menos se pierde en
       el redondeo del Float32Array, y la misma celda daría otro conjunto de visibles. */
    for (i = 0; i < visto.length; i++) if (difuso[i] - base[i] > 1e-6 * Fc) { visto[i] = 1; pintado++; }
    /* Área 0 es un resultado; no tener textura o parche, no. */
    var falta = sinTextura[nombre] ? 'sin textura: ' + sinTextura[nombre] : !pintado && r && r.aviso;
    var fila = { obj: nombre, d: d, k: k, M: M, sqm: sqm, t: t, gaia: !!est };
    if (!falta && !repintes) falta = 'la capa no repintó';
    if (falta) { fila.falta = falta; fila.rota = !sinTextura[nombre]; return fila; }
    if (PNG && !pedestal) aPng(ctx, S, path.join(PNG, nombre.replace(/ /g, '_') + '_D' + d + '_' + k + 'mm.png'));
    /* Fondo del lienzo ya repintado: con luz difusa debajo, la capa la repinta
       con su techo y deja de valer lo de `antes`. */
    var fondo = antes[0];
    for (i = 0; i < visto.length; i++) if (!visto[i]) { fondo = on[i]; break; }
    var L0 = lin(fondo), nV = 0, nP = 0, nF = 0, nS = 0, sM = 0, sat = 0, sD = 0, nD = 0, nuc = 0, ppa = S / arcmin, nDn = JUECES_DN.map(function () { return 0; });
    var estrella = bajoEstrella(est, gal, S, ppa), centro = mandaLaEstrella(est, gal) ? 0 : 0.3 * ppa, nL = 0, satL = 0, nE = 0, pE = 0, nDnE = JUECES_DN.map(function () { return 0; }), nEDn = JUECES_DN.map(function () { return 0; });
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      var dx = x - S / 2 + 0.5, dy = y - S / 2 + 0.5, rr = Math.sqrt(dx * dx + dy * dy);
      if (rr > S / 2) continue;
      i = y * S + x;
      var enPantalla = (lin(on[i]) - L0) / (L0 + REFLEJO_JUICIO) >= C_PANTALLA;
      if (visto[i]) {
        nV++; sM += on[i] - fondo; if (enPantalla) nP++;
        /* Contraste con el cielo, antes de cualquier ley de pantalla. */
        var xr = (difuso[i] - base[i]) / Fc;
        if (xr >= C_PANTALLA + ESCALON) { nE++; if (enPantalla) pE++; }
        for (var q = 0; q < nDn.length; q++) {
          var ve = on[i] - fondo >= JUECES_DN[q] - 1e-6;
          if (ve) nDn[q]++;
          if (xr >= ESCALON * (JUECES_DN[q] + 1)) { nEDn[q]++; if (ve) nDnE[q]++; }
        }
      } else if (enPantalla) nF++;
      if (on[i] < fondo - 0.5) nS++;
      if (on[i] >= 250) sat++;
      if (visto[i] && (!estrella[i] || rr < centro)) { nL++; if (on[i] >= 250) satL++; }
      if (rr >= ppa && rr < 3 * ppa) { sD += on[i] - fondo; nD++; }
      if (rr < 0.3 * ppa && on[i] > nuc) nuc = on[i];
    }
    fila.fondo = fondo;
    fila.disco = nD ? sD / nD : null;       // DN medios sobre el fondo, anillo 1'-3'
    fila.nucleo = nuc;                       // DN máximo en 0,3'
    fila.vistos = nV;                        // píxeles que H2c da por visibles
    fila.cobertura = nV ? nP / nV : null;    // de ellos, los que la pantalla enseña
    fila.area = nP;                          // área enseñada, px
    fila.areaDn = nDn;                       // la misma, con cada juez en DN
    fila.exigibles = nE;                     // visibles cuyo contraste con el cielo llega al del juez más un escalón
    fila.areaE = pE;                         // de ellos, los que la pantalla enseña
    fila.exigiblesDn = nEDn;                 // lo mismo con cada juez en DN
    fila.areaDnE = nDnE;
    fila.falsos = nF;                        // enseñados sin que H2c los dé
    fila.saturados = sat;
    fila.libres = nL;                        // visibles fuera de las máscaras de estrella
    fila.saturadosLibres = satL;
    fila.salto = salto(on, fondo, visto, difuso, base);
    fila.sombra = nS;                        // píxeles más oscuros que el fondo del lienzo
    if (opE) {                               // fuera del parche: repintado menos primer pintado
      var nC = 0, mas = 0, menos = 0, minDn = 255;
      for (i = 0; i < visto.length; i++) {
        if (on[i] < minDn) minDn = on[i];
        if (visto[i]) continue;
        var dif = on[i] - antes[i];
        if (Math.abs(dif) >= 0.5) nC++;
        if (dif > mas) mas = dif; if (dif < menos) menos = dif;
      }
      fila.repinta = 'fondo ' + f(R.nivelFondo(cielo), 0) + ', mínimo ' + f(minDn, 0) + ' DN; fuera del parche cambian ' + nC + ' px de ' + (S * S - pintado) + ', de ' + f(menos, 1) + ' a ' + f(mas, 1) + ' DN; ' + picos(est, gal, opE.mlim, antes, on, visto, S, ppa);
    }
    fila.medio = nV ? sM / nV : null;        // DN medios sobre el fondo, en lo visible
    return fila;
  });
}

/* Pico (máximo de 3 × 3 px) de las estrellas de la lista que caen en el parche y pasan
   de mlim, antes y después de que llegue. */
function picos(est, gal, mlim, antes, on, visto, S, ppa) {
  var n = 0, a = 0, o = 0, baja = 0, c = S / 2 - 0.5, e = ppa / 60, cosd = Math.cos(gal.dec * Math.PI / 180);
  est.forEach(function (s) {
    var x = Math.round(c - (s[0] - gal.ra) * cosd * 3600 * e), y = Math.round(c - (s[1] - gal.dec) * 3600 * e), pa = 0, po = 0;
    if (s[2] > mlim || x < 1 || y < 1 || x > S - 2 || y > S - 2 || !visto[y * S + x]) return;
    for (var j = y - 1; j <= y + 1; j++) for (var i = x - 1; i <= x + 1; i++) { pa = Math.max(pa, antes[j * S + i]); po = Math.max(po, on[j * S + i]); }
    n++; a += pa; o += po; if (po < pa - 2) baja++;
  });
  return n ? n + ' estrellas dentro, pico medio de ' + f(a / n, 1) + ' a ' + f(o / n, 1) + ' DN, bajan más de 2 DN ' + baja : 'ninguna estrella dentro';
}

/* DN sobre el fondo en el 5 % de píxeles pintados con menos luz del parche. Con
   luz difusa debajo (--pedestal), una ley que la trate distinto dentro que fuera
   deja ahí un borde; una ley continua da ~0. */
function salto(on, fondo, visto, difuso, base) {
  var v = [], s = 0;
  for (var i = 0; i < on.length; i++) if (visto[i]) v.push([difuso[i] - base[i], on[i] - fondo]);
  if (!v.length) return null;
  v.sort(function (a, b) { return a[0] - b[0]; });
  var n = Math.max(1, Math.round(v.length * 0.05));
  for (i = 0; i < n; i++) s += v[i][1];
  return s / n;
}

function f(x, n) { return x == null ? '—' : Number(x).toFixed(n).replace('.', ','); }

function correr() {
  var conj = arg('conjunto', 'derivacion'), ks = nums(arg('k', '5,2,1')), salidas = [], cad = Promise.resolve();
  var objs = arg('obj', null) ? arg('obj').split(',') :
    conj === 'todo' ? CONJUNTOS.derivacion.concat(CONJUNTOS.reserva) : CONJUNTOS[conj];
  function pon(p) { cad = cad.then(p).then(function (x) { salidas.push(x); }); }
  if (conj === 'campo') {
    var csv = fs.readFileSync(path.join(RAIZ, 'simulador_ocular/docs/experimentos/ricco/campo/observaciones.csv'), 'utf8').trim().split(/\r?\n/);
    var cab = csv[0].split(';'), col = function (l, n) { return l[cab.indexOf(n)]; };
    csv.slice(1).forEach(function (l) {
      l = l.split(';');
      var n = CAMPO[col(l, 'objeto').replace(/ /g, '')];
      if (!n) return;
      var d = +col(l, 'apertura_mm'), M = +col(l, 'aumentos'), t = +col(l, 'transmision') || T;
      pon(function () { return celda(n, d, d / M, +col(l, 'sqm'), t).then(function (x) { x.estado = col(l, 'resultado'); return x; }); });
    });
  } else {
    objs.forEach(function (n) { ks.forEach(function (k) {
      pon(function () { return celda(n, D, k, SQM, T); });
      if (arg('pedestal', null)) pon(function () { return celda(n, D, k, SQM, T, +arg('pedestal')).then(function (x) { x.pedestal = +arg('pedestal'); return x; }); });
    }); });
  }
  return cad.then(function () { return salidas; });
}

/* r de L1 con un juez; `area(x)` da los píxeles que enseña en la celda x, de los
   `den(x)` que se le piden. */
function rDe(c, area, den, exige) {
  var cerradas = [c[2], c[1]].filter(function (x) { return x && den(x) >= PX_MIN; });
  if (!(c[5] && den(c[5]) >= PX_MIN)) return null;
  if (!area(c[5]) || (exige && area(c[5]) < PX_MIN)) return 0;
  if (!cerradas.length || area(c[5]) < PX_MIN) return null;
  return Math.min.apply(null, cerradas.map(function (x) { return area(x) / den(x); })) / (area(c[5]) / den(c[5]));
}

/* L1: r = peor cobertura con la pupila cerrada sobre la de 5 mm, por objeto. Con
   50 px exigibles a 5 mm y menos de 50 enseñados, r = 0: no cumple. Va con el juez de
   contraste y con los cuatro en DN. Desde el ADR 0069 cuenta solo los píxeles cuyo
   contraste con el cielo llega al que pide el juez más un ESCALON: con menos, no los
   enseña ninguna pantalla o decide el redondeo a 8 bits, y la r mediría a H2c, a la
   imagen o al lienzo, no a la ley. La de todo lo visible, la del 0067 y el 0068, se
   imprime y no se juzga.
   L3: peor cuota de píxeles ≥ 250 sobre el área visible, por objeto y fuera de
   las máscaras de estrella; la última columna es la misma cuota con ellas. Lo que
   no juzga (sin lista de Gaia o menos de PX_CUOTA) lo imprime. */
function resumen(filas) {
  var obj = {}, l = ['', '| Objeto | r | L1 (r ≥ ' + f(R_MIN, 2) + ') | r con ' + JUECES_DN.join(' / ') + ' DN | r de todo lo visible | ≥ 250, % | L3 (≤ ' + CUOTA_MAX + ' %) | falsos | con estrellas, % |', '|---|---|---|---|---|---|---|---|---|'];
  var L1 = [0, 0], L3 = [0, 0], LDN = JUECES_DN.map(function () { return [0, 0]; }), sinL3 = [];
  function juzga(cuenta, x, ok) { if (x === null) return 'sin juzgar'; cuenta[1]++; if (ok) cuenta[0]++; return ok ? 'sí' : 'no'; }
  filas.forEach(function (x) { if (!x.falta && !x.pedestal) (obj[x.obj] = obj[x.obj] || {})[x.k] = x; });
  Object.keys(obj).forEach(function (o) {
    var c = obj[o], todas = Object.keys(c).map(function (k) { return c[k]; });
    var r = rDe(c, function (x) { return x.areaE; }, function (x) { return x.exigibles; }, true);
    var rDn = JUECES_DN.map(function (_, q) { var v = rDe(c, function (x) { return x.areaDnE[q]; }, function (x) { return x.exigiblesDn[q]; }, true); juzga(LDN[q], v, v >= R_MIN - 1e-9); return f(v, 2); });
    function peor(sat, den) {
      var v = todas.filter(function (x) { return x[den] >= PX_CUOTA; }).map(function (x) { return 100 * x[sat] / x[den]; });
      return v.length ? Math.max.apply(null, v) : null;
    }
    var cuota = todas[0].gaia ? peor('saturadosLibres', 'libres') : null;
    if (!todas[0].gaia) sinL3.push(o + ' (sin lista de Gaia)');
    else todas.forEach(function (x) { if (x.libres < PX_CUOTA) sinL3.push(o + ' a ' + f(x.k, 1) + ' mm (' + x.saturadosLibres + ' de ' + x.libres + ' px)'); });
    l.push('| ' + [o, f(r, 2), juzga(L1, r, r >= R_MIN - 1e-9), rDn.join(' / '), f(rDe(c, function (x) { return x.area; }, function (x) { return x.vistos; }), 2), f(cuota, 1), juzga(L3, cuota, cuota <= CUOTA_MAX),
      todas.reduce(function (s, x) { return s + x.falsos; }, 0), f(peor('saturados', 'vistos'), 1)].join(' | ') + ' |');
  });
  return l.concat('', 'L1: ' + L1.join(' de ') + ' objetos juzgados. L3: ' + L3.join(' de ') + ' objetos juzgados.',
    'L3, sin juzgar: ' + (sinL3.join('; ') || 'nada') + '.',
    'L1 con ' + JUECES_DN.join(', ') + ' DN: ' + LDN.map(function (x) { return x.join(' de '); }).join(', ') + ' objetos juzgados.');
}

/* L2: en cada fila de campo vista o lateral, la pantalla enseña al menos la mitad
   de lo que H2c da por visible. La fila no vista se imprime y no se juzga: qué
   es visible lo dice H2c, no la ley de pintado. */
function campo(filas) {
  var pide = filas.filter(function (x) { return x.estado !== 'no_visto'; });
  var j = pide.filter(function (x) { return !x.falta && x.vistos >= PX_MIN; });
  var mal = j.filter(function (x) { return !(x.cobertura >= COB_MIN); });
  function fila(x) { return x.obj + ', ' + x.d + ' mm, SQM ' + f(x.sqm, 1) + ', ' + x.estado; }
  return ['', 'L2: ' + (j.length - mal.length) + ' de ' + j.length + ' filas vistas o laterales con cobertura ≥ ' + f(COB_MIN, 2) + '.']
    .concat(mal.map(function (x) { return '- por debajo: ' + fila(x) + ', cobertura ' + f(x.cobertura, 2); }),
      pide.filter(function (x) { return j.indexOf(x) < 0; }).map(function (x) { return '- sin juzgar: ' + fila(x) + ', ' + (x.falta || x.vistos + ' px visibles'); }));
}

/* ADR 0068. Costura = salto con luz difusa debajo menos salto sin ella: un borde
   que solo aparece al poner luz debajo lo pone la ley, no el objeto. Si H2c no da
   ningún píxel por visible en las dos celdas no hay borde que medir: la pareja no se
   juzga y se dice. Si solo falta en una, no cumple. Tampoco se juzga, y se dice, si el
   salto ya pasa de SALTO_MAX sin luz debajo (ADR 0069): el parche no llega apagado a su
   borde y lo que se mide es el objeto, que con más cielo pierde DN. Sombra: ningún
   píxel más oscuro que el fondo del lienzo, con luz debajo o sin ella. */
function costura(filas) {
  var par = {}, peor = null, n = 0, bien = 0, vacias = 0, objeto = [], j = filas.filter(function (x) { return !x.falta; });
  j.forEach(function (x) { var k = [x.obj, x.d, x.k, x.sqm].join('|'); (par[k] = par[k] || {})[x.pedestal ? 'con' : 'sin'] = x; });
  Object.keys(par).forEach(function (k) {
    var p = par[k];
    if (!p.con || !p.sin) return;
    if (p.con.salto == null && p.sin.salto == null) { vacias++; return; }
    if (p.con.salto != null && p.sin.salto > SALTO_MAX + 1e-6) { objeto.push(p.sin.obj + ' a ' + f(p.sin.k, 1) + ' mm (' + f(p.sin.salto, 2) + ' → ' + f(p.con.salto, 2) + ')'); return; }
    n++;
    if (p.con.salto == null || p.sin.salto == null) return;
    var c = Math.abs(p.con.salto - p.sin.salto);
    if (c <= SALTO_MAX + 1e-6) bien++;
    if (!peor || c > peor[0]) peor = [c, p.sin.obj, p.sin.k];
  });
  var limpias = j.filter(function (x) { return x.falsos === 0 && x.sombra === 0; });
  return ['Costura: ' + bien + ' de ' + n + ' parejas ≤ ' + SALTO_MAX + ' DN' + (peor ? ' (peor ' + f(peor[0], 2) + ', ' + peor[1] + ' a ' + f(peor[2], 1) + ' mm)' : '') + (vacias ? '; ' + vacias + ' sin nada pintado, sin juzgar' : '') + (objeto.length ? '; sin juzgar porque el borde es el objeto: ' + objeto.join('; ') : '') + '.',
    'Sombra y falsos: ' + limpias.length + ' de ' + j.length + ' celdas sin ninguno.']
    .concat(j.filter(function (x) { return limpias.indexOf(x) < 0; }).map(function (x) {
      return '- ' + x.obj + (x.pedestal ? ' +' + f(x.pedestal, 2) : '') + ', ' + x.d + ' mm, ' + f(x.k, 1) + ' mm de pupila: sombra ' + x.sombra + ' px, falsos ' + x.falsos;
    })).join('\n');
}

correr().then(function (filas) {
  var l = ['| Objeto | D | pupila | × | SQM | estado | fondo | disco | núcleo | visibles px | cobertura | área px | exigibles px | cob. exigible | falsos | ≥ 250 | salto | libres px | ≥ 250 libres | sombra px | medio |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
  filas.forEach(function (x) {
    if (x.falta) { l.push('| ' + [x.obj, x.d, f(x.k, 1), '', '', x.estado || '', x.falta].join(' | ') + ' |||||||||||||||'); return; }
    l.push('| ' + [x.obj + (x.gaia ? '' : ' (sin Gaia)') + (x.pedestal ? ' +' + f(x.pedestal, 2) : ''), x.d, f(x.k, 1), f(x.M, 0), f(x.sqm, 2), x.estado || '',
      f(x.fondo, 0), f(x.disco, 2), f(x.nucleo, 0), x.vistos, f(x.cobertura, 2), x.area, x.exigibles, f(x.exigibles ? x.areaE / x.exigibles : null, 2), x.falsos, x.saturados, f(x.salto, 2), x.libres, x.saturadosLibres, x.sombra, f(x.medio, 2)].join(' | ') + ' |');
  });
  var txt = SECO ? '' : l.concat(arg('conjunto', '') === 'campo' ? campo(filas) : resumen(filas), costura(filas)).join('\n') + '\n';
  if (SECO) txt = '| Objeto | D | pupila | libres px, como mucho | L3 puede juzgar | borde del parche en el campo | manda la estrella |\n|---|---|---|---|---|---|---|\n' + filas.map(function (x) {
    return '| ' + [x.obj, x.d, f(x.k, 1), x.falta || x.libres, x.gaia && x.libres >= PX_CUOTA ? 'sí' : 'no', x.borde ? 'sí' : 'no', x.estrella ? 'sí' : 'no'].join(' | ') + ' |';
  }).join('\n') + '\n';
  if (ESTRELLAS) txt = filas.map(function (x) { return '- ' + x.obj + ', ' + x.d + ' mm, ' + f(x.k, 1) + ' mm de pupila: ' + (x.falta || x.repinta || 'sin lista de estrellas'); }).join('\n') + '\n';
  if (arg('salida', null)) fs.writeFileSync(arg('salida'), txt); else process.stdout.write(txt);
  /* En una reserva no se admite ninguna celda sin pintar: con menos objetos, «n de n» no dice nada. */
  var rotas = filas.filter(function (x) { return x.rota || (x.falta && /^reserva6[89]$/.test(arg('conjunto', ''))); });
  if (rotas.length) { console.error(rotas.length + ' celdas sin pintar: la corrida no vale'); process.exitCode = 1; }
}).catch(function (e) { console.error(e); process.exit(1); });
