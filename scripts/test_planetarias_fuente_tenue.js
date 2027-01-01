#!/usr/bin/env node
/* #898, ADR 0075 y 0076: qué fuentes de Gaia se quedan en la imagen de una planetaria y cómo se rellena lo que
   se borra. Imagen sintética, sin red:  node scripts/test_planetarias_fuente_tenue.js */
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
// La misma mil veces más brillante: a 12″ del centro, el 10 % de su luz es el pico de una estrella de G 16,30 (ADR 0076).
var VIVA = NEB.map(function (v) { return 1000 * v; });
// Fila del cliente en (este, norte) ″: [ra, dec, G, BP−RP, campo, 5/6p].
function fila(este, norte, g) { return [10 + este / 3600, norte / 3600, g, null, false, false]; }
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
[['la central, aunque el equipo no la alcance', fila(0, 0, 16), NEB, true],
 ['una fuente a 3,9″ del centro', fila(3.9, 0, 16), NEB, true],
 ['una más brillante que el límite', fila(12, 0, 13), NEB, true],
 ['una débil que destaca sobre la nebulosa', fila(12, 0, 17), NEB, false],
 ['una débil con el pico justo por debajo del 10 % de la luz local', fila(12, 0, 16.4), VIVA, true],
 ['una débil con el pico justo por encima', fila(12, 0, 16.2), VIVA, false],
 ['una de fuera del borde que tampoco destaca', fila(30, 0, 19), VIVA, false]].forEach(function (c) {
  var r = corre(PN, [c[1]], c[2]), igual = r.out.every(function (v, k) { return v === c[2][k]; });
  ok(igual === c[3] && (r.capa[0] === c[1]) === c[3], c[0] + (c[3] ? ': se queda en la imagen y la capa no la pinta' : ': se borra y la capa no la excluye'));
});
ok(corre(gal('PN', 18), [fila(12, 0, 16.4)], VIVA).capa.length === 1, 'el tamaño de la planetaria no cuenta: con el borde a 30″, la que no destaca también se queda');
[['sin ningún píxel con dato alrededor', NaN], ['con el cielo alrededor', 0]].forEach(function (c) {
  var datos = VIVA.map(function (v, i) { return Math.hypot(i % N - C - 12, Math.floor(i / N) - C) <= 4 || Math.hypot(i % N - C + 12, Math.floor(i / N) - C) <= 4 ? c[1] : v; });
  ok(corre(PN, [fila(12, 0, 19)], datos).capa.length === 0 && corre(PN, [fila(12, 0, 19)], VIVA).capa.length === 1, c[0] + ' no hay con qué compararla: se borra');
});
var par = [fila(12, 0, 16.4), fila(9, 0, 15.9)];   // la segunda se borra y su disco pisa la corona de la primera
ok(corre(PN, par, VIVA).capa[0] === par[0] && corre(PN, par.slice().reverse(), VIVA).capa[0] === par[0], 'la luz local se mide antes de borrar nada: el orden de las fuentes no cambia el veredicto');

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
[['bajo una que no destaca', [fila(12, 0, 17), fila(0, 0, 16)], 1000], ['bajo una débil', [fila(12, 0, 17), fila(0, 0, 16)], 1],
 ['en los 4″ centrales, bajo el disco de una vecina', [fila(6, 0, 17), fila(12, 0, 17)], 1]].forEach(function (c) {
  var r = corre(PN, c[1], huecos.map(function (v) { return c[2] * v; }));
  ok(r.out.every(function (v) { return v === v; }) && [12, 13, 2, 3].every(function (e) { var i = d.px(e, 0); return r.out[i] > 0.5 * c[2] * NEB[i]; }), c[0] + ': ninguno queda vacío ni negro');
});

console.log('Tapada por una estrella brillante de fuera: se queda sin dato y sus estrellas las pinta la capa');
['PN', 'SNR'].forEach(function (clase) {
  var r = corre(gal(clase, 12), [fila(30, 0, 8), fila(0, 0, 16), fila(12, 0, 16.4), fila(-12, 0, 13)], VIVA);
  ok(r.out[r.px(0, 0)] !== r.out[r.px(0, 0)] && r.out[r.px(-12, 0)] !== r.out[r.px(-12, 0)], clase + ': la imagen queda sin dato');
  ok(r.capa.length === 0, clase + ': la capa no excluye ninguna (excluye ' + r.capa.length + ')');
});

console.log('Fuera de las planetarias no cambia nada');
['HII', 'SNR', undefined].forEach(function (clase) {
  var a = corre(gal(clase, 12), [fila(12, 0, 17), fila(0, 9, 17)], VIVA);
  ok(a.capa.length === 0 && a.out[a.px(11, 0)] === a.out[a.px(13, 0)],
    (clase || 'galaxia') + ': la débil se borra aunque no destaque y el relleno sigue plano');
});
console.log('NGC 7662 con 200 mm y 40×: su fila del catálogo y sus fuentes de Gaia DR4');
var R = window.BitacoraGaiaRender;
require('../simulador_ocular/resources/js/nebulosas-datos.js');
var azul = window.BITACORA_NEBULOSAS.find(function (f) { return f[0] === 'NGC7662'; });
var g7662 = require('./lib_parche_produccion.js')(R).galDeFila(azul);
g7662.ladoArcmin = N / 60;
var limite = R.magLimite({ apertura: 200, aumentos: 40, sqm: 21.0, pupilaOjo: 7, transmision: 0.9 });
var dr4 = require('fs').readFileSync(__dirname + '/fixtures/gaia/898/gaia_ngc7662.csv', 'utf8').trim().split('\n').slice(1)
  .map(function (l) { var c = l.split(','); return [+c[0], +c[1], +c[2], null, false, false]; });
function aSegundos(e) { return Math.hypot((e[0] - g7662.ra) * Math.cos(g7662.dec * Math.PI / 180), e[1] - g7662.dec) * 3600; }
var central = dr4.filter(function (e) { return aSegundos(e) < 2 && e[2] < 15; })[0];
ok(central && central[2] > limite, 'el equipo no alcanza la central: G ' + (central && central[2].toFixed(2)) + ' contra ' + limite.toFixed(2));
var r7662 = corre(g7662, dr4, null, limite), suma = 0, total = 0;
for (var j = -2; j <= 2; j++) for (var k = -2; k <= 2; k++) if (Math.hypot(j, k) <= 2) { var p = r7662.px(j, k); suma += r7662.out[p]; total += NEB[p]; }
ok(suma / total >= 0.95, 'los 2″ centrales conservan su luz: ' + (suma / total).toFixed(2));
ok(r7662.capa.indexOf(central) >= 0, 'y la capa de estrellas no pinta la central otra vez');
console.log(fallos ? '\n' + fallos + ' FALLOS' : '\ntodo ok');
process.exit(fallos ? 1 : 0);
