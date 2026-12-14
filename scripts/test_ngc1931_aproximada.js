#!/usr/bin/env node
/* NGC 1931, nebulosa aproximada con textura IPHAS (ADR 0059 del simulador, #800).

   Lo que fija, con el código de verdad y un fetch de mentira que sirve
   scripts/fixtures/dso/:

     A. entra en el catálogo difuso por nombre, y la clase Cl+N sigue cerrada;
     B. sin fila en el manifiesto NO cae al proxy PS1 (pintaría la imagen g
        que la regla del ADR 0058 rechazó), y la capa calla;
     C. textura 404: solo Gaia, sin aviso, sin «aproximada», sin console.error;
     D. sidecar ilegible: lo mismo;
     E. textura buena: la capa devuelve `aproximada: true` y el texto
        «Nebulosa aproximada…».

   Uso:  node scripts/test_ngc1931_aproximada.js */
'use strict';

var fs = require('fs'), path = require('path');
var RAIZ = path.join(__dirname, '..');
var FIXT = path.join(RAIZ, 'scripts', 'fixtures', 'dso');
var BASE = 'https://textura-de-mentira/dso/';
var NOMBRE = 'NGC1931';

var fallos = 0;
function ok(c, t) { console.log('  ' + (c ? 'ok  ' : 'FALLO') + '  ' + t); if (!c) fallos++; }

var MODULOS = ['resources/js/bitacora-gaia-render.js', 'resources/js/bitacora-ps1.js',
               'resources/js/bitacora-png16.js',
               'simulador_ocular/resources/js/galaxias-datos.js',
               'simulador_ocular/resources/js/nebulosas-datos.js',
               'simulador_ocular/resources/js/dso-texturas-datos.js'];
function fresco() {
  MODULOS.forEach(function (m) { delete require.cache[require.resolve(path.join(RAIZ, m))]; });
  global.window = {};
  MODULOS.forEach(function (m) { require(path.join(RAIZ, m)); });
  // pintarFot compone en un canvas (document): aquí no se miden píxeles.
  window.BitacoraGaiaRender.pintarFot = function () {};
  window.BitacoraPS1.texturasUrl = BASE;
  window.BitacoraPS1.proxyUrl = 'https://proxy-de-mentira/ps1-proxy.php';
  return window.BitacoraPS1;
}

var pedidos = [], estropear = null;
global.fetch = function (url) {
  url = String(url);
  pedidos.push(url);
  if (url.indexOf(BASE) !== 0) return Promise.resolve({ ok: false, status: 599 });
  var ruta = path.join(FIXT, url.slice(BASE.length));
  if (estropear === '404' || !fs.existsSync(ruta)) return Promise.resolve({ ok: false, status: 404 });
  var b = fs.readFileSync(ruta);
  if (estropear === 'sidecar' && /\.json$/.test(url)) b = Buffer.from('{"ancho": 3}');
  return Promise.resolve({
    ok: true, status: 200,
    arrayBuffer: function () { return Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); },
    json: function () { return Promise.resolve(JSON.parse(b.toString('utf8'))); }
  });
};

var errores = [];
var consolaError = console.error;
console.error = function () { errores.push([].slice.call(arguments).join(' ')); };

function filaNeb() {
  return window.BITACORA_NEBULOSAS.filter(function (f) { return f[0] === NOMBRE; })[0];
}

/* Un ctx mínimo: la capa compone sobre él, pero lo que se mide es lo que
   devuelve, no los píxeles. */
function ctxFalso(n) {
  return {
    createImageData: function (w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    getImageData: function (x, y, w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData: function () {}, drawImage: function () {}, fillRect: function () {},
    save: function () {}, restore: function () {}, canvas: { width: n, height: n }
  };
}

function capa(caso) {
  var B = fresco();
  pedidos = []; errores = []; estropear = caso.estropear || null;
  if (caso.sinFila) {
    window.BITACORA_DSO_TEXTURAS = window.BITACORA_DSO_TEXTURAS.filter(function (r) { return r[0] !== NOMBRE; });
  }
  var f = filaNeb(), N = 64;
  return B.ps1CapaGalaxias(new Float32Array(N * N * 3), ctxFalso(N), { sqm: 21.4, aumentos: 50, pupilaOjo: 6 }, null, {
    ra0: f[2], dec0: f[3], arcmin: 8, size: N, apertura: 200, mlim: 14, estrellas: []
  });
}

function sinRuido(t, r) {
  ok(!r.aproximada, t + ': sin «aproximada»');
  ok(!r.aviso, t + ': sin aviso (era «' + r.aviso + '»)');
  ok(errores.length === 0, t + ': sin console.error' + (errores.length ? ' (' + errores[0] + ')' : ''));
  ok(pedidos.every(function (u) { return u.indexOf(BASE) === 0; }), t + ': ninguna petición al proxy PS1');
}

var B0 = fresco();
console.log('A. Catálogo:');
var cat = B0.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);
ok(filaNeb()[12] === 'Cl+N' && cat.indexOf(filaNeb()) >= 0, 'NGC 1931 (Cl+N) entra por nombre');
ok(B0.PS1_CLN_APROXIMADAS.length === 1 && B0.PS1_CLN_APROXIMADAS[0] === NOMBRE, 'la lista de aproximadas es [NGC1931]');
var fm = (window.BITACORA_DSO_TEXTURAS || []).filter(function (r) { return r[0] === NOMBRE; })[0];
ok(!!fm && fm[1] === 'imagen', 'el manifiesto trae su fila «imagen»');

capa({ sinFila: true }).then(function (r) {
  console.log('B. Sin fila en el manifiesto:');
  sinRuido('sin fila', r);
  return capa({ estropear: '404' });
}).then(function (r) {
  console.log('C. Textura 404:');
  sinRuido('404', r);
  return capa({ estropear: 'sidecar' });
}).then(function (r) {
  console.log('D. Sidecar ilegible:');
  sinRuido('sidecar', r);
  return capa({});
}).then(function (r) {
  console.log('E. Textura buena:');
  ok(r.aproximada === true, 'la capa dice aproximada');
  ok(/^Nebulosa aproximada/.test(r.aviso || ''), 'aviso «Nebulosa aproximada…» (' + r.aviso + ')');
  ok(errores.length === 0, 'sin console.error');
  ok(pedidos.some(function (u) { return u.indexOf(BASE + NOMBRE + '.') === 0; }), 'pidió su textura a dso/');
}).catch(function (e) { ok(false, 'excepción: ' + (e && e.stack || e)); }).then(function () {
  console.error = consolaError;
  console.log(fallos ? '\n' + fallos + ' fallo(s).' : '\ntodo en orden.');
  process.exit(fallos ? 1 : 0);
});
