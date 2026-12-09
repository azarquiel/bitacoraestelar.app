#!/usr/bin/env python3
"""V sintética de Gaia (GSPC, v_jkc_mag) frente a la V de `magVGaia`.

Residuo = V_GSPC − (G − G−V(BP−RP)), por tramos de BP−RP, en DR3 y en DR4.
Tres muestras: un campo normal, la ventana de Baade (denso y enrojecido) y
estrellas rojas (BP−RP > 3) de todo el cielo. Consulta el TAP de la ESA.

Uso: python3 -I scripts/harness_gspc_v.py > salida.txt
Nota: simulador_ocular/docs/notas/sesgo-g-contra-v.md, sección «V sintética».
"""
import csv, io, statistics as st, urllib.parse, urllib.request

TAP = 'https://gea.esac.esa.int/tap-server/tap/sync'
NORMAL = (310.0, 60.0, 0.5)    # b ≈ +12°, sin cúmulo
BAADE = (270.89, -30.03, 0.1)
TRAMOS = [-0.5, 0.5, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.2, 4.5, 5.0, 9]


# Copias de gMenosV y gMenosVDr4 (resources/js/bitacora-gaia-render.js).
def gv_edr3(x):
    if not (-0.5 < x < 5): return None
    return -0.02704 + 0.01424 * x - 0.2156 * x * x + 0.01426 * x ** 3

def gv_dr4(x):
    if not (-0.5 < x < 4.2): return gv_edr3(x)
    return ((0.00290 - 0.31481 * x - 0.10157 * x * x + 0.00533 * x ** 3) + x
            - (-0.00035 + 0.72659 * x + 0.06687 * x * x))

# Tabla de la nota (G − V de EDR3): si no cuadra, la copia está mal.
for x, esperado in [(0.5, -0.072), (1.0, -0.214), (2.0, -0.747), (3.0, -1.540)]:
    assert abs(gv_edr3(x) - esperado) < 6e-4, (x, gv_edr3(x))


def tap(adql):
    datos = urllib.parse.urlencode({'REQUEST': 'doQuery', 'LANG': 'ADQL',
                                    'FORMAT': 'csv', 'QUERY': adql}).encode()
    pet = urllib.request.Request(TAP, datos, {'User-Agent': 'bitacora-harness-gspc'})
    with urllib.request.urlopen(pet, timeout=600) as r:
        return list(csv.DictReader(io.StringIO(r.read().decode())))


def cono(ra, dec, r, alias='s'):
    return f"1=CONTAINS(POINT('ICRS',{alias}.ra,{alias}.dec),CIRCLE('ICRS',{ra},{dec},{r}))"


def muestras(rel):
    sel = (f"SELECT {{top}} s.phot_g_mean_mag AS g, s.bp_rp, p.v_jkc_mag AS v, p.v_jkc_flag AS vf"
           f"{', p.c_star' if rel == 'dr3' else ''} FROM gaia{rel}.gaia_source AS s JOIN gaia{rel}.synthetic_photometry_gspc AS p "
           f"ON p.source_id = s.source_id WHERE ")
    return {
        'normal': tap(sel.format(top='') + cono(*NORMAL)),
        'baade': tap(sel.format(top='') + cono(*BAADE)),
        'rojas': tap(sel.format(top='TOP 3000') + 's.bp_rp > 3 AND s.random_index < 20000000'),
    }


def resumen(d):
    if len(d) < 5: return '     —       —  '
    m = st.median(d)
    return f"{m:+.3f}  {1.4826 * st.median([abs(y - m) for y in d]):.3f}"


def informe(rel, gv, filas):
    con_v = [f for f in filas if f['v'] and f['bp_rp']]
    marcas = {m: sum(f['vf'] == m for f in con_v) for m in sorted({f['vf'] for f in con_v})}
    print(f"  {len(filas)} filas en GSPC, {len(con_v)} con V (v_jkc_flag {marcas}); "
          f"BP−RP máximo con V: {max((float(f['bp_rp']) for f in con_v), default=float('nan')):.2f}")
    print("  BP−RP          n   mediana  σMAD")
    for a, b in zip(TRAMOS, TRAMOS[1:]):
        tramo = [f for f in con_v if a <= float(f['bp_rp']) < b]
        d = [float(f['v']) - (float(f['g']) - gv(float(f['bp_rp'])))
             for f in tramo if gv(float(f['bp_rp'])) is not None]
        if tramo:
            extra = f"  ({len(tramo) - len(d)} sin polinomio)" if len(d) < len(tramo) else ''
            print(f"  [{a:4},{b:4})  {len(d):6d}  {resumen(d)}{extra}")


for rel, gv in [('dr3', gv_edr3), ('dr4', gv_dr4)]:
    print(f"\n######## {rel.upper()} (G−V {'EDR3' if rel == 'dr3' else 'DR4'})")
    total = tap(f"SELECT COUNT(*) AS n FROM gaia{rel}.gaia_source AS s "
                f"WHERE s.bp_rp IS NOT NULL AND {cono(*NORMAL)}")[0]['n']
    print(f"Campo normal: {total} estrellas con BP−RP")
    for nombre, filas in muestras(rel).items():
        print(f"\n== {rel} {nombre}")
        informe(rel, gv, filas)
        if rel == 'dr3' and nombre == 'baade':
            # Apiñamiento: C* (exceso BP+RP) por cuartiles, solo flag 1. DR4 no publica c_star.
            r = sorted((float(f['c_star']), float(f['v']) - (float(f['g']) - gv(float(f['bp_rp']))))
                       for f in filas if f['v'] and f['vf'] == '1' and f['c_star'] and gv(float(f['bp_rp'])) is not None)
            q = len(r) // 4
            for i in range(4):
                print(f"  C* cuartil {i + 1}: {resumen([y for _, y in r[i * q:(i + 1) * q]])}")
        if rel == 'dr4' and nombre == 'normal':
            print("  -- misma muestra con la G−V de EDR3 (contraste):")
            informe(rel, gv_edr3, filas)
