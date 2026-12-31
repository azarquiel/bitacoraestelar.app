#!/usr/bin/env python3
"""#596 · Astrometría de VB21 en el halo de M13 (r ≥ 2 r_h, G ≤ 18,5).

Fuente: Vasiliev & Baumgardt 2021 (Zenodo 4891252), el mismo catálogo de
gen_m13_pertenencia.py (#575). Lo usa scripts/spike_596_exceso.js para
contar el campo que imita al cúmulo en movimiento propio y paralaje
(ADR 0039, «El exceso de 4-8 r_h: perfil o campo»).

Recorte: G ≤ 18,5 (el corte del fixture) y r ≥ 2 r_h (centro y r de VB21,
columnas x, y). Por debajo de 2 r_h no hace falta: la caja se centra con 2-4.

Salida: simulador_ocular/docs/validacion/m13_vb21_astrometria_596.csv
ra,dec,x,y,plx,pmra,pmdec,plxe,g,bp_rp,qflag,memberprob  (x, y en grados)

python3 scripts/gen_m13_vb21_astrometria.py [ruta/clusters.zip]
"""
import os
import sys
import tempfile
import urllib.request
import zipfile

URL = 'https://zenodo.org/api/records/4891252/files/clusters.zip/content'
MIEMBRO = 'catalogues/NGC_6205_M_13.txt'
AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, '..', 'simulador_ocular', 'docs', 'validacion', 'm13_vb21_astrometria_596.csv')
G_MAX = 18.5
R_MIN_DEG = 2 * 1.69 / 60   # 2 r_h de Harris (globulares-datos.js)


def main():
    zip_path = sys.argv[1] if len(sys.argv) > 1 else None
    if not zip_path:
        zip_path = os.path.join(tempfile.mkdtemp(), 'clusters.zip')
        urllib.request.urlretrieve(URL, zip_path)
    with zipfile.ZipFile(zip_path) as z:
        texto = z.read(MIEMBRO).decode()
    out = ['ra,dec,x,y,plx,pmra,pmdec,plxe,g,bp_rp,qflag,memberprob']
    for l in texto.splitlines():
        if l.startswith('#') or not l.strip():
            continue
        c = l.split()
        x, y, g = float(c[3]), float(c[4]), float(c[12])
        if g > G_MAX or (x * x + y * y) ** 0.5 < R_MIN_DEG:
            continue
        # source_id fuera; bp_rp tal cual (nan si falta)
        out.append(','.join([c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8], c[12], c[13], c[15], c[16]]))
    open(SALIDA, 'w').write('\n'.join(out) + '\n')
    print('%d filas -> %s' % (len(out) - 1, os.path.relpath(SALIDA)))


if __name__ == '__main__':
    main()
