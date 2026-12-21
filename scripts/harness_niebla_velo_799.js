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
   - Velo espacial (ADR 0029): M7 a M 80 y M 40, M24 a M 40 (enmienda de #799), con el
     `fondo` real que el proxy devuelve a la consulta de producción (mag 20, truncada), en
     scripts/fixtures/gaia/velo_<id>_799.json. El velo solo existe en la consulta
     truncada, así que el campo se fija y la pupila se cambia con la apertura:
     D = 5·M, 2·M, 1·M.

   G = DN de la escena con la capa − DN de la MISMA escena sin ella (mismo cielo,
   mismo veloSB), media en la zona de la capa: disco de radio min(0,8·R, 0,45·lado)
   en la niebla, píxeles con depósito en el velo. Sin estrellas (como 0059).

   --ley elige la ley con una variante del render de producción montada aquí,
   cambiando solo la rama de luminancia de pintarFot (como spike_786_casos.js):
     prod      — el render tal cual (por defecto);
     hoy       — la rama solo con máscara (`marcado`): ley de contraste sin máscara;
     ley       — la rama también sin máscara con perceptual (`marcado || perceptual`);
     doble     — `ley` con `F·dim` dentro: la pupila contada dos veces;
     contraste — ley de contraste con el objeto atenuado (`F·dim`) y el cielo no;
     mascara   — niebla y velo marcados con difusoMask 1 (s = 1, realce lineal): alternativa descartada;
     potencia  — como contraste con `F·dim^k` (--k k): la familia que L0-L3 no separan de la ley.

   Uso:  node scripts/harness_niebla_velo_799.js [--ley l] [--k k] [--salida f] [--render f] [--desde <id> <respuesta.json>] */
'use strict';

var fs = require('fs'), path = require('path'), os = require('os');
var RAIZ = path.join(__dirname, '..');
var L = require('./lib_lienzo_software.js');
L.instalar();
global.window = global.window || {};
function arg(k, def) { var i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : def; }
var LEY = arg('--ley', 'prod');
var RENDER = arg('--render', null) ? path.resolve(arg('--render')) : path.join(RAIZ, 'resources/js/bitacora-gaia-render.js');
var VARIANTES = {
  hoy: [['if ((marcado || perceptual) && difuso > 0) {', 'if (marcado && difuso > 0) {']],
  ley: [['if (marcado && difuso > 0) {', 'if ((marcado || perceptual) && difuso > 0) {']],
  doble: [['if (marcado && difuso > 0) {', 'if ((marcado || perceptual) && difuso > 0) {'],
          ['codigoSRGB((c.Fcielo + difuso) * c.dim', 'codigoSRGB((c.Fcielo + difuso * c.dim) * c.dim']],
  contraste: [['if ((marcado || perceptual) && difuso > 0) {', 'if (marcado && difuso > 0) {'],
              ['if (marcado && difuso > 0) {', 'if (!marcado && perceptual) difuso *= c.dim;\n      if (marcado && difuso > 0) {']],
  mascara: [['if ((marcado || perceptual) && difuso > 0) {', 'if (marcado && difuso > 0) {'],
            ['var marcado = (t >= 0);', 'if (t < 0 && perceptual) t = 1;\n      var marcado = (t >= 0);']],
  potencia: [['if ((marcado || perceptual) && difuso > 0) {', 'if (marcado && difuso > 0) {'],
             ['if (marcado && difuso > 0) {', 'if (!marcado && perceptual) difuso *= Math.pow(c.dim, ' + (+arg('--k', 1)) + ');\n      if (marcado && difuso > 0) {']]
};
function cargar(ley) {
  if (ley === 'prod') { delete require.cache[RENDER]; require(RENDER); return window.BitacoraGaiaRender; }
  if (!VARIANTES[ley]) throw new Error('--ley: prod, ' + Object.keys(VARIANTES).join(', '));
  var src = fs.readFileSync(RENDER, 'utf8');
  VARIANTES[ley].forEach(function (r) {   // se salta solo si la rama ya tiene la forma de destino
    var n = src.split(r[0]).length - 1;
    if (n > 1) throw new Error('rama ambigua: ' + r[0]);
    if (n === 1) src = src.replace(r[0], r[1]);
    else if (src.split(r[1]).length !== 2) throw new Error('reemplazo que no encaja: ' + r[0]);
  });
  if (src.split('codigoSRGB((c.Fcielo + difuso').length !== 2) throw new Error('la rama de luminancia cambió de forma');
  var f = path.join(fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'h799-')), 'render.js');
  fs.writeFileSync(f, src);
  require(f);
  fs.rmSync(path.dirname(f), { recursive: true });
  return window.BitacoraGaiaRender;
}
var R = cargar(LEY);
var R_HOY = LEY === 'hoy' ? R : cargar('hoy');   // referencia de L2/L3

var SIZE = 400, AFOV = 52, SQM = 21, T = 0.9, POJO = 7, G_TOPE = 20, N = 8, TOP = 40000;
var FIX = path.join(__dirname, 'fixtures', 'gaia');
// rad = radioConsulta(52°·60/M); mag 20 = profundidadConsulta(..., paraCapa) con la capa PS1 encendida
// (por defecto): ps1MagConsulta sube la consulta a PS1.mascaraProf.
var VELOS = [{ id: 'm7', nombre: 'M7', ra: 268.463, dec: -34.793, M: 80, rad: 0.468, mag: 20 },
             { id: 'm7_m40', nombre: 'M7', ra: 268.463, dec: -34.793, M: 40, rad: 0.936, mag: 20 },
             { id: 'm24_m40', nombre: 'M24', ra: 274.233, dec: -18.483, M: 40, rad: 0.936, mag: 20 }];
function ficheroVelo(v) { return path.join(FIX, 'velo_' + v.id + '_799.json'); }

/* ── Fixture del velo: `fondo` real de una respuesta truncada del proxy ──
   --desde <id> <json>: respuesta de gaia_proxy.php a la consulta que hace producción
   para ese campo (rad y mag de VELOS). Trae `fondo` y `fondo.espacial`; solo se guarda eso. */
function bajarVelo(id, fich) {
  var v = VELOS.filter(function (x) { return x.id === id; })[0];
  if (!v) throw new Error('campo de velo desconocido: ' + id);
  var j = JSON.parse(fs.readFileSync(fich, 'utf8'));
  if (!j.fondo || !j.fondo.espacial) throw new Error('la respuesta no trae fondo.espacial');
  var fx = { origen: 'gaia_proxy.php ra ' + v.ra + ' dec ' + v.dec + ' rad ' + v.rad + ' mag ' + v.mag + ', ' + j.data.length + ' filas, harness_niebla_velo_799.js --desde',
             fondo: j.fondo };
  fs.writeFileSync(ficheroVelo(v), JSON.stringify(fx) + '\n');
  console.log('velo ' + id + ': corte ' + j.fondo.corte + ', ' + j.fondo.espacial.celdas.length + ' celdas -> ' + ficheroVelo(v));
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
var NOTAS = [], NULO = 0;
function maxDif(a, b) { var m = 0; for (var i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; }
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
  function dentro(i) { return Math.hypot(i % SIZE - h + 0.5, Math.floor(i / SIZE) - h + 0.5) < rPx; }
  var off = pintar(new Float32Array(SIZE * SIZE), cielo, th);
  // Diagnóstico de la celda (origen de las cifras del contexto de ADR 0064).
  var cx = R.ctxFotometrico(cielo, th), sF = 0, nF = 0;
  for (var i = 0; i < difuso.length; i++) if (dentro(i)) { sF += difuso[i]; nF++; }
  var banda = filas.filter(function (r) { return r[2] > op.mlim - 2.5 * Math.log10(R.config.glowCorte / R.config.alfaMin); }).length;   // colaGlowMag, no exportada
  NOTAS.push(['niebla', c.nombre, 'D ' + D, 'p ' + (D / M), 'mlim ' + op.mlim.toFixed(2), 'banda ' + banda,
              'F/Fcielo ' + (sF / nF / cx.Fcielo).toFixed(3), 'Cmin ' + cx.Cmin.toFixed(3),
              'veloSB ' + cielo.veloSB.toFixed(2), 'velo/Fcielo ' + (Math.pow(10, -0.4 * cielo.veloSB) / cx.Fcielo).toFixed(3)].join(' | '));
  NULO = Math.max(NULO, maxDif(off, pintar(new Float32Array(SIZE * SIZE), cielo, th)));
  return media(pintar(difuso, cielo, th), off, dentro);
}
function velo(v, fx, D, M) {
  var cielo = cieloDe(D, M), arcmin = AFOV * 60 / M;
  cielo.veloSB = R.veloSB(fx.fondo);
  var difuso = new Float32Array(SIZE * SIZE);
  var r = R.veloEspacial(difuso, fx.fondo.espacial, { ra0: v.ra, dec0: v.dec, arcmin: arcmin, size: SIZE, veloSB: cielo.veloSB });
  var th = r ? r.thetaArcmin : 0;
  return media(pintar(difuso, cielo, th), pintar(new Float32Array(SIZE * SIZE), cielo, th), function (i) { return difuso[i] > 0; });
}

/* ── Corrida ── */
var lineas = [];
function out(s) { lineas.push(s); console.log(s); }
function f2(v) { return v.toFixed(2); }

function correr() {
  out('Arnés ADR 0064 (#799): G en DN sobre la misma escena sin la capa (SQM ' + SQM + ', T ' + T + ', AFOV ' + AFOV + '°, ' + SIZE + ' px) — ley: ' + LEY + (LEY === 'potencia' ? ' k ' + arg('--k', 1) : ''));
  var filas = [];
  [{ id: 'm11', nombre: 'M11', ra: 282.77083, dec: -6.270, R: 7 },
   { id: 'ngc7789', nombre: 'NGC 7789', ra: 359.334, dec: 56.726, R: 8 }].forEach(function (c) {
    var est = filasNiebla(c.id);
    [200, 400].forEach(function (D) {
      var g = [5, 2, 1].map(function (k) { return niebla(c, est, D, D / k); });
      filas.push({ capa: 'niebla', objeto: c.nombre, eq: 'D ' + D, g: g, c: c, est: est, D: D });
    });
  });
  VELOS.forEach(function (v) {
    var fx = JSON.parse(fs.readFileSync(ficheroVelo(v), 'utf8'));
    var g = [5, 2, 1].map(function (p) { return velo(v, fx, v.M * p, v.M); });
    filas.push({ capa: 'velo', objeto: v.nombre, eq: 'M ' + v.M, g: g, v: v, fx: fx });
  });
  // La misma corrida con la ley de hoy, para L2/L3 (sin tocar el diagnóstico ni el control nulo).
  var notas = NOTAS.slice(), nulo = NULO, Rl = R;
  R = R_HOY;
  filas.forEach(function (r) {
    r.h = r.capa === 'niebla' ? [5, 2, 1].map(function (k) { return niebla(r.c, r.est, r.D, r.D / k); })
                              : [5, 2, 1].map(function (p) { return velo(r.v, r.fx, r.v.M * p, r.v.M); });
  });
  R = Rl; NOTAS = notas; NULO = nulo;
  function raz(a, b) { return b > 0 ? (a / b).toFixed(3) : '—'; }
  out('capa | objeto | D/M | G a pupila 5 → 2 → 1 mm | D/2÷D/5 | D/1÷D/5 | D/5÷hoy | D/2÷hoy');
  filas.forEach(function (r) {
    out([r.capa, r.objeto, r.eq, r.g.map(f2).join(' → '), raz(r.g[1], r.g[0]), raz(r.g[2], r.g[0]),
         raz(r.g[0], r.h[0]), raz(r.g[1], r.h[1])].join(' | '));
  });
  /* Veredicto de ADR 0064 sobre las cifras sin redondear. Filas juzgadas: niebla y velo
     (enmienda de #799) con G_hoy(D/5) ≥ 2 DN (L0, L2); L1 y L3 además con G_hoy(D/2) ≥ 2 DN. */
  out('');
  var todo = true;
  filas.forEach(function (r) {
    if (!(r.h[0] >= 2)) return;
    var g = r.g, c2 = r.h[1] >= 2, l = [];
    l.push(['L0', g[0] >= 2]);
    l.push(['L1', g[1] < g[0] && g[2] <= g[1] && (!c2 || (g[1] / g[0] >= 0.05 && g[1] / g[0] <= 0.40))]);
    l.push(['L2', g[0] >= 0.50 * r.h[0]]);
    if (c2) l.push(['L3', g[1] >= 0.18 * r.h[1]]);
    l.push(['signo', g.every(function (v, k) { return r.h[k] > 0 ? v < r.h[k] : v === 0; })]);
    l.forEach(function (x) { todo = todo && x[1]; });
    out('veredicto | ' + r.capa + ' | ' + r.objeto + ' | ' + r.eq + ' | ' + l.map(function (x) { return x[0] + ' ' + (x[1] ? 'sí' : 'NO'); }).join(' | '));
  });
  out('veredicto: ' + (todo ? 'cumple L0-L3 y el signo' : 'NO cumple'));
  out('');
  out('control nulo: max |ΔDN| entre dos pintadas de la escena sin capa = ' + NULO);
  out('');
  out('diagnóstico de la niebla (F/Fcielo y Cmin en la zona de juicio; banda = filas del fixture entero con G > mlim + colaGlowMag):');
  NOTAS.forEach(out);
  var i = process.argv.indexOf('--salida');
  if (i > 0) fs.writeFileSync(process.argv[i + 1], lineas.join('\n') + '\n');
  return filas;
}

if (require.main === module) {
  var iD = process.argv.indexOf('--desde');
  if (iD > 0) bajarVelo(process.argv[iD + 1], process.argv[iD + 2]);
  correr();
}
module.exports = { correr: correr };
