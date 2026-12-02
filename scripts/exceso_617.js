/* #617 · Huella del campo ACS y regla del prerregistro (ADR 0039, «El exceso de
   filas en 0,5-1 r_h: `num` o `c`»). Solo lo usa el spike. */
'use strict';

/* Celdas de `lado`″ con ≥ `min` estrellas HST cuyas 8 vecinas también cumplen:
   el borde del campo (y las celdas sueltas) quedan fuera. */
function huella(hst, lado, min) {
  var n = new Map();
  hst.forEach(function (s) {
    var k = Math.floor(s.x / lado) + ',' + Math.floor(s.y / lado);
    n.set(k, (n.get(k) || 0) + 1);
  });
  function llena(i, j) { return (n.get(i + ',' + j) || 0) >= min; }
  var celdas = [], dentroSet = new Set();
  n.forEach(function (c, k) {
    var p = k.split(','), i = +p[0], j = +p[1];
    for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) if (!llena(i + a, j + b)) return;
    celdas.push({ x: (i + 0.5) * lado, y: (j + 0.5) * lado });
    dentroSet.add(k);
  });
  return {
    celdas: celdas, area: lado * lado,
    dentro: function (p) { return dentroSet.has(Math.floor(p.x / lado) + ',' + Math.floor(p.y / lado)); }
  };
}

var BANDA = [0.80, 1.25], EXCESO = 2.79;   // cat/num·c de 17,07-18,07 en ≤1 (#595)
function termino(q, s) {
  var fuera = q < BANDA[0] || q > BANDA[1];
  return { q: q, sigma: s, falla: fuera && Math.abs(q - 1) > 2 * s };
}

/* R_num = N_HST/num con σ de Poisson. c_emp/c_mod con σ de Poisson de las dos
   cuentas: no binomial, porque en otra banda c_emp puede pasar de 1 (#617). */
function veredicto(m) {
  var rNum = m.nHst / m.nMod, cEmp = m.nGaia / m.nHst;
  var num = termino(rNum, rNum / Math.sqrt(m.nHst));
  var k = termino(cEmp / m.cMod, cEmp / m.cMod * Math.sqrt(1 / Math.max(m.nGaia, 1) + 1 / m.nHst));
  var producto = rNum * cEmp / m.cMod;
  return { num: num, k: k, cEmp: cEmp, producto: producto,
           // «del orden de 2,8» del prerregistro, leído con la misma banda.
           cuadra: producto / EXCESO >= BANDA[0] && producto / EXCESO <= BANDA[1],
           noCuadra: !num.falla && !k.falla };
}

// Control del método: completitud de Fabricius (Tabla A.1, M13, 0,5-2,2′, G 16-18) ± 10 puntos.
var FABRICIUS = 47, TOL = 10;
function control(nGaia, nHst, a1) { return Math.abs(100 * nGaia / nHst - (a1 == null ? FABRICIUS : a1)) <= TOL; }

/* #619 · Criterio de recuento: astrometría 5/6p (ruwe no nulo, esquema de DR3) y
   BP−RP. f = { ruwe: número o null, color: bool }. */
function recuperada(f) { return f.ruwe != null && f.color; }

/* #619 · Veredicto con el criterio (vCrit) y con todas las filas (vTodas), tabla
   del prerregistro. `num` no depende del criterio: se lee de vCrit. */
function lectura619(vCrit, vTodas) {
  if (vCrit.num.falla) return vCrit.k.falla ? 'num y k' : 'num';
  if (vCrit.k.falla) return 'k';
  return vTodas.k.falla ? 'c-cuenta' : 'ninguno';
}

/* #621 · Control fuera de M13 (ADR 0039, «`c` y el catálogo cuentan lo mismo»,
   AC4). c = [{ a1, nHst, nCrit, nTodas }]: un cúmulo vota solo si «todas las
   filas» cae fuera de ±10 de su Tabla A.1 (potencia); vale si su N_crit cae
   dentro. Vale fuera de M13 si vale en todos los que votan y vota alguno. */
function controlFuera(cumulos) {
  var votos = cumulos.map(function (c) {
    var potencia = !control(c.nTodas, c.nHst, c.a1);
    return { potencia: potencia, vale: potencia ? control(c.nCrit, c.nHst, c.a1) : null };
  });
  var conPot = votos.filter(function (v) { return v.potencia; });
  return { votos: votos,
           lectura: !conPot.length ? 'sin veredicto' : conPot.every(function (v) { return v.vale; }) ? 'vale' : 'no vale' };
}

/* #657 · Salida del prerregistro (ADR 0039, «`num` del núcleo contra HST»).
   celdas = [{ nHst, nMod, puerta }] (anillo × tramo; puerta: el cruce Gaia–HST
   cubre su tramo, solo V 17-18); p = { cobertura: [..], cruce: [..] } por anillo.
   Puertas: cobertura ≥ 0,90, cruce ≥ 0,95 y nMod ≥ 32 (con num ×0,5, ≥ 4σ).
   Cada celda con `termino` (banda y 2σ de #617). «Sobra» solo vota donde hay
   puerta: en V 18-19, HST incompleto da el mismo signo. */
var PUERTA657 = { cobertura: 0.90, cruce: 0.95, nMod: 32 };
function salida657(celdas, p) {
  var rs = celdas.map(function (c) { return termino(c.nHst / c.nMod, c.nHst / c.nMod / Math.sqrt(Math.max(c.nHst, 1))); });
  var puertas = p.cobertura.every(function (x) { return x >= PUERTA657.cobertura; }) &&
                p.cruce.every(function (x) { return x >= PUERTA657.cruce; }) &&
                celdas.every(function (c) { return c.nMod >= PUERTA657.nMod; });
  var salida = !puertas ? 'no concluye'
    : rs.some(function (t, i) { return t.falla && t.q < 1 && celdas[i].puerta; }) ? 'sobra'
    : rs.some(function (t) { return t.falla; }) ? 'no concluye'   // solo 18-19, o signo contrario a todas
    : 'cuadra';
  return { salida: salida, puertas: puertas, celdas: rs };
}

/* #657 · Puerta de completitud de HST con estrellas artificiales (ADR 0039,
   «Completitud de HST en el núcleo»). Las artificiales llevan LF plana y densidad
   uniforme: f se pondera con la cuenta real de HST por subcelda.
   sub = [{ n inyectadas, rec recuperadas, w estrellas HST }]. σ binomial propagada
   (sigma, informativa); sigma95 y sigma80: la σ con f = 0,95 y con f = 0,80 en todas
   las subceldas (la de 0,95 decide «no pasa»: la de Wald es 0 si f_j = 0 o 1). */
function fPonderada(sub) {
  var W = 0, fw = 0, v = 0, v95 = 0, v80 = 0, sinEntrada = false;
  sub.forEach(function (s) { W += s.w; });
  sub.forEach(function (s) {
    if (!s.w) return;
    if (!s.n) { sinEntrada = true; return; }
    var fr = s.rec / s.n, p2 = Math.pow(s.w / W, 2) / s.n;
    fw += s.w / W * fr; v += p2 * fr * (1 - fr); v95 += p2 * 0.95 * 0.05; v80 += p2 * 0.16;
  });
  return { f: fw, sigma: Math.sqrt(v), sigma95: Math.sqrt(v95), sigma80: Math.sqrt(v80), sinEntrada: sinEntrada };
}
/* Por celda: pasa si f ≥ 0,95; no pasa si f + 2·sigma95 < 0,95; si no, no concluye. Sin
   potencia (σ80 > 0,075: el caso malo 0,80 no quedaría a 2σ de 0,95) o con una
   subcelda sin inyectadas: no concluye. Global: un «no pasa» manda, luego «no concluye». */
var POT657 = (PUERTA657.cruce - 0.80) / 2;
function puertaCompletitud(celdas) {
  var cs = celdas.map(function (sub) {
    var c = fPonderada(sub);
    c.estado = c.sinEntrada || c.sigma80 > POT657 ? 'no concluye'
      : c.f >= PUERTA657.cruce - 1e-12 ? 'pasa'   // 1e-12: redondeo de la suma ponderada
      : c.f + 2 * c.sigma95 < PUERTA657.cruce ? 'no pasa' : 'no concluye';
    return c;
  });
  var est = cs.map(function (c) { return c.estado; });
  var lectura = est.indexOf('no pasa') >= 0 ? 'no pasa' : est.indexOf('no concluye') >= 0 ? 'no concluye' : 'pasa';
  return { celdas: cs, pasa: lectura === 'pasa', lectura: lectura };
}

module.exports = { huella: huella, controlFuera: controlFuera, salida657: salida657, PUERTA657: PUERTA657, puertaCompletitud: puertaCompletitud, fPonderada: fPonderada, veredicto: veredicto, control: control, BANDA: BANDA,
  recuperada: recuperada, lectura619: lectura619 };
