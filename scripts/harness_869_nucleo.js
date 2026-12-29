#!/usr/bin/env node
/* #869: ¿cuánta luz pierde el centro de una galaxia al quitar las estrellas que el
   equipo no ve, y hasta qué distancia del centro hay que respetarlas?

   El prerregistro (regla, muestra, listón y validación) es el ADR
   simulador_ocular/docs/adr/0070-preregistro-el-centro-de-una-galaxia-no-se-borra.md.
   Aquí no se decide nada: cada modo escribe una tabla y dice qué sale del ADR.

   Uso:  node scripts/harness_869_nucleo.js papel     potencias y galaxias sin componente (sin red)
         node scripts/harness_869_nucleo.js azar      tope de coste (Gaia DR3)
         node scripts/harness_869_nucleo.js muestra   curva de pérdida frente al radio
         node scripts/harness_869_nucleo.js valida [dir]   M104, M101, M84, NGC 6888 y las 11 del
             ticket, con el radio de producción; [dir], otra carpeta con texturas publicadas
         node scripts/harness_869_nucleo.js posthoc   descuenta el control nulo a muestra.txt
         Red: NODE_USE_ENV_PROXY=1 dentro del sandbox. Caché: PS1_HARNESS_DIR. */
'use strict';

var fs = require('fs'), path = require('path'), crypto = require('crypto'), v8 = require('v8');
var RAIZ = path.join(__dirname, '..'), JS = path.join(RAIZ, 'simulador_ocular', 'resources', 'js');
global.window = {};
require(path.join(RAIZ, 'resources', 'js', 'bitacora-gaia-render.js'));
require(path.join(RAIZ, 'resources', 'js', 'bitacora-ps1.js'));
require(path.join(JS, 'galaxias-datos.js'));
require(path.join(JS, 'nebulosas-datos.js'));
var R = window.BitacoraGaiaRender, P = window.BitacoraPS1, PS1 = P.cfg;
var B = require('./lib_bajar_parche.js')(R), L = require('./lib_parche_produccion.js')(R);
var CAT = P.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);
var GAL = window.BITACORA_GALAXIAS.filter(function (g) { return g[3] > PS1.decMin; });

var RADIO = PS1.centroGalaxiaAs;                             // el de producción; `con(r)` y `nulo()` cambian PS1.centroGalaxiaAs, no este
var AUMENTOS = 300, SQM = 21.5, POJO = 7, CENTRO = 2, LISTON = 0.05, TOPE = 0.05;
var REJILLA = [];
for (var q = 8; q <= 20; q++) REJILLA.push(q / 4);          // 2,00 a 5,00″ cada 0,25″
var FIN = REJILLA[REJILLA.length - 1], MUESTRA = 60, MINIMO = 40;
var ONCE = ['NGC 7332', 'UGC 1886', 'NGC 3861', 'NGC 4391', 'NGC 1187', 'NGC 5899', 'UGC 4671', 'NGC 5249',
            'NGC 7223', 'NGC 7631', 'NGC 2697'];
/* M104, M101, M84, las dos elegidas a mano en el ticket y las cinco que deja fuera de alcance. */
var VISTAS = ONCE.concat(['NGC 4594', 'NGC 5457', 'NGC 4374', 'NGC 605', 'NGC 5004',
                          'NGC 3379', 'NGC 1068', 'NGC 253', 'NGC 3310', 'IC 5078']);
var R_MAX = 4.5;                                            // por encima, la curva no ha cerrado

function mlimDe(D) { return R.magLimite({ apertura: D, aumentos: AUMENTOS, sqm: SQM, pupilaOjo: POJO }); }
function sha(t) { return crypto.createHash('sha256').update(t).digest('hex'); }
function orden(g) { return sha('869|' + g[0] + '|' + g[1]); }
function clave(n) { return String(n || '').replace(/\s+/g, ' ').trim(); }
function es(g, n) { return clave(g[0]) === n || clave(g[1]) === n; }
function pct(v) { return (100 * v).toFixed(1); }
function espera(ms) { return new Promise(function (s) { setTimeout(s, ms); }); }
function insiste(f, quedan) {
  return f().catch(function (e) {
    if (quedan <= 1 || e.definitivo) throw e;
    return espera(4000).then(function () { return insiste(f, quedan - 1); });
  });
}
function cache(nombre, f) {
  var ruta = path.join(B.dir, '869_' + sha(nombre).slice(0, 20));
  if (fs.existsSync(ruta)) return Promise.resolve(v8.deserialize(fs.readFileSync(ruta)));
  return f().then(function (r) { fs.writeFileSync(ruta, v8.serialize(r)); return r; });
}
/* `n` a la vez y en orden. */
function enTandas(lista, n, f) {
  var out = [], sig = 0;
  function obrero() {
    var i = sig++;
    return i < lista.length ? f(lista[i], i).then(function (r) { out[i] = r; return obrero(); }) : Promise.resolve();
  }
  return Promise.all(Array.apply(null, Array(n)).map(obrero)).then(function () { return out; });
}
function distAs(ra1, dec1, ra2, dec2) {
  var dra = ((((ra1 - ra2) + 540) % 360) - 180) * Math.cos(dec2 * Math.PI / 180);
  return Math.hypot(dra, dec1 - dec2) * 3600;
}

/* Gaia (ESA; DR4 salvo que se pida otra `tabla`) en conos de `radio(g)` grados, en lotes. → por galaxia, [[ra, dec, G], …]. */
function gaia(gals, radio, lote, tabla) {
  var lotes = [];
  for (var i = 0; i < gals.length; i += lote) lotes.push(gals.slice(i, i + lote));
  return enTandas(lotes, 4, function (l) {
    var adql = 'SELECT TOP 175000 ra, dec, phot_g_mean_mag FROM ' + (tabla || 'gaiadr4.gaia_source') + ' WHERE phot_g_mean_mag <= ' +
      PS1.mascaraProf + ' AND (' + l.map(function (g) {
        return "1=CONTAINS(POINT('ICRS', ra, dec), CIRCLE('ICRS'," + g.ra + ',' + g.dec + ',' + radio(g) + '))';
      }).join(' OR ') + ')';
    return cache(adql, function () {
      return insiste(function () {
        return fetch('https://gea.esac.esa.int/tap-server/tap/sync', { method: 'POST', signal: AbortSignal.timeout(60000),
          body: new URLSearchParams({ REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'json', QUERY: adql }) })
          .then(function (r) { if (!r.ok) throw new Error('Gaia HTTP ' + r.status); return r.json(); })
          .then(function (j) { return j.data; });
      }, 15);
    }).then(function (filas) {
      if (filas.length >= 175000) throw new Error('consulta de Gaia truncada');
      return l.map(function (g) {
        var id = {};                                 // dos galaxias vecinas traen la estrella dos veces
        return filas.filter(function (e) {
          return distAs(e[0], e[1], g.ra, g.dec) <= radio(g) * 3600 && !id[e.join()] && (id[e.join()] = true);
        }).sort(function (a, b) { return a[2] - b[2]; });
      });
    });
  }).then(function (r) { return [].concat.apply([], r); });
}
function campo(gals) { return gaia(gals, function (g) { return g.ladoArcmin * 0.75 / 60; }, 10); }  // gen_fixtures_gaia.js

/* Recorte de HiPS, el de producción (#849); null si HiPS no cubre el campo. */
function hips(gal) {
  return cache(['hips', gal.ra, gal.dec, gal.ladoArcmin, PS1.banda].join('|'), function () {
    return insiste(function () {
      return B._interno.bajarHips(gal.ra, gal.dec, gal.ladoArcmin, P.ps1SalidaParche(gal.ladoArcmin), PS1.banda, true)
        .catch(function (e) { if (e.message === 'HiPS no cubre ese campo') return null; throw e; });
    }, 6);
  });
}

/* Luz media de `parche.datos` entre r0 y r1 ″ del centro, en los píxeles finitos de
   `ref`. Un píxel que solo `parche` ha perdido (el anclaje corta bajo el cielo) cuenta 0. */
function luz(parche, ref, r0, r1) {
  var a = parche.afin, s = 0, n = 0, m = Math.ceil(r1 * Math.hypot(a.xn, a.yn)) + 1;
  for (var y = Math.max(0, Math.floor(a.cy) - m); y <= Math.min(parche.alto - 1, Math.ceil(a.cy) + m); y++) {
    for (var x = Math.max(0, Math.floor(a.cx) - m); x <= Math.min(parche.ancho - 1, Math.ceil(a.cx) + m); x++) {
      var dx = x - a.cx, dy = y - a.cy, r = Math.hypot(a.ex * dx + a.ey * dy, a.nx * dx + a.ny * dy);
      var i = y * parche.ancho + x, v = parche.datos[i];
      if (r <= r1 && (r > r0 || r0 === 0) && ref.datos[i] === ref.datos[i]) { s += v === v ? v : 0; n++; }
    }
  }
  return n ? s / n : NaN;
}

/* Montajes de una galaxia. `con(r)` monta con el radio r; dos radios que conservan
   las mismas fuentes dan el mismo parche, así que se monta una vez por grupo. */
function montajes(F, gal, est, mlim) {
  var ref = L.montar(F, gal, est, CAT), hechos = {};
  var d = est.map(function (e) { return distAs(e[0], e[1], gal.ra, gal.dec); });
  function medida(p) {
    return { L: 1 - luz(p, ref, 0, CENTRO) / luz(ref, ref, 0, CENTRO), anillo: luz(p, ref, 6, 20) / luz(ref, ref, 6, 20) - 1 };
  }
  function con(r) {
    PS1.centroGalaxiaAs = r;
    var m = L.montar(F, gal, est, CAT, mlim), k = m.enEscena.map(function (e) { return e.join(); }).join(';');
    return hechos[k] || (hechos[k] = medida(m));
  }
  return {
    luzRef: luz(ref, ref, 0, CENTRO), con: con,
    /* ¿Tiene la galaxia su propio componente en la escena? Sin él no hay nada que proteger. */
    propia: ref.escena.some(function (c) { return Math.hypot(c.cx - ref.afin.cx, c.cy - ref.afin.cy) < 1; }),
    /* Control nulo: el camino de producción, pero se conserva toda fuente cuya máscara
       toca los 2″ (se le da un G que el equipo ve). Lo que cambie el centro es el anclaje. */
    nulo: function () {
      var quitar = P.ps1QuitarEstrellas;
      PS1.centroGalaxiaAs = 0;
      P.ps1QuitarEstrellas = function (datos, an, al, enPx, geo) {
        return quitar(datos, an, al, enPx.map(function (e) {
          return d[e.i] < e.rAs + CENTRO ? Object.assign({}, e, { g: Math.min(e.g, mlim) }) : e;
        }), geo);
      };
      try { return medida(L.montar(F, gal, est, CAT, mlim)); } finally { P.ps1QuitarEstrellas = quitar; }
    },
    /* Fuente débil de fuera del radio mayor cuya máscara llega a los 2″. */
    lejana: est.some(function (e, i) { return e[2] > mlim && d[i] > FIN && d[i] < P.ps1RadioMascaraAs(e[2]) + CENTRO; }),
    cerca: est.map(function (e, i) { return { d: d[i], g: e[2] }; }).filter(function (e) { return e.d <= 8 && e.g > mlim; })
      .sort(function (a, b) { return a.d - b.d; })
  };
}
function fuentes(m) { return m.cerca.map(function (e) { return e.g.toFixed(1) + '@' + e.d.toFixed(2); }).join(' ') || '-'; }

/* ---------- azar ---------- */
function azar() {
  function cruce(dDec) {
    var gals = GAL.map(function (g) { return { ra: g[2], dec: g[3] + dDec }; });
    return gaia(gals, function () { return FIN / 3600; }, 200, 'gaiadr3.gaia_source').then(function (r) {
      var out = [];
      r.forEach(function (est, i) {
        est.forEach(function (e) { out.push({ d: distAs(e[0], e[1], gals[i].ra, gals[i].dec), i: i, g: e[2] }); });
      });
      return out;
    });
  }
  var mlim = mlimDe(300);
  function cuenta(filas, r) {
    var s = {};
    filas.forEach(function (f) { if (f.d <= r && f.g > mlim && f.g <= PS1.mascaraProf) s[f.i] = true; });
    return Object.keys(s).length;
  }
  return enTandas([0, 10 / 60, -10 / 60], 1, cruce).then(function (c) {
    console.log('Tope de coste (ADR 0070): ' + GAL.length + ' galaxias con Dec > ' + PS1.decMin + '°, Gaia DR3, mlim ' + mlim.toFixed(2));
    console.log('R\tcon fuente\t+10′\t−10′\tazar (media)\tazar/con fuente');
    var tope = null;
    REJILLA.forEach(function (r) {
      var n = cuenta(c[0], r), a = cuenta(c[1], r), b = cuenta(c[2], r), f = (a + b) / 2 / n;
      if (f <= TOPE) tope = r;                       // el mayor que lo cumple
      console.log([r.toFixed(2), n, a, b, (a + b) / 2, pct(f) + ' %'].join('\t'));
    });
    console.log('Mayor R con azar/con fuente ≤ ' + pct(TOPE) + ' %: ' + (tope == null ? 'ninguno' : tope.toFixed(2) + '″'));
  });
}

/* ---------- muestra ---------- */
function candidatas(n) {
  var mlim = mlimDe(300), out = [];
  var cola = GAL.filter(function (g) { return !VISTAS.some(function (v) { return es(g, v); }); })
    .sort(function (a, b) { return orden(a) < orden(b) ? -1 : 1; });
  function tanda(i) {
    if (out.length >= n || i >= cola.length) return Promise.resolve(out.slice(0, n));
    var filas = cola.slice(i, i + 200), gals = filas.map(L.galDeFila);
    return gaia(gals, function () { return FIN / 3600; }, 50).then(function (r) {
      r.forEach(function (e, k) {
        if (e.some(function (s) { return s[2] > mlim; }) && !e.some(function (s) { return s[2] <= mlim; })) out.push(filas[k]);
      });
      return tanda(i + 200);
    });
  }
  return tanda(0);
}

function muestra() {
  var mlim = mlimDe(300), filas = [], sinImagen = [];
  /* Sobran candidatas para reponer las que HiPS no cubre. */
  return candidatas(MUESTRA + 20).then(function (cand) {
    var gals = cand.map(L.galDeFila);
    return Promise.all([enTandas(gals, 4, hips), campo(gals)]).then(function (r) {
      for (var i = 0; i < cand.length && filas.length < MUESTRA; i++) {
        if (!r[0][i]) { sinImagen.push(cand[i][0]); continue; }
        var m = montajes(r[0][i], gals[i], r[1][i], mlim);
        if (!(m.luzRef > 0)) { sinImagen.push(cand[i][0] + ' (luz ≤ 0)'); continue; }
        if (!m.propia) { sinImagen.push(cand[i][0] + ' (sin componente en la escena)'); continue; }
        filas.push({ g: cand[i], m: m, hoy: m.con(0), curva: REJILLA.map(m.con), nulo: m.nulo(),
                     F: r[0][i], gal: gals[i], est: r[1][i] });
      }
    });
  }).then(function () {
    console.log('Curva (ADR 0070): 300 mm, ' + AUMENTOS + '×, SQM ' + SQM + ', mlim ' + mlim.toFixed(2) +
      '. Pérdida de luz (%) en ' + CENTRO + '″; anillo 6-20″, cambio (%) frente a la referencia.');
    console.log('Medidas: ' + filas.length + '. Saltadas: ' + (sinImagen.join(', ') || 'ninguna'));
    console.log(['nombre', 'alt', 'R=0'].concat(REJILLA.map(function (r) { return r.toFixed(2); }),
      ['nulo', 'anillo R=0', 'anillo R=5', 'juzgada', 'fuentes débiles a ≤8″ (G@″)']).join('\t'));
    filas.forEach(function (f) {
      f.juzgada = !(f.curva[f.curva.length - 1].L >= LISTON && f.m.lejana && Math.abs(f.nulo.L) < LISTON);
      console.log([f.g[0], f.g[1], pct(f.hoy.L)].concat(f.curva.map(function (c) { return pct(c.L); }),
        [pct(f.nulo.L), pct(f.hoy.anillo), pct(f.curva[f.curva.length - 1].anillo), f.juzgada ? 'sí' : 'NO', fuentes(f.m)]).join('\t'));
    });
    var j = filas.filter(function (f) { return f.juzgada; });
    function fallan(v) { return j.filter(function (f) { return !(v(f) < LISTON); }).length; }
    console.log('\nJuzgadas: ' + j.length + ' (mínimo ' + MINIMO + ')');
    if (filas.length < MUESTRA || j.length < MINIMO) {
      console.log('MUESTRA CORTA: no concluye. Ampliarla en el mismo orden (MUESTRA).');
      process.exitCode = 1;
    }
    console.log('R = 0: fallan ' + fallan(function (f) { return f.hoy.L; }) + ' juzgadas, ' +
      filas.filter(function (f) { return f.hoy.L >= LISTON; }).length + ' de las ' + filas.length);
    var elegido = null, cuenta = REJILLA.map(function (r, k) { return fallan(function (f) { return f.curva[k].L; }); });
    REJILLA.forEach(function (r, k) { console.log('R = ' + r.toFixed(2) + ': fallan ' + cuenta[k]); });
    /* El menor desde el que se cumple en toda la rejilla. */
    for (var k = REJILLA.length - 1; k >= 0 && cuenta[k] <= 1; k--) elegido = REJILLA[k];
    if (elegido > R_MAX) console.log('R > ' + R_MAX + '″: el listón NO se cumple, decide el dueño');
    console.log('Nulo: |L| ≥ ' + pct(LISTON) + ' % en ' + j.filter(function (f) { return Math.abs(f.nulo.L) >= LISTON; }).length);
    console.log('Menor R desde el que falla una como mucho: ' + (elegido == null ? 'ninguno' : elegido.toFixed(2) + '″') +
      ' (falta el tope de coste, modo azar)');
    [80, 600].forEach(function (D) {                  // mismos aumentos y cielo
      var ml = mlimDe(D), ms = filas.map(function (f) { return montajes(f.F, f.gal, f.est, ml); });
      console.log('Informa, ' + D + ' mm (mlim ' + ml.toFixed(2) + '): fallan ' +
        [0, elegido || FIN].map(function (r) {
          return ms.filter(function (m) { return m.con(r).L >= LISTON; }).length + ' con R = ' + r.toFixed(2);
        }).join(', ') + ' de ' + filas.length);
    });
  });
}

/* ---------- valida ---------- */
function csv(f) {
  return fs.readFileSync(path.join(__dirname, 'fixtures', 'gaia', f), 'utf8').trim().split('\n').slice(1)
    .map(function (l) { return l.split(',').map(Number); });
}
function valida(dir, otro) {
  require(path.join(JS, 'dso-texturas-datos.js'));     // el lado publicado, como en producción
  var P16 = require(path.join(RAIZ, 'resources', 'js', 'bitacora-png16.js'));
  var PUB = require('./lib_parche_publicado.js')(RAIZ, P, P16, dir ? [dir] : []);
  var radio = +otro || PS1.centroGalaxiaAs, mlim = mlimDe(300);
  function linea(nombre, F, gal, est) {
    var m = montajes(F, gal, est, mlim), hoy = m.con(0), n = m.con(radio);
    console.log([nombre, pct(hoy.L), pct(n.L), pct(hoy.anillo), pct(n.anillo), n.L < LISTON ? 'cumple' : 'NO CUMPLE', fuentes(m)].join('\t'));
  }
  function publicado(nombre) {
    var f = PUB.fila(nombre);
    return PUB.fuenteProduccion(f).then(function (F) { return { F: F, gal: L.galDeFila(f) }; });
  }
  console.log((otro ? 'Post-hoc, no valida' : 'Validación') + ' (ADR 0070): R = ' + radio.toFixed(2) + '″, 300 mm, ' + AUMENTOS + '×, SQM ' + SQM + ', mlim ' + mlim.toFixed(2));
  console.log('nombre\tpérdida R=0 (%)\tpérdida (%)\tanillo 6-20″ R=0 (%)\tanillo (%)\t¿<5 %?\tfuentes débiles a ≤8″ (G@″)');
  return [['NGC 4594', 'gaia_ngc4594.csv'], ['NGC 5457', 'gaia_ngc5457.csv'], ['NGC 4374', 'gaia_ngc4374.csv']]
    .reduce(function (p, o) {
      return p.then(function () { return publicado(o[0]); }).then(function (x) { linea(o[0] + ' (textura)', x.F, x.gal, csv(o[1])); });
    }, Promise.resolve())
    .then(function () {
      var filas = ONCE.map(function (n) {
        var f = GAL.filter(function (g) { return es(g, n); })[0];
        if (!f) throw new Error('no está en el catálogo: ' + n);
        return f;
      }), gals = filas.map(L.galDeFila);
      return Promise.all([enTandas(gals, 4, hips), campo(gals)]).then(function (r) {
        filas.forEach(function (f, i) { linea(ONCE[i], r[0][i], gals[i], r[1][i]); });
      });
    })
    .then(function () { return publicado('NGC6888'); })
    .then(function (x) {
      var est = csv('gaia_ngc6888.csv'), ml = R.magLimite({ apertura: 457.2, aumentos: 100, sqm: 21.2 });
      var a, b, n = 0;
      PS1.centroGalaxiaAs = 0; a = L.montar(x.F, x.gal, est, CAT, ml);
      PS1.centroGalaxiaAs = radio; b = L.montar(x.F, x.gal, est, CAT, ml);
      for (var i = 0; i < a.datos.length; i++) if (!Object.is(a.datos[i], b.datos[i])) n++;
      console.log('NGC 6888: píxeles distintos ' + n + ' de ' + a.datos.length + '; fuentes conservadas ' +
        a.enEscena.length + ' y ' + b.enEscena.length);
    });
}

/* ---------- papel ---------- */
/* Cifras del prerregistro que salen de una cuenta y no de una medida. */
function papel() {
  function pasa(n, p) { return Math.pow(1 - p, n) + n * p * Math.pow(1 - p, n - 1); }   // P(fallan 0 o 1 de n)
  console.log('Probabilidad de que falle una o ninguna de n juzgadas');
  console.log('tasa\tn = 60\tn = 55\tn = 40');
  [0.02, 0.056, 0.112, 0.27, 0.46].forEach(function (p) {
    console.log([pct(p) + ' %'].concat([60, 55, 40].map(function (n) { return pasa(n, p).toExponential(1); })).join('\t'));
  });
  [60, 55, 40].forEach(function (n) {
    var p = 0;
    while (pasa(n, p) > 0.05) p += 1e-4;
    console.log('n = ' + n + ': rechaza el 95 % de las veces una tasa de ' + pct(p) + ' % o más');
  });
  console.log('Azar a 20″ con la densidad del ticket (60 de 3233 a 5″): ' + pct(1 - Math.exp(-60 / 3233 * 16)) + ' % del catálogo');
  var sinCampo = [], sin = GAL.filter(function (g) {
    var gal;
    try { gal = L.galDeFila(g); } catch (e) { sinCampo.push(g[0] || g[1]); return false; }
    var f = { ancho: 1024, alto: 1024, escalaAs: gal.ladoArcmin * 60 / 1024 };
    f.afin = P.ps1AfinParche(f, gal);
    var a = f.afin;
    return !P.ps1EscenaEnParche(f, gal, P.ps1GalaxiasDelCampo(CAT, gal.ra, gal.dec, gal.ladoArcmin)).some(function (c) {
      var dx = c.cx - a.cx, dy = c.cy - a.cy;
      return c.galaxia && Math.hypot(a.ex * dx + a.ey * dy, a.nx * dx + a.ny * dy) < 1;
    });
  });
  console.log('Galaxias sin componente propio en la escena: ' + sin.length + ' de ' + GAL.length + ': ' +
    sin.map(function (g) { return g[0] || g[1]; }).join(', '));
  console.log('Galaxias sin campo propio (galDeFila): ' + (sinCampo.join(', ') || 'ninguna'));
  return Promise.resolve();
}

/* ---------- posthoc ---------- */
/* Escrito DESPUÉS de ver la curva: no elige R, explica por qué no concluye. */
function posthoc() {
  var t = fs.readFileSync(path.join(RAIZ, 'simulador_ocular', 'docs', 'validacion', '869', 'muestra.txt'), 'utf8')
    .split('\n').map(function (l) { return l.split('\t'); });
  var cab = t.filter(function (l) { return l[0] === 'nombre'; })[0], iN = cab.indexOf('nulo');
  var filas = t.filter(function (l) { return l.length === cab.length && l !== cab; });
  var nulos = filas.map(function (l) { return +l[iN]; });
  console.log('Post-hoc (ADR 0070), sobre muestra.txt: ' + filas.length + ' galaxias. Nulo de ' +
    Math.min.apply(null, nulos) + ' a ' + Math.max.apply(null, nulos) + ' %');
  console.log('R\tfallan (prerregistrado)\tfallan descontando el nulo\tcuáles');
  cab.slice(2, iN).forEach(function (r, k) {
    var mal = filas.filter(function (l, i) { return (1 - l[2 + k] / 100) / (1 - nulos[i] / 100) <= 1 - LISTON; });
    console.log([r, filas.filter(function (l) { return +l[2 + k] >= 100 * LISTON; }).length, mal.length,
      mal.length <= 3 ? mal.map(function (l) { return l[0]; }).join(', ') : ''].join('\t'));
  });
  var gals = ['NGC 4026', 'NGC 2470'].map(function (n) {
    return L.galDeFila(GAL.filter(function (g) { return es(g, n); })[0]);
  });
  return Promise.all([enTandas(gals, 2, hips), gaia(gals, function () { return 8 / 3600; }, 10)]).then(function (r) {
    console.log('\nPico de la imagen a ≤8″ del centro del catálogo, y fuentes de Gaia (este, norte en ″)');
    gals.forEach(function (gal, i) {
      var F = r[0][i], a = P.ps1AfinParche(F, gal), max = -Infinity, pico;
      F.datos.forEach(function (v, k) {
        var dx = k % F.ancho - a.cx, dy = Math.floor(k / F.ancho) - a.cy, e = a.ex * dx + a.ey * dy, n = a.nx * dx + a.ny * dy;
        if (v > max && Math.hypot(e, n) <= 8) { max = v; pico = [e, n]; }
      });
      console.log(['NGC 4026', 'NGC 2470'][i] + ': pico en ' + pico[0].toFixed(1) + ', ' + pico[1].toFixed(1) + '. ' +
        r[1][i].map(function (s) {
          var e = (s[0] - gal.ra) * Math.cos(gal.dec * Math.PI / 180) * 3600, n = (s[1] - gal.dec) * 3600;
          return 'G ' + s[2].toFixed(1) + ' en ' + e.toFixed(1) + ', ' + n.toFixed(1) + ' (a ' +
            Math.hypot(e - pico[0], n - pico[1]).toFixed(1) + '″ del pico)';
        }).join('; '));
    });
  }).then(function () {
    require(path.join(JS, 'dso-texturas-datos.js'));
    var PUB = require('./lib_parche_publicado.js')(RAIZ, P, require(path.join(RAIZ, 'resources', 'js', 'bitacora-png16.js')), []);
    console.log('\nPérdida (%) en ' + CENTRO + '″ con la textura publicada, 300 mm. No elige R: ya validado con ' + RADIO.toFixed(2) + '″');
    console.log(['nombre'].concat(REJILLA.map(function (r) { return r.toFixed(2); })).join('\t'));
    return [['NGC 4594', 'gaia_ngc4594.csv'], ['NGC 5457', 'gaia_ngc5457.csv']].reduce(function (p, o) {
      return p.then(function () { return PUB.fuenteProduccion(PUB.fila(o[0])); }).then(function (F) {
        var m = montajes(F, L.galDeFila(PUB.fila(o[0])), csv(o[1]), mlimDe(300));
        console.log([o[0]].concat(REJILLA.map(function (r) { return pct(m.con(r).L); })).join('\t'));
      });
    }, Promise.resolve());
  }).then(function () { return candidatas(MUESTRA); }).then(function (cand) {
    var gals = cand.map(L.galDeFila);          // muestra.txt no saltó ninguna: son las mismas 60
    return Promise.all([enTandas(gals, 4, hips), campo(gals)]).then(function (r) {
      console.log('\nOtras aperturas en la muestra de ' + cand.length + ', R = ' + RADIO.toFixed(2) + '″ (informa, no juzga)');
      [80, 600].forEach(function (D) {
        var mal = cand.filter(function (g, i) { return !(montajes(r[0][i], gals[i], r[1][i], mlimDe(D)).con(RADIO).L < LISTON); });
        console.log(D + ' mm: fallan ' + mal.length + ': ' + mal.map(function (g) { return g[0]; }).join(', '));
      });
    });
  });
}

var modos = { azar: azar, muestra: muestra, valida: valida, posthoc: posthoc, papel: papel }, modo = modos[process.argv[2]];
if (!modo) { console.error('modo: papel, azar, muestra, valida o posthoc'); process.exit(2); }
modo(process.argv[3], process.argv[4]).catch(function (e) { console.error(e); process.exit(1); });
