#!/usr/bin/env node
/* #898, ADR 0073: qué fuentes de Gaia se quedan en la imagen de una planetaria y cómo se rellena lo que
   se borra. Imagen sintética, sin red:  node scripts/test_planetarias_central_nudos.js */
'use strict';
global.window = {};
require('../resources/js/bitacora-gaia-render.js');
require(process.env.PS1_JS || '../resources/js/bitacora-ps1.js');
var P = window.BitacoraPS1, fallos = 0;
function ok(c, t) { if (c) console.log('  ok   ' + t); else { fallos++; console.error('  FALLA ' + t); } }

// Parche de 1″/px con el norte arriba. Nebulosa con pendiente fuerte: 1000 en el centro, e⁻¹ a 10″.
var N = 121, C = 60, MLIM = 14, NEB = new Float32Array(N * N);
for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) NEB[y * N + x] = 10 + 1000 * Math.exp(-Math.hypot(x - C, y - C) / 10);
function gal(clase, re) { return { ra: 10, dec: 0, ladoArcmin: N / 60, ba: 1, pa: 0, clase: clase, reArcsec: re, magV: 9, n: 1, bt: 0 }; }
// Fila del cliente en (este, norte) ″: [ra, dec, G, BP−RP, campo, 5/6p, nudo].
function fila(este, norte, g, nudo) { return [10 + este / 3600, norte / 3600, g, null, false, false, nudo]; }
function corre(g, filas, datos, mlim) {
  var f = { ancho: N, alto: N, escalaAs: 1 };
  f.afin = P.ps1AfinParche(f, g);
  var enPx = P.ps1EstrellasEnPixeles(f, g, filas), escena = P.ps1EscenaEnParche(f, g, [g]);
  var out = P.ps1QuitarEstrellas(datos || NEB, N, N, enPx, { afin: f.afin, ba: 1, pa: 0, escena: escena, mlim: mlim || MLIM });
  return {
    out: out, capa: P.ps1FuentesEnEscena(filas, enPx, f.afin, escena, mlim || MLIM),
    px: function (este, norte) { return Math.round(f.afin.cy + f.afin.ye * este + f.afin.yn * norte) * N + Math.round(f.afin.cx + f.afin.xe * este + f.afin.xn * norte); }
  };
}
var PN = gal('PN', 12);   // borde a 20″

console.log('Veredicto, el mismo en la imagen y en la capa de estrellas');
[['la central, aunque el equipo no la alcance', fila(0, 0, 16), true],
 ['una fuente a 3,9″ del centro', fila(3.9, 0, 16), true],
 ['una más brillante que el límite', fila(12, 0, 13), true],
 ['un nudo débil', fila(12, 0, 17, true), true],
 ['una débil que no es nudo', fila(12, 0, 17, false), false],
 ['una débil sin indicador (Avance, GAVO, caché vieja)', fila(12, 0, 17).slice(0, 3), false],
 ['un nudo de fuera del borde', fila(30, 0, 17, true), false]].forEach(function (c) {
  var r = corre(PN, [c[1]]), i = r.px((c[1][0] - 10) * 3600, 0), igual = r.out.every(function (v, k) { return v === NEB[k]; });
  ok(igual === c[2] && (r.capa[0] === c[1]) === c[2], c[0] + (c[2] ? ': se queda en la imagen y la capa no la pinta' : ': se borra y la capa no la excluye'));
});

var grande = gal('PN', 18), rg = corre(grande, [fila(12, 0, 17, true)]);   // borde a 30″: por encima de nudoBordeMaxAs
ok(rg.capa.length === 0 && rg.out[rg.px(12, 0)] !== NEB[rg.px(12, 0)], 'en una planetaria de más de 26″ la marca de nudo no cuenta: se borra');

console.log('Los 4″ centrales');
var vecina = corre(PN, [fila(6, 0, 17)]);   // disco de 5,1″: llega a 0,9″ del centro
ok(vecina.out[vecina.px(3, 0)] === NEB[vecina.px(3, 0)], 'el disco de una débil vecina no entra');
ok(vecina.out[vecina.px(6, 0)] !== NEB[vecina.px(6, 0)], 'y fuera de ellos sí borra');
var chica = gal('PN', 1.5), junto = fila(3.2, 0, 17), rc = corre(chica, [junto], null, 18);   // borde a 2,5″
ok(rc.capa.length === 0 && rc.out[rc.px(3, 0)] !== NEB[rc.px(3, 0)],
  'acaban en el borde del objeto: la estrella de al lado la pinta la capa y no se queda también en la imagen');

console.log('Relleno del borde hacia dentro');
var d = corre(PN, [fila(12, 0, 17)]), dentro = d.px(8, 0), fuera = d.px(16, 0);
ok(d.out[dentro] > 1.3 * d.out[fuera], 'sigue la pendiente de la nebulosa, no es un disco plano');
ok(Math.abs(d.out[dentro] / NEB[dentro] - 1) < 0.15 && Math.abs(d.out[fuera] / NEB[fuera] - 1) < 0.15, 'y se queda a menos del 15 % de ella');
var brillo = Float32Array.from(NEB), punto = d.px(12, 0);
brillo[punto] = 1e5;
ok(corre(PN, [fila(12, 0, 17)], brillo).out[punto] < 1000, 'la estrella borrada no deja rastro en su sitio');

console.log('Píxeles sin dato');
var huecos = Float32Array.from(NEB);
[d.px(12, 0), d.px(13, 0), d.px(2, 0), d.px(3, 0)].forEach(function (i) { huecos[i] = NaN; });
[['bajo un nudo', [fila(12, 0, 17, true), fila(0, 0, 16)]], ['bajo una débil', [fila(12, 0, 17), fila(0, 0, 16)]],
 ['en los 4″ centrales, bajo el disco de una vecina', [fila(6, 0, 17), fila(12, 0, 17)]]].forEach(function (c) {
  var r = corre(PN, c[1], huecos);
  ok(r.out.every(function (v) { return v === v; }) && [12, 13, 2, 3].every(function (e) { var i = d.px(e, 0); return r.out[i] > 0.5 * NEB[i]; }), c[0] + ': ninguno queda vacío ni negro');
});

console.log('Fuera de las planetarias no cambia nada');
['HII', 'SNR', undefined].forEach(function (clase) {
  function con(nudo) { return corre(gal(clase, 12), [fila(12, 0, 17, nudo), fila(0, 9, 17, nudo)]); }
  var a = con(true), b = con(undefined), plano = a.out[a.px(11, 0)] === a.out[a.px(13, 0)];
  ok(a.capa.length === b.capa.length && a.out.every(function (v, i) { return v === b.out[i]; }) && plano,
    (clase || 'galaxia') + ': la marca de nudo no cuenta y el relleno sigue plano');
});
console.log(fallos ? '\n' + fallos + ' FALLOS' : '\ntodo ok');
process.exit(fallos ? 1 : 0);
