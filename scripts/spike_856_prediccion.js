#!/usr/bin/env node
/* ADR 0068 y 0069: brillo medio dentro de r_e que da la fórmula de cada ley, sin pintar nada.
     node scripts/spike_856_prediccion.js [--0069] [--salida f]
   x = brillo superficial medio en r_e sobre el cielo, SQM 21, T 0,9, D 200 mm. «hoy» es
   la ley servida sin su realce de detalle, que depende del entorno de cada píxel. La
   penúltima fila da la x a la que un píxel llega a 250 DN con la ley. La última, lo menos
   que puede valer un píxel con la ley entre lo que vale hoy: el caso peor es un punto
   sobre el cielo, donde el realce de hoy suma la mitad de lo que pasa de 12 DN. «punto»
   es ese mismo cociente, a 5 mm, con la x del objeto.

   `--0069`: la reserva y la ley de ese ADR. Su realce también aclara el parche, así que las
   columnas van sin él en las dos leyes, y se suma a las dos en «punto», en la x que llega a
   250 DN y en el mínimo. Ese mínimo vale para cualquier entorno (ver `minimo`). La última tabla
   da la luz de la estrella más brillante a menos de 0,3' del centro entre la del objeto. */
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
function lb(k, sqm) {
  var f = R.ctxFotometrico({ pupilaSalida: k, pupilaOjo: 7, sqm: sqm || 21, transmision: 0.9, aumentos: 200 / k, perceptual: true });
  return f.Fcielo * f.dim * f.T / Math.pow(10, -0.4 * R.fot.SB_CIELO_BLANCO);
}
function com(x, n) { return x.toFixed(n).replace('.', ','); }
function contraste(g) {
  var re = g.reArcsec, q = g.ba || g.q || 1;
  return { q: q, re: re, x: Math.pow(10, -0.4 * (g.magV + 2.5 * Math.log10(2 * Math.PI * re * re * q) - 21)) };
}
if (process.argv.indexOf('--0069') > 0) { adr0069(); process.exit(0); }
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

function adr0069() {
  var B = require('./lib_banco_dso.js')(R), K = [5, 2, 1], CLARO = 0.5, UMBRAL = 12;
  B.banco().catalogo.forEach(function (g) { n[g[0]] = n[g[0]] || B.gal(g); });
  function sRGB(L) { L = Math.min(1, L); return 255 * (L <= 0.0031308 ? 12.92 * L : 1.055 * Math.pow(L, 1 / 2.4) - 0.055); }
  function enHueco(luz, hueco) { return hueco > 0 ? luz * hueco / (hueco + luz) : 0; }
  /* realceDetalle de producción, lado claro. */
  function realce(dif) { var s = dif - UMBRAL, t = Math.min(1, s / UMBRAL); return s <= 0 ? 0 : CLARO * s * t * t * (3 - 2 * t); }
  function hoy(x, L) { return sRGB(L + 2 * x * L); }
  function ley(x, L) { return sRGB(L + enHueco(x * (L + 0.01), 1 - L)); }
  function hoyR(v, entorno) { return Math.min(255, v + realce(v - entorno)); }
  function leyR(v, entorno) { return v + enHueco(realce(v - entorno), 255 - v); }
  function fila(o) {
    var c = contraste(n[o]), L5 = lb(5), px = [];
    var dns = K.map(function (k) {
      px.push(Math.round(Math.PI * c.q * Math.pow(c.re / 3600 * 720 / (52 / (200 / k)), 2)));
      return hoy(c.x, lb(k)).toFixed(0) + ' / ' + ley(c.x, lb(k)).toFixed(0);
    });
    return { x: c.x, l: '| ' + [o, com(c.x, c.x < 10 ? 2 : 0)].concat(dns, px.join(' / '), com(leyR(ley(c.x, L5), sRGB(L5)) / hoyR(hoy(c.x, L5), sRGB(L5)), 2)).join(' | ') + ' |' };
  }
  function filas(l) { return l.map(fila).sort(function (a, b) { return b.x - a.x; }).map(function (x) { return x.l; }).join('\n') + '\n'; }
  function a250(k) { for (var x = 1, L = lb(k); leyR(ley(x, L), sRGB(L)) < 250; x *= 1.002); return x.toFixed(0); }
  /* El entorno es una media de píxeles: su par (DN hoy, DN con la ley) cae en la envolvente convexa de
     la curva que recorren las x. Lo peor es su borde de arriba, con más entorno para la ley que para
     la de hoy. Se redondea hacia abajo, para no suspender a la propia fórmula. */
  function minimo(k) {
    var L = lb(k), c = [[hoy(0, L), ley(0, L)]], h = [], m = Infinity, x, e, j = 1;
    for (x = 0.001; x < 1e6; x *= 1.003) c.push([hoy(x, L), ley(x, L)]);
    c.forEach(function (p) {
      for (var a, b; h.length > 1 && (a = h[h.length - 2], b = h[h.length - 1], (b[0] - a[0]) * (p[1] - a[1]) >= (b[1] - a[1]) * (p[0] - a[0])); ) h.pop();
      h.push(p);
    });
    for (e = c[0][0]; e < 255; e += 0.25) {
      while (h[j][0] < e) j++;
      var a = h[j - 1], b = h[j], eN = a[1] + (b[1] - a[1]) * (e - a[0]) / (b[0] - a[0]);
      c.forEach(function (p) { m = Math.min(m, leyR(p[1], eN) / hoyR(p[0], e)); });
    }
    return com(Math.floor(m * 1000) / 1000, 3);
  }
  function estrella(o) {
    var g = n[o], cosd = Math.cos(g.dec * Math.PI / 180), G = Infinity;
    fs.readFileSync(path.join(__dirname, 'fixtures/gaia/gaia_' + o.replace(/ /g, '').toLowerCase() + '.csv'), 'utf8').trim().split('\n').slice(1).forEach(function (l) {
      var s = l.split(',').map(Number);
      if (Math.hypot((s[0] - g.ra) * cosd, s[1] - g.dec) * 60 < 0.3) G = Math.min(G, s[2]);
    });
    return '| ' + [o, com(g.magV, 2), G < Infinity ? com(G, 2) : '—', G < Infinity ? com(Math.pow(10, -0.4 * (G - g.magV)), 2) : '—'].join(' | ') + ' |\n';
  }
  var sal = '| Objeto | x | 5 mm hoy / ley, sin realce | 2 mm | 1 mm | px en r_e a 5 / 2 / 1 mm | punto |\n|---|---|---|---|---|---|---|\n' +
    filas(['NGC 5236', 'NGC 221', 'NGC 4736', 'NGC 2403', 'NGC 5055', 'NGC 6946', 'NGC 3521', 'NGC 247', 'NGC 185', 'IC 1613',
      'NGC1535', 'NGC2392', 'NGC7009', 'NGC6210', 'NGC0650', 'NGC1514', 'NGC3242', 'NGC6826', 'IC4591', 'NGC1491']) +
    '| ya vistos: | | | | | | |\n' + filas(['NGC7026', 'NGC6543', 'NGC7662', 'NGC6720', 'NGC 3310', 'NGC1360', 'NGC 5457', 'NGC7635']) +
    '| x a 250 DN | |' + K.map(function (k) { return ' ' + a250(k) + ' |'; }).join('') + ' | |\n' +
    '| ley / hoy, mínimo | |' + K.map(function (k) { return ' ' + minimo(k) + ' |'; }).join('') + ' | |\n' +
    '| un escalón del lienzo sobre el cielo, en contraste | |' + K.map(function (k) { return ' ' + com(escalon(lb(k)), 3) + ' |'; }).join('') + ' | |\n' +
    '| redondeo de un píxel con 0,2 cielos debajo, peor / desde qué x pasa de 1 DN | |' + K.map(function (k) { return ' ' + redondeo(lb(k)) + ' |'; }).join('') + ' | |\n' +
    '| luz del cielo en el lienzo, blanco = 1 | |' + K.map(function (k) { return ' ' + com(lb(k), 5) + ' |'; }).join('') + ' | |\n' +
    '| contraste en pantalla entre el real, sala a oscuras, hoy / ley sin comprimir | |' + K.map(function (k) { return ' 2 / ' + com(1 + 0.01 / lb(k), 1) + ' |'; }).join('') + ' | |\n' +
    '| x desde la que la ley pinta menos que hoy, sin realce | |' + K.map(function (k) { return ' ' + cruce(lb(k)) + ' |'; }).join('') + ' | |\n' +
    '\n| SQM | pupila desde la que la ley pinta menos que hoy la luz débil, T 0,9 |\n|---|---|\n' +
    [22, 21.5, 21, 20.5, 20, 19.5, 19, 18].map(function (s) { return '| ' + com(s, 1) + ' | ' + pupila(s) + ' |\n'; }).join('') +
    '\n| Objeto | V | G de la estrella central | su luz entre la del objeto |\n|---|---|---|---|\n' +
    ['NGC6826', 'NGC2392', 'NGC1535', 'NGC7009', 'NGC6210', 'NGC3242', 'NGC0650', 'NGC1514', 'IC4591', 'NGC1491', 'NGC6888', 'NGC2023', 'NGC6543', 'NGC7026', 'NGC7662', 'NGC6720'].map(estrella).join('');
  if (i > 0) fs.writeFileSync(process.argv[i + 1], sal); else process.stdout.write(sal);

  function cruce(L) { for (var x = 0.01; x < 20000; x *= 1.002) if (ley(x, L) < hoy(x, L)) return com(x, 1); return 'nunca'; }
  /* Con poca luz la ley suma x·(Lb + 0,01) y la de hoy 2·x·Lb: se cruzan en Lb = 0,01. */
  function pupila(s) { for (var k = 1; k <= 7; k += 0.01) if (lb(k, s) >= 0.01) return com(k, 1) + ' mm'; return 'ninguna hasta 7 mm'; }
  /* Lo que sube el contraste, con reflejo del 1 %, al pasar el fondo del lienzo al DN siguiente. */
  function escalon(L) {
    function lin(d) { var v = d / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
    var d = Math.round(sRGB(L));
    return (lin(d + 1) - lin(d)) / (lin(d) + 0.01);
  }
  /* Costura que puede poner el redondeo a 8 bits él solo: DN sobre el fondo con y sin luz debajo. */
  function redondeo(L) {
    function sobre(x, b) { return Math.round(sRGB(b + enHueco(x * (L + 0.01), 1 - b))) - Math.round(sRGB(b)); }
    var peor = 0, desde = null;
    for (var x = 0.0005; x < 400; x *= 1.0005) { var d = Math.abs(sobre(x, 1.2 * L) - sobre(x, L)); peor = Math.max(peor, d); if (d > 1 && desde === null) desde = com(x, 2) + ' (' + sobre(x, L) + ' DN)'; }
    return peor + ' DN / ' + (desde || 'nunca');
  }
}
