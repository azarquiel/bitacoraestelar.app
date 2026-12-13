#!/usr/bin/env python3
"""#735 · ¿M10 de DR4 está en la escala de M10 de DR3? Sonda en campos SIN cúmulo.

Los hiperparámetros de Cantat-Gaudin et al. 2023 se ajustaron con el M10 de DR3. DR4 tiene
el doble de tránsitos por fuente: si las de ≤ 10 tránsitos fueran otra cola, M10(DR4) saldría
de la escala calibrada. Ningún campo de aquí es un cúmulo juzgado en el ADR 0054.

    python3 -I scripts/spike_735_escala_m10.py > simulador_ocular/docs/validacion/dr4_735/escala_m10.txt
"""
import csv
import math
import io
import ssl
import statistics
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

URL = 'https://gea.esac.esa.int/tap-server/tap/sync'
CTX = ssl.create_default_context(cafile='/etc/ssl/cert.pem') if sys.platform == 'darwin' else None
# (ra, dec, radio °, etiqueta). (100, 10) y (270, −40) son de latitud baja: densos, sin cúmulo.
# (270, −40) a 0,2° topa con las 50 000 filas síncronas: va a 0,05°.
CAMPOS = [(180, 30, 0.5, 'b alta'), (30, -30, 0.2, 'b alta'), (250, 60, 0.2, 'b alta'),
          (330, -60, 0.2, 'b alta'), (100, 10, 0.2, 'b baja'), (270, -40, 0.05, 'b baja')]
# Núcleos densos fuera de todo criterio del ADR 0054: ni Tabla A.1 (26), ni controles de #722
# (dr4_722/), ni M13, M3, M5, NGC 6752. Únicos que llegan a M10 < Mbreak, donde S depende de M10.
CUMULOS = [('NGC 6266', 255.3033, -30.1136), ('NGC 6864', 301.5200, -21.9214)]
ANILLOS = [(0, 0.5), (0.5, 1), (1, 1.5), (1.5, 3)]  # arcmin
MIN_TRAZ = 20  # mínimo del paquete gaiaunlimited (modo patch)
# Tolerancia, fijada ANTES de correr: |c_DR4 − c_DR3| ≤ 3 puntos en G 15-16, 16-17 y 17-18 con S
# del código 7472a9a. Es un tercio del listón de 10 puntos de los criterios 2 y 5 de #735.
TOL = 0.03
P = dict(ax=0.9848761, bx=0.6473156, cx=0.6929085, ay=-0.0039354, by=0.2230529, cy=-0.0933188,
         az=0.0061441, bz=0.0368171, cz=0.3514056, lim=20.5193696)


def par(m10, a, b, c):
    return a * m10 + b if m10 <= P['lim'] else c * m10 + (a - c) * P['lim'] + b


def s_tcg(g, m10):  # gaiaunlimited surveyTCG.py l.256-302, commit 7472a9a
    x, y, z = (par(m10, P['a' + k], P['b' + k], P['c' + k]) for k in 'xyz')
    return 1 - (0.5 * (math.tanh((g - x) / y) + 1)) ** z


def bajar(release, ra, dec, radio):
    q = ("SELECT ra, dec, phot_g_mean_mag, astrometric_matched_transits FROM gaia%s.gaia_source"
         " WHERE phot_g_mean_mag IS NOT NULL AND 1=CONTAINS(POINT('ICRS',ra,dec), CIRCLE('ICRS',%s,%s,%s))"
         % (release, ra, dec, radio))
    datos = urllib.parse.urlencode({'REQUEST': 'doQuery', 'LANG': 'ADQL', 'FORMAT': 'csv', 'QUERY': q}).encode()
    req = urllib.request.Request(URL, data=datos, headers={'User-Agent': 'simulador-ocular/1.0'})
    for intento in range(4):  # ESA da 503 sueltos
        try:
            with urllib.request.urlopen(req, timeout=300, context=CTX) as r:
                texto = r.read().decode()
            break
        except urllib.error.HTTPError as e:
            if e.code != 503 or intento == 3:
                raise
            time.sleep(30)
    if not texto.startswith('ra,'):
        raise SystemExit('%s (%s, %s): ESA no devolvió CSV: %r' % (release, ra, dec, texto[:120]))
    filas = [(float(a), float(d), float(g), int(t)) for a, d, g, t in list(csv.reader(io.StringIO(texto)))[1:]]
    if len(filas) >= 50000:
        raise SystemExit('%s (%s, %s): tope síncrono de ESA, cono incompleto' % (release, ra, dec))
    return filas


print('campo            release  N      N(t<=10)  M10     mediana de tránsitos')
for ra, dec, radio, etiqueta in CAMPOS:
    m10 = {}
    for release in ('dr3', 'dr4'):
        filas = [(g, t) for _, _, g, t in bajar(release, ra, dec, radio)]
        trazadores = [g for g, t in filas if t <= 10]
        m10[release] = statistics.median(trazadores)
        print('(%3d, %3d) %-6s %s      %-6d %-9d %.3f  %d' % (ra, dec, etiqueta, release, len(filas), len(trazadores),
                                                         m10[release], statistics.median_low(t for _, t in filas)))
    print('                 DR4 − DR3: %+.3f' % (m10['dr4'] - m10['dr3']))


def sep_arcmin(ra, dec, ra0, dec0):
    d = math.radians
    c = (math.sin(d(dec)) * math.sin(d(dec0)) + math.cos(d(dec)) * math.cos(d(dec0)) * math.cos(d(ra - ra0)))
    return math.degrees(math.acos(min(1, c))) * 60


print()
print('Tolerancia: |c_DR4 − c_DR3| ≤ %d puntos en G 15-18; mínimo %d trazadores por anillo' % (TOL * 100, MIN_TRAZ))
print('cúmulo    anillo′   N3/N4 traz   M10 DR3  M10 DR4  Δ       Δc G15.5  G16.5  G17.5  veredicto')
fallos = 0
for nombre, ra0, dec0 in CUMULOS:
    conos = {rel: bajar(rel, ra0, dec0, ANILLOS[-1][1] / 60) for rel in ('dr3', 'dr4')}
    for r0, r1 in ANILLOS:
        tr = {rel: [g for a, d, g, t in filas if t <= 10 and r0 <= sep_arcmin(a, d, ra0, dec0) < r1]
              for rel, filas in conos.items()}
        n3, n4 = len(tr['dr3']), len(tr['dr4'])
        if min(n3, n4) < MIN_TRAZ:
            fallos += 1
            print('%-9s %3.1f-%3.1f   %4d/%-4d    pocos trazadores: FALLA' % (nombre, r0, r1, n3, n4))
            continue
        m3, m4 = statistics.median(tr['dr3']), statistics.median(tr['dr4'])
        dc = [s_tcg(g, m4) - s_tcg(g, m3) for g in (15.5, 16.5, 17.5)]
        ok = all(abs(x) <= TOL for x in dc)
        fallos += not ok
        print('%-9s %3.1f-%3.1f   %4d/%-4d    %.3f   %.3f   %+.3f  %+5.1f  %+5.1f  %+5.1f  %s' % (
            nombre, r0, r1, n3, n4, m3, m4, m4 - m3, *(100 * x for x in dc), 'pasa' if ok else 'FALLA'))
print('VEREDICTO: %s (%d anillos fuera)' % ('misma escala' if not fallos else 'NO hay ruta DR4 sin perilla', fallos))
