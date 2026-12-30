# -*- coding: utf-8 -*-
"""Aplica la regla de ángulos del #418 a las medidas guardadas y comprueba los de mapa/datos/pa_ned.tsv y pa_hyperleda.tsv.

Regla y porqué: simulador_ocular/docs/validacion/companeras_418.txt; las del corte general (grupo 886), angulos_886.txt.
Uso: python3 scripts/harness_418_angulos.py   (sin red; sale con 1 si no coinciden)
"""
import collections
import os
import statistics
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MEDIDAS = [os.path.join(RAIZ, 'simulador_ocular', 'docs', 'validacion', f)
           for f in ('angulos_ned_418.tsv', 'angulos_886.tsv')]
TABLA = os.path.join(RAIZ, 'mapa', 'datos', 'pa_ned.tsv')
TABLA_LEDA = os.path.join(RAIZ, 'mapa', 'datos', 'pa_hyperleda.tsv')
Q_MAX, SEP_MAX = 0.8, 20
MISMO = {'2003AJ...': '2MASS'}    # 2MASS Large Galaxy Atlas: las mismas placas que 2MASS


def lee(ruta):
    with open(ruta, encoding='utf-8') as f:
        return [l.rstrip('\n').split('\t') for l in f if l.strip() and not l.startswith('#')]


def dif(a, b):
    return abs((a - b + 90) % 180 - 90)


def juzga(medidas, sin=()):
    """(ángulo o None, motivo) de una galaxia. medidas: [(origen, PA, b/a o None)]."""
    m = [x for x in medidas if x[0] not in ('RC3', 'imagen') + tuple(sin) and x[2] and x[2] <= Q_MAX]
    if not m:
        return None, 'sin medida'
    sep = max(dif(a[1], b[1]) for a in m for b in m)
    if sep > SEP_MAX:
        return None, 'se contradicen, %.0f°' % sep
    de_ned = [x for x in m if x[0] != 'Siena'] or m
    valor = min(de_ned, key=lambda a: round(sum(dif(a[1], b[1]) for b in de_ned), 3))[1]    # empate: la primera
    if len({MISMO.get(x[0], x[0]) for x in m}) == 1:
        imagen = next((x[1] for x in medidas if x[0] == 'imagen'), None)
        if imagen is None or dif(imagen, valor) > SEP_MAX:
            return None, 'una sola fuente (%s) y la imagen %s' % (
                m[0][0], 'no se pudo medir' if imagen is None else 'no la confirma')
        return valor, 'una fuente e imagen a %.0f°' % dif(imagen, valor)
    return valor, 'separación %.0f°' % sep


def caso_malo(grupos):
    """Gira un cartografiado de cada galaxia con ángulo y cuenta cuántas veces la regla sigue dando uno."""
    for giro in (10, 20, 25, 30, 35, 40, 90):
        n = {True: [0, 0], False: [0, 0]}    # por si hay más de un cartografiado: [pasan, casos]
        for g in ('control', '25', 'hyperleda'):
            sin = ('UGC', 'ESO') if g == 'control' else ()
            for medidas in grupos[g].values():
                if juzga(medidas, sin)[0] is None:
                    continue
                fuentes = {MISMO.get(x[0], x[0]) for x in medidas
                           if x[0] not in ('RC3', 'imagen') + sin and x[2] and x[2] <= Q_MAX}
                for f in fuentes:
                    for signo in (1, -1):
                        girada = [(o, (pa + signo * giro) % 180, q) if MISMO.get(o, o) == f else (o, pa, q)
                                  for o, pa, q in medidas]
                        n[len(fuentes) > 1][0] += juzga(girada, sin)[0] is not None
                        n[len(fuentes) > 1][1] += 1
        print('caso malo, un cartografiado girado %d°: pasan %d de %d con varios y %d de %d con uno e imagen' % (
            giro, *n[True], *n[False]))


def main():
    grupos = collections.defaultdict(lambda: collections.defaultdict(list))
    e_pa = {}
    for g, nombre, alt, origen, pa, q, ref in lee(MEDIDAS[0]) + lee(MEDIDAS[1]):
        grupos[g][nombre, alt].append((origen, float(pa), float(q) if q else None))
        if origen == 'HyperLEDA':
            e_pa[nombre, alt] = float(ref.split()[1])

    errores, fuera = [], collections.Counter()
    for (nombre, _), medidas in grupos['control'].items():
        # El RC3 copia sus ángulos de UGC y ESO: contra él no son control.
        valor, motivo = juzga(medidas, sin=('UGC', 'ESO'))
        if valor is None:
            fuera[motivo.split(',')[0].split(' (')[0]] += 1
        else:
            errores.append((dif(valor, medidas[0][1]), nombre))
    e = sorted(errores)
    print('control: %d con ángulo; mediana %.1f°, p90 %.1f°, máximo %.1f° (%s); sin ángulo: %s' % (
        len(e), statistics.median(x[0] for x in e), e[int(0.9 * (len(e) - 1))][0], *e[-1], dict(fuera)))
    print('control a 0° fijo: mediana %.1f°' % statistics.median(dif(0, m[0][1]) for m in grupos['control'].values()))

    caso_malo(grupos)

    sale = {}
    for (nombre, alt), medidas in grupos['25'].items():
        valor, motivo = juzga(medidas)
        print('%-14s %-5s %s' % (nombre, '—' if valor is None else '%.0f' % valor, motivo))
        if valor is not None:
            sale[nombre if nombre != alt else '', alt] = round(valor)

    # HyperLEDA manda si su error no pasa del tope y ningún ángulo fiable lo contradice.
    leda, distan = {}, {False: [], True: []}
    for (nombre, alt), medidas in grupos['hyperleda'].items():
        pa, malo = medidas[0][1], e_pa[nombre, alt] > SEP_MAX
        valor, motivo = juzga(medidas)
        if valor is not None:
            distan[malo].append(dif(valor, pa))
        clave = (nombre if nombre != alt else '', alt)
        if malo or valor is not None and dif(valor, pa) > SEP_MAX:
            print('%-14s HyperLEDA %.0f ± %.0f → %s %s' % (
                nombre, pa, e_pa[nombre, alt], '—' if valor is None else '%.0f' % valor, motivo))
            if valor is not None:
                sale[clave] = round(valor)
        else:
            leda[clave] = round(pa)
    for malo, d in distan.items():
        print('HyperLEDA con error %s %d°: %d comparadas, mediana %.1f°, a más de %d°: %d' % (
            '>' if malo else '<=', SEP_MAX, len(d), statistics.median(d), SEP_MAX, sum(x > SEP_MAX for x in d)))

    # Corte general: el ángulo de la regla manda sobre HyperLEDA; sin él, la que lo tiene de HyperLEDA se queda con ese.
    for (nombre, alt), medidas in grupos['886'].items():
        valor, motivo = juzga(medidas)
        clave = (nombre if nombre != alt else '', alt)
        if valor is not None:
            sale[clave] = round(valor)
        elif medidas[0][0] == 'HyperLEDA':
            leda[clave] = round(medidas[0][1])
        print('%-14s %-15s → %-5s %s' % (nombre, 'HyperLEDA %.0f' % medidas[0][1] if medidas[0][0] == 'HyperLEDA' else 'fuera',
                                         '—' if valor is None else '%.0f' % valor, motivo))

    tabla = {(c[0], c[1]): int(c[2]) for c in lee(TABLA)}
    todas_leda = {(c[0], c[1]): int(c[2]) for c in lee(TABLA_LEDA)}
    mal = set(sale.items()) ^ set(tabla.items())
    mal |= set(leda.items()) - set(todas_leda.items()) | {(k, todas_leda[k]) for k in sale if k in todas_leda}
    if mal:
        print('NO COINCIDEN las tablas:', sorted(mal))
    return bool(mal)


if __name__ == '__main__':
    sys.exit(main())
