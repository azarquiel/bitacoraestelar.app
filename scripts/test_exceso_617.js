#!/usr/bin/env node
/* #617 · Huella del campo ACS y regla del prerregistro (ADR 0039, «El exceso de
   filas en 0,5-1 r_h: `num` o `c`»). node scripts/test_exceso_617.js */
'use strict';
var X = require('./exceso_617.js');

var fallos = 0;
function ok(cond, msg) {
  if (cond) console.log('  ok   ' + msg);
  else { fallos++; console.error('  FALLA ' + msg); }
}

// Huella: cuadrado de 40″ con 4 estrellas por celda de 4″ → 10×10 celdas, el
// borde erosionado deja 8×8; una celda suelta lejos no entra.
var hst = [];
for (var x = 0; x < 40; x += 2) for (var y = 0; y < 40; y += 2) hst.push({ x: x + 0.5, y: y + 0.5 });
hst.push({ x: 100.5, y: 100.5 }, { x: 101, y: 101 }, { x: 101.5, y: 101.5 });
var h = X.huella(hst, 4, 3);
ok(h.celdas.length === 64, 'huella erosionada: ' + h.celdas.length + ' celdas (64)');
ok(h.dentro({ x: 20, y: 20 }) && !h.dentro({ x: 1, y: 1 }) && !h.dentro({ x: 101, y: 101 }), 'dentro(): centro sí, borde y celda suelta no');

// Regla: el caso malo (todo el exceso en un término) falla ese término y no el otro.
var v = X.veredicto({ nHst: 1300, nMod: 466, nGaia: 1300, cMod: 0.98 });
ok(v.num.falla && !v.k.falla, 'todo en num (R_num 2,79): falla num, no k');
v = X.veredicto({ nHst: 1300, nMod: 1300, nGaia: 1300, cMod: 0.358 });
ok(!v.num.falla && v.k.falla, 'todo en k (c_emp/c_mod 2,79): falla k, no num');
v = X.veredicto({ nHst: 1300, nMod: 1250, nGaia: 640, cMod: 0.5 });
ok(!v.num.falla && !v.k.falla && v.noCuadra, 'ninguno falla: el método no cuadra');
// Fuera de la banda pero dentro de 2σ: no falla (N pequeño).
v = X.veredicto({ nHst: 10, nMod: 7, nGaia: 5, cMod: 0.5 });
ok(!v.num.falla, 'R_num 1,43 con N = 10 (σ 0,45): no falla');

ok(v.cuadra === false, 'producto 1,43 no cuadra con 2,79');
ok(X.veredicto({ nHst: 1300, nMod: 466, nGaia: 1300, cMod: 0.98 }).cuadra, 'producto 2,85 cuadra');

// Control: 47 ± 10 puntos; el 95,6 % de «todas las filas» no pasa.
ok(X.control(47, 100) && X.control(57, 100) && !X.control(58, 100) && !X.control(2527, 2643), 'control 47 ± 10: 57 sí, 58 y 95,6 no');

// #619: criterio de recuento (5/6 parámetros = ruwe no nulo, y BP−RP).
ok(X.recuperada({ ruwe: 1.0, color: true }) && !X.recuperada({ ruwe: null, color: true }) &&
   !X.recuperada({ ruwe: 1.0, color: false }) && X.recuperada({ ruwe: 5, color: true }), 'recuperada: ruwe no nulo y BP−RP; ruwe alto no excluye');

// #619: lectura con el criterio y con todas las filas.
var M = { nHst: 1187, nMod: 1281 }, CM = 0.362;
function lee(nCrit, nTodas) {
  return X.lectura619(X.veredicto({ nHst: M.nHst, nMod: M.nMod, nGaia: nCrit, cMod: CM }),
                      X.veredicto({ nHst: M.nHst, nMod: M.nMod, nGaia: nTodas, cMod: CM }));
}
ok(lee(430, 1296) === 'c-cuenta', 'criterio cuadra con c_mod y todas las filas no: falla lo que cuenta c');
ok(lee(1000, 1296) === 'k', 'criterio también lejos de c_mod: falla k');
ok(lee(430, 430) === 'ninguno', 'criterio y todas cuadran: ninguno');
ok(X.lectura619(X.veredicto({ nHst: 1187, nMod: 400, nGaia: 430, cMod: CM }), X.veredicto({ nHst: 1187, nMod: 400, nGaia: 1296, cMod: CM })) === 'num',
   'R_num 2,97 con k dentro: falla num');
ok(X.lectura619(X.veredicto({ nHst: 1187, nMod: 400, nGaia: 1000, cMod: CM }), X.veredicto({ nHst: 1187, nMod: 400, nGaia: 1296, cMod: CM })) === 'num y k',
   'R_num 2,97 y c_crit/c_mod 2,33: fallan los dos');

console.log('#621 · control fuera de M13');
var cf = X.controlFuera;
ok(X.control(70, 100, 77) && !X.control(66, 100, 77), 'control con la Tabla A.1 del cúmulo: 77 ± 10');
ok(cf([{ a1: 48, nHst: 100, nCrit: 50, nTodas: 95 }]).lectura === 'vale', 'con potencia y N_crit dentro: vale');
ok(cf([{ a1: 48, nHst: 100, nCrit: 50, nTodas: 95 }, { a1: 77, nHst: 100, nCrit: 50, nTodas: 99 }]).lectura === 'no vale', 'falla en uno con potencia: no vale');
var sp = cf([{ a1: 77, nHst: 100, nCrit: 50, nTodas: 85 }, { a1: 48, nHst: 100, nCrit: 50, nTodas: 95 }]);
ok(sp.lectura === 'vale' && sp.votos[0].potencia === false, 'sin potencia no vota (todas las filas dentro de ±10)');
ok(cf([{ a1: 77, nHst: 100, nCrit: 70, nTodas: 85 }]).lectura === 'sin veredicto', 'nadie con potencia: sin veredicto');

console.log('#657 · num del núcleo contra HST');
var s7 = X.salida657, P = { cobertura: [0.99, 0.98], cruce: [0.99, 0.97] };
// Orden de las celdas: [0-0,25 17-18, 0-0,25 18-19, 0,25-0,5 17-18, 0,25-0,5 18-19].
function celdas(rs, nMod) { return rs.map(function (r, i) { return { nHst: Math.round(r * nMod), nMod: nMod, puerta: i % 2 === 0 }; }); }
ok(s7(celdas([1, 0.5, 1, 0.5], 400), P).salida === 'no concluye', 'solo sobra V 18-19 (sin puerta de completitud): no concluye');
ok(s7(celdas([1, 0.5, 0.6, 0.5], 400), P).salida === 'sobra', 'sobra una celda de V 17-18: sobra');
ok(s7(celdas([1, 0.95, 1.05, 1], 400), P).salida === 'cuadra', 'R ≈ 1 en las 4 celdas: cuadra');
ok(s7(celdas([0.5, 0.5, 0.5, 0.5], 400), P).salida === 'sobra', 'caso malo num ×0,5: sobra');
ok(s7(celdas([0.31, 1, 1, 1], 360), P).salida === 'sobra', 'una celda a 0,31: sobra');
ok(s7(celdas([1.5, 1, 1, 1], 400), P).salida === 'no concluye', 'R 1,5 (signo contrario): no concluye');
ok(s7(celdas([1, 1, 1, 1], 400), { cobertura: [0.85, 0.99], cruce: [1, 1] }).salida === 'no concluye', 'cobertura 85 % < 90 %: no concluye');
ok(s7(celdas([0.5, 1, 1, 1], 400), { cobertura: [1, 1], cruce: [0.94, 1] }).salida === 'no concluye', 'cruce 94 % < 95 %: no concluye aunque sobre');
ok(s7(celdas([1, 1, 1, 1], 20), P).salida === 'no concluye', 'num 20 < 32: sin potencia, no concluye');
ok(s7(celdas([0.75, 1, 1, 1], 40), P).salida === 'cuadra', 'R 0,75 con num 40 (σ 0,14): dentro de 2σ, cuadra');

console.log('#657 · puerta de completitud con estrellas artificiales');
var pc = X.puertaCompletitud;
// Celda = subceldas { n inyectadas, rec recuperadas, w peso HST }; 12 subceldas de n cada una, peso igual.
function cc(fs, n) { return fs.map(function (fr) { var s = []; for (var j = 0; j < 12; j++) s.push({ n: n, rec: Math.round(fr * n), w: 1 }); return s; }); }
function lect(fs, n) { return pc(cc(fs, n)).lectura; }
ok(lect([0.99, 0.98, 0.99, 0.99], 50) === 'pasa', 'f ≈ 0,99 en las 4 celdas: pasa');
ok(lect([0.80, 0.80, 0.80, 0.80], 50) === 'no pasa', 'caso malo f = 0,80: no pasa');
ok(lect([0.99, 0.80, 0.99, 0.99], 50) === 'no pasa', 'una celda a 0,80: no pasa');
ok(lect([0.95, 0.95, 0.95, 0.95], 100) === 'pasa', 'f = 0,95 justo: pasa (≥)');
ok(lect([0.99, 0.94, 0.99, 0.99], 50) === 'no concluye', 'f 0,94 a < 2σ de 0,95: no concluye');
// 11 subceldas con f = 1 (peso 10) y una con f = 0 (peso 6): f = 0,948 y σ de Wald = 0 («no pasa» de más);
// con la σ bajo f = 0,95 (0,010), f + 2σ = 0,968: no concluye.
var mezcla = []; for (var jm = 0; jm < 11; jm++) mezcla.push({ n: 40, rec: 40, w: 10 }); mezcla.push({ n: 40, rec: 0, w: 6 });
ok(pc([mezcla, cc([1], 50)[0], cc([1], 50)[0], cc([1], 50)[0]]).celdas[0].estado === 'no concluye', 'f 0,948 con subceldas a f = 0 y 1: σ bajo f = 0,95, no concluye');
ok(lect([1, 1, 1, 1], 1) === 'no concluye', 'σ(f = 0,80) > 0,075 (poca potencia): no concluye');
var pond = X.fPonderada([{ n: 100, rec: 100, w: 3 }, { n: 100, rec: 80, w: 1 }]);
ok(Math.abs(pond.f - 0.95) < 1e-12, 'f ponderada con el peso HST: (3·1 + 1·0,8)/4 = 0,95');
ok(X.fPonderada([{ n: 0, rec: 0, w: 5 }, { n: 100, rec: 100, w: 1 }]).sinEntrada, 'subcelda con peso HST y sin inyectadas: sin entrada');
ok(lect([1, 1, 1, 1], 50) === 'pasa' && pc([[{ n: 0, rec: 0, w: 5 }, { n: 100, rec: 100, w: 1 }], cc([1], 50)[0], cc([1], 50)[0], cc([1], 50)[0]]).lectura === 'no concluye',
   'una subcelda sin inyectadas: no concluye');

if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
console.log('\ntodo ok');
