#!/usr/bin/env node
'use strict';
/* Medidas de #551 (ADR 0043, enmienda del prerregistro tras #547). Arnés de
   #544 sobre el render de producción, sin tocar el módulo.

   node scripts/spike_551_medidas.js umbral   → álgebra de L551-2: radio de media altura del sprite (ρ½),
                                                umbral r_fís ≥ 1,761·ρ½·suelo y celdas que entran
   node scripts/spike_551_medidas.js rejilla  → L551-1, L551-2 y L551-4 en la rejilla (razón ≤ 1,1)

   Marcos (ADR 0006): ΣF y FWHM lineal son de la capa (LINEAL); pico − fondo
   es de PANTALLA. Ninguna columna los mezcla. */

var H = require('./harness_auditoria_estrellas.js');
var R = global.window.BitacoraGaiaRender, CFG = R.config;

function t(x, n) { return (typeof x === 'number' && isFinite(x)) ? x.toFixed(n == null ? 2 : n) : '—'; }
function fila(cols) { return '| ' + cols.join(' | ') + ' |'; }
function cab(cols) { console.log(fila(cols)); console.log(fila(cols.map(function () { return '---'; }))); }

/* Rejilla de L551: d ≤ 1 mm (M ≥ D) hasta 1000×, en progresión geométrica de
   razón ≤ 1,1. Devuelve los aumentos; el ocular es f/M. */
var EQUIPOS = [{ D: 70, f: 700 }, { D: 200, f: 1200 }];
var GS = [6, 10];
function aumentos(D) {
  var n = Math.ceil(Math.log(1000 / D) / Math.log(1.1)), q = Math.pow(1000 / D, 1 / n), out = [];
  for (var k = 0; k <= n; k++) out.push(D * Math.pow(q, k));
  return out;
}

/* ρ½ del perfil del sprite en v (stops de dibujarEstrellaColor): p = 0,5 cae
   entre (dCore, 0,6) y (dCore + 0,35·(1 − dCore), 0,18), así que
   ρ½ = dCore + (0,1/0,42)·0,35·(1 − dCore) = dCore + (1 − dCore)/12. */
function rhoMedia(blur) { var d = 1 / Math.pow(1 + blur, 2); return d + (1 - d) / 12; }

/* Prototipo de la ley (para predecir, no para juzgar): perfil p(ρ) de los
   stops del sprite, flujo G(a) = ∫ (10^(k·a·p) − 1) 2ρ dρ con k = rango/2,5,
   y su inversa por bisección. */
var K = (R.fot.SB_NEGRO - R.fot.SB_BLANCO) / 2.5;
function perfil(rho, blur) {
  var d = 1 / Math.pow(1 + blur, 2);
  var s = [[0, 1], [0.55 * d, 0.9], [d, 0.6], [d + 0.35 * (1 - d), 0.18], [1, 0]];
  for (var i = 1; i < s.length; i++) if (rho <= s[i][0]) return s[i - 1][1] + (s[i][1] - s[i - 1][1]) * (rho - s[i - 1][0]) / (s[i][0] - s[i - 1][0]);
  return 0;
}
function G(a, blur) {
  var n = 400, suma = 0;
  for (var i = 0; i < n; i++) { var r = (i + 0.5) / n; suma += (Math.pow(10, K * a * perfil(r, blur)) - 1) * 2 * r / n; }
  return suma;
}
function Ginv(objetivo, blur) {
  var lo = 0, hi = 1;
  for (var i = 0; i < 50; i++) { var m = (lo + hi) / 2; if (G(m, blur) < objetivo) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
// Radio de media altura del perfil en FLUJO (marco lineal) con alpha a.
function rhoFlujo(a, blur) {
  var mitad = (Math.pow(10, K * a) - 1) / 2, lo = 0, hi = 1;
  for (var i = 0; i < 50; i++) { var m = (lo + hi) / 2; if (Math.pow(10, K * a * perfil(m, blur)) - 1 > mitad) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
function prediccion(D, g, M) {
  var blur = R.blurEstrella(g, D), rho = rhoMedia(blur), arcmin = 68 * 60 / M;
  var suelo = R.sueloEstrella({ afov: 68, apertura: D, arcmin: arcmin, size: 720, g: g, blur: blur });
  var rf = R.radioImagenEstelar(D) * 720 / (arcmin * 60);
  var mlim = R.magLimite({ apertura: D, aumentos: M, transmision: 0.8, sqm: 21, pupilaOjo: 7 });
  var aR = R.alfaEstrella(g, mlim, 1, 1), G0 = G(aR, blur) * suelo * suelo;
  /* Un solo a cumple las dos condiciones: ΣF (Rtot² = G0/G(a)) y media altura
     en flujo en r_fís (Rtot² = suelo² + (r_fís/ρ½flujo(a))²). φ(a) baja con a. */
  var lo = 0, hi = aR;
  for (var i = 0; i < 50; i++) {
    var m = (lo + hi) / 2;
    if (G0 / G(m, blur) - suelo * suelo - Math.pow(rf / rhoFlujo(m, blur), 2) > 0) lo = m; else hi = m;
  }
  var a = (lo + hi) / 2, rhoF = rhoFlujo(a, blur);
  var Rtot = Math.sqrt(suelo * suelo + Math.pow(rf / rhoF, 2));
  return { blur: blur, rho: rho, suelo: suelo, rf: rf, Rtot: Rtot, aR: aR, a: a, rhoF: rhoF,
           rhoFR: rhoFlujo(aR, blur), RtotHoy: Math.sqrt(suelo * suelo + rf * rf) };
}

function umbral() {
  console.log('L551-2 tras #547: el sprite pinta su media altura en ρ½·Rtot. Con el término físico dibujado r_fís/ρ½,');
  console.log('FWHM/FWHM física = √(1 + (ρ½·suelo/r_fís)²) ≤ 1,15 ⇔ r_fís/suelo ≥ 1,761·ρ½. Lienzo 720 px, AFOV 68°.');
  console.log('Prototipo de la ley: alpha a que conserva ΣF (G(a)·Rtot² = G(a_rampa)·suelo²), ρ½ en flujo con ese alpha,');
  console.log('y «sin calibrar» = ρ½·√(1 + (suelo/r_fís)²) (Rtot sin el 1/ρ½). Rtot hoy = √(suelo² + r_fís²).\n');
  cab(['D', 'g', 'M', 'suelo (px)', 'r_fís (px)', 'r_fís/suelo', 'a rampa', 'a', 'ρ½ v', 'ρ½ flujo (a rampa)', 'ρ½ flujo (a)',
       'umbral r_fís/suelo = 1,761·ρ½ flujo', '¿entra?', 'FWHM/física prevista', 'sin calibrar', 'calibrado con ρ½ de v',
       'Rtot', 'Rtot hoy', 'Rtot/hoy']);
  EQUIPOS.forEach(function (e) { GS.forEach(function (g) {
    aumentos(e.D).forEach(function (M, k) {
      var p = prediccion(e.D, g, M), entra = p.rf / p.suelo >= 1.761 * p.rhoF;
      if (!entra && k > 0 && M < 900) return;   // M₀, las celdas que entran y las dos últimas
      // Sin calibrar: Rtot de hoy y alpha que conserva ΣF en ese disco.
      var aS = Ginv(G(p.aR, p.blur) * p.suelo * p.suelo / (p.RtotHoy * p.RtotHoy), p.blur);
      // Calibrado con el ρ½ de v (constante por blur) y ΣF conservado en ese disco.
      var Rv = Math.sqrt(p.suelo * p.suelo + Math.pow(p.rf / p.rho, 2));
      var aV = Ginv(G(p.aR, p.blur) * p.suelo * p.suelo / (Rv * Rv), p.blur);
      console.log(fila([e.D, g, t(M, 0), t(p.suelo), t(p.rf), t(p.rf / p.suelo, 3), t(p.aR, 3), t(p.a, 3), t(p.rho, 3),
        t(p.rhoFR, 3), t(p.rhoF, 3), t(1.761 * p.rhoF, 3), entra ? 'sí' : 'no',
        t(Math.sqrt(1 + Math.pow(p.rhoF * p.suelo / p.rf, 2)), 3), t(rhoFlujo(aS, p.blur) * p.RtotHoy / p.rf, 3),
        t(rhoFlujo(aV, p.blur) * Rv / p.rf, 3),
        t(p.Rtot), t(p.RtotHoy), t(p.Rtot / p.RtotHoy, 3)]));
    });
  }); });
  // L551-3: el mayor ensanchamiento por el alpha en un paso de la rejilla.
  console.log('\nL551-3, cota superior: mayor Δln ρ½(flujo) en un paso de la rejilla (prototipo)\n');
  cab(['D', 'g', 'M del paso', 'Δln ρ½ flujo', 'Δln Rtot − Δln M']);
  EQUIPOS.forEach(function (e) { GS.forEach(function (g) {
    var ms = aumentos(e.D), peor = null;
    for (var i = 1; i < ms.length; i++) {
      var a = prediccion(e.D, g, ms[i - 1]), b = prediccion(e.D, g, ms[i]);
      var dr = Math.log(b.rhoF / a.rhoF), dR = Math.log(b.Rtot / a.Rtot) - Math.log(ms[i] / ms[i - 1]);
      if (!peor || dr + dR > peor.s) peor = { s: dr + dR, M: ms[i], dr: dr, dR: dR };
    }
    console.log(fila([e.D, g, t(peor.M, 0), t(peor.dr, 4), t(peor.dR, 4)]));
  }); });
}

function rejilla() {
  console.log('Rejilla de L551: d ≤ 1 mm hasta 1000×, razón ≤ 1,1; g 6 y 10, centro, blanca, sin araña; P_eye 7, T 0,8, sqm 21, AFOV 68°, 720 px.');
  console.log('ΣF/ΣF₀ y FWHM son LINEALES; pico − fondo es PANTALLA. Física = M·√((1,03λ/D)² + seeing²) en px de lienzo.\n');
  cab(['D', 'g', 'M', 'mlim', 'Rtot', 'alfa', 'r_fís/suelo', 'ΣF/Fref', 'ΣF/ΣF₀', 'FWHM lineal', 'FWHM física', 'lineal/física', 'Δln FWHM − Δln M', 'pico − fondo (DN)']);
  EQUIPOS.forEach(function (e) { GS.forEach(function (g) {
    var F0 = null, prev = null;
    aumentos(e.D).forEach(function (M) {
      var m = H.medir({ D: e.D, f: e.f, fe: e.f / M, g: g });
      if (F0 == null) F0 = m.lineal.sumaF;
      var rf = R.radioImagenEstelar(e.D) * H.REF.size / (m.arcmin * 60);
      var suelo = R.sueloEstrella({ afov: 68, apertura: e.D, arcmin: m.arcmin, size: 720, g: g, blur: R.blurEstrella(g, e.D) });
      var airy = 1.03 * 550e-9 / (e.D / 1000) * 206264.8;
      var fis = Math.sqrt(airy * airy + CFG.seeingArcsec * CFG.seeingArcsec) * H.REF.size / (m.arcmin * 60);
      var paso = prev ? (Math.log(m.lineal.fwhmPx / prev.fw) - Math.log(M / prev.M)) : null;
      console.log(fila([e.D, g, t(M, 0), t(m.mlim), t(m.plan.Rtot), t(m.plan.alfa, 3), t(rf / suelo, 3), t(m.lineal.sumaF, 0),
        t(m.lineal.sumaF / F0, 3), t(m.lineal.fwhmPx), t(fis), t(m.lineal.fwhmPx / fis, 3),
        paso == null ? '—' : t(paso, 3) + ' (Δln ' + t(Math.log(m.lineal.fwhmPx / prev.fw), 3) + ')', t(m.pantalla.pico, 0)]));
      prev = { fw: m.lineal.fwhmPx, M: M };
    });
  }); });
}

/* Sesgo del estimador de FWHM lineal del arnés (media altura interpolada en
   píxeles) frente a la FWHM continua del sprite dibujado, 2·ρ½flujo(alfa)·Rtot.
   Lee el volcado de la rejilla (Rtot, alfa y FWHM lineal de cada celda). */
function sesgo(fichero) {
  var fs = require('fs');
  console.log('Sesgo del estimador: FWHM lineal medida / (2·ρ½flujo(alfa)·Rtot), con Rtot y alfa del plan. Fichero: ' + fichero + '\n');
  cab(['D', 'g', 'M', 'Rtot', 'alfa', 'ρ½ flujo', 'FWHM continua', 'FWHM medida', 'medida/continua']);
  var por = {};
  fs.readFileSync(fichero, 'utf8').split('\n').forEach(function (l) {
    var c = l.split('|').map(function (x) { return x.trim(); });
    if (c.length < 15 || !/^\d/.test(c[1]) || !/^\d/.test(c[5])) return;
    var D = +c[1], g = +c[2], M = +c[3], Rtot = +c[5], a = +c[6], fw = +c[10];
    var cont = 2 * rhoFlujo(a, R.blurEstrella(g, D)) * Rtot, q = fw / cont;
    console.log(fila([D, g, M, t(Rtot), t(a, 3), t(cont / 2 / Rtot, 3), t(cont), t(fw), t(q, 3)]));
    var k = Rtot >= 4 ? 'Rtot ≥ 4 px' : 'Rtot < 4 px';
    por[k] = por[k] || { min: Infinity, max: -Infinity, n: 0 };
    por[k].min = Math.min(por[k].min, q); por[k].max = Math.max(por[k].max, q); por[k].n++;
  });
  console.log('');
  cab(['tramo', 'celdas', 'medida/continua mín.', 'máx.']);
  Object.keys(por).forEach(function (k) { console.log(fila([k, por[k].n, t(por[k].min, 3), t(por[k].max, 3)])); });
}

/* L551-3, todos los pasos: Δln ρ½ + Δln Rtot − Δln M con el prototipo. */
function pasos() {
  console.log('L551-3 con el prototipo: Δln FWHM − Δln M = Δln ρ½flujo + Δln Rtot − Δln M en cada paso de la rejilla\n');
  cab(['D', 'g', 'M', 'Δln ρ½ flujo', 'Δln Rtot', 'Δln M', 'Δln FWHM', 'Δln FWHM − Δln M']);
  EQUIPOS.forEach(function (e) { GS.forEach(function (g) {
    var ms = aumentos(e.D), prev = prediccion(e.D, g, ms[0]);
    for (var i = 1; i < ms.length; i++) {
      var p = prediccion(e.D, g, ms[i]);
      var dr = Math.log(p.rhoF / prev.rhoF), dR = Math.log(p.Rtot / prev.Rtot), dM = Math.log(ms[i] / ms[i - 1]);
      console.log(fila([e.D, g, t(ms[i], 0), t(dr, 4), t(dR, 4), t(dM, 4), t(dr + dR, 4), t(dr + dR - dM, 4)]));
      prev = p;
    }
  }); });
}

/* El prototipo pasado por el estimador del arnés: el sprite de producción
   (stops de perfil(), blanco, 'lighter' sobre negro, en el centro del lienzo
   como el arnés) con el (a, Rtot, blur) del prototipo, decodificado a flujo y
   medido con H.fwhmRadial. Predice la cifra MEDIDA de L551-2 y L551-3, no la
   continua. Sin aureola: solo 200 mm, g 6 la dibuja, con alfa 0,008. */
var L = require('./lib_lienzo_software.js');
function fwhmSintetica(a, Rtot, blur) {
  var SIZE = H.REF.size, c = L.crearLienzo(SIZE, SIZE), ctx = c.getContext('2d'), x = SIZE / 2, y = SIZE / 2;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  var gr = ctx.createRadialGradient(x, y, 0, x, y, Rtot), d = 1 / Math.pow(1 + blur, 2);
  [[0, 1], [d * 0.55, 0.9], [d, 0.6], [d + (1 - d) * 0.35, 0.18], [1, 0]].forEach(function (s) { gr.addColorStop(s[0], 'rgba(255,255,255,' + s[1] + ')'); });
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, Rtot, 0, 7); ctx.fill();
  var r0 = Math.ceil(Rtot) + 2, x0 = Math.floor(x - r0), y0 = Math.floor(y - r0), w = 2 * r0 + 1;
  var px = ctx.getImageData(x0, y0, w, w).data, rango = R.fot.SB_NEGRO - R.fot.SB_BLANCO, m = [];
  for (var j = 0; j < w; j++) for (var i = 0; i < w; i++) {
    var v = px[(j * w + i) * 4];
    if (v > 0) m.push([Math.hypot(x0 + i + 0.5 - x, y0 + j + 0.5 - y), R.flujoDeValor(v, 1, rango), v]);
  }
  return H.fwhmRadial(m).fwhm;
}
function sintetico() {
  console.log('Prototipo pasado por el estimador del arnés (sprite sintético con el a, Rtot y blur del prototipo).');
  console.log('«medida/física» predice L551-2; «Δln FWHM» y «− Δln M» predicen L551-3. «sesgo» = medida/continua.\n');
  cab(['D', 'g', 'M', 'a', 'Rtot', 'r_fís', 'FWHM continua', 'FWHM medida', 'sesgo', 'física (px)', 'medida/física', 'Δln FWHM', 'Δln FWHM − Δln M',
       'sin calibrar: medida/física', 'ρ½ de v: medida/física']);
  EQUIPOS.forEach(function (e) { GS.forEach(function (g) {
    var prev = null;
    aumentos(e.D).forEach(function (M) {
      var p = prediccion(e.D, g, M), fw = fwhmSintetica(p.a, p.Rtot, p.blur), cont = 2 * p.rhoF * p.Rtot;
      var airy = 1.03 * 550e-9 / (e.D / 1000) * 206264.8;
      var fis = Math.sqrt(airy * airy + CFG.seeingArcsec * CFG.seeingArcsec) * 720 / (68 * 60 / M * 60);
      var dl = prev ? Math.log(fw / prev.fw) : null;
      // Casos malos 2 y 3 de L551-2, por el mismo estimador: Rtot de hoy, o calibrado con ρ½ de v; ΣF conservado.
      var G0 = G(p.aR, p.blur) * p.suelo * p.suelo, Rv = Math.sqrt(p.suelo * p.suelo + Math.pow(p.rf / p.rho, 2));
      var fwS = fwhmSintetica(Ginv(G0 / (p.RtotHoy * p.RtotHoy), p.blur), p.RtotHoy, p.blur);
      var fwV = fwhmSintetica(Ginv(G0 / (Rv * Rv), p.blur), Rv, p.blur);
      console.log(fila([e.D, g, t(M, 0), t(p.a, 3), t(p.Rtot), t(p.rf), t(cont), t(fw), t(fw / cont, 3), t(fis), t(fw / fis, 3),
        dl == null ? '—' : t(dl, 4), dl == null ? '—' : t(dl - Math.log(M / prev.M), 4), t(fwS / fis, 3), t(fwV / fis, 3)]));
      prev = { fw: fw, M: M };
    });
  }); });
}

/* Validación del estimador sintético y cifras de alcance:
   1. el (alfa, Rtot) de main (rejilla_551_main.txt) por fwhmSintetica, frente
      a la FWHM lineal que midió el arnés en main;
   2. alfaAureola de cada estrella frente al corte de dibujo (0,004, planEstrellas);
   3. el mayor salto del sesgo entre pasos, |Δln(medida/continua)|, por estrella. */
function validar() {
  var fs = require('fs');
  console.log('1. Sintético frente al arnés en main: (alfa, Rtot) de rejilla_551_main.txt por fwhmSintetica\n');
  cab(['D', 'g', 'M', 'Rtot', 'alfa', 'FWHM arnés (main)', 'FWHM sintética', 'sintética/arnés']);
  var peor = 0;
  fs.readFileSync('simulador_ocular/docs/validacion/rejilla_551_main.txt', 'utf8').split('\n').forEach(function (l) {
    var c = l.split('|').map(function (x) { return x.trim(); });
    if (c.length < 15 || !/^\d/.test(c[1]) || !/^\d/.test(c[5])) return;
    var D = +c[1], g = +c[2], Rtot = +c[5], a = +c[6], fw = +c[10];
    if (!(+c[3] >= 300)) return;   // el régimen que juzgan L551-2 y L551-3 a mucho aumento
    var fs2 = fwhmSintetica(a, Rtot, R.blurEstrella(g, D));
    peor = Math.max(peor, Math.abs(fs2 / fw - 1));
    console.log(fila([D, g, c[3], t(Rtot), t(a, 3), t(fw), t(fs2), t(fs2 / fw, 4)]));
  });
  console.log('\nMayor |sintética/arnés − 1| (M ≥ 300): ' + t(peor, 4) + '. Rtot y alfa van a 2 y 3 decimales en el volcado.\n');
  console.log('2. Aureola: alfaAureola frente al corte de dibujo (aAur > 0,004 en planEstrellas)\n');
  cab(['D', 'g', 'alfaAureola', '¿se dibuja?']);
  EQUIPOS.forEach(function (e) { GS.forEach(function (g) {
    var aa = R.alfaAureola(g, e.D);
    console.log(fila([e.D, g, t(aa, 5), aa > 0.004 ? 'sí' : 'no']));
  }); });
  console.log('\n3. Mayor salto del sesgo del estimador entre pasos de la rejilla, con la ley prevista\n');
  cab(['D', 'g', 'máx |Δln sesgo|', 'M']);
  EQUIPOS.forEach(function (e) { GS.forEach(function (g) {
    var prev = null, max = 0, Mmax = null;
    aumentos(e.D).forEach(function (M) {
      var p = prediccion(e.D, g, M), sg = fwhmSintetica(p.a, p.Rtot, p.blur) / (2 * p.rhoF * p.Rtot);
      if (prev != null && Math.abs(Math.log(sg / prev)) > max) { max = Math.abs(Math.log(sg / prev)); Mmax = M; }
      prev = sg;
    });
    console.log(fila([e.D, g, t(max, 4), t(Mmax, 0)]));
  }); });
}

/* ΣF medido por el arnés frente al continuo del sprite dibujado,
   π·Rtot²·flujoSprite(alfa), con el plan del módulo (sirve para la rama:
   explica el rojo de L551-1 en 70 mm, g 10). */
function continuo() {
  console.log('ΣF/Fref medido (arnés, marco lineal) frente al continuo π·Rtot²·G(alfa) del plan del módulo.\n');
  cab(['D', 'g', 'M', 'Rtot', 'alfa', 'ΣF medido', 'ΣF continuo', 'medido/continuo']);
  EQUIPOS.forEach(function (e) { GS.forEach(function (g) {
    aumentos(e.D).forEach(function (M) {
      var m = H.medir({ D: e.D, f: e.f, fe: e.f / M, g: g, pantalla: false });
      var cont = Math.PI * m.plan.Rtot * m.plan.Rtot * R.flujoSprite(m.plan.alfa, R.perfilSprite(R.blurEstrella(g, e.D)));
      console.log(fila([e.D, g, t(M, 0), t(m.plan.Rtot, 3), t(m.plan.alfa, 4), t(m.lineal.sumaF, 1), t(cont, 1), t(m.lineal.sumaF / cont, 4)]));
    });
  }); });
}

/* L551-1 tras #674: ΣF₀ es el ΣF del primer aumento (de menor a mayor) cuyo
   sprite tiene Rtot ≥ umbral; las celdas por debajo no se juzgan.
   filas: [{M, Rtot, sumaF}] de una combinación, en orden de aumento.
   Devuelve { M0, lo, hi } sobre las juzgadas, y q en cada fila (null si no se juzga). */
function juzgarSigmaF(filas, umbral) {
  var F0 = null, M0 = null, lo = Infinity, hi = -Infinity;
  filas.forEach(function (f) {
    if (F0 == null && f.Rtot >= umbral) { F0 = f.sumaF; M0 = f.M; }
    f.q = F0 == null ? null : f.sumaF / F0;
    if (f.q != null) { lo = Math.min(lo, f.q); hi = Math.max(hi, f.q); }
  });
  return { M0: M0, lo: lo, hi: hi };
}

/* Barrido de juzgarSigmaF sobre un volcado (rejilla_551_main.txt o
   continuo_551_rama.txt): columnas por cabecera, Rtot y ΣF/Fref o ΣF medido. */
function m0(fichero, umbrales) {
  var fs = require('fs'), iR = -1, iF = -1, por = {}, orden = [];
  fs.readFileSync(fichero, 'utf8').split('\n').forEach(function (l) {
    var c = l.split('|').map(function (x) { return x.trim(); });
    if (c[1] === 'D') { iR = c.indexOf('Rtot'); iF = c.indexOf('ΣF/Fref'); if (iF < 0) iF = c.indexOf('ΣF medido'); return; }
    if (iR < 0 || !/^\d/.test(c[1])) return;
    var k = c[1] + ' mm, g ' + c[2];
    if (!por[k]) { por[k] = []; orden.push(k); }
    por[k].push({ M: +c[3], Rtot: +c[iR], sumaF: +c[iF] });
  });
  console.log('L551-1 (#674): ΣF/ΣF₀ con M₀ = primer aumento con Rtot ≥ umbral. Banda [0,90; 1,10]. Fichero: ' + fichero + '\n');
  cab(['umbral (px)', 'combinación', 'M₀', 'juzgadas', 'ΣF/ΣF₀ mín.', 'máx.', 'veredicto']);
  umbrales.forEach(function (u) { orden.forEach(function (k) {
    var j = juzgarSigmaF(por[k], u), n = por[k].filter(function (f) { return f.q != null; }).length;
    console.log(fila([t(u, 1), k, j.M0 == null ? '—' : t(j.M0, 0), n + '/' + por[k].length, t(j.lo, 3), t(j.hi, 3),
      n === 0 ? 'sin celdas' : (j.lo >= 0.90 && j.hi <= 1.10 ? 'verde' : 'ROJO')]));
  }); });
}

module.exports = { aumentos: aumentos, EQUIPOS: EQUIPOS, GS: GS, rhoMedia: rhoMedia, juzgarSigmaF: juzgarSigmaF };
if (require.main === module) {
  var modo = process.argv[2];
  if (modo === 'umbral') umbral();
  else if (modo === 'rejilla') rejilla();
  else if (modo === 'sesgo') sesgo(process.argv[3] || 'simulador_ocular/docs/validacion/rejilla_551_main.txt');
  else if (modo === 'pasos') pasos();
  else if (modo === 'sintetico') sintetico();
  else if (modo === 'validar') validar();
  else if (modo === 'continuo') continuo();
  else if (modo === 'm0') m0(process.argv[3], [2.5, 3, 3.5, 4]);
  else { console.error('uso: node scripts/spike_551_medidas.js umbral|rejilla|sesgo [volcado]|pasos|sintetico|validar|continuo|m0 volcado'); process.exit(2); }
}
