#!/usr/bin/env node
/* Apertura de las clases HII/EmN/RfN en la capa difusa PS1 (ADR 0013: abrir
   una clase = validarla como se validó la PN, no tocar el render).

   Bancos: M78 (NGC2068, reflexión) y NGC7635 (Burbuja, emisión compacta).
   Estrés sin veredicto duro: NGC7000 (Norteamérica, 2° recortados a 20′) —
   sus métricas se imprimen y el juicio es de las vistas.

   Qué fija:
   - la clase decide qué filas entran (ps1CatalogoDifuso), no qué código corre;
   - emisión/reflexión NO son compactas: sin borde real, su escena y su θint
     siguen la isofota μ25 del modelo, como las galaxias (la cáscara con borde
     es física de planetaria, no de estas);
   - el pipeline de observación es el mismo: anclaje a la mag V con la
     fracción de luz del parche, PSF, rampa, sin NaN al lienzo.

   Sin red: estrellas de scripts/fixtures/gaia y texturas de scripts/fixtures/dso.
   Uso:  node scripts/test_nebulosas_emision_reflexion.js */
'use strict';

var fs = require('fs'), path = require('path');
var RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-png16.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'dso-texturas-datos.js'));
var R = global.window.BitacoraGaiaRender, PS1 = window.BitacoraPS1.cfg;
var GAL = global.window.BITACORA_GALAXIAS, NEB = global.window.BITACORA_NEBULOSAS;
var PUB = require('./lib_parche_publicado.js')(RAIZ, window.BitacoraPS1, window.BitacoraPNG16);
var P = require('./lib_parche_produccion.js')(R);

var fallos = 0;
function ok(c, t) { console.log('  ' + (c ? 'ok  ' : 'FALLO') + '  ' + t); if (!c) fallos++; }
function fila(arr, n) { for (var i = 0; i < arr.length; i++) if (arr[i][0] === n) return arr[i]; return null; }
function leerGaia(f) {
  return fs.readFileSync(path.join(__dirname, 'fixtures', 'gaia', f), 'utf8')
    .trim().split('\n').slice(1)
    .map(function (l) { var t = l.split(','); return [parseFloat(t[0]), parseFloat(t[1]), parseFloat(t[2])]; });
}

console.log('Las clases de emisión y reflexión entran por la puerta del catálogo:');
var cat = window.BitacoraPS1.ps1CatalogoDifuso(GAL, NEB);
var abiertas = ['PN', 'HII', 'EmN', 'RfN', 'SNR'];
var aprox = window.BitacoraPS1.PS1_CLN_APROXIMADAS;
var esperadas = GAL.length + NEB.filter(function (f) { return abiertas.indexOf(f[12]) >= 0; }).length + aprox.length;
ok(cat.length === esperadas, 'catálogo difuso = galaxias + clases abiertas + aproximadas (' +
  cat.length + '/' + esperadas + ' filas)');
ok(!!fila(cat, 'NGC2068'), 'M78 (reflexión) entra');
ok(!!fila(cat, 'NGC7635'), 'la Burbuja (HII) entra');
ok(!fila(cat, 'NGC1333') || NEB.filter(function (f) { return f[0] === 'NGC1333'; })[0][12] !== 'Neb',
  'las clases no abiertas (Neb, Cl+N) siguen fuera');
ok(!fila(cat, 'IC1805') === (fila(NEB, 'IC1805')[12] === 'Cl+N'), 'coherencia Cl+N (IC1805)');
/* La clase Cl+N sigue cerrada (ADR 0056, #781); la única excepción es por
   nombre: NGC 1931, aproximada con textura IPHAS (ADR 0058 y 0060, #800).
   Otra fila Cl+N que entre exige su propio ADR. El control positivo en PS1
   con máscara Gaia falló (ADR 0063, #785): ninguna de las 6 decisivas entra. */
var clnDentro = cat.filter(function (f) { return f[12] === 'Cl+N'; }).map(function (f) { return f[0]; });
ok(aprox.length === 1 && aprox[0] === 'NGC1931', 'la lista de aproximadas es [NGC1931] (' + aprox.join(', ') + ')');
ok(clnDentro.length === 1 && clnDentro[0] === 'NGC1931',
  'la única Cl+N del catálogo difuso es NGC 1931 (' + clnDentro.join(', ') + ')');

/* μ ASUMIDA (ADR 0024). En la clase RfN la magnitud del OpenNGC es la de la
   estrella que ilumina, no la de la nebulosa: 12 de las 13 filas que la traen
   acaban a μ_e = 20,0 por el suelo MU_MIN. Las 25 que no traían ninguna entran
   con la magnitud DERIVADA de ese mismo valor, que no es una medición física.
   Lo que aquí se fija es que esa derivación deja la fila EXACTAMENTE en el
   suelo: si se desvía, la fila entró con un brillo que nadie ha decidido. */
console.log('μ asumida: la fila derivada cae exactamente en el suelo de la tubería:');
function muEfectivo(f) {
  var n = f[8], b = 2 * n - 1 / 3 + 0.009876 / n;
  var factor = 2 * Math.PI * n * Math.exp(b) * 1 / Math.pow(b, 2 * n);   // Γ(2)=1
  return f[7] + 2.5 * Math.log10(f[4] * f[4] * factor * f[5]);
}
/* Tolerancia 0,01 y no cero: el catálogo emite mag y r_e con dos decimales, y
   ese redondeo mueve μ unas milésimas. La igualdad EXACTA la guarda la
   autocomprobación de gen_nebulosas.py, que trabaja antes de redondear. */
var f2023 = fila(NEB, 'NGC2023');
ok(!!f2023 && f2023[12] === 'RfN', 'NGC 2023 está en el catálogo y es RfN');
ok(f2023 && Math.abs(muEfectivo(f2023) - 20.0) < 0.01,
  'μ_e de NGC 2023 = 20,0 (sale ' + (f2023 ? muEfectivo(f2023).toFixed(4) : '—') + ')');
ok(Math.abs(muEfectivo(fila(NEB, 'NGC2068')) - 20.0) < 0.01,
  'y M78, con mag de catálogo, acaba en el MISMO valor por el suelo (sale ' +
  muEfectivo(fila(NEB, 'NGC2068')).toFixed(4) + ')');
var rfn = NEB.filter(function (f) { return f[12] === 'RfN'; });
ok(rfn.length === 38, 'las 38 RfN del OpenNGC están en el catálogo (' + rfn.length + ')');

console.log('Sin borde real: emisión/reflexión siguen la isofota, como las galaxias:');
var campo78 = window.BitacoraPS1.ps1GalaxiasDelCampo(cat, fila(NEB, 'NGC2068')[2], fila(NEB, 'NGC2068')[3], 20);
var m78 = null;
for (var i = 0; i < campo78.length; i++) if (campo78[i].nombre === 'NGC2068') m78 = campo78[i];
ok(!!m78 && m78.clase === 'RfN', 'la fila mapeada lleva su clase (RfN)');
ok(m78 && window.BitacoraPS1.ps1RadioBordeAs(m78) === 0, 'ps1RadioBordeAs = 0: el borde real es de planetarias');
var comps78 = window.BitacoraPS1.ps1ComponentesSersic(m78);
ok(m78 && window.BitacoraPS1.ps1ThetaIntDeGal(m78, comps78) === window.BitacoraPS1.ps1ThetaIntArcmin(comps78, m78.ba),
  'θint por la vía isofotal de siempre');

function pipeline(nombre, csv, etiqueta) {
  var f = fila(NEB, nombre);
  var campo = window.BitacoraPS1.ps1GalaxiasDelCampo(cat, f[2], f[3], 20);
  var gal = null;
  for (var i = 0; i < campo.length; i++) if (campo[i].nombre === nombre) gal = campo[i];
  if (!gal) { ok(false, nombre + ' no aparece en su propio campo'); return Promise.resolve(); }
  return PUB.fuenteProduccion(f).then(function (F) {
    var parche = P.montar(F, gal, leerGaia(csv), cat);
    var suma = 0, nan = 0;
    for (var k = 0; k < parche.datos.length; k++) {
      var v = parche.datos[k];
      if (v !== v) nan++; else suma += v;
    }
    var areaPx = (gal.ladoArcmin * 60 / parche.ancho); areaPx *= areaPx;
    var frac = Math.max(window.BitacoraPS1.ps1FraccionLuz(gal.n, (gal.ladoArcmin * 60 / 2) / gal.reArcsec), 0.02);
    var magEsperada = gal.magV - 2.5 * Math.log10(frac);
    var magInt = -2.5 * Math.log10(suma * areaPx);
    var cielo = { pupilaSalida: 457.2 / 190, pupilaOjo: 7, sqm: 21.2,
                  aumentos: 190, realceMax: PS1.realceMax, perceptual: true };
    var o = { ra0: gal.ra, dec0: gal.dec, arcmin: 70 / 190 * 60, size: 720, cielo: cielo, apertura: 457.2 };
    var difuso = new Float32Array(720 * 720);
    window.BitacoraPS1.ps1PintarParche(difuso, parche, o);
    var enc = 0, nanD = 0;
    for (var p = 0; p < difuso.length; p++) { if (difuso[p] > 0) enc++; if (difuso[p] !== difuso[p]) nanD++; }
    console.log(etiqueta + ' (' + nombre + ', parche real):');
    if (etiqueta.indexOf('estrés') < 0) {
      ok(suma > 0, 'flujo integrado > 0');
      ok(Math.abs(magInt - magEsperada) < 0.3, 'la luz integrada devuelve la mag V con su fracción (' +
        magInt.toFixed(2) + ' vs ' + magEsperada.toFixed(2) + ')');
      ok(parche.escena.length >= 1, 'escena isofotal presente (' + parche.escena.length + ' componente(s))');
      ok(enc > 200, 'hay nebulosa en el lienzo (' + enc + ' px)');
      ok(nanD === 0, 'ningún NaN llega al lienzo');
    } else {
      ok(nanD === 0, 'ni el caso extremo mete NaN en el lienzo');
      console.log('  info  mag integrada ' + magInt.toFixed(2) + ' (esperada ' + magEsperada.toFixed(2) +
        ') · NaN del parche ' + (100 * nan / parche.datos.length).toFixed(1) + '% · px encendidos ' + enc);
    }
  });
}

console.log('Puerta de tamaño: si el recorte máximo no contiene el objeto, no se finge:');
/* Medido con NGC 7000 (Norteamérica, semieje ~1,4°): pasaba el corte de
   fracción de luz (0,41) y salía un cuadrado de campo estelar anclado a
   mag 4,3 sin nebulosa — el mismo fenómeno que dejó fuera a M31/M33,
   pero el corte de fracción no lo cazaba. Las clases extensas exigen además
   lado SIN recorte. Las compactas (PN) no: su borde es real y cabe. */
ok(window.BitacoraPS1.ps1CabeEnParche(fila(NEB, 'NGC7000')) === false, 'NGC 7000 (lado recortado) queda fuera');
ok(window.BitacoraPS1.ps1CabeEnParche(fila(NEB, 'NGC1499')) === false, 'la California también');
ok(window.BitacoraPS1.ps1CabeEnParche(fila(NEB, 'NGC6888')) === true, 'NGC 6888 (12,7′ sin recorte) se queda');
ok(window.BitacoraPS1.ps1CabeEnParche(fila(NEB, 'NGC2068')) === true, 'M78 se queda');
ok(window.BitacoraPS1.ps1CabeEnParche(fila(NEB, 'NGC6720')) === true, 'la puerta no toca a las planetarias');
var campo7000 = window.BitacoraPS1.ps1GalaxiasDelCampo(cat, fila(NEB, 'NGC7000')[2], fila(NEB, 'NGC7000')[3], 20);
var esta7000 = false;
for (var c7 = 0; c7 < campo7000.length; c7++) if (campo7000[c7].nombre === 'NGC7000') esta7000 = true;
ok(!esta7000, 'y su campo no la monta (el aviso de «mayor que el recorte» la explica)');

pipeline('NGC2068', 'gaia_ngc2068.csv', 'Reflexión')
  /* NGC 2023: la misma clase pero con la magnitud DERIVADA de la μ asumida, y
     con su estrella iluminadora dentro (HD 37903, G 7,76, cuya máscara toca el
     tope de 60″). El precedente de NGC 7008 (ADR 0021) es que una máscara ancha
     puede mandar el parche entero a ausencia; aquí no ocurre porque la
     iluminadora cae dentro de la escena μ25 y la ampara ps1FuentesEnEscena.
     Listones L1 y L2 del ADR 0024. */
  .then(function () { return pipeline('NGC2023', 'gaia_ngc2023.csv', 'Reflexión con μ asumida'); })
  .then(function () { return pipeline('NGC7635', 'gaia_ngc7635.csv', 'Emisión'); })
  .then(function () { return pipeline('NGC6888', 'gaia_ngc6888.csv', 'Emisión filamentosa'); })
  .then(function () {
    console.log('\n' + (fallos ? 'FALLOS: ' + fallos : 'todo en orden.'));
    process.exit(fallos ? 1 : 0);
  })
  .catch(function (e) { console.error('ERROR: ' + (e && e.stack || e)); process.exit(2); });
