#!/usr/bin/env node
/* ADR 0069: veredicto de una apertura, leído de las salidas del arnés. No pinta nada.
     node scripts/spike_856_veredicto.js HOY LEY [N]     (varias salidas de la misma apertura, separadas por comas)
   Junta los listones que imprime harness_reflejo_pantalla_856.js (L1 con sus cinco jueces, L3, costura, sombra y
   falsos), corre el de signo (spike_856_signo.js) y añade los dos que el arnés deja sin juzgar:
   - L3 de las celdas sueltas: las de menos de 100 píxeles libres se juzgan juntas; si entre todas no llegan a 100,
     ninguno quemado cumple y alguno deja la ley sin decidir. Ninguna puede tener más de 2 quemados;
   - costura con el borde en el objeto: al poner luz debajo, el salto no sube más de 1 DN.
   Sale con 0 si cumple, 1 si no cumple, 2 si queda sin decidir y 3 si la corrida no vale: un fichero que no está, una
   celda sin pintar, dos aperturas o una celda que falta o se repite; con N, también otro número de objetos o la misma
   salida en HOY y en LEY. */
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process');
var OBJ_MIN = 10, PX_CUOTA = 100, CUOTA_MAX = 2, SALTO_MAX = 1;
var SIGNO = [['disco,cobertura,área px', '5,2,1', '1'], ['núcleo', '5', '0.728'], ['núcleo', '2', '0.905'], ['núcleo', '1', '0.967']];
function fin(texto, salida) { console.log(texto); process.exit(salida); }
process.on('uncaughtException', function (e) { fin('La corrida no vale: ' + e.message, 3); });
var F = process.argv.slice(2, 4).map(function (x) { return x.split(','); });
if (F.length !== 2 || F[0].length !== F[1].length) fin('Uso: spike_856_veredicto.js HOY[,HOY2] LEY[,LEY2] [N]', 3);
var T = F.map(function (l) { return l.map(function (f) { return fs.readFileSync(f, 'utf8'); }); });

function num(x) { return x === '—' ? null : x ? Number(x.replace(',', '.')) : NaN; }   // vacía: celda sin pintar
function celdas(textos) {
  var o = [];
  textos.forEach(function (t) {
    var cab = null;
    t.split('\n').forEach(function (l) {
      var c = l.split('|').map(function (x) { return x.trim(); }), r = {};
      if (c[1] === 'Objeto') { cab = c.indexOf('pupila') > 0 ? c : null; return; }
      if (!cab || c.length < 3 || c[1].indexOf('---') === 0) return;
      cab.forEach(function (n, i) { r[n] = c[i]; });
      o.push({ clave: [r.Objeto, r.D, r.pupila].join(', '), d: r.D, obj: r.Objeto.replace(/ \+\d.*$/, ''), luz: / \+\d/.test(r.Objeto),
        libres: num(r['libres px']), quemados: num(r['≥ 250 libres']), salto: num(r.salto) });
    });
  });
  return o;
}
var C = T.map(celdas), rotas = C[0].concat(C[1]).filter(function (x) { return isNaN(x.libres) || isNaN(x.quemados) || isNaN(x.salto); });
if (rotas.length) fin('La corrida no vale, celdas sin pintar: ' + rotas.map(function (x) { return x.clave; }).join('; '), 3);
if (!C[1].length || C[0].map(function (x) { return x.clave; }).join() !== C[1].map(function (x) { return x.clave; }).join()) fin('La corrida no vale: las dos salidas no tienen las mismas celdas', 3);
function distintos(k) { return new Set(C[1].map(function (x) { return x[k]; })).size; }
var nObj = distintos('obj');
if (distintos('d') > 1 || distintos('clave') < C[1].length || C[1].length !== 6 * nObj) fin('La corrida no vale: falta o se repite una celda, o hay dos aperturas', 3);
if (process.argv[4] && nObj !== Number(process.argv[4])) fin('La corrida no vale: son ' + nObj + ' objetos y no ' + process.argv[4], 3);
if (process.argv[4] && T[0].join() === T[1].join()) fin('La corrida no vale: HOY y LEY son la misma salida', 3);

/* Suma los «n de m» de una línea del arnés en todas las salidas de la ley. */
function cuenta(re) {
  return T[1].reduce(function (s, t, k) {
    var m = re.exec(t);
    if (!m) fin('La corrida no vale: ' + F[1][k] + ' no trae ' + re, 3);
    m[1].match(/\d+ de \d+/g).forEach(function (x, i) {
      var q = x.split(' de ').map(Number);
      s[i] = s[i] || [0, 0]; s[i][0] += q[0]; s[i][1] += q[1];
    });
    return s;
  }, []);
}
var v = [];   // listón, lo medido y si cumple: true, false o null (sin decidir)
function porObjeto(n, q) { v.push([n, q.join(' de ') + ' objetos', q[0] < q[1] ? false : q[1] < OBJ_MIN ? null : true]); }

var l = cuenta(/^(L1: \d+ de \d+ objetos juzgados\. L3: \d+ de \d+) objetos juzgados/m);
porObjeto('L1', l[0]);
cuenta(/^L1 con [^:]+: (.*) objetos juzgados/m).forEach(function (q, i) { porObjeto('L1 con ' + (i + 1) + ' DN', q); });
porObjeto('L3', l[1]);

var sueltas = C[1].filter(function (x) { return !x.luz && x.libres < PX_CUOTA && x.obj.indexOf('(sin Gaia)') < 0; });
var px = sueltas.reduce(function (s, x) { return s + x.libres; }, 0), mal = sueltas.reduce(function (s, x) { return s + x.quemados; }, 0);
v.push(['L3, celdas sueltas', mal + ' de ' + px + ' px en ' + sueltas.length + ' celdas',
  sueltas.some(function (x) { return x.quemados > CUOTA_MAX * PX_CUOTA / 100; }) ? false : !mal || (px < PX_CUOTA ? null : 100 * mal / px <= CUOTA_MAX)]);

var par = cuenta(/^Costura: (\d+ de \d+) parejas/m)[0], conBorde = {};
var exentas = (T[1].join('\n').match(/^Costura: .*$/gm) || []).join().match(/\([\d,]+ → [\d,]+\)/g) || [];
var suben = exentas.filter(function (x) { var q = x.slice(1, -1).split(' → ').map(num); return q[1] - q[0] > SALTO_MAX + 0.005; });
C[1].forEach(function (x) { if (x.salto !== null) conBorde[x.obj] = 1; });
var nBorde = Object.keys(conBorde).length;
v.push(['Costura', (par[0] + exentas.length - suben.length) + ' de ' + (par[1] + exentas.length) + ' parejas, ' + exentas.length + ' con el borde en el objeto, de ' + nBorde + ' objetos',
  par[0] < par[1] || suben.length ? false : nBorde < OBJ_MIN ? null : true]);

var limpias = cuenta(/^Sombra y falsos: (\d+ de \d+) celdas/m)[0];
v.push(['Sombra y falsos', limpias.join(' de ') + ' celdas sin ninguno', limpias[0] === limpias[1]]);

SIGNO.forEach(function (s) {
  var bien = F[0].filter(function (hoy, i) {
    return cp.spawnSync(process.execPath, [path.join(__dirname, 'spike_856_signo.js'), hoy, F[1][i], '--col', s[0], '--k', s[1], '--min', s[2]]).status === 0;
  }).length;
  v.push(['Signo: ' + s[0] + ' a ' + s[1] + ' mm, ley ≥ ' + s[2].replace('.', ',') + ' de hoy', bien + ' de ' + F[0].length + ' salidas', bien === F[0].length]);
});

console.log('| Listón | Medido | |\n|---|---|---|');
v.forEach(function (x) { console.log('| ' + [x[0], x[1], x[2] === null ? 'sin decidir' : x[2] ? 'cumple' : '**no cumple**'].join(' | ') + ' |'); });
function hay(q) { return v.some(function (x) { return x[2] === q; }); }
fin('\nVeredicto: ' + (hay(false) ? 'no cumple.' : hay(null) ? 'sin decidir.' : 'cumple.'), hay(false) ? 1 : hay(null) ? 2 : 0);
