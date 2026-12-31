#!/usr/bin/env node
/* #846, #688 · ¿Se ven más estrellas en el núcleo de un globular si las filas
   de Gaia DR4 se cambian por las de Hubble (ACS GCS)?
   Medida EXPLORATORIA, sin prerregistro, en siete cúmulos ya vistos.
   Conclusión: simulador_ocular/docs/adr/0066-preregistro-los-globulares-dr4-dibujan-todas-sus-filas.md

   Salidas en simulador_ocular/docs/validacion/:
   node scripts/spike_846_hubble_en_el_nucleo.js --luz       > …/hubble_luz_846.txt
   node scripts/spike_846_hubble_en_el_nucleo.js --visibles  > …/hubble_visibles_846.txt   (unos minutos, 6 procesos)

   --visibles pinta la vista de producción (vistaGaia) y, donde el render
   sortea cada estrella, suma su probabilidad en vez de sortear. Variantes a ≤ 30″:
     gaia   el banco DR4 tal cual
     hst    todas las filas miembro cambiadas por las de Hubble
     mixta  Gaia hasta G 16; de Hubble, las más débiles que no estén saturadas
            en la exposición larga ni a ≤ 0,2″ de una brillante de Gaia

   Fuera del repo: ~/banco_globular_dr4 y los .zpt de scripts/spike_842_todas_las_filas.js. */
'use strict';
var fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
var M = require('./spike_842_todas_las_filas.js'), F = require('./flujo_hst.js'), S = require('./spike_680_dr4.js');

var IDS = ['ngc0104', 'ngc2808', 'ngc5272', 'ngc6205', 'ngc6752', 'ngc7078', 'ngc7089'];
var EQUIPOS = [[300, 250, 21.5], [400, 400, 21.5], [1000, 500, 22]];   // apertura mm, aumentos, SQM
var RC = 30, G_BRILLANTE = 16, G_TOPE = 20, R_PAR = 0.2;
var ANILLOS = [[0, 5], [5, 10], [10, 20], [20, 30]], REF = [30, 60];   // ″
var CAB = 212, FILA = 13, TRAMOS = 42, PASO_MIL = 500;                 // scripts/gen_banco_globulares.py

function f2(x) { return isFinite(x) ? x.toFixed(2) : '—'; }
function en(a) { return function (p) { return p.r > a[0] && p.r <= a[1]; }; }
/* '44' = V e I saturadas en la exposición larga (final_pass_calibration.txt del ACS GCS). */
function marcas(c) {
  var l = fs.readFileSync(c.hst, 'utf8').split('\n'), cab = l[0].trim().split(/\s+/), m = {};
  function k(n) { var i = cab.indexOf(n); if (i < 0) throw new Error('falta la columna ' + n + ' en ' + c.hst); return i; }
  var v = k('Vvega'), i = k('Ivega'), wv = k('wV'), wi = k('wI');
  l.slice(1).forEach(function (s) { var t = s.trim().split(/\s+/); if (t.length >= cab.length) m[+t[v] + '_' + +t[i]] = t[wv] + t[wi]; });
  return function (s) { return m[s.v + '_' + s.i] === '44'; };
}

function luz() {
  console.log('Luz G 12-18 por anillo / perfil de Trager 1995, normalizada a 30-60″ (1 = como Trager).');
  console.log('«Hubble» es la referencia del ADR 0066: lleva las brillantes de DR3 que a Hubble le faltan.\n');
  console.log('cúmulo    fuente            ' + ANILLOS.map(function (a) { return (a.join('-') + '″').padStart(7); }).join(''));
  var disputa = [];
  IDS.forEach(function (id) {
    var c = M.campo(id), D = M.leer(c), sat = marcas(c), d4 = M.sinRepetidas(D.d4, M.SEP);
    function trager(a) { var t = 0, h = 0.05; for (var r = a[0] + h / 2; r < a[1]; r += h) t += c.pob.sigma(r) * 2 * Math.PI * r * h; return t; }
    function fila(nombre, l) {
      function suma(a) { return M.suma(l.filter(en(a)).filter(function (p) { return p.g >= 12 && p.g < 18; }), function (p) { return M.L(p.g); }); }
      console.log(id.padEnd(10) + nombre.padEnd(18) + ANILLOS.map(function (a) { return f2(suma(a) / trager(a) / (suma(REF) / trager(REF))).padStart(7); }).join(''));
    }
    fila('Hubble', D.h); fila('Hubble sin sat.', D.h.filter(function (s) { return !sat(s); })); fila('Gaia DR4', d4);
    // Brillantes de Hubble en el centro que Gaia no confirma, y su color frente a las de fuera
    var idx = F.indice(d4, 0.4), fuera = D.h.filter(function (s) { return s.v && s.r > 30 && s.r <= 100 && !sat(s); });
    function dcol(s) { return s.v - s.i - F.mediana(fuera.filter(function (q) { return Math.abs(q.g - s.g) <= 0.25; }).map(function (q) { return q.v - q.i; })); }
    var br = D.h.filter(function (s) { return s.v && s.r <= 10 && s.g >= 12 && s.g < 15; });
    var no = br.filter(function (s) { return !F.vecinas(s, idx, 0.4).some(function (q) { return Math.abs(q.g - s.g) <= 0.5; }); });
    var si = br.filter(function (s) { return no.indexOf(s) < 0; });
    function med(l) { return l.length ? F.mediana(l.map(dcol)).toFixed(2) : '—'; }
    disputa.push(id.padEnd(10) + String(br.length).padStart(8) + String(no.length).padStart(15) + String(no.filter(sat).length).padStart(12) +
      med(no).padStart(18) + med(si).padStart(18));
  });
  console.log('\nEstrellas de Hubble con G 12-15 a ≤ 10″. Sin confirmar: ninguna fila DR4 a ≤ 0,4″ con |ΔG| ≤ 0,5.');
  console.log('Δ(V−I): mediana frente a las de igual G a 30-100″ (negativo = más azul).\n');
  console.log('cúmulo      total  sin confirmar  saturadas  Δ(V−I) sin conf.  Δ(V−I) confirm.');
  disputa.forEach(function (l) { console.log(l); });
}

/* El .bin del cúmulo con las filas centrales cambiadas según la variante. */
function bancoCon(bin, c, variante) {
  var todas = [], n = (bin.length - CAB) / FILA, k;
  for (k = 0; k < n; k++) {
    var o = CAB + FILA * k, gc = bin.readUInt16LE(o + 8), p = S.plano(c, bin.readFloatLE(o), bin.readFloatLE(o + 4));
    p.b = bin.subarray(o, o + FILA); p.g = (gc & 0x7fff) / 1000; p.campo = !!(gc & 0x8000);
    p.bprp = bin.readInt16LE(o + 10); p.r = Math.hypot(p.x, p.y);
    todas.push(p);
  }
  var h = M.leer(c).h, sat = marcas(c), mixta = variante === 'mixta';
  // BP−RP desde V−I, con las aisladas de fuera del centro
  var ih = F.indice(h.filter(function (s) { return s.v; }), 0.1);
  var cerca = todas.filter(function (p) { return p.r > 40 && p.r < 100 && p.g < 18 && p.bprp !== -32768 && !p.campo; }), ic = F.indice(cerca, 2), par = [];
  cerca.forEach(function (p) {
    if (F.vecinas(p, ic, 2).length > 1) return;
    var s = F.masCercana(p, ih, 0.1);
    if (s && s.v - s.i > -0.2 && s.v - s.i < 2) par.push({ v: s.v, i: s.i, g: s.v + p.bprp / 1000 });
  });
  var color = F.ajustarG(par);
  function seCambia(p) { return p.r <= RC && !p.campo && !(mixta && p.g <= G_BRILLANTE); }
  var centro = todas.filter(function (p) { return p.r <= RC && !p.campo; }), ig = F.indice(centro, R_PAR);
  var brillantes = F.indice(centro.filter(function (p) { return p.g <= G_BRILLANTE; }), R_PAR);
  var nuevas = h.filter(function (s) {
    return s.r <= RC && s.g <= G_TOPE && (!mixta || (s.g > G_BRILLANTE && !sat(s) && !F.masCercana(s, brillantes, R_PAR)));
  }).map(function (s) {
    var q = F.masCercana(s, ig, R_PAR), b = Buffer.alloc(FILA);   // con pareja en Gaia, sus coordenadas
    if (q) q.b.copy(b, 0, 0, 8);
    else { b.writeFloatLE(c.ra + s.x / 3600 / Math.cos(c.dec * Math.PI / 180), 0); b.writeFloatLE(c.dec + s.y / 3600, 4); }
    b.writeUInt16LE(Math.round(s.g * 1000), 8);
    b.writeInt16LE(s.v ? Math.round((color.g(s.v, s.i) - s.v) * 1000) : q ? q.bprp : -32768, 10);
    b[12] = 1;
    return { g: s.g, b: b };
  });
  var filas = todas.filter(function (p) { return !seCambia(p); }).concat(nuevas).sort(function (a, b) { return a.g - b.g; });
  var cab = Buffer.from(bin.subarray(0, CAB)), hist = new Array(TRAMOS).fill(0);
  filas.forEach(function (p) { hist[Math.min(TRAMOS - 1, Math.floor((p.b.readUInt16LE(8) & 0x7fff) / PASO_MIL))]++; });
  cab.writeUInt32LE(filas.length, 32);
  hist.forEach(function (v, j) { cab.writeUInt32LE(v, 44 + 4 * j); });
  return Buffer.concat([cab].concat(filas.map(function (p) { return p.b; })));
}

async function una(id, variante) {
  var c = M.campo(id), dir = path.join(os.homedir(), 'banco_globular_dr4'), arch = 'NGC_' + (+id.slice(3)) + '.bin';
  var man = JSON.parse(fs.readFileSync(path.join(dir, 'manifiesto.json'))), bin = fs.readFileSync(path.join(dir, 'r1v2_dr4', arch));
  if (variante !== 'gaia') bin = bancoCon(bin, c, variante);
  function resp(st, buf, js) {
    return { ok: st < 300, status: st, headers: { get: function () { return null; } }, json: async function () { return js; },
      arrayBuffer: async function () { return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length); } };
  }
  global.fetch = async function (u, o) {
    u = String(u);
    if (/banco_globular\/manifiesto\.json$/.test(u)) return resp(200, Buffer.alloc(0), man);
    if (!u.endsWith(arch)) return resp(404, Buffer.alloc(0), null);
    var m = /bytes=(\d+)-(\d+)/.exec((o && o.headers && (o.headers.Range || o.headers.range)) || '');
    return m ? resp(206, Buffer.from(bin.subarray(+m[1], +m[2] + 1))) : resp(200, Buffer.from(bin));
  };
  require('./lib_lienzo_software.js').instalar();
  ['resources/js/bitacora-gaia-color.js', 'resources/js/bitacora-gaia-render.js', 'resources/js/bitacora-ps1.js', 'resources/js/lf-globulares-datos.js',
    'simulador_ocular/resources/js/globulares-datos.js', 'resources/js/bitacora-cumulos.js'].forEach(function (f) {
    f = path.join(__dirname, '..', f); delete require.cache[require.resolve(f)]; require(f);
  });
  window.BitacoraPS1.galaxiasImagen = false;
  var R = window.BitacoraGaiaRender, C = window.BitacoraCumulos, reg, pos = null, cacheada = C.poblacionCacheada;
  var cum = C.fichaDeFila(window.BITACORA_GLOBULARES.filter(function (f) { return f[0] === c.harris; })[0]);
  // El render pinta si sorteo(ra, dec) < aCrowd(m): −1 pinta siempre y deja apuntada la probabilidad
  C.sorteo = function (ra, dec) { pos = S.plano(c, ra, dec); return -1; };
  C.poblacionCacheada = function () {
    var p = Object.create(cacheada.apply(C, arguments)), a = p.aCrowd;
    p.aCrowd = function (m) {
      var v = a.apply(p, arguments);
      if (pos) { reg.push({ r: Math.hypot(pos.x, pos.y), m: m, p: Math.min(1, v) }); pos = null; }
      return v;
    };
    return p;
  };
  for (var e of EQUIPOS) {
    reg = [];
    var l = document.createElement('canvas'); l.width = l.height = 720;
    var v = await R.vistaGaia(l.getContext('2d'), { ra: cum.ra, dec: cum.dec, arcmin: 68 / e[1] * 60, size: 720, cumulo: cum, apertura: e[0], aumentos: e[1],
      transmision: 0.9, arana: true, sqm: e[2], pupilaSalida: e[0] / e[1], pupilaOjo: 7, afov: 68, conGlow: true });
    if (!reg.length) throw new Error('el render no sorteó ninguna estrella: ¿cambió vistaGaia?');
    var vis = reg.filter(function (s) { return s.m <= v.mlim; });
    var n = function (r) {
      var q = vis.filter(function (s) { return s.r <= r; });
      return M.suma(q, function (s) { return s.p; }).toFixed(1).padStart(6) + ' ±' + Math.sqrt(M.suma(q, function (s) { return s.p * (1 - s.p); })).toFixed(1).padStart(4);
    };
    console.log(id.padEnd(9) + String(e[0]).padStart(5) + ' mm ' + e[1] + 'x SQM ' + e[2].toFixed(1) + '  ' + variante.padEnd(6) + f2(v.mlim) + '  ' + n(10) + '  ' + n(RC) + '  ' +
      ANILLOS.map(function (a) { return f2(vis.filter(en(a)).reduce(function (t, s) { return Math.max(t, s.m); }, -Infinity)).padStart(6); }).join(''));
  }
}

async function visibles() {
  var tareas = [], sal = {};
  IDS.forEach(function (id) { ['gaia', 'hst', 'mixta'].forEach(function (v) { tareas.push([id, v]); }); });
  var orden = tareas.slice();
  async function obrero() {
    for (var t; (t = tareas.shift());) {
      sal[t] = await new Promise(function (si, no) {
        cp.execFile(process.execPath, [__filename, '--una'].concat(t), { maxBuffer: 1e8 }, function (e, o) { e ? no(e) : si(o); });
      });
    }
  }
  await Promise.all([1, 2, 3, 4, 5, 6].map(obrero));
  console.log('Estrellas que se ven, de media sobre el sorteo (± = azar del sorteo), a ≤ 10″ y ≤ 30″ del centro.');
  console.log('A la derecha, V de la más débil que llega a pintarse en cada anillo.\n');
  console.log('cúmulo   equipo                 fuente mlim       ≤ 10″         ≤ 30″        ' + ANILLOS.map(function (a) { return (a.join('-') + '″').padStart(6); }).join(''));
  orden.forEach(function (t) { process.stdout.write(sal[t]); });
}

var modo = process.argv[2];
(modo === '--luz' ? Promise.resolve().then(luz) : modo === '--visibles' ? visibles() : modo === '--una' ? una(process.argv[3], process.argv[4])
  : Promise.reject(new Error('uso: --luz | --visibles'))).catch(function (e) { console.error(e.stack); process.exit(1); });
