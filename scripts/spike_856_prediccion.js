#!/usr/bin/env node
/* ADR 0068: brillo medio dentro de r_e que da la fórmula de cada ley, sin pintar nada.
     node scripts/spike_856_prediccion.js [--salida f]
   x = brillo superficial medio en r_e sobre el cielo, SQM 21, T 0,9, D 200 mm. «hoy» es
   la ley servida sin su realce de detalle, que depende del entorno de cada píxel. La
   penúltima fila da la x a la que un píxel llega a 250 DN con la ley. La última, lo menos
   que puede valer un píxel con la ley entre lo que vale hoy: el caso peor es un punto
   sobre el cielo, donde el realce de hoy suma la mitad de lo que pasa de 12 DN. «punto»
   es ese mismo cociente, a 5 mm, con la x del objeto. */
'use strict';
var fs = require('fs'), path = require('path'), RAIZ = path.join(__dirname, '..');
global.window = { location: { hostname: '' } };
['resources/js/bitacora-gaia-color.js', 'resources/js/bitacora-gaia-render.js', 'resources/js/bitacora-ps1.js']
  .concat(['galaxias', 'nebulosas', 'dso-texturas'].map(function (x) { return 'simulador_ocular/resources/js/' + x + '-datos.js'; }))
  .forEach(function (f) { require(path.join(RAIZ, f)); });
var R = window.BitacoraGaiaRender, n = {}, i = process.argv.indexOf('--salida');
require('./lib_banco_dso.js')(R).banco().objetos.forEach(function (o) { n[o.nombre] = o.gal; });
function dn(L) { L = Math.min(1, L); return Math.round(255 * (L <= 0.0031308 ? 12.92 * L : 1.055 * Math.pow(L, 1 / 2.4) - 0.055)); }
/* Un punto de contraste x sobre el cielo: ley entre hoy, con el realce de hoy al máximo. */
function punto(x, k) {
  var Lb = lb(k), h = dn(Lb + 2 * x * Lb);
  return dn(Lb + x * (Lb + 0.01)) / Math.min(255, h + 0.5 * Math.max(0, h - dn(Lb) - 12));
}
/* Las dos leyes suman a Fcielo, no a FcieloPintado: su suelo solo sube el fondo, a 1 mm. */
function lb(k) {
  var f = R.ctxFotometrico({ pupilaSalida: k, pupilaOjo: 7, sqm: 21, transmision: 0.9, aumentos: 200 / k, perceptual: true });
  return f.Fcielo * f.dim * f.T / Math.pow(10, -0.4 * R.fot.SB_CIELO_BLANCO);
}
var txt = '| Objeto | x | 5 mm hoy sin realce / ley | 2 mm | 1 mm | px en r_e a 5 / 2 / 1 mm | punto |\n|---|---|---|---|---|---|---|\n' +
  ['NGC7026', 'NGC6543', 'NGC 3310', 'NGC2023', 'NGC 404', 'NGC 4374', 'NGC6853', 'NGC 3377', 'NGC 4486', 'NGC 4125',
    'NGC3587', 'NGC 205', 'NGC7293', 'NGC1360', 'NGC7662', 'NGC6720'].map(function (o) {
    var g = n[o], re = g.reArcsec, q = g.ba || g.q || 1, px = [];
    var x = Math.pow(10, -0.4 * (g.magV + 2.5 * Math.log10(2 * Math.PI * re * re * q) - 21));
    var c = [5, 2, 1].map(function (k) {
      var Lb = lb(k);
      px.push(Math.round(Math.PI * q * Math.pow(re / 3600 * 720 / (52 / (200 / k)), 2)));
      return dn(Lb + 2 * x * Lb) + ' / ' + dn(Lb + x * (Lb + 0.01));
    });
    return '| ' + [o, x.toFixed(1).replace('.', ',')].concat(c, px.join(' / '), punto(x, 5).toFixed(2).replace('.', ',')).join(' | ') + ' |';
  }).join('\n') + '\n| x a 250 DN | |' + [5, 2, 1].map(function (k) {
    return ' ' + ((Math.pow((250 / 255 + 0.055) / 1.055, 2.4) - lb(k)) / (lb(k) + 0.01)).toFixed(0) + ' |';
  }).join('') + ' | |\n| ley / hoy, mínimo | |' + [5, 2, 1].map(function (k) {
    var m = Infinity;
    for (var x = 0.01; x < 1000; x *= 1.01) m = Math.min(m, punto(x, k));
    return ' ' + m.toFixed(2).replace('.', ',') + ' |';
  }).join('') + ' | |\n';
if (i > 0) fs.writeFileSync(process.argv[i + 1], txt); else process.stdout.write(txt);
