#!/usr/bin/env node
/* Regiones HII sin fotometría: fuera del catálogo (ADR 0046, vía de escape; #701). Sin red.

   El ADR 0045 las metía con μ asumida = 20,0. El dueño vio NGC 1491 mucho más
   débil, y el ADR 0046 prerregistró medir su brillo en PS1 calibrado con
   galaxias. M1 falló (σ_gal 0,52 > 0,45): no hay forma medida de fijarles el
   brillo, así que salen, como en main antes del 0045. Este test impide que una
   regeneración las vuelva a meter con un brillo inventado.

   Uso:  node scripts/test_hii_mu_asumida.js */
'use strict';

var path = require('path');
global.window = {};
require(path.join(__dirname, '..', 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js'));
var NEB = window.BITACORA_NEBULOSAS;

var fallos = 0;
function ok(c, t) { console.log('  ' + (c ? 'ok  ' : 'FALLO') + '  ' + t); if (!c) fallos++; }
function esta(n) { return NEB.some(function (f) { return f[0] === n; }); }

console.log('Las 15 HII sin magnitud del ADR 0045 no están en el catálogo:');
['NGC1491', 'IC0417', 'IC1795', 'IC1871', 'IC2144', 'IC2162', 'IC4591', 'IC4954', 'NGC2359',
 'NGC0281', 'NGC1432', 'IC5068', 'IC2599', 'NGC2736', 'NGC3576'].forEach(function (n) {
  ok(!esta(n), n);
});
console.log('Ni los nudos HII de otras galaxias:');
['NGC0604', 'NGC0595', 'IC0135'].forEach(function (n) { ok(!esta(n), n); });
console.log('Las HII con magnitud de catálogo siguen:');
['NGC7635', 'NGC6888', 'NGC1982'].forEach(function (n) { ok(esta(n), n); });

console.log('\n' + (fallos ? 'FALLOS: ' + fallos : 'todo en orden.'));
process.exit(fallos ? 1 : 0);
