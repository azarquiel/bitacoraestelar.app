#!/usr/bin/env node
/* #737 · Guarda fuera de M13 y M5: ¿el modelo de c con un k de DR4 predice en el
   núcleo más completitud de la que DR4 mide? Prerregistro: ADR 0053.

   Celdas: las de dr4_722/medida.txt (núcleo r ≤ 0,25 r_h, G 16-17 y 17-18, DR4,
   N_HST ≥ 100), con la cadena de spike_684_k sin tocar. Solo mide: no ajusta.

   node scripts/spike_737_guarda.js [--k 1,30,50,75]   (por defecto la rejilla del ADR)
   Salida versionada: simulador_ocular/docs/validacion/dr4_737/guarda.txt

   Regla (ADR 0053, guarda): sobrepredice si modelo − medida > 10 puntos en alguna celda. */
'use strict';
var fs = require('fs'), path = require('path'), os = require('os');
var K = require('./spike_684_k.js');
var C = global.window.BitacoraCumulos;

var UMBRAL = 10;   // puntos, el de ADR 0050, con el signo contrario
var DIR = path.join(__dirname, '../simulador_ocular/docs/validacion/dr4_722');
var HST = path.join(os.homedir(), 'datos-externos/hst722');
var MEDIBLES = ['ngc0104', 'ngc0362', 'ngc2808', 'ngc5272', 'ngc5904', 'ngc6341', 'ngc6388',
                'ngc6397', 'ngc6441', 'ngc6541', 'ngc6715', 'ngc7078', 'ngc7089'];   // los 13 de medida.txt
var i = process.argv.indexOf('--k');
var REJILLA = i > 0 ? process.argv[i + 1].split(',').map(Number) : [1, 10, 20, 30, 40, 50, 55, 60, 65, 70, 75];

var CAMPOS = JSON.parse(fs.readFileSync(path.join(DIR, 'campos.json'), 'utf8'));
var celdas = [];
MEDIBLES.forEach(function (id) {
  var e = CAMPOS[id];
  var fila = global.window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === e.harris; })[0];
  var campo = { c: { harris: e.harris, ra: e.ra, dec: e.dec, rhAs: fila[5] * 60, hst: path.join(HST, id + '.zpt') },
                cono: function (rel) { return path.join(DIR, id + '_' + rel + '.csv'); } };
  K.celdas(id, 'dr3', campo);   // llena el alineado de la caché, como spike_722
  K.celdas(id, 'dr4', campo).forEach(function (cel) { if (cel.g[0] <= 17) celdas.push({ harris: e.harris, cel: cel }); });
});

function f1(x) { return x.toFixed(1).replace('.', ','); }
console.log('Guarda de #737 (ADR 0053): modelo(k) − medida DR4 en el núcleo, puntos. Sobrepredice si > ' + UMBRAL + '.');
var M = K.M;   // ADR 0054: con --modo, columna M10 (la tabla del modo) y M10_DR4 real del núcleo
console.log('   cúmulo     celda  N_HST  medida ' + REJILLA.map(function (k) { return ('k=' + k).padStart(7); }).join('') +
            (M.modo ? '  M10 ' + M.modo + '  M10_DR4(≤0,25)' : ''));
var peorM10 = -Infinity, peorM10Ind = -Infinity;
var peor = REJILLA.map(function () { return -Infinity; }), peorInd = peor.slice();
var JUICIO = ['NGC 5904', 'NGC 6397'];   // M5 juzga y NGC 6397 informa (ADR 0053): no son controles independientes
celdas.forEach(function (x) {
  var s = '   ' + x.harris.padEnd(9) + '  ' + x.cel.g.join('-') + String(x.cel.n).padStart(7) + '  ' + f1(100 * x.cel.obs).padStart(6) + ' ';
  REJILLA.forEach(function (k, j) {
    var d = 100 * (K.modelo(x.cel, k) - x.cel.obs);
    peor[j] = Math.max(peor[j], d);
    if (JUICIO.indexOf(x.harris) < 0) peorInd[j] = Math.max(peorInd[j], d);
    s += f1(d).padStart(7);
  });
  if (M.modo) {
    var dm = 100 * (K.modelo(x.cel, K.K_DR3, true) - x.cel.obs), m10 = M.m10Min(x.harris, 'dr4', 0.25);
    peorM10 = Math.max(peorM10, dm);
    if (JUICIO.indexOf(x.harris) < 0) peorM10Ind = Math.max(peorM10Ind, dm);
    s += f1(dm).padStart(9 + M.modo.length) + '  ' + (m10 == null ? 'sin tabla' : f1(m10) + (m10 < 17.5 ? ' escala no verificada' : ''));
  }
  console.log(s);
});
console.log('   peor                              ' + peor.map(function (d) { return f1(d).padStart(7); }).join(''));
console.log('   peor sin M5 ni NGC 6397           ' + peorInd.map(function (d) { return f1(d).padStart(7); }).join(''));
console.log('   veredicto (los 11, el que vale)   ' + peorInd.map(function (d) { return (d > UMBRAL ? 'NO' : 'pasa').padStart(7); }).join(''));
console.log('   veredicto con los 13 (informa)    ' + peor.map(function (d) { return (d > UMBRAL ? 'NO' : 'pasa').padStart(7); }).join(''));
if (M.modo) console.log('ADR 0054 · criterio 3b · modo ' + M.modo + ': peor modelo − medida sin M5 ni NGC 6397 ' + f1(peorM10Ind) +
                        ' (con los 13 ' + f1(peorM10) + '), > ' + UMBRAL + ' suspende: ' + (peorM10Ind > UMBRAL ? 'SUSPENDE' : 'pasa'));
