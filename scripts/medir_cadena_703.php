<?php
/* Mide de punta a punta la cadena asíncrona de un campo denso (#703, AC4):
   AIP o ESA (DR4) frente a GAVO (DR3), con las funciones del proxy y la red real.
   Uso: caffeinate -i -s php scripts/medir_cadena_703.php aip|esa|gavo [repeticiones]
   (en macOS, caffeinate: un reposo del Mac a mitad de corrida infla los segundos, #726)
   Con aip, la cadena nueva de producción (AIP primero, #726); con esa o gavo,
   empieza en ese proveedor. Si no puede seguir, va al relevo (la release de la
   línea lo dice). stderr lleva una línea por descarga de resultado. Con aip, para no tocar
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
/* La red de producción, más una línea en stderr por cada descarga de resultado:
   http, segundos, bytes y líneas (separa el cuerpo vacío del cortado, #726). */
$pedir = static function (string $url, int $timeout, ?array $post = null): array {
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
        // aip: la cadena nueva de producción (AIP y su relevo); esa y gavo, forzados.
        $res = gaia_cadena_lanzar($ruta, $prov === 'aip' ? ['paso' => 'hist'] : ['paso' => 'hist', 'prov' => $prov], $ra, $dec, $rad, 19.5, 15.0, null, $pedir) ? false : null;
        while ($res === false && microtime(true) - $t0 < 3 * 3600) {
            sleep(2);
            $res = gaia_cadena_avanzar($ruta, $ra, $dec, $rad, 19.5, 15.0, null, $pedir);
        }
        $s = round(microtime(true) - $t0, 1);
        @unlink($ruta);
        @unlink(gaia_ruta_relevo($ra, $dec, $rad, 19.5, null));   // cada repetición empieza sin marca de relevo
        $j = is_string($res) ? json_decode($res, true) : null;
        $uws = count($GLOBALS['cache_lru_traza']);
        $provs = implode(',', array_unique(array_column($GLOBALS['cache_lru_traza'], 1)));
        echo implode("\t", [$prov, $nombre, $r, $s, $j['release'] ?? 'FALLO', isset($j['data']) ? count($j['data']) : '-',
            isset($j['fondo']) ? $j['fondo']['n'] : '-',
            isset($j['fondo']['espacial']) ? array_sum(array_column($j['fondo']['espacial']['celdas'], 2)) : '-', "$uws ($provs)"]), "\n";
    }
}
@rmdir($dir);
