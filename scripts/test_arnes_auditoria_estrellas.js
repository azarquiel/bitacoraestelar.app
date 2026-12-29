#!/usr/bin/env node
/* El arnés de la auditoría del pintado de estrellas mide el render REAL (#544).

   Criterios del ticket que se pueden fijar con un test:
     1. Pasa por capaEstrellas y pintarFot de producción y no copia ni los stops
        del sprite ni la rampa del alpha (ADR 0008). Prueba de que no es vacuo
        (ADR 0005): si producción cambia CFG.brillo, la medida cambia con él.
     2. Dos marcos separados (ADR 0006): lo lineal no lleva campos en DN y lo de
        pantalla no lleva v ni flujo.
     3. La FWHM sale del perfil radial interpolado: continua frente a d, sin los
        escalones del recuento de píxeles (3,39 / 4,07 / 5,17 px).
     5. Acepta cualquier g y una estrella fuera del centro.
   El 4 (cifras frente a la nota) y el 6 (nota actualizada) son de documentación:
   simulador_ocular/docs/notas/20261112_auditoria_pintado_estrellas.md.

   node scripts/test_arnes_auditoria_estrellas.js */
'use strict';
var fs = require('fs'), path = require('path');
var H = require('./harness_auditoria_estrellas.js');
var R = global.window.BitacoraGaiaRender;

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) console.log('  ok   ' + etiqueta);
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}

// 1. Sin copias de la ley y por la cadena de producción.
var fuente = fs.readFileSync(path.join(__dirname, 'harness_auditoria_estrellas.js'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');   // el código, sin comentarios
ok(!/addColorStop|dCore|magBlanco|alfaMin|rampa/.test(fuente), 'el arnés no contiene stops del sprite ni la rampa del alpha');
var llamadas = { capaEstrellas: 0, pintarFot: 0 };
Object.keys(llamadas).forEach(function (k) {
  var real = R[k];
  R[k] = function () { llamadas[k]++; return real.apply(this, arguments); };
});
var base = H.medir({ fe: 12, g: 12.5 });
ok(llamadas.capaEstrellas === 1 && llamadas.pintarFot === 1, 'una medida llama una vez a capaEstrellas y a pintarFot (' + JSON.stringify(llamadas) + ')');
var brillo = R.config.brillo;
R.config.brillo = brillo * 0.5;
var mitad;
try { mitad = H.medir({ fe: 12, g: 12.5, pantalla: false }); } finally { R.config.brillo = brillo; }
var razon = mitad.lineal.sumaV / base.lineal.sumaV;
ok(Math.abs(razon - 0.5) < 0.05, 'CFG.brillo × 0,5 en producción → ΣV × ' + razon.toFixed(3) + ' (la medida sigue al módulo, no a una copia)');

// 2. Marcos separados.
var claves = function (o) { return Object.keys(o).join(','); };
ok(!/fondo|DN|suma$/.test(claves(base.lineal)) && /sumaF/.test(claves(base.lineal)), 'marco lineal: ' + claves(base.lineal));
ok(!/V|F$|sumaF/.test(claves(base.pantalla)) && /fondo/.test(claves(base.pantalla)), 'marco pantalla: ' + claves(base.pantalla));
ok(base.lineal.n > 0 && base.pantalla.pico > 0, 'la estrella deja señal en los dos marcos (' + base.lineal.n + ' px en la capa, pico ' + base.pantalla.pico + ' DN)');

// 3. FWHM continua frente a d: 30 oculares en progresión geométrica de 55 a 2,5 mm.
var n = 30, previo = null, saltoMax = -Infinity, bajadaMax = 0, distintos = {};
var dM = Math.log(55 / 2.5) / (n - 1);   // paso de ln M entre oculares vecinos (≈ 0,107)
for (var k = 0; k < n; k++) {
  var fe = 55 * Math.pow(2.5 / 55, k / (n - 1));
  var w = H.medir({ fe: fe, g: 10, pantalla: false }).lineal.fwhmPx;
  distintos[w.toFixed(3)] = true;
  if (previo != null) {
    saltoMax = Math.max(saltoMax, Math.log(w / previo) - dM);
    bajadaMax = Math.max(bajadaMax, -Math.log(w / previo));
  }
  previo = w;
}
/* Paso de d del 11 % entre oculares: con el recuento de píxeles saltaba un 20 %
   de golpe. Desde #551 la imagen sí crece con M donde manda la física, así que
   ningún paso crece más que el aumento + 2 % (L551-3, ADR 0043). Bajar, baja
   poco: con d > P_eye mlim sube con M y el alfa con él (2,80 → 2,65 px de 55 a
   40 mm), así que la cota de bajada sigue en el 5 % de siempre. */
ok(bajadaMax < 0.05 && saltoMax < 0.02, 'FWHM lineal sin escalones: mayor bajada ' + (100 * bajadaMax).toFixed(1)
  + ' % (< 5 %) y mayor crecimiento sobre el de M ' + (100 * saltoMax).toFixed(1) + ' % (< 2 %)');
// Repetir valor es legítimo donde ni Rtot ni el pico de 8 bits cambian entre dos oculares.
ok(Object.keys(distintos).length >= n / 2,'FWHM con ' + Object.keys(distintos).length + ' valores distintos en ' + n + ' oculares (no tres)');
var perfilLineal = [[0, 1], [1, 0.8], [2, 0.4], [3, 0]];
ok(Math.abs(H.fwhmRadial(perfilLineal).fwhm - 2 * (1 + (0.8 - 0.5) / 0.4)) < 1e-9, 'fwhmRadial interpola el cruce de la media altura');

// 5. Cualquier g y fuera del centro.
var fuera = H.medir({ fe: 25, g: 9.3, r: 0.5, pantalla: false });
var esperadoY = 360 - 0.5 * 360;   // medio radio del campo hacia el norte = arriba en el lienzo
ok(Math.abs(fuera.y - esperadoY) < 1e-6 && fuera.lineal.n > 0, 'g 9,3 a r = 0,5: centro en y = ' + fuera.y.toFixed(2) + ' y ' + fuera.lineal.n + ' px pintados');
var centrada = H.medir({ fe: 25, g: 9.3, pantalla: false });
ok(Math.abs(fuera.lineal.sumaV / centrada.lineal.sumaV - 1) < 0.02, 'la estrella desplazada se mide entera (ΣV ' + fuera.lineal.sumaV.toFixed(0) + ' frente a ' + centrada.lineal.sumaV.toFixed(0) + ' en el centro)');

// #546. Recorte de 8 bits de una estrella aislada: recorte: false es la referencia
// (el lienzo sin tope).
var g2 = H.medir({ fe: 12, g: 2, pantalla: false });
var g2ref = H.medir({ fe: 12, g: 2, pantalla: false, recorte: false });
ok(g2ref.lineal.picoV > 255 && g2.lineal.picoV <= 255, 'g 2 a 100×: sin recorte el pico pasa de 255 (' + g2ref.lineal.picoV.toFixed(0) + '), con recorte no (' + g2.lineal.picoV.toFixed(0) + ')');
ok(g2ref.lineal.sumaF > g2.lineal.sumaF, 'lo recortado pierde flujo: ΣF ' + g2.lineal.sumaF.toFixed(0) + ' < ' + g2ref.lineal.sumaF.toFixed(0));
var tenue = H.medir({ fe: 4, g: 12.5, pantalla: false }), tenueRef = H.medir({ fe: 4, g: 12.5, pantalla: false, recorte: false });
ok(tenue.lineal.sumaF === tenueRef.lineal.sumaF, 'una estrella que no satura mide igual con y sin recorte (control: la referencia solo quita el tope)');

// conCapa devuelve la capa lineal entera (US-10 la lee).
var conCapa = H.medir({ fe: 12, g: 2, pantalla: false, conCapa: true });
ok(conCapa.capa && conCapa.capa.length === 3 * H.REF.size * H.REF.size && conCapa.Fref > 0, 'conCapa: capa RGB de ' + H.REF.size + '² y Fref');

// #664, guardián de la fase subpíxel (ADR 0061): ΣF lineal varía ≤ 2 % al mover
// la estrella δ ∈ {0,25; 0,5; 0,75} px en x, en y y en diagonal. Caso malo: el
// lienzo de Chrome (rasterArea false) tiene que pasar del 2 % en f_e 55.
[[10, 55], [10, 12], [10, 2.5], [6, 55], [12.5, 55]].forEach(function (c) {
  var f = H.fase({ g: c[0], fe: c[1], pantalla: false });
  ok(Math.abs(f.F) <= 2, '#664 g ' + c[0] + ' a f_e ' + c[1] + ': ΣF lineal con la fase varía ' + f.F.toFixed(2) + ' % (≤ 2 %)');
});
var malo = H.fase({ g: 10, fe: 55, pantalla: false, rasterArea: false });
ok(Math.abs(malo.F) > 2, '#664 caso malo: el lienzo de Chrome varía ' + malo.F.toFixed(2) + ' % (> 2 %, el guardián lo vería)');
// #810: Σ de pantalla con la fase ≤ 0,1 mag (H.cumpleFase), una celda por magnitud y tramo de ocular. La
// rejilla entera va en test_fase_rejilla_664.js (LENTOS). Caso malo: el lienzo de Chrome.
[[8, true], [9.5, true], [10, false], [12.5, false]].forEach(function (c) { [25, 9, 4].forEach(function (fe) {
  var v = H.cumpleFase(H.faseMag({ g: c[0], fe: fe, arana: c[1] }));
  ok(v.ok, '#810 g ' + c[0] + ' a f_e ' + fe + ': Σ de pantalla con la fase varía ' + v.texto);
}); });
ok(!H.cumpleFase({ n: 0, pend: NaN, mag: NaN, dn: 0, topeDN: 0 }).ok, '#810 caso malo: una estrella que no enciende ningún píxel no cumple');
[[10, 9, false], [9.5, 9, true], [10, 25, false]].forEach(function (c) {
  var v = H.cumpleFase(H.faseMag({ g: c[0], fe: c[1], arana: c[2], rasterArea: false }));
  ok(!v.ok, '#810 caso malo, lienzo de Chrome en g ' + c[0] + ' a f_e ' + c[1] + ': ' + v.texto + ', el guardián lo ve');
});

console.log('\n' + (fallos === 0 ? '✓ Todo correcto.' : '✗ ' + fallos + ' fallo(s).'));
process.exit(fallos === 0 ? 0 : 1);
