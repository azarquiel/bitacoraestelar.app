/* Respaldo a HiPS de lib_bajar_parche (#849), sin red: https.get va falseado.
   Lo que importa es que sea OPTATIVO —gen_dso_texturas.js publica con la misma
   `bajar` y no puede sacar una textura de HiPS sin saberlo— y que un parche de
   HiPS no se quede en la caché de PS1.

   Uso:  node scripts/test_bajar_parche_respaldo.js */
'use strict';

var fs = require('fs'), os = require('os'), path = require('path'), https = require('https');
var EventEmitter = require('events');
var DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'respaldo-hips-'));
process.env.PS1_HARNESS_DIR = DIR;
process.on('exit', function () { fs.rmSync(DIR, { recursive: true, force: true }); });

global.window = {};
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/bitacora-ps1.js');
var LIB = require('./lib_bajar_parche.js'), R = window.BitacoraGaiaRender;

var fallos = 0;
function ok(c, t) { console.log((c ? '  ok    ' : '  FALLA ') + t); if (!c) fallos++; }

function fits(valor) {
  var cab = ['SIMPLE  = T', 'BITPIX  = -32', 'NAXIS   = 2', 'NAXIS1  = 2', 'NAXIS2  = 2',
             'CDELT1  = -0.01', 'CDELT2  = 0.01', 'END']
    .map(function (l) { return l.padEnd(80); }).join('').padEnd(2880);
  var d = Buffer.alloc(2880);
  for (var i = 0; i < 4; i++) d.writeFloatBE(valor, i * 4);
  return Buffer.concat([Buffer.from(cab), d]);
}

var ps1Vivo, valorHips, pedidasHips;
https.get = function (url, o, cb) {
  var estado = 200, cuerpo;
  if (url.indexOf('hips2fits') >= 0) { pedidasHips.push(url); cuerpo = fits(valorHips); }
  else if (url.indexOf('ps1filenames') >= 0) cuerpo = Buffer.from('cabecera\na b c d e f g /x.stk.g.fits\n');
  else { estado = ps1Vivo ? 200 : 400; cuerpo = fits(1); }
  var r = new EventEmitter();
  r.statusCode = estado; r.resume = function () {};
  process.nextTick(function () { cb(r); r.emit('data', cuerpo); r.emit('end'); });
  return new EventEmitter();
};

function caso(vivo, hips, opciones) {
  ps1Vivo = vivo; valorHips = hips; pedidasHips = [];
  return LIB(R, opciones).bajar(10, 20, 3, 2, 'g').then(
    function (g) { return { g: g }; }, function (e) { return { error: e.message }; });
}
var CON = { respaldoHips: true };

(async function () {
  var r = await caso(false, 7);
  ok(/ninguna celda/.test(r.error || '') && !pedidasHips.length, 'sin activarlo, PS1 caído da error y no se toca HiPS');

  r = await caso(false, 7, CON);
  ok(r.g && r.g.origen === 'hips' && r.g.datos[0] === 7, 'activado, PS1 caído da el parche de HiPS, marcado');
  ok(/DR1%2Fg&ra=10&dec=20&fov=0\.05&width=2&height=2&/.test(pedidasHips[0] || ''), 'pide el mismo campo, banda y tamaño');
  ok(fs.readdirSync(DIR).length === 0, 'el parche de HiPS no se cachea');

  r = await caso(false, NaN, CON);
  ok(/HiPS no cubre/.test(r.error || ''), 'un HiPS todo NaN no es un parche');

  r = await caso(true, 7, CON);
  ok(r.g && !r.g.origen && r.g.datos[0] === 1 && !pedidasHips.length, 'con PS1 sano manda PS1');

  console.log(fallos ? '\n' + fallos + ' FALLOS' : '\ntodo en orden.');
  process.exit(fallos ? 1 : 0);
})();
