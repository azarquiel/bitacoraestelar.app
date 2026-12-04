#!/usr/bin/env python3
"""#680 · Conos de Gaia DR3 y DR4 para el ADR 0044 (DR4 frente a DR3 en campos densos).

Las dos releases salen del MISMO servidor (ESA): así lo único que cambia entre ficheros es
la release, no el proveedor ni su corte. Sin TOP ni corte en G: el arnés corta después.

    python3 -I scripts/spike_680_descargar.py dr3        # antes del prerregistro
    python3 -I scripts/spike_680_descargar.py dr4        # después de su commit

Escribe simulador_ocular/docs/validacion/dr4_680/<campo>_<release>.csv (ra,dec,g).

Radios de campos.json: 0,06° (3,6′) en los globulares cubre la diagonal del campo de ACS
(≈2,4′); con 0,25° NGC 6752 llegaba al límite síncrono de 50 000 filas. M67 lleva 0,5°:
con 0,06° salían pocas filas, sin potencia para el control.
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
SALIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                      '..', 'simulador_ocular', 'docs', 'validacion', 'dr4_680')
# Centros (Harris 2010 / WEBDA) y radios: el mismo campos.json que lee spike_680_dr4.js.
with open(os.path.join(SALIDA, 'campos.json')) as f:
    CAMPOS = json.load(f)


def bajar(release, campo):
    ra, dec, radio = CAMPOS[campo]['ra'], CAMPOS[campo]['dec'], CAMPOS[campo]['radio']
    q = ("SELECT ra, dec, phot_g_mean_mag FROM gaia%s.gaia_source WHERE phot_g_mean_mag IS NOT NULL"
         " AND 1=CONTAINS(POINT('ICRS',ra,dec), CIRCLE('ICRS',%s,%s,%s))" % (release, ra, dec, radio))
    datos = urllib.parse.urlencode({'REQUEST': 'doQuery', 'LANG': 'ADQL', 'FORMAT': 'csv',
                                    'QUERY': q}).encode()
    req = urllib.request.Request(URL, datos, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=300, context=CTX) as r:
        texto = r.read().decode()
    # La ESA respondía 200 con HTML de mantenimiento antes de DR4 (#628): se mira la cabecera.
    if not texto.startswith('ra,dec,phot_g_mean_mag'):
        raise SystemExit('%s %s: respuesta inesperada: %r' % (release, campo, texto[:120]))
    filas = list(csv.reader(io.StringIO(texto)))[1:]
    if len(filas) >= 50000:  # límite síncrono de la ESA: el cono saldría truncado sin avisar
        raise SystemExit('%s %s: %d filas, truncado' % (release, campo, len(filas)))
    ruta = os.path.join(SALIDA, '%s_%s.csv' % (campo, release))
    with open(ruta, 'w') as f:
        f.write('ra,dec,g\n')
        for ra_, de_, g in filas:
            f.write('%.7f,%.7f,%.3f\n' % (float(ra_), float(de_), float(g)))
    print('%s %s: %d filas -> %s' % (release, campo, len(filas), os.path.relpath(ruta)))


if __name__ == '__main__':
    release = sys.argv[1] if len(sys.argv) > 1 else ''
    if release not in ('dr3', 'dr4'):
        raise SystemExit('uso: spike_680_descargar.py dr3|dr4')
    os.makedirs(SALIDA, exist_ok=True)
    for c in CAMPOS:
        bajar(release, c)
