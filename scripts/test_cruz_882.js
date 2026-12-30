#!/usr/bin/env node
/* La cruz de la araña mide y brilla lo que dice la física (#882):
   simulador_ocular/docs/adr/0071-la-cruz-de-la-arana-es-la-de-la-difraccion.md.
   Mide con el arnés de la auditoría la cruz sola (la estrella con araña menos la
   misma sin ella) y la compara con la ley de una rendija, calculada aquí aparte.

     node scripts/test_cruz_882.js                → el test
     node scripts/test_cruz_882.js --tabla        → lo que mide el render, celda a celda
     node scripts/test_cruz_882.js --prediccion   → lo que dará la ley, sin la cruz del render
     node scripts/test_cruz_882.js --grande       → la ley en el lienzo de 1440 px
     node scripts/test_cruz_882.js --disco        → lo que la cruz cambia dentro del disco
     node scripts/test_cruz_882.js --huella       → SHA-1 de la capa y de la pantalla sin araña */
'use strict';
var H = require('./harness_auditoria_estrellas.js');
var R = global.window.BitacoraGaiaRender;
var FES = [55, 40, 25, 12, 6], GS = [2, 6, 8];   // 22, 30, 48, 100 y 200×
var RANGO = 11.5, SEP = 555e-6 * 206264.806;     // SEP: primer mínimo con un brazo de 1 mm, en segundos de arco
var CORTE = 0.02, VENTANA = 360;
// Fuera del equipo de referencia: otra apertura, otra pupila del ojo y el lienzo mayor de producción (PROC_MAX_GAIA).
var OTROS = [{ D: 406, f: 2080, fe: 40 }, { D: 100, f: 600, fe: 20 }, { P: 5, fe: 55 }, { size: 1440, fe: 12 }];

/* La cruz de una rendija en la celda op (la del arnés): su luz entera, en cielos por píxel. */
function modelo(op, w) {
  var D = op.D || H.REF.D, afov = op.afov || H.REF.afov, size = op.size || H.REF.size;
  var M = (op.f || H.REF.f) / op.fe, px = afov * 60 / M * 60 / size, ojo = Math.min(D, (op.P || H.REF.P) * M);
  return { M: M, px: px, luz: Math.pow(10, 0.4 * (21 - op.g)) / (px * px) * 8 * w / (Math.PI * (ojo + 0.25 * D)) };
}
function valor(F) { return 255 * 2.5 * Math.log10(1 + F) / RANGO; }
function suma(mapa, x, y, F) { var k = x + ',' + y; mapa[k] = (mapa[k] || 0) + F; }
// m: filas a cada lado del eje, 1 con 720 px y más con un lienzo mayor; la última puede ir a medias. F, la luz de las m juntas.
function cuatro(mapa, i, F, m) {
  for (var j = 0; j < (m || 1); j++) {
    var f = F * Math.min(1, (m || 1) - j) / (m || 1);
    [j, -1 - j].forEach(function (fila) { suma(mapa, i, fila, f); suma(mapa, -1 - i, fila, f); suma(mapa, fila, i, f); suma(mapa, fila, -1 - i, f); });
  }
}
function escala(op) { return Math.max(1, (op.size || H.REF.size) / 720); }

/* Las dos cruces, píxel a píxel y sin el render. La vieja es la de 24db396 (largo por brillo, sin
   aumento); la nueva, la ley del ADR 0071 con su corte. Sirven de predicción y de caso malo. */
function cruzVieja(g) {
  var mapa = {}, L = Math.min(320, 6 * Math.pow(10, 0.2 * (10 - g))) * 60 / H.REF.afov, alfa = 255 * Math.min(1, 0.8 * (10 - g) / 5);
  for (var i = 0; i + 0.5 < L; i++) {
    var u = (i + 0.5) / L, a = 2 * Math.PI * u, s = Math.sin(a) / a, g0 = Math.min(1, u / 0.12);
    cuatro(mapa, i, Math.pow(10, alfa * s * s * (1 - u) * g0 * g0 * (3 - 2 * g0) * Math.exp(-10 / 9) * RANGO / 637.5) - 1);
  }
  return mapa;
}
function cruzLey(op, w) {
  var m = modelo(op, w || 1), paso = m.px * (w || 1) / SEP, mapa = {}, filas = escala(op), pico = m.luz * paso / 4 / filas;
  for (var i = 0; i < (op.size || H.REF.size) / 2 && (i === 0 ? pico > CORTE : i < Math.sqrt(pico / CORTE) / Math.PI / paso); i++) {
    var a = 2 * Math.PI * (i + 0.5) * paso, b = a * 50 / 555;
    cuatro(mapa, i, filas * pico * 2 * (1 - Math.cos(a) * Math.sin(b) / b) / (a * a), op.dosFilas ? 1 : filas);
  }
  return mapa;
}
/* La cruz sin anclar al vértice, medio píxel fuera en diagonal: cada píxel, a partes iguales entre los cuatro que toca. */
function sinAnclar(mapa) {
  var b = {};
  Object.keys(mapa).forEach(function (k) {
    var c = k.split(',');
    [0, 1].forEach(function (dx) { [0, 1].forEach(function (dy) { suma(b, +c[0] + dx, +c[1] + dy, mapa[k] / 4); }); });
  });
  return b;
}

// L882-1: error del primer mínimo, en px. L882-2: luz de la cruz entre la del modelo.
function errorMinimo(op, mapa) { return H.primerMinimo(mapa) - SEP / modelo(op, 1).px; }
function luz(op, mapa) { return H.sumaMapa(mapa) / modelo(op, 1).luz; }
function pasa1(op, mapa) { return Math.abs(errorMinimo(op, mapa)) <= 1; }
function pasa2(op, mapa) { return Math.abs(luz(op, mapa) - 1) <= 0.2; }
/* L882-6: lo que la espiga derecha añade en pantalla fuera del disco. pico, en niveles; largo, los píxeles con
   5 o más, hasta 180, en píxeles de un lienzo de 720. Se ve si son 5 o más. Con cruz (un mapa), esa en vez de la
   del render, como luz extensa o como diga modo (un caso malo del arnés: puntual, nivel o difusa); con color, teñida.
   perfil: lo que añade cada canal de cada píxel. disco: lo mismo en el cuadro del disco; caida, los niveles que la
   cruz quita al píxel del disco que más pierde (0 o menos). */
var SIN = {};
function pantalla(op, cruz, modo, color) {
  var e = escala(op), o = Object.assign({ conCapa: true, ventana: VENTANA * e }, op), clave = JSON.stringify(o), m = VENTANA / 2 * e;
  var sin = SIN[clave] || (SIN[clave] = H.medir(o)), r = { pico: 0, largo: 0, perfil: [], disco: [], caida: 0 };
  var con = H.medir(Object.assign(cruz ? { cruz: cruz, color: color } : { arana: true }, o, modo && { [modo]: true }));
  r.borde = Math.ceil(Math.max(sin.plan.Rtot, sin.plan.Ra)) + 1; r.col = sin.plan.col;
  for (var i = r.borde; i < m; i++) {
    var d = con.pantalla.dn(m + i, m) - sin.pantalla.dn(m + i, m);
    if (d > r.pico) r.pico = d;
    if (d >= 5) r.largo += 1 / e;
    for (var ch = 0; ch < 3; ch++) r.perfil.push(con.pantalla.canal(m + i, m, ch) - sin.pantalla.canal(m + i, m, ch));
  }
  for (var y = m - r.borde; y < m + r.borde; y++) for (var x = m - r.borde; x < m + r.borde; x++) {
    r.caida = Math.min(r.caida, con.pantalla.dn(x, y) - sin.pantalla.dn(x, y));
    for (var k = 0; k < 3; k++) r.disco.push(con.pantalla.canal(x, y, k) - sin.pantalla.canal(x, y, k));
  }
  r.seVe = r.largo >= 5;
  return r;
}
// La mayor diferencia, canal a canal de cada píxel, entre dos pantallas: en la espiga (perfil) o en el disco.
function difieren(a, b, zona) { zona = zona || 'perfil'; return Math.max.apply(null, a[zona].map(function (v, i) { return Math.abs(v - b[zona][i]); })); }
// La regla de L882-6 sobre las pantallas de g 2 y de g 8, en el orden de FES.
function pasa6(g2, g8) {
  return g2.every(function (p) { return p.seVe; }) && g2[4].largo >= 3 * g2[0].largo && g8.every(function (p) { return !p.seVe; });
}
function por(mapa, k) { var b = {}; Object.keys(mapa).forEach(function (q) { b[q] = mapa[q] * k; }); return b; }
/* La pantalla de la ley: la magnitud es la V, que es la del plan, y cada canal lleva la luz del color de la estrella.
   mala: un caso malo, que cambia la magnitud (g), el color (0-1 por canal) o la luz (k). */
function luzSRGB(v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
function pantallaLey(op, mala, modo) {
  var c = Object.assign({ g: R.magVGaia([0, 0, op.g, op.bprp]), k: 1, color: op.bprp && pantalla(op, {}).col.map(luzSRGB) }, mala);
  return pantalla(op, por(cruzLey(Object.assign({}, op, { g: c.g })), c.k), modo, c.color);
}
// L882-6b, fuera de la estrella blanca con SQM 21: otro cielo y una estrella roja, con sus casos malos.
var OTRAS6 = [
  [{ g: 2, fe: 12, sqm: 18 }, 'g 2 a 100× con SQM 18', { 'la cruz en unidades del cielo de la escena': { k: Math.pow(10, 0.4 * 3) } }],
  [{ g: 2, fe: 12, bprp: 2 }, 'g 2 y BP−RP 2 a 100×', { 'la cruz gris': { color: null }, 'el color sin descodificar': 'col', 'la G en vez de la V': { g: 2 } }]
];
// Lo que separa de la ley, en niveles, cada caso malo de una de esas celdas.
function malas6(c) {
  var ley = pantallaLey(c[0]);
  return Object.keys(c[2]).map(function (n) {
    var m = c[2][n] === 'col' ? { color: ley.col.map(function (v) { return v / 255; }) } : c[2][n];
    return [n, difieren(pantallaLey(c[0], m), ley)];
  });
}
/* L882-8, dentro del disco: g 2 a los cinco aumentos y, donde el cielo de la estrella y el pintado se separan
   (más de 167× con 7 mm de pupila), más aumento, otra magnitud, otro espejo, una estrella roja y el lienzo de 1440. */
var CELDAS8 = celdas([2], FES).concat([{ g: 2, fe: 7 }, { g: 4, fe: 6 }, { g: 2, fe: 4 }, { g: 2, fe: 3 }, { g: 2, fe: 5, D: 100, f: 1000 }, { g: 2, fe: 6, bprp: 2 }, { g: 2, fe: 6, size: 1440 }]);
function pasa8(p) { return p.caida >= -6; }
/* L882-8c: con luz difusa debajo (18 mag/arcsec²), la espiga fuera del disco es la de esa luz más la de la cruz. Devuelve lo
   que se separa de ella el render y la lectura mala: sumar la luz que la cruz daría sola sobre el cielo. La mala solo vale
   con los dos cielos iguales: con más aumento se le suma la resta de los dos cielos (#892). */
var CELDAS8C = [{ g: 2, fe: 12, base: 18 }, { g: 2, fe: 6, base: 18 }];
function sobreDifusa(op) {
  var ley = pantallaLey(op, null, 'difusa');
  return (separados(modelo(op, 1).M) ? [pantalla(op)] : [pantalla(op), pantallaLey(op)]).map(function (p) { return difieren(p, ley); });
}
// La cruz que pinta el render, en flujo.
function cruzRender(op) {
  var o = Object.assign({ conCapa: true, pantalla: false }, op);
  return H.mapaFlujo(H.medir(Object.assign({ arana: true }, o)), H.medir(o));
}
module.exports = { cruzLey: cruzLey, sinAnclar: sinAnclar, cruzRender: cruzRender };

function t(x, n) { return isFinite(x) ? x.toFixed(n) : '—'; }
function fila(c) { console.log('| ' + c.join(' | ') + ' |'); }
function cabecera(c) { console.log(''); fila(c); fila(c.map(function () { return '---'; })); }
function celdas(gs, fes) { return [].concat.apply([], gs.map(function (g) { return fes.map(function (fe) { return { g: g, fe: fe }; }); })); }
var CELDAS1 = celdas([2, 6], [25, 12, 6]), CELDAS2 = celdas(GS, FES);
var CELDAS2B = [].concat.apply([], OTROS.map(function (o) { return GS.map(function (g) { return Object.assign({ g: g }, o); }); }));
function equipo(op) { return (op.D || H.REF.D) + ' mm, pupila ' + (op.P || H.REF.P) + (op.size ? ', lienzo ' + op.size : ''); }

function tabla() {
  console.log('Cruz medida (con araña menos sin ella). Marco lineal, en cielos por píxel; las tres últimas, marco pantalla.');
  console.log('Pantalla: niveles que la espiga derecha añade fuera del disco, y píxeles (hasta 180) en que añade 5 o más.');
  cabecera(['equipo', 'g', 'M', '″/px', 'mínimo (″)', 'error (px)', 'luz / modelo', 'pantalla, pico (DN)', 'pantalla, px ≥ 5 DN', '¿se ve?']);
  CELDAS2.concat(CELDAS2B).forEach(function (op) {
    var m = modelo(op, 1), mapa = cruzRender(op), p = pantalla(op);
    fila([equipo(op), op.g, t(m.M, 0), t(m.px, 2), t(H.primerMinimo(mapa) * m.px, 0), t(errorMinimo(op, mapa), 2), t(luz(op, mapa), 3), t(p.pico, 1), p.largo, p.seVe ? 'sí' : 'no']);
  });
}

function prediccion() {
  console.log('Sin la cruz del render. Luz de cada cruz entre la del modelo (brazo de 1 mm, espejo recortado por la pupila) y su primer mínimo.');
  console.log('Casos malos: la ley de 24db396, brazo de 2 mm, y el modelo con el espejo en 200 mm, con la pupila en 7 mm o sin recorte de pupila.');
  cabecera(['equipo', 'g', 'M', 'nueva: luz', 'nueva: mínimo (″)', 'error (px)', 'vieja: luz', 'vieja: mínimo (″)', 'error (px)', '2 mm: luz', 'D fija: luz', 'pupila fija: luz', 'sin recorte: luz']);
  CELDAS2.concat(CELDAS2B).forEach(function (op) {
    var m = modelo(op, 1), n = cruzLey(op), v = cruzVieja(op.g);
    function otra(cambio) { return t(luz(op, cruzLey(Object.assign({}, op, cambio))), 3); }
    fila([equipo(op), op.g, t(m.M, 0), t(luz(op, n), 3), t(H.primerMinimo(n) * m.px, 0), t(errorMinimo(op, n), 2), t(luz(op, v), 3), t(H.primerMinimo(v) * m.px, 0), t(errorMinimo(op, v), 2),
      t(luz(op, cruzLey(op, 2)), 3), otra({ D: 200 }), otra({ P: 7 }), otra({ P: 1000 })]);
  });

  console.log('\nPotencia: grosores de brazo, de 0,30 a 3,00 mm de 0,01 en 0,01, que pasan cada listón en todas sus celdas.');
  [[CELDAS1, pasa1], [CELDAS2.concat(CELDAS2B), pasa2]].forEach(function (c, k) {
    var p = [];
    for (var i = 30; i <= 300; i++) if (c[0].every(function (op) { return c[1](op, cruzLey(op, i / 100)); })) p.push(i / 100);
    console.log('  L882-' + (k + 1) + ': ' + p.length + ' grosores, de ' + p[0] + ' a ' + p[p.length - 1] + ' mm');
  });

  console.log('\nFase: forma (%) entre la cruz en un vértice y la misma movida medio píxel en diagonal, sin anclarla (caso malo; listón, 2 %).');
  [[2, 55], [6, 12], [8, 55]].forEach(function (c) {
    var a = cruzLey({ g: c[0], fe: c[1] });
    console.log('  g ' + c[0] + ' a ' + c[1] + ' mm: ' + t(100 * H.forma(a, sinAnclar(a)), 1));
  });

  console.log('\nEl corte, ' + CORTE + ' cielos por píxel, son ' + t(valor(CORTE), 2) + ' niveles de 255 en el marco lineal; en pantalla, los que añade la luz extensa:');
  console.log('  ' + FES.map(function (fe) { return t(H.REF.f / fe, 0) + '×: ' + t(nivelExtenso(CORTE, fe), 2); }).join('; '));
  console.log('Con el secundario en 0,20 y 0,33 veces el espejo, la luz es la de 0,25 por:');
  [22, 200].forEach(function (M) {
    var ojo = Math.min(200, 7 * M);
    console.log('  ' + M + '×: ' + [0.2, 0.33].map(function (d) { return t((ojo + 50) / (ojo + 200 * d), 3); }).join(' y '));
  });

  console.log('\nPantalla, por el pintarFot de producción: niveles que añade la espiga derecha fuera del disco (pico) y píxeles con 5 o más (hasta 180).');
  console.log('Extensa: la cruz entra como luz difusa, la que pierde brillo con la pupila de salida. Puntual: como las estrellas, sin perderlo.');
  console.log('Vieja: la ley de 24db396, puntual.');
  cabecera(['g', 'M', 'extensa: pico (DN)', 'extensa: px', '¿se ve?', 'puntual: pico (DN)', 'puntual: px', '¿se ve?', 'vieja: pico (DN)', 'vieja: px', '¿se ve?']);
  celdas([2, 5, 6, 7, 8, 11], FES).forEach(function (op) {
    var n = cruzLey(op), p = [pantalla(op, n), pantalla(op, n, 'puntual'), pantalla(op, cruzVieja(op.g), 'puntual')];
    fila([].concat.apply([op.g, t(modelo(op, 1).M, 0)], p.map(function (q) { return [t(q.pico, 1), q.largo, q.seVe ? 'sí' : 'no']; })));
  });
  console.log('\nExtensa: la magnitud más débil cuya cruz se ve, de 0,5 en 0,5. Entre paréntesis, la del ojo (§ 5 de la nota, ±1 mag).');
  FES.forEach(function (fe, k) {
    var ult = NaN;
    for (var g = 2; g <= 8.5; g += 0.5) if (pantalla({ g: g, fe: fe }, cruzLey({ g: g, fe: fe })).seVe) ult = g;
    console.log('  ' + t(H.REF.f / fe, 0) + '×: ' + t(ult, 1) + ' (' + [4.5, 4.9, 5.1, 5.7, 6.2][k] + ')');
  });

  console.log('\nPotencia de L882-6: la luz de la ley por un factor. Regla: g 2 se ve a los cinco aumentos y con 3 veces más píxeles a 200× que a 22×, y g 8');
  console.log('a ninguno. Diferencia: la mayor, en niveles, entre esa cruz y la de la ley en las diez celdas (listón, 1).');
  cabecera(['factor', '¿pasa la regla?', 'diferencia (DN)']);
  var ley = fila5(2).concat(fila5(8));
  [0.25, 0.5, 0.7, 0.8, 0.9, 0.95, 1, 1.05, 1.1, 1.2, 1.5, 2, 4].forEach(function (k) {
    var q = fila5(2, k).concat(fila5(8, k));
    fila([k, pasa6(q.slice(0, 5), q.slice(5)) ? 'sí' : 'no', t(Math.max.apply(null, q.map(function (p, i) { return difieren(p, ley[i]); })), 1)]);
  });

  console.log('\nOtro cielo y una estrella roja: niveles sobre el fondo de cada canal en el píxel más vivo de la espiga, y lo que se separa de la ley cada caso malo (listón, 1).');
  OTRAS6.forEach(function (c) {
    var p = pantallaLey(c[0]), i = 3 * Math.floor(p.perfil.indexOf(Math.max.apply(null, p.perfil)) / 3);
    console.log('  ' + c[1] + ': ' + p.perfil.slice(i, i + 3).map(function (v) { return t(v, 0); }).join(', ') + '. ' + malas6(c).map(function (m) { return m[0] + ', ' + t(m[1], 0); }).join('; '));
  });
  console.log('Control: la estrella blanca a 100 y 200×, sumada a la capa, se separa fuera del disco de la misma como luz difusa por pintarFot ' + [12, 6].map(function (fe) {
    var blanca = { g: 2, fe: fe };
    return t(difieren(pantallaLey(blanca), pantallaLey(blanca, null, 'difusa')), 0);
  }).join(' y ') + ' niveles.');
}
// Niveles que añade en pantalla una luz extensa F (cielos), lejos de la estrella y sin los 8 bits.
function nivelExtenso(F, fe) {
  var o = { g: 8, fe: fe, conCapa: true, salida8: false, ventana: VENTANA }, m = VENTANA / 2;
  return H.medir(Object.assign({ cruz: { '100,100': F } }, o)).pantalla.dn(m + 100, m + 100) - H.medir(o).pantalla.dn(m + 100, m + 100);
}
// Las cinco pantallas de la ley para una magnitud, con su luz por k.
function fila5(g, k) { return FES.map(function (fe) { return pantalla({ g: g, fe: fe }, por(cruzLey({ g: g, fe: fe }), k || 1)); }); }
// Lienzo de 1440 px, el mayor de producción: la espiga ensancha con el lienzo o se queda en dos filas (caso malo).
function grande() {
  console.log('Lienzo de 1440 px: pantalla de la ley con el ancho escalado al lienzo y con las dos filas fijas (caso malo). Píxeles, de un lienzo de 720.');
  cabecera(['g', 'M', 'escalado: pico (DN)', 'escalado: px', '¿se ve?', 'dos filas: pico (DN)', 'dos filas: px', '¿se ve?']);
  celdas([2, 8], FES).forEach(function (op) {
    op.size = 1440;
    fila([].concat.apply([op.g, t(modelo(op, 1).M, 0)], [false, true].map(function (dos) {
      var p = pantalla(op, cruzLey(Object.assign({ dosFilas: dos }, op))); return [t(p.pico, 1), p.largo, p.seVe ? 'sí' : 'no'];
    })));
  });
}

function cielo(M, sqm) {
  return R.ctxFotometrico({ pupilaSalida: H.REF.D / M, pupilaOjo: H.REF.P, sqm: sqm || H.REF.sqm, transmision: H.REF.T, aumentos: M, perceptual: true });
}
function separados(M) { var c = cielo(M); return c.FcieloEstrella !== c.FcieloPintado; }
// Lo que la resta de los dos cielos de pintarFot, sin adaptacionLocal, quita a un píxel de la capa por la luz difusa de debajo.
function resta(v, M, base, m) {
  var c = cielo(M), C = c.FcieloPintado, E = c.FcieloEstrella, F = R.flujoDeValor(v, 1, m.rango) * m.Fref;
  var n = cielo(M, -2.5 * Math.log10(c.Fcielo + Math.pow(10, 0.4 * (21 - base)) * m.Fref)).nivelFondo - c.nivelFondo, dif = R.flujoDeValor(n, C, m.rango);
  var antes = c.nivelFondo + R.valorDeFlujo(F, E, m.rango);
  return Math.min(255, antes + n - R.valorDeFlujo(dif, E, m.rango) + R.valorDeFlujo(F + dif, E, m.rango) - R.valorDeFlujo(F, E, m.rango)) - Math.min(255, antes);
}
function disco() {
  console.log('Dentro del disco: los niveles que la cruz quita al píxel que más pierde, y lo que cada suma se separa de la ley, canal a canal.');
  console.log('Ley: la luz de la cruz se suma a la que ya pinta la estrella. Debajo: entra con la luz difusa, debajo de la estrella. Niveles: se suman los niveles.');
  console.log('Vieja: la cruz de 24db396, puntual.');
  cabecera(['equipo', 'g', 'M', 'render: caída', 'render: separación', 'ley: caída', 'debajo: caída', 'debajo: separación', 'niveles: caída', 'niveles: separación', 'vieja: caída']);
  CELDAS8.forEach(function (op) {
    var p = pantalla(op), ley = pantallaLey(op), d = pantallaLey(op, null, 'difusa'), n = pantallaLey(op, null, 'nivel');
    fila([equipo(op) + (op.bprp ? ', BP−RP ' + op.bprp : ''), op.g, t(modelo(op, 1).M, 0), t(p.caida, 0), t(difieren(p, ley, 'disco'), 0), t(ley.caida, 0),
      t(d.caida, 0), t(difieren(d, ley, 'disco'), 0), t(n.caida, 0), t(difieren(n, ley, 'disco'), 0), t(pantalla(op, cruzVieja(op.g), 'puntual').caida, 0)]);
  });
  console.log('\nCon luz difusa uniforme de 18 mag/arcsec² debajo, fuera del disco: niveles que se separa la espiga de la luz difusa más la cruz.');
  CELDAS8C.forEach(function (op) {
    var d = sobreDifusa(op);
    console.log('  g 2 a ' + t(modelo(op, 1).M, 0) + '×: render, ' + t(d[0], 0) + (d.length > 1 ? '; la cruz sola sobre el cielo, ' + t(d[1], 0) : ''));
  });
  console.log('\nMás brillante que las celdas de L882-8 (sin listón): caída con la cruz del render y con la de 24db396, puntual.');
  [12, 6].forEach(function (fe) {
    var op = { g: 0, fe: fe };
    console.log('  g 0 a ' + t(modelo(op, 1).M, 0) + '×: render, ' + t(pantalla(op).caida, 0) + '; vieja, ' + t(pantalla(op, cruzVieja(0), 'puntual').caida, 0));
  });
  var M = 100;
  while (!separados(M)) M += 0.1;
  console.log('\nCon 200 mm, 7 mm de pupila y SQM 21, el cielo de la estrella y el pintado se separan a partir de ' + t(M, 1) + '×.');
  console.log('\nSin araña: niveles que una luz difusa uniforme debajo de g 2 (200 mm) quita al píxel del disco que más pierde, sin umbral ni realce.');
  console.log('Entre paréntesis, lo que quita solo la resta de los dos cielos, sin adaptacionLocal.');
  cabecera(['mag/arcsec²', '100×', '200×', '400×']);
  [18, 19, 20].forEach(function (base) {
    fila([base].concat([12, 6, 3].map(function (fe) {
      var o = { g: 2, fe: fe, conCapa: true, ventana: VENTANA }, m = VENTANA / 2, peor = 0;
      var con = H.medir(Object.assign({ base: base }, o)), sin = H.medir(Object.assign({ base: 40 }, o)), b = Math.ceil(sin.plan.Rtot) + 1;
      for (var y = m - b; y < m + b; y++) for (var x = m - b; x < m + b; x++) peor = Math.min(peor, con.pantalla.dn(x, y) - sin.pantalla.dn(x, y));
      var sola = sin.capa.reduce(function (p, v) { return v > 0 ? Math.min(p, resta(v, sin.M, base, sin)) : p; }, 0);
      return t(peor, 0) + ' (' + t(sola, 1) + ')';
    })));
  });
}

/* SHA-1 de la capa y de la pantalla en siete celdas; la última lleva luz difusa, máscara y parche, que pintarFot trata aparte. */
function huellas(arana) {
  var fs = require('fs'), path = require('path'), L = require('./lib_lienzo_software.js');
  function sha(a) { return require('crypto').createHash('sha1').update(Buffer.from(a.buffer, a.byteOffset, a.byteLength)).digest('hex'); }
  function csv(f) {
    var l = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').trim().split('\n'), cab = l.shift().split(',');
    var ig = cab.indexOf('phot_g_mean_mag') >= 0 ? cab.indexOf('phot_g_mean_mag') : cab.indexOf('g'), ib = cab.indexOf('bp_rp');
    return l.map(function (s) { var c = s.split(','); return [+c[0], +c[1], +c[ig], ib >= 0 && c[ib] !== '' ? +c[ib] : null]; });
  }
  var m45 = csv('scripts/fixtures/gaia/niebla_m45.csv'), m13 = csv('simulador_ocular/docs/validacion/m13_gaia_dr3.csv');
  return [['g 2 a 22×', [[56.75, 24.117, 2, null]], 56.75, 24.117, 200, 22], ['g 6 a 48×', [[56.75, 24.117, 6, null]], 56.75, 24.117, 200, 48], ['g 8 a 200×', [[56.75, 24.117, 8, null]], 56.75, 24.117, 200, 200],
   ['M45, 200 mm, 30×', m45, 56.75, 24.117, 200, 30], ['M45, 406 mm, 52×', m45, 56.75, 24.117, 406, 52], ['M13, 406 mm, 52×', m13, 250.4234, 36.4613, 406, 52], ['M45, 200 mm, 30×, con difuso', m45, 56.75, 24.117, 200, 30, true]].map(function (c) {
    var D = c[4], M = c[5], cielo = { pupilaSalida: D / M, pupilaOjo: 7, sqm: 21, transmision: 0.8, aumentos: M, perceptual: true };
    var mlim = R.magLimite({ apertura: D, aumentos: M, transmision: 0.8, sqm: 21, pupilaOjo: 7 });
    var capa = R.capaEstrellas(c[1], { ra: c[2], dec: c[3], arcmin: 68 * 60 / M, mlim: mlim, afov: 68, apertura: D, conGlow: true, carbono: false, carbonoMag: null, arana: !!arana, pupilaOjo: 7 }, 720);
    var ctx = L.crearLienzo(720, 720).getContext('2d');
    var difuso = new Float32Array(720 * 720);
    if (c[6]) {   // una mancha: la mitad derecha, marcada a media visibilidad; el tercio de arriba, con parche
      cielo.difusoMask = new Float32Array(720 * 720).fill(-1); cielo.difusoParche = new Float32Array(720 * 720);
      for (var i = 0; i < 720 * 720; i++) {
        var x = i % 720 - 360, y = Math.floor(i / 720) - 360;
        difuso[i] = 0.5 * Math.pow(10, -0.4 * 21) * Math.exp(-(x * x + y * y) / 3e4);
        if (x > 0) cielo.difusoMask[i] = 0.5;
        if (y < -120) cielo.difusoParche[i] = difuso[i] / 2;
      }
    }
    R.pintarFot(difuso, ctx, cielo, capa, 0);
    return c[0] + ': capa ' + sha(capa) + ', pantalla ' + sha(ctx.getImageData(0, 0, 720, 720).data);
  });
}
function huella() { console.log('Sin araña: SHA-1 de la capa de estrellas y de los píxeles de pantalla.\n\n' + huellas(false).join('\n')); }

function test() {
  var fallos = 0;
  function ok(cond, etiqueta) { console.log((cond ? '  ok   ' : '  FALLA ') + etiqueta); if (!cond) fallos++; }
  function nombre(op) { return 'g ' + op.g + ' a ' + t(modelo(op, 1).M, 0) + '×, ' + equipo(op); }

  console.log('1. El primer mínimo está a 114″ de la estrella, a 1 px como mucho (L882-1)');
  CELDAS1.forEach(function (op) { var m = cruzRender(op); ok(pasa1(op, m), nombre(op) + ': ' + t(errorMinimo(op, m), 2) + ' px'); });
  ok(!CELDAS1.every(function (op) { return pasa1(op, cruzVieja(op.g)); }), 'la ley de antes de #882 se rechaza');

  console.log('2. La cruz lleva la luz del modelo, ±20 % (L882-2), también con otro espejo y otra pupila');
  CELDAS2.concat(CELDAS2B).forEach(function (op) { var m = cruzRender(op); ok(pasa2(op, m), nombre(op) + ': ' + t(luz(op, m), 3)); });
  ok(!CELDAS2.every(function (op) { return pasa2(op, cruzVieja(op.g)); }), 'la ley de antes de #882 se rechaza');
  [['el espejo fijo en 200 mm', { D: 200 }], ['la pupila fija en 7 mm', { P: 7 }], ['el espejo sin recortar por la pupila', { P: 1000 }]].forEach(function (c) {
    ok(!CELDAS2.concat(CELDAS2B).every(function (op) { return pasa2(op, cruzLey(Object.assign({}, op, c[1]))); }), 'con ' + c[0] + ' se rechaza');
  });

  console.log('3. En pantalla, la cruz de magnitud 2 se ve y se alarga con el aumento; la de magnitud 8 no se ve (L882-6)');
  var g2 = FES.map(function (fe) { return pantalla({ g: 2, fe: fe }); }), g8 = FES.map(function (fe) { return pantalla({ g: 8, fe: fe }); });
  function largos(a) { return a.map(function (p) { return p.largo; }).join(', '); }
  ok(pasa6(g2, g8), 'píxeles con 5 niveles o más, g 2: ' + largos(g2) + '; g 8: ' + largos(g8));
  var ley = fila5(2).concat(fila5(8)), dif = g2.concat(g8).map(function (p, i) { return difieren(p, ley[i]); });
  ok(Math.max.apply(null, dif) <= 1, 'la pantalla es la de la ley, a 1 nivel como mucho: ' + dif.map(function (d) { return t(d, 1); }).join(', '));
  ok([0.95, 1.05].every(function (k) { return fila5(2, k).some(function (p, i) { return difieren(p, ley[i]) > 1; }); }), 'con un 5 % más o menos de luz se rechaza');
  function puntuales(g, ley) { return FES.map(function (fe) { return pantalla({ g: g, fe: fe }, ley({ g: g, fe: fe }), 'puntual'); }); }
  function vieja(op) { return cruzVieja(op.g); }
  ok(!pasa6(puntuales(2, vieja), puntuales(8, vieja)), 'la ley de antes de #882 se rechaza');
  ok(!pasa6(puntuales(2, cruzLey), puntuales(8, cruzLey)), 'la cruz sin perder brillo con la pupila de salida se rechaza');
  [25, 12].forEach(function (fe) {
    var op = { g: 8, fe: fe, size: 1440 }, p = pantalla(op), dos = pantalla(op, cruzLey(Object.assign({ dosFilas: true }, op)));
    ok(!p.seVe && (fe !== 12 || dos.seVe), 'lienzo de 1440, g 8 a ' + t(modelo(op, 1).M, 0) + '×: ' + p.largo + ' px; con dos filas fijas, ' + dos.largo + (dos.seVe ? ', se rechaza' : ''));
  });
  OTRAS6.forEach(function (c) {
    var d = difieren(pantalla(c[0]), pantallaLey(c[0]));
    ok(d <= 1, c[1] + ', la de la ley, a 1 nivel como mucho en cada canal: ' + t(d, 1));
    malas6(c).forEach(function (m) { ok(m[1] > 1, m[0] + ' se rechaza: ' + t(m[1], 0)); });
  });

  console.log('4. La cruz no oscurece el disco de su estrella (L882-8)');
  var malos = { difusa: [], nivel: [] };
  CELDAS8.forEach(function (op) {
    var p = pantalla(op), l = pantallaLey(op), d = difieren(p, l, 'disco');
    ok(pasa8(p) && d <= 1, nombre(op) + (op.bprp ? ', BP−RP ' + op.bprp : '') + ': quita ' + t(-p.caida, 0) + ' niveles como mucho; a ' + t(d, 0) + ' de la ley');
    Object.keys(malos).forEach(function (m) { var q = pantallaLey(op, null, m); malos[m].push([pasa8(q), difieren(q, l, 'disco')]); });
  });
  ok(!malos.difusa.every(function (m) { return m[0]; }), 'la cruz debajo de la estrella, con la luz difusa, se rechaza');
  ok(malos.nivel.some(function (m) { return m[1] > 1; }), 'sumar los niveles en vez de la luz se rechaza');
  var debajo = CELDAS8C.map(sobreDifusa);
  ok(debajo.every(function (d) { return d[0] <= 1; }), 'con luz difusa debajo, la espiga es la de las dos luces, a 1 nivel como mucho: ' + debajo.map(function (d) { return t(d[0], 0); }).join(', '));
  ok(debajo[0][1] > 1, 'sumar la cruz sola sobre el cielo se rechaza a 100×: ' + t(debajo[0][1], 0));

  console.log('5. Sin araña no cambia nada: ni la capa ni la pantalla (L882-5)');
  var antes = require('fs').readFileSync(__dirname + '/../simulador_ocular/docs/validacion/cruz_882_huella.txt', 'utf8').trim().split('\n').slice(-7);
  var sin = huellas(false), con = huellas(true);
  sin.forEach(function (h, i) { ok(h === antes[i], h.split(':')[0]); });
  ok(con[3] !== antes[3] && con[6] !== antes[6], 'con araña, las dos de M45 a 30× cambian: se rechazan');

  console.log(fallos ? '\n✗ ' + fallos + ' fallo(s).' : '\n✓ Todo correcto.');
  process.exit(fallos ? 1 : 0);
}
if (require.main === module) ({ '--tabla': tabla, '--prediccion': prediccion, '--huella': huella, '--grande': grande, '--disco': disco }[process.argv[2]] || test)();
