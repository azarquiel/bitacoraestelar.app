<?php
/* Mide de punta a punta la cadena asíncrona de un campo denso (#703, AC4):
   AIP o ESA (DR4) frente a GAVO (DR3), con las funciones del proxy y la red real.
   Uso: php scripts/medir_cadena_703.php aip|esa|gavo [repeticiones]
   La cadena empieza en el proveedor pedido; si no puede seguir, va al relevo
   como en producción (la release de la línea lo dice). Con aip, para no tocar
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
    'M7'         => [268.463, -34.793, 0.89],
    'M6'         => [265.069, -32.253, 0.5],
    'M13 núcleo' => [250.422, 36.461, 0.06],
];
$dir = sys_get_temp_dir() . '/medir_cadena_703_' . $prov . '_' . getmypid();
@mkdir($dir);
echo "# proveedor\tcampo\trep\tsegundos\trelease\tfilas\tfondo\tespacial\tpasos(uws)\n";
foreach ($campos as $nombre => [$ra, $dec, $rad]) {
    for ($r = 1; $r <= $reps; $r++) {
        $ruta = $dir . '/' . md5($nombre . $r) . '.job';
        $GLOBALS['cache_lru_traza'] = [];
        $t0 = microtime(true);
        $res = gaia_cadena_lanzar($ruta, ['paso' => 'hist', 'prov' => $prov], $ra, $dec, $rad, 19.5, 15.0) ? false : null;
        while ($res === false && microtime(true) - $t0 < 3 * 3600) {
            sleep(2);
            $res = gaia_cadena_avanzar($ruta, $ra, $dec, $rad, 19.5, 15.0);
        }
        $s = round(microtime(true) - $t0, 1);
        @unlink($ruta);
        $j = is_string($res) ? json_decode($res, true) : null;
        $uws = count($GLOBALS['cache_lru_traza']);
        $provs = implode(',', array_unique(array_column($GLOBALS['cache_lru_traza'], 1)));
        echo implode("\t", [$prov, $nombre, $r, $s, $j['release'] ?? 'FALLO', isset($j['data']) ? count($j['data']) : '-',
            isset($j['fondo']) ? $j['fondo']['n'] : '-',
            isset($j['fondo']['espacial']) ? array_sum(array_column($j['fondo']['espacial']['celdas'], 2)) : '-', "$uws ($provs)"]), "\n";
    }
}
@rmdir($dir);
