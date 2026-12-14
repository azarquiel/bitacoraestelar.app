/* Arnés de ADR 0058 (#786): ¿cae el difuso PS1 con la pupila de salida?

   Monta cada objeto con las texturas fijas (scripts/fixtures/dso/, simulador_ocular/dso/)
   y la composición de producción (ps1ParcheDeGalaxia), lo pinta con pintarFot a
   D/5, D/2 y D/1 aumentos y mide G_disco = DN del objeto − DN de la misma escena
   sin objeto, media en el anillo de 1′ a 3′. No reimplementa la ley (ADR 0008).

   Juzga L0 (G_disco D/5 ≥ 2 DN), L1 (forma) y L2 (suelo a D/5) del prerregistro; la referencia de L2 es la
   tabla «hoy» del ADR 0058, medida con este arnés antes del cambio.

   Uso:  node scripts/harness_ley_difusa_786.js [--salida fichero] [--render fichero] */
'use strict';

var fs = require('fs'), path = require('path');
var RAIZ = path.join(__dirname, '..');
var DIRS = [path.join(RAIZ, 'scripts', 'fixtures', 'dso'),
            path.join(RAIZ, 'simulador_ocular', 'dso')];
var BASE = 'https://textura-de-mentira/dso/';

/* fetch de mentira: sirve las texturas desde disco, nada sale a la red. */
global.fetch = function (url) {
  url = String(url);
  if (url.indexOf(BASE) !== 0) return Promise.resolve({ ok: false, status: 599 });
  var rel = url.slice(BASE.length), ruta = null;
  DIRS.forEach(function (d) {
    if (!ruta && fs.existsSync(path.join(d, rel))) ruta = path.join(d, rel);
  });
  if (!ruta) return Promise.resolve({ ok: false, status: 404 });
  var b = fs.readFileSync(ruta);
  return Promise.resolve({
    ok: true, status: 200,
    arrayBuffer: function () { return Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); },
    json: function () { return Promise.resolve(JSON.parse(b.toString('utf8'))); }
  });
};

var L = require('./lib_lienzo_software.js');
L.instalar();
global.window = global.window || {};
/* --render <fichero>: otra versión del render (línea base, casos malos; spike_786_casos.js). */
var iR = process.argv.indexOf('--render');
var RENDER = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(RAIZ, 'resources/js/bitacora-gaia-render.js');
['resources/js/bitacora-gaia-color.js', RENDER,
 'resources/js/bitacora-ps1.js', 'resources/js/bitacora-png16.js',
 'simulador_ocular/resources/js/galaxias-datos.js',
 'simulador_ocular/resources/js/nebulosas-datos.js',
 'simulador_ocular/resources/js/dso-texturas-datos.js'
].forEach(function (f) { require(path.isAbsolute(f) ? f : path.join(RAIZ, f)); });

var R = window.BitacoraGaiaRender, PS1 = window.BitacoraPS1;
PS1.texturasUrl = BASE;
var BANCO = require('./lib_banco_dso.js')(R);
var porNombre = {};
BANCO.banco().objetos.forEach(function (o) { porNombre[o.nombre] = o.gal; });

var SIZE = 400, AFOV = 52, SQM = 21, T = 0.9, POJO = 7, MLIM_PARCHE = 13;
var APERTURAS = [200, 400], DIVISORES = [5, 2, 1];
/* G_disco a D/5 con la ley de contraste (ADR 0058, tabla «hoy»): referencia de L2. */
var HOY_D5 = {
  'NGC 5194': [34.66, 34.18], 'NGC 3031': [46.92, 44.77], 'NGC 5457': [23.63, 23.66],
  'NGC 4594': [23.46, 23.42], 'NGC6888': [14.76, 14.65], 'NGC1952': [32.22, 32.60],
  'NGC2068': [20.04, 21.34], 'NGC7635': [2.77, 3.18]
};
var JUZGADOS = Object.keys(HOY_D5);
var INFORMATIVOS = ['NGC6720'];

function render(parche, gal, D, M) {
  var arcmin = AFOV * 60 / M;
  var cielo = { pupilaSalida: D / M, pupilaOjo: POJO, sqm: SQM, transmision: T,
                aumentos: M, perceptual: true };
  var difuso = new Float32Array(SIZE * SIZE);
  if (parche) {
    PS1.ps1PintarParche(difuso, parche, { ra0: gal.ra, dec0: gal.dec, arcmin: arcmin,
                                          size: SIZE, cielo: cielo, apertura: D });
  }
  var ctx = L.crearLienzo(SIZE, SIZE).getContext('2d');
  R.pintarFot(difuso, ctx, cielo, [], 0);
  var px = ctx.getImageData(0, 0, SIZE, SIZE).data, dn = new Float64Array(SIZE * SIZE);
  for (var i = 0; i < dn.length; i++) dn[i] = (px[4 * i] + px[4 * i + 1] + px[4 * i + 2]) / 3;
  return { dn: dn, pxPorArcmin: SIZE / arcmin };
}

/* Media de (on − off) en el anillo [r0, r1) px alrededor del centro. */
function anillo(on, off, r0, r1) {
  var s = 0, n = 0, c = SIZE / 2;
  for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
    var r = Math.hypot(x - c + 0.5, y - c + 0.5);
    if (r >= r0 && r < r1) { s += on[y * SIZE + x] - off[y * SIZE + x]; n++; }
  }
  return n ? s / n : 0;
}

function medir(nombre, parche, D) {
  var gal = porNombre[nombre];
  return DIVISORES.map(function (k) {
    var M = D / k, on = render(parche, gal, D, M), off = render(null, gal, D, M);
    var p = on.pxPorArcmin;
    return { k: k, disco: anillo(on.dn, off.dn, p, 3 * p),
             nucleo: anillo(on.dn, off.dn, 0, Math.max(1, 0.3 * p)) };
  });
}

var lineas = [], pasan = 0, total = 0;
function out(s) { lineas.push(s); console.log(s); }
out('Arnés ADR 0058 (#786): G_disco (anillo 1′-3′) y G_núcleo en DN sobre la escena vacía');
out('objeto | D | disco D/5 → D/2 → D/1 | razón D/1:D/5 | D/5 ÷ hoy | núcleo D/5 → D/1 | L1 | L2');

var cadena = Promise.resolve();
JUZGADOS.concat(INFORMATIVOS).forEach(function (nombre) {
  cadena = cadena.then(function () {
    return PS1.ps1ParcheDeGalaxia(porNombre[nombre], [], null, MLIM_PARCHE, null).then(function (parche) {
      APERTURAS.forEach(function (D, iD) {
        var m = medir(nombre, parche, D), d = m.map(function (c) { return c.disco; });
        var razon = d[2] / d[0], juzgado = JUZGADOS.indexOf(nombre) >= 0;
        var l0 = d[0] >= 2, l1 = d[0] > d[1] && d[1] > d[2] && razon >= 0.02 && razon <= 0.30;
        var rel = juzgado ? d[0] / HOY_D5[nombre][iD] : NaN, l2 = rel >= 0.90;
        if (juzgado) { total++; if (l0 && l1 && l2) pasan++; }
        out([nombre, D, d.map(function (v) { return v.toFixed(2); }).join(' → '),
             razon.toFixed(3), juzgado ? rel.toFixed(2) : '-',
             m[0].nucleo.toFixed(1) + ' → ' + m[2].nucleo.toFixed(1),
             juzgado ? (l0 && l1 ? 'sí' : 'NO') : 'inf.', juzgado ? (l2 ? 'sí' : 'NO') : 'inf.'].join(' | '));
      });
    });
  });
});

cadena.then(function () {
  out('Parejas con L0, L1 y L2: ' + pasan + '/' + total + ' → ' +
      (pasan >= 15 ? 'forma arreglada' : 'NO: revertir producción (ADR 0058)'));
  var i = process.argv.indexOf('--salida');
  if (i > 0) fs.writeFileSync(process.argv[i + 1], lineas.join('\n') + '\n');
  process.exitCode = pasan >= 15 ? 0 : 1;
}).catch(function (e) { console.error(e); process.exitCode = 2; });
