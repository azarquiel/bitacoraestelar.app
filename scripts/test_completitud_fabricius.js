#!/usr/bin/env node
/* #595 · La completitud de Gaia en el núcleo sale de una medida externa.

   Medida: Fabricius et al. 2021 (A&A 649, A5), Tabla A.1. Completitud de
   Gaia EDR3 contra HST/ACS (Sarajedini et al. 2007) en 26 globulares, por
   bin de G de 2 mag, en el núcleo (r < 0,5′) y fuera (0,5′-2,2′). Copia en
   simulador_ocular/docs/validacion/fabricius2021_tabla_a1.csv.

   Por la interfaz pública (pob.completitud):
     A  SESGO del conjunto SIN M13 (c_modelo − c_Fabricius, puntos %) dentro
        de ±3. M13 fuera: es el cúmulo del fixture que mide el arnés (#595 AC1).
        A es DENTRO de muestra (k se eligió sobre estas celdas): guarda que
        nadie mueva k sin volver a la tabla, no valida. Valida B.
        Caso malo de referencia (AGENTS.md, prerregistros): el k = 30 de antes
        da +10,2 y el listón lo rechaza.
     B  M13, que no entra en el ajuste: rms ≤ 10 puntos contra su fila de la
        tabla. k = 30 da 19,8 y el listón lo rechaza.

   El modelo se promedia como mide la tabla: campo ACS de 202″ centrado,
   pesos Σ(r)·num(m), G del color sintético del bin (el de `completitud`).

   node scripts/test_completitud_fabricius.js */
'use strict';

var F = require('./fabricius_tabla.js');
var R = F.R, C = F.C, filas = F.filas, diferencias = F.diferencias, conCfg = F.conCfg, media = F.media, rms = F.rms;
var bprp = F.bprp, conjuntoCampoAbierto = F.conjuntoCampoAbierto, enConjunto = F.enConjunto;

var fallos = 0;
function ok(cond, msg) {
  if (cond) console.log('  ok   ' + msg);
  else { fallos++; console.error('  FALLA ' + msg); }
}

/* La copia de `bprp` no puede derivar de la de producción: con G_c = G del
   test, `completitud(m, r, G_c)` vale la mitad de `completitud(m, r)` en cada
   bin (#594). Si producción mueve un tramo, esto falla. */
(function () {
  var pob = C.poblacion(C.fichaDeFila(global.window.BITACORA_GLOBULARES.filter(function (x) { return x[0] === 'NGC 6205'; })[0]));
  var malos = 0;
  Array.prototype.forEach.call(pob.magnitudes, function (m) {
    var c = pob.completitud(m, 600);
    if (c > 1e-6 && Math.abs(pob.completitud(m, 600, m + R.gMenosV(bprp(m - pob.dm))) / c - 0.5) > 1e-9) malos++;
  });
  ok(malos === 0, 'el G por bin del test es el de producción (' + malos + ' bins distintos)');
})();

function mide(k) {
  return conCfg({ gaiaCrowdingK: k }, function () {
    var resto = [], m13 = null;
    filas.forEach(function (f) {
      var d = diferencias(f);
      if (f.n === 'NGC6205') m13 = d; else resto = resto.concat(d);
    });
    return { sesgo: media(resto), m13: rms(m13), n: resto.length };
  });
}

ok(filas.length === 25, 'filas de la tabla con cúmulo en el catálogo: ' + filas.length + ' (Lynga 7 no está)');
var hoy = mide(C.config.gaiaCrowdingK), malo = mide(30);
console.log('A  sesgo del conjunto sin M13 (' + hoy.n + ' celdas)');
ok(Math.abs(hoy.sesgo) <= 3, 'k = ' + C.config.gaiaCrowdingK + ': sesgo ' + hoy.sesgo.toFixed(2) + ' puntos (|·| ≤ 3)');
ok(Math.abs(malo.sesgo) > 3, 'caso malo k = 30: sesgo ' + malo.sesgo.toFixed(2) + ', el listón lo rechaza');
console.log('B  M13, fuera del ajuste');
ok(hoy.m13 <= 10, 'k = ' + C.config.gaiaCrowdingK + ': rms ' + hoy.m13.toFixed(1) + ' puntos (≤ 10)');
ok(malo.m13 > 10, 'caso malo k = 30: rms ' + malo.m13.toFixed(1) + ', el listón lo rechaza');
/* D (#635), INFORMATIVO: el ajuste 21,0 / 2,36 pasaba (+1,97) pero se retiró
   (ADR 0039). Con 20 / 0,4 da +4,07, fuera de ±3: será listón cuando #636
   separe el campo abierto del crowding. */
(function () {
  var claves = conjuntoCampoAbierto();
  ok(Object.keys(claves).length === 119, 'D  conjunto prerregistrado de #635: ' + Object.keys(claves).length + ' celdas (119)');
  var d = enConjunto(claves).map(function (x) { return x.mod - x.tab; });
  console.log('     informativo: gaiaM50 ' + C.config.gaiaM50 + ', gaiaAncho ' + C.config.gaiaAncho + ': sesgo ' + media(d).toFixed(2) + ' puntos (listón futuro ±3)');
})();

if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
console.log('\ntodo ok');
