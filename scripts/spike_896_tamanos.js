#!/usr/bin/env node
/* #896: qué objetos cambian de tamaño al comparar con el brillo del centro y no con el del
   radio efectivo, y qué margen H2c les queda. Compara dos versiones de bitacora-ps1.js.
   Salida guardada en simulador_ocular/docs/validacion/tamano_centro_896.txt

   git show ae59fb6:resources/js/bitacora-ps1.js > .tmp/ps1_antes.js
   node scripts/spike_896_tamanos.js .tmp/ps1_antes.js */
'use strict';
var path = require('path'), RAIZ = path.join(__dirname, '..');
var AUMENTOS = [13, 20, 30, 40, 60, 80, 100, 120, 160], CIELOS = [21.0, 21.5, 22.0];   // las 27 de harness_411_h2c_80mm.js

function medir(ps1) {
  global.window = {};
  [path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'), path.resolve(ps1),
   path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'),
   path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js')
  ].forEach(function (m) { delete require.cache[require.resolve(m)]; require(m); });
  var R = window.BitacoraGaiaRender, P = window.BitacoraPS1, nGal = window.BITACORA_GALAXIAS.length;
  return P.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS).map(function (g, i) {
    var gal = { reArcsec: g[4], ba: g[5], pa: g[6], magV: g[7], n: g[8], bt: g[9], clase: g[12] || '' };
    var comps = P.ps1ComponentesSersic(gal), th = P.ps1ThetaIntDeGal(gal, comps), mu = P.ps1MedidasHalo(gal, comps).muProm;
    return {
      nombre: g[0] || g[1], clase: i < nGal ? 'galaxia' : gal.clase, th: th, n: comps.length,
      r25: P.ps1MedidasHalo(gal, comps).aArcmin * 30, halo: P.ps1RadioHaloAs(comps),
      margen: function (D) {
        var m = -Infinity;
        AUMENTOS.forEach(function (M) { CIELOS.forEach(function (sqm) {
          var c = R.ctxFotometrico({ pupilaSalida: 80 / M, pupilaOjo: 7, sqm: sqm, aumentos: M * D / 80 }, th);
          m = Math.max(m, 0.4 * (R.sbUmbralContraste(c) - mu));
        }); });
        return m;
      }
    };
  });
}
var antes = medir(process.argv[2]), ahora = medir(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
function sg(x) { return isFinite(x) ? (x >= 0 ? '+' : '') + x.toFixed(2) : '—'; }

['galaxia', 'resto'].forEach(function (que) {
  var idx = antes.map(function (a, i) { return i; }).filter(function (i) { return (antes[i].clase === 'galaxia') === (que === 'galaxia'); });
  var cambia = function (k) { return idx.filter(function (i) { return antes[i][k] !== ahora[i][k]; }); };
  var th = cambia('th'), crecen = th.filter(function (i) { return antes[i].th > 0; });
  var razones = crecen.map(function (i) { return ahora[i].th / antes[i].th; }).sort(function (a, b) { return a - b; });
  console.log((que === 'galaxia' ? 'Galaxias' : 'Nebulosas') + ': ' + idx.length);
  console.log('  cambian de tamaño: ' + th.length + '; de 0 a tener tamaño: ' + (th.length - crecen.length) +
    (razones.length ? '; las otras ' + razones.length + ', mediana ×' + razones[razones.length >> 1].toFixed(2) +
      ' y máximo ×' + razones[razones.length - 1].toFixed(2) + ', mínimo ×' + razones[0].toFixed(4) : ''));
  console.log('  siguen con tamaño 0: ' + idx.filter(function (i) { return !(ahora[i].th > 0); }).length);
  console.log('  ganan un componente a 28,5: ' + cambia('n').length + '; de ellas, crece el radio del halo: ' + cambia('halo').length +
    '; de ninguno a alguno: ' + cambia('n').filter(function (i) { return !antes[i].n; }).length);
  [80, 200, 300].forEach(function (D) {
    var cruzan = crecen.filter(function (i) { return (antes[i].margen(D) > 0) !== (ahora[i].margen(D) > 0); });
    var d = crecen.map(function (i) { return ahora[i].margen(D) - antes[i].margen(D); }).sort(function (a, b) { return a - b; });
    if (d.length) console.log('  las otras ' + d.length + ' con ' + D + ' mm: el margen se mueve de ' + sg(d[0]) + ' a ' + sg(d[d.length - 1]) +
      ' dex (mediana ' + sg(d[d.length >> 1]) + '); cruzan el umbral ' + cruzan.length +
      cruzan.map(function (i) { return ', ' + ahora[i].nombre + ' ' + sg(antes[i].margen(D)) + ' a ' + sg(ahora[i].margen(D)); }).join(''));
  });
  console.log('  las que pasan de 0 a tener tamaño: r25 · θint · margen H2c con 80, 200 y 300 mm');
  th.filter(function (i) { return !(antes[i].th > 0); }).forEach(function (i) {
    var a = ahora[i];
    console.log('    ' + (a.nombre + '            ').slice(0, 12) + ('   ' + a.r25.toFixed(0)).slice(-4) + '″  ' + a.th.toFixed(2) + '′  ' +
      [80, 200, 300].map(function (D) { return sg(a.margen(D)); }).join('  '));
  });
});
