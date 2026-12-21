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
     hoy      µ local del modelo = umbral constante de producción
              (sbUmbralContraste con ps1ThetaIntDeGal).
     µlim     umbral de Crumey para el área que encierra ese borde: la
              comparación directa con la predicción del ticket («el umbral por
              radio es más estricto en el borde»).
     local    mayor radio donde el µ LOCAL supera el umbral de Crumey de su
              área encerrada: la regla por radio aplicada al píxel.
     media    mayor radio donde el µ MEDIO encerrado supera ese mismo umbral:
              el método de Crumey tal cual (Ec. 84, φ = √2·F).

   Anclas que abortan (tolerancias fijadas antes de la primera corrida; van en
   el mismo commit que la medida, así que git no puede probar ese orden):
   - la curva umbral reproduce el punto publicado de M33 (µlim 22,43 en 18,7′
     con cielo 21,83 y F = 1,378; asíntotas 24,59 y 6,59), a 0,01 mag;
   - M33 con el perfil del catálogo: radio de tangencia 18,7′ ± 2′ y brillo de
     borde 22,43 ± 0,15;
   - barrido de cielo 21 → 22 (paper: 18,5–18,75′): recorrido ≤ 0,5′.
   Las dos últimas FALLAN con el Sérsic del catálogo y el harness aborta, como
   pide el ticket. `--sin-ancla` sigue adelante y mide el banco igualmente: esa
   tabla no está validada contra el paper. La tangencia de un disco uniforme
   (añadida tras ver fallar el barrido) comprueba solo la rutina de búsqueda.

   Uso: node scripts/harness_cruce_crumey.js [--sin-ancla]
        node scripts/harness_cruce_crumey.js --curva "NGC 5457" [aumentos]  */
'use strict';
var path = require('path');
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
  tangencia: tangencia, bordeHoy: bordeHoy };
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

// ── 1. M33 a ojo desnudo ────────────────────────────────────────────────────
var m33 = perfil(galDe('NGC 598'));
var rF = cruceCrumey(m33, 21.83, ojoDesnudo(1.378));
var t = tangencia(m33, 21.83);
var rT = m33.rEq(t.r), sbT = m33.muEnc(t.r);
var okM33 = Math.abs(rT - 18.7) <= 2 && Math.abs(sbT - 22.43) <= 0.15;
console.log('1 · M33 a ojo desnudo, cielo 21,83, perfil de Sérsic del catálogo');
console.log('  luz del modelo      ' + f(-2.5 * Math.log10(m33.luzTotal)) + ' mag integrada (catálogo ' + f(m33.gal.magV) + ')');
console.log('  con F = 1,378       ' + (rF > 0 ? 'cruce en ' + f(m33.rEq(rF)) + '′' : 'no hay cruce: no se ve'));
console.log('  F de tangencia      ' + f(t.F, 3) + '   (Crumey 1,378)');
console.log('  radio visible       ' + f(rT) + '′  (Crumey 18,7′; tolerancia 2′)');
console.log('  SB medio en borde   ' + f(sbT) + '   (Crumey 22,43; tolerancia 0,15)');
console.log('  ' + (okM33 ? 'PASA' : 'NO PASA') + '\n');

// ── 2. Barrido de cielo ─────────────────────────────────────────────────────
console.log('2 · Barrido de cielo 21 → 22 (Crumey: 18,5–18,75′; SB de borde 22,41–22,44)');
console.log('  µsky   F tang.  radio ′   SB borde');
var radios = [];
for (var mu = 21; mu <= 22.001; mu += 0.25) {
  var tt = tangencia(m33, mu);
  radios.push(m33.rEq(tt.r));
  console.log('  ' + f(mu) + '  ' + f(tt.F, 3).padStart(6) + '  ' + f(m33.rEq(tt.r)).padStart(7) + '   ' + f(m33.muEnc(tt.r)));
}
var recorrido = Math.max.apply(null, radios) - Math.min.apply(null, radios), okBarrido = recorrido <= 0.5;
console.log('  recorrido del radio: ' + f(recorrido) + '′ (tolerancia 0,5′) — ' + (okBarrido ? 'PASA' : 'NO PASA') + '\n');

if (!(okM33 && okBarrido)) {
  if (!SIN_ANCLA) {
    console.error('ABORTA — M33 con el perfil del catálogo no reproduce el paper. El banco no se mide.\n' +
      '  Para medirlo sin validar: node scripts/harness_cruce_crumey.js --sin-ancla');
    process.exit(1);
  }
  console.log('--sin-ancla: la tabla que sigue NO está validada contra el paper.\n');
}

// ── 3. Banco DSO: las galaxias de GOLDEN (el resto son nebulosas) y M33 ─────
var esGalaxia = {};
CAT.forEach(function (g) { esGalaxia[g[0]] = true; });
var BANCO = require('./lib_banco_dso.js')(R).GOLDEN.filter(function (n) { return esGalaxia[n]; }).concat('NGC 598');
console.log('3 · Borde pintado hoy frente a Crumey · D = ' + EQ.D + ' mm, cielo ' + EQ.sqm +
  ', T = ' + EQ.T + ', F = ' + EQ.F + ' (φ = √2·F)');
console.log('  radios circulares equivalentes en ′; Δ respecto a hoy; «todo» = todo el modelo supera el umbral');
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
