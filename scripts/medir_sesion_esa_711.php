<?php
declare(strict_types=1);
/* Medida de la duración real de la sesión de la cuenta de ESA (#711).

   php scripts/medir_sesion_esa_711.php sonda
       ¿Un login nuevo invalida la sesión anterior? (decide si las sesiones
       de la medida pueden abrirse a la vez). ¿Y la fase sin cookie da 401?
       (si diera 200, la fase no vería la sesión caducada).
   php scripts/medir_sesion_esa_711.php medir <etiqueta> [min,min,...]
       Crea un job pequeño y abre UNA sesión por minuto de control (15, 30,
       60, 120 y 240 por defecto), todas a la vez. Cada cookie se usa una
       sola vez, en su minuto, para preguntar la fase del job: así ninguna
       pregunta anterior la renueva. Si responde 401/403, una sesión recién
       abierta pregunta lo mismo, para separar «sesión caducada» de «job
       borrado». Una línea por control en la salida estándar.

   Credenciales: las del proxy (gaia_esa_ini). Las cookies van a un
   directorio temporal 0700 y se borran al acabar. */

require __DIR__ . '/../simulador_ocular/gaia_proxy.php';

const MEDIR_JOB_QUERY = 'SELECT TOP 1 source_id FROM gaiadr4.gaia_source';

function medir_cred(): array {
    $c = gaia_esa_credenciales(gaia_esa_ini());
    if ($c === null) {
        fwrite(STDERR, "sin esa_gaia.ini legible\n");
        exit(2);
    }
    return $c;
}

/** Login en ESA; devuelve la ruta de la cookie o null. */
function medir_login(array $cred, string $dir, string $nombre): ?string {
    $cookie = "$dir/$nombre.cookie";
    $ch = curl_init(GAIA_ESA_LOGIN);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 60,
        CURLOPT_USERAGENT      => 'simulador-ocular/1.0 (medida #711)',
        CURLOPT_COOKIEJAR      => $cookie,
        CURLOPT_POSTFIELDS     => http_build_query(['username' => $cred[0], 'password' => $cred[1]]),
    ]);
    curl_exec($ch);
    $http = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    unset($ch);
    return ($http === 200 && is_file($cookie)) ? $cookie : null;
}

/** Petición UWS con una cookie concreta: [http, cuerpo, Location]. */
function medir_uws(string $url, ?array $post, string $cookie): array {
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 60,
        CURLOPT_USERAGENT      => 'simulador-ocular/1.0 (medida #711)',
        CURLOPT_COOKIEFILE     => $cookie,
    ]);
    if ($post !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($post));
    }
    $body = curl_exec($ch);
    $http = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $loc = (string) curl_getinfo($ch, CURLINFO_REDIRECT_URL);
    return [$http, is_string($body) ? trim($body) : '', $loc];
}

function medir_job(string $cookie): string {
    [$http, , $job] = medir_uws(GAIA_PROVEEDORES['esa']['async'], ['REQUEST' => 'doQuery', 'LANG' => 'ADQL', 'FORMAT' => 'json', 'QUERY' => MEDIR_JOB_QUERY], $cookie);
    if ($http !== 303 || $job === '') {
        fwrite(STDERR, "no se crea el job: HTTP $http\n");
        exit(3);
    }
    medir_uws("$job/phase", ['PHASE' => 'RUN'], $cookie);
    return $job;
}

function medir_dir(): string {
    $dir = sys_get_temp_dir() . '/esa711_' . getmypid();
    @mkdir($dir, 0700);
    register_shutdown_function(static function () use ($dir) {
        array_map('unlink', glob("$dir/*") ?: []);
        @rmdir($dir);
    });
    return $dir;
}

function medir_linea(string $s): void {
    echo gmdate('Y-m-d\TH:i:s\Z') . "  $s\n";
}

$modo = $argv[1] ?? '';
$cred = medir_cred();
$dir = medir_dir();

if ($modo === 'sonda') {
    $a = medir_login($cred, $dir, 'a') ?? exit("login A falla\n");
    $job = medir_job($a);
    medir_linea('job ' . $job);
    medir_linea('A fase: HTTP ' . medir_uws("$job/phase", null, $a)[0]);
    $b = medir_login($cred, $dir, 'b') ?? exit("login B falla\n");
    medir_linea('tras login B, A fase: HTTP ' . medir_uws("$job/phase", null, $a)[0]);
    medir_linea('B fase: HTTP ' . medir_uws("$job/phase", null, $b)[0]);
    // Sin cookie: si da 200, la fase no sirve para ver si la sesión caducó.
    medir_linea('sin cookie, fase: HTTP ' . medir_uws("$job/phase", null, "$dir/ninguna.cookie")[0]);
    medir_uws($job, ['ACTION' => 'DELETE'], $b);
    exit(0);
}

if ($modo === 'medir') {
    $etiqueta = $argv[2] ?? 'r';
    $mins = array_map('intval', explode(',', $argv[3] ?? '15,30,60,120,240'));
    $t0 = time();
    $creador = medir_login($cred, $dir, 'creador') ?? exit("login creador falla\n");
    $job = medir_job($creador);
    $cookies = [];
    foreach ($mins as $m) {
        $cookies[$m] = medir_login($cred, $dir, "m$m") ?? exit("login m$m falla\n");
    }
    medir_linea("$etiqueta job $job; " . count($mins) . ' sesiones abiertas en ' . (time() - $t0) . ' s');
    foreach ($mins as $m) {
        $espera = $t0 + 60 * $m - time();
        if ($espera > 0) {
            sleep($espera);
        }
        [$http, $fase] = medir_uws("$job/phase", null, $cookies[$m]);
        $linea = sprintf('%s min=%d http=%d fase=%s', $etiqueta, $m, $http, $fase);
        if ($http === 401 || $http === 403) {
            $nueva = medir_login($cred, $dir, "c$m");
            $linea .= ' control_sesion_nueva_http=' . ($nueva === null ? 'login-falla' : medir_uws("$job/phase", null, $nueva)[0]);
        }
        medir_linea($linea);
    }
    medir_uws($job, ['ACTION' => 'DELETE'], medir_login($cred, $dir, 'fin') ?? $creador);
    exit(0);
}

fwrite(STDERR, "uso: sonda | medir <etiqueta> [min,...]\n");
exit(1);
