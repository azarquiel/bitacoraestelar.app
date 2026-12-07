#!/usr/bin/env node
/* Test del hook .githooks/pre-commit: detiene el commit si la versión
   PREPARADA de un .js, .php o .py tiene un error de sintaxis, y deja pasar lo
   demás. Sustituye a una auditoría con modelo que a veces no podía correr
   node --check y aprobaba igual (retro de #636).

   Corre en un repo git temporal.  node scripts/test_precommit.js */
'use strict';
var fs = require('fs'), os = require('os'), path = require('path');
var spawn = require('child_process').spawnSync;

var fallos = 0;
function ok(cond, msg) {
  if (cond) console.log('  ok   ' + msg);
  else { fallos++; console.error('  FALLA ' + msg); }
}

var HOOK = path.join(__dirname, '..', '.githooks', 'pre-commit');
var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'precommit-'));
function git() { return spawn('git', Array.prototype.slice.call(arguments), { cwd: dir, encoding: 'utf8' }); }
function hook() { return spawn('bash', [HOOK], { cwd: dir, encoding: 'utf8' }); }
// Prepara solo `ficheros` (contenido por ruta) y corre el hook.
function caso(ficheros) {
  git('reset', '-q');
  Object.keys(ficheros).forEach(function (f) { fs.writeFileSync(path.join(dir, f), ficheros[f]); git('add', f); });
  return hook();
}
var hayPhp = spawn('php', ['-v']).status === 0;

try {
  git('init', '-q');
  ok(caso({ 'bien.js': 'var a = 1;\n', 'notas.md': '{{ no es código\n' }).status === 0, 'JS correcto y un .md: pasa');
  var r = caso({ 'mal.js': 'var a = ;\n' });
  ok(r.status === 1, 'caso malo: JS con error de sintaxis, el hook detiene el commit');
  ok(/mal\.js/.test(r.stdout), 'el mensaje nombra el fichero (mal.js), no la copia temporal');
  ok(caso({ 'mal.py': 'def f(:\n' }).status === 1, 'caso malo: Python con error de sintaxis, detiene el commit');
  ok(caso({ 'bien.py': 'def f():\n    return 1\n' }).status === 0, 'Python correcto: pasa');
  if (hayPhp) {
    ok(caso({ 'mal.php': '<?php echo ;\n' }).status === 1, 'caso malo: PHP con error de sintaxis, detiene el commit');
    ok(caso({ 'bien.php': '<?php echo 1;\n' }).status === 0, 'PHP correcto: pasa');
  } else console.log('  --   sin php en este entorno: no se prueban los casos de PHP');
  // Lo preparado manda: roto en el índice y arreglado en el disco sigue parando.
  caso({ 'indice.js': 'var a = ;\n' });
  fs.writeFileSync(path.join(dir, 'indice.js'), 'var a = 1;\n');
  ok(hook().status === 1, 'mira la versión preparada, no la del disco');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

if (fallos) { console.error('\n' + fallos + ' fallo(s)'); process.exit(1); }
console.log('\ntodo ok');
