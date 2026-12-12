<?php
/* Servidor de desarrollo del simulador de oculares, sin WordPress.
   Mapea /wp-content/uploads/bitacora/* a los ficheros del repo (que el deploy
   copia a uploads) y ejecuta los proxys PHP desde simulador_ocular/, así que
   sus cachés (cache-ps1/, cache_gaia/) caen allí, como en producción.

   Uso:   php -S localhost:8080 scripts/dev_servidor_ocular.php
   Abrir: http://localhost:8080/            (ocular-wordpress.html)          */

$raiz = dirname(__DIR__);
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($uri === '/' || $uri === '/ocular') {
    header('Content-Type: text/html; charset=utf-8');
    readfile($raiz . '/simulador_ocular/ocular-wordpress.html');
    return true;
}

/* El Avance de Gaia (#516) vive en uploads/bitacora/avance/ (en el repo,
   simulador_ocular/avance/, generado por gen_avance_gaia.py e ignorado en git).
   El servidor embebido no lee .htaccess: aquí se imitan sus cabeceras. */
if (preg_match('#^/wp-content/uploads/bitacora/avance/(manifiesto\.json|n6[a-z0-9_]*/[0-9]+\.bin)$#', $uri, $m)) {
    $ruta = $raiz . '/simulador_ocular/avance/' . $m[1];
    if (!is_file($ruta)) { http_response_code(404); return true; }
    if (substr($m[1], -4) === '.bin') {
        header('Content-Type: application/octet-stream');
        header('Cache-Control: public, max-age=31536000, immutable');
    } else {
        header('Content-Type: application/json');
        header('Cache-Control: no-cache');
    }
    readfile($ruta);
    return true;
}

/* Las texturas DSO viven en uploads/bitacora/dso/ (en el repo, simulador_ocular/dso/,
   generado por gen_dso_texturas.js e ignorado en git). El subdirectorio solo
   puede ser ese; la clase de caracteres no admite «/», así que `dso/..` es lo
   peor que llega y lo rechaza is_file(). */
if (preg_match('#^/wp-content/uploads/bitacora/((?:dso/)?[A-Za-z0-9._-]+)$#', $uri, $m)) {
    $nombre = $m[1];
    $candidatos = array(
        '/resources/js/', '/resources/css/',
        '/simulador_ocular/resources/js/', '/simulador_ocular/resources/css/',
        '/simulador_ocular/',
    );
    foreach ($candidatos as $dir) {
        $ruta = $raiz . $dir . $nombre;
        if (!is_file($ruta)) continue;
        if (substr($nombre, -4) === '.php') {
            chdir(dirname($ruta));
            require $ruta;
            return true;
        }
        $tipos = array('js' => 'application/javascript', 'css' => 'text/css',
                       'png' => 'image/png', 'json' => 'application/json');
        $ext = pathinfo($nombre, PATHINFO_EXTENSION);
        header('Content-Type: ' . (isset($tipos[$ext]) ? $tipos[$ext] : 'application/octet-stream'));
        readfile($ruta);
        return true;
    }
}

return false;   // el resto lo sirve el propio servidor embebido
