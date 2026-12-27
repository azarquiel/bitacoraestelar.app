/* Reserva del ADR 0069 (#856), por regla fija y solo con el catálogo: fuera del manifiesto de texturas, dentro de PS1,
   nadie más del catálogo con imagen en el campo mayor (78', D 200 y 5 mm), y las más brillantes en V de cada clase.
   Imprime: nombre, clase, csv de Gaia, consulta del parche y ADQL. No pinta ni mide nada. */
var path = require('path'), RAIZ = path.join(__dirname, '..');
global.window = { location: { hostname: '' } };
['resources/js/bitacora-gaia-color.js', 'resources/js/bitacora-gaia-render.js', 'resources/js/bitacora-ps1.js'].concat(['galaxias', 'nebulosas', 'dso-texturas'].map(function (x) { return 'simulador_ocular/resources/js/' + x + '-datos.js'; })).forEach(function (f) { require(path.join(RAIZ, f)); });
var P = window.BitacoraPS1, T = {}, prof = P.mascaraProf || P.cfg.mascaraProf, CUOTA = { gal: 10, PN: 8, HII: 2 };
if (!(prof > 0)) throw new Error('sin mascaraProf');
window.BITACORA_DSO_TEXTURAS.forEach(function (t) { T[t[0]] = t[1]; });
var C = P.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS).filter(function (g) { return g[3] > P.cfg.decMin && P.ps1CabeEnParche(g) && T[g[0]] !== 'fila'; });
var solas = C.filter(function (g) { return !T[g[0]] && P.ps1GalaxiasDelCampo(C, g[2], g[3], 78).length === 1; });
Object.keys(CUOTA).forEach(function (c) {
  solas.filter(function (g) { return (g[12] || 'gal') === c; }).sort(function (a, b) { return a[7] - b[7]; }).slice(0, CUOTA[c]).forEach(function (g) {
    var l = P.ps1LadoDeFila(g), r = Math.min(0.25, l * 0.75 / 60);
    console.log([g[0], c, g[0].replace(/ /g, '').toLowerCase(), 'ra=' + g[2].toFixed(5) + '&dec=' + g[3].toFixed(5) + '&lado=' + l.toFixed(2) + '&salida=' + P.ps1SalidaParche(l) + '&banda=' + P.cfg.banda,
      'SELECT TOP 175000 ra, dec, phot_g_mean_mag FROM gaiadr4.gaia_source WHERE phot_g_mean_mag <= ' + prof + " AND 1=CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS', " + g[2] + ', ' + g[3] + ', ' + r + ')) ORDER BY phot_g_mean_mag'].join('\t'));
  });
});
