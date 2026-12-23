#!/usr/bin/env node
/*
 * Cifras que pidió la revisión del ADR 0066 (#842). Ninguna vota: la regla está en spike_842_todas_las_filas.js.
 * De NGC 6388, NGC 6441 y M54 solo usa HST, DR3 y el modelo; su DR4 no se abre.
 *
 *   node scripts/spike_842_revision.js --bordes   luz junto a G 12 y G 18, y t de los 12 vistos con otras ventanas de G
 *   node scripts/spike_842_revision.js --mezcla   t en 0-30″ si cada fila recogiera la luz de sus vecinas, solo con HST
 *   node scripts/spike_842_revision.js --sesgos   huecos sin rellenar, muy rojas, escala de G, t por tramo y luz inventada
 *
 * Salidas: simulador_ocular/docs/validacion/dr4_842/{bordes,mezcla,sesgos}.txt
 */
'use strict';
var assert = require('assert');
var F = require('./flujo_hst.js');
var S = require('./spike_680_dr4.js');
var P = require('./spike_842_todas_las_filas.js');

var TODOS = P.VISTOS.concat(P.RESERVADOS), NUCLEO = P.ANILLOS[0];

function luz(l) { return P.suma(l, function (p) { return P.L(p.g); }); }
function tramo(l, a, g0, g1) { return l.filter(function (p) { return p.r > a[0] && p.r <= a[1] && p.g >= g0 && p.g <= g1; }); }
function pc(x) { return (100 * x).toFixed(1); }
function fila(x) { console.log(x.join('\t')); }
function anillo(a) { return a.join('-') + '″'; }
function hubble(id) { var c = P.campo(id); return P.hst(c, P.gaia(c, 'dr3')); }
function visto(id) {
  var c = P.campo(id), D = P.leer(c);
  D.c = c;
  D.filas = P.sinRepetidas(D.d4, P.SEP).filter(function (p) { return p.dentro; });
  return D;
}

function bordes() {
  var D = {}, V = [[12, 18], [-9, 18], [12, 18.5], [-9, 18.5]], todas = V.map(function () { return []; });
  function t(d, a, g) { return luz(tramo(d.filas, a, g[0], g[1])) / luz(tramo(d.h, a, g[0], g[1])); }

  console.log('Luz de HST junto a los bordes de G, % de la de G 12-18');
  fila(['cúmulo', 'anillo', 'G < 12', '17.5-18', '18-18.5']);
  TODOS.forEach(function (id) {
    var h = P.VISTOS.indexOf(id) < 0 ? hubble(id).h : (D[id] = visto(id)).h;
    P.ANILLOS.forEach(function (a) {
      var ref = luz(tramo(h, a, 12, 18));
      fila([id, anillo(a)].concat([[-9, 12], [17.5, 18], [18, 18.5]].map(function (g) { return pc(luz(tramo(h, a, g[0], g[1])) / ref); })));
    });
  });

  console.log('\nt de los 12 vistos con otras ventanas de G. Exploradas: no votan');
  fila(['cúmulo', 'anillo', '12-18', 'hasta 18', '12-18.5', 'hasta 18.5']);
  P.VISTOS.forEach(function (id) {
    P.ANILLOS.forEach(function (a) {
      fila([id, anillo(a)].concat(V.map(function (g, j) { var x = t(D[id], a, g); todas[j].push(x); return x.toFixed(3); })));
    });
  });
  fila(['en la banda', 'de 36'].concat(todas.map(function (l) { return l.filter(function (x) { return x >= P.BANDA[0] && x <= P.BANDA[1]; }).length; })));

  console.log('\nLuz que cruza cada borde en 0-30″, % de la de referencia (filas). Pareja: la HST más brillante a ≤ 0.2″');
  fila(['cúmulo', 'entra por 12', 'sale por 12', 'entra por 18', 'sale por 18']);
  P.VISTOS.forEach(function (id) {
    var d = D[id], i2 = F.indice(d.h, 0.2), ref = luz(tramo(d.h, NUCLEO, 12, 18)), x = [[], [], [], []];
    function en(p) { return p.g >= 12 && p.g <= 18; }
    tramo(d.filas, NUCLEO, -9, 99).forEach(function (p) {
      var v = F.vecinas(p, i2, 0.2);
      if (!v.length) return;
      var s = v.reduce(function (a, b) { return a.g <= b.g ? a : b; });
      if (en(p) && !en(s)) x[s.g < 12 ? 0 : 2].push(p);
      else if (!en(p) && en(s)) x[p.g < 12 ? 1 : 3].push(s);
    });
    fila([id].concat(x.map(function (l) { return pc(luz(l) / ref) + ' (' + l.length + ')'; })));
  });

  var T = D.ngc0104, b4 = tramo(T.filas, NUCLEO, -9, 12), bh = tramo(T.h, NUCLEO, -9, 12);
  console.log('\n47 Tuc, 0-30″');
  console.log('t con el borde brillante en ' + [11.6, 11.8, 12, 12.2, 12.4].map(function (g) { return g + ': ' + t(T, NUCLEO, [g, 18]).toFixed(3); }).join(', '));
  console.log('G < 12: ' + b4.length + ' filas DR4, ' + bh.length + ' estrellas HST, luz DR4/HST ' + (luz(b4) / luz(bh)).toFixed(2));
  [[12, 18], [-9, 18]].forEach(function (g) {
    var h = tramo(T.h, NUCLEO, g[0], g[1]), f = tramo(T.d4.filter(function (p) { return p.dentro && p.filtro; }), NUCLEO, g[0], g[1]);
    console.log('G ' + (g[0] < 0 ? 'hasta 18' : '12-18') + ': propuesta ' + t(T, NUCLEO, g).toFixed(3) + ', hoy (filtro + inventadas) ' + (luz(f) / luz(h) + P.inventada(T.c, h)).toFixed(3));
  });
}

// Cada fila recoge la luz de sus vecinas más débiles. 'absorbe': se la queda y la vecina pierde esa parte; con 'gauss' se pierde
// el resto de la vecina que ya dio más de la mitad. Cada estrella de HST tiene su fila: no simula las que faltan en DR4.
// 'suma': la vecina sigue siendo una fila entera, su luz cuenta dos veces y después actúa la regla de las repetidas.
function simula(h, R, modo, peso) {
  var tope = peso === 'gauss' ? 3 * R : R, idx = F.indice(h, tope), queda = new Map(), filas = [];
  h.forEach(function (p) { queda.set(p, 1); });
  h.slice().sort(function (p, q) { return p.g - q.g; }).forEach(function (p) {
    var q0 = queda.get(p), l = q0 * P.L(p.g);
    if (q0 <= 0.5) return;
    if (modo === 'absorbe') queda.set(p, 0);
    F.vecinas(p, idx, tope).forEach(function (s) {
      if (s === p || s.g < p.g) return;
      var d = Math.hypot(s.x - p.x, s.y - p.y), x = Math.min(queda.get(s), peso === 'gauss' ? Math.exp(-d * d / (2 * R * R)) : 1);
      l += x * P.L(s.g);
      if (modo === 'absorbe') queda.set(s, queda.get(s) - x);
    });
    filas.push({ x: p.x, y: p.y, r: p.r, g: -2.5 * Math.log10(l) });
  });
  return modo === 'suma' ? P.sinRepetidas(filas, P.SEP) : filas;
}

function mezcla() {
  var med = P.VISTOS.map(function (id) { return P.medir(P.campo(id), P.SEP, [NUCLEO])[0]; });
  var H = TODOS.map(function (id) { return hubble(id).h.filter(function (s) { return s.r <= 33 && s.g < 22; }); });
  var recta = med.map(function (m) { return 1.049 + 0.086 * Math.log10(m.dens); }), fin = P.RESERVADOS.map(function () { return []; }), mejores = [];
  function t(filas, h, g) { return luz(tramo(filas, NUCLEO, 12, g || 18)) / luz(tramo(h, NUCLEO, 12, g || 18)); }
  // desde = 1 deja fuera a 47 Tuc, el primero de la lista.
  function error(v, desde) { var s = 0; for (var k = desde; k < med.length; k++) s += Math.pow(v[k] - med[k].t, 2); return Math.sqrt(s / (med.length - desde)); }
  assert(Math.abs(t(simula(H[1], 1e-4, 'absorbe', 'caja'), H[1]) - 1) < 1e-3, 'sin vecinas la luz no cambia');

  console.log('t en 0-30″ si cada fila recoge la luz de sus vecinas más débiles a ≤ R. Solo HST; el error es frente a la t medida de los 12 vistos');
  console.log('Error de la recta de densidad (previo.txt) en esos doce anillos: ' + error(recta, 0).toFixed(3) + '; sin 47 Tuc, ' + error(recta, 1).toFixed(3));
  fila(['modo', 'peso', 'R ″', 'error, los 12', 'error, sin 47 Tuc', '47 Tuc'].concat(P.RESERVADOS));
  [['absorbe', 'caja'], ['absorbe', 'gauss'], ['suma', 'caja'], ['suma', 'gauss']].forEach(function (q) {
    var x = (q[1] === 'caja' ? [0.15, 0.2, 0.25, 0.3, 0.35, 0.4] : [0.1, 0.125, 0.15, 0.175, 0.2, 0.225, 0.25]).map(function (r) {
      var f = H.map(function (h) { return simula(h, r, q[0], q[1]); }), v = f.map(function (l, k) { return t(l, H[k]); });
      return { q: q, r: r, v: v, v185: f.map(function (l, k) { return t(l, H[k], 18.5); }), e: [error(v, 0), error(v, 1)] };
    });
    x.forEach(function (s) { fila(q.concat([s.r, s.e[0].toFixed(3), s.e[1].toFixed(3)], [s.v[0]].concat(s.v.slice(12)).map(function (y) { return y.toFixed(3); }))); });
    [0, 1].forEach(function (j) {
      var m = x.reduce(function (a, b) { return b.e[j] < a.e[j] ? b : a; });
      if (mejores.indexOf(m) < 0) mejores.push(m);
      m.v.slice(12).forEach(function (y, k) { fin[k].push(y); });
    });
  });
  console.log('Con el mejor R de cada variante, con y sin 47 Tuc:');
  P.RESERVADOS.forEach(function (id, k) { console.log('  ' + id + ' ' + Math.min.apply(null, fin[k]).toFixed(2) + '-' + Math.max.apply(null, fin[k]).toFixed(2)); });

  console.log('\nRiesgo: a esa t se le suma el error (medida − simulada) de cada uno de los 12, y se cuenta cuántos de los 12 la dejan en la banda');
  fila(['modo', 'peso', 'R ″'].concat(P.RESERVADOS, 'pasan los tres'));
  mejores.forEach(function (m) {
    var n = m.v.slice(12).map(function (y) {
      return med.filter(function (o, k) { var z = y + o.t - m.v[k]; return z >= P.BANDA[0] && z <= P.BANDA[1]; }).length;
    });
    fila(m.q.concat(m.r, n, (n[0] * n[1] * n[2] / 1728).toFixed(2)));
  });

  var D = P.VISTOS.map(function (id) { var d = visto(id); return t(d.filas, d.h, 18.5) - t(d.filas, d.h); });
  console.log('\n¿Sirve la simulación para comparar cortes? Cambio de t en 0-30″ al llevar el corte de G 18 a 18.5, mediana de los 12 [mín, máx]');
  function cambio(l) { return F.mediana(l).toFixed(3) + ' [' + Math.min.apply(null, l).toFixed(3) + ', ' + Math.max.apply(null, l).toFixed(3) + ']'; }
  console.log('medido: ' + cambio(D));
  mejores.forEach(function (m) {
    console.log('simulado, ' + m.q.join(' ') + ' ' + m.r + '″: ' + cambio(D.map(function (y, k) { return m.v185[k] - m.v[k]; })) + '; M54 ' + m.v[14].toFixed(3) + ' con G 18, ' + m.v185[14].toFixed(3) + ' con 18.5');
  });
}

function sesgos() {
  console.log('Huecos de HST sin rellenar (filas DR3 de G 12-16 sin 5/6p o sin BP−RP), % de la luz de referencia (filas), y estrellas con V−I > 2:');
  console.log('G de HST menos G de DR3, mag (parejas), y % de la luz de referencia que ponen');
  fila(['cúmulo', 'huecos 0-30″', '30-60″', '60-132″', 'ΔG V−I > 2', 'luz V−I > 2, 0-30″', '30-60″', '60-132″']);
  TODOS.forEach(function (id) {
    var c = P.campo(id), d3 = P.gaia(c, 'dr3'), H = P.hst(c, d3), i4 = F.indice(H.h, S.R_M), huecos = [];
    d3.forEach(function (p) {
      if (p.filtro || p.g < 12 || p.g > 16 || !F.vecinas(p, H.i3, 3).length) return;
      var falta = P.L(p.g) - luz(F.vecinas(p, i4, S.R_M));
      if (falta > 0.5 * P.L(p.g)) huecos.push({ r: p.r, g: p.g, falta: falta });
    });
    var rojas = H.pares.filter(function (p) { return p.v - p.i > 2; }).map(function (p) { return p.v + H.cero + P.gMenosV(p, P.REL) - p.g; });
    fila([id].concat(
      P.ANILLOS.map(function (a) { var l = tramo(huecos, a, 12, 18); return pc(P.suma(l, function (p) { return p.falta; }) / luz(tramo(H.h, a, 12, 18))) + ' (' + l.length + ')'; }),
      rojas.length ? F.mediana(rojas).toFixed(2) + ' (' + rojas.length + ')' : '·',
      P.ANILLOS.map(function (a) { var l = tramo(H.h, a, 12, 18); return pc(luz(l.filter(function (s) { return !s.hueco && s.v - s.i > 2; })) / luz(l)); })));
  });

  console.log('\nLos 12 vistos: G de DR4 menos G de DR3 en estrellas sin otra fila a ≤ 2″, y t en 0-30″ por tramo de G');
  fila(['cúmulo', 'ΔG, mag (parejas)', 't G 12-14', '14-16', '16-18']);
  P.VISTOS.forEach(function (id) {
    var D = visto(id), i3 = F.indice(D.d3, 2), i4 = F.indice(D.d4, 2), ic = F.indice(D.d4, 0.2), dg = [];
    D.d3.forEach(function (p) {
      if (p.g < 12 || p.g > 18 || F.vecinas(p, i3, 2).length > 1) return;
      var q = F.masCercana(p, ic, 0.2);
      if (q && F.vecinas(q, i4, 2).length === 1) dg.push(q.g - p.g);
    });
    fila([id, dg.length ? F.mediana(dg).toFixed(3) + ' (' + dg.length + ')' : '·'].concat([[12, 14], [14, 16], [16, 18]].map(function (g) {
      return (luz(tramo(D.filas, NUCLEO, g[0], g[1])) / luz(tramo(D.h, NUCLEO, g[0], g[1]))).toFixed(2);
    })));
  });

  console.log('\nControl nulo de NGC 2808 (aisladas.txt) sin las tres parejas que más pesan');
  var c = P.campo('ngc2808'), H = hubble('ngc2808').h, i4 = F.indice(H, S.R_M), i1 = F.indice(H.filter(function (s) { return s.g < 20; }), 1);
  ['dr3', 'dr4'].forEach(function (rel) {
    var g = P.gaia(c, rel), i2 = F.indice(g, 2), l = [];
    function dif(x) { return Math.abs(P.L(x[0].g) - P.L(x[1].g)); }
    function q(m) { return (luz(m.map(function (x) { return x[0]; })) / luz(m.map(function (x) { return x[1]; }))).toFixed(3); }
    g.forEach(function (p) {
      if (p.r > 132 || p.g < 12 || p.g > 18 || F.vecinas(p, i2, 2).length > 1 || F.vecinas(p, i4, S.R_M).some(function (u) { return u.hueco; })) return;
      var s = F.masCercana(p, i4, S.R_M);
      if (s && F.vecinas(s, i1, 1).every(function (u) { return u === s; })) l.push([p, s]);
    });
    l.sort(function (a, b) { return dif(b) - dif(a); });
    console.log('  ' + rel.toUpperCase() + ' / HST: ' + q(l) + ' con ' + l.length + ' parejas; ' + q(l.slice(3)) + ' sin esas tres');
  });

  console.log('\nLuz que inventa sinteticas() con la c de DR4 entre la de HST, V 12-18, media de 10 realizaciones; entre paréntesis, Σ(1 − c)·L / ΣL');
  fila(['cúmulo'].concat(P.ANILLOS.map(anillo)));
  P.RESERVADOS.forEach(function (id) {
    var c = P.campo(id), H = P.hst(c, P.gaia(c, 'dr3')), s = [0, 0, 0];
    function en(a, r, v) { return r > a[0] && r <= a[1] && v >= 12 && v <= 18; }
    function pon(k) {
      c.pob.sinteticas({ ra: c.ra, dec: c.dec, realization: k, release: 'dr4' }).forEach(function (f) {
        var p = S.plano(c, f[0], f[1]);
        if (F.vecinas(p, H.i3, 3).length) P.ANILLOS.forEach(function (a, j) { if (en(a, Math.hypot(p.x, p.y), f[2])) s[j] += P.L(f[2]) / 10; });
      });
    }
    for (var k = 0; k < 10; k++) pon(k);
    fila([id].concat(P.ANILLOS.map(function (a, j) {
      var ref = P.suma(H.h.filter(function (u) { return en(a, u.r, u.vg); }), function (u) { return P.L(u.vg); });
      return (s[j] / ref).toFixed(2) + ' (' + P.inventada(c, tramo(H.h, a, 12, 18)).toFixed(2) + ')';
    })));
  });
}

var modo = { '--bordes': bordes, '--mezcla': mezcla, '--sesgos': sesgos }[process.argv[2]];
if (!modo) { console.error('uso: node scripts/spike_842_revision.js --bordes | --mezcla | --sesgos'); process.exit(1); }
modo();
