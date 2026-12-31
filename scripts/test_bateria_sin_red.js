#!/usr/bin/env node
/* `bateria.js --rapida` cierra la red a los tests que lanza (#903), y si este
   node no sabe cerrarla, para al empezar y dice cuál hace falta (#911). Este test
   se lanza a sí mismo desde la batería y ahí intenta abrir una conexión: tiene
   que denegarla node, no fallar porque no conteste nadie.

   Uso:  node scripts/test_bateria_sin_red.js */
'use strict';

if (process.env.SONDA_SIN_RED) {
  require('net').connect(9, '127.0.0.1').on('error', function (e) {
    console.log(e.code);
    process.exit(e.code === 'ERR_ACCESS_DENIED' ? 0 : 1);
  });
} else {
  var fallos = 0;
  var bateria = JSON.stringify(require('path').join(__dirname, 'bateria.js'));
  var rapida = function (previo) {
    return require('child_process').spawnSync(process.execPath,
      ['-e', previo + 'process.argv = ["node", ' + bateria + ', "--rapida", "--solo", "test_bateria_sin_red.js"];'
        + 'require(' + bateria + ');'],
      { env: Object.assign({}, process.env, { SONDA_SIN_RED: '1' }), encoding: 'utf8' });
  };
  var comprobar = function (ok, bien, mal, r) {
    if (!ok) fallos++;
    console.log(ok ? '  ok   ' + bien : '  FALLA ' + mal + '\n' + r.stdout + r.stderr);
  };

  // CI solo tiene un node que sí sabe: se le quita la opción de la lista.
  var r = rapida('Object.defineProperty(process, "allowedNodeEnvironmentFlags", { value: new Set() });');
  comprobar(r.status === 1 && r.stdout === '' && r.stderr.indexOf('Node 26') >= 0
              && r.stderr.indexOf(process.version) >= 0,
    'sin --allow-net, --rapida para al empezar y dice qué Node hace falta y cuál hay',
    'sin --allow-net, --rapida no para al empezar diciendo qué Node hace falta y cuál hay', r);

  if (process.allowedNodeEnvironmentFlags.has('--allow-net')) {
    r = rapida('');
    comprobar(r.status === 0, '--rapida deniega la red a sus tests', '--rapida deja salir a la red', r);
  } else {
    console.log('  --   la red cerrada no se comprueba: Node ' + process.version + ' no tiene --allow-net');
  }
  process.exit(fallos ? 1 : 0);
}
