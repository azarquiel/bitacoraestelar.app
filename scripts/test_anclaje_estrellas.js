#!/usr/bin/env node
/* Test del anclaje con estrellas delante (#915, ADR 0073).

   Una estrella que se queda en la foto no puede quitarle luz a la galaxia: la
   magnitud del catálogo es de la galaxia sola. Se pasa la función de PRODUCCIÓN
   (ps1ParcheDeGalaxia, con el proxy de mentira) por la misma galaxia sintética
   con y sin estrella. El juez es la galaxia sin estrella, no el relleno que usa
   el código para medir: contra el relleno saldría 1 por construcción.

   La luz de la estrella es la que le toca por su G frente a la V de la galaxia,
   así que sin el arreglo la galaxia cae a 1/(1+F★/Fgal).

   Sin dependencias:  node scripts/test_anclaje_estrellas.js */
'use strict';

global.window = {};
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/bitacora-ps1.js');
var P = global.window.BitacoraPS1;
var L = require('./lib_parche_produccion.js')(global.window.BitacoraGaiaRender);

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) { console.log('  ok   ' + etiqueta); }
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}
function casi(actual, esperado, tol, etiqueta) {
  ok(Math.abs(actual - esperado) <= tol, etiqueta +
    ' (esperado ' + esperado + ' ±' + tol + ', obtenido ' + actual.toFixed(4) + ')');
}

/* Fila del catálogo: disco exponencial de V 12,9, la de NGC 3230. El nombre
   no está en el manifiesto de texturas, así que el parche va por el proxy. */
var RE = 20, V = 12.9, BA = 0.6, PA = 30;
function fila(ra, clase, bt) { return ['', 'Prueba 915', ra, 0, RE, BA, PA, V, 1, bt == null ? null : bt, null, 0, clase]; }

/* FITS mínimo de 32 bits en coma flotante, lo que contesta ps1-proxy.php. */
function fits(datos, n) {
  var cab = ['SIMPLE  =                    T', 'BITPIX  =                  -32', 'NAXIS   =                    2',
    'NAXIS1  = ' + String(n).padStart(20), 'NAXIS2  = ' + String(n).padStart(20), 'END']
    .map(function (t) { return t.padEnd(80); }).join('').padEnd(2880);
  var buf = new ArrayBuffer(2880 + Math.ceil(datos.length * 4 / 2880) * 2880), dv = new DataView(buf), i;
  for (i = 0; i < 2880; i++) dv.setUint8(i, cab.charCodeAt(i));
  for (i = 0; i < datos.length; i++) dv.setFloat32(2880 + 4 * i, datos[i]);
  return buf;
}

var N = 321, CIELO = 100, GAL_DN = 4e6, raSig = 10;
/* Una escena: la galaxia sola, o con `estrellas` = [{este, norte (″), g}]
   pintadas (Moffat, β 2,5, 1,1″). Cada una en su RA: el parche se cachea por
   posición. `bt`: el catálogo le da un bulbo que la foto no tiene.
   Devuelve el parche de producción y el de la réplica de los harness. */
function escena(estrellas, o) {
  o = o || {};
  var ra = raSig += 1, F = fila(ra, o.clase, o.bt), gal = L.galDeFila(F);
  var esc = gal.ladoArcmin * 60 / N, f = { ancho: N, alto: N, escalaAs: esc };
  f.afin = P.ps1AfinParche(f, gal);
  var perfil = P.ps1PerfilEnParche(P.ps1ComponentesSersic(gal), gal.pa, N, N, f.afin);
  var real = o.bt == null ? perfil : P.ps1PerfilEnParche(P.ps1ComponentesSersic(L.galDeFila(fila(ra))), gal.pa, N, N, f.afin);
  var total = 0, foto = new Float32Array(N * N), i;
  for (i = 0; i < real.length; i++) total += real[i];
  for (i = 0; i < foto.length; i++) foto[i] = CIELO + GAL_DN * real[i] / total;
  var filas = estrellas.map(function (e) { return [ra + e.este / 3600, e.norte / 3600, e.g]; });
  var enPx = P.ps1EstrellasEnPixeles(f, gal, filas), alfa = 1.1 / esc / (2 * Math.sqrt(Math.pow(2, 1 / 2.5) - 1));
  if (!o.sinPintar) enPx.forEach(function (e) {
    var pico = GAL_DN * Math.pow(10, -0.4 * (e.g - V)) * 1.5 / (Math.PI * alfa * alfa);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++)
      foto[y * N + x] += pico * Math.pow(1 + (Math.pow(x - e.x, 2) + Math.pow(y - e.y, 2)) / (alfa * alfa), -2.5);
  });
  global.fetch = function () {
    return Promise.resolve({ ok: true, arrayBuffer: function () { return Promise.resolve(fits(foto, N)); } });
  };
  return P.ps1ParcheDeGalaxia(gal, filas, [F], o.mlim || 15.4).then(function (parche) {
    var replica = L.montar({ ancho: N, alto: N, escalaAs: esc, datos: foto }, gal, filas, [F], o.mlim || 15.4);
    return { parche: parche, replica: replica, enPx: enPx, perfil: perfil };
  });
}

function iguales(a, b) {
  for (var i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return false;
  return a.length === b.length;
}
function suma(a) { var s = 0; for (var i = 0; i < a.length; i++) if (a[i] === a[i]) s += a[i]; return s; }

/* Luz de la galaxia con la estrella delante, dividida entre la que tiene sola:
   se lee en los píxeles que ninguna máscara toca. */
function luz(con, sola) {
  var a = con.parche.datos, b = sola.parche.datos, r = [];
  for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
    var i = y * N + x;
    if (!(b[i] > 0) || con.enPx.some(function (e) { return Math.hypot(x - e.x, y - e.y) <= e.rPx + 1; })) continue;
    r.push(a[i] / b[i]);
  }
  r.sort(function (p, q) { return p - q; });
  return { mediana: r[r.length >> 1], n: r.length };
}
/* Luz de la galaxia que sale de la mezcla (w·s·foto + (1−w)·perfil) entre la del
   catálogo. La estrella no se cuenta: en su sitio va la galaxia sola. */
function luzMezcla(con, sola, k) {
  var t = 0, p = con.parche, b = sola.parche.datos;
  for (var i = 0; i < b.length; i++) if (b[i] === b[i]) t += p.peso[i] * p.escalaMezcla * k * b[i] + (1 - p.peso[i]) * con.perfil[i];
  return t / suma(b);
}

var sola;
escena([]).then(function (s) {
  sola = s;
  console.log('A) una estrella visible delante no le quita luz a la galaxia');
  return [
    ['en el disco, G 13,3', [{ este: 12, norte: 20, g: 13.3 }], 0.02],
    ['en el disco, G 11,2 (4,8 veces la galaxia)', [{ este: 12, norte: 20, g: 11.2 }], 0.05],
    ['con el núcleo bajo su disco, G 11,2', [{ este: 4, norte: 7, g: 11.2 }], 0.05],
    ['G 10 (disco de más de 40″)', [{ este: 20, norte: 34, g: 10 }], 0.05],
    ['tres a la vez', [{ este: 12, norte: 20, g: 13 }, { este: -14, norte: -10, g: 14 }, { este: 10, norte: -20, g: 14.5 }], 0.02]
  ].reduce(function (p, c) {
    return p.then(function () { return escena(c[1]); }).then(function (con) {
      var l = luz(con, sola);
      ok(con.parche.enEscena.length === c[1].length, c[0] + ': la foto se queda con ' + c[1].length + ' y la capa de estrellas no las repite');
      // La cuenta anterior al #915: anclar sin `sinEstrellas`.
      var g = L.galDeFila(fila(con.parche.ra)), antes = { parche: { datos: P.ps1AnclarACatalogo(con.replica.limpio, N, N,
        { magV: V, n: 1, reArcsec: RE, ladoArcmin: g.ladoArcmin, escalaAs: g.ladoArcmin * 60 / N }) }, enPx: con.enPx };
      casi(l.mediana, 1, c[2], '  luz de la galaxia (' + l.n + ' px; antes del #915, ' + luz(antes, sola).mediana.toFixed(4) + ')');
      casi(luzMezcla(con, sola, l.mediana), 1, c[2], '  y en la mezcla con el perfil');
      ok(iguales(con.parche.datos, con.replica.datos) && con.parche.escalaMezcla === con.replica.escalaMezcla,
        '  la réplica de los harness (lib_parche_produccion) da lo mismo');
    });
  }, Promise.resolve());
}).then(function () {
  /* NGC 536: B/T 0,3 en el catálogo, un núcleo flojo en la foto y una estrella
     encima. El relleno no puede poner más luz de la que hay en la foto. */
  return Promise.all([escena([], { bt: 0.5 }), escena([{ este: 5, norte: 8.3, g: 13.8 }], { bt: 0.5 })]).then(function (s) {
    casi(luz(s[1], s[0]).mediana, 1, 0.05, 'núcleo tapado y un bulbo de catálogo que la foto no tiene: luz de la galaxia');
  });
}).then(function () {
  /* La textura publicada trae su cielo (#286) y producción lo usa al rellenar. */
  var real = P.ps1FotoSinEstrellas, visto;
  P.ps1FotoSinEstrellas = function (a, f) { visto = f.cieloVecino; return real.apply(this, arguments); };
  var F = fila(5), g = L.galDeFila(F);
  L.montar({ ancho: 64, alto: 64, escalaAs: g.ladoArcmin * 60 / 64, datos: new Float32Array(4096).fill(100), cieloVecino: 97, sigmaVecino: 1 }, g, [], [F], 15.4);
  P.ps1FotoSinEstrellas = real;
  ok(visto === 97, 'la réplica rellena con el cielo publicado, como producción (' + visto + ')');
}).then(function () {
  console.log('B) sin una estrella que se quede, el parche sale igual que antes');
  /* «Antes» se calcula aquí con las piezas que no cambian: anclar sin
     `sinEstrellas` es la cuenta anterior al #915, sin tocar una línea. */
  return [
    ['sin estrellas', [], {}],
    ['solo la fuente del núcleo (ADR 0070)', [{ este: 1, norte: 1, g: 12 }], {}],
    ['solo una que el equipo no ve', [{ este: 12, norte: 20, g: 16 }], {}],
    ['solo una fuera de la isofota de 25', [{ este: -75, norte: 30, g: 15 }], {}],
    ['una nebulosa', [{ este: 5, norte: 9, g: 13 }], { clase: 'HII' }]
  ].reduce(function (p, c) {
    return p.then(function () { return escena(c[1], c[2]); }).then(function (s) {
      var g = L.galDeFila(fila(s.parche.ra, c[2].clase));
      var antes = P.ps1AnclarACatalogo(s.replica.limpio, N, N,
        { magV: V, n: 1, reArcsec: RE, ladoArcmin: g.ladoArcmin, escalaAs: g.ladoArcmin * 60 / N });
      ok(iguales(s.parche.datos, antes) &&
         s.parche.escalaMezcla === P.ps1EscalaMezcla(antes, s.parche.peso, s.perfil), c[0] + ': ni un píxel distinto');
    });
  }, Promise.resolve());
}).then(function () {
  console.log('C) solo cambia la escala: el dibujo de la foto y sus huecos no se tocan');
  return escena([{ este: 12, norte: 20, g: 11.2 }]).then(function (s) {
    var g = L.galDeFila(fila(s.parche.ra));
    var antes = P.ps1AnclarACatalogo(s.replica.limpio, N, N,
      { magV: V, n: 1, reArcsec: RE, ladoArcmin: g.ladoArcmin, escalaAs: g.ladoArcmin * 60 / N });
    var min = Infinity, max = 0, huecos = true;
    antes.forEach(function (v, i) {
      if ((v !== v) !== (s.parche.datos[i] !== s.parche.datos[i])) huecos = false;
      if (v > 0) { var q = s.parche.datos[i] / v; if (q < min) min = q; if (q > max) max = q; }
    });
    ok(huecos, 'los huecos (NaN) son los mismos');
    ok(max / min - 1 < 1e-5, 'un solo factor para todos los píxeles, la estrella incluida (×' + min.toFixed(3) + ')');
  });
}).then(function () {
  console.log('D) la apertura del objeto (ladoApertura, #560) tampoco cuenta la estrella');
  var n = 101, gal = new Float32Array(n * n), con, i;
  for (i = 0; i < gal.length; i++) gal[i] = 10 + 500 * Math.exp(-Math.hypot(i % n - 50, (i / n | 0) - 50) / 8);
  con = Float32Array.from(gal);
  con[50 * n + 58] += 5e5;                              // dentro de la apertura de 40″
  var o = { magV: 9, n: 1, reArcsec: 10, ladoArcmin: n / 60, escalaAs: 1, cielo: 10, sigma: 1, ladoApertura: 40 / 60 };
  var bien = P.ps1AnclarACatalogo(gal, n, n, o);
  var sin = Float32Array.from(gal);
  var datos = P.ps1AnclarACatalogo(con, n, n, Object.assign({ sinEstrellas: sin }, o));
  casi(datos[0 + 50 * n + 30] / bien[50 * n + 30], 1, 1e-6, 'misma luz que sin estrella');
  ok(iguales(sin, bien), 'y la foto sin estrellas sale anclada con la misma k');
}).then(function () {
  console.log(fallos ? '\n' + fallos + ' FALLOS' : '\ntodo ok');
  process.exit(fallos ? 1 : 0);
}).catch(function (e) { console.error(e); process.exit(1); });
