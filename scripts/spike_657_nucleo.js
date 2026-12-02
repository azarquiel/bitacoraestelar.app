#!/usr/bin/env node
/* #657 · ¿`num` sobra en el núcleo de M13? Cuenta HST (ACS GCS) contra ∫Σ·num de
   producción en 0-0,25 y 0,25-0,5 r_h, V 17,07-18,07 y 18,07-19,07. Aplica el
   prerregistro de ADR 0039, «`num` del núcleo contra HST», sin mover nada.

   node scripts/spike_657_nucleo.js --modelo          (solo modelo: num por celda, potencia, sensibilidad)
   node scripts/spike_657_nucleo.js ruta/hlsp_acsggct_hst_acs-wfc_ngc6205_r.rdviq.cal.adj.zpt
   (el .zpt no está en el repo: 26 MB, MAST /pub/hlsp/acsggct/ngc6205/) */
'use strict';
var fs = require('fs'), path = require('path');
var F = require('./flujo_hst.js'), X = require('./exceso_617.js');
global.window = {};
global.document = undefined;
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../simulador_ocular/resources/js/globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos;

var e = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === 'NGC 6205'; })[0];
var RA0 = e[2], DEC0 = e[3], RH_AS = e[5] * 60, COS0 = Math.cos(DEC0 * Math.PI / 180);
function plano(ra, dec) { return { x: (ra - RA0) * COS0 * 3600, y: (dec - DEC0) * 3600 }; }

// Modelo de producción (ADR 0008: leído, no reimplementado). Bordes de bin del arnés, como #617.
var pob = C.poblacion(C.fichaDeFila(e));
var mAp = pob.magnitudes, num = pob.estrellasPorBin, NB = mAp.length;
var MB = C.config.mCutGeneracion;
for (var b0 = 0; b0 + 1 < NB; b0++)
  if (mAp[b0] <= MB && mAp[b0 + 1] > MB) { MB = (mAp[b0] + mAp[b0 + 1]) / 2; break; }
if (b0 + 1 >= NB) throw new Error('mCutGeneracion fuera de la LF: sin borde de bin');
var TRAMOS = [[MB - 1, MB], [MB, MB + 1]];   // TRAMOS[0] = V 17-18: la única con puerta de completitud
if (Math.abs(TRAMOS[0][0] - 17.07) > 0.05) throw new Error('TRAMOS[0] no es V 17-18: la puerta de salida657 se rompería');
var ANILLOS = [[0, 0.25 * RH_AS, '0-0,25 r_h'], [0.25 * RH_AS, 0.5 * RH_AS, '0,25-0,5 r_h']];
function enTramo(t) { return function (k) { return mAp[k] > t[0] && mAp[k] <= t[1]; }; }
function f(x, d) { return x.toFixed(d === undefined ? 3 : d).replace('.', ','); }

/* ∫Σ·num sobre subceldas de 1″ de `dentro` (todo el anillo si es null). */
function modelo(r0, r1, t, dentro) {
  var n = 0, k, en = enTramo(t), w = 0;
  for (k = 0; k < NB; k++) if (en(k)) w += num[k];
  for (var x = -r1 + 0.5; x < r1; x += 1) for (var y = -r1 + 0.5; y < r1; y += 1) {
    var r = Math.hypot(x, y);
    if (r <= r0 || r > r1 || (dentro && !dentro({ x: x, y: y }))) continue;
    n += pob.sigma(r) * w;
  }
  return n;
}
/* num del tramo desplazado δ mag, por solape de bins de 0,25 (sensibilidad a la banda). */
function numTramo(a, b) {
  var n = 0, h = (mAp[1] - mAp[0]) / 2;
  for (var k = 0; k < NB; k++) n += num[k] * Math.max(0, Math.min(mAp[k] + h, b) - Math.max(mAp[k] - h, a)) / (2 * h);
  return n;
}

console.log('#657 · num del núcleo de M13 contra HST (prerregistro ADR 0039)');
console.log('r_h = ' + f(RH_AS, 1) + '″; tramos V ' + TRAMOS.map(function (t) { return f(t[0], 2) + '-' + f(t[1], 2); }).join(' y ') + ' (bordes de bin del arnés)');

if (process.argv[2] === '--modelo') {
  console.log('\nnum del modelo por celda (anillo entero, sin huella); potencia con num ×0,5:');
  ANILLOS.forEach(function (a) {
    TRAMOS.forEach(function (t) {
      var n = modelo(a[0], a[1], t, null), nb = 0.5 * n, s = 0.5 / Math.sqrt(nb);
      console.log('  ' + a[2].padEnd(13) + 'V ' + f(t[0], 2) + '-' + f(t[1], 2) + ': num = ' + f(n, 1).padStart(7) +
        '   con num ×0,5: R = 0,5 ± ' + f(s) + ' (' + f(0.5 / s, 1) + 'σ de 1)');
    });
  });
  console.log('\nSensibilidad a la banda: num(tramo + δ) / num(tramo)');
  TRAMOS.forEach(function (t) {
    console.log('  V ' + f(t[0], 2) + '-' + f(t[1], 2) + ': δ = −0,1 → ' + f(numTramo(t[0] - 0.1, t[1] - 0.1) / numTramo(t[0], t[1])) +
      ';  δ = +0,1 → ' + f(numTramo(t[0] + 0.1, t[1] + 0.1) / numTramo(t[0], t[1])));
  });
  // Cota del campo: filas del fixture con G 17-18,5 en 700-863″ (aún hay miembros: cota por arriba).
  var nExt = 0;
  fs.readFileSync(path.join(__dirname, '../simulador_ocular/docs/validacion/m13_gaia_dr3.csv'), 'utf8').trim().split('\n').slice(1).forEach(function (l) {
    var c = l.split(','), p = plano(+c[0], +c[1]), r = Math.hypot(p.x, p.y);
    if (r > 700 && r <= 863 && +c[2] >= 17 && +c[2] <= 18.5) nExt++;
  });
  var dens = nExt / (Math.PI * (863 * 863 - 700 * 700));
  console.log('\nCota del campo (fixture, G 17-18,5, 700-863″, con miembros): ' + nExt + ' filas = ' + f(dens * 3600 * 3600, 0) +
    ' por grado²; en 0-0,5 r_h: ' + f(dens * Math.PI * Math.pow(0.5 * RH_AS, 2), 2) + ' estrellas');
  process.exit(0);
}

// HST (como #617).
var lineas = fs.readFileSync(process.argv[2], 'utf8').split('\n');
var cab = lineas[0].trim().split(/\s+/);
var iV = cab.indexOf('Vvega'), iI = cab.indexOf('Ivega'), iVg = cab.indexOf('Vground'), iRA = cab.indexOf('RA'), iDE = cab.indexOf('Dec');
var iPx = cab.indexOf('x'), iPy = cab.indexOf('y');
if ([iV, iI, iVg, iRA, iDE, iPx, iPy].some(function (i) { return i < 0; })) throw new Error('cabecera inesperada: ' + cab.join(' '));
var hst = [];
lineas.slice(1).forEach(function (l) {
  var c = l.trim().split(/\s+/);
  if (c.length < cab.length) return;
  var p = plano(+c[iRA], +c[iDE]);
  p.v = +c[iV]; p.i = +c[iI]; p.vg = +c[iVg]; p.px = +c[iPx]; p.py = +c[iPy];
  hst.push(p);
});

// Gaia: fixture con sidecar (ruwe nulo = 2p), como #617/#619.
var VAL = path.join(__dirname, '../simulador_ocular/docs/validacion');
var esMezcla = require('./mezcla_gaia.js').leer(path.join(VAL, 'm13_gaia_dr3_mezcla.csv'));
var ruwe = new Map();
fs.readFileSync(path.join(VAL, 'm13_gaia_dr3_mezcla.csv'), 'utf8').trim().split('\n').slice(1).forEach(function (l) {
  var c = l.split(',');
  ruwe.set(c[0] + ',' + c[1], c[2] === '' ? null : +c[2]);
});
var gaia = fs.readFileSync(path.join(VAL, 'm13_gaia_dr3.csv'), 'utf8').trim().split('\n').slice(1).map(function (l) {
  var c = l.split(','), p = plano(+c[0], +c[1]);
  p.g = +c[2]; p.color = c[3] !== ''; p.mezcla = esMezcla.get(c[0] + ',' + c[1]); p.r = Math.hypot(p.x, p.y);
  if (!ruwe.has(c[0] + ',' + c[1])) throw new Error('fila sin sidecar: ' + c[0] + ',' + c[1]);
  p.ruwe = ruwe.get(c[0] + ',' + c[1]);
  return p;
});

// Alineado de #614 y huella ACS de #617 (celdas de 4″, ≥ 3 HST, borde erosionado).
var control = gaia.filter(function (p) { return p.g >= 16.5 && p.g <= 18.5 && !p.mezcla; });
var d = F.alinear(control, hst.filter(function (s) { return s.v < 20; }));
hst.forEach(function (s) { s.x += d.dx; s.y += d.dy; s.r = Math.hypot(s.x, s.y); });
var H = X.huella(hst, 4, 3);
function cobertura(r0, r1) {   // fracción del anillo dentro de la huella, rejilla de 1″
  var n = 0, s = 0;
  for (var x = -r1 + 0.5; x < r1; x += 1) for (var y = -r1 + 0.5; y < r1; y += 1) {
    var r = Math.hypot(x, y);
    if (r <= r0 || r > r1) continue;
    n++; if (H.dentro({ x: x, y: y })) s++;
  }
  return s / n;
}
var idx = F.indice(hst, 0.4);

console.log('HST: ' + hst.length + ' estrellas; alineado dx = ' + f(d.dx) + '″, dy = ' + f(d.dy) + '″ (#614)');
var cob = [], cruce = [], celdas = [];
ANILLOS.forEach(function (a) {
  function en(p) { return p.r > a[0] && p.r <= a[1] && H.dentro(p); }
  cob.push(cobertura(a[0], a[1]));
  var g = gaia.filter(function (p) { return X.recuperada(p) && p.g >= 16 && p.g < 18 && en(p); });
  var conHst = g.filter(function (p) { return F.masCercana(p, idx, 0.4); }).length;
  cruce.push(conHst / g.length);
  console.log('\n' + a[2] + ' (' + f(a[0], 1) + '-' + f(a[1], 1) + '″) ∩ ACS: cobertura ' + f(100 * cob[cob.length - 1], 1) +
    ' %; cruce Gaia 5/6p+BP−RP G 16-18 con HST a ≤ 0,4″: ' + conHst + ' / ' + g.length + ' = ' + f(100 * conHst / g.length, 1) + ' %');
  TRAMOS.forEach(function (t, it) {
    var nHst = hst.filter(function (s) { return s.vg > t[0] && s.vg <= t[1] && en(s); }).length;
    var nMod = modelo(a[0], a[1], t, H.dentro);
    celdas.push({ nHst: nHst, nMod: nMod, puerta: it === 0, etq: a[2] + ', V ' + f(t[0], 2) + '-' + f(t[1], 2) });
  });
});

var s = X.salida657(celdas, { cobertura: cob, cruce: cruce });
console.log('\nR = N_HST (Vground) / ∫Σ·num (huella); banda [0,80; 1,25] y 2σ de Poisson');
celdas.forEach(function (c, i) {
  var t = s.celdas[i];
  console.log('  ' + c.etq.padEnd(29) + 'N_HST ' + String(c.nHst).padStart(5) + '   num ' + f(c.nMod, 1).padStart(7) +
    '   R = ' + f(t.q) + ' ± ' + f(t.sigma) + ' (' + ((t.q - 1) / t.sigma >= 0 ? '+' : '−') + f(Math.abs(t.q - 1) / t.sigma, 1) + 'σ)' + (t.falla ? (t.q < 1 ? '  → sobra' : '  → falta') : '  → dentro'));
});
console.log('Puertas (cobertura ≥ 90 %, cruce ≥ 95 %, num ≥ 32): ' + (s.puertas ? 'pasan' : 'NO pasan'));
console.log('Salida: `num` ' + s.salida);

/* #657 · Completitud de HST con las estrellas artificiales del ACS GCS (Anderson
   et al. 2008, §6), prerregistro en ADR 0039, «Completitud de HST en el núcleo».
   --arts DIR: diseño (calibración, posiciones, inyectadas por celda; no cuenta
   recuperadas). --arts DIR --medir: recuperadas por celda y puerta.
   DIR = NGC6205.M13/final/ARTS del tar n6093_to_n6341_ARTS.tar.gz del equipo. */
var iArts = process.argv.indexOf('--arts');
if (iArts > 0) {
  var DIR = process.argv[iArts + 1], MEDIR = process.argv.indexOf('--medir') > 0;
  var filas = function (nombre, salta) {
    return fs.readFileSync(path.join(DIR, nombre), 'utf8').split('\n').slice(salta)
      .filter(function (l) { return l.trim(); }).map(function (l) { return l.trim().split(/\s+/).map(Number); });
  };
  // Mínimos cuadrados con 3 parámetros (ecuaciones normales, Cramer): z = a + b·u + c·v.
  var ajuste3 = function (pts) {
    var S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], T = [0, 0, 0];
    pts.forEach(function (q) { var w = [1, q[0], q[1]]; for (var i = 0; i < 3; i++) { T[i] += w[i] * q[2]; for (var j = 0; j < 3; j++) S[i][j] += w[i] * w[j]; } });
    var det = function (M) { return M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]); };
    var D = det(S);
    var k = [0, 1, 2].map(function (c) { return det(S.map(function (r, i) { return r.map(function (x, j) { return j === c ? T[i] : x; }); })) / D; });
    var res = pts.map(function (q) { return q[2] - (k[0] + k[1] * q[0] + k[2] * q[1]); });
    return { k: k, f: function (u, v) { return k[0] + k[1] * u + k[2] * v; },
             rms: Math.sqrt(res.reduce(function (a, x) { return a + x * x; }, 0) / res.length) };
  };
  // Píxel → plano alineado, con las estrellas reales del .zpt (mismo marco de la reducción).
  var ax = ajuste3(hst.map(function (q) { return [q.px, q.py, q.x]; }));
  var ay = ajuste3(hst.map(function (q) { return [q.px, q.py, q.y]; }));
  var entrada = filas('NGC6205A.INPUT', 0), salida = filas('NGC6205A.XYVIQ', 0), cal = filas('NGC6205A.XYVIQ.cal.zpt', 3);
  if (entrada.length !== salida.length || entrada.length !== cal.length) throw new Error('INPUT, XYVIQ y .cal.zpt no tienen las mismas filas');
  // Calibración instrumental → Vground, ajustada en la salida (filas encontradas, V 16,5-19,5).
  var pc = [];
  salida.forEach(function (o, i) { if (o[0] > 0 && cal[i][9] > 16.5 && cal[i][9] < 19.5) pc.push([o[2], o[2] - o[3], cal[i][9]]); });
  var aV = ajuste3(pc);
  var art = entrada.map(function (e, i) {
    var o = salida[i], p = { x: ax.f(e[0], e[1]), y: ay.f(e[0], e[1]), vg: aV.f(e[2], e[2] - e[3]) };
    p.r = Math.hypot(p.x, p.y);
    // Recuperada (Milone et al. 2012, §2.2): posición a < 0,5 px y F606W, F814W a < 0,75 mag.
    p.rec = o[0] > 0 && Math.hypot(o[0] - e[0], o[1] - e[1]) < 0.5 && Math.abs(o[2] - e[2]) < 0.75 && Math.abs(o[3] - e[3]) < 0.75;
    return p;
  });
  var vs = art.map(function (p) { return p.vg; });
  console.log('\n══ Completitud con estrellas artificiales (' + art.length + ' inyectadas)');
  console.log('Píxel → plano (con ' + hst.length + ' estrellas reales): rms ' + f(ax.rms) + '″ en x, ' + f(ay.rms) + '″ en y');
  console.log('Calibración Vground = a + b·v + c·(v − i), en ' + pc.length + ' salidas de V 16,5-19,5: a = ' + f(aV.k[0]) +
    ', b = ' + f(aV.k[1]) + ', c = ' + f(aV.k[2]) + ', rms ' + f(aV.rms) + ' mag');
  console.log('V de entrada: ' + f(Math.min.apply(null, vs), 2) + ' a ' + f(Math.max.apply(null, vs), 2));
  // Mismo marco: INPUT.sm centra el núcleo artificial en el píxel (3000, 3000).
  console.log('Píxel (3000, 3000) del INPUT.sm → ' + f(Math.hypot(ax.f(3000, 3000), ay.f(3000, 3000)), 1) + '″ del centro de Harris');
  /* Subceldas: 3 anillos de igual área × 4 tramos de 0,25 mag (el bin de la LF).
     Peso = estrellas HST reales de la subcelda (las artificiales van con LF plana y
     densidad uniforme; la cuenta real no). */
  var celdasC = [], etqs = [];
  ANILLOS.forEach(function (a) {
    TRAMOS.forEach(function (t) {
      var sub = [];
      for (var kr = 0; kr < 3; kr++) for (var km = 0; km < 4; km++) {
        var ra = Math.sqrt(a[0] * a[0] + kr / 3 * (a[1] * a[1] - a[0] * a[0])), rb = Math.sqrt(a[0] * a[0] + (kr + 1) / 3 * (a[1] * a[1] - a[0] * a[0]));
        var ma = t[0] + 0.25 * km, mb = ma + 0.25;
        var dentro = function (p, v) { return p.r > ra && p.r <= rb && H.dentro(p) && v > ma && v <= mb; };
        var en = art.filter(function (p) { return dentro(p, p.vg); });
        sub.push({ n: en.length, rec: en.filter(function (p) { return p.rec; }).length,
                   w: hst.filter(function (q) { return dentro(q, q.vg); }).length });
      }
      celdasC.push(sub);
      etqs.push(a[2] + ', V ' + f(t[0], 2) + '-' + f(t[1], 2));
    });
  });
  var pz = X.puertaCompletitud(celdasC);
  celdasC.forEach(function (sub, i) {
    var c = pz.celdas[i], n = sub.reduce(function (s, q) { return s + q.n; }, 0), r = sub.reduce(function (s, q) { return s + q.rec; }, 0);
    console.log('  ' + etqs[i].padEnd(29) + 'inyectadas ' + String(n).padStart(5) + ' (mín. por subcelda ' +
      Math.min.apply(null, sub.map(function (q) { return q.n; })) + ')   σ ponderada con f = 0,80: ' + f(c.sigma80) + ' (listón ≤ 0,075)' +
      (MEDIR ? '\n' + ' '.repeat(31) + 'f ponderada = ' + f(c.f) + ' ± ' + f(c.sigma) + '  → ' + c.estado +
        '   (sin ponderar, sin voto: ' + r + ' / ' + n + ' = ' + f(r / n) + ')' : ''));
  });
  if (MEDIR) {
    console.log('Puerta de completitud: ' + pz.lectura);
    // Consecuencia prerregistrada: si pasa, las celdas de V 18-19 ganan voto; R/f, sin voto.
    var conVoto = celdas.map(function (c) { return { nHst: c.nHst, nMod: c.nMod, puerta: pz.pasa || c.puerta }; });
    console.log('salida657 con ' + (pz.pasa ? 'las cuatro celdas con voto' : 'solo V 17-18 con voto') + ': `num` ' +
      X.salida657(conVoto, { cobertura: cob, cruce: cruce }).salida);
    celdas.forEach(function (c, i) {
      console.log('  ' + c.etq.padEnd(29) + 'R = ' + f(c.nHst / c.nMod) + '   R/f (sin voto) = ' + f(c.nHst / c.nMod / pz.celdas[i].f));
    });
  }
}
