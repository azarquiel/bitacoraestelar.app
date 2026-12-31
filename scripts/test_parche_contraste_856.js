#!/usr/bin/env node
/* #856, L4 · El parche de PS1 conserva su contraste en pantalla sin quemarse
   (simulador_ocular/docs/adr/0069-preregistro-parche-comprimido-en-el-hueco.md).

   1. La expresión, píxel a píxel. Con F el resto del difuso con su umbral de siempre:
        base = (Fcielo + F)·dim·T / F_blanco,  hueco = 1 − base
        luz  = Fp·(dim·T / F_blanco + 0,01 / Fcielo)
        DN   = codigoSRGB(base + luz·hueco / (hueco + luz))
      Globular y niebla, sin parche en su píxel, no cambian.
   2. El realce de detalle, con el desenfoque de verdad: con un parche en la vista no oscurece
      ningún píxel; sobre el parche aclara, comprimido en lo que queda hasta 255; sin parche es el
      de siempre. Igual en gris que en color (con capa de estrellas).
   3. Un objeto compacto, de contraste 100 con el cielo, no llega a 250 DN en ninguna pupila.
   4. La capa entera, con una textura publicada (Abell 12): dos renders seguidos con el mismo `cielo`
      dan los mismos bytes. La luz del parche se acumula en un canal propio y no puede quedarse en él.
   5. La niebla de debajo se juzga con el mismo umbral antes y después de llegar el parche (#857).

   node scripts/test_parche_contraste_856.js */
'use strict';
var path = require('path'), RAIZ = path.join(__dirname, '..');
global.window = {};
require(path.join(RAIZ, 'scripts/lib_lienzo_software.js')).instalar();
require(path.join(RAIZ, 'resources/js/bitacora-gaia-render.js'));
var R = window.BitacoraGaiaRender, fallos = 0;
function ok(cond, etiqueta) {
  if (cond) console.log('  ok   ' + etiqueta);
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}
function srgb(L) { return L >= 1 ? 255 : 255 * (L <= 0.0031308 ? 12.92 * L : 1.055 * Math.pow(L, 1 / 2.4) - 0.055); }
var D = 200, F_BLANCO = Math.pow(10, -0.4 * 16.5), REFLEJO = 0.01, MARGEN = 1e-3;
function cieloDe(p, sqm) { return { pupilaSalida: p, pupilaOjo: 7, sqm: sqm || 21, transmision: 0.9, aumentos: D / p, perceptual: true }; }
/* DN de un píxel: difuso F ya con su umbral y luz del parche Fp. */
function leyDe(c, F, Fp) {
  var base = (c.Fcielo + F) * c.dim * c.T / F_BLANCO, hueco = 1 - base, luz = Fp * (c.dim * c.T / F_BLANCO + REFLEJO / c.Fcielo);
  return srgb(base + luz * hueco / (hueco + luz));
}
/* Lienzo sin redondeo: MARGEN está por debajo de medio DN. */
function pinta(Fobj, lado, cielo, estrellas, canal) {
  var im = null;
  R.pintarFot(Fobj, { canvas: { width: lado, height: lado },
    createImageData: function (w, h) { return { data: new Float64Array(w * h * 4) }; },
    putImageData: function (d) { im = d.data; } }, cielo, estrellas);
  var v = new Float64Array(lado * lado);
  for (var i = 0; i < v.length; i++) v[i] = im[4 * i + (canal || 0)];
  return v;
}

/* 1. En un lienzo de 1 px el entorno es el propio píxel: no hay realce. */
[7, 5, 2, 1].forEach(function (p) {
  var c = R.ctxFotometrico(cieloDe(p));
  function uno(Fp, F, mascara) {
    var cielo = cieloDe(p);
    if (Fp != null) cielo.difusoParche = new Float32Array([Fp]);
    if (mascara != null) cielo.difusoMask = new Float32Array([mascara]);
    return pinta(new Float32Array([(Fp || 0) + F]), 1, cielo)[0];
  }
  [0.3, 3, 30, 300].forEach(function (x) {
    var Fp = Math.fround(x * c.Fcielo), et = 'pupila ' + p + ' mm, x = ' + x;
    var ley = leyDe(c, 0, Fp), v = uno(Fp, 0);
    ok(Math.abs(v - ley) < MARGEN, et + ': solo parche (' + v.toFixed(3) + ' frente a ' + ley.toFixed(3) + ')');
    var suma = Math.fround(Fp + Math.fround(2 * c.Fcielo)), Fn = suma - Fp;         // niebla de 2·Fcielo debajo
    var s = R.visibilidadDifusa(Fn, c.Fcielo * c.Cmin, true), d = R.realzarPerceptual(Fn * s, c.Fcielo, c.rango, s);
    ley = leyDe(c, d, Fp); v = uno(Fp, Fn);
    ok(Math.abs(v - ley) < MARGEN, et + ': parche sobre niebla (' + v.toFixed(3) + ' frente a ' + ley.toFixed(3) + ')');
    var F = Math.fround(x * c.Fcielo);
    ok(uno(0, F, 1) === uno(null, F, 1), et + ': el globular no cambia por que haya un parche en la vista');
    ok(uno(0, F) === uno(null, F), et + ': la niebla tampoco');
  });
});

/* 2. Un cuadrado brillante en el centro, luz sin parche a un lado y cielo alrededor. */
var N = 180;
function vista(p, conParche, x, canal) {
  var cielo = cieloDe(p), c = R.ctxFotometrico(cielo), f = new Float32Array(N * N), q = new Float32Array(N * N), m = new Float32Array(N * N).fill(-1);
  for (var y = 70; y < 110; y++) {
    for (var k = 60; k < 80; k++) { q[y * N + k] = f[y * N + k] = x * c.Fcielo; }
    for (k = 120; k < 140; k++) { f[y * N + k] = x * c.Fcielo; m[y * N + k] = 1; }
  }
  cielo.difusoMask = m;
  if (conParche) cielo.difusoParche = q; else for (var i = 0; i < f.length; i++) if (q[i]) m[i] = 1;
  return { v: pinta(f, N, cielo, canal == null ? null : new Float32Array(3 * N * N), canal), q: q, m: m, c: c };
}
/* La adaptación local que tiene que salir, con el desenfoque de producción sobre lo que da la ley. */
function esperado(e) {
  var v = new Float32Array(N * N), i;
  for (i = 0; i < v.length; i++) v[i] = e.q[i] ? leyDe(e.c, 0, e.q[i]) : e.m[i] === 1 ? srgb((1 + e.x) * e.c.Fcielo * e.c.dim * e.c.T / F_BLANCO) : e.c.nivelFondo;
  var b = R.desenfocar(v, Math.round(N / 60), N);
  return v.map(function (a, i) {
    var dif = a - b[i], r = dif > 0 ? R.realceDetalle(dif, 0.5) : 0, hueco = 255 - a;
    return a + (e.q[i] ? r * hueco / (hueco + r) : r);
  });
}
[5, 2, 1].forEach(function (p) {
  var con = vista(p, true, 20), sin = vista(p, false, 20), c = con.c, peorP = 0, peorG = 0, min = Infinity, minSin = Infinity, sube = 0, glow = 0;
  con.x = 20;
  var ley = leyDe(c, 0, Math.fround(20 * c.Fcielo)), pide = esperado(con);
  for (var i = 0; i < N * N; i++) {
    min = Math.min(min, con.v[i]); minSin = Math.min(minSin, sin.v[i]);
    if (con.q[i]) { peorP = Math.max(peorP, Math.abs(con.v[i] - pide[i])); sube = Math.max(sube, con.v[i] - ley); }
    else if (con.m[i] === 1) { peorG = Math.max(peorG, Math.abs(con.v[i] - sin.v[i])); glow = Math.max(glow, con.v[i]); }
  }
  ok(peorP < 0.01, 'pupila ' + p + ' mm: el realce aclara el parche, comprimido (se aparta ' + peorP.toFixed(4) + ' DN de lo esperado)');
  ok(sube > 1, 'pupila ' + p + ' mm: y lo aclara de verdad (hasta ' + sube.toFixed(1) + ' DN)');
  ok(min > c.nivelFondo - MARGEN, 'pupila ' + p + ' mm: nada baja del fondo del cielo (mínimo ' + min.toFixed(2) + ', fondo ' + c.nivelFondo.toFixed(2) + ')');
  ok(minSin < c.nivelFondo - 0.5 || c.nivelFondo < 1.5, 'pupila ' + p + ' mm: sin parche el realce sigue oscureciendo (mínimo ' + minSin.toFixed(2) + ')');
  /* A 1 mm esa luz no pasa del umbral del realce: no hay realce que conservar. */
  ok(peorG < MARGEN && (p === 1 || glow > srgb(21 * c.Fcielo * c.dim * c.T / F_BLANCO) + 1), 'pupila ' + p + ' mm: la luz sin parche conserva su realce (se aparta ' + peorG.toFixed(3) + ' DN)');
  /* Con capa de estrellas se pinta en color, por otra rama: sin ninguna estrella da lo mismo. */
  var color = 0;
  [0, 1, 2].forEach(function (canal) { vista(p, true, 20, canal).v.forEach(function (v, i) { color = Math.max(color, Math.abs(v - con.v[i])); }); });
  ok(color < MARGEN, 'pupila ' + p + ' mm: en color, los tres canales dan lo mismo que en gris (se apartan ' + color.toFixed(4) + ' DN)');
  /* 3. */
  var alto = vista(p, true, 100), max = 0;
  for (i = 0; i < N * N; i++) if (alto.q[i]) max = Math.max(max, alto.v[i]);
  ok(max < 250, 'pupila ' + p + ' mm: un objeto compacto de contraste 100 no se quema (' + max.toFixed(1) + ' DN)');
});

/* 4. */
var fs = require('fs'), DSO = path.join(RAIZ, 'scripts/fixtures/dso/');
['resources/js/bitacora-ps1.js', 'resources/js/bitacora-png16.js', 'simulador_ocular/resources/js/galaxias-datos.js',
  'simulador_ocular/resources/js/nebulosas-datos.js', 'simulador_ocular/resources/js/dso-texturas-datos.js']
  .forEach(function (m) { require(path.join(RAIZ, m)); });
var PS1 = window.BitacoraPS1, LADO = 128;
PS1.texturasUrl = 'dso:';
global.fetch = function (url) {
  var f = DSO + String(url).replace('dso:', '');
  if (!fs.existsSync(f)) return Promise.resolve({ ok: false, status: 404 });
  var b = fs.readFileSync(f);
  return Promise.resolve({ ok: true, status: 200, arrayBuffer: function () { return Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); }, json: function () { return Promise.resolve(JSON.parse(b)); } });
};
var fila = window.BITACORA_NEBULOSAS.filter(function (f) { return f[0] === 'Abell 12'; })[0], cielo = cieloDe(2);
function capa() {
  var lienzo = require(path.join(RAIZ, 'scripts/lib_lienzo_software.js')).crearLienzo(LADO, LADO).getContext('2d'), dif = new Float32Array(LADO * LADO);
  R.pintarFot(dif, lienzo, cielo);
  var antes = Buffer.from(lienzo.getImageData(0, 0, LADO, LADO).data);
  return PS1.ps1CapaGalaxias(dif, lienzo, cielo, null, { ra0: fila[2], dec0: fila[3], arcmin: 5, size: LADO, estrellas: [], apertura: D })
    .then(function () { return { antes: antes, despues: Buffer.from(lienzo.getImageData(0, 0, LADO, LADO).data) }; });
}
capa().then(function (a) {
  return capa().then(function (b) {
    ok(!a.antes.equals(a.despues), 'la capa pinta Abell 12');
    ok(a.despues.equals(b.despues), 'dos renders seguidos con el mismo cielo dan los mismos bytes');
    ok(!cielo.difusoParche, 'la luz del parche no se queda en el cielo de quien llama');
  });
}).then(function () {
  /* 5. Niebla de contraste 0,3 en todo el campo, con su escala de juicio de 60'. La esquina queda fuera del parche. */
  function esquina(p, th) {
    var o = cieloDe(p), F = 0.3 * R.ctxFotometrico(o).Fcielo;
    var lienzo = require(path.join(RAIZ, 'scripts/lib_lienzo_software.js')).crearLienzo(LADO, LADO).getContext('2d');
    return PS1.ps1CapaGalaxias(new Float32Array(LADO * LADO).fill(F), lienzo, o, null,
      { ra0: fila[2], dec0: fila[3], arcmin: 5, size: LADO, estrellas: [], apertura: D, thNiebla: th })
      .then(function () { return lienzo.getImageData(0, 0, 1, 1).data[0]; });
  }
  ok(R.ctxFotometrico(cieloDe(5), 60).Cmin.toFixed(3) === '0.108' && R.ctxFotometrico(cieloDe(5)).Cmin.toFixed(3) === '0.202',
    'a 5 mm el umbral es 0,108 con la escala de la niebla y 0,202 sin ella');
  return [[5, 26, 24], [2, 5, 5], [1, 1, 1]].reduce(function (cadena, e) {
    return cadena.then(function () { return Promise.all([esquina(e[0], 60), esquina(e[0])]); }).then(function (v) {
      ok(v[0] === e[1], 'pupila ' + e[0] + ' mm: tras el repintado la niebla queda en ' + e[1] + ' DN (' + v[0] + ')');
      ok(v[1] === e[2], 'pupila ' + e[0] + ' mm: sin su escala quedaría en ' + e[2] + ' DN (' + v[1] + ')');
    });
  }, Promise.resolve());
}).catch(function (e) { ok(false, 'excepción: ' + (e && e.stack || e)); }).then(function () {
  if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
  console.log('\nTodo en verde');
});
