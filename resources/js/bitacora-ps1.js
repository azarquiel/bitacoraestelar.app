/* ===========================================================================
 * BITÁCORA ESTELAR · Capa difusa desde imagen real (la ley PS1) · COMPARTIDO
 * ---------------------------------------------------------------------------
 * «PS1» nombra la ley, no el sondeo: parche, PSF, quitar estrellas, perfil,
 * fusión imagen/modelo, anclaje al catálogo, opacidad. Que su único proveedor
 * de imagen hoy sea Pan-STARRS 1 es un detalle de adquisición (ADR 0020).
 *
 * Frontera con la cadena fotométrica (dueño: BitacoraGaiaRender): el ciclo es
 * de llamada, no de carga. Este módulo lee window.BitacoraGaiaRender por R()
 * cuando lo necesita, y vistaGaia lee window.BitacoraPS1 con su guardián. El
 * muro medido son 8 símbolos: ctxFotometrico, sbUmbralContraste, valorDeFlujo,
 * flujoDeValor, radioImagenEstelar, difusoParcheDe, capaEstrellas y pintarFot.
 *
 * Calibración en BitacoraPS1.cfg (antes BitacoraGaiaRender.ps1).
 * =========================================================================== */
(function () {
  'use strict';

  function R() {
    var m = window.BitacoraGaiaRender;
    if (!m) throw new Error('BitacoraPS1 necesita BitacoraGaiaRender (cadena fotométrica)');
    return m;
  }
  /* ═══════════ CAPA DE GALAXIAS DESDE IMAGEN REAL (ps1cutouts, STScI) ═══════════
     Una galaxia del RC3 se pinta con SU PROPIA imagen de PanSTARRS-1 en vez de con
     un perfil sintético: un parche por objeto que entra en el mismo Float32Array
     `difuso` que ya usa el halo de los globulares, y sale por pintarFot debajo de
     las estrellas de Gaia.

     Tres cosas hay que saber para leer lo que sigue (detalle y medidas en
     .scratch/difusas-desde-imagen/, fichas 03 y 10):

      · **El nivel absoluto lo pone el CATÁLOGO, no la imagen.** El `ZPT` de la
        cabecera existe, pero a μ≈24 el residuo de cielo del stack desplaza el
        brillo superficial más que cualquier error de punto cero. Así que se resta
        cielo, se integra y se reescala a la mag V del RC3: la imagen aporta la
        forma y el contraste interno; el catálogo, la luz.
      · **fitscut sirve UNA skycell (~26′), no un mosaico.** Fuera de ella devuelve
        NaN. Un parche que cruza el borde —le pasa a ~40 % de los objetos— se cose
        pidiendo el MISMO recorte a cada skycell que toque y quedándose con el
        píxel válido. Eso lo hace `ps1-proxy.php`, que entrega el parche ya
        cosido en una sola petición; aquí solo se lee. No hay que reproyectar:
        llega sobre la rejilla pedida.
      · **Resolver skycells, armar la URL de fitscut y exigir `wcs=1` es cosa del
        proxy** (test: `scripts/test_ps1_proxy.php`). Sin `wcs=1`, x/y se leen
        como coordenadas de PÍXEL y el servicio responde 200 OK con un recorte de
        otro sitio, sin error y sin aviso. */
  var PS1 = {
    banda: 'g',            // la más cercana al pico escotópico (507 nm) y la más profunda del 3π
    /* px del parche que se pide al proxy (él remuestrea y corrige la WCS). Desde
       la fase 2 del ADR 0024 NO es una constante única: el tamaño lo decide
       `ps1SalidaParche(lado)`, y estos tres valores son sus parámetros. A 512 la
       escala salía a lado/512 —2,35″/px en una galaxia de 20′— y a esa escala la
       PSF del telescopio (ps1PsfParche) es literalmente la identidad: con
       σ = 0,14 px el kernel gaussiano en float32 sale [8e-12, 1, 8e-12], así que
       un 457 y un 914 mm daban la MISMA imagen, bit a bit. Desde la PSF de libro
       (#547) esos dos los iguala el seeing también a 1024; la apertura se ve en
       80 frente a 914, a 5–18 σ del ruido de cielo (ADR 0024, enmienda de #672,
       `test_psf_produccion.js` §8). La regla sube la resolución sin tocar el lado. */
    escalaObjetivoAs: 0.5, // ″/px a los que se guarda un objeto: Nyquist del seeing del stack (1,1″)
    /* Tope duro de la regla Y tope del proxy (PS1_SALIDA_MAX, ps1-proxy.php:46):
       son el mismo número escrito dos veces porque viven en lenguajes distintos,
       y la vía de escape del ADR 0024 —bajar a 1794 px si L2.4 no cierra— los
       baja LOS DOS o no baja ninguno. */
    salidaMax: 2048,
    salidaMin: 128,        // px
    /* La constante de la fase 1 —1024 px para todo el mundo—, que ya no manda en
       producción. Sigue aquí porque los arneses de las investigaciones anteriores
       la pinan para volver a su parche exacto, y con ellos cuatro tests que miden
       otras leyes sobre un FITS ya descargado (`test_psf_produccion`,
       `test_ps1_nan_ausencia`, `test_nebulosa_planetaria`, `test_resto_supernova`,
       `test_nebulosas_emision_reflexion`): cambiársela sería reescribir lo que
       midieron y mandarlos otra vez a la red, no actualizarlos. */
    salida: 1024,
    ladoFactor: 6,         // lado del parche = 6·r_e → radio 3·r_e ≈ 94 % de la luz de un disco
    ladoMax: 20,           // ′: por encima, el parche se sale de la skycell casi seguro
    ladoMin: 1.5,          // ′: por debajo no queda parche que mirar
    /* Lado medido (ADR 0034): factor de cada peldaño de la escalera con la que
       el generador agranda el parche de una difusa sin borde real hasta que su
       marco llega al cielo (ps1EscaleraLados). Es el tamaño del paso, no un
       criterio: el criterio es ps1MarcoLlegaAlCielo. */
    ladoPaso: 1.5,
    decMin: -30,           // PS1 no cubre más al sur (365 de las 1295 filas del RC3)
    /* Objeto que el manifiesto de texturas no menciona: se pide a STScI como
       hasta ahora. Es el régimen mixto mientras el manifiesto no cubra el
       catálogo entero; con `false`, un objeto sin textura se pinta por su fila
       y no sale una sola petición fuera de dso/. */
    proxyRespaldo: true,
    fracMin: 0.4,          // fracción mínima de la luz del catálogo que el parche debe abarcar (ver ps1GalaxiasDelCampo)
    seeingAs: 1.1,         // ″: FWHM típica del stack, suelo del radio de máscara
    mascaraMaxAs: 60,      // ″: tope del radio de máscara de una estrella (una de g≈9 ya lo toca)
    mascaraMagRef: 22,     // mag G a la que el radio de máscara es el seeing (≈ el fondo del stack; ver ps1RadioMascaraAs)
    mascaraProf: 20,       // mag G hasta la que se piden estrellas para la máscara (tope del proxy)
    rellenoPlanoMaxAs: 40, // ″: hasta este radio la máscara se rellena con el fondo local; por encima se deja al cielo (ver ps1QuitarEstrellas)
    mordidaCobMin: 0.6,    // fracción de la elipse de una compacta tapada por discos anchos a partir de la cual la mordida manda (ver ps1CoberturaMordida)
    muEscena: 25,          // mag/arcsec²: isofota que delimita la escena difusa protegida (ver ps1EscenaEnParche)
    centroGalaxiaAs: 4,       // ″: hasta esta distancia del centro de una galaxia o una planetaria, una fuente que el equipo no ve se queda en la imagen (ver ps1EnCentro)
    tenueParteMax: 0.1,       // en una planetaria, una fuente que el equipo no ve se queda si su pico no llega a esta parte de la luz de la nebulosa a su lado (ver ps1Tenue)
    tenuePicoLog: 11,         // log10 del pico de una estrella de G 0 en cuentas de PS1 a 0,5″/px (ADR 0076)
    tenueCoronaAs: [1.5, 3],  // ″: corona en la que se mide esa luz
    realceMax: 2,          // techo del realce perceptual de la niebla y el velo mientras haya parche; la imagen no pasa por él (ADR 0069)
    kRuido: 1.5,           // σ del borde por debajo de las cuales no hay galaxia (ver ps1AnclarACatalogo)
    /* σ por debajo del CIELO a partir de las cuales el píxel no es ruido sino
       sobresustracción del stack (el fondo restado por skycell se comió señal:
       M51 tenía el 27,6 % del anillo 60–160″ así, con DN negativos, y salía un
       foso negro pegado a los brazos). Ese píxel no vale 0 —un 0 es una medida—
       sino AUSENCIA (NaN), la misma que los huecos de estrellas saturadas, y el
       pintado lo rellena con (1−w)·perfil. k=2 está en la meseta medida k=1–3
       (los observables varían <3 %): por encima de 2σ bajo el cielo ya no hay
       ruido que confundir. Medido en .scratch/diagnostico-oscuros/INFORME2.md. */
    kAusencia: 2,
    /* Halo extrapolado: hasta qué brillo superficial (mag/arcsec²) se sigue el
       perfil del catálogo donde la imagen ya no trae señal. El stack de PS1 se
       acaba cerca de μ≈25, pero la luz del disco sigue ahí: 28,5 es el suelo
       habitual de la fotometría profunda de halos. */
    muHalo: 28.5,
    /* Umbral de contraste (Blackwell/Clark): magnitudes de brillo superficial
       por encima del UMBRAL DE DETECCIÓN (sbUmbralContraste, o sea Fcielo·Cmin)
       a las que la galaxia se pinta entera. Por debajo de deltaMin es
       indetectable y no se pinta.
       El Δ se medía antes contra SBe —el cielo ya atenuado por la pupila—
       mientras el brillo del objeto NO llevaba esa atenuación. Eso metía un
       término 2,5·log10(1/dim) en el contraste que, a igual aumento, restaba
       1,76 mag al pasar de 8″ a 18″: más apertura pintaba MENOS galaxia. La
       física es la contraria: el objeto se apaga igual que el cielo y el Δ real
       no cambia; lo que cambia es el UMBRAL, por luminancia retinal y por
       tamaño aparente, y las dos ya viven en Cmin (FOT.C_EXP y FOT.C_MAG_*).
       deltaPlena era 3,25, heredado de cuando el Δ se medía contra SBe y valía
       ~2 mag más. Medido contra el umbral, 3,25 pide 20× el contraste umbral
       para pintar la galaxia entera y la dejaba translúcida en todo el cuerpo.
       2,5 mag = 10× el contraste umbral, que es donde Blackwell deja de ver el
       objeto «al límite» y lo ve de forma franca. Con eso el disco de M81 a un
       radio efectivo sale a opacidad 0,61 en un 8" y plena en un 18": la
       apertura se nota justo donde tiene que notarse, en el cuerpo débil.
       Medido en scripts/barrido_deltaplena.js.
       deltaExp era 1,8 y ese exponente era el AMPLIFICADOR del contraste: la
       rampa convierte un cociente de contrastes en (Δ1/Δ2)^exp, así que el
       interbrazo real de M81 (μ22,45, Δ=0,55) contra su brazo (μ20,6, Δ=2,40)
       pasaba de ×5 en la imagen a ×14 en pantalla — una envolvente negra que
       la imagen no trae. Con 1,0 queda en ×4,3, pegado al contraste real, y el
       brazo no se toca (op 0,95). La rejilla deltaPlena 2,5/4/6 × deltaExp
       1,0/1,8 está medida en .scratch/diagnostico-oscuros/INFORME2.md: subir
       deltaPlena NO arregla el foso, solo apaga los brazos. */
    deltaMin: 0.0, deltaPlena: 2.5, deltaExp: 1.0,
    /* Condiciones de activación del halo (ver ps1HaloActivo): eje menor mínimo
       de la isofota 25, en ′, y brillo superficial medio a partir del cual la
       galaxia se considera difusa. El 22,25 sale de la separación natural de
       los datos de prueba (M82 22,11 contra M51 22,39); si algún día a25/b25
       dejan de reconstruirse y vienen del D25 del RC3, se reajusta aquí. */
    haloMenorMin: 1.5, haloMuFijo: 22.25,
    /* Mezcla de imagen y perfil (ver ps1PesoImagen). `mezclaCajaAs` es el lado
       de la vecindad donde se mide cuánta información trae la imagen y
       `mezclaW0` la fracción a partir de la cual la imagen manda del todo.
       Medido en M51 (13-ago-2026): la caja mueve poco la fotometría y bastante
       el detalle (contraste azimutal 2,18 con 6″ contra 1,42 con 100″); la
       perilla que manda es w0. Con 0,5 los brazos, el puente y el polvo
       destacan y el borde del parche no se ve; con 0,2 el detalle sube pero
       asoma el CUADRADO del parche, porque el peso satura hasta el mismo
       borde. */
    mezclaCajaAs: 25, mezclaW0: 0.5,
    // Índice de Sérsic: ya NO decide (ver ps1HaloActivo), pero el tope se queda
    // por si vuelve a hacer falta con ps1ConcentracionN.
    haloSersicMax: 2.5,
    /* EXPERIMENTAL, apagada: reposición de flujo en el vecino ausente
       (ver ps1ReponerNaN). Apagada, el render es bit a bit el de siempre. */
    confianzaLocalNaN: false,
    /* APAGADA. Encendida, dentro de la escena difusa ya detectada
       (ps1EscenaEnParche) la rampa de opacidad no volvía a decidir —es la ley
       de DETECCIÓN, y aplicada píxel a píxel dentro del objeto esculpía
       estructura interna que no está en los datos: el anillo negro de M81, el
       negro entre los brazos de M51—, pero al forzar op = 1 en TODA la elipse
       hacía otra cosa que no es protección: resucitaba el fondo sub-umbral de
       dentro y lo pintaba. En M101 a 190× eran 380 160 px del lienzo que
       estaban a nivel de cielo, o sea la elipse entera vista como una gran
       envolvente circular de fondo alrededor de la galaxia
       (scripts/vistas_opacidad_escena.js).
       La escena puede PROTEGER de un oscurecimiento artificial, pero no puede
       APORTAR señal, y una condición geométrica uniforme sobre la elipse no
       sabe distinguir las dos cosas: cualquier suelo de opacidad constante
       dentro de μ=25 vuelve a dibujar la elipse. Se probó la variante que solo
       sube la opacidad PARCIAL y deja en cero lo que la rampa apaga (nada de
       resucitar): quita el 97,7 % de la envolvente de M101, pero aplana el
       cuerpo en mesetas de opacidad 1 con contorno duro —M81 sale posterizada,
       como un mapa de curvas de nivel—. Una protección que no dibuje geometría
       tiene que mirar el entorno del píxel, no la elipse; queda pendiente.
       El sitio donde la escena SÍ manda sigue siendo ps1QuitarEstrellas. */
    opacidadInternaEscena: false,
    /* Apagado a propósito, no diagnóstico: el óvalo del Sérsic más allá de la
       isofota 25 (y el relleno de perfil dentro del parche) se descartó por
       resultado —el usuario prefiere el render sin él—. ps1HaloActivo queda
       siempre false. Las funciones que lo alimentan (ps1PesoImagen,
       ps1EscalaMezcla, ps1FlujoModelo, ps1PerfilEnParche, ps1MedidasHalo...)
       se conservan porque las usan los harness/test de la investigación de
       las fases 1-4; con el flag a false quedan inertes en el render. */
    haloExtrapolado: false
  };

  /* Interruptor de la capa, aquí y no en cada llamador: los dos puntos de uso
     (simulador y formulario de registro) tienen que responder al mismo mando.
     Encendido desde la ficha 12; la casilla del simulador lo apaga, y el
     formulario lo hereda sin casilla propia. */
  var GALAXIAS_IMAGEN = true;

  /* Lado del parche en minutos de arco. `r_e` viene en segundos (columna 4 del
     catálogo). El tope de 20′ lo tocan 200 de las 1295 filas: en esas, parte de la
     luz del catálogo cae fuera del parche y la corrige ps1FraccionLuz. */
  function ps1LadoSinRecorte(reArcsec) {
    return PS1.ladoFactor * (reArcsec > 0 ? reArcsec : 0) / 60;
  }
  function ps1LadoArcmin(reArcsec) {
    return Math.max(PS1.ladoMin, Math.min(PS1.ladoMax, ps1LadoSinRecorte(reArcsec)));
  }

  /* Píxeles de lado del parche de un objeto: la regla C del objetivo (§4.2) y de
     la fase 2 del ADR 0024. Cada objeto se guarda a la resolución que necesita,
     no a `PS1.salida` fijo, porque el lado va de 1,5′ a 20′ y un tamaño único
     rompe los dos extremos: a 1024 px un objeto de 1,5′ pide 0,088″/px —tres
     veces por debajo de la nativa de PS1, píxeles interpolados que no traen
     información y sí bytes (31 de los 69 del banco)— y uno de 20′ se queda en
     1,17″/px, donde la PSF del telescopio cae a 0,54–0,72 px y un 457 y un
     914 mm dan casi la misma imagen.

     El objetivo son 0,5″/px, no la nativa de 0,25: el stack está limitado por su
     seeing de 1,1″ de FWHM, no por su píxel, así que a 0,5″/px hay 2,2 px por
     FWHM —Nyquist justo— y bajar a 0,25 sería copiar el sobremuestreo de
     PanSTARRS por 4× los bytes. El tope de 2048 px lo tocan los objetos de
     ≥ 17,07′, que quedan a 0,50–0,59″/px.

     `salidaMin` no es un tope que se alcance con un lado real: a 0,5″/px el lado
     mínimo de 1,5′ son 180 px. Es el suelo de la regla prerregistrada, y aquí
     hace además de red: un lado ausente o absurdo cae en él en vez de salir NaN.
     La fórmula es la del §4.2 tal cual, sin sustituir el lado por `ladoMin`:
     desviarse de una regla prerregistrada, aunque sea a mejor, va al ADR. */
  function ps1SalidaParche(ladoArcmin) {
    var lado = (ladoArcmin > 0) ? ladoArcmin : 0;
    return Math.max(PS1.salidaMin,
      Math.min(PS1.salidaMax, Math.ceil(lado * 60 / PS1.escalaObjetivoAs)));
  }

  /* URL del parche en el proxy. El parche NO depende del ocular ni del aumento
     (ficha 10), así que la petición solo lleva objeto, lado y banda: por eso el
     proxy puede cachearlo para siempre.

     Las dos URL son configurables (`cfg` no: son direcciones, no calibración;
     van con getter/setter en el objeto exportado, como
     BitacoraGaiaRender.dssProxyUrl). Hasta ahora eran constantes sin setter y
     ningún test podía redirigirlas a una fixture. */
  var PS1_PROXY_URL = '/wp-content/uploads/bitacora/ps1-proxy.php';
  /* Directorio de texturas propias, servido por el mismo dominio: ahí viven el
     PNG de 16 bits y el sidecar de cada objeto (ver ps1LeerTextura). */
  var TEXTURAS_URL = '/wp-content/uploads/bitacora/dso/';

  function ps1UrlParche(gal, salida) {
    return PS1_PROXY_URL +
      '?ra=' + Number(gal.ra).toFixed(5) + '&dec=' + Number(gal.dec).toFixed(5) +
      '&lado=' + Number(gal.ladoArcmin).toFixed(2) +
      '&salida=' + (salida || ps1SalidaParche(gal.ladoArcmin)) + '&banda=' + PS1.banda;
  }

  /* Lector de FITS mínimo: cabecera de tarjetas de 80 caracteres en bloques de
     2880 bytes, datos float32 BIG-ENDIAN (BITPIX=-32). Solo se leen las claves que
     esta capa usa. Lo que ninguna skycell cubre llega como NaN y se conserva como
     NaN: es la marca de "aquí no hay dato" que el proxy no pudo coser. */
  function parseFITS(buffer) {
    var bytes = new Uint8Array(buffer), cab = {}, datos = -1, i, j, linea, clave;
    for (i = 0; i + 80 <= bytes.length; i += 80) {
      linea = '';
      for (j = 0; j < 80; j++) linea += String.fromCharCode(bytes[i + j]);
      clave = linea.slice(0, 8).trim();
      if (clave === 'END') { datos = Math.ceil((i + 80) / 2880) * 2880; break; }
      if (linea.charAt(8) === '=' && !(clave in cab)) cab[clave] = linea.slice(9);
    }
    if (datos < 0) return null;
    function num(k, pordefecto) {
      var v = cab[k] != null ? parseFloat(cab[k]) : NaN;
      return isFinite(v) ? v : pordefecto;
    }
    var ancho = num('NAXIS1', 0), alto = num('NAXIS2', 0);
    if (!(ancho > 0 && alto > 0) || num('BITPIX', 0) !== -32) return null;
    if (datos + ancho * alto * 4 > bytes.length) return null;
    var vista = new DataView(buffer), v = new Float32Array(ancho * alto);
    var bzero = num('BZERO', 0), bscale = num('BSCALE', 1);
    for (i = 0; i < v.length; i++) v[i] = bzero + bscale * vista.getFloat32(datos + i * 4, false);
    /* La WCS entera, no solo la escala. El recorte llega en la rejilla PROPIA de
       la skycell, cuyo punto de tangencia (CRVAL) puede quedar a grados del
       objeto; ahí el norte del cielo sale GIRADO dentro del parche. En M81 el
       giro son 3,6°, que en el borde del parche son 16 px: colocar las estrellas
       de Gaia suponiendo norte arriba dejaba la estrella sin tapar y la máscara
       excavando un agujero al lado (ver .scratch/estrellas-de-mas/rotacion.js).
       Grados por píxel con el PC ya dentro; si la matriz tiene términos cruzados
       —ninguna skycell de PS1 los trae— se devuelve null y todo se cae al
       supuesto de siempre, que es lo que había antes. */
    function ejeGrados(cdelt, pcA, pcB, cd) {
      var c = num(cdelt, NaN);
      return isFinite(c) ? c * num(pcA, num(pcB, 1)) : num(cd, NaN);
    }
    var gx = ejeGrados('CDELT1', 'PC001001', 'PC1_1', 'CD1_1');
    var gy = ejeGrados('CDELT2', 'PC002002', 'PC2_2', 'CD2_2');
    var cruce = num('PC001002', num('PC1_2', 0)) || num('PC002001', num('PC2_1', 0)) ||
                num('CD1_2', 0) || num('CD2_1', 0);
    var ra0 = num('CRVAL1', NaN), dec0 = num('CRVAL2', NaN);
    var rx = num('CRPIX1', NaN), ry = num('CRPIX2', NaN);
    var completa = !cruce && gx && gy && isFinite(gx) && isFinite(gy) &&
      isFinite(ra0) && isFinite(dec0) && isFinite(rx) && isFinite(ry);
    return {
      ancho: ancho, alto: alto, datos: v,
      // CDELT en grados; el que interesa es el módulo, en ″/px.
      escalaAs: Math.abs(num('CDELT2', num('CD2_2', 0))) * 3600,
      // CRPIX es 1-based en el FITS; aquí todo va 0-based.
      wcs: completa ? { ra0: ra0, dec0: dec0, x0: rx - 1, y0: ry - 1, gx: gx, gy: gy } : null,
      zpt: num('ZPT_0000', NaN)
    };
  }

  /* (α, δ) → píxel del parche (0-based) por la gnomónica de su WCS. null si el
     punto cae en el otro lado del cielo, donde la TAN ya no existe. */
  function ps1CieloAPixel(w, ra, dec) {
    var G = Math.PI / 180;
    var a0 = w.ra0 * G, d0 = w.dec0 * G, a = ra * G, d = dec * G;
    var sd = Math.sin(d), cd = Math.cos(d), da = a - a0;
    var cosc = Math.sin(d0) * sd + Math.cos(d0) * cd * Math.cos(da);
    if (!(cosc > 0)) return null;
    var xi = cd * Math.sin(da) / cosc;
    var eta = (Math.cos(d0) * sd - Math.sin(d0) * cd * Math.cos(da)) / cosc;
    return [(xi / G) / w.gx + w.x0, (eta / G) / w.gy + w.y0];
  }

  /* El parche visto como una AFÍN alrededor del objeto: lleva un desplazamiento
     en ″ (este, norte) desde el centro del objeto hasta un píxel del parche, y
     al revés. Es el jacobiano de la TAN ahí mismo, así que recoge el giro y la
     escala de verdad; lo único que deja fuera es la curvatura de la proyección,
     que en un parche de 20′ vale 0,5 px de mediana y 2 px en el peor caso
     (.scratch/estrellas-de-mas/afin.js). Se usa donde se paga por píxel; para
     las estrellas, que son pocas, se evalúa la TAN exacta.
     Sin WCS sale lo de siempre: norte arriba, este a la izquierda. */
  function ps1AfinParche(f, gal) {
    var esc = (f.escalaAs > 0) ? f.escalaAs : gal.ladoArcmin * 60 / f.ancho;
    var a = { cx: (f.ancho - 1) / 2, cy: (f.alto - 1) / 2,
              xe: -1 / esc, xn: 0, ye: 0, yn: 1 / esc };
    var c = f.wcs ? ps1CieloAPixel(f.wcs, gal.ra, gal.dec) : null;
    if (c) {
      var cd = Math.cos(gal.dec * Math.PI / 180), paso = 1 / 3600;
      var pe = ps1CieloAPixel(f.wcs, gal.ra + paso / (cd || 1), gal.dec);
      var pn = ps1CieloAPixel(f.wcs, gal.ra, gal.dec + paso);
      if (pe && pn) {
        a = { cx: c[0], cy: c[1], xe: pe[0] - c[0], ye: pe[1] - c[1],
              xn: pn[0] - c[0], yn: pn[1] - c[1] };
      }
    }
    // La vuelta: de píxel (dx, dy respecto al centro) a (este, norte) en ″.
    var det = a.xe * a.yn - a.xn * a.ye || 1e-12;
    a.ex = a.yn / det; a.ey = -a.xn / det;
    a.nx = -a.ye / det; a.ny = a.xe / det;
    return a;
  }

  /* Cielo del parche: mediana del BORDE. El stack ya viene restado, pero le queda
     un pedestal que a μ≈24 pesa más que el punto cero, y sin quitarlo el difuso
     llega al render con un suelo que no es del objeto. El borde, y no la mediana
     global, porque en un parche de 6·r_e el objeto ocupa el centro entero. */
  function ps1Cielo(datos, ancho, alto) {
    var m = [], x, y;
    var grosor = Math.max(1, Math.round(Math.min(ancho, alto) * 0.06));
    for (y = 0; y < alto; y++) {
      var borde = (y < grosor || y >= alto - grosor);
      for (x = 0; x < ancho; x++) {
        if (!borde && x >= grosor && x < ancho - grosor) continue;
        var v = datos[y * ancho + x];
        if (v === v) m.push(v);
      }
    }
    if (!m.length) return 0;
    m.sort(function (a, b) { return a - b; });
    return m[m.length >> 1];
  }

  /* ── Lado medido (ADR 0034) ────────────────────────────────────────────────
     El lado de una difusa SIN borde real (HII, EmN, RfN) no sale de su r_e de
     catálogo: el eje mayor del OpenNGC de una nebulosa de reflexión es una
     isofota de placa vieja, y en M78 (4,5′ contra ~8′ reales) el recorte
     cortaba la nebulosa con peso 1 en el borde. En pantalla eso es un canto
     recto (scripts/test_costura_parches.js). El generador sube el lado por la
     escalera hasta que el marco llega al cielo; las compactas (PN, SNR) tienen
     borde real y las galaxias, su isofota: a ellas no se les mide. */
  function ps1LadoSeMide(clase) {
    return PS1_CLASES_DIFUSAS.indexOf(clase) >= 0 && PS1_CLASES_COMPACTAS.indexOf(clase) < 0;
  }

  /* Los lados que se prueban, en orden: el del catálogo y luego ×ladoPaso
     hasta el tope, que se prueba siempre como último peldaño. Determinista:
     es lo que deja al generador saber de antemano los nombres posibles de la
     textura (version() lleva el lado) y seguir siendo reanudable. */
  /* El primer peldaño va TAL CUAL —es el lado de catálogo y su textura de la
     ley anterior se llama por él—; los derivados, redondeados a la milésima de
     minuto. Sin redondear, 1,80·1,5·1,5 = 4,050000000000001 y el ceil de
     ps1SalidaParche da 487 px en vez de 486: escala 0,499 y un peldaño que el
     generador no podía juzgar contra un vecino a 0,500 (NGC 2170 y cuatro más
     se quedaron en 2,70′). */
  function ps1EscaleraLados(lado0) {
    var out = [], base = (lado0 > 0) ? lado0 : PS1.ladoMin, l = base;
    while (l < PS1.ladoMax) {
      out.push(l === base ? l : Math.round(l * 1000) / 1000);
      l *= PS1.ladoPaso;
    }
    out.push(PS1.ladoMax);
    return out;
  }

  /* ¿Llega el marco al cielo? El marco es el MISMO del 6 % de ps1Cielo,
     troceado en cuadrados de su propio grosor, y cada cuadrado tiene que
     quedar con su mediana bajo el suelo del anclaje —cielo + kRuido·σ, los del
     campo vecino—: un cuadrado por encima es luz que ps1AnclarACatalogo
     conservaría hasta el canto. Por cuadrados y no por lado entero porque una
     nebulosa que solo toca un tramo del borde (el este de NGC 2064 corta 2′ de
     M78 en un lado de 9′) pasa la mediana del lado y deja el canto igual. La
     mediana por cuadrado aguanta una estrella pequeña; una brillante en el
     marco cuenta como luz, y eso solo cuesta lado, nunca un canto.
     Devuelve {llega, suelo, peor: {N, S, E, O}} (peor = mayor mediana de
     cuadrado de cada lado; N es la última fila, que crece al norte). */
  function ps1MarcoLlegaAlCielo(datos, ancho, alto, cielo, sigma) {
    var g = Math.max(1, Math.round(Math.min(ancho, alto) * 0.06));
    var suelo = cielo + PS1.kRuido * sigma;
    function mediana(x0, y0) {
      var m = [];
      for (var y = y0; y < Math.min(alto, y0 + g); y++) {
        for (var x = x0; x < Math.min(ancho, x0 + g); x++) {
          var v = datos[y * ancho + x];
          if (v === v) m.push(v);
        }
      }
      if (!m.length) return -Infinity;   // sin medida no hay luz que cortar
      m.sort(function (a, b) { return a - b; });
      return m[m.length >> 1];
    }
    var peor = { N: -Infinity, S: -Infinity, E: -Infinity, O: -Infinity }, t;
    for (t = 0; t < ancho; t += g) {
      peor.S = Math.max(peor.S, mediana(t, 0));
      peor.N = Math.max(peor.N, mediana(t, alto - g));
    }
    for (t = 0; t < alto; t += g) {
      peor.E = Math.max(peor.E, mediana(0, t));
      peor.O = Math.max(peor.O, mediana(ancho - g, t));
    }
    var llega = peor.N < suelo && peor.S < suelo && peor.E < suelo && peor.O < suelo;
    return { llega: llega, suelo: suelo, peor: peor };
  }

  /* Ruido del parche: σ robusta (MAD·1,4826) del mismo borde del que sale el
     cielo. Robusta y no desviación típica porque en el borde también hay
     estrellas, y una sola brillante dispararía la σ. En M51 sale 17 DN, contra
     los ~5 DN que le queda de galaxia a 6′ del centro. */
  function ps1SigmaCielo(datos, ancho, alto, cielo) {
    var m = [], x, y;
    var grosor = Math.max(1, Math.round(Math.min(ancho, alto) * 0.06));
    for (y = 0; y < alto; y++) {
      var borde = (y < grosor || y >= alto - grosor);
      for (x = 0; x < ancho; x++) {
        if (!borde && x >= grosor && x < ancho - grosor) continue;
        var v = datos[y * ancho + x];
        if (v === v) m.push(Math.abs(v - cielo));
      }
    }
    if (!m.length) return 0;
    m.sort(function (a, b) { return a - b; });
    return 1.4826 * m[m.length >> 1];
  }

  /* Radio de máscara de una estrella, en ″: crece con lo brillante que SEA, no con
     el equipo, acotado entre el seeing y mascaraMaxAs. Antes se medía contra la
     magnitud límite del equipo, porque solo se enmascaraba lo que el render iba a
     pintar; desde la máscara total (ver ps1EstrellasEnPixeles) el equipo ya no
     entra, y el mismo parche vale para cualquier ocular.

     Crece GEOMÉTRICAMENTE, no lineal: el ala de una PSF va como r^-3, así que el
     radio donde el perfil cruza el mismo umbral se ensancha 10^(0,4/3) ≈ 1,35 por
     magnitud. Con la ley lineal de antes (0,6″/mag) la máscara se quedaba dentro
     del ala de las estrellas medianas y el relleno tomaba su mediana justo del
     ala: quedaba un disco apagado rodeado del anillo brillante que sobraba —el
     «halo con hueco» que se vio en el simulador el 12-ago-2026—.

     La FORMA está medida, no supuesta: apilando 19031 estrellas de 33 parches
     de PS1 y restando un testigo del mismo radio galactocéntrico, el radio de
     contaminación crece ×1,36 por magnitud (α = 2,98 contra el 3 de la ley).
     Lo que estaba mal era el tope: con 25″ la ley se cortaba en g≈11,6, y de
     ahí para arriba las medidas piden 35–37″ (g 10–12) y 48″ para la única de
     g=8,5 del muestreo. 60″ cubre todo lo medido; por encima ya es
     extrapolación y se corta. Subir a 90″ no cambió nada medible ni siquiera
     en el parche que tiene la estrella más brillante
     (.scratch/alas-brillantes/INFORME.md). */
  function ps1RadioMascaraAs(g) {
    var r = PS1.seeingAs * Math.pow(10, 0.4 * (PS1.mascaraMagRef - g) / 3);
    return Math.max(PS1.seeingAs, Math.min(PS1.mascaraMaxAs, r));
  }

  /* Quita TODAS las estrellas de Gaia del campo: marca el disco de cada una y lo
     rellena, entero, con la mediana del anillo que la rodea POR FUERA de su propia
     máscara, saltándose lo enmascarado por las demás y los NaN.

     Un valor por estrella, no un degradado por píxel: el degradado tomaba la
     mediana a pocos píxeles de cada píxel tapado, o sea del ala de la estrella que
     se estaba quitando, y devolvía el borde brillante junto al centro apagado (el
     «halo con hueco»). Un disco plano se nota sobre el gradiente de la galaxia,
     pero mucho menos que ese anillo; si algún día molesta, lo que toca es
     interpolar el fondo, no volver a muestrear el ala.

     Ese disco plano solo vale mientras la galaxia apenas cambie de brillo entre
     r y 1,6r. En una máscara ancha —las de g<11, que llegan a 56″— el anillo cae
     ya en la periferia y la mediana que trae es decenas de veces más floja que
     lo que había dentro: el disco sale como un hoyo, y encima `w` se lo cree
     (la meseta pasa del umbral de anclaje, así que `w`=1 dentro y el perfil no
     puede rellenar). Medido en NGC 5055, campo/perfil dentro del disco de la
     estrella de g=9,2: 0,025. Por eso, pasado rellenoPlanoMaxAs, el disco se
     deja al nivel del cielo: el anclaje lo apaga, `w` cae a 0 dentro y lo
     rellena (1-w)·perfil, que es lo que la arquitectura ya hace con una zona
     sin información. La misma medida sube entonces a 1,000.

     El umbral está donde lo pusieron las medidas: el disco plano sale a 0,999
     de 25 a 40″ y se hunde a 0,025 a 56″. No se baja más porque el hueco tiene
     su propio precio en el borde —mientras `w` recorre la rampa hay datos a
     cero, así que el anillo queda a (1-w)·perfil y se ve—; con el umbral en la
     caja de la mezcla (25″) los discos de ~30″ de M81 salían dibujados como
     dos aros oscuros. Y por debajo de todo eso el disco plano es además el
     mejor dato local: con hueco, las máscaras de pocos píxeles se apagan
     enteras (0,245 contra 0,774 en M81) porque la caja de `w` sigue viendo
     galaxia alrededor.

     `estrellas` en píxeles del parche: [{x, y, rPx, rAs}]. Sin `rAs` (llamadas
     viejas) se usa siempre el disco plano. Devuelve una copia.

     `geo` ({afin, ba, pa, escena}) es la geometría de la galaxia, y con ella:
     — solo se elimina lo que queda FUERA de la escena difusa que se está
       reproduciendo: `escena` es la unión de elipses isofotales (μ=muEscena)
       de los componentes difusos del parche (ver ps1EscenaEnParche), y una
       fuente que cae dentro de cualquiera de ellas se conserva ENTERA. No se
       pregunta si la estrella «pertenece» físicamente al objeto —eso no se
       puede saber desde aquí—, solo si está proyectada dentro de la escena.
       Con `geo.mlim`, dentro de la escena se quita además lo que el equipo no
       ve, salvo en el centro de una galaxia (Gaia cataloga muchos núcleos como
       estrellas débiles, ADR 0070) y, en una planetaria, en el centro (ADR 0075)
       y donde no destaca sobre la nebulosa (ADR 0076). El veredicto es de
       ps1SeConserva. Vale igual para el de una COMPAÑERA catalogada
       (NGC 5195 sobre el parche de M51), sin condiciones por nombre de
       objeto. La decisión es por fuente y
       determinista: radio elíptico ≤ r25, en ″ del cielo, a cualquier
       resolución.
     — el relleno estrecho deja de ser plano: mediana por banda de ISOFOTA
       elíptica (b/a y PA del catálogo, bandas de 1 px de radio elíptico), que
       es el fondo galáctico local de verdad; el plano hundía el bulbo al nivel
       del anillo exterior. El disco ancho (rAs > rellenoPlanoMaxAs) se sigue
       dejando al cielo: esa arquitectura está medida aparte (ver arriba).
     Sin `geo` (llamadas viejas y tests sintéticos): sin protección y relleno
     plano, como siempre. Sin `geo.escena` pero con `afin`: relleno por
     isofotas, sin protección (la escena la construye quien conoce el campo). */
  function ps1QuitarEstrellas(datos, ancho, alto, estrellas, geo) {
    if (!estrellas || !estrellas.length) return datos;
    var a = geo && geo.afin, esc = a ? 1 / Math.hypot(a.xn, a.yn) : 0;
    var escena = (geo && geo.escena && geo.escena.length) ? geo.escena : null;
    var mascara = new Uint8Array(datos.length), quitar = [], huecos = [], i, e, x, y, cielo = null;
    // Planetarias de la escena y sus píxeles por rellenar del borde hacia dentro (ADR 0075).
    var planetarias = (a && escena) ? escena.filter(function (c) { return c.planetaria; }) : [], adentro = null;
    /* Veredicto de mordida, ANTES de marcar: cuánto tapan los discos anchos a
       cada componente de borde real (ps1CoberturaMordida). Por encima del umbral
       el componente queda `pisada` y su elipse entera pasa a NaN al final; por
       debajo queda PROTEGIDO y el disco ancho se recorta en su borde. Una máscara
       que nace FUERA de la escena no borra píxeles que están DENTRO de ella: es
       el mismo principio que conserva entera a la fuente de dentro (abajo), y ahí
       la imagen manda porque el objeto es mucho más brillante que el ala de la
       estrella a esa distancia (el radio de máscara está anclado al fondo del
       stack, no al brillo local). Las máscaras ESTRECHAS sí siguen entrando: su
       relleno por isofotas no borra el objeto, lo cose. */
    var compactas = null, protegidas = null;
    if (a && escena) {
      var cob = ps1CoberturaMordida(estrellas, a, escena);
      for (i = 0; i < escena.length; i++) {
        if (!escena[i].compacta) continue;
        (compactas || (compactas = [])).push(escena[i]);
        // Se queda puesta: ps1SeConserva la lee también desde la capa de estrellas.
        escena[i].pisada = cob[i] >= PS1.mordidaCobMin;
        if (!escena[i].pisada && cob[i] > 0) (protegidas || (protegidas = [])).push(escena[i]);
      }
    }
    if (planetarias.length) {
      cielo = ps1Cielo(datos, ancho, alto);
      estrellas.forEach(function (f) { f.tenue = ps1FuenteEnEscena(planetarias, a, f.x, f.y) && ps1Tenue(datos, ancho, alto, f, esc, cielo); });
    }
    for (i = 0; i < estrellas.length; i++) {
      e = estrellas[i];
      if (a && escena) {
        /* Dentro de la escena se conserva entera… salvo que el EQUIPO no la
           vea: una fuente más débil que la magnitud límite es, fuera del
           recorte, niebla sub-mlim (ADR 0022), y dentro no puede ser un punto
           brillante solo porque la imagen la traiga. Medido en NGC 6888 a 457
           mm · 100× (harness_costura_parche.js): 30 estrellas/arcmin² dentro
           del parche contra 1,1 fuera, o sea la costura de #210. El centro
           de una galaxia o de una planetaria no se borra (#869, #898). Sin `mlim` (tests
           sintéticos, golden) todo se conserva como antes. */
        if (ps1SeConserva(escena, a, e, geo.mlim)) { huecos.push(e); continue; }
        // La débil de dentro se rellena con su anillo local, no con la isofota del objeto.
        if (ps1FuenteEnEscena(escena, a, e.x, e.y)) e.debil = true;
        if (planetarias.length && ps1FuenteEnEscena(planetarias, a, e.x, e.y)) {
          e.adentro = true;
          adentro = adentro || new Uint8Array(datos.length);
        }
      }
      quitar.push(e);
      var r = Math.max(1, e.rPx), r2 = r * r;
      var recorta = protegidas && e.rAs > PS1.rellenoPlanoMaxAs;
      for (y = Math.max(0, Math.floor(e.y - r)); y <= Math.min(alto - 1, Math.ceil(e.y + r)); y++) {
        for (x = Math.max(0, Math.floor(e.x - r)); x <= Math.min(ancho - 1, Math.ceil(e.x + r)); x++) {
          var dx = x - e.x, dy = y - e.y;
          if (dx * dx + dy * dy > r2) continue;
          if (recorta && ps1PuntoEnCompacta(protegidas, a, x, y)) continue;
          if (e.adentro && ps1EnCentro(planetarias, a, x, y)) continue;   // el disco de otra de dentro no borra la central
          mascara[y * ancho + x] = 1;
          if (e.adentro) adentro[y * ancho + x] = 1;
        }
      }
    }
    /* Isofotas: banda = radio elíptico redondeado a píxeles, mediana de lo no
       enmascarado (mín. 8 muestras, como ps1FondoAlrededor). El radio elíptico
       sale del afín inverso, así que respeta el giro de la skycell. */
    var isofotas = null, banda = null;
    if (a) {
      var ba = (geo.ba > 0 && geo.ba <= 1) ? geo.ba : 1;
      var paR = (geo.pa || 0) * Math.PI / 180, sinPA = Math.sin(paR), cosPA = Math.cos(paR);
      banda = function (px, py) {
        var dx = px - a.cx, dy = py - a.cy;
        var este = a.ex * dx + a.ey * dy, norte = a.nx * dx + a.ny * dy;
        var u = este * sinPA + norte * cosPA, v = -este * cosPA + norte * sinPA;
        return Math.round(Math.hypot(u, v / ba) / esc);
      };
      var muestras = [];
      for (y = 0; y < alto; y++) {
        for (x = 0; x < ancho; x++) {
          i = y * ancho + x;
          if (mascara[i]) continue;
          var vM = datos[i];
          if (vM !== vM) continue;
          var bM = banda(x, y);
          (muestras[bM] || (muestras[bM] = [])).push(vM);
        }
      }
      isofotas = muestras.map(function (m) {
        if (!m || m.length < 8) return null;
        return Float64Array.from(m).sort()[m.length >> 1];   // sin comparador: 4 M de píxeles, y se pasa dos veces (#915)
      });
    }
    var out = Float32Array.from ? Float32Array.from(datos) : new Float32Array(datos);
    for (i = 0; i < quitar.length; i++) {
      e = quitar[i];
      if (e.adentro) continue;                             // ps1RellenoHaciaDentro, abajo
      var rE = Math.max(1, e.rPx), fondo = null, ancha = e.rAs > PS1.rellenoPlanoMaxAs;
      if (ancha) {                                         // disco ancho: ausencia, que la rellene el perfil
        if (cielo == null) cielo = ps1Cielo(datos, ancho, alto);
        fondo = cielo;
      } else if (!isofotas || e.debil) {
        /* La débil de dentro de la escena: la banda isofotal es el fondo del
           objeto ENTERO a ese radio, que en una nebulosa filamentosa no dice
           nada del filamento local; el anillo inmediato sí. */
        fondo = ps1FondoAlrededor(datos, mascara, ancho, alto, e.x, e.y, rE);
        if (fondo == null) continue;                       // sin muestras limpias: mejor dejarlo como está
      }
      var rE2 = rE * rE;
      for (y = Math.max(0, Math.floor(e.y - rE)); y <= Math.min(alto - 1, Math.ceil(e.y + rE)); y++) {
        for (x = Math.max(0, Math.floor(e.x - rE)); x <= Math.min(ancho - 1, Math.ceil(e.x + rE)); x++) {
          var ex = x - e.x, ey = y - e.y;
          if (ex * ex + ey * ey > rE2) continue;
          var j = y * ancho + x;
          if (!mascara[j]) continue;
          var v = fondo;
          if (v == null) {                                 // disco estrecho con isofotas
            var b = banda(x, y);
            v = isofotas[b];
            // banda sin muestras (borde, campo cargado): la vecina más próxima
            for (var k = 1; v == null && k < 8; k++) v = isofotas[b + k] != null ? isofotas[b + k] : isofotas[b - k];
            if (v == null) continue;
          }
          out[j] = v;
        }
      }
    }
    if (adentro) ps1RellenoHaciaDentro(out, ancho, alto, adentro);
    // Lo protegido del centro de una planetaria tampoco se queda sin dato.
    for (i = 0; i < planetarias.length; i++) huecos.push({ x: planetarias[i].cx, y: planetarias[i].cy, rPx: Math.min(PS1.centroGalaxiaAs, planetarias[i].r25As) / esc });
    if (huecos.length) ps1RellenoHuecosLocal(out, ancho, alto, huecos);
    /* Compacta pisada por un disco ancho: su elipse entera a NaN, DESPUÉS de
       todos los rellenos (incluido el de huecos de fuentes conservadas: aquí
       también su fuente queda dentro del modelo). El pintado la cubre con
       (1−w)·perfil, vecino a vecino con wv=0: el objeto completo, de una
       pieza. Dos reglas juntas: la del anclaje (ps1AnclarACatalogo) —un 0 donde
       no hay medida es una medida falsa que bloquea el relleno: la caja de
       ps1PesoImagen a caballo del borde mantiene w alto y w·0 + (1−w)·perfil
       deja un anillo oscuro— y la de ADR 0013 —la fila de catálogo ES el
       modelo—: con la mayor parte del objeto bajo una máscara de saturación, lo
       que queda de imagen es un remiendo (creciente contaminado por el ala de la
       estrella + muescas de cielo), y coserlo pinta un objeto partido; el perfil
       entero pinta UNO. Eso vale cuando la máscara tapa DE VERDAD el objeto: por
       debajo de mordidaCobMin el remiendo no existe porque la máscara ni siquiera
       entra (se recorta en el borde, ver el marcado arriba). Solo compactas: el
       resto del disco ancho sigue al cielo, que es la arquitectura medida de las
       galaxias (M81/NGC 5055).
       Y si TODA la escena del parche son compactas pisadas, la imagen ENTERA
       pasa a ausencia. No es cosmética: el anclaje reparte la luz del catálogo
       entre lo que queda encendido, y con el objeto en NaN ese presupuesto se
       lo lleva el ala de la estrella más allá del tope de su máscara
       (mascaraMaxAs es extrapolación cortada, no el fin del ala: la ley sin
       tope da 226″ para g=4,7) — motitas brillantes con la luz de la nebulosa.
       La estrella la pinta la capa de estrellas (glow y spikes); aquí no queda
       nada legítimo que conservar. Con componentes no pisados (una galaxia
       vecina) no se toca: solo caen sus elipses pisadas. */
    if (compactas) {
      var pisadas = 0;
      for (i = 0; i < compactas.length; i++) if (compactas[i].pisada) pisadas++;
      if (pisadas && escena && pisadas === escena.length) {
        for (i = 0; i < out.length; i++) out[i] = NaN;
        return out;
      }
      for (i = 0; i < compactas.length; i++) {
        var cp = compactas[i];
        if (!cp.pisada) continue;
        var rPxE = cp.r25As / esc;
        var yA = Math.max(0, Math.floor(cp.cy - rPxE)), yB = Math.min(alto - 1, Math.ceil(cp.cy + rPxE));
        var xA = Math.max(0, Math.floor(cp.cx - rPxE)), xB = Math.min(ancho - 1, Math.ceil(cp.cx + rPxE));
        for (y = yA; y <= yB; y++) {
          for (x = xA; x <= xB; x++) {
            var dxp = x - cp.cx, dyp = y - cp.cy;
            var esteP = a.ex * dxp + a.ey * dyp, norteP = a.nx * dxp + a.ny * dyp;
            if (ps1RadioEje(cp.cos, cp.sin, norteP, esteP, cp.ba) <= cp.r25As) out[y * ancho + x] = NaN;
          }
        }
      }
    }
    return out;
  }

  /* Una fuente conservada por escena ([[ps1FuenteEnEscena]]) mantiene sus
     píxeles reales, pero si su núcleo estaba saturado en el stack de PS1 esos
     píxeles son NaN (ver huecos-ps1-son-estrellas-saturadas): sin este relleno
     llegan así hasta ps1PintarParche, que los trata como ausencia y los cubre
     con el perfil de la galaxia —casi 0 lejos del centro—, y sale un agujero
     negro con la forma exacta de la máscara de saturación.
     Dilatación local (máximo de los 8 vecinos, expandiendo desde el borde del
     hueco): a diferencia del relleno por isofotas de arriba, aquí NO hay que
     estimar el fondo de la galaxia sino la propia estrella, así que se usa su
     entorno inmediato, no un anillo lejano (ese error ya se midió una vez,
     ver [[huecos-ps1-son-estrellas-saturadas]]). Acotado al recuadro de cada
     fuente: no toca nada fuera de su hueco. */
  function ps1RellenoHuecosLocal(out, ancho, alto, huecos) {
    for (var i = 0; i < huecos.length; i++) {
      var e = huecos[i], r = Math.max(1, e.rPx);
      var x0 = Math.max(0, Math.floor(e.x - r - 1)), x1 = Math.min(ancho - 1, Math.ceil(e.x + r + 1));
      var y0 = Math.max(0, Math.floor(e.y - r - 1)), y1 = Math.min(alto - 1, Math.ceil(e.y + r + 1));
      for (var pasada = 0; pasada < r + 2; pasada++) {
        var cambio = false;
        for (var y = y0; y <= y1; y++) {
          for (var x = x0; x <= x1; x++) {
            var j = y * ancho + x;
            if (out[j] === out[j]) continue;             // ya tiene valor
            var mejor = -Infinity, hay = false;
            for (var dy = -1; dy <= 1; dy++) {
              for (var dx = -1; dx <= 1; dx++) {
                if (!dx && !dy) continue;
                var yy = y + dy, xx = x + dx;
                if (yy < y0 || yy > y1 || xx < x0 || xx > x1) continue;
                var v = out[yy * ancho + xx];
                if (v === v && v > mejor) { mejor = v; hay = true; }
              }
            }
            if (hay) { out[j] = mejor; cambio = true; }
          }
        }
        if (!cambio) break;
      }
    }
  }

  /* Rellena los píxeles marcados en `faltan` del borde hacia dentro, como maskfill
     (arXiv:2312.03064, ADR 0075): en cada pasada, los que tocan uno conocido toman
     la mediana de los conocidos de su ventana de 3×3, con los valores del principio
     de la pasada. Al acabar, una media de 3×3 solo sobre lo rellenado. A diferencia
     del valor plano de ps1FondoAlrededor, sigue la pendiente de la nebulosa. Lo que
     no toca nada conocido se queda como venía. */
  function ps1RellenoHaciaDentro(out, ancho, alto, faltan) {
    var quedan = [], hechos = [], i;
    function vecinos(j, vale) {
      var x = j % ancho, y = (j - x) / ancho, m = [];
      for (var yy = Math.max(0, y - 1); yy <= Math.min(alto - 1, y + 1); yy++) {
        for (var xx = Math.max(0, x - 1); xx <= Math.min(ancho - 1, x + 1); xx++) {
          var k = yy * ancho + xx;
          if (out[k] === out[k] && vale(k)) m.push(out[k]);
        }
      }
      return m;
    }
    function conocido(k) { return !faltan[k]; }
    function escribe(par) { out[par[0]] = par[1]; }
    for (i = 0; i < faltan.length; i++) if (faltan[i]) quedan.push(i);
    while (quedan.length) {
      var pasada = [], siguen = [];
      for (i = 0; i < quedan.length; i++) {
        var m = vecinos(quedan[i], conocido);
        if (!m.length) { siguen.push(quedan[i]); continue; }
        m.sort(function (p, q) { return p - q; });
        pasada.push([quedan[i], m[m.length >> 1]]);
      }
      if (!pasada.length) break;
      pasada.forEach(function (par) { escribe(par); faltan[par[0]] = 0; hechos.push(par[0]); });
      quedan = siguen;
    }
    hechos.map(function (j) {
      var m = vecinos(j, conocido);
      return [j, m.reduce(function (s, v) { return s + v; }, 0) / m.length];
    }).forEach(escribe);
  }

  /* Mediana del anillo [r, 1,6r] alrededor de (x,y), saltándose lo enmascarado y
     los NaN. Se ensancha hasta encontrar muestras (una estrella pegada a otra
     puede tener el primer anillo entero dentro de la máscara vecina) y devuelve
     null si no encuentra ninguna. */
  function ps1FondoAlrededor(datos, mascara, ancho, alto, x, y, r) {
    for (var k = 0; k < 4; k++) {
      var rIn = r * Math.pow(1.6, k), rOut = rIn * 1.6, m = [], dx, dy;
      for (dy = -Math.ceil(rOut); dy <= Math.ceil(rOut); dy++) {
        var yy = Math.round(y + dy); if (yy < 0 || yy >= alto) continue;
        for (dx = -Math.ceil(rOut); dx <= Math.ceil(rOut); dx++) {
          var xx = Math.round(x + dx); if (xx < 0 || xx >= ancho) continue;
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < rIn || d > rOut) continue;
          var i = yy * ancho + xx;
          if (mascara[i]) continue;
          var v = datos[i];
          if (v === v) m.push(v);
        }
      }
      if (m.length >= 8) { m.sort(function (a, b) { return a - b; }); return m[m.length >> 1]; }
    }
    return null;
  }

  /* ── Fracción de luz dentro del parche (corrección del anclaje) ──
     Para un perfil de Sérsic, la luz dentro de un radio R es la gamma incompleta
     regularizada P(2n, b_n·(R/r_e)^(1/n)). Con lado = 6·r_e sale ~0,94 para un
     disco exponencial; con el tope de 20′ sobre M31 baja al 40–60 %, y ahí el
     nivel pasa a ser una extrapolación, no una medida (riesgo escrito en la 03).
     ponytail: un solo Sérsic con la `n` del disco. El catálogo trae B/T pero no el
     r_e del bulbo, así que un modelo de dos componentes tendría que inventárselo. */
  function ps1BSersic(n) {
    return 2 * n - 1 / 3 + 4 / (405 * n) + 46 / (25515 * n * n);
  }
  /* ln Γ(x) (Lanczos) y P(a,x) por serie/fracción continua, como el gammp clásico. */
  function lnGamma(x) {
    var c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
             -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
    var y = x, tmp = x + 5.5, ser = 1.000000000190015;
    tmp -= (x + 0.5) * Math.log(tmp);
    for (var j = 0; j < 6; j++) ser += c[j] / ++y;
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }
  function gammaP(a, x) {
    if (!(x > 0) || !(a > 0)) return 0;
    var i;
    if (x < a + 1) {                                   // serie
      var ap = a, suma = 1 / a, del = suma;
      for (i = 0; i < 300; i++) {
        ap++; del *= x / ap; suma += del;
        if (Math.abs(del) < Math.abs(suma) * 1e-12) break;
      }
      return suma * Math.exp(-x + a * Math.log(x) - lnGamma(a));
    }
    var b = x + 1 - a, c = 1e300, d = 1 / b, h = d;    // fracción continua → Q(a,x)
    for (i = 1; i <= 300; i++) {
      var an = -i * (i - a);
      b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
      c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
      d = 1 / d;
      var delta = d * c; h *= delta;
      if (Math.abs(delta - 1) < 1e-12) break;
    }
    return 1 - Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
  }
  function ps1FraccionLuz(n, radioEnRe) {
    var nn = (n > 0.1) ? n : 1;
    if (!(radioEnRe > 0)) return 0;
    return Math.min(1, gammaP(2 * nn, ps1BSersic(nn) * Math.pow(radioEnRe, 1 / nn)));
  }

  /* ── Halo extrapolado: el perfil del catálogo más allá de la imagen ──────────
     La imagen de PS1 se acaba donde se acaba su señal (μ≈25 en el mejor caso, y
     antes si el parche es chico). El disco NO se acaba ahí: solo cae por debajo
     del ruido del stack. Aquí se sigue el perfil hasta PS1.muHalo.

     El perfil NO se ajusta a los píxeles: ya viene ajustado en el catálogo. Las
     columnas r_e, b/a, PA, n y B/T salen de gen_galaxias.py, que toma r_e del
     RC3 —medido, o el semieje por la mediana de su tipo— y reparte la luz entre
     bulbo (n=4, r_e·0,2) y disco (n del tipo). Reproducir aquí ESE MISMO modelo
     (`perfil_total` del generador) es lo consistente: un ajuste propio a las
     alas ruidosas del parche daría un perfil distinto del que ya ancla el nivel
     en ps1AnclarACatalogo, y las dos capas dejarían de casar. */
  var PS1_RE_BULBO = 0.2, PS1_Q_BULBO_MIN = 0.6;   // = RE_BULBO_REL / Q_BULBO_MIN del generador

  // Integral del perfil: L_total = I_e · r_e² · factor · (b/a). En logaritmos,
  // que e^b y b^-2n se desbordan por separado para n grande.
  function ps1FactorLuz(n) {
    var b = ps1BSersic(n);
    return 2 * Math.PI * n * Math.exp(b + lnGamma(2 * n) - 2 * n * Math.log(b));
  }

  /* Radio (″, sobre el SEMIEJE MAYOR) al que una componente cae a un brillo
     superficial dado. 0 si ni en el centro llega: ahí brilla Ie·e^b, y con eso
     x > 0. Comparar Ie daba 0 a galaxias tenues que sí llegan (#896). */
  function ps1RadioIsofota(c, mu) {
    var I = Math.pow(10, -0.4 * mu);
    var x = 1 + Math.log(c.Ie / I) / c.b;
    return x > 0 ? c.re * Math.pow(x, c.n) : 0;
  }

  /* Componentes del modelo de una galaxia: cada una con su I_e (flujo por
     arcsec²), r_e (semieje MAYOR, ″), n, razón de ejes y el radio —también sobre
     el semieje mayor— al que su brillo cae a PS1.muHalo.
     gal: {magV, reArcsec, n, ba, bt}. Devuelve [] si falta el dato mínimo. */
  function ps1ComponentesSersic(gal) {
    var re = gal.reArcsec, q = (gal.ba > 0 && gal.ba <= 1) ? gal.ba : 1;
    if (!(re > 0) || !(gal.magV > 0)) return [];
    var Ftot = Math.pow(10, -0.4 * gal.magV);
    var bt = (gal.bt >= 0 && gal.bt <= 1) ? gal.bt : 0;
    var out = [];
    function comp(frac, reC, nC, qC) {
      if (!(frac > 0)) return;
      var Ie = Ftot * frac / (reC * reC * ps1FactorLuz(nC) * qC);
      var c = { Ie: Ie, re: reC, n: nC, b: ps1BSersic(nC), q: qC };
      c.rMax = ps1RadioIsofota(c, PS1.muHalo);
      if (c.rMax > 0) out.push(c);                     // 0: ni en el centro llega al umbral
    }
    comp(1 - bt, re, (gal.n > 0.1) ? gal.n : 1, q);
    comp(bt, re * PS1_RE_BULBO, 4, Math.max(q, PS1_Q_BULBO_MIN));
    return out;
  }

  /* Flujo por arcsec² del modelo en un punto, dado en desplazamientos NORTE/ESTE
     (″) respecto al centro de la galaxia. Cada componente se evalúa en SU radio
     sobre el semieje mayor: el punto se lleva al eje mayor (PA, medido del norte
     hacia el este) y el eje menor se estira por 1/q. */
  /* Radio del punto sobre el SEMIEJE MAYOR (″), con el seno y el coseno del PA ya
     calculados por quien recorre el bucle: el eje menor se estira por 1/q. */
  function ps1RadioEje(cs, sn, norte, este, q) {
    var eje = norte * cs + este * sn, tra = -norte * sn + este * cs;
    return Math.sqrt(eje * eje + (tra / q) * (tra / q));
  }

  function ps1FlujoModelo(comps, pa, norte, este) {
    var a = pa * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), F = 0;
    for (var i = 0; i < comps.length; i++) {
      var c = comps[i], r = ps1RadioEje(cs, sn, norte, este, c.q);
      if (r > c.rMax) continue;
      F += c.Ie * Math.exp(-c.b * (Math.pow(r / c.re, 1 / c.n) - 1));
    }
    return F;
  }

  /* ── Mezcla de imagen y perfil ───────────────────────────────────────────────
     `w` = fracción de píxeles con señal en una caja de PS1.mezclaCajaAs,
     saturada con un smoothstep en PS1.mezclaW0: 0 donde la imagen no trae nada,
     1 donde la vecindad ya está medida, y un tránsito continuo y derivable en
     medio. NO es una relación señal-ruido ni una confianza estadística: es una
     heurística de PRESENCIA DE INFORMACIÓN. Quien quiera convertirla en S/N
     tiene que recalibrarla antes.

     Sustituye a `f = max(imagen, perfil)`, que quedó descartada: medido sobre el
     parche real de M51 (13-ago-2026), el perfil ganaba en el 70-95 % de los
     píxeles desde 0,3 r_e —un perfil liso vale la MEDIA azimutal y en una
     galaxia con brazos la mayoría de los píxeles están por debajo de la media—,
     enterraba la morfología bajo un óvalo liso y metía el 154,6 % de la luz del
     catálogo cuando el anclaje ya la había cerrado en el 96,1 %. El moteado del
     borde que en su día hundió la regla anterior («perfil solo donde la imagen
     es cero») lo arregla el peso continuo, no el máximo. */
  function ps1PesoImagen(datos, ancho, alto, escalaAs) {
    var rad = Math.max(1, Math.round(PS1.mezclaCajaAs / (escalaAs > 0 ? escalaAs : 1) / 2));
    var señal = new Float32Array(datos.length), i;
    for (i = 0; i < datos.length; i++) señal[i] = datos[i] > 0 ? 1 : 0;
    var w = ps1CajaSeparable(señal, ancho, alto, rad), w0 = PS1.mezclaW0;
    for (i = 0; i < w.length; i++) {
      var t = w[i] / w0;
      t = t > 1 ? 1 : (t > 0 ? t : 0);
      w[i] = t * t * (3 - 2 * t);
    }
    return w;
  }

  /* SOPORTE LOCAL de la señal medida: el brillo medio de la imagen en la MISMA
     vecindad con la que ps1PesoImagen decide si la imagen trae información
     (PS1.mezclaCajaAs), pero sobre el flujo en vez de sobre la presencia. No es
     una escala nueva ni un parámetro nuevo: es la vecindad que el pipeline ya
     usa para hablar de «lo que hay alrededor de este píxel».
     Para qué: la rampa de opacidad es la ley de DETECCIÓN, y el ojo no detecta
     píxeles sueltos del lienzo sino estructura con extensión. Alimentarla con el
     flujo puntual hace que dentro de una misma estructura, y en pocos píxeles,
     un brazo salga con op = 1 y el interbrazo de al lado con op ≈ 0.
     La ausencia (NaN) no da soporte: entra como 0, igual que en ps1PesoImagen, y
     el píxel se queda con su rampa de siempre. */
  function ps1SoporteLocal(datos, ancho, alto, escalaAs) {
    var rad = Math.max(1, Math.round(PS1.mezclaCajaAs / (escalaAs > 0 ? escalaAs : 1) / 2));
    var f = new Float32Array(datos.length);
    for (var i = 0; i < datos.length; i++) f[i] = datos[i] > 0 ? datos[i] : 0;
    return ps1CajaSeparable(f, ancho, alto, rad);
  }

  // Media en una caja de (2·rad+1)², separable y por sumas corridas.
  function ps1CajaSeparable(datos, ancho, alto, rad) {
    var tmp = new Float32Array(datos.length), out = new Float32Array(datos.length), x, y, i;
    for (y = 0; y < alto; y++) {
      var acc = 0, n = 0;
      for (x = -rad; x <= rad; x++) { i = Math.min(ancho - 1, Math.max(0, x)); acc += datos[y * ancho + i]; n++; }
      for (x = 0; x < ancho; x++) {
        tmp[y * ancho + x] = acc / n;
        var sale = Math.min(ancho - 1, Math.max(0, x - rad));
        var entra = Math.min(ancho - 1, Math.max(0, x + rad + 1));
        acc += datos[y * ancho + entra] - datos[y * ancho + sale];
      }
    }
    for (x = 0; x < ancho; x++) {
      var acc2 = 0, n2 = 0;
      for (y = -rad; y <= rad; y++) { i = Math.min(alto - 1, Math.max(0, y)); acc2 += tmp[i * ancho + x]; n2++; }
      for (y = 0; y < alto; y++) {
        out[y * ancho + x] = acc2 / n2;
        var sale2 = Math.min(alto - 1, Math.max(0, y - rad));
        var entra2 = Math.min(alto - 1, Math.max(0, y + rad + 1));
        acc2 += tmp[entra2 * ancho + x] - tmp[sale2 * ancho + x];
      }
    }
    return out;
  }

  /* Factor que devuelve el presupuesto de luz a su sitio. La mezcla
     `w·s·imagen + (1−w)·perfil` mete luz de modelo donde la imagen no llega, y
     el anclaje ya había fijado la luz del parche a la magnitud del catálogo, así
     que sin `s` el objeto emitiría de más. `s` se resuelve para que la suma de
     la mezcla sobre el parche sea exactamente la de la imagen anclada: el
     presupuesto lo pone el catálogo y ninguna componente lo amplía por su cuenta.
     Devuelve 1 si no hay perfil o no hay imagen que repartir. */
  function ps1EscalaMezcla(datos, w, perfil) {
    var objetivo = 0, Iw = 0, Ip = 0, i;
    for (i = 0; i < datos.length; i++) {
      var v = datos[i];
      // La ausencia (NaN, ver ps1AnclarACatalogo) queda fuera del presupuesto
      // por completo: ni aporta objetivo ni cuenta su relleno de perfil. Sin
      // este salto un solo NaN dejaba la suma en NaN y s caía al respaldo 1.
      if (v !== v) continue;
      objetivo += v;
      Iw += w[i] * v;
      Ip += (1 - w[i]) * perfil[i];
    }
    if (!(Iw > 0)) return 1;
    var s = (objetivo - Ip) / Iw;
    return s > 0 ? s : 0;
  }

  /* El perfil del catálogo muestreado en la retícula del parche, que es donde se
     mide el presupuesto (ps1EscalaMezcla). La retícula no está al norte: `a` es
     la afín del parche (ps1AfinParche) y es ella quien dice hacia dónde caen el
     norte y el este en cada píxel. */
  function ps1PerfilEnParche(comps, pa, ancho, alto, a) {
    var out = new Float32Array(ancho * alto);
    for (var y = 0; y < alto; y++) {
      var dy = y - a.cy;
      for (var x = 0; x < ancho; x++) {
        var dx = x - a.cx;
        out[y * ancho + x] = ps1FlujoModelo(comps, pa,
          a.nx * dx + a.ny * dy, a.ex * dx + a.ey * dy);
      }
    }
    return out;
  }

  /* Diámetro intrínseco del objeto para la ley H2c: 2·r(μ=25) del modelo del
     catálogo, en MINUTOS DE ARCO y CIRCULARIZADO por √(b/a) —la detección
     integra área, no semieje—. r(μ25) se toma como el mayor de los radios
     isofotales de las componentes: en el cruce de μ=25 domina una sola (el
     disco) y la analítica de ps1RadioIsofota ya lo resuelve exacto; la suma
     solo lo movería un pelo hacia fuera, y ±40 % de θint son ±0,05 dex de
     umbral (medido en scripts/harness_h2c_anclaje_render.js, M104). */
  function ps1ThetaIntArcmin(comps, ba) {
    var e = ps1EjesArcmin(comps || [], ba);   // los MISMOS ejes que decide el halo
    return Math.sqrt(e.a * e.b);              // = 2·r(μ25)/60·√(b/a)
  }

  // Radio (″, semieje mayor) que abarca todo el halo extrapolado.
  function ps1RadioHaloAs(comps) {
    var r = 0;
    for (var i = 0; i < comps.length; i++) if (comps[i].rMax > r) r = comps[i].rMax;
    return r;
  }

  /* ── Índice de Sérsic MEDIDO: el que decide la puerta ───────────────────────
     El `n` de la columna 9 NO es una medida: gen_galaxias.py lo saca del tipo de
     Hubble y solo vale 1 o 4. Vale para el perfil —reparte la luz con él— pero
     no para decidir si una galaxia es tendida o concentrada, que es lo que la
     puerta pregunta.
     Primero manda el n AJUSTADO de S4G (columna 12; 617 de las 1295 filas). Donde
     no lo hay, se mide en la propia imagen de PS1 por CONCENTRACIÓN: los radios
     que encierran el 50 % y el 90 % de la luz dentro de la apertura, y el n del
     Sérsic que daría esa misma razón. En ningún caso se recae en el tipo. */

  // x tal que P(a,x) = p, por bisección: P crece con x y aquí p < P(a,xMax).
  function ps1InvGammaP(a, p, xMax) {
    var lo = 0, hi = xMax;
    for (var i = 0; i < 60; i++) {
      var med = 0.5 * (lo + hi);
      if (gammaP(a, med) < p) lo = med; else hi = med;
    }
    return 0.5 * (lo + hi);
  }

  /* Concentración r90/r50 de un Sérsic de índice n, medida DENTRO de la misma
     apertura que la imagen (semieje mayor A, en unidades de r_e). Crece con n
     —un perfil concentrado deja el 50 % de su luz mucho más adentro que el
     90 %—, así que se puede invertir. */
  function ps1ConcentracionTeorica(n, aEnRe) {
    if (!(n > 0) || !(aEnRe > 0)) return 0;
    var b = ps1BSersic(n), xA = b * Math.pow(aEnRe, 1 / n), L = gammaP(2 * n, xA);
    if (!(L > 0)) return 0;
    var x50 = ps1InvGammaP(2 * n, 0.5 * L, xA), x90 = ps1InvGammaP(2 * n, 0.9 * L, xA);
    if (!(x50 > 0)) return 0;
    return Math.pow(x90 / x50, n);
  }

  var PS1_N_MIN = 0.3, PS1_N_MAX = 8;                 // rango en el que se busca

  // n cuyo r90/r50 teórico es el medido. Fuera de rango, el extremo.
  function ps1NDeConcentracion(c, aEnRe) {
    if (!(c > 1) || !(aEnRe > 0)) return 0;
    if (c <= ps1ConcentracionTeorica(PS1_N_MIN, aEnRe)) return PS1_N_MIN;
    if (c >= ps1ConcentracionTeorica(PS1_N_MAX, aEnRe)) return PS1_N_MAX;
    var lo = PS1_N_MIN, hi = PS1_N_MAX;
    for (var i = 0; i < 40; i++) {
      var med = 0.5 * (lo + hi);
      if (ps1ConcentracionTeorica(med, aEnRe) < c) lo = med; else hi = med;
    }
    return 0.5 * (lo + hi);
  }

  /* n medido en la imagen ya anclada (curva de crecimiento en anillos elípticos
     con el PA y el b/a del catálogo).
     La apertura se queda en el menor de: el semieje de la isofota 25 y medio
     lado del parche. Pasarse del parche no añade luz pero sí radio, y eso bajaría
     el r90 y con él la n: la galaxia saldría más tendida de lo que es.
     p: {datos, ancho, alto, escalaAs}; o: {pa, ba, aArcmin (DIÁMETRO de la
     isofota 25, ′), reArcsec, ladoArcmin}. Devuelve 0 si no hay luz que medir. */
  var PS1_ANILLOS = 120;
  function ps1ConcentracionN(p, o) {
    var A = Math.min(o.aArcmin * 60 / 2, o.ladoArcmin * 60 / 2);
    if (!(A > 0) || !(o.reArcsec > 0) || !p || !p.datos) return 0;
    var q = (o.ba > 0 && o.ba <= 1) ? o.ba : 1;
    var a = (o.pa || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    var suma = new Float64Array(PS1_ANILLOS), total = 0;
    // Hacia dónde caen el norte y el este lo dice la afín del parche
    // (ps1AfinParche), que viene girada; sin ella, norte arriba y este a la
    // izquierda como siempre.
    var af = p.afin || { cx: (p.ancho - 1) / 2, cy: (p.alto - 1) / 2,
                         ex: -p.escalaAs, ey: 0, nx: 0, ny: p.escalaAs };
    for (var py = 0; py < p.alto; py++) {
      var dy = py - af.cy;
      for (var px = 0; px < p.ancho; px++) {
        var f = p.datos[py * p.ancho + px];
        if (!(f > 0)) continue;
        var dx = px - af.cx;
        var norte = af.nx * dx + af.ny * dy, este = af.ex * dx + af.ey * dy;
        var eje = norte * cs + este * sn, tra = (-norte * sn + este * cs) / q;
        var r = Math.sqrt(eje * eje + tra * tra);
        if (r >= A) continue;
        suma[Math.floor(r / A * PS1_ANILLOS)] += f;
        total += f;
      }
    }
    if (!(total > 0)) return 0;
    function radio(frac) {
      var meta = frac * total, acum = 0;
      for (var i = 0; i < PS1_ANILLOS; i++) {
        if (acum + suma[i] >= meta) {
          var t = suma[i] > 0 ? (meta - acum) / suma[i] : 0;
          return (i + t) * A / PS1_ANILLOS;
        }
        acum += suma[i];
      }
      return A;
    }
    var r50 = radio(0.5);
    if (!(r50 > 0)) return 0;
    return ps1NDeConcentracion(radio(0.9) / r50, A / o.reArcsec);
  }

  /* ── Activación del halo: no toda galaxia lo enseña ─────────────────────────
     Extrapolar el perfil de TODAS pinta halos donde el ojo no ve ninguno. La
     que sí lo enseña es la grande y DIFUSA; una compacta se ve como la trae la
     imagen y punto. Dos condiciones, las dos obligatorias:
       A · eje MENOR de la isofota 25 > PS1.haloMenorMin (′): halo que quepa.
       B · brillo superficial medio > PS1.haloMuFijo: la galaxia es difusa.
     Las dos son propiedades del OBJETO: ni el ocular ni el cielo entran aquí. La
     difusidad de una galaxia no cambia porque el observador se vaya a un sitio
     más oscuro, así que el SQM no pinta nada en el permiso —una versión anterior
     lo metía y cerraba la puerta justo con cielo oscuro, que es cuando el halo
     se ve—. Lo que sí se mueve con el ocular es la rampa de opacidad, que va
     contra el umbral de contraste del ojo (sbUmbralContraste) y se aplica a
     TODAS las galaxias, cumplan o no estas dos condiciones.
     El índice de Sérsic MEDIDO se sigue calculando (columna 12 del catálogo, de
     S4G) y viaja en las medidas, pero NO decide: ninguna de las dos fuentes de n
     separaba los casos que el usuario quiere separados —S4G dejaba fuera a M51 y
     la concentración óptica dejaba dentro a M82—.
     Cuando no se cumplen, el parche se pinta tal cual llegó de PS1 y donde no
     hay dato queda el cielo pelado: exactamente el render de la fase 1, y sin
     recorrer un solo píxel de más. */

  /* Ejes (DIÁMETROS, ′) de la isofota de 25 mag/arcsec² del modelo. No son
     el D25 del RC3, que galaxias-datos.js no guarda: salen del perfil que se
     pinta. De mediana miden 1,25 veces el D25 en espirales e irregulares y 0,9
     en elípticas y lenticulares (#868). */
  var PS1_MU_ISOFOTA = 25.0;                          // la isofota que define D25
  function ps1EjesArcmin(comps, ba) {
    var r = 0;
    for (var i = 0; i < comps.length; i++) {
      var ri = ps1RadioIsofota(comps[i], PS1_MU_ISOFOTA);
      if (ri > r) r = ri;
    }
    var a = 2 * r / 60, q = (ba > 0 && ba <= 1) ? ba : 1;
    return { a: a, b: a * q };
  }

  /* Brillo superficial MEDIO dentro de esa isofota (mag/arcsec²):
     μ = m + 2,5·log10(π·a·b/4) + 8,89, con a y b los DIÁMETROS en minutos
     (8,89 = 2,5·log10(3600), el paso de arcmin² a arcsec²). */
  function ps1BrilloMedio(magV, aArcmin, bArcmin) {
    if (!(aArcmin > 0 && bArcmin > 0)) return Infinity;
    return magV + 2.5 * Math.log10(Math.PI * aArcmin * bArcmin / 4) + 8.89;
  }

  /* Lo que se mide UNA VEZ por galaxia: los ejes de su isofota 25, su brillo
     medio —que es lo que decide— y el índice de Sérsic medido de S4G, que viaja
     como dato pero no abre ni cierra nada. La n de la imagen (ps1ConcentracionN)
     no se calcula aquí: recorrer el parche entero para un valor que la puerta ya
     no consulta es CPU tirada. */
  function ps1MedidasHalo(gal, comps) {
    var ejes = ps1EjesArcmin(comps || [], gal.ba);
    return {
      aArcmin: ejes.a, bArcmin: ejes.b, n: gal.nMedido > 0 ? gal.nMedido : 0,
      muProm: ps1BrilloMedio(gal.magV, ejes.a, ejes.b)
    };
  }

  /* Las dos condiciones. `gal` = lo que devuelve ps1MedidasHalo, y nada más: no
     entra ningún dato del cielo ni del ocular. Sin medidas o sin ejes, false:
     antes que un halo inventado, ninguno. */
  function ps1HaloActivo(gal) {
    // Las máscaras anchas tapan al menos mordidaCobMin de una compacta (ADR 0021),
    // cuya elipse pasa entera a NaN: el relleno (1−w)·perfil es
    // OBLIGATORIO o el objeto que se está reproduciendo sale negro (ver
    // ps1MascaraMuerdeEscena). Va por encima del interruptor maestro porque no
    // es el halo voluntario que ese interruptor gobierna —extender el objeto
    // más allá de la imagen—, sino la única regla de fusión permitida: el
    // perfil rellena lo que la imagen no cubre, y aquí la imagen no cubre.
    if (gal && gal.mordida) return true;
    if (!PS1.haloExtrapolado) return false;
    if (!gal || !(gal.bArcmin > PS1.haloMenorMin) || !isFinite(gal.muProm)) return false;
    return gal.muProm > PS1.haloMuFijo;
  }

  /* Umbral de detección de Blackwell/Clark aplicado como OPACIDAD: Δ es el
     contraste en magnitudes del píxel sobre el UMBRAL (sbUmbralContraste). Por
     debajo de deltaMin el píxel es indetectable y no se pinta; a partir de
     deltaPlena se pinta entero; en medio, una potencia que desvanece sin borde
     duro. */
  function ps1Opacidad(sbPixel, sbUmbral) {
    var d = sbUmbral - sbPixel;
    if (!(d > PS1.deltaMin)) return 0;
    if (d >= PS1.deltaPlena) return 1;
    return Math.pow((d - PS1.deltaMin) / (PS1.deltaPlena - PS1.deltaMin), PS1.deltaExp);
  }

  /* Mezcla del píxel de la galaxia con el fondo de cielo, hecha sobre el FLUJO.
     La mezcla pedida es de color: nivel = (1−op)·cielo + op·galaxia. Como el
     nivel en pantalla es nivelFondo + valorDeFlujo(F) y las dos conversiones son
     inversas exactas, reescalar el flujo así deja EXACTAMENTE esa mezcla cuando
     pintarFot lo pinte, sin tener que componer RGB aparte ni tocar el resto de
     capas (el halo de un globular se sigue sumando al mismo array). */
  function ps1FlujoConOpacidad(F, op, c) {
    if (op >= 1) return F;
    if (!(op > 0) || !(F > 0)) return 0;
    return R().flujoDeValor(op * R().valorDeFlujo(F, c.Fcielo, c.rango), c.Fcielo, c.rango);
  }

  /* Convierte el parche en BRILLO SUPERFICIAL (flujo por arcsec², las mismas
     unidades que Fcielo y que el halo de King) anclando su luz total a la mag V
     del catálogo. Orden obligatorio: cielo restado y estrellas quitadas ANTES de
     integrar; anclar antes metería la luz de las estrellas en el total y apagaría
     la galaxia. Las que se quedan en la foto tampoco cuentan (#915):
     `sinEstrellas` es la misma foto sin ellas (ps1FotoSinEstrellas), en ella se
     mide la luz de la galaxia, y sale anclada en el sitio con la misma k para
     que ps1EscalaMezcla reparta también solo la galaxia. El cielo, la σ y los
     huecos siguen siendo los de `datos`.
     o: {magV, n, reArcsec, ladoArcmin, escalaAs, [cielo], [sigma], [ladoApertura],
     [sinEstrellas]};
     `cielo` y `sigma` son los del campo vecino, medidos fuera del objeto (#286),
     y van juntos o no va ninguno. `ladoApertura` (′), el lado de catálogo de un
     parche que creció (ps1LadoApertura). Devuelve Float32Array. */
  function ps1AnclarACatalogo(datos, ancho, alto, o) {
    /* El cielo y la σ se miden FUERA del objeto cuando el sidecar los trae
       (#286, ADR 0028): el marco del 6 % que lee ps1Cielo supone que el borde
       del parche es cielo, y en 35 de las 68 texturas del banco cae DENTRO del
       objeto, así que el suelo sube con el objeto mismo y lo apaga —NGC 1788,
       cuyo parche entero es nebulosa, se borraba del todo—.
       Las dos funciones del marco NO se van: son la ley de cualquier parche que
       llegue sin esos dos números —el proxy en caliente (cfg.proxyRespaldo), o
       una textura anterior a la republicación del banco—, y ahí no hay nada
       mejor que el borde. */
    var fuera = (o.sigma > 0 && typeof o.cielo === 'number' && isFinite(o.cielo));
    var cielo = fuera ? o.cielo : ps1Cielo(datos, ancho, alto);
    /* El corte va en cielo + k·σ, no en el cielo pelado. Recortando en el cielo
       solo sobrevive el ruido POSITIVO, y en un parche grande eso es un pedestal
       falso repartido por todo el campo: en M51, el 21 % del flujo integrado
       venía de donde ya no hay galaxia. Y no es solo fondo sucio —el anclaje
       reparte la luz del catálogo entre ese ruido, así que la galaxia sale más
       floja de lo que dice el catálogo—. Con k=1,5 se apaga el 60 % de los
       píxeles encendidos (casi todos ruido: en M51, del 49 % del parche al
       20 %) por un 3 % de galaxia real, que además el anclaje devuelve al
       reescalar. Por encima de k=2 ya no queda pedestal que quitar y solo se
       come disco externo. */
    var sigma = fuera ? o.sigma : ps1SigmaCielo(datos, ancho, alto, cielo);
    var suelo = cielo + PS1.kRuido * sigma;
    var corte = cielo - PS1.kAusencia * sigma;
    var neto = new Float32Array(datos.length), gal = o.sinEstrellas || neto, suma = 0, i;
    function netoDe(v) {
      /* Tres casos, no dos. Sin dato (NaN del stack) o SOBRESUSTRAÍDO (más de
         kAusencia·σ por debajo del cielo): AUSENCIA — se conserva NaN para que
         el pintado rellene con el perfil, porque un 0 aquí es una medida falsa
         que además bloquea el relleno (w sigue alto alrededor). Por debajo del
         suelo de ruido pero dentro del ruido: cero, donde la imagen no registró
         nada no se inventa luz, misma regla que flujoDePlaca. El NaN no entra
         en la suma del anclaje, igual que antes no entraba el 0. */
      if (v !== v || v < corte) return NaN;
      return v > suelo ? v - suelo : 0;
    }
    for (i = 0; i < datos.length; i++) {
      neto[i] = netoDe(datos[i]);
      if (gal !== neto) gal[i] = netoDe(gal[i]);
      if (gal[i] > 0) suma += gal[i];
    }
    /* La APERTURA del objeto (ADR 0037, #560): si el lado medido hizo crecer el
       parche (ADR 0034), `k` se mide solo en el cuadrado del lado de catálogo y
       se aplica al parche entero. Repartir la mag del catálogo entre todo el
       parche —que con el lado medido trae nebulosidad del complejo— diluía el
       núcleo: +3,3 mag/″² en NGC 1985, NGC 1788 invisible. */
    var lado = o.ladoArcmin;
    if (o.ladoApertura > 0 && o.ladoApertura < o.ladoArcmin && suma > 0) {
      var med = (o.ladoApertura * 60 / 2) / o.escalaAs;
      var cx = (ancho - 1) / 2, cy = (alto - 1) / 2, sumaAp = 0, nAp = 0, x, y;
      for (y = Math.ceil(cy - med); y <= cy + med; y++) {
        for (x = Math.ceil(cx - med); x <= cx + med; x++) {
          var w = gal[y * ancho + x];
          nAp++;
          if (w > 0) sumaAp += w;
        }
      }
      /* Una apertura casi vacía (núcleo sobresustraído, todo NaN) daría una k
         enorme aplicada al parche entero: por debajo de 0,1 veces el brillo
         medio del parche vale el parche. En el banco v3 la menor es 0,67
         (objetos más débiles que su complejo, IC 0063, IC 0444): pasan. */
      if (sumaAp > 0 && sumaAp / nAp >= 0.1 * suma / datos.length) { suma = sumaAp; lado = o.ladoApertura; }
    }
    if (!(suma > 0) || !(o.magV > 0)) return neto;
    var radioEnRe = (o.reArcsec > 0) ? (lado * 60 / 2) / o.reArcsec : Infinity;
    var frac = ps1FraccionLuz(o.n, radioEnRe);
    var Ftotal = Math.pow(10, -0.4 * o.magV) * (frac > 0.02 ? frac : 0.02);
    var areaPx = o.escalaAs * o.escalaAs;               // arcsec² por píxel del parche
    var k = Ftotal / (suma * areaPx);                   // DN → flujo por arcsec²
    for (i = 0; i < neto.length; i++) {
      neto[i] *= k;
      if (gal !== neto) gal[i] *= k;
    }
    return neto;
  }

  /* Suma el parche (flujo por arcsec²) sobre el array `difuso` de pintarFot.
     Muestreo por vecino más próximo y sin giro: con parches de pocos minutos el
     desvío TAN–lineal es de milisegundos de arco, y el giro del marco local queda
     en ~1 px en el peor caso (galaxia a 15′ del centro, δ=70°; ficha 09).

     La FILA del FITS crece hacia el NORTE y en el lienzo el norte está arriba,
     así que la fila se invierte. Sin invertirla la galaxia sale espejada en
     vertical —el brazo de arriba aparece abajo—, y con dos galaxias vecinas
     (M51 y su compañera) el espejo se ve como una copia duplicada: así se
     descubrió. La COLUMNA no se invierte: crece hacia el oeste (PC001001 = −1),
     igual que la x del lienzo.
     Donde la imagen no trae señal —fuera del parche, o dentro pero por debajo
     del suelo de ruido, que ps1AnclarACatalogo deja en cero— se pinta el HALO
     EXTRAPOLADO del perfil del catálogo (ps1ComponentesSersic), hasta
     PS1.muHalo. Solo donde la imagen no llega: donde sí hay medida, manda la
     medida, y así las bandas de polvo y los brazos no los tapa un perfil liso.

     Todo lo que sale de aquí —medido y extrapolado— pasa por el umbral de
     contraste de ps1Opacidad contra el cielo efectivo. Es lo que hace que el
     halo asome al subir aumentos, y también lo que evita un anillo en la unión:
     las dos zonas se desvanecen con la misma ley.

     parche: {datos, ancho, alto, ladoArcmin, ra, dec, comps, pa}.
     o: {ra0, dec0, arcmin, size, cielo} = el campo que se está pintando; `cielo`
     son los mismos parámetros ópticos que recibe pintarFot. */

  /* ── La PSF del telescopio sobre el parche ────────────────────────────────
     El parche de PS1 no es la galaxia: es la galaxia ya convolucionada por el
     stack de PanSTARRS. Lo que falta para que sea lo que ve un ocular es la
     DIFERENCIA entre el borrón del telescopio y el que la imagen ya trae, en
     cuadratura. Cero constantes nuevas: airyArcsec, seeingArcsec y PS1.seeingAs
     ya estaban, y radioImagenEstelar ya las combinaba para las estrellas.

     El borrón que el parche YA trae son DOS cosas: el seeing del stack y el
     propio píxel del recorte, que es una caja de escalaAs de lado. Una caja de
     lado w tiene varianza w²/12, o sea una gaussiana equivalente de FWHM
     w·2,3548/√12. Ignorar el segundo término haría que la resta en cuadratura
     diese de más y el parche saldría con MÁS borrón del que le toca. Ni 2,3548
     (FWHM→σ) ni √12 son constantes físicas: son definición y geometría.

     Si el parche ya viniera más borroso que el telescopio, θ_add sale 0 y no se
     toca nada: no se puede desconvolucionar, y fingir que sí es inventar
     resolución que no existe.

     `desenfocar` NO sirve aquí y su propio comentario lo dice: pasa por un
     canvas de 8 bits y recorta a 0–255. Esto son flujos, no grises. */
  var FWHM_A_SIGMA = 2 * Math.sqrt(2 * Math.LN2);      // 2,3548
  var CAJA_A_FWHM = FWHM_A_SIGMA / Math.sqrt(12);      // 0,6796

  function ps1ThetaAdd(aperturaMm, escalaAs) {
    var tr = 2 * R().radioImagenEstelar(aperturaMm);       // FWHM del telescopio, ″
    var ps1 = (PS1.seeingAs > 0) ? PS1.seeingAs : 0;
    var caja = (escalaAs > 0 ? escalaAs : 0) * CAJA_A_FWHM;
    var d2 = tr * tr - (ps1 * ps1 + caja * caja);
    return d2 > 0 ? Math.sqrt(d2) : 0;
  }

  /* Gaussiana separable sobre Float32. El borde se replica en vez de rellenarse
     con ceros: con ceros el perímetro del parche se oscurecería, y el borde es
     justo una de las cosas que no debe fabricar estructura.

     Los no finitos se saltan y se renormaliza por el peso que sí se usó. Pero
     además se RESTAURAN al final, y eso no es cosmética: los huecos del stack
     están en el centro de las estrellas saturadas —en NGC 205 la mediana de su
     entorno vale 12473 contra −1,06 del cielo—, así que rellenarlos con su
     propio entorno mete un 4–5 % de flujo que no está en el cielo y pinta
     puntos brillantes inventados. Con la máscara conservada el flujo se queda
     por debajo del 0,3 %. Es el mismo criterio que sigue el bucle de abajo con
     su `if (!(f > 0)) continue;`. */
  function ps1PsfParche(datos, ancho, alto, escalaAs, aperturaMm, sinRestaurar) {
    var fwhm = ps1ThetaAdd(aperturaMm, escalaAs);
    var esc = (escalaAs > 0) ? escalaAs : 1;
    var sigma = fwhm / FWHM_A_SIGMA / esc;             // px del parche
    if (!(sigma > 0.01)) return datos;                 // nada que añadir: el mismo array

    var n = datos.length, i, j, x, y, acc, w, p, val;
    var rad = Math.max(1, Math.ceil(3 * sigma)), m = 2 * rad + 1;
    var k = new Float64Array(m), s = 0;
    for (i = 0; i < m; i++) { k[i] = Math.exp(-((i - rad) * (i - rad)) / (2 * sigma * sigma)); s += k[i]; }
    for (i = 0; i < m; i++) k[i] /= s;

    var tmp = new Float32Array(n), out = new Float32Array(n);
    for (y = 0; y < alto; y++) {                       // horizontal
      for (x = 0; x < ancho; x++) {
        acc = 0; w = 0;
        for (j = 0; j < m; j++) {
          p = x + j - rad;
          if (p < 0) p = 0; else if (p >= ancho) p = ancho - 1;
          val = datos[y * ancho + p];
          if (isFinite(val)) { acc += k[j] * val; w += k[j]; }
        }
        tmp[y * ancho + x] = w > 0 ? acc / w : NaN;
      }
    }
    for (y = 0; y < alto; y++) {                       // vertical
      for (x = 0; x < ancho; x++) {
        acc = 0; w = 0;
        for (j = 0; j < m; j++) {
          p = y + j - rad;
          if (p < 0) p = 0; else if (p >= alto) p = alto - 1;
          val = tmp[p * ancho + x];
          if (isFinite(val)) { acc += k[j] * val; w += k[j]; }
        }
        out[y * ancho + x] = w > 0 ? acc / w : NaN;
      }
    }
    // La máscara original, restaurada exactamente: lo que era hueco vuelve a serlo.
    // `sinRestaurar` (solo ps1ReponerNaN) devuelve lo que la convolución sí sabe
    // del hueco —la media gaussiana de sus vecinos válidos— para poder juzgarla
    // antes de usarla; el camino normal no lo pide y no cambia.
    if (sinRestaurar) return out;
    for (i = 0; i < n; i++) if (!isFinite(datos[i])) out[i] = datos[i];
    return out;
  }

  /* Los datos del parche ya con la PSF de ESTA apertura, cacheados en el propio
     parche. Se calcula una vez por apertura, no por fotograma ni por píxel: sin
     la caché, cada repintado volvería a convolucionar sobre el resultado
     anterior y la borrosidad se acumularía —que es exactamente la doble
     contabilización que hay que evitar—. Por eso también se convoluciona SIEMPRE
     desde `parche.datos`, que no se toca nunca. */
  function ps1DatosConPsf(parche, escalaAs, aperturaMm) {
    var D = (aperturaMm > 0) ? aperturaMm : 0;
    if (!(D > 0)) return parche.datos;
    if (parche.psfD === D && parche.psfDatos) return parche.psfDatos;
    parche.psfDatos = ps1PsfParche(parche.datos, parche.ancho, parche.alto, escalaAs, D);
    parche.psfD = D;
    return parche.psfDatos;
  }

  /* ── Confianza local del vecino ausente (EXPERIMENTAL, PS1.confianzaLocalNaN)
     El punteado claro de M51/M81 nace en la mezcla: un vecino NaN entra con
     peso 0, y su término (1−w)·perfil aporta el perfil ENTERO justo donde los
     otros vecinos del pincel ya traen imagen medida —la estructura acaba
     representada dos veces (INFORME5/INFORME7). Pero NaN sigue siendo ausencia:
     reponer flujo solo es legítimo donde de verdad falta información, no donde
     la vecindad válida ya la trae. Tres puertas, todas sobre lo que el pipeline
     ya calcula:

       w ≥ 0,95            la vecindad está medida            (ps1PesoImagen)
       cobCaja(r5) ≥ 0,8   hueco pequeño, no el borde de uno grande
       κ ≤ 3               lo que la PSF reconstruye no excede lo que la
                           estructura modelada explica

     κ = (rep / mediana del anillo válido 3–8 px) ÷ (perfil / mediana del perfil
     en ese mismo anillo): el exceso local que el modelo NO explica. La razón
     sola no vale —el núcleo de Sérsic sube 5,1 veces sobre su anillo sin nada
     raro—; dividir por la misma razón medida en el perfil cancela la curvatura
     y lo deja en 0,63, mientras el halo de una estrella saturada se queda en
     8,5 o más (M81, 35 px). Devuelve el flujo a reponer en cada ausente, NaN
     donde no procede: allí el pintado sigue siendo el de siempre. */
  var REP_W = 0.95, REP_COB = 0.8, REP_KAPPA = 3, REP_CAJA = 5, REP_R0 = 3, REP_R1 = 8;
  var repAnillo = null;
  function ps1AnilloOffsets() {
    if (repAnillo) return repAnillo;
    repAnillo = [];
    for (var dy = -REP_R1; dy <= REP_R1; dy++) for (var dx = -REP_R1; dx <= REP_R1; dx++) {
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d >= REP_R0 && d <= REP_R1) repAnillo.push(dx, dy);
    }
    return repAnillo;
  }
  function ps1MedianaAnillo(datos, ancho, alto, k) {
    var off = ps1AnilloOffsets(), x = k % ancho, y = (k / ancho) | 0, v = [];
    for (var i = 0; i < off.length; i += 2) {
      var qx = x + off[i], qy = y + off[i + 1];
      if (qx < 0 || qy < 0 || qx >= ancho || qy >= alto) continue;
      var val = datos[qy * ancho + qx];
      if (isFinite(val)) v.push(val);
    }
    if (!v.length) return NaN;
    v.sort(function (a, b) { return a - b; });
    return v[v.length >> 1];
  }
  function ps1ReponerNaN(parche, escalaAs, aperturaMm) {
    var D = (aperturaMm > 0) ? aperturaMm : 0;
    if (!(D > 0) || !parche.peso || !parche.perfil) return null;
    if (parche.repD === D) return parche.repuesto;
    var anc = parche.datos, ancho = parche.ancho, alto = parche.alto, n = anc.length;
    var rep = ps1PsfParche(anc, ancho, alto, escalaAs, D, true);
    // Cobertura de caja con la MISMA caja separable del peso: distingue el
    // hueco suelto rodeado de medida del borde de uno grande, que el kernel de
    // la PSF (±2 px) confunde.
    var ind = new Float32Array(n), i;
    for (i = 0; i < n; i++) ind[i] = isFinite(anc[i]) ? 1 : 0;
    var cob = ps1CajaSeparable(ind, ancho, alto, REP_CAJA);
    var out = new Float32Array(n).fill(NaN);
    for (i = 0; i < n; i++) {
      if (isFinite(anc[i])) continue;
      if (!(parche.peso[i] >= REP_W) || !(cob[i] >= REP_COB) || !isFinite(rep[i])) continue;
      if (!(parche.perfil[i] > 0)) continue;
      var ma = ps1MedianaAnillo(anc, ancho, alto, i);
      var mp = ps1MedianaAnillo(parche.perfil, ancho, alto, i);
      if (!(ma > 0) || !(mp > 0)) continue;
      var kappa = (rep[i] / ma) / (parche.perfil[i] / mp);
      if (kappa <= REP_KAPPA) out[i] = rep[i];
    }
    parche.repuesto = out;
    parche.repD = D;
    return out;
  }

  function ps1PintarParche(difuso, parche, o) {
    var SIZE = o.size, escv = SIZE / (o.arcmin / 60);   // px por grado
    var cos0 = Math.cos(o.dec0 * Math.PI / 180);
    var dra = (((parche.ra - o.ra0 + 540) % 360) - 180) * cos0;
    var cx = SIZE / 2 - dra * escv;                     // misma proyección que dibujar()
    var cy = SIZE / 2 - (parche.dec - o.dec0) * escv;
    var ladoPx = (parche.ladoArcmin / 60) * escv;       // lado del parche en px del render
    if (!(ladoPx > 0.5)) return difuso;
    /* Del lienzo al parche. El lienzo SÍ está al norte (lo fija la proyección de
       cx/cy, igual que dibujar()); el parche no, así que el paso de uno a otro es
       la afín de ps1AfinParche y no un simple cambio de escala. Sin afín se cae
       al supuesto de siempre, que es justo esa escala. */
    var q = parche.ancho / (parche.ladoArcmin * 60);    // px de parche por ″
    var a = parche.afin || { cx: (parche.ancho - 1) / 2, cy: (parche.alto - 1) / 2,
                             xe: -q, xn: 0, ye: 0, yn: q };
    // Sin datos de cielo no hay contraste que medir: se pinta el flujo tal cual
    // (así lo usan los tests de geometría, que no simulan ninguna óptica).
    // El θint del parche entra aquí, en el contexto DE ESTA galaxia: el umbral
    // de la escena (pintarFot) no lo lleva, porque las otras capas difusas no
    // tienen tamaño intrínseco propio. Con FOT.H2C nula el argumento se ignora.
    var c = o.cielo ? R().ctxFotometrico(o.cielo, parche.thetaIntArcmin) : null;
    var umbral = c ? R().sbUmbralContraste(c) : 0;   // constante en todo el parche
    var pxPorAs = escv / 3600;
    /* El halo extrapolado y el umbral de contraste son decisiones INDEPENDIENTES.
       `halo` decide si se rellena con el perfil del catálogo lo que la imagen no
       cubre: eso sí depende del tamaño y del brillo medio de la galaxia. La ley
       de visibilidad, en cambio, es la misma para todas —la marca el ojo, no la
       galaxia—, así que el umbral se aplica siempre que haya óptica que simular.
       Antes iban atadas (`if (!halo) c = null`) y el render acababa con DOS leyes
       ópticas conviviendo, con dependencia de apertura de signo contrario. */
    var halo = !!c && ps1HaloActivo(parche.halo);
    var comps = halo ? (parche.comps || []) : [], pa = parche.pa || 0;
    // Peso y reanclaje de la mezcla; sin perfil que mezclar, la imagen va tal cual.
    var peso = halo ? (parche.peso || null) : null;
    var sMezcla = peso ? parche.escalaMezcla : 1;
    var haloPx = ps1RadioHaloAs(comps) * pxPorAs;       // el perfil suele salirse del parche
    var alcance = Math.max(ladoPx / 2, haloPx);
    /* La PSF del telescopio, justo antes de la mezcla imagen/modelo y una sola
       vez por parche. Va en los píxeles del PARCHE, no en los del lienzo, y esa
       es la razón de que no pueda contarse dos veces: el borrón queda fijo en
       segundos de arco, así que al subir aumentos crece en pantalla lo mismo que
       crece la galaxia —aumentar no resuelve, que es lo que hace la naturaleza—
       y ni el campo aparente ni MAG entran en el cálculo.

       La apertura es la misma D que ya usan magLimite y el disco de Airy de las
       estrellas: `render` la pasa tal cual. El respaldo es para un llamador que
       solo traiga el cielo —pupila = D/MAG por definición, así que su producto
       ES D y los aumentos se cancelan: no es una dependencia nueva de MAG, es
       álgebra— y es aproximado, porque el formulario redondea la pupila a 0,1 mm.
       Sin ninguna de las dos no hay óptica que simular y el parche va tal cual. */
    var escParche = (parche.ladoArcmin * 60) / parche.ancho;   // ″/px del recorte
    var D = o.apertura;
    if (!(D > 0) && o.cielo && o.cielo.pupilaSalida > 0 && o.cielo.aumentos > 0) {
      D = o.cielo.pupilaSalida * o.cielo.aumentos;
    }
    var datos = c ? ps1DatosConPsf(parche, escParche, D) : parche.datos;
    /* EXPERIMENTAL (PS1.confianzaLocalNaN): flujo a reponer en los vecinos
       ausentes donde la medida dice que falta información de verdad. Con la
       bandera apagada vale null y el bucle de abajo es el de siempre. */
    var repuesto = (PS1.confianzaLocalNaN && c && peso && comps.length)
      ? ps1ReponerNaN(parche, escParche, D) : null;
    /* Soporte local para la rampa (ver ps1SoporteLocal). Una vez por parche, en
       la rejilla del parche —donde están los datos—, no en la del lienzo. Solo
       alimenta la DECISIÓN de opacidad; el flujo que se pinta sigue siendo el de
       la mezcla, píxel a píxel. */
    var soporte = c ? ps1SoporteLocal(datos, parche.ancho, parche.alto, escParche) : null;
    /* La luz del parche se apunta también aparte (difusoParcheDe): pintarFot no le
       aplica visibilidadDifusa —la rampa de opacidad es su desvanecido y mide
       contra el MISMO umbral, así que pasar por las dos es contarlo dos veces— ni
       el realce perceptual, y la pinta conservando su contraste con el cielo,
       comprimida en lo que queda hasta el blanco (ADR 0069).
       Se apunta TODO el parche de la galaxia, imagen incluida, y no solo el trozo
       extrapolado. Partir el objeto en dos leyes por un radio dejaba un ESCALÓN
       en la costura: el anillo de dentro se quedaba a nivel de cielo y el halo de
       fuera saltaba a 10 DN, que en pantalla es un círculo negro rodeado de un
       halo claro (M101 a 146x). Un perfil que decrece hacia fuera tiene que
       pintarse con una sola ley, o la costura se ve.
       Vive en el objeto `cielo` porque es el mismo que luego recibe pintarFot, y
       dura lo que el render: cada galaxia que llega suma sobre el mismo, así que
       cada render necesita su `cielo` nuevo (ps1CapaGalaxias crea uno). */
    var luzParche = c ? R().difusoParcheDe(o.cielo, difuso.length) : null;
    var x0 = Math.max(0, Math.floor(cx - alcance)), x1 = Math.min(SIZE - 1, Math.ceil(cx + alcance));
    var y0 = Math.max(0, Math.floor(cy - alcance)), y1 = Math.min(SIZE - 1, Math.ceil(cy + alcance));
    for (var y = y0; y <= y1; y++) {
      // El norte es hacia ARRIBA y el este hacia la IZQUIERDA (ver la proyección
      // de cx/cy): los dos desplazamientos van con signo cambiado.
      var norte = -(y - cy) / pxPorAs;
      for (var x = x0; x <= x1; x++) {
        var este = -(x - cx) / pxPorAs;
        /* Remuestreo bilineal sobre la rejilla del PARCHE (medido en
           harness_remuestreo_parche.js: mismo flujo, menos escalonado). Con
           cuatro vecinos ya no hay un `k` único que reutilizar para `peso[k]`:
           cada vecino aporta su mezcla COMPLETA —su flujo y su peso—, y el
           vecino más próximo queda como el caso particular pe = 1. La mezcla
           sigue siendo la de siempre: la imagen manda donde midió, el perfil
           rellena lo que la imagen no cubre, y el tránsito es continuo porque
           el peso lo es (ps1PesoImagen). Fuera del parche el vecino vale flujo
           0 y peso 0 —lo mismo que valía con Math.round—, así que en el borde
           queda el perfil solo, sin costura. El NaN (hueco del stack o
           sobresustracción) recibe el MISMO trato que el de fuera del parche:
           es ausencia, no medida, y el perfil lo rellena (ver el bucle). */
        var fx = a.cx + a.xe * este + a.xn * norte;
        var fy = a.cy + a.ye * este + a.yn * norte;
        var px0 = Math.floor(fx), py0 = Math.floor(fy);
        var tx = fx - px0, ty = fy - py0;
        var fm = comps.length ? ps1FlujoModelo(comps, pa, norte, este) : 0;
        var acc = 0, cubierto = 0;
        for (var vj = 0; vj < 2; vj++) {
          var cvj = vj ? ty : 1 - ty;
          if (!(cvj > 0)) continue;
          var py = py0 + vj;
          for (var vi = 0; vi < 2; vi++) {
            var pe = cvj * (vi ? tx : 1 - tx);
            if (!(pe > 0)) continue;
            var px = px0 + vi, fv = 0, wv = 0;
            if (py >= 0 && py < parche.alto && px >= 0 && px < parche.ancho) {
              var k = py * parche.ancho + px;
              var v = datos[k];
              // El NaN (hueco del stack o sobresustracción, ver
              // ps1AnclarACatalogo) es AUSENCIA: aporta flujo 0 y peso 0, igual
              // que el vecino de fuera del parche, y deja que (1−w)·perfil
              // rellene. Saltarlo y renormalizar NO rellena —el peso no
              // distingue NaN de 0 y dentro del cuerpo w≈1— y era lo que
              // dejaba el foso negro de M51 (INFORME2, experimento A1/A2).
              if (isFinite(v)) { fv = v; wv = peso ? peso[k] : 0; }
              // Ausente con información que reponer (ver ps1ReponerNaN): entra
              // con SU peso, y el perfil solo cubre la parte que ese peso deja.
              else if (repuesto && isFinite(repuesto[k])) { fv = repuesto[k]; wv = peso[k]; }
            }
            acc += pe * (comps.length ? wv * sMezcla * fv + (1 - wv) * fm : fv);
            cubierto += pe;
          }
        }
        if (!(cubierto > 0)) continue;   // punto degenerado (pe=0 en los cuatro)
        var f = acc / cubierto;
        if (!(f > 0)) continue;
        if (c) {
          /* PS1.opacidadInternaEscena (APAGADA, ver PS1): forzar op = 1 dentro
             de la escena convierte la elipse μ=25 en FUENTE de luz — el fondo
             sub-umbral de dentro se resucita entero y se pinta como una
             envolvente alrededor de la galaxia. Medido en M101 a 190×: 380 160
             px del lienzo que estaban a nivel de cielo salían con señal, o sea
             la elipse entera. Con la bandera apagada manda la rampa, dentro y
             fuera, y la galaxia se funde con el fondo por sus estructuras. */
          /* La rampa juzga el brillo del píxel O el de su soporte local, el que
             sea mayor (ps1SoporteLocal). Nunca al revés: el soporte solo puede
             EVITAR que la rampa parta una estructura, nunca oscurecer un píxel
             que ya se veía solo.
             Y no aporta ni un fotón: `f`, lo que se pinta, es el flujo de la
             mezcla sin tocar. Un píxel de fondo sub-umbral rodeado de más fondo
             sub-umbral tiene un soporte igual de bajo que él, así que sigue
             apagándose —por eso esto no resucita la envolvente de μ=25—;
             lo que cambia es el interbrazo pegado al brazo, que deja de cruzar
             la rampa entera en nueve píxeles. */
          var sop = 0;
          if (soporte) {
            var sx = Math.round(fx), sy = Math.round(fy);
            // Solo donde HAY medida: fuera del parche no hay soporte que valga,
            // y arrastrar el del borde metería el brillo del canto en el halo.
            if (sx >= 0 && sx < parche.ancho && sy >= 0 && sy < parche.alto) {
              sop = soporte[sy * parche.ancho + sx];
            }
          }
          var op = (PS1.opacidadInternaEscena && parche.escena &&
                    ps1FuenteEnEscena(parche.escena, a, fx, fy))
            ? 1 : ps1Opacidad(-2.5 * Math.log10(sop > f ? sop : f), umbral);
          f = ps1FlujoConOpacidad(f, op, c);
        }
        if (!(f > 0)) continue;
        difuso[y * SIZE + x] += f;
        if (luzParche) luzParche[y * SIZE + x] += f;
      }
    }
    return difuso;
  }

  /* Galaxias del catálogo RC3 que caen en el campo y que PS1 cubre. Cada fila:
     [nombre, alt, RA°, Dec°, r_e″, b/a, PA°, magV, n, B/T, polvo, n medido]. El
     n medido es el de S4G (0 = no hay) y solo lo usa la puerta del halo. El margen de
     medio lado deja entrar a las que asoman por el borde con su centro fuera. */
  /* Galaxias mucho más grandes que el parche: fuera. Con M31 (el parche de 20′
     abarca el 8 % de su luz) se ve por qué: el stack de PanSTARRS resta el fondo
     por skycell y con él el disco extendido —a 8′ del centro la señal ya es
     cielo, cuando el disco exponencial del propio RC3 predice casi el mismo
     brillo que a 1′—, así que el anclaje mete toda esa luz en lo poco que la
     imagen sí trae y sale un bulbo suelto. Juzgado por el usuario, 11-ago-2026.
     Son dos en todo el catálogo al norte de −30°: M31 (8 %) y M33 (23 %); la
     siguiente, Draco, ya está en el 60 %. Se quedan sin capa, como
     estaban — y el aviso de la ficha 12 lo dice, así que la ley vive aquí y no
     repetida en los dos sitios. */
  function ps1CabeEnParche(g) {
    /* Toda clase de nebulosa salvo las planetarias exige además lado sin
       recorte: NGC 7000 (semieje ~1,4°) pasaba el corte de fracción (0,41)
       y salía un cuadrado de campo estelar anclado a mag 4,3 sin nebulosa —
       el fenómeno de M31, pero la fracción no lo cazaba porque el ala μ25 del
       modelo n=1 subestima cuánta luz real queda fuera cuando el stack ya
       restó la emisión extendida. Ser compacta no exime: los segmentos del
       Velo (SNR, 6·r_e de 22′ a 330′) llegan igual de recortados. Solo las
       planetarias caben por construcción (su mayor 6·r_e es 11,6′). */
    var clase = g[12] || '';
    if (clase && clase !== 'PN' && ps1LadoSinRecorte(g[4]) > PS1.ladoMax) return false;
    var lado = ps1LadoArcmin(g[4]);
    return ps1FraccionLuz(g[8], (lado * 60 / 2) / (g[4] > 0 ? g[4] : 1e9)) >= PS1.fracMin;
  }

  /* Catálogo de la capa difusa: galaxias + las nebulosas cuya CLASE ya sabe
     tratar el pipeline. La clase (columna 13 de nebulosas-datos.js, Type del
     OpenNGC) decide qué filas entran, no qué código corre: cada fila de
     nebulosa ES un modelo Sérsic n=1 construido por gen_nebulosas.py con el
     mismo esquema que las galaxias, y de ahí salen escena, anclaje y θint por
     las mismas funciones. Abiertas: 'PN' y 'SNR' (compactas, borde real,
     validadas con M57 y M1), y 'HII'/'EmN'/'RfN' (validadas con M78, NGC 7635
     y NGC 6888: sin borde real, siguen la isofota como las galaxias). Quedan
     fuera 'Neb' y 'Cl+N' —cajón de sastre y mezcla cúmulo+nebulosa—; cada
     apertura exige su validación, no más código. Cl+N se midió y sigue
     cerrada: no se pudo descartar que su mag_v sea luz de estrellas que ya
     pinta Gaia (ADR 0056 del simulador, #781). */
  var PS1_CLASES_DIFUSAS = ['PN', 'HII', 'EmN', 'RfN', 'SNR'];

  /* Excepción POR NOMBRE a la clase Cl+N cerrada: nebulosas aproximadas
     (ADR 0058 y 0060 del simulador). Su forma sale de una textura IPHAS Hα y su
     brillo, de la mag_v entera del catálogo, que puede contar luz de estrellas
     que Gaia ya pinta; la interfaz lo avisa. Nunca se pintan desde el proxy PS1
     (su imagen g no pasó la regla de forma) y, sin textura, callan. Revertir:
     quitar el nombre. test_nebulosas_emision_reflexion.js falla si entra otro. */
  // shortcut: excepción por nombre, de una fila; si otro Cl+N la pide, ADR propio y regla de clase. (#804)
  var PS1_CLN_APROXIMADAS = ['NGC1931'];
  function ps1EsAproximada(nombre) { return PS1_CLN_APROXIMADAS.indexOf(nombre) >= 0; }
  // Texto UX del #798 (llevado al #800): para el observador, sin catálogos ni jerga.
  var TEXTO_APROXIMADA = 'Nebulosa aproximada: su brillo no se ha podido medir aparte del de las estrellas. ' +
    'Lo que veas en el ocular puede variar según el cielo y el observador.';

  /* Borde REAL de un objeto compacto (″, semieje mayor), 0 si no lo tiene.
     Una galaxia se acaba donde su perfil cae bajo el ruido —su «borde» es una
     isofota— pero una planetaria o un resto de supernova tienen borde físico:
     la cáscara. Para ellos gen_nebulosas.py resolvió r_e = 0,60·semieje de
     catálogo (espejo: RE_SOBRE_SEMIEJE_COMPACTA), así que el borde se
     recupera exacto. Es lo único que la clase cambia en el montaje: escena y
     θint usan el borde en vez de la isofota μ25 del ala exponencial, que en
     M57 queda 2,8 veces más lejos que la nebulosa y no es el objeto. */
  var PS1_RE_SOBRE_BORDE = 0.60;   // = RE_SOBRE_SEMIEJE_COMPACTA del generador
  var PS1_CLASES_COMPACTAS = ['PN', 'SNR'];   // = COMPACTAS del generador

  function ps1RadioBordeAs(gal) {
    if (!gal || PS1_CLASES_COMPACTAS.indexOf(gal.clase) < 0 || !(gal.reArcsec > 0)) return 0;
    return gal.reArcsec / PS1_RE_SOBRE_BORDE;
  }

  /* θ intrínseco (arcmin, circularizado) del objeto montado: el borde real si
     la clase lo define; si no, la isofota μ25 del modelo, como siempre. */
  function ps1ThetaIntDeGal(gal, comps) {
    var rb = ps1RadioBordeAs(gal);
    if (!(rb > 0)) return ps1ThetaIntArcmin(comps, gal.ba);
    var q = (gal.ba > 0 && gal.ba <= 1) ? gal.ba : 1;
    return (2 * rb / 60) * Math.sqrt(q);
  }

  function ps1CatalogoDifuso(galaxias, nebulosas) {
    var out = (galaxias || []).slice();
    for (var i = 0; i < (nebulosas || []).length; i++) {
      if (PS1_CLASES_DIFUSAS.indexOf(nebulosas[i][12]) >= 0 ||
          (nebulosas[i][12] === 'Cl+N' && ps1EsAproximada(nebulosas[i][0]))) out.push(nebulosas[i]);
    }
    return out;
  }

  /* El nombre con el que este objeto se conoce fuera del catálogo: el primero,
     y el alias solo si no tiene. Es la CLAVE del manifiesto (ADR 0015), así que
     el campo y el aviso tienen que leerlo igual o el aviso buscaría otra fila. */
  function ps1NombreFila(f) { return f[0] || f[1]; }

  /* Lado (arcmin) con el que se pinta el objeto: el de SU TEXTURA, si el
     manifiesto lo declara (columna 7, el mismo número que el generador metió en
     el hash de versión), y si no, la regla del catálogo. Desde el lado medido
     (ADR 0034) el lado de una difusa ya no se deduce de r_e: lo decidió el
     generador mirando si el marco llega al cielo, y el parche solo encaja en
     el lienzo con ESE lado (q = ancho / lado). Sin manifiesto, con una fila
     anterior a la columna o con el objeto servido por el proxy, sale lo de
     siempre. No vale `ancho·escalaAs/60`: difiere del lado en la 4.ª cifra y
     movería bits de todo el banco. */
  var indiceLado = { tabla: null, porNombre: null };
  function ps1LadoDeFila(g) {
    var t = (typeof window !== 'undefined' && window.BITACORA_DSO_TEXTURAS) || null;
    if (t && indiceLado.tabla !== t) {
      indiceLado.tabla = t; indiceLado.porNombre = {};
      for (var i = 0; i < t.length; i++) indiceLado.porNombre[t[i][0]] = t[i];
    }
    var r = t ? indiceLado.porNombre[ps1NombreFila(g)] : null;
    return (r && r[1] === 'imagen' && r[7] > 0) ? r[7] : ps1LadoArcmin(g[4]);
  }

  function ps1GalaxiasDelCampo(catalogo, ra0, dec0, arcmin) {
    var out = [], cos0 = Math.cos(dec0 * Math.PI / 180), radio = arcmin / 120;
    for (var i = 0; i < (catalogo || []).length; i++) {
      var g = catalogo[i];
      if (!(g[3] > PS1.decMin)) continue;                       // sin cobertura al sur
      if (!ps1CabeEnParche(g)) continue;
      var lado = ps1LadoDeFila(g);
      var margen = radio + lado / 120;
      var dra = ((((g[2] - ra0) + 540) % 360) - 180) * cos0;
      var ddec = g[3] - dec0;
      if (Math.abs(dra) > margen || Math.abs(ddec) > margen) continue;
      out.push({
        nombre: ps1NombreFila(g), ra: g[2], dec: g[3], reArcsec: g[4],
        ba: g[5], pa: g[6], magV: g[7], n: g[8], bt: g[9],
        nMedido: g[11] || 0, clase: g[12] || '', ladoArcmin: lado
      });
    }
    return out;
  }

  /* El CAMPO VECINO de un objeto: dónde se mide su cielo y su σ (ADR 0028). El
     marco del 6 % del parche no es cielo en 35 de las 68 texturas del banco
     —cae dentro del objeto— y entonces el suelo sube con el propio objeto y lo
     apaga.

     Mismo lado y misma resolución que el parche de producción, o sea el mismo
     ″/px: σ es POR PÍXEL, y medirla sobre un recorte mayor al mismo número de
     píxeles la subestima por el tamaño del píxel (×3,4 en IC 0059, #274).

     Desplazamiento `max(1,5·lado, 2·r_obj)`, donde `r_obj` es el mayor de la
     escena μ25 y el tamaño de catálogo, en la dirección —N, S, E u O— cuyo
     centro queda más lejos de cualquier OTRA fila del catálogo difuso. Esa
     distancia se devuelve y se publica: un campo vecino con otra difusa dentro
     no es cielo, y quien lo audita tiene que poder verlo sin volver a medir.

     Esa distancia es de CENTRO a centro, así que por sí sola no dice si la
     difusa cae dentro: una grande a 12′ mete su disco en un campo de 10′ de
     lado y una pequeña a la misma distancia no lo toca. El veredicto va aparte,
     en `difusaDentro` —el nombre de la que se mete, o null— y se decide con
     el tamaño de catálogo: entra si su radio supuesto (medio lado de SU parche,
     sin recortar por ladoMin/ladoMax: aquí el recorte no se pide) alcanza el
     borde del campo. El campo es un CUADRADO, así que la comparación es por
     ejes y no radial: una difusa que entra por una esquina está a ×√2 del
     centro y una prueba radial la dejaría pasar. Qué motivo le pone el sidecar
     es del generador (#287).

     Lo que este veredicto NO hace es cambiar de dirección: la elige el ADR 0028
     por distancia de centros, y puede ganar una con difusa dentro habiendo otra
     limpia. Preferir la limpia sería otra ley y pide su propio ADR.

     Geometría y nada más: no baja nada ni decide si el campo vale. Devuelve
     null si ninguna de las cuatro direcciones cae en cobertura.

     `ladoPublicado` (ADR 0036, #320) es el lado que la escalera del ADR 0034
     eligió: el vecino se ALEJA según él, pero el recorte —y el cuadrado contra
     el que se juzga la vecina— sigue siendo `gal.ladoArcmin`, el de catálogo.
     Sin él, o igual al de catálogo, el vecino es el de siempre. */
  function ps1CampoVecino(gal, rObjMaxAs, catalogo, ladoPublicado) {
    var ladoPos = Math.max(gal.ladoArcmin, ladoPublicado || 0);
    var d = Math.max(1.5 * ladoPos, 2 * rObjMaxAs / 60) / 60;   // grados
    var cd = Math.cos(gal.dec * Math.PI / 180) || 1;
    /* La AR se envuelve: un objeto cerca de 0h da un centro negativo o mayor que
       360 que el recorte no sabe pedir. */
    function ar(x) { return ((x % 360) + 360) % 360; }
    var cand = [[gal.ra, gal.dec + d, 'N'], [gal.ra, gal.dec - d, 'S'],
                [ar(gal.ra + d / cd), gal.dec, 'E'], [ar(gal.ra - d / cd), gal.dec, 'O']];
    var mejor = null;
    cand.forEach(function (c) {
      if (!(c[1] > PS1.decMin) || Math.abs(c[1]) > 89) return;
      var cerca = Infinity, difusaDentro = null, margen = Infinity;
      (catalogo || []).forEach(function (g) {
        if (ps1NombreFila(g) === gal.nombre) return;      // el propio objeto no es vecina
        var dra = ((((g[2] - c[0]) + 540) % 360) - 180) * Math.cos(c[1] * Math.PI / 180);
        var ddec = g[3] - c[1];
        var sep = Math.hypot(dra, ddec) * 60;                          // ′
        if (sep < cerca) cerca = sep;
        var rg = ps1LadoSinRecorte(g[4]) / 2;                          // ′, radio supuesto
        /* Distancia al centro POR EJES (la mayor de las dos), que es la que
           compara contra el medio lado del cuadrado. La que MÁS se mete, no la
           última del catálogo: su nombre se publica. */
        var caja = Math.max(Math.abs(dra), Math.abs(ddec)) * 60 - rg;
        if (caja < margen) { margen = caja; difusaDentro = ps1NombreFila(g); }
      });
      if (!mejor || cerca > mejor.cerca) {
        mejor = { ra: c[0], dec: c[1], dir: c[2], cerca: cerca,
                  difusaDentro: margen < gal.ladoArcmin / 2 ? difusaDentro : null };
      }
    });
    if (mejor) {
      mejor.offsetArcmin = d * 60;
      mejor.ladoArcmin = gal.ladoArcmin;
    }
    return mejor;
  }

  /* Qué cielo publica un sidecar, en UN solo sitio: lo leen el runtime al montar
     el parche y el informe del generador al listar los objetos que se pintan sin
     él, y si cada uno tuviera su versión acabarían discrepando —el informe
     listando menos de lo que la pantalla marca (ADR 0008)—.

     Tres respuestas, no dos: `null` es el sidecar anterior a #285, que no trae
     `vecino` ninguno y no falló nada —régimen mixto del ADR 0028—; con `motivo`,
     el campo vecino que no valió; y sin motivo, el par medido. `sin-medir` es el
     comodín del sidecar que trae `vecino` sin motivo y sin par completo: no
     debería existir, y por eso se nombra en vez de colarse como cielo bueno.

     Los dos números van juntos o no va ninguno: medio par no es una medida. */
  /* Lado de la apertura de anclaje (ADR 0037): el lado de catálogo del `marco`
     si la escalera del ADR 0034 hizo crecer el parche; si no —galaxias,
     compactas, difusas que no crecieron—, null y la apertura es el parche. */
  function ps1LadoApertura(sc) {
    var lc = sc && sc.marco && sc.marco.ladoCatalogo;
    return (lc > 0 && lc < sc.ladoArcmin) ? lc : null;
  }

  function ps1CieloDeSidecar(sc) {
    var vec = sc && sc.vecino;
    if (!vec) return null;
    if (typeof vec.cielo === 'number' && isFinite(vec.cielo) && vec.sigma > 0) {
      return { cielo: vec.cielo, sigma: vec.sigma, motivo: '' };
    }
    return { cielo: null, sigma: null, motivo: vec.motivo || 'sin-medir' };
  }

  /* Cielo y σ de un campo que ES cielo: mediana y MAD·1,4826 de TODOS sus
     píxeles medidos, no del marco. La ley del marco (`ps1Cielo`) supone que el
     centro es objeto; aquí el recorte entero está apuntado fuera de él, así que
     recortarse al borde tiraría el 88 % de la muestra sin ganar nada. */
  function ps1CieloCampo(datos) {
    var m = [], i;
    for (i = 0; i < datos.length; i++) { if (datos[i] === datos[i]) m.push(datos[i]); }
    if (!m.length) return { cielo: 0, sigma: 0, n: 0 };
    m.sort(function (a, b) { return a - b; });
    var cielo = m[m.length >> 1], d = [];
    for (i = 0; i < m.length; i++) d.push(Math.abs(m[i] - cielo));
    d.sort(function (a, b) { return a - b; });
    return { cielo: cielo, sigma: 1.4826 * d[d.length >> 1], n: m.length };
  }

  /* ── Origen del parche (efectos) ─────────────────────────────────────────────
     Dos orígenes posibles y un solo resultado: el objeto que devuelve parseFITS.
     El de casa es la TEXTURA (dso/), un dato del proyecto generado offline por
     scripts/gen_dso_texturas.js; el de fuera es ps1-proxy.php, que resuelve las
     skycells contra STScI y cose el recorte en caliente. La caché de aquí es
     solo de sesión y la clave es el objeto: el parche no depende del ocular ni
     del aumento, así que la textura se decodifica una vez. */
  var cachePS1 = {};
  var usuariosPS1 = {};   // clave → {n, ctrl}: quién espera cada parche en vuelo (ver ps1FuenteParche)
  /* Las notas del parche que no vino, con la MISMA clave que su promesa: la
     caché es de sesión y el campo se repinta con cada ocular, así que sin esto
     el segundo repintado se quedaría sin causa y el aviso caería al comodín del
     proxy. Se guarda el objeto del primer llamador, no una copia del motivo:
     así el segundo lo lee cuando la promesa resuelve y no antes, que es cuando
     el motivo existe. */
  var notasPS1 = {};

  /* Módulo del códec asinh16 y del PNG de 16 bits. Se lee al usarlo, no al
     cargar: el ciclo es de llamada (ADR 0020), igual que R(). */
  function P16() {
    var m = typeof window !== 'undefined' ? window.BitacoraPNG16 : null;
    if (!m) throw new Error('BitacoraPS1 necesita BitacoraPNG16 (códec asinh16)');
    return m;
  }

  /* Nombre de fichero de la textura: el `nombre` de la fila con los espacios y
     las barras convertidos en guion bajo ('NGC 5194' → 'NGC_5194',
     'PN A66 12' → 'PN_A66_12'). Se separan en vez de pegarse porque el nombre
     de fichero se lee a ojo al desplegar y al mirar la carpeta, y 'PNA6612' no
     se lee. Decidido por el usuario el 2026-09-06; el §4.1 del objetivo daba dos
     ejemplos incompatibles y esta es la regla del segundo.

     No se puede cambiar a la ligera: el id va en URL que se sirven como
     inmutables, así que renombrar obliga a republicar el catálogo entero.

     La CLAVE del manifiesto sigue siendo el nombre LITERAL: la identidad es la
     del catálogo, no un cruce por posición (ADR 0015). */
  function ps1IdTextura(nombre) {
    return String(nombre == null ? '' : nombre).trim().replace(/[\s\\/]+/g, '_');
  }

  /* Fila del manifiesto (window.BITACORA_DSO_TEXTURAS, generado):
     [nombre, modelo, version, ancho, escalaAs, fracAusencia, motivo, ladoArcmin].
     `ladoArcmin` solo en las de imagen (ps1LadoDeFila); una fila sin él es
     anterior a la columna y su lado sale del catálogo.
     Que un objeto no tenga textura es un DATO (modelo = "fila" con su motivo) y
     no un silencio; sin manifiesto cargado, null y todo sigue como antes. */
  function ps1FilaTextura(nombre) {
    var t = (typeof window !== 'undefined' && window.BITACORA_DSO_TEXTURAS) || null;
    if (!t) return null;
    for (var i = 0; i < t.length; i++) if (t[i][0] === nombre) return t[i];
    return null;
  }

  /* Lee la textura y su sidecar y devuelve el MISMO objeto que parseFITS:
     mismas claves, mismas unidades, la escala en ″/px y la WCS ya en la forma
     que usa ps1CieloAPixel. Nada aguas abajo puede saber de dónde vino.

     El sidecar guarda la WCS tal cual la deja parseFITS (ra0, dec0, x0, y0, gx,
     gy) y no en tarjetas FITS: traducir CRPIX/CDELT/PC es una ley, y esa ley ya
     vive en parseFITS. Escribirla otra vez aquí sería la deriva del ADR 0008.

     Cualquier tropiezo —red, sidecar incoherente, códec, navegador sin
     DecompressionStream— da null con el motivo en `notas`, nunca una imagen a
     medias: quien llama pinta la fila del catálogo, el mismo respaldo que
     cuando el proxy no responde. */
  function ps1LeerTextura(urlPng, urlJson, notas, signal, callado) {
    /* El guardián va FUERA de la promesa: que falte el módulo del códec es un
       error de carga de la página, no una textura rota, y tiene que sonar en
       vez de disfrazarse de fallo de red (ADR 0020). */
    var png = P16();
    notas = notas || {};
    // Lo que falla al traer los dos ficheros es red; lo que falla después, no.
    function deRed(e) { (e = e || new Error('red')).falloRed = true; throw e; }
    return Promise.all([
      fetch(urlPng, { signal: signal }).then(function (r) {
        if (!r.ok) throw new Error('textura ' + r.status);
        return r.arrayBuffer();
      }).catch(deRed),
      fetch(urlJson, { signal: signal }).then(function (r) {
        if (!r.ok) throw new Error('sidecar ' + r.status);
        return r.json();
      }).catch(deRed)
    ]).then(function (par) {
      var sc = par[1] || {};
      return png.leer(new Uint8Array(par[0]), notas).then(function (img) {
        if (!img) return null;
        var cod = sc.codificacion;
        if (img.ancho !== sc.ancho || img.alto !== sc.alto ||
            !cod || !(cod.a > 0) || !(cod.uMax > cod.uMin) || !(sc.escalaAs > 0)) {
          notas.motivo = 'sidecar';
          return null;
        }
        /* Cielo y σ medidos en el campo VECINO al publicar (#285, ADR 0028):
           el parche los lleva puestos y el runtime no los recalcula de su marco
           (ps1AnclarACatalogo). Un sidecar que no los publica —campo vecino sin
           cobertura, a otra escala o con la descarga caída— los deja en null y
           el parche vuelve a la ley del marco: son dos números medidos, no una
           promesa, y la mitad de ellos no sirve.

           Y eso CONSTA (#287): el motivo del sidecar va a `notas.cieloMotivo`,
           que es otra nota que `notas.motivo` —esta imagen es buena, lo único
           que le falta es su cielo, y decir «no se pudo leer» sería mentir—.
           Quien pinta la traduce en aviso. Una textura anterior a #285 —sin
           `vecino` ninguno— NO se marca: ahí nadie midió ni falló nada, es el
           régimen mixto que el ADR 0028 previó. Tras la republicación del banco
           (#288) ya no queda ninguna publicada, pero la caché de un navegador
           puede seguir sirviendo una vieja. */
        var vec = ps1CieloDeSidecar(sc);
        if (vec && vec.motivo) notas.cieloMotivo = vec.motivo;
        return {
          ancho: img.ancho, alto: img.alto,
          datos: png.decodificar(img.u16, cod),
          escalaAs: sc.escalaAs, wcs: sc.wcs || null,
          cieloVecino: vec ? vec.cielo : null,
          sigmaVecino: vec ? vec.sigma : null,
          ladoApertura: ps1LadoApertura(sc),
          // parseFITS lo lee de ZPT_0000 y no lo usa nadie: el nivel absoluto lo
          // pone el catálogo (ps1AnclarACatalogo). Mismo valor que allí sin la
          // tarjeta, para que la forma del objeto sea la misma.
          zpt: NaN
        };
      });
    }).catch(function (e) {
      /* Un error al decodificar es un fallo de código, no de red: sale en
         consola y no se reintenta en cada repintado (#462). */
      // Una aproximada sin textura calla (ADR 0060): consta, pero no como error.
      if (!(e && e.falloRed)) console[callado ? 'warn' : 'error']('[Bitácora] Error al leer la textura ' + urlPng + ':', e);
      if (!notas.motivo) notas.motivo = (e && e.falloRed) ? 'red' : 'lectura';
      return null;
    });
  }

  /* De dónde sale el parche de este objeto, en este orden:
       manifiesto con `imagen` → la textura de dso/, sin salir del dominio;
       manifiesto con `fila`   → null con su motivo y SIN una sola petición;
       sin fila en el manifiesto (catálogo más nuevo que él) → el proxy, y solo
       si cfg.proxyRespaldo sigue encendido.
     Resuelve a null también cuando PS1 no cubre el campo (502 del proxy) o el
     servicio no responde: la capa se apaga sola y el aviso lo da quien llama.
     gal: {nombre, ra, dec, ladoArcmin, …}. */
  function ps1FuenteParche(gal, notas, signal) {
    notas = notas || {};
    var clave = gal.ra.toFixed(5) + ',' + gal.dec.toFixed(5) + ',' + gal.ladoArcmin.toFixed(2);
    if (cachePS1[clave]) {
      if (usuariosPS1[clave]) R().unirse(usuariosPS1[clave], signal);
      var previas = notasPS1[clave];
      return cachePS1[clave].then(function (f) {
        if (!f && previas && previas.motivo) notas.motivo = previas.motivo;
        // Y la del cielo sin medir, que sí viaja con un parche bueno (#287).
        if (f && previas && previas.cieloMotivo) notas.cieloMotivo = previas.cieloMotivo;
        return f;
      });
    }
    var fila = ps1FilaTextura(gal.nombre), p;
    /* Una petición compartida con cuenta de usuarios (R().unirse): aborta el
       fetch solo cuando ya no la espera nadie. */
    var ent = usuariosPS1[clave] = { n: 0, ctrl: new AbortController() };
    R().unirse(ent, signal);
    if (fila && fila[1] === 'imagen') {
      var base = TEXTURAS_URL + ps1IdTextura(gal.nombre) + '.' + fila[2];
      p = ps1LeerTextura(base + '.png', base + '.json', notas, ent.ctrl.signal, ps1EsAproximada(gal.nombre));
    } else if (fila) {
      notas.motivo = fila[6] || 'fila';
      return Promise.resolve(null);
    } else if (!PS1.proxyRespaldo || ps1EsAproximada(gal.nombre)) {
      notas.motivo = 'sin-textura';
      return Promise.resolve(null);
    } else {
      p = ps1DescargarParche(gal, ent.ctrl.signal);
    }
    notasPS1[clave] = notas;
    var porProxy = !fila;
    p = p.then(function (f) {
      /* Un fallo de red no es un dato: sin borrar la entrada, el null de un
         corte pasajero se serviría hasta recargar (#462). Por el proxy todo
         null es de red, que su 502 no distingue «no cubre» de «no responde». */
      if (!f && (porProxy || notas.motivo === 'red' || ent.ctrl.signal.aborted) && cachePS1[clave] === p) delete cachePS1[clave];
      if (!f) return null;
      f.ra = gal.ra; f.dec = gal.dec; f.ladoArcmin = gal.ladoArcmin;
      if (!(f.escalaAs > 0)) f.escalaAs = gal.ladoArcmin * 60 / f.ancho;
      return f;
    });
    cachePS1[clave] = p;
    return p;
  }

  /* Camino de respaldo: el parche cosido por ps1-proxy.php, en caliente. */
  function ps1DescargarParche(gal, signal) {
    return fetch(ps1UrlParche(gal), { signal: signal }).then(function (r) {
      if (!r.ok) throw new Error('ps1-proxy ' + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      return parseFITS(buf);
    }).catch(function () { return null; });
  }

  /* Estrellas de Gaia ([ra, dec, g, …][]) en píxeles del parche, con su radio de
     máscara. TODAS las de la muestra, no solo las que el render pinta: mirando el
     resultado (ficha 04, 11-ago-2026) el parche salía granulado de estrellas más
     débiles que el límite del equipo, y eso ensucia más de lo que aporta la luz no
     resuelta que aportaban. Lo que quede por debajo de la profundidad de la
     consulta (magConsultaGaia, tope 20) sí sigue ahí: PS1 llega a g ≈ 23.
     La posición sale de la WCS del propio recorte, evaluando la TAN estrella a
     estrella: son unos cientos y se hace una vez por galaxia, así que aquí no
     hay por qué conformarse con la afín. Con el supuesto anterior —norte arriba
     y centro en el ra/dec pedido— las máscaras de M81 caían 12 px de mediana
     fuera de su estrella (.scratch/estrellas-de-mas/rotacion.js). */
  function ps1EstrellasEnPixeles(f, gal, estrellas) {
    var a = f.afin || ps1AfinParche(f, gal), enPx = [];
    var esc = 1 / Math.hypot(a.xn, a.yn);               // ″ por píxel, giro incluido
    var cos0 = Math.cos(gal.dec * Math.PI / 180);
    for (var i = 0; i < (estrellas || []).length; i++) {
      var e = estrellas[i];
      var p = f.wcs ? ps1CieloAPixel(f.wcs, e[0], e[1]) : null;
      if (!p) {
        var este = ((((e[0] - gal.ra) + 540) % 360) - 180) * cos0 * 3600;
        var norte = (e[1] - gal.dec) * 3600;
        p = [a.cx + a.xe * este + a.xn * norte, a.cy + a.ye * este + a.yn * norte];
      }
      if (p[0] < -8 || p[1] < -8 || p[0] > f.ancho + 8 || p[1] > f.alto + 8) continue;
      // `rAs` además de `rPx`: ps1QuitarEstrellas decide con él cómo rellenar.
      var rAs = ps1RadioMascaraAs(e[2]);
      // `i`: fila de `estrellas` de la que sale esta posición, para que la capa
      // de estrellas pueda excluir exactamente las que el parche conserva.
      enPx.push({ x: p[0], y: p[1], rPx: rAs / esc, rAs: rAs, g: e[2], i: i });
    }
    return enPx;
  }

  /* ¿La fuente (x, y, en píxeles del parche) cae dentro de algún componente de
     la escena? El punto se lleva al cielo con el afín inverso (″ de norte/este,
     giro de la skycell incluido) y se compara su radio elíptico —b/a y PA del
     componente, sobre el semieje mayor, igual que ps1FlujoModelo— con el radio
     isofotal r25As. Comparación de dos números en ″: determinista, sin borde
     rasterizado, el mismo veredicto a cualquier resolución. */
  function ps1FuenteEnEscena(escena, a, x, y) {
    for (var i = 0; i < escena.length; i++) {
      var c = escena[i], dx = x - c.cx, dy = y - c.cy;
      var este = a.ex * dx + a.ey * dy, norte = a.nx * dx + a.ny * dy;
      if (ps1RadioEje(c.cos, c.sin, norte, este, c.ba) <= c.r25As) return true;
    }
    return false;
  }

  /* ¿Está el punto en el centro de alguna galaxia o planetaria de la escena?
     Distancia circular en ″ del cielo, no radio elíptico: lo que se mide es el
     error de posición entre los dos catálogos, que no sigue la elipse (ADR 0070).
     En una planetaria acaba en su borde (ADR 0075): muchas caben enteras
     en los 4″, y la estrella de al lado la pinta la capa. */
  function ps1EnCentro(escena, a, x, y) {
    return escena.some(function (c) {
      var dx = x - c.cx, dy = y - c.cy;
      return (c.galaxia || c.planetaria) && Math.hypot(a.ex * dx + a.ey * dy, a.nx * dx + a.ny * dy) <= PS1.centroGalaxiaAs &&
        (!c.planetaria || ps1FuenteEnEscena([c], a, x, y));
    });
  }

  /* ¿Es tan débil la fuente `e` que en la foto no destaca sobre la nebulosa? Su
     pico previsto, contra la mediana de la corona de al lado menos el cielo, en la
     imagen sin borrar nada. Borrarla haría más daño que dejarla: el disco se lleva
     gas, y muchas son gas que Gaia toma por estrella (ADR 0076). Sin luz con que
     compararla, no. */
  function ps1Tenue(datos, ancho, alto, e, esc, cielo) {
    var r1 = PS1.tenueCoronaAs[0], r2 = PS1.tenueCoronaAs[1], n = Math.ceil(r2 / esc), cx = Math.round(e.x), cy = Math.round(e.y), v = [];
    for (var y = Math.max(0, cy - n); y <= Math.min(alto - 1, cy + n); y++) {
      for (var x = Math.max(0, cx - n); x <= Math.min(ancho - 1, cx + n); x++) {
        var d = Math.hypot(x - e.x, y - e.y) * esc, w = datos[y * ancho + x];
        if (d >= r1 && d <= r2 && w === w) v.push(w);
      }
    }
    var luz = v.length ? Float64Array.from(v).sort()[v.length >> 1] - cielo : 0;
    return luz > 0 && Math.pow(10, PS1.tenuePicoLog - 0.4 * e.g) < PS1.tenueParteMax * luz;
  }

  /* ¿Se queda la fuente `e` ({x, y, g, tenue}) en la foto? Está dentro de la escena
     y, con `mlim`, el equipo la ve, es el centro de una galaxia o de una planetaria
     o no destaca sobre una planetaria: `tenue`, que pone ps1QuitarEstrellas porque
     hace falta la imagen sin borrar. En un componente `pisada` no se queda ninguna:
     la foto va ahí sin dato y la pinta la capa. El único veredicto: lo usan ps1QuitarEstrellas,
     ps1FuentesEnEscena (siempre después de ella) y ps1FotoSinEstrellas. */
  function ps1SeConserva(escena, a, e, mlim) {
    if (!ps1FuenteEnEscena(escena, a, e.x, e.y)) return false;
    if (ps1FuenteEnEscena(escena.filter(function (c) { return c.pisada; }), a, e.x, e.y)) return false;
    return !(mlim > 0) || !(e.g > mlim) || ps1EnCentro(escena, a, e.x, e.y) || !!e.tenue;
  }

  /* La foto de una galaxia SIN las estrellas que se quedan en ella (#915, ADR
     0073). Solo sirve para medir cuánta luz es de la galaxia: la que se pinta
     sigue siendo `limpio`. La fuente del centro de una galaxia es su núcleo, no
     una estrella, y no se quita. Van sin `rAs`: aquí hasta el disco ancho se
     rellena por isofotas, porque dejarlo al cielo restaría galaxia. Donde el
     disco tapa isofotas enteras (una estrella junto al núcleo) no hay nada que
     medir, y va el `perfil` del catálogo ajustado por mínimos cuadrados a la
     parte que sí se ve.
     null si no hay ninguna o si el objeto es una nebulosa, cuyo nivel está
     calibrado con sus estrellas dentro. */
  function ps1FotoSinEstrellas(limpio, f, gal, enPx, escena, mlim, perfil) {
    if (gal.clase) return null;
    // shortcut: un núcleo a más de centroGalaxiaAs del centro del catálogo sale de la suma como si fuera una estrella. Diez centros ya están corregidos; les pasa a NGC 1068, NGC 1275 y NGC 3031 (ADR 0074 y 0077). Se quita al corregir su centro en los datos (#940, #941).
    var visibles = enPx.filter(function (e) {
      return ps1SeConserva(escena, f.afin, e, mlim) && !ps1EnCentro(escena, f.afin, e.x, e.y);
    }).map(function (e) { return { x: e.x, y: e.y, rPx: e.rPx }; });
    if (!visibles.length) return null;
    var sinDato = limpio.slice(), tapado = new Uint8Array(limpio.length);
    visibles.forEach(function (e) {
      var r = Math.max(1, e.rPx);
      for (var y = Math.max(0, Math.floor(e.y - r)); y <= Math.min(f.alto - 1, Math.ceil(e.y + r)); y++) {
        for (var x = Math.max(0, Math.floor(e.x - r)); x <= Math.min(f.ancho - 1, Math.ceil(e.x + r)); x++) {
          if (Math.hypot(x - e.x, y - e.y) > r) continue;
          sinDato[y * f.ancho + x] = NaN;
          tapado[y * f.ancho + x] = 1;
        }
      }
    });
    var out = ps1QuitarEstrellas(sinDato, f.ancho, f.alto, visibles, { afin: f.afin, ba: gal.ba, pa: gal.pa });
    var cielo = f.cieloVecino != null ? f.cieloVecino : ps1Cielo(limpio, f.ancho, f.alto), vp = 0, pp = 0, i;
    for (i = 0; i < out.length; i++) {
      if (out[i] === out[i]) { vp += (out[i] - cielo) * perfil[i]; pp += perfil[i] * perfil[i]; }
    }
    for (i = 0; i < out.length; i++) {
      if (!tapado[i]) continue;
      if (out[i] !== out[i]) out[i] = cielo + Math.max(0, vp / pp) * perfil[i];
      // La foto trae galaxia y estrella: la galaxia sola no puede tener más luz que las dos.
      if (out[i] > limpio[i]) out[i] = limpio[i];
    }
    return out;
  }

  /* Filas de `estrellas` que el parche CONSERVA por caer dentro de la escena:
     el mismo veredicto que ps1QuitarEstrellas (ps1SeConserva, mismas posiciones
     enPx), calculado una sola vez.
     Cada fuente Gaia tiene un único propietario visual: si el parche la
     conserva, la capa de estrellas no debe pintarla otra vez encima (ver
     ps1CapaGalaxias). */
  function ps1FuentesEnEscena(estrellas, enPx, afin, escena, mlim) {
    var out = [];
    if (!escena || !escena.length) return out;
    for (var i = 0; i < enPx.length; i++) {
      if (ps1SeConserva(escena, afin, enPx[i], mlim)) out.push(estrellas[enPx[i].i]);
    }
    return out;
  }

  /* ¿Está el punto (px, py) dentro de la elipse de alguno de estos componentes?
     Misma cuenta que ps1FuenteEnEscena, sobre una lista ya filtrada. */
  function ps1PuntoEnCompacta(lista, a, px, py) {
    for (var i = 0; i < lista.length; i++) {
      var c = lista[i], dx = px - c.cx, dy = py - c.cy;
      var este = a.ex * dx + a.ey * dy, norte = a.nx * dx + a.ny * dy;
      if (ps1RadioEje(c.cos, c.sin, norte, este, c.ba) <= c.r25As) return true;
    }
    return false;
  }

  var MORDIDA_MUESTRAS = 64;   // lado de la rejilla con que se mide la elipse

  /* CUÁNTO muerde cada componente COMPACTO de la escena (borde real: PN, SNR):
     array paralelo a `escena` con la fracción de su elipse tapada por los discos
     ANCHOS (rAs > rellenoPlanoMaxAs) de las fuentes que NO se conservan. 0 para
     los no compactos —el borde de una galaxia es una isofota, y sus reglas de
     fusión imagen/modelo están medidas y cerradas (M81/M104): la mordida no las
     reabre—.

     Antes esto era un test binario de CONTACTO (radios elípticos sumados), y por
     eso disparaba de más: el radio de máscara está anclado al fondo del stack
     (mascaraMagRef = 22), no al brillo del objeto, así que sobre una nebulosa
     brillante el ala deja de mandar mucho antes del borde del disco. Medido
     sobre el catálogo, el contacto marcaba OCHO planetarias y la cobertura las
     separa: NGC 7026 y IC 5117 al 100 %, Abell 12 al 79,8 % —el caso que motivó
     la regla, con μ Orionis saturando de verdad la cáscara— contra NGC 7008 al
     43,6 %, NGC 7048 al 33,9 % y NGC 6578, Abell 33 y Abell 72 por debajo del
     9 %, que la perdían por un roce. Ver docs/notas/ngc7008-render-planetarias.md.

     Se muestrea en rejilla en vez de resolver la lente circular-elipse porque el
     veredicto se compara contra un umbral lejos de los extremos y hay varios
     discos que pueden solaparse entre sí: 64×64 da el 1 % de resolución, de
     sobra, y cuesta una vez por parche. */
  function ps1CoberturaMordida(enPx, a, escena) {
    var cob = [], i, j;
    for (i = 0; i < (escena || []).length; i++) cob.push(0);
    if (!a || !escena || !escena.length || !enPx || !enPx.length) return cob;
    var anchas = [];
    for (i = 0; i < enPx.length; i++) {
      var e = enPx[i];
      if (!(e.rAs > PS1.rellenoPlanoMaxAs)) continue;
      if (ps1FuenteEnEscena(escena, a, e.x, e.y)) continue;   // conservada: no borra nada
      anchas.push(e);
    }
    if (!anchas.length) return cob;
    var esc = 1 / Math.hypot(a.xn, a.yn);
    for (j = 0; j < escena.length; j++) {
      var c = escena[j];
      if (!c.compacta) continue;
      var rPx = c.r25As / esc, paso = 2 * rPx / MORDIDA_MUESTRAS, dentro = 0, tapados = 0;
      for (var sy = 0; sy < MORDIDA_MUESTRAS; sy++) {
        for (var sx = 0; sx < MORDIDA_MUESTRAS; sx++) {
          var px = c.cx - rPx + (sx + 0.5) * paso, py = c.cy - rPx + (sy + 0.5) * paso;
          if (!ps1PuntoEnCompacta([c], a, px, py)) continue;
          dentro++;
          for (i = 0; i < anchas.length; i++) {
            var ea = anchas[i], ex = px - ea.x, ey = py - ea.y, rM = Math.max(1, ea.rPx);
            if (ex * ex + ey * ey <= rM * rM) { tapados++; break; }
          }
        }
      }
      if (dentro) cob[j] = tapados / dentro;
    }
    return cob;
  }

  /* ¿Alguna máscara ANCHA muerde la escena difusa lo bastante como para que el
     perfil tenga que tomar el relevo? El disco ancho se deja al nivel del cielo
     (ver ps1QuitarEstrellas) confiando en que (1−w)·perfil rellene lo borrado;
     con la mayor parte del objeto tapada, ese relleno deja de ser opcional: sin
     él sale NEGRO (Abell 12 bajo la máscara de μ Orionis: 60″ de disco a 47″ del
     centro de una cáscara de 19″). El veredicto viaja en las medidas del halo y
     lo consume ps1HaloActivo.
     Por debajo del umbral la respuesta ya no es el perfil sino conservar la
     imagen: la máscara se recorta en el borde del objeto (ver ps1QuitarEstrellas),
     así que aquí tampoco hay ausencia que rellenar. */
  function ps1MascaraMuerdeEscena(enPx, a, escena) {
    if (!a || !escena || !escena.length) return false;
    var cob = ps1CoberturaMordida(enPx, a, escena);
    for (var i = 0; i < cob.length; i++) if (cob[i] >= PS1.mordidaCobMin) return true;
    return false;
  }

  /* Compañeras demasiado débiles para el corte del catálogo (BT_MAX de
     gen_galaxias.py) pero SÍ visibles con equipo real —caso
     NGC 7335, B=14,44, junto a NGC 7331— y catalogadas en SIMBAD/NED. Sin
     modelo de Sérsic ni anclaje: solo protegen su núcleo en ps1EscenaEnParche
     con un radio dado, no calculado, para que ps1QuitarEstrellas no lo trate
     como estrella Gaia suelta. Engordar esta lista NO es enmascarar por
     nombre (ver ps1EscenaEnParche/NGC 5195): es dato astrométrico real de una
     fuente que el RC3 no cubre, igual que el propio RC3 es dato real de las
     que sí cubre. Cada fila: [nombre, RA°, Dec°, radio de protección ″ sobre
     el semieje mayor, b/a, PA°]. Fuente: SIMBAD (query 15-ago-2026). */
  var PS1_PROTECCION_SIN_MODELO = [
    ['NGC 7335', 339.33088, 34.44785, 43.3, 0.64, 150]
  ];

  /* Proyección cielo→píxel del parche: WCS del recorte si la hay, afín si no.
     Compartida por los dos orígenes de la escena (catálogo y protección sin
     modelo) para no duplicar la fórmula. */
  function ps1ProyectarEnParche(f, gal, a, cos0, ra, dec) {
    var p = f.wcs ? ps1CieloAPixel(f.wcs, ra, dec) : null;
    if (!p) {
      var este = ((((ra - gal.ra) + 540) % 360) - 180) * cos0 * 3600;
      var norte = (dec - gal.dec) * 3600;
      p = [a.cx + a.xe * este + a.xn * norte, a.cy + a.ye * este + a.yn * norte];
    }
    return p;
  }

  /* Escena difusa del parche: los componentes del catálogo que asoman por él,
     cada uno como elipse isofotal en píxeles del parche. `campo` son las filas
     ya mapeadas de ps1GalaxiasDelCampo (la propia galaxia incluida): así el
     parche de M51 protege también a NGC 5195 sin saber quién es, y una escena
     futura con más componentes difusos (nebulosa + cúmulo asociado) entra por
     la misma puerta. El radio es el de la isofota μ=muEscena del mismo modelo
     de Sérsic que ancla el nivel: la escena es lo que se está REPRODUCIENDO, no
     una opinión sobre a quién pertenece cada estrella.
     El centro sale de la WCS del recorte si la hay, como las estrellas; con el
     afín solo, igual de válido a estas distancias. Componentes cuya elipse no
     toca el parche se descartan: no pueden decidir sobre ninguna fuente.
     Además de `campo`, PS1_PROTECCION_SIN_MODELO aporta compañeras sin
     Sérsic con su propio radio de protección (no calculado, dado). */
  function ps1EscenaEnParche(f, gal, campo) {
    var a = f.afin || ps1AfinParche(f, gal);
    var esc = 1 / Math.hypot(a.xn, a.yn);
    var cos0 = Math.cos(gal.dec * Math.PI / 180);
    var out = [];
    for (var i = 0; i < (campo || []).length; i++) {
      var g = campo[i], r25 = ps1RadioBordeAs(g), borde = r25 > 0;
      if (!borde) {
        var comps = ps1ComponentesSersic(g);
        for (var j = 0; j < comps.length; j++) {
          var r = ps1RadioIsofota(comps[j], PS1.muEscena);
          if (r > r25) r25 = r;
        }
      }
      if (!(r25 > 0)) continue;
      var p = ps1ProyectarEnParche(f, gal, a, cos0, g.ra, g.dec);
      var mPx = r25 / esc;
      if (p[0] < -mPx || p[1] < -mPx || p[0] > f.ancho + mPx || p[1] > f.alto + mPx) continue;
      var paR = (g.pa || 0) * Math.PI / 180;
      out.push({
        cx: p[0], cy: p[1], cos: Math.cos(paR), sin: Math.sin(paR),
        ba: (g.ba > 0 && g.ba <= 1) ? g.ba : 1, r25As: r25,
        // Borde REAL (clases compactas, ver ps1RadioBordeAs): el único caso en
        // que una máscara ancha que muerda la elipse fuerza el perfil
        // (ps1MascaraMuerdeEscena). En una isofota de galaxia no: sus reglas
        // de fusión están medidas aparte y no se cambian desde aquí.
        compacta: borde,
        // Su centro no se borra (ps1EnCentro); en la planetaria, tampoco lo que no destaca (ps1Tenue).
        galaxia: !g.clase, planetaria: g.clase === 'PN'
      });
    }
    for (var k = 0; k < PS1_PROTECCION_SIN_MODELO.length; k++) {
      var pr = PS1_PROTECCION_SIN_MODELO[k], r25b = pr[3];
      var p2 = ps1ProyectarEnParche(f, gal, a, cos0, pr[1], pr[2]);
      var mPx2 = r25b / esc;
      if (p2[0] < -mPx2 || p2[1] < -mPx2 || p2[0] > f.ancho + mPx2 || p2[1] > f.alto + mPx2) continue;
      var paR2 = (pr[5] || 0) * Math.PI / 180;
      out.push({
        cx: p2[0], cy: p2[1], cos: Math.cos(paR2), sin: Math.sin(paR2),
        ba: (pr[4] > 0 && pr[4] <= 1) ? pr[4] : 1, r25As: r25b, galaxia: true
      });
    }
    return out;
  }

  /* Parche listo para pintar: descargado, sin las estrellas ajenas a la escena
     y anclado a la mag V del catálogo. `estrellas` es la muestra de Gaia del
     campo ([ra, dec, g, …][]); `catalogo` (opcional), el catálogo de galaxias:
     de él sale la escena que decide qué fuentes se conservan (las compañeras
     que asoman por el parche incluidas). Sin catálogo, la escena es la propia
     galaxia sola, que ya protege su núcleo. */
  /* `cancel` (opcional): {vivo, signal} de la vista que lo pide. El signal corta
     la descarga si nadie más la espera; `vivo` decide, ya con el parche
     descargado, si merece la pena el trabajo de CPU de debajo (máscara,
     relleno, anclaje: cientos de ms por galaxia) o la vista ya está superada. */
  function ps1ParcheDeGalaxia(gal, estrellas, catalogo, mlim, notas, cancel) {
    cancel = cancel || {};
    return ps1FuenteParche(gal, notas, cancel.signal).then(function (f) {
      if (!f) return null;
      if (cancel.vivo && !cancel.vivo()) return null;
      // Cómo está puesta la rejilla del recorte respecto al cielo. Una vez por
      // galaxia: no depende del ocular ni del aumento.
      f.afin = ps1AfinParche(f, gal);
      // La escena se busca alrededor de la GALAXIA con el lado de SU parche:
      // entra todo componente catalogado que pueda asomar por él.
      var vecinos = catalogo ? ps1GalaxiasDelCampo(catalogo, gal.ra, gal.dec, gal.ladoArcmin) : [gal];
      var enPx = ps1EstrellasEnPixeles(f, gal, estrellas);
      var escena = ps1EscenaEnParche(f, gal, vecinos);
      var limpio = ps1QuitarEstrellas(f.datos, f.ancho, f.alto, enPx,
        { afin: f.afin, ba: gal.ba, pa: gal.pa, escena: escena, mlim: mlim });
      var comps = ps1ComponentesSersic(gal);
      var perfil = ps1PerfilEnParche(comps, gal.pa, f.ancho, f.alto, f.afin);
      var sinEstrellas = ps1FotoSinEstrellas(limpio, f, gal, enPx, escena, mlim, perfil);
      var datos = ps1AnclarACatalogo(limpio, f.ancho, f.alto, {
        magV: gal.magV, n: gal.n, reArcsec: gal.reArcsec,
        ladoArcmin: gal.ladoArcmin, escalaAs: f.escalaAs,
        // Cielo y σ medidos fuera del objeto, si la textura los publica (#286).
        cielo: f.cieloVecino, sigma: f.sigmaVecino,
        // Apertura de anclaje si el parche creció (ADR 0037, #560).
        ladoApertura: f.ladoApertura,
        sinEstrellas: sinEstrellas
      });
      /* Peso y reanclaje de la mezcla: una vez por galaxia, no por fotograma ni
         por píxel. Dependen solo del parche y del catálogo, no de la escena. */
      var peso = ps1PesoImagen(datos, f.ancho, f.alto, f.escalaAs);
      var halo = ps1MedidasHalo(gal, comps);
      // Máscara ancha sobre la escena: el perfil pasa a ser obligatorio
      // (ps1HaloActivo), o lo borrado al cielo queda negro.
      halo.mordida = ps1MascaraMuerdeEscena(enPx, f.afin, escena);
      return {
        ra: gal.ra, dec: gal.dec, ladoArcmin: gal.ladoArcmin,
        ancho: f.ancho, alto: f.alto, afin: f.afin,
        // Modelo del catálogo para lo de más allá de la imagen (ver
        // ps1PintarParche). Se calcula una vez por galaxia, no por píxel; lo
        // único que falta al pintar es el cielo de la escena.
        comps: comps, pa: gal.pa, halo: halo,
        // Tamaño intrínseco (arcmin) para la ley H2c; inerte con FOT.H2C nula.
        thetaIntArcmin: ps1ThetaIntDeGal(gal, comps),
        peso: peso, escalaMezcla: ps1EscalaMezcla(sinEstrellas || datos, peso, perfil),
        // El perfil en la rejilla del parche solo lo necesita ps1ReponerNaN, y
        // son 4 MB por galaxia: sin bandera no se guarda.
        perfil: PS1.confianzaLocalNaN ? perfil : null,
        // Fuentes Gaia conservadas dentro de la escena: la capa de estrellas
        // las excluye para no representarlas dos veces (parche + sprite).
        enEscena: ps1FuentesEnEscena(estrellas || [], enPx, f.afin, escena, mlim),
        // La misma escena, para PS1.opacidadInternaEscena (unas pocas elipses).
        escena: escena,
        datos: datos
      };
    });
  }

  /* Profundidad de la consulta de Gaia con la capa encendida: la máscara del
     parche necesita TODAS las estrellas que PanSTARRS registra, no solo las que
     este equipo llega a ver. Con un equipo modesto magConsultaGaia se queda en
     15-16 y el parche salía granulado. Pintar no cambia: dibujar() sigue
     cortando en la magnitud límite. El proxy ordena por Gmag, así que si el TOP
     se agota se pierden las débiles, no las brillantes. Lo aplica cada llamador
     a SU consulta, y solo donde la capa se pinta: la vista de placa no la
     necesita. */
  function ps1MagConsulta(mag) {
    return GALAXIAS_IMAGEN ? Math.max(mag, PS1.mascaraProf) : mag;
  }

  /* Fila del RC3 del objeto que se está mirando, si el campo está centrado en
     una galaxia del catálogo. La tolerancia es de 2′ porque el centro del RC3 y
     el del catálogo del simulador no siempre coinciden al segundo. Solo la usa
     el aviso: de las compañeras del campo no se dice nada (en Virgo saldrían
     cinco líneas sobre galaxias que el observador ni buscaba). */
  var APUNTADA_ARCMIN = 2;

  /* Lo que ve el observador para cada motivo. El motivo lo pone
     ps1FuenteParche LEYENDO EL MANIFIESTO, no una petición que falla: los
     objetos declarados `fila` no emiten ninguna y aun así dicen su causa.
     Por eso ningún texto de aquí habla de servicios: «el servicio de imágenes
     no responde» es exclusivo del respaldo al proxy, y vive en ps1CapaGalaxias.
     Motivos del manifiesto (los congela la cabecera de gen_dso_texturas.js):
     sur, no-cabe, sin-cobertura, pisada, ausencia-excesiva, celda-perdida. La
     frontera añade los suyos —sin-textura, sidecar y los diez de
     BitacoraPNG16.MOTIVOS—, y
     esos NO se enumeran aquí: un motivo con nombre nuevo no puede acabar
     diciendo que el servicio no responde, así que lo que no está en la tabla
     cae en ILEGIBLE, que es lo que tienen todos en común. */
  var TAPADA = 'la imagen está tapada por una estrella brillante; ' +
    'se muestra el modelo del catálogo';
  var ILEGIBLE = 'la imagen de este objeto no se pudo leer; se muestra el modelo del catálogo';
  /* No es un fallo de imagen: la imagen está. Es que su cielo no se pudo medir
     fuera del objeto y el suelo sale del borde del recorte, que en un objeto
     que llena su parche va alto y apaga lo más tenue (#287, ADR 0028). */
  var CIELO_SIN_MEDIR = 'el cielo de esta imagen no se pudo medir fuera del objeto: ' +
    'el suelo sale del borde del recorte y puede apagar lo más tenue';
  var MOTIVO_CUBIERTA = 'cubierta';
  var TEXTO_AVISO = {
    /* ADR 0034: el objeto está DENTRO del parche de lado medido de una
       nebulosa vecina mayor, que lo pinta anclado al brillo de ESA. No falta
       imagen —y por eso nada de servicios—, pero su luz propia puede quedar
       bajo el umbral: en NGC 2064 y NGC 2067, dentro de M78, se queda. */
    'cubierta': 'se pinta como parte de la imagen de la nebulosa vecina que la contiene, ' +
                'con el brillo de esa; su nebulosidad propia puede no llegar a verse',
    'sur': 'sin imagen de cartografiado: PanSTARRS no cubre por debajo de −30° de declinación',
    'no-cabe': 'sin imagen de cartografiado: esta galaxia es mayor que el recorte que sirve PanSTARRS, ' +
      'y el stack pierde su disco exterior al restar el fondo; se muestra el campo sin ella',
    'sin-cobertura': 'el cartografiado no cubre este campo',
    'pisada': TAPADA,
    /* No es una estrella encima: es que el stack no tiene datos donde está el
       objeto (#229). El §5 del objetivo le daba el texto de `pisada`, pero desde
       que el generador lo emite —NGC 1982, el núcleo de Orión, demasiado
       brillante para el stack— decirle al observador que hay una estrella
       tapando sería falso. */
    'ausencia-excesiva': 'el cartografiado no tiene imagen donde está este objeto; ' +
      'se muestra el modelo del catálogo',
    /* Ni el cielo ni el fichero: la descarga llegó a trozos y no se publicó una
       imagen con un agujero rectangular dentro (#259). Es pasajero —la
       siguiente generación lo vuelve a pedir—, y por eso no dice que no hay
       imagen, sino que todavía no la hay. */
    'celda-perdida': 'la imagen de este objeto llegó incompleta y no se ha publicado; ' +
      'se muestra el modelo del catálogo',
    'sin-textura': 'este objeto todavía no tiene imagen publicada; se muestra el modelo del catálogo',
    /* El único del códec que no habla del fichero sino del navegador
       (BitacoraPNG16): quien lo ve no puede hacer nada con ESE objeto, pero
       sabe que le pasa con todos. */
    'sin-descompresor': 'este navegador no sabe leer las imágenes del cielo profundo; ' +
      'se muestra el modelo del catálogo'
  };

  function ps1TextoAviso(motivo) {
    if (!motivo) return '';
    return TEXTO_AVISO[motivo] || ILEGIBLE;
  }

  function ps1FilaApuntada(catalogo, ra0, dec0) {
    var cos0 = Math.cos(dec0 * Math.PI / 180), tol = APUNTADA_ARCMIN / 60;
    var mejor = null, dmin = Infinity;
    for (var i = 0; i < (catalogo || []).length; i++) {
      var g = catalogo[i];
      var dra = ((((g[2] - ra0) + 540) % 360) - 180) * cos0;
      var d = Math.hypot(dra, g[3] - dec0);
      if (d <= tol && d < dmin) { dmin = d; mejor = g; }
    }
    return mejor;
  }

  /* Capa de galaxias del campo con su imagen real de PanSTARRS. Vive aquí, y no
     en cada llamador, porque los dos puntos de uso —el simulador y el generador
     de imagen del formulario de registro— tienen que pintar lo mismo; la vez
     anterior se tocó uno y se olvidó el otro.

     El parche tarda segundos, así que el campo de estrellas ya está pintado
     cuando esto arranca y cada galaxia repinta cuando llega la suya; si no
     llega, se queda lo de siempre. La promesa resuelve cuando no queda parche
     pendiente —el formulario la espera para subir la imagen ya completa— y
     nunca rechaza: sin imagen, la vista es la de antes de esta capa.

     `o`: {ra0, dec0, arcmin, size, estrellas, catalogo, vivo, signal, thNiebla}.
     `thNiebla` es la escala de juicio de la niebla o del velo que haya debajo, en
     arcmin: sin ella, el repintado los juzga con otro umbral (#857). `signal`
     corta la descarga del parche si la vista queda superada. `vivo` es el
     testigo de que la petición sigue siendo la actual (el observador puede haber
     cambiado de campo mientras el parche viajaba). */
  function ps1CapaGalaxias(difuso, ctx, cielo, capaEst, o) {
    if (!GALAXIAS_IMAGEN) return Promise.resolve({ aviso: '' });
    /* Copia de `cielo` para el repintado: lleva la luz del parche (difusoParcheDe),
       que se acumula y no puede sobrevivir a este render, y el techo del realce
       para la niebla y el velo que haya debajo. */
    var cieloParche = {};
    for (var k in cielo) if (Object.prototype.hasOwnProperty.call(cielo, k)) cieloParche[k] = cielo[k];
    cieloParche.realceMax = PS1.realceMax;
    /* Sin catálogo explícito, la capa incluye TAMBIÉN las nebulosas cuya clase
       trata el pipeline: si el defecto fuese solo BITACORA_GALAXIAS, quien no
       lo pasa (el generador de imagen del formulario) nunca vería una
       planetaria como NGC 6905, que sí ve el simulador de oculares. */
    var catalogo = o.catalogo || (typeof window !== 'undefined'
      ? ps1CatalogoDifuso(window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS)
      : null);
    var campo = ps1GalaxiasDelCampo(catalogo, o.ra0, o.dec0, o.arcmin);
    var apuntada = ps1FilaApuntada(catalogo, o.ra0, o.dec0);
    var vivo = o.vivo || function () { return true; };
    var apuntadaSinParche = false, aproximadaPintada = false;
    /* Propietario visual único: las fuentes que un parche conserva dentro de su
       escena salen del dibujo de estrellas antes del repintado, para no verse
       dos veces (en la imagen del parche Y como sprite). Se acumulan entre
       parches —en un campo con varios cada repintado respeta las de todos— y
       la capa se reconstruye de las filas crudas (el raster ya mezclado no se
       puede filtrar). Sin parche no se excluye nada: las estrellas quedan
       pintadas como siempre. */
    var excluidas = [];
    function capaSinExcluidas() {
      if (!excluidas.length || !o.estrellasDibujo || !o.opEstrellas) return capaEst;
      var filtradas = [];
      for (var i = 0; i < o.estrellasDibujo.length; i++) {
        if (excluidas.indexOf(o.estrellasDibujo[i]) === -1) filtradas.push(o.estrellasDibujo[i]);
      }
      return R().capaEstrellas(filtradas, o.opEstrellas, o.size);
    }
    /* Magnitud límite del equipo: profundidad a la que el parche conserva sus
       estrellas dentro de la escena (la misma a la que dibujar() corta los
       sprites de fuera). `render` la trae hecha; sin ella se calcula del cielo. */
    var mlim = (o.mlim > 0) ? o.mlim : R().magLimite({
      apertura: o.apertura, aumentos: cielo.aumentos, sqm: cielo.sqm, pupilaOjo: cielo.pupilaOjo
    });
    /* La causa del objeto APUNTADO, y solo de él: es el único del que se avisa. */
    var notasApuntada = {};
    return Promise.all(campo.map(function (gal) {
      var esLaApuntada = !!apuntada && gal.ra === apuntada[2] && gal.dec === apuntada[3];
      return ps1ParcheDeGalaxia(gal, o.estrellas, catalogo, mlim,
                                esLaApuntada ? notasApuntada : null,
                                { vivo: vivo, signal: o.signal }).then(function (parche) {
        if (!parche) { if (esLaApuntada && vivo()) apuntadaSinParche = true; return; }
        if (!vivo()) return;
        for (var x = 0; x < (parche.enEscena || []).length; x++) {
          if (excluidas.indexOf(parche.enEscena[x]) === -1) excluidas.push(parche.enEscena[x]);
        }
        // `cielo`: el mismo objeto que pinta el fondo. De ahí sale el umbral de
        // contraste de la rampa de opacidad (Fcielo·Cmin); la puerta del halo no
        // mira el cielo, solo el objeto.
        ps1PintarParche(difuso, parche, {
          ra0: o.ra0, dec0: o.dec0, arcmin: o.arcmin, size: o.size, cielo: cieloParche,
          apertura: o.apertura
        });
        R().pintarFot(difuso, ctx, cieloParche, capaSinExcluidas(), o.thNiebla);
        if (esLaApuntada && ps1EsAproximada(gal.nombre)) aproximadaPintada = true;
      }).catch(function () { /* una galaxia que falla no tumba el campo entero */ });
    })).then(function () {
      /* Aviso SOLO del objeto apuntado, y con la causa: cambia lo que el
         observador puede hacer. Por el sur no hay nada que esperar; por tamaño
         tampoco, pero el motivo es otro y merece decirse; por caída, sí.
         Fuera del RC3 no se avisa: no había nada prometido.

         El motivo manda, y sale del MANIFIESTO: la fila del apuntado lo trae
         hecho, lo haya pedido alguien o no —los del sur y los que no caben ni
         llegan a entrar en el campo, así que su causa no puede venir de una
         petición—. De la frontera (notasApuntada) solo llegan los motivos que
         el manifiesto no puede saber: la textura ilegible y la fila que falta.
         Las dos comprobaciones locales quedan para el catálogo más nuevo que el
         manifiesto (sin fila, con el respaldo encendido: nadie ha declarado
         nada y el 502 del proxy no distingue el sur de una caída), y el
         servicio, para ese mismo camino. */
      /* Aproximada (ADR 0060): con parche, su aviso y nada más; sin él, solo
         Gaia y ningún aviso: ni de servicio ni de textura. */
      if (apuntada && ps1EsAproximada(ps1NombreFila(apuntada))) {
        return { aviso: aproximadaPintada ? TEXTO_APROXIMADA : '', aproximada: aproximadaPintada };
      }
      var filaAp = apuntada ? ps1FilaTextura(ps1NombreFila(apuntada)) : null;
      /* Una fila declarada sin motivo (manifiesto viejo) es «no hay imagen»,
         que es lo único que se sabe de ella; sin esto caería hasta el servicio,
         que es lo que no puede pasar: de esa fila nadie pidió nada. */
      var aviso = ps1TextoAviso(filaAp && filaAp[1] === 'fila'
        ? (filaAp[6] || 'sin-textura') : notasApuntada.motivo);
      /* Cubierta (ADR 0034): la pinta el parche de su dueño, así que su
         «sin parche» no es una caída del servicio. Su texto ya está puesto y
         ninguna de las ramas de abajo le aplica. */
      var cubierta = !!filaAp && filaAp[1] === 'fila' && filaAp[6] === MOTIVO_CUBIERTA;
      if (cubierta) {
        aviso = TEXTO_AVISO[MOTIVO_CUBIERTA];
      } else if (!aviso && apuntada && !(apuntada[3] > PS1.decMin)) {
        aviso = TEXTO_AVISO['sur'];
      } else if (!aviso && apuntada && !ps1CabeEnParche(apuntada)) {
        aviso = TEXTO_AVISO['no-cabe'];
      } else if (!aviso && apuntadaSinParche) {
        aviso = 'el servicio de imágenes no responde; se muestra el campo sin la galaxia';
      } else if (!aviso && notasApuntada.cieloMotivo) {
        /* El último de todos, y solo si no hay ninguno: aquí la imagen SÍ está
           y se pinta. Lo que falta es el cielo medido fuera del objeto, así que
           el suelo sale del marco del recorte —la ley vieja, que es lo único
           que queda— y eso se dice en vez de callarse (#287, ADR 0028). Todos
           los motivos comparten texto: al observador le cambia lo mismo, y el
           motivo exacto vive en el sidecar, que es quien lo va a arreglar. */
        aviso = CIELO_SIN_MEDIR;
      }
      return { aviso: aviso };
    });
  }

  window.BitacoraPS1 = {
    cfg: PS1,
    PS1_CLN_APROXIMADAS: PS1_CLN_APROXIMADAS,
    ps1LadoArcmin: ps1LadoArcmin,
    ps1LadoDeFila: ps1LadoDeFila,
    ps1LadoSeMide: ps1LadoSeMide,
    ps1EscaleraLados: ps1EscaleraLados,
    ps1MarcoLlegaAlCielo: ps1MarcoLlegaAlCielo,
    ps1LadoSinRecorte: ps1LadoSinRecorte,
    ps1SalidaParche: ps1SalidaParche,
    ps1UrlParche: ps1UrlParche,
    ps1IdTextura: ps1IdTextura,
    ps1FilaTextura: ps1FilaTextura,
    ps1LeerTextura: ps1LeerTextura,
    ps1FuenteParche: ps1FuenteParche,
    ps1ParcheDeGalaxia: ps1ParcheDeGalaxia,
    parseFITS: parseFITS,
    ps1CieloAPixel: ps1CieloAPixel,
    ps1AfinParche: ps1AfinParche,
    ps1Cielo: ps1Cielo,
    ps1SigmaCielo: ps1SigmaCielo,
    ps1RadioMascaraAs: ps1RadioMascaraAs,
    ps1MascaraMuerdeEscena: ps1MascaraMuerdeEscena,
    ps1CoberturaMordida: ps1CoberturaMordida,
    ps1QuitarEstrellas: ps1QuitarEstrellas,
    ps1FotoSinEstrellas: ps1FotoSinEstrellas,
    ps1FraccionLuz: ps1FraccionLuz,
    ps1ComponentesSersic: ps1ComponentesSersic,
    ps1FlujoModelo: ps1FlujoModelo,
    ps1RadioHaloAs: ps1RadioHaloAs, ps1ThetaIntArcmin: ps1ThetaIntArcmin,
    ps1PesoImagen: ps1PesoImagen,
    ps1PerfilEnParche: ps1PerfilEnParche,
    ps1EscalaMezcla: ps1EscalaMezcla,
    ps1ConcentracionTeorica: ps1ConcentracionTeorica,
    ps1NDeConcentracion: ps1NDeConcentracion,
    ps1ConcentracionN: ps1ConcentracionN,
    ps1EjesArcmin: ps1EjesArcmin,
    ps1BrilloMedio: ps1BrilloMedio,
    ps1MedidasHalo: ps1MedidasHalo,
    ps1HaloActivo: ps1HaloActivo,
    ps1Opacidad: ps1Opacidad,
    ps1SoporteLocal: ps1SoporteLocal,
    ps1FlujoConOpacidad: ps1FlujoConOpacidad,
    ps1AnclarACatalogo: ps1AnclarACatalogo,
    ps1PintarParche: ps1PintarParche,
    ps1PsfParche: ps1PsfParche,
    ps1ThetaAdd: ps1ThetaAdd,
    ps1DatosConPsf: ps1DatosConPsf,
    ps1CabeEnParche: ps1CabeEnParche,
    ps1CatalogoDifuso: ps1CatalogoDifuso,
    ps1NombreFila: ps1NombreFila,
    ps1RadioBordeAs: ps1RadioBordeAs,
    ps1ThetaIntDeGal: ps1ThetaIntDeGal,
    ps1GalaxiasDelCampo: ps1GalaxiasDelCampo,
    ps1CampoVecino: ps1CampoVecino,
    ps1CieloDeSidecar: ps1CieloDeSidecar,
    ps1LadoApertura: ps1LadoApertura,
    ps1CieloCampo: ps1CieloCampo,
    ps1EstrellasEnPixeles: ps1EstrellasEnPixeles,
    ps1EscenaEnParche: ps1EscenaEnParche,
    ps1FuenteEnEscena: ps1FuenteEnEscena,
    ps1FuentesEnEscena: ps1FuentesEnEscena,
    ps1MagConsulta: ps1MagConsulta,
    ps1CapaGalaxias: ps1CapaGalaxias,
    set galaxiasImagen(v) { GALAXIAS_IMAGEN = !!v; },
    get galaxiasImagen() { return GALAXIAS_IMAGEN; },
    set proxyUrl(u) { PS1_PROXY_URL = u; },
    get proxyUrl() { return PS1_PROXY_URL; },
    set texturasUrl(u) { TEXTURAS_URL = u; },
    get texturasUrl() { return TEXTURAS_URL; }
  };
})();
