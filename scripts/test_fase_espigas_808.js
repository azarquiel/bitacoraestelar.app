#!/usr/bin/env node
/* Las espigas y el glow no cambian con la fase subpíxel (#808): § Enmienda #808 de
   simulador_ocular/docs/adr/0061-la-capa-de-estrellas-se-rasteriza-por-area.md.
   Son unas pocas celdas de los listones; todas las mide
   scripts/spike_808_fase.js. Caso malo: en el glow, la misma celda por el lienzo
   (rasterArea: false), que es lo que se hacía antes; en la cruz, la misma sin anclar
   al vértice (la ley de la cruz cambió en #882, ADR 0071).

   Sin red ni WordPress: node scripts/test_fase_espigas_808.js */
'use strict';
var H = require('./harness_auditoria_estrellas.js'), T = require('./test_cruz_882.js'), R = global.window.BitacoraGaiaRender;
var fallos = 0;
function ok(cond, etiqueta) { console.log((cond ? '  ok   ' : '  FALLA ') + etiqueta); if (!cond) fallos++; }

// |Δ| en % entre la estrella centrada en un vértice de píxel y movida medio píxel en diagonal.
function fase(op) {
  var m = [0, 0.5].map(function (d) {
    var o = Object.assign({ dx: d, dy: d, conCapa: true }, op), con = H.medir(o), r = { F: con.lineal.sumaF, P: con.pantalla.suma };
    if (op.arana) {
      var sin = H.medir(Object.assign({}, o, { arana: false }));
      r.E = r.P - sin.pantalla.suma;
      r.mapa = H.mapaFlujo(con, sin);
    } else r.mapa = H.mapaFlujo(con);
    return r;
  }), a = m[0], b = m[1];
  return {
    F: 100 * Math.abs(b.F / a.F - 1), P: 100 * Math.abs(b.P / a.P - 1), E: 100 * Math.abs(b.E - a.E) / a.P,
    cruz: 100 * Math.abs(H.sumaMapa(b.mapa) / H.sumaMapa(a.mapa) - 1), forma: 100 * H.forma(a.mapa, b.mapa), mapa: a.mapa
  };
}
function texto(f, claves) { return claves.map(function (k) { return k + ' ' + f[k].toFixed(2); }).join(', '); }

console.log('1. Con la fase, ≤ 2 % de ΣF (F, y el de la cruz sola), de Σ de pantalla (P o la parte de la espiga, E) y de forma');
var glow = H.medir({ g: 5, fe: 55, pantalla: false }).mlim + 1;
[
  [{ g: 2, fe: 55, arana: true }, ['F', 'cruz', 'P', 'forma']],
  [{ g: 6, fe: 12, arana: true }, ['F', 'cruz', 'P', 'forma']],
  [{ g: 8, fe: 55, arana: true }, ['F', 'cruz', 'E', 'forma']],   // E y no P: hasta #810 el disco solo pasaba del 2 % en pantalla
  [{ g: glow, fe: 55 }, ['F', 'P', 'forma']]
].forEach(function (c) {
  var nombre = 'g ' + c[0].g.toFixed(1) + ' a ' + c[0].fe + ' mm' + (c[0].arana ? ' con araña' : ' (glow)');
  var f = fase(c[0]), cruz = c[0].arana, malo = cruz ? { forma: 100 * H.forma(f.mapa, T.sinAnclar(f.mapa)) } : fase(Object.assign({ rasterArea: false }, c[0]));
  ok(c[1].every(function (k) { return f[k] <= 2; }), nombre + ': ' + texto(f, c[1]));
  ok(c[1].some(function (k) { return malo[k] > 2; }), nombre + (cruz ? ', sin anclar' : ', por el lienzo') + ' se rechaza: ' + texto(malo, cruz ? ['forma'] : c[1]));
});

console.log('2. La estrella centrada no cambia al girarla 90°, y cerca de un borde es la misma, recortada');
// A 340 px del centro se sale un brazo; a 358, parte del glow, que recortado no se ajusta a su flujo continuo: de ahí sus 0,5 v.
[['la cruz', { g: 2, fe: 55, arana: true }, 340, 1e-3], ['el glow', { g: glow, fe: 55 }, 358, 0.5]].forEach(function (caso) {
  function capa(dx, dy) { return H.medir(Object.assign({ pantalla: false, conCapa: true, dx: dx, dy: dy }, caso[1])).capa; }
  var N = H.REF.size, a = capa(0, 0), lejos = caso[2];
  function peor(b, origen) {   // origen(x, y): el píxel de `a` que tiene que salir ahí
    var p = 0;
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var o = origen(x, y), dentro = o[0] >= 0 && o[0] < N && o[1] >= 0 && o[1] < N;
      for (var c = 0; c < 3; c++) p = Math.max(p, Math.abs(b[(y * N + x) * 3 + c] - (dentro ? a[(o[1] * N + o[0]) * 3 + c] : 0)));
    }
    return p;
  }
  var giro = peor(a, function (x, y) { return [N - 1 - y, x]; });
  ok(giro < 1e-3, caso[0] + ' al girar, ' + giro.toExponential(1) + ' v');
  [[lejos, 0], [-lejos, 0], [0, lejos], [0, -lejos]].forEach(function (d) {
    var borde = peor(capa(d[0], d[1]), function (x, y) { return [x - d[0], y - d[1]]; });
    ok(borde < caso[3], caso[0] + ' junto al borde (' + d + '), ' + borde.toExponential(1) + ' v');
  });
});

console.log('3. Fuera del disco, la cruz centrada es la de la ley (ADR 0071) a ±3 v en los tres canales (estrella roja), también en otro campo y otro lienzo');
[{}, { afov: 100 }, { size: 1440 }].forEach(function (otro) {
  var op = Object.assign({ g: 2, fe: 12, bprp: 2, arana: true, pantalla: false, conCapa: true }, otro), N = op.size || H.REF.size;
  var a = H.medir(op), ley = T.cruzLey(Object.assign({}, op, { g: R.magVGaia([0, 0, op.g, op.bprp]) })), X = Math.round(a.x), Y = Math.round(a.y), peor = 0, max = [0, 0, 0];
  var luz = a.plan.col.map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });   // sRGB a luz
  for (var p = 0; p < N * N; p++) {
    var x = p % N, y = Math.floor(p / N);
    if (Math.hypot(x + 0.5 - a.x, y + 0.5 - a.y) < Math.max(a.plan.Rtot, a.plan.Ra) + 1) continue;
    var F = ley[(x - X) + ',' + (y - Y)] || 0;
    for (var c = 0; c < 3; c++) {
      peor = Math.max(peor, Math.abs(a.capa[p * 3 + c] - (F > 0 ? R.valorDeFlujo(F * luz[c], 1, a.rango) : 0)));
      max[c] = Math.max(max[c], a.capa[p * 3 + c]);
    }
  }
  var nombre = (op.afov || H.REF.afov) + '° y ' + N + ' px: ';
  ok(peor <= 3, nombre + 'peor diferencia ' + peor.toFixed(2) + ' v');
  ok(max[0] > max[2] + 10, nombre + 'sale teñida, R ' + max[0].toFixed(0) + ', B ' + max[2].toFixed(0));
});

console.log('4. La cruz centrada lleva la luz de la ley (ADR 0071), ±1 %');
[2, 6, 8, 9.5].forEach(function (g) {
  var F = [true, false].map(function (a) { return H.medir({ g: g, fe: 55, arana: a, pantalla: false }).lineal.sumaF; }), d = 100 * ((F[0] - F[1]) / H.sumaMapa(T.cruzLey({ g: g, fe: 55 })) - 1);
  ok(Math.abs(d) <= 1, 'g ' + g + ': ' + (F[0] - F[1]).toFixed(2) + ' (' + d.toFixed(2) + ' %)');
});

console.log('5. Solo la cruz y el glow van al vértice: el disco se queda en su sitio');
[false, true].forEach(function (a) {
  var m = H.mapaFlujo(H.medir({ g: 8, fe: 55, dx: 0.25, arana: a, pantalla: false, conCapa: true }));
  var x = Object.keys(m).reduce(function (s, k) { return s + m[k] * (parseInt(k, 10) + 0.5); }, 0) / H.sumaMapa(m);
  ok(Math.abs(x - 0.25) < 0.05, 'movida 0,25 px, ' + (a ? 'con' : 'sin') + ' araña: su centro está a ' + x.toFixed(3) + ' px del vértice');
});

console.log('6. El glow es blanco también en una estrella roja');
(function () {
  var c = H.medir({ g: glow, fe: 55, bprp: 2, pantalla: false, conCapa: true }).capa, luz = 0, tinte = 0;
  for (var i = 0; i < c.length; i += 3) { luz = Math.max(luz, c[i]); tinte = Math.max(tinte, Math.abs(c[i] - c[i + 1]), Math.abs(c[i] - c[i + 2])); }
  ok(luz > 1 && tinte === 0, 'pico ' + luz.toFixed(1) + ' v, diferencia entre canales ' + tinte.toFixed(2) + ' v');
})();

console.log('7. Ninguna estrella pasa por el lienzo');
(function () {
  var crear = global.document.createElement, lienzos = 0;
  global.document.createElement = function () { lienzos++; return crear.apply(this, arguments); };
  function cuenta(op) { lienzos = 0; H.medir(Object.assign({ pantalla: false }, op)); return lienzos; }
  ok(cuenta({ g: 6, fe: 55, arana: true }) === 0, 'con espigas');
  ok(cuenta({ g: glow, fe: 55 }) === 0, 'con glow');
  ok(cuenta({ g: 6, fe: 55, arana: true, rasterArea: false }) > 0, 'con rasterArea: false sí pasa');
  global.document.createElement = crear;
})();

console.log('8. En otro campo aparente el glow cambia de radio, y su luz con el cuadrado del radio, ±1 %');
(function () {
  function mide(afov) { return H.medir({ g: glow, fe: 55, afov: afov, pantalla: false }); }
  var a = mide(H.REF.afov);
  [50, 100].forEach(function (afov) {
    var b = mide(afov), k = b.plan.r / a.plan.r, d = 100 * (b.lineal.sumaF / a.lineal.sumaF / (k * k) - 1);
    ok(Math.abs(k - 1) > 0.05 && Math.abs(d) <= 1, afov + '°: radio × ' + k.toFixed(3) + ', luz a ' + d.toFixed(2) + ' % de lo que toca');
  });
})();

console.log(fallos ? '\n✗ ' + fallos + ' fallo(s).' : '\n✓ Todo correcto.');
process.exit(fallos ? 1 : 0);
