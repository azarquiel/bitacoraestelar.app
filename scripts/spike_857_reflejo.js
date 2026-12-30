#!/usr/bin/env node
/* ADR 0072 (#857): qué enseña la pantalla de la luz difusa que el modelo del ojo da por visible,
   según el reflejo de la pantalla. Lee los arneses de #779 y #799; no reimplementa sus escenas.

   Uso:  node scripts/spike_857_reflejo.js globular M13|M5 [ley]
         node scripts/spike_857_reflejo.js difuso [ley]        (niebla y velo)
         node scripts/spike_857_reflejo.js caida [ley] [lineal]   (glow solo, razón de #780)
   ley: `servida` (por defecto) o un número: el reflejo de la ley del ADR 0069, aplicada a todo el
   difuso y no solo a la imagen de PS1. `lineal` le quita la compresión hasta el blanco (enHueco) y
   deja solo el reflejo.

   Exigible: globular, contraste real ≥ 0,09 dentro de r_p; niebla y velo, contraste real > Cmin.
   Enseñado: (lin(con) − lin(sin)) / (lin(sin) + reflejo) ≥ 0,06, el juez del ADR 0069. */
'use strict';
var fs = require('fs'), path = require('path'), Module = require('module');
var RAIZ = path.join(__dirname, '..'), RENDER = path.join(RAIZ, 'resources/js/bitacora-gaia-render.js');
var modo = process.argv[2], nombre = modo === 'globular' ? process.argv[3] : null;
var LEY = process.argv[modo === 'globular' ? 4 : 3] || 'servida';
var LINEAL = process.argv[4] === 'lineal';
var PANTALLAS = [0.0025, 0.01, 0.05, 0.07], EXIGIBLE = 0.09, C_PANTALLA = 0.06;
if (['globular', 'difuso', 'caida'].indexOf(modo) < 0 || (modo === 'globular' && !/^M(13|5)$/.test(nombre)) ||
    (LEY !== 'servida' && !(+LEY >= 0)) || (LINEAL && (modo !== 'caida' || LEY === 'servida'))) {
  console.error('uso: globular M13|M5 [ley] | difuso [ley] | caida [ley] [lineal]');
  process.exit(2);
}

function cambia(t, a, b) {
  var p = t.split(a);
  if (p.length !== 2) throw new Error((p.length - 1) + ' apariciones de: ' + a.slice(0, 60));
  return p.join(b);
}
var deSerie = Module._extensions['.js'];
Module._extensions['.js'] = function (m, f) {
  if (f !== RENDER || LEY === 'servida') return deSerie(m, f);
  var s = fs.readFileSync(f, 'utf8'), base = '      var base = (c.Fcielo + F) * c.dim * c.T / blanco;';
  s = cambia(s, base, '      Fp += F; F = 0;\n' + base);
  if (LINEAL) s = cambia(s, 'function enHueco(luz, hueco) { return hueco > 0 ? luz * hueco / (hueco + luz) : 0; }', 'function enHueco(luz) { return luz; }');
  m._compile(cambia(s, 'REFLEJO_PANTALLA: 0.01', 'REFLEJO_PANTALLA: ' + LEY), f);
};
// Carga un arnés cortado en `hasta` y con otros `exports`: sus funciones, sin su corrida.
function arnes(fichero, hasta, exporta) {
  var f = path.join(__dirname, fichero), s = fs.readFileSync(f, 'utf8').replace(/^#!.*\n/, '');
  if (s.split(hasta).length !== 2) throw new Error(fichero + ' ha cambiado de forma: ' + hasta);
  var m = new Module(f, null);
  m.filename = f; m.paths = Module._nodeModulePaths(__dirname);
  m._compile(s.split(hasta)[0] + '\nmodule.exports = { ' + exporta + ' };', f);
  return m.exports;
}
function lin(d) { var v = d / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
function coma(x, d) { return x.toFixed(d).replace('.', ','); }
// Píxeles enseñados, en % de los exigibles, por pantalla.
function contador() {
  var n = 0, J = PANTALLAS.map(function () { return 0; });
  return {
    suma: function (con, sin) {
      var a = lin(con), b = lin(sin); n++;
      PANTALLAS.forEach(function (r, q) { if ((a - b) / (b + r) >= C_PANTALLA) J[q]++; });
    },
    n: function () { return n; },
    texto: function () { return n ? J.map(function (j) { return coma(100 * j / n, 0); }).join(' / ') : '—'; }
  };
}

function globular() {
  var X = arnes('harness_halo_ab_779.js', "sal('# node scripts/harness_halo_ab_779.js",
    'CUMULOS: CUMULOS, cumulo: cumulo, cono: cono, escena: escena, dn: dn, radios: radios, SIZE: SIZE, R: R'), S = X.SIZE;
  var c = X.CUMULOS.filter(function (k) { return k.nom === nombre; })[0], cum = X.cumulo(c.id), filas = X.cono(c.cono);
  console.log('| Objeto | D, mm | Pupila, mm | Exigibles, px | Enseña, % |\n|---|---|---|---|---|');
  [200, 400].forEach(function (D) {
    [5, 2, 1].forEach(function (p) {
      var g = X.escena(cum, filas, D, D / p, true, { sinEstrellas: true }), v = X.escena(cum, filas, D, D / p, true, { vacia: true });
      var t = g.res.tabla, Fc = X.R.ctxFotometrico(g.cielo).Fcielo, rp = X.radios(g.res, g.cielo).rp;
      var asPx = g.arcmin * 60 / S, h = (S - 1) / 2, cta = contador();
      for (var i = 0; i < S * S; i++) {
        var r = Math.hypot(i % S - h, Math.floor(i / S) - h) * asPx;
        if (r > rp || r > S / 2 * asPx || t.I[Math.min(Math.round(r / t.paso), t.r.length - 1)] / Fc < EXIGIBLE) continue;
        cta.suma(X.dn(g.px, i), X.dn(v.px, i));
      }
      console.log('| ' + [nombre, D, p, cta.n(), cta.texto()].join(' | ') + ' |');
    });
  });
}

function difuso() {
  var X = arnes('harness_niebla_velo_799.js', 'module.exports = { correr: correr };',
    'VELOS: VELOS, ficheroVelo: ficheroVelo, cieloDe: cieloDe, pintar: pintar, filasNiebla: filasNiebla, SIZE: SIZE, AFOV: AFOV, T: T, SQM: SQM, POJO: POJO, R: R');
  var S = X.SIZE, R = X.R;
  console.log('| Escena | D, mm | Pupila, mm | Contraste mediano | Cmin | Visible, % de px | Enseña, % | DN medios |\n|---|---|---|---|---|---|---|---|');
  function fila(et, D, p, F, cielo, th, dentro) {
    var c = R.ctxFotometrico(cielo, th), con = X.pintar(F, cielo, th), sin = X.pintar(new Float32Array(S * S), cielo, th);
    var xs = [], dn = 0, cta = contador();
    for (var i = 0; i < S * S; i++) if (dentro(i)) {
      var x = F[i] / c.Fcielo;
      xs.push(x); dn += con[i] - sin[i];
      if (x > c.Cmin) cta.suma(con[i], sin[i]);
    }
    xs.sort(function (a, b) { return a - b; });
    console.log('| ' + [et, D, p, coma(xs[xs.length >> 1], 3), coma(c.Cmin, 3), coma(100 * cta.n() / xs.length, 1), cta.texto(), coma(dn / xs.length, 2)].join(' | ') + ' |');
  }
  [{ id: 'm11', n: 'M11', ra: 282.77083, dec: -6.270, R: 7 }, { id: 'ngc7789', n: 'NGC 7789', ra: 359.334, dec: 56.726, R: 8 }].forEach(function (c) {
    var filas = X.filasNiebla(c.id);
    [200, 400].forEach(function (D) {
      [5, 2, 1].forEach(function (p) {
        var M = D / p, cielo = X.cieloDe(D, M), a = X.AFOV * 60 / M, F = new Float32Array(S * S);
        var op = { ra0: c.ra, dec0: c.dec, arcmin: a, size: S, cielo: cielo, apertura: D, mlim: R.magLimite({ apertura: D, aumentos: M, transmision: X.T, sqm: X.SQM, pupilaOjo: X.POJO }) };
        op.mlim = R.mlimNiebla(filas, op);
        R.nieblaCampo(F, filas, op);
        var rpx = Math.min(0.8 * c.R, 0.45 * a) * S / a;
        fila('niebla ' + c.n, D, p, F, cielo, op.thetaJuicioArcmin || 0, function (i) { return Math.hypot(i % S - S / 2 + 0.5, Math.floor(i / S) - S / 2 + 0.5) < rpx; });
      });
    });
  });
  X.VELOS.forEach(function (v) {
    var fondo = JSON.parse(fs.readFileSync(X.ficheroVelo(v), 'utf8')).fondo;
    [5, 2, 1].forEach(function (p) {
      var cielo = X.cieloDe(v.M * p, v.M), F = new Float32Array(S * S);
      cielo.veloSB = R.veloSB(fondo);
      var r = R.veloEspacial(F, fondo.espacial, { ra0: v.ra, dec0: v.dec, arcmin: X.AFOV * 60 / v.M, size: S, veloSB: cielo.veloSB });
      fila('velo ' + v.nombre + ' ' + v.M + '×', v.M * p, p, F, cielo, r ? r.thetaArcmin : 0, function (i) { return F[i] > 0; });
    });
  });
}

console.log('Ley: ' + LEY + (LINEAL ? ', sin comprimir' : '') + '. Enseña: con la pantalla reflejando ' + PANTALLAS.map(function (r) { return coma(100 * r, 2); }).join(' / ') + ' % de su blanco.\n');
if (modo === 'caida') {
  process.argv = [process.argv[0], 'harness', '--celdas', 'M13:200,M13:400,M5:200,M5:400'];
  require('./harness_halo_ab_779.js');
} else {
  process.argv.length = 2;
  (modo === 'globular' ? globular : difuso)();
}
