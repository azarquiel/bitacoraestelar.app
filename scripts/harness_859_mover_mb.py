#!/usr/bin/env python3
"""#859: el catálogo con la mB de las galaxias nuevas movida d magnitudes.

La mueve DENTRO de gen_galaxias.py porque, sin Ae en el RC3, el r_e también sale de
ella: mover solo la V del catálogo final se queda corto. Nuevas son las filas de
rc3_mb.tsv sin BT y con mB de 13,5 a 14; las demás se copian del catálogo del repo.

Vale para el catálogo del #859. Desde el #868 el r_e deducido no depende de la magnitud:
sale de la mediana de las galaxias con Ae, que aquí son solo las nuevas, y con d = 0 ya
no reproduce el catálogo del repo.

Uso:  python3 scripts/harness_859_mover_mb.py <d> <salida.js>
"""
import json
import os
import sys

sys.dont_write_bytecode = True
import gen_galaxias as gen

d, salida = float(sys.argv[1]), sys.argv[2]


def filas(ruta):
    """{(nombre, alt, RA): número de línea} y las líneas de un galaxias-datos.js."""
    with open(ruta, encoding='utf-8') as fh:
        lineas = fh.read().split('\n')
    return {tuple(json.loads(l.strip().rstrip(','))[:3]): k
            for k, l in enumerate(lineas) if l.startswith('  [')}, lineas


sitio, lineas = filas(gen.OUT_JS)
dentro = {k[:2] for k in sitio}
leer = gen.lee_tsv


def solo_nuevas(ruta):
    if ruta != gen.SRC_MB:
        return []
    nuevas = []
    for c in leer(ruta):
        mb = gen.numero(c[11]) if len(c) >= 12 and gen.numero(c[8]) is None else None
        if (mb is not None and mb >= 13.5
                and (gen.limpia_nombre(c[0]), gen.limpia_nombre(c[1])) in dentro):
            nuevas.append(c[:11] + [str(mb + d)])
    return nuevas


gen.lee_tsv, gen.BT_MAX, gen.OUT_CSV, gen.OUT_JS = solo_nuevas, 15.0, os.devnull, salida
gen.main()

movidas, texto = filas(salida)
for clave, k in movidas.items():
    lineas[sitio[clave]] = texto[k]         # KeyError si una fila movida no existe en el repo
with open(salida, 'w', encoding='utf-8') as fh:
    fh.write('\n'.join(lineas))
print('movidas %+g mag: %d galaxias' % (d, len(movidas)))
