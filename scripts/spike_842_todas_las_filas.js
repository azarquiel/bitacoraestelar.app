#!/usr/bin/env node
/* #842 · ¿Basta con dibujar todas las filas de Gaia DR4 con G, sin inventar
   estrellas? Luz de Gaia entre luz de HST por anillo, hasta G 18.
   Prerregistro: simulador_ocular/docs/adr/0066-preregistro-los-globulares-dr4-dibujan-todas-sus-filas.md

   Salidas en simulador_ocular/docs/validacion/dr4_842/:
   node scripts/spike_842_todas_las_filas.js --relacion     > …/relacion.txt    (G de HST; solo HST y DR3)
   node scripts/spike_842_todas_las_filas.js --aisladas     > …/aisladas.txt    (control nulo)
   node scripts/spike_842_todas_las_filas.js --separacion   > …/separacion.txt
   node scripts/spike_842_todas_las_filas.js                > …/vistos.txt
   node scripts/spike_842_todas_las_filas.js --centro       > …/centro.txt
   node scripts/spike_842_todas_las_filas.js --malos        > …/malos.txt
   node scripts/spike_842_todas_las_filas.js --color        > …/color.txt
   node scripts/spike_842_todas_las_filas.js --previo       > …/previo.txt      (reservados, SIN abrir su DR4)
   node scripts/spike_842_todas_las_filas.js --reservados   > …/reservados.txt  (UNA vez, con el ADR ya revisado)

   Conos: dr4_722/ (0,06° = 216″); M13 y NGC 6752 no están ahí y salen de
   ~/datos-externos/dr4_735 (≥ 400″). El dr4_735 de NGC 6388 acaba en 125″ y
   dejaría corto el anillo 60-132″: por eso dr4_722 va primero.
   HST/ACS GCS fuera del repo: ~/datos-externos/{hst722,hst617,hst680}/<id>.zpt.

   Tres copias a propósito, para contrastar con la web y no consigo misma
   (simulador_ocular/docs/adr/0008-el-arnes-no-reimplementa-la-ley-que-mide.md):
   `p.filtro` es cuentaEnC; `tramo`, los colores por tramo de
   resources/js/bitacora-cumulos.js (la alternativa que compara --color); y
   sinRepetidas, la del render, que scripts/test_regla_842.js compara fila a fila. */
'use strict';
var fs = require('fs'), path = require('path'), os = require('os');
global.window = global.window || {};
['bitacora-gaia-color', 'bitacora-gaia-render', 'lf-globulares-datos', 'bitacora-cumulos'].forEach(function (f) {
  require('../resources/js/' + f + '.js');
});
var S = require('./spike_680_dr4.js'), F = require('./flujo_hst.js');
var R = global.window.BitacoraGaiaRender, C = global.window.BitacoraCumulos;

// ── Fijado en el ADR 0066: no se toca después del commit ──
var VISTOS = ['ngc0104', 'ngc0362', 'ngc2808', 'ngc5272', 'ngc5904', 'ngc6205', 'ngc6341', 'ngc6397', 'ngc6541', 'ngc6752', 'ngc7078', 'ngc7089'];
var RESERVADOS = ['ngc6388', 'ngc6441', 'ngc6715'];
var ANILLOS = [[0, 30], [30, 60], [60, 132]];   // ″
var G_MIN = 12, G_MAX = 18;
var BANDA = [0.8, 1.2];
var N_MIN = 100;            // estrellas HST por anillo para que el anillo vote
var SEP = 0.2;              // ″; de cada pareja de filas más cercana, solo la más brillante
var COLOR = [-0.5, 3];      // V−I (F606W−F814W) admitido en la G de HST
var REL = { b: 0.135, c: -0.231 };   // G − V de HST = cero del cúmulo + b(V−I) + c(V−I)²; sale de --relacion
var G_HUECO = 16;           // hasta esta G, una estrella de DR3 que falta en HST entra en la referencia
var PASO_SEP = 0.05, SEP_TOPE = 0.5, G_SEP = 19, R_PAR = 0.15, DMAG = 0.75;   // regla de la separación

var EXT = path.join(os.homedir(), 'datos-externos');
var V722 = path.join(__dirname, '../simulador_ocular/docs/validacion/dr4_722');
function hay(l) { var f = l.filter(fs.existsSync)[0]; if (!f) throw new Error('no está: ' + l.join(' | ')); return f; }
function L(g) { return Math.pow(10, -0.4 * g); }
function suma(a, f) { return a.reduce(function (t, p) { return t + f(p); }, 0); }
function f2(x) { return isFinite(x) ? x.toFixed(2) : '—'; }

var campos = {}, datos = {};   // cada cúmulo se lee una vez
function campo(id) {
  if (campos[id]) return campos[id];
  var fila = global.window.BITACORA_GLOBULARES.filter(function (e) { return e[0] === 'NGC ' + (+id.slice(3)); })[0];
  return campos[id] = { id: id, harris: fila[0], ra: fila[2], dec: fila[3], rhAs: fila[5] * 60, pob: C.poblacion(C.fichaDeFila(fila)),
    hst: hay(['hst722', 'hst617', 'hst680'].map(function (d) { return path.join(EXT, d, id + '.zpt'); })) };
}
function gaia(c, release) {
  if (release === 'dr4' && RESERVADOS.indexOf(c.id) >= 0 && process.argv.indexOf('--reservados') < 0) {
    throw new Error(c.id + ' está reservado: su DR4 solo se abre con --reservados');
  }
  var f = hay([path.join(V722, c.id + '_' + release + '.csv'), path.join(EXT, 'dr4_735', c.id + '_' + release + '.csv')]);
  var pos = release === 'dr4' ? Math.fround : Number;   // la web lee ra y dec del banco en float32: hasta 0,055″ de redondeo
  return fs.readFileSync(f, 'utf8').trim().split('\n').slice(1).map(function (l) {
    var v = l.split(','), p = S.plano(c, pos(v[0]), pos(v[1]));
    p.g = +v[2]; p.r = Math.hypot(p.x, p.y);
    p.bprp = v[3] === '' ? null : +v[3];
    p.filtro = p.bprp != null && /^(1|true|t)$/i.test(v[4].trim());   // el criterio de hoy (cuentaEnC)
    return p;
  }).filter(function (p) { return p.r <= 140; });
}
/* G de HST = V + cero + b(V−I) + c(V−I)², con b y c comunes a los 15 cúmulos (REL)
   y el cero de cada uno. No vale el ajuste por cúmulo de S.prepararHst: no rechaza
   atípicos (en M54 se lo lleva una estrella saturada en I) y extrapola mal las
   gigantes rojas, que dan la mayor parte de la luz y casi nunca están aisladas. */
function gMenosV(q, rel) { var x = Math.max(COLOR[0], Math.min(COLOR[1], q.v - q.i)); return rel.b * x + rel.c * x * x; }
function cero(pares, rel) { return F.mediana(pares.map(function (q) { return q.g - q.v - gMenosV(q, rel); })); }
function hstCrudo(c, dr3) { return S.prepararHst(c, dr3).hst.filter(function (s) { return s.r <= 140; }); }
/* DR3 sin otra fila a ≤ 2″ y su HST a ≤ 0,1″, sin otra HST con V < 20 a ≤ 1″, fuera
   de 0,5 r_h y con un V−I posible. Sin la condición de HST, la G de Gaia ya lleva luz
   de las vecinas y el cero se come parte del exceso que se mide (sobre todo en 47 Tuc). */
function parejasAisladas(c, dr3, h) {
  var i2 = F.indice(dr3, 2), i01 = F.indice(h, 0.1), i1 = F.indice(h.filter(function (s) { return s.v < 20; }), 1), out = [];
  dr3.forEach(function (p) {
    if (!(p.r > 0.5 * c.rhAs && p.g >= G_MIN && p.g <= G_MAX) || F.vecinas(p, i2, 2).length > 1) return;
    var s = F.masCercana(p, i01, 0.1);
    if (s && s.v - s.i > COLOR[0] && s.v - s.i < COLOR[1] && F.vecinas(s, i1, 1).every(function (u) { return u === s; })) out.push({ g: p.g, v: s.v, i: s.i });
  });
  return out;
}
function hst(c, dr3) {
  var h = hstCrudo(c, dr3), pares = parejasAisladas(c, dr3, h), z = cero(pares, REL);
  h.forEach(function (s) { s.g = s.v + z + gMenosV(s, REL); });
  /* Huecos de HST: gigantes que el catálogo no trae, o trae con V 17-28 (saturadas).
     Donde una fila DR3 con 5/6p y BP−RP, G ≤ G_HUECO, tiene en HST a ≤ 0,4″ menos de
     la mitad de su luz, la que falta entra en la referencia. Si no, contaría como
     sobrante de Gaia. */
  var i4 = F.indice(h, S.R_M), i3 = F.indice(h, 3), huecos = [];
  dr3.forEach(function (p) {
    if (!p.filtro || p.g < G_MIN || p.g > G_HUECO || !F.vecinas(p, i3, 3).length) return;
    var falta = L(p.g) - suma(F.vecinas(p, i4, S.R_M), function (s) { return L(s.g); });
    if (falta > 0.5 * L(p.g)) huecos.push({ x: p.x, y: p.y, r: p.r, g: -2.5 * Math.log10(falta), vg: R.magVGaia([0, 0, p.g, p.bprp]), hueco: true });
  });
  h = h.concat(huecos);
  return { h: h, i3: F.indice(h, 3), pares: pares, cero: z };
}
// Quita toda fila que tenga otra más brillante a < sep (a igual G, se queda la primera).
function sinRepetidas(filas, sep) {
  if (!sep) return filas;
  var idx = F.indice(filas, sep);
  return filas.filter(function (p) {
    return !F.vecinas(p, idx, sep).some(function (q) { return q !== p && (q.g < p.g || (q.g === p.g && filas.indexOf(q) < filas.indexOf(p))); });
  });
}
function enAnillo(a) { return function (p) { return p.r > a[0] && p.r <= a[1] && p.g >= G_MIN && p.g <= G_MAX; }; }
// Parte de la luz de HST que inventaría la web de hoy: (1 − c) con k = 75.
function inventada(c, H) { return suma(H, function (s) { return (1 - c.pob.completitud(s.vg, s.r, undefined, 'dr4')) * L(s.g); }) / suma(H, function (s) { return L(s.g); }); }
function densidad(h, a) {   // HST G < 20 por ″², en la parte del anillo que ve el ACS
  var n = 0, dentro = 0, tot = 0, i3 = F.indice(h, 3);
  for (var x = -a[1]; x <= a[1]; x += 3) for (var y = -a[1]; y <= a[1]; y += 3) {
    var r = Math.hypot(x, y); if (r <= a[0] || r > a[1]) continue;
    tot++; if (F.vecinas({ x: x, y: y }, i3, 3).length) dentro++;
  }
  h.forEach(function (s) { if (s.r > a[0] && s.r <= a[1] && s.g < 20) n++; });
  return n / (Math.PI * (a[1] * a[1] - a[0] * a[0]) * dentro / tot);
}

function enHuella(p) { return p.dentro; }
function leer(c) {
  if (datos[c.id]) return datos[c.id];
  var d3 = gaia(c, 'dr3'), d4 = gaia(c, 'dr4'), h = hst(c, d3);
  d3.concat(d4).forEach(function (p) { p.dentro = F.vecinas(p, h.i3, 3).length > 0; });
  return datos[c.id] = { h: h.h, d3: d3.filter(enHuella), d4: d4, crudas: d4.filter(enHuella), anillo: {} };
}
function medir(c, sep, anillos) {
  var D = leer(c), d3 = D.d3, crudas = D.crudas, todas = sinRepetidas(D.d4, sep).filter(enHuella);
  return (anillos || ANILLOS).map(function (a) {
    var z = enAnillo(a), A = D.anillo[a];
    if (!A) { A = D.anillo[a] = { H: D.h.filter(z), dens: densidad(D.h, a) }; A.i = inventada(c, A.H); }
    var H = A.H, lh = suma(H, function (s) { return L(s.g); });
    function luz(filas) { return suma(filas.filter(z), function (p) { return L(p.g); }) / lh; }
    // Error del cociente: jackknife en 12 sectores (las mismas estrellas en los dos catálogos).
    var sect = [], T = todas.filter(z);
    for (var k = 0; k < 12; k++) {
      var fuera = function (p) { return Math.floor((Math.atan2(p.y, p.x) + Math.PI) / (2 * Math.PI) * 12) % 12 !== k; };
      sect.push(suma(T.filter(fuera), function (p) { return L(p.g); }) / suma(H.filter(fuera), function (s) { return L(s.g); }));
    }
    var med = suma(sect, Number) / 12;
    return { id: c.id, anillo: a, n: H.length, dens: A.dens, t: luz(todas), cruda: luz(crudas), i: A.i,
      filtro: luz(crudas.filter(function (p) { return p.filtro; })), dr3: luz(d3), num: T.length / H.length,
      sigma: Math.sqrt(11 / 12 * suma(sect, function (x) { return (x - med) * (x - med); })) };
  });
}
function imprimir(filas) {
  console.log(['cúmulo', 'anillo″', 'N_HST', 'HST/″²', 'TODAS', '±', 'sin quitar rep.', 'hoy (filtro+inv.)', 'todas+inv.', 'filtro sin inv.', 'DR3 sin inv.', 'número'].join('\t'));
  filas.forEach(function (x) {
    console.log([x.id, x.anillo.join('-'), x.n, f2(x.dens), x.t.toFixed(3), x.sigma.toFixed(3), f2(x.cruda), f2(x.filtro + x.i), f2(x.t + x.i), f2(x.filtro), f2(x.dr3), f2(x.num)].join('\t'));
  });
}
function plana(l) { return [].concat.apply([], l); }

/* b y c de REL: las parejas aisladas de los 15 cúmulos, cada uno con su cero, fuera
   las que se desvían más de 3 σ (MAD). Debajo, el residuo que queda por color. */
function relacion() {
  var D = VISTOS.concat(RESERVADOS).map(function (id) { var c = campo(id), d3 = gaia(c, 'dr3'); return { id: id, pares: parejasAisladas(c, d3, hstCrudo(c, d3)) }; });
  var rel = { b: 0, c: 0 }, sigma, q, dentro;
  for (var k = 0; k < 30; k++) {
    q = plana(D.map(function (d) { var z = cero(d.pares, rel); return d.pares.map(function (p) { return { g: p.g - z, v: p.v, i: p.i }; }); }));
    var e = q.map(function (p) { return Math.abs(p.g - p.v - gMenosV(p, rel)); });
    sigma = 1.4826 * F.mediana(e);
    dentro = q.filter(function (p, j) { return e[j] <= 3 * sigma; });
    var t = F.ajustarG(dentro); rel = { b: t.b, c: t.c };
  }
  console.log('G − V = cero + b(V−I) + c(V−I)²: b = ' + rel.b.toFixed(3) + ', c = ' + rel.c.toFixed(3) + '   (en el guion: ' + REL.b.toFixed(3) + ' y ' + REL.c.toFixed(3) + '); σ ' + sigma.toFixed(3) + '; ' + dentro.length + ' de ' + q.length + ' parejas');
  var B = [[-0.5, 0.4], [0.4, 0.7], [0.7, 0.9], [0.9, 1.1], [1.1, 1.5], [1.5, 3]];
  console.log('Residuo G de HST − G de DR3: mediana (parejas) por V−I');
  console.log(['cúmulo', 'cero'].concat(B.map(function (b) { return b.join('…'); })).join('\t'));
  D.forEach(function (d) {
    var z = cero(d.pares, REL);
    console.log([d.id, z.toFixed(3)].concat(B.map(function (b) {
      var r = d.pares.filter(function (p) { return p.v - p.i > b[0] && p.v - p.i <= b[1]; }).map(function (p) { return p.v + z + gMenosV(p, REL) - p.g; });
      return r.length ? F.mediana(r).toFixed(3) + ' (' + r.length + ')' : '·';
    })).join('\t'));
  });
}

/* Separación: parejas de filas DR4 (las dos G ≤ 19) por tramo de 0,05″. Una
   pareja es REAL si HST tiene dos estrellas distintas, una a ≤ 0,15″ de cada
   fila con |ΔG| ≤ 0,75. Regla: SEP es el borde superior del último tramo,
   seguidos desde 0, en el que menos de la mitad de las parejas son reales. */
function separacion() {
  var n = Math.round(SEP_TOPE / PASO_SEP), tot = [];
  for (var b = 0; b < n; b++) tot.push({ n: 0, real: 0, porCumulo: {} });
  VISTOS.forEach(function (id) {
    var c = campo(id), h = hst(c, gaia(c, 'dr3')), i1 = F.indice(h.h, R_PAR);
    var g = gaia(c, 'dr4').filter(function (p) { return p.g <= G_SEP && p.r <= 132 && F.vecinas(p, h.i3, 3).length; });
    g.forEach(function (p, k) { p.k = k; });
    var idx = F.indice(g, SEP_TOPE);
    g.forEach(function (p) {
      F.vecinas(p, idx, SEP_TOPE).forEach(function (q) {
        if (q.k <= p.k) return;
        var t = Math.min(n - 1, Math.floor(Math.hypot(p.x - q.x, p.y - q.y) / PASO_SEP));
        var cand = [p, q].map(function (e) { return F.vecinas(e, i1, R_PAR).filter(function (s) { return Math.abs(s.g - e.g) <= DMAG; }); });
        var real = cand[0].some(function (s) { return cand[1].some(function (u) { return u !== s; }); });
        var pc = tot[t].porCumulo[id] = tot[t].porCumulo[id] || [0, 0];
        tot[t].n++; pc[1]++; if (real) { tot[t].real++; pc[0]++; }
      });
    });
  });
  console.log('Parejas de filas DR4, las dos G ≤ ' + G_SEP + ', 12 cúmulos vistos. Reales/total por tramo.');
  console.log(['tramo″', 'parejas', 'reales', 'fracción'].concat(VISTOS).join('\t'));
  var corte = 0, seguido = true;
  tot.forEach(function (x, b) {
    var f = x.n ? x.real / x.n : NaN;
    if (seguido && f < 0.5) corte = (b + 1) * PASO_SEP; else seguido = false;
    console.log([(b * PASO_SEP).toFixed(2) + '-' + ((b + 1) * PASO_SEP).toFixed(2), x.n, x.real, f2(f)].concat(VISTOS.map(function (id) {
      var p = x.porCumulo[id]; return p ? p.join('/') : '·';
    })).join('\t'));
  });
  console.log('Regla del ADR 0066: SEP = ' + corte.toFixed(2) + '″   (en el guion: ' + SEP.toFixed(2) + '″)');
}

/* Reservados sin abrir su DR4: N, densidad y luz inventada. La predicción sale
   de una recta t = a + b·log10(densidad) ajustada a los anillos de los 12. */
function previo() {
  var v = plana(VISTOS.map(function (id) { return medir(campo(id), SEP); }));
  var X = v.map(function (x) { return Math.log10(x.dens); }), Y = v.map(function (x) { return x.t; });
  var mx = suma(X, Number) / X.length, my = suma(Y, Number) / Y.length;
  var b = suma(X.map(function (x, k) { return (x - mx) * (Y[k] - my); }), Number) / suma(X, function (x) { return (x - mx) * (x - mx); });
  var s = Math.sqrt(suma(X.map(function (x, k) { return Math.pow(Y[k] - my - b * (x - mx), 2); }), Number) / (X.length - 2));
  console.log('Recta de los 12: t = ' + (my - b * mx).toFixed(3) + ' + ' + b.toFixed(3) + '·log10(densidad); dispersión ' + s.toFixed(3) + ' (' + X.length + ' anillos)');
  console.log(['cúmulo', 'anillo″', 'r_h″', 'N_HST', 'HST/″²', 'inventada (k=75)', 'predicho', '±', 'todas+inv. se rechaza si t >', 'DR3 sin inv.'].join('\t'));
  RESERVADOS.forEach(function (id) {
    var c = campo(id), d3 = gaia(c, 'dr3'), h = hst(c, d3), D3 = d3.filter(function (p) { return F.vecinas(p, h.i3, 3).length; });
    ANILLOS.forEach(function (a) {
      var H = h.h.filter(enAnillo(a)), d = densidad(h.h, a), i = inventada(c, H);
      console.log([id, a.join('-'), c.rhAs.toFixed(0), H.length, f2(d), f2(i), f2(my + b * (Math.log10(d) - mx)), f2(s), f2(BANDA[1] - i),
        f2(suma(D3.filter(enAnillo(a)), function (p) { return L(p.g); }) / suma(H, function (s) { return L(s.g); }))].join('\t'));
    });
  });
}

// V − G que da la web a una fila de DR4 con ese color (null: se queda en G).
function vMenosG(g, bprp) { var f = [0, 0, g, bprp]; f.release = 'dr4'; return R.magVGaia(f) - g; }
/* Color de las filas sin BP−RP: error de V − G si se les da (a) nada, como hoy,
   (b) el color por tramos del modelo (pob.sinteticas, sin enrojecer) o (c) la
   mediana de BP−RP de las filas CON color del mismo cúmulo y ±0,25 mag de G. La
   verdad es V − G de su pareja de HST, con la V de tierra del catálogo (≤ 0,4″, |ΔG| ≤ 0,75). Azul: V − I < 0,5. */
function color() {
  var tot = { todas: [[], [], []], azules: [[], [], []] };
  function e(v) { var s = v.slice().sort(function (x, y) { return x - y; }), q = function (p) { return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; }; return f2(q(0.5)) + ' [' + f2(q(0.05)) + ', ' + f2(q(0.95)) + ']'; }
  console.log('V − G dado menos V − G de HST, mag: mediana [p5, p95]. Filas DR4 sin BP−RP con pareja, G ' + G_MIN + '-' + G_MAX + ', r ≤ 132″');
  console.log(['cúmulo', 'filas', 'azules', 'hoy (V = G)', 'modelo por tramos', 'mediana del cúmulo', 'azules: mediana del cúmulo'].join('\t'));
  VISTOS.forEach(function (id) {
    var c = campo(id), h = hst(c, gaia(c, 'dr3')), i4 = F.indice(h.h, S.R_M);
    var g = gaia(c, 'dr4').filter(function (p) { return p.r <= 132 && p.g >= G_MIN && p.g <= G_MAX; });
    var con = g.filter(function (p) { return p.bprp != null; }), v = { todas: [[], [], []], azules: [[], [], []] };
    g.filter(function (p) { return p.bprp == null; }).forEach(function (p) {
      var s = F.vecinas(p, i4, S.R_M).filter(function (u) { return !u.hueco && Math.abs(u.g - p.g) <= DMAG; })
        .sort(function (a, b) { return Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y); })[0];
      if (!s) return;
      var M = p.g - c.pob.dm, tramo = M < 0 ? 1.35 : M < 3.5 ? 1.00 : 0.75;
      var med = F.mediana(con.filter(function (q) { return Math.abs(q.g - p.g) <= 0.25; }).map(function (q) { return q.bprp; }));
      var err = [null, tramo, med].map(function (x) { return vMenosG(p.g, x) - (s.vg - s.g); });
      ['todas'].concat(s.v - s.i < 0.5 ? ['azules'] : []).forEach(function (k) { err.forEach(function (x, j) { v[k][j].push(x); tot[k][j].push(x); }); });
    });
    console.log([id, v.todas[0].length, v.azules[0].length].concat(v.todas.map(e), [e(v.azules[2])]).join('\t'));
  });
  console.log(['los 12', tot.todas[0].length, tot.azules[0].length].concat(tot.todas.map(e), [e(tot.azules[2])]).join('\t'));
}

/* Casos malos sobre los 12, con la regla entera (tres anillos), en todo el rango
   de la separación: de 0″ (no se quita nada) a SEP_TOPE, al paso de su rejilla. */
function malos() {
  console.log('Cuántos de los 12 cúmulos rechaza la regla (algún anillo fuera de ' + BANDA.join('-') + '), y rango de cada anillo');
  console.log(['sep″', 'caso', 'rechazados'].concat(ANILLOS.map(function (a) { return a.join('-') + '″'; }), ['pasan']).join('\t'));
  function linea(sep, caso, m, valor) {
    var pasan = m.filter(function (f) { return f.every(function (x) { return valor(x) >= BANDA[0] && valor(x) <= BANDA[1]; }); });
    console.log([sep, caso, (m.length - pasan.length) + '/' + m.length].concat(ANILLOS.map(function (a, k) {
      var n = m.map(function (f) { return valor(f[k]); });
      return f2(Math.min.apply(null, n)) + '-' + f2(Math.max.apply(null, n));
    }), [pasan.length === m.length ? 'todos' : pasan.map(function (f) { return f[0].id; }).join(' ') || '—']).join('\t'));
  }
  for (var k = 0; k <= Math.round(SEP_TOPE / PASO_SEP); k++) {
    var sep = k * PASO_SEP, m = VISTOS.map(function (id) { return medir(campo(id), sep); });
    linea(sep.toFixed(2), 'todas, sin inventar (la propuesta)', m, function (x) { return x.t; });
    linea(sep.toFixed(2), 'todas + inventadas', m, function (x) { return x.t + x.i; });
  }
  linea('—', 'filtro de hoy, sin inventar', m, function (x) { return x.filtro; });
  linea('—', 'DR3 sin inventar', m, function (x) { return x.dr3; });
}

/* Control nulo del estimador: con estrellas que Gaia separa sin duda (fila sin otra
   a ≤ 2″; su pareja de HST a ≤ 0,4″, sin otra HST G < 20 a ≤ 1″) la luz de Gaia
   entre la de HST tiene que dar 1. DR3 en los 15; DR4 solo en los 12 vistos. */
function aisladas() {
  console.log('Luz de Gaia / luz de HST en estrellas aisladas, G ' + G_MIN + '-' + G_MAX + ', r ≤ 132″, y luz de la referencia que ponen los huecos de HST');
  console.log(['cúmulo', 'DR3', 'N', 'DR4', 'N', 'mediana ΔG (HST − DR3) G 12-14', '14-16', '16-18', 'huecos de HST'].concat(ANILLOS.map(function (a) { return '% luz ' + a.join('-') + '″'; })).join('\t'));
  VISTOS.concat(RESERVADOS).forEach(function (id) {
    var c = campo(id), d3 = gaia(c, 'dr3'), h = hst(c, d3), i4 = F.indice(h.h, S.R_M), brill = h.h.filter(function (s) { return s.g < 20; }), i1 = F.indice(brill, 1);
    function parejas(filas) {
      var i2 = F.indice(filas, 2), out = [];
      filas.forEach(function (p) {
        if (p.r > 132 || p.g < G_MIN || p.g > G_MAX || F.vecinas(p, i2, 2).length > 1) return;
        if (F.vecinas(p, i4, S.R_M).some(function (u) { return u.hueco; })) return;   // no se prueba con su propia G
        var s = F.masCercana(p, i4, S.R_M); if (s && F.vecinas(s, i1, 1).every(function (u) { return u === s; })) out.push([p, s]);
      });
      return out;
    }
    function q(l) { return !l.length ? '—' : (suma(l, function (x) { return L(x[0].g); }) / suma(l, function (x) { return L(x[1].g); })).toFixed(3); }
    var p3 = parejas(d3), p4 = VISTOS.indexOf(id) >= 0 ? parejas(gaia(c, 'dr4')) : null;
    console.log([id, q(p3), p3.length, p4 ? q(p4) : 'reservado', p4 ? p4.length : '—'].concat([[12, 14], [14, 16], [16, 18]].map(function (g) {
      var l = p3.filter(function (x) { return x[0].g >= g[0] && x[0].g < g[1]; });
      return l.length ? f2(F.mediana(l.map(function (x) { return x[1].g - x[0].g; }))) + ' (' + l.length + ')' : '—';
    }), [h.h.filter(function (s) { return s.hueco; }).length], ANILLOS.map(function (a) {
      var H = h.h.filter(enAnillo(a)); return (100 * suma(H.filter(function (s) { return s.hueco; }), function (s) { return L(s.g); }) / suma(H, function (s) { return L(s.g); })).toFixed(1);
    })).join('\t'));
  });
}

function veredicto(filas) {
  var mudos = filas.filter(function (x) { return x.n < N_MIN; });
  if (mudos.length) return 'NO SE PUEDE DECIDIR: ' + mudos.length + ' anillos con menos de ' + N_MIN + ' estrellas de HST';
  var malos = filas.filter(function (x) { return !(x.t >= BANDA[0] && x.t <= BANDA[1]); });
  return malos.length ? 'NO PASA: ' + malos.map(function (x) { return x.id + ' ' + x.anillo.join('-') + '″ ' + x.t.toFixed(3); }).join('; ') : 'PASA: los ' + filas.length + ' cocientes en ' + BANDA.join('-');
}

if (require.main !== module) { module.exports = { sinRepetidas, veredicto, campo, gaia, hst, leer, medir, inventada, gMenosV, L, suma, VISTOS, RESERVADOS, ANILLOS, BANDA, SEP, REL }; return; }
if (process.argv.indexOf('--separacion') > 0) separacion();
else if (process.argv.indexOf('--relacion') > 0) relacion();
else if (process.argv.indexOf('--previo') > 0) previo();
else if (process.argv.indexOf('--malos') > 0) malos();
else if (process.argv.indexOf('--color') > 0) color();
else if (process.argv.indexOf('--aisladas') > 0) aisladas();
else if (process.argv.indexOf('--centro') > 0) {
  console.log('Como la tabla principal, por dentro del anillo 0-30″. Solo los 12 vistos; no vota.');
  imprimir(plana(VISTOS.map(function (id) { return medir(campo(id), SEP, [[0, 5], [5, 10], [10, 30]]); })));
}
else {
  var ids = process.argv.indexOf('--reservados') > 0 ? RESERVADOS : VISTOS;
  var filas = plana(ids.map(function (id) { return medir(campo(id), SEP); }));
  console.log('Luz de Gaia / luz de HST, G ' + G_MIN + '-' + G_MAX + ', repetidas a < ' + SEP + '″ quitadas');
  imprimir(filas);
  console.log((ids === RESERVADOS ? 'VEREDICTO: ' : 'La misma regla en los 12 (no es prueba, ya vistos): ') + veredicto(filas));
}
