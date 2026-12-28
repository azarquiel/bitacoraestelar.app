<?php
/* Mide de punta a punta la cadena asíncrona de un campo denso (#703, AC4):
   AIP o ESA (DR4) frente a GAVO (DR3 al medir #703; DR4 desde #870), con las funciones del proxy y la red real.
   Uso: caffeinate -i -s php scripts/medir_cadena_703.php aip|esa|gavo [repeticiones]
   (en macOS, caffeinate: un reposo del Mac a mitad de corrida infla los segundos, #726)
   Con aip, la cadena nueva de producción (AIP primero, #726). Con esa o gavo,
   la red simulada rechaza a AIP (http 0) y la cadena empieza detrás, sin
   forzar el proveedor desde fuera (#766). Si no puede seguir, va al relevo (la
   release de la línea lo dice). stderr lleva una línea por descarga de resultado. Con aip, para no tocar
   la cuenta de ESA de producción, lanzar con HOME a un directorio sin
   esa_gaia.ini y sin BITACORA_ESA_INI: el relevo va entonces a GAVO (#726).
   Una línea TSV por corrida: proveedor, campo, rep, segundos, release, filas,
   fondo n, Σn de las celdas del espacial (= fondo n si no recortó), pasos y trazas. */
require __DIR__ . '/../simulador_ocular/gaia_proxy.php';

$prov = $argv[1] ?? '';
$reps = (int) ($argv[2] ?? 3);
if (!isset(GAIA_PROVEEDORES[$prov]['async'])) {
    fwrite(STDERR, "uso: php scripts/medir_cadena_703.php aip|esa|gavo [repeticiones]\n");
    exit(2);
}
// Campos densos de control (ADR 0033): mag 19,5 y desde=15, lo que pide el simulador con el Avance.
$campos = [
    'M13 núcleo' => [250.422, 36.461, 0.06],
    'M7'         => [268.463, -34.793, 0.89],
    'M6'         => [265.069, -32.253, 0.5],
];
// GAVO: sin cuenta de ESA, gaia_cadena_lanzar va directo a GAVO (#766: sin forzar el proveedor desde fuera).
if ($prov === 'gavo') {
    putenv('BITACORA_ESA_INI');
    putenv('HOME=');
    $_SERVER['DOCUMENT_ROOT'] = '';
}
/* La red de producción, más una línea en stderr por cada descarga de resultado:
   http, segundos, bytes y líneas (separa el cuerpo vacío del cortado, #726).
   Salvo en modo aip, AIP no responde: la cadena empieza en ESA o GAVO. */
$pedir = static function (string $url, int $timeout, ?array $post = null) use ($prov): array {
    if ($prov !== 'aip' && gaia_proveedor($url) === 'aip') {
        return [0, '', ''];
    }
    $t = microtime(true);
    $r = gaia_red($url, $timeout, $post);
    if (str_ends_with($url, '/results/result')) {
        fwrite(STDERR, sprintf("# descarga %s http %d %.1f s %d B %d líneas\n", gaia_proveedor($url), $r[0], microtime(true) - $t, strlen($r[1]), substr_count($r[1], "\n")));
    }
    return $r;
};
$dir = sys_get_temp_dir() . '/medir_cadena_703_' . $prov . '_' . getmypid();
@mkdir($dir);
echo "# proveedor\tcampo\trep\tsegundos\trelease\tfilas\tfondo\tespacial\tpasos(uws)\n";
foreach ($campos as $nombre => [$ra, $dec, $rad]) {
    for ($r = 1; $r <= $reps; $r++) {
        $ruta = $dir . '/' . md5($nombre . $r) . '.job';
        $GLOBALS['cache_lru_traza'] = [];
        $t0 = microtime(true);
        $cono = ['ra' => $ra, 'dec' => $dec, 'rad' => $rad, 'mag' => 19.5, 'desde' => 15.0, 'excl' => null];
        $res = gaia_cadena_lanzar($ruta, $cono, $pedir) ? false : null;
        while ($res === false && microtime(true) - $t0 < 3 * 3600) {
            sleep(2);
            $res = gaia_cadena_avanzar($ruta, $cono, $pedir);
        }
        $s = round(microtime(true) - $t0, 1);
        @unlink($ruta);
        @unlink(substr($ruta, 0, -4) . '.provisional');   // la cadena que acaba en DR3 la deja (#726)
        @unlink(GAIA_CACHE_DIR . '/aip.corte');   // cada repetición vuelve a probar AIP
        @unlink(GAIA_CACHE_DIR . '/' . gaia_clave($ra, $dec, $rad, 19.5, null, null) . '.relevo');   // cada repetición empieza sin marca de relevo
        $j = is_string($res) ? json_decode($res, true) : null;
        $uws = count($GLOBALS['cache_lru_traza']);
        $provs = implode(',', array_unique(array_column($GLOBALS['cache_lru_traza'], 1)));
        echo implode("\t", [$prov, $nombre, $r, $s, $j['release'] ?? 'FALLO', isset($j['data']) ? count($j['data']) : '-',
            isset($j['fondo']) ? $j['fondo']['n'] : '-',
            isset($j['fondo']['espacial']) ? array_sum(array_column($j['fondo']['espacial']['celdas'], 2)) : '-', "$uws ($provs)"]), "\n";
    }
}
@rmdir($dir);
