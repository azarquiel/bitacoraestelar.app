#!/usr/bin/env node
'use strict';
/* Arnés de la auditoría del pintado de estrellas (épica #543, nota
   simulador_ocular/docs/notas/20261112_auditoria_pintado_estrellas.md).

   Mide UNA estrella pasando por el render de producción (ADR 0008, #544): la
   misma cadena que vistaGaia sin red ni capas difusas —capaEstrellas (planEstrellas
   + rasterizarEstrella + rasterizarCruz, #664 y #882) y pintarFot con adaptacionLocal— sobre el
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
   node scripts/harness_auditoria_estrellas.js dil   → barrido fino del reparto del aumento (70 mm, g 10)
   node scripts/harness_auditoria_estrellas.js recorte  → ΣF perdido en 255 (#546)
   node scripts/harness_auditoria_estrellas.js posicion → g 10 a r = 0; 0,5; 0,9 del campo (#546)
   node scripts/harness_auditoria_estrellas.js pupila   → mlim con d > P_eye frente a d = P_eye (#549)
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
                conGlow: true, carbono: false, carbonoMag: null, arana: !!op.arana, pupilaOjo: P, aumentos: M };
  var dec = DEC0 + (op.r || 0) * arcmin / 120;   // fracción del radio del campo, hacia el norte
  // dx, dy: desplazamiento en px de lienzo (+x este→derecha, +y abajo), para la fase subpíxel (#664).
  var escv = SIZE / (arcmin / 60);
  dec -= (op.dy || 0) / escv;
  var ra = RA0 - (op.dx || 0) / (escv * Math.cos(DEC0 * Math.PI / 180));
  var fila = [ra, dec, op.g, (op.bprp != null) ? op.bprp : null];
  var plan = R.planEstrellas([fila], opEst, SIZE)[0];
  if (!plan) throw new Error('la estrella (g ' + op.g + ') no entra en el plan de producción: fuera del campo o bajo el glow');
  var cf = R.ctxFotometrico(cielo), rango = cf.rango, Fref = cf.Fref;

  // Marco LINEAL: la capa de estrellas que recibe pintarFot.
  // recorte: false (referencia, #546) quita el tope de 255 del lienzo; se
  // restaura aunque lance.
  // op.lienzo (interruptores de lib_lienzo_software) y op.rasterArea: aislar
  // las causas de la fase subpíxel (#664); solo para la capa, no para la pantalla.
  var antes = Object.assign({}, L.opciones), rasterAntes = R.config.rasterArea, capa;
  Object.assign(L.opciones, op.lienzo || {}, { recorte: op.recorte !== false });
  if (op.rasterArea != null) R.config.rasterArea = op.rasterArea;
  R.config.topeCapa = op.recorte !== false ? 255 : Infinity;   // el rasterizado por área (#664) lleva su propio tope
  try { capa = R.capaEstrellas([fila], opEst, SIZE); }
  finally { Object.assign(L.opciones, antes); R.config.rasterArea = rasterAntes; R.config.topeCapa = 255; }
  // La cruz viaja aparte (capa.cruz, #882): en el marco lineal se suma a los discos; pintarFot recibe la capa tal cual.
  var capaFot = capa, cruz = capa.cruz;
  if (cruz) capa = Float64Array.from(capa, function (v, k) { return cruz[k] > 0 ? R.valorDeFlujo(R.flujoDeValor(v, 1, rango) + cruz[k], 1, rango) : v; });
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
    plan: { Rtot: plan.Rtot, alfa: plan.alfa, aAur: plan.aAur, Ra: plan.Ra, col: plan.col, aGlow: plan.aGlow, r: plan.r },
    lineal: { picoV: picoV, sumaV: sumaV, sumaF: sumaF / Fref, fwhmPx: lin.fwhm, fwhmAp: lin.fwhm * minPx, n: muestrasF.length },
    pantalla: null
  };
  if (op.conCapa) { res.capa = capa; res.Fref = Fref; res.rango = rango; }   // 6 MB, solo si se pide
  if (op.pantalla === false) return res;   // el desenfoque de adaptacionLocal es el 90 % del coste

  // Marco PANTALLA: DN tras pintarFot, con adaptacionLocal (sin capa difusa).
  // op.ventana (#810): solo los N px centrales, con el desenfoque del lienzo entero. Da la misma Σ
  // y cuesta nueve veces menos con 240; la estrella tiene que estar en el centro del campo.
  if (op.ventana) {
    var N = op.ventana, o = (SIZE - N) / 2;
    var recortar = function (a) {
      var trozo = new a.constructor(N * N * 3);
      for (var j = 0; j < N; j++) trozo.set(a.subarray(((j + o) * SIZE + o) * 3, ((j + o) * SIZE + o + N) * 3), j * N * 3);
      return trozo;
    };
    capaFot = recortar(capaFot); if (cruz) capaFot.cruz = recortar(cruz);
    L.opciones.blur = SIZE / N; SIZE = N; x0 -= o; y0 -= o;
  }
  var lienzo = L.crearLienzo(SIZE, SIZE), ctx = lienzo.getContext('2d');
  if (op.salida8 === false) Object.assign(L.opciones, { recorte: false, redondeo: false });   // sin los 8 bits de pintarFot
  var px;
  // op.cruz (#882): un mapa como el de mapaFlujo que entra como luz extensa, la que pierde brillo con la pupila de salida, con
  // op.color (la luz de cada canal, de 0 a 1) teñida. Su luz se suma a la que ya pinta la estrella, sobre el cielo pintado, y la
  // capa lleva el nivel que da esa suma. Casos malos: op.puntual, la suma a la estrella y no pierde brillo; op.nivel suma los dos
  // niveles en vez de las dos luces; op.difusa la mete como luz difusa gris, debajo de la estrella.
  // op.base: luz difusa uniforme debajo de todo, en mag/arcsec², marcada para que entre sin umbral ni realce.
  var E = cf.FcieloEstrella, C = cf.FcieloPintado, difuso = new Float32Array(SIZE * SIZE);
  function conCruz(v, F) {
    if (op.puntual) return R.valorDeFlujo(R.flujoDeValor(v, 1, rango) + F, 1, rango);
    var luz = R.flujoDeValor(R.ctxFotometrico(Object.assign({}, cielo, { sqm: -2.5 * Math.log10(cf.Fcielo + F * Fref) })).nivelFondo - cf.nivelFondo, C, rango);
    var n = R.valorDeFlujo(R.flujoDeValor(v, 1, rango) * Fref, E, rango);
    n = op.nivel ? n + R.valorDeFlujo(luz, C, rango) : R.valorDeFlujo(R.flujoDeValor(n, C, rango) + luz, C, rango);
    return R.valorDeFlujo(R.flujoDeValor(n, E, rango) / Fref, 1, rango);
  }
  if (op.base != null) difuso.fill(Math.pow(10, 0.4 * (21 - op.base)) * Fref);
  if (op.base != null || (op.cruz && op.difusa)) cielo.difusoMask = new Float32Array(SIZE * SIZE).fill(op.base != null ? 1 : -1);
  if (op.cruz && !op.difusa) capaFot = Float64Array.from(capaFot);
  if (op.cruz) {
    Object.keys(op.cruz).forEach(function (k) {
      var c = k.split(','), x = Math.round(x0) + +c[0], y = Math.round(y0) + +c[1], q = y * SIZE + x;
      if (!(x >= 0 && y >= 0 && x < SIZE && y < SIZE)) return;
      if (op.difusa) { difuso[q] += op.cruz[k] * Fref; cielo.difusoMask[q] = 1; }
      else for (var ch = 0; ch < 3; ch++) capaFot[q * 3 + ch] = conCruz(capaFot[q * 3 + ch], op.cruz[k] * (op.color ? op.color[ch] : 1));
    });
  }
  try { R.pintarFot(difuso, ctx, cielo, capaFot, 0); px = ctx.getImageData(0, 0, SIZE, SIZE).data; }
  finally { Object.assign(L.opciones, antes, { blur: 1 }); }
  function dn(x, y) { var k = (y * SIZE + x) * 4; return (px[k] + px[k + 1] + px[k + 2]) / 3; }
  var esquinas = [dn(1, 1), dn(SIZE - 2, 1), dn(1, SIZE - 2), dn(SIZE - 2, SIZE - 2)].sort(function (a, b) { return a - b; });
  var fondo = (esquinas[1] + esquinas[2]) / 2;
  // Σ sobre todo el lienzo: con fondo uniforme, lejos de la estrella e = 0 exacto, así que
  // no hace falta saber hasta dónde llega adaptacionLocal. El perfil, dentro del sprite.
  var sumaDN = 0, nDN = 0, muestrasDN = [], rp = plan.r + 2;
  for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
    var e = dn(x, y) - fondo;
    sumaDN += e; if (e) nDN++;
    var r = Math.hypot(x + 0.5 - x0, y + 0.5 - y0);
    if (r <= rp) muestrasDN.push([r, e]);
  }
  var pan = fwhmRadial(muestrasDN);
  res.pantalla = { fondo: fondo, pico: pan.pico, suma: sumaDN, n: nDN, fwhmPx: pan.fwhm, fwhmAp: pan.fwhm * minPx };
  // dn(x, y): el nivel de cada píxel; canal(x, y, ch), el de un canal (#882).
  if (op.conCapa) { res.pantalla.dn = dn; res.pantalla.canal = function (x, y, ch) { return px[(y * SIZE + x) * 4 + ch]; }; }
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
  console.log('D = 70 mm, f = 700 mm, g = 10: barrido fino del reparto del aumento (imagenEstrella, #551)\n');
  console.log(fila(['f_e', 'M', 'Rtot (px)', 'alfa', 'ΣV (lineal)', 'ΣF/Fref (lineal)']));
  console.log(fila(Array(6).fill('---')));
  for (var fe = 3.0; fe >= 1.2 - 1e-9; fe -= 0.1) {
    var r = medir({ D: 70, f: 700, fe: fe, g: 10 });
    console.log(fila([t(fe), t(r.M, 0), t(r.plan.Rtot), t(r.plan.alfa, 3), t(r.lineal.sumaV, 0), t(r.lineal.sumaF, 0)]));
  }
}

/* #546, criterio 1. La referencia es el mismo render sin el tope de 255
   (lib_lienzo_software opciones.recorte = false): lo que falte respecto a ella
   es lo que se come el recorte. Pérdida = 1 − ΣF / ΣF_ref; negativa, sobra flujo. Pantalla: Σ(DN − fondo) tras
   pintarFot, para ver si la pérdida llega a lo que se dibuja. */
function recorte() {
  var gs = lista(argumento('g'), [0, 2, 4, 6]), fes = lista(argumento('fe'), OCULARES);
  console.log('Estrella aislada en el centro, blanca (BP−RP nulo), sin araña; equipo de referencia.\n');
  console.log('Marco LINEAL (capa de estrellas)\n');
  console.log(fila(['g', 'f_e', 'M', 'pico v ref', 'pico v', 'ΣF_ref/Fref', 'pérdida']));
  console.log(fila(Array(7).fill('---')));
  var pan = [];
  gs.forEach(function (g) { fes.forEach(function (fe) {
    var ref = medir({ fe: fe, g: g, recorte: false }), con = medir({ fe: fe, g: g });
    console.log(fila([g, fe, t(con.M, 1), t(ref.lineal.picoV, 0), t(con.lineal.picoV, 0),
      t(ref.lineal.sumaF, 0), t(100 * (1 - con.lineal.sumaF / ref.lineal.sumaF), 1) + ' %']));
    pan.push([g, fe, ref.pantalla, con.pantalla]);
  }); });
  console.log('\nMarco PANTALLA (DN tras pintarFot, con adaptacionLocal)\n');
  console.log(fila(['g', 'f_e', 'pico ref', 'pico', 'Σ ref', 'Σ']));
  console.log(fila(Array(6).fill('---')));
  pan.forEach(function (p) {
    console.log(fila([p[0], p[1], t(p[2].pico, 0), t(p[3].pico, 0), t(p[2].suma, 0), t(p[3].suma, 0)]));
  });
}

/* #546, criterio 2. La misma g a tres radios del campo, hacia el norte. */
// Fase subpíxel (#664): desplazamientos en x, en y y en diagonal.
var FASES = [0.25, 0.5, 0.75];
var DESPLAZAMIENTOS = [].concat(
  FASES.map(function (d) { return [d, 0]; }), FASES.map(function (d) { return [0, d]; }), FASES.map(function (d) { return [d, d]; }));
// L551-2 (#807, ADR 0043): rejilla uniforme 4×4 de fases dentro del píxel.
var REJILLA4 = [];
[0, 0.25, 0.5, 0.75].forEach(function (dy) { [0, 0.25, 0.5, 0.75].forEach(function (dx) { REJILLA4.push([dx, dy]); }); });
// FWHM lineal (px) de op en cada fase [dx, dy]; arcmin no depende de la fase.
function fwhmFases(op, fases) {
  return fases.map(function (d) { return medir(Object.assign({}, op, { dx: d[0], dy: d[1], pantalla: false })).lineal.fwhmPx; });
}
// Máximo |Δ| de ΣF lineal y de Σ de pantalla frente a δ = 0 (porcentaje con signo).
function fase(op) {
  var base = medir(op), F = 0, P = 0, peor = '';
  DESPLAZAMIENTOS.forEach(function (d) {
    var m = medir(Object.assign({}, op, { dx: d[0], dy: d[1] }));
    var a = 100 * (m.lineal.sumaF / base.lineal.sumaF - 1);
    if (Math.abs(a) > Math.abs(F)) F = a;
    if (op.pantalla === false) return;
    var b = 100 * (m.pantalla.suma / base.pantalla.suma - 1);
    if (Math.abs(b) > Math.abs(P)) { P = b; peor = d.join(', '); }
  });
  return { base: base, F: F, P: P, peor: peor };
}
/* Lo que se vería la fase, en magnitudes (#810): la Σ de pantalla de la fase más clara entre la de la
   más apagada, dividida por lo que cambia esa Σ con la magnitud (diferencia central de ±0,15 mag,
   media de ocho fases). dn es la misma diferencia en DN; topeDN, tres σ del redondeo a 8 bits de los
   n píxeles encendidos en la diferencia de dos fases: 3·√(n/6). */
var FASES8 = REJILLA4.filter(function (d, i) { return i % 2 === (i >> 2) % 2; });
function faseMag(op) {
  op = Object.assign({ ventana: 240 }, op);
  function en(d, g) { return medir(Object.assign({}, op, { dx: d[0], dy: d[1], g: g })); }
  function media(g) { return FASES8.reduce(function (s, d) { return s + en(d, g).pantalla.suma; }, 0) / FASES8.length; }
  var m = [[0, 0]].concat(DESPLAZAMIENTOS).map(function (d) { return en(d, op.g); });
  var P = m.map(function (x) { return x.pantalla.suma; }), F = m.map(function (x) { return x.lineal.sumaF; });
  function peor(l) { return l.reduce(function (a, x) { var b = 100 * (x / l[0] - 1); return Math.abs(b) > Math.abs(a) ? b : a; }, 0); }
  var max = Math.max.apply(null, P), min = Math.min.apply(null, P), n = m[0].pantalla.n;
  var pend = Math.log(media(op.g - 0.15) / media(op.g + 0.15)) / 0.3;   // por magnitud
  return { F: peor(F), P: peor(P), media: P.reduce(function (a, b) { return a + b; }) / P.length, dn: max - min, n: n,
           topeDN: 3 * Math.sqrt(n / 6), pend: pend, mag: Math.log(max / min) / pend };
}
// Regla de L810-1 (simulador_ocular/docs/adr/0061-la-capa-de-estrellas-se-rasteriza-por-area.md § Enmienda #810).
// Menos de un 1 % por 0,1 mag: la Σ no sigue a la magnitud y se juzga en DN. Sin píxeles encendidos no hay nada que juzgar: falla.
function cumpleFase(f) {
  var enMag = f.pend >= 0.1;
  return { enMag: enMag, ok: f.n > 0 && (enMag ? f.mag <= 0.1 : f.dn <= f.topeDN),
           texto: enMag ? f.mag.toFixed(3) + ' mag (≤ 0,1)' : f.dn.toFixed(1) + ' DN (≤ ' + f.topeDN.toFixed(1) + ')' };
}
// Causas del lienzo, quitadas una tras otra: la última fila es producción.
var CAUSAS = [
  ['lienzo (Chrome)', { rasterArea: false }],
  ['− 8 bits', { rasterArea: false, lienzo: { redondeo: false }, recorte: false }],
  ['− antialias 4×4', { rasterArea: false, lienzo: { redondeo: false, submuestras: 16 }, recorte: false }],
  ['− degradado en el centro', { rasterArea: false, lienzo: { redondeo: false, submuestras: 16, degradado: 'area' }, recorte: false }],
  ['− convexidad (área en flujo)', { rasterArea: true, recorte: false }]
];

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
  // r = 0; 0,5 y 0,9 caen en la misma fase de píxel (y = 360, 180, 36). La
  // fase se mueve con dx, dy en px (#664): δ = 0 es el centro sobre una
  // esquina de píxel; δ = 0,5, el centro de un píxel.
  console.log('\nFase subpíxel (#664): máximo |Δ| frente a δ = 0 en x, en y y en diagonal, δ ∈ {' + FASES.join('; ') + '} px\n');
  console.log(fila(['f_e', 'ΣF δ=0', 'máx |ΔΣF|', 'Σ pant. δ=0', 'máx |ΔΣ pant.|', 'peor (dx, dy)']));
  console.log(fila(Array(6).fill('---')));
  fes.forEach(function (fe) {
    var f = fase({ fe: fe, g: g });
    console.log(fila([fe, t(f.base.lineal.sumaF, 1), t(f.F, 2) + ' %', t(f.base.pantalla.suma, 0), t(f.P, 2) + ' %', f.peor]));
  });
  // Criterio 1: cada causa, quitándolas en este orden (no son aditivas).
  console.log('\nCausas (g ' + g + ', solo capa): máximo |ΔΣF| lineal con la fase al quitar, en orden, cada causa del lienzo\n');
  console.log(fila(['f_e'].concat(CAUSAS.map(function (c) { return c[0]; }))));
  console.log(fila(Array(1 + CAUSAS.length).fill('---')));
  fes.forEach(function (fe) {
    console.log(fila([fe].concat(CAUSAS.map(function (c) {
      return t(fase(Object.assign({ fe: fe, g: g, pantalla: false }, c[1])).F, 2) + ' %';
    }))));
  });
}

/* #549, criterio 1 en el marco del margen (ADR 0043, P1): con d > P_eye el
   recorte de la pupila baja mlim en 5·log10(d/P_eye) respecto a d = P_eye. Se
   mide mlim (lo que fija el margen mlim − g) y, aparte, ΣF lineal y Σ de
   pantalla, que no se exigen (ADR 0006: columnas de marcos distintos, sin mezclar). */
function pupila() {
  var gs = lista(argumento('g'), [6, 10, 11.5]), ds = [6.67, REF.P, 8, 9.17, 10.8], N = REF.f / REF.D;
  console.log('Equipo de referencia (P_eye ' + REF.P + ' mm, T ' + REF.T + ', sqm ' + REF.sqm + '); estrella aislada, centro, blanca, sin araña.');
  console.log('Δmlim y los cocientes, frente a d = P_eye. Esperado: −5·log10(d/P_eye) con d > P_eye, 0 con d ≤ P_eye.\n');
  console.log(fila(['g', 'd', 'f_e', 'M', 'SB0T', 'mlim', 'Δmlim', 'esperado', 'error (mag)', 'alfa',
    'ΣF/Fref (lineal)', '×ΣF', '(P_eye/d)²', 'Σ pant.', '×Σ pant.']));
  console.log(fila(Array(15).fill('---')));
  gs.forEach(function (g) {
    var ms = ds.map(function (d) { var m = medir({ fe: d * N, g: g }); m.dd = d; return m; });
    var r = ms[1];
    ms.forEach(function (m) {
      var esp = m.dd > REF.P ? -5 * Math.log10(m.dd / REF.P) : 0, dm = m.mlim - r.mlim;
      var sb = R.fondoMagLimite ? R.fondoMagLimite({ apertura: REF.D, aumentos: m.M, transmision: REF.T, sqm: REF.sqm, pupilaOjo: REF.P }) : NaN;
      console.log(fila([g, m.dd, t(m.dd * N, 1), t(m.M, 1), t(sb, 3), t(m.mlim, 3), t(dm, 3), t(esp, 3), t(dm - esp, 3), t(m.plan.alfa, 3),
        t(m.lineal.sumaF, 0), '×' + t(m.lineal.sumaF / r.lineal.sumaF, 3), t(Math.min(1, Math.pow(REF.P / m.dd, 2)), 3),
        t(m.pantalla.suma, 0), '×' + t(m.pantalla.suma / r.pantalla.suma, 3)]));
    });
  });
}

if (require.main === module) {
  var modo = process.argv[2];
  if (modo === 'tabla') tabla();
  else if (modo === 'dil') dil();
  else if (modo === 'recorte') recorte();
  else if (modo === 'posicion') posicion();
  else if (modo === 'pupila') pupila();
  else { console.error('uso: node scripts/harness_auditoria_estrellas.js tabla|dil|recorte|posicion|pupila [opciones]'); process.exit(2); }
}

/* Flujo de la capa en cada píxel (canal verde), menos el de `sin` si se da: la
   estrella con araña menos la misma sin ella deja sola la espiga (#808). Las dos,
   medidas con conCapa. El origen es el vértice de píxel más cercano a la estrella. */
function mapaFlujo(con, sin) {
  var mapa = {}, N = Math.round(Math.sqrt(con.capa.length / 3)), X = Math.round(con.x), Y = Math.round(con.y);
  for (var i = 0; i < N * N; i++) {
    var e = R.flujoDeValor(con.capa[i * 3 + 1], 1, con.rango) - (sin ? R.flujoDeValor(sin.capa[i * 3 + 1], 1, con.rango) : 0);
    if (Math.abs(e) > 1e-9) mapa[(i % N - X) + ',' + (Math.floor(i / N) - Y)] = e;
  }
  return mapa;
}
function sumaMapa(m) { return Object.keys(m).reduce(function (s, k) { return s + m[k]; }, 0); }
/* Fracción de la luz que cambia de píxel entre dos fases: 0 = misma
   forma, 1 = ningún píxel en común. Cada fase va dividida por su propio flujo,
   así que no cuenta cuánta luz hay. Sin luz no hay forma: NaN, que es un fallo. */
function forma(a, b) {
  var A = sumaMapa(a), B = sumaMapa(b), cambio = 0;
  if (!(A > 0 && B > 0)) return NaN;
  Object.keys(Object.assign({}, a, b)).forEach(function (k) { cambio += Math.abs((b[k] || 0) / B - (a[k] || 0) / A); });
  return cambio / 2;
}

/* Distancia (px) de la estrella al primer mínimo de luz de su espiga derecha: el primer píxel que
   baja y vuelve a subir después del máximo del perfil. Sin mínimo, NaN. El mapa es el de mapaFlujo
   con araña menos sin ella (#882). */
function primerMinimo(mapa) {
  var p = [], i, k;
  for (i = 0; i < REF.size / 2; i++) { p[i] = 0; for (k = -3; k < 3; k++) p[i] += mapa[i + ',' + k] || 0; }
  for (i = p.indexOf(Math.max.apply(null, p)) + 1; i < p.length - 1; i++) if (p[i] <= p[i - 1] && p[i] < p[i + 1]) return i + 0.5;
  return NaN;
}

module.exports = { primerMinimo: primerMinimo, faseMag: faseMag, cumpleFase: cumpleFase, mapaFlujo: mapaFlujo, sumaMapa: sumaMapa, forma: forma, fase: fase, fwhmFases: fwhmFases, REJILLA4: REJILLA4, DESPLAZAMIENTOS: DESPLAZAMIENTOS, CAUSAS: CAUSAS, medir: medir, fwhmRadial: fwhmRadial, REF: REF, OCULARES: OCULARES, MAGS: MAGS };
