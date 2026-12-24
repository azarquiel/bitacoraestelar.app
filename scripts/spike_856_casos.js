#!/usr/bin/env node
/* Leyes que los ADR 0067 y 0068 (#856) comparan, montadas sobre el código que producción
   servía al escribir el prerregistro y medidas con harness_reflejo_pantalla_856.js:

     f[:reflejo]  la ley del ADR: L = Lb + F/Fcielo·(Lb + reflejo), solo sobre el
                  flujo del parche; reflejo 0,01 si no se da otro
     suelo        alternativa: la ganancia no baja de la que se servía, 2·Lb
     mascara0     caso malo: la misma ley aplicada a toda la huella del parche
     sinrealce[:reflejo]  diagnóstico: la ley del ADR sin el realce de detalle
                  de adaptacionLocal
     piso[:reflejo]   L = (Fcielo + F)·dim·T/blanco + reflejo·Fp/Fcielo, y el realce de
                  detalle no baja del cielo del lienzo (descartada en el ADR 0068)
     claro[:reflejo]  la ley del ADR 0068: la misma expresión, y en las escenas con parche
                  el realce de detalle solo aclara
     hoyclaro     diagnóstico: la ley servida con ese mismo realce, para separar lo que
                  pone cada cambio (ADR 0007)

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

var pedido = String(process.argv[2]).split(':'), caso = pedido[0], REFLEJO = pedido[1] === undefined ? 0.01 : Number(pedido[1]);
if (['f', 'suelo', 'mascara0', 'sinrealce', 'piso', 'claro', 'hoyclaro'].indexOf(caso) < 0 || !(REFLEJO >= 0)) { console.error('caso: f[:reflejo] | suelo | mascara0 | sinrealce[:reflejo] | piso[:reflejo] | claro[:reflejo] | hoyclaro'); process.exit(2); }

var r = deGit('resources/js/bitacora-gaia-render.js'), p = deGit('resources/js/bitacora-ps1.js');
var BUCLE = '    for (var i = 0; i < n; i++) {\n      // El desvanecido por umbral';
var RAMA = '      if ((marcado || perceptual) && difuso > 0) {\n';
var LEY = 'codigoSRGB((c.Fcielo + difuso) * c.dim * c.T / Math.pow(10, -0.4 * FOT.SB_CIELO_BLANCO))';
r = cambia(r, BUCLE, '    var blanco = Math.pow(10, -0.4 * FOT.SB_CIELO_BLANCO), Lb = c.FcieloPintado * c.dim * c.T / blanco;\n' + BUCLE);
var GANANCIA = caso === 'suelo' ? 'Math.max(2 * Lb, Lb + ' + REFLEJO + ')' : '(Lb + ' + REFLEJO + ')';
if (caso === 'hoyclaro') { /* la ley no cambia */ } else if (caso !== 'mascara0') {
  r = cambia(r, '    return cielo.difusoMask;\n  }\n', '    return cielo.difusoMask;\n  }\n  function difusoParcheDe(cielo, n) {\n' +
    '    if (!(cielo.difusoParche && cielo.difusoParche.length === n)) cielo.difusoParche = new Float32Array(n);\n    return cielo.difusoParche;\n  }\n');
  r = cambia(r, '    difusoMaskDe: difusoMaskDe,', '    difusoMaskDe: difusoMaskDe, difusoParcheDe: difusoParcheDe,');
  r = cambia(r, 'var s = marcado ? 1 : visibilidadDifusa(Fobj[i], c.Fcielo * c.Cmin, perceptual);\n      var difuso = Fobj[i] * s;',
    'var Fp = o.difusoParche ? o.difusoParche[i] : 0, resto = Math.max(0, Fobj[i] - Fp);\n' +
    '      var s = marcado ? 1 : visibilidadDifusa(resto, c.Fcielo * c.Cmin, perceptual);\n      var difuso = resto * s;');
  r = cambia(r, RAMA, '      if (Fp > 0 || ((marcado || perceptual) && difuso > 0)) {\n');
  r = cambia(r, LEY, caso === 'piso' || caso === 'claro' ? 'codigoSRGB((c.Fcielo + difuso + Fp) * c.dim * c.T / blanco + ' + REFLEJO + ' * Fp / c.Fcielo)' :
    'codigoSRGB(Math.max(Lb, (c.Fcielo + difuso) * c.dim * c.T / blanco) + Fp / c.Fcielo * ' + GANANCIA + ')');
  p = cambia(p, 'var mascara = c ? R().difusoMaskDe(o.cielo, difuso.length) : null;', 'var aparte = c ? R().difusoParcheDe(o.cielo, difuso.length) : null;');
  p = cambia(p, 'if (mascara) mascara[y * SIZE + x] = 0;', 'if (aparte) aparte[y * SIZE + x] += f;');
} else {
  r = cambia(r, '      if (perceptual && difuso > 0) {\n', '      if (perceptual && difuso > 0 && t !== 0) {\n');
  r = cambia(r, LEY, 't === 0 ? codigoSRGB(Lb + difuso / c.Fcielo * (Lb + ' + REFLEJO + ')) : ' + LEY);
}

if (caso === 'sinrealce') r = cambia(r, 'var REALCE = 0.5,', 'var REALCE = 0,');
if (caso === 'claro' || caso === 'hoyclaro') {
  var PARCHE = caso === 'claro' ? '!!o.difusoParche' : '!!o.difusoMask';
  r = cambia(r, 'function adaptacionLocal(v, SIZE) {', 'function adaptacionLocal(v, SIZE, soloAclara) {');
  r = cambia(r, 'dif >= 0 ? REALCE : REALCE * FOT.REALCE_OSCURO', 'dif >= 0 ? REALCE : soloAclara ? 0 : REALCE * FOT.REALCE_OSCURO');
  r = cambia(r, 'adaptacionLocal(salida[0], SIZE)', 'adaptacionLocal(salida[0], SIZE, ' + PARCHE + ')');
  r = cambia(r, 'adaptacionLocal(lum, SIZE)', 'adaptacionLocal(lum, SIZE, ' + PARCHE + ')');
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
process.exit(res.status);
