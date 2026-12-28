#!/usr/bin/env node
/* Dónde cae el cruce de Crumey en las galaxias del banco (#346).

   Crumey (2014, §3.1, Fig. 12) no juzga un halo punto a punto: traza el brillo
   superficial MEDIO encerrado frente al ÁREA encerrada y busca dónde esa curva
   cruza la curva umbral, que depende del área (Ec. 60 a ojo desnudo, Ec. 84 con
   telescopio). El render juzga cada píxel contra UN umbral por galaxia
   (ps1PintarParche). Este harness mide cuánto se separan. No cambia ninguna
   línea de producción: importa el render y el modelo de Sérsic y solo los lee
   (simulador_ocular/docs/adr/0008-el-arnes-no-reimplementa-la-ley-que-mide.md);
   el brillo encerrado sale de integrar ps1FlujoModelo, no de una copia.

   Por galaxia y aumento, radios circulares equivalentes (r·√(b/a)), que es
   como da Crumey el de M33:
     hoy      µ local del modelo = umbral constante de producción (perfil liso; el render pinta la imagen, sección 3)
              (sbUmbralContraste con ps1ThetaIntDeGal).
     µlim     umbral de Crumey para el área que encierra ese borde: la
              comparación directa con la predicción del ticket («el umbral por
              radio es más estricto en el borde»).
     local    mayor radio donde el µ LOCAL supera el umbral de Crumey de su
              área encerrada: la regla por radio aplicada al píxel.
     media    mayor radio donde el µ MEDIO encerrado supera ese mismo umbral:
              el método de Crumey tal cual (Ec. 84, φ = √2·F).

   Anclas que abortan, declaradas antes de medir en
   simulador_ocular/docs/experimentos/prerregistro_ancla_m33_isofotas.md:
   - la curva umbral reproduce el punto publicado de M33 (µlim 22,43 en 18,7′
     con cielo 21,83 y F = 1,378; asíntotas 24,59 y 6,59), a 0,01 mag;
   - L1  coherencia interna de la tabla de isofotas de M33 (de Vaucouleurs
         1959, banda B; pasa a V con el B−V por región de su Tabla 4);
   - C1  el interpolador de la tabla resuelve el barrido de cielo;
   - L2, L3  tangencia de M33 sobre esas isofotas: 18,7′ ± 2′ y 22,43 ± 0,15;
   - L7  F de tangencia en cinco cielos frente a la recta del paper
         (F ≈ 0,5482·µsky − 10,585), a 0,04;
   - L5, L6  rama con telescopio: Ec. 89 de Herschel a 157×.
   El recorrido del radio con el cielo (antes L4) se imprime sin listón: el
   criterio 5 del ticket se retiró el 2026-12-22 por mal condicionado
   (simulador_ocular/docs/referencias/crumey-2014-barrido-cielo-m33.md, §4).
   Se evalúan e imprimen todos y solo después se aborta. `--sin-ancla` sigue
   adelante y mide el banco igualmente: esa tabla no está validada contra el
   paper, y usa el Sérsic de producción, no las isofotas.

   Uso: node scripts/harness_cruce_crumey.js [--sin-ancla] [--controles]
        node scripts/harness_cruce_crumey.js --curva "NGC 5457" [aumentos]  */
'use strict';
var fs = require('fs'), path = require('path');
var C = require('./harness_crumey.js');
var RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
var R = global.window.BitacoraGaiaRender, PS1 = global.window.BitacoraPS1;
var CAT = global.window.BITACORA_GALAXIAS;

var Q = 0.6;                                         // Ec. 44, B < 0,193 cd m⁻²
var ARCMIN2_SR = Math.pow(Math.PI / 10800, 2);

/* Umbral de contraste de un objeto de área A (arcmin², en el cielo) visto a M
   aumentos sobre un fondo aparente Ba (Ecs. 47–49 y 77–80). */
function contrasteUmbral(Ba, areaArcmin2, M, phi) {
  var b = Math.pow(Math.max(Ba, C.B_NULO), -0.25);
  var Ra = Math.pow(C.R1 * b + C.R2, 2), Ca = C.K1 * b + C.K2;
  return phi * Math.pow(Math.pow(Ra / (M * M * areaArcmin2 * ARCMIN2_SR), Q) + Math.pow(Ca, Q), 1 / Q);
}
/* Brillo superficial límite en el cielo. El contraste no depende de la pupila
   ni de la transmisión (atenúan objeto y cielo por igual): solo entran por Ba. */
function muLimite(muSky, areaArcmin2, eq) {
  return muSky - 2.5 * Math.log10(contrasteUmbral(eq.Ba(muSky), areaArcmin2, eq.M, eq.phi));
}
function ojoDesnudo(F) {
  return { M: 1, phi: F, Ba: function (mu) { return C.luminanciaDeMu(mu); } };
}
// Ec. 66: Ba = (δmin/p)²·B/Ft. φ = FT·FM·F con FT = √2 (monocular) y FM = 1.
function telescopio(D, M, F, p, T) {
  var dim = Math.pow(Math.min(D / M, p) / p, 2);
  return { M: M, phi: Math.SQRT2 * F, Ba: function (mu) { return dim * C.luminanciaDeMu(mu) * T; } };
}

// Disco uniforme de 10′: µ_enc es plano hasta el borde y cae con el área
// después, así que la tangencia cae en el borde por construcción.
var DISCO = { areaArcmin2: function (r) { return Math.PI * r * r / 3600; },
              muEnc: function (r) { return 22 + (r > 600 ? 5 * Math.log10(r / 600) : 0); } };
function autotestCurva() {
  var fallos = [];
  function cerca(v, esperado, que) {
    if (!(Math.abs(v - esperado) <= 0.01)) fallos.push(que + ': ' + v.toFixed(3) + ' frente a ' + esperado);
  }
  var eq = ojoDesnudo(1.378);
  cerca(muLimite(21.83, Math.PI * 18.7 * 18.7, eq), 22.43, '§3.1, µlim de M33 en 18,7′');
  cerca(muLimite(21.83, 1e12, eq), 24.59, '§3.1, asíntota horizontal');
  var a = 1e-6;                                      // área → 0: recta de Riccò en magnitud total
  cerca(muLimite(21.83, a, eq) - 2.5 * Math.log10(a * 3600), 6.59, '§3.1, asíntota de Riccò');
  // Solo comprueba la rutina de búsqueda, no la física: no depende del cielo.
  [21, 22].forEach(function (mu) {
    var rt = tangencia(DISCO, mu).r;
    if (!(Math.abs(rt - 600) <= 1)) fallos.push('tangencia de un disco uniforme de 600″ a µsky ' + mu + ': ' + rt.toFixed(1) + '″');
  });
  if (fallos.length) {
    console.error('AUTOTEST FALLA — la curva umbral no reproduce el paper:\n  ' + fallos.join('\n  '));
    process.exit(1);
  }
}

// ── Perfil: el modelo de Sérsic de producción, solo leído ───────────────────
function galDe(nombre) {
  for (var i = 0; i < CAT.length; i++) if (CAT[i][0] === nombre) {
    var g = CAT[i];
    return { nombre: g[0], reArcsec: g[4], ba: g[5], pa: g[6], magV: g[7], n: g[8], bt: g[9] };
  }
  throw new Error('No está en el catálogo: ' + nombre);
}
function perfil(gal) {
  var comps = PS1.ps1ComponentesSersic(gal), q = gal.ba;
  function flujo(norte, este) { return PS1.ps1FlujoModelo(comps, 0, norte, este); }
  // Radio (semieje mayor, ″) donde el modelo de producción deja de dar flujo.
  var rModelo = bordeExterior(function (r) { return flujo(r, 0) > 0 ? 1 : -1; });
  /* Luz acumulada en elipses de la razón de ejes de la galaxia, integrando el
     flujo de producción (cada componente con SU b/a y su corte): malla
     logarítmica en radio, un cuadrante en ángulo. */
  var N = 1500, NA = 24, r0 = 0.01, k = Math.pow(rModelo / r0, 1 / N), rs = [0], Ls = [0], L = 0;
  for (var i = 0; i < N; i++) {
    var a = r0 * Math.pow(k, i), b = a * k, s = Math.sqrt(a * b), medio = 0;
    if (i === 0) { a = 0; s = b / 2; }
    for (var j = 0; j < NA; j++) {
      var fi = (j + 0.5) * Math.PI / (2 * NA);
      medio += flujo(s * Math.cos(fi), q * s * Math.sin(fi));
    }
    L += (medio / NA) * Math.PI * q * (b * b - a * a);
    rs.push(b); Ls.push(L);
  }
  function luz(r) {
    if (r >= rModelo) return L;
    var x = Math.log(r / r0) / Math.log(k) + 1;
    if (x <= 1) return Ls[1] * (r / rs[1]) * (r / rs[1]);
    var n = Math.floor(x), t = x - n;
    return Ls[n] + t * (Ls[n + 1] - Ls[n]);
  }
  return {
    gal: gal, q: q, rModelo: rModelo, luzTotal: L,
    thetaInt: PS1.ps1ThetaIntDeGal(gal, comps),               // el que usa producción
    mu: function (r) { return -2.5 * Math.log10(flujo(r, 0)); },      // local, semieje mayor r (″)
    areaArcmin2: function (r) { return Math.PI * r * r * q / 3600; },
    muEnc: function (r) { return -2.5 * Math.log10(luz(r) / (Math.PI * r * r * q)); },
    rEq: function (r) { return r * Math.sqrt(q) / 60; }       // ′, circular equivalente
  };
}

/* Mayor r (″) con margen(r) > 0, o 0 si no lo hay en ningún radio. Barrido
   logarítmico de fuera adentro y bisección del cambio de signo. */
var R_MIN = 1, R_MAX = 36000, PASOS = 2000;
function bordeExterior(margen, rTope) {
  rTope = rTope || R_MAX;
  var k = Math.pow(R_MIN / rTope, 1 / PASOS), fuera = rTope;
  if (margen(fuera) > 0) return fuera;
  for (var i = 1; i <= PASOS; i++) {
    var dentro = fuera * k;
    if (margen(dentro) > 0) {
      for (var j = 0; j < 60; j++) {
        var m = Math.sqrt(dentro * fuera);
        if (margen(m) > 0) dentro = m; else fuera = m;
      }
      return dentro;
    }
    fuera = dentro;
  }
  return 0;
}
// Los cruces se buscan solo dentro del modelo: si devuelven p.rModelo, todo
// el modelo supera el umbral y el borde lo pone el corte del perfil, no el ojo.
function cruceCrumey(p, muSky, eq) {
  return bordeExterior(function (r) { return muLimite(muSky, p.areaArcmin2(r), eq) - p.muEnc(r); }, p.rModelo);
}
function cruceLocal(p, muSky, eq) {
  return bordeExterior(function (r) { return muLimite(muSky, p.areaArcmin2(r), eq) - p.mu(r); }, p.rModelo);
}
/* F de tangencia: el mayor F con el que la galaxia aún se ve, y el radio donde
   toca la curva. Con el F publicado (1,378) el perfil del catálogo no llega a
   cruzar, así que el tamaño visible se mide en la tangencia. */
function tangencia(p, muSky) {
  var eq = ojoDesnudo(1), mejor = { F: 0, r: 0 }, tope = p.rModelo || R_MAX, n = PASOS * 4;
  for (var i = 0; i <= n; i++) {
    var r = tope * Math.pow(R_MIN / tope, i / n);
    var F = Math.pow(10, 0.4 * (muLimite(muSky, p.areaArcmin2(r), eq) - p.muEnc(r)));
    if (F > mejor.F) mejor = { F: F, r: r };
  }
  return mejor;
}

// ── Perfil tabulado: isofotas medidas, con la interfaz de perfil() ─────────
/* PCHIP de Fritsch–Carlson: cúbica monótona, no rebasa los nodos. Fuera del
   rango de la tabla devuelve NaN. `lineal` solo para el dato informativo. */
function interpolador(xs, ys, lineal) {
  var n = xs.length, h = [], d = [], m = [], i;
  for (i = 0; i < n - 1; i++) { h.push(xs[i + 1] - xs[i]); d.push((ys[i + 1] - ys[i]) / h[i]); }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (i = 1; i < n - 1; i++) {
    var w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
    m[i] = d[i - 1] * d[i] <= 0 ? 0 : (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
  }
  return function (x) {
    if (!(x >= xs[0] && x <= xs[n - 1])) return NaN;
    var k = 0;
    while (k < n - 2 && x > xs[k + 1]) k++;
    var t = (x - xs[k]) / h[k];
    if (lineal) return ys[k] + t * (ys[k + 1] - ys[k]);
    return (2 * t * t * t - 3 * t * t + 1) * ys[k] + (t * t * t - 2 * t * t + t) * h[k] * m[k] +
      (-2 * t * t * t + 3 * t * t) * ys[k + 1] + (t * t * t - t * t) * h[k] * m[k + 1];
  };
}
/* filas: [{A (arcmin²), muEnc, mu}] por área creciente. r = radio circular
   equivalente en ″. No sabe de dónde vienen las filas. */
function perfilTabla(nombre, filas, lineal) {
  var x = filas.map(function (f) { return Math.log10(f.A); });
  var enc = interpolador(x, filas.map(function (f) { return f.muEnc; }), lineal);
  var loc = interpolador(x, filas.map(function (f) { return f.mu; }), lineal);
  function area(r) { return Math.PI * r * r / 3600; }
  function rDe(A) { return 60 * Math.sqrt(A / Math.PI); }
  return {
    gal: { nombre: nombre }, q: 1, rMin: rDe(filas[0].A), rModelo: rDe(filas[filas.length - 1].A),
    areaArcmin2: area,
    muEnc: function (r) { return enc(Math.log10(area(r))); },
    mu: function (r) { return loc(Math.log10(area(r))); },
    rEq: function (r) { return r / 60; }
  };
}
var CSV_M33 = path.join(RAIZ, 'simulador_ocular', 'docs', 'experimentos', 'isofotas_m33_devaucouleurs1959.csv');
// ⟨B−V⟩ por región (de Vaucouleurs 1959, Tabla 4), según la isofota B de la fila.
function bvM33(B) { return B < 22.4 ? 0.59 : B <= 23.4 ? 0.57 : 0.50; }
// Filas crudas del CSV: [isofota B, área arcmin², m(r) B].
function leerIsofotas() {
  return fs.readFileSync(CSV_M33, 'utf8').split('\n')
    .filter(function (l) { return /^[0-9]/.test(l); })
    .map(function (l) { return l.split(',').map(Number); });
}
function filasM33(crudas) {
  return crudas.map(function (c) {
    var bv = bvM33(c[0]);
    return { A: c[1], muEnc: c[2] - bv + 2.5 * Math.log10(3600 * c[1]), mu: c[0] - bv };
  });
}
// L1: mayor desvío entre m(r) tabulado y el reconstruido desde la fila anterior.
function coherenciaIsofotas(crudas) {
  var peor = { d: 0, fila: 0 };
  for (var i = 1; i < crudas.length; i++) {
    var a = crudas[i - 1], b = crudas[i];
    var flujo = Math.pow(10, -0.4 * a[2]) + (b[1] - a[1]) * 3600 * Math.pow(10, -0.4 * (a[0] + b[0]) / 2);
    var d = Math.abs(-2.5 * Math.log10(flujo) - b[2]);
    if (!(d <= peor.d)) peor = { d: d, fila: b[0] };
  }
  return peor;
}
/* C1: disco exponencial circular, escala h (′) y brillo central mu0. Analítico:
   µ̄(x) = µ0 − 2,5·log10(2·(1 − e⁻ˣ(1 + x))/x²), x = r/h. */
function exponencial(h, mu0, rMin, rModelo) {
  function x(r) { return r / 60 / h; }
  return {
    gal: { nombre: 'exponencial' }, q: 1, rMin: rMin, rModelo: rModelo,
    areaArcmin2: function (r) { return Math.PI * r * r / 3600; },
    muEnc: function (r) {
      if (!(r >= rMin && r <= rModelo)) return NaN;
      var u = x(r); return mu0 - 2.5 * Math.log10(2 * (1 - Math.exp(-u) * (1 + u)) / (u * u));
    },
    mu: function (r) { return mu0 + 2.5 * Math.LOG10E * x(r); },
    rEq: function (r) { return r / 60; }
  };
}
// Tangencias a cielo 21, 21,25 … 22.
var CIELOS = [21, 21.25, 21.5, 21.75, 22];
function barrido(p) {
  var ts = CIELOS.map(function (mu) { return tangencia(p, mu); });
  var rs = ts.map(function (t) { return p.rEq(t.r); });
  return { ts: ts, rs: rs, recorrido: Math.max.apply(null, rs) - Math.min.apply(null, rs),
    extremo: ts.some(function (t) { return enExtremo(p, t); }) };
}
// El máximo de F en un extremo de la tabla no es una tangencia.
function enExtremo(p, t) { return t.r >= p.rModelo * 0.999 || t.r <= p.rMin * 1.002; }

// ── Producción: el umbral constante con que se pinta hoy ────────────────────
function umbralProduccion(cielo, thetaArcmin) {
  return R.sbUmbralContraste(R.ctxFotometrico(cielo, thetaArcmin));
}
function bordeHoy(p, cielo) {
  var umbral = umbralProduccion(cielo, p.thetaInt);
  return bordeExterior(function (r) { return umbral - p.mu(r); }, p.rModelo);
}

module.exports = { contrasteUmbral: contrasteUmbral, muLimite: muLimite, ojoDesnudo: ojoDesnudo,
  telescopio: telescopio, perfil: perfil, galDe: galDe, cruceCrumey: cruceCrumey, cruceLocal: cruceLocal,
  tangencia: tangencia, bordeHoy: bordeHoy, interpolador: interpolador, perfilTabla: perfilTabla };
if (require.main !== module) return;

var ARGS = process.argv.slice(2), SIN_ANCLA = ARGS.indexOf('--sin-ancla') >= 0;
var EQ = { D: 300, sqm: 21.5, p: 7, T: 0.8, F: 2, aumentos: [60, 158] };
function f(x, d) { return x.toFixed(d == null ? 2 : d); }
function cieloDe(M) { return { pupilaSalida: EQ.D / M, pupilaOjo: EQ.p, sqm: EQ.sqm, aumentos: M, transmision: EQ.T }; }

C.autotest();
autotestCurva();
console.log('autotest: OK (ecuaciones de #339 y punto de M33 sobre la curva umbral)');
console.log('  rutina de tangencia sobre un disco uniforme de 600″: ' + f(tangencia(DISCO, 21).r, 1) + '″ y ' +
  f(tangencia(DISCO, 22).r, 1) + '″ a cielo 21 y 22\n');

// ── Una galaxia: las dos curvas, punto a punto ──────────────────────────────
var iCurva = ARGS.indexOf('--curva');
if (iCurva >= 0) {
  var pc = perfil(galDe(ARGS[iCurva + 1])), Mc = +ARGS[iCurva + 2] || EQ.aumentos[0];
  var eqc = telescopio(EQ.D, Mc, EQ.F, EQ.p, EQ.T);
  console.log(pc.gal.nombre + ' · D = ' + EQ.D + ' mm, ' + Mc + '×, cielo ' + EQ.sqm + ', F = ' + EQ.F);
  console.log('  radio ′   área ′²   µ local   µ medio enc.   µlim Crumey   margen');
  for (var rc = pc.rModelo; rc > 5; rc /= 1.25) {
    var Ac = pc.areaArcmin2(rc), lim = muLimite(EQ.sqm, Ac, eqc);
    console.log('  ' + f(pc.rEq(rc)).padStart(7) + f(Ac, 1).padStart(10) + f(pc.mu(rc)).padStart(10) +
      f(pc.muEnc(rc)).padStart(15) + f(lim).padStart(14) + f(lim - pc.muEnc(rc)).padStart(9));
  }
  console.log('  margen > 0: la media encerrada supera el umbral de su área. Cruce: ' +
    f(pc.rEq(cruceCrumey(pc, EQ.sqm, eqc))) + '′ (modelo hasta ' + f(pc.rEq(pc.rModelo)) + '′)');
  return;
}

// ── 1. Anclas (prerregistro_ancla_m33_isofotas.md) ──────────────────────────
var veredictos = [];
function liston(id, ok, texto) {
  veredictos.push(ok);
  console.log('  ' + id + '  ' + (ok === null ? 'NO JUZGABLE' : ok ? 'PASA' : 'NO PASA') + '  ' + texto);
}
var crudas = leerIsofotas(), filas = filasM33(crudas);
var m33t = perfilTabla('M33 dV59', filas), m33lin = perfilTabla('M33 dV59 lineal', filas, true);
console.log('1 · Anclas · M33 sobre las isofotas de de Vaucouleurs 1959 (' + crudas.length +
  ' filas, B−V por región), ojo desnudo');

var coh = coherenciaIsofotas(crudas);
liston('L1', crudas.length === 17 && coh.d <= 0.05, 'coherencia de m(r): peor desvío ' + f(coh.d, 3) +
  ' mag en la isofota ' + coh.fila + ' (tolerancia 0,05)');

var expA = exponencial(6.06, 21.0, m33t.rMin, m33t.rModelo);
var expT = perfilTabla('exponencial muestreado', crudas.map(function (c) {
  var r = 60 * Math.sqrt(c[1] / Math.PI);
  return { A: c[1], muEnc: expA.muEnc(Math.min(Math.max(r, expA.rMin), expA.rModelo)), mu: expA.mu(r) };
}));
var bA = barrido(expA), bT = barrido(expT), dC1 = Math.abs(bA.recorrido - bT.recorrido);
var dR = Math.max.apply(null, bA.rs.map(function (r, i) { return Math.abs(r - bT.rs[i]); }));
var okC1 = dC1 <= 0.25 && dR <= 0.25 && !bA.extremo && !bT.extremo;
liston('C1', okC1, 'exponencial h = 6,06′: recorrido analítico ' + f(bA.recorrido) + '′, muestreado en las 17 áreas ' +
  f(bT.recorrido) + '′; diferencia ' + f(dC1) + '′, mayor desvío radio a radio ' + f(dR) + '′ (tolerancia 0,25′ en ambos)' +
  (bA.extremo || bT.extremo ? ' — máximo en un extremo' : ''));
console.log('        radios analítico / muestreado: ' + CIELOS.map(function (mu, i) {
  return f(expA.rEq(bA.ts[i].r)) + '/' + f(expT.rEq(bT.ts[i].r)); }).join('  '));

var t = tangencia(m33t, 21.83), rT = m33t.rEq(t.r), sbT = m33t.muEnc(t.r), extremo = enExtremo(m33t, t);
var vT = sbT - 2.5 * Math.log10(3600 * m33t.areaArcmin2(t.r));
liston('L2', !extremo && Math.abs(rT - 18.7) <= 0.5, 'radio de tangencia ' + f(rT) + '′ (Crumey 18,7′; tolerancia 0,5′)' +
  (extremo ? ' — máximo en un extremo de la tabla' : ''));
liston('L3', !extremo && Math.abs(sbT - 22.43) <= 0.05, 'brillo medio en el borde ' + f(sbT) + ' (Crumey 22,43; tolerancia 0,05)');
liston('L8', !extremo && Math.abs(t.F - 1.378) <= 0.02, 'F de tangencia ' + f(t.F, 3) + ' (Crumey 1,378; tolerancia 0,02)');
liston('L9', !extremo && Math.abs(vT - 5.93) <= 0.05, 'V dentro del borde ' + f(vT, 3) + ' (Crumey 5,93; tolerancia 0,05; derivado de L2 y L3)');

var bM = barrido(m33t);
var rectaF = function (mu) { return 0.5482 * mu - 10.585; };
var dF = bM.ts.map(function (tt, i) { return tt.F - rectaF(CIELOS[i]); });
var peorF = Math.max.apply(null, dF.map(Math.abs));
// El escalón de color deja un segundo máximo de F en 13′: la tangencia tiene que caer entre los nodos 836 y 1296.
var enLobulo = bM.ts.every(function (tt) { var A = m33t.areaArcmin2(tt.r); return A > 836 && A < 1296; });
liston('L7', !bM.extremo && enLobulo && peorF <= 0.04, 'F de tangencia frente a la recta de Crumey en cinco cielos: peor desvío ' +
  f(peorF, 3) + ' (tolerancia 0,04)' + (bM.extremo ? ' — máximo en un extremo' : '') +
  (enLobulo ? '' : ' — alguna tangencia fuera de 836 < A < 1296 arcmin²'));
console.log('        µsky / F tang. / F recta / desvío: ' + CIELOS.map(function (mu, i) {
  return f(mu) + ' ' + f(bM.ts[i].F, 3) + ' ' + f(rectaF(mu), 3) + ' ' + (dF[i] >= 0 ? '+' : '') + f(dF[i], 3); }).join(' · '));

var hs = telescopio(475, 157, 2.36, 5.08, 1 / 1.6);
var muInf = muLimite(21.83, 1e12, hs), coef = Math.pow(10, 0.4 * Q * (muInf - muLimite(21.83, 1, hs))) - 1;
liston('L5', Math.abs(muInf - 23.18) <= 0.01, 'Herschel 157×, asíntota µ∞ ' + f(muInf, 3) + ' (Crumey 23,18; tolerancia 0,01)');
liston('L6', Math.abs(coef - 0.468) <= 0.002, 'Herschel 157×, coeficiente de la Ec. 89 ' + f(coef, 4) + ' (Crumey 0,468; tolerancia 0,002)');

// Sin listón.
var rF = cruceCrumey(m33t, 21.83, ojoDesnudo(1.378)), tl = tangencia(m33lin, 21.83);
console.log('  sin listón:');
console.log('    cruce con F = 1,378  ' + (rF > 0 ? f(m33t.rEq(rF)) + '′, µ̄ ' + f(m33t.muEnc(rF)) : 'no hay cruce'));
console.log('    recorrido del radio con el cielo 21 → 22: ' + f(bM.recorrido) + '′ (Crumey 18,5–18,75′; criterio retirado, no se juzga)');
console.log('      radio ′ / SB borde: ' + CIELOS.map(function (mu, i) {
  var tt = bM.ts[i]; return f(m33t.rEq(tt.r)) + ' ' + f(m33t.muEnc(tt.r)); }).join(' · '));
var m33s = perfilTabla('M33 sin 23,30', filasM33(crudas.filter(function (c) { return c[0] !== 23.3; }))), ts = tangencia(m33s, 21.83);
console.log('    sin la fila 23,30    ' + f(m33s.rEq(ts.r)) + '′, borde ' + f(m33s.muEnc(ts.r)) + ', F ' + f(ts.F, 3) + ' (Crumey no la dibuja)');
var cA = 22, cB = 23.5;   // cielo en que F de tangencia = 2, por bisección
for (var it = 0; it < 30; it++) { var cM = (cA + cB) / 2; if (tangencia(m33t, cM).F < 2) cA = cM; else cB = cM; }
console.log('    cielo con F tang. = 2 ' + f(cA) + '  (Crumey 22,63; fuera del rango de la recta)');
console.log('    interpolación lineal ' + f(m33lin.rEq(tl.r)) + '′, F ' + f(tl.F, 3) + ' (cae en un nodo; no se juzga)');
var m33 = perfil(galDe('NGC 598')), tc = tangencia(m33, 21.83);
console.log('    Sérsic del catálogo  ' + f(m33.rEq(tc.r)) + '′, borde ' + f(m33.muEnc(tc.r)) + ', F ' + f(tc.F, 3) +
  '; recorrido ' + f(barrido(m33).recorrido) + '′');
console.log('    µ̄ catálogo − isofotas: ' + [15, 18, 21].map(function (rr) {
  return f(m33.muEnc(rr * 60 / Math.sqrt(m33.q)) - m33t.muEnc(rr * 60)) + ' mag a ' + rr + '′'; }).join(', '));
console.log('    M33 sobre las isofotas con el equipo del banco (D ' + EQ.D + ', cielo ' + EQ.sqm + ', φ = √2·' + EQ.F + '):');
EQ.aumentos.forEach(function (M) {
  var eq = telescopio(EQ.D, M, EQ.F, EQ.p, EQ.T), rl = cruceLocal(m33t, EQ.sqm, eq), rm = cruceCrumey(m33t, EQ.sqm, eq);
  function celdaT(r) { return !(r > 0) ? 'no se ve' : r >= m33t.rModelo * 0.999 ? 'fuera de tabla (> ' + f(m33t.rEq(m33t.rModelo), 1) + '′)' : f(m33t.rEq(r)) + '′'; }
  console.log('      ' + String(M).padStart(3) + '×  local ' + celdaT(rl) + '   media ' + celdaT(rm));
});
console.log('      (el tercero, con B−V fijo 0,55: local 16,4′ y 12,5′ a 60× y 158×; media 23,0′ a 158×)\n');

if (veredictos.some(function (v) { return v !== true; })) {
  if (!SIN_ANCLA) {
    console.error('ABORTA — algún listón del ancla no pasa. El banco no se mide.\n' +
      '  Para medirlo sin validar: node scripts/harness_cruce_crumey.js --sin-ancla');
    process.exit(1);
  }
  console.log('--sin-ancla: la tabla que sigue NO está validada contra el paper.\n');
}

// ── 2. Banco DSO: las galaxias de GOLDEN (el resto son nebulosas) y M33 ─────
var esGalaxia = {};
CAT.forEach(function (g) { esGalaxia[g[0]] = true; });
var BANCO = require('./lib_banco_dso.js')(R).GOLDEN.filter(function (n) { return esGalaxia[n]; }).concat('NGC 598');
console.log('2 · Borde del perfil de catálogo frente a Crumey (referencia: producción no pinta el perfil, ver 3) · D = ' + EQ.D + ' mm, cielo ' + EQ.sqm +
  ', T = ' + EQ.T + ', F = ' + EQ.F + ' (φ = √2·F)');
console.log('  radios circulares equivalentes en ′; «hoy» = borde del perfil liso con el umbral de producción; Δ respecto a él; «todo» = todo el modelo supera el umbral');
console.log('  galaxia     b/a  µ medio    ×  modelo    hoy  umbral  µlim   local     Δ′    Δ%    media     Δ′    Δ%');
function celda(p, r, hoy) {
  if (!(r > 0)) return '   no se ve' + ''.padStart(11);
  if (r >= p.rModelo) return '     todo' + ''.padStart(13);
  var d = p.rEq(r) - hoy, sg = d >= 0 ? '+' : '';
  return f(p.rEq(r)).padStart(8) + (sg + f(d)).padStart(7) + (sg + f(100 * d / hoy, 0)).padStart(5) + '%';
}
// la más difusa primero
BANCO.map(function (n) { return perfil(galDe(n)); })
  .sort(function (a, b) { return b.muEnc(b.gal.reArcsec) - a.muEnc(a.gal.reArcsec); })
  .forEach(function (p) {
    EQ.aumentos.forEach(function (M) {
      var cielo = cieloDe(M), eq = telescopio(EQ.D, M, EQ.F, EQ.p, EQ.T);
      var rHoy = bordeHoy(p, cielo), hoy = p.rEq(rHoy);
      console.log('  ' + p.gal.nombre.padEnd(10) + f(p.q).padStart(5) + f(p.muEnc(p.gal.reArcsec)).padStart(8) +
        String(M).padStart(5) + f(p.rEq(p.rModelo)).padStart(8) + f(hoy).padStart(7) +
        f(umbralProduccion(cielo, p.thetaInt)).padStart(8) + f(muLimite(EQ.sqm, p.areaArcmin2(rHoy), eq)).padStart(7) +
        celda(p, cruceLocal(p, EQ.sqm, eq), hoy) + celda(p, cruceCrumey(p, EQ.sqm, eq), hoy));
    });
  });
console.log('  µ medio = brillo medio dentro de r_e. umbral = el de producción; µlim = el de Crumey para el área del borde de hoy.');
console.log('  µlim < umbral: Crumey es más estricto en ese borde.');

// ── 3. Borde del parche PS1 pintado (criterio 3 de #346) ────────────────────
// Regla: prerregistro_ancla_m33_isofotas.md, segunda enmienda. Camino de
// producción (ps1LeerTextura → montar → ps1PintarParche), como
// scripts/test_golden_difusas.js. `--controles` se para tras los dos controles, sin pintar imagen.
require(path.join(RAIZ, 'resources', 'js', 'bitacora-png16.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'dso-texturas-datos.js'));
var P = require('./lib_parche_produccion.js')(R);
var FIXT = path.join(__dirname, 'fixtures', 'dso'), GAIA = path.join(__dirname, 'fixtures', 'gaia');
var BASE = 'https://textura-local/dso/';
PS1.texturasUrl = BASE;
global.fetch = function (url) {
  var ruta = path.join(FIXT, String(url).slice(BASE.length));
  if (!fs.existsSync(ruta)) return Promise.resolve({ ok: false, status: 404 });
  var b = fs.readFileSync(ruta);
  return Promise.resolve({
    ok: true, status: 200,
    arrayBuffer: function () { return Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); },
    json: function () { return Promise.resolve(JSON.parse(b.toString('utf8'))); }
  });
};
function texturaDe(gal) {
  var fila = PS1.ps1FilaTextura(gal.nombre), notas = {};
  if (!fila || fila[1] !== 'imagen') return Promise.reject(new Error('sin textura de ' + gal.nombre));
  var base = BASE + PS1.ps1IdTextura(gal.nombre) + '.' + fila[2];
  return PS1.ps1LeerTextura(base + '.png', base + '.json', notas).then(function (F) {
    if (!F) throw new Error('textura ilegible (' + (notas.motivo || '?') + '): ' + gal.nombre);
    return F;
  });
}
function leerGaia(fich) {
  return fs.readFileSync(path.join(GAIA, fich), 'utf8').trim().split('\n').slice(1)
    .map(function (l) { var t = l.split(','); return [parseFloat(t[0]), parseFloat(t[1]), parseFloat(t[2])]; });
}
var PINTADAS = [['NGC 5457', 'gaia_ngc5457.csv'], ['NGC 3031', 'gaia_ngc3031.csv'],
                ['NGC 5194', 'gaia_ngc5194.csv'], ['NGC 4594', 'gaia_ngc4594.csv']];
var LIENZO = 1024, ANILLO = 2, MARGEN = 4;

['haloExtrapolado', 'confianzaLocalNaN', 'opacidadInternaEscena'].forEach(function (b) {
  if (PS1.cfg[b]) { console.error('ABORTA: PS1.cfg.' + b + ' encendida; la regla declarada no la cubre'); process.exit(1); }
});

/* Anillos elípticos de 2 px (q y PA del catálogo). `pintado(i, norte, este)`
   con norte y este en px del lienzo; `dentro(norte, este)` = cae en el parche.
   Devuelve bordes en px de semieje mayor. */
function anillos(q, paGrados, pintado, dentro) {
  var c = LIENZO / 2, pa = paGrados * Math.PI / 180, cs = Math.cos(pa), sn = Math.sin(pa);
  var n = Math.floor(c / ANILLO), tot = new Float64Array(n), pin = new Float64Array(n), fuera = new Uint8Array(n);
  for (var y = 0; y < LIENZO; y++) for (var x = 0; x < LIENZO; x++) {
    var norte = -(y - c), este = -(x - c);
    var eje = norte * cs + este * sn, tra = -norte * sn + este * cs;
    var k = Math.floor(Math.sqrt(eje * eje + (tra / q) * (tra / q)) / ANILLO);
    if (k >= n) continue;
    tot[k]++;
    if (pintado(y * LIENZO + x, norte, este)) pin[k]++;
    if (dentro && !dentro(norte, este)) fuera[k] = 1;
  }
  function borde(fr) { for (var k = n - 1; k >= 0; k--) if (tot[k] && pin[k] / tot[k] >= fr) return (k + 1) * ANILLO; return 0; }
  var hueco = 0; while (hueco < n && tot[hueco] && pin[hueco] / tot[hueco] >= 0.5) hueco++;
  var s = 0; while (s < n && !fuera[s]) s++;
  return { b50: borde(0.5), b25: borde(0.25), b75: borde(0.75), hueco: hueco * ANILLO, s: s * ANILLO };
}

function filaPintada(nombre, csv, F, M) {
  var gal = P.galDeFila(CAT.filter(function (g) { return g[0] === nombre; })[0]);
  var p = perfil(galDe(nombre)), cielo = cieloDe(M);
  var mlim = R.magLimite({ apertura: EQ.D, aumentos: M, sqm: EQ.sqm, pupilaOjo: EQ.p });
  var parche = P.montar(F, gal, leerGaia(csv), CAT, mlim);
  if (Math.abs(parche.thetaIntArcmin - p.thetaInt) > 1e-9) {
    console.error('ABORTA: θ del parche ' + parche.thetaIntArcmin + ' ≠ θ del perfil ' + p.thetaInt + ' (' + nombre + ')');
    process.exit(1);
  }
  var umbral = umbralProduccion(cielo, p.thetaInt), rHoy = bordeHoy(p, cielo);
  var lado = Math.max(2.6 * rHoy / 60, 1.1 * parche.ladoArcmin), pxAs = LIENZO / (lado * 60);
  var a = parche.afin;
  function dentro(norte, este) {       // norte, este en px del lienzo → píxel del parche
    var e = este / pxAs, nn = norte / pxAs, x = a.cx + a.xe * e + a.xn * nn, y = a.cy + a.ye * e + a.yn * nn;
    return x >= 0 && x <= parche.ancho - 1 && y >= 0 && y <= parche.alto - 1;
  }
  function modelo(i, norte, este) {
    var fl = PS1.ps1FlujoModelo(parche.comps, gal.pa, norte / pxAs, este / pxAs);
    return fl > 0 && -2.5 * Math.log10(fl) < umbral;
  }
  function pintar(pc) {
    var difuso = new Float32Array(LIENZO * LIENZO);
    PS1.ps1PintarParche(difuso, pc, { ra0: gal.ra, dec0: gal.dec, arcmin: lado, size: LIENZO, cielo: cieloDe(M), apertura: EQ.D });
    return anillos(gal.ba, gal.pa, function (i) { return difuso[i] > 0; }, dentro);
  }
  function copia(datos, mordida) {
    var c = Object.assign({}, parche, { datos: datos, halo: Object.assign({}, parche.halo, { mordida: mordida }) });
    delete c.psfDatos; delete c.psfD; delete c.repuesto; delete c.repD;
    return c;
  }
  return {
    nombre: nombre, M: M, p: p, q: gal.ba, pxAs: pxAs, lado: lado, umbral: umbral, rHoy: rHoy,
    mordida: !!(parche.halo && parche.halo.mordida),
    refLibre: anillos(gal.ba, gal.pa, modelo, dentro),
    refParche: anillos(gal.ba, gal.pa, function (i, n, e) { return dentro(n, e) && modelo(i, n, e); }, dentro),
    medidor: function () { return pintar(copia(new Float32Array(parche.ancho * parche.alto).fill(NaN), true)); },
    regimen: function () { return pintar(copia(PS1.ps1PerfilEnParche(parche.comps, gal.pa, parche.ancho, parche.alto, a), false)); },
    imagen: function () { return pintar(copia(parche.datos, parche.halo && parche.halo.mordida)); }
  };
}

Promise.all(PINTADAS.map(function (o) {
  return texturaDe(P.galDeFila(CAT.filter(function (g) { return g[0] === o[0]; })[0]));
})).then(function (Fs) {
  var filas3 = [];
  PINTADAS.forEach(function (o, i) { EQ.aumentos.forEach(function (M) { filas3.push(filaPintada(o[0], o[1], Fs[i], M)); }); });
  function am(r, px) { return f(r.p.rEq(px / r.pxAs)); }      // px de semieje → ′ circular equivalente

  console.log('');
  console.log('3 · Borde del parche PS1 pintado · lienzo ' + LIENZO + ' px, anillos de ' + ANILLO + ' px, fracción 0,5');
  console.log('3a · Controles (no ven la imagen). Radios en px de semieje mayor.');
  console.log('  galaxia       ×  px/″   s(parche)  ref.libre  Δ hoy%  medidor  banda   ref.parche  régimen  banda');
  var okC = true;
  filas3.forEach(function (r) {
    var m = r.medidor(), g = r.regimen();
    var bM = MARGEN + 0.01 * r.refLibre.b50, bG = MARGEN + 0.03 * r.refParche.b50;
    var okM = Math.abs(m.b50 - r.refLibre.b50) <= bM, okG = Math.abs(g.b50 - r.refParche.b50) <= bG;
    okC = okC && okM && okG;
    console.log('  ' + r.nombre.padEnd(10) + String(r.M).padStart(5) + f(r.pxAs, 3).padStart(7) + String(r.refLibre.s).padStart(10) +
      String(r.refLibre.b50).padStart(11) + f(100 * (r.refLibre.b50 / r.pxAs - r.rHoy) / r.rHoy, 1).padStart(8) +
      String(m.b50).padStart(9) + ('±' + f(bM, 1)).padStart(7) + (okM ? ' PASA' : ' FALLA') +
      String(r.refParche.b50).padStart(8) + String(g.b50).padStart(9) + ('±' + f(bG, 1)).padStart(7) + (okG ? ' PASA' : ' FALLA') +
      (r.refParche.b50 >= r.refParche.s - MARGEN ? '  (referencia recortada)' : ''));
  });
  if (!okC) { console.error('ABORTA: falla un control del medidor; no se pinta ninguna imagen'); process.exit(1); }
  if (ARGS.indexOf('--controles') >= 0) return;

  console.log('3b · Imagen pintada frente a Crumey. Radios circulares equivalentes en ′.');
  console.log('  galaxia       ×  umbral  Sérsic  pintado   a 0,25   a 0,75  1.er hueco  parche  estado                 local    Δ′    Δ%   media    Δ′    Δ%');
  filas3.forEach(function (r) {
    var im = r.imagen(), eq = telescopio(EQ.D, r.M, EQ.F, EQ.p, EQ.T), lim = LIENZO / 2 - MARGEN;
    var bordes = [im.b50, im.b25, im.b75], estado;
    if (bordes.some(function (b) { return b >= lim; })) estado = 'NO JUZGABLE (lienzo)';
    else if (!im.b50) estado = 'no se pinta';
    else if (bordes.some(function (b) { return b >= im.s - MARGEN; })) estado = 'RECORTADA POR EL PARCHE';
    else if (Math.abs(im.hueco - im.b50) > MARGEN) estado = 'borde no conexo';
    else if (Math.abs(im.b25 - im.b50) >= 0.2 * im.b50 || Math.abs(im.b75 - im.b50) >= 0.2 * im.b50) estado = 'borde mal definido';
    else estado = 'borde de umbral';
    var pint = r.p.rEq(im.b50 / r.pxAs), cota = estado === 'RECORTADA POR EL PARCHE' ? '≥' : ' ';
    function dif(rc) {
      if (!(rc > 0)) return '  no se ve' + ''.padStart(9);
      if (rc >= r.p.rModelo) return '    todo' + ''.padStart(11);
      var d = r.p.rEq(rc) - pint, sg = d >= 0 ? '+' : '';
      return f(r.p.rEq(rc)).padStart(8) + (sg + f(d)).padStart(7) + (sg + f(100 * d / pint, 0)).padStart(5) + '%';
    }
    console.log('  ' + r.nombre.padEnd(10) + String(r.M).padStart(5) + f(r.umbral).padStart(8) + f(r.p.rEq(r.rHoy)).padStart(8) +
      (cota + f(pint)).padStart(9) + am(r, im.b25).padStart(9) + am(r, im.b75).padStart(9) + am(r, im.hueco).padStart(12) +
      am(r, im.s).padStart(8) + '  ' + estado.padEnd(23) +
      (im.b50 ? dif(cruceLocal(r.p, EQ.sqm, eq)) + dif(cruceCrumey(r.p, EQ.sqm, eq)) : '') + (r.mordida ? '  [mordida]' : ''));
  });
  console.log('  Sérsic = borde del perfil liso del catálogo (referencia; producción no lo pinta). parche = mayor elipse de catálogo que cabe en el parche.');
  console.log('  Δ = cruce de Crumey (sobre el perfil del catálogo) menos borde pintado. «≥» = cota: el borde lo pone el canto del parche.');
}).catch(function (e) { console.error('ABORTA: ' + e.message); process.exit(1); });
