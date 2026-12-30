#!/usr/bin/env node
/* #887 · harness_411_h2c_80mm.js juzga también las galaxias a las que el simulador da
   una isofota de tamaño 0: salen con su margen y cuentan. Se eligen por esa propiedad y no por
   nombre, porque el catálogo cambia (el #867 ya sacó una y metió otra).
   Los márgenes medidos, en simulador_ocular/docs/validacion/tenues_887.txt.

   node scripts/test_887_tenues_80mm.js */
'use strict';
var fs = require('fs'), os = require('os'), path = require('path');
var spawn = require('child_process').spawnSync;
var RAIZ = path.join(__dirname, '..');

var fallos = 0;
function ok(cond, msg) {
  if (cond) console.log('  ok   ' + msg);
  else { fallos++; console.error('  FALLA ' + msg); }
}

global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
var P = window.BitacoraPS1, todas = window.BITACORA_GALAXIAS;
function esTenue(g) {
  var gal = { reArcsec: g[4], ba: g[5], pa: g[6], magV: g[7], n: g[8], bt: g[9] };
  return !(P.ps1ThetaIntArcmin(P.ps1ComponentesSersic(gal), gal.ba) > 0);
}
var tenues = todas.filter(esTenue);
ok(tenues.length > 0, 'el catálogo tiene galaxias con isofota de tamaño 0: ' + tenues.length);

// El catálogo «viejo» es el publicado sin ellas: el arnés las ve como nuevas, y solo a ellas.
var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tenues887-')), viejo = path.join(dir, 'viejo.js');
fs.writeFileSync(viejo, 'window.BITACORA_GALAXIAS = ' +
  JSON.stringify(todas.filter(function (g) { return !esTenue(g); })) + ';\n');
function arnes(extra) {
  var r = spawn(process.execPath, [path.join(__dirname, 'harness_411_h2c_80mm.js'), viejo].concat(extra), { encoding: 'utf8' });
  if (r.error || r.stderr) throw new Error('el arnés falla: ' + (r.error || r.stderr));
  return r.stdout;
}
try {
  var con80 = arnes([]);
  ok(con80.indexOf('galaxias nuevas: ' + tenues.length + ' · sin modelo: 0\n') >= 0, 'cuentan todas y ninguna sale «sin modelo»');
  var bloque = (con80.split('isofota de tamaño 0')[1] || '').split('caso malo')[0].split('\n');
  tenues.forEach(function (g) {
    var nombre = g[0] || g[1];
    ok(bloque.some(function (l) { return l.indexOf('      ' + nombre + '  ') === 0 && /margen [+-]\d+\.\d\d dex/.test(l); }),
      nombre + ' sale con su margen');
  });
  // El prerregistro del #854 las cuenta como no vistas con 200 y 300 mm: eso no cambia.
  var alNorte = tenues.filter(function (g) { return g[3] > -30; }).length;
  ok(arnes(['300']).indexOf('galaxias nuevas: 0 de ' + alNorte + ' ') >= 0, 'con 300 mm siguen contando como no vistas (#854)');
} finally { fs.rmSync(dir, { recursive: true }); }

if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
