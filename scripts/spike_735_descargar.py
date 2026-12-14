#!/usr/bin/env python3
"""#735 · Conos de Gaia con tránsitos para la regla de M10 (ADR 0054, «Datos»).

Cúmulos, releases y radios en dr4_735/campos.json: centro y r_h de Harris, radio 4 r_h
(o 132″ si es mayor, en los de la Tabla A.1). Consulta y formato de spike_722_descargar.py
más t = astrometric_matched_transits. Siempre por ESA asíncrono (los conos de 4 r_h pasan
de las 50 000 filas del síncrono); cada cono se compara con su COUNT(*) y, si no cuadra,
no se escribe. Solo baja: M10 y f se calculan en otro script, después.

    python3 -I scripts/spike_735_descargar.py [dr3|dr4 ...]

Conos -> ~/datos-externos/dr4_735/<id>_<release>.csv (fuera del repo: cientos de MB).
Resumen (filas por cono) -> simulador_ocular/docs/validacion/dr4_735/conos.txt.
"""
import csv
import io
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from spike_722_descargar import CTX, UA, tap  # noqa: E402  (síncrono con reintentos, para el COUNT)

ASYNC = 'https://gea.esac.esa.int/tap-server/tap/async'

VAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'simulador_ocular', 'docs', 'validacion', 'dr4_735')
SALIDA = os.path.expanduser('~/datos-externos/dr4_735')
MAXREC = 5_000_000
with open(os.path.join(VAL, 'campos.json')) as f:
    CAMPOS = json.load(f)


class _SinRedir(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a):
        return None


_abrir = urllib.request.build_opener(_SinRedir, urllib.request.HTTPSHandler(context=CTX)).open


def _get(url, datos=None, timeout=300):
    with urllib.request.urlopen(urllib.request.Request(url, data=datos, headers={'User-Agent': UA}),
                                timeout=timeout, context=CTX) as r:
        return r.read()


def tap_async(q):
    """Job UWS de ESA: crea, lanza, espera y recoge el CSV (gen_avance_gaia.tap_async sin numpy)."""
    datos = urllib.parse.urlencode({'REQUEST': 'doQuery', 'LANG': 'ADQL', 'QUERY': q,
                                    'FORMAT': 'csv', 'MAXREC': str(MAXREC)}).encode()
    try:
        _abrir(urllib.request.Request(ASYNC, data=datos, headers={'User-Agent': UA}), timeout=120)
        raise RuntimeError('UWS: el POST no devolvió 303')
    except urllib.error.HTTPError as e:
        if e.code not in (301, 302, 303):
            raise
        job = e.headers['Location']
    _get(job + '/phase', b'PHASE=RUN')
    while True:
        fase = _get(job + '/phase', timeout=60).decode().strip()
        if fase in ('COMPLETED', 'ERROR', 'ABORTED'):
            break
        time.sleep(10)
    if fase != 'COMPLETED':
        raise RuntimeError('job %s: %s' % (fase, _get(job + '/error')[:300]))
    return list(csv.reader(io.StringIO(_get(job + '/results/result', timeout=1800).decode())))


def cono(release, cid):
    ruta = os.path.join(SALIDA, '%s_%s.csv' % (cid, release))
    if os.path.exists(ruta):
        return sum(1 for _ in open(ruta)) - 1
    c = CAMPOS[cid]
    param = 'astrometric_params' if release == 'dr4' else 'astrometric_params_solved'   # #681
    donde = (" FROM gaia%s.gaia_source WHERE phot_g_mean_mag IS NOT NULL"
             " AND 1=CONTAINS(POINT('ICRS',ra,dec), CIRCLE('ICRS',%s,%s,%s))" % (release, c['ra'], c['dec'], c['radio']))
    cuenta = tap('SELECT COUNT(*) AS n' + donde)
    assert cuenta
    n = int(cuenta[1][0])
    filas = tap_async('SELECT ra, dec, phot_g_mean_mag, bp_rp, %s, astrometric_matched_transits' % param + donde)
    if filas[0][:3] != ['ra', 'dec', 'phot_g_mean_mag']:
        raise RuntimeError('cabecera inesperada: %r' % filas[0])
    if len(filas) - 1 != n:
        raise RuntimeError('%d filas frente a COUNT %d' % (len(filas) - 1, n))
    with open(ruta + '.parcial', 'w') as f:
        f.write('ra,dec,g,bp_rp,p56,t\n')
        for ra, dec, g, bprp, par, t in filas[1:]:
            # p56 = 1 si la astrometría es de 5 o 6 parámetros (31 o 95), lo que cuenta la Tabla A.1.
            f.write('%.7f,%.7f,%.3f,%s,%d,%s\n' % (float(ra), float(dec), float(g),
                                                  ('%.3f' % float(bprp)) if bprp else '', par in ('31', '95'), t))
    os.replace(ruta + '.parcial', ruta)
    return n


if __name__ == '__main__':
    pedidos = sys.argv[1:] or ['dr3', 'dr4']
    if any(p not in ('dr3', 'dr4') for p in pedidos):
        raise SystemExit('uso: spike_735_descargar.py [dr3|dr4 ...]')
    os.makedirs(SALIDA, exist_ok=True)
    lineas = []
    for cid in sorted(CAMPOS):
        for rel in pedidos:
            if rel not in CAMPOS[cid]['releases']:
                continue
            try:
                n = cono(rel, cid)
                lineas.append('%-8s %s  radio %5.2f′  %8d filas' % (cid, rel, CAMPOS[cid]['radio'] * 60, n))
            except Exception as e:   # un cono caído no para los demás; el criterio que lo usa lo da por no medible
                lineas.append('%-8s %s  FALLO %s' % (cid, rel, e))
            print(lineas[-1], flush=True)
    with open(os.path.join(VAL, 'conos.txt'), 'w') as f:
        f.write('Conos de #735 (ADR 0054). Fuera del repo: ~/datos-externos/dr4_735/<id>_<release>.csv\n')
        f.write('\n'.join(lineas) + '\n')
