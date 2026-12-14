<?php
declare(strict_types=1);
/* #704 · Pista de densidad con los histogramas DR4 del Avance: previsión / real
   por cono y tramo, regla prerregistrada (ADR 0033, enmienda #704) y cruces del
   umbral solo por cambio de release (AC 4).

     php scripts/spike_704_pista.php --bajar   # cabeceras DR4 de producción + COUNT(*) de ESA (red)

   --bajar necesita la cuenta de ESA (esa_gaia.ini, ver gaia_esa_ini): sin ella ESA
   aborta cada job a 60 s y los conos densos no caben.
     php scripts/spike_704_pista.php > simulador_ocular/docs/validacion/pista_dr4_704.txt

   Sin --bajar no usa la red: lee las cabeceras y las cuentas guardadas en
   simulador_ocular/docs/validacion/pista_dr4_704/. La previsión es la del
   proxy (gaia_pista_prevision), no una copia. */

require_once __DIR__ . '/../simulador_ocular/gaia_proxy.php';

const P704_DIR = __DIR__ . '/../simulador_ocular/docs/validacion/pista_dr4_704';
const P704_AVANCE_URL = 'https://bitacoraestelar.app/wp-content/uploads/bitacora/avance';
const P704_ESA = 'https://gea.esac.esa.int/tap-server/tap/async';   // el síncrono corta a los 60 s (408)
const P704_TECHO = GAIA_TECHO_FILAS;
const P704_MIN_FILAS = 2000;
const P704_MIN_CELDAS = 5;   // por tramo
const P704_RADIO_COMPACTO = 0.25;
const P704_TRAMOS = ['G<15' => [0.0, 15.0], '15<=G<18' => [15.0, 18.0]];

/** [nombre, ra, dec, radio] — tabla del prerregistro. */
const P704_CONOS = [
    ['Cygnus', 305.008, 40.0, 0.89], ['Cygnus', 305.008, 40.0, 1.5],
    ['Carina', 161.265, -59.867, 0.89], ['Carina', 161.265, -59.867, 1.5],
    ['Cas A', 350.85, 58.815, 0.6], ['Cas A', 350.85, 58.815, 0.89],
    ['Perseo', 34.75, 57.13, 1.5],
    ['M11', 282.77, -6.27, 0.89], ['M11', 282.77, -6.27, 1.5],
    ['LMC', 80.894, -69.756, 0.89], ['M24', 274.2, -18.55, 0.89],
    ['Baade', 270.89, -30.03, 0.89], ['Anticentro', 86.4, 28.94, 1.5],
    ['Pleyades', 56.75, 24.117, 1.5], ['M42', 83.822, -5.391, 0.89],
    ['Vela', 128.8, -45.2, 1.5], ['Escudo', 279.0, -8.0, 0.89],
    ['PNG', 192.859, 27.128, 1.5],
    ['M7', 268.447, -34.841, 0.2], ['M7', 268.447, -34.841, 1.0],
    ['M6', 265.083, -32.253, 0.2], ['M6', 265.083, -32.253, 1.0],
    ['M13', 250.423, 36.461, 0.2], ['M13', 250.423, 36.461, 1.0],
];

// ───────────────────────── PURAS ─────────────────────────

/** Regla del prerregistro en un tramo: solo el lado alto mueve el umbral. */
function p704_regla(array $cocientes): array {
    $medible = count($cocientes) >= P704_MIN_CELDAS;
    $max = $cocientes ? max($cocientes) : null;
    $min = $cocientes ? min($cocientes) : null;
    $dispara = $medible && $max > 1.1 + 1e-12;
    $umbral = $dispara ? min(P704_TECHO, (int) floor(P704_TECHO / $max + 1e-9)) : GAIA_PISTA_UMBRAL;
    return ['medible' => $medible, 'n' => count($cocientes), 'max' => $max, 'min' => $min, 'dispara' => $dispara,
        'bajo' => $medible && $min < 0.86 - 1e-12, 'umbral' => $umbral];
}

/** Umbral final con las reglas de los tramos: el menor U′ (el max mayor). */
function p704_decision(array $reglas): int {
    return min(array_column($reglas, 'umbral'));
}

/** ¿Celda juzgada? No compacta y con filas reales suficientes. */
function p704_juzgada(float $radio, int $real): bool {
    return $radio > P704_RADIO_COMPACTO && $real >= P704_MIN_FILAS;
}

/** ¿El cono cruza el umbral solo por la release? (AC 4) */
function p704_cruza(?int $dr3, ?int $dr4): bool {
    return $dr3 !== null && $dr4 !== null && (($dr3 > GAIA_PISTA_UMBRAL) !== ($dr4 > GAIA_PISTA_UMBRAL));
}

// ───────────────────────── EFECTOS ─────────────────────────

function p704_clave(array $c): string {
    return sprintf('%s %g %g %g°', $c[0], $c[1], $c[2], $c[3]);
}

/** Previsión de un caso malo: 'enteras' suma cada celda que toca el cono sin
    ponderar (lado alto); 'parciales' descarta las de fracción < 0,99 (lado bajo). */
function p704_malo(string $modo, array $c, string $dir, float $desde, float $mag): ?int {
    $m = json_decode((string) file_get_contents("$dir/manifiesto.json"), true);
    $suma = 0.0;
    foreach (gaia_fracciones_cono($c[1], $c[2], $c[3]) as $ipix => $f) {
        $cab = (string) @file_get_contents($dir . '/' . str_replace('{ipix}', (string) $ipix, $m['ruta']), false, null, 0, GAIA_AVANCE_CABECERA);
        $h = gaia_avance_hist($cab, $ipix);
        if ($h === null) {
            return null;
        }
        $suma += gaia_pista_tramos($h, $desde, $mag) * ($modo === 'enteras' ? 1.0 : ($f >= 0.99 ? $f : 0.0));
    }
    return (int) round($suma);
}

/** Cookie de sesión de ESA (cuenta de esa_gaia.ini, gaia_esa_ini): sin cuenta, ESA aborta los jobs a 60 s. */
function p704_cookie(): string {
    static $cookie = null;
    if ($cookie !== null) {
        return $cookie;
    }
    $cred = gaia_esa_credenciales(gaia_esa_ini());
    if ($cred === null) {
        throw new RuntimeException('sin esa_gaia.ini: los COUNT densos no caben en los 60 s anónimos');
    }
    $cookie = sys_get_temp_dir() . '/esa704_' . getmypid();
    $umask = umask(0077);
    $ch = curl_init(GAIA_ESA_LOGIN);
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_USERAGENT => 'simulador-ocular/1.0', CURLOPT_COOKIEJAR => $cookie,
        CURLOPT_POSTFIELDS => http_build_query(['username' => $cred[0], 'password' => $cred[1]])]);
    curl_exec($ch);
    $http = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    unset($ch);   // escribe el COOKIEJAR
    umask($umask);
    register_shutdown_function(fn() => @unlink($cookie));
    if ($http !== 200) {
        throw new RuntimeException("login de ESA: HTTP $http");
    }
    return $cookie;
}

function p704_http(string $url, ?string $post = null, ?string $rango = null): string {
    for ($i = 0; $i < 3; $i++) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 600, CURLOPT_USERAGENT => 'simulador-ocular/1.0', CURLOPT_FOLLOWLOCATION => true]);
        if (str_starts_with($url, 'https://gea.esac.esa.int/')) {
            curl_setopt($ch, CURLOPT_COOKIEFILE, p704_cookie());
        }
        if ($post !== null) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, $post);
        }
        if ($rango !== null) {
            curl_setopt($ch, CURLOPT_RANGE, $rango);
        }
        $r = curl_exec($ch);
        $codigo = curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        if (is_string($r) && $codigo >= 200 && $codigo < 300 && !str_starts_with(ltrim($r), '<')) {
            return $r;   // ESA da 200 con HTML de mantenimiento (#628)
        }
        fwrite(STDERR, "reintento $url ($codigo)\n");
        sleep(30);
    }
    throw new RuntimeException("sin respuesta: $url");
}

/** Centro (ra, dec) en grados de la celda NESTED `$ipix` de nivel n6: pix2ang_nest de
    HEALPix (Górski et al. 2005), inverso de gaia_ang2pix_nest. */
function p704_centro(int $ipix): array {
    $ns = 1 << GAIA_AVANCE_NIVEL;
    [$cara, $ipf] = [intdiv($ipix, $ns * $ns), $ipix % ($ns * $ns)];
    [$ix, $iy] = [0, 0];
    for ($b = 0; $b < GAIA_AVANCE_NIVEL; $b++) {
        $ix |= (($ipf >> (2 * $b)) & 1) << $b;
        $iy |= (($ipf >> (2 * $b + 1)) & 1) << $b;
    }
    $jr = [2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4][$cara] * $ns - $ix - $iy - 1;
    if ($jr < $ns) {
        [$nr, $z, $k] = [$jr, 1 - $jr * $jr / (3.0 * $ns * $ns), 0];
    } elseif ($jr > 3 * $ns) {
        $nr = 4 * $ns - $jr;
        [$z, $k] = [$nr * $nr / (3.0 * $ns * $ns) - 1, 0];
    } else {
        [$nr, $z, $k] = [$ns, (2 * $ns - $jr) * 2 / (3.0 * $ns), ($jr - $ns) & 1];
    }
    $jp = intdiv([1, 3, 5, 7, 0, 2, 4, 6, 1, 3, 5, 7][$cara] * $nr + $ix - $iy + 1 + $k, 2);
    $jp += $jp > 4 * $ns ? -4 * $ns : ($jp < 1 ? 4 * $ns : 0);
    return [($jp - ($k + 1) * 0.5) * 90.0 / $nr, rad2deg(asin($z))];
}

/** Distancia máxima del centro de una celda n6 a cualquier punto suyo (max_pixrad de
    HEALPix: del vértice en z = 2/3, φ = π/4n al de z = 1 − (1 − 1/n)²/3, φ = 0). */
define('P704_RADIO_CELDA', (function (): float {
    $n = 1 << GAIA_AVANCE_NIVEL;
    $t = (1 - 1 / $n) ** 2;
    [$za, $zb] = [2 / 3, 1 - $t / 3];
    $cos = sqrt(1 - $za * $za) * sqrt(1 - $zb * $zb) * cos(M_PI / (4 * $n)) + $za * $zb;
    return rad2deg(acos($cos));
})());

/** Filtro por source_id (HEALPix n6 en sus bits altos, como gen_avance_gaia.py) de las
    celdas que pueden cortar el cono: sin él ESA recorre el índice de G (15 ≤ G < 18 en
    todo el cielo) y un cono de 1,5° pasó de 27 min sin acabar. Una celda que corta el
    disco tiene su centro a ≤ radio + P704_RADIO_CELDA del centro del cono: se recorren
    las 49 152 celdas, sin muestreo, y la cota vale en los polos y a cualquier radio (#747).
    Solo acota; el CONTAINS sigue decidiendo. */
function p704_rangos(array $c): string {
    $d = 4 ** (12 - GAIA_AVANCE_NIVEL) * 2 ** 35;
    [$ra, $dec] = [deg2rad($c[1]), deg2rad($c[2])];
    $lim = cos(deg2rad(min(180.0, $c[3] + P704_RADIO_CELDA)));
    $tramos = [];
    for ($i = 0; $i < 12 * 4 ** GAIA_AVANCE_NIVEL; $i++) {
        [$rc, $dc] = p704_centro($i);
        [$rc, $dc] = [deg2rad($rc), deg2rad($dc)];
        if (sin($dec) * sin($dc) + cos($dec) * cos($dc) * cos($ra - $rc) < $lim) {
            continue;
        }
        $n = count($tramos);
        if ($n && $tramos[$n - 1][1] === $i - 1) {
            $tramos[$n - 1][1] = $i;
        } else {
            $tramos[] = [$i, $i];
        }
    }
    return implode(' OR ', array_map(fn($t) => sprintf('source_id BETWEEN %d AND %d', $t[0] * $d, ($t[1] + 1) * $d - 1), $tramos));
}

/** Job UWS en ESA: crea y lanza (PHASE=RUN), espera la fase y recoge el CSV. */
function p704_async(string $q): string {
    $ch = curl_init(P704_ESA);
    curl_setopt_array($ch, [CURLOPT_COOKIEFILE => p704_cookie(), CURLOPT_RETURNTRANSFER => true, CURLOPT_HEADER => true, CURLOPT_TIMEOUT => 120, CURLOPT_USERAGENT => 'simulador-ocular/1.0',
        CURLOPT_POSTFIELDS => http_build_query(['REQUEST' => 'doQuery', 'LANG' => 'ADQL', 'FORMAT' => 'csv', 'PHASE' => 'RUN', 'EXECUTIONDURATION' => '7200', 'QUERY' => $q])]);
    $r = (string) curl_exec($ch);
    if (!preg_match('/^Location:\s*(\S+)/mi', $r, $m)) {
        throw new RuntimeException('UWS sin Location: ' . substr($r, 0, 200));
    }
    $job = $m[1];
    for ($t = 0; $t < 3600; $t += 10) {
        $fase = trim(p704_http("$job/phase"));
        if (in_array($fase, ['ERROR', 'ABORTED'], true)) {
            throw new RuntimeException("job $fase: $job");
        }
        if ($fase === 'COMPLETED') {
            return p704_http("$job/results/result");
        }
        sleep(10);
    }
    throw new RuntimeException("job sin terminar en 1 h: $job");
}

function p704_count(string $tabla, array $c, float $desde, float $mag): int {
    $q = sprintf("SELECT COUNT(*) AS n FROM %s WHERE (%s) AND phot_g_mean_mag IS NOT NULL%s AND phot_g_mean_mag < %s"
        . " AND 1=CONTAINS(POINT('ICRS',ra,dec), CIRCLE('ICRS',%s,%s,%s))",
        $tabla, p704_rangos($c), $desde > 0 ? " AND phot_g_mean_mag >= $desde" : '', $mag, $c[1], $c[2], $c[3]);
    $csv = p704_async($q);
    $lineas = preg_split('/\r?\n/', trim($csv));
    if (count($lineas) !== 2 || !ctype_digit(trim($lineas[1]))) {
        throw new RuntimeException('COUNT inesperado: ' . substr($csv, 0, 200));
    }
    return (int) $lineas[1];
}

function p704_bajar(): void {
    $dir = P704_DIR . '/avance';
    @mkdir("$dir/n6_dr4", 0777, true);
    $man = p704_http(P704_AVANCE_URL . '/manifiesto.json');
    $m = json_decode($man, true);
    if (($m['release'] ?? null) !== 'dr4' || ($m['ruta'] ?? null) !== 'n6_dr4/{ipix}.bin') {
        throw new RuntimeException('manifiesto de producción inesperado');
    }
    file_put_contents("$dir/manifiesto.json", $man);
    $celdas = [];
    foreach (P704_CONOS as $c) {
        $celdas += gaia_fracciones_cono($c[1], $c[2], $c[3]);
    }
    foreach (array_keys($celdas) as $ipix) {
        $f = "$dir/n6_dr4/$ipix.bin";
        if (!is_file($f)) {
            $cab = p704_http(P704_AVANCE_URL . "/n6_dr4/$ipix.bin", null, '0-' . (GAIA_AVANCE_CABECERA - 1));
            if (gaia_avance_hist(substr($cab, 0, GAIA_AVANCE_CABECERA), $ipix) === null) {
                throw new RuntimeException("cabecera ilegible: $ipix");
            }
            file_put_contents($f, substr($cab, 0, GAIA_AVANCE_CABECERA));
        }
    }
    // AC 4: las cabeceras DR3 salen del Avance local (en .gitignore); se copian para repetir sin él.
    @mkdir(P704_DIR . '/avance_dr3/n6', 0777, true);
    copy(GAIA_AVANCE_DIR . '/manifiesto.json', P704_DIR . '/avance_dr3/manifiesto.json');
    foreach (array_keys($celdas) as $ipix) {
        $cab = (string) @file_get_contents(GAIA_AVANCE_DIR . "/n6/$ipix.bin", false, null, 0, GAIA_AVANCE_CABECERA);
        if (gaia_avance_hist($cab, $ipix) === null) {
            throw new RuntimeException("cabecera DR3 local ilegible: $ipix");
        }
        file_put_contents(P704_DIR . "/avance_dr3/n6/$ipix.bin", $cab);
    }
    $ruta = P704_DIR . '/cuentas.json';
    $cuentas = is_file($ruta) ? json_decode((string) file_get_contents($ruta), true) : [];
    foreach (P704_CONOS as $c) {
        foreach (P704_TRAMOS as $t => [$desde, $mag]) {
            foreach (['dr4' => 'gaiadr4.gaia_source', 'dr3' => 'gaiadr3.gaia_source'] as $rel => $tabla) {
                $k = p704_clave($c) . " $t $rel";
                if (!isset($cuentas[$k])) {
                    $cuentas[$k] = p704_count($tabla, $c, $desde, $mag);
                    fwrite(STDERR, "$k: {$cuentas[$k]}\n");
                    file_put_contents($ruta, json_encode($cuentas, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "\n");
                }
            }
        }
    }
}

function p704_informe(): void {
    $dr4 = P704_DIR . '/avance';
    $dr3 = P704_DIR . '/avance_dr3';
    $cuentas = json_decode((string) file_get_contents(P704_DIR . '/cuentas.json'), true);
    $fmt = fn(?float $x): string => $x === null ? '—' : number_format($x, 3, ',', '');
    echo "#704 · Pista de densidad con histogramas DR4 (ADR 0033, enmienda #704)\n";
    echo "Orden: php scripts/spike_704_pista.php > simulador_ocular/docs/validacion/pista_dr4_704.txt\n";
    echo "Avance DR4: cabeceras de producción en pista_dr4_704/avance/; DR3: cabeceras del Avance local (gaia.dr3lite, GAVO) en pista_dr4_704/avance_dr3/.\n";
    echo "Real: COUNT(*) de ESA (gaiadr4/gaiadr3.gaia_source) en pista_dr4_704/cuentas.json.\n";
    echo "p/r = previsión DR4 / real DR4. enteras, parciales: casos malos. r·f = previsión DR4 / real DR3 (informativo).\n\n";
    echo "1. Cociente previsión / real (AC 1)\n";
    printf("%-26s %-9s %8s %8s %6s %7s %9s %8s %6s %s\n", 'cono', 'tramo', 'prev', 'real', 'p/r', 'enteras', 'parciales', 'real DR3', 'r·f', 'juzgada');
    $j = [];
    foreach (P704_CONOS as $c) {
        foreach (P704_TRAMOS as $t => [$desde, $mag]) {
            $k = p704_clave($c) . " $t";
            $prev = gaia_pista_prevision($c[1], $c[2], $c[3], $mag, $desde, $dr4);
            $ent = p704_malo('enteras', $c, $dr4, $desde, $mag);
            $par = p704_malo('parciales', $c, $dr4, $desde, $mag);
            [$r4, $r3] = [$cuentas["$k dr4"], $cuentas["$k dr3"]];
            $q = $prev === null || $r4 === 0 ? null : $prev / $r4;
            $juz = $q !== null && $ent !== null && $par !== null && p704_juzgada($c[3], $r4);
            if ($juz) {
                $j[$t]['ok'][] = $q;
                $j[$t]['enteras'][] = $ent / $r4;
                $j[$t]['parciales'][] = $par / $r4;
                $j[$t]['rf'][] = $prev / max(1, $r3);
            }
            printf("%-26s %-9s %8s %8d %6s %7s %9s %8d %6s %s\n", p704_clave($c), $t, $prev ?? '—', $r4, $fmt($q),
                $ent === null || $r4 === 0 ? '—' : $fmt($ent / $r4), $par === null || $r4 === 0 ? '—' : $fmt($par / $r4),
                $r3, $prev === null || $r3 === 0 ? '—' : $fmt($prev / $r3),
                $juz ? 'sí' : ($c[3] <= P704_RADIO_COMPACTO ? 'no (compacto)' : 'no (< 2000)'));
        }
    }
    echo "\n2. Regla (AC 2) y casos malos, por tramo\n";
    $reglas = [];
    foreach (array_keys(P704_TRAMOS) as $t) {
        $r = p704_regla($j[$t]['ok'] ?? []);
        $ent = p704_regla($j[$t]['enteras'] ?? []);
        $par = p704_regla($j[$t]['parciales'] ?? []);
        $rf = p704_regla($j[$t]['rf'] ?? []);
        $potencia = $ent['dispara'] && $par['bajo'];
        printf("   %s: %d celdas · max %s · min %s · lado alto %s · lado bajo %s · U′ %d\n", $t, $r['n'], $fmt($r['max']), $fmt($r['min']),
            $r['dispara'] ? 'DISPARA' : 'no', $r['bajo'] ? 'por debajo de 0,86' : 'no', $r['umbral']);
        printf("      caso malo enteras: max %s (%s) · caso malo parciales: min %s (%s)\n", $fmt($ent['max']), $ent['dispara'] ? 'rechazado' : 'NO RECHAZADO',
            $fmt($par['min']), $par['bajo'] ? 'rechazado' : 'NO RECHAZADO');
        printf("      informativo r·f (DR4 frente a real DR3): max %s · min %s\n", $fmt($rf['max']), $fmt($rf['min']));
        if (!$r['medible'] || !$potencia) {
            echo "      → tramo no medible (" . (!$r['medible'] ? 'menos de ' . P704_MIN_CELDAS . ' celdas' : 'un caso malo no se rechaza') . "): no decide\n";
            continue;
        }
        $reglas[] = $r;
    }
    $u = $reglas ? p704_decision($reglas) : GAIA_PISTA_UMBRAL;
    echo $u !== GAIA_PISTA_UMBRAL ? "   Decisión: se propone U′ = $u.\n" : "   Decisión: el umbral se queda en " . GAIA_PISTA_UMBRAL . ".\n";
    echo "\n4. Cruces del umbral (" . GAIA_PISTA_UMBRAL . ") solo por release (AC 4), desde 0\n";
    printf("%-26s %5s %10s %10s %s\n", 'cono', 'mag', 'prev DR3', 'prev DR4', 'cruza');
    $conos = [];
    foreach (P704_CONOS as $c) {
        for ($mag = 15.0; $mag <= GAIA_MAX_MAG; $mag += 0.5) {
            $p3 = gaia_pista_prevision($c[1], $c[2], $c[3], $mag, 0.0, $dr3);
            $p4 = gaia_pista_prevision($c[1], $c[2], $c[3], $mag, 0.0, $dr4);
            if ($p3 === null || $p4 === null) {
                printf("%-26s %5.1f %10s %10s sin previsión (falta una celda)\n", p704_clave($c), $mag, $p3 ?? '—', $p4 ?? '—');
                break;
            }
            if (p704_cruza($p3, $p4)) {
                $conos[p704_clave($c)] = true;
                printf("%-26s %5.1f %10d %10d %s\n", p704_clave($c), $mag, $p3, $p4, $p4 > $p3 ? 'DR4 encima' : 'DR3 encima');
            }
        }
    }
    printf("   Conos que cruzan a alguna mag: %d de %d\n", count($conos), count(P704_CONOS));
    echo "\n   Previsión a mag 20 por release (G 18-20 sin validar contra COUNT)\n";
    printf("%-26s %10s %10s %7s\n", 'cono', 'prev DR3', 'prev DR4', 'DR4/DR3');
    foreach (P704_CONOS as $c) {
        $p3 = gaia_pista_prevision($c[1], $c[2], $c[3], GAIA_MAX_MAG, 0.0, $dr3);
        $p4 = gaia_pista_prevision($c[1], $c[2], $c[3], GAIA_MAX_MAG, 0.0, $dr4);
        printf("%-26s %10s %10s %7s\n", p704_clave($c), $p3 ?? '—', $p4 ?? '—', $p3 && $p4 ? number_format($p4 / $p3, 3, ',', '') : '—');
    }
}

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === realpath(__FILE__)) {
    in_array('--bajar', $argv, true) ? p704_bajar() : p704_informe();
}
