#!/usr/bin/env node
/* Dónde cae el cruce de Crumey en las galaxias del banco (#346).

   Crumey (2014, §3.1, Fig. 12) no juzga un halo punto a punto: traza el brillo
   superficial MEDIO encerrado frente al ÁREA encerrada y busca dónde esa curva
   cruza la curva umbral, que depende del área (Ec. 60 a ojo desnudo, Ec. 84 con
   telescopio). El render juzga cada píxel contra UN umbral por galaxia
   (ps1PintarParche: θ de la galaxia entera). Este harness mide cuánto se
   separan los dos bordes. No cambia ninguna línea de producción: importa el
   render y el modelo de Sérsic tal cual (ADR 0008) y solo los lee.

   Tres bordes por galaxia y aumento, todos como radio circular equivalente
   (r·√(b/a)), que es como da Crumey el de M33:
     hoy     µ(r) del modelo = sbUmbralContraste(ctxFotometrico(cielo, θint)),
             el umbral constante con que pinta producción.
     Crumey  cruce exterior de µ_enc(A) con la Ec. 84, φ = FT·F = √2·2.
     H2c/A   cruce exterior de µ_enc(A) con la ley de PRODUCCIÓN evaluada con
             θ = diámetro del área encerrada. Separa la REGLA (por radio frente
             a por galaxia) del NIVEL de la ley (Crumey frente a H2c).

   Declarado ANTES de medir:
   - Aborta si la curva umbral no reproduce el punto publicado de M33 (µlim
     22,43 en el radio 18,7′ con cielo 21,83 y F = 1,378; asíntotas 24,59 y
     6,59), a 0,01 mag.
   - El perfil de M33 es el Sérsic del catálogo (RC3), no las isofotas que usó
     Crumey. Su radio de tangencia se compara con 18,7′ ± 2′ y su brillo de
     borde con 22,43 ± 0,15; el resultado se imprime como PASA / NO PASA y no
     aborta, porque un NO PASA aquí mide el perfil, no las ecuaciones.
   - Barrido de cielo 21 → 22 (el paper da 18,5–18,75′): el radio de tangencia
     no puede moverse más de 0,5′ en todo el barrido, o aborta.

   Enmienda tras la primera corrida (2026-12-21), con la tolerancia intacta: el
   barrido dio 1,24′ y abortó antes de medir el banco. Un disco uniforme, cuya
   tangencia cae en su borde por construcción, sitúa la rutina a 0,1″, y el
   recorrido sigue en ~1′ con cualquier r_e: es propiedad del perfil
   exponencial, no un fallo de las ecuaciones. El disco uniforme pasa a ser el
   test que aborta y el barrido se informa como NO PASA sin abortar.

   Uso: node scripts/harness_cruce_crumey.js */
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
  // Disco uniforme de 10′: µ_enc es plano hasta el borde y cae con el área
  // después, así que la tangencia cae en el borde sea cual sea el cielo.
  var disco = { areaArcmin2: function (r) { return Math.PI * r * r / 3600; },
                muEnc: function (r) { return 22 + (r > 600 ? 5 * Math.log10(r / 600) : 0); } };
  [21, 22].forEach(function (mu) {
    var rt = tangencia(disco, mu).r;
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
  var comps = PS1.ps1ComponentesSersic(gal), q = gal.ba, Ftot = Math.pow(10, -0.4 * gal.magV);
  var nDisco = (gal.n > 0.1) ? gal.n : 1;
  return {
    gal: gal, q: q, thetaInt: PS1.ps1ThetaIntArcmin(comps, q),
    // µ local sobre el semieje mayor r (″)
    mu: function (r) { return -2.5 * Math.log10(PS1.ps1FlujoModelo(comps, 0, r, 0)); },
    areaArcmin2: function (r) { return Math.PI * r * r * q / 3600; },
    /* µ medio dentro de la elipse de semieje mayor r.
       shortcut: el bulbo (≤ 30 % de la luz, r_e·0,2) se integra en la elipse
       del disco aunque su b/a sea otro; subirlo a integral 2D si el cruce cae
       dentro de 2 r_e del bulbo. */
    muEnc: function (r) {
      var L = Ftot * ((1 - gal.bt) * PS1.ps1FraccionLuz(nDisco, r / gal.reArcsec) +
                      gal.bt * PS1.ps1FraccionLuz(4, r / (gal.reArcsec * 0.2)));
      return -2.5 * Math.log10(L / (Math.PI * r * r * q));
    },
    rEq: function (r) { return r * Math.sqrt(q) / 60; }     // ′, circular equivalente
  };
}

/* Mayor r (″) con margen(r) > 0, o 0 si no lo hay en ningún radio. Barrido
   logarítmico de fuera adentro y bisección del cambio de signo. */
var R_MIN = 1, R_MAX = 36000, PASOS = 2000;
function bordeExterior(margen) {
  var k = Math.pow(R_MIN / R_MAX, 1 / PASOS), fuera = R_MAX;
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
function cruceCrumey(p, muSky, eq) {
  return bordeExterior(function (r) { return muLimite(muSky, p.areaArcmin2(r), eq) - p.muEnc(r); });
}
/* F de tangencia: el mayor F con el que la galaxia aún se ve, y el radio donde
   toca la curva. Es como define Crumey el tamaño visible de M33 (F = 1,378). */
function tangencia(p, muSky) {
  var eq = ojoDesnudo(1), mejor = { F: 0, r: 0 };
  for (var i = 0; i <= PASOS * 4; i++) {
    var r = R_MAX * Math.pow(R_MIN / R_MAX, i / (PASOS * 4));
    var F = Math.pow(10, 0.4 * (muLimite(muSky, p.areaArcmin2(r), eq) - p.muEnc(r)));
    if (F > mejor.F) mejor = { F: F, r: r };
  }
  return mejor;
}

// ── Producción: el umbral con que se pinta hoy, y la misma ley por área ──────
function umbralProduccion(cielo, thetaArcmin) {
  return R.sbUmbralContraste(R.ctxFotometrico(cielo, thetaArcmin));
}
function bordeHoy(p, cielo) {
  var umbral = umbralProduccion(cielo, p.thetaInt);
  return bordeExterior(function (r) { return umbral - p.mu(r); });
}
function cruceH2cPorArea(p, cielo) {
  return bordeExterior(function (r) { return umbralProduccion(cielo, 2 * p.rEq(r)) - p.muEnc(r); });
}

module.exports = { contrasteUmbral: contrasteUmbral, muLimite: muLimite, ojoDesnudo: ojoDesnudo,
  telescopio: telescopio, perfil: perfil, galDe: galDe, cruceCrumey: cruceCrumey, tangencia: tangencia,
  bordeHoy: bordeHoy, cruceH2cPorArea: cruceH2cPorArea, autotestCurva: autotestCurva };
if (require.main !== module) return;

C.autotest();
autotestCurva();
console.log('autotest: OK (ecuaciones de #339, punto de M33 sobre la curva umbral y tangencia de un disco uniforme)\n');
function f(x, d) { return x.toFixed(d == null ? 2 : d); }

// ── 1. M33 a ojo desnudo: tangencia con nuestro perfil ──────────────────────
var m33 = perfil(galDe('NGC 598'));
var t = tangencia(m33, 21.83);
var rT = m33.rEq(t.r), sbT = m33.muEnc(t.r);
var okM33 = Math.abs(rT - 18.7) <= 2 && Math.abs(sbT - 22.43) <= 0.15;
console.log('1 · M33 a ojo desnudo, cielo 21,83, perfil de Sérsic del catálogo');
console.log('  F de tangencia      ' + f(t.F, 3) + '   (Crumey 1,378)');
console.log('  radio visible       ' + f(rT) + '′  (Crumey 18,7′; tolerancia 2′)');
console.log('  SB medio en borde   ' + f(sbT) + '   (Crumey 22,43; tolerancia 0,15)');
console.log('  magnitud visible    ' + f(sbT - 2.5 * Math.log10(m33.areaArcmin2(t.r) * 3600)) + '   (Crumey 5,93)');
console.log('  ' + (okM33 ? 'PASA' : 'NO PASA') + ': el perfil del catálogo ' + (okM33 ? 'reproduce' : 'no reproduce') +
  ' el borde publicado\n');

// ── 2. Barrido de cielo: el radio de tangencia casi no depende del cielo ─────
console.log('2 · Barrido de cielo 21 → 22 (Crumey: 18,5–18,75′; SB de borde 22,41–22,44)');
console.log('  µsky   F tang.  radio ′   SB borde');
var radios = [];
for (var mu = 21; mu <= 22.001; mu += 0.25) {
  var tt = tangencia(m33, mu);
  radios.push(m33.rEq(tt.r));
  console.log('  ' + f(mu) + '  ' + f(tt.F, 3).padStart(6) + '  ' + f(m33.rEq(tt.r)).padStart(7) + '   ' + f(m33.muEnc(tt.r)));
}
var recorrido = Math.max.apply(null, radios) - Math.min.apply(null, radios);
console.log('  recorrido del radio: ' + f(recorrido) + '′ (tolerancia 0,5′) — ' + (recorrido <= 0.5 ? 'PASA' : 'NO PASA') + '\n');

// ── 3. Banco DSO: borde de hoy frente al cruce, dos aumentos por objeto ─────
var EQ = { D: 300, sqm: 21.5, p: 7, T: 0.8, F: 2, aumentos: [60, 158] };
// Las galaxias de GOLDEN (scripts/lib_banco_dso.js; el resto son nebulosas) y M33, el ancla.
var BANCO = ['NGC 5457', 'NGC 5194', 'NGC 3031', 'NGC 4594', 'NGC 598'];
console.log('3 · Borde pintado hoy frente al cruce · D = ' + EQ.D + ' mm, cielo ' + EQ.sqm +
  ', T = ' + EQ.T + ', F = ' + EQ.F + ' (φ = √2·F)');
console.log('  radios circulares equivalentes en ′; Δ = cruce − hoy');
console.log('  galaxia     b/a   µ medio   ×    hoy   Crumey     Δ′     Δ%   H2c/A     Δ′     Δ%');
function celda(r, hoy) {
  if (!(r > 0)) return '  no se ve' + ''.padStart(13);
  return f(r).padStart(8) + ((r - hoy >= 0 ? '+' : '') + f(r - hoy)).padStart(8) +
    ((r - hoy >= 0 ? '+' : '') + f(100 * (r - hoy) / hoy, 0)).padStart(6) + '%';
}
// la más difusa primero
BANCO.map(function (n) { return perfil(galDe(n)); })
  .sort(function (a, b) { return b.muEnc(b.gal.reArcsec) - a.muEnc(a.gal.reArcsec); })
  .forEach(function (p) {
    EQ.aumentos.forEach(function (M) {
      var cielo = { pupilaSalida: EQ.D / M, pupilaOjo: EQ.p, sqm: EQ.sqm, aumentos: M, transmision: EQ.T };
      var hoy = p.rEq(bordeHoy(p, cielo));
      var cr = p.rEq(cruceCrumey(p, EQ.sqm, telescopio(EQ.D, M, EQ.F, EQ.p, EQ.T)));
      var h2 = p.rEq(cruceH2cPorArea(p, cielo));
      console.log('  ' + p.gal.nombre.padEnd(10) + f(p.q).padStart(5) + f(p.muEnc(p.gal.reArcsec)).padStart(9) +
        String(M).padStart(5) + (hoy > 0 ? f(hoy) : 'no').padStart(7) + celda(cr, hoy) + celda(h2, hoy));
    });
  });
console.log('  µ medio = brillo medio dentro de r_e. b/a < 0,14 queda fuera del dominio de Crumey (Lamar 1948).');
