/* #751, ADR 0043: coste del suelo 30 / 6,8 en NGC 1528 (estrellas fundidas) y en Almaak (hueco con y sin sep).
   node scripts/spike_751_coste.js */
global.window = {};
require(process.cwd() + '/resources/js/bitacora-gaia-render.js');
var R = window.BitacoraGaiaRender, C = R.config, SIZE = 720;
var J = JSON.parse(require('fs').readFileSync(process.cwd() + '/simulador_ocular/docs/validacion/ngc1528_gaia_751.json'));
var n = J.metadata.map(function (m) { return m.name; });
var iR = n.indexOf('ra'), iD = n.indexOf('dec'), iG = n.indexOf('phot_g_mean_mag');
var ra0 = 63.83, de0 = 51.21;
function medir(eq, gmax) {
  var pxs = eq.size / (eq.arcmin * 60);
  var st = J.data.filter(function (r) { return r[iG] != null && r[iG] <= gmax; }).map(function (r) {
    var x = (r[iR] - ra0) * Math.cos(de0 * Math.PI / 180) * 3600 * pxs, y = (r[iD] - de0) * 3600 * pxs;
    return { x: x, y: y, R: R.radioEstrella({ g: r[iG], mlim: eq.mlim, apertura: eq.D, arcmin: eq.arcmin, size: eq.size, afov: eq.afov }) };
  }).filter(function (s) { return Math.hypot(s.x, s.y) < eq.size / 2; });
  var fus = 0;
  st.forEach(function (a, i) { if (st.some(function (b, j) { return j !== i && Math.hypot(a.x - b.x, a.y - b.y) < a.R + b.R; })) fus++; });
  return st.length + ' estrellas, fundidas ' + fus + ' (' + (100 * fus / st.length).toFixed(1) + ' %)';
}
var EQ = [{ n: '457/136×', D: 457, arcmin: 72 / (1900 / 14) * 60, afov: 72, size: 720, mlim: 15.98 },
          { n: '200/48×', D: 200, arcmin: 68 / 48 * 60, afov: 68, size: 720, mlim: 14.2 }];
[[24, 6.0], [26, 6.2], [28, 6.5], [30, 6.8], [32, 7.0], [36, 7.5], [40, 8.0]].forEach(function (v) {
  C.radioSueloMag = v[0]; C.radioSueloMax = v[1];
  console.log(v.join('/') + '  ' + EQ.map(function (e) { return e.n + ' ' + medir(e, e.mlim); }).join('   '));
});
function eq(D, F, oc, afov) { var M = F / oc; return { apertura: D, arcmin: afov / M * 60, afov: afov, diam: 560 * Math.min(1, afov / 110) }; }
function par(e, sep, g1, g2, conSep) {
  var r = function (g) { return R.radioEstrella({ g: g, mlim: 13, apertura: e.apertura, arcmin: e.arcmin, afov: e.afov, size: SIZE, sep: conSep ? sep : null }); };
  var k = e.diam / SIZE, sepPx = sep / 3600 * SIZE / (e.arcmin / 60);
  return ((sepPx - r(g1) - r(g2)) * k).toFixed(2);
}
C.radioSueloMag = 24; C.radioSueloMax = 6.0;
var al = eq(114, 1500, 4.5, 72), al2 = eq(200, 1200, 9, 68);
[[24,6],[26,6.2],[28,6.5],[30,6.8],[32,7],[36,7.5],[40,8]].forEach(function (v) {
  C.radioSueloMag = v[0]; C.radioSueloMax = v[1];
  console.log(v.join('/') + '  Almaak 114/333× sin sep hueco ' + par(al, 9.6, 2.3, 5.0, false) + ' con sep ' + par(al, 9.6, 2.3, 5.0, true) + ' | 200/133× sin sep ' + par(al2, 9.6, 2.3, 5.0, false));
});
