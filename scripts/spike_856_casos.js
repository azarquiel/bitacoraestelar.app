#!/usr/bin/env node
/* Leyes que los ADR 0067, 0068 y 0069 (#856) comparan, montadas sobre el código que producción
   servía al escribir el prerregistro y medidas con harness_reflejo_pantalla_856.js:

     f[:reflejo]  la ley del ADR: L = Lb + F/Fcielo·(Lb + reflejo), solo sobre el
                  flujo del parche; reflejo 0,01 si no se da otro
     suelo        alternativa: la ganancia no baja de la que se servía, 2·Lb
     mascara0     caso malo: la misma ley aplicada a toda la huella del parche
     sinrealce[:reflejo]  diagnóstico: la ley del ADR sin el realce de detalle
                  de adaptacionLocal
     piso[:reflejo]   L = (Fcielo + F)·dim·T/blanco + reflejo·Fp/Fcielo, y el realce de
                  detalle no baja del cielo del lienzo (descartada en el ADR 0068)
     plano[:reflejo]  la ley del ADR 0068: la misma expresión, y el realce de detalle no toca
                  los píxeles con luz del parche; en el resto de la escena solo aclara
     hoyplano     diagnóstico: la ley servida con el realce de `plano`, para separar lo que
                  pone cada cambio (ADR 0007)
     hoysimple    lo mismo con el realce de `simple+`
     claro[:reflejo]  descartada: la expresión de `plano`, y el realce aclara también el parche
     ciego[:reflejo]  descartada: la expresión de `plano`, y el realce se calcula sobre el
                  lienzo sin la luz del parche y se suma después

   Del ADR 0069: la expresión de `plano` con lo que no cabe en la pantalla comprimido. Con
   u = luz/hueco, hueco lo que queda entre el fondo y el blanco, pintan hueco·curva(u):

     simple  u/(1+u) (Reinhard et al. 2002, ec. 3)      expo  1 − e^−u
     cuadr   u/√(1+u²)      p3  u/∛(1+u³)               tanh  tanh(u)
     refl    u/(1+u), solo sobre el reflejo
     cabe    Reinhard et al. 2002, ec. 4: comprime solo si el máximo del parche no cabe
     <curva>+   el realce sigue aclarando el parche, por la misma curva; vale con simple,
             expo y cuadr. `simple+` es la ley del ADR 0069

   Uso:  node scripts/spike_856_casos.js <caso> [opciones del arnés]
   La ley servida se mide sin este guion: arnés con `--git 10f50ba8`.

   Parte de un SHA y no del fichero de hoy: spike_786_casos.js partía del fichero
   y dejó de correr cuando #799 cambió la línea que sustituía. */
'use strict';
var fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
var RAIZ = path.join(__dirname, '..'), SHA = '10f50ba8';

function deGit(rel) { return cp.execFileSync('git', ['-C', RAIZ, 'show', SHA + ':' + rel], { encoding: 'utf8', maxBuffer: 1 << 26 }); }
function cambia(t, a, b) {
  var p = t.split(a);
  if (p.length !== 2) throw new Error((p.length - 1) + ' apariciones de: ' + a.slice(0, 60));
  return p.join(b);
}

/* hueco·curva(luz/hueco). La de `simple` va escrita como en producción. */
var CURVAS = {
  simple: 'luz * hueco / (hueco + luz)', expo: 'hueco * (1 - Math.exp(-luz / hueco))', tanh: 'hueco * Math.tanh(luz / hueco)',
  cuadr: 'luz / Math.sqrt(1 + luz * luz / (hueco * hueco))', p3: 'luz / Math.cbrt(1 + Math.pow(luz / hueco, 3))',
  refl: 'luz * hueco / (hueco + luz)', cabe: 'luz * (1 + luz * hueco / (tope * tope)) / (1 + luz / hueco)'
};
var pedido = String(process.argv[2]).split(':'), MAS = /\+$/.test(pedido[0]), caso = pedido[0].replace('+', ''), CURVA = CURVAS[caso], REFLEJO = pedido[1] === undefined ? 0.01 : Number(pedido[1]);
if (['f', 'suelo', 'mascara0', 'sinrealce', 'piso', 'plano', 'hoyplano', 'hoysimple', 'claro', 'ciego'].concat(Object.keys(CURVAS)).indexOf(caso) < 0 || !(REFLEJO >= 0) || (MAS && ['simple', 'expo', 'cuadr'].indexOf(caso) < 0)) {
  console.error('caso: f[:reflejo] | suelo | mascara0 | sinrealce[:reflejo] | piso[:reflejo] | plano[:reflejo] | hoyplano | hoysimple | claro[:reflejo] | ciego[:reflejo] | ' + Object.keys(CURVAS).join(' | ') + ' | simple+[:reflejo] | expo+ | cuadr+');
  process.exit(2);
}

var r = deGit('resources/js/bitacora-gaia-render.js'), p = deGit('resources/js/bitacora-ps1.js');
var BUCLE = '    for (var i = 0; i < n; i++) {\n      // El desvanecido por umbral';
var RAMA = '      if ((marcado || perceptual) && difuso > 0) {\n';
var LEY = 'codigoSRGB((c.Fcielo + difuso) * c.dim * c.T / Math.pow(10, -0.4 * FOT.SB_CIELO_BLANCO))';
r = cambia(r, BUCLE, '    var blanco = Math.pow(10, -0.4 * FOT.SB_CIELO_BLANCO), Lb = c.FcieloPintado * c.dim * c.T / blanco;\n' + BUCLE);
var GANANCIA = caso === 'suelo' ? 'Math.max(2 * Lb, Lb + ' + REFLEJO + ')' : '(Lb + ' + REFLEJO + ')';
if (caso === 'hoyplano' || caso === 'hoysimple') { /* la ley no cambia */ } else if (caso !== 'mascara0') {
  r = cambia(r, '    return cielo.difusoMask;\n  }\n', '    return cielo.difusoMask;\n  }\n  function difusoParcheDe(cielo, n) {\n' +
    '    if (!(cielo.difusoParche && cielo.difusoParche.length === n)) cielo.difusoParche = new Float32Array(n);\n    return cielo.difusoParche;\n  }\n');
  r = cambia(r, '    difusoMaskDe: difusoMaskDe,', '    difusoMaskDe: difusoMaskDe, difusoParcheDe: difusoParcheDe,');
  r = cambia(r, 'var s = marcado ? 1 : visibilidadDifusa(Fobj[i], c.Fcielo * c.Cmin, perceptual);\n      var difuso = Fobj[i] * s;',
    'var Fp = o.difusoParche ? o.difusoParche[i] : 0, resto = Math.max(0, Fobj[i] - Fp);\n' +
    '      var s = marcado ? 1 : visibilidadDifusa(resto, c.Fcielo * c.Cmin, perceptual);\n      var difuso = resto * s;');
  r = cambia(r, RAMA, '      if (Fp > 0 || ((marcado || perceptual) && difuso > 0)) {\n');
  r = cambia(r, LEY, caso === 'refl' ? 'codigoSRGB(base + Fp * c.dim * c.T / blanco + enHueco(' + REFLEJO + ' * Fp / c.Fcielo, 1 - base - Fp * c.dim * c.T / blanco))' :
    CURVA ? 'codigoSRGB(base + enHueco(Fp * (c.dim * c.T / blanco + ' + REFLEJO + ' / c.Fcielo), 1 - base))' : caso === 'piso' || caso === 'claro' || caso === 'plano' || caso === 'ciego' ? 'codigoSRGB((c.Fcielo + difuso + Fp) * c.dim * c.T / blanco + ' + REFLEJO + ' * Fp / c.Fcielo)' :
    'codigoSRGB(Math.max(Lb, (c.Fcielo + difuso) * c.dim * c.T / blanco) + Fp / c.Fcielo * ' + GANANCIA + ')');
  p = cambia(p, 'var mascara = c ? R().difusoMaskDe(o.cielo, difuso.length) : null;', 'var aparte = c ? R().difusoParcheDe(o.cielo, difuso.length) : null;');
  p = cambia(p, 'if (mascara) mascara[y * SIZE + x] = 0;', 'if (aparte) aparte[y * SIZE + x] += f;');
} else {
  r = cambia(r, '      if (perceptual && difuso > 0) {\n', '      if (perceptual && difuso > 0 && t !== 0) {\n');
  r = cambia(r, LEY, 't === 0 ? codigoSRGB(Lb + difuso / c.Fcielo * (Lb + ' + REFLEJO + ')) : ' + LEY);
}

if (caso === 'sinrealce') r = cambia(r, 'var REALCE = 0.5,', 'var REALCE = 0,');
if (caso === 'claro') {
  r = cambia(r, 'function adaptacionLocal(v, SIZE) {', 'function adaptacionLocal(v, SIZE, soloAclara) {');
  r = cambia(r, 'dif >= 0 ? REALCE : REALCE * FOT.REALCE_OSCURO', 'dif >= 0 ? REALCE : soloAclara ? 0 : REALCE * FOT.REALCE_OSCURO');
  r = cambia(r, 'adaptacionLocal(salida[0], SIZE)', 'adaptacionLocal(salida[0], SIZE, !!o.difusoParche)');
  r = cambia(r, 'adaptacionLocal(lum, SIZE)', 'adaptacionLocal(lum, SIZE, !!o.difusoParche)');
}
if (caso === 'ciego') {
  var LEYSIN = "codigoSRGB((c.Fcielo + difuso) * c.dim * c.T / blanco)";
  r = cambia(r, '      if (Fp > 0 || ((marcado || perceptual) && difuso > 0)) {\n',
    '      var solo = difuso;\n      if (sin && (marcado || perceptual) && difuso > 0) {\n        var dnSin = ' + LEYSIN + ';\n' +
    '        solo = dnSin > c.nivelFondo ? flujoDeValor(dnSin - c.nivelFondo, c.FcieloPintado, c.rango) : 0;\n      }\n' +
    '      if (Fp > 0 || ((marcado || perceptual) && difuso > 0)) {\n');
  r = cambia(r, '            + valorDeFlujo(F, c.FcieloEstrella, c.rango) - valorDeFlujo(difuso, c.FcieloEstrella, c.rango));\n',
    '            + valorDeFlujo(F, c.FcieloEstrella, c.rango) - valorDeFlujo(difuso, c.FcieloEstrella, c.rango));\n' +
    '        if (sin) { var Fs = solo + (F - difuso); sin[ch][i] = c.nivelFondo + (c.FcieloEstrella === c.FcieloPintado\n' +
    '          ? valorDeFlujo(Fs, c.FcieloPintado, c.rango)\n          : valorDeFlujo(solo, c.FcieloPintado, c.rango)\n' +
    '            + valorDeFlujo(Fs, c.FcieloEstrella, c.rango) - valorDeFlujo(solo, c.FcieloEstrella, c.rango)); }\n');
  r = cambia(r, '    var blanco = Math.pow(10,', '    var sin = o.difusoParche ? salida.map(function () { return new Float32Array(n); }) : null;\n    var blanco = Math.pow(10,');
  r = cambia(r, '  function adaptacionLocal(v, SIZE) {', '  function realceSobre(v, sin, SIZE) {\n    var a = adaptacionLocal(sin || v, SIZE);\n' +
    '    if (sin) for (var j = 0; j < v.length; j++) a[j] += v[j] - sin[j];\n    return a;\n  }\n  function adaptacionLocal(v, SIZE) {');
  r = cambia(r, 'var final = adaptacionLocal(salida[0], SIZE);', 'var final = realceSobre(salida[0], sin && sin[0], SIZE);');
  r = cambia(r, 'var adaptada = adaptacionLocal(lum, SIZE);', 'var lumSin = null;\n      if (sin) { lumSin = new Float32Array(n); for (j = 0; j < n; j++) lumSin[j] = (sin[0][j] + sin[1][j] + sin[2][j]) / 3; }\n' +
    '      var adaptada = realceSobre(lum, lumSin, SIZE);');
}
if (caso === 'hoyplano') {
  r = cambia(r, 'function adaptacionLocal(v, SIZE) {', 'function adaptacionLocal(v, SIZE, mask) {');
  r = cambia(r, 'dif >= 0 ? REALCE : REALCE * FOT.REALCE_OSCURO', 'mask ? (dif >= 0 && mask[j] !== 0 ? REALCE : 0) : dif >= 0 ? REALCE : REALCE * FOT.REALCE_OSCURO');
  r = cambia(r, 'adaptacionLocal(salida[0], SIZE)', 'adaptacionLocal(salida[0], SIZE, o.difusoMask)');
  r = cambia(r, 'adaptacionLocal(lum, SIZE)', 'adaptacionLocal(lum, SIZE, o.difusoMask)');
}
if (caso === 'hoysimple') {
  r = cambia(r, '  function realceDetalle(dif, ganancia) {', '  function enHueco(luz, hueco) { return hueco > 0 ? ' + CURVAS.simple + ' : 0; }\n  function realceDetalle(dif, ganancia) {');
  r = cambia(r, 'function adaptacionLocal(v, SIZE) {', 'function adaptacionLocal(v, SIZE, mask) {');
  r = cambia(r, 'out[j] = v[j] + realceDetalle(dif, dif >= 0 ? REALCE : REALCE * FOT.REALCE_OSCURO);',
    'var rea = realceDetalle(dif, dif >= 0 ? REALCE : mask ? 0 : REALCE * FOT.REALCE_OSCURO);\n' +
    '      out[j] = v[j] + (mask && mask[j] === 0 ? enHueco(rea, 255 - v[j]) : rea);');
  r = cambia(r, 'adaptacionLocal(salida[0], SIZE)', 'adaptacionLocal(salida[0], SIZE, o.difusoMask)');
  r = cambia(r, 'adaptacionLocal(lum, SIZE)', 'adaptacionLocal(lum, SIZE, o.difusoMask)');
}
if (CURVA) {
  r = cambia(r, '  function realceDetalle(dif, ganancia) {', '  function enHueco(luz, hueco' + (caso === 'cabe' ? ', tope' : '') + ') { return hueco > 0 ? ' + CURVA + ' : 0; }\n  function realceDetalle(dif, ganancia) {');
  r = cambia(r, '      if (Fp > 0 || ((marcado || perceptual) && difuso > 0)) {\n', '      if (Fp > 0 || ((marcado || perceptual) && difuso > 0)) {\n        var base = (c.Fcielo + difuso) * c.dim * c.T / blanco;\n');
}
if (caso === 'cabe') {
  r = cambia(r, BUCLE, '    var tope = 0;\n    if (o.difusoParche) for (var q = 0; q < n; q++) if (o.difusoParche[q] > tope) tope = o.difusoParche[q];\n' +
    '    tope = Math.max(1 - c.Fcielo * c.dim * c.T / blanco, tope * (c.dim * c.T / blanco + ' + REFLEJO + ' / c.Fcielo));\n' + BUCLE);
  r = cambia(r, ', 1 - base))', ', 1 - base, tope))');
}
if (MAS) {
  r = cambia(r, 'function adaptacionLocal(v, SIZE) {', 'function adaptacionLocal(v, SIZE, parche) {');
  r = cambia(r, 'out[j] = v[j] + realceDetalle(dif, dif >= 0 ? REALCE : REALCE * FOT.REALCE_OSCURO);',
    'var rea = realceDetalle(dif, dif >= 0 ? REALCE : parche ? 0 : REALCE * FOT.REALCE_OSCURO);\n' +
    '      out[j] = v[j] + (parche && parche[j] > 0 ? enHueco(rea, 255 - v[j]) : rea);');
  r = cambia(r, 'adaptacionLocal(salida[0], SIZE)', 'adaptacionLocal(salida[0], SIZE, o.difusoParche)');
  r = cambia(r, 'adaptacionLocal(lum, SIZE)', 'adaptacionLocal(lum, SIZE, o.difusoParche)');
}
if (caso === 'plano' || (CURVA && !MAS)) {
  r = cambia(r, 'function adaptacionLocal(v, SIZE) {', 'function adaptacionLocal(v, SIZE, parche) {');
  r = cambia(r, 'dif >= 0 ? REALCE : REALCE * FOT.REALCE_OSCURO', 'parche ? (dif >= 0 && !(parche[j] > 0) ? REALCE : 0) : dif >= 0 ? REALCE : REALCE * FOT.REALCE_OSCURO');
  r = cambia(r, 'adaptacionLocal(salida[0], SIZE)', 'adaptacionLocal(salida[0], SIZE, o.difusoParche)');
  r = cambia(r, 'adaptacionLocal(lum, SIZE)', 'adaptacionLocal(lum, SIZE, o.difusoParche)');
}
if (caso === 'piso') {
  r = cambia(r, 'var im = ctx.createImageData(SIZE, SIZE), k, j;\n    if (canales', 'var im = ctx.createImageData(SIZE, SIZE), k, j, piso = o.difusoParche ? c.nivelFondo : 0;\n    if (canales');
  ['final[j]', 'salida[0][j] + delta', 'salida[1][j] + delta', 'salida[2][j] + delta'].forEach(function (v) {
    r = cambia(r, 'Math.max(0, Math.min(255, ' + v + '))', 'Math.max(piso, Math.min(255, ' + v + '))');
  });
}

var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'spike856-')), fr = path.join(dir, 'render.js'), fp = path.join(dir, 'ps1.js');
fs.writeFileSync(fr, r); fs.writeFileSync(fp, p);
var res = cp.spawnSync(process.execPath, [path.join(__dirname, 'harness_reflejo_pantalla_856.js'), '--render', fr, '--ps1', fp].concat(process.argv.slice(3)), { stdio: 'inherit' });
fs.rmSync(dir, { recursive: true });
process.exit(res.status === null ? 1 : res.status);   // null: lo mató una señal
