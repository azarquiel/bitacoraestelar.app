<?php
/**
 * Sirve la parte pública de los datos del mapa (OBSERVADORES, OBJECTS,
 * OBSERVACIONES, VIAJES) desde el fichero que deja el plugin, SIN arrancar
 * WordPress: eso solo ya cuesta ~1 s, y el mapa no pinta nada hasta tenerlos (#825).
 *
 * Se sube a /wp-content/uploads/bitacora/, donde el plugin escribe
 * datos-publico.js (bitacora_datos_publico_regenerar). El .js no se enlaza
 * directamente: esa carpeta se sirve con max-age de una semana y un cambio
 * tardaría eso en verse. Aquí va con no-cache y ETag: el navegador pregunta
 * siempre y, si nada cambió, recibe un 304 sin cuerpo.
 */
$fichero = __DIR__ . '/datos-publico.js';
header( 'Cache-Control: no-cache' );
if ( ! is_readable( $fichero ) ) {
    // Sin fichero (plugin recién subido, o falló al escribirlo): el endpoint de
    // WordPress lee la base, lo emite y lo vuelve a dejar escrito.
    header( 'Location: /wp-json/bitacora/v1/datos.js', true, 302 );
    exit;
}
$etag = '"' . filemtime( $fichero ) . '-' . filesize( $fichero ) . '"';
header( 'ETag: ' . $etag );
// strpos y no ===: el servidor puede devolver el ETag marcado como débil (W/) o con sufijo de compresión.
if ( isset( $_SERVER['HTTP_IF_NONE_MATCH'] ) && false !== strpos( $_SERVER['HTTP_IF_NONE_MATCH'], trim( $etag, '"' ) ) ) {
    http_response_code( 304 );
    exit;
}
header( 'Content-Type: application/javascript; charset=utf-8' );
header( 'X-Content-Type-Options: nosniff' );
readfile( $fichero );
