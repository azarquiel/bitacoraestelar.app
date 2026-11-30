# -*- coding: utf-8 -*-
"""Test de scripts/spike_techo_gaia.py (#654, AC2 y la regla del prerregistro).
Sin red: bancos sintéticos.

Fija:
  · aborta, con banco e invariante en el mensaje, si un banco no es de
    formato 2, si sus filas de campo no son las de la cabecera o si una fila
    sale en dos bancos; y entonces no escribe la salida;
  · la regla: mesetas iguales y centro aplanado pasan; el caso malo (la
    densidad sigue a la predicción) no pasa; con 3 admitidos, sin potencia.
Ejecutar:  python3 scripts/test_spike_techo_gaia.py"""
import os
import struct
import sys
import tempfile

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_banco_globulares as B  # noqa: E402
import spike_techo_gaia as S  # noqa: E402

fallos = 0


def ok(cond, etiqueta):
    global fallos
    print(('  ok    ' if cond else '  FALLA ') + etiqueta)
    if not cond:
        fallos += 1


def banco(ra0, dec0, n=50, campo=5, semilla=0):
    rng = np.random.default_rng(semilla)
    f = np.zeros(n, dtype=B.DTYPE_FILA)
    f['ra'] = ra0 + rng.uniform(-0.1, 0.1, n)
    f['dec'] = dec0 + rng.uniform(-0.1, 0.1, n)
    f['g'] = np.sort(rng.integers(12000, 20000, n)).astype('<u2')
    f['g'][:campo] |= B.BIT_CAMPO
    f['astro'] = 1
    return B.bytes_banco({'ra': ra0, 'dec': dec0}, f, 0.4)


def aborta(bancos, debe):
    try:
        S.cargar(bancos)
    except S.Abortar as e:
        return all(d in str(e) for d in debe)
    return False


print('Precondiciones (AC2):')
buenos = {i: banco(10 * k, -20 + 5 * k, semilla=k) for k, i in enumerate([S.M13] + S.EXTERNOS)}
ok(len(S.cargar(buenos)) == 7, 'siete bancos íntegros se cargan')

v1 = dict(buenos)
d = bytearray(v1['NGC 104'])
struct.pack_into('<H', d, 4, 1)                 # versión 1
v1['NGC 104'] = bytes(d)
ok(aborta(v1, ['NGC 104', 'formato 2']), 'formato 1: aborta y nombra el banco')

va = dict(buenos)
d = bytearray(va['NGC 7078'])
n = struct.unpack_from('<I', d, 32)[0]
filas = np.frombuffer(bytes(d[B.TAM_CABECERA:]), dtype=B.DTYPE_FILA)
sin_astro = np.zeros(n, dtype=B.DTYPE_FILA.descr[:-1])   # formato 2 con filas de 12 B
for k in sin_astro.dtype.names:
    sin_astro[k] = filas[k]
va['NGC 7078'] = bytes(d[:B.TAM_CABECERA]) + sin_astro.tobytes()
ok(aborta(va, ['NGC 7078', 'astro']), 'cabecera v2 sin byte astro: aborta y nombra banco e invariante')

vc = dict(buenos)
d = bytearray(vc['NGC 6752'])
struct.pack_into('<I', d, 36, 7)                # campo de la cabecera: 7, las filas tienen 5
vc['NGC 6752'] = bytes(d)
ok(aborta(vc, ['NGC 6752', 'marca de campo', '7']), 'campo distinto de la cabecera: aborta y nombra banco e invariante')

vd = dict(buenos)
vd['NGC 5139'] = buenos['NGC 6205']             # mismas filas en dos bancos
ok(aborta(vd, ['NGC 6205', 'NGC 5139', 'dos bancos']), 'fila en dos bancos: aborta y nombra los dos')

with tempfile.TemporaryDirectory() as t:
    for i, datos in vc.items():
        with open(os.path.join(t, B.nombre_fichero(i)), 'wb') as fh:
            fh.write(datos)
    salida = os.path.join(t, 'salida.txt')
    try:
        S.principal(['x', t, '--salida', salida])
        abortado = False
    except S.Abortar:
        abortado = True
    ok(abortado and not os.path.exists(salida), 'al abortar no escribe la salida')

print('Regla del prerregistro:')


def caso(mesetas, coc_obs, pred0, coc_pred=8.0, f=(0.30, 0.50), fondo=0):
    """Externos con meseta, cociente observado y predicción sin techo en ≤0,25."""
    med = {S.M13: {'fondo': 0, 'anillos': [None, None, None]}}
    pred = {S.M13: {'anillos': [None, None, {'sin': 9e6}]}}
    for k, i in enumerate(S.EXTERNOS):
        m = mesetas[k]
        an = [{'dens': m, 'n': 5000}, None, {'dens': m / coc_obs[k], 'n': 20000}]  # fondo 0: cota de campo 0
        med[i] = {'fondo': fondo, 'anillos': an, 'g_med': 19, 'f0': f[0], 'f2': f[1], 'sigma': 0.01}
        pred[i] = {'anillos': [{'sin': pred0[k]}, None, {'sin': pred0[k] / coc_pred}]}
    return S.veredicto(med, pred)[1]


altos = [96e6, 8e6, 103e6, 12e6, 20e6, 38e6]       # prediccion_654.txt: 4 admitidos
ok(caso([2.5e6] * 6, [1.2] * 6, altos), 'meseta universal y centro aplanado: pasa')
ok(not caso(altos, [8.0] * 6, altos), 'caso malo: la densidad sigue a la predicción, no pasa')
ok(not caso([2.5e6] * 6, [1.2] * 6, altos, f=(0.50, 0.50)), 'caso malo del signo: f_débil igual, no pasa')
ok(not caso([2.5e6] * 6, [1.2] * 6, [96e6, 8e6, 103e6, 12e6, 15e6, 38e6]), '3 admitidos: sin potencia, no pasa')
# f₂ − f₀ = 0,05 > 2σ = 0,02; con fondo = 0,1·dens(0,5-1) la cota es 0,05 y ya no pasa.
ok(caso([2.5e6] * 6, [1.2] * 6, altos, f=(0.45, 0.50)), 'signo justo, sin campo: pasa')
ok(not caso([2.5e6] * 6, [1.2] * 6, altos, f=(0.45, 0.50), fondo=0.1 * 2.5e6 / 1.2), 'mismo signo con campo: la cota lo para')

print('\n%d fallo(s)' % fallos if fallos else '\ntodo ok')
sys.exit(1 if fallos else 0)
