#!/usr/bin/env python3
"""#722 · Conos de Gaia DR3 y DR4 y catálogos HST/ACS GCS de los elegidos (ADR 0050).

Mismo servidor (ESA), consulta y formato que scripts/spike_684_descargar.py
(ra,dec,g,bp_rp,p56). Centros de Harris y radio 0,06° en dr4_722/campos.json
(`node scripts/spike_722.js --campos`). Cada cono (o banda) se compara con un
COUNT(*) de la misma consulta: si faltan filas (tope del síncrono), se baja en
bandas de G disjuntas, cada una comprobada igual; si una banda tampoco cuadra,
el cúmulo queda sin cono y spike_722.js lo da por no medible. Cada consulta se
reintenta 3 veces (revisión H3: un fallo de red no puede excluir un cúmulo).

    python3 -I scripts/spike_722_descargar.py [hst|dr3|dr4 ...]

HST: MAST /pub/hlsp/acsggct/<id>/..._r.rdviq.cal.adj.zpt -> ~/datos-externos/hst722/<id>.zpt (fuera del repo).
"""
import csv
import io
import json
import os
import ssl
import sys
import time
import urllib.parse
import urllib.request

URL = 'https://gea.esac.esa.int/tap-server/tap/sync'
MAST = 'https://archive.stsci.edu/pub/hlsp/acsggct/%s/hlsp_acsggct_hst_acs-wfc_%s_r.rdviq.cal.adj.zpt'
CTX = ssl.create_default_context(cafile='/etc/ssl/cert.pem') if sys.platform == 'darwin' else None
UA = 'simulador-ocular/1.0'
INTENTOS = 3
BANDAS = [(None, 18), (18, 19), (19, 20), (20, 20.5), (20.5, 21), (21, None)]
SALIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'simulador_ocular', 'docs', 'validacion', 'dr4_722')
HST = os.path.expanduser('~/datos-externos/hst722')
with open(os.path.join(SALIDA, 'campos.json')) as f:
    CAMPOS = json.load(f)


def tap(q):
    datos = urllib.parse.urlencode({'REQUEST': 'doQuery', 'LANG': 'ADQL', 'FORMAT': 'csv', 'QUERY': q}).encode()
    for intento in range(INTENTOS):
        try:
            req = urllib.request.Request(URL, data=datos, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=600, context=CTX) as r:
                texto = r.read().decode()
            if texto.lstrip().startswith('<'):   # ESA da 200 con HTML de mantenimiento (#628)
                raise RuntimeError('ESA no devolvió CSV: %r' % texto[:120])
            return list(csv.reader(io.StringIO(texto)))
        except Exception:
            if intento == INTENTOS - 1:
                raise
            time.sleep(30)


def consulta(release, c, gmin=None, gmax=None):
    """Filas del cono, o None si no cuadran con su COUNT(*)."""
    param = 'astrometric_params' if release == 'dr4' else 'astrometric_params_solved'   # #681
    corte = ''.join([' AND phot_g_mean_mag >= %s' % gmin if gmin is not None else '',
                     ' AND phot_g_mean_mag < %s' % gmax if gmax is not None else ''])
    donde = (" FROM gaia%s.gaia_source WHERE phot_g_mean_mag IS NOT NULL%s"
             " AND 1=CONTAINS(POINT('ICRS',ra,dec), CIRCLE('ICRS',%s,%s,%s))" % (release, corte, c['ra'], c['dec'], c['radio']))
    n = int(tap('SELECT COUNT(*) AS n' + donde)[1][0])
    filas = tap('SELECT ra, dec, phot_g_mean_mag, bp_rp, %s' % param + donde)
    if filas[0][:3] != ['ra', 'dec', 'phot_g_mean_mag']:
        raise RuntimeError('cabecera inesperada: %r' % filas[0])
    return filas[1:] if len(filas) - 1 == n else None


def cono(release, cid):
    ruta = os.path.join(SALIDA, '%s_%s.csv' % (cid, release))
    if os.path.exists(ruta):
        return
    c = CAMPOS[cid]
    filas = consulta(release, c)
    if filas is None:
        filas = []
        for gmin, gmax in BANDAS:
            b = consulta(release, c, gmin, gmax)
            if b is None:
                print('%s %s: banda G %s-%s no cuadra con su COUNT; sin cono' % (cid, release, gmin, gmax))
                return
            filas += b
    with open(ruta, 'w') as f:
        f.write('ra,dec,g,bp_rp,p56\n')
        for ra, dec, g, bprp, par in filas:
            # p56 = 1 si la astrometría es de 5 o 6 parámetros (31 o 95), lo que cuenta la Tabla A.1.
            f.write('%.7f,%.7f,%.3f,%s,%d\n' % (float(ra), float(dec), float(g),
                                               ('%.3f' % float(bprp)) if bprp else '', par in ('31', '95')))
    print('%s %s: %d filas -> %s' % (cid, release, len(filas), os.path.relpath(ruta)))


def hst(cid):
    ruta = os.path.join(HST, cid + '.zpt')
    if os.path.exists(ruta):
        return
    for intento in range(INTENTOS):
        try:
            req = urllib.request.Request(MAST % (cid, cid), headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=600, context=CTX) as r, open(ruta + '.parcial', 'wb') as f:
                while True:
                    b = r.read(1 << 20)
                    if not b:
                        break
                    f.write(b)
            break
        except Exception:
            if intento == INTENTOS - 1:
                raise
            time.sleep(30)
    os.replace(ruta + '.parcial', ruta)
    print('%s hst -> %s (%d bytes)' % (cid, ruta, os.path.getsize(ruta)))


if __name__ == '__main__':
    pedidos = sys.argv[1:] or ['hst', 'dr3', 'dr4']
    if any(p not in ('hst', 'dr3', 'dr4') for p in pedidos):
        raise SystemExit('uso: spike_722_descargar.py [hst|dr3|dr4 ...]')
    os.makedirs(HST, exist_ok=True)
    for cid in CAMPOS:
        for p in pedidos:
            try:
                hst(cid) if p == 'hst' else cono(p, cid)
            except Exception as e:   # un cúmulo caído no para los demás; spike_722.js lo da por no medible
                print('%s %s: FALLO %s' % (cid, p, e))
