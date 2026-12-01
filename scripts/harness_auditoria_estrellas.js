#!/usr/bin/env node
'use strict';
/* Arnés de la auditoría del pintado de estrellas (épica #543, nota
   simulador_ocular/docs/notas/20261112_auditoria_pintado_estrellas.md).

   Mide UNA estrella pasando por el render de producción (ADR 0008, #544): la
   misma cadena que vistaGaia sin red ni capas difusas —capaEstrellas (planEstrellas
   + pintarPlan + suma en flujo, #541) y pintarFot con adaptacionLocal— sobre el
   lienzo software de scripts/lib_lienzo_software.js. No copia los stops del
   sprite ni la rampa del alpha: todo lo que se pinta lo decide el módulo.

   Dos marcos (ADR 0006), en tablas separadas, sin columnas mezcladas:
     · LINEAL, antes de pintarFot: v de la capa de estrellas y su flujo
       ΣF = Σ flujoDeValor(v, Fref) / Fref.
     · PANTALLA, DN tras pintarFot (incluye adaptacionLocal): fondo, pico y
       Σ(DN − fondo).
   La FWHM de cada marco sale del radio a media altura interpolado en su perfil
   radial (no de contar píxeles), así que es continua frente a d.

   node scripts/harness_auditoria_estrellas.js tabla [--g 6,8,10,11.5,12.5] [--fe 55,40,...]
                                                     [--r 0.5] [--bprp 0.8] [--arana]
   node scripts/harness_auditoria_estrellas.js dil   → barrido de factorDilucion (70 mm, g 10)
   node scripts/harness_auditoria_estrellas.js recorte  → ΣF perdido en 255, con y sin HDR (#546)
   node scripts/harness_auditoria_estrellas.js posicion → g 10 a r = 0; 0,5; 0,9 del campo (#546)
     --r     desplazamiento de la estrella hacia el norte, en fracción del radio del campo
     --bprp  color Gaia de la estrella (sin él, la V se queda en G: magVGaia, #579)
     --arana con espigas (opticaTieneArana); por defecto sin, como la nota */

var L = require('./lib_lienzo_software.js');
L.instalar();
require('../resources/js/bitacora-gaia-color.js');
require('../resources/js/bitacora-gaia-render.js');
var R = global.window.BitacoraGaiaRender;

// Equipo de referencia de la nota.
var REF = { D: 200, f: 1200, P: 7, T: 0.8, sqm: 21, afov: 68, size: 720 };
var OCULARES = [55, 40, 32, 25, 17, 12, 9, 6, 4, 2.5];
var MAGS = [6, 8, 10, 11.5, 12.5];
var RA0 = 100, DEC0 = 20;

/* Radio a media altura del perfil radial, interpolado linealmente entre las
   dos muestras (píxeles ordenados por distancia al centro) que cruzan la mitad
   del máximo. Devuelve el DIÁMETRO (FWHM) en píxeles de lienzo. Supone un perfil
   isótropo: con espigas (--arana) mide el disco, no los brazos. */
function fwhmRadial(muestras) {
  muestras.sort(function (a, b) { return a[0] - b[0]; });
  var pico = 0, k;
  for (k = 0; k < muestras.length; k++) pico = Math.max(pico, muestras[k][1]);
  if (!(pico > 0)) return { pico: 0, fwhm: 0 };
  var mitad = pico / 2, visto = false;
  for (k = 0; k < muestras.length; k++) {
    if (muestras[k][1] >= mitad) { visto = true; continue; }
    if (!visto) continue;
    var a = muestras[k - 1], b = muestras[k];
    var r = a[0] + (b[0] - a[0]) * (a[1] - mitad) / (a[1] - b[1]);
    return { pico: pico, fwhm: 2 * r };
  }
  return { pico: pico, fwhm: NaN };
}

// Flujo lineal de un píxel de la capa: media de los tres canales decodificados.
function flujoPixel(capa, i, Fref, rango) {
  return (R.flujoDeValor(capa[i * 3], Fref, rango) + R.flujoDeValor(capa[i * 3 + 1], Fref, rango)
        + R.flujoDeValor(capa[i * 3 + 2], Fref, rango)) / 3;
}

function medir(op) {
  op = op || {};
  var D = op.D || REF.D, f = op.f || REF.f, P = op.P || REF.P, T = op.T || REF.T;
  var sqm = (op.sqm != null) ? op.sqm : REF.sqm, afov = op.afov || REF.afov, SIZE = op.size || REF.size;
  var M = f / op.fe, d = D / M, arcmin = afov * 60 / M;
  // Los mismos objetos que arma vistaGaia (cielo, limite, opEstrellas).
  var cielo = { pupilaSalida: d, pupilaOjo: P, sqm: sqm, transmision: T, aumentos: M, perceptual: true };
  var mlim = R.magLimite({ apertura: D, aumentos: M, transmision: T, sqm: sqm, pupilaOjo: P });
  var opEst = { ra: RA0, dec: DEC0, arcmin: arcmin, mlim: mlim, afov: afov, apertura: D,
                conGlow: true, carbono: false, carbonoMag: null, arana: !!op.arana };
  var dec = DEC0 + (op.r || 0) * arcmin / 120;   // fracción del radio del campo, hacia el norte
  var fila = [RA0, dec, op.g, (op.bprp != null) ? op.bprp : null];
  var plan = R.planEstrellas([fila], opEst, SIZE)[0];
  if (!plan) throw new Error('la estrella (g ' + op.g + ') no entra en el plan de producción: fuera del campo o bajo el glow');
  var cf = R.ctxFotometrico(cielo), rango = cf.rango, Fref = cf.Fref;

  // Marco LINEAL: la capa de estrellas que recibe pintarFot.
  // recorte: false (referencia, #546) quita el tope de 255 del lienzo; hdr fija
  // CFG.hdrRescate solo durante la medida. Los dos se restauran aunque lance.
  var hdrAntes = R.config.hdrRescate, recorteAntes = L.opciones.recorte, capa;
  L.opciones.recorte = op.recorte !== false;
  if (op.hdr != null) R.config.hdrRescate = !!op.hdr;
  try { capa = R.capaEstrellas([fila], opEst, SIZE); }
  finally { L.opciones.recorte = recorteAntes; R.config.hdrRescate = hdrAntes; }
  var x0 = plan.x, y0 = plan.y;   // el centro lo proyecta producción
  var sumaV = 0, sumaF = 0, muestrasF = [];
  for (var i = 0; i < SIZE * SIZE; i++) {
    var v = (capa[i * 3] + capa[i * 3 + 1] + capa[i * 3 + 2]) / 3;
    if (!(v > 0)) continue;
    var F = flujoPixel(capa, i, Fref, rango);
    sumaV += v; sumaF += F;
    muestrasF.push([Math.hypot(i % SIZE + 0.5 - x0, Math.floor(i / SIZE) + 0.5 - y0), F, v]);
  }
  var picoV = 0;
  muestrasF.forEach(function (m) { picoV = Math.max(picoV, m[2]); });
  var lin = fwhmRadial(muestrasF);
  var minPx = afov * 60 / SIZE;   // minutos de arco aparentes por píxel de lienzo
  var res = {
    fe: op.fe, g: op.g, M: M, d: d, arcmin: arcmin, mlim: mlim, SBe: cf.SBe, x: x0, y: y0,
    plan: { Rtot: plan.Rtot, alfa: plan.alfa, aAur: plan.aAur, Ra: plan.Ra, L: plan.L, aGlow: plan.aGlow, r: plan.r },
    lineal: { picoV: picoV, sumaV: sumaV, sumaF: sumaF / Fref, fwhmPx: lin.fwhm, fwhmAp: lin.fwhm * minPx, n: muestrasF.length },
    pantalla: null
  };
  if (op.conCapa) { res.capa = capa; res.Fref = Fref; res.rango = rango; }   // para zonasHdr; 6 MB, solo si se pide
  if (op.pantalla === false) return res;   // el desenfoque de adaptacionLocal es el 90 % del coste

  // Marco PANTALLA: DN tras pintarFot, con adaptacionLocal (sin capa difusa).
  var lienzo = L.crearLienzo(SIZE, SIZE), ctx = lienzo.getContext('2d');
  R.pintarFot(new Float32Array(SIZE * SIZE), ctx, cielo, capa, 0);
  var px = ctx.getImageData(0, 0, SIZE, SIZE).data;
  function dn(x, y) { var k = (y * SIZE + x) * 4; return (px[k] + px[k + 1] + px[k + 2]) / 3; }
  var esquinas = [dn(1, 1), dn(SIZE - 2, 1), dn(1, SIZE - 2), dn(SIZE - 2, SIZE - 2)].sort(function (a, b) { return a - b; });
  var fondo = (esquinas[1] + esquinas[2]) / 2;
  // Σ sobre todo el lienzo: con fondo uniforme, lejos de la estrella e = 0 exacto, así que
  // no hace falta saber hasta dónde llega adaptacionLocal. El perfil, dentro del sprite.
  var sumaDN = 0, muestrasDN = [], rp = plan.r + 2;
  for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
    var e = dn(x, y) - fondo;
    sumaDN += e;
    var r = Math.hypot(x + 0.5 - x0, y + 0.5 - y0);
    if (r <= rp) muestrasDN.push([r, e]);
  }
  var pan = fwhmRadial(muestrasDN);
  res.pantalla = { fondo: fondo, pico: pan.pico, suma: sumaDN, fwhmPx: pan.fwhm, fwhmAp: pan.fwhm * minPx };
  return res;
}

function argumento(nombre) {
  var i = process.argv.indexOf('--' + nombre);
  return i > 0 ? process.argv[i + 1] : null;
}
function lista(s, defecto) { return s ? s.split(',').map(Number) : defecto; }
function t(x, n) { return (typeof x === 'number' && isFinite(x)) ? x.toFixed(n == null ? 2 : n) : '—'; }
function fila(cols) { return '| ' + cols.join(' | ') + ' |'; }

function tabla() {
  var gs = lista(argumento('g'), MAGS), fes = lista(argumento('fe'), OCULARES);
  var comun = { r: +(argumento('r') || 0), bprp: argumento('bprp') != null ? +argumento('bprp') : null,
                arana: process.argv.indexOf('--arana') > 0 };
  var filas = [];
  gs.forEach(function (g) { fes.forEach(function (fe) { filas.push(medir(Object.assign({ fe: fe, g: g }, comun))); }); });
  console.log('Equipo: D ' + REF.D + ' mm, f ' + REF.f + ' mm, P_eye ' + REF.P + ' mm, T ' + REF.T + ', sqm ' + REF.sqm
    + ', AFOV ' + REF.afov + '°, lienzo ' + REF.size + ' px; r = ' + comun.r + ', BP−RP = ' + comun.bprp + ', araña = ' + comun.arana + '\n');
  console.log('Marco LINEAL (capa de estrellas, antes de pintarFot; v es su codificación, ΣF el flujo lineal que lee pintarFot)\n');
  console.log(fila(['g', 'f_e', 'M', 'd', 'mlim', 'Rtot (px)', 'alfa', 'aAur', 'pico v', 'ΣV', 'ΣF/Fref', 'FWHM (px)', 'FWHM aparente']));
  console.log(fila(Array(13).fill('---')));
  filas.forEach(function (r) {
    var p = r.plan || {};
    console.log(fila([r.g, r.fe, t(r.M, 1), t(r.d), t(r.mlim), t(p.Rtot), t(p.alfa, 3), t(p.aAur, 4),
      t(r.lineal.picoV, 1), t(r.lineal.sumaV, 0), t(r.lineal.sumaF, 0), t(r.lineal.fwhmPx), t(r.lineal.fwhmAp, 1) + '′']));
  });
  console.log('\nMarco PANTALLA (DN tras pintarFot, con adaptacionLocal)\n');
  console.log(fila(['g', 'f_e', 'SBe', 'fondo (DN)', 'pico − fondo (DN)', 'Σ(DN − fondo)', 'FWHM (px)', 'FWHM aparente']));
  console.log(fila(Array(8).fill('---')));
  filas.forEach(function (r) {
    console.log(fila([r.g, r.fe, t(r.SBe), t(r.pantalla.fondo, 0), t(r.pantalla.pico, 1), t(r.pantalla.suma, 0),
      t(r.pantalla.fwhmPx), t(r.pantalla.fwhmAp, 1) + '′']));
  });
}

function dil() {
  console.log('D = 70 mm, f = 700 mm, g = 10: barrido fino alrededor del umbral de factorDilucion\n');
  console.log(fila(['f_e', 'M', 'Rtot (px)', 'alfa', 'ΣV (lineal)', 'ΣF/Fref (lineal)']));
  console.log(fila(Array(6).fill('---')));
  for (var fe = 3.0; fe >= 1.2 - 1e-9; fe -= 0.1) {
    var r = medir({ D: 70, f: 700, fe: fe, g: 10 });
    console.log(fila([t(fe), t(r.M, 0), t(r.plan.Rtot), t(r.plan.alfa, 3), t(r.lineal.sumaV, 0), t(r.lineal.sumaF, 0)]));
  }
}

/* De dónde sale la diferencia de ΣF entre dos capas de la misma estrella (la
   referencia y el HDR, medidas con conCapa): por banda de v de la referencia
   —alas (< 230), banda de mezcla del HDR (230-252), justo bajo el tope (252-255)
   y lo que pasa de 255—, cuántos píxeles, cuánto cambia v (media, mín, máx) y qué
   fracción de ΣF_ref aporta (dF). Las bandas suman la diferencia total. */
var ZONAS = [['< 230', 230], ['230-252', 252], ['252-255', 255.5], ['> 255', Infinity]];
function zonasHdr(ref, hdr) {
  var z = ZONAS.map(function (b) { return { zona: b[0], n: 0, dv: 0, dF: 0, min: Infinity, max: -Infinity }; }), total = 0;
  for (var i = 0; i < ref.capa.length / 3; i++) {
    var v = (ref.capa[i * 3] + ref.capa[i * 3 + 1] + ref.capa[i * 3 + 2]) / 3;
    var vH = (hdr.capa[i * 3] + hdr.capa[i * 3 + 1] + hdr.capa[i * 3 + 2]) / 3;
    if (!(v > 0) && !(vH > 0)) continue;
    var F = flujoPixel(ref.capa, i, ref.Fref, ref.rango);
    total += F;
    for (var k = 0; v >= ZONAS[k][1]; k++) {}
    z[k].n++; z[k].dv += vH - v; z[k].min = Math.min(z[k].min, vH - v); z[k].max = Math.max(z[k].max, vH - v); z[k].dF += flujoPixel(hdr.capa, i, ref.Fref, ref.rango) - F;
  }
  return z.filter(function (b) { return b.n > 0; })
    .map(function (b) { return { zona: b.zona, n: b.n, dv: b.dv / b.n, min: b.min, max: b.max, dF: b.dF / total }; });
}

/* #546, criterio 1. La referencia es el mismo render sin el tope de 255
   (lib_lienzo_software opciones.recorte = false): lo que falte respecto a ella
   es lo que se come el recorte. «HDR» es CFG.hdrRescate encendido, con tope.
   Pérdida = 1 − ΣF / ΣF_ref; negativa, sobra flujo. Pantalla: Σ(DN − fondo) tras
   pintarFot, para ver si la pérdida llega a lo que se dibuja. */
function recorte() {
  var gs = lista(argumento('g'), [0, 2, 4, 6]), fes = lista(argumento('fe'), OCULARES);
  console.log('Estrella aislada en el centro, blanca (BP−RP nulo), sin araña; equipo de referencia.\n');
  console.log('Marco LINEAL (capa de estrellas)\n');
  console.log(fila(['g', 'f_e', 'M', 'pico v ref', 'pico v', 'pico v HDR', 'ΣF_ref/Fref', 'pérdida', 'pérdida HDR', 'pérdida HDR sin tope']));
  console.log(fila(Array(10).fill('---')));
  var pan = [], zon = [];
  gs.forEach(function (g) { fes.forEach(function (fe) {
    var ref = medir({ fe: fe, g: g, recorte: false, conCapa: true }), con = medir({ fe: fe, g: g }), hdr = medir({ fe: fe, g: g, hdr: true });
    // HDR sobre el lienzo sin tope: si pierde lo mismo que con tope, el error es de la pasada 1/16, no del recorte.
    var hdrLibre = medir({ fe: fe, g: g, hdr: true, recorte: false, pantalla: false, conCapa: true });
    function perd(m) { return t(100 * (1 - m.lineal.sumaF / ref.lineal.sumaF), 1) + ' %'; }
    console.log(fila([g, fe, t(con.M, 1), t(ref.lineal.picoV, 0), t(con.lineal.picoV, 0), t(hdr.lineal.picoV, 0),
      t(ref.lineal.sumaF, 0), perd(con), perd(hdr), perd(hdrLibre)]));
    pan.push([g, fe, ref.pantalla, con.pantalla, hdr.pantalla]);
    zonasHdr(ref, hdrLibre).forEach(function (z) { zon.push([g, fe, z]); });
  }); });
  console.log('\nMarco PANTALLA (DN tras pintarFot, con adaptacionLocal)\n');
  console.log(fila(['g', 'f_e', 'pico ref', 'pico', 'pico HDR', 'Σ ref', 'Σ', 'Σ HDR']));
  console.log(fila(Array(8).fill('---')));
  pan.forEach(function (p) {
    console.log(fila([p[0], p[1], t(p[2].pico, 0), t(p[3].pico, 0), t(p[4].pico, 0), t(p[2].suma, 0), t(p[3].suma, 0), t(p[4].suma, 0)]));
  });
  console.log('\nDe dónde sale lo que cambia el HDR: HDR sin tope frente a la referencia, por banda de v de la referencia (lineal)\n');
  console.log(fila(['g', 'f_e', 'zona (v ref)', 'píxeles', 'Δv medio', 'Δv mín / máx', 'ΔF / ΣF_ref']));
  console.log(fila(Array(7).fill('---')));
  zon.forEach(function (r) { console.log(fila([r[0], r[1], r[2].zona, r[2].n, t(r[2].dv, 2), t(r[2].min, 1) + ' / ' + t(r[2].max, 1), t(100 * r[2].dF, 1) + ' %'])); });
}

/* #546, criterio 2. La misma g a tres radios del campo, hacia el norte. */
function posicion() {
  var g = +(argumento('g') || 10), fes = lista(argumento('fe'), OCULARES), rs = [0, 0.5, 0.9];
  function d(a, b) { return t(100 * (a / b - 1), 2) + ' %'; }
  console.log('g = ' + g + ', blanca, sin araña; equipo de referencia. Diferencias respecto a r = 0.\n');
  console.log(fila(['f_e', 'M', 'ΣF/Fref r=0', 'ΔΣF r=0,5', 'ΔΣF r=0,9', 'Σ pant. r=0', 'ΔΣ pant. r=0,5', 'ΔΣ pant. r=0,9', 'píxeles r=0 / 0,5 / 0,9']));
  console.log(fila(Array(9).fill('---')));
  fes.forEach(function (fe) {
    var m = rs.map(function (r) { return medir({ fe: fe, g: g, r: r }); });
    console.log(fila([fe, t(m[0].M, 1), t(m[0].lineal.sumaF, 1), d(m[1].lineal.sumaF, m[0].lineal.sumaF), d(m[2].lineal.sumaF, m[0].lineal.sumaF),
      t(m[0].pantalla.suma, 0), d(m[1].pantalla.suma, m[0].pantalla.suma), d(m[2].pantalla.suma, m[0].pantalla.suma),
      m.map(function (x) { return x.lineal.n; }).join(' / ')]));
  });
  // r = 0; 0,5 y 0,9 caen en la misma fase de píxel (y = 360, 180, 36): aquí se
  // separa la fase (δ px hacia el norte) del radio (la misma δ a r = 0,9).
  var px = REF.size / 2, ds = [0.25, 0.5, 0.75];
  console.log('\nFase subpíxel: la estrella δ px al norte de r = 0 y de r = 0,9. ΔΣF lineal y ΔΣ de pantalla respecto a r = 0, δ = 0\n');
  console.log(fila(['f_e'].concat(ds.map(function (d) { return 'ΔΣF δ ' + d + ' r=0'; }), ds.map(function (d) { return 'ΔΣF δ ' + d + ' r=0,9'; }),
    ds.map(function (d) { return 'ΔΣ pant. δ ' + d + ' r=0'; }))));
  console.log(fila(Array(1 + 3 * ds.length).fill('---')));
  fes.forEach(function (fe) {
    var base = medir({ fe: fe, g: g });
    var cerca = ds.map(function (x) { return medir({ fe: fe, g: g, r: x / px }); });
    var lejos = ds.map(function (x) { return medir({ fe: fe, g: g, r: 0.9 + x / px, pantalla: false }); });
    console.log(fila([fe].concat(
      cerca.map(function (m) { return d(m.lineal.sumaF, base.lineal.sumaF); }),
      lejos.map(function (m) { return d(m.lineal.sumaF, base.lineal.sumaF); }),
      cerca.map(function (m) { return d(m.pantalla.suma, base.pantalla.suma); }))));
  });
}

if (require.main === module) {
  var modo = process.argv[2];
  if (modo === 'tabla') tabla();
  else if (modo === 'dil') dil();
  else if (modo === 'recorte') recorte();
  else if (modo === 'posicion') posicion();
  else { console.error('uso: node scripts/harness_auditoria_estrellas.js tabla|dil|recorte|posicion [opciones]'); process.exit(2); }
}

module.exports = { medir: medir, fwhmRadial: fwhmRadial, zonasHdr: zonasHdr, REF: REF, OCULARES: OCULARES, MAGS: MAGS };
