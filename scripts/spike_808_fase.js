#!/usr/bin/env node
/* Fase subpíxel de las espigas y del glow (#808): § Enmienda #808 de
   simulador_ocular/docs/adr/0061-la-capa-de-estrellas-se-rasteriza-por-area.md.
   Mide la cruz de antes de #882: con araña, solo vale en el commit 24db396.
   Cada bloque de simulador_ocular/docs/validacion/fase_808.txt es la salida de
   una de estas órdenes:

     node scripts/spike_808_fase.js arana|sin|glow          todas las celdas (6 procesos; araña, unos 4 min)
     node scripts/spike_808_fase.js arana|sin|glow F_E G    una celda (en glow, G es g − mlim)
     node scripts/spike_808_fase.js centrada            δ = 0: la estrella con araña frente al lienzo
     node scripts/spike_808_fase.js corte               un brazo cortado de través en tres fases
     node scripts/spike_808_fase.js modelo              lo descartado: por área y en su sitio
     node scripts/spike_808_fase.js leyes               siete maneras de sumar la espiga, en doce celdas (3 min)
     node scripts/spike_808_fase.js imagen SALIDA.png   la cruz antes y después, en píxeles de pantalla

   Detrás del tipo (arana-main, centrada-mala…):
     -main      la estrella entera por el lienzo, que es lo que hacía main antes de #808
     -prevista  la ley elegida, simulada aquí en vez de la de producción
     -mala      la misma con tres errores que los listones tienen que cazar: la cruz
                blanca en una estrella de color, el brazo sin recortar al borde del
                lienzo y el glow anclado en Math.floor(x) + 1 */
'use strict';
var OCULARES = [55, 40, 32, 25, 17, 12, 9, 6, 4, 2.5];
var tipo = process.argv[2] || '', base = tipo.replace(/-(main|prevista|mala)$/, ''), modo = tipo.slice(base.length + 1);
var GS = { arana: [2, 6, 8, 9.5], sin: [2, 6, 8, 9.5], centrada: [2, 6, 8, 9.5], glow: [0.05, 1, 2], leyes: [2, 6, 8, 9.5] }[base];
if (base === 'leyes' || modo === 'prevista' || modo === 'mala') OCULARES = [55, 12, 4];
var CABECERA = 'f_e\tg\tΣF\tΔΣF %\tΣ pantalla\tΔΣ pantalla %' + ({ arana: '\tsin araña, ΔΣ pantalla %\tespiga, % de Σ\tΔ espiga, % de Σ\tΔ flujo de la espiga %\tforma %', glow: '\tforma %\tcentrado: máx |Δv| frente al lienzo' }[base] || '');
if (base === 'leyes') CABECERA = 'f_e\tg\tΣF sin araña\tΣF\tΔΣF %\tΣ pantalla\tΔΣ pantalla %\tΔ espiga, % de Σ\tforma %\tley';
if (base === 'centrada') CABECERA = 'f_e\tg\tΣF del lienzo\tΣF\tcambia %\tΣ pantalla del lienzo\tΣ pantalla\tcambia %\tcruz: v máx en el lienzo\tmáx |Δv|\tcruz roja: v máx en el lienzo\tmáx |Δv|\tcruz cortada por el borde: v máx en el lienzo\tmáx |Δv|';

function medir(op, d) {
  return require('./harness_auditoria_estrellas.js').medir(Object.assign({ dx: d[0], dy: d[1], conCapa: true }, op, modo === 'main' ? { rasterArea: false } : {}));
}
// Máximo |Δ| con signo, en %. Un NaN (la cruz no está) no se pierde: sale NaN, que es un fallo.
function peor(l) { return 100 * l.reduce(function (a, b) { return isNaN(b) || Math.abs(b) > Math.abs(a) ? b : a; }, 0); }
/* ΣF y Σ de pantalla: máximo |Δ| con signo frente a δ = 0. La espiga es la
   estrella con araña menos la misma sin ella: cuánto cambian su Σ de pantalla (en
   % de la estrella), su flujo y su forma. */
function celda(fe, g) {
  var H = require('./harness_auditoria_estrellas.js'), op = { fe: fe, g: g };
  if (base === 'glow') op.g += H.medir({ g: 5, fe: fe, pantalla: false }).mlim;
  var fases = [[0, 0]].concat(H.DESPLAZAMIENTOS).map(function (d) {
    var m = medir(Object.assign({ arana: base === 'arana' }, op), d), r = { F: m.lineal.sumaF, P: m.pantalla.suma };
    if (base === 'arana') { var sin = medir(op, d); r.sin = sin.pantalla.suma; r.mapa = H.mapaFlujo(m, sin); }
    if (base === 'glow') r.mapa = H.mapaFlujo(m);
    return r;
  });
  var c = fases[0];
  function cambia(f) { return peor(fases.map(f)); }
  var fila = [c.F, cambia(function (r) { return r.F / c.F - 1; }), c.P, cambia(function (r) { return r.P / c.P - 1; })];
  if (base === 'arana') fila.push(
    cambia(function (r) { return r.sin / c.sin - 1; }), 100 * (c.P - c.sin) / c.P,
    cambia(function (r) { return ((r.P - r.sin) - (c.P - c.sin)) / c.P; }),
    cambia(function (r) { return H.sumaMapa(r.mapa) / H.sumaMapa(c.mapa) - 1; }));
  if (base !== 'sin') fila.push(cambia(function (r) { return H.forma(c.mapa, r.mapa); }));
  if (base === 'glow') {
    var v = [{}, { rasterArea: false }].map(function (x) { return medir(Object.assign({ pantalla: false }, op, x), [0, 0]).capa; });
    fila.push(v[0].reduce(function (a, b, i) { return Math.max(a, Math.abs(b - v[1][i])); }, 0));
  }
  return [fe, g].concat(fila.map(function (x) { return x.toFixed(2); })).join('\t');
}

/* Siete leyes para la espiga, elegida la primera. De través, cada brazo va
   anclado al vértice en todas. `real`: a lo largo, en su sitio. `v`: se suma en
   v sobre el disco de su estrella, puesto en su sitio o en el vértice; sin `v`,
   en flujo, como otra fuente. `fija`: ΣF llevada a la de la estrella centrada.
   `media`: media de n×n submuestras. Estrella blanca; copia los perfiles porque
   seis de las siete no existen en producción. */
var LEYES = {
  'en flujo, como otra fuente': {},
  'en flujo, a lo largo en su sitio': { real: true },
  'en v, disco en el vértice': { v: 'vertice' },
  'en v, disco en su sitio': { v: 'real' },
  'en v, disco en su sitio, ΣF fija': { v: 'real', fija: true },
  'en v, a lo largo en su sitio': { v: 'real', real: true },
  'en v, a lo largo en su sitio, media 4×4': { v: 'real', real: true, media: 4 }
};
// Cambia capaEstrellas por la ley dada; con rasterArea: false sigue pintando producción.
function simular(ley) {
  require('./harness_auditoria_estrellas.js');
  var R = global.window.BitacoraGaiaRender, cf = R.config.spikes, pintar = simular.pintar = simular.pintar || R.capaEstrellas;
  function F(v) { return R.flujoDeValor(v, 1, 11.5); }
  function tramo(st, t) { for (var k = 1; k < st.length; k++) if (t <= st[k][0]) return st[k - 1][1] + (t - st[k - 1][0]) / (st[k][0] - st[k - 1][0]) * (st[k][1] - st[k - 1][1]); return 0; }
  function disco(e, x, y) {
    var rho = Math.hypot(x, y);
    return 255 * Math.min(1, e.alfa * tramo(R.perfilSprite(e.blur), rho / e.Rtot) + (e.Ra ? e.aAur * tramo([[0, 0.9], [0.15, 0.4], [0.35, 0.1], [1, 0]], rho / e.Ra) : 0));
  }
  // Valor de cada brazo: (ax, ay) fija lo largo y (tx, ty) lo de través.
  function brazos(e, ax, ay, tx, ty) {
    return [[1, 0], [0, 1], [-1, 0], [0, -1]].map(function (b) {
      var u = (ax * b[0] + ay * b[1]) / e.L, t = (ty * b[0] - tx * b[1]) / (cf.grosor / 2), w = cf.lobulos * Math.PI * u, g0 = Math.min(1, u / 0.12);
      if (!(u > 0 && u < 1 && Math.abs(t) < 1)) return 0;
      return 255 * Math.min(1, cf.intensidad * (cf.magMax - e.g) / cf.rango) * Math.pow(Math.sin(w) / w, 2) * (1 - u) * g0 * g0 * (3 - 2 * g0) * Math.exp(-10 * t * t);
    });
  }
  function suma(l) { return l.reduce(function (a, b) { return a + b; }, 0); }
  R.capaEstrellas = function (est, o, SIZE) {
    var e = R.planEstrellas(est, o, SIZE)[0];
    if (!R.config.rasterArea || !(e.L || e.aGlow != null)) return pintar(est, o, SIZE);
    var out = pintar(e.L ? est : [], Object.assign({}, o, { arana: false }), SIZE), X = Math.round(e.x), Y = Math.round(e.y);
    function sumar(i, j, ch, E) {   // en el píxel (i, j) desde el vértice
      var x = X + i, y = Y + j, q = (y * SIZE + x) * 3 + ch;
      if (ley.mala || (x >= 0 && y >= 0 && x < SIZE && y < SIZE)) out[q] = R.valorDeFlujo(F(out[q]) + E, 1, 11.5);
    }
    if (!e.L) {   // glow: media de 16×16 submuestras
      if (ley.mala) X = Math.floor(e.x) + 1;
      for (var r = Math.ceil(e.r), p = 0; p < 4 * r * r; p++) {
        for (var gi = p % (2 * r) - r, gj = Math.floor(p / (2 * r)) - r, k = 0, G = 0; k < 256; k++) G += F(255 * Math.min(1, e.aGlow) * tramo([[0, 0.9], [0.5, 0.3], [1, 0]], Math.hypot(gi + (k % 16 + 0.5) / 16, gj + (Math.floor(k / 16) + 0.5) / 16) / e.r)) / 256;
        for (var ch = 0; ch < 3; ch++) sumar(gi, gj, ch, G);
      }
      return out;
    }
    var n = Math.ceil(e.L) + 1, sub = ley.media || 1;
    function exceso(i, j, x0, y0, tono) {   // flujo que añade la cruz al píxel, con la estrella en (x0, y0) desde el vértice
      var E = 0;
      for (var k = 0; k < sub * sub; k++) {
        var x = i + (k % sub + 0.5) / sub, y = j + (Math.floor(k / sub) + 0.5) / sub;
        var c = (ley.real ? brazos(e, x - x0, y - y0, i + 0.5, j + 0.5) : brazos(e, x, y, i + 0.5, j + 0.5)).map(function (v) { return v * tono; });
        if (!ley.v) { E += suma(c.map(F)) / (sub * sub); continue; }
        var d = ley.v === 'real' ? disco(e, x - x0, y - y0) : disco(e, x, y);
        E += (F(Math.min(255, d + suma(c))) - F(d)) / (sub * sub);
      }
      return E;
    }
    e.col.forEach(function (c, ch) {
      var px = [], S = 0, T = 0, tono = ley.mala ? 1 : c / 255;
      for (var j = -n; j < n; j++) for (var i = -n; i < n; i++) {
        if (Math.min(Math.abs(i + 0.5), Math.abs(j + 0.5)) > cf.grosor) continue;
        var E = exceso(i, j, e.x - X, e.y - Y, tono);
        if (ley.fija) { S += E; T += exceso(i, j, 0, 0, tono); }
        if (E > 0) px.push([i, j, E]);
      }
      px.forEach(function (p) { sumar(p[0], p[1], ch, p[2] * (ley.fija ? T / S : 1)); });
    });
    return out;
  };
}
// Tres desplazamientos, no nueve: son siete leyes.
function leyes(fe, g) {
  var H = require('./harness_auditoria_estrellas.js');
  var fases = [[0, 0], [0.25, 0.25], [0.5, 0], [0.5, 0.5]];
  function barrer(arana) { return fases.map(function (d) { return H.medir({ g: g, fe: fe, arana: arana, dx: d[0], dy: d[1], conCapa: true }); }); }
  var sin = barrer(false);
  return Object.keys(LEYES).map(function (nombre) {
    simular(LEYES[nombre]);
    var con = barrer(true), F0 = con[0].lineal.sumaF, P0 = con[0].pantalla.suma, mapas = con.map(function (m, i) { return H.mapaFlujo(m, sin[i]); });
    return [fe, g].concat([sin[0].lineal.sumaF, F0, peor(con.map(function (m) { return m.lineal.sumaF / F0 - 1; })), P0,
      peor(con.map(function (m) { return m.pantalla.suma / P0 - 1; })),
      peor(con.map(function (m, i) { return (m.pantalla.suma - sin[i].pantalla.suma - P0 + sin[0].pantalla.suma) / P0; })),
      peor(mapas.map(function (m) { return H.forma(mapas[0], m); }))
    ].map(function (x) { return x.toFixed(2); }), nombre).join('\t');
  }).join('\n');
}

/* La estrella con araña a δ = 0, frente a la que pinta el lienzo. La cruz sola es
   la estrella con araña menos la misma sin ella: en el lienzo se resta en v, que
   es como la suma (salvo donde satura), y por área en flujo. */
function centrada(fe, g) {
  function una(op, lienzo) { return medir(Object.assign({ fe: fe, g: g }, op, lienzo ? { rasterArea: false } : {}), [0, 0]); }
  function cruz(op) {   // v máximo de la cruz en el lienzo y su máximo |Δv|, en los tres canales
    var v4 = [[true, false], [false, false], [true, true], [false, true]].map(function (k) { return una(Object.assign({ arana: k[0], pantalla: false }, op), k[1]); });
    var m = v4[0], m0 = v4[1], l = v4[2], l0 = v4[3], R = global.window.BitacoraGaiaRender, pico = 0, difiere = 0;
    for (var i = 0; i < l.capa.length; i++) {
      if (l.capa[i] > 254) continue;
      var v = l.capa[i] - l0.capa[i], E = R.flujoDeValor(m.capa[i], 1, m.rango) - R.flujoDeValor(m0.capa[i], 1, m.rango);
      pico = Math.max(pico, v); difiere = Math.max(difiere, Math.abs(R.valorDeFlujo(Math.max(0, E), 1, m.rango) - v));
    }
    return [pico, difiere];
  }
  var m = una({ arana: true }), l = una({ arana: true }, true);
  return [fe, g].concat([l.lineal.sumaF, m.lineal.sumaF, 100 * (m.lineal.sumaF / l.lineal.sumaF - 1), l.pantalla.suma, m.pantalla.suma, 100 * (m.pantalla.suma / l.pantalla.suma - 1)]
    .concat(cruz({}), cruz({ bprp: 2 }), cruz({ dx: 340 }))
    .map(function (x) { return x.toFixed(2); })).join('\t');
}

// Valor de capa v (canal verde) de siete filas a 15 px del centro: g 2 a f_e 55.
function corte() {
  [[0, 0], [0.25, 0.25], [0.5, 0.5]].forEach(function (d) {
    var m = medir({ g: 2, fe: 55, arana: true, pantalla: false }, d), fila = [];
    for (var y = 357; y < 364; y++) fila.push(m.capa[(y * 720 + 375) * 3 + 1].toFixed(0));
    console.log('δ ' + d.join('; ') + '\t' + fila.join('\t'));
  });
}

/* Por área y en su sitio, sin vértice. Espiga: corte transversal de pico A (v).
   Glow: la estrella entera, con el redondeo a 8 bits de la pantalla (fondo con
   cualquier parte decimal). Copia los perfiles a propósito: esta ley no existe. */
function modelo() {
  var RANGO = 11.5, N = 40;
  function F(v) { return Math.pow(10, v * RANGO / 637.5) - 1; }
  function V(f) { return 637.5 * Math.log10(1 + f) / RANGO; }
  function fila(A, d, k) {
    for (var i = 0, f = 0; i < 400; i++) { var t = (k + (i + 0.5) / 400 - d) / 1.5; if (Math.abs(t) < 1) f += F(A * Math.exp(-10 * t * t)) / 400; }
    return V(f);
  }
  function espiga(A, d) { return [-3, -2, -1, 0, 1, 2].reduce(function (s, k) { return s + fila(A, d, k); }, 0); }
  function perfil(u) { return u < 0.5 ? 0.9 - 1.2 * u : u < 1 ? 0.6 * (1 - u) : 0; }
  function glow(dm, dx, dy, fondo) {
    var R = 5 * 60 / 68, a = 255 * 0.05 * Math.pow(10, -0.4 * dm), s = 0;
    for (var y = -7; y < 7; y++) for (var x = -7; x < 7; x++) {
      for (var i = 0, f = 0; i < N * N; i++) f += F(a * perfil(Math.hypot(x + (i % N + 0.5) / N - dx, y + (Math.floor(i / N) + 0.5) / N - dy) / R)) / (N * N);
      s += Math.round(fondo + V(f)) - Math.round(fondo);
    }
    return s;
  }
  // ΣF con una muestra en el centro de cada píxel y el glow en el vértice, frente a la integral continua.
  function centro(dm, afov, size) {
    var R = 5 * 60 / afov * size / 720, a = 255 * 0.05 * Math.pow(10, -0.4 * dm), s = 0, c = 0, n = Math.ceil(R);
    for (var y = -n; y < n; y++) for (var x = -n; x < n; x++) s += F(a * perfil(Math.hypot(x + 0.5, y + 0.5) / R));
    for (var i = 0; i < 4000; i++) { var u = (i + 0.5) / 4000; c += F(a * perfil(u)) * 2 * Math.PI * u / 4000 * R * R; }
    return { cambia: (100 * (s / c - 1)).toFixed(2), integral: c };
  }
  // Pico del brazo a lo largo: el máximo de su perfil por la opacidad de su magnitud.
  for (var i = 1, largo = 0; i < 1000; i++) { var u = i / 1000, w = 2 * Math.PI * u, g0 = Math.min(1, u / 0.12); largo = Math.max(largo, Math.pow(Math.sin(w) / w, 2) * (1 - u) * g0 * g0 * (3 - 2 * g0)); }
  console.log('espiga: g\tA, el pico del brazo (v)\tΔΣ pantalla % a δ = 0,25\ta δ = 0,5\tv de sus dos filas centrada, por área\tcon la muestra en el centro del píxel');
  [2, 6, 8, 9.5].forEach(function (g) {
    var A = 255 * largo * Math.min(1, 0.8 * (10 - g) / 5);
    console.log([g, A.toFixed(0)].concat([0.25, 0.5].map(function (d) { return (100 * (espiga(A, d) / espiga(A, 0) - 1)).toFixed(1); }), fila(A, 0, 0).toFixed(1), (A * Math.exp(-10 / 9)).toFixed(1)).join('\t'));
  });
  console.log('glow: g − mlim\tmáx |ΔΣ pantalla| %, según la parte decimal del fondo (de menor a mayor)');
  [0.05, 1, 2].forEach(function (dm) {
    console.log(dm + '\t' + [0, 0.2, 0.4, 0.6, 0.8].map(function (b) {
      var cero = glow(dm, 0, 0, b), peor = 0;
      [0.25, 0.5, 0.75].forEach(function (d) {
        [[d, 0], [d, d]].forEach(function (p) { peor = Math.max(peor, Math.abs(100 * (glow(dm, p[0], p[1], b) / cero - 1))); });
      });
      return peor;
    }).sort(function (a, b) { return a - b; }).map(function (p) { return p.toFixed(1); }).join('\t'));
  });
  console.log('glow: g − mlim\tΣF de su integral continua (AFOV 68°, lienzo de 720 px)');
  [0.05, 1, 2].forEach(function (dm) { console.log(dm + '\t' + centro(dm, 68, 720).integral.toFixed(2)); });
  console.log('glow en el vértice, una muestra por píxel: AFOV\tlienzo\tΔΣF % frente a la integral continua, g − mlim 0,05\t1\t2');
  [110, 100, 82, 68, 50, 40].forEach(function (afov) {
    [720, 1440].forEach(function (size) { console.log([afov, size].concat([0.05, 1, 2].map(function (dm) { return centro(dm, afov, size).cambia; })).join('\t')); });
  });
}

/* Lo que se ve: a la izquierda por el lienzo, como en main; a la derecha, la regla.
   Filas, g 2, 6 y 8. Columnas de cada mitad, δ 0, 0,25 y 0,5 en diagonal. f_e 55,
   con araña; los 160 px centrales, a ×2. */
function imagen(ruta) {
  var H = require('./harness_auditoria_estrellas.js'), R = global.window.BitacoraGaiaRender, S = H.REF.size;
  var N = 160, Z = 2, PASO = N * Z + 6, W = 6 * PASO - 6, A = 3 * PASO - 6, rgb = new Uint8Array(W * A * 3).fill(90);
  [2, 6, 8].forEach(function (g, fila) {
    [0, 0.25, 0.5, 0, 0.25, 0.5].forEach(function (d, col) {
      var m = medir({ fe: 55, g: g, arana: true, pantalla: false, rasterArea: col > 2 }, [d, d]);
      var ctx = require('./lib_lienzo_software.js').crearLienzo(S, S).getContext('2d');
      R.pintarFot(new Float32Array(S * S), ctx, { pupilaSalida: m.d, pupilaOjo: H.REF.P, sqm: H.REF.sqm,
        transmision: H.REF.T, aumentos: m.M, perceptual: true }, m.capa, 0);
      var px = ctx.getImageData(0, 0, S, S).data, borde = (S - N) / 2;
      for (var i = 0; i < N * Z * N * Z * 3; i++) {
        var c = i % 3, x = Math.floor(i / 3) % (N * Z), y = Math.floor(i / (3 * N * Z));
        rgb[((fila * PASO + y) * W + col * PASO + x) * 3 + c] = px[((borde + (y >> 1)) * S + borde + (x >> 1)) * 4 + c];
      }
    });
  });
  require('./lib_png.js').escribir(ruta, rgb, W, A);
}

if (modo === 'prevista' || modo === 'mala') simular({ mala: modo === 'mala' });
if (tipo === 'modelo') modelo();
else if (tipo === 'imagen' && process.argv[3]) imagen(process.argv[3]);
else if (base === 'corte') corte();
else if (!GS) { console.error('uso: node scripts/spike_808_fase.js arana|sin|glow|centrada|corte[-main|-prevista|-mala] [F_E G] | leyes [F_E G] | modelo | imagen SALIDA.png'); process.exitCode = 2; }
else if (process.argv.length > 4) console.log(({ leyes: leyes, centrada: centrada }[base] || celda)(Number(process.argv[3]), Number(process.argv[4])));
else {
  var cola = [], filas = [], hechas = 0;
  GS.forEach(function (g) { OCULARES.forEach(function (fe) { cola.push([fe, g, cola.length]); }); });
  var total = cola.length;
  var siguiente = function () {
    var c = cola.shift();
    if (!c) return;
    require('child_process').execFile(process.execPath, [__filename, tipo, c[0], c[1]], function (error, salida) {
      if (error) { console.error(error.message); process.exitCode = 1; }
      filas[c[2]] = salida.trim();
      if (++hechas === total) console.log(CABECERA + '\n' + filas.join('\n'));
      siguiente();
    });
  };
  for (var n = 0; n < 6; n++) siguiente();
}
