#!/usr/bin/env node
/* Las citas de un ADR apuntan a ficheros que existen (CODING_STANDARDS.md,
   «Cifras de un ADR»). En cada .md versionado bajo un docs/adr/:
     - cada `algo.txt` entre comillas invertidas existe en algún docs/validacion/;
     - cada `node scripts/X.js` existe en HEAD, o en un commit cuyo SHA cita la
       misma sección ## (código retirado: «git checkout <sha>» y la orden).
   Que la CIFRA coincida con el fichero es cosa de quien revisa.
   Retro de #636: la revisión cazó a mano una tabla sin fichero y órdenes sin
   ruta exacta. Necesita el historial (el CI clona con fetch-depth: 0).

   node scripts/test_adr_citas.js */
'use strict';
var fs = require('fs'), path = require('path'), cp = require('child_process');
var RAIZ = path.join(__dirname, '..');

var fallos = 0;
function ok(cond, msg) {
  if (cond) console.log('  ok   ' + msg);
  else { fallos++; console.error('  FALLA ' + msg); }
}
function git(args) { return cp.execFileSync('git', args, { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); }
function enCommit(sha, ruta) {
  try { git(['cat-file', '-e', sha + ':' + ruta]); return true; } catch (e) { return false; }
}

var VALIDACION = new Set(git(['ls-files', '*docs/validacion/*']).trim().split('\n').map(function (f) { return path.basename(f); }));
// Volcados en disco que git aún no sigue: el test mira lo versionado, y el
// arreglo de ese rojo es `git add`, no buscar el fichero.
var SIN_GIT = new Set(git(['ls-files', '--others', '--exclude-standard', '*docs/validacion/*']).trim().split('\n').map(function (f) { return path.basename(f); }));
function existeEnHead(ruta) { return fs.existsSync(path.join(RAIZ, ruta)); }

// Errores de un texto de ADR. `existe(ruta)` y `validacion` inyectables para los casos malos.
function revisar(texto, existe, validacion) {
  var errores = [];
  texto.split(/^(?=## )/m).forEach(function (seccion) {
    var titulo = (seccion.match(/^## (.*)/) || [, '(cabecera)'])[1].slice(0, 60);
    var shas = (seccion.match(/\b[0-9a-f]{7,40}\b/g) || []).filter(function (s) { return /[a-f]/.test(s) && /\d/.test(s); });
    (seccion.match(/`[^`\s]*\.txt`/g) || []).forEach(function (m) {
      var b = path.basename(m.slice(1, -1));
      if (!validacion.has(b)) errores.push('«' + titulo + '»: ' + b + (SIN_GIT.has(b)
        ? ' existe en docs/validacion/ pero sin `git add` (el test solo mira lo versionado)'
        : ' no está en ningún docs/validacion/'));
    });
    (seccion.match(/node scripts\/[\w.-]+\.js/g) || []).forEach(function (m) {
      var ruta = m.slice(5);
      if (existe(ruta)) return;
      if (shas.some(function (s) { return enCommit(s, ruta); })) return;
      errores.push('«' + titulo + '»: ' + ruta + ' no existe en HEAD ni en ningún commit citado en la sección (' + (shas.join(', ') || 'ninguno') + ')');
    });
  });
  return errores;
}

var adrs = git(['ls-files', '*docs/adr/*.md']).trim().split('\n');
var errores = [];
adrs.forEach(function (a) {
  revisar(fs.readFileSync(path.join(RAIZ, a), 'utf8'), existeEnHead, VALIDACION).forEach(function (e) { errores.push(a + ' ' + e); });
});
errores.forEach(function (e) { console.error('     ' + e); });
ok(adrs.length > 50 && errores.length === 0, adrs.length + ' ADR: todas las citas de .txt y de node scripts/ existen (' + errores.length + ' rotas)');

// Número de ADR único por directorio. Retro de #780: #781 y #780 tomaron 0056 a la vez y
// hubo que renumerar tras el merge. Los repetidos históricos quedan permitidos; no crecen.
var REPETIDOS_HISTORICOS = new Set(['0012', '0015', '0016', '0018', '0025', '0030'].map(function (n) { return 'simulador_ocular/docs/adr/' + n; }));
function repetidos(rutas) {
  var vistos = {}, dup = [];
  rutas.forEach(function (r) {
    var m = r.match(/^(.*\/)(\d{4})-/);
    if (!m) return;
    var k = m[1] + m[2];
    if (vistos[k] && dup.indexOf(k) < 0) dup.push(k);
    vistos[k] = true;
  });
  return dup.filter(function (k) { return !REPETIDOS_HISTORICOS.has(k); });
}
var dups = repetidos(adrs);
ok(dups.length === 0, 'ningún número de ADR repetido nuevo por directorio' + (dups.length ? ': ' + dups.join(', ') + ' (renumera al siguiente libre de origin/main)' : ''));
ok(repetidos(['x/docs/adr/0099-a.md', 'x/docs/adr/0099-b.md']).length === 1, 'caso malo: dos ADR con el mismo número se rechazan');

// Casos malos (AGENTS.md: el listón tiene que rechazar el fallo que busca).
ok(revisar('## A\nDa 1,2 (`inventado_999.txt`).\n', existeEnHead, VALIDACION).length === 1, 'caso malo: un .txt que no existe se rechaza');
ok(revisar('## A\n`node scripts/no_existe_999.js`\n', existeEnHead, VALIDACION).length === 1, 'caso malo: un script que no existe y sin SHA se rechaza');
// El script retirado de #634 vale con su SHA en la sección y no sin él.
ok(revisar('## A\n`git checkout 0bedd08`, y `node scripts/spike_634_ajuste.js`\n', existeEnHead, VALIDACION).length === 0, 'un script retirado vale si su commit está citado en la sección');
ok(revisar('## A\n`git checkout 0bedd08`\n## B\n`node scripts/spike_634_ajuste.js`\n', existeEnHead, VALIDACION).length === 1, 'caso malo: el SHA en OTRA sección no cuenta');

if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
console.log('\ntodo ok');
