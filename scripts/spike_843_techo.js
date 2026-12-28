'use strict';
/* #843 (ADR 0065) · qué vistas de un globular pasan del techo del banco (`techoBanco`), con DR3 y con DR4.

     node scripts/spike_843_techo.js RAIZ_DR3 RAIZ_DR4 'NGC 104' 'NGC 5139'

   Cada raíz lleva su manifiesto.json y la carpeta de sus .bin. Usa el cliente: consultar() y magLimite(). */
const fs = require('fs'), path = require('path');
const [raiz3, raiz4, ...ids] = process.argv.slice(2);
const JS = path.join(__dirname, '..', 'resources', 'js');
const SQM = 21.5, T = 0.85;
// [apertura mm, aumentos, campo aparente °]
const EQUIPOS = [[50, 10, 65], [80, 20, 68], [100, 40, 68], [130, 65, 68], [200, 50, 68], [200, 100, 68], [200, 200, 68],
  [300, 75, 82], [300, 150, 82], [400, 100, 82], [400, 200, 82]];

/* Módulo recién cargado para cada vista: la caché de consultar() devolvería la petición más profunda ya hecha. */
function cargar(raiz) {
  const man = JSON.parse(fs.readFileSync(path.join(raiz, 'manifiesto.json'), 'utf8'));
  global.window = { BITACORA_GLOBULARES: man.globulares.map(g => [g.id, g.id, g.ra, g.dec]) };
  global.fetch = async (url, init) => {
    if (/banco_globular\/manifiesto\.json/.test(url)) return { ok: true, status: 200, json: async () => man };
    if (!/\.bin$/.test(url)) return { ok: !/manifiesto/.test(url), status: 200, json: async () => ({ data: [] }) };
    const buf = fs.readFileSync(path.join(raiz, url.split('banco_globular/')[1]));
    const [a, b] = /bytes=(\d+)-(\d+)/.exec(init.headers.Range).slice(1).map(Number), s = buf.subarray(a, b + 1);
    return { ok: true, status: 206, arrayBuffer: async () => s.buffer.slice(s.byteOffset, s.byteOffset + s.byteLength) };
  };
  for (const f of ['bitacora-ps1.js', 'bitacora-gaia-render.js']) {
    delete require.cache[path.join(JS, f)];
    require(path.join(JS, f));
  }
  return { R: global.window.BitacoraGaiaRender, man };
}

(async () => {
  console.log('# #843 · vistas que pasan del techo del banco, DR3 publicado frente a DR4 (scripts/spike_843_techo.js).');
  console.log('# Por encima del techo se dibujan las 40 000 más brillantes (hasta `corte`) y la luz del resto entra como cielo uniforme.');
  console.log('# cielo = mag/arcsec² con esa luz sumada (sin ella, sqm %s) · mlim = magnitud límite de la vista.', SQM);
  console.log('id\tD_mm\taumentos\tcampo_min\t%s', ['dr3', 'dr4'].map(r => ['filas', 'en_cielo', 'corte', 'cielo', 'mlim'].map(c => c + '_' + r).join('\t')).join('\t'));
  for (const id of ids) for (const [D, x, afov] of EQUIPOS) {
    const campo = afov / x * 60, fila = [];
    for (const raiz of [raiz3, raiz4]) {
      const { R, man } = cargar(raiz), g = man.globulares.find(y => y.id === id);
      const a = await R.consultar(g.ra, g.dec, campo, R.profundidadConsulta(D, T, x, true)), f = a.fondo;
      const velo = f ? -2.5 * Math.log10(f.flujo / (Math.PI * Math.pow(f.rad * 3600, 2))) : null;
      const cielo = f ? -2.5 * Math.log10(Math.pow(10, -0.4 * SQM) + Math.pow(10, -0.4 * velo)) : SQM;
      const mlim = R.magLimite({ apertura: D, aumentos: x, transmision: T, sqm: SQM, pupilaOjo: 7, veloSB: velo });
      if (!a.length) throw new Error(id + ': la vista no ha leído el banco');
      fila.push(a.length, f ? f.n : 0, f ? f.corte.toFixed(2) : '-', cielo.toFixed(2), mlim.toFixed(2));
    }
    console.log([id, D, x, campo.toFixed(0)].concat(fila).join('\t'));
  }
})().catch(e => { console.error(e); process.exit(1); });
