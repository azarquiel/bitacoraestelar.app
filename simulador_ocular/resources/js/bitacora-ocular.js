/* ===========================================================================
 * BITÁCORA MESSIER · Simulador de visión por ocular
 * ---------------------------------------------------------------------------
 * Reproduce cómo se vería el objeto elegido —una estrella de carbono de la
 * Astronomical League o cualquier otro objeto— a través del telescopio y el
 * ocular elegidos. Telescopio y ocular se eligen del catálogo global de equipo
 * con el buscador común (BitacoraBase, el mismo de Mi flota); el objeto, del
 * selector de dos pestañas (estrellas de carbono / cualquier objeto).
 *
 * Orígenes de imagen:
 *   · hips      → PanSTARRS DR1 (HiPS), sin dependencias.
 *   · dss       → placas del DSS vía dss-proxy.php.
 *   · canvas-2d → SOLO las estrellas reales de Gaia DR3 sobre fondo negro, con
 *                 la misma proyección que la superposición de Gaia sobre las
 *                 otras vistas (misma posición de estrellas).
 *
 * Va SUBIDO POR FTP a /wp-content/uploads/bitacora/.
 * =========================================================================== */

(function () {
  'use strict';

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', arrancar);
  } else {
    arrancar();
  }

  function arrancar() {
    try {
      var $ = function (id) { return document.getElementById(id); };
      if (!$('sim-vista')) return;   // el bloque del simulador no está en la página

      /* ══════════════════ CONFIGURACIÓN ══════════════════ */
      // Cúmulos abiertos: 3 destacados con nombre propio, más el catálogo general
      // cargado desde cumulos-abiertos-datos.js (window.BITACORA_CUMULOS_ABIERTOS).
      // Cada entrada lleva su marca `carbono:false` para el render de la ficha.
      var CATALOGO_CUMULOS = [
          { id: 'M35',      nombre: 'M35 · Cúmulo abierto (NGC 2168)',   constelacion: 'Gemini',    ra: '06 08 54', dec: '+24 20 00', tipo: 'cúmulo abierto', carbono: false },
          { id: 'M39',      nombre: 'M39 · Cúmulo abierto (NGC 7092)',   constelacion: 'Cygnus',    ra: '21 31 48', dec: '+48 26 55', tipo: 'cúmulo abierto', carbono: false },
          { id: 'NGC 7789', nombre: 'NGC 7789 · Rosa de Carolina',       constelacion: 'Cassiopeia', ra: '23 57 24', dec: '+56 42 56', tipo: 'cúmulo abierto', carbono: false }
      ].concat((window.BITACORA_CUMULOS_ABIERTOS || []).map(function (e) {
        return {
          id: e[0], nombre: e[0] + ' · Cúmulo abierto', constelacion: e[1],
          ra: degAHms(e[2]), dec: degADms(e[3]), mag: e[4],
          tipo: 'cúmulo abierto', carbono: false
        };
      }));
      // Estrellas de carbono: catálogo de la Astronomical League, cargado desde el
      // módulo estrellas-carbono-datos.js (window.BITACORA_CARBONO). Se marca
      // `carbono:true` para que la ficha resalte su color rojo-anaranjado.
      var CATALOGO_CARBONO = (window.BITACORA_CARBONO || []).map(function (e) {
        return {
          id: e.id, nombre: e.nombre, constelacion: e.constelacion, abrev: e.abrev,
          ra: e.ra, dec: e.dec, mag: e.mag, tipo: e.tipo, carbono: true
        };
      });
      // Estrellas dobles: catálogo unificado (AL + Cambridge + RASC + WDS), cargado
      // desde estrellas-dobles-datos.js (window.BITACORA_DOBLES). Se marca `doble:true`
      // para que la ficha muestre Mag1/Mag2/Sep, las insignias de catálogo y el veredicto
      // de resolución (Dawes + aumento). Las posiciones las sigue mandando Gaia, y
      // las componentes que no trae salen del catálogo de estrellas que Gaia DR3
      // no trae, generado con esos mismos ángulos y tipos (scripts/gen_hipparcos.py).
      var CATALOGO_DOBLES = (window.BITACORA_DOBLES || []).map(function (e) {
        return {
          id: e.id, nombre: e.nombre, constelacion: e.constelacion, abrev: e.abrev,
          ra: e.ra, dec: e.dec, tipo: e.tipo,
          mag1: e.mag1, mag2: e.mag2, sep: e.sep, pa: e.pa,
          spect1: e.spect1, spect2: e.spect2,
          catalogos: e.catalogos, aliases: e.aliases, alias: e.aliases,
          doble: true
        };
      });
      // Cúmulos globulares: catálogo de Harris (1996, rev. 2010), cargado desde
      // globulares-datos.js (window.BITACORA_GLOBULARES). r_h del catálogo es
      // radio de MEDIA LUZ, no de marea: r_tidal sale de r_c·10^c (ver
      // perfilKing en bitacora-gaia-render.js).
      var CATALOGO_GLOBULARES = (window.BITACORA_GLOBULARES || []).map(function (e) {
        var rc = e[4], c = e[6];
        return {
          id: e[0],
          nombre: e[1] ? (e[1] + ' · Cúmulo globular (' + e[0] + ')') : (e[0] + ' · Cúmulo globular'),
          constelacion: '', ra: degAHms(e[2]), dec: degADms(e[3]),
          tipo: 'cúmulo globular', carbono: false, doble: false, globular: true,
          rCore: rc, rTidal: rc * Math.pow(10, c), muV0: e[7],
          // Ficha física para bitacora-cumulos.js: la MISMA que usa el registro.
          cumulo: window.BitacoraCumulos ? window.BitacoraCumulos.fichaDeFila(e) : null
        };
      });
      // Códigos de catálogo -> nombre largo (fuente: mapa/datos/catalogos_dobles.csv).
      var CAT_DOBLES_NOMBRE = {
        AL:   'Double Star Club (Astronomical League)',
        CDSA: 'Cambridge Double Star Atlas',
        RASC: 'Royal Astronomical Society of Canada Double Star Program',
        WDS:  'Washington Double Star Catalog (WDS 2024.08)'
      };

      // Categorías del selector de objeto. La clave coincide con data-cat del HTML.
      // Los cúmulos (abiertos y globulares) y las estrellas dobles no tienen pestaña
      // propia: viven en el buscador de "Cualquier objeto" (ver catalogoLibre), junto
      // a galaxias y nebulosas.
      var CATALOGOS_OBJ = { carbono: CATALOGO_CARBONO };
      // Se abre con Y CVn y no con la primera de la lista (TW Oph), que cae en plena
      // Vía Láctea: con un equipo sin caché, Gaia tarda minutos en servir su campo.
      var objetoSel = CATALOGO_CARBONO.find(function (e) { return e.id === 'Y CVN'; }) || CATALOGO_CARBONO[0];

      var TELE_EJEMPLO = [{ id: '_t200', vendor: '', modelo: 'Newton 200/1200 (ejemplo)', optica: 'Newtonian', apertura_mm: 200, focal_mm: 1200 }];
      var OCULARES_EJEMPLO = [
        { id: '_o31', vendor: '', modelo: '31 mm (ejemplo)',   focal_mm: 31,   campo_aparente: 82 },
        { id: '_o18', vendor: '', modelo: '17,5 mm (ejemplo)', focal_mm: 17.5, campo_aparente: 95 },
        { id: '_o9',  vendor: '', modelo: '9 mm (ejemplo)',    focal_mm: 9,    campo_aparente: 100 },
        { id: '_o5',  vendor: '', modelo: '5 mm (ejemplo)',    focal_mm: 5,    campo_aparente: 60 }
      ];

      // Tope de SkyView (3°): vive en el módulo compartido, con el del ESO (#383).
      var DSS_MAX_ARCMIN = window.BitacoraGaiaRender.dssMaxArcmin;
      // Tope del Canvas-2D de Gaia: 6° de lado. No lo fija ningún servidor de
      // placas, sino el radio de consulta del módulo compartido; cubre oculares de
      // campo ancho y binoculares.
      var GAIA_MAX_ARCMIN = 360;
      var AFOV_REF = 110;
      /* Lado del lienzo en píxeles, RECALCULADO en cada render (ver tamRender):
         el hueco donde se enseña mide una cosa en la página y otra a pantalla
         completa. Techos distintos porque el coste no es el mismo: el Canvas-2D
         de Gaia solo gasta CPU —el catálogo ya está en cacheGaia, la red no
         entra—, mientras que PanSTARRS pide al servidor width×height píxeles y
         el DSS no da para más (dss-proxy.php sirve 1200 px como mucho). */
      var PROC = 720;
      var PROC_MAX_GAIA = 1440;
      var PROC_MAX_PLACA = 1200;
      function tamRender(origen) {
        var vista = $('sim-vista');
        return BitacoraGaiaRender.tamLienzo(vista ? vista.clientWidth : 0, window.devicePixelRatio,
          origen === 'canvas-2d' ? PROC_MAX_GAIA : PROC_MAX_PLACA);
      }

      // Transmisión luminosa del telescopio (fracción de luz aprovechada), usada
      // en la magnitud límite (Método del umbral). Torres Lapasió toma 0,9 para
      // refractores y 0,7 para reflectores; 0,8 es el valor medio POR DEFECTO
      // cuando no se conoce el tipo de tubo.
      var TRANSMISION_TELE = 0.8;

      // Margen (magnitudes) entre el límite ÓPTIMO del método de Torres Lapasió
      // —optimista: observador experto y condiciones ideales— y un límite TÍPICO
      // más realista para un observador medio. La lectura muestra el rango
      // típico–óptimo para dejar claro que es una horquilla, no un valor exacto.
      var MARGEN_MAGLIM = 0.7;

      // Transmisión y araña por tipo óptico (columna "Optics" del catálogo): las
      // dos tablas viven en el módulo compartido BitacoraGaiaRender, que ya las
      // necesita para pintar los spikes. Antes estaban copiadas aquí y había que
      // sincronizarlas a mano al añadir un tipo de tubo.
      // ¿El telescopio seleccionado tiene araña? (manual: campo 'arana'; catálogo: por su óptica)
      function teleTieneArana() {
        if (!teleSel) return false;
        if (typeof teleSel.arana === 'boolean') return teleSel.arana;
        return window.BitacoraGaiaRender.opticaTieneArana(teleSel.optica);
      }

      /* El render de Gaia (ajustes, sprites, consulta y dibujo) vive en el módulo
         compartido BitacoraGaiaRender (bitacora-gaia-render.js), fuente única con el
         formulario de registro. Su config editable es BitacoraGaiaRender.config. */
      var GAIA_CFG = window.BitacoraGaiaRender.config;

      var CFG = window.BITACORA_OCULAR || {};
      var DSS_BASE = CFG.dssProxy || '/wp-content/uploads/bitacora/dss-proxy.php';

      /* ══════════════════ ESTADO ══════════════════ */
      var WP = window.BITACORA_WP || null;
      /* ¿Hay sesión iniciada? El plugin solo inyecta BITACORA_WP (con su nonce)
         para usuarios logueados, así que es la señal de sesión de la página. De
         ella dependen las dos opciones reservadas del simulador: apuntar a
         "Cualquier objeto" y elegir el telescopio de "Mi flota". Ninguna de las
         dos es un control de acceso —el endpoint de equipo personal ya exige
         login en el servidor—: aquí solo se decide qué se ofrece. */
      function haySesion() { return !!(WP && WP.nonce); }
      var catalogo = { telescopios: [], oculares: [], auxiliares: [] };
      var hayFlota = false;   // el observador tiene telescopios propios en Mi flota
      var teleSel = null;
      var ocularSel = null;
      var auxSel = null;   // óptica auxiliar activa (Barlow/reductor); null = ninguna
      var aux2Sel = null;  // la segunda, montada DETRÁS de la primera; null = ninguna

      var corsFallo = false;
      /* Frescura de las peticiones (qué vista es la actual, qué se aborta al quedar
         superada, el timeout de la placa): del módulo bitacora-peticion-vista.js. */
      var peticiones = BitacoraPeticionVista.crear();

      /* ── Encuadre: el campo se puede mover en pasos del 10 % (épica #265) ──
         `pasoX` cuenta hacia el Este (la IZQUIERDA del lienzo) y `pasoY` hacia
         el norte. Los pasos son ACUMULADOS y el centro se pide SIEMPRE desde el
         objeto original con centroDesplazado, nunca encadenando desplazamientos:
         el cos(dec) cambia con la declinación y encadenar haría que el encuadre
         dependiera del orden de los clics. */
      /* Nodos de la vista, cacheados: deslizarVista() y finCarga() se ejecutan
         en cada clic de la cruceta y no deben rehacer el getElementById. */
      var elVista = $('sim-vista'), elLienzo = $('sim-lienzo'), elImg = $('sim-img');
      var elCargando = $('sim-cargando'), elDesplazado = $('sim-desplazado');
      var elCruceta = $('sim-cruceta'), elEncuadre = $('sim-encuadre');
      var elMarca = $('sim-marca');
      var elMarcaPunta = elMarca && elMarca.querySelector('.punta');
      var elMarcaSep = elMarca && elMarca.querySelector('.sep');
      var PASO_TOPE = 20;        // ±2 campos por eje: solo acota las consultas
      var ANTIRREBOTE = 250;     // ms: varios clics seguidos = UNA consulta
      var pasoX = 0, pasoY = 0;
      var pendienteDespl = null;
      // Deslizamiento ya aplicado al <img> (vista HiPS sin modo fotométrico),
      // en píxeles CSS; el lienzo se desplaza en sus propios píxeles.
      var deslizImg = { x: 0, y: 0 };
      // Lo pone desplazar(): el render que viene NO debe tapar de negro lo ya
      // pintado, solo deslizarlo (se lee y se apaga al entrar en actualizar).
      var conservarVista = false;

      /* Las curvas de la fotometría (BitacoraGaiaRender.fot) ya no se leen desde
         aquí: la última regla que las usaba —luma de la placa → flujo— se fue con
         la cadena al módulo compartido. */

      /* ══════════════════ CATÁLOGO DE EQUIPO ══════════════════ */
      function num(v) { if (v == null || v === '') return null; var n = parseFloat(v); return isNaN(n) ? null : n; }
      function nombrePieza(p) { return conDueno(p, ((p.vendor ? p.vendor + ' ' : '') + (p.modelo || p.nombre || '')).trim() || '(sin nombre)'); }
      // Rótulo del telescopio: su nombre propio de Mi flota si lo tiene (helper
      // compartido con la flota), o "vendor modelo" en su defecto.
      // La pieza prestada EMPIEZA por su dueño («B · Dobson 12"»), como en el
      // selector del formulario: la propiedad no puede perderse al cortar el texto.
      function conDueno(p, t) { return p.de ? p.de + ' · ' + t : t; }
      function nombreTele(p) { return conDueno(p, BitacoraEquipo.nombreTelescopio(p) || '(sin nombre)'); }
      function itemPorId(cat, id) { var arr = catalogo[cat] || []; for (var i = 0; i < arr.length; i++) { if (String(arr[i].id) === String(id)) return arr[i]; } return null; }
      // Características del telescopio: apertura y focal. Las piezas de Mi flota
      // se etiquetan como tales, que si no un nombre propio ("El de viaje") no
      // dice de dónde sale.
      function specsTele(p) { var s = []; if (p.esFlota) s.push('Mi flota'); if (num(p.apertura_mm) != null) s.push(num(p.apertura_mm) + ' mm'); if (num(p.focal_mm) != null) s.push('f=' + num(p.focal_mm) + ' mm'); return s.join(' · '); }
      function specsOcular(p) { var s = []; if (num(p.focal_mm) != null) s.push(num(p.focal_mm) + ' mm'); if (num(p.campo_aparente) != null) s.push(num(p.campo_aparente) + '°'); return s.join(' · '); }
      // Specs de una óptica auxiliar: el factor (Barlow >1, reductor <1) y, si lo
      // trae, la extensión focal fija en mm.
      function specsAux(p) { var s = []; if (num(p.factor) != null) s.push('×' + num(p.factor)); if (num(p.extension_mm) != null) s.push('+' + num(p.extension_mm) + ' mm'); return s.join(' · '); }
      /* `p` puede ser null: la precarga de Gaia del arranque sale ANTES de que
         cargarCatalogo() (asíncrono) haya elegido ocular. Sin focal, datosOcular()
         da aumentos infinitos, que es justo lo que magConsultaGaia interpreta como
         "sin aumento conocido" → profundidad del techo del tubo, como antes. */
      function pupilaOptica(p) { return { focal: p ? num(p.focal_mm) : null, afov: (p && num(p.campo_aparente)) || 60 }; }

      // URL del catálogo GLOBAL de equipo, por orden de preferencia:
      //   1) con sesión: derivada de BITACORA_WP (y se manda el nonce);
      //   2) sin sesión: la URL pública inyectada en BITACORA_PUBLICO;
      //   3) último recurso: se construye desde el propio dominio (wp-json),
      //      para no depender de la inyección del plugin. El endpoint es público,
      //      así que un GET sin nonce basta.
      function urlCatalogo() {
        if (WP && WP.endpoint) return WP.endpoint.replace(/observaciones\/?$/, 'equipo') + '/catalogo';
        var PUB = window.BITACORA_PUBLICO || {};
        if (PUB.catalogoEquipo) return PUB.catalogoEquipo;
        return location.origin + '/wp-json/bitacora/v1/equipo/catalogo';
      }
      /* Equipo PERSONAL del observador ("Mi flota"), SOLO con sesión: el endpoint
         /equipo exige login (y el nonce), así que sin sesión no se pide siquiera.
         Un fallo aquí no es grave —se sigue con el catálogo global—, por eso
         devuelve null en vez de propagar el error. */
      function cargarFlota() {
        if (!haySesion() || !WP.endpoint) return Promise.resolve(null);
        var API = WP.endpoint.replace(/observaciones\/?$/, 'equipo');
        return fetch(API, { credentials: 'same-origin', headers: { 'X-WP-Nonce': WP.nonce } })
          .then(function (r) { return r.ok ? r.json() : false; })
          .catch(function () { return false; });
      }
      // `false` = con sesión pero /equipo falló (distinto de `null`, sin sesión):
      // el simulador avisa de que solo ofrece el catálogo y deja reintentar.
      var catalogoGlobal = null;   // respuesta del catálogo, para recomponer la lista al reintentar
      function aplicarFlota(flota) {
        var d = catalogoGlobal;
        var mios = (flota && flota.telescopios) || [];
        // Oculares: solo los compartidos conmigo van delante. Los propios no se
        // ofrecían (el simulador los toma del catálogo) y siguen sin ofrecerse.
        var ocPrestados = ((flota && flota.oculares) || []).filter(function (p) { return !!p.de; });
        hayFlota = mios.length > 0;
        catalogo = {
          telescopios: BitacoraEquipo.flotaPrimero(mios, d.telescopios || []),
          oculares: BitacoraEquipo.flotaPrimero(ocPrestados, d.oculares || []),
          auxiliares: d.auxiliares || []
        };
        var hint = $('sim-eq-hint');
        if (!hint) return;
        var hayPrestado = mios.concat(ocPrestados).some(function (p) { return !!p.de; });
        hint.textContent = flota === false
          ? 'No se pudo leer tu equipo: solo se muestra el catálogo. '
          : hayPrestado
            ? 'Salen primero tus telescopios de Mi flota, luego el equipo que te comparten (con el nombre de su dueño delante) y detrás el catálogo.'
            : hayFlota
              ? 'Tus telescopios de Mi flota salen los primeros de la lista; detrás, el catálogo de equipo.'
              : 'Telescopio y ocular elegidos del catálogo de equipo.';
        if (flota === false) {
          var reintento = document.createElement('button');
          reintento.type = 'button'; reintento.className = 'link-manual'; reintento.textContent = 'Reintentar';
          reintento.addEventListener('click', function () { cargarFlota().then(aplicarFlota); });
          hint.appendChild(reintento);
        }
      }

      function cargarCatalogo() {
        var API = urlCatalogo();
        var headers = (WP && WP.nonce) ? { 'X-WP-Nonce': WP.nonce } : {};
        Promise.all([
          fetch(API, { credentials: 'same-origin', headers: headers })
            .then(function (r) { return r.ok ? r.json() : null; })
            .catch(function () { return null; }),
          cargarFlota()
        ])
          .then(function (res) {
            var d = res[0], flota = res[1];
            if (!d || (!(d.telescopios || []).length && !(d.oculares || []).length)) { usarEjemplo('No se pudo leer el catálogo de equipo. Se usa un equipo de ejemplo.'); return; }
            // Telescopios y oculares: lo de Mi flota y lo compartido conmigo delante
            // del catálogo global (helper compartido con el formulario). Los
            // auxiliares siguen saliendo del catálogo global tal cual.
            catalogoGlobal = d;
            aplicarFlota(flota);
            poblarEquipo();
          })
          .catch(function () { usarEjemplo('No se pudo leer el catálogo de equipo. Se usa un equipo de ejemplo.'); });
      }

      function usarEjemplo(mensaje) {
        catalogo = { telescopios: TELE_EJEMPLO.slice(), oculares: OCULARES_EJEMPLO.slice(), auxiliares: [] };
        var hint = $('sim-eq-hint'); if (hint) hint.textContent = mensaje;
        poblarEquipo();
      }

      // Monta los buscadores de telescopio y ocular (buscador común de la web) y
      // preselecciona la primera pieza útil de cada uno.
      function poblarEquipo() {
        BitacoraBase.montarBuscadorCatalogo({
          input: $('sim-tele-input'), suggest: $('sim-tele-sugg'),
          fuente: function () { return (catalogo.telescopios || []).filter(function (p) { return num(p.focal_mm) > 0; }); },
          texto: nombreTele, specs: specsTele,
          // La apertura entra en la búsqueda: «dobson 200» es como se describe un tubo.
          buscarPor: function (it) { return nombreTele(it) + ' ' + (num(it.apertura_mm) || '') + 'mm'; },
          // Con flota propia, al enfocar se listan ya sus telescopios (van los
          // primeros): un nombre propio como "El de viaje" no se encuentra
          // tecleando la marca, así que hay que poder verlos sin buscar. Sin
          // flota no se lista nada: el catálogo global es enorme y las 12
          // primeras entradas no le sirven a nadie.
          // Getter: tras "Reintentar" hayFlota cambia y el buscador ya está montado.
          get todosSiVacio() { return hayFlota; },
          onElegir: function (it) { teleSel = it; $('sim-tele-input').value = nombreTele(it); limpiarTeleManual(); actualizar(); }
        });
        // Salir del campo sin elegir devuelve el nombre de la pieza activa: lo
        // escrito a medias no puede quedar a la vista mientras se calcula con otra.
        // El clic en una sugerencia llega después del blur y la elige igual.
        function alSalir(inp, nombre) {
          inp.addEventListener('blur', function () { inp.value = nombre(); });
        }
        alSalir($('sim-tele-input'), function () { return (teleSel && teleSel.id !== '_manual') ? nombreTele(teleSel) : ''; });
        BitacoraBase.montarBuscadorCatalogo({
          input: $('sim-ocular-input'), suggest: $('sim-ocular-sugg'),
          fuente: function () { return (catalogo.oculares || []).filter(function (p) { return num(p.focal_mm) > 0; }); },
          texto: nombrePieza, specs: specsOcular,
          onElegir: function (it) { ocularSel = it; $('sim-ocular-input').value = nombrePieza(it); actualizar(); }
        });
        alSalir($('sim-ocular-input'), function () { return ocularSel ? nombrePieza(ocularSel) : ''; });

        // ÓPTICA AUXILIAR (opcional): Barlow, reductor, Powermate… Modifica la
        // focal efectiva del telescopio. Si no hay ninguna elegida, la simulación
        // usa la focal del tubo tal cual. El botón "Quitar" solo sale con una puesta.
        // Son DOS huecos porque es corriente encadenar (Paracorr + Barlow); se
        // aplican en orden, el primero es el montado más cerca del telescopio.
        function montarAux(idInput, idSugg, idClear, poner) {
          var inp = $(idInput), clear = $(idClear), puesta = null;
          if (!inp) return;
          function fijar(it) {
            poner(puesta = it);
            inp.value = it ? nombrePieza(it) : '';
            if (clear) clear.hidden = !it;
            actualizar();
          }
          BitacoraBase.montarBuscadorCatalogo({
            input: inp, suggest: $(idSugg),
            fuente: function () { return (catalogo.auxiliares || []); },
            texto: nombrePieza, specs: specsAux,
            todosSiVacio: true,   // catálogo corto: al enfocar lista todas las opciones para elegir
            onElegir: fijar
          });
          alSalir(inp, function () { return puesta ? nombrePieza(puesta) : ''; });
          // El botón se esconde al usarlo: con teclado (detail 0) el foco vuelve al
          // campo; con el dedo no, que abriría el teclado del móvil.
          if (clear) clear.addEventListener('click', function (e) { fijar(null); if (!e.detail) inp.focus(); });
        }
        montarAux('sim-aux-input', 'sim-aux-sugg', 'sim-aux-clear', function (it) { auxSel = it; });
        montarAux('sim-aux2-input', 'sim-aux2-sugg', 'sim-aux2-clear', function (it) { aux2Sel = it; });

        // La pieza de arranque nunca es una prestada: se elige a propósito.
        var t0 = (catalogo.telescopios || []).find(function (p) { return !p.de && num(p.focal_mm) && num(p.apertura_mm); });
        if (t0) { teleSel = t0; $('sim-tele-input').value = nombreTele(t0); }
        var o0 = (catalogo.oculares || []).find(function (p) { return !p.de && num(p.focal_mm); });
        if (o0) { ocularSel = o0; $('sim-ocular-input').value = nombrePieza(o0); }
        actualizar();
      }

      // TELESCOPIO MANUAL: para equipos que no están en el catálogo. El enlace
      // despliega dos campos (apertura y focal); al rellenar ambos se usan como
      // telescopio activo, y el buscador queda vacío para no dar lugar a dudas.
      function limpiarTeleManual() {
        var a = $('sim-tele-manual-apert'), f = $('sim-tele-manual-focal');
        if (a) { a.value = ''; a.removeAttribute('aria-invalid'); }
        if (f) { f.value = ''; f.removeAttribute('aria-invalid'); }
      }
      function montarTeleManual() {
        var toggle = $('sim-tele-manual-toggle'), caja = $('sim-tele-manual');
        var apert = $('sim-tele-manual-apert'), focal = $('sim-tele-manual-focal'), tipo = $('sim-tele-manual-tipo');
        if (!toggle || !caja || !apert || !focal) return;
        toggle.addEventListener('click', function () {
          var abrir = caja.hidden;
          caja.hidden = !abrir;
          toggle.setAttribute('aria-expanded', abrir ? 'true' : 'false');
          if (abrir) (num(apert.value) ? focal : apert).focus();
        });
        // Solo al confirmar el campo y dentro de su rango (BitacoraBase): por
        // tecla, cada valor a medias lanzaba su consulta de Gaia (#461).
        BitacoraBase.montarTeleManual(apert, focal, tipo, function (a, f) {
          // El tipo fija la transmisión t (refractor 0,9 · reflector 0,7 ·
          // catadióptrico 0,65, siguiendo a Torres Lapasió); se guarda en el
          // telescopio para que magLimiteTelescopio() la use.
          var t = (tipo && num(tipo.value)) || TRANSMISION_TELE;
          // ¿Tiene araña? La opción marcada con data-arana (Reflector/Newton) sí;
          // refractor y catadióptrico no → sin diffraction spikes.
          var opt = tipo && tipo.options[tipo.selectedIndex];
          var arana = !!(opt && opt.getAttribute('data-arana') === '1');
          teleSel = { id: '_manual', vendor: '', modelo: 'Telescopio manual', apertura_mm: a, focal_mm: f, transmision: t, arana: arana };
          $('sim-tele-input').value = '';
          actualizar();
        });
      }

      /* ══════════════════ CÁLCULO ÓPTICO ══════════════════ */
      // Focal EFECTIVA del telescopio: la del tubo modificada por las ópticas
      // auxiliares activas (factor de Barlow/reductor + extensión fija), aplicadas
      // en orden de montaje. Sin auxiliares = la focal del tubo. Es el único punto
      // donde entran: aumentos, pupila de salida, campo y magnitud límite heredan
      // el cambio.
      function teleFocal() {
        if (!teleSel) return 0;
        return BitacoraEquipo.focalConAuxiliares(teleSel.focal_mm, [auxSel, aux2Sel]) || 0;
      }
      function teleApertura() { return teleSel ? (num(teleSel.apertura_mm) || 0) : 0; }
      function pupilaOjo()    { return parseFloat($('sim-pupila-ojo').value) || 7; }

      function datosOcular() {
        var oc = pupilaOptica(ocularSel);
        var F = teleFocal(), D = teleApertura();
        var aumentos  = F / oc.focal;
        var campoReal = oc.afov / aumentos;
        var pupila    = D / aumentos;
        return { aumentos: aumentos, campoReal: campoReal, pupila: pupila, afov: oc.afov };
      }

      /* Lado del círculo. Manda el hueco REAL de la columna de observación, no
         un tope fijo: si la página es ancha, el ocular se ve grande sin tener
         que ir a pantalla completa. Se mide la COLUMNA (.observacion) y no la
         .vista-zona, porque esta última se ciñe al contenido (align-items:
         center) y medirla realimentaría el tamaño del propio círculo. Los dos
         guardas de ventana siguen mandando: el círculo no desborda ni a lo
         ancho ni a lo alto. */
      function ventanaBase() {
        var zona = $('sim-zona');
        var col = zona && zona.parentElement;
        var hueco = col ? col.clientWidth : 0;
        return Math.min(hueco || 560, window.innerWidth - 80, window.innerHeight - 240);
      }

      /* Magnitud estelar límite del conjunto telescopio + ocular (TLM), según el
         "Método del umbral" de J. R. Torres Lapasió ("On the Prediction of
         Visibility for Deep-Sky Objects", RIGEL/AVA, 1994/2000). A diferencia de
         la vieja regla 7,7 + 5·log(D/100) —que solo depende de la apertura—, aquí
         el límite SUBE con el aumento (que oscurece el fondo del cielo) y BAJA
         cuando el cielo es más brillante, tal como se observa en la práctica.

         Cadena de cálculo (con D = apertura en mm, MAG = aumentos, t = transmisión):
           1) Fondo del cielo visto por el ocular, oscurecido por el aumento (Ec. 5):
                SB0T = SB0 + 5·log10(7,5·MAG / (D·√t))
              donde SB0 = SQM (brillo del cielo a ojo desnudo, mag/arcsec²). Se
              acota entre SB0 (con pupilas de salida grandes el fondo no se
              oscurece por debajo del de ojo desnudo) y 27 mag/arcsec², el suelo
              de detección del ojo del autor (LM 8,5 a ojo desnudo), que él
              identifica con el corte de fondo cero sin medirlo. Desde #342 el
              corte lo pone la Ec. 70 de Crumey 2014 con su fondo nulo de 25,08:
              con pupila de salida por debajo de d0, SB0T se congela en su valor
              en d0 y subir aumentos ya no sube el límite. Ver ADR-0030.
           2) Estrella más débil visible sobre ese fondo oscurecido (Ec. 6):
                TLM = -22,81 + 1,792·SB0T - 0,02949·SB0T² + 2,5·log10(D²·t)
         El máximo posible (SB0T = 27) coincide con la Ec. 7 a 0,04 mag (la Ec. 6
         da 4,076; el autor redondea a 4,12):
                TLM_máx = 4,12 + 2,5·log10(D²·t). */
      // Transmisión del tubo, por orden de preferencia: la fijada a mano
      // (teleSel.transmision, telescopio manual con tipo elegido), luego la
      // deducida del tipo óptico del catálogo (teleSel.optica), y si no, el valor
      // medio por defecto. Fuente única: la usan la magnitud límite y el fondo.
      function transmisionEfectiva() {
        var t = TRANSMISION_TELE;
        if (teleSel) {
          if (num(teleSel.transmision) > 0) { t = num(teleSel.transmision); }
          else { var tOpt = window.BitacoraGaiaRender.transmisionOptica(teleSel.optica); if (tOpt) { t = tOpt; } }
        }
        return t;
      }


      /* Estado de cielo + óptica que espera el módulo compartido. Único punto de
         este fichero que lee el DOM para la fotometría; de aquí para dentro todo
         es parámetro. */
      function cieloOptica(pupila) {
        return {
          pupilaSalida: pupila, pupilaOjo: pupilaOjo(),
          sqm: parseFloat($('sim-sqm').value) || 21, transmision: transmisionEfectiva(),
          aumentos: datosOcular().aumentos
        };
      }
      // Delegada en el módulo compartido (incluye el recorte de apertura efectiva).
      // veloSB (opcional): fondo agregado de un campo denso, que empeora el límite
      // igual que cualquier cielo más brillante (ADR 0014).
      function magLimiteTelescopio(veloSB) {
        return BitacoraGaiaRender.magLimite({
          apertura: teleApertura(), aumentos: datosOcular().aumentos,
          transmision: transmisionEfectiva(), sqm: parseFloat($('sim-sqm').value) || 21,
          pupilaOjo: pupilaOjo(), veloSB: veloSB
        });
      }

      /* ══════════════════ RENDER CENTRALIZADO ══════════════════ */
      // «Equipo de B.» junto al resultado mientras haya una pieza prestada elegida.
      // Sin la advertencia de calibración del formulario: el simulador no registra.
      function pintarPrestado() {
        var el = $('sim-eq-prestado'); if (!el) return;
        var duenos = [];
        [teleSel, ocularSel].forEach(function (p) { if (p && p.de && duenos.indexOf(p.de) < 0) duenos.push(p.de); });
        el.textContent = duenos.length ? 'Equipo de ' + duenos.join(' y ') + '.' : '';
        el.hidden = !duenos.length;
      }
      function actualizar() {
        pintarPrestado();
        var aviso = $('sim-aviso');
        // El veredicto de resolución de una doble depende del equipo (apertura y
        // aumento) y la ficha de una de carbono, del origen: se repintan en cada
        // actualización, también si falta equipo.
        if (objetoSel && (objetoSel.doble || objetoSel.carbono)) pintarObjeto();
        var lecturas = ['sim-v-aum', 'sim-v-real', 'sim-v-apar', 'sim-v-pupila', 'sim-v-brillo', 'sim-v-cielo', 'sim-v-maglim'];
        var cargando = $('sim-cargando');
        // Cada render pasa por aquí: cualquier indicador de procesado de la
        // petición anterior muere ahora, también si aquella acabó en error.
        var procesando = $('sim-procesando');
        if (procesando) procesando.hidden = true;
        var img = $('sim-img');
        var canvas = $('sim-lienzo');

        if (!teleSel || !teleFocal() || !teleApertura()) {
          lecturas.forEach(function (id) { $(id).innerHTML = '—'; });
          cargando.style.display = 'flex'; cargando.textContent = 'Elige un telescopio con focal y apertura.';
          return;
        }
        if (!ocularSel || !num(ocularSel.focal_mm)) {
          lecturas.forEach(function (id) { $(id).innerHTML = '—'; });
          cargando.style.display = 'flex'; cargando.textContent = 'Elige un ocular.';
          return;
        }

        var d = datosOcular();
        $('sim-v-aum').innerHTML    = d.aumentos.toFixed(0) + '<em>x</em>';
        $('sim-v-real').innerHTML   = d.campoReal.toFixed(2) + '<em>°</em>';
        $('sim-v-apar').innerHTML   = d.afov + '<em>°</em>';
        $('sim-v-pupila').innerHTML = d.pupila.toFixed(1) + '<em>mm</em>';

        var diam = ventanaBase() * Math.min(1, d.afov / AFOV_REF);
        var vista = $('sim-vista');
        vista.style.width = diam + 'px';
        vista.style.height = diam + 'px';

        // Lecturas fotométricas (dependen solo de la óptica y el cielo).
        var pOjo = pupilaOjo();
        var pEf = Math.min(d.pupila, pOjo);
        var brillo = Math.pow(pEf / pOjo, 2);
        var sqm = parseFloat($('sim-sqm').value) || 21;
        $('sim-v-brillo').innerHTML = (brillo * 100).toFixed(0) + '<em>%</em>';
        $('sim-v-cielo').innerHTML  = (sqm + 5 * Math.log10(pOjo / pEf)).toFixed(1) + '<em>mag/arcsec²</em>';
        // Mag. límite como RANGO típico–óptimo: el óptimo es el valor de Torres
        // Lapasió (optimista); el típico resta un margen para el observador medio.
        var magOpt = magLimiteTelescopio();
        $('sim-v-maglim').innerHTML = (magOpt == null ? '—'
          : (magOpt - MARGEN_MAGLIM).toFixed(1) + '–' + magOpt.toFixed(1) + '<em>m</em>');

        var origen = $('sim-origen').value;
        PROC = tamRender(origen);
        // La capa solo se pinta en la vista de Gaia: en las placas la galaxia ya
        // viene en la propia imagen. Fuera de ella el <fieldset> desactiva sus casillas.
        var grupoCapa = $('sim-capa-grupo');
        if (grupoCapa) grupoCapa.disabled = origen !== 'canvas-2d';

        /* Recorte del cielo: lado = campo real, limitado por el origen. El tope de
           3° es de las PLACAS (SkyView ya enseña la costura a 4°); el Canvas-2D de
           Gaia es un catálogo y llega mucho más lejos, así que no tiene por qué
           heredarlo. */
        var maxArcmin = (origen === 'canvas-2d') ? GAIA_MAX_ARCMIN : DSS_MAX_ARCMIN;
        var arcmin = d.campoReal * 60;
        if (arcmin > maxArcmin) {
          aviso.textContent = 'El campo real (' + (arcmin / 60).toFixed(2) + '°) supera el máximo de este origen (' +
            (maxArcmin / 60).toFixed(0) + '°): la imagen se recorta.';
          arcmin = maxArcmin;
        } else {
          aviso.textContent = '';
        }
        if (d.pupila > pOjo && !aviso.textContent) {
          aviso.textContent = 'Pupila de salida (' + d.pupila.toFixed(1) + ' mm) mayor que la del ojo (' + pOjo + ' mm): parte de la luz se desperdicia.';
        }
        /* Las TRES fuentes (Gaia, DSS y HiPS) piden este mismo centro: si una se
           quedara con el del objeto, el desplazamiento pintaría un campo y
           consultaría otro. */
        var centro = centroVista(arcmin);
        pintarRotuloDespl(arcmin);
        /* Un desplazamiento no tapa de negro lo ya pintado (el círculo entero es
           el fondo de .cargando): el aviso se queda en una franja tenue encima
           del campo deslizado. */
        var conservar = conservarVista;
        conservarVista = false;
        cargando.classList.toggle('suave', conservar);
        cargando.classList.remove('provisional');   // la vista nueva aún no tiene nada pintado
        cargando.style.display = 'flex';
        cargando.textContent = 'solicitando imagen…';
        elVista.setAttribute('aria-busy', 'true');
        var peticion = peticiones.nueva();

        if (origen === 'canvas-2d') {
          renderGaia2D(arcmin, peticion, centro, conservar);
          return;
        }

        if (origen === 'hips') {
          var u = urlHips(centro.ra, centro.dec, arcmin);
          contarSegundos(peticion, null);
          var lanzado = peticion.lanzar({
            gaia: function (p) { return consultarGaia(centro.ra, centro.dec, arcmin, false, p); },
            placas: [u]
          });
          lanzado.placas.then(function (res) {
            var im = res[0];
            if (!peticion.vivo()) return;
            if (!im) { cargando.textContent = 'hips2fits no respondió: prueba el origen DSS.'; elVista.setAttribute('aria-busy', 'false'); return; }
            finCarga();
            renderizar(im, null, u, arcmin, centro, lanzado.gaia, peticion);
          });
        } else {
          renderDSS(arcmin, peticion, centro);
        }
      }

      // Suma una frase al aviso sin pisar la que ya hubiera.
      function sumarAviso(txt) {
        var av = $('sim-aviso');
        av.textContent = (av.textContent + ' ' + txt).trim();
      }

      /* Quita el indicador de carga y con él el aria-busy del contenedor: los dos
         dicen lo mismo, uno para quien mira y otro para quien escucha. */
      function finCarga() {
        elCargando.style.display = 'none';
        elVista.setAttribute('aria-busy', 'false');
      }

      /* Contador de segundos del indicador de carga: dice que la petición sigue
         viva y, a partir de 8 s, el porqué de la espera. Parte del texto que ya
         enseña el indicador. Muere solo: al acabar la carga (aria-busy, que
         también apagan los errores, así no pisa su mensaje), al llegar otra
         petición o al arrancar otro contador (el reintento con el ESO). */
      var relojCarga = 0;
      function contarSegundos(peticion, porque) {
        var reloj = ++relojCarga, base = elCargando.textContent, t0 = Date.now();
        (function tic() {
          if (reloj !== relojCarga || !peticion.vivo() ||
              elVista.getAttribute('aria-busy') !== 'true') return;
          var s = Math.round((Date.now() - t0) / 1000);
          if (s > 0) elCargando.textContent = base + ' (' + s + ' s)' + (s >= 8 && porque ? ' — ' + porque : '');
          setTimeout(tic, 1000);
        })();
      }

      // Carga y compone la placa DSS (fusión HDR: DSS2-red profunda + DSS1 corta).
      // Extraído de actualizar() para poder reutilizarlo como RESPALDO cuando la
      // consulta a Gaia (Canvas 2D) falla —así una caída de VizieR no deja negro—.
      /* `fuente` por defecto SkyView, que sirve las placas con el norte arriba.
         Si SkyView no responde se reintenta UNA vez con el archivo del ESO: es
         la misma placa, girada respecto al norte (ver README, "Orientación del
         campo"), pero antes eso que un círculo negro. Se avisa, porque el campo
         girado no casa con la superposición de Gaia. */
      function renderDSS(arcmin, peticion, centro, fuente) {
        fuente = fuente || 'skyview';
        /* Lado que cubre de verdad la placa: el respaldo desde Gaia llega con
           su tope de 6° y el ESO no sirve más de 2°. La superposición de Gaia
           tiene que dibujarse a este lado, no al pedido. */
        var pedido = arcmin;
        arcmin = BitacoraGaiaRender.ladoPlaca(arcmin, fuente);
        // Solo pasa en el respaldo desde Gaia: la placa se estira a todo el
        // círculo y hay que decirlo. El caso del ESO lo avisa su propia rama.
        if (fuente === 'skyview' && pedido > arcmin) {
          $('sim-aviso').textContent = 'Gaia no responde y la placa del DSS no pasa de ' +
            (arcmin / 60).toFixed(0) + '°: la imagen se recorta.';
        }
        // Techo de placa aunque se llegue aquí de respaldo desde Gaia, que tiene
        // el suyo más alto: ampliar una placa de 1059 px cuesta CPU y no añade
        // detalle.
        PROC = tamRender('dss');
        var cargando = $('sim-cargando');
        // Grados, no sexagesimal: urlPlaca del módulo acepta las dos formas, y
        // el centro desplazado llega ya en grados.
        var ra = centro.ra, dec = centro.dec;
        var urlProfunda = urlPlaca('DSS2-red', ra, dec, arcmin, fuente);
        var urlCorta    = urlPlaca('DSS1', ra, dec, arcmin, fuente);
        // Medido en #383: SkyView tarda ~13 s a 3° y el ESO ~25 s a 2°.
        contarSegundos(peticion, fuente === 'eso'
          ? 'el archivo del ESO sirve la placa entera: puede tardar medio minuto'
          : 'SkyView une las placas del campo en su servidor: un campo ancho tarda unos 15 s');
        var lanzado = peticion.lanzar({
          gaia: function (p) { return consultarGaia(ra, dec, arcmin, false, p); },
          placas: [urlProfunda, urlCorta]
        });
        lanzado.placas
          .then(function (res) {
            var profunda = res[0], corta = res[1];
            if (!peticion.vivo()) return;
            if (!profunda && !corta) {
              if (fuente === 'skyview') {
                cargando.textContent = 'SkyView no responde: probando con el archivo del ESO…';
                $('sim-aviso').textContent = ($('sim-origen').value === 'canvas-2d' ? 'Gaia y SkyView no responden' : 'SkyView no responde') +
                  ': se muestra la placa del archivo del ESO, que llega ligeramente girada respecto al norte.' +
                  (pedido > BitacoraGaiaRender.esoMaxArcmin ? ' El ESO no sirve más de ' + (BitacoraGaiaRender.esoMaxArcmin / 60) + '°: la imagen se recorta.' : '');
                renderDSS(pedido, peticion, centro, 'eso');
                return;
              }
              cargando.textContent = 'No se pudo cargar la placa del DSS. ¿Está dss-proxy.php accesible?';
              elVista.setAttribute('aria-busy', 'false');
              return;
            }
            finCarga();
            renderizar(profunda || corta, profunda ? corta : null, urlProfunda, arcmin, centro, lanzado.gaia, peticion);
          });
      }

      /* Nivel de gris del fondo de cielo (0–255) según el fondo del observador,
         con EXACTAMENTE la misma cadena que el motor fotométrico: el flujo del
         cielo atenuado por la pupila de salida se mapea linealmente en
         magnitudes entre SB_NEGRO (negro) y SB_BLANCO (blanco). Así el fondo del
         Canvas 2D coincide con el de las vistas DSS/PanSTARRS. */
      function nivelFondoCielo(pupila) {
        return BitacoraGaiaRender.nivelFondo(cieloOptica(pupila));
      }

      /* ══════════════════ MODO ESTRELLAS DE GAIA (CANVAS 2D) ══════════════════
         Dibuja las estrellas reales de Gaia DR3 sobre un fondo de cielo aclarado
         según el "Fondo de cielo" del observador (mismo gris que el motor
         fotométrico), con la misma consulta y proyección (dibujarGaia) que la
         superposición de Gaia sobre DSS/PanSTARRS, así el fondo y las posiciones
         se parecen lo máximo posible a esas vistas. */
      function renderGaia2D(arcmin, peticion, centro, conservar) {
        var img = $('sim-img'), canvas = $('sim-lienzo'), cargando = $('sim-cargando');
        img.style.display = 'none';
        canvas.style.display = 'block';
        /* Fijar canvas.width BORRA el lienzo, así que en un desplazamiento no se
           toca: el campo ya deslizado se queda a la vista hasta que llegue el
           render nuevo, que lo sustituye entero. */
        if (!conservar || canvas.width !== PROC) canvas.width = canvas.height = PROC;
        var ctx = canvas.getContext('2d');
        var fondo = nivelFondoCielo(datosOcular().pupila);
        var colorFondo = 'rgb(' + fondo + ',' + fondo + ',' + fondo + ')';
        if (!conservar) { ctx.fillStyle = colorFondo; ctx.fillRect(0, 0, PROC, PROC); }
        cargando.style.display = 'flex'; cargando.textContent = 'consultando estrellas de Gaia…';
        // La primera consulta de un campo muy rico tarda hasta un minuto en el
        // servidor (luego queda cacheada). Si ni así termina, el proxy la pide
        // por partes (#505) y avisa: ver alPendiente abajo.
        contarSegundos(peticion, 'campo muy rico: la primera vez tarda hasta un minuto y queda guardado para siempre');

        var ra0 = centro.ra, dec0 = centro.dec;
        var eq = datosOcular();
        // Galaxias + nebulosas de las clases abiertas en PS1_CLASES_DIFUSAS (bitacora-ps1.js).
        var catDifuso = BitacoraPS1.ps1CatalogoDifuso(
          window.BITACORA_GALAXIAS, window.BITACORA_NEBULOSAS);
        /* «procesando información»: solo si la capa está encendida y hay de
           verdad un objeto difuso que procesar en el campo —la misma criba que
           hará la capa—; así el indicador refleja trabajo real y no parpadea
           en campos vacíos. Lo quita la promesa de la propia capa, que
           resuelve también cuando el parche falla (nunca rechaza), y cualquier
           render posterior lo mata al entrar en actualizar(). */
        var procesando = $('sim-procesando');
        var aviso = $('sim-aviso'), avisoEquipo = aviso.textContent;   // el que puso actualizar()
        // Con el campo a medias, el «hasta un minuto» del indicador ya no es verdad.
        function aMedias() {
          if (cargando.textContent.indexOf('cargando estrellas…') === 0) return;
          cargando.textContent = 'cargando estrellas…';
          contarSegundos(peticion, null);
        }
        var hayDifuso = BitacoraPS1.galaxiasImagen && BitacoraPS1
          .ps1GalaxiasDelCampo(catDifuso, ra0, dec0, arcmin).length > 0;
        /* Toda la cadena (fondo → consulta → velo → magnitud límite → cúmulo →
           estrellas → capa de galaxias) vive en vistaGaia(), el módulo
           compartido: el generador de imagen del formulario pinta EXACTAMENTE
           esto mismo. Aquí queda solo lo que es del DOM: indicadores, dónde van
           los avisos y el respaldo DSS. El cúmulo entra como DATO (la ficha
           física del catálogo); la ley entera vive en el módulo. */
        BitacoraGaiaRender.vistaGaia(ctx, {
          ra: ra0, dec: dec0, arcmin: arcmin, size: PROC,
          apertura: teleApertura(), aumentos: eq.aumentos, afov: eq.afov,
          transmision: transmisionEfectiva(), arana: teleTieneArana(),
          sqm: parseFloat($('sim-sqm').value) || 21,
          pupilaSalida: eq.pupila, pupilaOjo: pupilaOjo(),
          conGlow: true, carbono: !!objetoSel.carbono,
          carbonoMag: objetoSel.carbono ? objetoSel.mag : null,
          cumulo: (objetoSel.globular && objetoSel.cumulo) || null,
          catalogo: catDifuso,
          vivo: function () { return peticion.vivo(); }, signal: peticion.signal,
          /* Campo denso pedido por partes: la explicación es un párrafo que no
             cabe en el círculo (en el móvil salía cortado), así que va al aviso. */
          alPendiente: function (info) {
            if (!peticion.vivo()) return;
            var texto = (avisoEquipo + ' ' + BitacoraGaiaRender.textoPendiente(info)).trim();
            if (aviso.textContent !== texto) aviso.textContent = texto;
            aMedias();
          },
          /* Vista provisional (Avance de Gaia, ADR 0033): las brillantes ya
             están pintadas. El indicador sigue centrado pero transparente y más
             tenue (.provisional) para no taparlas, y dice que es parcial. La
             completa la sustituye entera y finCarga lo quita. */
          alAvance: function () {
            if (!peticion.vivo()) return;
            cargando.classList.remove('suave');
            cargando.classList.add('provisional');
            aMedias();
          }
        }).then(function (r) {
          if (!peticion.vivo() || r.cancelada) return;
          finCarga();
          // El aviso del campo (catálogo agotado / resplandor de fondo) lo
          // redacta el módulo; aquí solo se decide dónde pintarlo. El de campo
          // denso, si lo hubo, se va.
          aviso.textContent = r.avisoCampo || avisoEquipo;
          if (procesando && hayDifuso) procesando.hidden = false;
          r.galaxias.then(function (capa) {
            // Solo esta petición apaga SU indicador: si otra más nueva ya está
            // en marcha, el suyo lo gestiona ella (y actualizar() lo ha reseteado).
            if (procesando && peticion.vivo()) procesando.hidden = true;
            // El aviso no pisa a los que ya puso actualizar() (campo recortado,
            // pupila, catálogo agotado): esos son del equipo y mandan.
            if (!peticion.vivo() || !capa.aviso) return;
            var av = $('sim-aviso');
            /* Nebulosa aproximada (ADR 0060): su aviso habla del objeto, no del
               equipo, así que se suma a los otros; y el brillo lleva «≈» con
               nombre para lector de pantalla. actualizar() lo borra en el
               siguiente render. */
            if (capa.aproximada) {
              sumarAviso(capa.aviso);
              var casi = document.createElement('span');
              casi.setAttribute('role', 'img');
              casi.setAttribute('aria-label', 'aproximado');
              casi.title = 'aproximado';
              casi.textContent = '≈ ';
              var vb = $('sim-v-brillo');
              vb.insertBefore(casi, vb.firstChild);
              return;
            }
            if (!av.textContent) av.textContent = capa.aviso;
          });
        }).catch(function (err) {
          if (!peticion.vivo()) return;
          // Cualquier error de la vista de Gaia mata también el indicador de
          // procesado: no debe quedarse encendido sobre la placa de respaldo.
          var procesando = $('sim-procesando');
          if (procesando) procesando.hidden = true;
          /* Un error de código no es una caída de Gaia: la placa DSS no lo
             arregla y lo escondería (#462). Va a consola con su traza. */
          var clase = BitacoraPeticionVista.clasificar(err);
          if (clase === 'cancelada') return;
          if (clase === 'codigo') {
            console.error('[Bitácora] Error al pintar la vista de Gaia:', err);
            cargando.textContent = 'Error del simulador al pintar el campo.';
            $('sim-aviso').textContent = 'Error del simulador al pintar el campo (' +
              ((err && err.message) || err) + '). No es un fallo de Gaia: está en la consola del navegador.';
            elVista.setAttribute('aria-busy', 'false');
            return;
          }
          // Gaia (VizieR) no respondió tras los reintentos: en vez de dejar el
          // canvas en negro, mostramos la placa DSS del mismo campo como respaldo.
          // La provisional, si la hubo, ya no vale: el aviso vuelve a tapar.
          cargando.classList.remove('suave', 'provisional');
          cargando.style.display = 'flex';
          cargando.textContent = 'Gaia no responde (ESA/GAVO/CDS); mostrando placa DSS…';
          // El indicador se borra al llegar la placa y el selector sigue en
          // «Estrellas de Gaia»: el aviso es lo único que dice qué se está viendo.
          aviso.textContent = avisoEquipo;
          sumarAviso('Gaia no responde: se muestra la placa del DSS.');
          renderDSS(arcmin, peticion, centro);
        });
      }

      /* ══════════════════ URLS Y PROCESADO FOTOMÉTRICO ══════════════════ */
      // `fuente` elige de dónde saca el proxy la MISMA placa: 'eso' (tal cual) o
      // 'skyview' (remuestreada con el norte arriba). El proxy la valida.
      // La URL la arma el módulo compartido (fuente única con el formulario de
      // registro, que también pide placas); aquí solo se le pasa la base del proxy.
      function urlPlaca(survey, ra, dec, arcmin, fuente) {
        return BitacoraGaiaRender.urlPlaca({ base: DSS_BASE, survey: survey, ra: ra, dec: dec, arcmin: arcmin, fuente: fuente || 'eso' });
      }
      function sexToDeg(s, esRA) { var sig = /^\s*-/.test(s) ? -1 : 1; var p = s.trim().replace(/[+\-]/g, '').replace(/:/g, ' ').split(/\s+/).map(Number); var abs = (p[0] || 0) + (p[1] || 0) / 60 + (p[2] || 0) / 3600; return sig * abs * (esRA ? 15 : 1); }
      // ra/dec en GRADOS: el centro lo calcula centroVista() y puede venir desplazado.
      function urlHips(ra, dec, arcmin) { return 'https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=' + encodeURIComponent('CDS/P/PanSTARRS/DR1/color-z-zg-g') + '&ra=' + ra.toFixed(5) + '&dec=' + dec.toFixed(5) + '&fov=' + (arcmin / 60).toFixed(4) + '&width=' + PROC + '&height=' + PROC + '&projection=TAN&format=jpg'; }

      function lumas(imagen) {
        var c = document.createElement('canvas'); c.width = c.height = PROC; var ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(imagen, 0, 0, PROC, PROC); var dd;
        try { dd = ctx.getImageData(0, 0, PROC, PROC).data; } catch (e) { return null; }
        var v = new Float32Array(PROC * PROC); for (var i = 0, j = 0; j < v.length; i += 4, j++) v[j] = (dd[i] + dd[i + 1] + dd[i + 2]) / 3; return v;
      }

      /* La cadena de la placa (fusión HDR, reparación de núcleos y luma → flujo)
         vive en el módulo compartido y tiene su test en scripts/test_placa.js.
         Aquí queda lo que de verdad es del simulador: leer los píxeles del DOM. */

      /* Pinta el lienzo a partir de un array de FLUJO DE OBJETO por píxel. La
         cadena (contraste sobre el cielo + adaptación local) vive en el módulo
         compartido; aquí solo se dimensiona el lienzo y se lee el DOM.
         El término de pupila lo aplica ctxFotometrico allí dentro: este Fobj NO
         debe traerlo ya aplicado o se contaría dos veces. */
      function pintarFot(Fobj, canvas, p) {
        canvas.width = canvas.height = PROC;
        return BitacoraGaiaRender.pintarFot(Fobj, canvas.getContext('2d'), cieloOptica(p));
      }

      function procesarFotometrico(profunda, corta, canvas, p) {
        var vd = lumas(profunda); if (!vd) return false;
        var v = vd;
        if (corta) { var vs = lumas(corta); if (vs) v = BitacoraGaiaRender.fusionarPlacas(vd, vs); }
        var esHips = $('sim-origen').value === 'hips';
        if (esHips) v = BitacoraGaiaRender.repararNucleos(v, PROC);
        return pintarFot(BitacoraGaiaRender.flujoDePlaca(v, esHips), canvas, p);
      }

      function renderizar(profunda, corta, urlRespaldo, arcmin, centro, gaia, peticion) {
        if (!ocularSel) return;
        // La placa que llega ya está centrada donde toca: fuera el deslizamiento
        // provisional que se aplicó al pulsar la cruceta.
        deslizImg.x = deslizImg.y = 0;
        elImg.style.transform = '';
        var pupila = datosOcular().pupila;
        var img = $('sim-img');
        var canvas = $('sim-lienzo');
        var aviso = $('sim-aviso');

        // Simulación fotométrica píxel a píxel: siempre activa.
        if (!corsFallo) {
          if (procesarFotometrico(profunda, corta, canvas, pupila)) {
            canvas.style.display = 'block'; img.style.display = 'none';
            superponerGaia(canvas, arcmin, centro, gaia, peticion);
            return;
          }
          corsFallo = true;
          aviso.textContent = 'El navegador bloquea la lectura de píxeles (CORS): sirve las placas con dss-proxy.php desde tu dominio para activar el modo fotométrico.';
        }
        canvas.style.display = 'none'; img.style.display = 'block';
        img.src = urlRespaldo; aplicarPupila(img, pupila);
      }

      /* ══════════════════ ESTRELLAS SINTÉTICAS GAIA DR3 ══════════════════ */
      /* Consulta Gaia con RADIO ADAPTADO al campo del ocular (no un radio fijo
         enorme): un ocular de campo pequeño pide muchas menos estrellas → la
         consulta es más rápida y no revienta el modo sync de los TAP. Se cachea
         por objeto guardando el radio pedido: si una vista posterior necesita un
         radio menor o igual, se reutiliza (dibujarGaia recorta por posición y
         magnitud); solo un ocular de campo MAYOR fuerza una nueva consulta.
         FAILOVER de proveedor: si el primero (CDS/VizieR) no responde, se prueba
         el siguiente (GAVO, Heidelberg, infraestructura independiente) antes de
         rendirse; renderGaia2D, si TODOS fallan, cae a la placa DSS. */
      /* Consulta y dibujo de Gaia: delegados al módulo compartido BitacoraGaiaRender.
         Aquí quedan solo los adaptadores que le pasan el equipo/cielo del simulador. */
      function consultarGaia(ra0, dec0, arcmin, paraCapa, peticion) {
        /* `paraCapa`: solo la vista de Gaia pinta la capa de galaxias, y solo
           ella necesita la consulta hasta el tope del proxy —la máscara del
           parche quiere TODAS las estrellas que PanSTARRS registra
           (ps1MagConsulta, en el módulo compartido)—. El realce sobre las placas
           no pinta capa, así que no paga esa profundidad. */
        /* El AUMENTO entra en la profundidad: sin él se pedía la de 400x estando
           a 66x, y como campo ancho = pocos aumentos, esa profundidad de más caía
           siempre sobre el radio mayor. Hacia el bulbo (M6, M7) eso son millones
           de estrellas que el TAP ordena para nada, porque el TOP recorta antes.
           Ver magConsultaGaia. */
        var mag = BitacoraGaiaRender.profundidadConsulta(
          teleApertura(), transmisionEfectiva(), datosOcular().aumentos, paraCapa);
        return peticion.gaia(ra0, dec0, arcmin, mag);
      }
      /* Campo que la vista actual va a pedir a Gaia: el mismo número que calcula
         actualizar() para el render (campo real del ocular, acotado por el tope
         del origen). Sin equipo elegido devuelve undefined y la consulta usa su
         radio por defecto, como antes. */
      /* Centro que se va a pedir: el del objeto movido los pasos acumulados. La
         trigonometría (incluido el /cos(dec)) vive en el módulo compartido, que
         es el que también usa el formulario de registro. */
      function centroVista(arcmin) {
        return BitacoraGaiaRender.centroDesplazado({
          ra: sexToDeg(objetoSel.ra, true), dec: sexToDeg(objetoSel.dec, false),
          arcmin: arcmin, pasoX: pasoX, pasoY: pasoY
        });
      }

      function arcminVista() {
        if (!teleSel || !teleFocal() || !teleApertura() || !ocularSel) return undefined;
        var max = ($('sim-origen').value === 'canvas-2d') ? GAIA_MAX_ARCMIN : DSS_MAX_ARCMIN;
        return Math.min(datosOcular().campoReal * 60, max);
      }

      function dibujarGaia(ctx, estrellas, ra0, dec0, arcmin, mlim, conGlow, objetoCarbono) {
        BitacoraGaiaRender.dibujar(ctx, estrellas, {
          ra: ra0, dec: dec0, arcmin: arcmin, mlim: mlim, afov: datosOcular().afov,
          apertura: teleApertura(),
          conGlow: conGlow, carbono: objetoCarbono,
          carbonoMag: objetoCarbono ? objetoSel.mag : null, arana: teleTieneArana()
        });
      }

      /* `arcmin` y `centro`, los de la placa ya pintada: la superposición cae
         sobre ella, no sobre el campo que pide el ocular. */
      /* `gaia`: la consulta que ya salió a la vez que la placa (ver lanzar). */
      function superponerGaia(canvas, arcmin, centro, gaia, peticion) {
        // En las vistas DSS/PanSTARRS la PLACA fotográfica ya contiene el campo de
        // estrellas hasta muy débil; el overlay de Gaia solo REALZA las estrellas
        // brillantes (núcleo nítido y color, que la placa quema). Por eso aquí el
        // límite es mucho más brillante que la magnitud límite del telescopio
        // —que sí se usa en el modo Canvas 2D, donde no hay placa y las estrellas
        // de Gaia son lo único que se pinta—. Si se usara aquí la mag. límite
        // plena, el DSS se llenaría de las mismas estrellas que el Canvas 2D y
        // ambas vistas quedarían casi idénticas.
        var ra0 = centro.ra; var dec0 = centro.dec; var mlim = 7.7 + 5 * Math.log10(teleApertura() / 100); var pet = peticion;
        gaia.then(function (estrellas) { if (!pet.vivo()) return; dibujarGaia(canvas.getContext('2d'), estrellas, ra0, dec0, arcmin, mlim, false, !!objetoSel.carbono); }).catch(function (err) {
          // El fallo de una vista vieja no pisa el aviso de la nueva (#462).
          if (!pet.vivo()) return;
          if (BitacoraPeticionVista.clasificar(err) === 'red') {
            // En la placa de respaldo ya está dicho que Gaia no responde.
            if ($('sim-origen').value !== 'canvas-2d') sumarAviso('No se pudo consultar Gaia: se muestra solo la imagen.');
            return;
          }
          console.error('[Bitácora] Error al superponer Gaia sobre la placa:', err);
          $('sim-aviso').textContent = 'Error del simulador al superponer las estrellas (' +
            ((err && err.message) || err) + '): se muestra solo la imagen.';
        });
      }

      /* ══════════════════ CRUCETA: DESPLAZAR EL CAMPO ══════════════════
         Un clic = 10 % del campo real DIBUJADO. Los botones dicen N/S/E/O y no
         flechas: «llévame al norte» no tiene la doble lectura de «flecha arriba»
         (¿muevo el campo o empujo el cielo?), y el observador piensa en cielo.
         Las flechas NO se deshabilitan mientras carga —encadenar clics es el uso
         real—: los pasos se acumulan y sale una sola consulta. */

      // Rótulo «desplazado 0,3° E, 0,1° N»: lo redacta el módulo compartido.
      function pintarRotuloDespl(arcmin) {
        if (!elDesplazado) return;
        elDesplazado.textContent = BitacoraGaiaRender.rotuloDesplazamiento({
          pasoX: pasoX, pasoY: pasoY, arcmin: arcmin || arcminVista() || 0
        }) || 'centrado en el objeto';
        /* Cerrada NO significa centrada: si el campo está movido, el rótulo se
           queda a la vista aunque la cruceta esté guardada, y el control que la
           saca se marca. Solo desaparece todo cuando además está centrado. */
        var movido = !!(pasoX || pasoY);
        if (elCruceta) elDesplazado.hidden = elCruceta.hidden && !movido;
        if (elEncuadre) elEncuadre.classList.toggle('activo', movido);
        pintarMarcaFuera(arcmin || arcminVista() || 0);
      }

      /* Marca de borde (#269): mientras el objeto se vea no hay nada que pintar;
         cuando el desplazamiento lo saca del campo, una punta apunta hacia él y
         dice a cuánto quedó del centro. Se pone tan al borde como quepa entera:
         el círculo recorta (overflow:hidden) y encoge con el campo aparente del
         ocular, así que un radio fijo se comería el número justo con los
         oculares de campo estrecho. El texto va en el aria-label y no en un
         title: la marca es pointer-events:none, así que ese title no se ve. */
      function pintarMarcaFuera(arcmin) {
        if (!elMarca) return;
        var m = BitacoraGaiaRender.marcaBorde({ pasoX: pasoX, pasoY: pasoY, arcmin: arcmin });
        elMarca.hidden = !m;
        if (!m) return;
        elMarcaSep.textContent = m.texto;
        elMarcaPunta.style.transform = 'rotate(' + m.angulo.toFixed(1) + 'deg)';
        elMarca.setAttribute('aria-label', 'El objeto quedó fuera del campo, a ' + m.texto + ' del centro');
        var rad = m.angulo * Math.PI / 180;
        var r = BitacoraGaiaRender.radioMarca({
          ancho: elMarca.offsetWidth, alto: elMarca.offsetHeight, circulo: elVista.clientWidth
        });
        elMarca.style.left = (50 + r * Math.cos(rad)).toFixed(1) + '%';
        elMarca.style.top  = (50 + r * Math.sin(rad)).toFixed(1) + '%';
      }

      /* Desliza lo YA pintado el 10 % del lado por paso, para que el campo no
         parpadee en negro mientras llega el render nuevo. El contenido se mueve
         al CONTRARIO que la ventana: un paso al norte sube el centro, así que lo
         que se ve baja. Solo queda vacía la franja que entra. */
      function deslizarVista(dx, dy) {
        var canvas = elLienzo, img = elImg;
        // 'block' explícito, no "!== none": antes del primer render el lienzo
        // aún no tiene display en línea y se estaría dibujando a ciegas.
        if (canvas.style.display === 'block') {
          var px = Math.round(0.10 * canvas.width * dx);
          var py = Math.round(0.10 * canvas.height * dy);
          var ctx = canvas.getContext('2d');
          // 'copy' para que la franja que entra quede vacía (el círculo es negro)
          // en vez de repetir la orilla del campo anterior.
          ctx.globalCompositeOperation = 'copy';
          ctx.drawImage(canvas, px, py);
          ctx.globalCompositeOperation = 'source-over';
        } else if (img.style.display === 'block') {
          deslizImg.x += 0.10 * img.clientWidth * dx;
          deslizImg.y += 0.10 * img.clientHeight * dy;
          img.style.transform = 'translate(' + deslizImg.x.toFixed(1) + 'px,' + deslizImg.y.toFixed(1) + 'px)';
        }
      }

      /* Acumula pasos y programa UNA consulta. El estado (pasos, rótulo,
         deslizamiento) se fija aquí mismo, nunca al terminar una animación: tres
         clics rápidos dejarían el centro a medias. */
      function desplazar(dx, dy) {
        if (!arcminVista()) return;   // sin equipo no hay campo que desplazar
        var nx = Math.max(-PASO_TOPE, Math.min(PASO_TOPE, pasoX + dx));
        var ny = Math.max(-PASO_TOPE, Math.min(PASO_TOPE, pasoY + dy));
        if (nx === pasoX && ny === pasoY) return;   // en el tope: ni se mueve ni consulta
        deslizarVista(nx - pasoX, ny - pasoY);
        pasoX = nx; pasoY = ny;
        conservarVista = true;
        programarDespl();
      }

      function recentrar() {
        if (!pasoX && !pasoY) return;
        pasoX = pasoY = 0;
        deslizImg.x = deslizImg.y = 0;
        elImg.style.transform = '';
        programarDespl();   // sin deslizar: el salto puede ser de dos campos
      }

      function programarDespl() {
        pintarRotuloDespl();
        clearTimeout(pendienteDespl);
        pendienteDespl = setTimeout(actualizar, ANTIRREBOTE);
      }

      function montarCruceta() {
        var cruceta = elCruceta, encuadre = elEncuadre;
        if (!cruceta) return;

        /* La cruceta se SACA, no está puesta (#281): son ~160 px bajo el círculo
           que solo debería pagar quien encuadra. Abrir y cerrar no toca el
           desplazamiento aplicado; el campo se queda donde está. */
        function abrirCruceta() {
          if (!cruceta.hidden) return;
          cruceta.hidden = false;
          if (encuadre) encuadre.setAttribute('aria-expanded', 'true');
          pintarRotuloDespl();
        }
        if (encuadre) encuadre.addEventListener('click', function () {
          if (cruceta.hidden) {
            abrirCruceta();
            var primero = cruceta.querySelector('button');
            if (primero) primero.focus();
          } else {
            cruceta.hidden = true;
            encuadre.setAttribute('aria-expanded', 'false');
            encuadre.focus();   // el foco no se queda en un botón ya oculto
            pintarRotuloDespl();
          }
        });
        cruceta.addEventListener('click', function (ev) {
          var b = ev.target.closest('button[data-x]');
          if (!b) return;
          var dx = Number(b.getAttribute('data-x')), dy = Number(b.getAttribute('data-y'));
          if (!dx && !dy) recentrar(); else desplazar(dx, dy);
        });
        /* Teclado: con el foco en el lienzo o en la cruceta, las flechas mueven y
           Home recentra. La flecha IZQUIERDA va al Este, como el botón que tiene
           debajo: en el cielo el Este cae a la izquierda. */
        var TECLAS = {
          ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [1, 0], ArrowRight: [-1, 0]
        };
        function teclado(ev) {
          if (ev.key === 'Home') { ev.preventDefault(); recentrar(); return; }
          var d = TECLAS[ev.key];
          if (!d) return;
          ev.preventDefault();
          abrirCruceta();   // el mando nunca contradice lo que está pasando
          desplazar(d[0], d[1]);
        }
        elLienzo.addEventListener('keydown', teclado);
        cruceta.addEventListener('keydown', teclado);
        pintarRotuloDespl();
      }

      /* ══════════════════ ACCIONES SOBRE LA IMAGEN DEL OCULAR ══════════════════
         Ver a pantalla completa y descargar lo que se está viendo. Para TODOS,
         con o sin sesión: no tocan datos del observador, solo la imagen que la
         página ya ha pintado. */

      // Nombre del archivo descargado: objeto, aumentos y origen, sin acentos ni
      // caracteres que incomoden al sistema de ficheros.
      function nombreArchivo() {
        var nombre = (objetoSel && objetoSel.nombre ? objetoSel.nombre : 'objeto').split('·')[0];
        var partes = ['ocular', nombre];
        if (teleSel && ocularSel && teleFocal() && num(ocularSel.focal_mm)) {
          partes.push(datosOcular().aumentos.toFixed(0) + 'x');
        }
        partes.push($('sim-origen').value);
        return partes.join('-')
          .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          .replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase();
      }

      /* Copia del lienzo con el MISMO recorte circular que el CSS aplica a la
         vista: lo que se descarga es lo que se ve por el ocular, no el cuadrado
         completo con sus esquinas (que en la página no se ven). */
      function recorteCircular(fuente) {
        var lado = fuente.width;
        var c = document.createElement('canvas');
        c.width = c.height = lado;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, lado, lado);
        ctx.save();
        ctx.beginPath();
        ctx.arc(lado / 2, lado / 2, lado / 2, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(fuente, 0, 0);
        ctx.restore();
        return c;
      }

      function descargarVista() {
        var canvas = $('sim-lienzo'), img = $('sim-img');
        // 'block' EXPLÍCITO, no "distinto de none": el lienzo nace oculto desde el
        // CSS con el style en línea vacío, así que antes del primer render bajaría
        // un PNG negro de 300 px.
        if (canvas.style.display === 'block') {
          try {
            // toBlob revienta (SecurityError) si el lienzo quedó contaminado por
            // una placa servida sin CORS: en ese caso se cae a la imagen suelta.
            recorteCircular(canvas).toBlob(function (blob) {
              if (!blob) return;
              var url = URL.createObjectURL(blob);
              var a = document.createElement('a');
              a.href = url; a.download = nombreArchivo() + '.png';
              document.body.appendChild(a);
              a.click();
              a.remove();
              setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
            });
            return;
          } catch (e) {
            $('sim-aviso').textContent = 'El navegador no deja exportar el lienzo (CORS): se abre la placa en una pestaña nueva.';
          }
        }
        // Modo de reserva (sin lienzo): la placa tal cual, en otra pestaña. El
        // atributo download no sirve con una imagen de otro dominio.
        if (img.src) window.open(img.src, '_blank', 'noopener');
      }

      /* Pantalla completa sobre la ZONA (círculo + botones), no solo sobre el
         círculo: así los dos botones siguen a mano dentro de la pantalla
         completa. El tamaño lo pone el CSS con la clase .es-completa —no un
         :fullscreen a pelo— para no tener que duplicar cada regla con el
         prefijo -webkit- de Safari. */
      function montarAccionesVista() {
        var zona = $('sim-zona'), btnFull = $('sim-pantalla-completa'), btnDesc = $('sim-descargar');
        if (btnDesc) btnDesc.addEventListener('click', descargarVista);
        if (!zona || !btnFull) return;
        var pedir = zona.requestFullscreen || zona.webkitRequestFullscreen;
        if (!pedir) { btnFull.hidden = true; return; }   // iPhone: sin API de pantalla completa
        btnFull.addEventListener('click', function () {
          var actual = document.fullscreenElement || document.webkitFullscreenElement;
          if (actual) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
          else {
            // Devuelve promesa (salvo en el webkit viejo); si el navegador la
            // deniega no hay nada que hacer, pero sí que tragarse el rechazo.
            var p = pedir.call(zona);
            if (p && p.catch) p.catch(function () {});
          }
        });
        /* El círculo cambia de tamaño al entrar y al salir, así que el lienzo se
           vuelve a dibujar al tamaño nuevo. Solo si de verdad cambia: si ya
           estaba en su techo, ampliar la ventana no obliga a repetir el render,
           que no es gratis.

           La medida NO puede hacerse dentro del propio fullscreenchange, aunque
           la clase ya esté puesta: el evento llega ANTES del reflow y
           `sim-vista` sigue midiendo el hueco del estado anterior (medido: 367
           px en el evento y 749 dos fotogramas después). Con esa medida vieja se
           entraba a pantalla completa sin re-renderizar y se SALÍA renderizando
           al tamaño de la pantalla completa —1440 px de lienzo en un hueco de
           367—, que el navegador reduce cuatro veces: las estrellas puntuales
           mueren en el submuestreo y solo sobrevive el velo difuso del cúmulo.
           Quien sabe el tamaño definitivo es el layout, así que se le pregunta a
           él con un ResizeObserver, que además cubre redimensionar la ventana.
           No se realimenta: tras el render tamRender ya coincide con el lienzo. */
        var vista = $('sim-vista');
        if (window.ResizeObserver && vista) {
          /* Con espera: el hueco no salta de un valor al otro, pasa por varios
             tamaños intermedios mientras el navegador acomoda la pantalla
             completa (medido al salir: 749 → 737 → 715 → 367). Sin la espera se
             renderizaría en cada escalón, y un render no es gratis. */
          var pendiente = null;
          new ResizeObserver(function () {
            clearTimeout(pendiente);
            pendiente = setTimeout(function () {
              if (tamRender($('sim-origen').value) !== $('sim-lienzo').width) actualizar();
            }, 200);
          }).observe(vista);
        }
        ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) {
          document.addEventListener(ev, function () {
            var dentro = (document.fullscreenElement || document.webkitFullscreenElement) === zona;
            zona.classList.toggle('es-completa', dentro);
            var txt = dentro ? 'Salir de pantalla completa' : 'Ver a pantalla completa';
            btnFull.title = txt;
            btnFull.setAttribute('aria-label', txt);
            // Reserva para navegadores sin ResizeObserver: dos fotogramas para
            // que el hueco ya esté medido cuando se decide.
            if (window.ResizeObserver) return;
            requestAnimationFrame(function () {
              requestAnimationFrame(function () {
                if (tamRender($('sim-origen').value) !== $('sim-lienzo').width) actualizar();
              });
            });
          });
        });
      }

      function aplicarPupila(img, p) { var pOjo = pupilaOjo(), pEf = Math.min(p, pOjo); var brilloPercibido = Math.pow(Math.pow(pEf / pOjo, 2), 0.5); var umbral = 0.30 * (1 - pEf / pOjo); var pendiente = brilloPercibido / (1 - umbral); var despl = -pendiente * umbral; ['R', 'G', 'B'].forEach(function (c) { var f = document.querySelector('#sim-transfer-pupila feFunc' + c); if (f) { f.setAttribute('slope', pendiente.toFixed(4)); f.setAttribute('intercept', despl.toFixed(4)); } }); img.style.filter = 'grayscale(1) url(#sim-filtro-pupila)'; }

      // Pinta la ficha del objeto activo. Para estrellas de carbono añade una
      // línea de metadatos (magnitud, tipo) y un aviso de su color, y tiñe la
      // tarjeta de ámbar (clase .es-carbono); para cúmulos usa el azul de siempre.
      function num1(v) { return (v == null) ? '' : String(v).replace('.', ','); }

      // Insignias de los catálogos en que aparece la doble ("AL|CDSA|RASC").
      function insigniasDoble(catalogos) {
        return (catalogos || '').split('|').filter(Boolean).map(function (c) {
          return '<span class="obj-cat" title="' + BitacoraBase.esc(CAT_DOBLES_NOMBRE[c] || c) + '">' +
                 BitacoraBase.esc(c) + '</span>';
        }).join('');
      }

      /* Insignia de fidelidad (issue #133): esta doble se dibuja con la
         compañera colocada a un ángulo ASUMIDO, no medido. La dispara un solo
         escalón, `origen: 'asumida'` del catálogo de estrellas que Gaia DR3 no
         trae (ver BitacoraGaiaRender.orientacionAsumida). Va en la misma fila
         que las insignias de catálogo -que es flex con wrap, así que no
         desplaza a ninguna- y NO en la línea de avisos del simulador, que es
         una sola ranura ya disputada.

         EL TEXTO LO ESCRIBE EL USUARIO, y es suyo: no se reescribe ni se
         "mejora" desde aquí. Mientras `texto` esté vacío la insignia no se
         pinta. `titulo` vacío no emite atributo `title`. */
      var INSIGNIA_ASUMIDA = {
        texto: 'PA 55°',
        titulo: 'El ángulo de posición de la doble se dibuja por defecto a 55°, pues no se ha encontrado este dato en la literatura consultada. La separación y las magnitudes sí son oficiales.'
      };
      function insigniaAsumida(o) {
        if (!INSIGNIA_ASUMIDA.texto) return '';
        if (!window.BitacoraGaiaRender.orientacionAsumida({
              ra: sexToDeg(o.ra, true), dec: sexToDeg(o.dec, false), sep: o.sep
            })) return '';
        var t = INSIGNIA_ASUMIDA.titulo;
        return '<span class="obj-cat es-asumida"' +
               (t ? ' title="' + BitacoraBase.esc(t) + '"' : '') + '>' +
               BitacoraBase.esc(INSIGNIA_ASUMIDA.texto) + '</span>';
      }

      // Veredicto "¿se resuelve con tu equipo?" para una doble. Dos condiciones
      // independientes: la APERTURA (límite de Dawes 116/D mm) y el AUMENTO (para
      // percibir el hueco hace falta que aumentos·sep alcance ~480" de campo aparente
      // cómodo, ~300" para empezar a partirla). Ver notas-resolucion-dobles.md.
      function resolucionDoble(o) {
        if (o.sep == null) return { clase: 'is-desconocida', texto: 'Separación no catalogada: no se puede predecir el desdoble.' };
        if (!teleSel || !ocularSel || !teleApertura() || !num(ocularSel.focal_mm))
          return { clase: 'is-pendiente', texto: 'Elige telescopio y ocular para ver si se resuelve.' };
        var D = teleApertura(), aum = datosOcular().aumentos, sep = o.sep;
        var dawes = 116 / D;                       // límite de resolución por difracción (Dawes)
        var dtxt = '≈ ' + dawes.toFixed(1).replace('.', ',') + '″';
        if (sep < dawes)
          return { clase: 'is-no', texto: 'Par demasiado cerrado para tu apertura (Dawes ' + dtxt + ', separación ' + num1(sep) + '″).' };
        var xComodo = Math.ceil(480 / sep);        // aumento para un hueco cómodo (~8′)
        if (aum * sep >= 480)
          return { clase: 'is-si', texto: 'Se resuelve: apertura de sobra (Dawes ' + dtxt + ') y a ' + aum.toFixed(0) + '× el hueco es cómodo.' };
        if (aum * sep >= 300)
          return { clase: 'is-justo', texto: 'Se resuelve justo: la apertura llega (Dawes ' + dtxt + '), pero para separarlas con holgura sube a ≳ ' + xComodo + '×.' };
        return { clase: 'is-justo', texto: 'Tu apertura la resuelve (Dawes ' + dtxt + '), pero a ' + aum.toFixed(0) + '× el aumento es escaso: sube a ≳ ' + xComodo + '× para ver el hueco.' };
      }

      function pintarObjeto() {
        var box = $('sim-objeto'); if (!box) return;
        var o = objetoSel;
        box.querySelector('.obj-nom').textContent = o.nombre;
        box.querySelector('.obj-coord').textContent = 'AR ' + o.ra + '  ·  Dec ' + o.dec + (o.constelacion ? '  ·  ' + o.constelacion : '') + ' (J2000)';
        box.classList.toggle('es-carbono', !!o.carbono);
        box.classList.toggle('es-doble', !!o.doble);
        var meta = $('sim-obj-meta');
        if (meta) {
          if (o.carbono) {
            var mag = (o.mag != null) ? ('mag ≈ ' + String(o.mag).replace('.', ',')) : '';
            meta.innerHTML =
              '<span class="obj-tags">' + BitacoraBase.esc([mag, o.tipo].filter(Boolean).join('  ·  ')) + '</span>' +
              '<span class="obj-color">Estrella de carbono: busca su intenso tono rojo-anaranjado.' +
              ($('sim-origen').value === 'canvas-2d' ? '' : ' Se aprecia mejor en la vista «Estrellas de Gaia» (color real).') + '</span>';
            meta.hidden = false;
          } else if (o.doble) {
            var fot = [];
            if (o.mag1 != null) fot.push('A ' + num1(o.mag1));
            if (o.mag2 != null) fot.push('B ' + num1(o.mag2));
            var datos = [o.tipo, (fot.length ? 'mag ' + fot.join(' / ') : ''), (o.sep != null ? 'sep ' + num1(o.sep) + '″' : '')].filter(Boolean).join('  ·  ');
            var r = resolucionDoble(o);
            meta.innerHTML =
              '<span class="obj-tags">' + BitacoraBase.esc(datos) + '</span>' +
              '<span class="obj-cats">' + insigniasDoble(o.catalogos) + insigniaAsumida(o) + '</span>' +
              '<span class="obj-resol ' + r.clase + '">' + BitacoraBase.esc(r.texto) + '</span>';
            meta.hidden = false;
          } else if (o.globular) {
            meta.innerHTML = '<span class="obj-tags">' + BitacoraBase.esc([o.tipo,
              'brillo central ' + num1(o.muV0.toFixed(1)) + ' mag/arcsec²',
              'radio de marea ' + o.rTidal.toFixed(0) + '′'].join('  ·  ')) + '</span>';
            meta.hidden = false;
          } else {
            meta.innerHTML = '';
            meta.hidden = true;
          }
        }
      }

      // Cambia el objeto activo: repinta la ficha y recalcula la simulación (que
      // ya lanza la consulta de Gaia a la vez que la placa).
      function elegirObjeto(o) {
        if (!o) return;
        objetoSel = o;
        // Objeto nuevo, encuadre nuevo: el desplazamiento era del anterior.
        pasoX = pasoY = 0;
        // Y otra placa: el bloqueo de CORS de la anterior no la condena (#462).
        corsFallo = false;
        pintarObjeto();
        actualizar();
      }

      /* ══════════════════ MODO "CUALQUIER OBJETO" ══════════════════
         Pública, sin sesión (para ocultarla, window.BITACORA_OCULAR_LIBRE =
         false). El campo nombre sugiere primero contra el catálogo local
         (globulares + cúmulos abiertos + dobles + galaxias + nebulosas, ver catalogoLibre); si no hay
         coincidencia, cae a buscar por nombre en SIMBAD o admite RA/Dec a mano.
         Es la única forma de apuntar a una galaxia o a una nebulosa, que se
         pintan como capa por campo y no tienen pestaña propia en el selector.
         El objeto libre se pinta con carbono:false y doble:false fijos (la
         clasificación real vendrá en el futuro), salvo el que llega ya
         clasificado desde catalogoLibre (p.ej. los cúmulos abiertos). */
      function pad2(n) { return (n < 10 ? '0' : '') + n; }
      // Grados -> sexagesimal PLANO ("HH MM SS" / "±DD MM SS"), que es lo que
      // consume sexToDeg() (el formato "21h 40m 22s" de formatRA NO vale aquí).
      function degAHms(deg) {
        var h = ((deg % 360) + 360) % 360 / 15, hh = Math.floor(h), m = (h - hh) * 60, mm = Math.floor(m), ss = Math.round((m - mm) * 60);
        if (ss === 60) { ss = 0; mm++; } if (mm === 60) { mm = 0; hh = (hh + 1) % 24; }
        return pad2(hh) + ' ' + pad2(mm) + ' ' + pad2(ss);
      }
      function degADms(deg) {
        var sign = deg < 0 ? '-' : '+', a = Math.abs(deg), dd = Math.floor(a), m = (a - dd) * 60, mm = Math.floor(m), ss = Math.round((m - mm) * 60);
        if (ss === 60) { ss = 0; mm++; } if (mm === 60) { mm = 0; dd++; }
        return sign + pad2(dd) + ' ' + pad2(mm) + ' ' + pad2(ss);
      }
      function libreEstado(txt, cls) { var e = $('sim-libre-estado'); if (e) { e.textContent = txt || ''; e.className = 'sim-libre-estado' + (cls ? ' ' + cls : ''); } }
      // Globular de Harris a menos de 1′ (o de su r_c, si es mayor) de RA/Dec.
      function globularEn(raDeg, decDeg) {
        return CATALOGO_GLOBULARES.find(function (g) {
          var c = g.cumulo, dRa = (((raDeg - c.ra + 540) % 360) - 180) * Math.cos(decDeg * Math.PI / 180);
          return Math.hypot(dRa, decDeg - c.dec) * 60 < Math.max(1, c.rc);
        }) || null;
      }
      // Construye y activa el objeto libre desde los campos RA/Dec.
      function fijarObjetoLibre(nombre, tipo) {
        var ra = $('sim-libre-ra').value.trim(), dec = $('sim-libre-dec').value.trim();
        var raDeg = BitacoraBase.parseRA(ra), decDeg = BitacoraBase.parseDec(dec);
        if (raDeg == null || decDeg == null) {
          // En rojo solo lo escrito que no se entiende: una caja aún vacía no es un error.
          libreEstado('Introduce una RA y una Dec válidas (o busca un nombre en SIMBAD).',
            (ra && raDeg == null) || (dec && decDeg == null) ? 'err' : '');
          return;
        }
        // Un globular de Harris se pinta igual venga del catálogo o de sus coordenadas.
        var glob = globularEn(raDeg, decDeg);
        if (glob) { libreEstado('✓ ' + glob.nombre + '  ·  AR ' + glob.ra + '  ·  Dec ' + glob.dec, 'ok'); elegirObjeto(glob); return; }
        var o = { nombre: (nombre || 'Objeto libre'), constelacion: '', ra: degAHms(raDeg), dec: degADms(decDeg), tipo: tipo || '', carbono: false, doble: false };
        libreEstado('✓ ' + o.nombre + '  ·  AR ' + o.ra + '  ·  Dec ' + o.dec, 'ok');
        elegirObjeto(o);
      }
      /* Búsqueda por nombre: el ciclo (espera, deduplicado y consulta a Sesame)
         vive en BitacoraBase.resolutorNombre, compartido con el formulario de
         registro. Aquí solo quedan los textos y dónde se escribe el resultado.
         Buscar un nombre SÍ pisa lo que hubiera en las cajas de RA/Dec: es lo que
         se está pidiendo al escribirlo. */
      var buscadorLibre = null;
      var resolutor = BitacoraBase.resolutorNombre({
        onResuelto: function (d) {
          if (buscadorLibre) buscadorLibre.cerrar();   // la lista tapaba el resultado
          $('sim-libre-ra').value = BitacoraBase.formatRA(d.ra);
          $('sim-libre-dec').value = BitacoraBase.formatDec(d.dec);
          fijarObjetoLibre(d.q, d.otype);
        },
        onEstado: function (estado, q) {
          if (estado === 'buscando') { libreEstado('Buscando «' + q + '»…'); }
          else if (estado === 'nada') { libreEstado('«' + q + '» no se ha encontrado. Introduce su RA y Dec a mano.', 'err'); }
          else { libreEstado('No se pudieron consultar las coordenadas. Introduce RA/Dec a mano.', 'err'); }
        }
      });
      // Catálogo combinado (globulares + cúmulos abiertos + dobles + galaxias + nebulosas) para sugerir
      // en modo libre antes de tirar de SIMBAD. Los cúmulos ya vienen como
      // objetos completos (CATALOGO_CUMULOS); galaxias/nebulosas son filas
      // crudas [nombre, alt, RA°, Dec°, ...] en grados (ver galaxias-datos.js /
      // nebulosas-datos.js), que se normalizan al mismo formato sexagesimal
      // plano ("HH MM SS") que ya usan los cúmulos.
      function catalogoLibre() {
        function filas(arr, tipo) {
          return (arr || []).map(function (f) {
            return {
              id: f[0] || f[1], nombre: f[0] || f[1], constelacion: '',
              // alias («M57») y nombre común («Ring Nebula»): no se pintan como
              // nombre, pero el buscador filtra también por ellos (buscarPor).
              alias: BitacoraBase.aliasMessier(f[0]), alt: f[1] || '',
              ra: degAHms(f[2]), dec: degADms(f[3]), mag: f[7],
              tipo: tipo, carbono: false, doble: false
            };
          }).filter(function (o) { return o.id; });
        }
        return CATALOGO_GLOBULARES
          .concat(CATALOGO_CUMULOS)
          .concat(CATALOGO_DOBLES)
          .concat(filas(window.BITACORA_GALAXIAS, 'galaxia'))
          .concat(filas(window.BITACORA_NEBULOSAS, 'nebulosa'));
      }
      function montarObjetoLibre() {
        var nom = $('sim-libre-nombre');
        if (nom) nom.addEventListener('input', function () { resolutor.programar(nom.value); });
        ['sim-libre-ra', 'sim-libre-dec'].forEach(function (id) {
          var el = $(id); if (el) el.addEventListener('change', function () { fijarObjetoLibre($('sim-libre-nombre').value.trim(), ''); });
        });
        if (nom && window.BitacoraBase && $('sim-libre-sugg')) {
          buscadorLibre = BitacoraBase.montarBuscadorCatalogo({
            input: nom, suggest: $('sim-libre-sugg'),
            fuente: catalogoLibre,
            texto: function (o) { return o.nombre; },
            buscarPor: function (o) { return [o.nombre, o.alias, o.alt].filter(Boolean).join(' '); },
            specs: function (o) {
              if (o.doble) return [o.constelacion, (o.sep != null ? num1(o.sep) + '″' : '')].filter(Boolean).join('  ·  ');
              return [o.alias, o.constelacion, (o.mag != null ? 'mag ' + num1(Number(o.mag).toFixed(1)) : '')].filter(Boolean).join('  ·  ');
            },
            max: 12,
            sinResultados: 'Sin coincidencias en el catálogo local · sigue escribiendo para buscar en SIMBAD',
            onElegir: function (o) {
              resolutor.programar('');   // la consulta pendiente pisaría lo elegido
              nom.value = o.nombre;
              $('sim-libre-ra').value = BitacoraBase.formatRA(sexToDeg(o.ra, true));
              $('sim-libre-dec').value = BitacoraBase.formatDec(sexToDeg(o.dec, false));
              libreEstado('✓ ' + o.nombre + '  ·  AR ' + o.ra + '  ·  Dec ' + o.dec, 'ok');
              elegirObjeto(o);
            }
          });
        }
      }

      // Selector de objeto: pestañas (carbono [+ libre]) sobre el buscador de
      // catálogo común. Pulsar una pestaña lleva a su campo (el de carbono se limpia
      // y lista sus objetos); al elegir uno, se activa.
      function montarSelectorObjeto() {
        var input = $('sim-obj-input');
        if (!input) return;
        var categoria = 'carbono';
        // Pestaña "Cualquier objeto": pública. Se puede apagar a mano con
        // window.BITACORA_OCULAR_LIBRE = false.
        var libreOn = (window.BITACORA_OCULAR_LIBRE !== false);
        BitacoraBase.montarBuscadorCatalogo({
          input: input, suggest: $('sim-obj-sugg'),
          fuente: function () { return CATALOGOS_OBJ[categoria] || []; },
          texto: function (o) { return o.nombre; },
          specs: function (o) { return o.mag != null ? 'mag ' + num1(o.mag) : (o.abrev || ''); },
          max: 40, todosSiVacio: true,
          sinResultados: 'Sin coincidencias en esta lista' + (libreOn ? ' · prueba en «Cualquier objeto»' : ''),
          onElegir: function (o) { input.value = ''; elegirObjeto(o); }
        });
        var tabLibre = $('sim-tab-libre'), panelLibre = $('sim-libre');
        // Sin ella queda una sola pestaña, que no elige nada: sobra la fila entera.
        if (tabLibre && !libreOn) tabLibre.parentElement.hidden = true;
        if (panelLibre) panelLibre.hidden = true;
        if (libreOn) montarObjetoLibre();
        var objWrap = input.closest ? input.closest('.obj-wrap') : document.querySelector('.obj-wrap');

        var tabs = document.querySelectorAll('.obj-tab');
        function activar(t) {
          categoria = t.getAttribute('data-cat') || 'carbono';
          tabs.forEach(function (x) {
            var act = (x === t);
            x.classList.toggle('is-activa', act);
            x.setAttribute('aria-selected', act ? 'true' : 'false');
            x.tabIndex = act ? 0 : -1;
          });
          var esLibre = (categoria === 'libre');
          if (objWrap) objWrap.hidden = esLibre;   // oculta el buscador normal en modo libre
          if (panelLibre) panelLibre.hidden = !esLibre;
          if (!esLibre) input.value = '';
          return esLibre ? $('sim-libre-nombre') : input;
        }
        tabs.forEach(function (t, i) {
          t.addEventListener('click', function () { activar(t).focus(); }); // en carbono dispara el listado (todosSiVacio)
          // Las flechas cambian de pestaña y el foco se queda en ellas (patrón «tabs» de ARIA).
          t.addEventListener('keydown', function (e) {
            var j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: -1 }[e.key];
            if (j == null) return;
            e.preventDefault();
            var otra = tabs[(j + tabs.length) % tabs.length];
            activar(otra);
            otra.focus();
          });
        });
      }

      /* ══════════════════ EVENTOS ══════════════════ */
      // Selector Bortle enlazado al SQM (widget compartido): elegir clase fija el SQM
      // y dispara 'change' → actualizar.
      if (window.BitacoraBase && $('sim-bortle') && $('sim-sqm')) BitacoraBase.montarCielo($('sim-bortle'), $('sim-sqm'));
      if (window.BitacoraPenumbra && $('sim-penumbra')) $('sim-penumbra').innerHTML = BitacoraPenumbra.html();
      ['sim-pupila-ojo', 'sim-sqm'].forEach(function (id) { $(id).addEventListener('change', actualizar); });
      $('sim-origen').addEventListener('change', function () { corsFallo = false; actualizar(); });
      /* Casilla de la capa de galaxias: gobierna la OPCIÓN del módulo compartido,
         no una variable de aquí, para que el generador del formulario de registro
         y el simulador respondan al mismo mando. El estado inicial lo pone el
         `checked` del HTML, no al revés: así la casilla y la capa no pueden
         empezar en desacuerdo. */
      var capaGal = $('sim-capa-galaxias');
      if (capaGal) {
        BitacoraPS1.galaxiasImagen = capaGal.checked;
        capaGal.addEventListener('change', function () {
          BitacoraPS1.galaxiasImagen = capaGal.checked;
          actualizar();
        });
      }
      // Casilla del halo de los globulares (#660): mismo patrón que la de galaxias.
      var capaCampo = $('sim-capa-campo');
      if (capaCampo) {
        BitacoraGaiaRender.campoEstadistico = capaCampo.checked;
        capaCampo.addEventListener('change', function () {
          BitacoraGaiaRender.campoEstadistico = capaCampo.checked;
          actualizar();
        });
      }
      montarTeleManual();
      montarSelectorObjeto();
      montarAccionesVista();
      montarCruceta();
      pintarObjeto();

      /* ══════════════════ ARRANQUE ══════════════════ */
      cargarCatalogo();
    } catch (err) {
      console.error('[Bitácora] Error al iniciar el simulador de ocular:', err);
    }
  }
})();
