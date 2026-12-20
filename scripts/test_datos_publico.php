<?php
declare(strict_types=1);
/* Test de la CACHÉ DE LA PARTE PÚBLICA de datos.js (#825).

   La parte pública del mapa se guarda en un fichero y la sirve
   mapa/datos-publico.php sin WordPress. Se cubre:
   1. Qué consultas rehacen el fichero (bitacora_es_escritura_de_bitacora).
   2. El vigilante del filtro 'query': apunta la regeneración una sola vez.
   3. La regeneración: fichero completo, y BORRADO si no se puede escribir.
   4. Privacidad: el fichero no lleva nada por usuario; sesion.js sí, sin caché.
   5. datos-publico.php: sirve el fichero, 304 con ETag, 302 si falta.

   No hay WordPress: las funciones REALES se sacan del plugin con postizos.

   Sin framework:  php scripts/test_datos_publico.php  */

$fallos = 0;
function eq( $a, $b, string $et ): void {
    global $fallos;
    if ( $a === $b ) { echo "  ok   $et\n"; }
    else { $fallos++; echo "  FALLA $et\n         esperado " . var_export( $b, true ) . "\n         obtenido " . var_export( $a, true ) . "\n"; }
}
function ok( $a, string $et ): void { eq( (bool) $a, true, $et ); }

// ── Postizos ─────────────────────────────────────────────────────────────────
$dir = sys_get_temp_dir() . '/bitacora_test_datos_' . getmypid();
$GLOBALS['basedir'] = $dir;
$GLOBALS['acciones'] = array();
$GLOBALS['bloqueo'] = '1';
function wp_upload_dir() { return array( 'basedir' => $GLOBALS['basedir'] ); }
function wp_mkdir_p( $d ) { return is_dir( $d ) || @mkdir( $d, 0777, true ); }
function add_action( $gancho, $fn ) { $GLOBALS['acciones'][] = array( $gancho, $fn ); }
function bitacora_datos_publico_js() {
    $js = "var OBJECTS = [" . $GLOBALS['contenido'] . "];\n";
    if ( ! empty( $GLOBALS['durante'] ) ) { $GLOBALS['durante'](); }   // algo que pasa mientras se lee la base
    return $js;
}
class WpdbFalso {
    public $prefix = 'dgrh_';
    public $consultas = array();
    public function get_var( $sql ) {
        $this->consultas[] = $sql;
        return false !== strpos( $sql, 'GET_LOCK' ) ? $GLOBALS['bloqueo'] : '1';
    }
}
$wpdb = new WpdbFalso();

$plugin = __DIR__ . '/../resources/plugins/bitacora-registro/bitacora-registro.php';
$fuente = (string) file_get_contents( $plugin );
function cuerpo( string $fuente, string $nombre ): string {
    $desde = strpos( $fuente, 'function ' . $nombre . '(' );
    if ( false === $desde ) { echo "FALLA no se encuentra $nombre() en el plugin\n"; exit( 1 ); }
    return substr( $fuente, $desde, strpos( $fuente, "\n}\n", $desde ) - $desde + 3 );
}
foreach ( array( 'bitacora_datos_publico_ruta', 'bitacora_es_escritura_de_bitacora',
    'bitacora_datos_publico_vigilar', 'bitacora_datos_publico_invalidar', 'bitacora_datos_publico_regenerar' ) as $f ) {
    eval( cuerpo( $fuente, $f ) );
}

echo "qué consultas rehacen el fichero:\n";
$si = array(
    "INSERT INTO `dgrh_bitacora_observaciones` (`objeto`) VALUES ('M 31')",
    "UPDATE `dgrh_bitacora_fichas` SET `lugar` = 'x' WHERE `id` = 3",
    "DELETE FROM dgrh_bitacora_entradas WHERE observacion_id = 4",
    "  delete from dgrh_bitacora_imagenes WHERE entrada_id IN (1,2)",
    "UPDATE dgrh_bitacora_viajes SET nombre = 'x' WHERE id = 1",
    "UPDATE dgrh_bitacora_objetos SET bp_rp = 1.2 WHERE id = 1",
    "UPDATE dgrh_bitacora_telescopios SET nombre = 'x' WHERE id = 1",
    "INSERT INTO dgrh_bitacora_observadores (clave) VALUES ('a')",
);
foreach ( $si as $sql ) {
    ok( bitacora_es_escritura_de_bitacora( $sql, 'dgrh_' ), 'rehace: ' . substr( trim( $sql ), 0, 45 ) );
}
$no = array(
    "SELECT * FROM dgrh_bitacora_observaciones WHERE borrada_en IS NULL",
    "UPDATE `dgrh_options` SET `option_value` = 'a:2:{}' WHERE `option_name` = '_transient_bitacora_rl_abc'",
    "INSERT INTO `dgrh_postmeta` (`post_id`) VALUES (1)",
    "SELECT GET_LOCK('bitacora_datos_publico', 10)",
    "COMMIT",
);
foreach ( $no as $sql ) {
    ok( ! bitacora_es_escritura_de_bitacora( $sql, 'dgrh_' ), 'no rehace: ' . substr( $sql, 0, 45 ) );
}

echo "\nel vigilante apunta la regeneración una vez, al cierre:\n";
eq( bitacora_datos_publico_vigilar( 'SELECT 1' ), 'SELECT 1', 'devuelve la consulta intacta' );
eq( count( $GLOBALS['acciones'] ), 0, 'una lectura no apunta nada' );
bitacora_datos_publico_vigilar( $si[0] );
bitacora_datos_publico_vigilar( $si[1] );
eq( $GLOBALS['acciones'], array( array( 'shutdown', 'bitacora_datos_publico_invalidar' ) ),
    'dos escrituras en la misma petición: una sola regeneración, en shutdown (tras el COMMIT)' );
ok( false !== strpos( $fuente, "add_filter( 'query', 'bitacora_datos_publico_vigilar' )" ),
    "el vigilante está enganchado al filtro 'query'" );
ok( false !== strpos( cuerpo( $fuente, 'bitacora_comprobar_version' ), "add_action( 'shutdown', 'bitacora_datos_publico_invalidar' )" ),
    'una versión nueva del plugin también rehace el fichero' );

echo "\nregeneración:\n";
$ruta = bitacora_datos_publico_ruta();
$GLOBALS['contenido'] = '1';
eq( bitacora_datos_publico_regenerar(), "var OBJECTS = [1];\n", 'devuelve el JavaScript' );
eq( (string) @file_get_contents( $ruta ), "var OBJECTS = [1];\n", 'lo deja escrito en uploads/bitacora/datos-publico.js' );
$GLOBALS['contenido'] = '1,2';
bitacora_datos_publico_invalidar();
eq( (string) @file_get_contents( $ruta ), "var OBJECTS = [1,2];\n", 'tras una escritura, el fichero lleva el cambio (sin caducidad)' );
eq( glob( dirname( $ruta ) . '/*.tmp' ), array(), 'no deja temporales' );
ok( false !== strpos( end( $wpdb->consultas ), 'RELEASE_LOCK' ), 'suelta el bloqueo' );
ok( in_array( "SELECT GET_LOCK('bitacora_datos_publico', 10)", $wpdb->consultas, true ), 'quien escribe espera el bloqueo 10 s' );
ok( in_array( "SELECT GET_LOCK('bitacora_datos_publico', 0)", $wpdb->consultas, true ), 'quien solo lee (datos.js) no espera' );

echo "\nun fichero viejo no sobrevive a nada (#825, revisión):\n";
// La regeneración muere a medias (fatal, memoria, tiempo): el fichero ya estaba borrado.
$GLOBALS['contenido'] = '1,2,3';
$GLOBALS['durante'] = function () { throw new Exception( 'muere' ); };
try { bitacora_datos_publico_invalidar(); } catch ( Exception $e ) {}
ok( ! file_exists( $ruta ), 'si la regeneración muere a medias, no queda el fichero viejo' );
$GLOBALS['durante'] = null;
bitacora_datos_publico_regenerar();
eq( (string) @file_get_contents( $ruta ), "var OBJECTS = [1,2,3];\n", 'la siguiente visita a datos.js lo repone' );
// Otra escritura llega mientras esta lee la base: lo leído ya es viejo, no se publica.
$GLOBALS['durante'] = function () {
    $GLOBALS['durante'] = null;
    $GLOBALS['bloqueo'] = '0';   // la segunda no consigue el bloqueo: lo tiene la primera
    bitacora_datos_publico_invalidar();
    $GLOBALS['bloqueo'] = '1';
};
bitacora_datos_publico_invalidar();
ok( ! file_exists( $ruta ), 'una escritura durante la lectura: lo leído no se publica' );
eq( glob( dirname( $ruta ) . '/*.tmp' ), array(), 'y no deja temporales' );
// Quien solo lee y no consigue el bloqueo no toca un fichero bueno.
bitacora_datos_publico_regenerar();
$GLOBALS['bloqueo'] = '0';
$GLOBALS['contenido'] = '9';
eq( bitacora_datos_publico_regenerar(), "var OBJECTS = [9];\n", 'lector sin bloqueo: devuelve igualmente los datos al día' );
eq( (string) @file_get_contents( $ruta ), "var OBJECTS = [1,2,3];\n", 'lector sin bloqueo: no borra el fichero que otro acaba de escribir' );
bitacora_datos_publico_invalidar();
ok( ! file_exists( $ruta ), 'escritor sin bloqueo: deja el fichero borrado, no uno viejo' );
$GLOBALS['bloqueo'] = '1';

echo "\nprivacidad (parte pública sin nada por usuario; sesión sin caché):\n";
// El fichero lo escribe la petición de quien guarda (con sesión, quizá un administrador):
// ni la función ni las que llama pueden mirar quién pide.
$publico = '';
foreach ( array( 'bitacora_datos_publico_js', 'bitacora_lugar_visor', 'bitacora_nave_visor',
    'bitacora_boton_de_entrada', 'bitacora_orden_de_la_ruta' ) as $f ) {
    $publico .= cuerpo( $fuente, $f );
}
foreach ( array( 'OBSERVADOR_ACTIVO', 'SESION_INICIADA', 'current_user', 'is_user_logged_in', 'wp_validate_auth_cookie' ) as $p ) {
    ok( false === strpos( $publico, $p ), "la parte pública no toca $p" );
}
ok( false === strpos( cuerpo( $fuente, 'bitacora_datos_publico_regenerar' ), 'bitacora_sesion_js' ),
    'al fichero no se escribe la parte de sesión' );
ok( false !== strpos( cuerpo( $fuente, 'bitacora_emitir_js' ), 'nocache_headers()' ),
    'lo que sale por WordPress (datos.js, sesion.js) va con nocache_headers()' );
ok( false !== strpos( cuerpo( $fuente, 'bitacora_sesion_js_ruta' ), 'bitacora_emitir_js( bitacora_sesion_js() )' ),
    'sesion.js emite solo la parte por usuario' );
$html = (string) file_get_contents( __DIR__ . '/../mapa/mapa.html' );
$p1 = strpos( $html, '<script src="/wp-content/uploads/bitacora/datos-publico.php"></script>' );
$p2 = strpos( $html, '<script src="/wp-json/bitacora/v1/sesion.js"></script>' );
ok( false !== $p1 && false !== $p2 && $p1 < $p2 && $p2 < strpos( $html, 'via-lactea-duplicados.js' ),
    'mapa.html carga la parte pública y la sesión, antes de lo que lee OBJECTS' );

echo "\ndatos-publico.php (sin WordPress):\n";
$shim = $dir . '/bitacora/datos-publico.php';
copy( __DIR__ . '/../mapa/datos-publico.php', $shim );
function shim( string $shim, string $inm = '' ): string {
    // php-cgi no siempre está; con CLI las cabeceras no salen, pero sí el cuerpo.
    $pre = '' !== $inm ? '$_SERVER["HTTP_IF_NONE_MATCH"] = ' . var_export( $inm, true ) . ';' : '';
    return (string) shell_exec( escapeshellarg( PHP_BINARY ) . ' -r ' . escapeshellarg( $pre . 'require ' . var_export( $shim, true ) . ';' ) );
}
$GLOBALS['contenido'] = '7';
bitacora_datos_publico_regenerar();
eq( shim( $shim ), "var OBJECTS = [7];\n", 'sirve el fichero tal cual' );
$etag = '"' . filemtime( $ruta ) . '-' . filesize( $ruta ) . '"';
eq( shim( $shim, $etag ), '', 'con el ETag vigente: sin cuerpo (304)' );
eq( shim( $shim, 'W/' . $etag ), '', 'ETag débil (lo marca el servidor al comprimir): también 304' );
eq( shim( $shim, '"1-1"' ), "var OBJECTS = [7];\n", 'con un ETag viejo: el fichero nuevo' );
unlink( $ruta );
eq( shim( $shim ), '', 'sin fichero: sin cuerpo (302 a datos.js)' );
$src = (string) file_get_contents( $shim );
ok( false !== strpos( $src, "header( 'Cache-Control: no-cache' )" ), 'responde no-cache: el navegador revalida siempre' );
ok( false !== strpos( $src, "header( 'Location: /wp-json/bitacora/v1/datos.js', true, 302 )" ), 'sin fichero redirige a datos.js, que lo rehace' );
ok( false === strpos( $src, 'wp-load' ) && false === strpos( $src, 'wp-config' ), 'no arranca WordPress' );

unlink( $shim );
@rmdir( $dir . '/bitacora' );
@rmdir( $dir );

echo "\n" . ( $fallos ? "FALLAN $fallos" : 'todo ok' ) . "\n";
exit( $fallos ? 1 : 0 );
