/* #590, ADR 0039 §0 sexies: el reparto nuevo no cuenta nada dos veces ni deja huecos, y su lectura contra
   Hubble distingue pasar, no pasar y no concluir. Solo modelo: no lee Gaia ni Hubble. */
'use strict';
var assert = require('assert'), P = require('./spike_590_reparto.js'), J = P.J, rh = J.rh;

// Una fila por debajo del borde no entra: su luz ya está en el velo. La del borde, sí.
var S = [J.estrella(rh, 0, P.BORDE), J.estrella(rh, 0, P.BORDE + 0.001), J.estrella(0, rh, 12)];
var Q = P.reparto(S);
assert.deepStrictEqual(Q.map(function (s) { return s.m; }), [P.BORDE, 12]);

// El velo de cada estrella es toda la luz del modelo por debajo del borde, no solo la que le falta a DR4.
assert.ok(Math.abs(Q[0].velo / (P.pob.sigma(rh) * P.pob.S1(P.BORDE)) - 1) < 1e-9);
assert.ok(Q[0].velo > S[0].velo);

// Catálogo brillante exacto + velo = modelo en cada anillo; con las filas débiles dentro, sobra luz.
var justo = new Float64Array(7), brillante = P.pob.S1(-Infinity) - P.pob.S1(P.BORDE);
for (var a = 1; a < 7; a++) justo[a] = brillante * P.integral(J.ANILLOS[a - 1] * rh, Math.min(J.ANILLOS[a] * rh, P.pob.rtAs), P.pob.sigma);
P.conservacion(justo).forEach(function (f) { assert.ok(Math.abs(f.q - 1) < 1e-9, f.etq + ' ' + f.q); });
assert.strictEqual(P.pasaConservacion(P.conservacion(justo)), true);
assert.strictEqual(P.pasaConservacion(P.conservacion(justo.map(function (x) { return 1.3 * x; }))), false);
assert.strictEqual(P.pasaConservacion([]), false);   // sin anillos con potencia no se pasa
// Un exceso en el núcleo que cuadra el total no tapa la falta de fuera.
var fuera = justo.map(function (x, a) { return a > 2 ? 0.9 * x : x; }), falta = 0;
fuera.forEach(function (x, a) { falta += justo[a] - x; });
fuera[1] += falta;
var tapado = P.conservacion(fuera).reduce(function (z, f) { z[f.etq] = f; return z; }, {});
assert.ok(tapado.total.ok && tapado['0,5-8'].pot && !tapado['0,5-8'].ok);

// Solo mide con --medir: una opción mal escrita o ninguna se para antes de leer datos.
[[], ['--prueba=1'], ['--diseño'], ['--medir', '--prueba=1'], ['--medir', '--diseno'], ['--prueba']].forEach(function (a) {
  var s = require('child_process').spawnSync(process.execPath, [require.resolve('./spike_590_reparto.js')].concat(a), { encoding: 'utf8' });
  assert.ok(s.status !== 0 && /elige una|pide un número/.test(s.stderr) && !s.stdout, a.join(' ') + ': ' + s.stderr);
});

// Lo que se compara con Hubble sale del velo que se dibuja, y una fila débil que se quede cuenta dos veces.
var dentro = function () { return true; }, solo = P.deposito(1, [rh], [], dentro), debil = J.estrella(rh, 0, P.BORDE + 1);
assert.ok(Math.abs(solo / (P.pob.sigma(rh) * (P.pob.S1(P.BORDE) - P.pob.S1(P.FONDO))) - 1) < 1e-9);
assert.ok(Math.abs(P.deposito(1, [rh], [debil], dentro) - solo - debil.F) < 1e-12 * solo + 1e-9 * debil.F);
assert.strictEqual(P.deposito(1, [rh], P.reparto([debil]), dentro), solo);

// Lectura: dentro entera, fuera entera, a caballo.
assert.strictEqual(P.lectura(1, 0.01, 0.02).estado, 'PASA');
assert.strictEqual(P.lectura(0.8, 0.01, 0.02).estado, 'NO PASA');
assert.strictEqual(P.lectura(1.25, 0.01, 0.02).estado, 'NO PASA');
assert.strictEqual(P.lectura(P.BANDA[0], 0.01, 0.02).estado, 'NO CONCLUYE');
assert.ok(P.efectoCero(2) > P.efectoCero(1));
console.log('todo ok');
