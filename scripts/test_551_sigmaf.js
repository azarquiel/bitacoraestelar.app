#!/usr/bin/env node
'use strict';
/* #551, listón L551-1 del ADR 0043, con la medida de ΣF₀ de #674. Marco
   LINEAL: el aumento reparte, no crea luz. ΣF(M)/ΣF(M₀) ∈ [0,90; 1,10] en la
   rejilla (D 70 y 200 mm, g 6 y 10, d ≤ 1 mm hasta 1000×, razón ≤ 1,1).
   La regla vive en regla_551_sigmaf.js.

   1. Con el umbral de 3 px: lista todas las celdas y juzga las de Rtot ≥ 3 px.
   2. Barrido de 2,5 a 4 px (paso 0,01), en vivo: la rama sigue verde.
   3. Caso malo: la ley de main (rejilla_551_main.txt) sale roja en todo el barrido.

   node scripts/test_551_sigmaf.js */

var H = require('./harness_auditoria_estrellas.js');
var S = require('./spike_551_medidas.js');
var L = require('./regla_551_sigmaf.js');

var fallos = 0;
function ok(c, m) { if (c) console.log('  ok   ' + m); else { fallos++; console.error('  FALLA ' + m); } }
function t(x, n) { return x.toFixed(n == null ? 3 : n); }

var umbrales = L.umbralesBarrido();
var MAIN = L.leerVolcado(require('path').join(__dirname, '../simulador_ocular/docs/validacion/rejilla_551_main.txt'));

S.EQUIPOS.forEach(function (e) { S.GS.forEach(function (g) {
  var k = e.D + ' mm, g ' + g;
  var filas = S.aumentos(e.D).map(function (M) {
    var m = H.medir({ D: e.D, f: e.f, fe: e.f / M, g: g, pantalla: false });
    return { M: M, Rtot: m.plan.Rtot, sumaF: m.lineal.sumaF };
  });

  var j = L.juzgar(filas, L.UMBRAL_PX);
  console.log('\n' + k + ' (ΣF₀ = mediana = ' + (j.ref == null ? '—' : t(j.ref, 1)) + '):');
  filas.forEach(function (f, i) {
    var linea = '  ' + Math.round(f.M) + '×  Rtot ' + t(f.Rtot, 2) + ' px  ΣF ' + t(f.sumaF, 1) + '  ';
    console.log(linea + (j.q[i] == null ? 'no se juzga (Rtot < ' + L.UMBRAL_PX + ' px)' : 'ΣF/ΣF₀ ' + t(j.q[i])));
  });
  ok(j.verde, 'L551-1 ' + k + ': ' + j.n + ' celdas, ΣF/ΣF₀ entre ' + t(j.lo) + ' y ' + t(j.hi));

  var rojosRama = umbrales.filter(function (u) { return !L.juzgar(filas, u).verde; });
  ok(rojosRama.length === 0, 'barrido 2,5–4 px, rama: verde en los ' + umbrales.length + ' umbrales' +
    (rojosRama.length ? ' (rojo en ' + rojosRama.join(', ') + ')' : ''));

  var verdesMain = umbrales.filter(function (u) { return L.juzgar(MAIN[k], u).verde; });
  ok(MAIN[k] && verdesMain.length === 0, 'caso malo, main: rojo en los ' + umbrales.length + ' umbrales' +
    (verdesMain.length ? ' (verde en ' + verdesMain.join(', ') + ')' : ''));
}); });

/* La regla, en casos de juguete. */
var una = [{ M: 100, Rtot: 2, sumaF: 50 }, { M: 200, Rtot: 3.5, sumaF: 80 }];
ok(!L.juzgar(una, 3).verde, 'una sola celda juzgada no basta (cociente 1 por construcción)');
var desordenadas = [{ M: 300, Rtot: 3.2, sumaF: 104 }, { M: 100, Rtot: 2, sumaF: 999 }, { M: 200, Rtot: 3.1, sumaF: 95 }, { M: 400, Rtot: 3.3, sumaF: 100 }];
var jd = L.juzgar(desordenadas, 3);
ok(jd.ref === 100 && jd.q[1] === null && jd.verde, 'ΣF₀ es la mediana de las juzgadas (impar) y Rtot < umbral no se juzga, sin depender del orden');
var pares = [{ M: 1, Rtot: 4, sumaF: 90 }, { M: 2, Rtot: 4, sumaF: 100 }, { M: 3, Rtot: 4, sumaF: 110 }, { M: 4, Rtot: 4, sumaF: 120 }];
ok(L.juzgar(pares, 3).ref === 105, 'con n par, ΣF₀ es la media de las dos centrales');
var dos = [{ M: 1, Rtot: 4, sumaF: 87 }, { M: 2, Rtot: 4, sumaF: 74 }];
ok(!L.juzgar(dos, 3).verde, 'caso malo: 2 celdas dentro de banda (×1,18) salen rojas por el mínimo de 3');

console.log(fallos ? '\n✗ ' + fallos + ' fallo(s).' : '\n✓ Todo correcto.');
process.exit(fallos ? 1 : 0);
