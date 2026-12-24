#!/usr/bin/env node
/* Arnés de #856 / ADR 0067: cómo se ve en pantalla lo que H2c da por visible en
   un parche de galaxia o nebulosa.

     node scripts/harness_reflejo_pantalla_856.js [--conjunto derivacion|reserva|campo|todo]
          [--obj "NGC 5194,NGC6888"] [--k 5,2,1] [--d 200] [--sqm 21] [--t 0.9]
          [--size 720] [--pedestal x] [--render f] [--ps1 f] [--git SHA]
          [--texturas dir] [--gaia dir] [--juicio 0.01] [--contraste 0.06] [--salida f]

   Entra por ps1CapaGalaxias, como el simulador: el techo del realce y la lista
   de Gaia que quita estrellas van dentro. El arnés del ADR 0059
   (harness_ley_difusa_786.js) monta el parche a mano y se deja las dos cosas.

   No reimplementa ninguna ley (ADR 0008): el conjunto que H2c da por visible es
   `difuso > 0` tras pintar el parche sobre un lienzo vacío, porque la rampa de
   opacidad vale 0 bajo el umbral (deltaMin = 0). Los DN salen de pintarFot.

   `--git SHA` mide el render y la capa PS1 de ese commit (ce2525fc = anterior
   a #786). `--render`/`--ps1` miden un fichero suelto: así se generan los casos
   malos (scripts/spike_856_casos.js). `--texturas` y `--gaia` añaden carpetas
   para los objetos cuya textura o lista de estrellas no va en git. */
'use strict';
var fs = require('fs'), os = require('os'), path = require('path');
var RAIZ = path.join(__dirname, '..');

function arg(n, d) { var i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }
function nums(s) { return String(s).split(',').map(Number); }

var AFOV = 52, POJO = 7;
/* Umbral de visibilidad EN PANTALLA: contraste contra el fondo del lienzo, con
   el reflejo del visor sumado a los dos. 0,06 y 1 % (sRGB, «encoding viewing
   flare»): ADR 0067. */
var REFLEJO_JUICIO = +arg('juicio', 0.01), C_PANTALLA = +arg('contraste', 0.06);
/* Listones del ADR 0067: r mínima por objeto (L1), cuota máxima de píxeles
   ≥ 250 (L3) y píxeles visibles que hacen falta para juzgar cada uno: con 500,
   un píxel saturado pesa 0,2 %. El lienzo es el del simulador (PROC). */
var R_MIN = 0.70, PX_MIN = 50, CUOTA_MAX = 2, PX_CUOTA = 500;
var SIZE = +arg('size', 720), SQM = +arg('sqm', 21), T = +arg('t', 0.9), D = +arg('d', 200);
var GIT = arg('git', null), F_RENDER = arg('render', null), F_PS1 = arg('ps1', null);

var CONJUNTOS = {
  derivacion: ['NGC 5194', 'NGC 3031', 'NGC 5457', 'NGC 4594', 'NGC1952', 'NGC2068', 'NGC6888', 'NGC7635'],
  /* Reservados: sin medir hasta después del commit del prerregistro. */
  reserva: ['NGC6720', 'NGC7008', 'NGC1931', 'Abell 12', 'NGC 891', 'NGC 7331', 'NGC 4565', 'NGC 253', 'NGC 4826', 'NGC 1068']
};
/* Filas de observaciones.csv con capa de imagen (M33 no cabe en su parche). */
var CAMPO = { M101: 'NGC 5457', NGC891: 'NGC 891', NGC6946: 'NGC 6946' };

/* ---- fuentes a medir ---- */
function deGit(sha, rel) {
  var f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'h856-')), path.basename(rel));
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
global.fetch = function (url) {
  var nombre = decodeURIComponent(String(url).split('?')[0].split('/').pop());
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
  if (actual && nombre.indexOf(actual.replace(/ /g, '_') + '.') === 0) sinTextura[actual] = nombre;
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
var R = window.BitacoraGaiaRender, PS1 = window.BitacoraPS1;
var porNombre = {};
PS1.texturasUrl = BASE;
require('./lib_banco_dso.js')(R).banco().objetos.forEach(function (o) { porNombre[o.nombre] = o.gal; });

/* Estrellas del campo, de los fixtures o de --gaia. Sin lista el objeto se mide
   con las estrellas dentro y la fila lo dice («sin Gaia»). */
function estrellasDe(n) {
  var csv = 'gaia_' + n.replace(/ /g, '').toLowerCase() + '.csv';
  var f = [path.join(__dirname, 'fixtures/gaia')].concat(arg('gaia', [])).map(function (d) { return path.join(d, csv); })
    .filter(function (x) { return fs.existsSync(x); })[0];
  if (!f) return null;
  return fs.readFileSync(f, 'utf8').trim().split('\n').slice(1).map(function (l) { return l.split(',').slice(0, 3).map(Number); });
}

function lin(dn) { var v = dn / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }

/* Una celda: el objeto entrando por la ruta de producción. `pedestal` es luz
   difusa uniforme (niebla, velo) en unidades del cielo, puesta antes. */
function celda(nombre, d, k, sqm, t, pedestal) {
  var gal = porNombre[nombre], M = d / k, S = SIZE, arcmin = AFOV * 60 / M;
  if (!gal) return Promise.resolve({ obj: nombre, d: d, k: k, falta: 'sin fila en el banco' });
  actual = nombre;
  var est = estrellasDe(nombre);
  var cielo = { pupilaSalida: k, pupilaOjo: POJO, sqm: sqm, transmision: t, aumentos: M, perceptual: true };
  var Fc = R.ctxFotometrico(cielo).Fcielo;
  var difuso = new Float32Array(S * S);
  if (pedestal) difuso.fill(pedestal * Fc);
  var ctx = L.crearLienzo(S, S).getContext('2d');
  R.pintarFot(difuso, ctx, cielo, null, 0);
  function dn() {
    var p = ctx.getImageData(0, 0, S, S).data, a = new Float64Array(S * S);
    for (var i = 0; i < a.length; i++) a[i] = (p[4 * i] + p[4 * i + 1] + p[4 * i + 2]) / 3;
    return a;
  }
  var antes = dn(), base = Float32Array.from(difuso);
  return PS1.ps1CapaGalaxias(difuso, ctx, cielo, null, {
    ra0: gal.ra, dec0: gal.dec, arcmin: arcmin, size: S, estrellas: est || [], apertura: d, catalogo: null
  }).then(function (r) {
    var on = dn(), visto = new Uint8Array(S * S), i, pintado = 0;
    for (i = 0; i < visto.length; i++) if (difuso[i] > base[i]) { visto[i] = 1; pintado++; }
    /* Área 0 es un resultado; no tener textura o parche, no. */
    var falta = sinTextura[nombre] ? 'sin textura: ' + sinTextura[nombre] : !pintado && r && r.aviso;
    var fila = { obj: nombre, d: d, k: k, M: M, sqm: sqm, t: t, gaia: !!est };
    if (falta) { fila.falta = falta; return fila; }
    /* Fondo del lienzo ya repintado: con luz difusa debajo, la capa la repinta
       con su techo y deja de valer lo de `antes`. */
    var fondo = antes[0];
    for (i = 0; i < visto.length; i++) if (!visto[i]) { fondo = on[i]; break; }
    var L0 = lin(fondo), nV = 0, nP = 0, nF = 0, sat = 0, sD = 0, nD = 0, nuc = 0, ppa = S / arcmin;
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      var dx = x - S / 2 + 0.5, dy = y - S / 2 + 0.5, rr = Math.sqrt(dx * dx + dy * dy);
      if (rr > S / 2) continue;
      i = y * S + x;
      var enPantalla = (lin(on[i]) - L0) / (L0 + REFLEJO_JUICIO) >= C_PANTALLA;
      if (visto[i]) { nV++; if (enPantalla) nP++; } else if (enPantalla) nF++;
      if (on[i] >= 250) sat++;
      if (rr >= ppa && rr < 3 * ppa) { sD += on[i] - fondo; nD++; }
      if (rr < 0.3 * ppa && on[i] > nuc) nuc = on[i];
    }
    fila.fondo = fondo;
    fila.disco = nD ? sD / nD : null;       // DN medios sobre el fondo, anillo 1'-3'
    fila.nucleo = nuc;                       // DN máximo en 0,3'
    fila.vistos = nV;                        // píxeles que H2c da por visibles
    fila.cobertura = nV ? nP / nV : null;    // de ellos, los que la pantalla enseña
    fila.area = nP;                          // área enseñada, px
    fila.falsos = nF;                        // enseñados sin que H2c los dé
    fila.saturados = sat;
    fila.salto = salto(on, fondo, difuso, base);
    return fila;
  });
}

/* DN sobre el fondo en el 5 % de píxeles pintados con menos luz del parche. Con
   luz difusa debajo (--pedestal), una ley que la trate distinto dentro que fuera
   deja ahí un borde; una ley continua da ~0. */
function salto(on, fondo, difuso, base) {
  var v = [], s = 0;
  for (var i = 0; i < on.length; i++) if (difuso[i] > base[i]) v.push([difuso[i] - base[i], on[i] - fondo]);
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
    var csv = fs.readFileSync(path.join(RAIZ, 'simulador_ocular/docs/experimentos/ricco/campo/observaciones.csv'), 'utf8').trim().split('\n');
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

/* L1: r = peor cobertura con la pupila cerrada sobre la de 5 mm, por objeto.
   L3: peor cuota de píxeles ≥ 250 sobre el área visible, por objeto. */
function resumen(filas) {
  var obj = {}, l = ['', '| Objeto | r | L1 (r ≥ ' + f(R_MIN, 2) + ') | ≥ 250, % | L3 (≤ ' + CUOTA_MAX + ' %) | falsos |', '|---|---|---|---|---|---|'];
  var L1 = [0, 0], L3 = [0, 0];
  function juzga(cuenta, x, ok) { if (x === null) return 'sin juzgar'; cuenta[1]++; if (ok) cuenta[0]++; return ok ? 'sí' : 'no'; }
  filas.forEach(function (x) { if (!x.falta && !x.pedestal) (obj[x.obj] = obj[x.obj] || {})[x.k] = x; });
  Object.keys(obj).forEach(function (o) {
    var c = obj[o], todas = Object.keys(c).map(function (k) { return c[k]; });
    var cerradas = [c[2], c[1]].filter(function (x) { return x && x.vistos >= PX_MIN; });
    var r = c[5] && c[5].vistos >= PX_MIN && c[5].cobertura > 0 && cerradas.length ?
      Math.min.apply(null, cerradas.map(function (x) { return x.cobertura; })) / c[5].cobertura : null;
    var amplias = todas.filter(function (x) { return x.vistos >= PX_CUOTA; });
    var cuota = amplias.length ? Math.max.apply(null, amplias.map(function (x) { return 100 * x.saturados / x.vistos; })) : null;
    l.push('| ' + [o, f(r, 2), juzga(L1, r, r >= R_MIN), f(cuota, 1), juzga(L3, cuota, cuota <= CUOTA_MAX),
      todas.reduce(function (s, x) { return s + x.falsos; }, 0)].join(' | ') + ' |');
  });
  return l.concat('', 'L1: ' + L1.join(' de ') + ' objetos juzgados. L3: ' + L3.join(' de ') + ' objetos juzgados.');
}

/* L2: dentro de cada objeto, área enseñada visto > lateral > no_visto, y ninguna
   fila vista o lateral a cero. Nombra lo que falla: el ADR 0067 no cuenta contra
   la ley una pareja que la ley servida también rompe. */
function orden(filas) {
  var rango = { no_visto: 0, lateral: 1, visto: 2 }, pares = 0, mal = [], ceros = [];
  function di(x) { return x.d + ' mm, SQM ' + f(x.sqm, 1) + ', ' + x.estado + ', ' + x.area + ' px'; }
  filas = filas.filter(function (x) { return !x.falta; });
  filas.forEach(function (a) {
    if (rango[a.estado] > 0 && !a.area) ceros.push('- sin área: ' + a.obj + ' (' + di(a) + ')');
    filas.forEach(function (b) {
      if (a.obj !== b.obj || !(rango[a.estado] > rango[b.estado])) return;
      pares++; if (!(a.area > b.area)) mal.push('- fuera de orden: ' + a.obj + ' (' + di(a) + ') frente a (' + di(b) + ')');
    });
  });
  return ['', 'L2: ' + (pares - mal.length) + ' de ' + pares + ' parejas en orden; filas vistas o laterales sin área: ' + ceros.length + '.'].concat(mal, ceros);
}

correr().then(function (filas) {
  var l = ['| Objeto | D | pupila | × | SQM | estado | fondo | disco | núcleo | visibles px | cobertura | área px | falsos | ≥ 250 | salto |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
  filas.forEach(function (x) {
    if (x.falta) { l.push('| ' + [x.obj, x.d, f(x.k, 1), '', '', x.estado || '', x.falta].join(' | ') + ' |||||||||'); return; }
    l.push('| ' + [x.obj + (x.gaia ? '' : ' (sin Gaia)') + (x.pedestal ? ' +' + f(x.pedestal, 2) : ''), x.d, f(x.k, 1), f(x.M, 0), f(x.sqm, 2), x.estado || '',
      f(x.fondo, 0), f(x.disco, 2), f(x.nucleo, 0), x.vistos, f(x.cobertura, 2), x.area, x.falsos, x.saturados, f(x.salto, 1)].join(' | ') + ' |');
  });
  var txt = l.concat(arg('conjunto', '') === 'campo' ? orden(filas) : resumen(filas)).join('\n') + '\n';
  if (arg('salida', null)) fs.writeFileSync(arg('salida'), txt); else process.stdout.write(txt);
}).catch(function (e) { console.error(e); process.exit(1); });
