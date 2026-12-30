#!/usr/bin/env node
/* La cruz de la araña mide y brilla lo que dice la física (#882):
   simulador_ocular/docs/adr/0071-la-cruz-de-la-arana-es-la-de-la-difraccion.md.
   Mide con el arnés de la auditoría la cruz sola (la estrella con araña menos la
   misma sin ella) y la compara con la ley de una rendija.

     node scripts/test_cruz_882.js                → el test
     node scripts/test_cruz_882.js --tabla        → lo que mide el render, celda a celda
     node scripts/test_cruz_882.js --prediccion   → lo que dará la ley, sin el render */
'use strict';
var H = require('./harness_auditoria_estrellas.js');
var R = global.window.BitacoraGaiaRender;
var FES = [55, 40, 25, 12, 6], GS = [2, 6, 8];   // 22, 30, 48, 100 y 200×
var RANGO = 11.5, SEP = 555e-6 * 206264.806;     // SEP: primer mínimo con un brazo de 1 mm, en segundos de arco

/* La cruz de una rendija de w mm: su primer mínimo (″) y su luz entera, en cielos por píxel.
   sinPupila: con el espejo entero, aunque el ojo no lo recoja (caso malo). */
function modelo(g, fe, w, sinPupila) {
  var M = H.REF.f / fe, px = H.REF.afov * 60 / M * 60 / H.REF.size, D = H.REF.D;
  var ojo = sinPupila ? D : Math.min(D, H.REF.P * M), fraccion = 8 * w / (Math.PI * (ojo + 0.25 * D));
  return { px: px, M: M, minimo: SEP / w, fraccion: fraccion, luz: Math.pow(10, 0.4 * (21 - g)) / (px * px) * fraccion };
}
function valor(F) { return 255 * 2.5 * Math.log10(1 + F) / RANGO; }
function suma(mapa, x, y, F) { var k = x + ',' + y; mapa[k] = (mapa[k] || 0) + F; }
function cuatro(mapa, i, fila, F) { suma(mapa, i, fila, F); suma(mapa, -1 - i, fila, F); suma(mapa, fila, i, F); suma(mapa, fila, -1 - i, F); }

/* Las dos cruces, píxel a píxel y sin el render. La vieja es la de 24db396 (largo por brillo, sin
   aumento); la nueva, la ley del ADR 0071 con su corte. Sirven de predicción y de caso malo. */
function cruzVieja(g) {
  var mapa = {}, L = Math.min(320, 6 * Math.pow(10, 0.2 * (10 - g))) * 60 / H.REF.afov, alfa = 255 * Math.min(1, 0.8 * (10 - g) / 5);
  for (var i = 0; i + 0.5 < L; i++) {
    var u = (i + 0.5) / L, a = 2 * Math.PI * u, s = Math.sin(a) / a, g0 = Math.min(1, u / 0.12);
    var F = Math.pow(10, alfa * s * s * (1 - u) * g0 * g0 * (3 - 2 * g0) * Math.exp(-10 / 9) * RANGO / 637.5) - 1;
    cuatro(mapa, i, 0, F); cuatro(mapa, i, -1, F);
  }
  return mapa;
}
function cruzLey(g, fe, w, corte, sinPupila) {
  var m = modelo(g, fe, w, sinPupila), paso = m.px * w / SEP, mapa = {}, pico = m.luz * paso / 4;
  for (var i = 0; i < H.REF.size / 2 && (i === 0 ? pico > corte : i < Math.sqrt(pico / corte) / Math.PI / paso); i++) {
    var a = 2 * Math.PI * (i + 0.5) * paso, b = a * 50 / 555, F = pico * 2 * (1 - Math.cos(a) * Math.sin(b) / b) / (a * a);
    cuatro(mapa, i, 0, F); cuatro(mapa, i, -1, F);
  }
  return mapa;
}

// Lo que mide el render: mapa de la cruz, su mínimo (″), su luz frente a la del modelo y, si se pide, lo que se ve en pantalla.
function medida(g, fe, pantalla) {
  var op = { g: g, fe: fe, conCapa: true, pantalla: !!pantalla, ventana: pantalla ? 360 : 0 }, m = modelo(g, fe, 1);
  var con = H.medir(Object.assign({ arana: true }, op)), sin = H.medir(op), mapa = H.mapaFlujo(con, sin);
  var r = { M: m.M, px: m.px, mapa: mapa, minimo: H.primerMinimo(mapa) * m.px, luz: H.sumaMapa(mapa) / m.luz, estrella: sin.lineal.sumaF, modelo: m.luz };
  r.borde = Math.ceil(Math.max(con.plan.Rtot, con.plan.Ra)) + 1;   // px desde la estrella hasta fuera de su disco
  r.v = valor(mapa[r.borde + ',0'] || 0);
  if (pantalla) {
    r.pico = 0; r.largo = 0;
    for (var i = r.borde; i < 180; i++) {
      var e = con.pantalla.dn(180 + i, 180) - sin.pantalla.dn(180 + i, 180);
      r.pico = Math.max(r.pico, e); if (e >= 5) r.largo++;
    }
  }
  return r;
}
module.exports = { medida: medida, modelo: modelo, cruzVieja: cruzVieja, cruzLey: cruzLey };

function t(x, n) { return isFinite(x) ? x.toFixed(n) : '—'; }
function fila(c) { console.log('| ' + c.join(' | ') + ' |'); }
function criterio1(g, fe) { return g < 8 && fe <= 25; }   // magnitudes 2 y 6 a 48, 100 y 200×
function cadaCelda(f) { GS.forEach(function (g) { FES.forEach(function (fe) { f(g, fe); }); }); }

function tabla() {
  console.log('Cruz medida (con araña menos sin ella). Marco lineal, en cielos por píxel; las tres últimas, marco pantalla.');
  console.log('Pantalla: niveles que la espiga derecha añade fuera del disco, y píxeles (hasta 180) en que añade 5 o más.\n');
  fila(['g', 'M', '″/px', 'mínimo (″)', 'luz / modelo', 'luz del modelo', 'ΣF pintada de la estrella', 'cruz modelo / estrella pintada', 'v junto al disco', 'pantalla, pico (DN)', 'pantalla, px ≥ 5 DN', '¿se ve?']);
  fila(Array(12).fill('---'));
  cadaCelda(function (g, fe) {
    var r = medida(g, fe, true);
    fila([g, t(r.M, 0), t(r.px, 2), t(r.minimo, 0), t(r.luz, 3), t(r.modelo, 1), t(r.estrella, 0), t(r.modelo / r.estrella, 3), t(r.v, 1), t(r.pico, 1), r.largo, r.largo >= 5 ? 'sí' : 'no']);
  });
}
function prediccion() {
  console.log('Sin el render. Luz de cada cruz entre la del modelo (brazo de 1 mm, espejo recortado por la pupila), y su primer mínimo en ″.\n');
  fila(['g', 'M', 'nueva: luz', 'nueva: mínimo', 'error (px)', 'vieja: luz', 'vieja: mínimo', 'error (px)', 'brazo 2 mm: luz', 'brazo 1,25 mm: luz', 'sin recorte de pupila: luz']);
  fila(Array(11).fill('---'));
  cadaCelda(function (g, fe) {
    var m = modelo(g, fe, 1);
    function l(mapa) { return t(H.sumaMapa(mapa) / m.luz, 3); }
    function min(mapa) { return H.primerMinimo(mapa) * m.px; }
    function err(mapa) { return t((min(mapa) - SEP) / m.px, 2); }
    var n = cruzLey(g, fe, 1, 0.02), v = cruzVieja(g);
    fila([g, t(m.M, 0), l(n), t(min(n), 0), err(n), l(v), t(min(v), 0), err(v), l(cruzLey(g, fe, 2, 0.02)), l(cruzLey(g, fe, 1.25, 0.02)), l(cruzLey(g, fe, 1, 0.02, true))]);
  });

  console.log('\nPotencia: grosores de brazo, de 0,30 a 3,00 mm de 0,01 en 0,01, que pasan cada listón en todas sus celdas.');
  var pasa = [[], []];
  for (var i = 30; i <= 300; i++) {
    var w = i / 100, dentro = [true, true];
    cadaCelda(function (g, fe) {
      var m = modelo(g, fe, 1), mapa = cruzLey(g, fe, w, 0.02);
      if (criterio1(g, fe) && !(Math.abs(H.primerMinimo(mapa) - SEP / m.px) <= 1)) dentro[0] = false;
      if (!(Math.abs(H.sumaMapa(mapa) / m.luz - 1) <= 0.2)) dentro[1] = false;
    });
    dentro.forEach(function (d, k) { if (d) pasa[k].push(w); });
  }
  pasa.forEach(function (p, k) { console.log('  criterio ' + (k + 1) + ': ' + p.length + ' grosores, de ' + p[0] + ' a ' + p[p.length - 1] + ' mm'); });

  console.log('\nFase: forma (%) entre la cruz en un vértice y la misma movida medio píxel en diagonal, sin anclarla (caso malo; listón, 2 %).');
  [[2, 55], [6, 12], [8, 55]].forEach(function (c) {
    var a = cruzLey(c[0], c[1], 1, 0.02), b = {};
    // Movida medio píxel, cada píxel se reparte a partes iguales entre los cuatro que toca.
    Object.keys(a).forEach(function (k) {
      var x = parseInt(k, 10), y = parseInt(k.split(',')[1], 10);
      [0, 1].forEach(function (dx) { [0, 1].forEach(function (dy) { suma(b, x + dx, y + dy, a[k] / 4); }); });
    });
    console.log('  g ' + c[0] + ' a ' + c[1] + ' mm: ' + t(100 * H.forma(a, b), 1));
  });

  console.log('\nPantalla: v de la ley nueva junto al disco (en su borde, como en --tabla) y píxeles de cada espiga con v ≥ 5 (hasta 180).');
  console.log('Con SQM 21, lo que se ve en pantalla es v más el realce de adaptacionLocal, que solo suma: es un mínimo.\n');
  fila(['g', 'M', 'v junto al disco', 'px con v ≥ 5', '¿se verá?']); fila(Array(5).fill('---'));
  cadaCelda(function (g, fe) {
    var p = H.medir({ g: g, fe: fe, pantalla: false }).plan, n = cruzLey(g, fe, 1, 0.02), b = Math.ceil(Math.max(p.Rtot, p.Ra)) + 1, largo = 0;
    for (var i = b; i < 180; i++) if (valor(n[i + ',0'] || 0) >= 5) largo++;
    fila([g, t(modelo(g, fe, 1).M, 0), t(valor(n[b + ',0'] || 0), 1), largo, largo >= 5 ? 'sí' : 'no']);
  });
}
if (require.main === module) {
  if (process.argv[2] === '--tabla') tabla(); else if (process.argv[2] === '--prediccion') prediccion();
}
