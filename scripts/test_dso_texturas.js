#!/usr/bin/env node
/* El generador de texturas DSO (scripts/gen_dso_texturas.js) por el lado del
   ESCRITOR: lo que test_fuente_parche.js prueba es el lector.

   Lo que se vigila aquí:

     · el hash de versión depende de TODO lo que determina los píxeles y de nada
       más, porque la URL que lo lleva es inmutable: dos texturas distintas con
       el mismo nombre serían una imagen vieja servida para siempre;
     · el generador encuentra los objetos por los dos formatos de nombre que
       conviven en el catálogo ('NGC 5194' y 'NGC0040'), y su motivo de ausencia
       es el mismo veredicto que el del banco;
     · el manifiesto commiteado es exactamente el que sale de los sidecars
       commiteados: si alguien edita uno de los dos a mano, se ve;
     · y cubre el banco del ADR 0024: los controles de exclusión salen «fila»
       con su motivo y sin red, y un objeto sin textura NO tiene fila, porque
       una fila sin motivo apagaría el respaldo por proxy en silencio. La
       cardinalidad la devuelve lib_banco_dso.js, no este fichero (ADR 0005);
     · la ausencia se juzga DENTRO de la extensión del objeto y no en el parche
       ni en la escena (#229): un objeto entero dentro del agujero sale «fila»
       con motivo `ausencia-excesiva`, y uno con la ausencia repartida por fuera
       y el interior medido sigue siendo `imagen`;
     · el informe (docs/validacion/dso_texturas_informe.md) sale de lo escrito y
       regenerarlo no cambia un byte;
     · y los bits publicados son los que dicen ser: la textura del banco, leída
       con el decodificador del navegador y recodificada con los parámetros de
       su sidecar, vuelve a dar los mismos 16 bits.

   Sin red y sin $PS1_HARNESS_DIR: todo sale de scripts/fixtures/dso/.

   Uso:  node scripts/test_dso_texturas.js */
'use strict';

var fs = require('fs'), path = require('path');
var RAIZ = path.join(__dirname, '..');
global.window = global.window || {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-png16.js'));
var PS1 = window.BitacoraPS1, P16 = window.BitacoraPNG16;
var G = require('./gen_dso_texturas.js');

var fallos = 0, comprobaciones = 0;
function ok(c, t) {
  comprobaciones++;
  console.log('  ' + (c ? 'ok  ' : 'FALLO') + '  ' + t);
  if (!c) fallos++;
}

var M51 = { nombre: 'NGC 5194', ra: 202.47208, dec: 47.19667, ladoArcmin: 18.035 };

console.log('\nEl hash de versión:');
var v0 = G.version(M51, 1024);
ok(/^[0-9a-f]{8}$/.test(v0), 'son 8 hex (' + v0 + ')');
ok(G.version(M51, 1024) === v0, 'mismo objeto y mismos parámetros, mismo hash');
/* Cada campo, por separado: si uno dejara de entrar, dos parches distintos
   compartirían nombre de fichero y el segundo no llegaría nunca al navegador,
   porque la URL se sirve como inmutable. */
[['nombre', 'NGC 5195'], ['ra', 202.5], ['dec', 47.2], ['ladoArcmin', 18.04]].forEach(function (par) {
  var otro = {};
  Object.keys(M51).forEach(function (k) { otro[k] = M51[k]; });
  otro[par[0]] = par[1];
  ok(G.version(otro, 1024) !== v0, 'cambiar ' + par[0] + ' cambia el hash');
});
ok(G.version(M51, 2048) !== v0, 'cambiar la resolución de salida cambia el hash');
/* #370: el camino nativo cambia los píxeles con los mismos parámetros, así que
   entra en el hash; el de `fitscut` no, para no republicar el banco por él. */
ok(G.version(M51, 1024, 'nativo') !== v0, 'el camino nativo cambia el hash');
ok(G.version(M51, 1024, 'fitscut') === v0, 'el camino de fitscut deja el hash de siempre');

console.log('\nEncontrar el objeto en el catálogo:');
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js'));
require(path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js'));
var m51 = G.filaDe('NGC 5194');
ok(!!m51 && m51[0] === 'NGC 5194', 'una galaxia, por su nombre literal');
/* Las nebulosas van 'NGC0040' y las galaxias 'NGC 5194': con una comparación
   literal, el generador no vería la mitad del catálogo. */
var pn = G.filaDe('NGC 40');
ok(!!pn, 'una nebulosa escrita «NGC 40», que en su catálogo es «NGC0040»');
ok(G.filaDe('no existe tal cosa') === null, 'y lo que no está devuelve null');

console.log('\nPor qué un objeto no tiene textura:');
ok(G.motivoAusencia(m51) === '', 'M51 sí puede tenerla');
var m31 = G.filaDe('NGC 224'), ngc55 = G.filaDe('NGC 55');
ok(!!m31 && G.motivoAusencia(m31) === 'no-cabe', 'M31 no cabe en el parche');
ok(!!ngc55 && G.motivoAusencia(ngc55) === 'sur', 'NGC 55 está por debajo de −30° (' +
   (ngc55 ? G.motivoAusencia(ngc55) : '—') + ')');

/* Sobre el DIRECTORIO DE SALIDA, no solo sobre las fixtures (#258): desde que
   los sidecars del banco van en git —solo se ignoran los PNG—, las filas del
   manifiesto vuelven a tener todas su origen en el repositorio, y regenerar
   mirando solo `scripts/fixtures/dso/` declararía de menos. `sidecarsUnicos` ya
   junta los dos directorios, así que esto los cubre a la vez.

   Y se compara la CADENA, sin escribir: el fichero de producción no se toca.
   Sobreescribirlo para releerlo y restaurarlo era inocuo con seis filas; con
   setenta y cuatro, un test interrumpido deja el manifiesto hecho un muñón. */
console.log('\nEl manifiesto commiteado sale de los sidecars commiteados:');
var antes = fs.readFileSync(G.MANIFIESTO, 'utf8');
var m = G.textoManifiesto(G.DSO), n = m.filas;
var despues = m.texto;
ok(antes === despues, 'regenerarlo no cambia un byte (' + n + ' fila(s))');
ok(G.textoManifiesto(G.FIXTURES).texto === despues,
   'ni con `--dir scripts/fixtures/dso`: el banco no se cae del manifiesto');
function sidecarsDe(d) {
  return fs.existsSync(d) ? fs.readdirSync(d).filter(function (f) { return /\.json$/.test(f); }) : [];
}
/* Uno por objeto, no uno por fichero: un objeto que esté en los dos directorios
   —las fixtures y la salida— aporta una sola fila. */
/* Con la MISMA prioridad que el generador (veredicto medido > textura > el resto
   de veredictos): si un objeto tuviera las dos cosas, aquí y allí tiene que
   contar igual, o la cuenta discreparía por un empate mal resuelto. */
function rango(s) { return s.modelo !== 'fila' ? 1 : (s.motivo === 'ausencia-excesiva' ? 2 : 0); }
var mandaPorNombre = {};
[G.FIXTURES, G.DSO].forEach(function (d) {
  sidecarsDe(d).forEach(function (f) {
    var s = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')), v = mandaPorNombre[s.nombre];
    if (!v || rango(s) >= rango(v)) mandaPorNombre[s.nombre] = s;
  });
});
var modeloPorNombre = {};
Object.keys(mandaPorNombre).forEach(function (nom) {
  modeloPorNombre[nom] = mandaPorNombre[nom].modelo !== 'fila' ? 'imagen' : 'fila';
});
var nombresSidecar = Object.keys(modeloPorNombre);
var sidecars = nombresSidecar.filter(function (x) { return modeloPorNombre[x] === 'imagen'; }).length;
ok(n === nombresSidecar.length + G.filasControl().length,
   'una fila por sidecar y una por control, ni más ni menos');

/* El banco lo fija el ADR 0024 y lo devuelve lib_banco_dso.js: ni la lista ni su
   tamaño se escriben aquí (ADR 0005), porque clavar el número hace que el
   guardián falle el día que el catálogo crezca en vez de crecer con él. */
console.log('\nEl manifiesto cubre el banco (ADR 0024):');
var B = require('./lib_banco_dso.js')(window.BitacoraGaiaRender);
var b = B.banco();
b.avisos.forEach(function (a) { console.log('  AVISO · ' + a); });
/* Se lee el manifiesto RECIÉN generado (`despues`), no el commiteado: la
   comprobación de arriba ya dice que son el mismo byte a byte, así que juzgar el
   generado ata estas promesas al código y no solo al fichero de git. */
var MAN = (new Function('window', despues + ';return window.BITACORA_DSO_TEXTURAS;'))({});
function filaMan(nombre) {
  for (var i = 0; i < MAN.length; i++) if (MAN[i][0] === nombre) return MAN[i];
  return null;
}
ok(b.objetos.length > 0 && b.controles.length > 0,
   'el banco trae ' + b.objetos.length + ' objetos y ' + b.controles.length + ' controles');

/* Los controles, uno a uno: son la promesa de que «no tiene textura» viaja como
   dato con su motivo, y no como silencio que el runtime resolvería pidiendo el
   FITS al proxy. La cardinalidad de este bucle la pone el banco. */
b.controles.forEach(function (c) {
  var f = filaMan(c.fila ? c.fila[0] : c.nombre);
  var bien = !!f && f[1] === 'fila' && f[6] === c.esperado && f[2] === '';
  ok(bien, 'el control ' + c.nombre + ' sale «fila» con motivo «' + c.esperado + '»' +
     (bien ? '' : ' — y sale ' + JSON.stringify(f)));
});

/* «Sin pedir red» no es una promesa del runtime aquí: es que el veredicto de los
   controles se calcula del catálogo. Con `fetch` puesto a estallar, sigue. */
var fetchOriginal = global.fetch;
global.fetch = function () { throw new Error('el generador ha pedido red'); };
var control0 = null, exploto = '';
try { control0 = G.filasControl(); } catch (e) { exploto = e.message; }
global.fetch = fetchOriginal;
ok(control0 && control0.length === b.controles.length && !exploto,
   'las filas de los controles salen sin una sola petición' + (exploto ? ' — ' + exploto : ''));

/* Un objeto del banco está en el manifiesto si —y solo si— tiene su textura
   escrita: sin fila, el runtime cae al proxy, que es el régimen mixto de la
   fase 1. Una fila «fila» con motivo vacío apagaría ese respaldo en silencio. */
var enManifiesto = 0, alProxy = 0, resueltos = 0, malos = [];
b.objetos.forEach(function (o) {
  var f = filaMan(o.nombre);
  var id = window.BitacoraPS1.ps1IdTextura(o.nombre);
  /* En los dos directorios (#258): el sidecar de un objeto del banco vive en
     `simulador_ocular/dso/` y el de los golden en las fixtures, y los dos están
     en git. Mirar solo las fixtures haría «está en el manifiesto sin sidecar»
     de las 57 filas legítimas de la tirada. */
  var hay = [G.FIXTURES, G.DSO].some(function (d) {
    return sidecarsDe(d).some(function (x) { return x.indexOf(id + '.') === 0; });
  });
  if (hay) resueltos++;
  if (!f) { alProxy++; if (hay) malos.push(o.nombre + ' tiene sidecar y no está en el manifiesto'); return; }
  enManifiesto++;
  if (!hay) malos.push(o.nombre + ' está en el manifiesto sin sidecar');
  if (f[1] === 'fila' && !f[6]) malos.push(o.nombre + ' es «fila» sin motivo');
});
ok(enManifiesto + alProxy === b.objetos.length && !malos.length,
   'los ' + b.objetos.length + ' objetos del banco: ' + enManifiesto + " declarados, " +
   alProxy + ' al proxy' + (malos.length ? ' — ' + malos.join('; ') : ''));

/* Decisión 9.1 del ADR 0024: en el repositorio van las texturas de los 11
   objetos golden, las dos de DE_TEST (#903) «y solo esas». El banco entero son 93 MB y no entra; los
   otros 58 se descargan como hoy. La lista la pone lib_banco_dso.js. */
console.log('\nEstán versionadas las texturas del banco golden y las de los tests, y solo esas:');
var enRepo = {};
fs.readdirSync(G.FIXTURES).forEach(function (f) {
  var m = /^(.+)\.[0-9a-f]{8}\.(png|json)$/.exec(f);
  if (m) enRepo[m[1]] = (enRepo[m[1]] || 0) + 1;
});
B.GOLDEN.concat(B.DE_TEST).forEach(function (n) {
  ok(enRepo[PS1.ps1IdTextura(n)] === 2, n + ' tiene su PNG y su sidecar en scripts/fixtures/dso/');
});
/* Las aproximadas (ADR 0060) también: su textura sale de un FITS IPHAS que no
   está en el banco PS1 y el repo es su única copia publicable. */
PS1.PS1_CLN_APROXIMADAS.forEach(function (n) {
  ok(enRepo[PS1.ps1IdTextura(n)] === 2, n + ' (aproximada, IPHAS) tiene su PNG y su sidecar en scripts/fixtures/dso/');
});
var versionadas = B.GOLDEN.concat(B.DE_TEST, PS1.PS1_CLN_APROXIMADAS);
var sobran = Object.keys(enRepo).filter(function (id) {
  return !versionadas.some(function (n) { return PS1.ps1IdTextura(n) === id; });
});
ok(!sobran.length, 'y no hay ninguna textura de más' + (sobran.length ? ': ' + sobran.join(', ') : ''));

/* El lado con que se pinta es el de la textura (ADR 0034): la columna 7 del
   manifiesto tiene que ser EXACTAMENTE el `ladoArcmin` del sidecar de su
   versión —el que entró en el hash—, y el campo tiene que pintar con ella y no
   con la regla del catálogo. Sin lo primero, un lado medido se perdería al
   regenerar; sin lo segundo, el parche no encajaría en el lienzo. */
console.log('\nEl lado del manifiesto es el de la textura:');
var MAN = (new Function('window', fs.readFileSync(G.MANIFIESTO, 'utf8') + ';return window.BITACORA_DSO_TEXTURAS;'))({});
var ladoMal = MAN.filter(function (r) {
  if (r[1] !== 'imagen') return false;
  var id = PS1.ps1IdTextura(r[0]), sc = null;
  [G.DSO, G.FIXTURES].forEach(function (d) {
    var p = path.join(d, id + '.' + r[2] + '.json');
    if (!sc && fs.existsSync(p)) sc = JSON.parse(fs.readFileSync(p, 'utf8'));
  });
  return !sc || r[7] !== sc.ladoArcmin;
}).map(function (r) { return r[0]; });
ok(!ladoMal.length, 'cada fila de imagen lleva el ladoArcmin exacto de su sidecar' +
   (ladoMal.length ? ': ' + ladoMal.join(', ') : ''));
(function () {
  var guardado = window.BITACORA_DSO_TEXTURAS;
  var neb = window.BITACORA_NEBULOSAS.filter(function (f) { return f[0] === 'NGC2068'; })[0];
  var catalogo = [neb], regla = PS1.ps1LadoArcmin(neb[4]);
  window.BITACORA_DSO_TEXTURAS = [['NGC2068', 'imagen', 'x', 1, 0.5, 0, '', 12.345]];
  var conLado = PS1.ps1GalaxiasDelCampo(catalogo, neb[2], neb[3], 10)[0];
  window.BITACORA_DSO_TEXTURAS = [['NGC2068', 'imagen', 'x', 1, 0.5, 0, '']];
  var sinLado = PS1.ps1GalaxiasDelCampo(catalogo, neb[2], neb[3], 10)[0];
  window.BITACORA_DSO_TEXTURAS = [['NGC2068', 'fila', '', 0, 0, 0, 'no-cabe', 12.345]];
  var deFila = PS1.ps1GalaxiasDelCampo(catalogo, neb[2], neb[3], 10)[0];
  window.BITACORA_DSO_TEXTURAS = guardado;
  ok(conLado && conLado.ladoArcmin === 12.345, 'el campo pinta con el lado de la fila de imagen');
  ok(sinLado && sinLado.ladoArcmin === regla, 'sin columna, el lado sale del catálogo, como antes');
  ok(deFila && deFila.ladoArcmin === regla, 'una fila sin imagen no impone lado');
})();

/* La ley del lado medido (ADR 0034), sin red. */
console.log('\nEl lado medido:');
(function () {
  var esc = PS1.ps1EscaleraLados(4.05).map(function (l) { return +l.toFixed(3); });
  ok(JSON.stringify(esc) === JSON.stringify([4.05, 6.075, 9.112, 13.669, 20]),
     'la escalera es ×1,5 desde el lado de catálogo y acaba en el tope (' + esc.join(', ') + ')');
  /* Los peldaños derivados no pueden arrastrar coma flotante al ceil de la
     salida: 1,80·1,5² = 4,050000000000001 daba 487 px (0,499″/px) y el
     generador no podía juzgar ese peldaño contra un vecino a 0,500, así que
     cinco nebulosas se quedaron a 2,70′ sin llegar al cielo. */
  var peorEsc = 0;
  [1.5, 1.8, 2.21, 2.7, 3.12, 4.05, 4.409000000000001, 6.36, 9, 12.73].forEach(function (l0) {
    PS1.ps1EscaleraLados(l0).slice(1).forEach(function (l) {
      /* Los que tocan el tope de píxeles (≥ 17,07′ y el de 20′) cambian de
         escala a propósito (regla C); ahí el vecino se re-pide a su escala. */
      var s = PS1.ps1SalidaParche(l);
      if (s >= PS1.cfg.salidaMax) return;
      var e = l * 60 / s;
      peorEsc = Math.max(peorEsc, Math.abs(e - PS1.cfg.escalaObjetivoAs) / PS1.cfg.escalaObjetivoAs);
    });
  });
  ok(peorEsc < 0.002, 'ningún peldaño bajo el tope se aparta de 0,5″/px más de un 0,2 % (' +
     (100 * peorEsc).toFixed(3) + ' %)');
  ok(PS1.ps1EscaleraLados(1.8)[2] === 4.05, 'y 1,80·1,5² es 4,05 exacto, no 4,050000000000001');
  ok(PS1.ps1LadoSeMide('RfN') && PS1.ps1LadoSeMide('HII') && PS1.ps1LadoSeMide('EmN') &&
     !PS1.ps1LadoSeMide('PN') && !PS1.ps1LadoSeMide('SNR') && !PS1.ps1LadoSeMide(''),
     'se mide el lado de las difusas sin borde real, no el de compactas ni galaxias');
  /* El caso de NGC 2064: un tramo encendido de una quinta parte de un lado. La
     mediana del lado entero lo deja pasar; la ley, por cuadrados, no. */
  var W = 200, d = new Float32Array(W * W), y, x;
  ok(PS1.ps1MarcoLlegaAlCielo(d, W, W, 0, 10).llega, 'un marco de cielo llega');
  for (y = 80; y < 120; y++) for (x = 0; x < 12; x++) d[y * W + x] = 100;
  var m = PS1.ps1MarcoLlegaAlCielo(d, W, W, 0, 10);
  ok(!m.llega && m.peor.E >= 100 && m.peor.O < m.suelo,
     'un tramo encendido en un solo lado basta para que no llegue (y se ve en qué lado)');
})();

/* Quién cubre a quién: sobre sidecars de mentira, con nombres reales del
   catálogo para que la clase sea la suya (NGC2064/2067 RfN, NGC6720 PN). */
(function () {
  function sc(nombre, ra, dec, lado, llega) {
    return { nombre: nombre, ra: ra, dec: dec, ladoArcmin: lado, version: 'x',
             marco: llega === undefined ? undefined : { regla: 'lado-medido', llega: llega } };
  }
  var c = G.cubiertas([sc('NGC2068', 10, 0, 20, true), sc('NGC2064', 10.1, 0.05, 9, false),
                       sc('NGC6720', 9.95, 0, 2, undefined)]);
  ok(c.NGC2064 === 'NGC2068' && !c.NGC6720 && !c.NGC2068,
     'el parche medido cubre a la difusa cuyo centro contiene, no a la compacta ni a sí mismo');
  var c2 = G.cubiertas([sc('NGC2064', 10, 0, 20, false), sc('NGC2068', 10.05, 0, 20, true)]);
  ok(c2.NGC2064 === 'NGC2068' && !c2.NGC2068,
     'con dos que se contienen, manda el que llega al cielo aunque el nombre vaya después');
  /* 2068 (20′) va primero por lado y cubre a 2067 (a 7,2′); 2064 está a 15′
     de 2068 —fuera de su caja— y a 7,8′ de 2067, dentro de la de 2067. */
  var c3 = G.cubiertas([sc('NGC2068', 10, 0, 20, true), sc('NGC2067', 10.12, 0, 19, true),
                        sc('NGC2064', 10.25, 0, 9, false)]);
  ok(c3.NGC2067 === 'NGC2068' && !c3.NGC2064,
     'una cubierta no cubre a nadie: lo que solo ella contenía sigue pintando');
  ok(!Object.keys(G.cubiertas([sc('NGC2068', 10, 0, 4.05, undefined), sc('NGC2067', 10.01, 0, 4.4, undefined)])).length,
     'sin lado medido no hay cobertura: el banco anterior a la ley no cambia');
})();

/* Reanudar no puede dar por buena una textura de la ley vieja en una clase
   que se mide: su nombre coincide con el del primer peldaño, pero nadie miró
   su marco. */
(function () {
  var tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dso-0034-'));
  fs.writeFileSync(path.join(tmp, 'NGC_X.v1.png'), 'x');
  fs.writeFileSync(path.join(tmp, 'NGC_X.v1.json'), JSON.stringify({ nombre: 'NGC X', vecino: {} }));
  var viejo = G.yaResuelto(tmp, 'NGC_X', 'v1', true), sinExigir = G.yaResuelto(tmp, 'NGC_X', 'v1', false);
  fs.writeFileSync(path.join(tmp, 'NGC_X.v1.json'), JSON.stringify({ nombre: 'NGC X', vecino: {}, marco: { regla: 'lado-medido' } }));
  var nuevo = G.yaResuelto(tmp, 'NGC_X', 'v1', true);
  fs.rmSync(tmp, { recursive: true, force: true });
  ok(!viejo && !!sinExigir && !!nuevo,
     'una textura sin `marco` no reanuda una clase de lado medido; con `marco`, sí');
})();

/* La regla de #229: si el objeto no tiene imagen DONDE ESTÁ EL OBJETO, no hay
   imagen. Se prueba sobre parches sintéticos —la regla es geométrica y no
   necesita PS1— y luego sobre el veredicto escrito, que sí sale de píxeles
   reales. Es un criterio y no un umbral: el corte está en «ningún píxel medido
   dentro del objeto», así que no hay ninguna raya que estos casos rocen. */
console.log('\nAusencia excesiva: dónde se mide y qué se exige:');
var galSint = { nombre: 'sintética', ra: 0, dec: 0, ladoArcmin: 1, reArcsec: 10, ba: 1, pa: 0, clase: '' };
var LADO = 64, fitsSint = { ancho: LADO, alto: LADO, escalaAs: 1, wcs: null };
var afinSint = PS1.ps1AfinParche(fitsSint, galSint);
function parche(dentroNaN, fueraNaN) {
  var d = new Float32Array(LADO * LADO);
  for (var y = 0; y < LADO; y++) for (var x = 0; x < LADO; x++) {
    var dx = x - afinSint.cx, dy = y - afinSint.cy;
    var dentro = dx * dx + dy * dy <= 10 * 10;
    d[y * LADO + x] = (dentro ? dentroNaN : fueraNaN) ? NaN : 1;
  }
  return d;
}
var rSint = G.radioObjetoAs(galSint), extSint = G.extensionDelObjeto(galSint, afinSint);
ok(rSint === 10, 'sin borde real, la extensión del objeto es r_e (' + rSint + '″)');
/* Una compacta (PN/SNR) sí tiene borde físico, y es más ancho que su r_e: si la
   regla midiera con r_e en las compactas, juzgaría solo el 60 % del objeto. */
var galPN = { nombre: 'pn', ra: 0, dec: 0, ladoArcmin: 1, reArcsec: 10, ba: 1, pa: 0, clase: 'PN' };
ok(G.radioObjetoAs(galPN) === PS1.ps1RadioBordeAs(galPN) && G.radioObjetoAs(galPN) > 10,
   'y en una compacta es el borde real, no r_e (' + G.radioObjetoAs(galPN).toFixed(1) + '″)');

var todoDentro = G.ausenciaEnObjeto(parche(true, false), LADO, LADO, afinSint, extSint);
ok(todoDentro.n > 0 && todoDentro.frac === 1 && G.ausenciaExcesiva(todoDentro),
   'el objeto entero dentro del agujero: ' + todoDentro.ausentes + '/' + todoDentro.n + ' → fila');
/* El control: NGC 253 es esto, la ausencia repartida por fuera mientras el
   interior está medido. Sigue siendo `imagen` pase lo que pase con el parche. */
var soloFuera = G.ausenciaEnObjeto(parche(false, true), LADO, LADO, afinSint, extSint);
ok(soloFuera.frac === 0 && !G.ausenciaExcesiva(soloFuera),
   'ausencia repartida fuera del objeto y el interior medido: sigue siendo imagen');
var casiTodo = parche(true, false);
casiTodo[Math.round(afinSint.cy) * LADO + Math.round(afinSint.cx)] = 1;
var unPixel = G.ausenciaEnObjeto(casiTodo, LADO, LADO, afinSint, extSint);
ok(unPixel.frac < 1 && !G.ausenciaExcesiva(unPixel),
   'con un solo píxel medido dentro ya hay imagen: el criterio no es un umbral');
/* Un objeto sin extensión en el catálogo no lo juzga esta regla: no hay nada
   que medir, y `n = 0` no puede significar «todo ausente». */
var galSinR = { nombre: 'sin r_e', ra: 0, dec: 0, ladoArcmin: 1, reArcsec: 0, ba: 1, pa: 0, clase: '' };
var sinR = G.ausenciaEnObjeto(parche(true, true), LADO, LADO, afinSint,
                              G.extensionDelObjeto(galSinR, afinSint));
ok(sinR.n === 0 && !G.ausenciaExcesiva(sinR), 'sin extensión medible, no hay veredicto');
/* La región es la ELIPSE del objeto, no un círculo: la pertenencia la decide
   `ps1FuenteEnEscena`, así que un objeto de canto no arrastra al veredicto el
   cielo que tiene por encima y por debajo. */
var galPlana = { nombre: 'de canto', ra: 0, dec: 0, ladoArcmin: 1, reArcsec: 10, ba: 0.2, pa: 0, clase: '' };
var plana = G.ausenciaEnObjeto(parche(true, false), LADO, LADO, afinSint,
                               G.extensionDelObjeto(galPlana, afinSint));
ok(plana.n > 0 && plana.n < todoDentro.n * 0.5,
   'con b/a = 0,2 la región es la elipse y no el círculo (' + plana.n + ' px de ' +
   todoDentro.n + ')');

/* Y el veredicto escrito, sobre píxeles reales. El nombre no se escribe aquí: se
   lee de los sidecars de las fixtures (ADR 0005), que es quien lo sabe. */
var excesivas = fs.readdirSync(G.FIXTURES).filter(function (f) { return /\.fila\.json$/.test(f); })
  .map(function (f) { return JSON.parse(fs.readFileSync(path.join(G.FIXTURES, f), 'utf8')); })
  .filter(function (s) { return s.motivo === 'ausencia-excesiva'; });
ok(excesivas.length > 0, 'hay ' + excesivas.length + ' objeto(s) con veredicto de ausencia excesiva');
excesivas.forEach(function (s) {
  var f = filaMan(s.nombre);
  ok(!!f && f[1] === 'fila' && f[6] === 'ausencia-excesiva' && f[2] === s.version,
     s.nombre + ' viaja al runtime como «fila» con motivo «ausencia-excesiva»' +
     (f ? '' : ' — y no está en el manifiesto'));
  /* Reanudable y auditable: el veredicto conserva con qué se midió, para poder
     revisarlo sin volver a bajar el parche. */
  ok(!!s.auditoria && s.auditoria.fracAusenciaObjeto === 1 && s.auditoria.radioObjetoAs > 0 &&
     s.auditoria.pxObjeto > 0,
     'y con su auditoría: ' + (s.auditoria ? s.auditoria.pxObjeto + ' px dentro de ' +
     s.auditoria.radioObjetoAs.toFixed(1) + '″, todos ausentes' : 'NO LA TRAE'));
  var id = PS1.ps1IdTextura(s.nombre);
  var pngs = fs.readdirSync(G.FIXTURES).filter(function (f) {
    return f.indexOf(id + '.') === 0 && /\.png$/.test(f);
  });
  ok(!pngs.length, 'y no deja PNG: lo que había no era una imagen del objeto' +
     (pngs.length ? ' — ' + pngs.join(', ') : ''));
});

/* Y el veredicto no lo resucita un parche viejo en disco: `ausencia-excesiva` se
   dictó MIRANDO esa textura, así que no caduca porque los píxeles sigan ahí
   (a diferencia de `sin-cobertura`, que sí). Un directorio de salida con la
   textura rechazada dentro es exactamente lo que queda en la máquina de quien
   generó el banco antes de esta regla. */
if (excesivas.length) {
  var tmpDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dso-229-'));
  var viejo = excesivas[0];
  fs.writeFileSync(path.join(tmpDir, PS1.ps1IdTextura(viejo.nombre) + '.deadbeef.json'),
    JSON.stringify({ nombre: viejo.nombre, version: 'deadbeef', ra: viejo.ra, dec: viejo.dec,
                     ancho: 1024, alto: 1024, escalaAs: 0.5,
                     auditoria: { fracAusencia: viejo.auditoria.fracAusencia } }));
  var conVieja = G.textoManifiesto(tmpDir).texto;
  fs.rmSync(tmpDir, { recursive: true, force: true });
  var fv = (new Function('window', conVieja + ';return window.BITACORA_DSO_TEXTURAS;'))({})
    .filter(function (f) { return f[0] === viejo.nombre; })[0];
  ok(!!fv && fv[1] === 'fila' && fv[6] === 'ausencia-excesiva',
     'la textura rechazada que siga en el directorio de salida no resucita a «imagen»' +
     (fv ? '' : ' — y ' + viejo.nombre + ' desaparece del manifiesto'));
}

/* #369: tras una republicación conviven el sidecar viejo y el nuevo del mismo
   objeto, con el mismo rango y en el mismo directorio. Quién manda tiene que
   salir del CONTENIDO versionado: ni de la fecha del fichero, que la pone el
   checkout, ni del orden alfabético del hash (68f9ca0). Se prueban las cuatro
   combinaciones de fecha de fichero y orden de hash: el nuevo gana en todas. */
console.log('\nDos versiones del mismo objeto: manda la nueva, sea cual sea el checkout:');
function versionGanadora(viejo, nuevo, viejoMasReciente, hashViejoPrimero) {
  var tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dso-369-'));
  var vv = hashViejoPrimero ? 'aaaaaaaa' : 'ffffffff', vn = hashViejoPrimero ? 'ffffffff' : 'aaaaaaaa';
  function escribe(v, extra, mtime) {
    var f = path.join(tmp, 'Prueba_369.' + v + '.json');
    fs.writeFileSync(f, JSON.stringify(Object.assign({ nombre: 'Prueba 369', version: v, ra: 10, dec: 40,
      ancho: 180, alto: 180, escalaAs: 0.5, ladoArcmin: 1.5, auditoria: { fracAusencia: 0 } }, extra)));
    fs.utimesSync(f, mtime, mtime);
  }
  escribe(vv, viejo, viejoMasReciente ? 2e9 : 1e9);
  escribe(vn, nuevo, viejoMasReciente ? 1e9 : 2e9);
  var t = G.textoManifiesto(tmp).texto;
  fs.rmSync(tmp, { recursive: true, force: true });
  var fila = (new Function('window', t + ';return window.BITACORA_DSO_TEXTURAS;'))({})
    .filter(function (f) { return f[0] === 'Prueba 369'; })[0];
  return fila && fila[2] === vn;
}
var casos369 = [[false, false], [false, true], [true, false], [true, true]];
ok(casos369.every(function (c) {
  return versionGanadora({ generador: 'gen_dso_texturas 3', fuente: { descargado: '2026-09-13' } },
                         { generador: 'gen_dso_texturas 3', fuente: { descargado: '2026-09-20' } }, c[0], c[1]);
}), 'mismo generador: manda la descargada después (la republicación de la fase 2)');
ok(casos369.every(function (c) {
  return versionGanadora({ generador: 'gen_dso_texturas 2', fuente: { descargado: '2026-09-20' } },
                         { generador: 'gen_dso_texturas 10', fuente: { descargado: '2026-09-20' } }, c[0], c[1]);
}), 'generador subido: manda el número mayor, comparado como número, aunque el FITS sea el mismo');
ok(casos369.every(function (c) {
  return versionGanadora({ generador: 'gen_dso_texturas 3', escrito: '2026-12-21T09:00:00.000Z', fuente: { descargado: '2026-12-21' } },
                         { generador: 'gen_dso_texturas 3', escrito: '2026-12-21T17:00:00.000Z', fuente: { descargado: '2026-12-21' } }, c[0], c[1]);
}), 'republicada el mismo día y con el mismo generador: manda la escrita después');
ok(casos369.every(function (c) {
  return versionGanadora({ generador: 'gen_dso_texturas 3', fuente: { descargado: '2026-12-21' } },
                         { generador: 'gen_dso_texturas 3', escrito: '2026-12-21T17:00:00.000Z', fuente: { descargado: '2026-12-21' } }, c[0], c[1]);
}), 'un sidecar anterior a #369, sin `escrito`, pierde ante el que lo lleva');
/* #532: lo mismo sobre el banco de verdad. Una copia con los mtime en otro
   orden da el manifiesto commiteado, byte a byte. */
(function () {
  var copia = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dso-532-banco-'));
  fs.readdirSync(G.DSO).filter(function (n) { return /\.json$/.test(n); }).forEach(function (n, i) {
    fs.copyFileSync(path.join(G.DSO, n), path.join(copia, n));
    var t = new Date(Date.now() - i * 6e4);
    fs.utimesSync(path.join(copia, n), t, t);
  });
  ok(G.textoManifiesto(copia).texto === G.textoManifiesto(G.DSO).texto,
     'el banco publicado da el mismo manifiesto con los mtime en otro orden');
  fs.rmSync(copia, { recursive: true, force: true });
  /* Una sola versión por objeto en lo que va a git. Las fechas del sidecar
     dicen cuál se escribió después, no cuál es la vigente: eso solo lo sabe la
     corrida que la resuelve (#921), y quien reconstruya el manifiesto del disco
     sacaría la otra. Con una sola no hay desempate; quien republica borra la
     que sobra. */
  [G.DSO, G.FIXTURES].forEach(function (dir) {
    var veces = {}, repetidos = [];
    fs.readdirSync(dir).filter(function (n) { return /\.json$/.test(n); }).forEach(function (n) {
      var s = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8'));
      var objeto = s.nombre + (s.modelo === 'fila' ? ' (fila)' : '');
      veces[objeto] = (veces[objeto] || 0) + 1;
      if (veces[objeto] === 2) repetidos.push(objeto);
    });
    ok(!repetidos.length, path.basename(path.dirname(dir)) + '/dso tiene una sola versión de cada objeto' +
       (repetidos.length ? ' — sobran de: ' + repetidos.join(', ') : ''));
  });
})();

/* #921: los parámetros vuelven a una versión que ya estaba en disco. El generador
   la da por buena sin reescribirla (los sidecars son inmutables, ADR 0026), así
   que por fechas ganaría la otra, que ya no es la de nadie. Manda la que ha
   resuelto la corrida; sin corrida, el desempate de siempre. Por la puerta de
   `generar`, y con el nombre de otra versión en el sitio de la obsoleta. */
function prueba921() {
  var OBSOLETA = 'bbbbbbbb', id = PS1.ps1IdTextura('NGC 5194');
  var vigente = G.version(M51, PS1.ps1SalidaParche(M51.ladoArcmin));
  function escribe(dir, nombre, v, extra) {
    fs.writeFileSync(path.join(dir, PS1.ps1IdTextura(nombre) + '.' + v + '.json'), JSON.stringify(Object.assign({
      nombre: nombre, version: v, generador: G.GENERADOR, ra: 10, dec: 40, ancho: 180, alto: 180,
      escalaAs: 0.5, ladoArcmin: 1.5, auditoria: { fracAusencia: 0 } }, extra)));
  }
  function declarada(gen, dir, nombre) {
    return (new Function('window', gen.textoManifiesto(dir).texto + ';return window.BITACORA_DSO_TEXTURAS;'))({})
      .filter(function (f) { return f[0] === nombre; })[0][2];
  }
  console.log('\nLos parámetros vuelven a una versión que ya estaba: manda la que resuelve la corrida:');
  var dos = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dso-921-dos-'));
  var fix = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dso-921-fix-'));
  var nueva = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dso-921-nueva-'));
  escribe(dos, 'NGC 5194', vigente, { escrito: '2026-12-21T09:00:00.000Z' });
  fs.writeFileSync(path.join(dos, id + '.' + vigente + '.png'), 'no es un PNG, y da igual');
  escribe(dos, 'NGC 5194', OBSOLETA, { escrito: '2026-12-21T17:00:00.000Z' });
  escribe(fix, 'NGC 5194', OBSOLETA, { escrito: '2026-12-21T17:00:00.000Z' });
  var antes = fs.readFileSync(path.join(dos, id + '.' + vigente + '.json'), 'utf8');
  ok(declarada(G, dos, 'NGC 5194') === OBSOLETA, 'solo del disco, sin corrida: la escrita después, como siempre');

  /* Recién generada, sin red: otra instancia del generador con la descarga
     cambiada por un parche sintético. La obsoleta es de un generador MAYOR, que
     es lo que queda al deshacer una subida de `GENERADOR`. */
  var LB = require.resolve('./lib_bajar_parche.js'), GEN = require.resolve('./gen_dso_texturas.js');
  var lb = require.cache[LB], gen = require.cache[GEN];
  function parche(ra, dec, lado, salida) {
    var d = new Float32Array(salida * salida);
    for (var i = 0; i < d.length; i++) d[i] = (i * 7919 % 101) / 100;
    return Promise.resolve({ ancho: salida, alto: salida, datos: d, escalaAs: lado * 60 / salida,
                             celdasPedidas: 1, celdasCosidas: 1 });
  }
  require.cache[LB] = { exports: function () { return { bajar: parche, bajarNativo: parche }; } };
  delete require.cache[GEN];
  var G2 = require(GEN);
  require.cache[LB] = lb; require.cache[GEN] = gen;
  escribe(nueva, 'NGC0040', OBSOLETA, { generador: 'gen_dso_texturas 99', escrito: '2026-12-21T17:00:00.000Z' });

  return G.generar('NGC 5194', dos).then(function (e) {
    ok(e === 'ya' && declarada(G, dos, 'NGC 5194') === vigente,
       'resuelta en disco (`ya`): el manifiesto declara la de los parámetros, no la escrita después');
    ok(fs.readFileSync(path.join(dos, id + '.' + vigente + '.json'), 'utf8') === antes,
       'y su sidecar no se ha tocado');
    return G.generar('NGC 5194', fix);
  }).then(function (e) {
    ok(e === 'ya' && declarada(G, fix, 'NGC 5194') === vigente,
       'resuelta en las fixtures, con la obsoleta en el directorio de salida: también');
    return G2.generar('NGC0040', nueva);
  }).then(function (e) {
    var v = declarada(G2, nueva, 'NGC0040');
    ok(e === 'nuevo' && v !== OBSOLETA && fs.existsSync(path.join(nueva, 'NGC0040.' + v + '.png')),
       'recién generada con un `GENERADOR` menor que el de la obsoleta: también');
    /* Y el veredicto sin imagen, que lo escribe otra función. */
    var fila = { modelo: 'fila', motivo: 'sin-cobertura', generador: 'gen_dso_texturas 99' };
    escribe(nueva, 'NGC 9998', OBSOLETA, fila);
    G2.escribirFila(nueva, 'NGC 9998', 'sin-cobertura', 10, 40, 'cccccccc');
    ok(declarada(G2, nueva, 'NGC 9998') === 'cccccccc', 'y una fila sin imagen recién escrita: también');
    [dos, fix, nueva].forEach(function (d) { fs.rmSync(d, { recursive: true, force: true }); });
  });
}

console.log('\nEl informe sale de lo escrito:');
var infAntes = fs.readFileSync(G.INFORME, 'utf8');
var inf = G.textoInforme(G.DSO);
ok(infAntes === inf.texto, 'regenerarlo no cambia un byte');
ok(G.textoInforme(G.FIXTURES).texto === inf.texto, 'ni con `--dir scripts/fixtures/dso`');
/* El volumen sale del peso que declara cada sidecar (#258), no de los PNG, que
   no están en git: si alguno se quedara sin declararlo, el informe lo diría en
   su propia línea en vez de restarlo del total en silencio. */
ok(inf.sinPeso === 0, 'todas las texturas declaran su peso' +
   (inf.sinPeso ? ' — ' + inf.sinPeso + ' sin `auditoria.bytes` y sin PNG a mano' : ''));
ok(inf.imagenes === sidecars && inf.pendientes === b.objetos.length - resueltos,
   'cuenta las ' + inf.imagenes + ' texturas escritas y las ' + inf.pendientes + ' pendientes');
ok(/fracAusenciaEscena/.test(infAntes) && /Volumen/.test(infAntes),
   'trae la lista de revisión y el volumen');
ok(new RegExp('\\| ausencia-excesiva \\| ' + excesivas.length + ' \\|').test(infAntes),
   'y cuenta los ' + excesivas.length + ' de «ausencia-excesiva» por motivo, no en revisión');

/* Las texturas que se pintan con un cielo sin medir van POR NOMBRE al informe,
   no solo contadas (#287): con la cuenta sola no se sabe a cuál volver, y los
   motivos se arreglan de forma distinta. Desde la republicación del banco (#288)
   los sidecars traen `vecino`, así que la lista sale de lo publicado: cada
   nombre que declara el informe tiene que estar también en su tabla. Los motivos
   que hoy no aparecen —el par a medias, el vecino inservible por otras razones—
   se montan a mano en un directorio aparte, debajo. */
/* Los DOS sentidos, que `every` sobre una lista vacía es cierto por vacuidad y
   entonces esto no pinzaría nada: cada nombre que declara el informe tiene su
   fila, y la tabla no trae más filas que nombres. Si el generador dejara de
   emitirlas, las cuentas dejan de cuadrar y se ve. */
var filasSC = (infAntes.match(/^\| [^|]+ \| `[a-z-]+` \|/gm) || [])
  .map(function (f) { return f.slice(2, f.indexOf(' | `')); });
ok(/Texturas sin cielo medido/.test(infAntes) &&
   filasSC.length === inf.sinCielo.length &&
   inf.sinCielo.every(function (n) { return filasSC.indexOf(n) >= 0; }),
   'el informe lista por nombre las ' + inf.sinCielo.length +
   ' textura(s) sin cielo medido, y la tabla trae esas mismas ' + filasSC.length +
   ': ' + (inf.sinCielo.join(', ') || 'ninguna'));
var tmpSC = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dso-287-'));
fs.writeFileSync(path.join(tmpSC, PS1.ps1IdTextura('NGC 9997') + '.' + v0 + '.json'),
  JSON.stringify({ nombre: 'NGC 9997', modelo: 'imagen', version: v0, ancho: 8, alto: 8,
                   ra: 0, dec: 0, escalaAs: 1, auditoria: { bytes: 64 },
                   vecino: { direccion: 'N', motivo: 'vecina-dentro', difusaDentro: 'NGC 9996' } }));
/* El informe y la pantalla miran la MISMA ley (`ps1CieloDeSidecar`): un sidecar
   con `vecino` a medias —sin motivo y sin los dos números— sale marcado en
   pantalla, así que tiene que salir también en la lista, con el comodín. */
fs.writeFileSync(path.join(tmpSC, PS1.ps1IdTextura('NGC 9995') + '.' + v0 + '.json'),
  JSON.stringify({ nombre: 'NGC 9995', modelo: 'imagen', version: v0, ancho: 8, alto: 8,
                   ra: 1, dec: 0, escalaAs: 1, auditoria: { bytes: 64 },
                   vecino: { direccion: 'S', cielo: 3 } }));
var infSC = G.textoInforme(tmpSC);
ok(infSC.sinCielo.indexOf('NGC 9995') >= 0 && /NGC 9995 \| `sin-medir`/.test(infSC.texto),
   'un sidecar con medio par sale con el comodín (' + infSC.sinCielo.join(', ') + ')');
ok(infSC.sinCielo.indexOf('NGC 9997') >= 0,
   'una textura con el campo vecino inservible sale en la lista (' + infSC.sinCielo.join(', ') + ')');
ok(/NGC 9997 \| `vecina-dentro` \| N \| NGC 9996 \(dentro\)/.test(infSC.texto),
   'con su motivo, su dirección y la difusa que se metió dentro');
fs.rmSync(tmpSC, { recursive: true, force: true });

console.log('\nLos bits publicados son los que dice el sidecar:');
/* La versión REAL de M51 en el banco, con la resolución que le pone la regla C.
   No vale `v0`: ese lleva 1024 px a propósito —es el de las pruebas del hash de
   arriba, donde el tamaño da igual— y desde la fase 2 ya no es el de nadie. */
var vBanco = G.version(M51, PS1.ps1SalidaParche(M51.ladoArcmin));
var sc = JSON.parse(fs.readFileSync(path.join(G.FIXTURES, PS1.ps1IdTextura('NGC 5194') + '.' + vBanco + '.json'), 'utf8'));
ok(sc.version === vBanco, 'el sidecar del banco lleva el hash que este generador calcula hoy');
ok(sc.generador === G.GENERADOR, 'y la versión del generador que lo escribió (' + sc.generador + ')');
ok(Math.abs(sc.escalaAs - sc.ladoArcmin * 60 / sc.ancho) < 1e-3,
   'la escala declarada es el lado entre los píxeles (' + sc.escalaAs.toFixed(4) + '″/px)');
ok(!!sc.wcs && isFinite(sc.wcs.ra0) && isFinite(sc.wcs.gx),
   'trae la WCS del recorte, no el supuesto de norte arriba');

/* ── La firma de una celda perdida (#259) ────────────────────────────────────
   Dos condiciones y las dos hacen falta: un bloque grande QUE ADEMÁS llene su
   caja. La máscara de estrellas es muchas manchas pequeñas, y una ausencia
   grande pero desperdigada no es una celda que falta. */
console.log('\nLa firma de una celda perdida:');
var LB = 64;
function mascara(pinta) {
  var m = new Uint8Array(LB * LB);
  for (var y = 0; y < LB; y++) for (var x = 0; x < LB; x++) if (pinta(x, y)) m[y * LB + x] = 1;
  return m;
}
var rect = G.bloqueDeAusencia(mascara(function (x, y) {
  return x >= 10 && x < 30 && y >= 10 && y < 30;
}), LB, LB);
ok(rect.componentes === 1 && rect.mayorPx === 400 && Math.abs(rect.rellenoCaja - 1) < 1e-12,
   'un bloque rectangular es UNA componente que llena su caja entera (' +
   rect.componentes + ', ' + (100 * rect.rellenoCaja).toFixed(0) + ' %)');
ok(G.bloqueSospechoso(rect), 'y dispara la firma (' + (100 * rect.mayorFrac).toFixed(1) + ' % del parche)');
/* NGC 253: cientos de manchitas repartidas. Ausencia alta, ninguna componente
   grande. */
var motas = G.bloqueDeAusencia(mascara(function (x, y) {
  return x % 4 === 0 && y % 4 === 0;
}), LB, LB);
ok(motas.componentes === 256 && !G.bloqueSospechoso(motas),
   'una máscara de estrellas son muchas componentes diminutas y no la dispara (' +
   motas.componentes + ' componentes, ' + (100 * motas.mayorFrac).toFixed(2) + ' %)');
/* Y la otra mitad de la firma: una banda diagonal es una sola componente que
   pasa del 3 % del parche, pero apenas llena su caja envolvente. */
var banda = G.bloqueDeAusencia(mascara(function (x, y) {
  return Math.abs(x - y) < 2;
}), LB, LB);
ok(banda.componentes === 1 && banda.mayorFrac > G.BLOQUE_FRAC && !G.bloqueSospechoso(banda),
   'una componente grande que NO llena su caja tampoco la dispara (' +
   (100 * banda.mayorFrac).toFixed(1) + ' % del parche, ' +
   (100 * banda.rellenoCaja).toFixed(0) + ' % de caja)');
var sinNada = G.bloqueDeAusencia(new Uint8Array(LB * LB), LB, LB);
ok(sinNada.componentes === 0 && sinNada.mayorFrac === 0 && !G.bloqueSospechoso(sinNada),
   'y un parche sin un solo hueco no tiene bloque ninguno');

/* `celda-perdida` NO cierra el objeto: es una avería de red, no una propiedad
   del cielo, así que la corrida siguiente lo vuelve a pedir. Los demás motivos
   sí lo cierran —si no, se le volvería a pedir a STScI lo que ya se sabe. */
/* ── El campo vecino (#285, ADR 0028) ─────────────────────────────────────
   El cielo y la σ de un parche salen de un recorte apuntado FUERA del objeto.
   Aquí se comprueba la geometría —dirección, desplazamiento y distancia a la
   difusa más cercana— y la ley del cielo, las dos sin red: la geometría sale
   del catálogo y la ley, de un campo sintético.

   La σ de verdad de IC 0059 (≈79 DN) no se comprueba aquí porque exige bajar el
   recorte; lo que se fija es lo que decide DÓNDE se baja. */
console.log('\nEl campo vecino:');
var catDif = PS1.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);
var RADT = require('./lib_radio_objeto.js')(PS1);

function campoVecinoDe(nombre) {
  var f = G.filaDe(nombre);
  var gal = PS1.ps1GalaxiasDelCampo([f], f[2], f[3], PS1.ps1LadoArcmin(f[4]))[0];
  /* El parche, con su geometría y sin sus píxeles: el radio de escena sale del
     modelo —la isofota μ25—, no de la imagen, así que no hace falta el PNG. */
  var fits = { ancho: 1024, alto: 1024, escalaAs: gal.ladoArcmin * 60 / 1024, wcs: null };
  fits.afin = PS1.ps1AfinParche(fits, gal);
  return { gal: gal, rObj: RADT.rObjMaxAs(fits, f, gal),
           v: PS1.ps1CampoVecino(gal, RADT.rObjMaxAs(fits, f, gal), catDif) };
}

/* IC 0059, que es el que midió #274: 9,5′ hacia el oeste con la difusa más
   cercana a 27,8′. */
var ic59 = campoVecinoDe('IC0059');
ok(ic59.v.dir === 'O', 'IC 0059 manda su campo vecino al oeste (' + ic59.v.dir + ')');
ok(Math.abs(ic59.v.offsetArcmin - 9.5) < 0.1,
   'a 9,5′ del objeto (' + ic59.v.offsetArcmin.toFixed(2) + '′)');
ok(Math.abs(ic59.v.cerca - 27.8) < 0.1,
   'y con la difusa más cercana a 27,8′ (' + ic59.v.cerca.toFixed(1) + '′)');
ok(Math.abs(ic59.v.ladoArcmin - ic59.gal.ladoArcmin) < 1e-12,
   'con el MISMO lado que el parche de producción, que es lo que hace comparable la σ');

/* El desplazamiento es `max(1,5·lado, 2·r_obj)`, y las dos ramas mandan en
   objetos distintos: en IC 0059 el parche ya es holgado y manda el lado; en
   NGC 253 la escena μ25 se sale del parche y manda el objeto. Si una de las dos
   ramas desapareciera, uno de los dos campos vecinos caería sobre su objeto. */
ok(Math.abs(ic59.v.offsetArcmin - 1.5 * ic59.gal.ladoArcmin) < 1e-9,
   'en IC 0059 el desplazamiento lo pone el lado del parche (1,5·lado = ' +
   (1.5 * ic59.gal.ladoArcmin).toFixed(2) + '′, 2·r_obj = ' + (2 * ic59.rObj / 60).toFixed(2) + '′)');
var n253 = campoVecinoDe('NGC 253');
ok(Math.abs(n253.v.offsetArcmin - 2 * n253.rObj / 60) < 1e-9 &&
   2 * n253.rObj / 60 > 1.5 * n253.gal.ladoArcmin,
   'y en NGC 253 lo pone el objeto, que se sale del parche (2·r_obj = ' +
   (2 * n253.rObj / 60).toFixed(2) + '′ > 1,5·lado = ' + (1.5 * n253.gal.ladoArcmin).toFixed(2) + '′)');

/* La ley del cielo del campo vecino NO es la del marco: el recorte entero es
   cielo, así que mira todos los píxeles medidos. Campo sintético: cielo 100 con
   un cuadrado brillante en el centro que ocupa menos de la mitad. */
var LV = 64, campo = new Float32Array(LV * LV);
for (var yv = 0; yv < LV; yv++) {
  for (var xv = 0; xv < LV; xv++) {
    var borde = (xv % 2 ? 1 : -1);                    // ±1 DN de ruido
    campo[yv * LV + xv] = (xv > 20 && xv < 44 && yv > 20 && yv < 44) ? 900 : 100 + borde;
  }
}
campo[0] = NaN;
var cc = PS1.ps1CieloCampo(campo);
ok(cc.n === LV * LV - 1, 'el NaN no entra en la muestra (' + cc.n + ' de ' + (LV * LV) + ')');
ok(Math.abs(cc.cielo - 100) <= 1, 'el cielo es la mediana de TODO el campo (' + cc.cielo + ')');
ok(Math.abs(cc.sigma - 1.4826 * 2) < 1e-3,
   'y la σ, la MAD robusta (×1,4826) de esa misma muestra (' + cc.sigma.toFixed(4) + ')');
/* Y no es la ley del marco, que es justo lo que decidió el ADR 0028: en un
   campo cuyo BORDE es objeto —los 35 del banco— `ps1Cielo` devuelve el objeto y
   `ps1CieloCampo`, el cielo. */
var borde = new Float32Array(LV * LV);
for (var yb = 0; yb < LV; yb++) {
  for (var xb = 0; xb < LV; xb++) {
    var fuera = (xb < 8 || xb >= LV - 8 || yb < 8 || yb >= LV - 8);
    borde[yb * LV + xb] = fuera ? 900 : 100;
  }
}
ok(PS1.ps1Cielo(borde, LV, LV) === 900 && PS1.ps1CieloCampo(borde).cielo === 100,
   'con el objeto en el marco, la ley vieja devuelve el objeto (' +
   PS1.ps1Cielo(borde, LV, LV) + ') y esta, el cielo (' + PS1.ps1CieloCampo(borde).cielo + ')');

/* La puerta de la celda perdida es la MISMA para el parche y para su campo
   vecino (ADR 0026, punto 2): un mosaico mutilado no es cielo. */
ok(G.celdaPerdida({ celdasPedidas: 4, celdasCosidas: 3 }), 'un mosaico al que le falta una celda se detecta');
ok(!G.celdaPerdida({ celdasPedidas: 4, celdasCosidas: 4 }), 'uno completo, no');
ok(!G.celdaPerdida({}), 'y un parche de una caché anterior a #259 no se sabe, que no es lo mismo que faltar');

console.log('\nEl veredicto de celda perdida caduca solo:');
var tmpCP = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dso-259-'));
G.escribirFila(tmpCP, 'NGC 9999', 'celda-perdida', 0, 0, v0, { celdasPedidas: 4, celdasCosidas: 3 });
ok(!G.yaResuelto(tmpCP, PS1.ps1IdTextura('NGC 9999'), v0),
   'un objeto con fila `celda-perdida` sigue pendiente');
G.escribirFila(tmpCP, 'NGC 9999', 'sin-cobertura', 0, 0, v0);
var resSC = G.yaResuelto(tmpCP, PS1.ps1IdTextura('NGC 9999'), v0);
ok(!!resSC && resSC.estado === 'fila', 'y con `sin-cobertura` está resuelto');
ok(/^\d{4}-\d\d-\d\dT/.test(JSON.parse(fs.readFileSync(path.join(tmpCP,
   PS1.ps1IdTextura('NGC 9999') + '.' + v0 + '.fila.json'), 'utf8')).escrito || ''),
   'la fila lleva `escrito`, que desempata dos republicaciones del mismo día (#369)');
fs.rmSync(tmpCP, { recursive: true, force: true });

/* La misma puerta, del lado del campo vecino (#285): una textura buena cuyo
   cielo se quedó sin medir por una avería de red se vuelve a pedir, porque el
   nombre de fichero no cambia y esa es la única corrida que puede completar el
   sidecar. Lo que el CIELO decide —sin cobertura, otra escala— no se reintenta:
   saldría igual. */
console.log('\nUn campo vecino caído por red tampoco cierra el objeto:');
var tmpCV = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dso-285-'));
var idCV = PS1.ps1IdTextura('NGC 9998');
function textuaConVecino(motivo) {
  fs.writeFileSync(path.join(tmpCV, idCV + '.' + v0 + '.png'), 'no es un PNG, y da igual');
  fs.writeFileSync(path.join(tmpCV, idCV + '.' + v0 + '.json'),
    JSON.stringify({ nombre: 'NGC 9998', version: v0, vecino: motivo ? { motivo: motivo } : { cielo: 0, sigma: 1 } }));
  return G.yaResuelto(tmpCV, idCV, v0);
}
ok(!textuaConVecino('descarga-fallida'), 'con el vecino caído (`descarga-fallida`) sigue pendiente');
ok(!textuaConVecino('celda-perdida'), 'y con una celda perdida en el vecino, también');
ok(!!textuaConVecino('sin-cobertura'), 'pero sin cobertura de PS1 ahí fuera está resuelto: saldría igual');
ok(!!textuaConVecino('vecina-dentro'), 'y con otra difusa dentro del campo, también: la geometría no cambia (#287)');
ok(!!textuaConVecino(''), 'y con su cielo medido, resuelto');
fs.rmSync(tmpCV, { recursive: true, force: true });

/* La AR se envuelve: un objeto a 0h manda su campo vecino al oeste y el centro
   saldría negativo, que es una AR que no se puede pedir. Tres difusas de
   mentira tapan el norte, el sur y el este para que gane el oeste. */
function fal(nombre, ra, dec) { return [nombre, '', ra, dec, 60, 1, 0, 10, 1, 10, 0, 0, 'HII']; }
var a0h = { nombre: 'X', ra: 0.1, dec: 0, ladoArcmin: 10 };
var v0h = PS1.ps1CampoVecino(a0h, 60, [fal('N', 0.1, 0.25), fal('S', 0.1, -0.25), fal('E', 0.35, 0)]);
ok(v0h.dir === 'O', 'con el norte, el sur y el este ocupados, el campo vecino se va al oeste');
ok(v0h.ra >= 0 && v0h.ra < 360, 'y su AR sale en [0, 360) aunque el objeto esté a 0h (' +
   v0h.ra.toFixed(3) + '°)');

/* ── Una difusa DENTRO del campo vecino (#287) ─────────────────────────────
   La distancia al centro de la difusa más cercana no basta para saber si el
   campo es cielo: una difusa grande a 12′ mete su disco dentro de un campo de
   10′ de lado, y una pequeña a 5′ del centro de OTRA dirección no lo toca. El
   veredicto se decide con la distancia y el tamaño de catálogo, no a ojo
   (ADR 0028, consecuencias), y sale en `dentro` para que el generador le ponga
   su motivo.

   Geometría a mano: objeto de 10′ de lado, así que sus cuatro candidatos caen a
   15′ (1,5·lado). Al norte, una difusa de 20′ de lado —10′ de radio— a 12′ del
   centro del campo; al sur, al este y al oeste, tres pequeñas a 5′. Gana el
   norte porque su difusa está MÁS LEJOS en distancia de centros, que es la ley
   del ADR 0028, y aun así su disco cae dentro. */
function difusaRe(nombre, ra, dec, reArcsec) {
  return [nombre, '', ra, dec, reArcsec, 1, 0, 10, 1, 10, 0, 0, 'HII'];
}
/* El radio supuesto de una difusa es medio lado de SU parche, y ese lado lo da
   la ley de producción: no se invierte a mano aquí (ADR 0008). Con estas dos
   `re` sale una difusa de 20′ de lado —10′ de radio— y tres de 1′. */
var RE_GRANDE = 200, RE_CHICA = 10;
ok(Math.abs(PS1.ps1LadoSinRecorte(RE_GRANDE) - 20) < 1e-9 &&
   Math.abs(PS1.ps1LadoSinRecorte(RE_CHICA) - 1) < 1e-9,
   'las dos difusas de mentira miden lo que dice el montaje (' +
   PS1.ps1LadoSinRecorte(RE_GRANDE).toFixed(1) + '′ y ' +
   PS1.ps1LadoSinRecorte(RE_CHICA).toFixed(1) + '′)');
var centro = { nombre: 'X', ra: 10, dec: 0, ladoArcmin: 10 };
var dentroCat = [difusaRe('grande', 10, 0.25 + 12 / 60, RE_GRANDE),
                 difusaRe('sur', 10, -0.25 + 5 / 60, RE_CHICA),
                 difusaRe('este', 10 + 0.25 - 5 / 60, 0, RE_CHICA),
                 difusaRe('oeste', 10 - 0.25 + 5 / 60, 0, RE_CHICA)];
var vDentro = PS1.ps1CampoVecino(centro, 60, dentroCat);
ok(vDentro.dir === 'N' && Math.abs(vDentro.cerca - 12) < 0.1,
   'gana la dirección cuya difusa está más lejos en distancia de centros (' +
   vDentro.dir + ', ' + vDentro.cerca.toFixed(1) + '′)');
ok(vDentro.difusaDentro === 'grande',
   'y aun así el campo NO es cielo: la difusa de 20′ cae dentro (' + vDentro.difusaDentro + ')');
var vFuera = PS1.ps1CampoVecino(centro, 60, [difusaRe('lejos', 10, 0.25 + 12 / 60, RE_CHICA)]);
/* Y el campo es un CUADRADO: una difusa que entra por la esquina está a ×√2 del
   centro, así que una prueba radial la dejaría pasar. Aquí el norte queda a
   5,0′ en AR y 5,0′ en declinación del centro del campo —dentro de un campo de
   10′ de lado por los pelos— con las otras tres direcciones ocupadas más cerca. */
var esq = PS1.ps1CampoVecino(centro, 60, [difusaRe('esquina', 10 + 4.9 / 60, 0.25 + 4.9 / 60, RE_CHICA),
                                          difusaRe('sur', 10, -0.25 + 5 / 60, RE_CHICA),
                                          difusaRe('este', 10 + 0.25 - 5 / 60, 0, RE_CHICA),
                                          difusaRe('oeste', 10 - 0.25 + 5 / 60, 0, RE_CHICA)]);
ok(esq.dir === 'N' && esq.difusaDentro === 'esquina',
   'la difusa que entra por una esquina también cuenta (' + esq.dir + ', ' + esq.difusaDentro + ')');

ok(vFuera.difusaDentro === null,
   'una difusa pequeña a esa misma distancia no toca el campo (' + vFuera.difusaDentro + ')');
ok(ic59.v.difusaDentro === null,
   'y el campo vecino de IC 0059, el que midió #274, sigue siendo cielo');

/* ── El vecino se aleja del lado PUBLICADO (#320, ADR 0036) ────────────────
   Objeto de 10′ de catálogo con lado medido de 22,5′: el vecino se coloca a
   1,5 × 22,5′ = 33,75′, pero el recorte sigue siendo de 10′. Sin lado
   publicado, o con el mismo de catálogo, todo queda como estaba. */
var vHoy = PS1.ps1CampoVecino(centro, 60, []);
ok(JSON.stringify(PS1.ps1CampoVecino(centro, 60, [], 10)) === JSON.stringify(vHoy),
   'con el lado publicado igual al de catálogo, el vecino no se mueve');
var vMed = PS1.ps1CampoVecino(centro, 60, [], 22.5);
ok(Math.abs(vMed.offsetArcmin - 33.75) < 1e-9 && vMed.ladoArcmin === 10,
   'con lado medido de 22,5′ se aleja a 33,75′ y el recorte sigue de 10′ (' +
   vMed.offsetArcmin + '′, ' + vMed.ladoArcmin + '′)');
ok(Math.abs(Math.abs(vMed.dec - centro.dec) * 60 + Math.abs(vMed.ra - centro.ra) * 60 - 33.75) < 1e-9,
   'y su centro está ahí de verdad, no solo declarado');
/* La difusa que se mete se juzga con el cuadrado que se BAJA (10′), no con uno
   de 22,5′: a 33,75′ al norte, una difusa de 1′ a 7′ del centro del campo cae
   fuera del recorte de 10′ y dentro del de 22,5′. */
var vCaja = PS1.ps1CampoVecino(centro, 60, [difusaRe('n', 10, 33.75 / 60 + 7 / 60, RE_CHICA),
                                            difusaRe('s', 10, -33.75 / 60, RE_CHICA),
                                            difusaRe('e', 10 + 33.75 / 60, 0, RE_CHICA),
                                            difusaRe('o', 10 - 33.75 / 60, 0, RE_CHICA)], 22.5);
ok(vCaja.dir === 'N' && vCaja.difusaDentro === null,
   'la vecina se juzga con el recorte de catálogo (' + vCaja.dir + ', ' + vCaja.difusaDentro + ')');

var png = fs.readFileSync(path.join(G.FIXTURES, PS1.ps1IdTextura('NGC 5194') + '.' + vBanco + '.png'));
prueba921().then(function () { return P16.leer(png); }).then(function (img) {
  ok(!!img && img.ancho === sc.ancho && img.alto === sc.alto,
     'el PNG se lee y mide lo que declara el sidecar');
  if (!img) return;
  var datos = P16.decodificar(img.u16, sc.codificacion);
  var ceros = 0, nan = 0, i;
  for (i = 0; i < img.u16.length; i++) {
    if (img.u16[i] === 0) ceros++;
    if (datos[i] !== datos[i]) nan++;
  }
  ok(ceros === nan && ceros > 0,
     'el centinela 0 y el NaN son el mismo píxel, todos (' + ceros + ')');
  ok(Math.abs(nan / datos.length - sc.auditoria.fracAusencia) < 1e-12,
     'y son la ausencia que auditó el generador');

  /* Ida y vuelta sobre lo PUBLICADO, con los extremos del sidecar: es la rama
     de `codificar` que usará cualquier regeneración, y la que decide si los
     bits que viajan son reproducibles. */
  var otra = P16.codificar(datos, sc.codificacion), iguales = 0;
  for (i = 0; i < otra.u16.length; i++) if (otra.u16[i] === img.u16[i]) iguales++;
  ok(iguales === otra.u16.length,
     'recodificar lo decodificado devuelve los mismos 16 bits (' +
     (otra.u16.length - iguales) + ' píxeles distintos)');

  var cielo = PS1.ps1Cielo(datos, img.ancho, img.alto);
  ok(Math.abs(cielo - sc.auditoria.cielo) < 0.05 * sc.auditoria.sigma,
     'el cielo que mide la ley de producción sobre lo publicado es el auditado (' +
     cielo.toFixed(4) + ' vs ' + sc.auditoria.cielo.toFixed(4) + ')');

  /* ADR 0005: cardinalidad mínima; sin ella, una promesa perdida deja el
     proceso en verde con la mitad sin correr. El sumando de los controles NO se
     escribe: lo pone el banco, que es quien sabe cuántos son; las 23 restantes
     son comprobaciones fijas de este fichero, no objetos.

     Mutaciones documentadas, las dos comprobadas:

       · quitar `gal.ladoArcmin.toFixed(3)` de la semilla de `version()` deja 1
         rojo, «cambiar ladoArcmin cambia el hash». Solo uno: el del sidecar del
         banco compara contra el hash que este mismo código calcula, así que se
         mueve con la mutación y no la caza. Por eso los cinco campos se prueban
         uno a uno y no por el resultado final;
       · quitar `.concat(filasControl())` de `escribirManifiesto()` deja un
         rojo por control más dos: la cuenta de filas y el manifiesto commiteado, que
         deja de salir byte a byte de lo que hay en disco;
       · medir la ausencia en el PARCHE y no dentro del objeto —anular el
         `continue` de `ps1FuenteEnEscena` en `ausenciaEnObjeto()`— deja 3
         rojos: el objeto entero en el agujero deja de salir «fila», la ausencia
         de fuera empieza a contar y la región deja de ser la elipse. Es la
         mutación de #229: dónde se mide ES la regla;
       · relajar el criterio a `a.ausentes > 0` en `ausenciaExcesiva()` deja 1
         rojo, el del píxel medido dentro: la regla es «ningún píxel medido
         dentro», no «alguno ausente». Solo uno porque el control de la ausencia
         repartida por fuera no tiene ni un píxel ausente dentro del objeto, que
         es justo lo que lo hace control. */
  /* Tres comprobaciones por objeto con veredicto y una sola —la de la textura
     rechazada que no resucita— para todos, que por eso no multiplica. */
  var MINIMO = 59 + (excesivas.length ? 1 : 0) + b.controles.length + 3 * excesivas.length;
  console.log('');
  ok(comprobaciones >= MINIMO,
     'se ejecutaron todas las comprobaciones (' + comprobaciones + ' ≥ ' + MINIMO + ')');
  console.log(fallos ? '\n' + fallos + ' fallo(s).' : '\ntodo en orden.');
  process.exit(fallos ? 1 : 0);
}).catch(function (e) {
  console.error('EXCEPCIÓN: ' + e.stack);
  process.exit(1);
});
