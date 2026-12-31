#!/usr/bin/env node
'use strict';
/* #915: cuánta luz recupera cada galaxia del catálogo al no contar en el anclaje las estrellas que se
   quedan en la foto. Factor = luz de la galaxia con sinEstrellas / luz sin ella, con la misma foto y las
   mismas estrellas: es un solo número por galaxia, porque el anclaje es una escala.

   1) Gaia: trabajos asíncronos de la ESA (DR4), un círculo por galaxia. Primero las estrellas
      con G <= 15,41 dentro de la isofota de 25; de las galaxias que tengan alguna, o que tengan otra galaxia
      en el campo (sus estrellas también se quedan), el campo hasta G 20.
        NODE_USE_ENV_PROXY=1 node scripts/spike_915_catalogo.js gaia <carpeta>
   2) Foto y anclaje, por partes (i de n), a 80 mm 30x y 300 mm 120x:
        NODE_USE_ENV_PROXY=1 node scripts/spike_915_catalogo.js medir <carpeta> <px> <i>/<n> [nombre...]
      <px>: lado máximo de la foto; 2048 es la de producción. Con nombres, solo esas.
   3) Resumen de los CSV (con nombres, sus filas en vez de los extremos) y lista de las que faltan:
        node scripts/spike_915_catalogo.js resumen <carpeta> <px> [nombre...]
   4) Detalle por consola de unas pocas: qué parte de la luz del perfil tapan las estrellas quitadas y, si hay
      una fuente de 4 a 12″ del centro del catálogo (un núcleo descentrado, o una estrella), el factor sin ella:
        NODE_USE_ENV_PROXY=1 node scripts/spike_915_catalogo.js detalle <carpeta> <px> 0/1 <nombre...>

   BITACORA_DSO_DIR: carpeta con los PNG publicados (no están en git).
   Salida en simulador_ocular/docs/validacion/anclaje_sin_estrellas_915.txt */
const fs = require('fs'), path = require('path'), RAIZ = path.join(__dirname, '..');
const [, , ORDEN, DIR, PX, PARTE, ...NOMBRES] = process.argv;
const LS = require('./lib_lienzo_software.js'); LS.instalar();
['resources/js/bitacora-gaia-color.js', 'resources/js/bitacora-gaia-render.js', 'resources/js/bitacora-ps1.js',
  'resources/js/bitacora-png16.js', 'simulador_ocular/resources/js/galaxias-datos.js',
  'simulador_ocular/resources/js/nebulosas-datos.js', 'simulador_ocular/resources/js/dso-texturas-datos.js']
  .forEach(f => require(path.join(RAIZ, f)));
const R = window.BitacoraGaiaRender, P = window.BitacoraPS1;
const L = require('./lib_parche_produccion.js')(R), B = require('./lib_bajar_parche.js')(R);
const CAT = P.ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);
const EQUIPOS = [[80, 30], [300, 120]].map(([D, M]) => ({ nombre: D + 'mm' + M + 'x',
  mlim: R.magLimite({ apertura: D, aumentos: M, transmision: 0.8, sqm: 21.5, pupilaOjo: 7 }) }));

const r25 = g => P.ps1MedidasHalo(g, P.ps1ComponentesSersic(g)).aArcmin * 30;   // ″
/* Las que el simulador pinta con foto: al norte de −30°, caben, y el manifiesto no dice lo contrario. */
const galaxias = window.BITACORA_GALAXIAS.map((f, id) => ({ id, f, nombre: f[0] || f[1] }))
  .filter(o => o.f[3] > P.cfg.decMin && P.ps1CabeEnParche(o.f) && (P.ps1FilaTextura(o.nombre) || [])[1] !== 'fila')
  .map(o => Object.assign(o, { g: L.galDeFila(o.f) }));

/* Trabajo TAP asíncrono con un círculo [id, ra, dec, radio en grados] por galaxia; devuelve [id, ra, dec, G].
   La ESA corta en 50.000 filas sin avisar, también las asíncronas: un lote que llega al tope se parte en dos.
   Círculos literales y no una tabla subida: el cruce no usa el índice y pasa de los 60 s que da la ESA. */
const TOPE = 50000, RAD = Math.PI / 180;
async function gaia(objetos, gmax) {
  const b = new FormData();
  Object.entries({ REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'csv', PHASE: 'RUN',
    QUERY: 'SELECT ra, dec, phot_g_mean_mag FROM gaiadr4.gaia_source WHERE phot_g_mean_mag <= ' + gmax + ' AND (' +
      objetos.map(o => "1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS'," + o.slice(1).map(v => v.toFixed(6)).join(',') + '))').join(' OR ') + ')' })
    .forEach(([k, v]) => b.set(k, v));
  const r = await fetch('https://gea.esac.esa.int/tap-server/tap/async', { method: 'POST', body: b, redirect: 'manual' });
  const url = r.headers.get('location');
  if (!url) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).replace(/<[^>]*>/g, ' ').slice(0, 400));
  for (let fase = ''; fase !== 'COMPLETED';) {
    await new Promise(s => setTimeout(s, 2000));
    fase = await fetch(url + '/phase').then(x => x.text(), () => '');
    if (/ERROR|ABORTED/.test(fase)) throw new Error((await (await fetch(url + '/error')).text()).replace(/<[^>]*>/g, ' ').slice(-300));
  }
  const filas = (await (await fetch(url + '/results/result')).text()).trim().split('\n').slice(1).map(l => l.split(',').map(Number));
  if (filas.length < TOPE) {
    return objetos.flatMap(o => filas.filter(e => Math.abs(e[1] - o[2]) <= o[3] &&
      Math.hypot((((e[0] - o[1] + 540) % 360) - 180) * Math.cos(o[2] * RAD), e[1] - o[2]) <= o[3]).map(e => [o[0], ...e]));
  }
  if (objetos.length === 1) throw new Error('muestra recortada en la galaxia ' + objetos[0][0]);
  const m = objetos.length >> 1;
  return (await gaia(objetos.slice(0, m), gmax)).concat(await gaia(objetos.slice(m), gmax));
}
/* Cuatro lotes a la vez; el que falle se repite hasta tres veces. */
async function porLotes(objetos, gmax, n) {
  const lotes = [], out = [];
  for (let i = 0; i < objetos.length; i += n) lotes.push(objetos.slice(i, i + n));
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let l; (l = lotes.shift());) {
      for (let k = 0; ; k++) {
        try { out.push(await gaia(l, gmax)); break; } catch (e) { if (k === 2) throw e; console.log('repite: ' + e.message.slice(0, 200)); }
      }
    }
  }));
  return out.flat();
}
async function bajarGaia() {
  const brillantes = await porLotes(galaxias.map(o => [o.id, o.f[2], o.f[3], r25(o.g) / 3600]), 15.41, 100);
  const con = new Set(brillantes.map(b => b[0])), propias = galaxias.filter(o => con.has(o.id));
  const elegidas = galaxias.filter(o => con.has(o.id) || P.ps1GalaxiasDelCampo(CAT, o.g.ra, o.g.dec, o.g.ladoArcmin).length > 1);
  console.log(galaxias.length + ' galaxias con foto; ' + propias.length + ' con alguna estrella de G <= 15,41 en el círculo de su r25; ' +
    (elegidas.length - propias.length) + ' más con otra galaxia en el campo');
  // El radio del parche (media diagonal con margen, el mismo de spike_896_vistas) y nunca menos que la isofota.
  const campo = await porLotes(elegidas.map(o => [o.id, o.f[2], o.f[3], Math.max(o.g.ladoArcmin * 0.75 / 60, r25(o.g) / 3600)]), P.cfg.mascaraProf, 60);
  console.log(campo.length + ' estrellas de campo hasta G ' + P.cfg.mascaraProf);
  fs.writeFileSync(path.join(DIR, 'gaia.json'), JSON.stringify(campo));
}

/* El anclaje de antes del #915, con las estrellas dentro de la suma, y el factor entre los dos. */
const anclarAntes = (p, g, F) => P.ps1AnclarACatalogo(p.limpio, p.ancho, p.alto, { magV: g.magV, n: g.n, reArcsec: g.reArcsec,
  ladoArcmin: g.ladoArcmin, escalaAs: F.escalaAs, cielo: F.cieloVecino, sigma: F.sigmaVecino, ladoApertura: F.ladoApertura });
const factor = (p, g, F, antes = anclarAntes(p, g, F)) => { const i = antes.findIndex(v => v > 0); return p.datos[i] / antes[i]; };

async function medir() {
  const [i0, n] = PARTE.split('/').map(Number), est = new Map();
  JSON.parse(fs.readFileSync(path.join(DIR, 'gaia.json'))).forEach(e => { if (!est.has(e[0])) est.set(e[0], []); est.get(e[0]).push(e.slice(1)); });
  const PUB = require('./lib_parche_publicado.js')(RAIZ, P, window.BitacoraPNG16, process.env.BITACORA_DSO_DIR ? [process.env.BITACORA_DSO_DIR] : []);
  let sinEstrellas = null, tapada = 0; const real = P.ps1FotoSinEstrellas;
  P.ps1FotoSinEstrellas = function (limpio, f, gal, enPx, escena, mlim, perfil) {
    sinEstrellas = real.apply(this, arguments);
    if (ORDEN === 'detalle' && sinEstrellas) {
      const t = perfil.reduce((s, v, i) => (s[0] += v, s[1] += Object.is(sinEstrellas[i], limpio[i]) ? 0 : v, s), [0, 0]);
      tapada = t[1] / t[0];
    }
    return sinEstrellas;
  };
  const cola = galaxias.filter(o => est.has(o.id) && (!NOMBRES.length || NOMBRES.includes(o.nombre))).filter((o, k) => k % n === i0);
  const salida = ORDEN === 'detalle' ? process.stdout : fs.createWriteStream(path.join(DIR, 'medida_' + PX + '_' + i0 + '.csv'));
  async function una(o) {
    const g = o.g, textura = (P.ps1FilaTextura(o.nombre) || [])[1] === 'imagen';
    const F = textura ? await PUB.fuenteProduccion(o.f)
      : await B._interno.bajarHips(g.ra, g.dec, g.ladoArcmin, Math.min(+PX, P.ps1SalidaParche(g.ladoArcmin)), P.cfg.banda, true);
    const estrellas = est.get(o.id).sort((a, b) => a[2] - b[2]);
    const lejos = e => Math.hypot((((e[0] - g.ra + 540) % 360) - 180) * Math.cos(g.dec * RAD), e[1] - g.dec) * 3600;
    const cerca = estrellas.find(e => lejos(e) > P.cfg.centroGalaxiaAs && lejos(e) <= 12);
    for (const q of EQUIPOS) {
      if (ORDEN === 'detalle') {
        const k = lista => { sinEstrellas = null; tapada = 0; const p = L.montar(F, g, lista, CAT, q.mlim); return factor(p, g, F); };
        const con = k(estrellas), t = tapada;
        salida.write(o.nombre.padEnd(14) + ' ' + q.nombre.padEnd(10) + ' ×' + con.toFixed(3) + '; tapan el ' + (100 * t).toFixed(1) + ' % de la luz del perfil' +
          (cerca && cerca[2] <= q.mlim ? '; sin la fuente de G ' + cerca[2].toFixed(2) + ' a ' + lejos(cerca).toFixed(1) + '″ del centro: ×' + k(estrellas.filter(e => e !== cerca)).toFixed(3) : '') + '\n');
        continue;
      }
      sinEstrellas = null;
      const p = L.montar(F, g, estrellas, CAT, q.mlim);
      if (!sinEstrellas) { salida.write([o.nombre, q.nombre, 0, '', 1, 1, ''].join(',') + '\n'); continue; }
      const antes = anclarAntes(p, g, F), k = factor(p, g, F, antes);
      const s = p.escalaMezcla / P.ps1EscalaMezcla(antes, p.peso, p.perfil || P.ps1PerfilEnParche(p.comps, p.pa, p.ancho, p.alto, p.afin));
      const vis = p.enEscena.filter(e => e[2] <= q.mlim), luz = p.datos.reduce((t, v, j) => v === v && sinEstrellas[j] === sinEstrellas[j] ? t + v - sinEstrellas[j] : t, 0) * F.escalaAs * F.escalaAs;
      // Cuánto más brillante que su G sale la estrella en la foto anclada (mag; < 0, más brillante).
      const dm = -2.5 * Math.log10(luz / vis.reduce((t, e) => t + Math.pow(10, -0.4 * e[2]), 0));
      salida.write([o.nombre, q.nombre, vis.length, vis[0][2].toFixed(2), k.toFixed(4), (k * s).toFixed(4), dm.toFixed(2)].join(',') + '\n');
    }
  }
  const total = cola.length; let malas = 0;
  await Promise.all([0, 1, 2].map(async () => {
    for (let o; (o = cola.shift());) await una(o).catch(e => { malas++; console.log('SIN MEDIR ' + o.nombre + ': ' + e.message); });
  }));
  if (salida !== process.stdout) salida.end();
  console.log('parte ' + PARTE + ': ' + (total - malas) + ' medidas, ' + malas + ' sin medir');
}

function resumen() {
  const pedidas = new Set(JSON.parse(fs.readFileSync(path.join(DIR, 'gaia.json'))).map(e => e[0]));
  const filas = fs.readdirSync(DIR).filter(f => f.startsWith('medida_' + PX + '_')).flatMap(f => fs.readFileSync(path.join(DIR, f), 'utf8').trim().split('\n').map(l => l.split(',')));
  const medidas = new Set(filas.map(f => f[0])), faltan = galaxias.filter(o => pedidas.has(o.id) && !medidas.has(o.nombre)).map(o => o.nombre);
  console.log('sin medir: ' + (faltan.join(', ') || 'ninguna'));
  EQUIPOS.forEach(q => {
    const t = filas.filter(f => f[1] === q.nombre), c = t.filter(f => +f[2] > 0).sort((a, b) => b[4] - a[4]), m = u => c.filter(f => f[4] >= u).length;
    const med = j => { const v = c.map(f => +f[j]).filter(isFinite).sort((a, b) => a - b); return v[v.length >> 1]; };
    console.log('\n' + q.nombre + ' (G <= ' + q.mlim.toFixed(2) + '): cambian ' + c.length + ' de ' + galaxias.length + ' con foto (' + t.length + ' medidas)' +
      '\n  mediana ×' + med(4).toFixed(3) + '; >= ×1,05: ' + m(1.05) + '; >= ×1,10: ' + m(1.1) + '; >= ×1,5: ' + m(1.5) + '; >= ×2: ' + m(2) + '; >= ×5: ' + m(5) + '; bajan: ' + c.filter(f => f[4] < 1).length +
      '\n  la estrella, frente a su G: mediana ' + med(6).toFixed(2) + ' mag');
    const nombres = [PARTE, ...NOMBRES].filter(Boolean);
    (nombres.length ? t.filter(f => nombres.includes(f[0])) : c.slice(0, 15).concat(c.slice(-3))).forEach(f => console.log('  ' + f[0].padEnd(14) + ' ×' + f[4] + '  (en la mezcla ×' + f[5] + ')  estrellas ' + f[2] + ', la más brillante ' + f[3] + ', frente a su G ' + f[6]));
  });
}
Promise.resolve(({ gaia: bajarGaia, medir, detalle: medir, resumen })[ORDEN]()).catch(e => { console.error(e); process.exit(1); });
