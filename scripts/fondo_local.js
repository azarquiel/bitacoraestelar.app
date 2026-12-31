/* Fondo local por estrella (#591, ADR 0039 pregunta 5): cada estrella se juzga contra el cielo más la
   luz NO vista que tiene alrededor, sin contar la suya. Qué luz no se ve depende de ese mismo juicio:
   es un punto fijo. Lo comparten el juguete (scripts/spike_591_juguete.js) y la medida (scripts/spike_591_m13.js); la ley del límite
   la pone quien llama, leída de producción (ADR 0008). */
'use strict';

/* Vecinas a ≤ radio de cada estrella, sin ella misma. Con `solo`, únicamente las de las estrellas que lo cumplen. */
function vecinas(estrellas, radio, solo) {
  var celdas = new Map(), r2 = radio * radio;
  function k(i, j) { return i + ',' + j; }
  estrellas.forEach(function (s, n) {
    var c = k(Math.floor(s.x / radio), Math.floor(s.y / radio));
    if (!celdas.has(c)) celdas.set(c, []);
    celdas.get(c).push(n);
  });
  return estrellas.map(function (s, n) {
    if (solo && !solo(s)) return [];
    var i = Math.floor(s.x / radio), j = Math.floor(s.y / radio), v = [];
    for (var a = i - 1; a <= i + 1; a++) for (var b = j - 1; b <= j + 1; b++)
      (celdas.get(k(a, b)) || []).forEach(function (q) {
        var dx = estrellas[q].x - s.x, dy = estrellas[q].y - s.y;
        if (q !== n && dx * dx + dy * dy <= r2) v.push(q);
      });
    return v;
  });
}

/* estrellas: [{x, y, m, F, velo}] en ″; velo = brillo liso bajo la estrella (flujo/″²).
   o.radio: radio de la apertura, ″.   o.mRes(I): magnitud límite con I flujo/″² sobre el cielo.
   o.arranque: +Infinity (todo visto) o -Infinity (nada visto).   o.vecinas: las de vecinas(), para no repetirlas.
   o.pasadas: tope.   o.conPropia: caso malo, la estrella cuenta en su propio fondo.
   Devuelve vista[], mRes[], pasadas hasta quedarse quieta (Infinity si no llegó) y cambian (en la última). */
function fondoLocal(estrellas, o) {
  var v = o.vecinas || vecinas(estrellas, o.radio), area = Math.PI * o.radio * o.radio;
  var vista = new Uint8Array(estrellas.length).fill(o.arranque > 0 ? 1 : 0);
  var mRes = new Float64Array(estrellas.length).fill(o.arranque), cambian = -1;
  for (var p = 1; p <= o.pasadas; p++) {
    var nueva = new Uint8Array(estrellas.length);
    cambian = 0;
    for (var n = 0; n < estrellas.length; n++) {
      var luz = o.conPropia && !vista[n] ? estrellas[n].F : 0;
      for (var q = 0; q < v[n].length; q++) if (!vista[v[n][q]]) luz += estrellas[v[n][q]].F;
      mRes[n] = o.mRes(estrellas[n].velo + luz / area);
      nueva[n] = estrellas[n].m <= mRes[n] ? 1 : 0;
      if (nueva[n] !== vista[n]) cambian++;
    }
    vista = nueva;
    if (!cambian) return { vista: vista, mRes: mRes, pasadas: p - 1, cambian: 0 };
  }
  return { vista: vista, mRes: mRes, pasadas: Infinity, cambian: cambian };
}

/* Las más débiles que mMax (el límite sobre cielo limpio) no se ven con ningún fondo: se apartan y su luz
   pasa al velo de las demás. Mismo resultado que iterarlas, con la lista corta. Devuelve copias. */
function apartar(estrellas, mMax, radio) {
  var quedan = estrellas.filter(function (s) { return s.m <= mMax; }), area = Math.PI * radio * radio;
  var v = vecinas(estrellas, radio, function (s) { return s.m <= mMax; }), k = 0;
  estrellas.forEach(function (s, n) {
    if (s.m > mMax) return;
    var luz = 0;
    v[n].forEach(function (q) { if (estrellas[q].m > mMax) luz += estrellas[q].F; });
    quedan[k++] = Object.assign({}, s, { velo: s.velo + luz / area });
  });
  return quedan;
}

module.exports = { vecinas: vecinas, fondoLocal: fondoLocal, apartar: apartar };
