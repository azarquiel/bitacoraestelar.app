<?php
declare(strict_types=1);
/* Test de la limpieza de scripts/medir_esa_teselas_710.php (#733): `limpiar borrar`
   solo puede borrar los jobs que lanzó el script, porque la cuenta de ESA es la de
   producción. Sin red:  php scripts/test_medir_esa_710.php
   El XML es el de un job real de ESA (2026-12-10), sin la cuenta ni la IP. */

require __DIR__ . '/medir_esa_teselas_710.php';

$fallos = 0;
function eq($a, $b, string $et): void {
    global $fallos;
    if ($a === $b) { echo "  ok   $et\n"; }
    else { $fallos++; echo "  FALLA $et\n         esperado " . var_export($b, true) . "\n         obtenido " . var_export($a, true) . "\n"; }
}

/** XML de un job de ESA con los parámetros dados (id => valor). */
function job_xml(array $param): string {
    $p = '';
    foreach ($param as $id => $v) {
        $p .= "<uws:parameter id=\"$id\"><![CDATA[$v]]></uws:parameter>\n";
    }
    return <<<XML
<?xml version="1.0" encoding="UTF-8"?>
<uws:job version="1.0"  xmlns:uws="http://www.ivoa.net/xml/UWS/v1.0">
<uws:jobId><![CDATA[c771b742-f4f1-11f1-8544-bc97e148b76b-O]]></uws:jobId>
<uws:runId/>
<uws:ownerId><![CDATA[cuenta]]></uws:ownerId>
<uws:phase>PENDING</uws:phase>
<uws:creationTime>2026-12-10T23:31:09.561Z</uws:creationTime>
<uws:executionDuration>7200</uws:executionDuration>
<uws:parameters>
<uws:parameter id="format"><![CDATA[json]]></uws:parameter>
<uws:parameter id="lang"><![CDATA[ADQL]]></uws:parameter>
{$p}<uws:parameter id="user_agent"><![CDATA[simulador-ocular/1.0]]></uws:parameter>
</uws:parameters>
<uws:results>
</uws:results>
</uws:job>
XML;
}

echo "es_propio_710 (ESA guarda RUNID como parámetro `runid`; <uws:runId/> queda vacío):\n";
eq(es_propio_710(job_xml(['query' => 'SELECT 1', 'runid' => MARCA_710])), true, 'job con la marca del script');
eq(es_propio_710(job_xml(['query' => 'SELECT 1'])), false, 'job del proxy de producción (sin runid)');
eq(es_propio_710(job_xml(['query' => 'SELECT 1', 'runid' => 'otro'])), false, 'job con otro runid');
eq(es_propio_710(job_xml(['query' => 'SELECT 1', 'runid' => MARCA_710 . '-x'])), false, 'runid que solo empieza por la marca');
eq(es_propio_710(job_xml(['query' => "SELECT '" . MARCA_710 . "'", 'jobname' => MARCA_710])), false, 'la marca en la consulta o en otro parámetro no cuenta');
eq(es_propio_710(''), false, 'respuesta vacía (fallo de red)');

echo "param_710 (solo los jobs de ESA llevan la marca):\n";
eq(param_710('hist', 268.463, -34.793, 0.1, null, 'esa')['RUNID'] ?? null, MARCA_710, 'ESA lleva RUNID');
eq(array_key_exists('RUNID', param_710('hist', 268.463, -34.793, 0.1, null, 'aip')), false, 'AIP no (limpiar no toca AIP)');

echo "datos sin B (sale antes de tocar la red):\n";
foreach (['', ' x', ' 12.5'] as $b) {
    exec('php ' . escapeshellarg(__DIR__ . '/medir_esa_teselas_710.php') . " datos$b 2>&1", $sal, $cod);
    eq($cod, 2, 'datos' . ($b === '' ? ' (sin B)' : $b) . ' → exit 2');
}

echo $fallos ? "\n$fallos FALLO(S)\n" : "\nTodo en verde\n";
exit($fallos ? 1 : 0);
