#!/usr/bin/env node
/* Spike #779 — arnés A/B del halo de los globulares. Prerregistro y regla:
   simulador_ocular/docs/adr/0055-arnes-ab-del-halo-de-globulares.md.

   No toca producción: llama a pintarCumulo, ctxFotometrico, visibilidadDifusa,
   capaEstrellas y pintarFot tal cual (ADR 0008). Barre 5 cúmulos × D 100/200/400 mm
   × M = D/5, D/2, D/1 con la casilla encendida y apagada, y escribe las medidas
   1-4 del ADR. Con --ciego escribe además los pares A/B del test ciego (medida 5).
   Determinista: sintéticas de realización 0, sin fecha, orden A/B por semilla fija.

   node scripts/harness_halo_ab_779.js [--celdas M13:200] [--ciego DIR] [--corte-rp 0.5] [--salida FICH] [--size 400]

 --corte-rp f (ADR 0057, #780): el corte del ciego va a f·r_p de la propia celda, no a 0,4·D_cat, y
 el par se descarta también si el anillo [corte, r_p] del glow solo no llega a 1 DN de media sobre
 el fondo. Tras el veredicto de 0055 sale el de 0057 (L1, L2, L3).

 Mide la regla ANTERIOR al #842: marca con la release las filas y no la lista, así que filtra e
 inventa como hacía la web. Hoy, con banco DR4, la web dibuja toda fila con G, no inventa y quita
 repetidas (simulador_ocular/docs/adr/0066-preregistro-los-globulares-dr4-dibujan-todas-sus-filas.md).
 No se adapta: sus salidas publicadas se rehacen con esta regla. */
'use strict';

global.window = {};
global.document = undefined;
var L = require('./lib_lienzo_software.js');
L.instalar();
require('../resources/js/bitacora-gaia-color.js');
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../simulador_ocular/resources/js/globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var fs = require('fs'), path = require('path');
var PNG = require('./lib_png.js');
var R = global.window.BitacoraGaiaRender;

function argS(n, def) { var i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : def; }
var CORTE_RP = argS('corte-rp', null), CIEGO = argS('ciego', null), SIZE = +argS('size', 400), FILTRO = argS('celdas', null);
var SQM = 21, AFOV = 52, T = 0.9, POJO = 7;
var VAL = path.join(__dirname, '../simulador_ocular/docs/validacion/');
/* D_cat: MajAx de OpenNGC (database_files/NGC.csv, master, 2026-12-14), arcmin. */
var CUMULOS = [
  { nom: 'M13', id: 'NGC 6205', dcat: 16.50, cono: 'dr4_684/m13_dr4.csv' },
  { nom: 'M5', id: 'NGC 5904', dcat: 15.00, cono: 'dr4_722/ngc5904_dr4.csv' },
  { nom: 'M3', id: 'NGC 5272', dcat: 16.20, cono: 'dr4_722/ngc5272_dr4.csv' },
  { nom: 'M15', id: 'NGC 7078', dcat: 11.10, cono: 'dr4_722/ngc7078_dr4.csv' },
  { nom: 'NGC 6397', id: 'NGC 6397', dcat: 15.30, cono: 'dr4_722/ngc6397_dr4.csv' }
];
var APERTURAS = [100, 200, 400], PUPILAS = [5, 2, 1];
var UMBRAL_S = 0.5, COLA_S = 0.01, ANCLAS = [0.5, 0.8, 1.0], FACTORES = [0.1, 10];
if (!R.fot.H2C) throw new Error('FOT.H2C apagado: fuera del alcance del ADR 0055');

function cumulo(id) {
  var e = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === id; })[0];
  return { id: e[0], ra: e[2], dec: e[3], rc: e[4], rh: e[5], c: e[6], muV0: e[7], Vt: e[8],
    dkpc: e[9], ebv: e[10], feh: e[11], elip: e[12], pa: null, trager: e[13] || null };
}
function cono(rel) {
  return fs.readFileSync(path.join(VAL, rel), 'utf8').trim().split('\n').slice(1).map(function (l) {
    var c = l.split(',');
    var f = [+c[0], +c[1], +c[2], c[3] === '' ? null : +c[3]];
    f.p56 = c[4] === '1'; f.release = 'dr4';   // magVGaia con la G − V de DR4 (ADR 0048)
    return f;
  });
}

/* Una escena: lo mismo que arma vistaGaia con cúmulo (sin niebla ni velo). */
/* op: recorteAs (ciego), vacia (sin glow ni estrellas: fondo), sinEstrellas (glow solo). */
function escena(cum, filas, D, M, campo, op) {
  op = op || {};
  var arcmin = AFOV * 60 / M;
  var cielo = { pupilaSalida: D / M, pupilaOjo: POJO, sqm: SQM, transmision: T, aumentos: M, perceptual: true };
  var mlim = R.magLimite({ apertura: D, aumentos: M, transmision: T, sqm: SQM, pupilaOjo: POJO });
  var difuso = new Float32Array(SIZE * SIZE);
  var res = R.pintarCumulo(difuso, cum, { ra0: cum.ra, dec0: cum.dec, arcmin: arcmin, size: SIZE, cielo: cielo,
    apertura: D, estrellas: filas, mlim: mlim, campoEstadistico: campo });
  if (op.recorteAs != null) {   // test ciego: glow a 0 fuera del radio de corte, antes de pintarFot
    var asPx = arcmin * 60 / SIZE, c0 = (SIZE - 1) / 2;
    for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++)
      if (Math.hypot(x - c0, y - c0) * asPx > op.recorteAs) difuso[y * SIZE + x] = 0;
  }
  var opEst = { ra: cum.ra, dec: cum.dec, arcmin: arcmin, mlim: mlim, afov: AFOV, apertura: D,
    conGlow: true, carbono: false, carbonoMag: null, arana: false };
  if (op.vacia) difuso.fill(0);
  var capa = R.capaEstrellas(op.vacia || op.sinEstrellas ? [] : res.estrellas, opEst, SIZE);
  var ctx = L.crearLienzo(SIZE, SIZE).getContext('2d');
  R.pintarFot(difuso, ctx, cielo, capa, 0);
  var px = ctx.getImageData(0, 0, SIZE, SIZE).data;
  return { res: res, cielo: cielo, arcmin: arcmin, px: px };
}
function dn(px, i) { return (px[4 * i] + px[4 * i + 1] + px[4 * i + 2]) / 3; }
function mediana(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a[a.length >> 1]; }

/* Medida 1 y 2: radios en la tabla del render (arcsec). rpCon(f) repite r_p con f·Im
   (controles y normalización, enmiendas 1 y 2 del ADR 0055). */
function radios(res, cielo) {
  var t = res.tabla, n = t.r.length, rcola = 0, rC = 0, acum = 0, crece = null;
  var Fu = res.cHalo.Fcielo * res.cHalo.Cmin;
  function rpCon(f) {
    var rp = 0;
    for (var i = 0; i < n; i++) if (R.visibilidadDifusa(f * t.I[i], Fu, true) >= UMBRAL_S) rp = t.r[i];
    return rp;
  }
  var rp = rpCon(1);
  for (var i = 0; i < n; i++) {
    if (Math.abs(R.visibilidadDifusa(t.I[i], Fu, true) - t.sHalo[i]) > 1e-9) throw new Error('sHalo ≠ visibilidadDifusa(I): la tabla cambió de sentido');
    if (t.sHalo[i] > COLA_S) rcola = t.r[i];
    if (i > 0 && t.r[i] <= rp && t.I[i] > t.I[i - 1] * (1 + 1e-9) && crece == null) crece = t.r[i];
    if (i > 0) {   // ∫ Im 2πr dr, trapecios sobre la rejilla de la tabla
      acum += 0.5 * (t.I[i] * t.r[i] + t.I[i - 1] * t.r[i - 1]) * 2 * Math.PI * (t.r[i] - t.r[i - 1]);
      var Imed = acum / (Math.PI * t.r[i] * t.r[i]);
      var c = R.ctxFotometrico(cielo, 2 * t.r[i] / 60);   // θ en arcmin, r en arcsec
      if (R.visibilidadDifusa(Imed, c.Fcielo * c.Cmin, true) >= UMBRAL_S) rC = t.r[i];
    }
  }
  return { rp: rp, rcola: rcola, rC: rC, rpCon: rpCon, crece: crece };
}

/* Medida 3: en el disco r ≤ max(0,25·r_h, 1 px), G = glow (DN_on − DN_off, juzga la
   forma) y la razón glow/estrellas (informativa). Fondo: la escena pintada vacía. */
function nucleo(on, off, vacia, rhAs) {
  var asPx = on.arcmin * 60 / SIZE, c0 = (SIZE - 1) / 2, rPx = Math.max(0.25 * rhAs / asPx, 1);
  var g = 0, s = 0, n = 0;
  for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
    if (Math.hypot(x - c0, y - c0) > rPx) continue;
    var i = y * SIZE + x;
    g += dn(on.px, i) - dn(off.px, i); s += dn(off.px, i) - dn(vacia.px, i); n++;
  }
  return { glow: g / n, estrellas: s / n, razon: s > 0 ? g / s : Infinity };
}
/* ADR 0057: DN medio de a − b en el anillo r0 ≤ r ≤ r1 (arcsec). */
function anillo(a, b, r0, r1) {
  var asPx = a.arcmin * 60 / SIZE, c0 = (SIZE - 1) / 2, g = 0, n = 0;
  for (var y = 0; y < SIZE; y++) for (var x = 0; x < SIZE; x++) {
    var r = Math.hypot(x - c0, y - c0) * asPx;
    if (r < r0 || r > r1) continue;
    var i = y * SIZE + x; g += dn(a.px, i) - dn(b.px, i); n++;
  }
  return n ? g / n : 0;
}

/* Medida 4: flujo por anillo, casilla encendida, contra Trager→V_t. */
var ANILLOS = [0, 0.25, 0.5, 1, 2, 4, 8];
function flujoAnillos(res, cum, filas, rhAs) {
  var pob = res.poblacion, t = res.tabla, cos0 = Math.cos(cum.dec * Math.PI / 180), NA = ANILLOS.length - 1;
  var S1tot = pob.S1(-Infinity), est = new Float64Array(NA), rCono = 0;
  function pos(f) {
    return pob.radioPropio((((f[0] - cum.ra + 540) % 360) - 180) * cos0 * 3600, (f[1] - cum.dec) * 3600);
  }
  filas.forEach(function (f) { rCono = Math.max(rCono, pos(f)); });
  res.estrellas.forEach(function (f) {
    var r = pos(f);
    for (var k = 0; k < NA; k++) if (r >= ANILLOS[k] * rhAs && r < ANILLOS[k + 1] * rhAs) { est[k] += Math.pow(10, -0.4 * R.magVGaia(f)); break; }
  });
  function integral(k, g) {
    var r0 = ANILLOS[k] * rhAs, r1 = Math.min(ANILLOS[k + 1] * rhAs, pob.rtAs), N = 2000, h = (r1 - r0) / N, s = 0;
    for (var i = 0; i <= N; i++) { var r = r0 + i * h; s += (i === 0 || i === N ? 0.5 : 1) * g(r) * 2 * Math.PI * r; }
    return s * h;
  }
  function tab(arr) {
    return function (r) {
      var j = Math.min(Math.floor(r / t.paso), t.r.length - 2), u = r / t.paso - j;
      return arr(j) * (1 - u) + arr(j + 1) * u;
    };
  }
  var out = [];
  for (var k = 0; k < NA; k++) {
    if (ANILLOS[k + 1] * rhAs > rCono) { out.push(null); continue; }
    var mod = integral(k, function (r) { return pob.sigma(r) * S1tot; });
    var gPint = integral(k, tab(function (j) { return t.I[j] * t.sHalo[j]; }));
    var gFis = integral(k, tab(function (j) { return t.I[j]; }));
    out.push({ q: (est[k] + gPint) / mod, qFis: (est[k] + gFis) / mod, qEst: est[k] / mod });
  }
  return out;
}

/* Orden A/B por semilla fija (LCG de Numerical Recipes, semilla 779). */
var semilla = 779;
function azar() { semilla = (1664525 * semilla + 1013904223) >>> 0; return semilla / 4294967296; }
function guarda(ruta, px) {
  var rgb = new Uint8Array(SIZE * SIZE * 3);
  for (var i = 0; i < SIZE * SIZE; i++) for (var c = 0; c < 3; c++) rgb[3 * i + c] = px[4 * i + c];
  PNG.escribir(ruta, rgb, SIZE, SIZE);
}

function f2(x) { return x == null ? '—' : x.toFixed(2); }
var lineas = [], clave = [], juzgadas = {};
function sal(s) { lineas.push(s); console.log(s); }
sal('# Arnés A/B del halo (#779, ADR 0055 con sus enmiendas 1 y 2)');
sal('# node scripts/harness_halo_ab_779.js ' + process.argv.slice(2).join(' '));
// SHA del último commit que tocó el arnés: estable entre corridas (no el HEAD).
sal('# arnés en ' + require('child_process').execSync('git log -1 --format=%h -- ' + JSON.stringify(__filename), { cwd: __dirname }).toString().trim());
sal('# SQM ' + SQM + ', T ' + T + ', pupila ' + POJO + ' mm, AFOV ' + AFOV + '°, lienzo ' + SIZE + ' px, DR4, sintéticas realización 0, perceptual, H2C');
sal('# r_p: mayor r con sHalo ≥ 0,5 · r_cola: sHalo > 0,01 · r_C: Crumey con H2c (θ = 2r) · r_norm: r_p con Im/q̄ · radios en arcmin');
sal('# G = glow en r ≤ 0,25 r_h (DN_on − DN_off tras pintarFot) · razón = G/estrellas · q por anillo [0-0,25-0,5-1-2-4-8 r_h]: (ΣF_dib + ∫Im·sHalo)/∫Σ·S1_tot; qFís con sHalo = 1');
CUMULOS.forEach(function (cd) {
  var cum = cumulo(cd.id), filas = cono(cd.cono), rhAs = cum.rh * 60;
  APERTURAS.forEach(function (D) {
    PUPILAS.forEach(function (p) {
      var M = D / p, etq = cd.nom + ':' + D;
      if (FILTRO && FILTRO.split(',').indexOf(etq) < 0) return;
      var on = escena(cum, filas, D, M, true), off = escena(cum, filas, D, M, false);
      var vacia = escena(cum, filas, D, M, false, { vacia: true });
      var solo = escena(cum, filas, D, M, true, { sinEstrellas: true });
      var rad = radios(on.res, on.cielo), nu = nucleo(on, off, vacia, rhAs), gs = nucleo(solo, vacia, vacia, rhAs);
      var fl = flujoAnillos(on.res, cum, filas, rhAs);
      var interiores = fl.slice(0, 3).filter(Boolean), qbar = null;
      if (interiores.length) qbar = interiores.reduce(function (a, b) { return a + b.qFis; }, 0) / interiores.length;
      var rnorm = qbar ? rad.rpCon(1 / qbar) : null;
      var celda = { M: M, G: nu.glow, GS: gs.glow, dp: 2 * rad.rp / 60, dnorm: rnorm == null ? null : 2 * rnorm / 60,
        dctl: FACTORES.map(function (f) { return 2 * rad.rpCon(f) / 60; }), qbar: qbar };
      if ((cd.nom === 'M13' || cd.nom === 'M5') && D >= 200) (juzgadas[etq] = juzgadas[etq] || { dcat: cd.dcat, celdas: [] }).celdas.push(celda);
      sal([cd.nom.padEnd(9), ('D' + D).padEnd(5), ('M' + M).padEnd(5),
        'r_p ' + f2(rad.rp / 60), 'r_cola ' + f2(rad.rcola / 60), 'r_C ' + f2(rad.rC / 60), 'r_norm ' + f2(rnorm == null ? null : rnorm / 60),
        '2r_p/Dcat ' + f2(celda.dp / cd.dcat), '2r_norm/Dcat ' + f2(celda.dnorm == null ? null : celda.dnorm / cd.dcat),
        '2r_C/Dcat ' + f2(2 * rad.rC / 60 / cd.dcat), '2r_p/r_h ' + f2(celda.dp / cum.rh), '2r_p/r_c ' + f2(celda.dp / cum.rc)].join('  '));
      sal('    G ' + nu.glow.toFixed(1) + '  estrellas ' + nu.estrellas.toFixed(1) + '  razón ' + nu.razon.toFixed(3) +
          '  q̄(0-1 r_h) ' + f2(qbar) + '  ctl 2r_p/Dcat f=0,1 ' + f2(celda.dctl[0] / cd.dcat) + ' f=10 ' + f2(celda.dctl[1] / cd.dcat) +
          '  glow solo (sin estrellas) ' + gs.glow.toFixed(1) + ' sobre fondo ' + dn(vacia.px, (SIZE >> 1) * (SIZE + 1)).toFixed(1) +
          (rad.crece != null ? '  AVISO Im crece en r = ' + f2(rad.crece / 60) + '′ < r_p' : ''));
      sal('    q    ' + fl.map(function (a) { return a ? a.q.toFixed(3) : 'fuera'; }).join(' ') +
          '   qFís ' + fl.map(function (a) { return a ? a.qFis.toFixed(3) : 'fuera'; }).join(' ') +
          '   qEst ' + fl.map(function (a) { return a ? a.qEst.toFixed(3) : 'fuera'; }).join(' '));
      var ciego = (cd.nom === 'M13' || cd.nom === 'M5') && D >= 200, trampa = cd.nom === 'M3' && D === 200;
      if (CIEGO && p === 2 && (ciego || trampa)) {
        var rCorte = CORTE_RP ? +CORTE_RP * rad.rp : 0.4 * cd.dcat * 60;   // arcsec
        var corte = trampa ? on : escena(cum, filas, D, M, true, { recorteAs: rCorte });
        var aEsEntero = azar() < 0.5, base = cd.nom.replace(' ', '') + '_' + D + 'mm_' + M + 'x';
        // Par degenerado: el corte cae fuera del glow pintado. No se escribe: no hay nada que elegir.
        if (!trampa && corte.px.every(function (v, i) { return v === on.px[i]; })) {
          clave.push(base + ': DESCARTADO, A = B (el glow pintado acaba antes del corte en r = ' + (rCorte / 60).toFixed(2) + '′)');
          sal('    ciego ' + base + ': A = B byte a byte, par descartado');
          return;
        }
        if (CORTE_RP) {
          var dnAnillo = anillo(solo, vacia, rCorte, rad.rp);
          sal('    ciego ' + base + ': corte ' + (rCorte / 60).toFixed(2) + '′ = ' + CORTE_RP + '·r_p, anillo [corte, r_p] del glow solo ' + dnAnillo.toFixed(2) + ' DN');
          if (dnAnillo < 1) {
            clave.push(base + ': DESCARTADO, anillo [corte, r_p] ' + dnAnillo.toFixed(2) + ' DN < 1');
            return;
          }
        }
        guarda(path.join(CIEGO, base + '_A.png'), aEsEntero ? on.px : corte.px);
        guarda(path.join(CIEGO, base + '_B.png'), aEsEntero ? corte.px : on.px);
        clave.push(base + ': ' + (trampa ? 'TRAMPA, A = B (las dos enteras)' : 'A = ' + (aEsEntero ? 'entero' : 'cortado') +
          ', B = ' + (aEsEntero ? 'cortado' : 'entero') + ' (corte en r = ' + (rCorte / 60).toFixed(2) + '′)'));
      }
    });
  });
});

/* Veredicto (tabla de las enmiendas 1 y 2). El ciego no lo hace el arnés: sale «provisional». */
var parejas = Object.keys(juzgadas);
if (parejas.length === 4) {
  sal('\n# Veredicto (ADR 0055, enmiendas 1 y 2; ciego sin hacer)');
  var formaMal = 0;
  parejas.forEach(function (k) {
    var g = juzgadas[k].celdas.map(function (c) { return c.G; });
    var bien = g[1] < g[0] && g[2] < g[1] && g[2] <= 0.5 * g[0];
    if (!bien) formaMal++;
    sal('forma ' + k.padEnd(8) + ' G = ' + g.map(function (x) { return x.toFixed(1); }).join(' → ') + (bien ? '  bien' : '  MAL'));
  });
  // geometría: 'confirma' si ≥ 3/4 parejas tienen 2r > ancla·D_cat en ≥ 2 aumentos; 'refuta' si ≥ 3/4 tienen 2r < ancla·D_cat en los 3.
  function geo(campo, ancla, iCtl) {
    var conf = 0, ref = 0;
    parejas.forEach(function (k) {
      var j = juzgadas[k], lim = ancla * j.dcat;
      var d = j.celdas.map(function (c) { return iCtl == null ? c[campo] : c.dctl[iCtl]; });
      if (d.filter(function (x) { return x != null && x > lim; }).length >= 2) conf++;
      if (d.every(function (x) { return x != null && x < lim; })) ref++;
    });
    return { confirma: conf >= 3, refuta: ref >= 3, conf: conf, ref: ref };
  }
  var potencia = geo(null, 0.8, 0).refuta && geo(null, 0.8, 1).confirma;
  sal('control f=0,1 refuta en ' + geo(null, 0.8, 0).ref + '/4 · f=10 confirma en ' + geo(null, 0.8, 1).conf + '/4 → ' + (potencia ? 'con potencia' : 'SIN POTENCIA'));
  var porAncla = ANCLAS.map(function (a) {
    var gp = geo('dp', a), gn = geo('dnorm', a);
    var confirma = potencia && gp.confirma && gn.confirma;
    sal('ancla ' + a.toFixed(1) + '·D_cat: r_p confirma ' + gp.conf + '/4, refuta ' + gp.ref + '/4 · r_norm confirma ' + gn.conf + '/4, refuta ' + gn.ref + '/4 → ' + (confirma ? 'confirma' : 'no confirma'));
    return confirma;
  });
  ANCLAS.forEach(function (a) { sal('controles con ancla ' + a.toFixed(1) + ' (informativo): f=0,1 refuta ' + geo(null, a, 0).ref + '/4 · f=10 confirma ' + geo(null, a, 1).conf + '/4'); });
  var v = formaMal >= 3 ? 'error de forma'
    : porAncla[1] ? 'extensión confirmada (provisional)'
    : potencia ? 'refutada (amplitud/codificación) (provisional)' : 'refutada (sin potencia) (provisional)';
  if (formaMal > 0 && formaMal < 3) v += ' · forma parcial (' + formaMal + '/4 parejas mal)';
  var fragil = formaMal < 3 && (porAncla[0] !== porAncla[1] || porAncla[2] !== porAncla[1]);
  sal('forma mal en ' + formaMal + '/4 parejas → VEREDICTO: ' + v + (fragil ? ' · FRÁGIL (cambia con el ancla)' : ''));

  /* ADR 0057: L1 = forma de G (ticket), L2 = glow solo decrece y 0,05 ≤ D/1 / D/5 ≤ 0,5,
     L3 = glow solo a D/5 por encima del de 779 en la misma pareja. Pasa con ≥ 3/4 parejas. */
  var ref779 = {}, cab = null;
  fs.readFileSync(path.join(VAL, '779/resumen.txt'), 'utf8').split('\n').forEach(function (l) {
    var m = l.match(/^(M\d+)\s+D(\d+)\s+M(\d+)/);
    if (m) { cab = m[1] + ':' + m[2] + ':' + m[3]; return; }
    var g = l.match(/glow solo \(sin estrellas\) ([\d.]+)/);
    if (g && cab) { ref779[cab] = +g[1]; cab = null; }
  });
  sal('\n# Veredicto ADR 0057 (L1 forma de G, L2 glow solo, L3 D/5 sobre 779)');
  var pasan = 0;
  parejas.forEach(function (k) {
    var cs = juzgadas[k].celdas, g = cs.map(function (c) { return c.G; }), gs = cs.map(function (c) { return c.GS; });
    var l1 = g[1] < g[0] && g[2] < g[1] && g[2] <= 0.5 * g[0];
    var raz = gs[2] / gs[0], l2 = gs[1] < gs[0] && gs[2] < gs[1] && raz >= 0.05 && raz <= 0.5;
    var r779 = ref779[k + ':' + cs[0].M], l3 = r779 != null && gs[0] > r779;
    if (l1 && l2 && l3) pasan++;
    sal('0057 ' + k.padEnd(8) + ' L1 G ' + g.map(function (x) { return x.toFixed(1); }).join(' → ') + (l1 ? ' bien' : ' MAL') +
      ' · L2 solo ' + gs.map(function (x) { return x.toFixed(1); }).join(' → ') + ' (' + raz.toFixed(3) + ')' + (l2 ? ' bien' : ' MAL') +
      ' · L3 D/5 ' + gs[0].toFixed(1) + ' frente a 779 ' + (r779 == null ? '—' : r779.toFixed(1)) + (l3 ? ' bien' : ' MAL'));
  });
  sal('0057 pasan ' + pasan + '/4 parejas → VEREDICTO 0057: ' + (pasan >= 3 ? 'forma arreglada' : 'ROJO, revertir (sin segunda ley sin enmienda revisada)'));
}
var SALIDA = argS('salida', null);
if (SALIDA) fs.writeFileSync(SALIDA, lineas.join('\n') + '\n');
/* La clave NO va junto a los PNG: quien juzga abre esa carpeta y la PR la enseña (#780).
   Se escribe en .tmp/ (sin versionar) y se imprime su SHA-256; tras el juicio se copia a
   <ciego>/clave.txt y se comprueba el hash. */
if (CIEGO) {
  var txtClave = clave.join('\n') + '\n', rutaClave = path.join('.tmp', path.basename(CIEGO) === 'ciego' ? path.basename(path.dirname(CIEGO)) + '-clave.txt' : 'clave-ciego.txt');
  fs.mkdirSync('.tmp', { recursive: true }); fs.writeFileSync(rutaClave, txtClave);
  console.log('clave del ciego en ' + rutaClave + ' (SHA-256 ' + require('crypto').createHash('sha256').update(txtClave).digest('hex') + '); no la abras antes de juzgar');
}
