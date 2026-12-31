#!/usr/bin/env node
/* #896: de las galaxias que ya tenían tamaño y crecen, cuáles meten dentro de la isofota de 25 una
   estrella de Gaia DR4 que antes quedaba fuera, con G <= 15,4 (el límite de 300 mm y 120x). Esa estrella
   se queda en la foto y el anclaje le resta su luz a la galaxia. Solo Dec > -30, lo que cubre PS1.
   Con nombres, mide solo esas (para repetir las que la ESA no contestó). Necesita red.

   NODE_USE_ENV_PROXY=1 node scripts/spike_896_estrellas.js <bitacora-ps1.js viejo> [nombre...]
   Salida en simulador_ocular/docs/validacion/tamano_centro_896.txt */
'use strict';
const path = require('path'), RAIZ = path.join(__dirname, '..'), SOLO = process.argv.slice(3);

function medir(ps1) {
  global.window = {};
  ['resources/js/bitacora-gaia-render.js', ps1, 'simulador_ocular/resources/js/galaxias-datos.js'].forEach(f => {
    const m = path.resolve(f === ps1 ? '.' : RAIZ, f); delete require.cache[require.resolve(m)]; require(m);
  });
  const P = window.BitacoraPS1;
  return window.BITACORA_GALAXIAS.map(g => {
    const gal = { reArcsec: g[4], ba: g[5], pa: g[6], magV: g[7], n: g[8], bt: g[9], clase: '' };
    return { nombre: g[0] || g[1], ra: g[2], dec: g[3], ba: g[5] > 0 && g[5] <= 1 ? g[5] : 1, pa: (g[6] || 0) * Math.PI / 180,
      magV: g[7], r25: P.ps1MedidasHalo(gal, P.ps1ComponentesSersic(gal)).aArcmin * 30 };   // ″
  });
}
function dentro(g, r, ra, dec) {
  const e = ((ra - g.ra + 540) % 360 - 180) * Math.cos(g.dec * Math.PI / 180) * 3600, n = (dec - g.dec) * 3600;
  return Math.hypot(n * Math.cos(g.pa) + e * Math.sin(g.pa), (e * Math.cos(g.pa) - n * Math.sin(g.pa)) / g.ba) <= r;
}
async function estrellas(g) {
  const QUERY = 'SELECT ra, dec, phot_g_mean_mag FROM gaiadr4.gaia_source WHERE phot_g_mean_mag <= 15.4 AND ' +
    `1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',${g.ra},${g.dec},${g.r25 / 3600}))`;
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch('https://gea.esac.esa.int/tap-server/tap/sync', { method: 'POST', signal: AbortSignal.timeout(30000),
        body: new URLSearchParams({ REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'json', QUERY }) });
      if (r.ok) return (await r.json()).data;
    } catch (e) { /* se repite */ }
    await new Promise(s => setTimeout(s, 2000));
  }
  return null;
}
(async () => {
  const antes = medir(process.argv[2]), ahora = medir('resources/js/bitacora-ps1.js');
  const crecen = ahora.map((g, i) => ({ ...g, r25antes: antes[i].r25 }))
    .filter(g => g.r25antes > 0 && g.r25 > g.r25antes && g.dec > -30 && (!SOLO.length || SOLO.includes(g.nombre)));
  const mudas = [], out = []; let i = 0;
  await Promise.all(Array.from({ length: 5 }, async () => {
    while (i < crecen.length) {
      const g = crecen[i++], d = await estrellas(g);
      if (!d) { mudas.push(g.nombre); continue; }
      const nuevas = d.filter(s => dentro(g, g.r25, s[0], s[1]) && !dentro(g, g.r25antes, s[0], s[1])).map(s => s[2]).sort((a, b) => a - b);
      if (nuevas.length) out.push({ ...g, nuevas, luz: nuevas.reduce((t, m) => t + Math.pow(10, -0.4 * (m - g.magV)), 0) });
    }
  }));
  console.log(`crecen: ${crecen.length} · meten una estrella nueva: ${out.length} · sin respuesta: ${mudas.length}`, mudas.map(n => JSON.stringify(n)).join(' '));
  out.sort((a, b) => b.luz - a.luz).forEach(g => console.log(`  ${g.nombre}, V ${g.magV}: r25 ${g.r25antes.toFixed(0)} -> ${g.r25.toFixed(0)}″, G ${g.nuevas.map(m => m.toFixed(1)).join(', ')}, ${g.luz.toFixed(2)} veces la luz de la galaxia`));
})();
