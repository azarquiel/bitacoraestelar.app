#!/usr/bin/env python3
"""#684 · criterio 3: ¿alguna fila del catálogo aparte (ADR 0018) duplica una
fuente de Gaia DR4?

El catálogo (simulador_ocular/resources/js/estrellas-brillantes-datos.js) lleva
las estrellas que Gaia DR3 no trae, en la época 2016.0. Tolerancia del ADR 0018
(decisión 5): una fila duplica a Gaia si hay una fuente a ≤ 2″. DR4 publica sus
posiciones en 2017.5 (ref_epoch); se llevan a 2016.0 con su movimiento propio
antes de medir. Las fuentes sin movimiento propio (2p) se miden tal cual.

    python3 -I scripts/spike_684_brillantes_dr4.py > simulador_ocular/docs/validacion/brillantes_dr4_684.txt
"""
import csv
import io
import json
import math
import os
import re
import ssl
import sys
import urllib.parse
import urllib.request

URL = 'https://gea.esac.esa.int/tap-server/tap/sync'
CTX = ssl.create_default_context(cafile='/etc/ssl/cert.pem') if sys.platform == 'darwin' else None
UA = 'simulador-ocular/1.0'
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
JS = os.path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'estrellas-brillantes-datos.js')
TOL = 2.0          # ″, ADR 0018 decisión 5
BUSCA = 10.0       # ″ de búsqueda: cubre 1,5 años de movimiento propio de hasta ~5″/año
EPOCA = 2016.0
G_GAIA = 10.5     # el corte con el que gen_hipparcos.py cruzó DR3


def filas():
    texto = open(JS, encoding='utf-8').read()
    cuerpo = texto[texto.index('= [') + 2:texto.rindex(']') + 1]
    return json.loads(re.sub(r',\s*\]$', ']', cuerpo))   # coma final del JS


def consulta(ra, dec, release='dr4'):
    q = ("SELECT ra, dec, pmra, pmdec, ref_epoch, phot_g_mean_mag FROM gaia%s.gaia_source " % release +
         
         "WHERE 1=CONTAINS(POINT('ICRS',ra,dec), CIRCLE('ICRS',%.7f,%.7f,%.6f))" % (ra, dec, BUSCA / 3600))
    datos = urllib.parse.urlencode({'REQUEST': 'doQuery', 'LANG': 'ADQL', 'FORMAT': 'csv', 'QUERY': q}).encode()
    req = urllib.request.Request(URL, data=datos, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=120, context=CTX) as r:
        texto = r.read().decode()
    if not texto.startswith('ra,dec'):        # ESA da 200 con HTML de mantenimiento (#628)
        raise SystemExit('ESA no devolvió CSV: %r' % texto[:120])
    return list(csv.DictReader(io.StringIO(texto)))


def separacion(ra1, de1, ra2, de2):
    c = math.cos(math.radians((de1 + de2) / 2))
    return math.hypot((ra1 - ra2) * c, de1 - de2) * 3600


def main():
    fs = filas()
    print('Catálogo aparte (ADR 0018) contra Gaia DR4 (gaiadr4.gaia_source, ESA), #684 criterio 3')
    print('Release comparada: DR4. Tolerancia: fuente DR4 a <= %.1f″ en época %.1f.' % (TOL, EPOCA))
    print('Filas: %d\n' % len(fs))
    dup = 0
    for f in fs:
        ra, dec, g, origen = f[0], f[1], f[2], f[5]
        mejor, crudo = None, None
        for s in consulta(ra, dec):
            r4, d4 = float(s['ra']), float(s['dec'])
            # Lo que ve el cliente: la posición de DR4 tal cual (2017,5), sin propagar.
            dc = separacion(ra, dec, r4, d4)
            if float(s['phot_g_mean_mag']) < G_GAIA and (crudo is None or dc < crudo):
                crudo = dc
            dt = EPOCA - float(s['ref_epoch'] or 2017.5)
            if s['pmra'] and s['pmdec']:
                r4 += float(s['pmra']) / 3.6e6 * dt / math.cos(math.radians(d4))
                d4 += float(s['pmdec']) / 3.6e6 * dt
            d = separacion(ra, dec, r4, d4)
            if mejor is None or d < mejor[0]:
                mejor = (d, s['phot_g_mean_mag'])
        marca = ''
        if mejor and mejor[0] <= TOL:
            dup += 1
            marca = '  DUPLICA'
        print('%11.6f %+11.6f  G %5.2f  %-9s  DR4 más cercana: %s%s  | sin propagar, G < %.1f: %s' % (
            ra, dec, g, origen,
            ('%.2f″ (G %s)' % mejor) if mejor else 'ninguna a <= %.0f″' % BUSCA, marca,
            G_GAIA, ('%.2f″' % crudo) if crudo is not None else '—'))
    print('\nFilas que duplican una fuente DR4 a <= %.1f″: %d de %d' % (TOL, dup, len(fs)))
    # Control (ADR 0048, H14): con DR3 la regla del cliente no borra ninguna fila.
    borra3 = 0
    print('\nControl DR3 (ADR 0048, H14): filas con fuente DR3 G < %.1f a <= %.1f″' % (G_GAIA, TOL))
    for f in fs:
        for s in consulta(f[0], f[1], 'dr3'):
            d = separacion(f[0], f[1], float(s['ra']), float(s['dec']))
            if float(s['phot_g_mean_mag']) < G_GAIA and d <= TOL:
                borra3 += 1
                print('%11.6f %+11.6f  G %5.2f  %-9s  DR3 a %.2f″ (G %.2f)' % (f[0], f[1], f[2], f[5], d, float(s['phot_g_mean_mag'])))
                break
    print('Control DR3: filas que la regla del cliente (G < %.1f a <= %.1f″) borraría con DR3: %d de %d' % (G_GAIA, TOL, borra3, len(fs)))


if __name__ == '__main__':
    main()
