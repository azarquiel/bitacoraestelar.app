#!/usr/bin/env python3
"""#735 · Tabla de M10(r) y f_rel(G, r) por (cúmulo, release), regla principal del ADR 0054.

Lee los conos de spike_735_descargar.py (~/datos-externos/dr4_735/) y aplica la «Decisión» del ADR:
anillos en r_h 0-0,125 … 2-4, ≥ 20 trazadores (t ≤ 10) o se funde hacia fuera (el último, hacia
dentro); f = fracción que cuenta en c (p56 y BP−RP, `cuentaEnC`) en celdas de G ≤14, 14-15 … 20-21,
>21, fusión común a todos los anillos; f_rel = f / f(anillo externo), 1 si este es 0. La
interpolación lineal en r entre centros la hace quien lee la tabla.

    python3 -I scripts/spike_735_tabla.py

Escribe resources/js/bitacora-cumulos-m10.js (window.BitacoraM10[harris][release]) y el informe
simulador_ocular/docs/validacion/dr4_735/tabla.txt (cada fusión impresa).

    python3 -I scripts/spike_735_tabla.py --variante

Variante del ADR 0054: celda única 0-1,5′ (centro 0,75′) y, fuera, los anillos de la principal
recortados en 1,5′. Escribe dr4_735/m10_variante.js y dr4_735/tabla_variante.txt (no pisa la principal).
"""
import csv
import json
import math
import os
import statistics
import sys

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
VAL = os.path.join(RAIZ, 'simulador_ocular', 'docs', 'validacion', 'dr4_735')
CONOS = os.path.expanduser('~/datos-externos/dr4_735')
ANILLOS = [0, 0.125, 0.25, 0.5, 1, 2, 4]   # bordes en r_h
BORDES_G = [14, 15, 16, 17, 18, 19, 20, 21]  # celdas: ≤14, 14-15 … 20-21, >21
MINIMO = 20
# Pares que solo informan (ADR 0054, «Alcance en producción»): sin tabla.
SOLO_INFORMAN = {('ngc6397', 'dr4')}


def sep_rh(ra, dec, ra0, dec0, rh):
    d = math.radians
    c = math.sin(d(dec)) * math.sin(d(dec0)) + math.cos(d(dec)) * math.cos(d(dec0)) * math.cos(d(ra - ra0))
    return math.degrees(math.acos(min(1, c))) * 60 / rh


def celda_g(g, bordes):
    i = 0
    while i < len(bordes) and g > bordes[i]:
        i += 1
    return i


def fundir_anillos(bordes, n, log):
    """Bordes y conteos: un anillo con < MINIMO se funde con el de fuera; el último, con el de dentro."""
    bordes, n = list(bordes), list(n)
    i = 0
    while i < len(n):
        if n[i] >= MINIMO or len(n) == 1:
            i += 1
            continue
        j = i + 1 if i + 1 < len(n) else i - 1
        log.append('  anillo %s-%s r_h: %d trazadores, se funde con %s-%s' % (
            bordes[i], bordes[i + 1], n[i], bordes[j], bordes[j + 1]))
        lo, hi = min(i, j), max(i, j)
        n[lo:hi + 1] = [n[lo] + n[hi]]
        del bordes[hi]
        i = lo
    return bordes, n


def fundir_g(cuentas, log):
    """cuentas[anillo][celda] = entradas. Devuelve los bordes de G que quedan (fusión común)."""
    bordes = list(BORDES_G)
    grupos = [[k] for k in range(len(BORDES_G) + 1)]

    def total(a, grupo):
        return sum(cuentas[a][k] for k in grupo)

    def corto(i):
        return any(total(a, grupos[i]) < MINIMO for a in range(len(cuentas)))

    i = 0
    while i + 1 < len(grupos):   # de brillante a débil: si la siguiente no llega, se quita el borde
        if corto(i + 1):
            log.append('  G: se quita el borde %s (la celda más débil no llega a %d)' % (bordes[i], MINIMO))
            grupos[i:i + 2] = [grupos[i] + grupos[i + 1]]
            del bordes[i]
        else:
            i += 1
    # La primera puede quedarse corta (el ADR solo mira la siguiente): se funde con la de debajo.
    while len(grupos) > 1 and corto(0):
        log.append('  G: se quita el borde %s (la primera celda no llega a %d)' % (bordes[0], MINIMO))
        grupos[0:2] = [grupos[0] + grupos[1]]
        del bordes[0]
    return bordes, grupos


def anillos_de(campo, variante):
    if not variante:
        return ANILLOS
    x = 1.5 / campo['rh']   # 1,5′ en r_h
    return [0, x] + [b for b in ANILLOS if b > x]


def tabla(cid, rel, campo, variante=False):
    ANILLOS = anillos_de(campo, variante)
    log = []
    ruta = os.path.join(CONOS, '%s_%s.csv' % (cid, rel))
    filas = []
    with open(ruta) as f:
        for r in csv.DictReader(f):
            x = sep_rh(float(r['ra']), float(r['dec']), campo['ra'], campo['dec'], campo['rh'])
            if x < ANILLOS[-1]:
                filas.append((x, float(r['g']), int(r['t']), r['p56'] == '1' and r['bp_rp'] != ''))
    traz = [sum(1 for x, g, t, _ in filas if t <= 10 and ANILLOS[a] <= x < ANILLOS[a + 1])
            for a in range(len(ANILLOS) - 1)]
    bordes, n = fundir_anillos(ANILLOS, traz, log)
    na = len(bordes) - 1

    def anillo(x):
        return next(a for a in range(na) if bordes[a] <= x < bordes[a + 1])

    m10 = [statistics.median(g for x, g, t, _ in filas if t <= 10 and bordes[a] <= x < bordes[a + 1])
           for a in range(na)]
    cuentas = [[0] * (len(BORDES_G) + 1) for _ in range(na)]
    buenas = [[0] * (len(BORDES_G) + 1) for _ in range(na)]
    for x, g, _, cuenta in filas:
        a, k = anillo(x), celda_g(g, BORDES_G)
        cuentas[a][k] += 1
        buenas[a][k] += cuenta
    bg, grupos = fundir_g(cuentas, log)
    f = [[sum(buenas[a][k] for k in gr) / sum(cuentas[a][k] for k in gr) for gr in grupos] for a in range(na)]
    ext = f[-1]
    f_rel = [[(fa[j] / ext[j]) if ext[j] > 0 else 1 for j in range(len(grupos))] for fa in f]
    return {
        'centros': [round((bordes[a] + bordes[a + 1]) / 2, 4) for a in range(na)],
        'bordes': bordes, 'n': n, 'm10': [round(x, 3) for x in m10],
        'bordesG': bg, 'f': [[round(v, 4) for v in fa] for fa in f],
        'fRel': [[round(v, 4) for v in fa] for fa in f_rel],
    }, log


def _autotest():
    b, n = fundir_anillos(ANILLOS, [5, 30, 10, 40, 50, 8], [])
    assert (b, n) == ([0, 0.25, 1, 4], [35, 50, 58]), (b, n)
    bg, gr = fundir_g([[0, 30, 30, 5, 30, 30, 30, 30, 30]] * 2, [])
    assert bg == [15, 17, 18, 19, 20, 21] and gr[:2] == [[0, 1], [2, 3]], (bg, gr)


def main():
    _autotest()
    assert anillos_de({'rh': 1.5}, True) == [0, 1, 2, 4]
    variante = '--variante' in sys.argv
    with open(os.path.join(VAL, 'campos.json')) as fh:
        campos = json.load(fh)
    salida, lineas = {}, ['Tabla de #735 (ADR 0054, %s). Anillos en r_h; M10 en G; f_rel por celda de G.'
                          % ('variante: celda única 0-1,5′' if variante else 'regla principal'), '']
    for cid in sorted(campos):
        c = campos[cid]
        for rel in c['releases']:
            if (cid, rel) in SOLO_INFORMAN:
                continue
            if not os.path.exists(os.path.join(CONOS, '%s_%s.csv' % (cid, rel))):
                lineas.append('%s %s: SIN CONO' % (c['harris'], rel))
                continue
            t, log = tabla(cid, rel, c, variante)
            salida.setdefault(c['harris'], {})[rel] = t
            lineas.append('%s %s (r_h %.2f′)' % (c['harris'], rel, c['rh']))
            lineas += log
            lineas.append('  anillo r_h    N traz  M10     f_rel por celda de G (bordes %s)' % t['bordesG'])
            for a in range(len(t['m10'])):
                lineas.append('  %5.3f-%-5.3f %6d  %.3f  %s' % (t['bordes'][a], t['bordes'][a + 1], t['n'][a], t['m10'][a],
                                                             ' '.join('%.2f' % v for v in t['fRel'][a])))
            lineas.append('')
    js = os.path.join(VAL, 'm10_variante.js') if variante else os.path.join(RAIZ, 'resources', 'js', 'bitacora-cumulos-m10.js')
    with open(js, 'w') as fh:
        fh.write('/* M10(r) y f_rel(G, r) por cúmulo y release (ADR 0054, #735).\n'
                 '   Generado por scripts/spike_735_tabla.py: no se edita a mano. */\n')
        fh.write('window.BitacoraM10 = ' + json.dumps(salida, ensure_ascii=False, separators=(',', ':')) + ';\n')
    with open(os.path.join(VAL, 'tabla_variante.txt' if variante else 'tabla.txt'), 'w') as fh:
        fh.write('\n'.join(lineas) + '\n')
    print('\n'.join(lineas))


if __name__ == '__main__':
    main()
