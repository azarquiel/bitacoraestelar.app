<?php
declare(strict_types=1);
/* Test de «Situar en el mapa» con distancia a mano (NGC 1491).

   Si la observación se guardó sin distancia, el botón llama a POST /objetos.
   Con SIMBAD caído (o sin el objeto), las coordenadas solo pueden venir de la
   observación: el formulario las tiene y tiene que mandarlas, y el endpoint
   tiene que pasárselas a bitacora_completar_objeto. Antes no viajaban y salía
   «No hay coordenadas… (no está en SIMBAD y no se dieron RA/Dec)».

   Sin WordPress: el código REAL de bitacora_crear_objeto se saca del plugin.
   Sin framework:  php scripts/test_situar_con_coordenadas.php  */

class WP_Error {
    public $msg;
    public function __construct( $c = '', $m = '' ) { $this->msg = $m; }
    public function add_data( $d ) {}
}
class WP_REST_Request {
    private $j;
    public function __construct( $j ) { $this->j = $j; }
    public function get_json_params() { return $this->j; }
}
class WP_REST_Response {
    public $data, $status;
    public function __construct( $d, $s ) { $this->data = $d; $this->status = $s; }
}
function is_wp_error( $x ) { return $x instanceof WP_Error; }
function sanitize_text_field( $s ) { return trim( (string) $s ); }
function current_user_can( $c ) { return true; }
function bitacora_nombre_tabla_objetos() { return 'objs'; }
function bitacora_slug_objeto( $s ) { return strtolower( preg_replace( '/\s+/', '', (string) $s ) ); }
function bitacora_estrella_existente( $c ) { return null; }
function bitacora_guardar_objeto_fila( $slug, $fila ) { return 'insertado'; }

// SIMBAD caído: sin RA/Dec dados no hay coordenadas, como en el plugin.
$GLOBALS['args'] = null;
function bitacora_completar_objeto( $id, $d = null, $ra = null, $dec = null, $t = '' ) {
    $GLOBALS['args'] = array( $d, $ra, $dec );
    if ( null === $ra || '' === $ra || null === $dec || '' === $dec ) {
        return new WP_Error( 'sin_coordenadas', 'No hay coordenadas' );
    }
    return array( 'dist_al' => $d );
}

class WpdbFalso {
    public function prepare( $sql, ...$a ) { return $sql; }
    public function get_row( $sql ) { return null; }
}
$wpdb = new WpdbFalso();

$fuente = (string) file_get_contents( __DIR__ . '/../resources/plugins/bitacora-registro/bitacora-registro.php' );
$desde  = strpos( $fuente, 'function bitacora_crear_objeto' );
$hasta  = strpos( $fuente, '/* ====', $desde );
if ( false === $desde || false === $hasta ) { echo "FALLA no se encuentra bitacora_crear_objeto\n"; exit( 1 ); }
eval( substr( $fuente, $desde, $hasta - $desde ) );

$fallos = 0;
function eq( $a, $b, string $et ): void {
    global $fallos;
    if ( $a === $b ) { echo "  ok   $et\n"; }
    else { $fallos++; echo "  FALLA $et\n         esperado " . var_export( $b, true ) . "\n         obtenido " . var_export( $a, true ) . "\n"; }
}

echo "POST /objetos con RA/Dec y distancia a mano, SIMBAD caído:\n";
$r = bitacora_crear_objeto( new WP_REST_Request( array( 'id' => 'NGC 1491', 'label' => 'NGC 1491', 'dist_al' => 10000, 'ra' => 60.92, 'dec' => 51.32 ) ) );
eq( is_wp_error( $r ), false, 'se sitúa, no da «No hay coordenadas»' );
eq( $GLOBALS['args'], array( 10000.0, 60.92, 51.32 ), 'las coordenadas llegan a bitacora_completar_objeto' );

echo "sin RA/Dec sigue resolviendo por nombre (llamadas viejas):\n";
bitacora_crear_objeto( new WP_REST_Request( array( 'id' => 'M63', 'dist_al' => '' ) ) );
eq( $GLOBALS['args'], array( null, null, null ), 'sin coordenadas ni distancia: null' );

echo "el botón del formulario manda las coordenadas de la observación:\n";
$js = (string) file_get_contents( __DIR__ . '/../registro/resources/js/bitacora-formulario.js' );
eq( 1 === preg_match( '/body:\{ id:objetoSinSituar,[^}]*ra:[^}]*dec:/', $js ), true, 'el cuerpo de POST /objetos lleva ra y dec' );

echo $fallos ? "\n$fallos FALLO(S)\n" : "\nTodo bien.\n";
exit( $fallos ? 1 : 0 );
