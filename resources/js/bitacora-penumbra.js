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
       La misma línea con «Imagen simulada» delante si la entrada de una ficha
       del mapa (OBSERVACIONES[..].entries[i]) tiene alguna imagen simulada,
       principal o anexo; '' si no.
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
    '</style>';

  function gris(v) { return 'style="background:rgb(' + v + ',' + v + ',' + v + ')"'; }

  function linea(antes) {
    return ESTILO + '<details class="mw-penumbra">' +
      '<summary>' + antes + 'Mejor en penumbra · comprueba tu pantalla</summary>' +
      '<p>Mira estas imágenes en penumbra y sin luces que se reflejen en la pantalla. Con la sala iluminada se pierde lo más tenue.</p>' +
      '<div class="mw-penumbra-prueba" role="img" aria-label="Tres cuadrados grises, de más tenue a más claro, sobre un fondo casi negro" ' + gris(FONDO) + '>' +
        CUADRADOS.map(function (v) { return '<span ' + gris(v) + '></span>'; }).join('') +
      '</div>' +
      '<p>Deberías distinguir los tres cuadrados. Si falta alguno, baja la luz de la sala o sube el brillo de la pantalla.</p>' +
      '</details>';
  }

  function html() { return linea(''); }

  // Una imagen que llega como cadena, sin `origen`, es siempre subida.
  function deEntrada(entry) {
    return [].concat(entry.img || [], entry.anexos || []).some(function (im) { return im.origen === 'simulada'; })
      ? linea('Imagen simulada · ') : '';
  }

  var API = { html: html, deEntrada: deEntrada };
  if (typeof module !== 'undefined' && module.exports) { module.exports = API; }
  if (typeof window !== 'undefined') { window.BitacoraPenumbra = API; }
})();
