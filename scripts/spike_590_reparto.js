#!/usr/bin/env node
/* #590 · El veredicto del ADR 0039 con el reparto nuevo (§0 sexies): las filas de Gaia DR4 que dibuja la web
   (ADR 0066) hasta el borde V 18,07 y, por debajo, toda la luz del modelo, lisa y sin completitud.
   Tres pruebas: luz total (§0 ter), velo contra Hubble en 0,5-1 r_h y fondo local (§0 quinquies).
   No imprime cuentas de estrellas dibujadas (ADR 0004).

   node scripts/spike_590_reparto.js --diseno   potencia, casos malos, control nulo y completitud; no suma ninguna estrella
                                                real de Hubble de V > 18,07 ni suma las filas de Gaia
   node scripts/spike_590_reparto.js --prueba 1 todo el camino de la medida con estrellas inventadas (1: tantas como dice el
                                                modelo; 0.8: un 20 % menos). No suma nada real de V > 18,07 ni de Gaia
   node scripts/spike_590_reparto.js --medir    la única medida
   --hst F y --arts DIR: el .zpt y la carpeta ARTS de M13 (Sarajedini et al. 2007), fuera del repo. */
'use strict';
var fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
function arg(n, d) { var i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }
var DISENO = process.argv.indexOf('--diseno') > 0, PRUEBA = +arg('prueba', 0), MODOS = ['--diseno', '--prueba', '--medir'];
// Solo hay una medida: una errata no puede lanzarla. Se mira antes de cargar el modelo, que tarda.
if (require.main === module && (process.argv.filter(function (a) { return MODOS.indexOf(a) >= 0; }).length !== 1 || process.argv.slice(2).some(function (a) {
  return a[0] === '-' && MODOS.concat('--hst', '--arts').indexOf(a) < 0; }))) throw new Error('elige una: --diseno, --prueba F o --medir');
if (require.main === module && process.argv.indexOf('--prueba') > 0 && !(PRUEBA > 0)) throw new Error('--prueba pide un número mayor que 0');
var J = require('./spike_591_juguete.js'), M = require('./spike_591_m13.js');
var F = require('./flujo_hst.js'), X = require('./exceso_617.js');
var C = global.window.BitacoraCumulos, R = J.R, rh = J.rh, pob = C.poblacion(J.CUM);
var mAp = Array.from(pob.magnitudes), num = Array.from(pob.estrellasPorBin), PASO = mAp[1] - mAp[0];
var BORDE = mAp.filter(function (m) { return m <= J.MCUT; }).pop() + PASO / 2;
var TRAMOS = 15, FONDO = BORDE + TRAMOS * PASO;      // hasta V 21,82: Hubble recupera ≥ 95 % en cada tramo
var CERO_V = 0.04;                                   // mag, |Vground − V de Gaia| medido, redondeado hacia arriba
var BANDA = [1 / 1.1, 1 / 0.9], F_MIN = 0.95;        // deriva del 10 % de §0 ter; completitud de #657
var R0 = 0.5 * rh, R1 = rh;                          // la zona que se juzga contra Hubble

function nada() { return 0; }
function velo(r, p, mCut) { return pob.sigma(r) * pob.velo(r, p, nada, mCut || J.MCUT); }
function integral(r0, r1, g) {
  var N = 2000, h = (r1 - r0) / N, s = 0;
  for (var i = 0; i <= N; i++) s += (i % N ? 1 : 0.5) * g(r0 + i * h) * 2 * Math.PI * (r0 + i * h);
  return s * h;
}
/* El reparto: del catálogo, solo lo que está por encima del borde; debajo, el velo entero. */
function reparto(estrellas) {
  return estrellas.filter(function (s) { return s.m <= BORDE; }).map(function (s) { return Object.assign({}, s, { velo: velo(s.r, 1) }); });
}
/* Lo que el reparto deposita en el tramo juzgado, en celdas de 1″: el velo que se dibuja y, si quedase alguna, las filas de debajo del borde. */
function deposito(p, radios, S, dentro) {
  return radios.reduce(function (z, r) { return z + velo(r, p) - velo(r, p, FONDO); }, 0) +
    S.reduce(function (z, s) { return z + (s.m > BORDE && s.m <= FONDO && s.r > R0 && s.r <= R1 && dentro(s) ? Math.pow(s.F, p) : 0); }, 0);
}
/* Luz total: q y 2σ de §0 ter por anillo, el total y 0,5-8 r_h, para que el núcleo no tape una falta de fuera. */
function luzPorAnillo(S) { var cat = new Float64Array(7); S.forEach(function (s) { cat[J.anillo(s)] += s.F; }); return cat; }
var integrales = null;
function conservacion(cat) {
  var filas = [], tot = [0, 0, 0], fuera = [0, 0, 0];
  integrales = integrales || J.ANILLOS.slice(1).map(function (z, i) {   // el velo sin c no depende del radio
    return { N: integral(J.ANILLOS[i] * rh, Math.min(z * rh, pob.rtAs), pob.sigma), v1: pob.velo(rh, 1, nada, J.MCUT) }; });
  for (var a = 1; a < 7; a++) {
    var e = integrales[a - 1], v = [cat[a] + e.N * e.v1, e.N * pob.S1(-Infinity), e.N * pob.S2(-Infinity)];
    v.forEach(function (x, i) { tot[i] += x; if (a > 2) fuera[i] += x; });
    filas.push(['≤' + J.ANILLOS[a], v]);
  }
  filas.push(['total', tot], ['0,5-8', fuera]);
  return filas.map(function (f) {
    var q = f[1][0] / f[1][1], ds = 2 * Math.sqrt(f[1][2]) / f[1][1], pot = ds < 1 - 1 / 1.1;
    return { etq: f[0], q: q, dosSigma: ds, pot: pot, ok: Math.abs(q - 1) <= ds };
  });
}
function pasaConservacion(filas) {
  var j = filas.filter(function (f) { return f.pot; });
  return j.length > 0 && j.every(function (f) { return f.ok; });
}
/* Velo contra Hubble. q = Hubble / modelo; inf y sup, sus extremos con 2σ de muestreo y el cero de la V. */
function lectura(q, sigma, cero) {
  var inf = q * (1 - 2 * sigma) * (1 - cero), sup = q * (1 + 2 * sigma) * (1 + cero);
  return { inf: inf, sup: sup, estado: inf > BANDA[0] && sup < BANDA[1] ? 'PASA' : sup <= BANDA[0] || inf >= BANDA[1] ? 'NO PASA' : 'NO CONCLUYE' };
}
function efectoCero(p) {   // cuánto cambia la suma de F^p del tramo si la V de Hubble está corrida CERO_V
  function suma(d) { return mAp.reduce(function (s, m, k) {
    var o = Math.max(0, Math.min(m + PASO / 2, FONDO + d) - Math.max(m - PASO / 2, BORDE + d)) / PASO;
    return s + num[k] * o * Math.pow(10, -0.4 * p * (m - d)); }, 0); }
  return Math.max(Math.abs(suma(CERO_V) / suma(0) - 1), Math.abs(suma(-CERO_V) / suma(0) - 1));
}
module.exports = { BORDE: BORDE, FONDO: FONDO, BANDA: BANDA, velo: velo, reparto: reparto, deposito: deposito, luzPorAnillo: luzPorAnillo, conservacion: conservacion,
                   pasaConservacion: pasaConservacion, lectura: lectura, efectoCero: efectoCero, integral: integral, pob: pob, J: J };
if (require.main !== module) return;

function leido(ruta, sha) {   // los datos del prerregistro y no otros
  var b = fs.readFileSync(ruta);
  if (crypto.createHash('sha256').update(b).digest('hex') !== sha) throw new Error('no es el fichero del prerregistro: ' + path.basename(ruta));
  return b;
}
var z = J.azar(590);
function normal() { return Math.sqrt(-2 * Math.log(1 - z())) * Math.cos(2 * Math.PI * z()); }
function poisson(l) { if (l > 50) return Math.max(0, Math.round(l + Math.sqrt(l) * normal())); var n = -1, s = 0; do { n++; s -= Math.log(1 - z()); } while (s < l); return n; }
function inventadas(factor, m0, m1) {   // un cúmulo del modelo, con `factor` veces sus estrellas
  var S = [];
  mAp.forEach(function (m, k) {
    if (m < m0 || m > m1) return;
    for (var n = poisson(factor * num[k] * J.DENTRO); n > 0; n--) { var q = J.radio(z()), a = 2 * Math.PI * z(); S.push(J.estrella(q * Math.cos(a), q * Math.sin(a), m + (z() - 0.5) * PASO)); }
  });
  return S;
}
function f(x, d) { return x.toFixed(d === undefined ? 3 : d).replace('.', ','); }
var cos0 = Math.cos(J.CUM.dec * Math.PI / 180);
function plano(ra, dec) { return { x: (ra - J.CUM.ra) * cos0 * 3600, y: (dec - J.CUM.dec) * 3600 }; }

// Gaia DR4, el banco que sirve la web.
var gaia = M.estrellas(M.leerBanco(leido(M.BANCO, M.SHA)));

// Hubble: posiciones para el alineado y la huella; las magnitudes de V > borde solo se suman al medir.
var lin = leido(arg('hst', path.join(os.homedir(), 'datos-externos/hst617/ngc6205.zpt')), '0f25cc04ca213456f2bf6c2a3aeeeda9791bf30b1d87488293300096453b60e7').toString('utf8').split('\n');
var cab = lin[0].trim().split(/\s+/), col = ['RA', 'Dec', 'Vvega', 'Vground', 'x', 'y'].map(function (n) {
  if (cab.indexOf(n) < 0) throw new Error('falta la columna ' + n); return cab.indexOf(n); });
var hst = lin.slice(1).map(function (l) { return l.trim().split(/\s+/); }).filter(function (c) { return c.length >= cab.length; }).map(function (c) {
  return Object.assign(plano(+c[col[0]], +c[col[1]]), { v: +c[col[2]], vg: +c[col[3]], px: +c[col[4]], py: +c[col[5]] }); });
var brillantes = gaia.filter(function (s) { return s.m >= 16.5 && s.m <= 18; });
var d = F.alinear(brillantes, hst.filter(function (s) { return s.v < 20; }));
hst.forEach(function (s) { s.x += d.dx; s.y += d.dy; s.r = Math.hypot(s.x, s.y); });
var H = X.huella(hst, 4, 3);

// ∫ del modelo sobre la parte del anillo que ve Hubble (rejilla de 1″).
function celdas(r0, r1) {
  var vistas = [], todas = 0;
  for (var x = -r1 + 0.5; x < r1; x++) for (var y = -r1 + 0.5; y < r1; y++) {
    var r = Math.hypot(x, y); if (r <= r0 || r > r1) continue;
    todas++; if (H.dentro({ x: x, y: y })) vistas.push(r);
  }
  return { r: vistas, cobertura: vistas.length / todas };
}
var zona = celdas(R0, R1), sigmaH = zona.r.reduce(function (s, r) { return s + pob.sigma(r); }, 0), modelos = {};
function modelo(p) { return modelos[p] = modelos[p] || deposito(p, zona.r, []); }

// Completitud por tramo de 0,25 mag con las estrellas artificiales (Anderson et al. 2008, §6), como #657.
function ajuste3(pts) {
  var S = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], T = [0, 0, 0];
  pts.forEach(function (q) { var w = [1, q[0], q[1]]; for (var i = 0; i < 3; i++) { T[i] += w[i] * q[2]; for (var j = 0; j < 3; j++) S[i][j] += w[i] * w[j]; } });
  function det(A) { return A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]); }
  var k = [0, 1, 2].map(function (c) { return det(S.map(function (r, i) { return r.map(function (z, j) { return j === c ? T[i] : z; }); })) / det(S); });
  return function (u, v) { return k[0] + k[1] * u + k[2] * v; };
}
var DIR = arg('arts', path.join(__dirname, '../.tmp/arts/NGC6205.M13/final/ARTS'));
function lee(n, salta, sha) { return leido(path.join(DIR, 'NGC6205A.' + n), sha).toString('utf8').split('\n').slice(salta).filter(function (l) { return l.trim(); }).map(function (l) { return l.trim().split(/\s+/).map(Number); }); }
var ent = lee('INPUT', 0, '2420e26e086699446a1c60a8d45be799464580b1faee35d40712611dd24ed9bc'),
    sal = lee('XYVIQ', 0, '0a5077b35e65245c4c046a4efe61647abde8b5a851e9c0bb8ec5ee3659c26349'),
    cal = lee('XYVIQ.cal.zpt', 3, '243370444fe5ed3013adf6be53871d243fc657ffae402e5dcbceedd06b7a9535');
if (ent.length !== sal.length || ent.length !== cal.length) throw new Error('las tablas de artificiales no casan');
var ax = ajuste3(hst.map(function (q) { return [q.px, q.py, q.x]; })), ay = ajuste3(hst.map(function (q) { return [q.px, q.py, q.y]; }));
var aV = ajuste3(sal.map(function (o, i) { return [o[2], o[2] - o[3], o[0] > 0 && cal[i][9] > 17.5 && cal[i][9] < 23.5 ? cal[i][9] : NaN]; }).filter(function (q) { return isFinite(q[2]); }));
var art = ent.map(function (e, i) {
  var o = sal[i], p = { x: ax(e[0], e[1]), y: ay(e[0], e[1]), v: aV(e[2], e[2] - e[3]) };
  p.r = Math.hypot(p.x, p.y);
  p.rec = o[0] > 0 && Math.hypot(o[0] - e[0], o[1] - e[1]) < 0.5 && Math.abs(o[2] - e[2]) < 0.75 && Math.abs(o[3] - e[3]) < 0.75;
  return p;
}).filter(function (p) { return p.r > R0 && p.r <= R1 && H.dentro(p); });
function completitudHst(t) {
  var sub = [0, 1, 2].map(function (j) {   // tres subanillos de igual área, pesados con el perfil del modelo
    var ra = Math.sqrt(R0 * R0 + j / 3 * (R1 * R1 - R0 * R0)), rb = Math.sqrt(R0 * R0 + (j + 1) / 3 * (R1 * R1 - R0 * R0));
    var z = art.filter(function (p) { return p.r > ra && p.r <= rb && p.v > BORDE + t * PASO && p.v <= BORDE + (t + 1) * PASO; });
    return { n: z.length, rec: z.filter(function (p) { return p.rec; }).length, w: pob.sigma((ra + rb) / 2) };
  });
  return X.fPonderada(sub);
}
for (var t = 0, comp = []; t < TRAMOS; t++) comp.push(completitudHst(t));
var fMin = Math.min.apply(null, comp.map(function (c) { return c.f; })), cobertura = zona.cobertura;
var puertas = cobertura >= X.PUERTA657.cobertura && fMin >= F_MIN && !comp.some(function (c) { return c.sinEntrada; });

// El cero de la V: Hubble (Vground) contra la V que la web saca de Gaia, en las brillantes con una sola pareja a 0,4″.
var idx = F.indice(hst.filter(function (s) { return s.v < 20; }), 0.4);
function mediana(v) { v.sort(function (p, q) { return p - q; }); return v[v.length >> 1]; }
var ceros = [[0.5, 1], [1, 2]].map(function (a) {
  return mediana(brillantes.filter(function (s) { return s.r > a[0] * rh && s.r <= a[1] * rh; }).map(function (s) {
    var v = F.vecinas(s, idx, 0.4); return v.length === 1 ? (v[0].s || v[0]).vg - s.m : NaN; }).filter(function (z) { return Math.abs(z) < 0.5; }));
});
var sig = [1, 2].map(function (p) {
  var t2 = 0, tt = 0;                       // Poisson del modelo y binomial de la completitud
  comp.forEach(function (c, k) { var w = num[mAp.findIndex(function (m) { return m > BORDE; }) + k] * Math.pow(10, -0.4 * p * (BORDE + (k + 0.5) * PASO)); tt += w; t2 += Math.pow(w * c.sigma / c.f, 2); });
  return Math.sqrt(modelo(2 * p) / Math.pow(modelo(p), 2) + t2 / (tt * tt));
}), cero = [1, 2].map(efectoCero), NOM = ['luz del velo  ', 'grano del velo'];

console.log('# M13 con el reparto nuevo (#590, ADR 0039 §0 sexies)' + (DISENO ? ' — DISEÑO: sin contar nada real de V > borde' : PRUEBA ? ' — PRUEBA con estrellas inventadas (×' + f(PRUEBA, 2) + '), no es la medida' : ''));
console.log('Estrellas de Gaia DR4 hasta V ' + f(BORDE) + '; por debajo, todo el velo del modelo. ' + J.D + ' mm, 173×, SQM 21');
console.log('\n## Juez: Hubble en 0,5-1 r_h, V ' + f(BORDE, 2) + '-' + f(FONDO, 2));
console.log('Cobertura ' + f(100 * cobertura, 1) + ' % (listón ≥ 90 %); completitud por tramo, mínima ' + f(fMin) + ' (listón ≥ 0,95): ' + comp.map(function (c) { return f(c.f); }).join(' '));
console.log('Puertas: ' + (puertas ? 'pasan' : 'NO pasan') + '. Cero de la V, Hubble − Gaia, en 0,5-1 y 1-2 r_h: ' + ceros.map(function (z) { return f(z); }).join(' y ') + ' mag; se cuenta ±' + f(CERO_V, 2));
[1, 2].forEach(function (p, i) {
  var ent1 = modelo(p) / (sigmaH * (p === 1 ? pob.S1(BORDE) : pob.S2(BORDE)));
  console.log(NOM[i] + ': el tramo lleva el ' + f(100 * ent1, 1) + ' % de lo que hay bajo el borde; 2σ ' + f(2 * sig[i]) + ', cero ' + f(cero[i]) + '; pasa si q está entre ' +
    f(BANDA[0] / ((1 - 2 * sig[i]) * (1 - cero[i]))) + ' y ' + f(BANDA[1] / ((1 + 2 * sig[i]) * (1 + cero[i]))));
});
var filasC;
if (DISENO) {
  console.log('\n## Casos malos (solo modelo): q esperado y lectura');
  var cD = function (m, r) { return pob.completitud(m, r, 20, 'dr4'); };
  [1, 2].forEach(function (p, i) {
    var cat = 1 - integral(R0, R1, function (r) { return pob.sigma(r) * (pob.velo(r, p, cD, J.MCUT) - pob.velo(r, p, cD, FONDO)); }) / integral(R0, R1, function (r) { return velo(r, p) - velo(r, p, FONDO); });
    [['modelo perfecto', 1], ['modelo ×1,1', 1 / 1.1], ['modelo ×0,9', 1 / 0.9], ['modelo ×2', 0.5], ['doble conteo: no se quitan las filas de V > borde', 1 / (1 + cat)],
     ['hueco: se quitan las filas y el velo lleva (1 − c)', 1 / (1 - cat)]].forEach(function (c) {
      console.log(NOM[i] + ' · ' + c[0].padEnd(52) + 'q = ' + f(c[1]) + '  ' + lectura(c[1], sig[i], cero[i]).estado); });
  });
  // Campo: la densidad de #657 (modelo_657.txt, G 17-18,5), repartida por igual en magnitud.
  var campo = [1, 2].map(function (p) { return comp.reduce(function (s, q, k) { return s + 2445 / 1.5 * PASO * zona.r.length / 12960000 * Math.pow(10, -0.4 * p * (BORDE + (k + 0.5) * PASO)); }, 0) / modelo(p); });
  console.log('Fuera de la prueba: el tramo siguiente tiene completitud ' + f(completitudHst(TRAMOS).f) + '; cobertura de Hubble en 1-2 r_h, ' + f(100 * celdas(rh, 2 * rh).cobertura, 1) + ' %');
  console.log('Estrellas de campo, si por magnitud fueran tantas como en G 17-18,5: ' + f(100 * campo[0], 2) + ' % de la luz y ' + f(100 * campo[1], 2) + ' % del grano');
  console.log('\n## Luz total: 2σ por anillo (listón de §0 ter; 0,5-8 r_h se añade)');
  console.log(conservacion(new Float64Array(7)).map(function (c) { return c.etq + ' ' + f(c.dosSigma) + (c.pot ? ' se juzga' : ''); }).join(' · '));
  // Control nulo: cúmulos inventados con Poisson por tramo de magnitud. `real`: estrellas que hay por cada una del modelo.
  var CAMPOS = 4000;
  var brill = mAp.map(function (m, k) { return [num[k], Math.pow(10, -0.4 * m), m]; }).filter(function (b) { return b[2] < BORDE; });
  brill.forEach(function (b) { b[3] = integrales.map(function (e, i) {   // la parte que DR4 trae, según la completitud del simulador
    return integral(J.ANILLOS[i] * rh, Math.min(J.ANILLOS[i + 1] * rh, pob.rtAs), function (r) { return pob.sigma(r) * cD(b[2], r); }) / e.N; }); });
  var fv = pob.velo(rh, 1, nada, J.MCUT) / pob.S1(-Infinity), nucleo = [1.218, 1.044].map(function (q) { return (q - fv) / (1 - fv); });   // q de dr4_684
  var pc = function (n) { return f(100 * n / CAMPOS, 1) + ' %'; };
  console.log('\n## Control nulo: ' + CAMPOS + ' cúmulos inventados; en cuántos pasa cada prueba');
  [['modelo perfecto', 1], ['modelo ×1,1', 1 / 1.1], ['modelo ×0,9', 1 / 0.9], ['modelo ×1,2', 1 / 1.2], ['modelo ×0,8', 1 / 0.8], ['perfecto, DR4 con huecos', 1, true], ['×1,1 y exceso en el núcleo', 1 / 1.1, false, nucleo]].forEach(function (c) {
    var ok = 0, sin = 0, solo = {};
    for (var i = 0; i < CAMPOS; i++) {
      var cat = new Float64Array(7);
      for (var a = 1; a < 7; a++) brill.forEach(function (b) { cat[a] += b[1] * poisson((c[3] && c[3][a - 1] || c[1]) * b[0] * integrales[a - 1].N * (c[2] ? b[3][a - 1] : 1)); });
      var fs2 = conservacion(cat); if (pasaConservacion(fs2)) ok++; if (pasaConservacion(fs2.slice(0, -1))) sin++;
      fs2.forEach(function (q) { if (q.pot && q.ok) solo[q.etq] = (solo[q.etq] || 0) + 1; });
    }
    var cz = [0, CERO_V, -CERO_V].map(function (d0) {
      for (var i = 0, n = 0; i < CAMPOS; i++) {
        var u = [0, 0];
        comp.forEach(function (cc, k) { var m = BORDE + (k + 0.5) * PASO, l = sigmaH * num[mAp.findIndex(function (q) { return q > BORDE; }) + k];
          var fk = cc.f + cc.sigma * normal(), h = poisson(c[1] * l * cc.f) / fk; u[0] += h * Math.pow(10, -0.4 * m); u[1] += h * Math.pow(10, -0.8 * m); });
        if ([1, 2].every(function (p) { return lectura(u[p - 1] / modelo(p) * (1 + (d0 < 0 ? -1 : 1) * (d0 ? cero[p - 1] : 0)), sig[p - 1], cero[p - 1]).estado === 'PASA'; })) n++;
      }
      return pc(n); });
    console.log(c[0].padEnd(27) + 'luz total ' + pc(ok) + ' (sin exigir 0,5-8, ' + pc(sin) + '; ' + Object.keys(solo).map(function (k) { return k + ' ' + pc(solo[k]); }).join(', ') + ') · velo ' + cz[0] + '; con la V corrida al máximo, ' + cz[1] + ' y ' + cz[2]);
  });
  return;
}

if (PRUEBA) {   // se tiran las filas de Gaia y las de Hubble bajo el borde, y entran inventadas
  gaia = inventadas(PRUEBA, -Infinity, BORDE + 1);
  hst = inventadas(PRUEBA, BORDE, FONDO).filter(function (s) { s.vg = s.m; return z() < comp[tramoDe(s.vg)].f; });
}
function tramoDe(v) { return Math.min(TRAMOS - 1, Math.max(0, Math.ceil((v - BORDE) / PASO) - 1)); }

// Las tres pruebas se calculan enteras antes de escribir ninguna: si el guion se para, no se ha visto nada.
var S = reparto(gaia), sale = ['\n## Luz total contra el modelo'], pasaC;
filasC = conservacion(luzPorAnillo(S)); pasaC = pasaConservacion(filasC);
filasC.forEach(function (c) { sale.push(c.etq.padEnd(6) + ' q ' + f(c.q) + '  2σ ' + f(c.dosSigma) + '  ' + (c.pot ? (c.ok ? 'PASA' : 'NO PASA') : 'sin potencia')); });

sale.push('\n## Velo contra Hubble');
var tramo = hst.filter(function (s) { return s.r > R0 && s.r <= R1 && s.vg > BORDE && s.vg <= FONDO && H.dentro(s); });
var velos = [1, 2].map(function (p, i) {
  var q = tramo.reduce(function (s, h) { return s + Math.pow(10, -0.4 * p * h.vg) / comp[tramoDe(h.vg)].f; }, 0) / deposito(p, zona.r, S, H.dentro), l = lectura(q, sig[i], cero[i]);
  sale.push(NOM[i] + ': Hubble / modelo = ' + f(q) + ' (de ' + f(l.inf) + ' a ' + f(l.sup) + '; tiene que caber entre ' + f(BANDA[0]) + ' y ' + f(BANDA[1]) + ')  ' + l.estado);
  return l.estado;
});
var pasaV = puertas && velos.every(function (v) { return v === 'PASA'; });

sale.push('\n## Fondo local (regla de §0 quinquies, con el velo nuevo)');
var P = J.preparar(S), v = J.FL.vecinas(P, J.RADIO), dd = J.dos(P, {}, v), tt = J.T(P, {}, v), control = J.T(P, { pasadas: 2 }, v);
P.forEach(function (s, n) { if (dd[1].vista[n] && !dd[0].vista[n]) throw new Error('signo imposible: −∞ ve una estrella que +∞ no ve; es un error del código'); });
var quieto = isFinite(dd[0].pasadas) && isFinite(dd[1].pasadas), hayControl = control > M.LISTON, pasaF = hayControl && quieto && tt <= M.LISTON;
sale.push('Pasadas: desde +∞ ' + dd[0].pasadas + '; desde −∞ ' + dd[1].pasadas + '. T = ' + f(100 * tt, 4) + ' % (listón ' + f(100 * M.LISTON, 2) + ' %); control, parar en 2: ' + f(100 * control, 4) + ' %');
sale.push(!hayControl ? 'NO SE PUEDE DECIDIR' : pasaF ? 'PASA' : 'NO PASA');

var fallos = [[pasaC, 'luz total'], [pasaV, 'velo contra Hubble'], [pasaF, 'fondo local']].filter(function (z) { return !z[0]; }).map(function (z) { return z[1]; });
sale.push('\n══ Veredicto: ' + (fallos.length ? 'NO SE PUEDE TODAVÍA — no pasa: ' + fallos.join(', ') : 'SÍ, en r ≥ 0,5 r_h de M13 (el criterio 2 es una identidad, §0)'));
console.log(sale.join('\n'));
