#!/usr/bin/env node
'use strict';
/* Coste de capaEstrellas en Chrome headless (#664, criterio 6): la versión en
   navegador de medir_coste_capa_estrellas.js. El canvas solo cuenta en árboles
   anteriores a #808 o con --config rasterArea=false. Mismos tres campos y uno a
   200×, donde las estrellas y el difuso van sobre cielos distintos. No es
   un test: el tiempo depende de la máquina; se compara la rama con otro árbol en
   la MISMA máquina y la misma corrida.

   La última columna es la huella de los píxeles que deja pintarFot en ocho
   escenas (ver escenas()): dos árboles con la misma huella pintan lo mismo (#929).

   node scripts/medir_coste_chrome.js [--raiz <árbol>[,<árbol>…]] [--n 20] [--arana] [--chrome /ruta/al/binario]
     --raiz  directorio con resources/js de otro árbol (p. ej. un `git archive` de main). Con varios, separados
             por comas, se cargan en la misma página y se alternan muestra a muestra: la carga ajena de la
             máquina cae por igual en todos (#929).
     --config clave=valor  cambia R.config antes de medir (p. ej. rasterArea=false para separar el coste del raster, o spikes.corte=1e-9).
     --arana  con la cruz de la araña (#808, #882).

   Escribe una página temporal en .tmp/ (con los campos dentro, para no depender
   de fetch sobre file://), la abre con --dump-dom y lee la tabla de <pre id="out">. */
var fs = require('fs'), path = require('path'), execFileSync = require('child_process').execFileSync;
function argumento(nombre, defecto) {
  var i = process.argv.indexOf('--' + nombre);
  return i > 0 ? process.argv[i + 1] : defecto;
}
var RAIZ = path.join(__dirname, '..');
var raices = argumento('raiz', RAIZ).split(',').map(function (r) { return path.resolve(r); }), N = +argumento('n', 20), ARANA = process.argv.indexOf('--arana') > 0;
var CONF = (argumento('config', '') || '').split(',').filter(Boolean).map(function (kv) { kv = kv.split('='); return [kv[0], JSON.parse(kv[1])]; });
var CHROME = argumento('chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');

function csv(f) {
  var l = fs.readFileSync(path.join(RAIZ, f), 'utf8').trim().split('\n'), cab = l.shift().split(',');
  var ig = cab.indexOf('phot_g_mean_mag') >= 0 ? cab.indexOf('phot_g_mean_mag') : cab.indexOf('g'), ib = cab.indexOf('bp_rp');
  return l.map(function (s) { var c = s.split(','); return [+c[0], +c[1], +c[ig], ib >= 0 && c[ib] !== '' ? +c[ib] : null]; });
}
var M45 = csv('scripts/fixtures/gaia/niebla_m45.csv'), M13 = csv('simulador_ocular/docs/validacion/m13_gaia_dr3.csv');
var CAMPOS = [
  ['M45, 200 mm, 30×', M45, 56.75, 24.117, 200, 30],
  ['M45, 406 mm, 52×', M45, 56.75, 24.117, 406, 52],
  ['M13, 406 mm, 52×', M13, 250.4234, 36.4613, 406, 52],
  ['M45, 200 mm, 200×', M45, 56.75, 24.117, 200, 200]
];

/* Las escenas de la huella: [Fobj, opciones, capa]. Con y sin estrellas, sin luz difusa, con niebla
   uniforme en todos los píxeles, con niebla que se desvanece hacia el borde, con máscara de globular
   e imagen de PS1, y la placa (sin perceptual). Corre en la página. */
function escenas(R, cielo, capa, SIZE) {
  var n = SIZE * SIZE, nada = new Float32Array(n), niebla = new Float32Array(n), parche = new Float32Array(n), llena = new Float32Array(n), mascara = new Float32Array(n).fill(-1);
  var F = Math.pow(10, 0.4 * (21 - 20.5)) * R.ctxFotometrico(cielo).Fref;
  for (var i = 0; i < n; i++) {
    var x = i % SIZE / SIZE - 0.5, y = Math.floor(i / SIZE) / SIZE - 0.5;
    llena[i] = F; niebla[i] = F * Math.exp(-(x * x + y * y) * 12);
    if (i % 7 === 0) mascara[i] = 1;
    if (x < 0) parche[i] = niebla[i] / 2;
  }
  var mixta = Object.assign({}, cielo, { difusoMask: mascara, difusoParche: parche }), placa = Object.assign({}, cielo, { perceptual: false });
  return [[nada, cielo, capa], [llena, cielo, capa], [niebla, cielo, capa], [niebla, mixta, capa], [niebla, placa, capa],
          [niebla, cielo, null], [niebla, mixta, null], [niebla, placa, null]];
}

// La página cronometra y saca la huella; planEstrellas, capaEstrellas y pintarFot son las de producción (ADR 0008).
function pagina() {
  var SIZE = 720, AFOV = 68, filas = [];
  ARBOLES.forEach(function (R) {
    CONF.forEach(function (kv) { var k = kv[0].split('.'), c = R.config; while (k.length > 1) c = c[k.shift()]; c[k[0]] = kv[1]; });
  });
  // N tiempos de cada árbol, ordenados. Se alternan, y en cada vuelta empieza uno distinto.
  function cronometrar(tarea) {
    var tiempos = ARBOLES.map(function () { return []; });
    for (var k = 0; k < N; k++) ARBOLES.forEach(function (_, j) {
      var a = (j + k) % ARBOLES.length, t0 = performance.now();
      tarea(ARBOLES[a], a);
      tiempos[a].push(performance.now() - t0);
    });
    tiempos.forEach(function (t) { t.sort(function (x, y) { return x - y; }); });
    return tiempos;
  }
  CAMPOS.forEach(function (c) {
    var D = c[4], M = c[5];
    var op = { ra: c[2], dec: c[3], arcmin: AFOV * 60 / M, afov: AFOV, apertura: D, conGlow: true, carbono: false, carbonoMag: null,
               arana: ARANA, mlim: ARBOLES[0].magLimite({ apertura: D, aumentos: M, transmision: 0.8, sqm: 21, pupilaOjo: 7 }) };
    var capas = ARBOLES.map(function (R) { return R.capaEstrellas(c[1], op, SIZE); });   // y calentamiento
    var deCapa = cronometrar(function (R) { R.capaEstrellas(c[1], op, SIZE); });
    // El paso a pantalla también, que es donde entra la luz de la cruz (#882).
    var ctx = document.createElement('canvas').getContext('2d');
    ctx.canvas.width = ctx.canvas.height = SIZE;
    var cielo = { pupilaSalida: D / M, pupilaOjo: 7, sqm: 21, transmision: 0.8, aumentos: M, perceptual: true };
    var sinDifusa = cronometrar(function (R, a) { R.pintarFot(new Float32Array(SIZE * SIZE), ctx, cielo, capas[a], 0); });
    // Y con niebla en todos los píxeles, el caso en que ninguno sale directo al fondo (#929).
    var niebla = escenas(ARBOLES[0], cielo, null, SIZE)[1][0];
    var conNiebla = cronometrar(function (R, a) { R.pintarFot(niebla, ctx, cielo, capas[a], 30); });
    ARBOLES.forEach(function (R, a) {
      var huella = 2166136261;   // FNV-1a
      escenas(R, cielo, capas[a], SIZE).forEach(function (e) {
        R.pintarFot(e[0], ctx, e[1], e[2], 30);
        var d = ctx.getImageData(0, 0, SIZE, SIZE).data;
        for (var b = 0; b < d.length; b++) huella = Math.imul(huella ^ d[b], 16777619);
      });
      filas.push([c[0], a, R.planEstrellas(c[1], op, SIZE).length, deCapa[a][N >> 1].toFixed(1), deCapa[a][0].toFixed(1),
                  sinDifusa[a][N >> 1].toFixed(1), conNiebla[a][N >> 1].toFixed(1), (huella >>> 0).toString(16)]);
    });
  });
  document.getElementById('out').textContent = JSON.stringify({ ua: navigator.userAgent, filas: filas });
}

fs.mkdirSync(path.join(RAIZ, '.tmp'), { recursive: true });
var html = path.join(RAIZ, '.tmp', 'medir_coste_chrome.html');
fs.writeFileSync(html, '<!DOCTYPE html><meta charset="utf-8"><pre id="out"></pre>\n' +
  '<script>var ARBOLES = [];</script>\n' + raices.map(function (raiz) {
    return ['color', 'render'].map(function (f) { return '<script src="file://' + path.join(raiz, 'resources/js/bitacora-gaia-' + f + '.js') + '"></script>\n'; }).join('') +
      '<script>ARBOLES.push(window.BitacoraGaiaRender);</script>\n';
  }).join('') +
  '<script>var CAMPOS = ' + JSON.stringify(CAMPOS) + ', CONF = ' + JSON.stringify(CONF) + ', N = ' + N + ', ARANA = ' + ARANA + ';\n' + escenas + '\n(' + pagina + ')();</script>\n');
var dom = execFileSync(CHROME, ['--headless=new', '--allow-file-access-from-files', '--virtual-time-budget=600000',
  '--dump-dom', 'file://' + html], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 26, timeout: 600000 });
fs.unlinkSync(html);
var m = /<pre id="out">(\{[\s\S]*?\})<\/pre>/.exec(dom);
if (!m) throw new Error('Chrome no devolvió la medida (¿error de JS en la página?)');
var C = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
console.log(C.ua.match(/HeadlessChrome\/[\d.]+/)[0] + (CONF.length ? '; config ' + JSON.stringify(CONF) : '') + (ARANA ? '; con araña' : '') + '; mediana de ' + N + ' ejecuciones de capaEstrellas (canvas 720 px, AFOV 68°)\n');
console.log('| campo | árbol | estrellas en el plan | mediana (ms) | mín (ms) | mediana de pintarFot (ms) | con niebla (ms) | huella |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
C.filas.forEach(function (f) { f[1] = path.relative(RAIZ, raices[f[1]]) || '.'; console.log('| ' + f.join(' | ') + ' |'); });
