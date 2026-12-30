/* ============================================================================
   bitacora-penumbra.js — AVISO «Mejor en penumbra» y prueba visual de la pantalla
   Proyecto: Bitácora Estelar

   La luz de la sala se refleja en la pantalla y tapa lo más tenue de una imagen
   simulada (ADR 0072 del simulador). Una línea plegada lo dice y, al abrirla,
   enseña tres grises para comprobarlo. Orienta, no mide.

   Fuente única para el simulador, la ventana «Generar» del registro y la ficha
   del mapa: el estilo va dentro porque las tres páginas no comparten hoja (el
   mapa no carga bitacora-base.css). Sin DOM ni WordPress; test en
   scripts/test_penumbra.js.

   Interfaz:
     html() -> cadena
       La línea plegada, con su estilo.

     deEntrada(entry) -> cadena
       El mismo aviso si la entrada de una ficha del mapa
       (OBSERVACIONES[..].entries[i]) tiene alguna imagen simulada, principal o
       anexo; '' si no. Ahí va centrado y con icono, como la columna de la
       imagen; los iconos usan la clase `mw-icono` de mapa.html.
   ============================================================================ */
(function () {
  'use strict';

  // Fondo: el gris que pinta el simulador con 2 mm de pupila de salida a SQM 21.
  // Cuadrados: con un reflejo del 1 % se ven los tres; en una oficina (7 %) se
  // pierde el primero.
  var FONDO = 4, CUADRADOS = [7, 12, 20];

  // `list-item` porque el tema de WordPress pone los summary en bloque y se lleva
  // el triángulo; los cuadrados encogen sin deformarse donde el tema deja 134 px.
  var ESTILO = '<style>' +
    '.mw-penumbra{max-width:100%;font-size:12.5px;line-height:1.5;text-align:left;color:var(--tinta-tenue,#9fb6c9)}' +
    '.mw-penumbra summary{display:list-item;padding:4px 0;cursor:pointer}' +
    '.mw-penumbra summary:hover{text-decoration:underline}' +
    '.mw-penumbra summary:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.mw-penumbra p{max-width:52ch;margin:4px 0 8px;font-size:inherit;color:inherit}' +
    '.mw-penumbra-prueba{display:flex;align-items:flex-start;gap:12px;width:max-content;max-width:100%;margin:0 0 8px;padding:12px;forced-color-adjust:none}' +
    '.mw-penumbra-prueba span{width:48px;aspect-ratio:1}' +
    '.mw-penumbra-ficha{font-size:12px;text-align:center}' +
    '.mw-penumbra-ficha summary{display:inline-flex;align-items:center;gap:6px;padding:4px 8px}' +
    '.mw-penumbra-ficha summary::-webkit-details-marker{display:none}' +
    '.mw-penumbra-ficha summary:focus-visible{outline-offset:-2px}' +
    '.mw-penumbra-ficha summary .mw-icono:last-child{width:10px;height:10px}' +
    '.mw-penumbra-ficha[open] summary .mw-icono:last-child{transform:rotate(180deg)}' +
    '.mw-penumbra-ficha p{margin-inline:auto;text-wrap:balance}' +
    '.mw-penumbra-ficha .mw-penumbra-prueba{margin-inline:auto}' +
    '</style>';

  function gris(v) { return 'style="background:rgb(' + v + ',' + v + ',' + v + ')"'; }

  function icono(trazo) {
    return '<svg class="mw-icono" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' + trazo + '</svg>';
  }

  // Medio disco: luz y sombra. La flecha suple al triángulo nativo.
  var ROTULO_FICHA =
    icono('<circle cx="8" cy="8" r="5.6"/><path class="mw-icono-lleno" d="M8 2.4a5.6 5.6 0 0 1 0 11.2Z"/>') +
    '<span>Simulación · comprueba tu pantalla</span>' +
    icono('<path d="M3 6l5 5 5-5"/>');

  function aviso(clase, rotulo) {
    return ESTILO + '<details class="' + clase + '">' +
      '<summary>' + rotulo + '</summary>' +
      '<p>Mira estas imágenes en penumbra y sin luces que se reflejen en la pantalla. Con la sala iluminada se pierde lo más tenue.</p>' +
      '<div class="mw-penumbra-prueba" role="img" aria-label="Tres cuadrados grises, de más tenue a más claro, sobre un fondo casi negro" ' + gris(FONDO) + '>' +
        CUADRADOS.map(function (v) { return '<span ' + gris(v) + '></span>'; }).join('') +
      '</div>' +
      '<p>Deberías distinguir los tres cuadrados. Si falta alguno, baja la luz de la sala o sube el brillo de la pantalla.</p>' +
      '</details>';
  }

  function html() { return aviso('mw-penumbra', 'Mejor en penumbra · comprueba tu pantalla'); }

  // Una imagen que llega como cadena, sin `origen`, es siempre subida.
  function deEntrada(entry) {
    return [].concat(entry.img || [], entry.anexos || []).some(function (im) { return im.origen === 'simulada'; })
      ? aviso('mw-penumbra mw-penumbra-ficha', ROTULO_FICHA) : '';
  }

  var API = { html: html, deEntrada: deEntrada };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; }
  if (typeof window !== 'undefined') { window.BitacoraPenumbra = API; }
})();
