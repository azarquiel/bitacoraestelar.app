#!/usr/bin/env python3
"""Spike del techo de Gaia (#654, ADR 0039 «El techo de Gaia»): densidad de
todas las fuentes de Gaia DR3 por anillo de r_h en M13 y en los seis externos,
universalidad de la meseta y signo de la prioridad por brillo.

Lee los bancos de formato 2 (r1v2/, filas de 13 B) con `leer_banco` de
gen_banco_globulares.py. Cuenta todas las filas: miembros y campo, 2p y 5/6p,
con color o sin él. La predicción sin techo (Trager × LF × G ≤ 20) sale del
modelo, `node scripts/spike_654_prediccion.js --json`; el fondo de campo, del
anillo 0,95-1,08° del propio banco.

Aborta (código 2, sin escribir nada) si un banco no se puede leer como
formato 2, si le falta el byte `astro`, si sus filas con marca de campo no son
las de la cabecera, o si una fila (ra, dec, G) sale en dos bancos. El mensaje
dice qué banco y qué invariante.

  python3 scripts/spike_techo_gaia.py <carpeta r1v2> [--salida <fichero>]

Formato 1 (r1/) y solo M13: commit 350efc3 (spike_techo_gaia_m13.py)."""
import json
import math
import os
import subprocess
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_banco_globulares as B  # noqa: E402

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
M13 = 'NGC 6205'
EXTERNOS = ['NGC 104', 'NGC 6397', 'NGC 7078', 'NGC 6656', 'NGC 5139', 'NGC 6752']
BORDES = [0, 0.25, 0.5, 1, 2, 4]
FONDO = (0.95, 1.08)          # ° (fuera de r_t en los 7)
# Listones del prerregistro (ADR 0039, commit 43eb7f4). No se mueven.
ADMISION = 2.0
BANDA = 0.25
MITAD = 0.5
MIN_CUMULOS = 4
SIGMAS = 2.0


class Abortar(Exception):
    pass


def cargar(bancos):
    """{id: bytes} → {id: filas}; Abortar con banco e invariante."""
    out = {}
    for ident, datos in bancos.items():
        try:
            b = B.leer_banco(datos)
        except ValueError as e:
            raise Abortar('%s: no es un banco de formato 2 (%s)' % (ident, e))
        f = b['filas']
        if 'astro' not in f.dtype.names:
            raise Abortar('%s: falta el byte astro' % ident)
        campo = int(np.count_nonzero(f['g'] & B.BIT_CAMPO))
        if campo != b['campo']:
            raise Abortar('%s: %d filas con marca de campo, la cabecera dice %d' % (ident, campo, b['campo']))
        out[ident] = b
    # Fila = (ra, dec, G sin la marca de campo); repetida dentro de un banco no cuenta.
    ids = list(out)
    claves, quien = [], []
    for k, ident in enumerate(ids):
        f = out[ident]['filas']
        c = np.unique(np.ascontiguousarray(np.stack(
            [f['ra'].view('<u4'), f['dec'].view('<u4'), (f['g'] & 0x7FFF).astype('<u4')], 1)).view('V12').ravel())
        claves.append(c)
        quien.append(np.full(c.size, k))
    claves, quien = np.concatenate(claves), np.concatenate(quien)
    orden = np.argsort(claves, kind='stable')
    c, q = claves[orden], quien[orden]
    rep = np.nonzero(c[1:] == c[:-1])[0]
    if rep.size:
        j = rep[0]
        ra, dec = np.frombuffer(c[j].tobytes()[:8], '<f4')
        raise Abortar('%s y %s: una fila (ra %.6f, dec %.6f) sale en dos bancos' % (ids[q[j]], ids[q[j + 1]], ra, dec))
    return out


def separacion(ra, dec, ra0, dec0):
    """Grados, haversine."""
    r = np.radians
    a = np.sin((r(dec) - r(dec0)) / 2) ** 2 + np.cos(r(dec)) * np.cos(r(dec0)) * np.sin((r(ra) - r(ra0)) / 2) ** 2
    return np.degrees(2 * np.arcsin(np.sqrt(a)))


def area(a, b):
    """deg² del anillo [a, b) en grados (casquete)."""
    return 2 * math.pi * (math.cos(math.radians(a)) - math.cos(math.radians(b))) * (180 / math.pi) ** 2


def medir(b, rh_arcmin):
    f = b['filas']
    r = separacion(f['ra'].astype(float), f['dec'].astype(float), b['ra'], b['dec'])
    g = (f['g'] & 0x7FFF) / 1000.
    rh = rh_arcmin / 60
    an = []
    for a, c in zip(BORDES, BORDES[1:]):
        m = (r >= a * rh) & (r < c * rh)
        an.append({'a': a, 'b': c, 'n': int(m.sum()), 'dens': m.sum() / area(a * rh, c * rh), 'g': g[m]})
    mf = (r >= FONDO[0]) & (r < FONDO[1])
    fondo = mf.sum() / area(*FONDO)
    g_med = float(np.median(an[2]['g']))
    f0 = float(np.mean(an[0]['g'] > g_med))
    f2 = float(np.mean(an[2]['g'] > g_med))
    sigma = math.sqrt(f0 * (1 - f0) / an[0]['n'] + f2 * (1 - f2) / an[2]['n'])
    return {'anillos': an, 'fondo': fondo, 'g_med': g_med, 'f0': f0, 'f2': f2, 'sigma': sigma}


def veredicto(med, pred):
    """med/pred: {id: …}. Aplica la regla del prerregistro; devuelve (líneas, pasa)."""
    L = []
    p13 = pred[M13]['anillos'][2]['sin'] + med[M13]['fondo']
    listo = ADMISION * p13
    L.append('Admisión: sin techo en ≤0,25 (miembros + fondo) ≥ %.0f × M13 en 0,5-1 = %.2f M/deg²' % (ADMISION, listo / 1e6))
    adm = []
    for i in EXTERNOS:
        p0 = pred[i]['anillos'][0]['sin'] + med[i]['fondo']
        entra = p0 >= listo
        L.append('  %-9s %7.2f  %s' % (i, p0 / 1e6, 'entra' if entra else 'fuera'))
        if entra:
            adm.append(i)
    N = len(adm)
    if N < MIN_CUMULOS:
        L.append('Admitidos %d < %d: SIN POTENCIA, la historia no pasa.' % (N, MIN_CUMULOS))
        return L, False

    mes = {i: med[i]['anillos'][0]['dens'] for i in adm}
    n_techo = float(np.median(list(mes.values())))
    L.append('')
    L.append('N_techo = mediana de las mesetas = %.3f M/deg²' % (n_techo / 1e6))
    L.append('cúmulo     meseta  /N_techo  ±25%%   coc.obs  coc.pred  ½·pred  crit.2')
    dentro, todos2 = 0, True
    for i in adm:
        an = med[i]['anillos']
        p = pred[i]['anillos']
        co = an[0]['dens'] / an[2]['dens']
        cp = (p[0]['sin'] + med[i]['fondo']) / (p[2]['sin'] + med[i]['fondo'])
        en = abs(mes[i] / n_techo - 1) <= BANDA
        c2 = co <= MITAD * cp
        dentro += en
        todos2 &= c2
        L.append('%-9s %7.3f  %7.3f  %-5s %8.3f %9.3f %7.3f  %s' % (i, mes[i] / 1e6, mes[i] / n_techo, 'sí' if en else 'NO',
                                                                co, cp, MITAD * cp, 'sí' if c2 else 'NO'))
    u1 = dentro >= MIN_CUMULOS
    L.append('1. mesetas en ±25 %%: %d de %d (pide ≥ %d): %s' % (dentro, N, MIN_CUMULOS, 'PASA' if u1 else 'NO PASA'))
    L.append('2. cociente ≤ ½ del predicho en todos: %s' % ('PASA' if todos2 else 'NO PASA'))
    univ = u1 and todos2

    L.append('')
    L.append('Signo: f_débil(≤0,25) < f_débil(0,5-1) − %.0fσ − ½·fondo/dens(0,5-1)' % SIGMAS)
    L.append('cúmulo     G_med   f(≤0,25)  f(0,5-1)    σ     cota campo  pasa')
    bien = 0
    for i in adm:
        m = med[i]
        # Cota del campo: todo el fondo en un extremo de G (prerregistro).
        cota = 0.5 * m['fondo'] / m['anillos'][2]['dens']
        s = m['f0'] < m['f2'] - SIGMAS * m['sigma'] - cota
        bien += s
        L.append('%-9s %6.2f %9.3f %9.3f %7.4f %9.4f   %s' % (i, m['g_med'], m['f0'], m['f2'], m['sigma'], cota, 'sí' if s else 'no'))
    signo = bien >= N - 1
    L.append('pasan %d de %d (pide ≥ %d): %s' % (bien, N, N - 1, 'PASA' if signo else 'NO PASA'))
    L.append('')
    L.append('PUERTA: %s' % ('PASA (universalidad y signo)' if univ and signo else
                             'NO PASA: no se toca completitud'))
    return L, univ and signo


def principal(argv):
    if len(argv) < 2:
        sys.exit(__doc__)
    carpeta = argv[1]
    salida = argv[argv.index('--salida') + 1] if '--salida' in argv else None
    bancos = {}
    for i in [M13] + EXTERNOS:
        ruta = os.path.join(carpeta, B.nombre_fichero(i))
        if not os.path.exists(ruta):
            raise Abortar('%s: falta %s' % (i, ruta))
        with open(ruta, 'rb') as fh:
            bancos[i] = fh.read()
    filas = cargar(bancos)
    pred = {p['id']: p for p in json.loads(subprocess.check_output(
        ['node', os.path.join(RAIZ, 'scripts', 'spike_654_prediccion.js'), '--json']))}
    med = {i: medir(filas[i], pred[i]['rh']) for i in filas}

    L = ['Techo de Gaia (#654): bancos r1v2, todas las filas. M/deg².', '']
    L.append('cúmulo     anillo r_h   todas     filas   (fondo 0,95-1,08°)')
    for i in [M13] + EXTERNOS:
        for k, a in enumerate(med[i]['anillos']):
            L.append('%-9s %4.2f-%-4.2f  %7.3f  %8d   %s' % (i if k == 0 else '', a['a'], a['b'], a['dens'] / 1e6, a['n'],
                                                         '%.4f' % (med[i]['fondo'] / 1e6) if k == 0 else ''))
    L.append('')
    v, pasa = veredicto(med, pred)
    L += v
    texto = '\n'.join(L) + '\n'
    if salida:
        with open(salida, 'w') as fh:
            fh.write(texto)
    sys.stdout.write(texto)
    return pasa


if __name__ == '__main__':
    try:
        principal(sys.argv)
    except Abortar as e:
        sys.stderr.write('ABORTA: %s. No se escribe ninguna salida.\n' % e)
        sys.exit(2)
