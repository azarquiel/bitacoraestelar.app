/* #751, ADR 0043: cocientes de radio gN / g13 en el campo típico de la sección 11
   de test_estrella_fisica.js (200 mm, 1200 mm, ocular 9 mm de 100°), para cada par
   radioSueloMag / radioSueloMax.  node scripts/spike_751_s11.js > simulador_ocular/docs/validacion/s11_751.txt */
global.window = {}; require(__dirname + '/../resources/js/bitacora-gaia-render.js');
var R = window.BitacoraGaiaRender, C = R.config, SIZE = 720;
var M = 1200 / 9, eq = { apertura: 200, arcmin: 100 / M * 60, afov: 100 };
function r(g) { return R.radioEstrella({ arcmin: eq.arcmin, afov: eq.afov, apertura: 200, size: SIZE, g: g }); }
var G = [2, 4, 5, 6, 7, 8, 9];
console.log('| Mag / Max | ' + G.map(function (g) { return 'g' + g + '/g13'; }).join(' | ') + ' |');
[[24,6],[26,6.2],[28,6.5],[29,6.8],[30,6.8],[31,6.8],[32,7],[34,6.8],[36,6.8],[40,6.8],[60,6.8],[40,8],[24,6.8],[30,8],[30,6]].forEach(function (v) {
  C.radioSueloMag = v[0]; C.radioSueloMax = v[1];
  console.log('| ' + v.join(' / ') + ' | ' + G.map(function (g) { return (r(g) / r(13)).toFixed(3); }).join(' | ') + ' |');
});
