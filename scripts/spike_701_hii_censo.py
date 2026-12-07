#!/usr/bin/env python3
"""Cifras de catálogo del ADR 0045 (#701), sin red y sin render.

Lee el OpenNGC (mapa/datos/ongc_nebulosas.csv), galaxias.csv y el generador
gen_nebulosas.py, y saca:
  · cuántas HII no traen magnitud, cuántas tampoco tamaño, cuántas son nudo de
    otra galaxia y cuántas tienen parche posible;
  · la μ_e cruda de las HII CON magnitud (mediana, cuartiles, cuántas bajo el
    suelo MU_MIN);
  · la separación IC 1283 – NGC 6590 y el alcance de la luz de NGC 6590.

Uso:  python3 scripts/spike_701_hii_censo.py
"""
import csv
import importlib.util
import math
import os
import statistics

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location('gen', os.path.join(RAIZ, 'scripts', 'gen_nebulosas.py'))
assert spec is not None and spec.loader is not None
g = importlib.util.module_from_spec(spec)
spec.loader.exec_module(g)

with open(g.SRC, encoding='utf-8') as fh:
    filas = list(csv.DictReader(fh, delimiter=';'))
galaxias = g.galaxias_anfitrionas()


def geometria(c):
    """(re″, q) con la misma regla que main() del generador."""
    maj = g.numero(c['MajAx'])
    minor = g.numero(c['MinAx'])
    pa = g.numero(c['PosAng'])
    if pa is not None and minor and minor > 0:
        semieje, q = maj / 2.0, max(0.05, min(1.0, minor / maj))
    else:
        semieje, q = (math.sqrt(maj * minor) if (minor and minor > 0) else maj) / 2.0, 1.0
    return g.RE_SOBRE_SEMIEJE * semieje * 60.0, q


sin_mag = [c for c in filas if c['Type'] == 'HII' and not c['V-Mag'] and not c['B-Mag']]
con_tam = [c for c in sin_mag if g.numero(c['MajAx'])]
nudos = [c for c in con_tam
         if g.anfitriona(g.sexagesimal(c['RA'], True), g.sexagesimal(c['Dec'], False), galaxias)]
resto = [c for c in con_tam if c not in nudos]
norte = [c for c in resto if g.sexagesimal(c['Dec'], False) > -30]
print('HII sin magnitud: %d' % len(sin_mag))
print('  sin MajAx (fuera de alcance): %d' % (len(sin_mag) - len(con_tam)))
print('  con tamaño: %d; nudos de otra galaxia (< %.0f r_e): %d -> %s'
      % (len(con_tam), g.DIST_NUDO_RE, len(nudos), ', '.join(c['Name'] for c in nudos)))
print('  no nudos: %d; Dec > -30: %d; al sur: %d'
      % (len(resto), len(norte), len(resto) - len(norte)))
print('  (cuáles de las del norte caben en el parche lo dice ps1CabeEnParche: 3 no caben)')

mus = []
for c in filas:
    if c['Type'] != 'HII' or not g.numero(c['MajAx']):
        continue
    mv, mb = g.numero(c['V-Mag']), g.numero(c['B-Mag'])
    if mv is None and mb is not None:
        mv = mb - g.BV_NEBULAR
    if mv is None:
        continue
    re_as, q = geometria(c)
    mus.append(g.mu_efectivo(mv, re_as, q, g.SERSIC_N))
cuart = statistics.quantiles(mus, n=4)
print('HII con magnitud y tamaño: %d; μ_e cruda %.2f a %.2f; mediana %.2f; cuartiles %.2f y %.2f; bajo MU_MIN %d'
      % (len(mus), min(mus), max(mus), statistics.median(mus), cuart[0], cuart[2],
         sum(1 for m in mus if m < g.MU_MIN)))

def fila_js(nombre):
    with open(g.OUT_CSV, encoding='utf-8') as fh:
        for f in csv.DictReader(fh):
            if f['nombre'] == nombre:
                return float(f['ra_grados']), float(f['dec_grados']), float(f['re_arcsec'])
    return None

a, b = fila_js('IC1283'), fila_js('NGC6590')
assert b is not None, 'NGC6590 tiene que estar en el catálogo'
if a is None:   # IC 1283 queda fuera del catálogo tras L3: se calcula de la fuente
    c = [x for x in filas if x['Name'] == 'IC1283'][0]
    a = (g.sexagesimal(c['RA'], True), g.sexagesimal(c['Dec'], False), geometria(c)[0])
sep = g.separacion_arcsec(a[0], a[1], b[0], b[1])
print('IC 1283 – NGC 6590: %.0f″; r_e IC 1283 %.0f″; luz de NGC 6590 hasta 3,7·r_e = %.0f″; hueco %.0f″'
      % (sep, a[2], 3.7 * b[2], sep - 3.7 * b[2]))
