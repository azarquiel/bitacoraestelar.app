<?php
/* Mide el corte de ARI (#870, criterio 5): tres campos normales sin caché, con ARI
   cortado, por gaia_fetch() y la red real. Listón en el ADR 0042, enmienda #870.
   Uso: php scripts/medir_corte_ari_870.php sonda   (una tanda; ~1-3 min)
        php scripts/medir_corte_ari_870.php gavo    (cada vía contra GAVO; no puntúa)
   Una línea TSV por campo o vía; la traza es etapa/proveedor/http/ms de cada intento. */
$dir = sys_get_temp_dir() . '/medir_870_' . getmypid();
putenv("BITACORA_GAIA_CACHE=$dir");
// Sin la cuenta de ESA: si la sonda falla, gaia_fetch() lanza la cadena y dejaría trabajos en ella.
putenv('BITACORA_ESA_INI');
putenv("HOME=$dir");
$_SERVER['DOCUMENT_ROOT'] = '';
require __DIR__ . '/../simulador_ocular/gaia_proxy.php';
@mkdir(GAIA_CACHE_DIR, 0775, true);

$modo = $argv[1] ?? '';
echo '# ', gmdate('c'), " modo=$modo\n";
if ($modo === 'sonda') {
    $campos = [
        'previo'        => [83.0, 60.0],   // solo provoca el corte
        '152,137+41,283' => [152.137, 41.283],
        '201,419+58,731' => [201.419, 58.731],
        'M13'           => [250.422, 36.461],
    ];
    echo "# campo\tsegundos\trelease\tfilas\ttraza\n";
    foreach ($campos as $nombre => [$ra, $dec]) {
        $GLOBALS['cache_lru_traza'] = [];
        $t0 = microtime(true);
        $j = gaia_fetch($ra, $dec, 0.5, 19.5, "$dir/$ra.job", $etapa, null, 15.0);
        $s = microtime(true) - $t0;
        $d = is_string($j) ? json_decode($j, true) : null;
        printf("%s\t%.1f\t%s\t%s\t%s\n", $nombre, $s, $d['release'] ?? 'FALLO', isset($d['data']) ? count($d['data']) : '-',
            implode(' ', array_map(static fn(array $t): string => implode('/', $t), $GLOBALS['cache_lru_traza'])));
        if ($nombre === 'previo') {
            echo '# corte por el campo previo: ', gaia_cortado('ari') ? "sí\n" : "no, puesto a mano\n";
            gaia_cortar('ari');
        }
    }
} elseif ($modo === 'gavo') {
    $c = [250.422, 36.461, 0.06, 19.5];
    $vias = [
        'sonda'  => gaia_consultas(...[...$c, false, 15.0])['gavo'],
        'segura' => gaia_consultas(...[...$c, true, 15.0])['gavo'],
        'fondo'  => gaia_fondo_consultas(...[...$c, 17.0])['gavo'],
        'espacial' => gaia_espacial_consultas(...[...$c, 17.0, 8])['gavo'],
    ];
    foreach (['hist', 'datos', 'espacial'] as $paso) {
        $vias["cadena $paso"] = gaia_cadena_consulta($paso, ...[...$c, 1700, 15.0]);
    }
    echo "# via\thttp\tsegundos\tbytes\tprincipio si falla\n";
    foreach ($vias as $via => $adql) {
        $t0 = microtime(true);
        [$http, $body] = gaia_red(gaia_url_sync('gavo', $adql), GAIA_REQUEST_TIMEOUT);
        printf("%s\t%d\t%.1f\t%d\t%s\n", $via, $http, microtime(true) - $t0, strlen($body),
            $http === 200 ? '' : substr(preg_replace('/\s+/', ' ', strip_tags($body)), 0, 200));
    }
} else {
    fwrite(STDERR, "uso: php scripts/medir_corte_ari_870.php sonda|gavo\n");
    exit(2);
}
array_map('unlink', glob("$dir/*") ?: []);
@rmdir($dir);
