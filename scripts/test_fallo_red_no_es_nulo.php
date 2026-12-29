<?php
declare(strict_types=1);
/* Test de la caché de las consultas a catálogos (issue #460).

   Un fallo de red (WP_Error, 429 o 5xx) no es «el objeto no existe»: no puede
   dejar 'nulo' 24 h en caché, solo un marcador corto 'fallo' de minutos. Un
   200 que dice «no está» sí sigue guardando 'nulo' 24 h. Y un marcador 'fallo'
   leído de la caché da null, nunca 0 (floatval('fallo') sería distancia 0).

   Sin WordPress real: postizos de wp_remote_* y de los transients sobre un
   array en memoria, con el patrón de test_observador_episodios.php.

   Sin framework:  php scripts/test_fallo_red_no_es_nulo.php  */

define('ABSPATH', sys_get_temp_dir() . '/bitacora_test_stub/wp-includes/../');
if (!is_dir(ABSPATH . 'wp-includes')) { mkdir(ABSPATH . 'wp-includes', 0777, true); }
define('WPINC', 'wp-includes');
file_put_contents(ABSPATH . WPINC . '/feed.php', '<?php // stub de test');
define('MINUTE_IN_SECONDS', 60);
define('HOUR_IN_SECONDS', 3600);
define('DAY_IN_SECONDS', 86400);

function add_action(...$a) {}
function register_activation_hook(...$a) {}
// La versión sale de la cabecera del plugin, como en WordPress.
function get_file_data( $archivo, $cabeceras ) {
    preg_match( '/^[ \t\/*#@]*Version:(.*)$/mi', (string) file_get_contents( $archivo ), $m );
    return array( 'v' => trim( $m[1] ?? '' ) );
}

require __DIR__ . '/../resources/plugins/bitacora-registro/bitacora-registro.php';

class WP_Error {}
function is_wp_error($x) { return $x instanceof WP_Error; }

// ── Red y caché de mentira ──────────────────────────────────────────────────
$respuestas = [];   // cola: lo que devuelve cada wp_remote_* en orden
$peticiones = 0;
$pedidas = [];      // [host, timeout, consulta o URL] de cada petición, en orden
$cache = [];        // clave => [valor, ttl]
function wp_remote_post($url, $args = []) { global $respuestas, $peticiones, $pedidas; $peticiones++; $pedidas[] = [parse_url($url, PHP_URL_HOST), $args['timeout'] ?? null, $args['body']['query'] ?? '']; return array_shift($respuestas); }
function wp_remote_get($url, $args = [])  { global $respuestas, $peticiones, $pedidas; $peticiones++; $pedidas[] = [parse_url($url, PHP_URL_HOST), $args['timeout'] ?? null, $url]; return array_shift($respuestas); }
function wp_remote_retrieve_response_code($r) { return is_array($r) ? $r['code'] : ''; }
function wp_remote_retrieve_body($r) { return is_array($r) ? $r['body'] : ''; }
function add_query_arg($k, $v, $url) { return $url . '?' . $k . '=' . $v; }
function get_transient($k) { global $cache; return isset($cache[$k]) ? $cache[$k][0] : false; }
function set_transient($k, $v, $ttl) { global $cache; $cache[$k] = [$v, $ttl]; return true; }

function http($code, $body = '') { return ['code' => $code, 'body' => $body]; }
function preparar(array $cola): void { global $respuestas, $cache, $peticiones, $pedidas; $respuestas = $cola; $cache = []; $peticiones = 0; $pedidas = []; }
/** El [valor, ttl] que se cacheó el último (gaia_bprp deja dos: DR4 y DR3). */
function cacheado(): ?array { global $cache; return $cache ? end($cache) : null; }

$fallos = 0;
function eq($a, $b, string $et): void {
    global $fallos;
    if ($a === $b) { echo "  ok  $et\n"; }
    else { $fallos++; echo "  FALLA  $et\n    esperado " . var_export($b, true) . "\n    obtenido " . var_export($a, true) . "\n"; }
}
function es_fallo_corto(?array $c): bool { return $c !== null && $c[0] === 'fallo' && $c[1] <= HOUR_IN_SECONDS; }
function es_nulo_un_dia(?array $c): bool { return $c !== null && $c[0] === 'nulo' && $c[1] === DAY_IN_SECONDS; }

/** Respuestas de NED con la forma de las reales: el objeto y sus distancias medidas. */
function ned($tipo, $z): array { return http(200, json_encode(['Preferred' => ['Position' => ['RA' => 181.596, 'Dec' => 52.711], 'ObjType' => ['Value' => $tipo], 'Redshift' => ['Value' => $z]]])); }
function votable(array $mpc): string {
    $filas = implode('', array_map(fn($d) => "<TR><TD>1</TD><TD/><TD>$d</TD></TR>", $mpc));
    return '<?xml version="1.0"?><VOTABLE xmlns="http://www.ivoa.net/xml/VOTable/v1.3"><RESOURCE><TABLE><FIELD ID="row"/><FIELD ID="dist_mod_err"/><FIELD ID="distance" unit="Mpc"/><DATA><TABLEDATA>' . $filas . '</TABLEDATA></DATA></TABLE></RESOURCE></VOTABLE>';
}

// Cada consulta con caché propia: [nombre, llamada, cuerpo 200 que dice «no está»].
$consultas = [
    ['bitacora_simbad',         fn() => bitacora_simbad('M 999'),            "ra,dec\n"],
    ['bitacora_vizier_dist_al', fn() => bitacora_vizier_dist_al('NGC 2024'), "Dist\n"],
    ['bitacora_oac_dist_al',    fn() => bitacora_oac_dist_al('M 999'),       '{}'],
    ['bitacora_ned_dist_al',    fn() => bitacora_ned_dist_al('M 999'),       '{}'],
    ['bitacora_ned_medidas_al', fn() => bitacora_ned_medidas_al('M 999'),    votable([])],
    ['bitacora_gaia_bprp',      fn() => bitacora_gaia_bprp('123'),           "bprp\n"],
];

// El CDS no contesta y CfA sí: SIMBAD resuelve con el segundo (Barnard 361, 2026-10-31).
echo "bitacora_simbad · respaldo CfA:\n";
preparar([new WP_Error(), http(200, "ra,dec,morph_type,otype_txt,sp_type,dist,unit,plx_value,plx_err,id\n318.05,47.39,,DNe,,,,,,\n")]);
$r = bitacora_simbad('Barnard 361');
eq(is_array($r) && abs($r['ra'] - 318.05) < 1e-6, true, 'CDS caído: coordenadas del espejo');
eq($GLOBALS['peticiones'], 2, 'y fueron dos peticiones');

foreach ($consultas as [$nombre, $llamar, $no_esta]) {
    echo "$nombre:\n";
    // simbad tiene dos proveedores; gaia_bprp, dos de DR4 y tres de DR3 (#682).
    $n = ['bitacora_gaia_bprp' => 4, 'bitacora_simbad' => 2][$nombre] ?? 1;

    preparar(array_fill(0, $n, new WP_Error()));
    eq($llamar(), null, 'WP_Error: devuelve null');
    eq(es_fallo_corto(cacheado()), true, "WP_Error: marcador 'fallo' de minutos, no 'nulo'");

    preparar(array_fill(0, $n, http(503)));
    $llamar();
    eq(es_fallo_corto(cacheado()), true, "503: marcador 'fallo' de minutos");

    preparar(array_fill(0, $n, http(429)));
    $llamar();
    eq(es_fallo_corto(cacheado()), true, "429: marcador 'fallo' de minutos");

    preparar(array_fill(0, $n, http(200, $no_esta)));
    eq($llamar(), null, '200 «no está»: devuelve null');
    eq(es_nulo_un_dia(cacheado()), true, "200 «no está»: 'nulo' 24 h, como siempre");

    preparar(array_fill(0, $n, new WP_Error()));
    $llamar();
    $c = cacheado();
    eq($c !== null && $c[0] === 'fallo' && $c[1] === BITACORA_TTL_FALLO_RED, true, "TTL del 'fallo': BITACORA_TTL_FALLO_RED");

    preparar(array_fill(0, $n, http(408)));
    $llamar();
    eq(es_fallo_corto(cacheado()), true, "408: marcador 'fallo' de minutos");

    // El marcador leído de la caché da null sin pedir nada (y nunca 0.0).
    preparar(array_fill(0, $n, http(200, $no_esta))); // deja todas las claves de la consulta
    $llamar();
    $claves = array_keys($cache);
    preparar([]);
    foreach ($claves as $clave) { $cache[$clave] = ['fallo', 5 * MINUTE_IN_SECONDS]; }
    eq($llamar(), null, "'fallo' en caché: null, no 0");
    eq($peticiones, 0, "'fallo' en caché: no repite la petición mientras dura");
}

$sin_pareja = http(200, "bprp\n"); // DR4 contesta: ese id de DR3 no tiene pareja probable

echo "bitacora_gaia_bprp · un proveedor que contesta «no está» manda:\n";
preparar([new WP_Error(), $sin_pareja, new WP_Error(), new WP_Error(), http(200, "bprp\n")]);
bitacora_gaia_bprp('123');
eq(es_nulo_un_dia(cacheado()), true, "sin pareja en DR4, dos de DR3 caídos y el tercero «no está»: 'nulo' 24 h");

// #692: CDS caído (2026-12) se colgaba 20 s por ficha. Ninguno espera más de 8 s.
echo "bitacora_gaia_bprp · orden y plazo corto (#682, #692):\n";
preparar(array_fill(0, 5, new WP_Error()));
eq(bitacora_gaia_bprp('123'), null, 'DR4 caído en ARI y ESA: sin color, sin excepción');
eq(array_column($pedidas, 0), ['gaia.ari.uni-heidelberg.de', 'gea.esac.esa.int'], 'DR4: ARI y luego ESA; sin ellos no se pregunta a DR3');
eq(es_fallo_corto(cacheado()), true, "DR4 caído: marcador 'fallo' de minutos");
preparar([$sin_pareja, new WP_Error(), new WP_Error(), new WP_Error()]);
bitacora_gaia_bprp('123');
eq(array_column($pedidas, 0), ['gaia.ari.uni-heidelberg.de', 'dc.zah.uni-heidelberg.de', 'gea.esac.esa.int', 'tapvizier.cds.unistra.fr'], 'sin pareja en DR4: DR3 como hoy, GAVO, ESA, CDS');
eq(max(array_column($pedidas, 1)) <= 8, true, 'timeout de cada proveedor ≤ 8 s');
preparar([$sin_pareja, new WP_Error(), http(200, "bprp\n1.0190029\n")]);
eq(bitacora_gaia_bprp('4295806720'), 1.0190029, 'GAVO caído: el BP-RP de DR3 llega de ESA');
eq($peticiones, 3, 'sin llegar a preguntar a CDS');

// #682: 61 Cyg A, respuesta real de ARI y ESA el 2026-12-05 (DR3 daba 1,4626).
echo "bitacora_gaia_bprp · BP-RP de DR4 por dr3_neighbourhood (#682):\n";
$cyg = '1872046609345556480';
preparar([http(200, "bprp\n1.4457593\n")]);
$v = bitacora_gaia_bprp($cyg);
eq(abs($v - 1.4458) <= 1e-4, true, '61 Cyg A: 1,4458 ± 0,0001 de DR4');
eq($peticiones, 1, 'una sola petición');
$q = $pedidas[0][2];
eq(str_contains($q, 'gaiadr4.dr3_neighbourhood') && str_contains($q, 'gaiadr4.gaia_source'), true, 'cruce por gaiadr4.dr3_neighbourhood');
eq(str_contains($q, "dr3_source_id = $cyg") && str_contains($q, "probable_match = 'true'"), true, 'id de DR3 y probable_match cierto');
preparar([new WP_Error(), http(200, "bprp\n1.4457593\n")]);
eq(bitacora_gaia_bprp($cyg), 1.4457593, 'ARI caído: el de DR4 llega de ESA');

preparar([http(200, "bprp\n1.1\n1.3\n"), http(200, "bprp\n1.4626\n")]);
eq(bitacora_gaia_bprp($cyg), 1.4626, 'varias parejas probables: cae al de DR3, sin elegir una');
preparar([http(200, "bprp\n\n"), http(200, "bprp\n1.4626\n")]);
eq(bitacora_gaia_bprp($cyg), 1.4626, 'pareja con BP-RP vacío (fila en blanco) en DR4: cae al de DR3');
preparar([http(400), http(400), http(200, "bprp\n1.4626\n")]);
eq(bitacora_gaia_bprp($cyg), 1.4626, 'DR4 contesta 400 en los dos: cae al de DR3');
eq(isset($cache['bitacora_bprp_dr4_' . $cyg]), false, 'y no cachea DR4, por si el 400 era pasajero');

preparar([$sin_pareja, http(200, "bprp\n1.4626\n")]);
bitacora_gaia_bprp($cyg);
eq($cache['bitacora_bprp_dr4_' . $cyg][0] ?? null, 'dr3', "sin pareja: la clave de DR4 guarda 'dr3'");
eq($cache['bitacora_bprp_dr3_' . $cyg][0] ?? null, '1.4626', 'y el color va a la clave de DR3');
$peticiones = 0;
eq(bitacora_gaia_bprp($cyg), 1.4626, 'segunda ficha: el de DR3 de la caché');
eq($peticiones, 0, 'sin pedir nada');

preparar([http(200, "bprp\n1.4457593\n")]);
$cache['bitacora_bprp_' . $cyg] = ['1.4626', 30 * DAY_IN_SECONDS]; // caché de antes de #682
eq(bitacora_gaia_bprp($cyg), 1.4457593, 'la caché de DR3 no tapa el dato de DR4');
eq(isset($cache['bitacora_bprp_dr4_' . $cyg]), true, 'la clave de caché lleva la release');

echo "bitacora_simbad · el id de Gaia DR3 viaja en la misma consulta (#468):\n";
$cab = "ra,dec,morph,otype,sp,dist,unit,plx,plx_err,id\n";
preparar([http(200, $cab . "10.5,41.2,,Star,K3III,,,,,Gaia DR3 1234567890\n")]);
$sim = bitacora_simbad('Gamma And');
eq($peticiones, 1, 'una sola petición a SIMBAD para el objeto y su id de Gaia');
eq($sim['gaia_dr3_id'], '1234567890', 'gaia_dr3_id sale de la columna g.id');
eq(cacheado()[1], 30 * DAY_IN_SECONDS, 'resultado completo: 30 días');

preparar([http(200, $cab . "10.5,41.2,,Star,K3III,,,,,\n")]);
eq(bitacora_simbad('Gamma And')['gaia_dr3_id'], null, 'sin vínculo a Gaia: null');

preparar([http(200, $cab . "10.5,41.2,,Star,K3III,10,pc,,,\n10.5,41.2,,Star,K3III,12,pc,,,Gaia DR3 77\n")]);
eq(bitacora_simbad('Gamma And')['gaia_dr3_id'], '77', 'varias filas de distancia: se toma el id de la que lo trae');

echo "bitacora_completar_objeto · catálogos caídos (#468, AC2):\n";
preparar(array_fill(0, 8, new WP_Error()));
$r = bitacora_completar_objeto('NGC 7000', null, 314.7, 44.3);
eq($r instanceof WP_Error, true, 'no revienta: devuelve un error de «sin distancia» para el aviso manual');
$r = bitacora_completar_objeto('NGC 7000', 2600, 314.7, 44.3);
eq(is_array($r) && $r['dist_al'] === 2600.0, true, 'con la distancia a mano, el objeto se coloca igual');

// Diciembre de 2026: SIMBAD caído y NGC 4102 (z = 0,0026) sin distancia. Es
// demasiado cercana para la ley de Hubble, pero NED publica 24 medidas.
echo "bitacora_ned_dist_al · de cerca, las medidas; de lejos, el corrimiento al rojo:\n";
$ngc4102 = [15.6, 16, 16.3, 16.4, 17, 17.4, 17.9, 17.9, 18, 18.1, 18.2, 18.5, 19, 19.1, 20.2, 20.6, 20.8, 21.4, 21.4, 26.6, 28.8, 29.1, 16.9, 17.3]; // las reales, 2026-12-29
preparar([http(404), new WP_Error(), ned('G', 0.0026198), new WP_Error(), http(200, '{}'), http(200, votable($ngc4102))]);
$r = bitacora_completar_objeto('NGC 4102');
eq(is_array($r) ? $r['dist_al'] : $r, 59198040.0, 'NGC 4102 con SIMBAD caído: 18,15 Mpc, la mediana de NED');
eq(end($pedidas)[2], 'https://ned.ipac.caltech.edu/NED::API/DistancesOfObject?TARGET=NGC%204102', 'preguntado al recurso que existe');
preparar([ned('GPair', 0.002), http(200, votable([7.935]))]);
eq(bitacora_ned_dist_al('M 51'), 25880796.0, 'M 51 es «GPair» para NED: también vale');
// NED le cuelga a M 92, globular nuestro a 27.000 al, una medida de M 31.
preparar([ned('*Cl', -0.0004), http(200, votable([0.813, 0.0095]))]);
eq(bitacora_ned_dist_al('M 92'), null, 'M 92 no es una galaxia: no se coloca a 1,3 millones de al');
eq($peticiones, 1, 'y ni se piden sus medidas');
// NGC 7319: 7 medidas con mediana 17,3 Mpc, y por su z está a ~96.
preparar([ned('G', 0.022507), http(200, votable([17.3]))]);
eq(bitacora_ned_dist_al('NGC 7319'), bitacora_distancia_por_redshift(0.022507), 'NGC 7319, lejana: manda el corrimiento al rojo');

echo $fallos ? "\n$fallos FALLOS\n" : "\nTodo bien.\n";
exit($fallos ? 1 : 0);
