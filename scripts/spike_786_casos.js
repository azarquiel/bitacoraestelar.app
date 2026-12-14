/* Origen de las tablas «hoy» y «casos malos» de ADR 0058 (#786).

   Monta dos variantes del render de producción cambiando solo la condición o la
   expresión de la rama de luminancia, y corre con cada una el arnés
   harness_ley_difusa_786.js:
     hoy    — la rama solo para el globular (`t === 1`): ley de contraste en PS1;
     doble  — `F·dim` dentro de la ley: la pupila contada dos veces.
   La predicción es el arnés con la ley de producción (validacion/786/resumen.txt).

   Uso:  node scripts/spike_786_casos.js   → simulador_ocular/docs/validacion/786/{hoy,doble}.txt */
'use strict';

var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
var RAIZ = path.join(__dirname, '..');
var src = fs.readFileSync(path.join(RAIZ, 'resources/js/bitacora-gaia-render.js'), 'utf8');
var RAMA = 'if (marcado && difuso > 0) {';
var LEY = 'codigoSRGB((c.Fcielo + difuso) * c.dim';
if (src.split(RAMA).length !== 2 || src.split(LEY).length !== 2) throw new Error('la rama de ADR 0058 cambió de forma');

var casos = {
  hoy: src.replace(RAMA, 'if (t === 1 && difuso > 0) {'),
  doble: src.replace(LEY, 'codigoSRGB((c.Fcielo + difuso * c.dim) * c.dim')
};
var dir = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'spike786-'));
Object.keys(casos).forEach(function (k) {
  var f = path.join(dir, k + '.js');
  fs.writeFileSync(f, casos[k]);
  var salida = path.join(RAIZ, 'simulador_ocular/docs/validacion/786', k + '.txt');
  // El arnés sale con 1 cuando el caso no pasa: es lo esperado aquí.
  cp.spawnSync(process.execPath, [path.join(__dirname, 'harness_ley_difusa_786.js'),
    '--render', f, '--salida', salida], { stdio: 'inherit' });
});
fs.rmSync(dir, { recursive: true });
