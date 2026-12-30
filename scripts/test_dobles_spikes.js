#!/usr/bin/env node
/* Test de dobles en resources/js/bitacora-gaia-render.js: ¿la cruz de la araña de
   una doble es la suma de las de sus dos componentes sueltas? ¿Mantiene cada
   componente su propio color, sin mezclarse con el de su pareja? Y la ley de la
   cruz (ADR 0071, #882): su forma depende del aumento, y su luz, de la magnitud.
   La cruz se mide en la capa de estrellas, que es la que se ve.

   Sin dependencias:  node scripts/test_dobles_spikes.js */
'use strict';
var H = require('./harness_auditoria_estrellas.js'), T = require('./test_cruz_882.js');
var R = global.window.BitacoraGaiaRender;

// Un contexto que solo anota los gradientes: el color de cada estrella.
var gradientes = [];
function fakeCtx(el) {
  return new Proxy({}, {
    get: function (t, prop) {
      if (prop === 'canvas') return el;
      if (prop === 'createRadialGradient') return function () {
        var g = { stops: [] };
        g.addColorStop = function (pos, color) { g.stops.push([pos, color]); };
        gradientes.push(g);
        return g;
      };
      return (prop in t) ? t[prop] : function () {};
    }
  });
}

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) { console.log('  ok   ' + etiqueta); }
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}

console.log('1. La cruz de una doble es la suma de las de sus dos componentes sueltas');
// Doble apretada: A a -2.5" del centro y B a +2.5" (sep total 5").
var base = { ra: 0, dec: 0, arcmin: 30, afov: 100, apertura: 457, conGlow: true, arana: true, mlim: 17 };
var A = [-2.5 / 3600, 0, 3.1, 1.0], B = [2.5 / 3600, 0, 5.1, -0.2];   // dorada y azulada
function cruz(estrellas) { return R.capaEstrellas(estrellas, base, 720).cruz || []; }
var a = cruz([A]), b = cruz([B]), ab = cruz([A, B]), peor = 0, pico = 0;
for (var i = 0; i < ab.length; i++) { peor = Math.max(peor, Math.abs(ab[i] - a[i] - b[i])); pico = Math.max(pico, ab[i]); }
ok(pico > 0 && peor <= 1e-6 * pico, 'peor diferencia ' + peor.toExponential(1) + ' cielos sobre un pico de ' + pico.toFixed(1) + ' (el redondeo de Float32)');

console.log('\n2. Cada componente conserva su propio color (no se mezclan)');
R.dibujar(fakeCtx({ width: 64, height: 64 }), [A, B], base);
// Núcleo (dibujarEstrellaColor) tiene 5 stops; aureola (dibujarAureola) tiene 4:
// filtra solo los núcleos, en el mismo orden que las estrellas (A, B).
var nucleos = gradientes.filter(function (g) { return g.stops.length === 5; });
var colA = nucleos[0].stops[1][1], colB = nucleos[1].stops[1][1];
var esperA = R.colorEstrella(1.0, false, 3.1, 457), esperB = R.colorEstrella(-0.2, false, 5.1, 457);
ok(colA.indexOf(esperA.join(',')) !== -1,
  'A sale con SU color (dorado, ' + colA + '), esperado rgb ' + esperA.join(','));
ok(colB.indexOf(esperB.join(',')) !== -1,
  'B sale con SU color (azulada, ' + colB + '), esperado rgb ' + esperB.join(','));
ok(colA !== colB, 'A y B no comparten el mismo color (no hay mezcla entre componentes)');


function mide(op) { var m = T.cruzRender(op); return { minimo: H.primerMinimo(m), luz: H.sumaMapa(m) }; }
var de48 = mide({ g: 2, fe: 25 }), de96 = mide({ g: 2, fe: 12.5 }), tenue = mide({ g: 4.5, fe: 25 });

console.log('\n3. Al doblar el aumento, de 48 a 96×, el primer mínimo de la espiga se va al doble de lejos');
ok(Math.abs(de48.minimo - 16.5) <= 1 && Math.abs(de96.minimo - 32.5) <= 1, 'mag 2: de ' + de48.minimo + ' a ' + de96.minimo + ' px (16,5 y 32,5 según la ley, ±1)');

console.log('\n4. Con 2,5 magnitudes menos, la espiga tiene la misma forma y diez veces menos luz');
ok(Math.abs(de48.minimo - tenue.minimo) <= 1, 'mag 2 y 4,5 a 48×: primer mínimo a ' + de48.minimo + ' y ' + tenue.minimo + ' px (±1)');
ok(Math.abs(de48.luz / tenue.luz / 10 - 1) <= 0.05, 'la luz se divide por ' + (de48.luz / tenue.luz).toFixed(2) + ' (10 ±5 %)');
console.log('\n' + (fallos === 0 ? '✓ Todo correcto.' : '✗ ' + fallos + ' fallo(s).'));
process.exit(fallos === 0 ? 0 : 1);
