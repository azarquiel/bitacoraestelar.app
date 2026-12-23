#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""#843 (ADR 0065) · medidas del banco del globular en Gaia DR4.

  python3 scripts/spike_843.py oraculo   # COUNT(*) de los 143 en AIP y en ESA; reescribe
                                         # banco_globular_843_dr4.tsv (en torno a una hora, reanudable)
  python3 scripts/spike_843.py nucleo    # núcleo de M13 y M5, y de 47 Tuc y ω Cen, por la salida estándar
  python3 scripts/spike_843.py campo MANIFIESTO_DR3 clusters.zip   # filas y campo, DR3 frente a DR4

`nucleo` y `campo` leen el banco ya generado (gen_banco_globulares.py) y sus celdas.
"""
import csv
import datetime
import glob
import json
import os
import subprocess
import sys
import tempfile

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_banco_globulares as B  # noqa: E402

av = B.av
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# (globular, radio en grados y opciones con que se midió el límite, límite del ADR 0054)
NUCLEO = (('NGC 6205', 0.0618, 1.218, []),
          ('NGC 5904', 0.0600, 1.146, ['--corte-g', '99', '--rmax-rh', '2.03', '--k', '75', '--q-ref', '0.885']))
# Los dos que el ADR 0050 dejó anotados, sin límite: DR3 (conos de #722) frente a DR4, mismo radio.
ANOTADOS = (('NGC 104', 'ngc0104_dr3.csv', '1.13'), ('NGC 5139', 'ngc5139_dr3.csv', '0.71'))
# techoBanco y topBanco del cliente (bitacora-gaia-render.js), y el cono que pide a 173× con 68° de campo aparente.
TECHO, TOP, VISTA = 175000, 40000, 68 / 173 * 0.72


def contar_por_celdas(prov, g):
    """El COUNT(*) de un globular sumando celdas HEALPix, para el que no cabe en un job (ESA aborta a los 60 s)."""
    celdas = [(5, ip) for ip in av.celdas_del_cono(g['ra'], g['dec'], B.R_MAX + B.MARGEN_CELDAS, 5)]
    n = 0
    while celdas:
        nivel, ip = celdas.pop()
        try:
            n += int(B.PROVEEDORES[prov](
                'SELECT COUNT(*) AS n FROM %s WHERE source_id BETWEEN %d AND %d AND phot_g_mean_mag<=%r AND %s'
                % ((B.TABLA,) + av.rango_source_id(nivel, ip) + (B.G_MAX, B.cono(g))), 10)[1][0])
        except av.JobFallido:
            if nivel == 8:
                raise
            celdas += [(nivel + 1, int(h)) for h in av.celdas_hijas(nivel, ip, nivel + 1)]
    return n


def contar(prov, pob, peso):
    """COUNT(*) por globular en `prov`, por lotes: cada job cuesta ~15 s fijos."""
    ruta = os.path.join(B.TRABAJO, 'cuentas_%s.json' % prov)
    c = json.load(open(ruta)) if os.path.exists(ruta) else {}
    lotes, suma = [[]], 0
    for g in pob:                      # como mucho 8 globulares o 2 M de filas por job
        if g['id'] in c:
            continue
        if lotes[-1] and (len(lotes[-1]) == 8 or suma + peso[g['id']] > 2_000_000):
            lotes.append([])
            suma = 0
        lotes[-1].append(g)
        suma += peso[g['id']]

    def lote(gs):
        if not gs:
            return
        q = ' UNION ALL '.join("SELECT '%s' AS id, COUNT(*) AS n FROM %s WHERE phot_g_mean_mag<=%r AND %s"
                               % (g['id'], B.TABLA, B.G_MAX, B.cono(g)) for g in gs)
        try:
            filas = [(gs[0]['id'], contar_por_celdas(prov, gs[0]))] if len(gs) == 1 else B.PROVEEDORES[prov](q, 1000)[1:]
        except av.JobFallido:
            if len(gs) == 1:
                raise
            lote(gs[::2])
            lote(gs[1::2])
            return
        c.update({i.strip(): int(n) for i, n in filas})
        av.escribir_atomico(ruta, json.dumps(dict(c)).encode())
        print('  %s %d/%d' % (prov, len(c), len(pob)), file=sys.stderr, flush=True)
    fallos = [r for _, r in av.en_paralelo(lote, lotes) if isinstance(r, Exception)]
    if fallos or len(c) != len(pob):
        sys.exit('%s: %d de %d, relanzar (es reanudable): %s' % (prov, len(c), len(pob), fallos[:1]))
    return c


def oraculo():
    dr3 = {f[0]: int(f[3]) for f in csv.reader(open(B.spike.SALIDA_C, encoding='utf-8'), delimiter='\t')
           if f[0][0] != '#' and f[0] != 'id'}
    pob = sorted((g for g in B.leer_harris() if g['id'] in dr3), key=lambda g: dr3[g['id']])
    proveedor, _ = B.oraculo()
    aip, esa = contar('aip', pob, dr3), contar('esa', pob, dr3)
    av.escribir_atomico(B.ORACULO, (
        '# #843 · COUNT(*) de %s por globular, G ≤ 20 a %.2f° (R_MAX), en AIP y en ESA (%s).\n'
        '# El banco se compara con la columna del servidor del que se baja (`proveedor`). El de DR3: banco_globular_601_c.tsv.\n'
        'id\taip\tesa\tproveedor\n' % (B.TABLA, B.R_MAX, datetime.date.today())
        + ''.join('%s\t%d\t%d\t%s\n' % (i, aip[i], esa[i], proveedor[i]) for i in sorted(dr3))).encode())
    print('AIP %d · ESA %d · distintos %s' % (sum(aip.values()), sum(esa.values()),
                                              {i: esa[i] - aip[i] for i in sorted(aip) if esa[i] != aip[i]}))


def csv_del_banco(ident, radio, ruta, vista=None):
    """Las filas del .bin hasta `radio`, en el CSV que lee el arnés (campo incluido). Con `vista` (radio de su
    cono), solo las que dibuja el cliente: si el cono pasa del techo, hasta la G de la 40 000.ª."""
    g = next(x for x in B.leer_harris() if x['id'] == ident)
    f = B.leer_banco(open(B.ruta_banco(B.SALIDA, ident), 'rb').read())['filas']
    d = av.distancia_angular(g['ra'], g['dec'], f['ra'].astype(float), f['dec'].astype(float))
    if vista and (d <= vista).sum() > TECHO:
        tope = np.flatnonzero(d <= vista)[TOP - 1] + 1      # el .bin va ordenado por G
        f, d = f[:tope], d[:tope]
    f = f[d <= radio]
    with open(ruta, 'w', encoding='utf-8') as s:
        s.write('ra,dec,g,bp_rp,p56\n')
        for x in f:
            bprp = '' if x['bprp'] == av.CENTINELA_BPRP else '%.3f' % (x['bprp'] / 1000.0)
            s.write('%.7f,%.7f,%.3f,%s,%d\n' % (x['ra'], x['dec'], (x['g'] & 0x7FFF) / 1000.0, bprp, x['astro']))
    return len(f)


def arnes(ident, ruta, release, opciones):
    """Cabecera, medida y 2σ de harness_fusion_blending.js, y la razón del anillo ≤ 0,25."""
    t = subprocess.run(['node', os.path.join(RAIZ, 'scripts', 'harness_fusion_blending.js'), '--cumulo', ident,
                        '--gaia', ruta, '--release', release] + opciones,
                       capture_output=True, text=True, check=False).stdout.split('\n')
    k = next(i for i, l in enumerate(t) if l.startswith('medida'))
    return '\n'.join(t[k - 1:k + 2]), float(t[k].split()[1])


def nucleo():
    print('# #843 · conservación del flujo con las filas DR4 del banco (harness_fusion_blending.js).')
    print('# Límite del anillo ≤ 0,25: el del ADR 0054, a tres decimales, fijado antes de medir.')
    mal = 0
    with tempfile.TemporaryDirectory() as d:
        ruta = os.path.join(d, 'banco.csv')
        for ident, radio, limite, opciones in NUCLEO:
            n = csv_del_banco(ident, radio, ruta)
            tabla, q = arnes(ident, ruta, 'dr4', opciones)
            mal += q > limite
            print('\n%s · %d filas a %.4f° · %s\n%s\n≤ 0,25: %.3f, límite %.3f: %s'
                  % (ident, n, radio, ' '.join(opciones) or 'sin opciones', tabla, q, limite,
                     'NO CUMPLE' if q > limite else 'cumple'))
        print('\n# Sin límite: los dos globulares que anotó el ADR 0050. DR3, conos de #722 (dr4_722/).')
        for ident, cono, rmax in ANOTADOS:
            dr3 = os.path.join(os.path.dirname(B.ORACULO), 'dr4_722', cono)
            for nombre, vista in (('DR3', None), ('DR4', None), ('DR4 con el techo a 173×', VISTA)):
                es3 = nombre == 'DR3'
                n = sum(1 for _ in open(dr3)) - 1 if es3 else csv_del_banco(ident, 0.0600, ruta, vista)
                print('\n%s · %s · %d filas a 0.0600° · --rmax-rh %s\n%s'
                      % (ident, nombre, n, rmax,
                         arnes(ident, dr3 if es3 else ruta, 'dr3' if es3 else 'dr4', ['--rmax-rh', rmax])[0]))
    sys.exit(1 if mal else 0)


def repetidas(ra, dec, sep=0.05 / 3600):
    """Parejas de filas a menos de 0,05″: la misma estrella dos veces en el catálogo."""
    o = np.argsort(dec)
    ra, dec, n, k = ra[o], dec[o], 0, 1
    while k < len(dec):
        d = dec[k:] - dec[:-k]             # ordenadas por dec: la vecina k-ésima solo se aleja
        if d.min() >= sep:
            break
        n += int((np.hypot((ra[k:] - ra[:-k]) * np.cos(np.radians(dec[k:])), d) < sep).sum())
        k += 1
    return n


def campo(manifiesto_dr3, zip_path):
    dr3, dr4 = ({e['id']: e for e in json.load(open(r, encoding='utf-8'))['globulares']}
                for r in (manifiesto_dr3, os.path.join(B.SALIDA, 'manifiesto.json')))
    filas, (proveedor, cuentas), (_, esa), borde = [], B.oraculo(), B.oraculo('esa'), 0.0
    for g in B.poblacion(zip_path):
        sids, _ = B.leer_vb21(zip_path, g['vb21'])
        prov = proveedor[g['id']]
        trabajo = os.path.join(B.TRABAJO, prov)
        p = np.concatenate([np.load(r) for r in glob.glob(os.path.join(B.dir_trabajo(trabajo, g), 'campo_%d_*.npy' % B.LOTE_CRUCE))])
        # Las celdas que forman el .bin, ya en disco: sin `tap`, si falta una rompe.
        c = B.bajar_cono(trabajo, g, cuentas[g['id']], None, B.NIVELES[prov])
        sale = av.distancia_angular(g['ra'], g['dec'], c['ra'], c['dec']) - B.R_MAX
        borde = max(borde, float(sale.max()))
        unicos = len(np.unique(p[:, 0]))
        a, b = dr3[g['id']], dr4[g['id']]
        filas.append((g['id'], a['filas'], b['filas'], a['campo'], b['campo'], len(sids), unicos,
                      len(p) - unicos, int((p[:, 0] != p[:, 1]).sum()), len(sids) - unicos, int((sale > 0).sum()), repetidas(c['ra'], c['dec']),
                      int(np.isin(c['sid'], list(sids)).sum())))
    t = [sum(f[k] for f in filas) for k in range(1, 13)]
    by = [sum(e['bytes'] for e in d.values()) for d in (dr3, dr4)]
    print('# #843 · banco del globular, DR3 publicado (r1v2/) frente a DR4 (%s/): filas y estrellas de campo (%s).'
          % (B.carpeta(), datetime.date.today()))
    print('# %d globulares · DR3 %d filas, %.3f GB · DR4 %d filas, %.3f GB (×%.4f)'
          % (len(filas), t[0], by[0] / 1e9, t[1], by[1] / 1e9, t[1] / t[0]))
    print('# vb21 = estrellas de campo de VB21 (sin corte en G); de ellas: con pareja probable en DR4, con dos,'
          ' las que cambian de source_id y sin pareja.')
    print('# fuera = filas a más de %.2f° del centro, como mucho por %.1e°: la tolerancia de AIP en el borde.'
          ' DR4 − fuera = COUNT(*) de ESA en %d de %d.' % (B.R_MAX, borde, sum(f[2] - f[10] == esa[f[0]] for f in filas), len(filas)))
    print('# repetidas = parejas de filas DR4 a menos de 0,05″. campo_sin_cruce = campo_dr4 si no se tradujeran los source_id.')
    print('id\tfilas_dr3\tfilas_dr4\tcampo_dr3\tcampo_dr4\tvb21\tcon_pareja\tcon_dos\tcambian\tsin_pareja\tfuera\trepetidas\tcampo_sin_cruce')
    for f in sorted(filas) + [('TOTAL',) + tuple(t)]:
        print('\t'.join(map(str, f)))


if __name__ == '__main__':
    {'oraculo': oraculo, 'nucleo': nucleo, 'campo': campo}[sys.argv[1]](*sys.argv[2:])
