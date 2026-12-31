<?php
declare(strict_types=1);
/* Test de las funciones PURAS del proxy de Gaia (simulador_ocular/gaia_proxy.php).
   Cubre cuantización, determinismo de la clave y selección de evicción LRU.
   Sin framework:  php scripts/test_gaia_proxy.php
   (El manejo de la petición web no se ejecuta bajo CLI: el proxy hace `return`
   temprano cuando PHP_SAPI === 'cli'.) */

require __DIR__ . '/../simulador_ocular/gaia_proxy.php';

$fallos = 0;
function eq($a, $b, string $et): void {
    global $fallos;
    if ($a === $b) { echo "  ok   $et\n"; }
    else { $fallos++; echo "  FALLA $et\n         esperado " . var_export($b, true) . "\n         obtenido " . var_export($a, true) . "\n"; }
}
function ok(bool $c, string $et): void {
    global $fallos;
    if ($c) { echo "  ok   $et\n"; } else { $fallos++; echo "  FALLA $et\n"; }
}

echo "gaia_cuantizar (centro redondea, radio/mag redondean ↑):\n";
// centro: 56.7503 -> 56.75 (paso 0.001);  radio 0.357 -> 0.36 (↑ 0.01);  mag 16.2 -> 16.5 (↑ 0.5)
eq(gaia_cuantizar(56.7503, 24.1149, 0.357, 16.2), [56.75, 24.115, 0.36, 16.5], 'redondeos básicos');
// idempotencia: cuantizar dos veces da lo mismo
$q1 = gaia_cuantizar(56.7503, 24.1149, 0.357, 16.2);
eq(gaia_cuantizar($q1[0], $q1[1], $q1[2], $q1[3]), $q1, 'idempotente');
// dos centros muy cercanos caen en la misma celda (mejora aciertos)
eq(gaia_cuantizar(56.7501, 24.1149, 0.36, 16.5), gaia_cuantizar(56.7504, 24.1151, 0.36, 16.5), 'centros vecinos → misma celda');
// radio se redondea HACIA ARRIBA (superconjunto), nunca hacia abajo
$q = gaia_cuantizar(10.0, 10.0, 0.351, 16.0);
ok($q[2] >= 0.351, 'radio cuantizado ≥ radio pedido (superconjunto)');
ok($q[3] >= 16.0,  'mag cuantizada ≥ mag pedida (superconjunto)');

echo "gaia_clave (determinista y sensible):\n";
eq(gaia_clave(56.75, 24.115, 0.36, 16.5), gaia_clave(56.75, 24.115, 0.36, 16.5), 'misma entrada → misma clave');
ok(gaia_clave(56.75, 24.115, 0.36, 16.5) !== gaia_clave(56.76, 24.115, 0.36, 16.5), 'entradas distintas → claves distintas');

echo "estrategia por régimen de densidad (sonda sin ORDER BY + repliegue seguro):\n";
// La SONDA no ordena (el coste medido del TAP es el ORDER BY) y usa el techo
// computacional, no el TOP físico-histórico de 40000.
['cds' => $cds_sonda, 'gavo' => $gavo_sonda] = gaia_consultas(56.75, 24.115, 0.36, 16.5, false);
ok(stripos($cds_sonda, 'ORDER BY') === false, 'sonda CDS sin ORDER BY');
ok(stripos($gavo_sonda, 'ORDER BY') === false, 'sonda GAVO sin ORDER BY');
ok(strpos($cds_sonda, 'TOP ' . GAIA_TECHO_FILAS) !== false, 'sonda CDS con TOP = techo computacional');
// La consulta SEGURA es la histórica: ORDER BY + TOP 40000 (campos densos).
['cds' => $cds_segura, 'gavo' => $gavo_segura] = gaia_consultas(56.75, 24.115, 0.36, 16.5, true);
ok(stripos($cds_segura, 'ORDER BY Gmag') !== false, 'segura CDS conserva ORDER BY Gmag');
ok(strpos($cds_segura, 'TOP ' . GAIA_MAX_ROWS) !== false, 'segura CDS conserva TOP 40000');
ok(stripos($gavo_segura, 'ORDER BY phot_g_mean_mag') !== false, 'segura GAVO conserva ORDER BY');
// Equivalencia del conjunto cuando no hay truncamiento: mismo WHERE exacto.
$where = static fn(string $q): string => preg_replace('/\s*ORDER BY.*$/i', '', substr($q, stripos($q, 'WHERE')));
eq($where($cds_sonda), $where($cds_segura), 'sonda y segura CDS comparten WHERE (mismo conjunto físico)');
eq($where($gavo_sonda), $where($gavo_segura), 'sonda y segura GAVO comparten WHERE');
// La URL de la sonda fija MAXREC: si el servidor recorta, que sea detectable.
$url_sonda = gaia_proveedores_en_orden(56.75, 24.115, 0.36, 16.5, false)['cds'];
ok(stripos($url_sonda, 'MAXREC=' . GAIA_TECHO_FILAS) !== false, 'URL de sonda lleva MAXREC = techo');

echo "gaia_truncada (tocar el techo = truncamiento posible):\n";
// ARI no responde con MAXREC ≥ 199 999 y sí con 175 000 (#679, #691).
eq(GAIA_TECHO_FILAS, 175000, 'techo = 175 000, por debajo del cuelgue de ARI');
foreach (gaia_proveedores_en_orden(56.75, 24.115, 0.36, 16.5, false) as $u) {
    ok(preg_match('/MAXREC=(\d+)/', $u, $m) && (int) $m[1] < 199999, 'MAXREC de la sonda < 199 999: ' . parse_url($u, PHP_URL_HOST));
}
ok(gaia_truncada(175000), '175 000 filas (el techo exacto) → truncada');
ok(!gaia_truncada(174999), '174 999 filas → completa');
ok(gaia_truncada(GAIA_TECHO_FILAS), 'filas == techo → truncada');
ok(gaia_truncada(GAIA_TECHO_FILAS + 1), 'filas > techo → truncada');
ok(!gaia_truncada(GAIA_TECHO_FILAS - 1), 'filas < techo → completa');

echo "gaia_num_filas (conteo del JSON del TAP):\n";
eq(gaia_num_filas('{"metadata":[],"data":[[1,2],[3,4],[5,6]]}'), 3, 'cuenta filas de data');
eq(gaia_num_filas('{"metadata":[],"data":[]}'), 0, 'campo vacío → 0');
eq(gaia_num_filas('esto no es json'), null, 'JSON inválido → null');
eq(gaia_num_filas('{"otro":1}'), null, 'sin data → null');

echo "fondo agregado de la banda truncada (campos densos, ADR 0014 fase 2):\n";
// Consulta de momentos: sin ORDER BY, sobre la banda (corte, mag] exacta.
['cds' => $agg_cds, 'gavo' => $agg_gavo] = gaia_fondo_consultas(268.447, -34.841, 0.89, 19.5, 15.175478);
ok(stripos($agg_cds, 'ORDER BY') === false, 'agregado CDS sin ORDER BY');
ok(strpos($agg_cds, 'Gmag>15.175478') !== false && strpos($agg_cds, 'Gmag<=19.5') !== false,
    'agregado CDS acota la banda (corte, mag] — sin solape con las filas servidas');
ok(stripos($agg_cds, 'SUM(POWER(10,-0.4*Gmag))') !== false, 'agregado CDS suma el flujo G');
ok(stripos($agg_gavo, 'phot_g_mean_mag>15.175478') !== false, 'agregado GAVO acota la banda');

echo "gaia_corte (magnitud de la última estrella servida):\n";
eq(gaia_corte('{"data":[[1,2,10.5],[1,2,15.2],[1,2,12.0]]}'), 15.2, 'corte = Gmag máxima de data');
eq(gaia_corte('{"data":[]}'), null, 'sin filas → null');
eq(gaia_corte('no json'), null, 'JSON inválido → null');

echo "gaia_mezclar_fondo (inyección pura de los momentos):\n";
$json_seguro = '{"metadata":[],"data":[[1,2,15.2]]}';
$fila = [1702342, 0.1300, 3.23e-8];
$con = gaia_mezclar_fondo($json_seguro, $fila, 15.2, 0.89, 19.5);
$dec = json_decode($con, true);
ok(isset($dec['fondo']), 'añade la clave fondo');
eq($dec['fondo']['n'], 1702342, 'n de la banda');
eq($dec['fondo']['corte'], 15.2, 'corte de la banda');
eq($dec['fondo']['rad'], 0.89, 'radio del círculo agregado');
ok(abs($dec['fondo']['flujo'] - 0.1300) < 1e-9, 'flujo G de la banda');
eq($dec['data'], [[1, 2, 15.2]], 'data intacta (no duplica ni pierde filas)');
// Guardas: sin banda (corte ≥ mag) o momentos inválidos → respuesta intacta.
eq(gaia_mezclar_fondo($json_seguro, $fila, 19.5, 0.89, 19.5), $json_seguro, 'corte ≥ mag → sin fondo');
eq(gaia_mezclar_fondo($json_seguro, null, 15.2, 0.89, 19.5), $json_seguro, 'agregado fallido → respuesta intacta');
eq(gaia_mezclar_fondo($json_seguro, [0, 0.0, 0.0], 15.2, 0.89, 19.5), $json_seguro, 'banda vacía → sin fondo');

echo "velo espacial por celdas (ADR 0029):\n";
// La consulta agrupa por celda, sin ORDER BY, misma banda que el escalar.
['cds' => $esp_cds, 'gavo' => $esp_gavo] = gaia_espacial_consultas(268.447, -34.841, 0.89, 19.5, 15.175478, 8);
ok(stripos($esp_cds, 'ORDER BY') === false, 'espacial CDS sin ORDER BY');
ok(stripos($esp_cds, 'GROUP BY rx, dy') !== false, 'espacial CDS agrupa por celda');
ok(strpos($esp_cds, 'FLOOR(RA_ICRS*8)') !== false, 'espacial CDS granularidad N=8');
ok(strpos($esp_cds, 'Gmag>15.175478') !== false && strpos($esp_cds, 'Gmag<=19.5') !== false,
    'espacial CDS acota la banda (corte, mag] — misma que el escalar');
ok(strpos($esp_gavo, 'FLOOR(ra*8)') !== false, 'espacial GAVO granularidad N=8');

// gaia_mezclar_espacial: inyección pura + listón L1 con datos sintéticos.
// Celdas que suman exactamente el flujo escalar de `$con` (0,1300).
$esp_json = '{"metadata":[],"data":[[2142,-280,2,0.08,0.004],[2143,-280,3,0.05,0.002]]}';
$con_esp = gaia_mezclar_espacial($con, $esp_json, 8);
$dec_esp = json_decode($con_esp, true);
ok(isset($dec_esp['fondo']['espacial']), 'añade fondo.espacial');
eq($dec_esp['fondo']['espacial']['N'], 8, 'granularidad N=8');
eq(count($dec_esp['fondo']['espacial']['celdas']), 2, 'celdas inyectadas');
eq($dec_esp['fondo']['espacial']['celdas'][0], [2142, -280, 2, 0.08, 0.004], 'celda intacta (rx,dy,n,flujo,m2)');
$suma = 0.0;
foreach ($dec_esp['fondo']['espacial']['celdas'] as $c) { $suma += $c[3]; }
ok(abs($suma - $dec_esp['fondo']['flujo']) < 1e-12, 'L1: Σ flujo(celdas) == flujo escalar (' . $suma . ')');
// Guardas: sin espacial / sin celdas / sin fondo → intacta.
eq(gaia_mezclar_espacial($json_seguro, null, 8), $json_seguro, 'sin espacial → intacta');
eq(gaia_mezclar_espacial($json_seguro, '{"data":[]}', 8), $json_seguro, 'sin celdas → intacta');
eq(gaia_mezclar_espacial('{"data":[[1,2,15.2]]}', $esp_json, 8), '{"data":[[1,2,15.2]]}', 'sin fondo → intacta');

echo "log de aciertos — línea (pura):\n";
$l = cache_lru_log_linea(1758412345.6789, 'abc123', 'hit', null, 8192, 3.14159);
ok(substr($l, -1) === "\n", 'la línea acaba en salto (append de una línea por petición)');
$d = json_decode(trim($l), true);
eq($d['estado'], 'hit', 'estado en la línea');
eq($d['clave'], 'abc123', 'clave en la línea');
eq($d['bytes'], 8192, 'bytes servidos');
eq($d['ms'], 3.1, 'ms redondeados a una décima');
eq($d['etapa'], null, 'sin etapa en un acierto');
eq($d['t'], 1758412345.679, 't redondeado a ms');
// Un 304 no sirve cuerpo.
$d304 = json_decode(trim(cache_lru_log_linea(1.0, 'k', '304', null, 0, 0.4)), true);
eq($d304['estado'], '304', 'estado 304');
eq($d304['bytes'], 0, '304 → bytes 0');
// Un fallo lleva la etapa de adquisición.
eq(json_decode(trim(cache_lru_log_linea(1.0, 'k', 'miss', 'sonda', 10, 900.0)), true)['etapa'], 'sonda', 'fallo resuelto por la sonda');
eq(json_decode(trim(cache_lru_log_linea(1.0, 'k', 'miss', 'async', 10, 900.0)), true)['etapa'], 'async', 'fallo que tuvo que ir al job asíncrono');
// #429: la traza dice qué proveedor respondió y cuánto costó cada intento.
eq($d['traza'], null, 'sin traza en un acierto (no fue al TAP)');
$traza = [['sonda', 'cds', 0, 55012.3], ['sonda', 'gavo', 200, 702.1]];
eq(json_decode(trim(cache_lru_log_linea(1.0, 'k', 'miss', 'sonda', 10, 55800.0, $traza)), true)['traza'], $traza,
    'traza de un fallo: CDS agota el plazo, GAVO responde');

echo "gaia_proveedor (por host):\n";
$u = gaia_proveedores_en_orden(10.0, 20.0, 0.5, 16.0, false);
eq(array_map('gaia_proveedor', $u), array_combine(array_keys($u), array_keys($u)), 'cada URL de la sonda es del proveedor que la nombra');
eq(array_keys($u), ['ari', 'esa', 'gavo', 'cds'], 'la sonda pide a los cuatro: ARI (#697), ESA (#692), GAVO y CDS');
eq(gaia_proveedor('https://otro.example.org/tap/sync'), 'otro.example.org', 'host desconocido → el host tal cual');
// #744: ESA y ARI por host exacto, también ahora que el patrón vive en GAIA_PROVEEDORES.
foreach (['https://xgea.esac.esa.int/x', 'https://gea.esac.esa.int.evil.org/x', "https://gea.esac.esa.int\n/x", 'https://gaia.ari.uni-heidelberg.de.evil.org/x'] as $falso_host) {
    ok(!in_array(gaia_proveedor($falso_host), ['esa', 'ari'], true), 'host parecido no es ESA ni ARI: ' . json_encode($falso_host));
}
eq(gaia_timeout('otro.example.org'), GAIA_REQUEST_TIMEOUT, 'proveedor desconocido → plazo general, sin aviso');
// #744: la cookie de la cuenta (gaia_red) solo en la cadena de ESA; su TAP síncrono es anónimo.
ok(!gaia_lleva_cookie(gaia_proveedores_en_orden(10.0, 20.0, 0.5, 16.0, false)['esa']), 'cookie: sonda de ESA, no');
foreach (['', '/E1/phase', '/E1/results/result'] as $resto) {
    ok(gaia_lleva_cookie(GAIA_PROVEEDORES['esa']['async'] . $resto), "cookie: cadena de ESA ($resto), sí");
}
foreach ([GAIA_PROVEEDORES['gavo']['async'] . '/J1/phase', 'https://dc.g-vo.org/x/phase', $u['ari'], $u['gavo'], $u['cds'], 'https://otro.example.org/x'] as $url) {
    ok(!gaia_lleva_cookie($url), 'cookie: nunca fuera de ESA: ' . parse_url($url, PHP_URL_HOST));
}

// #429: en la sonda GAVO va antes que CDS; no se quita ninguno.
$provs = [];
foreach (gaia_proveedores_en_orden(10.0, 20.0, 0.5, 16.0, false) as $u) { $provs[] = gaia_proveedor($u); }
eq(array_values(array_diff($provs, ['esa', 'ari'])), ['gavo', 'cds'], 'sonda: GAVO antes que CDS');
/* El cliente lee por posición: ra, dec, G, BP-RP en ese orden, en la sonda y
   en la segura. ESA y ARI añaden la marca de astrometría (#623,
   `astrometric_params_solved`: 3 = 2p, 31 = 5p, 95 = 6p). CDS NO la pide: su
   nombre en el TAP de VizieR (`Solved`) no se pudo comprobar (TAP apagado por
   el incidente del CDS, 2026-11), y una columna desconocida tumbaría el
   respaldo entero. Sus filas llegan sin marca: «se desconoce» (AC1 de #623). */
foreach ([false => 'sonda', true => 'segura'] as $segura => $modo) {
    ['cds' => $cds_q, 'gavo' => $gavo_q, 'esa' => $esa_q] = gaia_consultas(10.0, 20.0, 0.5, 16.0, (bool) $segura);
    ok(preg_match('/^SELECT TOP \d+ RA_ICRS, DE_ICRS, Gmag, "BP-RP" FROM/', $cds_q) === 1, "$modo CDS: ra, dec, G, BP-RP, sin marca");
    ok(stripos($cds_q, 'Solved') === false, "$modo CDS: no pide Solved (sin comprobar en el TAP)");
    ok(preg_match('/^SELECT TOP \d+ ra,dec,phot_g_mean_mag,phot_bp_mean_mag-phot_rp_mean_mag AS bprp FROM gaia\.dr4lite/', $gavo_q) === 1,
        "$modo GAVO: ra, dec, G, BP-RP, sin marca (gaia.dr4lite no la trae, #870)");
    // DR4 llama `astrometric_params` a la marca (mismos códigos 3/31/95, medido en M13 el 2026-12-04).
    ok(preg_match('/^SELECT TOP \d+ ra,dec,phot_g_mean_mag,phot_bp_mean_mag-phot_rp_mean_mag AS bprp,astrometric_params AS astrometric_params_solved,ipd_gof_harmonic_amplitude FROM gaiadr4\.gaia_source/', $esa_q) === 1,
        "$modo ESA: las 4 de GAVO, la marca y la asimetría de la imagen, en ese orden (#681, #898)");
}

echo "campos densos por TAP asíncrono (#505):\n";
// El job lo crea dc.zah… pero vive en dc.g-vo.org: también es GAVO en la traza.
eq(gaia_proveedor('https://dc.g-vo.org/__system__/tap/run/async/pji8zt1g/phase'), 'gavo', 'host del job UWS → gavo');
// El 500 de GAVO por su límite síncrono corta el failover: CDS tampoco termina.
$plazo = '<INFO name="QUERY_STATUS" value="ERROR">Query timed out (took too long). Use TAP\'s async mode</INFO>';
ok(gaia_es_plazo_sync(500, $plazo), '500 «Query timed out» → límite síncrono');
ok(!gaia_es_plazo_sync(500, 'Internal error'), '500 de otra cosa → no corta el failover');
ok(!gaia_es_plazo_sync(200, $plazo), 'un 2xx nunca es plazo agotado');
ok(!gaia_es_plazo_sync(0, ''), 'sin respuesta (red) → no corta el failover');
// La segura síncrona va GAVO primero: la única densa que terminó en producción
// la sirvió GAVO en 16 s, y CDS colgado costaría 55 s antes del 202.
$provs = [];
foreach (gaia_proveedores_en_orden(10.0, 20.0, 0.5, 16.0, true) as $u) { $provs[] = gaia_proveedor($u); }
eq($provs, ['gavo', 'cds'], 'segura síncrona: GAVO primero, CDS de failover');

echo "ESA, proveedor DR4 de la sonda (#692, #681):\n";
$provs = [];
foreach (gaia_proveedores_en_orden(10.0, 20.0, 0.5, 16.0, false) as $u) { $provs[] = gaia_proveedor($u); }
eq($provs, ['ari', 'esa', 'gavo', 'cds'], 'sonda: ARI, ESA y GAVO (DR4) y luego CDS (DR3) (#681, #697, #870)');
// AC1 de #692: la URL fijada, para que no vuelva ARI ni cambie el endpoint sin querer.
ok(str_starts_with(gaia_proveedores_en_orden(10.0, 20.0, 0.5, 16.0, false)['esa'], 'https://gea.esac.esa.int/tap-server/tap/sync?'), 'ESA: TAP síncrono de ESA');
eq(gaia_proveedor('https://gea.esac.esa.int/tap-server/tap/sync?QUERY=x'), 'esa', 'host de ESA → esa');
eq(gaia_proveedor('https://dc.zah.uni-heidelberg.de/tap/sync'), 'gavo', 'GAVO sigue siendo gavo');
// Misma consulta que GAVO salvo la tabla y la marca, que GAVO no trae: mismo WHERE, mismas columnas y orden.
['gavo' => $gavo_q, 'esa' => $esa_q] = gaia_consultas(10.0, 20.0, 0.5, 16.0, false, 15.0, [10.1, 20.1, 0.01]);
eq($esa_q, str_replace(' AS bprp FROM gaia.dr4lite', ' AS bprp,astrometric_params AS astrometric_params_solved,ipd_gof_harmonic_amplitude FROM gaiadr4.gaia_source', $gavo_q),
    'consulta ESA = la de GAVO sobre gaiadr4.gaia_source');
ok(stripos(gaia_proveedores_en_orden(10.0, 20.0, 0.5, 16.0, false)['esa'], 'MAXREC=' . GAIA_TECHO_FILAS) !== false, 'URL de ESA lleva MAXREC = techo');
// Tras el 500 de plazo de GAVO solo seguiría ESA, que ya va primero: CDS tampoco termina (#505).
$cola = gaia_proveedores_en_orden(10.0, 20.0, 0.5, 16.0, false);
eq(gaia_tras_plazo([$cola['cds']]), [], 'tras el plazo de GAVO: no queda nadie (ARI y ESA ya se probaron)');
eq(array_map('gaia_proveedor', gaia_tras_plazo($cola)), ['esa'], 'gaia_tras_plazo conserva a ESA si sigue en la cola');
eq(gaia_tras_plazo([gaia_proveedores_en_orden(10.0, 20.0, 0.5, 16.0, true)['cds']]), [], 'segura: tras el plazo no queda nadie (como antes)');
eq(gaia_timeout('esa'), GAIA_ESA_TIMEOUT, 'ESA con su plazo corto');
eq(gaia_timeout('gavo'), GAIA_REQUEST_TIMEOUT, 'GAVO con el plazo de siempre');
ok(GAIA_ESA_TIMEOUT < GAIA_REQUEST_TIMEOUT, 'el plazo de ESA es menor que el general');
// ESA devuelve filas posicionales (comprobado 2026-12-04): pasan tal cual.
$esa_json = '{"metadata":[{"name":"ra"},{"name":"dec"},{"name":"phot_g_mean_mag"},{"name":"bprp"},{"name":"astrometric_params_solved"},{"name":"ipd_gof_harmonic_amplitude"}],'
    . '"data":[[193.3,27.9,19.1,0.5,95,0.02],[193.6,27.1,18.2,null,3,null]]}';
$pos = json_decode((string) gaia_filas_posicionales($esa_json), true);
eq($pos['data'], [[193.3, 27.9, 19.1, 0.5, 95, 0.02], [193.6, 27.1, 18.2, null, 3, null]], 'filas posicionales → sin tocar, los nulos se conservan');
eq(gaia_corte((string) gaia_filas_posicionales($esa_json)), 19.1, 'gaia_corte lee la respuesta');
// Filas objeto (como servía ARI): se ordenan por metadata.
$obj = '{"metadata":[{"name":"ra"},{"name":"dec"},{"name":"phot_g_mean_mag"},{"name":"bprp"}],'
    . '"data":[{"phot_g_mean_mag":19.1,"dec":27.9,"ra":193.3}]}';
eq(json_decode((string) gaia_filas_posicionales($obj), true)['data'], [[193.3, 27.9, 19.1, null]],
    'filas objeto desordenadas o incompletas → orden de metadata, la que falta a null');
eq(gaia_num_filas((string) gaia_filas_posicionales('{"metadata":[],"data":[]}')), 0, 'campo vacío → 0 filas');
eq(gaia_filas_posicionales('<html>mantenimiento</html>'), null, 'no JSON → null (cuenta como fallo del proveedor)');
eq(gaia_filas_posicionales('{"otro":1}'), null, 'sin data → null');

echo "failover de la sonda: ESA y GAVO (DR4), CDS (DR3) detrás (#692, #681, #870):\n";
$GAVO_PLAZO = [500, '<INFO name="QUERY_STATUS" value="ERROR">Query timed out (took too long). Use TAP\'s async mode</INFO>'];
$ESA_OK = [200, $esa_json];
$GAVO_OK = [200, '{"metadata":[],"data":[[1,2,3,4,31]]}'];
$falso = static function (array $resp, array &$pedidas): callable {
    return static function (string $url, int $timeout) use ($resp, &$pedidas): array {
        $p = gaia_proveedor($url);
        $pedidas[] = [$p, $timeout];
        return $resp[$p] ?? [0, false];
    };
};
// Sin ARI (#697), que va delante: así se ve lo que pasa cuando ARI ya falló.
$cola = array_diff_key(gaia_proveedores_en_orden(161.0, -59.9, 0.36, 20.0, false), ['ari' => 0]);
// ESA responde: sirve DR4 y no se pregunta a nadie más.
$GLOBALS['cache_lru_traza'] = []; $pedidas = [];
$r = gaia_fetch_urls($cola, 'sonda', true, $falso(['esa' => $ESA_OK, 'gavo' => $GAVO_OK], $pedidas));
eq(array_column($pedidas, 0), ['esa'], 'ESA responde → solo ESA');
eq($pedidas[0][1], GAIA_ESA_TIMEOUT, 'ESA se pide con su plazo');
eq(json_decode((string) $r, true)['data'][0], [193.3, 27.9, 19.1, 0.5, 95, 0.02], 'sirve la respuesta de ESA');
eq(json_decode((string) $r, true)['release'], 'dr4', 'la respuesta de ESA va anotada como DR4');
eq(array_column($GLOBALS['cache_lru_traza'], 1), ['esa'], 'la traza anota esa');
// ESA con 429 «cola llena» (7 de 10 el 2026-12-02): GAVO responde con DR4, anotado.
$pedidas = [];
$r = gaia_fetch_urls($cola, 'sonda', true, $falso(['esa' => [429, 'cola llena'], 'gavo' => $GAVO_OK], $pedidas));
eq(array_column($pedidas, 0), ['esa', 'gavo'], 'ESA 429 → GAVO');
eq(json_decode((string) $r, true)['release'], 'dr4', 'la respuesta de GAVO va anotada como DR4');
eq(json_decode((string) $r, true)['data'], [[1, 2, 3, 4, 31]], 'GAVO: datos intactos tras anotar');
// ESA con 200 que no es TAP (página de mantenimiento) y GAVO caído: CDS, DR3.
$pedidas = [];
$r = gaia_fetch_urls($cola, 'sonda', true, $falso(['esa' => [200, '<html>mantenimiento</html>'], 'cds' => [200, '{"data":[[1,2,3,4]]}']], $pedidas));
eq(array_column($pedidas, 0), ['esa', 'gavo', 'cds'], 'ESA con HTML, GAVO sin respuesta → CDS');
eq(json_decode((string) $r, true), ['release' => 'dr3', 'data' => [[1, 2, 3, 4]]], 'sirve CDS anotado como DR3');
// ESA colgado y plazo de GAVO: null, sin probar CDS (#505).
$pedidas = [];
eq(gaia_fetch_urls($cola, 'sonda', true, $falso(['gavo' => $GAVO_PLAZO], $pedidas)), null, 'nadie termina → null');
eq(array_column($pedidas, 0), ['esa', 'gavo'], 'nadie termina: CDS no se prueba');
// Un 500 «timed out» de ESA no corta el failover: GAVO aún puede terminar (#681).
$pedidas = [];
$r = gaia_fetch_urls($cola, 'sonda', true, $falso(['esa' => $GAVO_PLAZO, 'gavo' => $GAVO_OK], $pedidas));
eq(array_column($pedidas, 0), ['esa', 'gavo'], 'plazo de ESA → se prueba GAVO');
eq(json_decode((string) $r, true)['release'], 'dr4', 'plazo de ESA → sirve GAVO en DR4');
// La segura no lleva ESA: tras el plazo no queda nadie (como antes de #629).
$pedidas = [];
gaia_fetch_urls(gaia_proveedores_en_orden(161.0, -59.9, 0.36, 20.0, true), 'segura', true, $falso(['gavo' => $GAVO_PLAZO], $pedidas));
eq(array_column($pedidas, 0), ['gavo'], 'segura: plazo de GAVO corta, como antes');

echo "ARI, primer proveedor DR4 de la sonda (#697):\n";
$u = gaia_proveedores_en_orden(10.0, 20.0, 0.5, 16.0, false);
ok(str_starts_with($u['ari'], 'https://gaia.ari.uni-heidelberg.de/tap/sync?'), 'ARI: TAP síncrono de ARI');
eq(gaia_proveedor($u['ari']), 'ari', 'host de ARI → ari, no gavo (los dos son uni-heidelberg.de)');
ok(stripos($u['ari'], 'MAXREC=' . GAIA_TECHO_FILAS) !== false, 'URL de ARI lleva MAXREC = techo (175 000, #691)');
// AC1: ARI no tiene astrometric_params_solved (400 «Unknown column», #691); pide la de DR4 renombrada.
parse_str((string) parse_url($u['ari'], PHP_URL_QUERY), $qs);
eq($qs['QUERY'], gaia_consultas(10.0, 20.0, 0.5, 16.0, false)['esa'], 'ARI lleva la misma consulta que ESA');
ok(str_contains($qs['QUERY'], 'astrometric_params AS astrometric_params_solved,ipd_gof_harmonic_amplitude FROM gaiadr4.gaia_source'), 'ARI: marca DR4 renombrada, sin columna desconocida');
$tabla = static fn(string $p): array => array_intersect_key(GAIA_PROVEEDORES[$p], GAIA_DR4);
eq([$tabla('ari'), $tabla('esa')], [GAIA_DR4, GAIA_DR4], 'ARI y ESA: misma tabla, release y marca');
ok(!str_contains(implode(' ', gaia_proveedores_en_orden(10.0, 20.0, 0.5, 16.0, true)), 'gaia.ari'), 'la segura no lleva ARI (ORDER BY sin medir)');
eq(gaia_timeout('ari'), GAIA_ARI_TIMEOUT, 'ARI con su plazo propio');
ok(GAIA_ARI_TIMEOUT < GAIA_REQUEST_TIMEOUT, 'el plazo de ARI es menor que el general');
// ARI devuelve filas objeto (comprobado 2026-12-08); el proxy las pasa a posicionales.
$ARI_OK = [200, '{"metadata":[{"name":"ra"},{"name":"dec"},{"name":"phot_g_mean_mag"},{"name":"bprp"},{"name":"astrometric_params_solved"}],'
    . '"data":[{"ra":250.39,"dec":36.43,"phot_g_mean_mag":17.9,"bprp":null,"astrometric_params_solved":95}]}'];
$colaA = gaia_proveedores_en_orden(161.0, -59.9, 0.36, 20.0, false);
$GLOBALS['cache_lru_traza'] = []; $pedidas = [];
$r = gaia_fetch_urls($colaA, 'sonda', true, $falso(['ari' => $ARI_OK, 'esa' => $ESA_OK], $pedidas));
eq($pedidas, [['ari', GAIA_ARI_TIMEOUT]], 'ARI responde → solo ARI, con su plazo');
eq(json_decode((string) $r, true)['data'], [[250.39, 36.43, 17.9, null, 95]], 'ARI: filas objeto → posicionales, marca 5/6p conservada');
eq(json_decode((string) $r, true)['release'], 'dr4', 'la respuesta de ARI va anotada como DR4');
eq(gaia_release_de((string) $r), GAIA_RELEASE, 'ARI cachea con la release DR4: no queda provisional');
eq(array_column($GLOBALS['cache_lru_traza'], 1), ['ari'], 'la traza anota ari');
// AC3: ARI cuelga (plazo de curl) o da HTML → ESA, sigue en DR4.
foreach (['colgado' => [0, false], 'HTML' => [200, '<html>mantenimiento</html>'], '500 de plazo' => $GAVO_PLAZO] as $caso => $resp) {
    $pedidas = [];
    $r = gaia_fetch_urls($colaA, 'sonda', true, $falso(['ari' => $resp, 'esa' => $ESA_OK], $pedidas));
    eq(array_column($pedidas, 0), ['ari', 'esa'], "ARI $caso → ESA");
    eq(json_decode((string) $r, true)['release'], 'dr4', "ARI $caso → ESA sirve DR4");
}
// Todos caídos: se prueban los cuatro en orden ARI → ESA → GAVO → CDS (un cuelgue de ARI no corta el failover).
$pedidas = [];
$r = gaia_fetch_urls($colaA, 'sonda', true, $falso(['ari' => [0, false], 'esa' => [429, 'cola llena'], 'gavo' => [0, false], 'cds' => [0, false]], $pedidas));
eq([array_column($pedidas, 0), $r], [['ari', 'esa', 'gavo', 'cds'], null], 'todos caídos → se prueban los cuatro, null');

echo "release DR4 (#681):\n";
eq(GAIA_RELEASE, 'dr4', 'la release que pide el proxy es DR4');
eq(array_map(static fn($t) => $t['release'], GAIA_PROVEEDORES), ['aip' => 'dr4', 'ari' => 'dr4', 'esa' => 'dr4', 'gavo' => 'dr4', 'cds' => 'dr3'],
    'DR4 en AIP (#726), ESA, ARI (#697) y GAVO (#870); CDS (caído, sin comprobar) sigue en DR3 (#679)');
// AC1: cada tabla escrita una sola vez en el código del proxy (en GAIA_PROVEEDORES).
$fuente = (string) file_get_contents(__DIR__ . '/../simulador_ocular/gaia_proxy.php');
foreach (["'gaia.dr4lite'", "'\"I/355/gaiadr3\"'", "'gaiadr4.gaia_source'"] as $lit) {
    eq(substr_count($fuente, $lit), 1, "tabla $lit: un único sitio");
}
ok(preg_match('/FROM (gaia\.dr[34]lite|"I\/355|gaiadr[34]\.)/', $fuente) === 0, 'ninguna consulta lleva la tabla escrita a mano');
eq(gaia_anotar_release('{"data":[]}', 'gavo'), '{"release":"dr4","data":[]}', 'anotar: clave release delante');
eq(gaia_anotar_release('<html>', 'gavo'), '<html>', 'anotar: lo que no es objeto JSON pasa tal cual');
eq(gaia_anotar_release('{"data":[]}', 'otro.example.org'), '{"data":[]}', 'anotar: proveedor desconocido → sin anotar');
// La cadena asíncrona vive en GAVO: su respuesta final es DR4 (#870).
$fin = gaia_cadena_avance(['paso' => 'datos', 'n' => 1, 'b' => null], '{"data":[[1,2,3,4,31]]}', 0.5, 16.0);
// Spec de #681 (revisión): una sonda en DR3 por fallo de ESA no se queda para siempre.
eq(gaia_release_de(gaia_anotar_release('{"data":[]}', 'cds')), 'dr3', 'release_de lee la anotación DR3');
eq(gaia_release_de(gaia_anotar_release('{"data":[]}', 'esa')), 'dr4', 'release_de lee la anotación DR4');
eq(gaia_release_de('{"data":[]}'), null, 'sin anotar (caché vieja) → null');
eq(gaia_ruta_provisional('abc'), substr(gaia_ruta_job('abc'), 0, -4) . '.provisional', 'la marca provisional va junto a la entrada');
ok(!gaia_provisional_caducada(GAIA_PROVISIONAL_TTL - 1), 'provisional reciente → se sirve');
ok(gaia_provisional_caducada(GAIA_PROVISIONAL_TTL), 'provisional pasado el plazo → se vuelve a pedir');
// #898: GAVO contesta en DR4 pero sin la asimetría de imagen. A la primera petición caduca; la cadena densa, no.
$conAsim = '{"release":"dr4","metadata":[{"name":"ra"},{"name":"ipd_gof_harmonic_amplitude"}],"data":[]}';
$sinAsim = '{"release":"dr4","metadata":[{"name":"ra"}],"data":[]}';
$cds = '{"release":"dr3","metadata":[{"name":"ra"}],"data":[]}';
ok(!gaia_es_provisional($conAsim, true), 'sonda DR4 con ipd_gof_harmonic_amplitude → no caduca');
ok(gaia_es_provisional($sinAsim, true), 'sonda DR4 sin la columna (GAVO) → caduca');
ok(!gaia_es_provisional($sinAsim, false), 'cadena DR4 sin la columna → no caduca: hasta 175.000 filas al día');
ok(gaia_es_provisional($cds, false) && gaia_es_provisional($cds, true), 'DR3 (CDS) → caduca siempre');
gaia_purgar_provisional('../../etc/passwd');   // no es una clave: no toca nada ni lanza
ok(true, 'purgar con algo que no es clave sha1 → no hace nada');
eq(json_decode($fin['listo'], true)['release'], 'dr4', 'cadena asíncrona (GAVO) → anotada DR4');

echo "cadena asíncrona de un campo denso (#505): histograma → espacial → datos:\n";
/* Ningún paso lleva ORDER BY: la segura ordenada no terminó ni en 2 h de job
   (M7, 2026-10-24). El corte sale del histograma, y los tres pasos usan la
   MISMA expresión de celda, FLOOR(G·100), así que la partición es exacta. */
$h = gaia_cadena_consulta('hist', 268.463, -34.793, 0.89, 19.5, null);
ok(stripos($h, 'ORDER BY') === false && stripos($h, 'GROUP BY g100') !== false, 'histograma: agrupa por centésima de G, sin ORDER BY');
ok(strpos($h, 'FLOOR(phot_g_mean_mag*100) AS g100') !== false, 'histograma: celda FLOOR(G·100)');
ok(strpos($h, 'SUM(POWER(10,-0.4*phot_g_mean_mag))') !== false && strpos($h, 'SUM(POWER(10,-0.8*phot_g_mean_mag))') !== false,
    'histograma: trae los momentos del fondo (flujo y m2) por celda');
ok(strpos($h, 'phot_g_mean_mag<=19.5') !== false, 'histograma: acotado por el mag del cliente');
$d = gaia_cadena_consulta('datos', 268.463, -34.793, 0.89, 19.5, 1520);
ok(stripos($d, 'ORDER BY') === false, 'datos: sin ORDER BY');
ok(strpos($d, 'FLOOR(phot_g_mean_mag*100)<1520') !== false, 'datos: G por debajo de la celda de corte');
ok(preg_match('/^SELECT TOP \d+ ra,dec,phot_g_mean_mag,phot_bp_mean_mag-phot_rp_mean_mag AS bprp FROM/', $d) === 1,
    'datos: mismas 4 columnas y mismo orden que la segura (GAVO, sin marca, #870)');
ok(strpos(gaia_cadena_consulta('datos', 10.0, 20.0, 0.5, 16.0, null), 'FLOOR') === false, 'datos sin corte: todo hasta mag');
$e = gaia_cadena_consulta('espacial', 268.463, -34.793, 0.89, 19.5, 1520);
ok(strpos($e, 'FLOOR(phot_g_mean_mag*100)>=1520') !== false && strpos($e, 'GROUP BY rx, dy') !== false,
    'espacial: la banda desde la celda de corte, por celdas del cielo');
ok(strpos($e, 'FLOOR(ra*' . GAIA_ESPACIAL_N . ')') !== false, 'espacial: granularidad GAIA_ESPACIAL_N');
$p = gaia_job_parametros('datos', 268.463, -34.793, 0.89, 19.5, 1520);
eq([$p['REQUEST'], $p['LANG'], $p['FORMAT'], $p['MAXREC']], ['doQuery', 'ADQL', 'json', GAIA_MAX_ROWS], 'job de datos: MAXREC = TOP (el del servidor va vacío)');
eq($p['QUERY'], $d, 'job de datos: su consulta');

// El corte: la celda más alta tal que lo de debajo cabe en el TOP (por la
// máquina de pasos; el tramo de 1900 lleva el cono por encima del techo, sin flujo).
$hist = [[1530, 30000, 3.0e-7, 1e-14], [1510, 25000, 3.5e-7, 2e-14], [1520, 10000, 1.5e-7, 1e-14], [1600, 5000, 0.4e-7, 1e-15]];
$c = gaia_cadena_avance(['paso' => 'hist'], json_encode(['data' => array_merge($hist, [[1900, GAIA_TECHO_FILAS, 0.0, 0.0]])]), 0.89, 19.5)['estado'];
eq($c['b'], 1530, 'corte: 1510+1520 = 35 000 caben, con 1530 ya no');
eq($c['n'], 35000, 'corte: filas que traerá el paso de datos');
eq($c['fondo'][0], 35000 + GAIA_TECHO_FILAS, 'fondo: n = las celdas ≥ corte (1530, 1600 y 1900)');
ok(abs($c['fondo'][1] - 3.4e-7) < 1e-18 && abs($c['fondo'][2] - 1.1e-14) < 1e-26, 'fondo: flujo y m2 exactos, sumados por celda');
$c = gaia_cadena_avance(['paso' => 'hist'], json_encode(['data' => [[1500, 100, 1.0, 1.0], [1700, 200, 1.0, 1.0]]]), 0.5, 16.0)['estado'];
eq([$c['b'], $c['n'], $c['fondo']], [null, 300, null], 'todo cabe en el TOP → sin corte ni fondo');

// La máquina de pasos, pura.
$e0 = ['paso' => 'hist'];
// Más un tramo débil que lleva el cono por encima del techo: solo entonces se corta (#517).
$hjson = json_encode(['data' => array_merge($hist, [[1900, GAIA_TECHO_FILAS, 1.0, 1.0]])]);
$a = gaia_cadena_avance($e0, $hjson, 0.89, 19.5);
eq([$a['lanzar'] ?? null, $a['estado']['b'] ?? null, $a['estado']['n'] ?? null], ['espacial', 1530, 35000], 'hist listo → lanza espacial con el corte');
ok(isset(gaia_cadena_avance($e0, null, 0.89, 19.5)['error']), 'hist en ERROR → 502');
$a2 = gaia_cadena_avance($e0, json_encode(['data' => [[1500, 100, 1.0, 1.0]]]), 0.5, 16.0);
eq([$a2['lanzar'] ?? null, array_key_exists('b', $a2['estado'] ?? []) ? $a2['estado']['b'] : 'x'], ['datos', null], 'campo que cabe → salta el espacial');
$e1 = $a['estado'];
$e1['paso'] = 'espacial';
$a = gaia_cadena_avance($e1, '{"data":[[2147,-279,9,0.1,0.001]]}', 0.89, 19.5);
eq([$a['lanzar'] ?? null, $a['estado']['esp'] ?? null], ['datos', [[2147, -279, 9, 0.1, 0.001]]], 'espacial listo → lanza datos y guarda las celdas');
$a = gaia_cadena_avance($e1, null, 0.89, 19.5);
eq([$a['lanzar'] ?? null, array_key_exists('esp', $a['estado'] ?? []) ? $a['estado']['esp'] : 'x'], ['datos', null], 'espacial en ERROR → sigue sin velo espacial (degradación)');
$e2 = ['paso' => 'datos', 'b' => 1530, 'n' => 2, 'fondo' => [35000, 3.4e-7, 1.1e-14], 'esp' => [[2147, -279, 9, 0.1, 0.001]]];
$fin = gaia_cadena_avance($e2, '{"metadata":[],"data":[[1,2,15.1,0.5],[3,4,15.2,0.6]]}', 0.89, 19.5);
$j = json_decode($fin['listo'] ?? 'null', true);
eq($j['data'] ?? null, [[1, 2, 15.1, 0.5], [3, 4, 15.2, 0.6]], 'datos listos → 200 con las filas tal cual');
eq([$j['fondo']['corte'] ?? null, $j['fondo']['n'] ?? null, $j['fondo']['rad'] ?? null], [15.3, 35000, 0.89], 'fondo con corte = celda/100');
eq($j['fondo']['espacial']['celdas'] ?? null, [[2147, -279, 9, 0.1, 0.001]], 'fondo.espacial con las celdas guardadas');
ok(isset(gaia_cadena_avance($e2, '{"data":[[1,2,15.1,0.5]]}', 0.89, 19.5)['error']), 'filas ≠ las del histograma → error, no truncado silencioso');
ok(isset(gaia_cadena_avance($e2, null, 0.89, 19.5)['error']), 'datos en ERROR → 502');
eq(json_decode(gaia_cadena_avance(['paso' => 'datos', 'b' => null, 'n' => 1], '{"data":[[1,2,15.1,0.5]]}', 0.5, 16.0)['listo'], true),
    ['release' => 'dr4', 'data' => [[1, 2, 15.1, 0.5]]], 'sin corte → sin fondo (anotada DR4, #870)');

/* Salvaguarda de la pista (#517): la pista puede equivocarse (×0,86-1,04 medido
   con la ponderación por área, más en conos pequeños) y puede mandar a la cadena un campo que la sonda traía entero. Si el
   histograma del cono cabe bajo el techo de la sonda, la cadena lo trae entero,
   sin corte ni velo: una pista errónea solo cuesta tiempo, nunca estrellas. */
echo "cadena: un campo que la sonda traería entero no se corta (salvaguarda de la pista):\n";
$hbajo = [];
for ($g = 600; $g < 2000; $g++) { $hbajo[] = [$g, 76, 1e-7, 1e-14]; }   // 106 400 filas
$a = gaia_cadena_avance(['paso' => 'hist'], json_encode(['data' => $hbajo]), 0.89, 20.0);
$valor_o_x = static fn(array $x, string $k) => array_key_exists($k, $x) ? $x[$k] : 'x';
eq([$a['lanzar'] ?? null, $valor_o_x($a['estado'] ?? [], 'b'), $a['estado']['n'] ?? null, $valor_o_x($a['estado'] ?? [], 'fondo')],
    ['datos', null, 106400, null], '106 400 filas (< techo) → datos sin corte, sin espacial ni fondo');
$hjusto = [[1500, GAIA_TECHO_FILAS - 1, 1.0, 1.0]];
eq($valor_o_x(gaia_cadena_avance(['paso' => 'hist'], json_encode(['data' => $hjusto]), 0.89, 20.0)['estado'] ?? [], 'b'), null,
    'techo − 1 → entero (lo mismo que la sonda: solo tocar el techo es truncado)');
$htecho = [[1500, 30000, 1.0, 1.0], [1600, GAIA_TECHO_FILAS - 30000, 1.0, 1.0]];
$a = gaia_cadena_avance(['paso' => 'hist'], json_encode(['data' => $htecho]), 0.89, 20.0);
eq([$a['lanzar'] ?? null, $a['estado']['b'] ?? null, $a['estado']['n'] ?? null], ['espacial', 1600, 30000],
    'en el techo → corte en el TOP de 40 000, como antes');
$dsin = gaia_cadena_consulta('datos', 268.463, -34.793, 0.89, 20.0, null);
ok(strpos($dsin, 'SELECT TOP ' . GAIA_TECHO_FILAS . ' ') === 0, 'datos sin corte: TOP = techo de la sonda');
eq(gaia_job_parametros('datos', 268.463, -34.793, 0.89, 20.0, null)['MAXREC'], GAIA_TECHO_FILAS, 'datos sin corte: MAXREC = techo');
ok(strpos($d, 'SELECT TOP ' . GAIA_MAX_ROWS . ' ') === 0, 'datos con corte: sigue el TOP de 40 000');
// Qué hacer con la fase del job.
eq(gaia_job_decision(200, "COMPLETED\n"), 'listo', 'COMPLETED → recoger');
eq(gaia_job_decision(200, 'EXECUTING'), 'pendiente', 'EXECUTING → 202');
eq(gaia_job_decision(200, 'QUEUED'), 'pendiente', 'QUEUED → 202');
eq(gaia_job_decision(200, 'PENDING'), 'arrancar', 'PENDING (RUN perdido) → reenviar RUN');
eq(gaia_job_decision(200, 'ERROR'), 'error', 'ERROR → 502 y borrar el .job');
eq(gaia_job_decision(200, 'ABORTED'), 'error', 'ABORTED (plazo del job) → error');
eq(gaia_job_decision(200, 'ARCHIVED'), 'error', 'ARCHIVED (resultado ya borrado) → error');
eq(gaia_job_decision(404, ''), 'error', '404 (job destruido, caducado) → error');
eq(gaia_job_decision(503, ''), 'pendiente', '5xx al preguntar la fase → no se borra el job, se vuelve a preguntar');
eq(gaia_job_decision(0, ''), 'pendiente', 'sin respuesta al preguntar la fase → se vuelve a preguntar');
// .job inválido, caducidad, relevo y paso N de 3: por la interface de la Cadena, en test_gaia_regimen.php (#766).

/* #703: la cadena pide Gaia DR4 a ESA y, si ESA no puede seguir, vuelve a
   empezar en GAVO desde el histograma: el corte de un proveedor no vale para otro. */
echo "cadena asíncrona en DR4 (ESA primero, GAVO de relevo, #703):\n";
eq(array_keys(array_filter(GAIA_PROVEEDORES, static fn($d) => isset($d['async']))), ['aip', 'esa', 'gavo'], 'orden de la cadena: AIP, ESA y luego GAVO (#726)');
eq(gaia_proveedor(GAIA_PROVEEDORES['esa']['async']), 'esa', 'la URL async de ESA es de ESA');
eq(gaia_proveedor(GAIA_PROVEEDORES['gavo']['async']), 'gavo', 'la URL async de GAVO es de GAVO');
foreach (['hist' => null, 'espacial' => 1520, 'datos' => 1520] as $paso => $b) {
    $qe = gaia_cadena_consulta($paso, 268.463, -34.793, 0.89, 19.5, $b, 15.0, null, 'esa');
    ok(strpos($qe, 'FROM ' . GAIA_PROVEEDORES['esa']['tabla'] . ' ') !== false && strpos($qe, 'dr4lite') === false, "$paso en ESA: tabla gaiadr4.gaia_source");
    eq(str_replace(GAIA_PROVEEDORES['esa']['tabla'], GAIA_PROVEEDORES['gavo']['tabla'], str_replace(',' . GAIA_PROVEEDORES['esa']['marca'], '', $qe)),
        gaia_cadena_consulta($paso, 268.463, -34.793, 0.89, 19.5, $b, 15.0), "$paso en ESA: misma consulta que en GAVO salvo tabla y marca");
    eq(gaia_job_parametros($paso, 268.463, -34.793, 0.89, 19.5, $b, 15.0, null, 'esa')['QUERY'], $qe, "$paso en ESA: el job lleva la consulta de ESA");
}
ok(strpos(gaia_cadena_consulta('datos', 10.0, 20.0, 0.5, 16.0, null, null, null, 'esa'), 'astrometric_params AS astrometric_params_solved,ipd_gof_harmonic_amplitude FROM') !== false,
    'datos en ESA: la marca y la asimetría (#898), las mismas que en la sonda');
$fin = gaia_cadena_avance(['paso' => 'datos', 'n' => 1, 'b' => null, 'job' => 'https://gea.esac.esa.int/tap-server/tap/async/1-O'], '{"data":[[1,2,15.1,0.5,31]]}', 0.5, 16.0);
eq(json_decode($fin['listo'], true)['release'], 'dr4', 'cadena en ESA → anotada DR4');
$fin = gaia_cadena_avance(['paso' => 'datos', 'n' => 1, 'b' => null, 'job' => 'https://dc.g-vo.org/__system__/tap/run/async/x'], '{"data":[[1,2,15.1,0.5,31]]}', 0.5, 16.0);
eq(json_decode($fin['listo'], true)['release'], 'dr4', 'cadena en GAVO (relevo) → anotada DR4');
ok(GAIA_ESA_ASYNC_TTL < GAIA_ASYNC_TTL, 'el plazo de ESA es más corto que el de GAVO: antes se cae al relevo');
// ESA anónimo aborta los jobs a 60 s: la cadena solo va a ESA con cuenta (#703).
$ini = tempnam(sys_get_temp_dir(), 'esa');
file_put_contents($ini, "usuario=u1\nclave=\"c;2=x\"\n");
eq(gaia_esa_credenciales($ini), ['u1', 'c;2=x'], 'credenciales: usuario y clave del .ini');
file_put_contents($ini, "usuario=u1\n");
eq(gaia_esa_credenciales($ini), null, 'credenciales: sin clave → null');
unlink($ini);
eq(gaia_esa_credenciales($ini), null, 'credenciales: sin fichero → null');
eq(gaia_esa_credenciales(null), null, 'credenciales: sin ruta → null');
ok(gaia_esa_sesion_caducada(GAIA_ESA_SESION_TTL + 1) && !gaia_esa_sesion_caducada(GAIA_ESA_SESION_TTL - 1), 'la sesión de ESA se renueva pasado su plazo');
ok(gaia_esa_sesion_caducada(PHP_INT_MAX), 'sin sesión (edad infinita) → login');
// Revisión de #703: un login fallido no se repite en cada petición (bloquearía la cuenta).
ok(gaia_esa_login_en_espera(GAIA_ESA_SESION_TTL - 1) && !gaia_esa_login_en_espera(GAIA_ESA_SESION_TTL + 1) && !gaia_esa_login_en_espera(PHP_INT_MAX),
    'tras un login fallido se espera GAIA_ESA_SESION_TTL antes de volver a entrar');
// #711: un 401/403 de ESA a mitad de cadena renueva la sesión UNA vez y repite la petición.
$reintento = static function (array $resp, bool $login_ok) use (&$pedidas, &$logins): array {
    $pedidas = 0; $logins = 0;
    $r = gaia_uws_esa_reintento(
        static function () use ($resp, &$pedidas): array { return $resp[$pedidas++] ?? [500, '', '']; },
        static function () use ($login_ok, &$logins): bool { $logins++; return $login_ok; }
    );
    return [$r[0], $pedidas, $logins];
};
foreach ([401, 403] as $h) {
    [$http, $p, $l] = $reintento([[$h, '', ''], [200, 'EXECUTING', '']], true);
    eq([$http, $p, $l], [200, 2, 1], "ESA $h y el login vuelve: se renueva una vez y se repite (200)");
    eq(gaia_job_decision($http, 'EXECUTING'), 'pendiente', "ESA $h con login de vuelta: la cadena sigue en ESA, sin relevo");
}
eq($reintento([[401, '', ''], [401, '', '']], true), [401, 2, 1], 'ESA 401 tras renovar: no hay segundo login (sin bucle)');
eq($reintento([[401, '', '']], false), [401, 1, 1], 'ESA 401 y el login falla: no se repite, relevo como antes');
eq($reintento([[200, 'EXECUTING', '']], true), [200, 1, 0], 'ESA 200: ni login ni repetición');
eq($reintento([[503, '', '']], true), [503, 1, 0], 'ESA 5xx: no es la sesión, ni login ni repetición');
// gaia_uws, la puerta de TODAS las peticiones de la cadena (fase, resultado, crear, RUN): ESA pasa por el reintento, GAVO no.
$por_uws = static function (string $url) use (&$pedidas, &$logins): array {
    $pedidas = 0; $logins = 0;
    $r = gaia_uws($url . '/phase', null, 5,
        static function () use (&$pedidas): array { return [$pedidas++ === 0 ? 401 : 200, 'EXECUTING', '']; },
        static function () use (&$logins): bool { $logins++; return true; });
    return [$r[0], $pedidas, $logins];
};
eq($por_uws(GAIA_PROVEEDORES['esa']['async'] . '/1-O'), [200, 2, 1], 'gaia_uws en ESA: 401, renueva una vez y repite (la cadena sigue en ESA)');
eq($por_uws(GAIA_PROVEEDORES['gavo']['async'] . '/1'), [401, 1, 0], 'gaia_uws en GAVO: un 401 no toca la sesión de ESA');
// Fondo y espacial van GAVO primero: los recoge la petición que tiene el lock.
eq(array_map('gaia_proveedor', gaia_fondo_urls(268.463, -34.793, 0.89, 19.5, 15.2)), ['gavo' => 'gavo', 'cds' => 'cds'], 'fondo: GAVO primero, CDS de failover');
eq(array_map('gaia_proveedor', gaia_espacial_urls(268.463, -34.793, 0.89, 19.5, 15.2, 8)), ['gavo' => 'gavo', 'cds' => 'cds'], 'espacial: GAVO primero, CDS de failover');
// Un pendiente entra en el agregado de ?stats=1 (AC4 del alcance).
$agp = gaia_log_agregado(cache_lru_log_linea(1.0, 'p', 'pendiente', 'async', 0, 21000.0)
    . cache_lru_log_linea(2.0, 'p', 'miss', 'async', 900, 5000.0));
eq([$agp['peticiones'], $agp['pendiente'], $agp['miss']], [2, 1, 1], 'stats cuenta los pendientes');
eq($agp['ms_mediano']['async'], 5000.0, 'stats: ms de la recogida del job bajo la etapa async');

echo "gaia_mediana:\n";
eq(gaia_mediana([]), 0.0, 'lista vacía → 0');
eq(gaia_mediana([5.0]), 5.0, 'un elemento');
eq(gaia_mediana([3.0, 1.0, 2.0]), 2.0, 'impar (y ordena por su cuenta)');
eq(gaia_mediana([1.0, 2.0, 3.0, 10.0]), 2.5, 'par → media de los centrales');
eq(gaia_mediana([1.0, 2.0, 3.0, 1.55]), 1.775, 'no redondea: el redondeo es del que presenta');

echo "gaia_log_agregado (puro sobre el texto del log):\n";
$texto = cache_lru_log_linea(1.0, 'a', 'hit', null, 100, 5.0)
       . cache_lru_log_linea(2.0, 'b', 'hit', null, 200, 7.0)
       . cache_lru_log_linea(3.0, 'c', 'hit', null, 300, 9.0)
       . cache_lru_log_linea(4.0, 'd', 'miss', 'sonda', 1000, 2000.0)
       . cache_lru_log_linea(5.0, 'e', 'miss', 'densa', 2000, 40000.0)
       . cache_lru_log_linea(6.0, 'f', '304', null, 0, 1.0)
       . cache_lru_log_linea(7.0, 'g', 'error', 'densa', 0, 110000.0);
$ag = gaia_log_agregado($texto);
eq($ag['peticiones'], 7, 'cuenta todas las peticiones');
eq($ag['error'], 1, '502 contados (#429)');
eq($ag['hit'], 3, 'aciertos');
eq($ag['miss'], 2, 'fallos');
eq($ag['304'], 1, '304');
eq($ag['ratio'], 0.6, 'ratio = hit / (hit+miss), el 304 no cuenta');
eq($ag['bytes'], 3600, 'bytes servidos');
eq($ag['ms_mediano']['hit'], 7.0, 'ms mediano de los aciertos');
eq($ag['ms_mediano']['sonda'], 2000.0, 'ms mediano de la sonda');
eq($ag['ms_mediano']['densa'], 40000.0, 'ms mediano de la consulta densa');
// Robustez: el log se rota por tamaño, así que puede haber basura o líneas a medias.
$roto = gaia_log_agregado("no es json\n" . $texto . '{"estado":"hit","bytes":1');
eq($roto['peticiones'], 7, 'ignora líneas ilegibles (rotación a mitad de línea)');
eq(gaia_log_agregado('')['peticiones'], 0, 'log vacío → 0 peticiones');
eq(gaia_log_agregado('')['ratio'], null, 'sin peticiones no hay ratio (no divide por cero)');
eq(gaia_log_agregado(cache_lru_log_linea(1.0, 'x', 'inventado', null, 9, 1.0))['peticiones'], 0, 'estado desconocido → no cuenta');
// Una línea corrupta cuyo estado coincide con el nombre de un acumulador no
// debe sumar en él (por eso la lista blanca es explícita, no las claves de $r).
$veneno = gaia_log_agregado('{"estado":"bytes","bytes":6}' . "\n");
eq($veneno['peticiones'], 0, 'estado que se llama como un acumulador → no cuenta');
eq($veneno['bytes'], 0, '...y no corrompe los bytes');

echo "cache_lru_log_escribir (append, rotación y fallo de disco):\n";
$dir = sys_get_temp_dir() . '/test_gaia_log_' . getmypid();
@mkdir($dir, 0775, true);
$log = $dir . '/.hits.log';
cache_lru_log_escribir($log, cache_lru_log_linea(1.0, 'a', 'hit', null, 10, 1.0), 1024);
cache_lru_log_escribir($log, cache_lru_log_linea(2.0, 'b', 'hit', null, 20, 2.0), 1024);
eq(count(file($log)), 2, 'dos peticiones → dos líneas (append, no sobrescribe)');
eq(gaia_log_agregado(file_get_contents($log))['hit'], 2, 'el fichero se relee agregado');
ok(!is_file($log . '.1'), 'bajo el tope no rota');
// Rotación: con el tope por debajo del tamaño actual, la siguiente petición rota.
cache_lru_log_escribir($log, cache_lru_log_linea(3.0, 'c', 'miss', 'sonda', 30, 3.0), 10);
ok(is_file($log . '.1'), 'superado el tope → rota a .hits.log.1');
eq(count(file($log)), 1, 'el log activo empieza de cero...');
eq(gaia_log_agregado(file_get_contents($log))['miss'], 1, '...sin perder la petición en curso');
eq(gaia_log_agregado(file_get_contents($log . '.1'))['hit'], 2, 'la rotación conserva lo anterior');
// Disco que falla: escribir en una ruta imposible no puede lanzar, ni emitir
// warning, ni crear nada. Medir nunca puede tumbar el servicio (AC6).
$imposible = $dir . '/no/existe/.hits.log';
$lanzo = false;
ob_start();
try { cache_lru_log_escribir($imposible, "x\n", 1024); } catch (Throwable $e) { $lanzo = true; }
$ruido = ob_get_clean();
ok(!$lanzo, 'ruta inescribible → no lanza');
eq($ruido, '', 'ruta inescribible → ni un warning que se cuele en la respuesta JSON');
ok(!is_file($imposible), 'ruta inescribible → no crea nada');
array_map('unlink', glob($dir . '/.hits.log*') ?: []);
@rmdir($dir);

echo "el log sobrevive al barrido LRU real y no entra en git:\n";
/* Se ejecuta la política COMPARTIDA de verdad (no se reimplementa su patrón:
   si mañana cambia en bitacora-cache-lru.php, este test tiene que enterarse),
   con un tope de 0 bytes: barre todo lo que considere suyo. */
$dl = sys_get_temp_dir() . '/test_gaia_lru_' . getmypid();
@mkdir($dl, 0775, true);
file_put_contents($dl . '/aaa.json.gz', 'entrada');
file_put_contents($dl . '/aaa.json.gz.lock', '');
cache_lru_log_escribir($dl . '/.hits.log', cache_lru_log_linea(1.0, 'a', 'hit', null, 10, 1.0), 1024);
@rename($dl . '/.hits.log', $dl . '/.hits.log.1');
cache_lru_log_escribir($dl . '/.hits.log', cache_lru_log_linea(2.0, 'b', 'hit', null, 10, 1.0), 1024);
cache_lru_limpieza([
    'dir' => $dl, 'patron' => '*.json.gz', 'max_bytes' => 0, 'lowwater' => 0.9,
    'max_del' => 100, 'cada' => 0, 'huerfano_ttl' => 0,
]);
ok(!is_file($dl . '/aaa.json.gz'), 'el LRU sí barre las entradas de caché (el test no es vacuo)');
ok(!is_file($dl . '/aaa.json.gz.lock'), 'el LRU sí retira los huérfanos .lock');
ok(is_file($dl . '/.hits.log'), 'el log activo sobrevive al barrido');
ok(is_file($dl . '/.hits.log.1'), 'la rotación sobrevive al barrido');
array_map('unlink', array_merge(glob($dl . '/*') ?: [], glob($dl . '/.*[a-z]*') ?: []));
@rmdir($dl);
echo "marcas .relevo: la limpieza las caduca y ?stats=1 las cuenta (#712):\n";
$dr = sys_get_temp_dir() . '/test_gaia_relevo_' . getmypid();
@mkdir($dr, 0775, true);
$rv = $dr . '/vieja.relevo';
$rn = $dr . '/nueva.relevo';
touch($rv, time() - GAIA_PROVISIONAL_TTL - 60);
touch($rn, time() - GAIA_PROVISIONAL_TTL + 60);
file_put_contents($dr . '/c.json.gz', 'entrada');
$st = gaia_stats_cache($dr);
eq([$st['entradas'], $st['relevos']], [1, 2], '?stats=1 cuenta las marcas .relevo aparte de las entradas');
cache_lru_limpieza([
    'dir' => $dr, 'patron' => '*.json.gz', 'max_bytes' => GAIA_CACHE_MAX_BYTES, 'lowwater' => 0.9,
    'max_del' => 100, 'cada' => 0, 'huerfano_ttl' => 3600, 'caducan' => GAIA_CACHE_CADUCAN,
]);
ok(!is_file($rv), 'marca de más de GAIA_PROVISIONAL_TTL: la limpieza la borra');
ok(is_file($rn), 'marca de menos de un día: la limpieza no la toca');
ok(is_file($dr . '/c.json.gz'), 'bajo el tope, la entrada no se toca');
eq(gaia_stats_cache($dr)['relevos'], 1, 'tras la limpieza, ?stats=1 cuenta una');
array_map('unlink', array_merge(glob($dr . '/*') ?: [], glob($dr . '/.cleanup') ?: []));
@rmdir($dr);
ok(in_array('simulador_ocular/cache_gaia/*', array_map('trim', file(dirname(__DIR__) . '/.gitignore')), true),
    'cache_gaia/* (y con él el log) está en .gitignore');

echo "coste de medir (AC7: despreciable frente al servicio):\n";
$db = sys_get_temp_dir() . '/test_gaia_coste_' . getmypid();
@mkdir($db, 0775, true);
$fb = $db . '/.hits.log';
$n = 500;
$t0 = microtime(true);
for ($i = 0; $i < $n; $i++) {
    cache_lru_log_escribir($fb, cache_lru_log_linea(microtime(true), str_repeat('a', 40), 'hit', null, 120000, 1.5), 5 * 1024 * 1024);
}
$coste = (microtime(true) - $t0) * 1000 / $n;
/* Listón contra el SERVICIO, no contra la medida anterior: el acierto de caché
   más barato medido en este proxy está en el milisegundo largo, así que 1 ms de
   coste de log ya sería la mitad de la petición. Medido aquí: ~0,03 ms. */
ok($coste < 1.0, sprintf('append + rotación cuesta %.4f ms por petición (listón: < 1 ms)', $coste));
array_map('unlink', glob($db . '/.hits.log*') ?: []);
@rmdir($db);

echo "\ncache_gaia/.htaccess (el log no se sirve por HTTP):\n";
$ht = (string) @file_get_contents(GAIA_CACHE_DIR . '/.htaccess');
ok(strpos($ht, 'Require all denied') !== false && strpos($ht, 'Deny from all') !== false,
    '.htaccess deniega en Apache 2.4 y 2.2');
ok(!fnmatch('*.json.gz', '.htaccess') && !fnmatch('*.lock', '.htaccess') && !fnmatch('*.tmp*', '.htaccess'),
    'la limpieza LRU no puede borrar el .htaccess');
/* Lo que de verdad importa es el servidor; tras subirlo:
   curl -s -o /dev/null -w '%{http_code}' -A Mozilla/5.0 \
     https://bitacoraestelar.app/wp-content/uploads/bitacora/cache_gaia/.hits.log   → 403 */

// La expulsión LRU y la limpieza ya no son de este proxy: son la política
// compartida con el del DSS. Su test es scripts/test_cache_lru.php.

echo "\npista de densidad (#517, ADR 0033 punto 2):\n";
/* ipix de nivel 6 calculados con ang2pix_nest de scripts/gen_avance_gaia.py
   (contrastado con ivo_healpix_index de GAVO): RA 0/360, polos, la frontera
   za = 2/3 (|dec| ≈ 41,81°) y bordes de cara. */
foreach ([[0, 0, 18090], [359.999, 0, 18773], [0.0, 89.9, 4095], [123.4, -89.9, 36864],
          [45, 41.81, 1023], [45, 41.82, 3072], [200, -41.81, 43606], [200, -41.82, 43606],
          [90, 0, 22186], [268.447, -34.841, 28711], [250.423, 36.46, 9436],
          [192.86, 27.13, 28149], [135, -60, 37680], [315.5, 10.2, 12480]] as [$pra, $pdec, $pix]) {
    eq(gaia_ang2pix_nest(6, (float) $pra, (float) $pdec), $pix, "ang2pix_nest(6, $pra, $pdec)");
}
/* Fracción de cada celda dentro del cono (opción B de #517): la pista pondera
   cada histograma por área(celda ∩ cono) / área(celda). */
$area_celda = GAIA_CIELO_DEG2 / (12 * 4 ** 6);
$area_cono = static fn(float $r): float => 2 * M_PI * (1 - cos(deg2rad($r))) * (180 / M_PI) ** 2;
$fm7 = gaia_fracciones_cono(268.447, -34.841, 0.89);
ok(abs(array_sum($fm7) * $area_celda / $area_cono(0.89) - 1) < 1e-9, 'Σ fracción × área de celda = área del cono');
ok(min($fm7) > 0 && max($fm7) <= 1.0 + 0.05, 'fracciones en (0, 1] (± muestreo)');
eq(array_values(array_diff([28709, 28710, 28711, 28716, 28717, 28722], array_keys($fm7))), [],
    'M7 0,89°: están las celdas que el cono cubre de verdad (generador)');
$fpeq = gaia_fracciones_cono(268.447, -34.841, 0.05);
eq(array_keys($fpeq), [28711], 'cono pequeño dentro de una celda → solo esa');
ok(abs($fpeq[28711] - $area_cono(0.05) / $area_celda) < 1e-9, '... con fracción = área del cono / área de la celda');
$fgr = gaia_fracciones_cono(268.447, -34.841, 3.0);
ok(max($fgr) > 0.95 && max($fgr) < 1.05, 'cono grande: las celdas interiores valen ≈ 1');
$fpolo = gaia_fracciones_cono(10.0, 89.95, 0.5);
ok(count($fpolo) >= 4 && abs(array_sum($fpolo) * $area_celda / $area_cono(0.5) - 1) < 1e-9, 'cono sobre el polo: varias celdas y el área cuadra');
/* Centro justo en el polo (dec ±90 cuantizada es válida): cos(dec) ≈ 6e-17 y el
   rumbo esférico colapsaba la RA de todos los puntos. Las 4 celdas que tocan el
   polo norte (4095, 8191, 12287, 16383) valen lo mismo. */
foreach ([[90.0, [4095, 8191, 12287, 16383]], [-90.0, null]] as [$pdec, $esperadas]) {
    $fp = gaia_fracciones_cono(10.0, $pdec, 0.5);
    if ($esperadas !== null) {
        eq(array_keys($fp), $esperadas, "dec $pdec: las 4 celdas del polo");
    }
    ok(max($fp) <= 1.0 + 0.05 && max($fp) / min($fp) < 1.1, "dec $pdec: fracciones simétricas y ≤ 1");
}
ok(max(gaia_fracciones_cono(10.0, -90.0, 1.0)) <= 1.05, 'dec −90, rad 1°: ninguna fracción > 1');
$t0 = microtime(true);
gaia_fracciones_cono(268.447, -34.841, GAIA_MAX_RAD);
$ms = (microtime(true) - $t0) * 1000;
ok($ms < 50, sprintf('fracciones a %.1f° en %.1f ms (listón: < 50 ms)', GAIA_MAX_RAD, $ms));
$cm7 = array_keys($fm7);

// Cabecera de celda de mentira, mismo formato que bytes_celda del generador.
$cab = static fn(int $ipix, array $hist, string $firma = 'BAVG', int $ver = 1, int $nivel = 6, int $n = 0): string =>
    pack('a4vCCVVvv', $firma, $ver, $nivel, 0, $ipix, $n, 42, 500)
    . pack('V*', ...array_pad($hist, 42, 0));
eq(strlen($cab(1, [])), GAIA_AVANCE_CABECERA, 'cabecera de 188 B');
$h = array_fill(0, 42, 1);
eq(gaia_avance_hist($cab(7, $h), 7), $h, 'cabecera válida → histograma');
eq(gaia_avance_hist($cab(7, $h), 8), null, 'ipix distinto → ilegible');
eq(gaia_avance_hist($cab(7, $h, 'XXXX'), 7), null, 'firma rota → ilegible');
eq(gaia_avance_hist($cab(7, $h, 'BAVG', 2), 7), null, 'versión desconocida → ilegible');
eq(gaia_avance_hist($cab(7, $h, 'BAVG', 1, 5), 7), null, 'nivel distinto → ilegible');
eq(gaia_avance_hist(substr($cab(7, $h), 0, 100), 7), null, 'truncada → ilegible');
eq(gaia_avance_hist('', 7), null, 'vacía → ilegible');

// Tramos [k/2, (k+1)/2): con `mag` cuantizada a 0,5 casan sin interpolar.
$h = range(1, 42);   // tramo k vale k+1
eq(gaia_pista_tramos($h, 0.0, 20.0), array_sum(range(1, 40)), 'G ≤ 20 → tramos 0-39 (40 y 41 fuera)');
eq(gaia_pista_tramos($h, 0.0, 16.5), array_sum(range(1, 33)), 'G ≤ 16,5 → tramos 0-32');
eq(gaia_pista_tramos($h, 15.0, 20.0), array_sum(range(31, 40)), 'con desde = 15 (#518) → tramos 30-39');
eq(gaia_pista_tramos($h, 0.0, 25.0), array_sum($h), 'mag por encima del histograma → todos');

eq(GAIA_PISTA_UMBRAL, intdiv(GAIA_TECHO_FILAS * 10, 11), 'umbral = techo / 1,1 (ponderada medida ×0,86-1,04)');
eq(GAIA_PISTA_UMBRAL, 159090, 'umbral = 175 000 / 1,1 = 159 090');
ok(!gaia_pista_densa(159090), '159 090 → flujo de hoy (sonda)');
ok(gaia_pista_densa(159091), '159 091 → directo a la cadena asíncrona');
ok(!gaia_pista_densa(null), 'sin previsión → flujo de hoy');

// Suma ponderada, pura.
$hu = array_fill(0, 42, 0);
$hu[39] = 1000;
eq(gaia_pista_suma([1 => $hu, 2 => $hu], [1 => 1.0, 2 => 0.25], 0.0, 20.0), 1250, 'Σ tramos × fracción');
eq(gaia_pista_suma([1 => $hu], [1 => 0.5], 0.0, 19.5), 0, 'fuera de [desde, mag] no cuenta');
eq(gaia_pista_suma([], [], 0.0, 20.0), 0, 'sin celdas → 0');

// Avance de mentira en disco con las celdas del cono de M7.
$av = sys_get_temp_dir() . '/test_gaia_avance_' . getmypid();
@mkdir($av . '/n6', 0775, true);
$manif = static fn(string $ruta = 'n6/{ipix}.bin') =>
    file_put_contents($av . '/manifiesto.json', json_encode(['version' => 1, 'nivel' => 6, 'frontera' => 15.0, 'ruta' => $ruta]));
$manif();
$poner = static function (int $porCelda) use ($av, $cm7, $cab): void {
    foreach ($cm7 as $c) {
        $hh = array_fill(0, 42, 0);
        $hh[39] = $porCelda;                 // G 19,5-20: dentro a mag 20
        $hh[41] = 999999;                    // G 20,5-21: fuera a mag 20
        // Filas basura detrás: el proxy no las lee.
        file_put_contents("$av/n6/$c.bin", $cab($c, $hh, 'BAVG', 1, 6, 3) . str_repeat("\xff", 36));
    }
};
$esperada = static fn(int $porCelda): int => (int) round($porCelda * array_sum($fm7));
$poner(100000);
eq(gaia_pista_prevision(268.447, -34.841, 0.89, 20.0, 0.0, $av), $esperada(100000), 'previsión = Σ tramos × fracción del cono');
ok($esperada(100000) < 100000 * count($cm7), '... menor que la suma de celdas enteras');
eq(gaia_pista_prevision(268.447, -34.841, 0.89, 20.0, 15.0, $av), $esperada(100000), 'desde = 15: G 19,5-20 es complemento');
eq(gaia_pista_prevision(268.447, -34.841, 0.89, 19.5, 0.0, $av), 0, 'mag 19,5: G 19,5-20 queda fuera');
// #526 (AC 0): en la misma pasada, la previsión del cono entero (G ≤ 21).
$cono = -1;
gaia_pista_prevision(268.447, -34.841, 0.89, 16.0, 0.0, $av, $cono);
eq($cono, (int) round((100000 + 999999) * array_sum($fm7)), 'prevision_cono = todos los tramos, sea cual sea mag');
$cono = -1;
gaia_pista_prevision(268.447, -34.841, 0.89, 20.0, 0.0, $av . '/no-existe', $cono);
eq($cono, null, 'sin Avance → prevision_cono null');
// Celda ausente: sin pista, nunca una suma parcial.
rename("$av/n6/{$cm7[3]}.bin", "$av/aparte.bin");
eq(gaia_pista_prevision(268.447, -34.841, 0.89, 20.0, 0.0, $av), null, 'celda ausente → sin pista');
rename("$av/aparte.bin", "$av/n6/{$cm7[3]}.bin");
// Cabecera corrupta.
file_put_contents("$av/n6/{$cm7[2]}.bin", 'BAVG basura');
eq(gaia_pista_prevision(268.447, -34.841, 0.89, 20.0, 0.0, $av), null, 'cabecera corrupta → sin pista');
$poner(100000);
// Fichero de otra celda copiado en el sitio equivocado.
copy("$av/n6/{$cm7[0]}.bin", "$av/n6/{$cm7[1]}.bin");
eq(gaia_pista_prevision(268.447, -34.841, 0.89, 20.0, 0.0, $av), null, 'celda con el ipix de otra → sin pista');
$poner(100000);
// Manifiesto: ausente, ilegible o con una ruta que no es la de una celda.
foreach (['n6/../../x/{ipix}.bin', '/etc/{ipix}.bin', 'n6/fijo.bin'] as $mala) {
    $manif($mala);
    eq(gaia_pista_prevision(268.447, -34.841, 0.89, 20.0, 0.0, $av), null, "ruta del manifiesto «{$mala}» → sin pista");
}
file_put_contents($av . '/manifiesto.json', '{roto');
eq(gaia_pista_prevision(268.447, -34.841, 0.89, 20.0, 0.0, $av), null, 'manifiesto ilegible → sin pista');
unlink($av . '/manifiesto.json');
eq(gaia_pista_prevision(268.447, -34.841, 0.89, 20.0, 0.0, $av), null, 'sin manifiesto → sin pista');
// Una versión nueva del Avance se anuncia cambiando la ruta (README: n6v2/).
@mkdir($av . '/n6v2', 0775, true);
foreach ($cm7 as $c) { rename("$av/n6/$c.bin", "$av/n6v2/$c.bin"); }
$manif('n6v2/{ipix}.bin');
eq(gaia_pista_prevision(268.447, -34.841, 0.89, 20.0, 0.0, $av), $esperada(100000), 'sigue la ruta del manifiesto (n6v2/)');
ok(gaia_pista_prevision(268.447, -34.841, 0.89, 20.0, 0.0, $av . '/no-existe') === null, 'sin directorio del Avance → sin pista');
array_map('unlink', array_merge(glob("$av/n6/*") ?: [], glob("$av/n6v2/*") ?: [], glob("$av/*.json") ?: []));
@rmdir("$av/n6"); @rmdir("$av/n6v2"); @rmdir($av);

echo "pista en el log (AC4):\n";
$sin = cache_lru_log_linea(1.0, 'k', 'hit', null, 1, 1.0);
eq(cache_lru_log_linea(1.0, 'k', 'hit', null, 1, 1.0, null, []), $sin, 'sin extra → línea idéntica a la de hoy');
$con = json_decode(cache_lru_log_linea(1.0, 'k', 'pendiente', 'async', 0, 900.0, [['async', 'gavo', 303, 400.0]],
    ['prevision' => 245000, 'pista' => true]), true);
eq([$con['prevision'], $con['pista']], [245000, true], 'la línea lleva previsión y si se usó la pista');
eq(gaia_pista_log(null, false), ['prevision' => null, 'pista' => false, 'prevision_cono' => null], 'sin Avance → previsión null');
eq(gaia_pista_log(4000, false, false, 90000), ['prevision' => 4000, 'pista' => false, 'prevision_cono' => 90000],
    'la línea lleva también la previsión del cono entero (#526)');
eq(gaia_pista_log(245000, true, false, 900000), ['prevision' => 245000, 'pista' => true, 'prevision_cono' => 900000],
    'también cuando se usa la pista');
eq(gaia_pista_log(245000, false, true), ['prevision' => 245000, 'pista' => false, 'pista_fallida' => true, 'prevision_cono' => null],
    'denso pero la cadena no se lanzó → marcado (no cuenta como fallo de la pista en el AC5)');
$mix = gaia_log_agregado(cache_lru_log_linea(1.0, 'v', 'miss', 'sonda', 10, 900.0)
    . cache_lru_log_linea(2.0, 'n', 'pendiente', 'async', 0, 800.0, null, gaia_pista_log(245000, true))
    . cache_lru_log_linea(3.0, 'n', 'miss', 'sonda', 10, 900.0, null, gaia_pista_log(4000, false)));
eq([$mix['peticiones'], $mix['pista']], [3, 1], 'stats mezcla líneas viejas y nuevas y cuenta las que usaron la pista');

/* ═══════════ Complemento débil: desde=15 (#518, ADR 0033 puntos 3 y 4) ═══════════ */
echo "gaia_desde (solo admite 15; AC7):\n";
eq(gaia_desde(null), null, 'sin desde → null (contrato de hoy)');
eq(gaia_desde('15'), 15.0, '«15» → 15');
foreach (['14', 'abc', '', '15abc', ' 15', '16', '-15', '1e1', '15.0'] as $malo) {
    eq(gaia_desde($malo), false, "«{$malo}» → inválido (400)");
}
eq(gaia_desde(['15']), false, 'desde[]=15 (array) → inválido, sin TypeError');
eq(gaia_desde(15), false, 'un entero no llega nunca de $_GET: inválido');

echo "gaia_clave con desde (AC5):\n";
/* AC2 de #681: la clave lleva la release. La de DR3 (fijada antes de #681)
   ya no sale nunca, así que una región cacheada con DR3 no se sirve. */
ok(gaia_clave(56.75, 24.115, 0.36, 16.5) !== '5146bcd58673a597e7b911681caafef8f14ab630', 'la clave de DR3 ya no sale');
eq(gaia_clave(56.75, 24.115, 0.36, 16.5), sha1('56.750_24.115_0.36_16.50_rdr4_ipd'), 'sin desde: la clave lleva la release, fijada');
// #898: la caché no caduca; un campo guardado sin la 6ª columna no se puede servir como si la llevara.
ok(gaia_clave(56.75, 24.115, 0.36, 16.5) !== sha1('56.750_24.115_0.36_16.50_rdr4'), 'la clave de antes de la 6ª columna ya no sale');
eq(gaia_clave(56.75, 24.115, 0.36, 16.5, null), gaia_clave(56.75, 24.115, 0.36, 16.5), 'desde null = sin desde');
ok(gaia_clave(56.75, 24.115, 0.36, 16.5, 15.0) !== gaia_clave(56.75, 24.115, 0.36, 16.5), 'con desde → otra clave (y otro ETag)');
eq(gaia_clave(56.75, 24.115, 0.36, 16.5, 15.0), gaia_clave(56.75, 24.115, 0.36, 16.5, 15.0), 'con desde: determinista');

echo "consultas con desde (AC1, AC2):\n";
foreach ([false, true] as $seg) {
    $nom = $seg ? 'segura' : 'sonda';
    ['cds' => $c0, 'gavo' => $g0] = gaia_consultas(56.75, 24.115, 0.36, 16.5, $seg);
    eq(gaia_consultas(56.75, 24.115, 0.36, 16.5, $seg), gaia_consultas(56.75, 24.115, 0.36, 16.5, $seg, null), "$nom: desde null = consulta de hoy");
    ok(stripos($c0 . $g0, '>=15') === false, "$nom: sin desde no hay frontera");
    ['cds' => $c1, 'gavo' => $g1] = gaia_consultas(56.75, 24.115, 0.36, 16.5, $seg, 15.0);
    ok(strpos($c1, 'Gmag>=15 AND') !== false, "$nom CDS: Gmag>=15");
    ok(strpos($g1, 'phot_g_mean_mag>=15 AND') !== false, "$nom GAVO: phot_g_mean_mag>=15");
    eq(str_replace('Gmag>=15 AND ', '', $c1), $c0, "$nom CDS: solo cambia la frontera");
    eq(str_replace('phot_g_mean_mag>=15 AND ', '', $g1), $g0, "$nom GAVO: solo cambia la frontera");
    eq(gaia_proveedores_en_orden(56.75, 24.115, 0.36, 16.5, $seg), gaia_proveedores_en_orden(56.75, 24.115, 0.36, 16.5, $seg, null),
        "$nom: URLs sin desde, las de hoy");
    $urls = gaia_proveedores_en_orden(56.75, 24.115, 0.36, 16.5, $seg, 15.0);
    ok(array_filter($urls, static fn($u) => strpos(rawurldecode($u), 'mag>=15') === false) === [],
        "$nom: todas las URLs llevan la frontera");
}
// Campos densos (AC4): el TOP ordenado se aplica al complemento.
['cds' => $cs] = gaia_consultas(268.447, -34.841, 0.89, 19.5, true, 15.0);
ok(strpos($cs, 'TOP ' . GAIA_MAX_ROWS) !== false && stripos($cs, 'ORDER BY Gmag') !== false, 'segura con desde: TOP 40000 ORDER BY sobre el complemento');

echo "cadena asíncrona con desde (todos los pasos, incluido hist):\n";
foreach (['hist' => null, 'espacial' => 1700, 'datos' => 1700] as $paso => $b) {
    $q0 = gaia_cadena_consulta($paso, 268.447, -34.841, 0.89, 19.5, $b);
    eq(gaia_cadena_consulta($paso, 268.447, -34.841, 0.89, 19.5, $b, null), $q0, "$paso: desde null = consulta de hoy");
    $q1 = gaia_cadena_consulta($paso, 268.447, -34.841, 0.89, 19.5, $b, 15.0);
    ok(strpos($q1, 'phot_g_mean_mag>=15 AND') !== false, "$paso: lleva phot_g_mean_mag>=15");
    eq(str_replace('phot_g_mean_mag>=15 AND ', '', $q1), $q0, "$paso: solo cambia la frontera");
    eq(gaia_job_parametros($paso, 268.447, -34.841, 0.89, 19.5, $b, 15.0)['QUERY'], $q1, "$paso: el job lleva la frontera");
}
ok(strpos(gaia_cadena_consulta('datos', 268.447, -34.841, 0.89, 19.5, null, 15.0), 'phot_g_mean_mag>=15') !== false,
    'datos sin corte (cabe entero) también lleva la frontera');

echo "log con mag y desde (AC6):\n";
eq(gaia_log_peticion(16.5, null), ['mag' => 16.5, 'desde' => null], 'sin desde → desde null');
eq(gaia_log_peticion(18.0, 15.0), ['mag' => 18.0, 'desde' => 15.0], 'con desde');
$lin = json_decode(cache_lru_log_linea(1.0, 'k', 'miss', 'sonda', 1, 1.0, null,
    gaia_pista_log(4000, false, false, 9000) + gaia_log_peticion(18.0, 15.0)), true);
eq([$lin['mag'], $lin['desde'], $lin['prevision']], [18, 15, 4000], 'la línea lleva mag, desde y la pista');

/* #583, ADR 0041: fuera de R_MAX solo la franja ocular ∖ círculo del banco. */
echo "excl: validación y cuantización (#583):\n";
eq(gaia_excl(null), null, 'sin excl → null (el contrato de hoy)');
eq(gaia_excl('250.4236,36.4613,1.07'), [250.424, 36.461, 1.07], 'centro al 0,001°');
eq(gaia_excl('250.42,36.46,1.079'), [250.42, 36.46, 1.07], 'radio redondea HACIA ABAJO: nunca abre un hueco con el banco');
foreach (['', '1,2', '1,2,3,4', 'a,2,1', '361,0,1', '10,91,1', '10,0,0', '10,0,-1', '10,0,' . (GAIA_MAX_RAD + 1), '10,0,0.004'] as $malo) {
    eq(gaia_excl($malo), false, "excl «{$malo}» → 400");
}
eq(gaia_excl(['1,2,3']), false, 'excl[] (array) → 400');

echo "excl en la clave (#583):\n";
$k0 = gaia_clave(250.5, 36.9, 0.72, 17.0);
eq(gaia_clave(250.5, 36.9, 0.72, 17.0, null, null), $k0, 'excl null → la clave de hoy');
$kx = gaia_clave(250.5, 36.9, 0.72, 17.0, null, [250.424, 36.461, 1.07]);
ok($kx !== $k0, 'franja y cono con el mismo centro → claves distintas');
ok($kx !== gaia_clave(250.5, 36.9, 0.72, 17.0, 15.0, [250.424, 36.461, 1.07]), 'franja con y sin desde → claves distintas');
ok($kx !== gaia_clave(250.5, 36.9, 0.72, 17.0, null, [250.424, 36.461, 1.06]), 'otro círculo → otra clave');

echo "excl en todas las consultas (#583):\n";
$EX = [250.424, 36.461, 1.07];
$frx = "0=CONTAINS(POINT('ICRS',ra,dec), CIRCLE('ICRS',250.424,36.461,1.07))";
$frc = "0=CONTAINS(POINT('ICRS',RA_ICRS,DE_ICRS), CIRCLE('ICRS',250.424,36.461,1.07))";
foreach ([false, true] as $seg) {
    ['cds' => $c0, 'gavo' => $g0] = gaia_consultas(250.5, 36.9, 1.2, 17.0, $seg, 15.0);
    ['cds' => $c1, 'gavo' => $g1] = gaia_consultas(250.5, 36.9, 1.2, 17.0, $seg, 15.0, $EX);
    eq(gaia_consultas(250.5, 36.9, 1.2, 17.0, $seg, 15.0, null), gaia_consultas(250.5, 36.9, 1.2, 17.0, $seg, 15.0), ($seg ? 'segura' : 'sonda') . ': excl null = consulta de hoy');
    ok(strpos($g1, $frx) !== false && strpos($c1, $frc) !== false, ($seg ? 'segura' : 'sonda') . ': GAVO y CDS excluyen el círculo');
    eq(str_replace(' AND ' . $frx, '', $g1), $g0, ($seg ? 'segura' : 'sonda') . ' GAVO: solo cambia la exclusión');
}
['cds' => $fc, 'gavo' => $fg] = gaia_fondo_consultas(250.5, 36.9, 1.2, 17.0, 16.0, $EX);
ok(strpos($fg, $frx) !== false && strpos($fc, $frc) !== false, 'fondo: excluye el círculo');
['cds' => $ec, 'gavo' => $eg] = gaia_espacial_consultas(250.5, 36.9, 1.2, 17.0, 16.0, 8, $EX);
ok(strpos($eg, $frx) !== false && strpos($ec, $frc) !== false, 'espacial: excluye el círculo');
foreach (['hist' => null, 'espacial' => 1700, 'datos' => 1700] as $paso => $b) {
    $q0 = gaia_cadena_consulta($paso, 250.5, 36.9, 1.2, 17.0, $b, 15.0);
    $q1 = gaia_cadena_consulta($paso, 250.5, 36.9, 1.2, 17.0, $b, 15.0, $EX);
    eq(str_replace(' AND ' . $frx, '', $q1), $q0, "cadena $paso: solo cambia la exclusión");
    ok(strpos($q1, $frx) !== false, "cadena $paso: excluye el círculo");
    eq(gaia_job_parametros($paso, 250.5, 36.9, 1.2, 17.0, $b, 15.0, $EX)['QUERY'], $q1, "cadena $paso: el job lleva la exclusión");
}

echo "excl: franja vacía y pista (#583):\n";
ok(gaia_franja_vacia(250.5, 36.9, 0.36, $EX), 'cono dentro del círculo → franja vacía (no se pregunta al TAP)');
ok(!gaia_franja_vacia(250.5, 36.9, 1.2, $EX), 'cono que se sale → hay franja');
ok(!gaia_franja_vacia(250.5, 36.9, 0.36, null), 'sin excl → nunca vacía');
$fsin = array_sum(gaia_fracciones_cono(268.447, -34.841, 0.89));
$fcon = array_sum(gaia_fracciones_cono(268.447, -34.841, 0.89, GAIA_AVANCE_NIVEL, [268.447, -34.841, 0.63]));
$esperada = 1 - (1 - cos(deg2rad(0.63))) / (1 - cos(deg2rad(0.89)));   // fracción de área fuera del círculo
ok(abs($fcon / $fsin - $esperada) < 0.03, sprintf('pista: las fracciones solo cuentan la franja (%.3f, área %.3f)', $fcon / $fsin, $esperada));
eq(gaia_log_peticion(17.0, null, $EX), ['mag' => 17.0, 'desde' => null, 'excl' => $EX], 'el log lleva el círculo excluido');

echo "tope de la caché (AC8):\n";
eq(GAIA_CACHE_MAX_BYTES, 1536 * 1024 * 1024, 'GAIA_CACHE_MAX_BYTES = 1,5 GB');

echo "AIP DR4 en la cadena (#726):\n";
$JOB_A = 'https://gaia.aip.de/tap/async/229d78fd-ee94-48d2-a786-5061305c9905';
eq(gaia_proveedor($JOB_A), 'aip', 'gaia.aip.de → aip');
eq(gaia_proveedor('https://gaia.ari.uni-heidelberg.de/tap/sync'), 'ari', 'ARI sigue siendo ARI (no confundir con AIP)');
ok(isset(GAIA_PROVEEDORES[gaia_proveedor($JOB_A)]['async']), 'job de AIP → de la cadena');
eq(gaia_cadena_orden(true), ['aip', 'esa', 'gavo'], 'cadena con cuenta: AIP, ESA y GAVO');
eq(gaia_cadena_orden(false), ['aip', 'gavo'], 'cadena sin cuenta: AIP y GAVO');
eq(gaia_cadena_orden(true, false, 'aip'), ['esa', 'gavo'], 'relevo de AIP con cuenta: ESA y GAVO');
eq(gaia_cadena_orden(false, false, 'aip'), ['gavo'], 'relevo de AIP sin cuenta: GAVO');
eq(gaia_cadena_orden(true, false, 'esa'), ['gavo'], 'relevo de ESA: GAVO, como en #703');
eq(gaia_cadena_orden(true, true), ['gavo'], 'cono marcado por un relevo reciente: directo a GAVO, sin AIP ni ESA');
eq(gaia_cadena_orden(true, false, null, ['aip']), ['esa', 'gavo'], 'AIP cortado (6 h): ESA y GAVO');
eq(gaia_cadena_orden(false, false, null, ['aip']), ['gavo'], 'AIP cortado y sin cuenta: GAVO');
ok(GAIA_PROVEEDORES['aip']['corte'] === GAIA_AIP_CORTE && GAIA_AIP_CORTE === 6 * 3600, 'AIP lleva el corte general de 6 h');
ok(!isset(GAIA_PROVEEDORES['esa']['corte']) && !isset(GAIA_PROVEEDORES['gavo']['corte']), 'ni ESA ni GAVO llevan corte general');
eq(GAIA_PROVEEDORES['ari']['corte'] ?? null, GAIA_CACHE_CADUCAN['*.corte'], 'ARI lleva el corte de 6 h, y la limpieza borra su marca a la vez (#870)');
// #870, criterio 3: las cinco vías de GAVO (sonda, segura, fondo, espacial, cadena) leen gaia.dr4lite, sin comas colgando.
$vias = ['sonda' => gaia_consultas(10.0, 20.0, 0.5, 16.0, false)['gavo'], 'segura' => gaia_consultas(10.0, 20.0, 0.5, 16.0, true)['gavo'],
    'fondo' => gaia_fondo_consultas(10.0, 20.0, 0.5, 16.0, 15.0)['gavo'], 'espacial' => gaia_espacial_consultas(10.0, 20.0, 0.5, 16.0, 15.0, 8)['gavo']];
foreach (array_keys(GAIA_CADENA_PASOS) as $p) { $vias["cadena $p"] = gaia_cadena_consulta($p, 10.0, 20.0, 0.5, 16.0, 1500); }
foreach ($vias as $via => $q) {
    ok(strpos($q, ' FROM gaia.dr4lite WHERE ') !== false && strpos($q, 'astrometric') === false && strpos($q, 'ipd_') === false && preg_match('/,\s*FROM/', $q) === 0, "GAVO, $via: gaia.dr4lite sin marca");
}
eq(GAIA_CACHE_CADUCAN['*.corte'], GAIA_AIP_CORTE, 'la limpieza borra la marca de corte a las 6 h, como el corte');
ok(!array_key_exists('aip', gaia_proveedores_en_orden(268.463, -34.793, 0.89, 19.5, false)), 'AIP no entra en la sonda (ADR 0042 sin cambios)');
ok(!array_key_exists('aip', gaia_proveedores_en_orden(268.463, -34.793, 0.89, 19.5, true)), 'ni en la segura');
// Criterio 3: CSV, cola explícita (AIP ignora EXECUTIONDURATION; la duración la fija QUEUE).
$pa = gaia_job_parametros('hist', 268.463, -34.793, 0.89, 19.5, null, 15.0, null, 'aip');
eq([$pa['FORMAT'], $pa['QUEUE']], ['csv', '5m'], 'job de AIP: FORMAT=csv (json da 400) y QUEUE=5m (300 s, no los 30 s por defecto)');
eq($pa['QUERY'], gaia_cadena_consulta('hist', 268.463, -34.793, 0.89, 19.5, null, 15.0, null, 'esa'), 'AIP lleva la misma consulta DR4 que ESA');
ok(!isset(gaia_job_parametros('hist', 1.0, 1.0, 0.1, 16.0, null, null, null, 'esa')['QUEUE']), 'ESA y GAVO sin QUEUE, como antes');
eq(gaia_job_parametros('hist', 1.0, 1.0, 0.1, 16.0, null)['FORMAT'], 'json', 'GAVO sigue en json');
eq(gaia_descarga_decision(200, '{"data":[]}', false), 'ok', 'descarga: 200 legible → ok');
eq(gaia_descarga_decision(200, null, false), 'reintentar', 'descarga: 200 vacío o ilegible (AIP, #710) → reintentar');
eq(gaia_descarga_decision(0, null, false), 'reintentar', 'descarga: http 0 (curl agotó el plazo) → reintentar');
eq(gaia_descarga_decision(503, null, false), 'reintentar', 'descarga: 5xx → reintentar');
eq(gaia_descarga_decision(0, null, true), 'fallo', 'descarga: el paso caducó → fallo (relevo)');
eq(gaia_descarga_decision(404, null, false), 'fallo', 'descarga: 404 → fallo');
eq(GAIA_PROVEEDORES['aip']['async_ttl'] * 3, 600, 'plazo de un paso en AIP: los 600 s del objetivo entre los tres pasos');
ok(GAIA_PROVEEDORES['aip']['descarga'] > GAIA_REQUEST_TIMEOUT, 'AIP baja el resultado con más plazo que los 55 s de GAVO (~55-60 s medidos)');
// Criterio 2: el CSV de cada paso da lo mismo que el JSON del TAP.
eq(gaia_csv_a_tap(''), null, 'CSV vacío → null');
eq(gaia_csv_a_tap("<!DOCTYPE html>\n<head>\n<title>Leibniz-Institut</title>\n"), null, 'página HTML con 200 (mantenimiento) → null, no una tabla de una columna');
eq(gaia_csv_a_tap("g100,n\n1500,3\n1501\n"), null, 'CSV con una fila cortada → null');
eq(gaia_csv_a_tap("g100,n\r\n"), '{"metadata":[{"name":"g100"},{"name":"n"}],"data":[]}', 'solo cabecera (CRLF) → data vacía');
// #773: un CSV cortado justo en un fin de línea solo se caza con el `nrows` del XML del job.
$XML_AIP = '<uws:job version="1.1" xmlns:uws="http://www.ivoa.net/xml/UWS/v1.0"><uws:phase>COMPLETED</uws:phase><uws:parameters>'
    . '<uws:parameter id="queue">30s</uws:parameter><uws:parameter id="nrows">3</uws:parameter><uws:parameter id="size">93</uws:parameter></uws:parameters></uws:job>';   // AIP real, 2026-12-20
eq(gaia_job_nrows($XML_AIP), 3, 'nrows del XML real de AIP → 3');
eq(gaia_job_nrows(''), null, 'sin XML → nrows null');
eq(gaia_job_nrows('<uws:job><uws:phase>COMPLETED</uws:phase></uws:job>'), null, 'XML sin nrows → null');
eq(gaia_csv_a_tap("g100,n\n1500,3\n1501,2\n", 3), null, 'CSV cortado en un fin de línea (2 filas de 3) → null');
eq(gaia_csv_a_tap("g100,n\n1500,3\n1501,2\n", 2), '{"metadata":[{"name":"g100"},{"name":"n"}],"data":[[1500,3],[1501,2]]}', 'filas = nrows → pasa');
eq(gaia_csv_a_tap("g100,n\n1500,3\n1501,2\n", null), '{"metadata":[{"name":"g100"},{"name":"n"}],"data":[[1500,3],[1501,2]]}', 'sin nrows (XML ilegible) → como antes');
$csv_json = static fn(string $csv, array $data): array => [json_decode((string) gaia_csv_a_tap($csv), true)['data'] ?? null, $data];
[$a, $b] = $csv_json("g100,n,flujo,m2\n1500,3,1.2e-06,5.0E-13\n1501,\"2\",NaN,\n", [[1500, 3, 1.2e-6, 5.0e-13], [1501, 2, null, null]]);
eq($a, $b, 'CSV → filas posicionales; números como número, NaN y vacío como null');
// Muestra real de AIP (job de 3 filas en M7, 2026-12-11): NULL literal, FLOOR como entero.
$real = "ra,dec,phot_g_mean_mag,bprp,astrometric_params_solved,g100\n268.4181553682504,-34.8239420113102,20.335777,NULL,3,2033\n"
    . "268.4214380739061,-34.821546083201035,19.612507,1.8027611,95,1961\n268.41627017403346,-34.820460075040764,20.20805,NULL,95,2020\n";
eq(json_decode((string) gaia_csv_a_tap($real), true)['data'], [[268.4181553682504, -34.8239420113102, 20.335777, null, 3, 2033],
    [268.4214380739061, -34.821546083201035, 19.612507, 1.8027611, 95, 1961], [268.41627017403346, -34.820460075040764, 20.20805, null, 95, 2020]],
    'CSV real de AIP: NULL → null, enteros como enteros, coma flotante intacta');
$fijos = [
    'hist'     => [['paso' => 'hist', 'job' => $JOB_A],
                   "g100,n,flujo,m2\n1500,2,1.0e-6,1.0e-12\n1501,1,9.0e-7,8.1e-13\n",
                   '{"metadata":[{"name":"g100"},{"name":"n"},{"name":"flujo"},{"name":"m2"}],"data":[[1500,2,1.0e-6,1.0e-12],[1501,1,9.0e-7,8.1e-13]]}'],
    'espacial' => [['paso' => 'espacial', 'b' => 1501, 'n' => 2, 'fondo' => [1, 9.0e-7, 8.1e-13], 'job' => $JOB_A],
                   "rx,dy,n,flujo,m2\n2147,-279,1,9.0e-7,8.1e-13\n",
                   '{"metadata":[{"name":"rx"},{"name":"dy"},{"name":"n"},{"name":"flujo"},{"name":"m2"}],"data":[[2147,-279,1,9.0e-7,8.1e-13]]}'],
    'datos'    => [['paso' => 'datos', 'b' => 1501, 'n' => 2, 'fondo' => [1, 9.0e-7, 8.1e-13], 'esp' => [[2147, -279, 1, 9.0e-7, 8.1e-13]], 'job' => $JOB_A],
                   "ra,dec,phot_g_mean_mag,bprp,astrometric_params_solved,ipd_gof_harmonic_amplitude\n268.4630123,-34.7931,15.0012,0.81,31,0.0123\n268.47,-34.79,15.0099,,3,NaN\n",
                   '{"metadata":[{"name":"ra"},{"name":"dec"},{"name":"phot_g_mean_mag"},{"name":"bprp"},{"name":"astrometric_params_solved"},{"name":"ipd_gof_harmonic_amplitude"}],"data":[[268.4630123,-34.7931,15.0012,0.81,31,0.0123],[268.47,-34.79,15.0099,null,3,null]]}'],
];
foreach ($fijos as $paso => [$e, $csv, $json]) {
    eq(gaia_cadena_avance($e, gaia_csv_a_tap($csv), 0.89, 19.5), gaia_cadena_avance($e, $json, 0.89, 19.5), "$paso: el CSV de AIP da lo mismo que el JSON");
}
$fin = gaia_cadena_avance(['paso' => 'datos', 'n' => 1, 'b' => null, 'job' => $JOB_A], gaia_csv_a_tap("ra,dec,phot_g_mean_mag,bprp,astrometric_params_solved\n1,2,15.1,0.5,31\n"), 0.5, 16.0);
eq(json_decode($fin['listo'], true)['release'] ?? null, 'dr4', 'cadena en AIP → respuesta final con release dr4 (criterio 4)');
eq(json_decode($fin['listo'], true)['data'] ?? null, [[1, 2, 15.1, 0.5, 31]], 'y las filas posicionales de siempre');

if ($fallos) { echo "\n$fallos fallo(s).\n"; exit(1); }
echo "\nTodo verde.\n";
