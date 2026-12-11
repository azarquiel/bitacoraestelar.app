<?php
/* Mide la sonda de Gaia contra ARI (DR4) con la URL tal cual sale de
   gaia_proveedores_en_orden (#697, AC2 y AC4): MAXREC = techo incluido.
   Uso: php scripts/medir_sonda_ari_697.php [disperso|densos] [repeticiones] [plazo_s]
   Una línea TSV por corrida: campo, rep, http, segundos, filas (null = no es TAP).
   Campos: los de scripts/sonda_respaldo_gaia_628.py, para comparar con ADR 0042. */
require __DIR__ . '/../simulador_ocular/gaia_proxy.php';

$grupo = $argv[1] ?? 'disperso';
$reps  = (int) ($argv[2] ?? 5);
$plazo = (int) ($argv[3] ?? 60);   // más que GAIA_ARI_TIMEOUT: se quiere ver cuánto tarda de verdad
$campos = [
    'disperso' => ['m13_05' => [250.4235, 36.4613, 0.5, 18.0]],
    'densos'   => [
        'carina' => [161.0, -59.9, 0.36, 20.0],
        'm11'    => [282.77, -6.27, 0.36, 19.0],
        'm6'     => [265.08, -32.25, 0.89, 18.0],
        'm7_036' => [268.447, -34.841, 0.36, 18.0],
        'm7_089' => [268.447, -34.841, 0.89, 16.0],
    ],
][$grupo] ?? null;
if ($campos === null) {
    fwrite(STDERR, "uso: php scripts/medir_sonda_ari_697.php [disperso|densos] [repeticiones] [plazo_s]\n");
    exit(2);
}
echo "# " . gmdate('c') . " plazo={$plazo}s techo=" . GAIA_TECHO_FILAS . "\n# campo\trep\thttp\tsegundos\tfilas\n";
foreach ($campos as $nombre => [$ra, $dec, $rad, $mag]) {
    $url = array_values(gaia_proveedores_en_orden($ra, $dec, $rad, $mag, false))[0];
    if (gaia_proveedor($url) !== 'ari') {
        fwrite(STDERR, "la sonda ya no empieza por ARI\n");
        exit(1);
    }
    for ($r = 1; $r <= $reps; $r++) {
        $t0 = microtime(true);
        [$http, $body] = gaia_red($url, $plazo);
        $s = microtime(true) - $t0;
        $pos = ($http === 200 && is_string($body)) ? gaia_filas_posicionales($body) : null;
        printf("%s\t%d\t%d\t%.2f\t%s\n", $nombre, $r, $http, $s, $pos === null ? 'null' : (string) gaia_num_filas($pos));
    }
}
