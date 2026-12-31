/* Spike #596 AC2 (ADR 0062): la cola del halo con el LIMEPY de de Boer et al. 2019.
   Uso:
     node scripts/spike_596_limepy.js            comprobación del solucionador + k aproximado por cúmulo
     node -r ./scripts/spike_596_limepy.js <script>   con LIMEPY_596=1: reescribe la curva de Trager de
       cada globular de la regla al cargar globulares-datos.js (arnés y E3.2b sin tocar producción).
   Datos: simulador_ocular/docs/validacion/deboer2019_b1.tsv (VizieR J/MNRAS/485/4906, espejo CfA).
   Densidad isótropa de limepy (Gieles y Zocchi 2015): ρ̂(W) = e^W·P(g+3/2, W); Poisson como
   modeloDinamico de scripts/spike_537_perfil_globulares.js, en unidades del radio r0. */
'use strict';
var fs = require('fs'), path = require('path'), Module = require('module');

function lnGamma(x) { // Lanczos (Numerical Recipes gammln)
  var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  var y = x, t = x + 5.5, s = 1.000000000190015;
  t -= (x + 0.5) * Math.log(t);
  for (var j = 0; j < 6; j++) s += c[j] / ++y;
  return -t + Math.log(2.5066282746310005 * s / x);
}
function eWP(a, W) { // e^W·P(a, W), P = gamma incompleta regularizada (NR gser/gcf)
  if (W <= 0) return 0;
  if (W < a + 1) {
    var ap = a, del = 1 / a, sum = del;
    for (var n = 0; n < 500; n++) { ap++; del *= W / ap; sum += del; if (del < sum * 1e-15) break; }
    return sum * Math.exp(a * Math.log(W) - lnGamma(a)); // e^W·e^-W·W^a/Γ(a)·Σ
  }
  var b = W + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (var i = 1; i < 500; i++) {
    var an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; var dl = d * c; h *= dl;
    if (Math.abs(dl - 1) < 1e-15) break;
  }
  return Math.exp(W) - Math.exp(a * Math.log(W) - lnGamma(a)) * h; // e^W·(1 − Q)
}

/* Modelo LIMEPY: devuelve rt (en r0), rh3D/rt y Σ proyectada relativa en función de R/rt. */
function limepy(W0, g) {
  var a = g + 1.5, rho = function (W) { return eWP(a, W); }, rho0 = rho(W0);
  var h = 1e-3, r = 1e-6, W = W0, dW = 0, rs = [0], Ws = [W0];
  function d2(rr, w, dw) { return -9 * rho(w) / rho0 - 2 * dw / rr; }
  while (W > 0 && r < 1e7) {
    var k1w = dW, k1d = d2(r, W, dW);
    var k2w = dW + h / 2 * k1d, k2d = d2(r + h / 2, W + h / 2 * k1w, dW + h / 2 * k1d);
    var k3w = dW + h / 2 * k2d, k3d = d2(r + h / 2, W + h / 2 * k2w, dW + h / 2 * k2d);
    var k4w = dW + h * k3d, k4d = d2(r + h, W + h * k3w, dW + h * k3d);
    var Wn = W + h / 6 * (k1w + 2 * k2w + 2 * k3w + k4w), dWn = dW + h / 6 * (k1d + 2 * k2d + 2 * k3d + k4d);
    if (Wn <= 0) { r += h * W / (W - Wn); rs.push(r); Ws.push(0); break; }
    r += h; W = Wn; dW = dWn; rs.push(r); Ws.push(W);
    if (r > 1) h = 0.01 * r;
  }
  var rt = r;
  function rhoR(rr) {
    if (rr >= rt) return 0;
    var lo = 0, hi = rs.length - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (rs[m] <= rr) lo = m; else hi = m; }
    var u = (rr - rs[lo]) / (rs[hi] - rs[lo]);
    return rho(Ws[lo] + u * (Ws[hi] - Ws[lo])) / rho0;
  }
  // Radio de media masa 3D, ∫ρ r² dr en la malla.
  var M = [0];
  for (var i = 1; i < rs.length; i++) M.push(M[i - 1] + (rhoR(rs[i - 1]) * rs[i - 1] * rs[i - 1] + rhoR(rs[i]) * rs[i] * rs[i]) / 2 * (rs[i] - rs[i - 1]));
  var Mt = M[M.length - 1], rh = rt;
  for (var j = 1; j < M.length; j++) if (M[j] >= Mt / 2) { rh = rs[j - 1] + (Mt / 2 - M[j - 1]) / (M[j] - M[j - 1]) * (rs[j] - rs[j - 1]); break; }
  // Σ(R) = 2∫ρ dz, tabulada en log R.
  var NR = 600, Rt = [], St = [];
  for (var q = 0; q <= NR; q++) {
    var R_ = q === 0 ? 0 : rt * Math.pow(10, -5 + 5 * q / NR);
    var zmax = Math.sqrt(Math.max(0, rt * rt - R_ * R_)), nz = 600, hz = zmax / nz, s = 0;
    for (var k = 0; k < nz; k++) { var z0 = k * hz; s += (rhoR(Math.hypot(R_, z0)) + 4 * rhoR(Math.hypot(R_, z0 + hz / 2)) + rhoR(Math.hypot(R_, z0 + hz))) * hz / 6; }
    Rt.push(R_ / rt); St.push(2 * s);
  }
  function sigma(x) { // x = R/rt
    if (x >= 1) return 0;
    var lo = 0, hi = Rt.length - 1;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (Rt[m] <= x) lo = m; else hi = m; }
    var u = (x - Rt[lo]) / (Rt[hi] - Rt[lo]);
    return St[lo] + u * (St[hi] - St[lo]);
  }
  return { rt: rt, rhSobreRt: rh / rt, sigma: sigma };
}

function leerB1() {
  var f = path.join(__dirname, '../simulador_ocular/docs/validacion/deboer2019_b1.tsv');
  var filas = fs.readFileSync(f, 'utf8').split('\n').filter(function (l) { return /^[a-z]/i.test(l) && !/^Name/.test(l); });
  return filas.map(function (l) {
    var c = l.split('\t').map(function (s) { return s.trim(); });
    return { nombre: c[0], W0: +c[5], g: +c[6], rh: +c[7], rt: +c[8], rtie: +c[9] };
  });
}
function idHarris(n) { // ngc6205 → NGC 6205; pal5 → Pal 5; resto tal cual
  var m = /^(ngc|ic|pal|terzan|eso|arp|e)\s*(.*)$/i.exec(n);
  if (!m) return n;
  var pre = { ngc: 'NGC', ic: 'IC', pal: 'Pal', terzan: 'Terzan', eso: 'ESO', arp: 'Arp', e: 'E' }[m[1].toLowerCase()];
  return pre + ' ' + m[2];
}

/* Curva nueva de la regla (ADR 0062) sobre la fila e de BITACORA_GLOBULARES, o null si no aplica. */
var cache = {};
function curvaNueva(e, b) {
  var t = e[13]; if (!t) return null;
  var rtAs = e[4] * 60 * Math.pow(10, e[6]), rUlt = Math.pow(10, t[1]), rsAs = b.rtie * 60;
  if (!(rsAs <= rUlt)) return { motivo: 'rtie > rUlt' };
  var mod = cache[b.nombre] || (cache[b.nombre] = limepy(b.W0, b.g));
  var rtLimeAs = b.rt * 206265 / (1000 * e[9]);
  var l0 = t[0], l1 = t[1], mu = t[2], n = mu.length - 1, paso = (l1 - l0) / n;
  function muViejo(x) { var u = (x - l0) / paso, j = Math.min(n - 1, Math.max(0, Math.floor(u))); return mu[j] + (u - j) * (mu[j + 1] - mu[j]); }
  var xs = Math.log10(rsAs), muS = muViejo(xs), Ls = mod.sigma(rsAs / rtLimeAs);
  var L1 = Math.max(l1, Math.log10(rtAs)), N = Math.ceil((L1 - l0) / paso), p2 = (L1 - l0) / N, mu2 = [];
  for (var i = 0; i <= N; i++) {
    var x = l0 + i * p2;
    if (x <= xs) { mu2.push(muViejo(x)); continue; }
    var L = mod.sigma(Math.pow(10, x) / rtLimeAs);
    mu2.push(L > 0 ? +(muS - 2.5 * Math.log10(L / Ls)).toFixed(4) : 40);
  }
  return { t: [l0, L1, mu2], rsAs: rsAs, rtAs: rtAs, rtLimeAs: rtLimeAs };
}
function aplicar(win) {
  var b1 = {}; leerB1().forEach(function (b) { b1[idHarris(b.nombre)] = b; });
  var n = 0;
  win.BITACORA_GLOBULARES.forEach(function (e) {
    var b = b1[e[0]]; if (!b) return;
    var c = curvaNueva(e, b); if (c && c.t) { e[13] = c.t; n++; }
  });
  if (process.env.LIMEPY_596_VERBOSO) console.error('[limepy 596] curvas reescritas: ' + n);
}
module.exports = { limepy: limepy, leerB1: leerB1, idHarris: idHarris, curvaNueva: curvaNueva, aplicar: aplicar };

if (require.main !== module && process.env.LIMEPY_596) {
  var compilar = Module.prototype._compile;
  Module.prototype._compile = function (src, fichero) {
    if (/[\\/]globulares-datos\.js$/.test(fichero)) src += '\n;require(' + JSON.stringify(__filename) + ').aplicar(window);';
    return compilar.call(this, src, fichero);
  };
}

if (require.main === module) {
  var b1 = leerB1(), errs = [];
  console.log('Comprobación del solucionador (ADR 0062): rh3D/rt del modelo frente a rhLime/rtLime de B1');
  b1.forEach(function (b) {
    var m = cache[b.nombre] = limepy(b.W0, b.g), obs = b.rh / b.rt, e = (m.rhSobreRt - obs) / obs;
    errs.push(Math.abs(e));
    if (Math.abs(e) > 0.03) console.log('  >3 %  ' + b.nombre + ' W0 ' + b.W0 + ' g ' + b.g + ' modelo ' + m.rhSobreRt.toFixed(4) + ' B1 ' + obs.toFixed(4) + ' (' + (100 * e).toFixed(1) + ' %)');
  });
  errs.sort(function (x, y) { return x - y; });
  var dentro = errs.filter(function (x) { return x <= 0.03; }).length, med = errs[errs.length >> 1];
  console.log('  ≤3 %: ' + dentro + '/' + errs.length + ' (' + (100 * dentro / errs.length).toFixed(1) + ' %), mediana ' + (100 * med).toFixed(2) + ' %');
  console.log('  ' + (dentro / errs.length >= 0.9 && med < 0.01 ? 'PASA' : 'FALLA (sin veredicto)'));
}
