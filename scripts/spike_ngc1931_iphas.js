#!/usr/bin/env node
/* Corrida del prerregistro del ADR 0060 del simulador (#800), mitad JS.

   Monta con el código de producción (`lib_parche_produccion.js`) tres parches
   de NGC 1931 y los deja en un JSON para `spike_ngc1931_iphas.py`, que mide:

     textura   la textura PUBLICADA, leída con ps1LeerTextura (PNG16 + sidecar)
               desde scripts/fixtures/dso: lo que pinta el navegador;
     flotante  el recorte en coma flotante sin PNG (predicción: ±1″ de textura);
     marco     la textura sin cielo de vecino (ley del marco): informativo.

   Uso:  node scripts/spike_ngc1931_iphas.js <recorte.json> <salida.json>
   (recorte.json: el de gen_iphas_recorte.py) */
'use strict';

var fs = require('fs'), path = require('path');
var RAIZ = path.join(__dirname, '..');
var NOMBRE = 'NGC1931';
var arg = process.argv.slice(2);
if (arg.length !== 2) { console.error('uso: node scripts/spike_ngc1931_iphas.js <recorte.json> <salida.json>'); process.exit(2); }

global.window = {};
['resources/js/bitacora-gaia-render.js', 'resources/js/bitacora-ps1.js', 'resources/js/bitacora-png16.js',
 'simulador_ocular/resources/js/nebulosas-datos.js', 'simulador_ocular/resources/js/dso-texturas-datos.js']
  .forEach(function (m) { require(path.join(RAIZ, m)); });
var R = window.BitacoraGaiaRender, B = window.BitacoraPS1;
var P = require('./lib_parche_produccion.js')(R);

var fila = window.BITACORA_NEBULOSAS.filter(function (f) { return f[0] === NOMBRE; })[0];
var gal = P.galDeFila(fila);
var csv = path.join(RAIZ, 'scripts', 'fixtures', 'gaia', 'gaia_ngc1931.csv');
var est = fs.readFileSync(csv, 'utf8').trim().split('\n').slice(1)
  .map(function (l) { var t = l.split(','); return [+t[0], +t[1], +t[2]]; });

// La misma ruta que el navegador: fila del manifiesto → <id>.<v>.png/.json.
var fm = window.BITACORA_DSO_TEXTURAS.filter(function (r) { return r[0] === NOMBRE; })[0];
var base = path.join(RAIZ, 'scripts', 'fixtures', 'dso', B.ps1IdTextura(NOMBRE) + '.' + fm[2]);
global.fetch = function (u) {
  var b = fs.readFileSync(u);
  return Promise.resolve({ ok: true, status: 200,
    arrayBuffer: function () { return Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); },
    json: function () { return Promise.resolve(JSON.parse(b.toString('utf8'))); } });
};

function b64(a) {
  var o = Buffer.alloc(a.length * 4);
  for (var i = 0; i < a.length; i++) o.writeFloatLE(a[i], i * 4);
  return o.toString('base64');
}
function montar(F) { return b64(P.montar(F, gal, est, [fila], B.cfg.mascaraProf).datos); }

var J = JSON.parse(fs.readFileSync(arg[0], 'utf8'));
var bf = Buffer.from(J.datos, 'base64'), flot = new Float32Array(J.ancho * J.alto);
for (var i = 0; i < flot.length; i++) flot[i] = bf.readFloatLE(i * 4);

B.ps1LeerTextura(base + '.png', base + '.json', {}).then(function (T) {
  if (!T) throw new Error('la textura publicada no se pudo leer: ' + base);
  var marco = Object.assign({}, T, { cieloVecino: null, sigmaVecino: null });
  var out = {
    textura: path.relative(RAIZ, base) + '.png', gaia: path.relative(RAIZ, csv), estrellas: est.length,
    ancho: T.ancho, alto: T.alto, escalaAs: T.escalaAs, wcs: T.wcs,
    cieloSidecar: T.cieloVecino, sigmaSidecar: T.sigmaVecino, cieloRecorte: J.cielo,
    gal: { magV: gal.magV, reArcsec: gal.reArcsec, ladoArcmin: gal.ladoArcmin },
    datos: {
      textura: montar(T),
      flotante: montar({ ancho: J.ancho, alto: J.alto, escalaAs: J.escalaAs, wcs: J.wcs, datos: flot,
                         cieloVecino: J.cielo, sigmaVecino: J.sigma, ladoApertura: T.ladoApertura }),
      marco: montar(marco)
    }
  };
  fs.writeFileSync(arg[1], JSON.stringify(out));
  console.log('montados 3 parches de ' + NOMBRE + ' (' + T.ancho + ' px), cielo del sidecar ' +
    T.cieloVecino.toFixed(3) + ' σ ' + T.sigmaVecino.toFixed(4) + ' → ' + arg[1]);
}).catch(function (e) { console.error('FALLO: ' + (e && e.stack || e)); process.exit(1); });
