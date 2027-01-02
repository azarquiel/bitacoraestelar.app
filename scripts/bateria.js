#!/usr/bin/env node
/* La batería entera, con filtros y un resumen de fallos al final.

   Cada test de `scripts/test_*.js` es un proceso node independiente que no
   comparte estado con los demás -los tres que escriben a disco
   (test_disciplina_v7, test_golden_difusas, test_ps1_nan_ausencia) escriben
   cada uno SU fichero, y test_consumidores_dso copia una fixture con el pid en
   el nombre a simulador_ocular/dso/ y la borra-, así que se pueden correr a la vez.

   Pero DOS a la vez por defecto, no ocho. Hay 8 núcleos y solo 8 GB, y la
   máquina ya trabaja con el swap lleno: medido, con cuatro a la vez el mismo
   test pasaba de 403 s a más de 48 minutos. Los tests de render mueven campos
   de 720² en Float32 y lo que falta no son núcleos, es memoria; pasado ese
   punto los procesos no calculan, esperan páginas de disco. Sube -j solo si la
   máquina tiene RAM de sobra, y compruébalo con el reloj antes de creértelo.

   Los más lentos se lanzan primero: con duraciones tan desiguales, largo-a-
   corto es lo que evita acabar esperando a que arranque el más gordo.

     node scripts/bateria.js              toda la batería
     node scripts/bateria.js --rapida     salta los lentos (los de LENTOS) y cierra la red
     node scripts/bateria.js --solo grano corre los que casen con el texto
     node scripts/bateria.js -j 4         otra concurrencia */
'use strict';

var fs = require('fs'), path = require('path');
var spawn = require('child_process').spawn;

var DIR = __dirname;
var CONCURRENCIA_DEFECTO = 2;

/* Los que cuestan más de 30 s medidos en solitario. --rapida los salta: sirve
   para el ciclo corto mientras se trabaja, NO para dar una rama por verde. */
var LENTOS = [
  'test_calibracion_k_veredicto.js',   // 403 s — calibra K dos veces (energía y Minkowski)
  'test_censo_crumey.js',              // 307 s — retro de #785: era el palo largo de --rapida (5 min 41 s)
  'test_umbral_textura.js',            // 251 s — eran 2122 antes de que el arnés recordase
  'test_fase_rejilla_664.js',          // 200 s con carga — fase subpíxel en 50 celdas (#664, #810)
  'test_halo_v7_e2.js',                // 240 s
  'test_grano_sbf.js',                 // 128 s
  'test_halo_v7_e5.js',                // 110 s — mide la matriz en vivo (#294)
  'test_cumulo_render.js',             //  90 s
  'test_crowding_psolo.js',            //  77 s
  'test_551_no_desaparece.js',         //  76 s
  'test_halo_v7_e4.js',                //  75 s
  'test_grano_conservacion.js',        //  61 s
  'test_halo_v7_e1.js',                //  55 s
  'test_conservacion_sorteo.js',       //  41 s
  'test_harness_halo_v7.js',           //  33 s
  'test_grano_malla.js'                //  31 s
];
/* Los más largos de --rapida, medidos en CI con -j 4 (#903). Van delante: por
   orden alfabético, el de rotura arrancaba el último y corría solo 64 s. */
var ORDEN = LENTOS.concat([
  'test_arnes_auditoria_estrellas.js', //  75 s
  'test_veredicto_rotura_nucleo.js',   //  69 s
  'test_cruz_882.js',                  //  62 s
  'test_atribucion_615.js',            //  34 s
  'test_criterio_recuento.js'          //  31 s
]);
/* --rapida es lo que corre cada PR: con la red abierta, su duración y su color
   dependían de servidores ajenos (#903). El test que salga a la red falla con
   ERR_ACCESS_DENIED; lo que necesite va a scripts/fixtures/.
   shortcut: solo cierra la red de node; un `curl` lanzado por un test se escapa,
   subir a un contenedor sin red si alguno lo hace. */
var SIN_RED = ['--permission', '--allow-fs-read=*', '--allow-fs-write=*', '--allow-child-process',
               '--allow-worker', '--disable-warning=SecurityWarning'];
var CON_SERVIDOR_LOCAL = ['test_consumidores_dso.js'];   // levanta el suyo en 127.0.0.1
/* Fallos ESPERADOS: rojos conocidos, cada uno con su ticket. No es una tapadera
   —el test sigue corriendo y su salida sigue saliendo— es la LÍNEA BASE: sin
   ella, cuatro rojos de fondo hacen que el quinto, el que sí acaba de romper
   algo, no se distinga de los otros. La batería solo se pone roja cuando
   aparece uno NUEVO.

   Dos reglas para que la lista no se pudra:
   - Cada entrada lleva su número de issue. Sin ticket no entra: un rojo sin
     ticket es un rojo olvidado, no uno conocido.
   - Cuando un esperado se pone verde, el resumen lo dice y pide quitarlo. No
     rompe la batería por eso —ponerse verde es la buena noticia— pero se ve.
   - Cada entrada dice cuántas líneas FALLA da (`fallas`). Si el test da otras
     tantas, es el rojo conocido; si da otro número, es NUEVO: dentro de un
     fichero esperado también puede romperse un assert que estaba verde (#551). */
var ESPERADOS = {
  'test_galaxias_sin_bt.js': { fallas: 3, motivo: 'NGC 1275, NGC 1068 y NGC 3031 siguen con el centro a más de 4″: en la primera, el centro nuevo deja que la máscara de una estrella vecina tape el núcleo; las otras dos esperan a su ficha del banco DSO (ADR 0077), #941 y #940' }
};

// Líneas FALLA de una salida: la marca que imprimen todos los tests del repo.
function contarFallas(salida) { return (salida.match(/^\s*FALLA\b/gm) || []).length; }
function esConocido(f) { return ESPERADOS[f] && contarFallas(salidas[f]) === ESPERADOS[f].fallas; }

var args = process.argv.slice(2);
function opcion(nombre) {
  var i = args.indexOf(nombre);
  return i >= 0 ? args[i + 1] : null;
}
var rapida = args.indexOf('--rapida') >= 0;
var solo = opcion('--solo');
var trabajos = Number(opcion('-j')) || CONCURRENCIA_DEFECTO;

// Sin --allow-net, --permission no cierra la red: --rapida correría con ella abierta y sin decirlo (#911).
if (rapida && !process.allowedNodeEnvironmentFlags.has('--allow-net')) {
  console.error('--rapida necesita Node 26, el que usa CI: este es ' + process.version
    + ' y no tiene --allow-net, con la que se cierra la red a los tests.');
  process.exit(1);
}

var ficheros = fs.readdirSync(DIR)
  .filter(function (f) { return /^test_.*\.js$/.test(f); })
  .filter(function (f) { return !(rapida && LENTOS.indexOf(f) >= 0); })
  .filter(function (f) { return !solo || f.indexOf(solo) >= 0; })
  // Los lentos primero, y entre ellos por el orden en que están medidos.
  .sort(function (a, b) {
    var ia = ORDEN.indexOf(a), ib = ORDEN.indexOf(b);
    if (ia < 0) ia = Infinity;
    if (ib < 0) ib = Infinity;
    return ia - ib || a.localeCompare(b);
  });

if (!ficheros.length) { console.error('Ningún test casa con el filtro.'); process.exit(1); }

console.log(ficheros.length + ' tests, ' + trabajos + ' a la vez'
  + (rapida ? ' (--rapida: sin los ' + LENTOS.length + ' lentos)' : '')
  + (solo ? ' (--solo ' + solo + ')' : ''));

var siguiente = 0, vivos = 0, hechos = 0;
var fallos = [], salidas = {}, arranque = Date.now();

function lanzar() {
  while (vivos < trabajos && siguiente < ficheros.length) {
    correr(ficheros[siguiente++]);
  }
  if (!vivos && siguiente >= ficheros.length) resumen();
}

function correr(f) {
  vivos++;
  var t0 = Date.now(), trozos = [];
  var permisos = !rapida ? [] : CON_SERVIDOR_LOCAL.indexOf(f) >= 0 ? SIN_RED.concat('--allow-net') : SIN_RED;
  var p = spawn(process.execPath, permisos.concat(path.join(DIR, f)), { cwd: path.dirname(DIR) });
  p.stdout.on('data', function (c) { trozos.push(c); });
  p.stderr.on('data', function (c) { trozos.push(c); });
  p.on('close', function (codigo) {
    vivos--; hechos++;
    var s = Math.round((Date.now() - t0) / 1000);
    if (codigo !== 0) { fallos.push(f); salidas[f] = Buffer.concat(trozos).toString(); }
    console.log((codigo === 0 ? '  ok    ' : '  FALLA ')
      + f + (s >= 5 ? '  (' + s + ' s)' : '')
      + '   [' + hechos + '/' + ficheros.length + ']');
    lanzar();
  });
}

function resumen() {
  var total = Math.round((Date.now() - arranque) / 1000);
  console.log('\n' + ficheros.length + ' tests en ' + Math.floor(total / 60)
    + ' min ' + (total % 60) + ' s');

  var nuevos = fallos.filter(function (f) { return !esConocido(f); });
  var conocidos = fallos.filter(esConocido);
  /* Un esperado que ya no falla: se corrió y salió verde. Solo se puede decir de
     los que se corrieron —con --rapida o --solo la mitad no se lanza y callar es
     lo correcto, no dar por arreglado lo que nadie ha probado. */
  var arreglados = Object.keys(ESPERADOS).filter(function (f) {
    return ficheros.indexOf(f) >= 0 && fallos.indexOf(f) < 0;
  });

  if (conocidos.length) {
    console.log('\n' + conocidos.length + ' fallo(s) ESPERADO(S), con ticket:');
    conocidos.forEach(function (f) { console.log('  ' + f + '  ' + ESPERADOS[f].motivo); });
  }
  if (arreglados.length) {
    console.log('\nya no falla(n) — quítalo(s) de ESPERADOS en ' + path.basename(__filename) + ':');
    arreglados.forEach(function (f) { console.log('  ' + f + '  ' + ESPERADOS[f].motivo); });
  }

  if (!nuevos.length) {
    console.log(conocidos.length ? '\nSin fallos nuevos' : '\nTodo OK');
    process.exit(0);
  }
  console.log('\n' + nuevos.length + ' FALLOS NUEVOS:');
  nuevos.forEach(function (f) {
    console.log('\n───── ' + f + ' ─────');
    if (ESPERADOS[f]) console.log('ESPERADO con ' + ESPERADOS[f].fallas + ' línea(s) FALLA y da '
      + contarFallas(salidas[f]) + ': algo más se ha roto (' + ESPERADOS[f].motivo + ')');
    // Solo la cola: lo que interesa de un test propio es el veredicto final.
    console.log(salidas[f].trim().split('\n').slice(-15).join('\n'));
  });
  process.exit(1);
}

lanzar();
