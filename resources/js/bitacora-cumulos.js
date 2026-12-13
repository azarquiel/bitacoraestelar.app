/* ===========================================================================
 * BITÁCORA ESTELAR · Población estelar de cúmulos globulares (Capa 1)
 * ---------------------------------------------------------------------------
 * ¿Qué estrellas existen en este cúmulo y dónde están? Nada más. Aquí no hay
 * ojo, ni telescopio, ni canvas: solo el cúmulo tal y como es.
 *
 * De un cúmulo del catálogo de Harris (V_t, d, E(B-V), [Fe/H], r_c y c), de su
 * curva de Trager 1995 si la tiene, y de una función de luminosidad de
 * isócrona salen:
 *
 *   - N_tot        número total de estrellas, DERIVADO del flujo integrado
 *   - S1(m_lim)    flujo de las estrellas más débiles que m_lim
 *   - S2(m_lim)    suma de sus flujos AL CUADRADO: la varianza del grano (SBF)
 *   - Sigma(r)     perfil radial normalizado a 1 sobre el cielo (1/arcsec²):
 *                  la curva medida de Trager 1995 si el globular la tiene, si no
 *                  King 1962 con r_c y c de Harris (ADR 0035)
 *   - m_crowd(r)   hasta dónde llega la resolución por aglomeración
 *   - sintéticas   las estrellas brillantes que Gaia no trae (núcleo aglomerado)
 *
 * S1 y S2 son toda la textura del halo: no existe ningún parámetro de
 * "contraste de grano" que tocar. Si el grano sale mal, la sospechosa es la LF.
 *
 * FRONTERA (ADR 0002). Este módulo NO conoce Cmin, ni canvas, ni
 * ctxFotometrico, ni visibilidadDifusa, ni realzarPerceptual, ni ningún
 * parámetro de display. La magnitud límite del cielo y la composición
 * m_res = min(m_crowd, m_lim,sky) viven en el render, que es donde la física
 * se encuentra con la percepción. Si algo de eso aparece aquí, está en el
 * módulo equivocado.
 *
 * Depende de: lf-globulares-datos.js (window.BITACORA_LF_GLOBULARES) y, en
 * tiempo de llamada, de BitacoraGaiaRender.perfilKing/areaKing — el perfil de
 * King es una sola ley y vive en un solo sitio. Lo usan los globulares sin
 * curva de Trager y el empalme más allá del último radio medido.
 * =========================================================================== */
(function () {
  'use strict';

  /* ── Constantes con unidades e interpretación observacional ─────────────── */

  var CFG = {
    // ADR 0012: el crowding es una probabilidad POR ESTRELLA. Lo que había aquí
    // antes —el criterio duro `crowdingCriterion` k=30 y la banda `delta`— ya no
    // existe: ningún k global reproduce la forma radial medida
    // (simulador_ocular/docs/experimentos/diagnostico_estrellas_perdidas.md).
    //
    // Separación mínima resoluble, en HWHM de imagen estelar
    // (`radioImagenEstelar` = HWHM de Airy ⊕ HWHM del seeing, desde #547).
    // El ancla es el criterio de Rayleigh literal —el centro de una estrella cae
    // en el primer anillo oscuro de la otra—, que era `thetaSepRadios: 1.0`
    // cuando `radioImagenEstelar` sumaba el radio de Rayleigh con la HWHM del
    // seeing. Reexpresado (#547) para valer los mismos ″ que entonces en M13 con
    // 457 mm y seeing 2″ (cociente 1,0364). En aperturas pequeñas queda por
    // debajo del ancla vieja, sin mover el recuento de M13: cifras en
    // simulador_ocular/docs/validacion/ancla_thetasep_547.txt y explicación en
    // simulador_ocular/docs/adr/0012-crowding/ancla_thetasep.md, apartado 8.
    thetaSepHwhm: 1.036,
    // Salto de magnitud a partir del cual una vecina deja de fundir a la débil.
    // SIN ANCLA PROPIA: el barrido del paso 2 no lo distingue y la literatura de
    // dobles solo ofrece penalizaciones heurísticas por Δm. Declarado, no medido.
    dmagCrowd: 0.75,
    // Pasadas del punto fijo velo <-> m_res. El velo depende de m_res (la
    // estrella que sobrevive a la mezcla pero sigue siendo demasiado débil para
    // el cielo) y m_res depende del velo. MEDIDO sobre 512 tramos radiales, M13
    // a 173x: contrae con factor 4e-4 a 0,34, y hacen falta 5 pasadas desde
    // m_res = +inf para bajar de 0,01 mag (una sola deja 0,281 mag). N FIJO y no
    // tolerancia: el criterio de parada no puede vivir dentro de la imagen.
    // simulador_ocular/docs/adr/0012-crowding/punto_fijo.md
    pasadasPuntoFijo: 5,
    // Completitud de Gaia: sigmoide de dos constantes. El codo está donde el
    // catálogo empieza a perder estrellas en campo abierto; en el núcleo lo
    // adelanta la propia aglomeración (m_crowd con el beam de Gaia), así que el
    // "endurecimiento con la densidad local" no trae constante nueva.
    //
    // El k de aquí abajo es de GAIA, no del render: es el criterio con el
    // que el CATÁLOGO deja de separar fuentes en su beam de 0,6". Sobrevive al
    // ADR 0012 porque describe otro instrumento, no la vista por el ocular.
    //
    // k = 75 (#595): completitud de Gaia EDR3 contra HST en 24 globulares SIN
    // M13 (Fabricius et al. 2021, Tabla A.1): sesgo −0,4 puntos, rms plano
    // entre 70 y 90. Solo cuenta k·FWHM²: el 0,6″ se queda. ADR 0039 «Parámetros»;
    // lo fija scripts/test_completitud_fabricius.js.
    gaiaCrowdingK: 75,
    // k de DR4 (#737, ADR 0053): DR4 resuelve más en el núcleo y cuenta dos
    // veces la luz con el k de DR3. La regla del ADR 0053 ajustó 56 con M13 y
    // NGC 6752, pero M5 lo rechazó (núcleo 1,112 > 1,102): se queda el de DR3
    // hasta que cambie la forma de c (ADR 0049).
    gaiaCrowdingKDr4: 75,
    gaiaM50: 20.0,
    gaiaAncho: 0.4,
    gaiaFwhmAs: 0.6,
    // Profundidad de generación de estrellas sintéticas. La realización se
    // genera UNA vez, con el instrumento más profundo que el simulador admite
    // (D = 500 mm, seeing 1", cielo oscuro: límite puntual ~17 mag) más la
    // banda de transición. Cambiar de telescopio reclasifica, no regenera.
    mCutGeneracion: 18.0,
    // Extinción: A_V = R_V · E(B-V), con el R_V estándar del medio difuso.
    rv: 3.1,
    // Color sintético por tramo de la LF (B_P - R_P aproximado). El núcleo se
    // quedaba monocromo justo donde Gaia deja de aportar.
    bprpGigante: 1.35,     // M_V < 0: rama gigante alta
    bprpSubgigante: 1.00,  // 0 <= M_V < 3.5: gigantes bajas y subgigantes
    bprpSecuencia: 0.75    // M_V >= 3.5: secuencia principal
  };

  /* ── Utilidades ─────────────────────────────────────────────────────────── */

  function render() {
    var R = window.BitacoraGaiaRender;
    if (!R || !R.perfilKing) throw new Error('BitacoraCumulos necesita BitacoraGaiaRender (perfil de King, también empalme de Trager)');
    return R;
  }

  /* Generador determinista: la misma semilla da la misma realización en
     cualquier máquina y en cualquier orden de llamada (mulberry32). */
  function aleatorio(semilla) {
    var s = semilla >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hash32(texto) {
    var h = 2166136261;
    for (var i = 0; i < texto.length; i++) {
      h ^= texto.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* ── Función de luminosidad ─────────────────────────────────────────────── */

  function datosLF() {
    var d = window.BITACORA_LF_GLOBULARES;
    if (!d || !d.tablas || d.tablas.length < 2) throw new Error('Falta lf-globulares-datos.js');
    return d;
  }

  function versionLF() { return datosLF().version; }

  /* Las tres tablas comparten rejilla (mismo paso y mismo origen de bins), pero
     no empiezan en el mismo bin: la isócrona pobre llega más arriba en la rama
     gigante. Se llevan a una rejilla común rellenando con ceros, que es lo que
     físicamente dicen (ahí no hay estrellas). */
  function rejillaComun() {
    var tablas = datosLF().tablas, paso = tablas[0].paso;
    var m0 = Infinity, m1 = -Infinity;
    tablas.forEach(function (t) {
      m0 = Math.min(m0, t.m0);
      m1 = Math.max(m1, t.m0 + (t.phi.length - 1) * t.paso);
    });
    var n = Math.round((m1 - m0) / paso) + 1;
    var m = new Float64Array(n);
    for (var i = 0; i < n; i++) m[i] = m0 + i * paso;
    var phis = tablas.map(function (t) {
      var v = new Float64Array(n), desde = Math.round((t.m0 - m0) / paso);
      for (var j = 0; j < t.phi.length; j++) v[desde + j] = t.phi[j];
      return v;
    });
    return { m: m, paso: paso, feh: tablas.map(function (t) { return t.feh; }), phi: phis };
  }

  var rejilla = null;

  /* LF interpolada linealmente en [Fe/H], recortada a los extremos del catálogo
     de tablas (no se extrapola: fuera de rango manda la tabla del extremo). */
  function lfInterpolada(feh) {
    if (!rejilla) rejilla = rejillaComun();
    var fs = rejilla.feh, n = fs.length;
    var k = 0;
    while (k < n - 2 && feh > fs[k + 1]) k++;
    var t = (feh - fs[k]) / (fs[k + 1] - fs[k]);
    t = Math.max(0, Math.min(1, t));
    var a = rejilla.phi[k], b = rejilla.phi[k + 1];
    var phi = new Float64Array(a.length);
    for (var i = 0; i < a.length; i++) phi[i] = a[i] * (1 - t) + b[i] * t;
    return { m: rejilla.m, phi: phi, paso: rejilla.paso };
  }

  /* ── Geometría del cúmulo ───────────────────────────────────────────────── */

  /* Radio en el sistema propio del cúmulo. Con elipticidad e = 1 - b/a y ángulo
     de posición pa (grados, N->E), el radio elíptico equivalente; sin pa —que es
     el caso de todo el catálogo de Harris— circular, sin inventarse una
     orientación que no está medida. */
  /* S(G | M10) de Cantat-Gaudin+2023, forma del código de gaiaunlimited
     (surveyTCG.py, commit 7472a9a); fixture en dr4_735/fixture_s.txt (ADR 0054). */
  var TCG = { ax: 0.9848761, bx: 0.6473156, cx: 0.6929085, ay: -0.0039354, by: 0.2230529,
              cy: -0.0933188, az: 0.0061441, bz: 0.0368171, cz: 0.3514056, lim: 20.5193696 };
  function selTCG(g, m10) {
    function p(e) {
      var a = TCG['a' + e], b = TCG['b' + e], c = TCG['c' + e];
      return m10 <= TCG.lim ? a * m10 + b : c * m10 + (a - c) * TCG.lim + b;
    }
    return 1 - Math.pow(0.5 * (Math.tanh((g - p('x')) / p('y')) + 1), p('z'));
  }
  // Lineal entre centros; constante por dentro del primero y por fuera del último (inv. 7).
  function enR(centros, v, x) {
    if (x <= centros[0]) return v[0];
    for (var i = 1; i < centros.length; i++)
      if (x <= centros[i]) return v[i - 1] + (v[i] - v[i - 1]) * (x - centros[i - 1]) / (centros[i] - centros[i - 1]);
    return v[v.length - 1];
  }

  function radioPropio(dxAs, dyAs, elip, pa) {
    if (!elip || pa === null || pa === undefined) return Math.sqrt(dxAs * dxAs + dyAs * dyAs);
    var a = pa * Math.PI / 180;
    var u = dxAs * Math.sin(a) + dyAs * Math.cos(a);       // eje mayor
    var v = -dxAs * Math.cos(a) + dyAs * Math.sin(a);      // eje menor
    return Math.sqrt(u * u + (v / (1 - elip)) * (v / (1 - elip)));
  }

  /* ── Forma radial medida (ADR 0035) ─────────────────────────────────────── */

  /* Perfil relativo (1 en el centro) desde la curva muVf de Trager 1995 que
     trae la fila del catálogo: [log r0, log r1, [muVf...]], equiespaciada en
     log r (gen_globulares.py). Dentro de lo medido, lineal en log r y plana por
     dentro del primer nodo. Más allá del último nodo se empalma con la caída
     del King 1962 de Harris, Σ(r1)·K(r)/K(r1), sin inventar pendiente propia.
     Cero desde r_t de Harris, aunque Trager mida más lejos. */
  function formaTrager(t, rcAs, rtAs) {
    var R = render(), l0 = t[0], l1 = t[1], mu = t[2], n = mu.length - 1;
    var paso = (l1 - l0) / n, rUlt = Math.pow(10, l1);
    function flujo(x) {                         // x = log10 r, dentro de [l0, l1]
      var u = (x - l0) / paso, j = Math.min(n - 1, Math.max(0, Math.floor(u)));
      return Math.pow(10, -0.4 * (mu[j] + (u - j) * (mu[j + 1] - mu[j]) - mu[0]));
    }
    var fUlt = flujo(l1), kUlt = R.perfilKing(rUlt, rcAs, rtAs);
    return function (rAs) {
      if (rAs >= rtAs) return 0;
      if (rAs <= rUlt) return flujo(rAs > 0 ? Math.max(l0, Math.log10(rAs)) : l0);
      return fUlt * R.perfilKing(rAs, rcAs, rtAs) / kUlt;
    };
  }

  /* ∫0^rt perfil(r)·2πr dr por Simpson, 20 000 tramos: la cuadratura del spike
     #537. Una vez por población (poblacionCacheada). */
  function areaNumerica(perfil, rtAs) {
    var N = 20000, h = rtAs / N, acu = 0;
    for (var i = 0; i < N; i++) {
      var a = i * h, b = a + h, m = a + h / 2;
      acu += (perfil(a) * a + 4 * perfil(m) * m + perfil(b) * b) * h / 6;
    }
    return 2 * Math.PI * acu;
  }

  /* ── Población ──────────────────────────────────────────────────────────── */

  /* cumulo: { id, rc, rh, c, muV0, Vt, dkpc, ebv, feh, elip, pa }
     rc/rh en arcmin (como el catálogo), c = log10(r_t/r_c). */
  function poblacion(cumulo) {
    if (cumulo.Vt === null || cumulo.Vt === undefined || cumulo.dkpc == null) {
      return null;   // sin flujo total no hay población que repartir
    }
    var R = render();
    var lf = lfInterpolada(cumulo.feh == null ? -1.5 : cumulo.feh);

    // Módulo de distancia APARENTE: distancia + extinción. Es lo que convierte
    // la LF (magnitudes absolutas) en magnitudes observadas.
    var dm = 5 * Math.log10(cumulo.dkpc * 100) + CFG.rv * (cumulo.ebv || 0);
    var Ftotal = Math.pow(10, -0.4 * cumulo.Vt);

    var n = lf.m.length;
    var mAp = new Float64Array(n), f = new Float64Array(n);
    var flujoPorEstrella = 0;
    for (var i = 0; i < n; i++) {
      mAp[i] = lf.m[i] + dm;
      f[i] = Math.pow(10, -0.4 * mAp[i]);
      flujoPorEstrella += lf.phi[i] * f[i];
    }
    // N_tot es derivado, no un parámetro libre: sale de exigir que la LF sume
    // exactamente el flujo integrado que mide Harris.
    var Ntot = Ftotal / flujoPorEstrella;

    var num = new Float64Array(n);        // estrellas por bin
    for (i = 0; i < n; i++) num[i] = Ntot * lf.phi[i];

    // Sumas de cola (de la más débil hacia arriba) para S1/S2, y acumulada por
    // el otro lado para los conteos de aglomeración.
    var cola1 = new Float64Array(n + 1), cola2 = new Float64Array(n + 1), cola4 = new Float64Array(n + 1);
    for (i = n - 1; i >= 0; i--) {
      cola1[i] = cola1[i + 1] + num[i] * f[i];
      cola2[i] = cola2[i + 1] + num[i] * f[i] * f[i];
      cola4[i] = cola4[i + 1] + num[i] * Math.pow(f[i], 4);
    }
    var acum = new Float64Array(n + 1);   // acum[i] = estrellas más brillantes que el bin i
    for (i = 0; i < n; i++) acum[i + 1] = acum[i] + num[i];

    /* Cola de la LF por debajo de mlim, INTERPOLANDO el bin que mlim parte.
       Devolver el bin entero hace de S1 y S2 funciones escalón de mlim, y como
       m_res(r) sí es continua en el radio (m_crowd interpola justo por esto,
       invariante 7), cada borde de bin que m_res cruza mete en <I>(r) un salto
       de 0,25 mag: son los anillos concéntricos de 47 Tuc (D3). Dentro del bin
       se reparte linealmente, que es tratar phi como densidad constante en el
       bin —la misma hipótesis con la que la LF está tabulada—.

       Los bins son una rejilla uniforme de paso lf.paso y mAp[i] es el CENTRO
       del bin i, así que x = (mlim − mAp[0])/paso + 1/2 es la posición de mlim
       medida en bins desde el borde brillante del primero. */
    function cola(tabla, mlim) {
      var x = (mlim - mAp[0]) / lf.paso + 0.5;
      if (!(x > 0)) return tabla[0];        // más brillante que todo: la cola es todo
      var j = Math.floor(x);
      if (j >= n) return 0;                 // más débil que todo: no queda cola
      // Del bin j solo entra la fracción que queda por debajo de mlim.
      return tabla[j + 1] + (1 - (x - j)) * (tabla[j] - tabla[j + 1]);
    }

    /* Momentos del campo bajo la ley del ADR 0012. No hay corte ni banda: cada
       estrella de la LF se dibuja con probabilidad a(m,r) = P_solo y va al velo
       con 1−a, y encima se le exige llegar al cielo (m <= m_res). Las dos
       condiciones son independientes, así que la fracción de un bin que acaba
       en el velo es

         q_i = 1 − w_i(m_res) · a(m_i, r)          w_i = fracción del bin más
                                                          brillante que m_res

         S1campo = Σ num_i · f_i  · q_i
         S2campo = Σ num_i · f_i² · q_i

       El segundo momento va LINEAL en q, no al cuadrado. Bajo el ADR 0012 (A)
       cada estrella entra entera o no entra: es un adelgazamiento de Poisson, y
       la varianza de un Poisson adelgazado es Σ num·q·f². El (1−a)² de antes era
       correcto para una ATENUACIÓN —cada estrella dejaba un resto (1−a)f, y el
       cuadrado es el del resto—, y (A) descartó atenuar.

       w_i se interpola dentro del bin igual que `cola`: un escalón en r dibuja
       anillos (invariante 7). Y como `a` depende del radio y de la imagen
       estelar, estos momentos ya no son función solo de m_res: el velo depende
       del instrumento. */
    function pesoResuelto(i, mRes) {
      if (!(mRes > -Infinity)) return 0;          // nada resuelto (o NaN)
      if (mRes === Infinity) return 1;            // halo exterior: solo manda a()
      var x = (mRes - mAp[0]) / lf.paso + 0.5 - i;
      return x <= 0 ? 0 : (x >= 1 ? 1 : x);
    }
    function momentosCampo(mRes, rAs, radioImagenAs, exp) {
      if (!(radioImagenAs > 0)) throw new Error('momentosCampo: falta radioImagenAs (ADR 0012)');
      var suma = 0;
      for (var k = 0; k < n; k++) {
        var w = pesoResuelto(k, mRes);
        var q = w > 0 ? 1 - w * aCrowd(mAp[k], rAs, radioImagenAs) : 1;
        if (q <= 0) continue;
        suma += num[k] * (exp === 2 ? f[k] * f[k] : f[k]) * q;
      }
      return suma;
    }

    var rcAs = cumulo.rc * 60, rtAs = rcAs * Math.pow(10, cumulo.c);
    var kKing = rtAs / rcAs;
    /* Forma radial (ADR 0035): la curva medida de Trager 1995 si el globular la
       tiene; si no, King 1962 con r_c y c de Harris. r_t es siempre el de
       Harris. Las dos son relativas: Sigma(r) = perfil/normPerfil sale en
       fracción de estrellas por arcsec², y la usan igual el velo, el crowding,
       el punto fijo de m_res y el muestreo de las sintéticas. */
    var perfil, normPerfil;
    if (cumulo.trager) {
      perfil = formaTrager(cumulo.trager, rcAs, rtAs);
      normPerfil = areaNumerica(perfil, rtAs);
    } else {
      perfil = function (rAs) { return R.perfilKing(rAs, rcAs, rtAs); };
      // perfilKing integra areaKing(k)·r_c² sobre el cielo.
      normPerfil = R.areaKing(kKing) * rcAs * rcAs;
    }

    function sigma(rAs) {
      return perfil(rAs) / normPerfil;
    }

    /* Aglomeración con umbral duro: hasta qué magnitud se distinguen puntos
       individuales a un radio dado, si la condición es que haya menos de 1/k
       estrellas más brillantes dentro del beam. Se interpola dentro del bin para
       que m_crowd sea continua en r: un escalón en r dibuja anillos (inv. 7).

       EL RENDER YA NO LA USA (ADR 0012): la sustituye `aCrowd`. Sobrevive para
       la completitud de GAIA —el catálogo sí tiene un beam y un criterio propios—
       y para los arneses que miden el modelo viejo contra el nuevo. */
    function mCrowd(rAs, omegaBeamAs2, k) {
      var s = sigma(rAs);
      if (!(s > 0) || !(omegaBeamAs2 > 0)) return Infinity;
      var objetivo = 1 / ((k || CFG.gaiaCrowdingK) * s * omegaBeamAs2);   // estrellas más brillantes
      if (acum[n] < objetivo) return Infinity;      // ni todo el cúmulo aglomera este beam
      var lo = 0, hi = n;
      while (lo < hi) {                              // primer bin con acum > objetivo
        var mid = (lo + hi) >> 1;
        if (acum[mid + 1] > objetivo) hi = mid; else lo = mid + 1;
      }
      if (lo >= n) return mAp[n - 1];
      var dentro = acum[lo + 1] - acum[lo];
      var t = dentro > 0 ? (objetivo - acum[lo]) / dentro : 0;
      return mAp[lo] + (t - 0.5) * lf.paso;          // mAp es el centro del bin
    }

    /* ADR 0012: el crowding como probabilidad POR ESTRELLA, no como umbral.
       Una estrella de magnitud m a radio r se resuelve si no hay ninguna vecina
       capaz de fundirla dentro de su disco de separación. Las vecinas son un
       proceso de Poisson de densidad n(≥ m+Δmag, r) = Sigma(r)·N(≥ m+Δmag), así
       que la probabilidad de estar sola es

         a(m, r) = exp( − Sigma(r) · N(≥ m+Δmag) · π·θ_sep² )

       Continua en m y en r por construcción, y sin listón: es lo que le falta a
       m_crowd, que no puede dar la forma radial (ningún k global la reproduce,
       ver simulador_ocular/docs/experimentos/diagnostico_estrellas_perdidas.md).

       El conteo se interpola dentro del bin con la MISMA `cola` que S1 y S2: un
       escalón en r dibuja anillos (invariante 7). N(≥m) = Ntot − cola(colaN, m). */
    var colaN = new Float64Array(n + 1);
    for (i = n - 1; i >= 0; i--) colaN[i] = colaN[i + 1] + num[i];
    function aCrowd(m, rAs, radioImagenAs) {
      var s = sigma(rAs);
      if (!(s > 0) || !(radioImagenAs > 0)) return 1;
      var thSep = CFG.thetaSepHwhm * radioImagenAs;
      var masBrillantes = colaN[0] - cola(colaN, m + CFG.dmagCrowd);
      return Math.exp(-s * masBrillantes * Math.PI * thSep * thSep);
    }

    /* Completitud de Gaia. El codo es el del catálogo en campo abierto, salvo
       que la aglomeración lo adelante: en el núcleo Gaia pierde estrellas mucho
       antes que en el halo, y eso ya lo dice m_crowd con el beam de Gaia.

       `gCorte` (opcional, #594): la G hasta la que se PIDIÓ el catálogo, magQ
       (magConsultaGaia cuantizada 0,5 hacia arriba, la que llega al proxy y al
       banco; `estrellas.corte` en consultar). Por encima Gaia no trae nada:
       c·[G(m) ≤ G_c], con G − V del color sintético del tramo de la LF (el
       mismo que llevan las sintéticas) e interpolado dentro del bin como `cola`.
       Sin gCorte, la c de siempre. Las sintéticas NO lo usan (ADR 0039
       «Parámetros»): la realización no depende del equipo. */
    var omegaGaia = Math.PI * (CFG.gaiaFwhmAs / 2) * (CFG.gaiaFwhmAs / 2);
    // `release` (#737): 'dr4' usa k_DR4; sin ella o 'dr3', la c de siempre.
    // Con tabla M10 del par (cúmulo, release) en window.BitacoraM10 (ADR 0054), la c de la tabla.
    function completitud(m, rAs, gCorte, release) {
      var t = release && window.BitacoraM10 && window.BitacoraM10[cumulo.id];
      t = t && t[release];
      var g = m + R.gMenosV(bprp(m - dm)), c;
      if (t) {
        var x = rAs / (cumulo.rh * 60), cel = 0;
        while (cel < t.bordesG.length && g > t.bordesG[cel]) cel++;
        var cCampo = 1 / (1 + Math.pow(10, (m - CFG.gaiaM50) / CFG.gaiaAncho));
        var fRel = enR(t.centros, t.fRel.map(function (fa) { return fa[cel]; }), x);
        c = Math.min(1, fRel * Math.min(cCampo, selTCG(g, enR(t.centros, t.m10, x))));
      } else {
        var k = release === 'dr4' ? CFG.gaiaCrowdingKDr4 : CFG.gaiaCrowdingK;
        var m50 = Math.min(CFG.gaiaM50, mCrowd(rAs, omegaGaia, k));
        c = 1 / (1 + Math.pow(10, (m - m50) / CFG.gaiaAncho));
      }
      if (!(gCorte < Infinity)) return c;
      return c * Math.max(0, Math.min(1, (gCorte - g) / lf.paso + 0.5));
    }

    /* Muestreo radial: CDF numérica de 2·pi·r·perfil(r) sobre 1024 tramos. */
    var PASOS_CDF = 1024;
    var cdf = null;
    function construirCDF() {
      cdf = new Float64Array(PASOS_CDF + 1);
      var h = rtAs / PASOS_CDF, acu = 0;
      for (var j = 0; j < PASOS_CDF; j++) {
        var r0 = j * h, r1 = r0 + h;
        acu += (perfil(r0) * r0 + perfil(r1) * r1) / 2 * h;
        cdf[j + 1] = acu;
      }
      for (j = 0; j <= PASOS_CDF; j++) cdf[j] /= acu;
    }
    function radioMuestreado(u) {
      if (!cdf) construirCDF();
      var lo = 0, hi = PASOS_CDF;
      while (lo < hi) {
        var mid = (lo + hi) >> 1;
        if (cdf[mid] < u) lo = mid + 1; else hi = mid;
      }
      var j = Math.max(1, lo);
      var d = cdf[j] - cdf[j - 1];
      var t = d > 0 ? (u - cdf[j - 1]) / d : 0;
      return (j - 1 + t) * (rtAs / PASOS_CDF);
    }

    function bprp(mAbs) {
      if (mAbs < 0) return CFG.bprpGigante;
      if (mAbs < 3.5) return CFG.bprpSubgigante;
      return CFG.bprpSecuencia;
    }

    /* Estrellas brillantes que el modelo dice que existen y Gaia no trae. Se
       generan en offsets de cielo (arcsec desde el centro), NO en píxeles: el
       zoom cambia la escala del grano, nunca el grano.
       Devuelve [ra, dec, mag, bprp] para inyectar en el array de dibujo, como
       las filas del catálogo de estrellas que Gaia no trae. `opciones.release`
       ('dr4' o nada) elige la c (#737); no cambia la semilla. */
    function sinteticas(opciones) {
      var o = opciones || {};
      var mCut = o.mCut == null ? CFG.mCutGeneracion : o.mCut;
      var ra0 = o.ra, dec0 = o.dec;
      var azar = aleatorio(hash32([cumulo.id, versionLF(), o.realization || 0].join('|')));
      var cosDec = Math.cos(dec0 * Math.PI / 180);
      var fuera = [];
      for (var i2 = 0; i2 < n && mAp[i2] <= mCut; i2++) {
        // Número esperado de estrellas de este bin: entero + parte fraccionaria
        // sorteada, para no perder los bins con menos de una estrella.
        var esperadas = num[i2];
        var cuantas = Math.floor(esperadas) + (azar() < (esperadas - Math.floor(esperadas)) ? 1 : 0);
        for (var j2 = 0; j2 < cuantas; j2++) {
          var rAs = radioMuestreado(azar());
          if (azar() < completitud(mAp[i2], rAs, undefined, o.release)) continue;   // esa ya la trae Gaia
          var ang = azar() * 2 * Math.PI;
          var dx = rAs * Math.cos(ang);
          var dy = rAs * Math.sin(ang);
          if (cumulo.elip && cumulo.pa != null) dy *= (1 - cumulo.elip);
          fuera.push([ra0 + dx / 3600 / (cosDec || 1), dec0 + dy / 3600, mAp[i2], bprp(lf.m[i2])]);
        }
      }
      return fuera;
    }

    return {
      versionLF: versionLF(),
      dm: dm,
      Ftotal: Ftotal,
      Ntot: Ntot,
      rcAs: rcAs,
      rtAs: rtAs,
      magnitudes: mAp,          // magnitud aparente del centro de cada bin
      estrellasPorBin: num,
      // Flujo de las estrellas MÁS DÉBILES que m_lim: lo que se va al campo.
      S1: function (mlim) { return cola(cola1, mlim); },
      // Suma de flujos al cuadrado: la varianza del grano por unidad de perfil.
      S2: function (mlim) { return cola(cola2, mlim); },
      // Momento cuarto: el ruido de Poisson de una suma de flujos al cuadrado (ADR 0039 §0 quater).
      S4: function (mlim) { return cola(cola4, mlim); },
      /* Velo del catálogo (ADR 0039, pregunta 4): la parte de la LF que el
         catálogo no trae, Σ_{m_k > mCut} num·f^exp·(1 − c), por unidad de perfil.
         Por encima de mCut la luz la traen catálogo y sintéticas. `c` por defecto
         es la completitud de Gaia; se pasa otra para contrafactuales y tests. */
      velo: function (rAs, exp, c, mCut) {
        c = c || completitud;
        mCut = mCut == null ? CFG.mCutGeneracion : mCut;
        for (var k = 0, s = 0; k < n; k++)
          if (mAp[k] > mCut) s += num[k] * Math.pow(f[k], exp) * (1 - c(mAp[k], rAs));
        return s;
      },
      // Flujo de las estrellas más brillantes que m_lim (las que se dibujan). Es
      // el complemento exacto de S1: lo que no va al campo se dibuja, sin que se
      // pierda ni se duplique el bin que m_lim parte.
      Fresuelto: function (mlim) { return cola1[0] - cola(cola1, mlim); },
      // Los momentos del velo bajo el ADR 0012: son los que usa el render.
      // S1/S2/Fresuelto siguen siendo la partición por corte duro, referencia
      // para los tests que la miden. Llevan el radio y la imagen estelar porque
      // el velo depende de dónde y con qué telescopio se mira.
      S1campo: function (mRes, rAs, radioImagenAs) { return momentosCampo(mRes, rAs, radioImagenAs, 1); },
      S2campo: function (mRes, rAs, radioImagenAs) { return momentosCampo(mRes, rAs, radioImagenAs, 2); },
      // Complemento exacto de S1campo: el flujo que el render dibuja, en media.
      // EN MEDIA y no por realización: las catalogadas se sortean (ADR 0012 A).
      Fdibujado: function (mRes, rAs, radioImagenAs) {
        return cola1[0] - momentosCampo(mRes, rAs, radioImagenAs, 1);
      },
      sigma: sigma,
      mCrowd: mCrowd,
      aCrowd: aCrowd,
      completitud: completitud,
      sinteticas: sinteticas,
      radioPropio: function (dxAs, dyAs) { return radioPropio(dxAs, dyAs, cumulo.elip, cumulo.pa); }
    };
  }

  /* Caché de realización. La clave NO lleva nada del instrumento ni del cielo:
     cambiar de telescopio, de ocular o de noche reclasifica estrellas, no
     regenera el cúmulo. Solo cambian la realización el cúmulo y la versión de
     la LF. */
  var cache = {};
  function poblacionCacheada(cumulo, realization) {
    // La forma entra en la clave: el mismo id con y sin curva de Trager son dos
    // poblaciones distintas (los arneses comparan una contra otra).
    var clave = [cumulo.id, versionLF(), realization || 0].join('|') + (cumulo.trager ? '|trager' : '');
    if (!cache[clave]) cache[clave] = poblacion(cumulo);
    return cache[clave];
  }

  /* ── Sorteo de Bernoulli por estrella (ADR 0012 A) ──────────────────────── */

  /* Una estrella catalogada se dibuja ENTERA con probabilidad a(m,r), o no se
     dibuja. No se atenúa: atenuar resta 2,5·log10(a) mag y la estrella cruza la
     magnitud límite, así que convierte un efecto de vecindad en un corte por
     magnitud (MEDIDO: se lleva el 100 % del cuartil débil contra el 50 % de la
     verdad geométrica, simulador_ocular/docs/adr/0012-crowding/atenuacion_vs_bernoulli.md).

     El sorteo tiene que ser ESTABLE: la misma estrella sale o no sale siempre
     igual, aunque se cambie de ocular o se repinte el cuadro. Así que no hay
     azar de verdad, hay una función de las coordenadas —mezclador entero de 32
     bits, estilo splitmix— y de la realización del cúmulo. */
  function sorteo(ra, dec, realization) {
    var h = ((Math.round(ra * 3.6e6) | 0) ^ Math.imul(Math.round(dec * 3.6e6) | 0, 0x9e3779b9) ^
             Math.imul(realization | 0, 0x85ebca6b)) | 0;
    h = Math.imul(h ^ (h >>> 16), 0x21f0aaad);
    h = Math.imul(h ^ (h >>> 15), 0x735a2d97);
    h = (h ^ (h >>> 15)) >>> 0;
    return h / 4294967296;
  }

  /* Ficha física de una fila de window.BITACORA_GLOBULARES (Harris 1996, rev.
     2010), la que espera `poblacion`. Harris no publica ángulo de posición:
     el perfil se evalúa en radio circular (pa nulo). `trager` es la curva
     medida de la forma radial (ADR 0035), o null. */
  function fichaDeFila(e) {
    return { id: e[0], ra: e[2], dec: e[3], rc: e[4], rh: e[5], c: e[6], muV0: e[7],
             Vt: e[8], dkpc: e[9], ebv: e[10], feh: e[11], elip: e[12], pa: null,
             trager: e[13] || null };
  }

  /* El globular del catálogo a menos de `radioArcmin` (2′ por defecto) de
     (ra, dec) en grados, o null. Por posición y no por nombre: así vale para
     M 13, NGC 6205 o unas coordenadas a mano. Las posiciones de Messier y de
     Harris difieren < 1′, y dos globulares nunca están a 2′. */
  function globularEn(ra, dec, radioArcmin) {
    var filas = window.BITACORA_GLOBULARES || [], lim = (radioArcmin || 2) / 60;
    var d2r = Math.PI / 180, mejor = null, dMin = Infinity;
    for (var i = 0; i < filas.length; i++) {
      var e = filas[i];
      var cosd = Math.sin(dec * d2r) * Math.sin(e[3] * d2r) +
                 Math.cos(dec * d2r) * Math.cos(e[3] * d2r) * Math.cos((ra - e[2]) * d2r);
      var d = Math.acos(Math.min(1, cosd)) / d2r;
      if (d < dMin) { dMin = d; mejor = e; }
    }
    return (mejor && dMin <= lim) ? fichaDeFila(mejor) : null;
  }

  window.BitacoraCumulos = {
    config: CFG,
    fichaDeFila: fichaDeFila,
    globularEn: globularEn,
    versionLF: versionLF,
    lfInterpolada: lfInterpolada,
    radioPropio: radioPropio,
    poblacion: poblacion,
    poblacionCacheada: poblacionCacheada,
    sorteo: sorteo,
    selTCG: selTCG
  };
})();
