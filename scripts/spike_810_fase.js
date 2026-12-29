#!/usr/bin/env node
'use strict';
/* #810: Σ de pantalla con la fase subpíxel, en % y en magnitudes (H.faseMag del arnés;
   simulador_ocular/docs/adr/0061-la-capa-de-estrellas-se-rasteriza-por-area.md § Enmienda #810).

   node scripts/spike_810_fase.js ticket  [--render <bitacora-gaia-render.js>]   las 40 celdas del ticket
   node scripts/spike_810_fase.js ciegas  [--render ...]                         celdas que no eligieron el listón
   --render mide otro render, p. ej. el de main: git show <sha>:resources/js/bitacora-gaia-render.js
   --lienzo mide el rasterizado antiguo (rasterArea: false), caso malo; --sin8, la salida de pintarFot sin redondear a 8 bits */
var H = require('./harness_auditoria_estrellas.js'), fs = require('fs');
var EXTRAS = process.argv.filter(function (x) { return x === '--lienzo' || x === '--sin8'; });
var CONJUNTOS = {
  ticket: [[10, 0], [12.5, 0], [8, 1], [9.5, 1]],
  ciegas: [[7, 0], [8.5, 0], [9, 0], [10.5, 0], [11, 0], [11.5, 0], [12, 0], [7, 1], [8.5, 1], [9, 1]]   // con araña, g < 10: desde ahí no hay espigas
};
var modo = process.argv[2], k = process.argv.indexOf('--render'), ruta = k > 0 ? process.argv[k + 1] : null;
if (!CONJUNTOS[modo] && modo !== 'celda') { console.error('uso: node scripts/spike_810_fase.js ticket|ciegas [--render ruta]'); process.exit(2); }

if (modo === 'celda') {
  if (ruta) {
    var R = global.window.BitacoraGaiaRender;
    delete global.window.BitacoraGaiaRender;
    (0, eval)(fs.readFileSync(ruta, 'utf8'));
    Object.assign(R, global.window.BitacoraGaiaRender);   // el arnés ya guardó la referencia al módulo
  }
  var a = process.argv.slice(3, 6).map(Number), f;
  var op = { g: a[0], fe: a[1], arana: !!a[2] };
  if (EXTRAS.indexOf('--lienzo') >= 0) op.rasterArea = false;
  if (EXTRAS.indexOf('--sin8') >= 0) op.salida8 = false;
  try { f = H.faseMag(op); } catch (e) { f = { error: e.message }; }
  console.log(JSON.stringify(f));
} else {
  var cola = [];
  CONJUNTOS[modo].forEach(function (c) { H.OCULARES.forEach(function (fe) { cola.push([c[0], fe, c[1]]); }); });
  var filas = cola.map(function () { return null; }), i = 0, hechas = 0;
  var siguiente = function () {
    if (i >= cola.length) return;
    var n = i++;
    require('child_process').execFile(process.execPath, [__filename, 'celda'].concat(cola[n], EXTRAS, ruta ? ['--render', ruta] : []), function (error, salida) {
      if (error) throw error;
      filas[n] = JSON.parse(salida);
      if (++hechas === cola.length) informe();
      siguiente();
    });
  };
  for (var p = 0; p < 4; p++) siguiente();
}

function informe() {
  console.log('| g | f_e | araña | ΣF (%) | Σ pantalla (%) | Σ media (DN) | máx − mín (DN) | 3σ redondeo (DN) | % por 0,1 mag | mag |\n|' + ' --- |'.repeat(10));
  var x = { juzgadas: 0, mag: 0, pct: 0, F: 0, dn: 0, sin: [], porFila: {}, largo: [0, 0] };
  filas.forEach(function (f, n) {
    var c = cola[n], nombre = 'g ' + c[0] + ' / f_e ' + c[1] + (c[2] ? ' con araña' : '');
    if (f.error) { x.sin.push(nombre + ': ' + f.error); return; }
    var v = H.cumpleFase(f), juzga = v.enMag, fila = 'g ' + c[0] + (c[2] ? ' con araña' : '');
    x.porFila[fila] = (x.porFila[fila] || 0) + juzga;
    console.log('| ' + [c[0], c[1], c[2] ? 'sí' : 'no', f.F.toFixed(3), f.P.toFixed(2), f.media.toFixed(0), f.dn.toFixed(1), f.topeDN.toFixed(1), (10 * f.pend).toFixed(2), juzga ? f.mag.toFixed(3) : '—'].join(' | ') + ' |');
    if (Math.abs(f.F) > 2) x.F++;
    if (Math.abs(f.P) > 2) x.pct++;
    if (juzga) { x.juzgadas++; if (!v.ok) x.mag++; if (c[1] >= 6) { x.largo[0] += !v.ok; x.largo[1]++; } }
    else if (!v.ok) x.dn++;
    if (!juzga) x.sin.push(nombre + ': ' + f.dn.toFixed(1) + ' DN, tope ' + f.topeDN.toFixed(1));
  });
  console.log('\n' + cola.length + ' celdas; ' + x.juzgadas + ' juzgadas en magnitudes, ' + x.mag + ' pasan de 0,1 mag; ' + x.pct + ' pasan del 2 % en pantalla; ' + x.F + ' pasan del 2 % en ΣF.');
  console.log('Con f_e ≥ 6 pasan de 0,1 mag ' + x.largo[0] + ' de ' + x.largo[1] + '. Pasan del tope en DN: ' + x.dn + '. Juzgadas en magnitudes por fila: ' +
    Object.keys(x.porFila).map(function (f) { return f + ', ' + x.porFila[f]; }).join('; ') + '.');
  if (x.sin.length) console.log('Sin equivalencia en magnitudes: ' + x.sin.join('; ') + '.');
}
