#!/usr/bin/env node
/* #591 · La única medida del prerregistro §0 quinquies del ADR 0039: ¿el fondo local de M13, con las filas de
   Gaia DR4 que dibuja la web (ADR 0066), queda bien definido? Dos arranques, +∞ y −∞, hasta que ninguna
   estrella cambie; T es la luz que cambia de lado entre los dos. La ley está en scripts/fondo_local.js y el
   equipo, el velo y T, en scripts/spike_591_juguete.js. No imprime cuentas de estrellas dibujadas (ADR 0004).

   node scripts/spike_591_m13.js > simulador_ocular/docs/validacion/fondo_local_591.txt     (medio minuto)
   --prueba F: otro banco, sin comprobar cuál es. Para probar el guion con datos que no son de M13. */
'use strict';
var fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
var J = require('./spike_591_juguete.js'), R = J.R, C = global.window.BitacoraCumulos;
var BANCO = path.join(os.homedir(), 'banco_globular_dr4/r1v2_dr4/NGC_6205.bin');
var SHA = 'bb369a48c8a512bd4c00f3515a2d6e4dde57bbb98799d92f0d31793bce6c8255', LISTON = 0.003;

/* Formato BGLO, versión 2 (filasBanco() de bitacora-gaia-render.js, que no se exporta). */
function leerBanco(b) {
  var v = new DataView(b.buffer, b.byteOffset, b.length), n = v.getUint32(32, true), filas = [];
  if (v.getUint32(0, false) !== 0x42474C4F || v.getUint16(4, true) !== 2 || b.length !== 212 + 13 * n) throw new Error('no es un banco BGLO versión 2');
  for (var i = 0, o = 212; i < n; i++, o += 13) {
    var g = v.getUint16(o + 8, true), col = v.getInt16(o + 10, true);
    filas.push([v.getFloat32(o, true), v.getFloat32(o + 4, true), (g & 0x7FFF) / 1000, col === -32768 ? null : col / 1000, (g & 0x8000) !== 0, v.getUint8(o + 12) === 1]);
  }
  return filas;
}
/* Las filas que elige la web, por pintarCumulo: mlim −99 y aCrowd = 2 dejan pasar todo lo que la regla deja (scripts/test_regla_842.js). */
function deLaWeb(filas) {
  filas.release = 'dr4';
  filas.forEach(function (f) { f.release = 'dr4'; });   // como marcarRelease() de la web: magVGaia y el color estimado miran la fila
  C.poblacionCacheada(J.CUM, 0).aCrowd = function () { return 2; };
  return R.pintarCumulo(new Float32Array(16 * 16), J.CUM, { ra0: J.CUM.ra, dec0: J.CUM.dec + 1, arcmin: 20, size: 16,
    apertura: J.D, estrellas: filas, realization: 0, mlim: -99, cielo: J.cielo }).estrellas;
}
function estrellas(filas) {
  var cos0 = Math.cos(J.CUM.dec * Math.PI / 180);
  return deLaWeb(filas).filter(function (f) { return !R.esCampo(f); }).map(function (f) {
    if (f.release !== 'dr4' || f[3] == null || !isFinite(R.magVGaia(f))) throw new Error('fila sin marca de DR4, sin color o sin V: no es la V de la web');
    return [((f[0] - J.CUM.ra + 540) % 360 - 180) * cos0 * 3600, (f[1] - J.CUM.dec) * 3600, R.magVGaia(f)];
  }).filter(function (p) { return Math.hypot(p[0], p[1]) <= J.RMAX; }).map(function (p) { return J.estrella(p[0], p[1], p[2]); });
}
function pc(x) { return (100 * x).toFixed(4) + ' %'; }

module.exports = { BANCO: BANCO, SHA: SHA, LISTON: LISTON, leerBanco: leerBanco, estrellas: estrellas };   // los usa el #590
if (require.main !== module) return;

var ip = process.argv.indexOf('--prueba'), b = fs.readFileSync(ip > 0 ? process.argv[ip + 1] : BANCO);
if (ip < 0 && crypto.createHash('sha256').update(b).digest('hex') !== SHA) throw new Error('el banco no es el del prerregistro');
var filas = leerBanco(b), S = J.preparar(estrellas(filas)), v = J.FL.vecinas(S, J.RADIO), d = J.dos(S, {}, v), dif = new Float64Array(7), dm = 0;
S.forEach(function (s, n) {
  if (d[1].vista[n] && !d[0].vista[n]) throw new Error('signo imposible: −∞ ve una estrella que +∞ no ve; es un error del código');
  if (d[0].vista[n] !== d[1].vista[n]) { dif[J.anillo(s)] += s.F; if (J.anillo(s) >= 3) dm = Math.max(dm, d[0].mRes[n] - d[1].mRes[n]); }
});
var t = J.T(S, {}, v), control = J.T(S, { pasadas: 2 }, v), propia = J.T(S, { conPropia: true }, v);
var quieto = isFinite(d[0].pasadas) && isFinite(d[1].pasadas);
console.log('# Fondo local de M13 con Gaia DR4 (#591, ADR 0039 §0 quinquies)' + (ip > 0 ? ' — PRUEBA, no es la medida' : ''));
console.log('Banco: ' + filas.length + ' filas, ' + filas.filter(function (f) { return f[4]; }).length + ' de campo; ' + J.D + ' mm, 173×, SQM 21; apertura de diámetro ' + (2 * J.RADIO).toFixed(2) + '″');
console.log('Pasadas hasta quedarse quieto (tope ' + J.TOPE + '): desde +∞ ' + d[0].pasadas + '; desde −∞ ' + d[1].pasadas);
console.log('T, luz que cambia de lado en 0,5-8 r_h: ' + pc(t) + ' (listón ' + pc(LISTON) + ')');
console.log('  por anillo, sobre la misma luz: ' + [3, 4, 5, 6].map(function (a) { return '≤' + J.ANILLOS[a] + ' ' + pc(dif[a] / S.luz); }).join(' · '));
console.log('  |Δm_res| máximo donde difieren: ' + dm.toFixed(3) + ' mag');
console.log('Control en el mismo campo, parar en 2 pasadas: T = ' + pc(control) + ' (tiene que pasar del listón)');
console.log('Informativo, cada estrella cuenta su propia luz: T = ' + pc(propia));
console.log('\n══ Fondo local: ' + (!(control > LISTON) ? 'NO SE PUEDE DECIDIR — el control no pasa del listón' : quieto && t <= LISTON ? 'PASA' :
  'NO PASA — ' + (quieto ? 'T > listón' : 'no se queda quieto')));
