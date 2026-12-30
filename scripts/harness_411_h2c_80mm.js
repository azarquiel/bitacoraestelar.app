#!/usr/bin/env node
/* #411, criterio 4: una galaxia NUEVA del corte 13,5 vista con 80 mm.

   (a) H2c la deja bajo el umbral. Mismo margen que scripts/campo_h2c.js:
       margen = log10(C_obj / Cmin), Cmin de ctxFotometrico con FOT.H2C activa
       y θint = ps1ThetaIntArcmin. >0 ⇒ «se empieza a pintar». Se barre lo que
       un 80 mm puede hacer: aumentos de 13x (pupila 6,2 mm) a 160x (2×D) y
       cielos de sqm 21,0 a 22,0; por galaxia se queda el MEJOR caso.
       #887, regla fijada ANTES de medir ninguna: la galaxia que no llega a
       25 mag/″² en ningún punto no tiene isofota, así que ni θint ni brillo
       medio. Se juzga con lo que le aplica el simulador, ctxFotometrico con
       θint = 0 (la ley de contraste anterior, solo de los aumentos), y C_obj es
       el brillo CENTRAL de su modelo, el más alto que tiene: el simulador
       compara punto a punto con ese umbral, y así el error cae del lado de
       avisar de más. Es una aproximación: a estas galaxias el simulador les
       pinta solo la foto de PS1 (ps1HaloActivo), que puede tener grumos más
       brillantes que el modelo. Si alguna sale visible, ticket aparte.
       Enmienda POST HOC (2026-12-30), que no cambia la cuenta ni a quién se
       aplica: sí llegan a 25 mag/″². El tamaño 0 es un fallo de
       ps1RadioIsofota (#896). Y ese margen NO dice que se vean: es el pico del bulbo
       supuesto. Detalle en simulador_ocular/docs/validacion/tenues_887.txt.
   (b) Ningún aviso nuevo. Se apunta ps1CapaGalaxias a cada galaxia nueva con
       el catálogo viejo y con el nuevo, sin red (manifiesto vacío, proxy que
       devuelve un FITS sintético), y se comparan los avisos.

   (c) #854: ¿se ven las nuevas con 200 y 300 mm? Prerregistro, fijado ANTES de
       medir ningún margen de la muestra nueva con 200 o 300 mm:
       · Muestra: TODAS las filas nuevas con Dec > −30° (PS1 no cubre el resto).
         Sin elegir; las que no tienen modelo cuentan como no vistas. Las de
         isofota de tamaño 0 siguen contando así aquí (#887).
       · Condiciones: sqm 21,5 y el mejor de los 9 aumentos, los de (a) escalados
         por D/80 para barrer las mismas pupilas de salida (6,2 a 0,5 mm).
       · «Se ve» = margen H2c > 0, el mismo de (a). Es el umbral del modelo, no
         un lienzo pintado: no mide el parche de PS1.
       · Listón: con 300 mm, al menos el 75 %; con 200 mm, al menos el 25 %. Son
         mínimos de producto, no una predicción: el catálogo nuevo tiene que
         servir a casi todo el que mire con 300 mm y a una parte apreciable de
         los de 200. Lo esperado, si un 200 mm llega a V 12,6–12,95 (comentario
         de #411, sin medida): menos del 50 % con 200, y más con 300, que gana
         0,88 mag.
       · Caso malo: las mismas filas 1,5 mag más débiles (B ≈ 15,4) tienen que
         SUSPENDER los dos listones. Si aprueban, el listón no distingue y el
         criterio 2 queda como no cumplido. Calculado antes con las 774 filas ya
         publicadas de V 12,2 a 12,8 bajadas 2,0 mag, que caen en la misma V: se
         ven el 0,0 % con 200 mm y el 0,9 % con 300.
         Cifras en simulador_ocular/docs/validacion/catalogo_b14_854.txt.
       · Si no se llega, no se toca el listón: el PR lo dice y decide el dueño.

   #418, compañeras débiles: listones y caso malo (−3 mag) en
   simulador_ocular/docs/validacion/companeras_418.txt, fijados antes de medir.

   Uso:  node scripts/harness_411_h2c_80mm.js <galaxias-datos.js de main> [apertura mm]
         Sin apertura, (a) y (b) con 80 mm; con ella, solo (c). */
'use strict';

var path = require('path');
var RAIZ = path.join(__dirname, '..');
var VIEJO = path.resolve(process.argv[2]);
var NUEVO = path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js');

function cargar(datos) {
  [path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'),
   path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'), datos,
   path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js')
  ].forEach(function (m) { delete require.cache[require.resolve(m)]; });
  global.window = {};
  require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
  require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
  require(datos);
  require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js'));
  window.BITACORA_DSO_TEXTURAS = [];
  window.BitacoraPS1.proxyUrl = 'https://proxy-de-mentira/ps1-proxy.php';
  return window.BITACORA_GALAXIAS;
}

var viejas = {};   // con el alias: ESO 436-45 y ESO 436-46 no tienen nombre y comparten RA
cargar(VIEJO).forEach(function (g) { viejas[g[0] + '|' + g[1] + '|' + g[2]] = true; });
var nuevas = cargar(NUEVO).filter(function (g) { return !viejas[g[0] + '|' + g[1] + '|' + g[2]]; });

/* ── (a) margen H2c ─────────────────────────────────────────────────────── */
var R = window.BitacoraGaiaRender, P = window.BitacoraPS1, D = +process.argv[3] || 80;
function galDe(g, masDebil) {
  return { reArcsec: g[4], ba: g[5], pa: g[6], magV: g[7] + (masDebil || 0), n: g[8], bt: g[9] };
}
function margen(g, M, sqm, masDebil) {
  var gal = galDe(g, masDebil);
  var comps = P.ps1ComponentesSersic(gal);
  var mu = P.ps1MedidasHalo(gal, comps).muProm;
  var th = P.ps1ThetaIntArcmin(comps, gal.ba);
  if (!(th > 0)) {
    if (process.argv[3]) return null;   // (c), por su prerregistro
    // shortcut: el brillo central no mide si se ve (caso malo, 5 de 10); retirar con el #896
    mu = -2.5 * Math.log10(P.ps1FlujoModelo(comps, gal.pa, 0, 0));
  }
  if (!isFinite(mu)) return null;
  var ctx = R.ctxFotometrico({ pupilaSalida: D / M, pupilaOjo: 7, sqm: sqm, aumentos: M }, th);
  return Math.log10(Math.pow(10, -0.4 * (mu - sqm)) / ctx.Cmin);
}
var AUMENTOS = [13, 20, 30, 40, 60, 80, 100, 120, 160], CIELOS = [21.0, 21.5, 22.0];

if (process.argv[3]) {
  var LISTON = { 200: 0.25, 300: 0.75 }[D];
  if (!LISTON) { console.error('(c) solo tiene listón para 200 y 300 mm'); process.exit(2); }
  var muestra = nuevas.filter(function (g) { return g[3] > -30; });
  var fraccion = function (masDebil) {
    var vistas = muestra.filter(function (g) {
      return AUMENTOS.some(function (M) { return margen(g, M * D / 80, 21.5, masDebil) > 0; });
    }).length;
    console.log('    ' + (masDebil ? 'caso malo, +' + masDebil + ' mag' : 'galaxias nuevas') + ': ' +
                vistas + ' de ' + muestra.length + ' (' + (100 * vistas / muestra.length).toFixed(1) + ' %)');
    return vistas / muestra.length;
  };
  console.log('(c) visibles con ' + D + ' mm, sqm 21,5 · listón ' + 100 * LISTON + ' %');
  var pasa = fraccion(0) >= LISTON, distingue = fraccion(1.5) < LISTON;
  console.log('    listón: ' + (pasa ? 'cumple' : 'NO cumple') + ' · caso malo: ' + (distingue ? 'suspende, bien' : 'APRUEBA, listón inútil'));
  process.exit(pasa && distingue ? 0 : 1);
}
var mejores = [], sinModelo = [];
nuevas.forEach(function (g) {
  var best = null;
  AUMENTOS.forEach(function (M) { CIELOS.forEach(function (s) {
    var m = margen(g, M, s);
    if (m != null && (!best || m > best.m)) best = { m: m, M: M, sqm: s };
  }); });
  if (!best) { sinModelo.push(g[0] || g[1]); return; }
  var tenue = !(P.ps1ThetaIntArcmin(P.ps1ComponentesSersic(galDe(g)), g[5]) > 0);
  mejores.push({ nombre: g[0] || g[1], magV: g[7], re: g[4], m: best.m, M: best.M, sqm: best.sqm, tenue: tenue });
});
mejores.sort(function (a, b) { return b.m - a.m; });
var sobre = mejores.filter(function (x) { return x.m > 0; });
var tenues = mejores.filter(function (x) { return x.tenue; });
console.log('(a) H2c con 80 mm, mejor caso de ' + AUMENTOS.length + ' aumentos × ' + CIELOS.length + ' cielos');
console.log('    galaxias nuevas: ' + nuevas.length + ' · sin modelo: ' + sinModelo.length +
            (sinModelo.length ? ' (' + sinModelo.slice(0, 5).join(', ') + ')' : ''));
console.log('    sobre el umbral (margen > 0): ' + sobre.length +
            (tenues.length ? ' (' + sobre.filter(function (x) { return x.tenue; }).length + ' por su brillo central)' : ''));
function fila(x) {
  console.log('      ' + x.nombre + '  V ' + x.magV + '  r_e ' + x.re + '″  margen ' +
              (x.m >= 0 ? '+' : '') + x.m.toFixed(2) + ' dex  (' + x.M + 'x, sqm ' + x.sqm + ')');
}
console.log('    las 8 de mayor margen:');
mejores.filter(function (x) { return !x.tenue; }).slice(0, 8).forEach(fila);
if (tenues.length) console.log('    las de isofota de tamaño 0, por su brillo central (#887): ' + tenues.length);
tenues.forEach(fila);

/* Caso malo del #418: las mismas, 3 mag más brillantes. Si no pasan más de la mitad, el
   arnés no ve galaxias de este tamaño y el recuento de arriba no dice nada. */
var brillantes = nuevas.filter(function (g) {
  return AUMENTOS.some(function (M) { return CIELOS.some(function (s) { return margen(g, M, s, -3) > 0; }); });
}).length;
console.log('    caso malo, −3 mag: ' + brillantes + ' de ' + nuevas.length + ' sobre el umbral');

/* ── (b) avisos con el corte viejo y con el nuevo ───────────────────────── */
global.fetch = function (url) {
  var q = {};
  String(url).split('?')[1].split('&').forEach(function (kv) { kv = kv.split('='); q[kv[0]] = kv[1]; });
  var n = Math.min(+q.salida, 64), esc = (+q.lado) / 60 / n;
  function t(k, v) { var r = new Array(72).join(' '); return (k + r).slice(0, 8) + '=' + (r + v).slice(-71); }
  var cab = [t('SIMPLE', 'T'), t('BITPIX', '-32'), t('NAXIS', '2'), t('NAXIS1', String(n)), t('NAXIS2', String(n)),
    t('CRVAL1', q.ra), t('CRVAL2', q.dec), t('CRPIX1', String((n + 1) / 2)), t('CRPIX2', String((n + 1) / 2)),
    t('CDELT1', String(-esc)), t('CDELT2', String(esc)), ('END' + new Array(80).join(' ')).slice(0, 80)].join('');
  var buf = new ArrayBuffer(2880 + n * n * 4), b = new Uint8Array(buf);
  for (var i = 0; i < 2880; i++) b[i] = i < cab.length ? cab.charCodeAt(i) : 32;
  var dv = new DataView(buf);
  for (i = 0; i < n * n; i++) dv.setFloat32(2880 + i * 4, 1e-9, false);
  return Promise.resolve({ ok: true, status: 200, arrayBuffer: function () { return Promise.resolve(buf); } });
};
function aviso(datos, g) {
  cargar(datos);
  var ctx = { canvas: { width: 16, height: 16 },
              createImageData: function (w, h) { return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; },
              putImageData: function () {} };
  return window.BitacoraPS1.ps1CapaGalaxias(new Float32Array(256), ctx,
    { sqm: 21.5, pupilaSalida: 2, pupilaOjo: 7, transmision: 0.9, aumentos: 40 }, null,
    { ra0: g[2], dec0: g[3], arcmin: 20, size: 16, estrellas: [], apertura: D })
    .then(function (r) { return r.aviso; });
}
var cambios = {};
nuevas.reduce(function (p, g) {
  return p.then(function () { return aviso(VIEJO, g); }).then(function (av) {
    return aviso(NUEVO, g).then(function (an) {
      if (av !== an) {
        var k = JSON.stringify([av, an]);
        (cambios[k] = cambios[k] || []).push(g[0] + ' (Dec ' + g[3].toFixed(1) + ')');
      }
    });
  });
}, Promise.resolve()).then(function () {
  console.log('\n(b) avisos al apuntar a cada galaxia nueva, corte viejo → corte nuevo');
  var ks = Object.keys(cambios);
  if (!ks.length) console.log('    ninguno cambia');
  ks.forEach(function (k) {
    var par = JSON.parse(k);
    console.log('    «' + (par[0] || '(sin aviso)') + '» → «' + (par[1] || '(sin aviso)') + '»: ' +
                cambios[k].length + ' galaxias, p. ej. ' + cambios[k].slice(0, 3).join(', '));
  });
});
