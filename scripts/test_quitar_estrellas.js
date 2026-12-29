#!/usr/bin/env node
/* Test de regresión de la protección de escena de ps1QuitarEstrellas
   (resources/js/bitacora-gaia-render.js).

   La regla: solo se elimina lo que queda FUERA de la escena difusa que se está
   reproduciendo. `geo.escena` es la unión de elipses isofotales (μ=muEscena)
   de los componentes catalogados del parche (ps1EscenaEnParche), y una fuente
   de Gaia proyectada dentro de cualquiera de ellas se conserva entera; el
   resto se elimina y se rellena por isofotas elípticas, como siempre.

   Con `geo.mlim`, dentro de la escena se quita también lo que el equipo no ve
   (H, #210), salvo en el centro de una galaxia (I, #869): Gaia cataloga muchos
   núcleos como estrellas débiles. Vale para el objeto y para una compañera
   catalogada (NGC 5195 sobre el parche de M51), sin condiciones por nombre de
   objeto y sin tocar las nebulosas. Sin `geo`, el trato de siempre
   (sin protección, relleno plano). nucleoPx murió: aquí se vigila que no
   vuelva.

   Sin dependencias:  node scripts/test_quitar_estrellas.js */
'use strict';

global.window = {};
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/bitacora-ps1.js');
var R = global.window.BitacoraGaiaRender;

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) { console.log('  ok   ' + etiqueta); }
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}
function casi(actual, esperado, tol, etiqueta) {
  ok(Math.abs(actual - esperado) <= tol, etiqueta +
    ' (esperado ' + esperado + ' ±' + tol + ', obtenido ' + actual + ')');
}

/* Galaxia sintética: elipse suave (b/a=0,6, PA=30°) sobre cielo de 10 DN, con
   el brillo cayendo con el radio elíptico. El parche va norte-arriba (sin WCS),
   1″/px, con el núcleo en el centro. */
var N = 201, ESC = 1, CX = (N - 1) / 2, CY = (N - 1) / 2;
var BA = 0.6, PA = 30, paR = PA * Math.PI / 180;
function rElip(x, y) {
  var este = -(x - CX) * ESC, norte = (y - CY) * ESC;   // el afín por defecto: +norte = +y
  var u = este * Math.sin(paR) + norte * Math.cos(paR);
  var v = -este * Math.cos(paR) + norte * Math.sin(paR);
  return Math.hypot(u, v / BA);
}
var GAL = new Float32Array(N * N);
for (var y = 0; y < N; y++) for (var x = 0; x < N; x++)
  GAL[y * N + x] = 10 + 4000 * Math.exp(-rElip(x, y) / 15);

var gal = { ra: 10, dec: 0, ladoArcmin: N * ESC / 60, ba: BA, pa: PA };
var f = { ancho: N, alto: N, escalaAs: ESC };
var afin = window.BitacoraPS1.ps1AfinParche(f, gal);

/* Escena de un componente: la elipse de la propia galaxia, r25 = 40″. La misma
   convención que ps1EscenaEnParche: cos/sin del PA, b/a, radio isofotal en ″. */
var R25 = 40;
var COMP = { cx: CX, cy: CY, cos: Math.cos(paR), sin: Math.sin(paR), ba: BA, r25As: R25 };
var geo = { afin: afin, ba: BA, pa: PA, escena: [COMP] };

// Punto del parche a radio elíptico `d` (″) sobre el EJE MAYOR de la elipse:
// ahí el radio elíptico es exactamente la distancia recorrida.
function sobreEjeMayor(d) {
  var este = d * Math.sin(paR), norte = d * Math.cos(paR);
  return { x: CX - este / ESC, y: CY + norte / ESC };
}

console.log('A) fuente fuera de la escena: se elimina y se rellena');
// Por el lado SUR del eje mayor: el norte lo ocupará la compañera del caso C,
// y este punto tiene que quedar fuera de las DOS elipses.
var pFuera = sobreEjeMayor(-60);
var FUERA = { x: pFuera.x, y: pFuera.y, rPx: 3, rAs: 3, g: 19 };
var outA = window.BitacoraPS1.ps1QuitarEstrellas(GAL, N, N, [FUERA], geo);
var jFuera = Math.round(FUERA.y) * N + Math.round(FUERA.x);
ok(outA[jFuera] !== GAL[jFuera], 'a 60″ (r25=40″) la fuente se enmascara y rellena');

console.log('B) fuente dentro de la escena: se conserva entera');
var pDentro = sobreEjeMayor(20);
var DENTRO = { x: pDentro.x, y: pDentro.y, rPx: 3, rAs: 3, g: 18 };
var outB = window.BitacoraPS1.ps1QuitarEstrellas(GAL, N, N, [DENTRO], geo);
var iguales = true;
for (var i = 0; i < GAL.length; i++) if (outB[i] !== GAL[i]) { iguales = false; break; }
ok(iguales, 'a 20″ el parche sale intacto: la estrella proyectada dentro no se toca');
// Sin mlim, el núcleo es el caso trivial de la misma regla: radio elíptico ~0. Con mlim, apartado I.
var NUC = { x: CX + 2, y: CY, rPx: 6, rAs: 6, g: 16 };
var outNuc = window.BitacoraPS1.ps1QuitarEstrellas(GAL, N, N, [NUC], geo);
var jNuc = Math.round(NUC.y) * N + Math.round(NUC.x);
ok(outNuc[jNuc] === GAL[jNuc], 'sin mlim, el núcleo se conserva por estar dentro de la elipse');

console.log('C) núcleo de un componente secundario: lo protege SU elipse');
/* Compañera catalogada a 40″ al norte del centro, como NGC 5195 sobre el
   parche de M51: la escena sale de ps1EscenaEnParche con las DOS filas, sin
   ninguna condición por nombre. */
var campo = [
  { ra: gal.ra, dec: gal.dec, reArcsec: 12, ba: BA, pa: PA, magV: 9, n: 1, bt: 0.15 },
  { ra: gal.ra, dec: gal.dec + 40 / 3600, reArcsec: 6, ba: 0.8, pa: 79, magV: 10.5, n: 1, bt: 0.03 }
];
f.afin = afin;
var escena = window.BitacoraPS1.ps1EscenaEnParche(f, gal, campo);
ok(escena.length === 2, 'la escena tiene los dos componentes (' + escena.length + ')');
casi(escena[1].cy, CY + 40, 0.5, 'la compañera cae donde le toca en el parche');
ok(escena[1].r25As > 0, 'la compañera trae su radio isofotal (' + escena[1].r25As.toFixed(1) + '″)');
var geoDoble = { afin: afin, ba: BA, pa: PA, escena: escena };
var NUC2 = { x: escena[1].cx, y: escena[1].cy, rPx: 5, rAs: 5, g: 15 };
var outC = window.BitacoraPS1.ps1QuitarEstrellas(GAL, N, N, [NUC2], geoDoble);
var jNuc2 = Math.round(NUC2.y) * N + Math.round(NUC2.x);
ok(outC[jNuc2] === GAL[jNuc2], 'el núcleo de la compañera no se convierte en un punto negro');
// Y una fuente fuera de las dos elipses se sigue eliminando (la del catálogo
// de este caso llega a r25=66,6″: hay que salirse de ELLA, no de la de 40″).
var pFueraC = sobreEjeMayor(-80);
var FUERA_C = { x: pFueraC.x, y: pFueraC.y, rPx: 3, rAs: 3, g: 19 };
var outC2 = window.BitacoraPS1.ps1QuitarEstrellas(GAL, N, N, [FUERA_C], geoDoble);
var jFueraC = Math.round(FUERA_C.y) * N + Math.round(FUERA_C.x);
ok(outC2[jFueraC] !== GAL[jFueraC], 'con dos componentes, lo de fuera de ambos se elimina igual');

console.log('D) borde de la escena: decisión determinista, sin franja ambigua');
/* El borde es un filo, no una franja: a una micra de arco a cada lado el
   veredicto ya es el suyo (el viaje por el afín mete ~1e-14, nada más), y el
   mismo punto devuelve siempre lo mismo. */
var justoDentro = sobreEjeMayor(R25 - 1e-6), enBorde = sobreEjeMayor(R25), justoFuera = sobreEjeMayor(R25 + 1e-6);
ok(window.BitacoraPS1.ps1FuenteEnEscena([COMP], afin, justoDentro.x, justoDentro.y) === true, 'r25−1e−6″: dentro');
ok(window.BitacoraPS1.ps1FuenteEnEscena([COMP], afin, justoFuera.x, justoFuera.y) === false, 'r25+1e−6″: fuera');
var v1 = window.BitacoraPS1.ps1FuenteEnEscena([COMP], afin, enBorde.x, enBorde.y);
var v2 = window.BitacoraPS1.ps1FuenteEnEscena([COMP], afin, enBorde.x, enBorde.y);
ok(v1 === v2, 'el mismo punto da siempre el mismo veredicto');

console.log('E) lo eliminado pasa por el mismo relleno de siempre');
// El relleno es la isofota local: el valor repuesto queda al nivel de su radio
// elíptico, no al del anillo circular de fuera (eso era el hoyo del plano).
var esperado = 10 + 4000 * Math.exp(-rElip(FUERA.x, FUERA.y) / 15);
casi(outA[jFuera], esperado, esperado * 0.05, 'el relleno sigue la isofota elíptica local');

console.log('F) regresión: llamadas viejas y NaN');
ok(window.BitacoraPS1.cfg.nucleoPx === undefined, 'PS1.nucleoPx ya no existe');
// Sin `geo` no hay protección: una estrella clavada en el centro se enmascara.
var sinGeo = window.BitacoraPS1.ps1QuitarEstrellas(GAL, N, N, [{ x: CX, y: CY, rPx: 4, rAs: 4 }]);
var jC = Math.round(CY) * N + Math.round(CX);
ok(sinGeo[jC] !== GAL[jC], 'sin geo no hay protección: el centro se enmascara como todo lo demás');
// Los NaN originales de PS1 se conservan y fuera de las máscaras no cambia nada.
var CON_NAN = Float32Array.from(GAL);
var jLejos = 20 * N + 20, jBorde = 30 * N + 30;
CON_NAN[jLejos] = NaN; CON_NAN[jBorde] = NaN;
var outNaN = window.BitacoraPS1.ps1QuitarEstrellas(CON_NAN, N, N, [NUC, FUERA], geo);
ok(outNaN[jLejos] !== outNaN[jLejos] && outNaN[jBorde] !== outNaN[jBorde],
  'un NaN fuera de las máscaras sigue siendo NaN');
var cambiadosFuera = 0;
for (i = 0; i < GAL.length; i++) {
  var dF = Math.hypot((i % N) - FUERA.x, Math.floor(i / N) - FUERA.y);
  if (dF > FUERA.rPx + 1 && i !== jLejos && i !== jBorde && outNaN[i] !== CON_NAN[i]) cambiadosFuera++;
}
ok(cambiadosFuera === 0, 'fuera de las máscaras eliminadas no cambia ni un píxel (' +
  cambiadosFuera + ')');

console.log('G) hueco de saturación en una fuente conservada por escena: se rellena, no queda NaN');
// Estrella dentro de la escena (caso B) con su núcleo saturado a NaN, como el
// stack real de PS1. Sin el relleno local, ese NaN llega intacto hasta aquí
// y ps1PintarParche lo pinta como agujero negro (ver la captura de M104).
var CON_HUECO = Float32Array.from(GAL);
var jHueco = Math.round(DENTRO.y) * N + Math.round(DENTRO.x);
CON_HUECO[jHueco] = NaN;
var outHueco = window.BitacoraPS1.ps1QuitarEstrellas(CON_HUECO, N, N, [DENTRO], geo);
ok(outHueco[jHueco] === outHueco[jHueco], 'el hueco saturado ya no es NaN (' + outHueco[jHueco] + ')');
ok(outHueco[jHueco] > 0, 'el relleno es luz de la propia estrella, no cero (' + outHueco[jHueco] + ')');
var jVecino = Math.round(DENTRO.y) * N + Math.round(DENTRO.x) + 1;
ok(outHueco[jVecino] === GAL[jVecino], 'el vecino inmediato, que ya tenía dato, no se toca');

console.log('H) dentro de la escena, más débil que la mlim del equipo: se quita con su anillo local (#210)');
/* La costura de NGC 6888: fuera del recorte dibujar() corta los sprites en mlim
   y dentro la imagen traía estrellas hasta g≈23. Con `geo.mlim`, la fuente de
   dentro más débil que mlim se enmascara y se rellena con el fondo INMEDIATO
   (no con la isofota del objeto entero); la más brillante que mlim se conserva
   como antes; y sin mlim (golden, tests viejos) no cambia nada. */
var geoMlim = { afin: afin, ba: BA, pa: PA, escena: [COMP], mlim: 15.5 };
var CON_DEBIL = Float32Array.from(GAL);
var jDebil = Math.round(DENTRO.y) * N + Math.round(DENTRO.x);
CON_DEBIL[jDebil] += 5000;                                  // la estrella g=18 sobre la galaxia
var outH = window.BitacoraPS1.ps1QuitarEstrellas(CON_DEBIL, N, N, [DENTRO], geoMlim);
ok(outH[jDebil] !== CON_DEBIL[jDebil], 'g=18 > mlim 15,5 dentro de la escena: se enmascara');
casi(outH[jDebil], GAL[jDebil], 0.15 * GAL[jDebil], 'y se rellena con el fondo local de la galaxia, no con el cielo');
var outH2 = window.BitacoraPS1.ps1QuitarEstrellas(CON_DEBIL, N, N, [DENTRO], geo);
ok(outH2[jDebil] === CON_DEBIL[jDebil], 'sin mlim en geo, la misma fuente se conserva entera (golden intacto)');
var geoMlimHonda = { afin: afin, ba: BA, pa: PA, escena: [COMP], mlim: 19 };
var outH3 = window.BitacoraPS1.ps1QuitarEstrellas(CON_DEBIL, N, N, [DENTRO], geoMlimHonda);
ok(outH3[jDebil] === CON_DEBIL[jDebil], 'con mlim 19 la g=18 sí se ve: se conserva');
// La capa de estrellas deja de excluirla: ya no la pinta el parche.
var enPxH = [{ x: DENTRO.x, y: DENTRO.y, rPx: 3, rAs: 3, g: 18, i: 0 }];
ok(window.BitacoraPS1.ps1FuentesEnEscena([[10, 0, 18]], enPxH, afin, [COMP]).length === 1, 'sin mlim la capa la excluye (la pinta el parche)');
ok(window.BitacoraPS1.ps1FuentesEnEscena([[10, 0, 18]], enPxH, afin, [COMP], 15.5).length === 0, 'con mlim 15,5 no la excluye: el parche ya no la conserva');

console.log('I) el centro de una galaxia no se borra aunque Gaia lo catalogue como estrella débil (#869, ADR 0070)');
/* Gaia da el núcleo de muchas galaxias como una fuente puntual. Con la regla de
   H se borraba: M104 perdía el 79 % de la luz de sus 2″ centrales. */
function luzCentro(d, cx, cy) {
  var s = 0, n = 0;
  for (var y = 0; y < N; y++) for (var x = 0; x < N; x++)
    if (Math.hypot(x - cx, y - cy) * ESC <= 2) { s += d[y * N + x]; n++; }
  return s / n;
}
function nucleoEn(cx, cy, d) { return { x: cx + d / ESC, y: cy, rPx: 6, rAs: 6, g: 18.5, i: 0 }; }
var escGal = window.BitacoraPS1.ps1EscenaEnParche(f, gal, campo);
var DOS = Float32Array.from(GAL);                           // GAL más el bulbo de la compañera
for (y = 0; y < N; y++) for (x = 0; x < N; x++)
  DOS[y * N + x] += 2000 * Math.exp(-Math.hypot(x - escGal[1].cx, y - escGal[1].cy) * ESC / 5);
function perdida(c, e, g) {
  var out = window.BitacoraPS1.ps1QuitarEstrellas(DOS, N, N, [e], g);
  return 1 - luzCentro(out, c.cx, c.cy) / luzCentro(DOS, c.cx, c.cy);
}
var geoGal = { afin: afin, ba: BA, pa: PA, escena: escGal, mlim: 15.5 };
var pNuc = perdida(escGal[0], nucleoEn(CX, CY, 1), geoGal);
ok(pNuc < 0.05, 'fuente de G 18,5 a 1″ con mlim 15,5: los 2″ centrales pierden ' + (100 * pNuc).toFixed(1) + ' % (< 5 %)');
var pComp = perdida(escGal[1], nucleoEn(escGal[1].cx, escGal[1].cy, 1), geoGal);
ok(pComp < 0.05, 'y el centro de la compañera tampoco: pierde ' + (100 * pComp).toFixed(1) + ' %');
ok(window.BitacoraPS1.ps1FuentesEnEscena([[10, 0, 18.5]], [nucleoEn(CX, CY, 1)], afin, escGal, 15.5).length === 1,
  'la capa de estrellas no la pinta otra vez: la conserva el parche');
// El radio es de 4″: lo aceptó el dueño (ADR 0070). M104 tiene fuentes a 3,76 y 3,78″.
function conserva(d) {
  return window.BitacoraPS1.ps1FuentesEnEscena([[10, 0, 18.5]], [nucleoEn(CX, CY, d)], afin, escGal, 15.5).length === 1;
}
ok(conserva(3.9) && !conserva(4.1), 'el centro llega a 4″: a 3,9″ se conserva y a 4,1″ no');
// Lo que no es el centro se sigue quitando, también en la escena de una galaxia.
var outLejos = window.BitacoraPS1.ps1QuitarEstrellas(CON_DEBIL, N, N, [DENTRO], geoGal);
ok(outLejos[jDebil] !== CON_DEBIL[jDebil], 'a 20″ del centro, la estrella débil se sigue quitando');
// Solo galaxias: una estrella en el centro de una nebulosa es una estrella.
var escNeb = window.BitacoraPS1.ps1EscenaEnParche(f, gal, [Object.assign({}, campo[0], { clase: 'EmN' })]);
var pNeb = perdida(escNeb[0], nucleoEn(CX, CY, 1), Object.assign({}, geoGal, { escena: escNeb }));
ok(pNeb > 0.05, 'en el centro de una nebulosa se sigue quitando (' + (100 * pNeb).toFixed(1) + ' %)');

console.log(fallos ? '\n' + fallos + ' FALLOS' : '\ntodo ok');
process.exit(fallos ? 1 : 0);
