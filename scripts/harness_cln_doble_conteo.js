// ADR 0054 (#781): ¿la mag_v de un Cl+N es luz de las estrellas que Gaia ya pinta?
// En el círculo A de radio 1,27·R (R = r_e / 0,30): f_bruta = L_in·(1+cola_ext)/L_ancla decide;
// f_neta = (L_in − L_campo)/L_ancla para el control. Reglas fijadas en el ADR antes de medir.
// Uso: NODE_USE_ENV_PROXY=1 node scripts/harness_cln_doble_conteo.js [--sin-red]
// Las consultas TAP se guardan en .tmp/0054-cln-doble-conteo/; con --sin-red se leen de ahí.
'use strict';
const fs = require('fs');
const path = require('path');

global.window = global;
require('../simulador_ocular/resources/js/nebulosas-datos.js');
const FILAS = global.BITACORA_NEBULOSAS;

// Caché local (5,6 MB, no versionada); la salida va en docs/adr/0054-cln-doble-conteo/resultado.txt.
const DIR = path.join(__dirname, '../.tmp/0054-cln-doble-conteo');
const SIN_RED = process.argv.includes('--sin-red');
const TAP = 'https://dc.g-vo.org/tap/sync';
const RE_SOBRE_SEMIEJE = 0.30;   // scripts/gen_nebulosas.py
const G_MAX = 19;          // luz
const G_GIRO = 21;         // histograma de completitud
const R_A_SOBRE_R = 1.27;  // esquinas del cuadrado de anclaje
const DGIRO_MAX = 0.5;
const N_GIRO_MIN = 100;
const MARGEN_COLOR = Math.pow(10, 0.4 * 0.3);  // g − V ≈ −0,3 de las OB: el parche es banda g
const UMBRAL_F = 0.5;
const S_CAMPO_MAX = 0.25;

// Conjunto juzgado y control: fijados en el ADR 0054 antes de medir.
const JUZGADAS = ['IC1848', 'NGC1333', 'NGC1624', 'NGC1931', 'NGC1980', 'NGC1981', 'NGC2071',
  'NGC2175', 'NGC2239', 'NGC2264', 'NGC6530', 'NGC6823', 'NGC6997', 'NGC7129', 'IC5146'];
// V cruda del OpenNGC de las 8 recortadas de control (NGC 1980 fuera: ι Ori satura Gaia).
// NGC 2071 no trae V: B 8,0 − 0,30 (B−V típico de gen_nebulosas.py).
const CRUDA = { NGC1981: 4.2, NGC2071: 7.7, NGC2175: 6.8, NGC2239: 4.8, NGC2264: 3.9,
  NGC6530: 4.6, NGC6823: 7.1, IC5146: 7.2 };
const COLA_MAX = 0.05;  // cola_ext
const C_MIN = 6;

// Copia de gMenosV de resources/js/bitacora-gaia-render.js (Riello et al. 2021).
function gMenosV(x) {
  if (typeof x !== 'number' || !(x > -0.5 && x < 5)) return null;
  return -0.02704 + 0.01424 * x - 0.2156 * x * x + 0.01426 * x * x * x;
}

function luz(estrellas, gMin = -99, gMax = G_MAX) {
  let L = 0;
  for (const [g, bp, rp] of estrellas) {
    if (g < gMin || g >= gMax) continue;
    const c = gMenosV(bp != null && rp != null ? bp - rp : null);
    L += Math.pow(10, -0.4 * (c == null ? g : g - c));
  }
  return L;
}

async function consulta(clave, ra, dec, rGrados) {
  const fich = path.join(DIR, clave + '.json');
  if (SIN_RED || fs.existsSync(fich)) return JSON.parse(fs.readFileSync(fich, 'utf8'));
  const q = `SELECT phot_g_mean_mag, phot_bp_mean_mag, phot_rp_mean_mag FROM gaia.dr3lite ` +
    `WHERE DISTANCE(POINT(ra,dec),POINT(${ra},${dec})) < ${rGrados} AND phot_g_mean_mag < ${G_GIRO}`;
  const cuerpo = new URLSearchParams({ REQUEST: 'doQuery', LANG: 'ADQL', FORMAT: 'csv', MAXREC: '200000', QUERY: q });
  let r, txt;
  for (let intento = 1; ; intento++) {  // GAVO da a veces «stale lock on jobs table»: transitorio
    try {
      r = await fetch(TAP, { method: 'POST', body: cuerpo });
      txt = await r.text();
    } catch (e) {  // timeout de red: también transitorio
      if (intento === 4) throw e;
      await new Promise(ok => setTimeout(ok, 5000 * intento));
      continue;
    }
    if ((r.ok && !/QUERY_STATUS" value="ERROR/.test(txt)) || intento === 4) break;
    await new Promise(ok => setTimeout(ok, 5000 * intento));
  }
  if (!r.ok || /QUERY_STATUS" value="ERROR/.test(txt)) throw new Error(clave + ': ' + txt.replace(/<[^>]*>/g, " ").slice(0, 1500));
  const num = s => (s === '' ? null : Number(s));
  const filas = txt.trim().split(/\r?\n/).slice(1).map(l => l.split(',').map(num));
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(fich, JSON.stringify(filas));
  return filas;
}

function desplaza(ra, dec, dNorte, dEste) {
  return [ra + dEste / Math.cos(dec * Math.PI / 180), dec + dNorte];
}

// Centro del bin de 0,5 mag de G (12 ≤ G < 21) con más fuentes.
function giro(estrellas) {
  const n = new Array(18).fill(0);
  for (const [g] of estrellas) if (g >= 12 && g < G_GIRO) n[Math.floor((g - 12) / 0.5)]++;
  const m = n.map((_, i) => (n[i - 1] || 0) + n[i] + (n[i + 1] || 0));  // suma móvil de 3
  return 12.25 + 0.5 * m.lastIndexOf(Math.max(...m));  // empate: el más débil
}

async function medir(fila) {
  const [nombre, , ra, dec, re] = fila;
  const R = re / RE_SOBRE_SEMIEJE / 3600;
  const RA = R_A_SOBRE_R * R;
  const dentro = await consulta(nombre + '_A', ra, dec, RA);
  const L_in = luz(dentro);
  const l18 = luz(dentro, 18, 19);
  const cuenta = (a, b) => dentro.filter(([g]) => g >= a && g < b).length;
  const r = Math.pow(10, -0.4) * cuenta(18, 19) / cuenta(17, 18);
  const nGiro = cuenta(12, G_GIRO);
  const cola_ext = r < 1 ? (l18 / L_in) * r / (1 - r) : Infinity;
  const campos = [], todasCampo = [];
  for (let k = 0; k < 8; k++) {
    const ang = k * Math.PI / 4;  // 0 = N, sentido N→E
    const [r2, d2] = desplaza(ra, dec, 3 * RA * Math.cos(ang), 3 * RA * Math.sin(ang));
    const c = await consulta(nombre + '_c' + k, r2, d2, RA);
    campos.push(luz(c));
    todasCampo.push(...c);
  }
  const L_campo = campos.reduce((a, b) => a + b, 0) / campos.length;
  const s_campo = Math.sqrt(campos.reduce((a, b) => a + (b - L_campo) ** 2, 0) / (campos.length - 1));
  const dgiro = giro(todasCampo) - giro(dentro);
  return { nombre, R: re / RE_SOBRE_SEMIEJE, mag: fila[7], L_in, L_campo, s_campo, r, cola_ext, dgiro, nGiro };
}

async function main() {
  const filas = JUZGADAS.map(n => FILAS.find(f => f[0] === n && f[12] === 'Cl+N'));
  filas.forEach((f, i) => { if (!f) throw new Error('falta la fila ' + JUZGADAS[i]); });
  const res = [];
  for (const f of filas) res.push(await medir(f));

  let cPasa = 0;
  console.log('Control C (f_neta con la V cruda del OpenNGC):');
  for (const [n, v] of Object.entries(CRUDA)) {
    const m = res.find(x => x.nombre === n);
    if (m.mag <= v + 0.05) throw new Error(n + ' no está recortada: el control del ADR no aplica');
    const fc = (m.L_in - m.L_campo) / Math.pow(10, -0.4 * v);
    if (fc >= UMBRAL_F) cPasa++;
    console.log(' ', n.padEnd(8), 'V cruda', v.toFixed(2), ' f_neta_cruda', fc.toFixed(3));
  }
  const C = cPasa >= C_MIN;
  console.log(`C: ${cPasa}/8 con f_neta_cruda ≥ 0,5 -> ${C ? 'pasa' : 'FALLA'}\n`);

  console.log('fila       R″  mag_v  f_juez  f_neta   σ_f     r  cola_ext Δgiro  N_giro medible veredicto');
  const entran = [];
  for (const m of res) {
    const L_ancla = Math.pow(10, -0.4 * m.mag);
    m.fb = MARGEN_COLOR * m.L_in * (1 + m.cola_ext) / L_ancla;  // f_juez
    m.fn = (m.L_in - m.L_campo) / L_ancla;
    m.sf = m.s_campo * Math.sqrt(1 + 1 / 8) / L_ancla;
    m.medible = m.sf <= S_CAMPO_MAX && m.r < 1 && m.cola_ext <= COLA_MAX && m.dgiro < DGIRO_MAX && m.nGiro >= N_GIRO_MIN;
    m.entra = m.medible && m.fb < UMBRAL_F;
    if (m.entra) entran.push(m.nombre);
    const x = (v, d = 3, w = 7) => (isFinite(v) ? v.toFixed(d) : 'inf').padStart(w);
    console.log(m.nombre.padEnd(9), m.R.toFixed(0).padStart(4), x(m.mag, 2, 6), x(m.fb, 3, 8), x(m.fn), x(m.sf, 3, 6),
      x(m.r, 2, 5), x(m.cola_ext, 3, 9), x(m.dgiro, 2, 5) + String(m.nGiro).padStart(6), String(m.medible).padStart(7), m.entra ? ' entra' : ' fuera');
  }
  const ok1931 = entran.includes('NGC1931');
  const ref = ok1931 && entran.length >= 2;
  console.log(`\nReferencia: NGC 1931 ${ok1931 ? 'entra' : 'FUERA'}; entran ${entran.length} -> ${ref ? 'pasa' : 'FALLA'}`);
  console.log(C && ref ? `Decisión: abrir Cl+N; entran ${entran.join(', ')}` : 'Decisión: la clase sigue cerrada (AC5)');
}

main().catch(e => { console.error(e); process.exit(1); });
