#!/usr/bin/env node
/* Test de CONTRATO del banco del globular en el cliente (#583, ADR 0041):
   consultar() de resources/js/bitacora-gaia-render.js con un servidor de
   mentira que sirve el manifiesto del banco, los .bin (con Range) y el proxy
   con `excl`. Entra por la interfaz pública (consultar), no por dentro.

   Criterios de #583 que fija:
     AC1  una fila de campo llega con la marca (5º elemento true).
     AC3  la marca no cambia al cambiar de ocular (otro campo, otra mag).
     AC4  dentro del círculo del banco no se pide nada a Gaia; fuera, solo la
          franja (excl en la URL) y sus filas no repiten las del banco.
     AC5  sin manifiesto, sin fichero (404) o fichero ilegible: el camino de
          siempre, y nada falla.
   Además: el banco se pide por Range solo hasta la magnitud de la vista; un
   banco que en el cono pasa del techo se sirve como la segura del proxy
   (TOP 40 000 + fondo con los momentos del resto); y el proxy recibe la
   consulta ya cuantizada (caché del navegador = caché del disco).

   Sin dependencias:  node scripts/test_banco_globular.js */
'use strict';

global.window = {};
var PETICIONES = [];
var MUNDO = null;
global.fetch = function (url, init) { return servidor(url, init || {}); };

require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/lf-globulares-datos.js');
require('../simulador_ocular/resources/js/globulares-datos.js');
require('../resources/js/bitacora-cumulos.js');
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos;
var M13 = C.fichaDeFila(global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === 'NGC 6205'; })[0]);

var fallos = 0;
function ok(cond, etiqueta) {
  if (cond) console.log('  ok   ' + etiqueta);
  else { fallos++; console.error('  FALLA ' + etiqueta); }
}

/* ── Banco BGLO de mentira (formato de scripts/gen_banco_globulares.py) ── */
var CAB = 212;
/* Formato 2 (#623): fila de 13 B, el último byte es la marca 5/6p (f[5]). */
function bancoBin(g, filas, version) {
  var T = version === 2 ? 13 : 12;
  filas = filas.slice().sort(function (a, b) { return a[2] - b[2]; });
  var buf = new ArrayBuffer(CAB + T * filas.length), v = new DataView(buf);
  'BGLO'.split('').forEach(function (ch, i) { v.setUint8(i, ch.charCodeAt(0)); });
  v.setUint16(4, version || 1, true); v.setUint16(6, 1, true);
  v.setFloat64(8, g.ra, true); v.setFloat64(16, g.dec, true);
  v.setFloat32(24, 1.08, true); v.setFloat32(28, 0.4, true);
  v.setUint32(32, filas.length, true);
  v.setUint32(36, filas.filter(function (f) { return f[4]; }).length, true);
  v.setUint16(40, 42, true); v.setUint16(42, 500, true);
  var hist = new Array(42).fill(0);
  filas.forEach(function (f) { hist[Math.floor(Math.floor(f[2] * 1000 + 1e-6) / 500)]++; });
  hist.forEach(function (n, k) { v.setUint32(44 + 4 * k, n, true); });
  filas.forEach(function (f, k) {
    var o = CAB + T * k;
    if (T === 13) v.setUint8(o + 12, f[5] ? 1 : 0);
    v.setFloat32(o, f[0], true); v.setFloat32(o + 4, f[1], true);
    v.setUint16(o + 8, Math.floor(f[2] * 1000 + 1e-6) | (f[4] ? 0x8000 : 0), true);
    v.setInt16(o + 10, f[3] == null ? -32768 : Math.round(f[3] * 1000), true);
  });
  return buf;
}
function distancia(ra1, de1, ra2, de2) {
  var r = Math.PI / 180;
  var s = Math.pow(Math.sin((de2 - de1) * r / 2), 2) +
          Math.cos(de1 * r) * Math.cos(de2 * r) * Math.pow(Math.sin((ra2 - ra1) * r / 2), 2);
  return 2 * Math.asin(Math.sqrt(s)) / r;
}
function respuesta(status, cuerpo, extra) {
  return { ok: status >= 200 && status < 300, status: status,
           json: function () { return Promise.resolve(cuerpo); },
           arrayBuffer: function () { return Promise.resolve(cuerpo); } };
}

/* Un globular en (ra, dec) con el cielo entero hasta 2°: el banco son las de
   ≤ 1,08°, la franja el resto. */
var G = { id: 'NGC 9999', ra: 250.42, dec: 36.46, archivo: 'NGC_9999.bin' };
function estrellas() {
  var out = [], a = 7;
  function rnd() { a = (a * 1103515245 + 12345) % 2147483648; return a / 2147483648; }
  for (var k = 0; k < 1000; k++) {
    // 600 por todo el cielo hasta 2° y 400 en un núcleo de 0,3°.
    var r = (k < 600 ? 2 : 0.3) * Math.sqrt(rnd()), th = 2 * Math.PI * rnd();
    var dec = G.dec + r * Math.sin(th), ra = G.ra + r * Math.cos(th) / Math.cos(G.dec * Math.PI / 180);
    var g = Math.round((6 + 13.9 * rnd()) * 1000) / 1000;
    // 6º: astrometría 5/6p (#623); una de cada tres es 2p.
    out.push([Math.fround(ra), Math.fround(dec), g, Math.round(rnd() * 2000) / 1000, rnd() < 0.2, k % 3 !== 0]);
  }
  return out;
}
var CIELO = estrellas();
// El catálogo Harris de la página: sin un globular cerca no se espera al manifiesto.
global.window.BITACORA_GLOBULARES = [[G.id, '', G.ra, G.dec]];
var MANIFIESTO = { version: 1, formato: 'BGLO', regla: 1, rmax: 1.08, gmax: 20, ruta: 'r1/{archivo}',
                   globulares: [{ id: G.id, ra: G.ra, dec: G.dec, archivo: G.archivo, filas: 0 }] };

function mundo(extra) {
  var m = { manifiesto: MANIFIESTO, banco: CIELO, binStatus: 200, sinRange: false, roto: false };
  for (var k in extra) m[k] = extra[k];
  return m;
}
function servidor(url, init) {
  var M = MUNDO;
  PETICIONES.push({ url: url, range: init.headers && init.headers.Range });
  if (/avance\/manifiesto\.json$/.test(url)) return Promise.resolve(respuesta(404, null));
  if (/banco_globular\/manifiesto\.json$/.test(url)) {
    return Promise.resolve(M.manifiesto ? respuesta(200, M.manifiesto) : respuesta(404, null));
  }
  if (/banco_globular\/r1(v2(_dr4)?)?\//.test(url)) {
    if (M.binStatus !== 200) return Promise.resolve(respuesta(M.binStatus, null));
    var bin = M.roto ? new ArrayBuffer(100) : bancoBin(G, M.banco.filter(function (s) {
      return distancia(G.ra, G.dec, s[0], s[1]) <= 1.08;
    }), M.manifiesto.version);
    var rg = init.headers && init.headers.Range;
    if (!rg || M.sinRange) return Promise.resolve(respuesta(200, bin));
    var m = /bytes=(\d+)-(\d+)/.exec(rg);
    return Promise.resolve(respuesta(206, bin.slice(+m[1], Math.min(+m[2] + 1, bin.byteLength))));
  }
  // El proxy: cono cuantizado, G ≤ mag y, con excl, fuera del círculo.
  var q = {};
  url.split('?')[1].split('&').forEach(function (kv) { var p = kv.split('='); q[p[0]] = decodeURIComponent(p[1]); });
  var cono = R.conoProxy(+q.ra, +q.dec, +q.rad), mag = Math.ceil(+q.mag / 0.5 - 1e-9) * 0.5;
  var ex = (q.excl && !M.proxyViejo) ? q.excl.split(',').map(Number) : null;
  var data = M.banco.filter(function (s) {
    return distancia(cono.ra, cono.dec, s[0], s[1]) <= cono.rad && s[2] <= mag &&
           (!ex || distancia(ex[0], ex[1], s[0], s[1]) > ex[2]);
  }).map(function (s) {
    // Gaia no trae la marca de campo; la de astrometría, solo el proxy nuevo (#623).
    // M.proxyIpd (#898): la 6ª, ipd_gof_harmonic_amplitude, para la fila.
    return M.proxyMarca ? s.slice(0, 4).concat([s[5] ? 95 : 3], M.proxyIpd ? [M.proxyIpd(s)] : []) : s.slice(0, 4);
  });
  return Promise.resolve(respuesta(200, { data: data, fondo: null, release: M.proxyRelease }));
}
function nuevoMundo(extra) {
  MUNDO = mundo(extra); PETICIONES = [];
  for (var k in R.cacheGaia) delete R.cacheGaia[k];
  R.reiniciarBanco();
}
function alProxy() { return PETICIONES.filter(function (p) { return p.url.indexOf('gaia_proxy.php') >= 0; }); }
function alBanco() { return PETICIONES.filter(function (p) { return /banco_globular\/r1(v2(_dr4)?)?\//.test(p.url); }); }
function verdad(ra, dec, rad, mag) {
  var c = R.conoProxy(ra, dec, rad), m = Math.ceil(mag / 0.5 - 1e-9) * 0.5;
  return CIELO.filter(function (s) { return distancia(c.ra, c.dec, s[0], s[1]) <= c.rad && s[2] < m; });
}
function clave(s) { return [s[0], s[1], Math.floor(s[2] * 1000 + 1e-6), s[3] == null ? 'n' : Math.round(s[3] * 1000)].join('|'); }
function mismas(a, b) {
  var x = a.map(clave).sort(), y = b.map(clave).sort();
  return x.length === y.length && x.every(function (k, i) { return k === y[i]; });
}

var casos = [];

/* AC4 + AC1: un campo de 30′ sobre el núcleo cabe en el banco: nada a Gaia. */
casos.push(function () {
  console.log('Campo dentro del banco (AC1, AC4):');
  nuevoMundo();
  return R.consultar(G.ra, G.dec, 30, 16.2).then(function (lista) {
    var rad = R.radioConsulta(30), v = verdad(G.ra, G.dec, rad, 16.2);
    ok(alProxy().length === 0, 'ninguna petición al proxy (' + alProxy().length + ')');
    ok(mismas(lista, v), 'las filas son las del cono hasta la mag cuantizada (' + lista.length + ' de ' + v.length + ')');
    var campo = lista.filter(R.esCampo), esperadas = CIELO.filter(function (s) { return s[4]; }).map(clave);
    ok(campo.length > 0 && campo.every(function (f) { return esperadas.indexOf(clave(f)) >= 0; }),
       'las de campo llegan con la marca (' + campo.length + ')');
    ok(lista.every(function (f) { return f.length === 4 || f[4] === true; }), 'los miembros, sin 5º elemento');
    var rg = alBanco().map(function (p) { return p.range; });
    ok(rg.length === 2 && rg[0] === 'bytes=0-211', 'cabecera por Range (' + rg.join(' ; ') + ')');
    var hasta = +/-(\d+)$/.exec(rg[1] || '-0')[1], n16 = CIELO.filter(function (s) {
      return distancia(G.ra, G.dec, s[0], s[1]) <= 1.08 && s[2] < 16.5; }).length;
    ok(hasta === 211 + 12 * n16, 'y las filas solo hasta G < 16,5 (' + rg[1] + ', ' + n16 + ' filas)');
  });
});

/* AC3: otra vista (90′, más honda) del mismo globular: misma marca. */
casos.push(function () {
  console.log('La marca no cambia con el ocular (AC3):');
  var antes;
  nuevoMundo();
  return R.consultar(G.ra, G.dec, 30, 16.2).then(function (a) {
    antes = a.filter(R.esCampo).map(clave);
    return R.consultar(G.ra + 0.0004, G.dec, 60, 19.3);
  }).then(function (b) {
    var ahora = b.filter(R.esCampo).map(clave);
    ok(antes.length > 0 && antes.every(function (k) { return ahora.indexOf(k) >= 0; }),
       'toda estrella de campo a 30′/16,2 sigue de campo a 60′/19,3 (' + antes.length + ')');
    ok(alProxy().length === 0, 'el 60′ centrado también cabe: sin proxy');
  });
});

/* AC4: un 90′ desplazado se sale del banco: solo la franja va a Gaia. */
casos.push(function () {
  console.log('Campo desplazado: banco dentro, franja fuera (AC4):');
  nuevoMundo();
  var ra = G.ra, dec = G.dec + 0.5, rad = R.radioConsulta(90);
  return R.consultar(ra, dec, 90, 17).then(function (lista) {
    var p = alProxy();
    ok(p.length === 1 && /[?&]excl=250\.42,36\.46,1\.07(&|$)/.test(p[0].url),
       'una petición, con el círculo excluido (centro cuantizado, R_MAX − 0,01°): ' + (p[0] || {}).url);
    ok(p.length === 1 && !/desde=/.test(p[0].url), 'la franja va sin desde: el núcleo no se pide nunca');
    ok(mismas(lista, verdad(ra, dec, rad, 17)), 'banco ∪ franja = el cono entero (' + lista.length + ')');
    var k = lista.map(clave).sort();
    ok(k.every(function (x, i) { return i === 0 || x !== k[i - 1]; }), 'ninguna estrella dos veces');
  });
});

/* Proxy viejo (sin excl) con el manifiesto ya publicado: sin duplicados. */
casos.push(function () {
  console.log('Proxy que ignora excl (orden de despliegue mal):');
  nuevoMundo({ proxyViejo: true });
  var ra = G.ra, dec = G.dec + 0.5;
  return R.consultar(ra, dec, 90, 17).then(function (lista) {
    ok(mismas(lista, verdad(ra, dec, R.radioConsulta(90), 17)), 'el cliente recorta la franja al círculo: ninguna estrella dos veces (' + lista.length + ')');
  });
});

/* Caché alineada: lo que se pide al proxy ya va cuantizado como gaia_cuantizar. */
casos.push(function () {
  console.log('Petición ya cuantizada (caché del navegador = disco):');
  nuevoMundo({ manifiesto: null });
  return R.consultar(10.12345, -20.98765, 30, 16.2).then(function () {
    var u = (alProxy()[0] || {}).url || '';
    ok(/ra=10\.123&dec=-20\.988&rad=0\.36&mag=16\.50/.test(u), 'ra/dec al 0,001°, rad al 0,01° ↑, mag al 0,5 ↑ (' + u + ')');
  });
});

/* Sin manifiesto todavía y lejos de todo globular: sale en este mismo turno. */
casos.push(function () {
  console.log('Lejos de los globulares no se espera al manifiesto:');
  nuevoMundo();
  R.reiniciarBanco();                     // manifiesto sin saber
  var p = R.consultar(10, -20, 30, 16.2);
  ok(alProxy().length === 1, 'el proxy se pide en el mismo turno (' + alProxy().length + ')');
  return p.then(function () {
    nuevoMundo(); R.reiniciarBanco();
    var q = R.consultar(G.ra, G.dec, 30, 16.2);
    ok(alProxy().length === 0, 'junto a un globular sí espera al manifiesto');
    return q.then(function () { ok(alProxy().length === 0 && alBanco().length === 2, 'y sirve del banco'); });
  });
});

/* AC5: sin manifiesto, 404 o fichero roto → el camino de siempre. */
casos.push(function () {
  console.log('Sin banco, el camino de siempre (AC5):');
  var rad = R.radioConsulta(30);
  nuevoMundo({ manifiesto: null });
  return R.consultar(G.ra, G.dec, 30, 16.2).then(function (lista) {
    ok(alProxy().length === 1 && !/excl=/.test(alProxy()[0].url) && alBanco().length === 0, 'sin manifiesto: cono entero al proxy');
    ok(mismas(lista, verdad(G.ra, G.dec, rad, 16.2)) && lista.every(function (f) { return f.length === 4; }), 'mismas filas, sin marca');
    nuevoMundo({ binStatus: 404 });
    return R.consultar(G.ra, G.dec, 30, 16.2);
  }).then(function (lista) {
    ok(alProxy().length === 1 && !/excl=/.test(alProxy()[0].url), 'fichero 404: cono entero al proxy');
    ok(mismas(lista, verdad(G.ra, G.dec, rad, 16.2)), 'y la vista completa (' + lista.length + ')');
    nuevoMundo({ roto: true });
    return R.consultar(G.ra, G.dec, 30, 16.2);
  }).then(function (lista) {
    ok(alProxy().length === 1 && mismas(lista, verdad(G.ra, G.dec, rad, 16.2)), 'fichero ilegible: igual');
    nuevoMundo({ manifiesto: { version: 99 } });
    return R.consultar(G.ra, G.dec, 30, 16.2);
  }).then(function () {
    ok(alProxy().length === 1 && alBanco().length === 0, 'manifiesto de otra versión: se ignora');
    nuevoMundo({ manifiesto: Object.assign({}, MANIFIESTO, { regla: 2 }) });
    return R.consultar(G.ra, G.dec, 30, 16.2);
  }).then(function (lista) {
    ok(alProxy().length === 1 && lista.every(function (f) { return f.length === 4; }),
       'fichero de otra regla que la del manifiesto: no se usa su marca, camino de siempre');
    nuevoMundo({ sinRange: true });
    return R.consultar(G.ra, G.dec, 30, 16.2);
  }).then(function (lista) {
    ok(lista.corte === 16.5, 'corte del catálogo = magQ, 16,2 cuantizada a 16,5 (' + lista.corte + ')');
    ok(alProxy().length === 0 && mismas(lista, verdad(G.ra, G.dec, rad, 16.2)), 'servidor sin Range (200 entero): sirve igual');
  });
});

/* #623 AC3: el banco del formato 2 trae la marca 5/6p en f[5]; el del 1 no la
   trae (se desconoce): sus filas siguen siendo de 4 o de 5 elementos. */
casos.push(function () {
  console.log('Marca de astrometría 5/6p en el banco (#623):');
  var astro = {}, IPD = [0.35, 0.1, null, 0.04];
  CIELO.forEach(function (s) { astro[clave(s)] = s[5]; });
  nuevoMundo({ manifiesto: Object.assign({}, MANIFIESTO, { version: 2, ruta: 'r1v2/{archivo}' }) });
  return R.consultar(G.ra, G.dec, 30, 16.2).then(function (lista) {
    var rad = R.radioConsulta(30);
    ok(alProxy().length === 0 && mismas(lista, verdad(G.ra, G.dec, rad, 16.2)), 'formato 2: las mismas filas, sin proxy');
    ok(lista.length > 0 && lista.every(function (f) { return f[5] === astro[clave(f)]; }),
       'cada fila lleva su marca 5/6p (' + lista.filter(function (f) { return f[5]; }).length + ' 5/6p de ' + lista.length + ')');
    ok(lista.some(function (f) { return f[5] === false; }), 'y las 2p llegan como 2p, no como desconocidas');
    ok(lista.filter(R.esCampo).length > 0 && lista.every(function (f) { return R.esCampo(f) === (CIELO.some(function (s) { return s[4] && clave(s) === clave(f); })); }),
       'la marca de campo no cambia');
    var rg = alBanco().map(function (p) { return p.range; }), hasta = +/-(\d+)$/.exec(rg[1] || '-0')[1];
    var n16 = CIELO.filter(function (s) { return distancia(G.ra, G.dec, s[0], s[1]) <= 1.08 && s[2] < 16.5; }).length;
    ok(hasta === 211 + 13 * n16, 'Range con filas de 13 B (' + rg[1] + ')');
    nuevoMundo();
    return R.consultar(G.ra, G.dec, 30, 16.2);
  }).then(function (lista) {
    ok(lista.every(function (f) { return f[5] === undefined; }), 'formato 1: sin marca (se desconoce), nunca «no cumple»');
    nuevoMundo({ manifiesto: null, proxyMarca: true });
    return R.consultar(G.ra, G.dec, 30, 16.2);
  }).then(function (lista) {
    ok(alProxy().length === 1 && lista.length > 0 && lista.every(function (f) { return f[5] === astro[clave(f)] && !R.esCampo(f); }),
       'proxy con la 5ª columna: astrometric_params_solved > 3 → marca 5/6p, sin tocar la de campo');
    ok(lista.every(function (f) { return !f[6]; }), 'proxy de 5 columnas (GAVO, CDS o caché vieja): ninguna es nudo');
    // #898: la asimetría según el último dígito de G; null es «Gaia no la midió».
    nuevoMundo({ manifiesto: null, proxyMarca: true, proxyIpd: function (s) { return IPD[Math.round(s[2] * 1000) % 4]; } });
    return R.consultar(G.ra, G.dec, 30, 16.2);
  }).then(function (lista) {
    ok(lista.some(function (f) { return f[6]; }) && lista.every(function (f) {
      return f[6] === (!f[5] && IPD[Math.round(f[2] * 1000) % 4] > 0.1);
    }), 'proxy con la 6ª columna: nudo es solo posición (2p) y asimetría > 0,1; 0,1 justo o null, no');
    ok(lista.every(function (f) { return f[5] === astro[clave(f)] && !R.esCampo(f); }), 'y no toca las otras dos marcas');
    nuevoMundo({ manifiesto: null });
    return R.consultar(G.ra, G.dec, 30, 16.2);
  }).then(function (lista) {
    ok(lista.every(function (f) { return f.length === 4; }), 'proxy de caché vieja (4 columnas): sin marca');
  });
});

/* #843: cada fila lleva la release de su origen. La del banco la dice el
   manifiesto (sin ella, DR3); la de la franja, la respuesta del proxy. Con ella
   magVGaia elige la G − V, y pintarCumulo la completitud de las sintéticas
   (test_completitud_release.js). La LISTA lleva la del banco, aunque la franja sea
   de otra o la vista salga vacía: decide si el cúmulo se inventa estrellas (#842). */
casos.push(function () {
  console.log('Release del banco (#843):');
  var DR4 = Object.assign({}, MANIFIESTO, { version: 2, release: 'dr4', ruta: 'r1v2_dr4/{archivo}' });
  var conColor = function (f) { return f[3] != null; };
  var vDr3 = function (f) { return R.magVGaia(f) === f[2] - R.gMenosV(f[3]); };
  // Releases de las filas de dentro y de fuera del círculo del banco, en una vista que se sale de él.
  function reparto(man, proxy) {
    var visto = { dentro: {}, fuera: {} }, provisional = null;
    nuevoMundo({ manifiesto: man, proxyRelease: proxy });
    return R.consultar(G.ra, G.dec + 0.5, 90, 17, { alAvance: function (l) {
      provisional = l.map(function (f) { return f.release || 'dr3'; }).concat(l.release || 'dr3');
    } })
      .then(function (lista) {
        lista.forEach(function (f) { visto[distancia(G.ra, G.dec, f[0], f[1]) <= 1.07 ? 'dentro' : 'fuera'][f.release || 'dr3'] = 1; });
        return { dentro: Object.keys(visto.dentro).join(), fuera: Object.keys(visto.fuera).join(), provisional: provisional, lista: lista.release || 'dr3' };
      });
  }
  nuevoMundo({ manifiesto: DR4 });
  return R.consultar(G.ra, G.dec, 30, 16.2).then(function (lista) {
    ok(alProxy().length === 0 && lista.length > 0 && lista.every(function (f) { return f.release === 'dr4'; }),
       "manifiesto con release 'dr4': todas las filas del banco son DR4 (" + lista.length + ')');
    ok(lista.filter(conColor).some(function (f) { return !vDr3(f); }), 'y su V sale con la G − V de DR4');
    ok(mismas(lista, verdad(G.ra, G.dec, R.radioConsulta(30), 16.2)), 'las filas son las mismas');
    ok(lista.release === 'dr4', 'y la lista también');
    nuevoMundo({ manifiesto: DR4 });
    return R.consultar(G.ra, G.dec, 30, 5);
  }).then(function (lista) {
    ok(lista.length === 0 && lista.release === 'dr4', 'una vista del banco sin filas también es de DR4');
    nuevoMundo({ manifiesto: Object.assign({}, DR4, { release: undefined }) });
    return R.consultar(G.ra, G.dec, 30, 16.2);
  }).then(function (lista) {
    ok(lista.length > 0 && lista.release === undefined && lista.every(function (f) { return f.release === undefined; }), 'manifiesto sin release: DR3, sin marca');
    ok(lista.filter(conColor).every(vDr3), 'y su V sale con la G − V de DR3');
    return reparto(DR4, 'dr3');
  }).then(function (r) {
    ok(r.dentro === 'dr4' && r.fuera === 'dr3', 'banco DR4 y franja del respaldo DR3: cada fila conserva la suya (' + r.dentro + ' / ' + r.fuera + ')');
    ok(r.lista === 'dr4', 'y la lista lleva la del banco');
    ok(r.provisional && r.provisional.length > 1 && r.provisional.every(function (x) { return x === 'dr4'; }), 'la vista provisional ya sale marcada, filas y lista');
    return reparto(DR4, 'dr4');
  }).then(function (r) {
    ok(r.dentro === 'dr4' && r.fuera === 'dr4' && r.lista === 'dr4', 'banco y franja DR4: todo DR4 (' + r.dentro + ' / ' + r.fuera + ')');
    return reparto(MANIFIESTO, 'dr4');
  }).then(function (r) {
    ok(r.dentro === 'dr3' && r.fuera === 'dr4' && r.lista === 'dr3', 'banco viejo y franja DR4: el banco sigue siendo DR3, y la lista (' + r.dentro + ' / ' + r.fuera + ')');
  });
});

/* #842 (ADR 0066): al pintar el cúmulo, la fila de DR4 sin BP−RP sale con la mediana de las
   que sí lo traen a ≤ 132″ de su centro y ±0,25 mag de su G; si no hay, con el de la más
   cercana. La lista de consultar() no se toca: la pintan vistas con otro cúmulo o sin él. */
casos.push(function () {
  console.log('Color estimado de las filas de DR4 sin BP−RP (#842):');
  var DR4 = Object.assign({}, MANIFIESTO, { version: 2, release: 'dr4', ruta: 'r1v2_dr4/{archivo}' });
  // Dos globulares en un banco, como NGC 6522 y 6528: el del manifiesto y, a 0,27°, otro más rojo.
  var aqui = Object.assign({}, M13, { ra: G.ra, dec: G.dec }), alLado = Object.assign({}, aqui, { dec: G.dec + 0.27 });
  C.poblacionCacheada(aqui, 0).aCrowd = function () { return 2; };      // ninguna se funde
  function pinta(lista, cumulo) {                                       // mlim −99: salen todas
    return R.pintarCumulo(new Float32Array(16 * 16), cumulo, {
      ra0: G.ra, dec0: G.dec, arcmin: 30, size: 16, apertura: 200, estrellas: lista, realization: 0, mlim: -99,
      cielo: { pupilaSalida: 2, pupilaOjo: 7, sqm: 21.5, transmision: 0.9, aumentos: 100, perceptual: true }
    }).estrellas;
  }
  // CIELO más 400 a ≤ 130″ de cada uno. Sin color, una de cada tres y todas las de G 13-14,5 (ventana vacía).
  function nucleo(c, rojo) {
    return CIELO.slice(0, 400).map(function (f, k) {
      var r = 130 / 3600 * Math.sqrt(k / 400), g = Math.round((11 + 8.9 * ((k * 0.618034) % 1)) * 1000) / 1000;
      return [Math.fround(c.ra + r * Math.cos(k) / Math.cos(c.dec * Math.PI / 180)), Math.fround(c.dec + r * Math.sin(k)), g, f[3] + rojo, false, true];
    });
  }
  var banco = CIELO.concat(nucleo(aqui, 0), nucleo(alLado, 1)).map(function (f, k) {
    return k % 3 && !(f[2] > 13 && f[2] < 14.5) ? f : [f[0], f[1], f[2], null, f[4], f[5]];
  });
  function lugar(f) { return [f[0], f[1], Math.round(f[2] * 1000)].join('|'); }
  var deBanco = {}, vacias = 0;
  banco.forEach(function (f) { deBanco[lugar(f)] = f; });
  function sinColor(lista) { return lista.filter(function (f) { return deBanco[lugar(f)][3] == null; }); }
  function bancoHasta(mag) { return banco.filter(function (s) { return s[2] < mag; }); }
  function esperado(f, cumulo, ref) {
    if (f[3] != null) return f[3];
    var g = function (s) { return Math.round(Math.abs(s[2] - f[2]) * 1000); };
    var con = ref.filter(function (s) { return s[3] != null && distancia(cumulo.ra, cumulo.dec, s[0], s[1]) <= 132 / 3600; });
    var c = con.filter(function (s) { return g(s) <= 250; }).map(function (s) { return s[3]; }).sort(function (a, b) { return a - b; });
    if (c.length) return (c[(c.length - 1) >> 1] + c[c.length >> 1]) / 2;
    vacias++;
    return con.sort(function (a, b) { return g(a) - g(b) || a[2] - b[2]; })[0][3];
  }
  // Filas pintadas con otro color que el de fuerza bruta, o que han perdido su release.
  function mal(pintadas, cumulo, ref) {
    return pintadas.filter(function (f) {
      return f.release !== 'dr4' || !(Math.abs(f[3] - esperado(deBanco[lugar(f)], cumulo, ref)) <= 1e-9);
    }).length;
  }
  nuevoMundo({ manifiesto: DR4, banco: banco });
  return R.consultar(G.ra, G.dec, 30, 16.5).then(function (lista) {
    var sin = sinColor(lista), p = pinta(lista, aqui);
    ok(sin.length > 100 && sin.some(function (f) { return f[2] > 16.3; }) && p.length === lista.length && mal(p, aqui, bancoHasta(17)) === 0 && vacias > 0,
       'mediana y vecina más cercana, como a fuerza bruta (' + sin.length + ' sin color, ' + vacias + ' con la ventana vacía)');
    ok(mal(pinta(lista, alLado), alLado, bancoHasta(17)) === 0, 'la referencia es la del cúmulo dibujado, aunque el banco sea del vecino');
    ok(sin.every(function (f) { return f[3] === null; }), 'la lista compartida no se toca: una vista sin cúmulo la pinta como antes');
    return R.consultar(G.ra, G.dec, 30, 19.9);
  }).then(function (lista) {
    ok(mal(pinta(lista, aqui), aqui, bancoHasta(20.5)) === 0, 'también hasta G 20 (' + sinColor(lista).length + ' sin color)');
    for (var k in R.cacheGaia) delete R.cacheGaia[k];      // la vista de antes, con el banco ya bajado entero
    return R.consultar(G.ra, G.dec, 30, 14);
  }).then(function (lista) {
    ok(sinColor(lista).length > 0 && mal(pinta(lista, aqui), aqui, bancoHasta(14.5)) === 0, 'el color no depende de lo que se haya navegado antes');
    nuevoMundo({ manifiesto: DR4, banco: banco, proxyRelease: 'dr3' });
    return R.consultar(G.ra, G.dec + 0.5, 90, 16.5);
  }).then(function (lista) {
    var p = pinta(lista, aqui), franja = sinColor(p).filter(function (f) { return f.release !== 'dr4'; });
    ok(mal(p.filter(function (f) { return f.release === 'dr4'; }), aqui, bancoHasta(17)) === 0, 'con franja, la referencia sigue siendo el banco');
    ok(franja.length > 0 && franja.every(function (f) { return f[3] === null; }), 'y las filas de una franja de DR3 siguen sin color (' + franja.length + ')');
    nuevoMundo({ manifiesto: DR4, banco: banco, binStatus: 404, proxyRelease: 'dr4' });
    return R.consultar(G.ra, G.dec, 30, 16.5);
  }).then(function (lista) {
    ok(alProxy().length === 1 && sinColor(lista).length > 100 && mal(pinta(lista, aqui), aqui, lista) === 0,
       'banco caído y proxy de DR4: la referencia son las filas recibidas (' + sinColor(lista).length + ' sin color)');
  });
});

/* Banco que en el cono pasa del techo: como la segura del proxy. */
casos.push(function () {
  // Espejo de gaia_proxy.php: si se separan, el banco y el proxy cortan distinto (#691).
  var php = require('fs').readFileSync(require('path').join(__dirname, '../simulador_ocular/gaia_proxy.php'), 'utf8');
  var cte = function (n) { return +php.match(new RegExp('const ' + n + '\\s*=\\s*(\\d+)'))[1]; };
  ok(R.config.techoBanco === cte('GAIA_TECHO_FILAS'), 'techoBanco = GAIA_TECHO_FILAS (' + R.config.techoBanco + ')');
  ok(R.config.topBanco === cte('GAIA_MAX_ROWS'), 'topBanco = GAIA_MAX_ROWS (' + R.config.topBanco + ')');
  console.log('Banco por encima del techo (como la segura):');
  nuevoMundo();
  var techo = R.config.techoBanco, R0 = R.config;
  R0.techoBanco = 100; R0.topBanco = 40;
  return R.consultar(G.ra, G.dec, 30, 19.9).then(function (lista) {
    R0.techoBanco = techo; R0.topBanco = 40000;
    var todas = verdad(G.ra, G.dec, R.radioConsulta(30), 19.9).sort(function (a, b) { return a[2] - b[2]; });
    ok(todas.length > 100, 'el fixture pasa del techo (' + todas.length + ')');
    ok(lista.length === 40, 'se sirven las 40 más brillantes (' + lista.length + ')');
    // #594 AC5: el corte del catálogo es magQ (lo pedido), no fondo.corte.
    ok(lista.corte === 20 && lista.fondo && lista.fondo.corte < lista.corte,
       'corte del catálogo = magQ (' + lista.corte + '), no fondo.corte (' + (lista.fondo && lista.fondo.corte) + ')');
    var fo = lista.fondo || {}, resto = todas.slice(40);
    var flujo = resto.reduce(function (s, f) { return s + Math.pow(10, -0.4 * f[2]); }, 0);
    ok(fo.n === resto.length && Math.abs(fo.flujo / flujo - 1) < 1e-3, 'fondo con los momentos del resto (n ' + fo.n + ' de ' + resto.length + ')');
    ok(Math.abs(fo.rad - R.conoProxy(G.ra, G.dec, R.radioConsulta(30)).rad) < 1e-9, 'sobre el área del cono');
    ok(fo.espacial && fo.espacial.N === 8 && fo.espacial.celdas.reduce(function (s, c) { return s + c[2]; }, 0) === resto.length,
       'y el velo espacial por celdas suma lo mismo');
  });
});

(function siguiente(i) {
  if (i >= casos.length) {
    console.log(fallos === 0 ? '\n✓ Todo correcto.' : '\n✗ ' + fallos + ' fallo(s).');
    process.exit(fallos === 0 ? 0 : 1);
  }
  Promise.resolve().then(casos[i]).catch(function (e) { fallos++; console.error('  FALLA excepción: ' + (e && e.stack || e)); })
    .then(function () { siguiente(i + 1); });
})(0);
