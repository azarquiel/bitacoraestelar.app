#!/usr/bin/env node
/* #680 · ¿Resuelve Gaia DR4 mejor que DR3 los campos densos? Aplica el
   prerregistro del ADR 0044 sin mover ningún listón.

   node scripts/spike_680_dr4.js [--hst-m13 ruta.zpt] [--hst-ngc6752 ruta.zpt] [--solo-malos]

   Conos: simulador_ocular/docs/validacion/dr4_680/<campo>_<dr3|dr4>.csv
   (scripts/spike_680_descargar.py). HST/ACS (Sarajedini et al. 2007), fuera del
   repo: ~/datos-externos/hst617/ngc6205.zpt y ~/datos-externos/hst680/ngc6752.zpt
   (MAST /pub/hlsp/acsggct/<cúmulo>/).

   Sin DR4 en disco, o con --solo-malos, solo corre los casos malos (B1-B3),
   que se construyen desde DR3 y tienen que salir «no migrar». */
'use strict';
var fs = require('fs'), path = require('path'), os = require('os');
var F = require('./flujo_hst.js');

var DIR = path.join(__dirname, '../simulador_ocular/docs/validacion/dr4_680');
function arg(n, def) { var i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : def; }

// ── Listones del ADR 0044 (prerregistro): no se tocan después del commit ──
var R_M = 0.4;                         // radio de pareja Gaia–HST (″), el de #614
var DMAG = 0.75;                       // |ΔG| de pareja y «comparable» de las dobles (harness_thetasep)
var CELDAS_G = [[16, 17], [17, 18], [18, 19], [19, 20]];
var N_MIN_CELDA = 100;                 // estrellas HST por celda para que vote
var CELDAS_MIN = 2;                    // celdas que votan por campo, o el campo no vota
var DELTA_C = 0.10;                    // mejora mínima de completitud (absoluta)
var DELTA_ESP = 0.02;                  // pérdida máxima de pureza: B3 da +0,033 (M13) y +0,055 (NGC 6752)
var SEP_PARES = [[0.4, 0.7], [0.7, 1.0], [1.0, 1.5], [1.5, 2.0]];
var G_PAR = 19;                        // las dos componentes con G ≤ 19
var N_MIN_PARES = 30;                  // pares resueltos por DR3 en 0,4-1,0″ para que vote
var MEJORA_PARES = 0.20;               // mejora relativa mínima en 0,4-1,0″
var CONTROL_G = 19, CONTROL_TOL = 0.05;// M67: |N4/N3 − 1| ≤ 5 % con G ≤ 19
var NUCLEO = 0.25;                     // r ≤ 0,25 r_h

global.window = global.window || {};   // no borra lo ya cargado por quien lo requiere (#716)
require('../simulador_ocular/resources/js/globulares-datos.js');
// Centros y radios: campos.json, el mismo que lee spike_680_descargar.py. r_h de Harris.
function rhAs(id) {
  var e = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === id; })[0];
  return e[5] * 60;
}
var HST = {
  m13: arg('hst-m13', path.join(os.homedir(), 'datos-externos/hst617/ngc6205.zpt')),
  ngc6752: arg('hst-ngc6752', path.join(os.homedir(), 'datos-externos/hst680/ngc6752.zpt'))
};
var CAMPOS = JSON.parse(fs.readFileSync(path.join(DIR, 'campos.json'), 'utf8'));
Object.keys(CAMPOS).forEach(function (id) {
  var c = CAMPOS[id];
  c.rhAs = c.harris ? rhAs(c.harris) : null;
  c.hst = HST[id] || null;
});

function plano(c, ra, dec) {
  var cos0 = Math.cos(c.dec * Math.PI / 180);
  return { x: (((ra - c.ra + 540) % 360) - 180) * cos0 * 3600, y: (dec - c.dec) * 3600 };
}
function leerGaia(c, fichero) {
  return fs.readFileSync(fichero, 'utf8').trim().split('\n').slice(1).map(function (l) {
    var v = l.split(','), p = plano(c, +v[0], +v[1]);
    p.g = +v[2]; p.r = Math.hypot(p.x, p.y);
    return p;
  });
}
function leerHst(c) {
  var lineas = fs.readFileSync(c.hst, 'utf8').split('\n'), cab = lineas[0].trim().split(/\s+/);
  var iV = cab.indexOf('Vvega'), iI = cab.indexOf('Ivega'), iRA = cab.indexOf('RA'), iDE = cab.indexOf('Dec'), iVg = cab.indexOf('Vground');
  if (iV < 0 || iI < 0 || iRA < 0 || iDE < 0) throw new Error('cabecera inesperada: ' + cab.join(' '));
  var out = [];
  lineas.slice(1).forEach(function (l) {
    var v = l.trim().split(/\s+/);
    if (v.length < cab.length) return;
    var p = plano(c, +v[iRA], +v[iDE]);
    p.v = +v[iV]; p.i = +v[iI];
    p.vg = +v[iVg] > 0 && +v[iVg] < 30 ? +v[iVg] : p.v;   // V de tierra (la banda de la LF); p.v es F606W (#842)
    if (p.v > 0 && p.v < 30 && p.i > 0 && p.i < 30) out.push(p);
  });
  return out;
}

/* Alineado HST → DR3 y G de HST, ajustados UNA vez con DR3 y aplicados a todo:
   DR4 (época J2017,5) y DR3 (J2016,0) difieren en ≈5 mas por el movimiento
   propio del cúmulo, despreciable frente a R_M = 0,4″. Control: estrellas de DR3
   a r > 0,5 r_h, G 15-18, sin otra fuente de DR3 a ≤ 2″. */
function prepararHst(c, dr3) {
  var hst = leerHst(c);
  var idx2 = F.indice(dr3, 2);
  var control = dr3.filter(function (p) {
    if (!(p.r > 0.5 * c.rhAs && p.g >= 15 && p.g <= 18)) return false;
    return F.vecinas(p, idx2, 2).length === 1;   // solo ella misma a ≤ 2″
  });
  var d = F.alinear(control, hst.filter(function (s) { return s.v < 20; }));
  hst.forEach(function (s) { s.x += d.dx; s.y += d.dy; s.r = Math.hypot(s.x, s.y); });
  var idx01 = F.indice(hst, 0.1), pares = [];
  control.forEach(function (p) { var s = F.masCercana(p, idx01, 0.1); if (s) pares.push({ g: p.g, v: s.v, i: s.i }); });
  var t = F.ajustarG(pares);
  hst.forEach(function (s) { s.g = t.g(s.v, s.i); });
  return { hst: hst, dx: d.dx, dy: d.dy, nControl: pares.length, t: t };
}
// Gaia más cercana a ≤ r con |ΔG| ≤ DMAG, o null.
function pareja(idx, s, r) {
  var best = null, dm = r;
  F.vecinas(s, idx, r).forEach(function (p) {
    if (Math.abs(p.g - s.g) > DMAG) return;
    var d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d <= dm) { dm = d; best = p; }
  });
  return best;
}

// ── Métricas ────────────────────────────────────────────────────────────────
var BINS_G = [[0, 15], [15, 16], [16, 17], [17, 18], [18, 19], [19, 20], [20, 21], [21, 99]];
function cuentas(cat, filtro) {
  return BINS_G.map(function (b) {
    return cat.filter(function (p) { return p.g >= b[0] && p.g < b[1] && (!filtro || filtro(p)); }).length;
  });
}
/* Caja del campo ACS: solo cuentan las estrellas de Gaia que caen donde HST
   mira. Se aproxima con «hay alguna HST a ≤ 3″» (el ACS no es un círculo). */
function enCampoHst(idxHst) { return function (p) { return F.vecinas(p, idxHst, 3).length > 0; }; }

function completitud(cat, h, c) {
  var idx = F.indice(cat, R_M);
  var nuc = h.hst.filter(function (s) { return s.r <= NUCLEO * c.rhAs; });
  return CELDAS_G.map(function (b) {
    var en = nuc.filter(function (s) { return s.g >= b[0] && s.g < b[1]; });
    var hay = en.filter(function (s) { return pareja(idx, s, R_M); }).length;
    return { n: en.length, k: hay, c: en.length ? hay / en.length : NaN };
  });
}
function espurias(cat, h, c) {
  var idxH = F.indice(h.hst, R_M);
  var nuc = cat.filter(function (p) { return p.r <= NUCLEO * c.rhAs && p.g <= 20; });
  // Con HST comparable: en el núcleo CUALQUIER punto tiene una HST a ≤ 0,4″
  // (el caso malo B3 daba 12/700 sin el corte en G).
  var sin = nuc.filter(function (p) { return !pareja(idxH, p, R_M); }).length;
  return { n: nuc.length, k: sin, f: nuc.length ? sin / nuc.length : NaN };
}
// Pares cerrados de HST (las dos G ≤ 19, ΔG ≤ 0,75) en todo el campo ACS.
function paresHst(h) {
  var brillantes = h.hst.filter(function (s) { return s.g <= G_PAR; });
  var idx = F.indice(brillantes, 2), out = [];
  brillantes.forEach(function (a) {
    F.vecinas(a, idx, 2.0).forEach(function (b) {
      if (b === a || !(a.x < b.x || (a.x === b.x && a.y < b.y))) return;   // cada par una vez
      if (Math.abs(a.g - b.g) > DMAG) return;
      var d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d >= SEP_PARES[0][0]) out.push({ a: a, b: b, d: d });
    });
  });
  return out;
}
function resueltos(cat, pares) {
  var idx = F.indice(cat, R_M);
  return SEP_PARES.map(function (s) {
    var en = pares.filter(function (p) { return p.d >= s[0] && p.d < s[1]; });
    var k = en.filter(function (p) {
      var rm = Math.min(R_M, p.d / 2), ga = pareja(idx, p.a, rm), gb = pareja(idx, p.b, rm);
      return ga && gb && ga !== gb;
    }).length;
    return { n: en.length, k: k };
  });
}

// ── Casos malos, construidos desde DR3 (semilla fija) ─────────────────────
var semilla = 680;
function azar() { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; }
var MALOS = {
  B1: function (dr3) { return dr3.slice(); },                         // DR4 = DR3: ninguna mejora
  B2: function (dr3) {                                                // doble conteo completo a 0,1″
    return dr3.concat(dr3.map(function (p) {
      var a = 2 * Math.PI * azar(), q = { x: p.x + 0.1 * Math.cos(a), y: p.y + 0.1 * Math.sin(a), g: p.g };
      q.r = Math.hypot(q.x, q.y); return q;
    }));
  },
  B3: function (dr3) {                                                // +15 % de fuentes espurias al azar
    var rmax = Math.max.apply(null, dr3.map(function (p) { return p.r; })), n = Math.round(0.15 * dr3.length), out = dr3.slice();
    for (var i = 0; i < n; i++) {
      var r = rmax * Math.sqrt(azar()), a = 2 * Math.PI * azar(), q = { x: r * Math.cos(a), y: r * Math.sin(a), g: dr3[Math.floor(azar() * dr3.length)].g };
      q.r = r; out.push(q);
    }
    return out;
  }
};

// ── Regla del ADR 0044 ──────────────────────────────────────────────────────
function votoCompletitud(c3, c4) {
  var votan = 0, pasan = 0;
  c3.forEach(function (a, i) {
    var b = c4[i];
    if (a.n < N_MIN_CELDA) return;
    votan++;
    var sd = Math.sqrt(a.c * (1 - a.c) / a.n + b.c * (1 - b.c) / b.n);
    if (b.c - a.c >= DELTA_C && b.c - a.c > 2 * sd) pasan++;
  });
  return votan < CELDAS_MIN ? null : pasan >= CELDAS_MIN;
}
function votoPares(p3, p4) {
  var k3 = p3[0].k + p3[1].k, k4 = p4[0].k + p4[1].k;                 // 0,4-1,0″
  if (k3 < N_MIN_PARES) return null;
  return (k4 - k3) / k3 >= MEJORA_PARES && (k4 - k3) > 2 * Math.sqrt(k3 + k4);
}
function f2(x) { return (isNaN(x) ? '—' : x.toFixed(3)).replace('.', ','); }

function medirCampo(id, c, dr3, dr4, h, pares) {
  var r = { id: id };
  r.n3 = cuentas(dr3); r.n4 = cuentas(dr4);
  if (!h) return r;
  var idxH = F.indice(h.hst, 3), dentro = enCampoHst(idxH);
  r.n3acs = cuentas(dr3, dentro); r.n4acs = cuentas(dr4, dentro);
  var nuc = function (p) { return p.r <= NUCLEO * c.rhAs; };
  r.n3nuc = cuentas(dr3, nuc); r.n4nuc = cuentas(dr4, nuc);
  r.c3 = completitud(dr3, h, c); r.c4 = completitud(dr4, h, c);
  r.e3 = espurias(dr3, h, c); r.e4 = espurias(dr4, h, c);
  r.p3 = resueltos(dr3, pares); r.p4 = resueltos(dr4, pares);
  r.vC = votoCompletitud(r.c3, r.c4);
  r.vP = votoPares(r.p3, r.p4);
  r.guardaPureza = r.e4.f - r.e3.f <= DELTA_ESP;
  return r;
}
function control(dr3, dr4) {
  var a = dr3.filter(function (p) { return p.g <= CONTROL_G; }).length, b = dr4.filter(function (p) { return p.g <= CONTROL_G; }).length;
  return { n3: a, n4: b, cociente: b / a, pasa: Math.abs(b / a - 1) <= CONTROL_TOL };
}
/* Veredicto: migrar si, en los dos campos densos, (completitud o pares) votan
   sí y la guarda de pureza pasa, y el control poco poblado pasa. Un campo denso
   que no vota (ni completitud ni pares) deja la regla en «no se puede decidir». */
function veredicto(densos, ctl) {
  for (var i = 0; i < densos.length; i++) {
    var d = densos[i];
    if (d.vC === null && d.vP === null) return 'no se puede decidir (' + d.id + ' no vota)';
  }
  var ok = densos.every(function (d) { return (d.vC === true || d.vP === true) && d.guardaPureza; }) && ctl.pasa;
  return ok ? 'migrar' : 'no migrar';
}

function imprimir(r) {
  var cab = BINS_G.map(function (b) { return (b[1] === 99 ? '>' + b[0] : b[0] + '-' + b[1]).padStart(7); }).join('');
  console.log('  G           ' + cab);
  [['n3', 'cono DR3'], ['n4', 'cono DR4'], ['n3acs', 'ACS  DR3'], ['n4acs', 'ACS  DR4'],
   ['n3nuc', 'núcleo DR3'], ['n4nuc', 'núcleo DR4']].forEach(function (f) {
    if (r[f[0]]) console.log('  ' + f[1].padEnd(12) + r[f[0]].map(function (n) { return String(n).padStart(7); }).join(''));
  });
  if (!r.c3) return;
  console.log('  completitud frente a HST en r ≤ ' + NUCLEO + ' r_h (|ΔG| ≤ ' + DMAG + ', ≤ ' + R_M + '″):');
  CELDAS_G.forEach(function (b, i) {
    console.log('    G ' + b[0] + '-' + b[1] + ': HST ' + String(r.c3[i].n).padStart(5) +
      '   DR3 ' + f2(r.c3[i].c) + '   DR4 ' + f2(r.c4[i].c) + '   Δ ' + f2(r.c4[i].c - r.c3[i].c) +
      (r.c3[i].n < N_MIN_CELDA ? '   (no vota)' : ''));
  });
  console.log('  espurias en el núcleo (G ≤ 20, sin HST comparable a ≤ ' + R_M + '″): DR3 ' + r.e3.k + '/' + r.e3.n + ' = ' + f2(r.e3.f) +
    '   DR4 ' + r.e4.k + '/' + r.e4.n + ' = ' + f2(r.e4.f));
  console.log('  pares cerrados de HST (G ≤ ' + G_PAR + ', ΔG ≤ ' + DMAG + ') resueltos:');
  SEP_PARES.forEach(function (s, i) {
    console.log('    ' + s[0].toFixed(1) + '-' + s[1].toFixed(1) + '″: ' + String(r.p3[i].n).padStart(5) +
      ' pares   DR3 ' + String(r.p3[i].k).padStart(5) + '   DR4 ' + String(r.p4[i].k).padStart(5));
  });
  console.log('  voto completitud: ' + r.vC + '   voto pares: ' + r.vP + '   guarda de pureza: ' + r.guardaPureza);
}

// Lo que reutiliza el ajuste de k de #684 (scripts/spike_684_k.js), con require.
module.exports = { CAMPOS: CAMPOS, DIR: DIR, plano: plano, leerGaia: leerGaia, prepararHst: prepararHst,
  pareja: pareja, R_M: R_M, CELDAS_G: CELDAS_G, N_MIN_CELDA: N_MIN_CELDA, NUCLEO: NUCLEO };
if (require.main !== module) return;

// ── Main ────────────────────────────────────────────────────────────────────
var hayDr4 = fs.existsSync(path.join(DIR, 'm13_dr4.csv')) && process.argv.indexOf('--solo-malos') < 0;
var datos = {};
Object.keys(CAMPOS).forEach(function (id) {
  var c = CAMPOS[id], d = { dr3: leerGaia(c, path.join(DIR, id + '_dr3.csv')) };
  if (hayDr4) d.dr4 = leerGaia(c, path.join(DIR, id + '_dr4.csv'));
  if (c.hst) {
    d.h = prepararHst(c, d.dr3);
    d.pares = paresHst(d.h);
    console.log(id + ': HST ' + d.h.hst.length + ' estrellas, alineado dx ' + d.h.dx.toFixed(3) + '″ dy ' + d.h.dy.toFixed(3) +
      '″, G de HST con ' + d.h.nControl + ' parejas de control; ' + d.pares.length + ' pares cerrados');
  }
  datos[id] = d;
});

function corrida(nombre, hacer) {
  console.log('\n══ ' + nombre + ' ══');
  var densos = ['m13', 'ngc6752'].map(function (id) {
    var d = datos[id], r = medirCampo(id, CAMPOS[id], d.dr3, hacer(d.dr3, d.dr4), d.h, d.pares);
    console.log('\n' + id + (id === 'm13' ? ' (denso)' : ' (denso, núcleo colapsado)'));
    imprimir(r);
    return r;
  });
  var m = datos.m67, ctl = control(m.dr3, hacer(m.dr3, m.dr4)), r67 = medirCampo('m67', CAMPOS.m67, m.dr3, hacer(m.dr3, m.dr4));
  console.log('\nm67 (poco poblado, control)');
  imprimir(r67);
  console.log('  control G ≤ ' + CONTROL_G + ': DR3 ' + ctl.n3 + '  DR4 ' + ctl.n4 + '  cociente ' + f2(ctl.cociente) + '  pasa: ' + ctl.pasa);
  var v = veredicto(densos, ctl);
  console.log('\nVEREDICTO ' + nombre + ': ' + v);
  return v;
}

Object.keys(MALOS).forEach(function (b) {
  var v = corrida('caso malo ' + b, function (dr3) { return MALOS[b](dr3); });
  if (v === 'migrar') throw new Error('el caso malo ' + b + ' pasa la regla: el prerregistro no vale');
});
if (hayDr4) corrida('DR4 real', function (dr3, dr4) { return dr4; });
else console.log('\n(sin DR4 en disco: solo casos malos)');

/* ── Diagnóstico de las espurias (informativo, sin voto; añadido tras ver DR4) ──
   Qué es una fuente del núcleo sin HST comparable a ≤ 0,4″. Con Q1 = flujo Gaia /
   la HST más brillante y Qs = flujo Gaia / suma de las HST (flujo_hst.js, #614):
     mezcla   Gaia más brillante que cualquier HST (Q1 > 10^(0,4·0,75)) y Qs en [0,5, 2]
     débil    Gaia más débil que la HST más brillante en más de 0,75 mag (Q1 < 1/2)
     sola     ninguna HST a ≤ 0,4″
     otra     el resto (más brillante que la suma de las HST) */
if (hayDr4) {
  console.log('\n══ Diagnóstico de las espurias (informativo, sin voto) ══');
  var LIM = Math.pow(10, 0.4 * DMAG);
  ['m13', 'ngc6752'].forEach(function (id) {
    var c = CAMPOS[id], d = datos[id], idxH = F.indice(d.h.hst, R_M);
    ['dr3', 'dr4'].forEach(function (rel) {
      var cl = { mezcla: 0, debil: 0, sola: 0, otra: 0 }, qs = [];
      d[rel].forEach(function (p) {
        if (!(p.r <= NUCLEO * c.rhAs && p.g <= 20) || pareja(idxH, p, R_M)) return;
        var q = F.cocientes(p, idxH, R_M);
        if (!q) { cl.sola++; return; }
        qs.push(q.qs);
        if (q.q1 < 1 / LIM) cl.debil++;
        else if (q.q1 > LIM && q.qs >= 0.5 && q.qs <= 2) cl.mezcla++;
        else cl.otra++;
      });
      console.log('  ' + id + ' ' + rel + ': mezcla ' + cl.mezcla + '  débil ' + cl.debil + '  sola ' + cl.sola +
        '  otra ' + cl.otra + (qs.length ? '   mediana Qs ' + f2(F.mediana(qs)) : ''));
    });
  });
}
