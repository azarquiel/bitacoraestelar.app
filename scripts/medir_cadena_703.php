<?php
/* Mide de punta a punta la cadena asíncrona de un campo denso (#703, AC4):
   ESA (DR4) frente a GAVO (DR3), con las funciones del proxy y la red real.
   Uso: php scripts/medir_cadena_703.php esa|gavo [repeticiones]
   Una línea TSV por corrida: proveedor, campo, rep, segundos, release, filas, pasos y trazas. */
require __DIR__ . '/../simulador_ocular/gaia_proxy.php';

$prov = $argv[1] ?? '';
$reps = (int) ($argv[2] ?? 3);
if (!isset(GAIA_PROVEEDORES[$prov]['async'])) {
    fwrite(STDERR, "uso: php scripts/medir_cadena_703.php esa|gavo [repeticiones]\n");
    exit(2);
}
// Campos densos de control (ADR 0033): mag 19,5 y desde=15, lo que pide el simulador con el Avance.
$campos = [
    'M7'         => [268.463, -34.793, 0.89],
    'M6'         => [265.069, -32.253, 0.5],
    'M13 núcleo' => [250.422, 36.461, 0.06],
];
// GAVO: sin cuenta de ESA, gaia_cadena_lanzar va directo a GAVO (#766: sin forzar el proveedor desde fuera).
if ($prov === 'gavo') {
    putenv('BITACORA_ESA_INI');
    putenv('HOME=');
    $_SERVER['DOCUMENT_ROOT'] = '';
}
$dir = sys_get_temp_dir() . '/medir_cadena_703_' . $prov . '_' . getmypid();
@mkdir($dir);
echo "# proveedor\tcampo\trep\tsegundos\trelease\tfilas\tfondo\tpasos(uws)\n";
foreach ($campos as $nombre => [$ra, $dec, $rad]) {
    for ($r = 1; $r <= $reps; $r++) {
        $ruta = $dir . '/' . md5($nombre . $r) . '.job';
        $GLOBALS['cache_lru_traza'] = [];
        $t0 = microtime(true);
        $cono = ['ra' => $ra, 'dec' => $dec, 'rad' => $rad, 'mag' => 19.5, 'desde' => 15.0, 'excl' => null];
        $res = gaia_cadena_lanzar($ruta, $cono) ? false : null;
        while ($res === false && microtime(true) - $t0 < 3 * 3600) {
            sleep(2);
            $res = gaia_cadena_avanzar($ruta, $cono);
        }
        $s = round(microtime(true) - $t0, 1);
        @unlink($ruta);
        $j = is_string($res) ? json_decode($res, true) : null;
        $uws = count($GLOBALS['cache_lru_traza']);
        $provs = implode(',', array_unique(array_column($GLOBALS['cache_lru_traza'], 1)));
        echo implode("\t", [$prov, $nombre, $r, $s, $j['release'] ?? 'FALLO', isset($j['data']) ? count($j['data']) : '-',
            isset($j['fondo']) ? $j['fondo']['n'] : '-', "$uws ($provs)"]), "\n";
    }
}
@rmdir($dir);
