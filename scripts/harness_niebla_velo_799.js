#!/usr/bin/env node
/* Arnés de ADR 0064 (#799): ¿cae con la pupila de salida la niebla sub-mlim y el
   exceso del velo espacial?

   Las dos capas son difuso SIN máscara (difusoMask −1) con F absoluto (flujo de
   estrellas G/V=0 por arcsec², las mismas unidades que Fcielo). Se montan con las
   funciones de producción, no se reimplementan (ADR 0008):

   - Niebla (ADR 0022): M11 y NGC 7789, los positivos del banco de ADR 0022, con
     sus filas pineadas (scripts/fixtures/gaia/niebla_<id>.csv). magLimite →
     mlimNiebla (punto fijo, deja cielo.veloSB) → nieblaCampo → pintarFot con su
     θ de juicio. Rejilla de 0059: D 200/400 mm, M = D/5, D/2, D/1.
   - Velo espacial (ADR 0029): M7 a M 80, con el `fondo` real que el proxy
     devuelve a esa consulta (truncada), pineado en
     scripts/fixtures/gaia/velo_m7_799.json. El velo solo existe en la consulta
     truncada, así que el campo se fija y la pupila se cambia con la apertura:
     D 400/160/80.

   G = DN de la escena con la capa − DN de la MISMA escena sin ella (mismo cielo,
   mismo veloSB), media en la zona de la capa: disco de radio min(0,8·R, 0,45·lado)
   en la niebla, píxeles con depósito en el velo. Sin estrellas (como 0059).

   Uso:  node scripts/harness_niebla_velo_799.js [--salida f] [--render f] [--desde m7.json] */
'use strict';

var fs = require('fs'), path = require('path');
var RAIZ = path.join(__dirname, '..');
var L = require('./lib_lienzo_software.js');
L.instalar();
global.window = global.window || {};
var iR = process.argv.indexOf('--render');
require(iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(RAIZ, 'resources/js/bitacora-gaia-render.js'));
var R = window.BitacoraGaiaRender;

var SIZE = 400, AFOV = 52, SQM = 21, T = 0.9, POJO = 7, G_TOPE = 20, N = 8, TOP = 40000;
var FIX = path.join(__dirname, 'fixtures', 'gaia');
var VELO = path.join(FIX, 'velo_m7_799.json');
var M7 = { ra: 268.463, dec: -34.793 };

/* ── Fixture del velo: `fondo` real de una respuesta truncada del proxy ──
   --desde <json>: respuesta de gaia_proxy.php a la consulta que hace producción
   para M7 a M 80 (D 400, AFOV 52°): rad = radioConsulta(39′) = 0,468°,
   mag = magConsultaGaia(400, 0,9, 80) = 18,3. Trae `fondo` (corte 16,39) y
   `fondo.espacial` (N 8); solo se guarda eso. */
function bajarVelo(fich) {
  var j = JSON.parse(fs.readFileSync(fich, 'utf8'));
  if (!j.fondo || !j.fondo.espacial) throw new Error('la respuesta no trae fondo.espacial');
  var fx = { origen: 'gaia_proxy.php ra ' + M7.ra + ' dec ' + M7.dec + ' rad 0.468 mag 18.3, ' + j.data.length + ' filas, harness_niebla_velo_799.js --desde',
             fondo: j.fondo };
  fs.writeFileSync(VELO, JSON.stringify(fx) + '\n');
  console.log('velo M7: corte ' + j.fondo.corte + ', ' + j.fondo.espacial.celdas.length + ' celdas -> ' + VELO);
}

/* ── Escena ── */
function cieloDe(D, M) {
  return { pupilaSalida: D / M, pupilaOjo: POJO, sqm: SQM, transmision: T, aumentos: M, perceptual: true };
}
function pintar(difuso, cielo, th) {
  var ctx = L.crearLienzo(SIZE, SIZE).getContext('2d');
  R.pintarFot(difuso, ctx, cielo, [], th);
  var px = ctx.getImageData(0, 0, SIZE, SIZE).data, dn = new Float64Array(SIZE * SIZE);
  for (var i = 0; i < dn.length; i++) dn[i] = (px[4 * i] + px[4 * i + 1] + px[4 * i + 2]) / 3;
  return dn;
}
function media(on, off, dentro) {
  var s = 0, n = 0;
  for (var i = 0; i < on.length; i++) if (dentro(i)) { s += on[i] - off[i]; n++; }
  return n ? s / n : 0;
}

function filasNiebla(id) {
  return fs.readFileSync(path.join(FIX, 'niebla_' + id + '.csv'), 'utf8').trim().split('\n').slice(1)
    .map(function (l) { var p = l.split(','); return [+p[0], +p[1], +p[2]]; });
}
function niebla(c, filas, D, M) {
  var cielo = cieloDe(D, M), arcmin = AFOV * 60 / M;
  var op = { ra0: c.ra, dec0: c.dec, arcmin: arcmin, size: SIZE, cielo: cielo, apertura: D,
             mlim: R.magLimite({ apertura: D, aumentos: M, transmision: T, sqm: SQM, pupilaOjo: POJO }) };
  op.mlim = R.mlimNiebla(filas, op);              // deja cielo.veloSB: lo comparten on y off
  var difuso = new Float32Array(SIZE * SIZE);
  R.nieblaCampo(difuso, filas, op);
  var th = op.thetaJuicioArcmin || 0;
  var rPx = Math.min(0.8 * c.R, 0.45 * arcmin) * SIZE / arcmin, h = SIZE / 2;
  return media(pintar(difuso, cielo, th), pintar(new Float32Array(SIZE * SIZE), cielo, th), function (i) {
    return Math.hypot(i % SIZE - h + 0.5, Math.floor(i / SIZE) - h + 0.5) < rPx;
  });
}
function velo(fx, D, M) {
  var cielo = cieloDe(D, M), arcmin = AFOV * 60 / M;
  cielo.veloSB = R.veloSB(fx.fondo);
  var difuso = new Float32Array(SIZE * SIZE);
  var r = R.veloEspacial(difuso, fx.fondo.espacial, { ra0: M7.ra, dec0: M7.dec, arcmin: arcmin, size: SIZE, veloSB: cielo.veloSB });
  var th = r ? r.thetaArcmin : 0;
  return media(pintar(difuso, cielo, th), pintar(new Float32Array(SIZE * SIZE), cielo, th), function (i) { return difuso[i] > 0; });
}

/* ── Corrida ── */
var lineas = [];
function out(s) { lineas.push(s); console.log(s); }
function f2(v) { return v.toFixed(2); }

function correr() {
  out('Arnés ADR 0064 (#799): G en DN sobre la misma escena sin la capa (SQM ' + SQM + ', T ' + T + ', AFOV ' + AFOV + '°, ' + SIZE + ' px)');
  out('capa | objeto | D/M | G a pupila 5 → 2 → 1 mm | razón 1:5');
  var filas = [];
  [{ id: 'm11', nombre: 'M11', ra: 282.77083, dec: -6.270, R: 7 },
   { id: 'ngc7789', nombre: 'NGC 7789', ra: 359.334, dec: 56.726, R: 8 }].forEach(function (c) {
    var est = filasNiebla(c.id);
    [200, 400].forEach(function (D) {
      var g = [5, 2, 1].map(function (k) { return niebla(c, est, D, D / k); });
      filas.push({ capa: 'niebla', objeto: c.nombre, eq: 'D ' + D, g: g });
    });
  });
  var fx = JSON.parse(fs.readFileSync(VELO, 'utf8'));
  [80].forEach(function (M) {
    var g = [5, 2, 1].map(function (p) { return velo(fx, M * p, M); });
    filas.push({ capa: 'velo', objeto: 'M7', eq: 'M ' + M, g: g });
  });
  filas.forEach(function (r) {
    out([r.capa, r.objeto, r.eq, r.g.map(f2).join(' → '), (r.g[2] / r.g[0]).toFixed(3)].join(' | '));
  });
  var i = process.argv.indexOf('--salida');
  if (i > 0) fs.writeFileSync(process.argv[i + 1], lineas.join('\n') + '\n');
  return filas;
}

if (require.main === module) {
  var iD = process.argv.indexOf('--desde');
  if (iD > 0) bajarVelo(process.argv[iD + 1]);
  correr();
}
module.exports = { correr: correr };
