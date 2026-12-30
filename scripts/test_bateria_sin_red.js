#!/usr/bin/env node
/* `bateria.js --rapida` cierra la red a los tests que lanza (#903). Este test se
   lanza a sí mismo desde la batería y ahí intenta abrir una conexión: tiene que
   denegarla node, no fallar porque no conteste nadie.

   Uso:  node scripts/test_bateria_sin_red.js */
'use strict';

if (process.env.SONDA_SIN_RED) {
  require('net').connect(9, '127.0.0.1').on('error', function (e) {
    console.log(e.code);
    process.exit(e.code === 'ERR_ACCESS_DENIED' ? 0 : 1);
  });
} else {
  var r = require('child_process').spawnSync(process.execPath,
    [require('path').join(__dirname, 'bateria.js'), '--rapida', '--solo', 'test_bateria_sin_red.js'],
    { env: Object.assign({}, process.env, { SONDA_SIN_RED: '1' }), encoding: 'utf8' });
  console.log(r.status === 0 ? '  ok   --rapida deniega la red a sus tests'
                             : '  FALLA --rapida deja salir a la red\n' + r.stdout + r.stderr);
  process.exit(r.status === 0 ? 0 : 1);
}
