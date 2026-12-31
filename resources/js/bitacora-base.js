/* ===========================================================================
 * BITÁCORA MESSIER · Utilidades comunes de la web (bitacora-base.js)
 * ---------------------------------------------------------------------------
 * Código JS COMPARTIDO por los módulos de la bitácora. De momento expone el
 * buscador de catálogo de equipo (elegir un telescopio o un ocular del catálogo
 * global), reutilizado por "Mi flota" (bitacora-flota.js) y por el simulador de
 * ocular (bitacora-ocular.js).
 *
 * Se carga ANTES que las hojas de cada módulo. Subir por FTP a
 * /wp-content/uploads/bitacora/.
 * =========================================================================== */

window.BitacoraBase = (function () {
  'use strict';

  function esc(t) {
    return String(t == null ? '' : t)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ─────────────────────────────────────────────────────────────────────────
   * Buscador de catálogo con desplegable de sugerencias.
   *
   * Monta sobre un <input> el mismo autocompletado de catálogo que usa "Mi
   * flota": al escribir, filtra la fuente y pinta un <div class="suggest"> con
   * los resultados; al pulsar uno, llama a onElegir(item) y cierra el
   * desplegable. También se cierra al hacer clic fuera del contenedor.
   *
   * opts = {
   *   input:      <input> de búsqueda (obligatorio)
   *   suggest:    <div class="suggest"> donde se pintan las sugerencias (obligatorio)
   *   contenedor: elemento que envuelve input+suggest; al clicar fuera se cierra
   *               (por defecto, input.parentNode)
   *   fuente:     function() -> [items]   (se llama en cada búsqueda)
   *   texto:      function(item) -> nombre visible
   *   buscarPor:  function(item) -> texto donde buscar (opcional; por defecto
   *               `texto`). La búsqueda ignora mayúsculas y espacios, y también
   *               casa si están todas las palabras de la consulta, en cualquier orden.
   *               Van delante las que casan seguidas, y antes aún
   *               las de número completo («M1» antes que «M13»).
   *   specs:      function(item) -> texto de specs (columna derecha, opcional)
   *   onElegir:   function(item)
   *   max:        nº máximo de resultados (por defecto 12)
   *   todosSiVacio: si es true, al enfocar sin texto lista los primeros `max`
   *               resultados (para catálogos cortos o para explorar la lista)
   *   sinResultados: texto cuando no hay coincidencias
   * }
   * Devuelve { buscar, cerrar } por si se quiere disparar/cerrar manualmente.
   * ───────────────────────────────────────────────────────────────────────── */
  function montarBuscadorCatalogo(opts) {
    var input = opts.input;
    var sugg = opts.suggest;
    var cont = opts.contenedor || input.parentNode;
    var max = opts.max || 12;
    var sinRes = opts.sinResultados || 'Sin coincidencias en el catálogo';
    var estiloSpecs = 'color:var(--azul);font-family:ui-monospace,Menlo,monospace;font-size:12px';

    function buscar() {
      var q = (input.value || '').trim().toLowerCase();
      // Con todosSiVacio, al enfocar sin texto se listan los primeros resultados
      // (útil para catálogos cortos o para explorar la lista); si no, se oculta.
      if (!q) {
        if (!opts.todosSiVacio) { sugg.style.display = 'none'; return; }
      }
      // Sin espacios a los dos lados: el catálogo dice «M 13» y se teclea «M13».
      var sinEsp = function (s) { return s.toLowerCase().replace(/\s+/g, ''); };
      // O por palabras sueltas en cualquier orden: «dobson 200» casa con
      // «Skywatcher Dobson 8" (200 mm)».
      var qs = sinEsp(q), campo = opts.buscarPor || opts.texto;
      var palabras = q.split(/\s+/).filter(Boolean);
      // Orden: número completo («M 1»), coincidencia seguida («M 13») y palabras
      // sueltas. Con «M 13», la «m» y el «13» sueltos casan con «NGC1342 · Cúmulo
      // abierto» y llenaban el tope antes de llegar a M 13.
      var acabaEnCifra = /\d$/.test(qs), grupos = [[], [], []];
      (opts.fuente() || []).forEach(function (it) {
        var c = campo(it).toLowerCase(), trozos = qs ? sinEsp(c).split(qs) : [];
        if (!qs || trozos.length > 1) {
          var cortado = acabaEnCifra && trozos.slice(1).every(function (t) { return /^\d/.test(t); });
          grupos[cortado ? 1 : 0].push(it);
        } else if (palabras.every(function (p) { return c.indexOf(p) !== -1; })) grupos[2].push(it);
      });
      var res = grupos[0].concat(grupos[1], grupos[2]).slice(0, max);

      if (!res.length) {
        sugg.innerHTML = '<button type="button" disabled style="opacity:.6;cursor:default">' + esc(sinRes) + '</button>';
        sugg.style.display = 'block';
        return;
      }
      sugg.innerHTML = res.map(function (it) {
        var sp = opts.specs ? opts.specs(it) : '';
        return '<button type="button" data-id="' + esc(it.id) + '">' +
          '<span>' + esc(opts.texto(it)) + '</span>' +
          (sp ? '<span style="' + estiloSpecs + '">' + esc(sp) + '</span>' : '') +
          '</button>';
      }).join('');
      sugg.style.display = 'block';

      sugg.querySelectorAll('button[data-id]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-id');
          var it = (opts.fuente() || []).filter(function (x) { return String(x.id) === String(id); })[0];
          sugg.style.display = 'none';
          if (it) opts.onElegir(it);
        });
      });
      activo = -1; // cada nueva lista empieza sin resaltado para el teclado
    }

    // ── Navegación con teclado (flechas ↑/↓, Enter, Esc) ──
    // 'activo' es el índice de la opción resaltada dentro de las sugerencias
    // seleccionables (las que tienen data-id; excluye "sin coincidencias").
    var activo = -1;
    function opciones() { return sugg.querySelectorAll('button[data-id]'); }
    function abierta() { return sugg.style.display !== 'none' && opciones().length > 0; }
    function resaltar(idx) {
      var op = opciones();
      if (!op.length) { activo = -1; return; }
      idx = (idx < 0) ? op.length - 1 : (idx >= op.length ? 0 : idx); // envuelve
      activo = idx;
      for (var i = 0; i < op.length; i++) {
        var on = (i === activo);
        op[i].classList.toggle('is-activa', on);
        op[i].style.background = on ? 'rgba(126,200,255,0.16)' : '';
        if (on && op[i].scrollIntoView) { op[i].scrollIntoView({ block: 'nearest' }); }
      }
    }

    input.addEventListener('input', buscar);
    input.addEventListener('focus', function () { if (input.value.trim() || opts.todosSiVacio) buscar(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!abierta()) { buscar(); }
        resaltar(activo + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!abierta()) { buscar(); }
        resaltar(activo - 1);
      } else if (e.key === 'Enter') {
        if (abierta() && activo >= 0) { e.preventDefault(); opciones()[activo].click(); }
      } else if (e.key === 'Escape') {
        sugg.style.display = 'none';
      }
    });
    document.addEventListener('click', function (e) { if (!cont.contains(e.target)) sugg.style.display = 'none'; });

    return { buscar: buscar, cerrar: function () { sugg.style.display = 'none'; } };
  }

  /* ── Cielo: escala Bortle ↔ SQM ──────────────────────────────────────────
     Enlaza un <select> de clase Bortle con un input numérico de SQM. Elegir una
     clase fija el SQM; teclear un SQM que no cuadre con ninguna clase deja el
     selector en "personalizado". El selector muestra solo clase + etiqueta (el
     valor SQM va en el value de la opción, no visible). */
  var BORTLE = [
    { clase: 1, etiqueta: 'Cielo excelente',                    sqm: 21.9 },
    { clase: 2, etiqueta: 'Cielo oscuro típico',                sqm: 21.6 },
    { clase: 3, etiqueta: 'Cielo rural',                        sqm: 21.4 },
    { clase: 4, etiqueta: 'Transición rural/suburbano',         sqm: 20.85 },
    { clase: 5, etiqueta: 'Cielo suburbano',                    sqm: 19.75 },
    { clase: 6, etiqueta: 'Cielo suburbano brillante',          sqm: 18.55 },
    { clase: 7, etiqueta: 'Transición suburbano/urbano',        sqm: 17.40 },
    { clase: 8, etiqueta: 'Cielo urbano',                       sqm: 16.15 },
    { clase: 9, etiqueta: 'Cielo centro urbano',                sqm: 14.25 }
  ];
  // El sqm de cada clase es el mínimo del rango; la lista va de más a menos oscuro.
  // Clase 1: sqm >= 21.9; Clase 2: [21.6, 21.9); … Clase 9: todo lo inferior.
  function claseBortlePorSqm(sqm) {
    if (isNaN(sqm)) return null;
    for (var i = 0; i < BORTLE.length; i++) if (sqm >= BORTLE[i].sqm) return BORTLE[i];
    return BORTLE[BORTLE.length - 1];
  }
  function montarCielo(select, input) {
    if (select && !select._pob) {
      var html = '<option value="">— personalizado —</option>';
      BORTLE.forEach(function (b) {
        html += '<option value="' + b.sqm + '">Clase ' + b.clase + ' · ' + b.etiqueta + '</option>';
      });
      select.innerHTML = html;
      select._pob = true;
    }
    function sincronizarSelect() {
      var b = claseBortlePorSqm(parseFloat(input.value));
      if (select) select.value = b ? String(b.sqm) : '';
    }
    if (select) select.addEventListener('change', function () {
      if (select.value !== '') { input.value = select.value; input.dispatchEvent(new Event('change', { bubbles: true })); }
    });
    input.addEventListener('input', sincronizarSelect);
    sincronizarSelect();
    return {
      leer: function () {
        var v = parseFloat(input.value);
        var b = claseBortlePorSqm(v);
        return { sqm: isNaN(v) ? null : v, clase: b ? b.clase : null, etiqueta: b ? b.etiqueta : null };
      }
    };
  }

  /* Telescopio manual del simulador: apertura y focal tecleadas a mano. Solo se
     usan al CONFIRMAR el campo (`change`), nunca por tecla: escribiendo «1200»
     la focal pasa por «1», y ese campo de 360′ a mag 20 se quedaba en la caché
     de Gaia toda la sesión (#461). El rango es el min/max del propio <input>;
     fuera de él no se usa y el campo queda con aria-invalid. Vacío no se marca:
     está a medias, no mal. alUsar(apertura, focal) solo con los dos válidos, y
     tras una pausa: las flechas del campo y la rueda disparan `change` en cada
     paso, y cada paso sería su consulta. */
  function montarTeleManual(apert, focal, tipo, alUsar) {
    var pendiente = null;
    function valor(el) {
      var v = parseFloat(el.value);
      if (isNaN(v)) { el.removeAttribute('aria-invalid'); return null; }
      var min = parseFloat(el.min), max = parseFloat(el.max);
      var dentro = v > 0 && !(v < min) && !(v > max);
      if (dentro) el.removeAttribute('aria-invalid'); else el.setAttribute('aria-invalid', 'true');
      return dentro ? v : null;
    }
    function confirmar() {
      var a = valor(apert), f = valor(focal);
      clearTimeout(pendiente);
      if (a != null && f != null) pendiente = setTimeout(function () { alUsar(a, f); }, 250);
    }
    apert.addEventListener('change', confirmar);
    focal.addEventListener('change', confirmar);
    if (tipo) tipo.addEventListener('change', confirmar);
  }

  // ── Transparencia del cielo (IR, ºC): más negativo = más transparente ──
  // Escala del observador: IR −30 extremadamente … IR > −5 pobre. A diferencia
  // del SQM/Bortle, el IR se teclea con cualquier valor, así que la etiqueta se
  // decide por umbrales (bandas), no por coincidencia exacta.
  var TRANSPARENCIA = [
    { ir: -30, etiqueta: 'Extremadamente transparente' },
    { ir: -20, etiqueta: 'Transparente' },
    { ir: -15, etiqueta: 'Mayoritariamente transparente' },
    { ir: -5,  etiqueta: 'Algo transparente' },
    { ir: 0,   etiqueta: 'Pobre' }
  ];
  /* El IR del cielo es NEGATIVO y baja cuanto más transparente está: un −30 es
     mejor cielo que un −3. El `ir` de cada banda es su extremo MENOS negativo (su
     máximo), y la banda se lleva ese valor exacto —el que ofrece su opción del
     desplegable, que tiene que volver a caer en ella—:
       ir ≤ −30           Extremadamente transparente
       −30 < ir ≤ −20     Transparente
       −20 < ir ≤ −15     Mayoritariamente transparente
       −15 < ir ≤ −5      Algo transparente
       ir > −5            Pobre
     Antes la comparación iba al revés (`ir >= banda.ir` recorriendo la lista de
     atrás hacia delante), así que un cielo de −3 salía como «Algo transparente»
     cuando es Pobre: con valores negativos, «mayor o igual» premia al peor cielo. */
  function transparenciaPorIr(ir) {
    if (isNaN(ir)) return null;
    for (var i = 0; i < TRANSPARENCIA.length; i++) if (ir <= TRANSPARENCIA[i].ir) return TRANSPARENCIA[i];
    return TRANSPARENCIA[TRANSPARENCIA.length - 1];   // por encima de −5: Pobre
  }
  function montarTransparencia(select, input) {
    if (select && !select._pob) {
      var html = '<option value="">— personalizado —</option>';
      TRANSPARENCIA.forEach(function (t) {
        html += '<option value="' + t.ir + '">' + t.etiqueta + ' · IR ' + t.ir + '</option>';
      });
      select.innerHTML = html;
      select._pob = true;
    }
    function sincronizarSelect() {
      var t = transparenciaPorIr(parseFloat(input.value));
      if (select) select.value = (input.value === '' || !t) ? '' : String(t.ir);
    }
    if (select) select.addEventListener('change', function () {
      if (select.value !== '') { input.value = select.value; input.dispatchEvent(new Event('change', { bubbles: true })); }
    });
    input.addEventListener('input', sincronizarSelect);
    sincronizarSelect();
    return {
      leer: function () {
        var v = parseFloat(input.value);
        var t = transparenciaPorIr(v);
        return { ir: isNaN(v) ? null : v, etiqueta: t ? t.etiqueta : null };
      }
    };
  }

  /* ── Salud de una base: las tres medidas en un solo papel ─────────────────
     El sitio se juzga por el SQM (mag/arcsec², mayor = más oscuro), el IR (ºC,
     más negativo = más transparente) y el seeing (Antoniadi 1–5, menor = más
     quieto). Tres unidades y dos direcciones: en un eje común, el 21.4 del SQM
     y el −20 del IR caerían en extremos opuestos, y una noche buena bajaría en
     una línea mientras sube en otra.

     Así que cada serie se escala a SU propio rango y se orienta igual: arriba
     es siempre mejor cielo. Lo que se compara entre líneas es la FORMA —qué
     noches fueron mejores para cada cosa—, no la altura absoluta; por eso cada
     serie viaja con su mínimo y su máximo de verdad para etiquetar su eje. */
  var MEDIDAS_SALUD = [
    { clave: 'sqm',    titulo: 'Brillo del cielo · SQM', unidad: 'mag/arcsec²', pista: 'mayor = más oscuro',       color: 'var(--verde)', mayorEsMejor: true },
    { clave: 'ir',     titulo: 'Transparencia · IR',     unidad: 'ºC',          pista: 'menor = más transparente', color: 'var(--azul)',  mayorEsMejor: false },
    { clave: 'seeing', titulo: 'Seeing · Antoniadi',     unidad: '1–5',         pista: 'menor = más quieto',       color: 'var(--ambar)', mayorEsMejor: false }
  ];
  function numeroONulo(v) {
    if (v == null || v === '') return null;
    var n = parseFloat(v);
    return isNaN(n) ? null : n;
  }
  function seriesSalud(mediciones) {
    var fechados = [];
    (mediciones || []).forEach(function (m) {
      var fecha = m.fecha || m.noche || '';
      var t = fecha ? new Date(fecha + 'T' + (m.hora || '00:00')).getTime() : NaN;
      if (isNaN(t)) return;   // sin fecha utilizable no hay dónde ponerlo en el eje
      fechados.push({ t: t, m: m });
    });
    fechados.sort(function (a, b) { return a.t - b.t; });
    var series = [];
    MEDIDAS_SALUD.forEach(function (def) {
      var puntos = [];
      fechados.forEach(function (x) {
        var v = numeroONulo(x.m[def.clave]);
        if (v === null) return;
        puntos.push({ t: x.t, valor: v, y: 0.5, fecha: x.m.fecha || x.m.noche || '',
                      hora: x.m.hora || '', observador: x.m.observador || '' });
      });
      // Una medida que nadie anotó no es una línea: ni leyenda ni interruptor.
      if (!puntos.length) return;
      var valores = puntos.map(function (p) { return p.valor; });
      var min = Math.min.apply(null, valores), max = Math.max.apply(null, valores);
      puntos.forEach(function (p) {
        // Sin rango (una sola medición, o todas iguales) no hay altura que
        // repartir: al centro, que además evita el 0/0.
        var alto = (max === min) ? 0.5 : (p.valor - min) / (max - min);
        p.y = def.mayorEsMejor ? alto : 1 - alto;
      });
      series.push({ clave: def.clave, titulo: def.titulo, unidad: def.unidad, pista: def.pista,
                    color: def.color, min: min, max: max,
                    arriba: def.mayorEsMejor ? max : min,
                    abajo:  def.mayorEsMejor ? min : max,
                    puntos: puntos });
    });
    return {
      tMin: fechados.length ? fechados[0].t : 0,
      tMax: fechados.length ? fechados[fechados.length - 1].t : 0,
      series: series
    };
  }

  /* ── Selector de viaje del formulario de registro ──────────────────────────
     Toda observación pertenece a una sesión —el viaje interestelar—, y la
     sesión es obligatoria: es ella la que dice desde dónde se observaba, y la
     que da casa a la crónica, la meteo y la tripulación de esa noche.

     A qué NOCHE pertenece una hora lo decide el SERVIDOR: la regla del mediodía
     (antes de las 12:00 la noche es la del día anterior) vive en un solo sitio,
     bitacora-viaje.php, y copiarla aquí sería tener dos.

     De una noche pueden colgar VARIOS viajes (dos salidas desde sitios
     distintos), así que la respuesta es siempre una lista y elegir es cosa de
     quien la pinta.

     Sin DOM ni red: cada pantalla cablea sus textos y sus llamadas.

     Interfaz:
       avisoViaje({ consultar, alta, onEstado })
         -> { actualizar(fecha, hora), registrar() }

       consultar({fecha, hora}) -> Promise<viaje[]>
       alta({fecha, hora})      -> Promise<viaje>
       onEstado(estado, viajes) 'sin-datos'   falta la fecha: nada que preguntar
                                'consultando' respuesta en vuelo
                                'sin-viaje'   la noche no tiene ninguno: ofrécelo
                                'con-viaje'   los que tiene (segundo argumento)
                                'error'       no se pudo saber */
  function avisoViaje(opts) {
    opts = opts || {};
    var consultarSrv = opts.consultar || function () { return Promise.resolve([]); };
    var altaSrv = opts.alta || function () { return Promise.reject(); };
    var onEstado = opts.onEstado || function () {};
    var datos = null, turno = 0, ultima = '', lista = [];

    function emitir(estado, viajes) { onEstado(estado, viajes || []); }

    // El deduplicado es por fecha + hora exactas, no por noche: saber si dos
    // horas caen en la misma noche exige la regla del mediodía, que vive en el
    // servidor. Una consulta de más sale más barata que una copia de la regla.
    function firma(d) { return d ? d.fecha + '|' + d.hora : ''; }

    function consultar() {
      var mio = ++turno;                 // el turno descarta las respuestas rezagadas
      emitir('consultando');
      consultarSrv(datos).then(function (viajes) {
        if (mio !== turno) return;       // llegó tarde: ya se pregunta por otra noche
        lista = viajes || [];
        emitir(lista.length ? 'con-viaje' : 'sin-viaje', lista);
      }).catch(function () {
        if (mio === turno) { ultima = ''; emitir('error'); }
      });
    }

    return {
      actualizar: function (fecha, hora) {
        if (!fecha) {
          datos = null; ultima = ''; lista = []; turno++;   // lo que vuele deja de valer
          emitir('sin-datos');
          return;
        }
        var nuevos = { fecha: fecha, hora: hora || '' };
        if (firma(nuevos) === ultima) return;
        datos = nuevos; ultima = firma(nuevos);
        consultar();
      },
      registrar: function () {
        if (!datos) return Promise.resolve(null);
        var mio = ++turno;               // el alta manda sobre cualquier consulta en vuelo
        return altaSrv(datos).then(function (viaje) {
          if (mio === turno && viaje) {
            lista = lista.concat([viaje]);   // se suma: la noche puede tener varias salidas
            emitir('con-viaje', lista);
          }
          return viaje;
        });
      }
    };
  }

  /* ── Lo que el formulario enseña de la salida ───────────────────────────────
     El viaje se resuelve solo con la fecha y la hora, así que se anuncia igual
     que el objeto que SIMBAD resuelve: una línea `status` con su clase y un ✓
     delante. Es la misma idea —«esto te lo hemos rellenado nosotros»— y merece
     el mismo lenguaje visual.

     Nunca se elige: si la hora cae dentro de DOS salidas eso no es una opción
     legítima sino un error de sus fichas (nadie observa desde dos sitios a la
     vez), así que va en rojo y se arregla en la ficha del viaje, no aquí.

     Devuelve TEXTO PLANO: quien lo pinta lo mete con textContent, y así el
     nombre de una salida no puede inyectar nada.

       mensajeViaje(estado, etiquetas) -> { oculto, clase, texto, alta } */
  function mensajeViaje(estado, etiquetas) {
    etiquetas = etiquetas || [];
    var m = { oculto: false, clase: 'info', texto: '', alta: false };
    if (estado === 'sin-datos') {
      m.oculto = true;
    } else if (estado === 'consultando') {
      m.texto = 'Buscando la sesión de observación de esa fecha y hora…';
    } else if (estado === 'sin-viaje') {
      m.clase = 'err';
      m.alta = true;
      m.texto = '✗ Esa noche todavía no tiene sesión de observación (viaje estelar). '
        + 'Regístrala para poder guardar la observación.';
    } else if (estado === 'con-viaje' && etiquetas.length === 1) {
      m.clase = 'ok';
      m.texto = '✓ Esta observación se suma a la sesión “' + etiquetas[0] + '”.';
    } else if (estado === 'con-viaje') {
      m.clase = 'err';
      m.texto = '✗ Esa hora cae dentro de ' + etiquetas.length + ' sesiones a la vez, y no pudiste '
        + 'estar en todas: corrige sus horas de comienzo y fin en Mis viajes.';
    } else {
      m.clase = 'err';
      m.texto = 'No se pudo comprobar la sesión de esa noche. Cambia la fecha o recarga '
        + 'para volver a intentarlo.';
    }
    return m;
  }

  /* ── El lugar de una observación ───────────────────────────────────────────
     El lugar es del VIAJE: se sale una noche desde un sitio, no se cambia de
     sitio objeto a objeto. Pero la altura y el azimut del objeto, del Sol y de
     la Luna se calculan al registrar cada observación, y sin lugar no hay cómo.

     De ahí la regla: manda la base del viaje y, solo si el viaje no registró
     ninguna, el formulario vuelve a preguntarla. Seguir sin lugar cuesta la
     altura y el azimut, no la observación: el lugar es opcional, la sesión no.

       lugarDeObservacion(viaje, baseFormulario)
         -> { base, pedirBase, faltaViaje } */
  function lugarDeObservacion(viaje, baseFormulario) {
    if (!viaje) {
      return { base: null, pedirBase: false, faltaViaje: true };
    }
    if (viaje.base) {
      return { base: viaje.base, pedirBase: false, faltaViaje: false };
    }
    return { base: baseFormulario || null, pedirBase: true, faltaViaje: false };
  }

  /* Suma minutos a una fecha+hora locales y devuelve las dos otra vez.
     Se usa al encadenar observaciones de la misma noche: el siguiente objeto se
     apunta unos minutos después del anterior. La fecha viaja con la hora porque
     una noche cruza la medianoche: 23:50 + 20 min es el día siguiente, y dejar
     la fecha quieta guardaría la observación con la del día anterior.
       sumarMinutos('2026-08-05', '23:50', 20) -> { fecha:'2026-08-06', hora:'00:10' } */
  function sumarMinutos(fecha, hora, minutos) {
    if (!fecha) return { fecha: fecha || '', hora: hora || '' };
    if (!hora) return { fecha: fecha, hora: '' };
    var d = new Date(fecha + 'T' + hora);
    if (isNaN(d.getTime())) return { fecha: fecha, hora: hora };
    d.setMinutes(d.getMinutes() + minutos);
    function dd(n) { return (n < 10 ? '0' : '') + n; }
    return {
      fecha: d.getFullYear() + '-' + dd(d.getMonth() + 1) + '-' + dd(d.getDate()),
      hora: dd(d.getHours()) + ':' + dd(d.getMinutes())
    };
  }

  /* Qué se conserva al encadenar el objeto SIGUIENTE de la misma noche.

     Hay dos vías y solo se diferencian en eso. En campo amplio, M42 y M43 caen
     en el mismo campo del mismo ocular: se ven en el mismo instante y se
     describen en el mismo párrafo, así que la vía «mismo campo» conserva la
     descripción y no toca la hora. La vía «más tarde» es otra observación:
     conserva la óptica, porque no se ha tocado el tubo, y nada de lo visto.

     Las dos vacían siempre objeto, coordenadas y estado de resolución. Son tres
     observaciones distintas aunque compartan instante: OAL admite un solo
     <target> por observación y la identidad es usuario + noche + objeto.

     Aquí vive la regla entera para que los dos botones no la copien en dos
     ramas del manejador. El cableado es de otra historia: hasta que llegue, esta
     función no tiene todavía ningún consumidor y el botón de hoy sigue con lo
     suyo en `bitacora-formulario.js`.

     Sin DOM. Toma las entradas como las da `recogerEntradas()` del formulario
     (`campoReal`, `ocularId`, `imagenId`) y las devuelve como las come
     `crearEntrada(datos)` (`campo_real`, `ocular_id`, `imagen_id`): traducir
     entre esas dos formas es media función. La imagen se reapunta por id, sin
     resubir: un dibujo de campo amplio es el mismo dibujo para los tres objetos,
     y la tabla admite el mismo adjunto en dos entradas.

     La sección «Exploración» entra y sale como el texto pelado que es en
     pantalla (`explDesc.innerHTML`), sin título: el suyo lo rehace el formulario
     al guardar con el objeto del momento, que al encadenar todavía no se conoce.
     Arrastrarlo dejaría "M42. Exploración" colgando de la ficha de M43. */
  var MINUTOS_OBJETO_SIGUIENTE = 20;

  function siguienteObjeto(estado, opciones) {
    estado = estado || {};
    var mismoCampo = !!(opciones && opciones.mismoCampo);
    var t = mismoCampo
      ? { fecha: estado.fecha || '', hora: estado.hora || '' }
      : sumarMinutos(estado.fecha || '', estado.hora || '', MINUTOS_OBJETO_SIGUIENTE);

    var entradas = (estado.entradas || []).map(function (e) {
      return {
        aumento: e.aumento,
        campo_real: e.campoReal,
        pupila_salida: e.pupilaSalida,
        ocular_id: e.ocularId,
        auxiliar_id: e.auxiliarId,
        auxiliar2_id: e.auxiliar2Id,
        titulo: mismoCampo ? (e.titulo || '') : '',
        descripcion: mismoCampo ? (e.descripcion || '') : '',
        imagenes: mismoCampo ? (e.imagenes || []).map(function (i) {
          return {
            tipo: i.tipo || 'principal',
            imagen_id: i.imagenId,
            imagen_url: i.imagenUrl || '',
            etiqueta: i.etiqueta || '',
            pos: i.pos || '',
            origen: i.origen || 'subida'
          };
        }) : []
      };
    });

    return {
      fecha: t.fecha,
      hora: t.hora,
      objeto: '',
      ra: '',
      dec: '',
      resuelto: null,
      entradas: entradas,
      exploracion: mismoCampo ? (estado.exploracion || '') : ''
    };
  }

  // ── Resultado de la observación: «Visto» o «Explorado – no confirmado» (#395) ──
  // Fuente única de la serialización, el reseteo y los textos del formulario. Los
  // valores y los ocho motivos son los de la lista cerrada del servidor
  // (bitacora_validar_resultado); scripts/test_resultado_formulario.js los compara.
  // El estado es { visto, subtipo, motivo }: subtipo y motivo se conservan aunque
  // visto sea true (volver a «Visto» por error no los pierde) y es la serialización
  // la que decide qué viaja.
  var MOTIVOS_NO_VISTO = [
    { valor: 'nubes', etiqueta: 'Nubes o transparencia' },
    { valor: 'contaminacion', etiqueta: 'Contaminación lumínica' },
    { valor: 'luna', etiqueta: 'Luna' },
    { valor: 'bajo', etiqueta: 'Objeto bajo u obstáculo' },
    { valor: 'seeing', etiqueta: 'Seeing' },
    { valor: 'apertura', etiqueta: 'Apertura insuficiente' },
    { valor: 'no_localizado', etiqueta: 'No localizado' },
    { valor: 'otro', etiqueta: 'Otro' }
  ];

  function resultadoInicial() {
    return { visto: true, subtipo: 'no_visto', motivo: null };
  }

  // derivando: copiar de un fallo no hereda el resultado ni el motivo.
  function resultadoDeObservacion(obs, derivando) {
    var r = obs && obs.resultado;
    if (derivando || (r !== 'no_visto' && r !== 'detectado_no_visto')) return resultadoInicial();
    return { visto: false, subtipo: r, motivo: obs.motivo_no_visto || null };
  }

  function serializarResultado(est) {
    est = est || resultadoInicial();
    if (est.visto) return { resultado: 'visto', motivo_no_visto: null };
    return {
      resultado: est.subtipo === 'detectado_no_visto' ? 'detectado_no_visto' : 'no_visto',
      motivo_no_visto: est.motivo || null
    };
  }

  function textosResultado(visto, editando) {
    return {
      boton: editando ? 'Guardar cambios'
        : (visto ? 'Guardar observación' : 'Guardar exploración no confirmada'),
      tituloOculares: visto ? 'Lo que viste, por ocular' : 'Qué probaste (opcional)',
      ayudaExploracion: visto
        ? 'Síntesis de la observación o los retos a los que se enfrenta el observador. No lleva datos de ocular.'
        : 'Cuenta qué probaste: aumentos, filtros y método de búsqueda (cartas, salto de estrellas…). No lleva datos de ocular.'
    };
  }

  function avisoGuardado(visto, id, editando) {
    if (editando) return 'Cambios guardados en la observación nº ' + id + '.';
    return (visto ? 'Observación guardada' : 'Exploración no confirmada guardada') + ' (registro nº ' + id + ').';
  }

  // ponytail: el mapa aún no lee ?objeto= (lo traen #397/#398); hasta entonces el enlace abre el mapa a secas.
  function urlMapa(objeto) {
    return '/mapa.html?objeto=' + encodeURIComponent(objeto || '');
  }

  // ── Parsers/formatos de coordenadas ecuatoriales (RA/Dec) ──
  // Fuente única, compartida por el registro y el simulador de ocular. RA en
  // grados internamente. Aceptan sexagesimal ("21h 40m 22s" / "21 40 22" /
  // "21:40:22") o decimal en grados ("325.09"); Dec con signo.
  function revGrados(x) { return ((x % 360) + 360) % 360; }
  function parseRA(txt) {
    txt = String(txt == null ? '' : txt).trim(); if (txt === '') return null;
    var hms = txt.match(/(-?\d+(?:\.\d+)?)\s*[h: ]\s*(\d+(?:\.\d+)?)\s*[m: ]?\s*(\d+(?:\.\d+)?)?/i);
    if (hms && /[h:]/i.test(txt)) {
      var h = parseFloat(hms[1]), mi = parseFloat(hms[2] || 0), s = parseFloat(hms[3] || 0);
      return revGrados((h + mi / 60 + s / 3600) * 15);
    }
    var d = parseFloat(txt); return isNaN(d) ? null : revGrados(d);
  }
  function parseDec(txt) {
    txt = String(txt == null ? '' : txt).trim(); if (txt === '') return null;
    var dms = txt.match(/(-?\+?\d+(?:\.\d+)?)\s*[°ºd: ]\s*(\d+(?:\.\d+)?)?\s*['′m: ]?\s*(\d+(?:\.\d+)?)?/i);
    if (dms && /[°ºd'′"]/i.test(txt)) {
      var sign = /^\s*-/.test(txt) ? -1 : 1, dg = Math.abs(parseFloat(dms[1])), mi = parseFloat(dms[2] || 0), s = parseFloat(dms[3] || 0);
      var v = sign * (dg + mi / 60 + s / 3600); return (v < -90 || v > 90) ? null : v;
    }
    var d = parseFloat(txt); return (isNaN(d) || d < -90 || d > 90) ? null : d;
  }
  function formatRA(deg) {
    if (deg == null || deg === '' || isNaN(deg)) return '';
    var h = revGrados(parseFloat(deg)) / 15, hh = Math.floor(h), mDec = (h - hh) * 60, mm = Math.floor(mDec), ss = Math.round((mDec - mm) * 60);
    if (ss === 60) { ss = 0; mm++; } if (mm === 60) { mm = 0; hh = (hh + 1) % 24; }
    return hh + 'h ' + mm + 'm ' + ss + 's';
  }
  function formatDec(deg) {
    if (deg == null || deg === '' || isNaN(deg)) return '';
    var v = parseFloat(deg), sign = v < 0 ? '-' : '+', a = Math.abs(v), dd = Math.floor(a), mDec = (a - dd) * 60, mm = Math.floor(mDec), ss = Math.round((mDec - mm) * 60);
    if (ss === 60) { ss = 0; mm++; } if (mm === 60) { mm = 0; dd++; }
    return sign + dd + '° ' + mm + '′ ' + ss + '″';
  }

  /* Respuesta del resolvedor Sesame del CDS, en texto plano:
       %C.0 HII
       %J 83.82010000 -5.38760000 = 05 35 16.8    -05 23 15
     La línea %J trae los grados decimales y %C.0 el tipo de objeto (NED lo da
     en «%C G», sin el .0). Sin
     resultado no hay línea %J, solo una que empieza por «#!». */
  function leerSesame(txt) {
    var j = String(txt || '').match(/^%J\s+(-?[\d.]+)\s+([-+]?[\d.]+)/m);
    if (!j) return null;
    var ra = parseFloat(j[1]), dec = parseFloat(j[2]);
    if (!isFinite(ra) || !isFinite(dec)) return null;
    var t = String(txt).match(/^%C(?:\.0)?\s+(\S+)/m);
    return { ra: ra, dec: dec, otype: t ? t[1] : '' };
  }

  /* Respuesta ASCII de `sim-id` de SIMBAD → { ra, dec (grados), otype }, o
     null si no trae coordenadas («!! … not found» o una página de error).
     Lee «Object M 13  ---  GlC  ---» y la línea
     «Coordinates(ICRS,ep=J2000,eq=2000): 16 41 41.634  +36 27 40.75». */
  function leerSimbad(txt) {
    var c = String(txt || '').match(/^Coordinates\(ICRS,ep=J2000,eq=2000\):\s+(\d+) (\d+) ([\d.]+)\s+([-+])(\d+) (\d+) ([\d.]+)/m);
    if (!c) return null;
    var ra = 15 * (+c[1] + c[2] / 60 + c[3] / 3600);
    var dec = (c[4] === '-' ? -1 : 1) * (+c[5] + c[6] / 60 + c[7] / 3600);
    if (!isFinite(ra) || !isFinite(dec)) return null;
    var t = String(txt).match(/^Object .+?\s+---\s+(\S+)\s+---/m);
    return { ra: ra, dec: dec, otype: t ? t[1] : '' };
  }

  /* ── Resolvedor de objeto por nombre ────────────────────────────────────────
     El ciclo completo de «el observador escribe un nombre → salen su RA y su
     Dec»: espera a que deje de teclear, no repite la misma consulta, no pisa lo
     que haya escrito a mano y avisa del estado. Sin DOM: cada pantalla cablea su
     propio input y escribe sus propios textos.

     Va DIRECTO al resolvedor Sesame del CDS, que sirve
     `Access-Control-Allow-Origin: *`. No hace falta proxy ni sesión —el
     simulador vive en una página pública— y Sesame resuelve los alias por su
     cuenta: «M3», «Messier 3», «NGC 6826» o «Barnard 33» caen donde deben sin
     canonicalizar nada.

     Interfaz:
       resolutorNombre({ onResuelto, onEstado, puedeEscribir, espera })
         -> { programar(nombre) }

       onResuelto({ra, dec, otype, q})  ra/dec en grados
       onEstado(estado, q)              'buscando' | 'nada' | 'error'
       puedeEscribir()                  opcional; si devuelve false no se
                                        consulta (y si pasa a false mientras se
                                        consulta, el resultado se descarta)
       espera                           ms de espera tras la última tecla (700)
       timeout                          ms antes de abortar una consulta que
                                        Sesame no contesta (6000), por espejo

     Solo cuenta la respuesta del último nombre escrito: cada tecla aborta la
     consulta que siga en camino, y si su respuesta llega igual se descarta. */
  /* Espejos por orden, cada uno con su lector. El CDS se cuelga a veces
     (timeout sin respuesta) y entonces el formulario se quedaba mudo: si falla
     la red, el timeout o el HTTP, se prueba el siguiente. «Nada encontrado» es
     respuesta válida y NO pasa al siguiente. Los tres sirven CORS abierto.
     El SIMBAD de Harvard va antes que el Sesame del CfA: el 2026-11-24 el CDS
     redirigía al CfA y el CfA no contestaba, así que pedirle otra vez era
     esperar otro timeout.
     «SN»: Sesame pregunta a SIMBAD y, si no lo da, a NED. Solo con «S», un SIMBAD
     caído contesta «nada encontrado» para todo (2026-12-23). VizieR («V») queda
     fuera: sus posiciones se desvían ~40″ (NGC 6826).
     «~»: sin la caché de Sesame, que guarda los «nada» de una avería. Un «nada»
     se repite así una vez antes de darlo por bueno. */
  var SIMBAD_HARVARD = 'https://simbad.harvard.edu/simbad/sim-id?output.format=ASCII' +
    '&obj.coo2=off&obj.coo3=off&obj.coo4=off&obj.bibsel=off&obj.messel=off&obj.notesel=off' +
    '&obj.sizesel=off&obj.mtsel=off&obj.fluxsel=off&obj.pmsel=off&obj.plxsel=off&obj.rvsel=off&obj.spsel=off&Ident=';
  var ESPEJOS_NOMBRE = [
    { url: 'https://cds.unistra.fr/cgi-bin/nph-sesame/-oI/SN?', sinCache: 'https://cds.unistra.fr/cgi-bin/nph-sesame/-oI/~SN?', leer: leerSesame },
    { url: SIMBAD_HARVARD, leer: leerSimbad },
    { url: 'https://vizier.cfa.harvard.edu/viz-bin/nph-sesame/-oI/SN?', sinCache: 'https://vizier.cfa.harvard.edu/viz-bin/nph-sesame/-oI/~SN?', leer: leerSesame }
  ];

  /* Respaldo del plugin (OpenNGC y NED, sin SIMBAD), solo donde hay sesión de
     WordPress. Va segundo porque contesta en el acto. Sabe menos que SIMBAD, así
     que su «no lo tengo» no es definitivo: pasa al siguiente espejo. */
  function espejosNombre() {
    var propio = ruta('coordenadas');
    if (!propio) return ESPEJOS_NOMBRE;
    return [ESPEJOS_NOMBRE[0], { url: propio + '?q=', leer: leerCoordenadas }].concat(ESPEJOS_NOMBRE.slice(1));
  }
  function leerCoordenadas(txt) {
    var d = JSON.parse(txt);
    if (d.ra == null) throw new Error('fuera del OpenNGC y de NED');
    return d;
  }

  function resolutorNombre(opts) {
    opts = opts || {};
    var espejos = espejosNombre();
    var espera = (opts.espera != null) ? opts.espera : 700;
    var timeout = (opts.timeout != null) ? opts.timeout : 6000;
    var puedeEscribir = opts.puedeEscribir || function () { return true; };
    var onEstado = opts.onEstado || function () {};
    var onResuelto = opts.onResuelto || function () {};
    var temporizador = null, ultima = '', turno = 0, enVuelo = null;

    function consultar(q) {
      if (q === ultima || !puedeEscribir()) return;
      ultima = q;
      var mio = ++turno, corte = null;
      function vigente() {
        clearTimeout(corte);
        if (mio !== turno) return false;   // llegó tarde: hay un nombre más nuevo
        enVuelo = null;
        return true;
      }
      // Pide a un espejo; cada uno con su propio timeout y su propio abort.
      function pedir(i, sinCache) {
        var ctrl = new AbortController();
        enVuelo = ctrl;
        corte = setTimeout(function () { ctrl.abort(); }, timeout);
        // La consulta viaja canonicalizada (aliasAbell); q sigue siendo lo escrito.
        var espejo = espejos[i];
        return fetch((sinCache ? espejo.sinCache : espejo.url) + encodeURIComponent(aliasAbell(q) || q), { signal: ctrl.signal })
          .then(function (r) {
            if (!r.ok) throw new Error('Sesame HTTP ' + r.status);
            return r.text();
          })
          .then(espejo.leer)
          .then(function (d) {
            clearTimeout(corte);
            return (!d && espejo.sinCache && !sinCache && mio === turno) ? pedir(i, true) : d;
          }, function (e) {
            clearTimeout(corte);
            // Si ya no somos el último nombre, no se gasta otro espejo.
            if (mio !== turno || i + 1 >= espejos.length) throw e;
            return pedir(i + 1);
          });
      }
      onEstado('buscando', q);
      pedir(0)
        // Los avisos van en el segundo argumento y no en un .catch: un fallo
        // dentro de onResuelto no debe acabar avisando de que Sesame falló.
        .then(function (d) {
          if (!vigente()) return;
          // El observador escribió mientras tanto: se descarta, y se olvida para
          // poder volver a pedirlo.
          if (!puedeEscribir()) { ultima = ''; return; }
          if (d) { onResuelto({ ra: d.ra, dec: d.dec, otype: d.otype, q: q }); }
          else { onEstado('nada', q); }
        }, function () {
          if (!vigente()) return;
          ultima = '';                     // tras un error, el mismo nombre se reintenta
          onEstado('error', q);
        });
    }

    return {
      programar: function (nombre) {
        var q = String(nombre == null ? '' : nombre).trim();
        if (temporizador) clearTimeout(temporizador);
        // Si el nombre cambió, lo que esté en camino ya no es el último: fuera. Y
        // se olvida como «última», para que volver a ese nombre lo consulte otra
        // vez (quien lo usa puede haber tirado ya sus coordenadas).
        // programar('') cancela sin consultar nada.
        if (q !== ultima) {
          if (enVuelo) { turno++; enVuelo.abort(); enVuelo = null; }
          ultima = '';
        }
        // Menos de dos letras no es un nombre: ni se consulta ni se avisa.
        if (q.length < 2 || !puedeEscribir()) return;
        temporizador = setTimeout(function () { consultar(q); }, espera);
      }
    };
  }

  /* ── Alias Messier ──────────────────────────────────────────────────────────
     NGC/IC → «M n», para que el buscador local encuentre «M57» sin pasar por
     SIMBAD. Catálogo cerrado (1966): tabla embebida, no dato descargable.
     M40 y M45 no tienen NGC/IC y quedan fuera; M24 y M25 son los dos de IC.
     Tolera los formatos que conviven en los catálogos del simulador:
     «NGC 5194», «NGC6720» y «NGC0650». */
  var MESSIER_NGC = {
    1952: 1, 7089: 2, 5272: 3, 6121: 4, 5904: 5, 6405: 6, 6475: 7, 6523: 8,
    6333: 9, 6254: 10, 6705: 11, 6218: 12, 6205: 13, 6402: 14, 7078: 15,
    6611: 16, 6618: 17, 6613: 18, 6273: 19, 6514: 20, 6531: 21, 6656: 22,
    6494: 23, 6694: 26, 6853: 27, 6626: 28, 6913: 29, 7099: 30, 224: 31,
    221: 32, 598: 33, 1039: 34, 2168: 35, 1960: 36, 2099: 37, 1912: 38,
    7092: 39, 2287: 41, 1976: 42, 1982: 43, 2632: 44, 2437: 46, 2422: 47,
    2548: 48, 4472: 49, 2323: 50, 5194: 51, 7654: 52, 5024: 53, 6715: 54,
    6809: 55, 6779: 56, 6720: 57, 4579: 58, 4621: 59, 4649: 60, 4303: 61,
    6266: 62, 5055: 63, 4826: 64, 3623: 65, 3627: 66, 2682: 67, 4590: 68,
    6637: 69, 6681: 70, 6838: 71, 6981: 72, 6994: 73, 628: 74, 6864: 75,
    650: 76, 1068: 77, 2068: 78, 1904: 79, 6093: 80, 3031: 81, 3034: 82,
    5236: 83, 4374: 84, 4382: 85, 4406: 86, 4486: 87, 4501: 88, 4552: 89,
    4569: 90, 4548: 91, 6341: 92, 2447: 93, 4736: 94, 3351: 95, 3368: 96,
    3587: 97, 4192: 98, 4254: 99, 4321: 100, 5457: 101, 5866: 102, 581: 103,
    4594: 104, 3379: 105, 4258: 106, 6171: 107, 3556: 108, 3992: 109, 205: 110
  };
  var MESSIER_IC = { 4715: 24, 4725: 25 };

  /* «Abell N» es ambiguo: Sesame/SIMBAD lo resuelve como cúmulo de galaxias
     (ACO N, catálogo de 1958/89), pero en observación visual «Abell 12» nombra
     la planetaria del catálogo de 1966 (PN A66 N, 86 objetos): buscarla tal
     cual traía las coordenadas del cúmulo. Se canonicaliza a la forma
     inequívoca ANTES de consultar, solo con N ≤ 86 —por encima no hay
     planetaria y el nombre solo puede ser el cúmulo—. Quien quiera el cúmulo
     1-86 escribe «ACO N», que pasa tal cual. Acepta «Abell 12», «abell12» y
     «A 12». */
  function aliasAbell(nombre) {
    var m = /^A(?:bell)?\s*0*(\d{1,2})$/i.exec((nombre || '').trim());
    if (!m) return '';
    var n = parseInt(m[1], 10);
    return (n >= 1 && n <= 86) ? 'PN A66 ' + n : '';
  }

  function aliasMessier(nombre) {
    var m = /^(NGC|IC)\s*0*(\d+)$/i.exec((nombre || '').trim());
    if (!m) return '';
    var n = (m[1].toUpperCase() === 'NGC' ? MESSIER_NGC : MESSIER_IC)[parseInt(m[2], 10)];
    return n ? 'M' + n : '';
  }

  /* ─────────────────────────────────────────────────────────────────────────
   * Acceso a la API REST de la bitácora (fuente única).
   *
   * Había CINCO copias de api() en los módulos de registro y ya habían
   * divergido: tres políticas de Content-Type distintas, mensajes 401/403
   * dispares y once derivaciones por regex del endpoint. Aquí queda el
   * contrato único:
   *
   *   api(url, opts) -> Promise<{ok, status, data}>
   *     cookie de sesión + X-WP-Nonce de window.BITACORA_WP; un body que no
   *     sea string ni Blob se serializa a JSON y lleva su Content-Type; la
   *     respuesta sin JSON válido resuelve con data = {} y sinJson: true (nunca
   *     revienta por el parseo). opts.timeout (ms, 30 s por defecto) aborta y
   *     resuelve {ok: false, status: 0, timeout: true}; un fallo de red rechaza.
   *
   *   ruta(nombre) -> URL de un endpoint hermano de observaciones.
   *     BITACORA_WP solo expone el endpoint de observaciones; sus hermanos
   *     ('bases', 'viajes', 'equipo', 'importar-oal', …) viven en la misma
   *     raíz de la API. ÚNICO sitio con esa regla, con o sin barra final.
   *
   *   errorDe(res, porDefecto, textos) -> mensaje para el observador.
   *     Los textos 401/403 propios de cada dominio («Solo puedes tocar tu
   *     propio equipo») entran por parámetro, no por reimplementación. Las
   *     escrituras pasan mIncierto: lo que se dice cuando no se sabe si se hizo.
   *
   *   flash(txt, err) -> aviso efímero en el elemento #flash de la página.
   */
  var API_TIMEOUT = 30000;   // ms; las escrituras que consultan SIMBAD/VizieR piden más

  function api(url, opts) {
    var WP = window.BITACORA_WP || {};
    opts = opts || {};
    opts.credentials = 'same-origin';
    opts.headers = opts.headers || {};
    opts.headers['X-WP-Nonce'] = WP.nonce;
    // Un Blob/File (subida de medios) va tal cual, con el Content-Type que traiga.
    if (opts.body && !(typeof Blob !== 'undefined' && opts.body instanceof Blob)) {
      opts.headers['Content-Type'] = 'application/json';
      if (typeof opts.body !== 'string') opts.body = JSON.stringify(opts.body);
    }
    // Timeout por petición: resuelve {timeout: true, status: 0}, no rechaza,
    // para que quien llama lo distinga de un fallo de red (que sí rechaza) y de
    // un error HTTP. La bandera cubre también un abort durante la lectura del body.
    var ctrl = new AbortController(), vencido = false;
    var t = setTimeout(function () { vencido = true; ctrl.abort(); }, opts.timeout || API_TIMEOUT);
    opts.signal = ctrl.signal;
    var porTimeout = { ok: false, status: 0, timeout: true, data: {} };
    return fetch(url, opts).then(function (r) {
      return r.json().then(function (d) {
        return { ok: r.ok, status: r.status, data: d };
      }, function () {
        return vencido ? porTimeout : { ok: r.ok, status: r.status, data: {}, sinJson: true };
      });
    }, function (e) {
      if (vencido) return porTimeout;
      throw e;
    }).then(function (res) { clearTimeout(t); return res; },
            function (e) { clearTimeout(t); throw e; });
  }

  function ruta(nombre) {
    var WP = window.BITACORA_WP || {};
    return String(WP.endpoint || '').replace(/\/observaciones\/?$/, '/' + nombre);
  }

  /* Precalienta la caché del servidor (#468): GET /resolver ejecuta las consultas
     a SIMBAD/VizieR/OAC/NED y las deja en transients, así que el «Guardar» que
     viene después no sale a la red. Sin respuesta que esperar y sin avisos: si
     falla, el guardado hace esas consultas como siempre. Sin BITACORA_WP (página
     sin sesión) no hace nada. */
  function precalentarObjeto(nombre) {
    var q = String(nombre == null ? '' : nombre).trim();
    if (q.length < 2 || !(window.BITACORA_WP || {}).endpoint) return Promise.resolve(null);
    return api(ruta('resolver') + '?q=' + encodeURIComponent(q), { timeout: 60000 })
      .then(null, function () { return null; });
  }

  function errorDe(res, porDefecto, textos) {
    textos = textos || {};
    if (res.status === 401) return textos.m401 || 'Debes iniciar sesión.';
    if (res.status === 403 && textos.m403) return textos.m403;
    // Sin respuesta a tiempo, o un 5xx que no es del plugin (502/504 de la
    // pasarela en HTML, o el fatal de PHP que WordPress envuelve en JSON): la
    // petición pudo llegar a hacerse. Una escritura lo dice con mIncierto.
    var incierto = res.timeout || (res.status >= 500 &&
      (res.sinJson || (res.data && res.data.code === 'internal_server_error')));
    if (incierto && textos.mIncierto) return textos.mIncierto + (res.status ? ' (error ' + res.status + ')' : '');
    if (res.timeout) return 'El servidor no respondió a tiempo.';
    if (res.data && res.data.message) return res.data.message;
    return porDefecto + ' (error ' + res.status + ')';
  }

  function flash(txt, err) {
    var f = document.getElementById('flash'); if (!f) return;
    f.textContent = txt; f.className = 'flash show' + (err ? ' err' : '');
    clearTimeout(flash._t); flash._t = setTimeout(function () { f.className = 'flash'; }, 4000);
  }

  return {
    esc: esc,
    api: api,
    ruta: ruta,
    precalentarObjeto: precalentarObjeto,
    errorDe: errorDe,
    flash: flash,
    aliasMessier: aliasMessier,
    aliasAbell: aliasAbell,
    leerSesame: leerSesame,
    leerSimbad: leerSimbad,
    resolutorNombre: resolutorNombre,
    montarBuscadorCatalogo: montarBuscadorCatalogo,
    BORTLE: BORTLE,
    claseBortlePorSqm: claseBortlePorSqm,
    montarCielo: montarCielo,
    montarTeleManual: montarTeleManual,
    TRANSPARENCIA: TRANSPARENCIA,
    transparenciaPorIr: transparenciaPorIr,
    montarTransparencia: montarTransparencia,
    seriesSalud: seriesSalud,
    avisoViaje: avisoViaje,
    mensajeViaje: mensajeViaje,
    lugarDeObservacion: lugarDeObservacion,
    sumarMinutos: sumarMinutos,
    siguienteObjeto: siguienteObjeto,
    MOTIVOS_NO_VISTO: MOTIVOS_NO_VISTO,
    resultadoInicial: resultadoInicial,
    resultadoDeObservacion: resultadoDeObservacion,
    serializarResultado: serializarResultado,
    textosResultado: textosResultado,
    avisoGuardado: avisoGuardado,
    urlMapa: urlMapa,
    parseRA: parseRA,
    parseDec: parseDec,
    formatRA: formatRA,
    formatDec: formatDec,
    htmlDeTextoPegado: htmlDeTextoPegado
  };

  /* Texto pegado (típicamente de un PDF) → HTML de párrafos. El PDF corta cada
     renglón: el salto se quita salvo que la línea cierre frase (. ! ? … con
     comilla/paréntesis opcional) o venga una línea en blanco. "obser-\nvación"
     se recompone. Sin saltos devuelve null: que pegue el navegador. */
  function htmlDeTextoPegado(texto) {
    var t = String(texto || '').replace(/\r\n?/g, '\n');
    if (t.indexOf('\n') < 0) return null;
    var parrafos = [], actual = '';
    function cerrar() { if (actual) parrafos.push(actual); actual = ''; }
    t.split('\n').forEach(function (l) {
      l = l.replace(/[ \t ]+/g, ' ').trim();
      if (!l) { cerrar(); return; }
      if (!actual) actual = l;
      else if (/\p{L}-$/u.test(actual) && /^\p{Ll}/u.test(l)) actual = actual.slice(0, -1) + l;
      else actual += ' ' + l;
      if (/[.!?…]["'»”’)\]]*$/.test(l)) cerrar();
    });
    cerrar();
    return parrafos.map(function (p) {
      return '<p>' + p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</p>';
    }).join('');
  }
})();
