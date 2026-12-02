#!/usr/bin/env node
'use strict';
/* #666 (US-10): por encima del tope de opacidad, la aureola crece en RADIO.
   Ley y prerregistro: ADR 0043 § «Prerregistro», L666-1..3.

   Marco PANTALLA (L666-1, L666-2): Σ(DN − fondo) del arnés de la auditoría.
   Radio (L666-3, criterio 3) y guardián de M13 (criterio 4a): sin render.
   Ningún assert mezcla el marco lineal con el de pantalla (ADR 0006). */
var fs = require('fs'), path = require('path');
var H = require('./harness_auditoria_estrellas.js');
var R = global.window.BitacoraGaiaRender, CFG = R.config;

var fallos = 0;
function ok(cond, msg) { console.log((cond ? 'ok   ' : 'FALLA ') + msg); if (!cond) fallos++; }

// ── L666-3: radio acotado. Sirio (g −1,5) con 200 mm ≤ 3·aureolaRadio.
var rSirio = R.radioAureola(-1.5, 200);
ok(rSirio <= 3 * CFG.aureolaRadio, 'L666-3: f(r) de g −1,5 con 200 mm = ' + rSirio.toFixed(2) + ' ≤ 42');
ok(Math.abs(rSirio - 38.61) < 0.01, 'L666-3: coincide con el prototipo (38,61, aureola_548.txt)');

// Por debajo del tope no cambia nada (signo predicho: Δ = 0 exacto con g ≥ 2).
[2, 3, 4, 6, 10].forEach(function (g) {
  ok(R.radioAureola(g, 200) === CFG.aureolaRadio, 'g ' + g + ' con 200 mm: radio = aureolaRadio exacto');
});

// ── Criterio 3: sin codo en el umbral. Barrido de g a 0,1 mag con 200 mm.
// La pendiente salta en el umbral solo si la compresión mete codo; se compara
// con los saltos lejos del umbral, dentro del tramo que ya crece (el codo del
// tope, exceso 1, es otro y queda 15 pasos más allá, ADR 0043).
function saltos(radio) {
  var gs = [], r = [], k;
  for (k = -30; k <= 20; k++) gs.push(k / 10);   // g −3,0 … 2,0
  gs.forEach(function (g) { r.push(radio(g)); });
  var s = [];
  for (k = 1; k < r.length; k++) s.push(r[k] - r[k - 1]);
  var cerca = 0, lejos = 0;
  for (k = 1; k < s.length; k++) {
    var salto = Math.abs(s[k] - s[k - 1]);
    var rMed = r[k];   // radio en el punto donde cambia la pendiente
    if (!(r[k + 1] > CFG.aureolaRadio) || !(r[k - 1] > CFG.aureolaRadio)) continue;   // codo del tope: fuera
    var umb = CFG.aureolaUmbral;
    if (Math.abs(rMed - umb) < 3) cerca = Math.max(cerca, salto);
    else lejos = Math.max(lejos, salto);
  }
  return { cerca: cerca, lejos: lejos };
}
var sReal = saltos(function (g) { return R.radioAureola(g, 200); });
ok(sReal.cerca > 0 && sReal.cerca <= sReal.lejos,
  'criterio 3: salto de pendiente junto al umbral ' + sReal.cerca.toFixed(3) + ' ≤ lejos ' + sReal.lejos.toFixed(3));
// Caso malo: la fórmula literal de Stellarium (factor 1) deja pendiente ½ en el empalme.
var sLiteral = saltos(function (g) {
  var exceso = CFG.aureolaAlfaK * Math.pow(10, -0.4 * g) / CFG.aureolaAlfaMax;
  var r = exceso > 1 ? CFG.aureolaRadio * Math.sqrt(exceso) : CFG.aureolaRadio, u = CFG.aureolaUmbral;
  return r <= u ? r : u + (Math.sqrt(1 + r - u) - 1);
});
ok(sLiteral.cerca > sLiteral.lejos, 'criterio 3, caso malo: la fórmula literal (factor 1) sí hace codo ('
  + sLiteral.cerca.toFixed(3) + ' > ' + sLiteral.lejos.toFixed(3) + ')');
// El listón literal de arriba también lo pierde la ley del ADR: f'' salta de 0 a
// −½ en el empalme, así que la curvatura es máxima justo ahí (ver #666, informe).
// Lo que distingue un codo (salto de f') de una curva sin codo: al partir el paso
// por la mitad, el salto de pendiente junto al umbral cae ×½ con codo y ×¼ sin él.
function saltoUmbral(radio, h) {
  var u = CFG.aureolaUmbral, gU = -2.5 * Math.log10(Math.pow(u / CFG.aureolaRadio, 2) * CFG.aureolaAlfaMax / CFG.aureolaAlfaK);
  var m = 0;
  for (var k = -3; k <= 3; k++) {   // g del empalme ± 3 pasos
    var g = gU + k * h;
    m = Math.max(m, Math.abs((radio(g - h) - radio(g)) - (radio(g) - radio(g + h))));
  }
  return m;
}
function radioLiteral(g) {
  var exceso = CFG.aureolaAlfaK * Math.pow(10, -0.4 * g) / CFG.aureolaAlfaMax;
  var r = exceso > 1 ? CFG.aureolaRadio * Math.sqrt(exceso) : CFG.aureolaRadio, u = CFG.aureolaUmbral;
  return r <= u ? r : u + (Math.sqrt(1 + r - u) - 1);
}
var radioReal = function (g) { return R.radioAureola(g, 200); };
var qReal = saltoUmbral(radioReal, 0.005) / saltoUmbral(radioReal, 0.01), qLit = saltoUmbral(radioLiteral, 0.005) / saltoUmbral(radioLiteral, 0.01);
// Medida informativa, no listón: no está en el prerregistro (ADR 0043); prerregistrarla es decisión del dueño.
console.log('info  criterio 3, paso partido: el salto de pendiente en el umbral cae ×' + qReal.toFixed(2) + ' (≈ ¼: sin codo)');
console.log('info  criterio 3, paso partido, fórmula literal: cae ×' + qLit.toFixed(2) + ' (≈ ½: codo)');

// ── Criterio 4a: M13 con 406 mm, Ra y r idénticos a main (ninguna llega al tope).
var filas = fs.readFileSync(path.join(__dirname, '../simulador_ocular/docs/validacion/m13_gaia_dr3.csv'), 'utf8')
  .trim().split('\n').slice(1).map(function (l) {
    var c = l.split(','); return [+c[0], +c[1], +c[2], c[3] === '' ? null : +c[3]];
  });
var D13 = 406, M13 = 52, SIZE = 720, afov = 68;
var op13 = { ra: 250.4234, dec: 36.4613, arcmin: afov * 60 / M13, afov: afov, apertura: D13, conGlow: true,
  carbono: false, carbonoMag: null, arana: false,
  mlim: R.magLimite({ apertura: D13, aumentos: M13, transmision: 0.8, sqm: 21, pupilaOjo: 7.8 }) };
var plan13 = R.planEstrellas(filas, op13, SIZE), escala = R.escalaEstrellas(afov, SIZE), distintas = 0, resueltas = 0;
plan13.forEach(function (e) {
  if (e.aGlow != null) return;
  resueltas++;
  var RaMain = (e.aAur > 0.004) ? CFG.aureolaRadio * escala : 0;   // planEstrellas de main
  if (e.Ra !== RaMain || e.r !== Math.max(e.Rtot, RaMain)) distintas++;
});
ok(resueltas > 100 && distintas === 0, 'criterio 4a: M13 (406 mm, ' + resueltas + ' resueltas): Ra y r idénticos a main en todas ('
  + distintas + ' distintas)');

// ── L666-2 y L666-1, marco PANTALLA, equipo de referencia (200 mm).
var GS = [-1.5, 0, 1, 2, 3, 4, 6];
[[40, 1.50], [12, 1.50], [2.5, 1.35]].forEach(function (p) {
  var fe = p[0], liston = p[1];
  var S = GS.map(function (g) { return H.medir({ fe: fe, g: g }).pantalla.suma; });
  var mono = S.every(function (s, i) { return i === 0 || S[i - 1] > s; });
  ok(mono, 'L666-2, f_e ' + fe + ': Σ_pantalla crece estrictamente al bajar g (' + S.map(function (s) { return s.toFixed(0); }).join(' > ') + ')');
  var q = S[GS.indexOf(0)] / S[GS.indexOf(2)];
  ok(q >= liston, 'L666-1, f_e ' + fe + ': Σ_pantalla(g 0)/Σ_pantalla(g 2) = ×' + q.toFixed(3) + ' ≥ ×' + liston.toFixed(2));
});

if (fallos) { console.log('\n' + fallos + ' fallo(s)'); process.exit(1); }
console.log('\ntest_aureola_radio: todo ok');
