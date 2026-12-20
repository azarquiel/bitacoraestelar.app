<?php
/* Traza local por etapa (#813): una llamada a gaia_fetch() de un cono en frío,
   con la red real (gaia_red) envuelta para anotar inicio, duración, http y qué
   petición es. gaia_fetch devuelve en cuanto hay JSON (sonda/segura) o la
   cadena está lanzada (false = el 202 del proxy). Caché en un temporal.
   Uso: BITACORA_GAIA_CACHE=<tmp> php scripts/medir_etapas_813.php <etiqueta> <ra> <dec> <dir_avance> */
[$_, $et, $ra, $dec, $avance] = $argv;
$_SERVER['DOCUMENT_ROOT'] = '';
putenv('BITACORA_ESA_INI');
require __DIR__ . '/../simulador_ocular/gaia_proxy.php';
/* Copia de etiqueta() de scripts/test_gaia_regimen.php. */
function etiqueta(string $url, ?array $post): string {
    $p = gaia_proveedor($url);
    if ($post === null && str_contains($url, '/tap/sync')) {
        $q = rawurldecode($url);
        $que = str_contains($q, 'GROUP BY') ? 'espacial' : (str_contains($q, 'COUNT(*)') ? 'fondo' : (str_contains($q, 'ORDER BY') ? 'segura' : 'sonda'));
        return "$p $que";
    }
    if (isset($post['QUERY'])) {
        $paso = str_contains($post['QUERY'], 'g100') ? 'hist' : (str_contains($post['QUERY'], 'GROUP BY') ? 'espacial' : 'datos');
        return "$p crear $paso";
    }
    if (isset($post['PHASE'])) { return "$p run"; }
    if (($post['ACTION'] ?? '') === 'DELETE') { return "$p delete"; }
    if (str_ends_with($url, '/phase')) { return "$p fase"; }
    if (str_ends_with($url, '/results/result')) { return "$p resultado"; }
    return "$p ?";
}
[$qra, $qdec, $qrad, $qmag] = gaia_cuantizar((float) $ra, (float) $dec, 0.5, 19.5);
$clave = gaia_clave($qra, $qdec, $qrad, $qmag, 15.0, null);
$ruta_job = gaia_ruta_job($clave);
$T0 = microtime(true);
$prev = gaia_pista_prevision($qra, $qdec, $qrad, $qmag, 15.0, $avance, $cono);
printf("== %s ra=%s dec=%s  pista=%s (umbral %d) %.2f s  %s\n", $et, $qra, $qdec, var_export($prev, true), GAIA_PISTA_UMBRAL, microtime(true) - $T0, date('c'));
$pedir = static function (string $url, int $timeout, ?array $post = null) use ($T0): array {
    $t = microtime(true);
    $r = gaia_red($url, $timeout, $post);
    printf("  %6.1f s  +%5.1f s  %-22s http %3d  plazo %d s  %s\n", $t - $T0, microtime(true) - $t,
        etiqueta($url, $post), $r[0], $timeout, $r[0] >= 400 ? substr(preg_replace('/\s+/', ' ', $r[1]), 0, 90) : strlen($r[1]) . ' B');
    return $r;
};
$res = gaia_fetch($qra, $qdec, $qrad, $qmag, $ruta_job, $etapa, $prev, 15.0, null, $pedir);
printf("  FIN %.1f s  etapa=%s  resultado=%s\n", microtime(true) - $T0, $etapa,
    $res === false ? 'false (202, cadena lanzada)' : ($res === null ? 'null (502)' : 'JSON ' . gaia_release_de($res) . ' ' . gaia_num_filas($res) . ' filas'));
