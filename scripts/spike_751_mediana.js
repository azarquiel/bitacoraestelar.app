/* #751, ADR 0043: L551-1 con ΣF₀ = mediana de las celdas juzgadas (al menos 3), barrido 2,5–4 px.
   node scripts/spike_751_mediana.js <volcado>...  (continuo_551_rama.txt, continuo_751.txt, rejilla_551_main.txt) */
var L = require(__dirname + '/regla_551_sigmaf.js');
function med(s) { s = s.slice().sort(function (a, b) { return a - b; }); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; }
process.argv.slice(2).forEach(function (fich) {
  var V = L.leerVolcado(fich); console.log('== ' + fich.split('/').pop());
  Object.keys(V).forEach(function (k) {
    var verdes = 0, lo = 9, hi = 0, nmin = 99, n01 = 0, n2pasa = 0, n2rojo = 0;
    L.umbralesBarrido().forEach(function (u) {
      var j = V[k].filter(function (f) { return f.Rtot >= u; });
      nmin = Math.min(nmin, j.length);
      if (j.length < 2) { n01++; return; }
      var r = med(j.map(function (f) { return f.sumaF; }));
      var q = j.map(function (f) { return f.sumaF / r; });
      var a = Math.min.apply(null, q), b = Math.max.apply(null, q);
      // con 2 celdas solo decide el mínimo de 3: cuenta las que la banda dejaría pasar
      if (j.length === 2) { if (a >= 0.9 && b <= 1.1) n2pasa++; else n2rojo++; return; }
      lo = Math.min(lo, a); hi = Math.max(hi, b);
      if (a >= 0.9 && b <= 1.1) verdes++;
    });
    console.log(k + ': verdes ' + verdes + '/151; con 0–1 celdas ' + n01 + ', con 2 rojos por banda ' + n2rojo + ', con 2 rojos solo por el mínimo de 3 ' + n2pasa + ', n mín ' + nmin + ', q ' + lo.toFixed(3) + '–' + hi.toFixed(3));
  });
});
