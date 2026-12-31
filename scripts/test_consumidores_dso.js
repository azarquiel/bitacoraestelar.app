#!/usr/bin/env node
/* Test de los CONSUMIDORES de la textura DSO (T7, #204).

   bitacora-ps1.js lee window.BitacoraPNG16 y window.BITACORA_DSO_TEXTURAS en
   tiempo de llamada (ADR 0020: el orden de los <script> importa y solo el
   guardián lo dice). Aquí se fija que las dos páginas cargan los dos ficheros
   ANTES de bitacora-ps1.js, y que el servidor de desarrollo sirve dso/ con su
   tipo correcto (el PNG de 16 bits se lee con fetch, no con <img>).

   Sin dependencias:  node scripts/test_consumidores_dso.js */
'use strict';

var fs = require('fs');
var path = require('path');
var http = require('http');
var net = require('net');
var cp = require('child_process');

var RAIZ = path.join(__dirname, '..');
var fallos = 0, comprobaciones = 0;
function ok(cond, et) {
  comprobaciones++;
  if (cond) { console.log('  ok   ' + et); }
  else { fallos++; console.log('  FALLA ' + et); }
}

var PAGINAS = ['simulador_ocular/ocular-wordpress.html',
               'registro/registrar-observacion-wordpress.html'];
PAGINAS.forEach(function (p) {
  var html = fs.readFileSync(path.join(RAIZ, p), 'utf8');
  function pos(f) {
    // El registro los lleva inertes (data-sim-src) y el formulario los inyecta
    // en el orden del HTML: la regla del orden es la misma.
    var m = html.match(new RegExp('<script (?:type="text/plain" data-sim-)?src="/wp-content/uploads/bitacora/' + f.replace(/\./g, '\\.') + '"( defer)?>'));
    return m ? m.index : -1;
  }
  var ps1 = pos('bitacora-ps1.js'), png = pos('bitacora-png16.js'), man = pos('dso-texturas-datos.js');
  console.log(p + ':');
  ok(ps1 >= 0, 'carga bitacora-ps1.js');
  ok(png >= 0 && png < ps1, 'bitacora-png16.js va antes que bitacora-ps1.js');
  ok(man >= 0 && man < ps1, 'dso-texturas-datos.js va antes que bitacora-ps1.js');
});

/* Carga perezosa del simulador en el registro: ninguno de sus ficheros baja al
   abrir la página, gaia-color sigue antes que gaia-render (lo lee al evaluarse)
   y el formulario los inyecta conservando el orden. */
(function () {
  var html = fs.readFileSync(path.join(RAIZ, PAGINAS[1]), 'utf8');
  var js = fs.readFileSync(path.join(RAIZ, 'registro/resources/js/bitacora-formulario.js'), 'utf8');
  var arranque = (html.match(/<script src="[^"]+" defer>/g) || []).join(' ');
  console.log('registro, simulador perezoso:');
  ok(!/gaia-render|gaia-color|bitacora-ps1|png16|cumulos|galaxias|nebulosas|globulares|brillantes|texturas/.test(arranque),
     'ningún fichero del simulador se carga al arrancar');
  ok((html.match(/data-sim-src=/g) || []).length === 11, 'las 11 etiquetas del simulador van inertes');
  // La carga es todo o nada: el aviso va aparte para que, si falta, «Generar» siga abriendo (#908).
  ok(/<script src="[^"]*bitacora-penumbra\.js" defer>/.test(html), 'el aviso de penumbra no va en el lote del simulador');
  ok(html.indexOf('bitacora-gaia-color.js') < html.indexOf('bitacora-gaia-render.js'), 'gaia-color va antes que gaia-render');
  ok(/script\[data-sim-src\]/.test(js) && /s\.async\s*=\s*false/.test(js), 'el formulario los inyecta en orden (async=false)');
  ok(/if\(!_simListo \|\| !window\.BitacoraGaiaRender\)/.test(js), 'el modal espera al lote entero, no solo a gaia-render');

  /* El cargador, con un DOM de mentira: falla el primero (gaia-color), el lote
     no se da por listo y el reintento reinyecta los tres, en orden. */
  var a = js.indexOf('  var _simCarga=null'), b = js.indexOf('  function precalentarSim(e){');
  var falla = { a: true }, creados = [];
  var doc = {
    querySelectorAll: function () { return ['a', 'b', 'c'].map(function (n) { return { getAttribute: function () { return n; } }; }); },
    createElement: function () { return { remove: function () {} }; },
    head: { appendChild: function (s) { creados.push(s.src + ':' + s.async); setTimeout(function () { falla[s.src] ? s.onerror() : s.onload(); }, 0); } }
  };
  var sim = new Function('document', js.slice(a, b) + '; return { cargar: cargarSimulador, listo: function(){ return _simListo; } };')(doc);
  var p1 = sim.cargar();
  ok(p1 === sim.cargar(), 'dos llamadas seguidas comparten la carga');
  p1.then(function () { ok(false, 'un fichero caído rechaza la carga'); }, function () {
    ok(creados.join() === 'a:false,b:false,c:false' && !sim.listo(), 'un fichero caído: rechaza y el lote no queda listo');
    falla = {}; creados = [];
    return sim.cargar().then(function () {
      ok(creados.join() === 'a:false,b:false,c:false' && sim.listo(), 'el reintento reinyecta el lote entero y queda listo');
      creados = [];
      return sim.cargar().then(function () { ok(creados.length === 0, 'ya listo, no vuelve a inyectar'); });
    });
  }).catch(function (e) { ok(false, 'cargador: ' + e); });   // acaba antes que php -S: el recuento final lo vigila
})();

/* Servidor de desarrollo: un php -S efímero sobre una copia de la fixture en
   simulador_ocular/dso/ (ignorado en git), que se borra al acabar. */
var DSO = path.join(RAIZ, 'simulador_ocular/dso');
/* El hash sale del directorio, no cableado: subir `GENERADOR` renombra el banco
   entero (ADR 0026) y este test no tiene por qué enterarse. El id sí va a mano
   —'NGC_5194' es lo que devuelve ps1IdTextura('NGC 5194')— porque este test no
   arranca `window` ni PS1 a propósito: mide el orden de los `<script>` y el tipo
   que sirve el servidor, no la ley.

   Exactamente una, y con su PNG al lado, como `lib_parche_publicado.js`: dos
   versiones del mismo objeto en el directorio —un renombrado a medias— cogerían
   la que dijese el orden de `readdirSync`, y ninguna cogería un `undefined` que
   revienta tres líneas más abajo sin decir por qué. */
var FIXDIR = path.join(RAIZ, 'scripts/fixtures/dso'), FIXID = 'NGC_5194';
var pares = fs.readdirSync(FIXDIR).filter(function (n) {
  return n.indexOf(FIXID + '.') === 0 && /\.json$/.test(n) && n.indexOf('.fila.') < 0 &&
    fs.existsSync(path.join(FIXDIR, n.replace(/\.json$/, '.png')));
});
if (pares.length !== 1) {
  console.log('  FALLA la fixture de ' + FIXID + ' en ' + path.relative(RAIZ, FIXDIR) + ': ' +
    (pares.length ? 'hay ' + pares.length + ' (' + pares.join(', ') + ')'
                  : 'no hay ninguna con su PNG'));
  process.exit(1);
}
var FIX = path.join(FIXDIR, pares[0].replace(/\.json$/, ''));
var NOMBRE = '_test_consumidores.' + process.pid;
var creado = !fs.existsSync(DSO);
fs.mkdirSync(DSO, { recursive: true });   // dos copias a la vez (bateria -j 2) no chocan
function limpiar() {
  try {
    fs.unlinkSync(path.join(DSO, NOMBRE + '.png'));
    fs.unlinkSync(path.join(DSO, NOMBRE + '.json'));
    if (creado) fs.rmdirSync(DSO);
  } catch (e) {}
}

var PUERTO, srv, T0;
/* Puerto libre de verdad: el SO lo asigna y se suelta justo antes del php -S. */
function puertoLibre() {
  return new Promise(function (res, rej) {
    var s = net.createServer();
    s.on('error', rej);
    s.listen(0, '127.0.0.1', function () { var p = s.address().port; s.close(function () { res(p); }); });
  });
}

function pedir(ruta) {
  return new Promise(function (res) {
    http.get({ host: '127.0.0.1', port: PUERTO, path: ruta }, function (r) {
      var trozos = [];
      r.on('data', function (d) { trozos.push(d); });
      r.on('end', function () {
        res({ estado: r.statusCode, tipo: r.headers['content-type'] || '', cuerpo: Buffer.concat(trozos) });
      });
    }).on('error', function () { res(null); });
  });
}
/* Hasta n intentos de 100 ms (#652). Dice por qué acabó: con la batería en
   paralelo un php -S lento y uno roto daban el mismo rojo sin cifra. */
function esperar(n) {
  if (srv.exitCode !== null || srv.signalCode !== null)   // php murió (puerto pisado)
    return Promise.resolve({ muerto: srv.exitCode !== null ? 'exitCode ' + srv.exitCode : 'señal ' + srv.signalCode });
  return pedir('/').then(function (r) {
    if (r) return { r: r };
    if (n <= 0) return {};
    return new Promise(function (s) { setTimeout(s, 100); }).then(function () { return esperar(n - 1); });
  });
}
function segundos(ms) { return (ms / 1000).toFixed(1).replace('.', ',') + ' s'; }

puertoLibre().then(function (p) {
  PUERTO = p;
  T0 = Date.now();
  // El servidor de PHP crea el bloqueo de opcache en /tmp, que un sandbox no deja escribir: muere al arrancar (254).
  srv = cp.spawn('php', ['-d', 'opcache.lockfile_path=' + require('os').tmpdir(), '-S', '127.0.0.1:' + PUERTO, 'scripts/dev_servidor_ocular.php'],
                 { cwd: RAIZ, stdio: 'ignore' });
  return new Promise(function (res, rej) {
    srv.on('error', rej);
    srv.on('spawn', res);
  });
}).then(function () {
  fs.copyFileSync(FIX + '.png', path.join(DSO, NOMBRE + '.png'));
  fs.copyFileSync(FIX + '.json', path.join(DSO, NOMBRE + '.json'));
  return esperar(100).then(function (e) { e.ms = Date.now() - T0; return e; });
}).then(function (e) {
  console.log('scripts/dev_servidor_ocular.php:');
  ok(e.r, e.r ? 'php -S contesta en ' + segundos(e.ms)
             : e.muerto ? 'php -S arranca: php murió (' + e.muerto + ') a los ' + segundos(e.ms)
                        : 'php -S arranca: tiempo agotado, sin respuesta en ' + segundos(e.ms));
  var base = '/wp-content/uploads/bitacora/dso/' + NOMBRE;
  return Promise.all([pedir(base + '.png'), pedir(base + '.json'),
                      pedir('/wp-content/uploads/bitacora/dso/../ocular-wordpress.html')]);
}).then(function (r) {
  var png = r[0], json = r[1], fuga = r[2];
  ok(png && png.estado === 200 && /^image\/png/.test(png.tipo), 'sirve dso/*.png como image/png');
  ok(png && png.cuerpo.length === fs.statSync(FIX + '.png').size && png.cuerpo[0] === 0x89,
     'el PNG llega entero y sin tocar');
  ok(json && json.estado === 200 && /^application\/json/.test(json.tipo), 'sirve dso/*.json como application/json');
  /* Mutación que lo pone rojo (ADR 0005): admitir «/» en la clase de caracteres
     de la regex del PHP ([A-Za-z0-9._/-]+) sirve ocular-wordpress.html por aquí. */
  ok(!fuga || fuga.estado !== 200 || !/sim-aux2-input/.test(String(fuga.cuerpo)), 'no sale de dso/ con ../');
  /* Guardián de cardinalidad (ADR 0005): si un then se salta por una excepción
     tragada, el recuento baja de 11 aunque `fallos` siga a 0. */
  ok(comprobaciones >= 20, 'se ejecutaron todas las comprobaciones (' + comprobaciones + ' ≥ 20)');
  console.log(fallos ? '\n' + fallos + ' fallo(s).' : '\nTodo verde.');
  process.exitCode = fallos ? 1 : 0;
}).catch(function (e) {
  console.error('EXCEPCIÓN: ' + (e && e.stack || e));
  process.exitCode = 1;
}).then(function () {
  limpiar();
  if (srv && srv.exitCode === null) srv.kill();
});
