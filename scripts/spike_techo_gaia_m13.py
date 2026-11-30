#!/usr/bin/env python3
"""Spike del techo de Gaia (tras #636) · densidad de fuentes de Gaia DR3 en M13 por anillo de r_h.

Solo M13: la muestra externa del prerregistro (47 Tuc, NGC 6397, M15, M22,
ω Cen, NGC 6752) queda ciega hasta que el prerregistro esté commiteado.

Lee el banco de formato 1 (r1/, filas de 12 B, sin byte de astrometría):
cuenta todas las filas, miembros y campo, sin filtro de astrometría ni color.
r_h = 1,69′ (Harris, globulares-datos.js).

  python3 scripts/spike_techo_gaia_m13.py > simulador_ocular/docs/validacion/densidad_m13_techo.txt
"""
import math
import os
import struct
import sys

import numpy as np

RAIZ = os.path.join(os.path.dirname(__file__), '..')
# El banco no va en git: ruta como argumento, o la de la salida del generador.
BANCO = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RAIZ, 'simulador_ocular/banco_globular/r1/NGC_6205.bin')
CAB = struct.Struct('<4sHHddffIIHH')
RH = 1.69
BORDES = [0, 0.25, 0.5, 1, 2, 4]

d = open(BANCO, 'rb').read()
firma, ver, _, ra0, de0, _, _, n, _, nt, _ = CAB.unpack_from(d)
assert firma == b'BGLO' and ver == 1 and nt == 42, 'NGC_6205.bin: no es BGLO formato 1'
off = CAB.size + 4 * nt
assert len(d) == off + 12 * n, 'NGC_6205.bin: tamaño incoherente con %d filas' % n
f = np.frombuffer(d, dtype=[('ra', '<f4'), ('dec', '<f4'), ('g', '<u2'), ('c', '<i2')], count=n, offset=off)
r = np.hypot((f['ra'] - ra0) * math.cos(math.radians(de0)), f['dec'] - de0) * 60
g = (f['g'] & 0x7fff) / 1000.

print('M13, banco r1 (todas las filas), r_h = %.2f′' % RH)
print('anillo r_h   todas /deg²   G 17-19 /deg²   filas')
for a, b in zip(BORDES, BORDES[1:]):
    m = (r >= a * RH) & (r < b * RH)
    area = math.pi * ((b * RH) ** 2 - (a * RH) ** 2) / 3600
    print('%4.2f-%-4.2f   %11.0f   %13.0f   %5d' % (a, b, m.sum() / area, (m & (g >= 17) & (g < 19)).sum() / area, m.sum()))
