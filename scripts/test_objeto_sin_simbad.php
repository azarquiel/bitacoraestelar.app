<?php
declare(strict_types=1);
/* Test de guardar un objeto con SIMBAD caído.

   En diciembre de 2026 SIMBAD dejó de contestar y las galaxias del viaje 82
   (NGC 2775, NGC 3184…) se guardaron como 'galaxia' a secas: «Sin categoría» en
   el mapa. La clase y la posición salen ahora del OpenNGC, sin red, y las de lo
   que no es NGC/IC, de NED.

   Sin WordPress: postizos de wp_remote_*, transients y $wpdb en memoria.

   Sin framework:  php scripts/test_objeto_sin_simbad.php  */

define('ABSPATH', sys_get_temp_dir() . '/bitacora_test_stub/wp-includes/../');
if (!is_dir(ABSPATH . 'wp-includes')) { mkdir(ABSPATH . 'wp-includes', 0777, true); }
define('WPINC', 'wp-includes');
file_put_contents(ABSPATH . WPINC . '/feed.php', '<?php // stub de test');
define('MINUTE_IN_SECONDS', 60);
define('HOUR_IN_SECONDS', 3600);
define('DAY_IN_SECONDS', 86400);
function add_action(...$a) {}
function register_activation_hook(...$a) {}
function get_file_data($archivo, $cabeceras) { return ['v' => 'test']; }
function current_time($tipo, $gmt = 0) { return '2026-12-28 23:00:00'; }

require __DIR__ . '/../resources/plugins/bitacora-registro/bitacora-registro.php';

class WP_Error { public function __construct(public $codigo = '', $mensaje = '', $datos = []) {} }
function is_wp_error($x) { return $x instanceof WP_Error; }
class WP_REST_Request { public function __construct(private $q) {} public function get_param($k) { return $this->q; } }
class WP_REST_Response { public function __construct(public $datos = null, public $codigo = 200, $cabeceras = []) {} }
function sanitize_text_field($s) { return $s; }
function is_user_logged_in() { global $sesion; return $sesion; }
$sesion = true;

$cache = [];
$ned = [];          // nombre => cuerpo JSON; lo que no esté da error de red
$peticiones_ned = 0;
$simbad = null;     // CSV que contesta SIMBAD, o null = caído
function wp_remote_post($url, $args = []) {
    global $simbad, $wpdb, $antes_de_red;
    $antes_de_red ??= array_keys($wpdb->escrito ?? []);
    return (null !== $simbad && false !== strpos($url, 'simbad')) ? ['code' => 200, 'body' => $simbad] : ['code' => 503, 'body' => ''];
}
function wp_remote_get($url, $args = []) {
    global $ned, $peticiones_ned;
    if (false === strpos($url, 'ned.ipac')) { return new WP_Error(); }
    $peticiones_ned++;
    $nombre = rawurldecode(substr($url, strpos($url, 'name=') + 5));
    return isset($ned[$nombre]) ? ['code' => 200, 'body' => $ned[$nombre]] : new WP_Error();
}
function wp_remote_retrieve_response_code($r) { return is_array($r) ? $r['code'] : ''; }
function wp_remote_retrieve_body($r) { return is_array($r) ? $r['body'] : ''; }
function add_query_arg($k, $v, $url) { return $url . '?' . $k . '=' . $v; }
function get_transient($k) { global $cache; return $cache[$k] ?? false; }
function set_transient($k, $v, $ttl) { global $cache; $cache[$k] = $v; return true; }

class WpdbFalso {
    public $prefix = 'wp_';
    public $filas = [];
    public $escrito = [];
    public function get_results($sql) {
        preg_match('/tipo IN \(([^)]*)\)/', $sql, $m);
        $tipos = array_map(fn($t) => trim($t, " '"), explode(',', $m[1]));
        return array_values(array_filter($this->filas, fn($f) => in_array($f->tipo, $tipos, true)));
    }
    public function prepare($sql, ...$a) { return $sql; }
    public function get_var($sql) { return '1'; }
    public function query($sql) { return 1; }
    public function update($tabla, $datos, $donde) { $this->escrito[$donde['id']] = $datos; return 1; }
}

$fallos = 0;
function eq($a, $b, string $et): void {
    global $fallos;
    if ($a === $b) { echo "  ok  $et\n"; }
    else { $fallos++; echo "  FALLA  $et\n    esperado " . var_export($b, true) . "\n    obtenido " . var_export($a, true) . "\n"; }
}

echo "sin SIMBAD ni NED, las galaxias del viaje 82 tienen clase:\n";
$viaje82 = ['NGC 2775' => 'S', 'NGC 2811' => 'SB', 'NGC 2974' => 'E', 'NGC 3184' => 'S', 'NGC 3198' => 'S', 'NGC 3226' => 'E',
    'NGC 3227' => 'S', 'NGC 3310' => 'S', 'NGC 3631' => 'S', 'NGC 3718' => 'S', 'NGC 3729' => 'S'];
foreach ($viaje82 as $nombre => $clase) {
    $r = bitacora_completar_objeto($nombre, 50000000.0, 150.0, 30.0);
    eq(is_array($r) ? $r['tipo'] : $r->codigo, $clase, $nombre);
}
eq(bitacora_completar_objeto('M 48', 2500.0, 123.4, -5.75)['tipo'], 'abierto', 'M 48, un Messier, por su NGC');

echo "SIMBAD manda cuando contesta:\n";
eq(bitacora_clasificar_identificador('NGC 2775', 'G', 'E5')['tipo'], 'E', 'su morfología gana a la del OpenNGC');
eq(bitacora_clasificar_identificador('NGC 147', 'G', 'dGspD')['tipo'], 'E', 'pero si no se entiende, vale la del OpenNGC');
foreach (['M 42', 'M 16', 'M 8'] as $m) {
    eq(bitacora_clasificar_identificador($m, 'HII', ''), bitacora_clasificar_objeto('HII', '', '', ''), "$m no cambia de categoría");
}
eq(bitacora_clasificar_identificador('NGC 601', 'G', '')['tipo'], 'galaxia', 'sin clase en ningún catálogo, no se inventa');

echo "NED da la posición de lo que no está en el OpenNGC:\n";
$ned = [
    'UGC 5720'   => '{"Preferred":{"Position":{"RA":158.13357,"Dec":54.400612},"ObjType":{"Value":"G"},"Redshift":{"Value":0.0215}}}',
    'Abell 2151' => '{"Preferred":{"Position":{"RA":241.3120558,"Dec":17.74291778},"ObjType":{"Value":"GClstr"},"Redshift":{"Value":0.036482}}}',
    'Stock 2'    => '{"ResultCode":0,"StatusCode":100}',
];
$cache = []; $peticiones_ned = 0;
$r = bitacora_completar_objeto('UGC 5720');
eq(is_array($r) ? [$r['tipo'], $r['dist_al']] : $r->codigo, ['galaxia', 300325232.0], 'UGC 5720 se sitúa sin escribir coordenadas');
eq($peticiones_ned, 1, 'posición y distancia salen de una sola petición');
eq(bitacora_completar_objeto('Abell 2151')['tipo'], 'desconocido', 'un cúmulo de galaxias no se guarda como galaxia');
$r = bitacora_completar_objeto('Stock 2', 1000.0);
eq($r instanceof WP_Error ? $r->codigo : $r, 'sin_coordenadas', 'lo que NED no conoce sigue pidiendo coordenadas');

echo "un cúmulo o una nebulosa NGC se sitúa sin red:\n";
$cache = []; $ned_vivo = $ned; $ned = [];
$r = bitacora_completar_objeto('NGC 7000', 2600.0);
eq(is_array($r) ? $r['tipo'] : $r->codigo, 'emision', 'NGC 7000 con SIMBAD y NED caídos');
$ned = ['NGC 3190' => '{"Preferred":{"Position":{"RA":154.52,"Dec":21.83},"ObjType":{"Value":"G"}}}'];
$cache = [];
eq(bitacora_completar_objeto('NGC 3190', 80000000.0)['tipo'], 'galaxia', 'NGC 3190, «Dup» en el OpenNGC, es galaxia por NED');

echo "una galaxia no se sitúa por paralaje:\n";
// NGC 2970 se guardó a 14.089 al por una paralaje de ruido: caía dentro de la Vía
// Láctea y su azul de espiral es allí el de «Resto de supernova». El filtro de S/N
// no basta: IC 4441 tiene encima una fuente de Gaia DR3 con S/N 52.
$cabecera_simbad = "ra,dec,morph_type,otype_txt,sp_type,dist,unit,plx_value,plx_err,id\n";
$cache = []; $simbad = $cabecera_simbad . "217.91092,-43.41844,,G,,,,1.0783,0.0206,\n";
eq(bitacora_completar_objeto('IC 4441', 200000000.0)['dist_al'], 200000000.0, 'IC 4441 salta la paralaje y sigue la escalera');
$cache = []; $simbad = $cabecera_simbad . "85.526,9.086,,PN,,,,0.4378,0.0529,\n";
eq(bitacora_completar_objeto('NGC 2022')['dist_al'], 7450.0, 'NGC 2022, planetaria nuestra, sí se sitúa por la suya');
$simbad = null;

echo "GET /coordenadas:\n";
$ned = $ned_vivo; $cache = []; $peticiones_ned = 0;
$pide = fn($q) => bitacora_coordenadas_sin_simbad(new WP_REST_Request($q));
eq($pide('M 42')->datos, ['ra' => 83.81867, 'dec' => -5.38967, 'otype' => ''], 'M 42, del OpenNGC, con su signo');
eq($peticiones_ned, 0, 'sin salir a la red');
eq($pide('UGC 5720')->datos, ['ra' => 158.13357, 'dec' => 54.400612, 'otype' => ''], 'UGC 5720, de NED');
eq($pide('Stock 2')->datos['ra'], null, 'desconocido: ra null');
$sesion = false; $wpdb = new WpdbFalso();
for ($i = 0; $i < BITACORA_RESOLVER_MAX; $i++) { $pide('Stock 2'); }
eq($pide('Stock 2')->codigo, 429, 'sin sesión, las consultas a NED tienen cupo');
eq($pide('NGC 2775')->codigo, 200, 'pero lo que no sale a la red no lo gasta');
$sesion = true;

echo "migración de lo ya guardado:\n";
$fila = fn($id, $et, $tipo, $morph = '') => (object) ['id' => $id, 'slug' => strtolower(str_replace(' ', '', $et)), 'etiqueta' => $et, 'tipo' => $tipo, 'morph' => $morph];
$wpdb = new WpdbFalso();
$wpdb->filas = [$fila(1, 'NGC 2775', 'galaxia'), $fila(2, 'M48', 'desconocido'), $fila(3, 'PGC 24284', 'galaxia'),
    $fila(4, 'Abell 2151', 'desconocido'), $fila(5, 'NGC 3198', 'SB', 'SBc')];
eq(bitacora_objetos_migrar_reserva_ongc(), 2, 'solo cambia lo que mejora');
eq(array_map(fn($d) => $d['tipo'], $wpdb->escrito), [1 => 'S', 2 => 'abierto'], 'NGC 2775 y M48; el resto, intacto');
eq(array_keys($wpdb->escrito[1]), ['tipo', 'color', 'actualizado_en'], 'no toca posición ni distancia');

echo "el botón de reclasificar completa las galaxias cuando SIMBAD vuelve:\n";
$cache = [];
$simbad = "ra,dec,morph_type,otype_txt,sp_type,dist,unit,plx_value,plx_err,id\n129.6,19.59,SBc,G,,,,,,\n";
$wpdb->filas = [$fila(3, 'PGC 24284', 'galaxia')];
$wpdb->escrito = [];
bitacora_objetos_reclasificar();
eq($wpdb->escrito[3]['tipo'] ?? null, 'SB', 'PGC 24284');

echo "y con SIMBAD caído hace primero lo que no usa red (puede agotar el tiempo de PHP):\n";
$cache = []; $simbad = null; $antes_de_red = null;
$wpdb->filas = [$fila(1, 'HD 1', 'estrella'), $fila(2, 'NGC 2775', 'galaxia')];
$wpdb->escrito = [];
bitacora_objetos_reclasificar();
eq($antes_de_red, [2], 'NGC 2775, antes de preguntar por HD 1');
eq(array_keys($wpdb->escrito), [2], 'y la estrella no empeora');

echo $fallos ? "\n$fallos fallo(s)\n" : "\nTodo ok\n";
exit($fallos ? 1 : 0);
