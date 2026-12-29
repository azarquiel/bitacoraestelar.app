# -*- coding: utf-8 -*-
"""Ángulo de posición de una galaxia medido en su imagen de PanSTARRS r (#418).

Media de 3 x 3 px, isofota de 3 sigma sobre el fondo del borde, crecida desde el píxel más brillante a
8 px o menos del centro en cada eje, y eje mayor por los momentos de segundo orden de esa mancha. Si la
galaxia está pegada a otra, la mancha las junta, o es la de la otra, y el ángulo no vale. Resultados: simulador_ocular/docs/validacion/angulos_ned_418.tsv.
Uso: python3 scripts/spike_418_imagen.py <ra °> <dec °> <lado ″>
"""
import math
import struct
import sys
import urllib.request
from statistics import median

N = 160
URL = ('https://alasky.cds.unistra.fr/hips-image-services/hips2fits?hips=CDS%2FP%2FPanSTARRS%2FDR1%2Fr'
       '&ra={}&dec={}&fov={:.6f}&width={}&height={}&projection=TAN&format=fits')


def lee_fits(b):
    h, i = {}, 0
    while True:
        tarjetas = [b[i + k:i + k + 80].decode('ascii', 'replace') for k in range(0, 2880, 80)]
        i += 2880
        h.update((c[:8].strip(), c[10:].split('/')[0].strip()) for c in tarjetas if c[8:10] == '= ')
        if any(c.startswith('END     ') for c in tarjetas):
            break
    bits, w, alto = int(h['BITPIX']), int(h['NAXIS1']), int(h['NAXIS2'])
    v = struct.unpack('>%d%s' % (w * alto, {-32: 'f', -64: 'd', 16: 'h', 32: 'i'}[bits]),
                      b[i:i + w * alto * abs(bits) // 8])
    return [v[y * w:(y + 1) * w] for y in range(alto)], float(h.get('CDELT1', -1))


def angulo(im, cdelt1):
    """(PA °, b/a, píxeles, toca el borde), o None si no hay mancha de 50 px."""
    n, s = len(im), []
    for y in range(n):
        s.append([])
        for x in range(n):
            q = [z for f in im[max(0, y - 1):y + 2] for z in f[max(0, x - 1):x + 2] if z == z]
            s[y].append(sum(q) / len(q) if q else -1e9)
    marco = [s[y][x] for y in range(n) for x in range(n) if min(x, y, n - 1 - x, n - 1 - y) < 10 and s[y][x] > -1e8]
    if not marco:
        return None
    fondo = median(marco)
    corte = fondo + 3 * 1.4826 * median(abs(z - fondo) for z in marco)
    centro = range(n // 2 - 8, n // 2 + 9)
    pila = [max(((y, x) for y in centro for x in centro), key=lambda p: s[p[0]][p[1]])]
    mancha = set(pila)
    while pila:
        y, x = pila.pop()
        for j, i in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= j < n and 0 <= i < n and (j, i) not in mancha and s[j][i] > corte:
                mancha.add((j, i))
                pila.append((j, i))
    k = len(mancha)
    if k < 50:
        return None
    my, mx = sum(p[0] for p in mancha) / k, sum(p[1] for p in mancha) / k
    yy = sum((p[0] - my) ** 2 for p in mancha) / k
    xx = sum((p[1] - mx) ** 2 for p in mancha) / k
    xy = sum((p[0] - my) * (p[1] - mx) for p in mancha) / k * (-1 if cdelt1 < 0 else 1)
    d, m = math.sqrt((yy - xx) ** 2 / 4 + xy * xy), (xx + yy) / 2
    return (round(math.degrees(math.atan2(2 * xy, yy - xx) / 2) % 180), round(math.sqrt(max(0, (m - d) / (m + d))), 2),
            k, any(min(p[0], p[1], n - 1 - p[0], n - 1 - p[1]) == 0 for p in mancha))


if __name__ == '__main__':
    ra, dec, lado = map(float, sys.argv[1:4])
    with urllib.request.urlopen(URL.format(ra, dec, lado / 3600, N, N), timeout=30) as r:
        print(angulo(*lee_fits(r.read())))
