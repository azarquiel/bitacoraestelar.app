#!/usr/bin/env node
/* El arnés del ADR 0064 monta sus leyes sustituyendo texto del render de producción. Si ese texto
   cambia, el arnés deja de arrancar y nadie se entera hasta que hace falta (pasó con #856, visto en
   #857). Aquí solo se comprueba que cada ley se monta.

   node scripts/test_harness_niebla_velo_799.js */
'use strict';
var correr = require('child_process').spawnSync, path = require('path'), fallos = 0;
var ARNES = path.join(__dirname, 'harness_niebla_velo_799.js');
['prod', 'hoy', 'ley', 'doble', 'contraste', 'mascara', 'potencia'].forEach(function (ley) {
  var r = correr(process.execPath, ['-e', 'require(process.argv[1])', ARNES, '--ley', ley], { encoding: 'utf8' });
  if (r.status === 0) console.log('  ok   se monta --ley ' + ley);
  else { fallos++; console.error('  FALLA --ley ' + ley + ': ' + (r.stderr.match(/Error: .*/) || [r.stderr])[0]); }
});
if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
console.log('\nTodo en verde');
