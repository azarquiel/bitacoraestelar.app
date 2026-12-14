/* Baja el parche PS1 g de NGC 1931 tal como lo pediría el simulador (ADR 0058
   del simulador, #798) y lo deja en JSON para scripts/spike_ngc1931_forma.py.
   Lado 6·r_e = 4,32′, salida 519 px: la del proxy en vivo para una fila sin
   textura (ps1LadoArcmin, ps1SalidaParche).
   Uso:  node scripts/spike_ngc1931_forma_bajar.js <salida.json> */
'use strict';
global.window = {};
require('../resources/js/bitacora-gaia-render.js');
require('../resources/js/bitacora-ps1.js');
var PS1 = window.BitacoraPS1;
var B = require('./lib_bajar_parche.js')(window.BitacoraGaiaRender);
var RA = 82.85563, DEC = 34.24656, RE = 43.2;
var lado = PS1.ps1LadoArcmin(RE), salida = PS1.ps1SalidaParche(lado);
B.bajar(RA, DEC, lado, salida).then(function (g) {
  require('fs').writeFileSync(process.argv[2], JSON.stringify({
    ancho: g.ancho, alto: g.alto, escalaAs: g.escalaAs, wcs: g.wcs, ladoArcmin: lado,
    salida: salida, celdasPedidas: g.celdasPedidas, celdasCosidas: g.celdasCosidas,
    cielo: PS1.ps1Cielo(g.datos, g.ancho, g.alto),
    datos: Buffer.from(new Float32Array(g.datos).buffer).toString('base64') }));
  console.log('PS1', g.ancho + 'x' + g.alto, 'lado', lado, 'salida', salida, 'celdas', g.celdasCosidas + '/' + g.celdasPedidas);
}).catch(function (e) { console.error(e.message); process.exit(1); });
