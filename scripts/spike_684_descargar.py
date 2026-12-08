#!/usr/bin/env python3
"""#684 · Conos de Gaia DR3 y DR4 con BP−RP para la conservación del ADR 0045.

Los de #680 (dr4_680/) solo traen ra,dec,g; la conservación pasa el flujo a V
con magVGaia, que necesita el color. Mismo servidor (ESA), mismos centros y
radios (dr4_680/campos.json), sin corte en G: lo único que cambia entre
ficheros es la release.

    python3 -I scripts/spike_684_descargar.py dr3|dr4

Escribe simulador_ocular/docs/validacion/dr4_684/<campo>_<release>.csv (ra,dec,g,bp_rp,p56).
"""
import csv
import io
import json
import os
import ssl
import sys
import urllib.parse
import urllib.request

URL = 'https://gea.esac.esa.int/tap-server/tap/sync'
CTX = ssl.create_default_context(cafile='/etc/ssl/cert.pem') if sys.platform == 'darwin' else None
UA = 'simulador-ocular/1.0'
VAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'simulador_ocular', 'docs', 'validacion')
SALIDA = os.path.join(VAL, 'dr4_684')
with open(os.path.join(VAL, 'dr4_680', 'campos.json')) as f:
    CAMPOS = json.load(f)


def bajar(release, campo):
    c = CAMPOS[campo]
    # DR4 llama `astrometric_params` a la `astrometric_params_solved` de DR3, con los mismos códigos (#681).
    param = 'astrometric_params' if release == 'dr4' else 'astrometric_params_solved'
    q = ("SELECT ra, dec, phot_g_mean_mag, bp_rp, %s FROM gaia%s.gaia_source WHERE phot_g_mean_mag IS NOT NULL"
         " AND 1=CONTAINS(POINT('ICRS',ra,dec), CIRCLE('ICRS',%s,%s,%s))" % (param, release, c['ra'], c['dec'], c['radio']))
    datos = urllib.parse.urlencode({'REQUEST': 'doQuery', 'LANG': 'ADQL', 'FORMAT': 'csv', 'QUERY': q}).encode()
    req = urllib.request.Request(URL, data=datos, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=300, context=CTX) as r:
        texto = r.read().decode()
    if not texto.startswith('ra,dec,phot_g_mean_mag'):   # ESA da 200 con HTML de mantenimiento (#628)
        raise SystemExit('%s %s: ESA no devolvió CSV: %r' % (campo, release, texto[:120]))
    filas = list(csv.reader(io.StringIO(texto)))[1:]
    if len(filas) >= 50000:
        raise SystemExit('%s %s: tope síncrono de ESA, cono incompleto' % (campo, release))
    ruta = os.path.join(SALIDA, '%s_%s.csv' % (campo, release))
    with open(ruta, 'w') as f:
        f.write('ra,dec,g,bp_rp,p56\n')
        for ra, dec, g, bprp, par in filas:
            # p56 = 1 si la fila tiene astrometría de 5 o 6 parámetros (31 o 95), lo que cuenta la Tabla A.1.
            f.write('%.7f,%.7f,%.3f,%s,%d\n' % (float(ra), float(dec), float(g),
                                               ('%.3f' % float(bprp)) if bprp else '', par in ('31', '95')))
    print('%s %s: %d filas -> %s' % (campo, release, len(filas), os.path.relpath(ruta)))


if __name__ == '__main__':
    release = sys.argv[1] if len(sys.argv) > 1 else ''
    if release not in ('dr3', 'dr4'):
        raise SystemExit('uso: spike_684_descargar.py dr3|dr4')
    os.makedirs(SALIDA, exist_ok=True)
    for c in ('m13', 'ngc6752'):
        bajar(release, c)
