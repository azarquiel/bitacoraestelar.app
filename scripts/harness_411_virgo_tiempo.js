#!/usr/bin/env node
/* #411: ¿cuánto más tarda la capa difusa en Virgo con el corte BT_MAX nuevo?

   Listón, fijado ANTES de medir: la mediana de 5 tiradas con el catálogo nuevo
   no pasa de 1,25× la de 5 tiradas con el de main. Las tiradas se alternan
   (main, rama, main…) porque esta máquina da el mismo test en 251 s o en 444 s
   según cómo vaya la memoria: alternar reparte ese ruido entre los dos lados.

   #854 (corte a 14 para las que tienen BT), fijado ANTES de medir: 1,10× en vez
   de 1,25×, con 5 rondas alternadas (main, rama, main). El cociente es la mediana
   de las 5 de la rama entre la mediana de las 10 de main. Control nulo: la mediana
   de las segundas tiradas de main y la de las primeras no se apartan más de un 5 %,
   la mitad de lo que se juzga. Si se apartan, se repite entera una sola vez; si
   vuelve a fallar, no es concluyente y el criterio 6 queda como no cumplido. Si el
   campo no gana ninguna galaxia, el cociente no prueba nada: el criterio se cumple
   por no haber coste añadido, y se dice así. Caso malo, medido antes: el campo de
   main duplicado (17 → 32 galaxias) da 1,84×, y suspende.
   Todo queda en simulador_ocular/docs/validacion/catalogo_b14_854.txt.

   #859 (corte a 14 también para las que solo tienen mB), fijado ANTES de medir la
   rama: la regla del #854 con el mismo 1,10×, 5 rondas alternadas (main, rama, main) y
   el cociente de la mediana de las 5 de la rama entre la de las 10 de main. Cambian
   dos cosas:
   - Carga: cada tirada espera a que la carga de 1 min baje de 4 y se repite si al
     acabar pasa de 6. En el #854 esa espera se añadió después de una tanda fallida.
     Toda tanda empezada se termina, y se publican todas sus tiradas con su carga,
     también las repetidas.
   - Control nulo: el 5 % del #854 no salía de una medida. Aquí sale de 15 tiradas
     iguales de main: la mediana de 5 entre la de otras 5 cae entre 0,970 y 1,031
     (percentiles 1 y 99 de todos los repartos). Si las segundas tiradas de main entre
     las primeras se salen de ahí, la tanda se repite entera una sola vez; si vuelve a
     fallar, no es concluyente y el criterio 5 queda como no cumplido.
   Casos malos, medidos antes con copias de cuatro galaxias medianas del propio campo:
   +4 (20 → 24) da 1,111× y +8 (20 → 28), 1,173×. Los dos suspenden, pero +4 cae casi en
   el listón: remuestreando sus tiradas pasa el 22 % de las veces, y +8, ninguna.
   La rama mete UNA en el campo (20 → 21: NGC 4306, parche de 2,45′), contada sin medir
   su tiempo: un 0,6 % más de píxeles. Se espera 1,006, que no se distingue de no añadir
   nada: con ese coste el cociente cae entre 0,989 y 1,032, por debajo de 1 el 29 % de las
   veces, y pasa siempre. Cumplir aquí prueba poco: que en este campo casi no entran
   galaxias. No dice nada de otros que ganen más.
   Todo queda en simulador_ocular/docs/validacion/catalogo_mb14_859.txt.

   #868 (radio deducido con la mediana de su tipo), fijado ANTES de medir la tanda: la
   regla del #859 entera, con el mismo 1,10×. El ticket ya midió 1,05× al proponer el
   cambio (control 1,02), así que aquí se espera eso: no entran galaxias, crecen sus
   parches. Todo queda en simulador_ocular/docs/validacion/radio_mediana_868.txt.

   #418 (compañeras débiles), fijado ANTES de medir la tanda: la regla del #859 entera,
   con el mismo 1,10×, contra el main de 342597a. Signo predicho: sube. Todo queda en
   simulador_ocular/docs/validacion/companeras_418.txt.

   Campo: el de L2.4 (`scripts/harness_l1_coste.html`), punto medio de
   NGC 4374 y NGC 4406, 120′. Quién cae dentro lo decide `ps1GalaxiasDelCampo`.

   Qué se mide: `ps1CapaGalaxias` entera, de la llamada a la promesa resuelta,
   sin red. Toda galaxia va por el camino del proxy (manifiesto vacío) y el
   fetch le devuelve un FITS sintético del tamaño que pidió, con la WCS
   centrada en ella. Así cada parche cuesta lo que cuesta uno real en CPU
   —parseFITS, quitar estrellas, PSF, mezcla, pintado— y la única diferencia
   entre los dos lados es cuántas galaxias entran. La latencia de red no se
   mide: los parches viajan en paralelo y no es lo que añade el catálogo.

   Uso:  node scripts/harness_411_virgo_tiempo.js [galaxias-datos.js]
         (sin argumento, el del repo; imprime una línea JSON) */
'use strict';

var path = require('path');
var RAIZ = path.join(__dirname, '..');
var DATOS = path.resolve(process.argv[2] ||
  path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));

global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-png16.js'));
require(DATOS);
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js'));
window.BITACORA_DSO_TEXTURAS = [];
var P = window.BitacoraPS1;
P.proxyUrl = 'https://proxy-de-mentira/ps1-proxy.php';

function tarjeta(k, v) {
  var relleno = new Array(72).join(' ');
  return (k + relleno).slice(0, 8) + '=' + (relleno + v).slice(-71);
}
/* Cielo plano con ruido y un núcleo gaussiano en el centro: la forma da igual,
   lo que pesa es el número de píxeles. */
function fitsSintetico(ra, dec, lado, salida) {
  var esc = lado / 60 / salida;
  var cab = [
    tarjeta('SIMPLE', 'T'), tarjeta('BITPIX', '-32'), tarjeta('NAXIS', '2'),
    tarjeta('NAXIS1', String(salida)), tarjeta('NAXIS2', String(salida)),
    tarjeta('CRVAL1', String(ra)), tarjeta('CRVAL2', String(dec)),
    tarjeta('CRPIX1', String((salida + 1) / 2)), tarjeta('CRPIX2', String((salida + 1) / 2)),
    tarjeta('CDELT1', String(-esc)), tarjeta('CDELT2', String(esc)),
    ('END' + new Array(80).join(' ')).slice(0, 80)
  ].join('');
  var buf = new ArrayBuffer(2880 + salida * salida * 4), b = new Uint8Array(buf);
  for (var i = 0; i < 2880; i++) b[i] = i < cab.length ? cab.charCodeAt(i) : 32;
  var dv = new DataView(buf), c = salida / 2, s2 = 2 * Math.pow(salida / 20, 2), sem = 1;
  for (var y = 0; y < salida; y++) for (var x = 0; x < salida; x++) {
    sem = (sem * 16807) % 2147483647;
    var r2 = (x - c) * (x - c) + (y - c) * (y - c);
    dv.setFloat32(2880 + (y * salida + x) * 4, 1e-9 * (sem / 2147483647 - 0.5) + 5e-7 * Math.exp(-r2 / s2), false);
  }
  return buf;
}

var pedidos = 0;
global.fetch = function (url) {
  var q = {};
  String(url).split('?')[1].split('&').forEach(function (kv) { kv = kv.split('='); q[kv[0]] = kv[1]; });
  pedidos++;
  var buf = fitsSintetico(+q.ra, +q.dec, +q.lado, +q.salida);
  return Promise.resolve({ ok: true, status: 200, arrayBuffer: function () { return Promise.resolve(buf); } });
};

var catalogo = P.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);
function fila(n) { return catalogo.filter(function (r) { return r[0] === n; })[0]; }
var a = fila('NGC 4374'), b = fila('NGC 4406');
var ra0 = (a[2] + b[2]) / 2, dec0 = (a[3] + b[3]) / 2, ARCMIN = 120, SIZE = 800;
var campo = P.ps1GalaxiasDelCampo(catalogo, ra0, dec0, ARCMIN).length;

var ctx = { canvas: { width: SIZE, height: SIZE },
            createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
            putImageData: function () {} };
var t0 = process.hrtime.bigint();
P.ps1CapaGalaxias(new Float32Array(SIZE * SIZE), ctx,
  { sqm: 21.4, pupilaSalida: 3.3, pupilaOjo: 7, transmision: 0.8, aumentos: 60 }, null,
  { ra0: ra0, dec0: dec0, arcmin: ARCMIN, size: SIZE, estrellas: [], catalogo: catalogo, apertura: 200 }
).then(function () {
  console.log(JSON.stringify({ datos: path.basename(path.dirname(DATOS)) + '/' + path.basename(DATOS),
    filas: window.BITACORA_GALAXIAS.length, campo: campo, pedidos: pedidos,
    ms: Number(process.hrtime.bigint() - t0) / 1e6 }));
});
