#!/usr/bin/env node
/* #842 · La regla del ADR 0066: qué fila repetida se quita y qué veredicto sale,
   con casos sintéticos, y que la web dibuja las mismas filas que juzgó el guion.
   La medida está en scripts/spike_842_todas_las_filas.js.
   node scripts/test_regla_842.js */
'use strict';
var assert = require('assert'), fs = require('fs'), path = require('path');
var M = require('./spike_842_todas_las_filas.js'), plano = require('./spike_680_dr4.js').plano;

function fila(x, g) { return { x: x, y: 0, g: g }; }
function gs(filas) { return filas.map(function (p) { return p.g; }); }

// Repetidas: a < 0,2″ queda solo la más brillante; más lejos, las dos.
assert.deepStrictEqual(gs(M.sinRepetidas([fila(0, 16), fila(0.15, 15)], 0.2)), [15]);
assert.deepStrictEqual(gs(M.sinRepetidas([fila(0, 16), fila(0.25, 15)], 0.2)), [16, 15]);
assert.strictEqual(M.sinRepetidas([fila(0, 15), fila(0.1, 15)], 0.2).length, 1);   // empate: queda una, no cero

// Veredicto: los límites 0,8 y 1,2 entran; basta un anillo fuera; con pocas estrellas no se decide.
function anillo(t, n) { return { id: 'ngc0000', anillo: [0, 30], t: t, n: n || 100 }; }
assert.ok(/^PASA/.test(M.veredicto([anillo(0.8), anillo(1), anillo(1.2)])));
assert.ok(/^NO PASA/.test(M.veredicto([anillo(1), anillo(1.201)])));
assert.ok(/^NO PASA/.test(M.veredicto([anillo(0.799), anillo(1)])));
assert.ok(/^NO PASA/.test(M.veredicto([anillo(NaN)])));
assert.ok(/^NO SE PUEDE DECIDIR/.test(M.veredicto([anillo(1), anillo(1, 99)])));

/* La web, por pintarCumulo. Con mlim −99 toda fila del catálogo pasa por la cola del
   glow y con aCrowd = 2 ninguna se funde: sale lo que la regla deja. La vista apunta
   a 1° del centro, porque la distancia va con el coseno del cúmulo y no el de la vista. */
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos;
var tuc = C.fichaDeFila(global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === 'NGC 104'; })[0]);
C.poblacionCacheada(tuc, 0).aCrowd = function () { return 2; };
function web(filas, release) {
  filas.release = release;
  return R.pintarCumulo(new Float32Array(16 * 16), tuc, {
    ra0: tuc.ra, dec0: tuc.dec + 1, arcmin: 20, size: 16, apertura: 200, estrellas: filas, realization: 0, mlim: -99,
    cielo: { pupilaSalida: 2, pupilaOjo: 7, sqm: 21.5, transmision: 0.9, aumentos: 100, perceptual: true }
  }).estrellas;
}

// A mano: cadena de tres (la quitada sigue quitando), empate en G (queda la primera), una
// de campo que quita a una miembro, y una miembro suelta sin 5/6p ni color, que se dibuja.
function en(xAs, g, campo) { return [tuc.ra + xAs / 3600 / Math.cos(tuc.dec * Math.PI / 180), tuc.dec, g, 1, !!campo, true]; }
var mano = [en(0, 15), en(0.15, 14), en(0.3, 13), en(5, 16), en(5.1, 16), en(10, 14, true), en(10.1, 15), en(20, 17)];
mano[7][3] = null; mano[7][5] = false;
assert.deepStrictEqual(web(mano, 'dr4').map(function (f) { return mano.indexOf(f); }), [2, 3, 5, 7]);
// Las mismas filas en una lista de DR3: como antes del ADR 0066, no se quita ninguna repetida.
var enDr3 = web(mano);
assert.deepStrictEqual(mano.map(function (f) { return enDr3.indexOf(f) >= 0; }), [true, true, true, true, true, true, true, false]);

// 47 Tuc, ya visto y con más de mil parejas a ≤ 0,2″: la web elige las filas del guion.
var c = { id: 'ngc0104', ra: tuc.ra, dec: tuc.dec }, crudas = M.gaia(c, 'dr4');
var csv = fs.readFileSync(path.join(__dirname, '../simulador_ocular/docs/validacion/dr4_722/ngc0104_dr4.csv'), 'utf8');
var filas = csv.trim().split('\n').slice(1).map(function (l) {
  var v = l.split(',');
  return [Math.fround(v[0]), Math.fround(v[1]), +v[2], v[3] === '' ? null : +v[3], false, /^(1|true|t)$/i.test(v[4].trim())];
});
// Hasta 139″: el guion corta en 140 y una fila del borde pierde allí a su vecina.
function claves(l) { return l.filter(function (p) { return Math.hypot(p.x, p.y) <= 139; }).map(function (p) { return [p.x, p.y, p.g].join(); }).sort(); }
var delGuion = claves(M.sinRepetidas(crudas, M.SEP));
var deLaWeb = claves(web(filas, 'dr4').map(function (f) { var p = plano(c, f[0], f[1]); p.g = f[2]; return p; }));
var quitadas = claves(crudas).length - delGuion.length;
assert.ok(quitadas > 1000, 'el caso trae repetidas: ' + quitadas);
assert.ok(deLaWeb.join('|') === delGuion.join('|'), 'la web y el guion eligen filas distintas: ' + deLaWeb.length + ' y ' + delGuion.length);

console.log('ok: regla del ADR 0066 (#842); en 47 Tuc la web y el guion dejan las mismas ' + delGuion.length + ' filas y quitan ' + quitadas);
