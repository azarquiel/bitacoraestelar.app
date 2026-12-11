#!/usr/bin/env node
/* Veredicto de la calibración de K (ADR 0015, #99): canal apagado, con
   medida. simulador_ocular/docs/adr/0015-textura/veredicto.md.

   Este test NO vuelve a decidir el veredicto: fija que, con el ancla
   prerregistrada y sin tocar ningún listón, tanto el estadístico de energía
   como la vía de escape Minkowski siguen falsando la ley — y que producción
   sigue apagada. Si algún cambio futuro reabre este canal, tiene que romper
   este test con medida, no en silencio.

     node scripts/test_calibracion_k_veredicto.js */
'use strict';

var C = require('./calibrar_k_textura.js');
var R = global.window.BitacoraGaiaRender;

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) console.log('  ok   ' + etiqueta);
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}

/* Los K documentados se recalibraron el 2026-11-14 (#556, ADR 0035): con la
   forma de Trager el grano del núcleo de M13 cambia y el ancla da otro K. Se
   reejecutó `calibrar_k_textura.js` sin tocar ancla ni listones; el patrón de
   veredicto es el mismo (veredicto.md, §6). Con King 1962 eran 8,245813e-2 y
   2,547573e-1. Se reanclaron otra vez el 2026-12-11 (#676): 9709d1e (#547)
   cambió radioImagenEstelar de radio de Rayleigh a HWHM, y con él el beam del
   grano; con Trager y la HWHM de antes eran 7,985609e-2 y 2,493572e-1. */
console.log('\nVeredicto de calibración de K — ambos estadísticos falsan los listones:');

var energia = C.correr('energia');
ok(Math.abs(energia.K - 7.973402e-2) / 7.973402e-2 < 1e-4,
  'K (energía) reproduce el valor documentado (' + energia.K.toExponential(6) + ')');
ok(!energia.resultado.pasa, 'estadístico de energía sigue falsando los listones');

var minkowski = C.correr('minkowski');
ok(Math.abs(minkowski.K - 2.488512e-1) / 2.488512e-1 < 1e-4,
  'K (Minkowski) reproduce el valor documentado (' + minkowski.K.toExponential(6) + ')');
ok(!minkowski.resultado.pasa, 'vía de escape Minkowski sigue falsando los listones (anti-vacuidad)');

ok(R.textura.ACTIVO === false, 'producción sigue apagada tras la calibración');
ok(R.textura.ESTADISTICO === 'energia', 'el estadístico de producción vuelve a "energia" al salir');

console.log('\n' + (fallos ? fallos + ' FALLO(S)' : 'todo ok'));
process.exit(fallos ? 1 : 0);
