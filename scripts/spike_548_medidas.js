#!/usr/bin/env node
'use strict';
/* Medidas del ADR 0043 (#548): qué representan el brillo y el tamaño de una
   estrella al cambiar de ocular. Usa el arnés de #544 (render de producción
   sobre el lienzo software, igual que Chrome a ±0,5 %), sin tocar el módulo.

   node scripts/spike_548_medidas.js apertura  → I1 con el arnés: misma M, 200 frente a 400 mm (ley A y rama B)
   node scripts/spike_548_medidas.js fwhm      → FWHM dibujada frente a la física, y ΣF con el radio
   node scripts/spike_548_medidas.js aureola   → prototipo de la ley de #666 (radio de la aureola)
   node scripts/spike_548_medidas.js suelo     → SB_SUELO_PINTADO y el pico a mucho aumento

   Dos marcos (ADR 0006): ΣF/Fref es LINEAL (capa, antes de pintarFot); Σ pant.
   es PANTALLA (DN − fondo tras pintarFot). Ninguna columna los mezcla. */

var H = require('./harness_auditoria_estrellas.js');
var R = global.window.BitacoraGaiaRender, CFG = R.config;

function t(x, n) { return (typeof x === 'number' && isFinite(x)) ? x.toFixed(n == null ? 2 : n) : '—'; }
function fila(cols) { return '| ' + cols.join(' | ') + ' |'; }
function cab(cols) { console.log(fila(cols)); console.log(fila(cols.map(function () { return '---'; }))); }

/* Criterio 2: a igual aumento, más apertura pinta la estrella más brillante.
   Mismo ocular y focal ×2 con D ×2 → la misma M y la misma f/D. */
function apertura() {
  console.log('I1 con el arnés de #544: misma M (f/D = 6), 200 mm/1200 frente a 400 mm/2400, sqm 21, P_eye 7, T 0,8, AFOV 68°, 720 px.\n');
  try { [false, true].forEach(function (ramaB) {
    CFG.alfaPorFlujo = ramaB;
    console.log((ramaB ? 'Rama B (CFG.alfaPorFlujo = true, descartada en el ADR 0018)' : 'Ley A (producción)') + '\n');
    cab(['g', 'f_e 200', 'M', 'alfa 200', 'alfa 400', 'ΣF/Fref 200', 'ΣF/Fref 400', '×ΣF 400/200', 'Σ pant. 200', 'Σ pant. 400', '×Σ pant. 400/200']);
    [6, 10, 12.5].forEach(function (g) {
      [25, 12, 6].forEach(function (fe) {
        var a = H.medir({ D: 200, f: 1200, fe: fe, g: g });
        var b = H.medir({ D: 400, f: 2400, fe: 2 * fe, g: g });
        console.log(fila([g, fe, t(a.M, 0), t(a.plan.alfa, 3), t(b.plan.alfa, 3), t(a.lineal.sumaF, 0), t(b.lineal.sumaF, 0),
          '×' + t(b.lineal.sumaF / a.lineal.sumaF, 2), t(a.pantalla.suma, 0), t(b.pantalla.suma, 0), '×' + t(b.pantalla.suma / a.pantalla.suma, 2)]));
      });
    });
    console.log('');
  }); } finally { CFG.alfaPorFlujo = false; }
}

/* Criterio 3: desde qué radio físico manda la física. FWHM física de #551:
   M·√((1,03λ/D)² + seeing²), λ = 550 nm, seeing = CFG.seeingArcsec. */
function fwhm() {
  var equipos = [{ D: 70, f: 700, fes: [10, 5, 3, 2.1, 1.5, 1.2, 1, 0.7] }, { D: 200, f: 1200, fes: [12, 6, 2.5, 1.8, 1.2] }];
  console.log('FWHM dibujada frente a la física. g 6 y 10, centro, sin araña; P_eye 7, T 0,8, sqm 21, AFOV 68°, 720 px.');
  console.log('fís./suelo = término físico de radioEstrella / sueloEstrella. FWHM física en px de lienzo.\n');
  cab(['D', 'g', 'f_e', 'M', 'mlim', 'suelo (px)', 'físico (px)', 'fís./suelo', 'Rtot', 'FWHM física (px)', 'FWHM lineal (px)', 'lineal/física', 'FWHM pant. (px)', 'pant./física', 'ΣF/Fref']);
  equipos.forEach(function (e) { [6, 10].forEach(function (g) {
    e.fes.forEach(function (fe) {
      var m = H.medir({ D: e.D, f: e.f, fe: fe, g: g });
      // El suelo (con el blur del plan) sale de Rtot y el físico: radioEstrella los suma en cuadratura.
      var fisico = R.radioImagenEstelar(e.D) * H.REF.size / (m.arcmin * 60);
      var suelo = Math.sqrt(Math.max(0, m.plan.Rtot * m.plan.Rtot - fisico * fisico));
      var airy = 1.03 * 550e-9 / (e.D / 1000) * 206264.8;
      var fwFis = Math.sqrt(airy * airy + CFG.seeingArcsec * CFG.seeingArcsec) * H.REF.size / (m.arcmin * 60);
      console.log(fila([e.D, g, fe, t(m.M, 0), t(m.mlim), t(suelo), t(fisico), t(fisico / suelo), t(m.plan.Rtot), t(fwFis),
        t(m.lineal.fwhmPx), t(m.lineal.fwhmPx / fwFis), t(m.pantalla.fwhmPx), t(m.pantalla.fwhmPx / fwFis), t(m.lineal.sumaF, 0)]));
    });
  }); });
}

/* Criterios 6 y 7: prototipo de la ley de #666 sin tocar el módulo. Ra sale de
   CFG.aureolaRadio · escala, así que basta fijar CFG.aureolaRadio por estrella.
   La compresión se hace en unidades de CFG.aureolaRadio (px de un lienzo de
   720 px con AFOV escalaMagAfov): así no depende del tamaño del lienzo ni del
   AFOV, igual que el resto del dibujo. */
function radioAureolaRef(g, D, umbral) {
  var base = CFG.aureolaRadio;
  var exceso = CFG.aureolaAlfaK * Math.pow(D / CFG.aureolaAperturaRef, 2) * Math.pow(10, -0.4 * g) / CFG.aureolaAlfaMax;
  if (!(exceso > 1)) return base;
  var r = base * Math.sqrt(exceso);
  if (!(umbral != null) || r <= umbral) return r;
  return umbral + 2 * (Math.sqrt(1 + r - umbral) - 1);
}
function aureola() {
  var base = CFG.aureolaRadio, gs = [-1.5, 0, 1, 2, 3, 4, 6], fes = [40, 12, 2.5];
  var umbrales = [{ n: 'hoy (sin crecer)', u: 'hoy' }, { n: 'sin compresión', u: null }, { n: 'umbral 21 (1,5·base)', u: 21 },
                  { n: 'umbral 28 (2·base)', u: 28 }, { n: 'umbral 42 (3·base)', u: 42 }];
  console.log('Prototipo de #666: r = aureolaRadio·√exceso, compresión f(r) = u + 2(√(1 + r − u) − 1) por encima de u.');
  console.log('r y u en unidades de CFG.aureolaRadio (px de lienzo a 720 px y AFOV ' + CFG.escalaMagAfov + '°); Ra = f(r)·escala, escala = '
    + t(R.escalaEstrellas(H.REF.afov, H.REF.size), 4) + ' aquí (AFOV ' + H.REF.afov + '°). Equipo de referencia (200 mm), centro, blanca, sin araña.\n');
  console.log('Radio sin escala (unidades de aureolaRadio = ' + base + ') por g\n');
  cab(['g', 'exceso'].concat(umbrales.map(function (x) { return x.n; })));
  gs.forEach(function (g) {
    var exceso = CFG.aureolaAlfaK * Math.pow(10, -0.4 * g) / CFG.aureolaAlfaMax;
    console.log(fila([g, t(exceso, 3)].concat(umbrales.map(function (x) { return t(x.u === 'hoy' ? base : radioAureolaRef(g, 200, x.u), 2); }))));
  });
  console.log('\nMarco PANTALLA: Σ(DN − fondo) por g y umbral\n');
  var tabla = {};
  cab(['f_e', 'g'].concat(umbrales.map(function (x) { return x.n; })));
  fes.forEach(function (fe) {
    gs.forEach(function (g) {
      var cols = umbrales.map(function (x) {
        CFG.aureolaRadio = (x.u === 'hoy') ? base : radioAureolaRef(g, 200, x.u);
        try { return H.medir({ fe: fe, g: g }).pantalla.suma; } finally { CFG.aureolaRadio = base; }
      });
      tabla[fe + '/' + g] = cols;
      console.log(fila([fe, g].concat(cols.map(function (s) { return t(s, 0); }))));
    });
  });
  console.log('\nCociente Σ_pantalla(g 0) / Σ_pantalla(g 2) y monotonía (Σ crece al bajar g en las 7 g)\n');
  cab(['f_e'].concat(umbrales.map(function (x) { return x.n; })));
  fes.forEach(function (fe) {
    console.log(fila([fe].concat(umbrales.map(function (x, k) {
      var mono = gs.every(function (g, i) { return i === 0 || tabla[fe + '/' + gs[i - 1]][k] > tabla[fe + '/' + g][k]; });
      return '×' + t(tabla[fe + '/0'][k] / tabla[fe + '/2'][k], 3) + (mono ? '' : ' (no monótona)');
    }))));
  });
}

/* Criterio 4: qué hace SB_SUELO_PINTADO con la estrella a mucho aumento. La
   guarda se pone sobre SBe, que lleva dim; una fuente puntual con d ≤ P_eye no
   pierde luz por dim. Con sqm 21 y sin capa difusa, quitar la guarda
   (FOT.SB_SUELO_PINTADO = null) equivale a medir la estrella contra Fcielo,
   que es la regla que propone el ADR para las estrellas. */
function suelo() {
  var FOT = R.fot, antes = FOT.SB_SUELO_PINTADO;
  // El primer ocular de cada equipo da d = 1 mm: M₀ de L551-1 (mlim ya congelado).
  var casos = [{ D: 200, f: 1200, fes: [6, 4, 2.5, 1.8, 1.2] }, { D: 70, f: 700, fes: [10, 2.1, 1.5, 1.2, 1, 0.7] }];
  console.log('Marco PANTALLA: estrella aislada, centro, blanca, sin araña; P_eye 7, T 0,8, sqm 21, AFOV 68°, 720 px.');
  console.log('«hoy»: SB_SUELO_PINTADO = ' + antes + ' (la estrella se compone sobre FcieloPintado). «contra Fcielo»: sin la guarda.');
  console.log('ΣF/Fref es del marco LINEAL (no cambia con la guarda); se pone aquí solo porque la predicción lo usa.');
  console.log('Pico previsto (L551-4): el flujo de pico de «contra Fcielo» escalado por ΣF(M₀)/ΣF(M), con M₀ el primer ocular');
  console.log('(d = 1 mm). Supone que #551 conserva ΣF con el perfil diluido de hoy: es la cota baja; un perfil autosimilar da más.\n');
  cab(['D', 'g', 'f_e', 'M', 'd', 'SBe', 'mlim', 'ΣF/Fref', 'pico hoy', 'pico contra Fcielo', 'pico previsto', 'Σ hoy', 'Σ contra Fcielo']);
  casos.forEach(function (c) {
    [6, 10, 12.5].forEach(function (g) {
      var sumaF0 = null;
      c.fes.forEach(function (fe) {
        var hoy = H.medir({ D: c.D, f: c.f, fe: fe, g: g }), sin;
        FOT.SB_SUELO_PINTADO = null;
        try { sin = H.medir({ D: c.D, f: c.f, fe: fe, g: g }); } finally { FOT.SB_SUELO_PINTADO = antes; }
        if (sumaF0 == null) sumaF0 = hoy.lineal.sumaF;
        var cf = R.ctxFotometrico({ pupilaSalida: hoy.d, pupilaOjo: 7, sqm: 21, transmision: 0.8, aumentos: hoy.M });
        var Fp = R.flujoDeValor(sin.pantalla.pico, cf.Fcielo, cf.rango) * sumaF0 / hoy.lineal.sumaF;
        console.log(fila([c.D, g, fe, t(hoy.M, 0), t(hoy.d), t(hoy.SBe), t(hoy.mlim), t(hoy.lineal.sumaF, 0),
          t(hoy.pantalla.pico, 0), t(sin.pantalla.pico, 0), t(R.valorDeFlujo(Fp, cf.Fcielo, cf.rango), 0),
          t(hoy.pantalla.suma, 0), t(sin.pantalla.suma, 0)]));
      });
    });
  });
}

var modo = process.argv[2];
if (modo === 'apertura') apertura();
else if (modo === 'fwhm') fwhm();
else if (modo === 'aureola') aureola();
else if (modo === 'suelo') suelo();
else { console.error('uso: node scripts/spike_548_medidas.js apertura|fwhm|aureola|suelo'); process.exit(2); }
