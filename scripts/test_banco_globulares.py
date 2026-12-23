# -*- coding: utf-8 -*-
"""Test del generador del banco del globular (scripts/gen_banco_globulares.py,
#583, ADR 0041; Gaia DR4 desde #843, ADR 0065). Sin red: los jobs TAP y el zip
de VB21 son de mentira.

Fija:
  · la marca de campo es la regla de la nota (y la de gen_m13_pertenencia.py);
    una fuente sin fila en VB21 es miembro;
  · el fichero va ordenado por G, con la marca en el bit alto, y su
    histograma suma las filas (el cliente pide por Range con él);
  · la release es la del proxy, y va en el manifiesto y en la ruta (#843);
  · el campo de VB21 (source_id de DR3) se traduce a DR4 con probable_match, y
    las que se quedan sin pareja se cuentan; muchas en un lote son un CSV
    cortado, y falla (#843);
  · la descarga por celdas de source_id: una celda que toca MAXREC o cuyo job
    falla se parte en sus hijas que tocan el cono, sin duplicados ni huecos; si
    falla todo, relanzar vuelve a pedir (#843);
  · el total tiene que ser el COUNT del oráculo, o no se escribe nada;
  · reanudar no repite celdas ya bajadas;
  · cada cúmulo se pide a su servidor y se compara con su COUNT (#843);
  · --validar (criterio 6): filas = COUNT del oráculo, radio de VB21 escrito,
    densidad de campo plana; el caso malo (campo sin exigir astrometría
    limpia, ~47× en M13) no pasa;
  · --servidor (#843): un .bin que falta o está a medias se ve antes de subir
    el manifiesto, aunque el servidor conteste 200; ni él ni --validar
    aceptan el manifiesto de otra release.
Ejecutar:  python3 scripts/test_banco_globulares.py"""
import json
import os
import re
import shutil
import sys
import tempfile
import zipfile

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_banco_globulares as B  # noqa: E402

fallos = 0


def ok(cond, etiqueta):
    global fallos
    print(('  ok    ' if cond else '  FALLA ') + etiqueta)
    if not cond:
        fallos += 1


print('Regla de pertenencia:')
p = np.array([0.1, 0.1, 0.1, 0.9, 0.49])
q = np.array([2, 0, 0, 2, 3])
g = np.array([15.0, 15.0, 12.0, 15.0, 18.0])
ok(B.es_campo(p, q, g).tolist() == [True, False, True, False, True],
   'p < 0,5 y (limpia o G < 13); limpia = bit 2 de qflag')

# ── Un globular de mentira: 2000 estrellas hasta 1° ──
rng = np.random.default_rng(1)
G = {'id': 'NGC 9999', 'ra': 250.0, 'dec': 30.0, 'rh': 5.0, 'vb21': 'NGC_9999'}
N = 2000
r = 1.0 * np.sqrt(rng.random(N))
th = 2 * np.pi * rng.random(N)
ra = G['ra'] + r * np.cos(th) / np.cos(np.radians(G['dec']))
dec = G['dec'] + r * np.sin(th)
# source_id como el de Gaia: celda HEALPix 12 de la posición × 2^35 + contador.
sid = B.av.ang2pix_nest(12, ra, dec).astype(np.int64) * B.av.P235 + np.arange(N)
gm = np.round(10 + 9.9 * rng.random(N), 4)
bprp = np.where(rng.random(N) < 0.1, np.nan, np.round(rng.random(N) * 2, 3))
# astrometric_params (#623): 3 = 2p, 31 = 5p, 95 = 6p; un tercio de 2p.
sol = rng.choice([3, 31, 95], N)
# VB21 solo cubre 0,9°; de campo: una de cada 10 de las que cubre.
cubre = r < 0.9
campo_vb = np.zeros(N, bool)
campo_vb[np.flatnonzero(cubre)[::10]] = True
# VB21 da el source_id de DR3 y la descarga trae el de DR4 (#843): 5 de campo
# cambian de número (7 de 2545 en M13) y 3 no tienen pareja probable.
de_campo = np.flatnonzero(campo_vb)
sid3 = sid.copy()
sid3[de_campo[:5]] += 2 ** 34
SIN_PAREJA = set(sid3[de_campo[5:8]].tolist())
campo_dr4 = campo_vb.copy()
campo_dr4[de_campo[5:8]] = False


def zip_vb21(d):
    ruta = os.path.join(d, 'clusters.zip')
    lineas = ['# source_id ra dec x y plx pmra pmdec plxe pmrae pmdece pmcorr g_mag bp_rp Sigma qflag memberprob']
    for k in np.flatnonzero(cubre):
        x = (ra[k] - G['ra']) * np.cos(np.radians(G['dec']))
        y = dec[k] - G['dec']
        lineas.append('%d %f %f %f %f 0 0 0 0 0 0 0 %f 0 0 %d %f'
                      % (sid3[k], ra[k], dec[k], x, y, gm[k], 2, 0.1 if campo_vb[k] else 0.9))
    with zipfile.ZipFile(ruta, 'w') as z:
        z.writestr('catalogues/NGC_9999.txt', '\n'.join(lineas) + '\n')
    return ruta


LLAMADAS = []
CONSULTAS = []


def celda(adql):
    """(nivel, ipix) de la celda que pide una consulta."""
    lo, hi = [int(x) for x in adql.split('BETWEEN ')[1].split(' AND ')[:2]]
    return 12 - int(round(np.log((hi - lo + 1) / B.av.P235) / np.log(4))), lo // (hi - lo + 1)


def tap_falso(plazo_nivel=None, perder=0):
    """AIP de mentira: filtra por el rango de source_id y respeta MAXREC; los
    vacíos llegan como NULL. `plazo_nivel`: el job de ese nivel falla.
    `perder`: se come filas (para el control del COUNT)."""
    def tap(adql, maxrec):
        lo, hi = [int(x) for x in adql.split('BETWEEN ')[1].split(' AND ')[:2]]
        nivel = celda(adql)[0]
        LLAMADAS.append(nivel)
        if nivel == plazo_nivel:
            raise B.av.JobFallido('job ERROR: statement timeout')
        sel = np.flatnonzero((sid >= lo) & (sid <= hi))[perder:][:maxrec]
        CONSULTAS.append(adql)
        return [['source_id', 'ra', 'dec', 'g', 'bprp', 'sol']] + [
            [str(sid[k]), str(float(ra[k])), str(float(dec[k])), str(float(gm[k])), 'NULL' if np.isnan(bprp[k]) else str(float(bprp[k])),
             str(sol[k])] for k in sel]
    return tap


CRUCES = []


def cruce_falso(adql, maxrec):
    """dr3_neighbourhood de mentira: da todas las vecinas y solo la pareja lleva
    probable_match (en M13, 2617 filas para 2545 estrellas)."""
    ids = [int(x) for x in adql.split('IN (')[1].split(')')[0].split(',')]
    CRUCES.append(ids)
    filas = [['dr3_source_id', 'source_id', 'probable_match']]
    for s in ids:
        k = int(np.flatnonzero(sid3 == s)[0])
        filas.append([str(s), str(sid[(k + 1) % N]), 'false'])
        if s not in SIN_PAREJA:
            filas.append([str(s), str(sid[k]), 'true'])
    return filas


def generar(salida, trabajo, cuentas, tap, cruce=cruce_falso, niveles=((6, np.inf),)):
    return B.generar_uno(G, zp, os.path.join(d, salida), os.path.join(d, trabajo), cuentas, tap, niveles, cruce)


d = tempfile.mkdtemp(prefix='banco_test_')
try:
    zp = zip_vb21(d)
    print('Fichero:')
    cuentas = {G['id']: N}
    B.MAX_FILAS_TROZO = 120          # fuerza a partir celdas en un cielo de 2000
    B.LOTE_CRUCE = 50                # y el cruce del campo, en varias consultas
    # Celdas DR3 de una descarga vieja, vacías: si se reutilizaran, faltarían filas.
    vieja = os.path.join(d, 'trabajo', 'NGC_9999')
    os.makedirs(vieja)
    for ip in B.av.celdas_del_cono(G['ra'], G['dec'], B.R_MAX + B.MARGEN_CELDAS, 6):
        np.save(os.path.join(vieja, 'v2_t06_%d.npy' % ip), np.empty(0, dtype=B.DTYPE_LOTE))
    e = generar('out', 'trabajo', cuentas, tap_falso(plazo_nivel=6))
    b = B.leer_banco(open(B.ruta_banco(os.path.join(d, 'out'), G['id']), 'rb').read())
    ok(b['n'] == N and e['filas'] == N, 'todas las filas (%d), sin usar las celdas DR3 ya bajadas (#843)' % b['n'])
    ok(int(b['hist'].sum()) == N, 'el histograma suma las filas')
    gq = b['filas']['g'] & 0x7FFF
    ok(bool(np.all(np.diff(gq.astype(int)) >= 0)), 'ordenado por G')
    marca = (b['filas']['g'] & B.BIT_CAMPO) != 0
    ok(int(marca.sum()) == int(campo_dr4.sum()) == b['campo'], 'marca de campo en las de VB21 con pareja en DR4 (%d)' % marca.sum())
    # Cada fila marcada es una de campo de VB21, por posición.
    pos = {(np.float32(ra[k]), np.float32(dec[k])) for k in np.flatnonzero(campo_dr4)}
    ok(all((x['ra'], x['dec']) in pos for x in b['filas'][marca]),
       'y son exactamente esas: también las que cambian de source_id, y ninguna vecina sin probable_match')
    ok(e['sin_pareja'] == 3, 'informa de las de campo sin pareja (%s)' % e['sin_pareja'])
    ok(len(CRUCES) > 1 and max(map(len, CRUCES)) <= 50 and sorted(sum(CRUCES, [])) == sorted(sid3[campo_vb].tolist()),
       'el cruce va por lotes y pregunta una vez por cada estrella (%d lotes)' % len(CRUCES))
    ok(0.85 < b['radio_vb21'] <= 0.9, 'radio de VB21 en la cabecera (%.3f°)' % b['radio_vb21'])
    sinb = b['filas']['bprp'] == -32768
    ok(int(sinb.sum()) == int(np.isnan(bprp).sum()), 'BP−RP nulo con centinela')
    ok(abs(b['rmax'] - B.R_MAX) < 1e-6 and b['regla'] == B.REGLA, 'R_MAX y regla en la cabecera')
    ok(CONSULTAS and all('astrometric_params AS' in q for q in CONSULTAS),
       'la consulta pide la marca de astrometría (#623) con el nombre de DR4: el de DR3 da error 400 (#691)')
    # #623: formato 2, fila de 13 B con la marca 5/6p en el último byte.
    ok(B.VERSION_FORMATO == 2 and B.DTYPE_FILA.itemsize == 13, 'formato 2: fila de 13 B')
    por_pos = {(np.float32(ra[k]), np.float32(dec[k])): sol[k] > 3 for k in range(N)}
    ok(all(bool(x['astro']) == por_pos[(x['ra'], x['dec'])] for x in b['filas']),
       'marca 5/6p en las filas con astrometric_params > 3 (%d de %d)' % (int(b['filas']['astro'].sum()), N))
    ok(int(b['filas']['astro'].sum()) == int((sol > 3).sum()), 'ni una 2p marcada como 5/6p')

    print('Celdas:')
    ok(6 in LLAMADAS and 7 in LLAMADAS and max(LLAMADAS) >= 8,
       'plazo en nivel 6 y MAXREC en 7 → se parte hasta nivel %d' % max(LLAMADAS))
    f = np.frombuffer(open(B.ruta_banco(os.path.join(d, 'out'), G['id']), 'rb').read(),
                      dtype=B.DTYPE_FILA, offset=B.TAM_CABECERA)
    ok(len({(x['ra'], x['dec']) for x in f}) == N, 'sin duplicados ni huecos al partir')
    sobran = [c for c in map(celda, CONSULTAS)
              if c[1] not in B.av.celdas_del_cono(G['ra'], G['dec'], B.R_MAX + B.MARGEN_CELDAS, c[0])]
    ok(sobran == [], 'al partir solo se piden las hijas que tocan el cono: en ESA, una vacía cuesta como las demás (sobran %d)' % len(sobran))
    del LLAMADAS[:], CRUCES[:]
    e2 = generar('out', 'trabajo', cuentas, tap_falso())
    ok(LLAMADAS == [] and CRUCES == [] and e2 == e, 'reanudar no repite celdas ni cruce, y sale lo mismo')
    # Una consulta cuesta ~15 s fijos en AIP: un cúmulo que cabe en una no se parte.
    B.MAX_FILAS_TROZO = N + 1
    generar('out3', 'trabajo3', cuentas, tap_falso(), niveles=B.NIVELES['aip'])
    ok(set(LLAMADAS) == {3}, 'si el COUNT cabe en una consulta, empieza por celdas de nivel 3 (%s)' % LLAMADAS)
    # ESA corta el job a los 60 s: cuanto más denso el cúmulo, más pequeña la celda.
    for n, nivel in ((N, 4), (1_000_000, 5), (5_000_000, 6)):
        del LLAMADAS[:]
        B.bajar_cono(os.path.join(d, 'esa%d' % n), G, n, tap_falso(), B.NIVELES['esa'])
        ok(set(LLAMADAS) == {nivel}, 'en ESA, con %d filas empieza en nivel %d (%s)' % (n, nivel, sorted(set(LLAMADAS))))
    B.MAX_FILAS_TROZO = 120
    print('Servidor caído:')

    def tap_caido(adql, maxrec):
        raise B.av.JobFallido('job ABORTED')
    try:
        generar('out7', 'trabajo7', cuentas, tap_caido)
        ok(False, 'ningún job acaba y tendría que fallar')
    except RuntimeError as ex:
        try:
            ok(generar('out7', 'trabajo7', cuentas, tap_falso()) == e, 'fallan todos los jobs → al relanzar se vuelve a pedir (%s)' % ex)
        except RuntimeError as ex2:
            ok(False, 'relanzar con el servidor ya sano sigue fallando (%s)' % ex2)
    print('Cruce vacío:')
    try:
        generar('out4', 'trabajo4', cuentas, tap_falso(), cruce=lambda adql, maxrec: [['dr3_source_id', 'source_id', 'probable_match']])
        ok(False, 'VB21 trae campo y el cruce no: tendría que fallar')
    except RuntimeError as ex:
        ok('cruce' in str(ex) and not os.path.exists(B.ruta_banco(os.path.join(d, 'out4'), G['id'])),
           'VB21 trae campo y el cruce no → falla y no escribe: el COUNT no lo vería (%s)' % ex)
    ok(generar('out4', 'trabajo4', cuentas, tap_falso()) == e, 'y el cruce vacío no se guarda: al relanzar se vuelve a pedir')
    print('CSV del cruce cortado:')
    try:
        generar('out6', 'trabajo6', cuentas, tap_falso(), cruce=lambda adql, maxrec: cruce_falso(adql, maxrec)[:60])
        ok(False, 'faltan 20 de las 50 parejas de un lote y tendría que fallar')
    except RuntimeError as ex:
        ok('cruce' in str(ex) and not os.path.exists(B.ruta_banco(os.path.join(d, 'out6'), G['id'])),
           'a un lote le faltan parejas → falla y no escribe: ESA no da nrows (%s)' % ex)
    ok(generar('out6', 'trabajo6', cuentas, tap_falso()) == e, 'y el lote cortado no se guarda: al relanzar se vuelve a pedir')
    print('Lote abortado:')
    del CRUCES[:]

    def cruce_cortado(adql, maxrec):
        if len(CRUCES) == 2:
            raise B.av.JobFallido('job ABORTED')
        return cruce_falso(adql, maxrec)
    try:
        generar('out5', 'trabajo5', cuentas, tap_falso(), cruce=cruce_cortado)
        ok(False, 'el tercer lote aborta y tendría que fallar')
    except B.av.JobFallido:
        hechos = sum(CRUCES, [])
        del CRUCES[:]
        e5 = generar('out5', 'trabajo5', cuentas, tap_falso())
        ok(len(hechos) == 100 and sorted(hechos + sum(CRUCES, [])) == sorted(sid3[campo_vb].tolist()) and e5 == e,
           'ESA aborta un lote → al relanzar solo se piden los que faltan (%d hechos, %d nuevos)' % (len(hechos), len(sum(CRUCES, []))))
    print('COUNT:')
    shutil.rmtree(os.path.join(d, 'trabajo'))
    try:
        generar('out2', 'trabajo', cuentas, tap_falso(perder=1))
        ok(False, 'faltan filas y tendría que fallar')
    except RuntimeError as ex:
        ok('COUNT' in str(ex) and not os.path.exists(B.ruta_banco(os.path.join(d, 'out2'), G['id'])),
           'menos filas que el COUNT → falla en voz alta y no escribe')
    ok(generar('out2', 'trabajo', cuentas, tap_falso())['filas'] == N, 'y sus celdas no se guardan: al relanzar se vuelven a pedir')
    try:
        generar('out8', 'trabajo8', {G['id']: N - 1}, tap_falso())
        ok(False, 'sobran filas y tendría que fallar')
    except RuntimeError as ex:
        ok('COUNT' in str(ex), 'más filas que el COUNT → falla también')

    print('Release (#843):')
    PROXY = open(os.path.join(B.RAIZ, 'simulador_ocular', 'gaia_proxy.php'), encoding='utf-8').read()
    rel_proxy = re.findall(r"const GAIA_RELEASE = '(dr\d)'", PROXY)[0]
    mf = B.manifiesto([e])
    ok(mf['release'] == B.RELEASE == rel_proxy, 'el manifiesto dice su release (%s), la de GAIA_RELEASE del proxy (%s)' % (mf['release'], rel_proxy))
    tablas = set(re.findall(r"'tabla' => '([^']+)',\s*'release' => '%s'" % rel_proxy, PROXY))
    ok(B.TABLA in tablas and all(' FROM %s ' % B.TABLA in q for q in CONSULTAS), 'y las filas salen de la tabla del proxy para esa release (%s)' % B.TABLA)
    ok(mf['ruta'] == 'r1v2_%s/{archivo}' % B.RELEASE and mf['catalogo'] == 'Gaia DR4', 'carpeta propia: los .bin de DR3 son inmutables un año (%s)' % mf['ruta'])
    ok(B.ruta_banco('/x', G['id']) == '/x/' + mf['ruta'].replace('{archivo}', e['archivo']), 'el generador escribe donde dice el manifiesto')
    print('Oráculo (#843):')
    proveedor, del_banco = B.oraculo()
    for prov in sorted(B.PROVEEDORES):
        c4 = B.oraculo(prov)[1]
        ok(len(c4) == 143 and min(c4.values()) > 0, '%s: COUNT de los 143, suma %d' % (prov, sum(c4.values())))
        suyos = [i for i in proveedor if proveedor[i] == prov]
        ok(all(del_banco[i] == c4[i] for i in suyos), 'los %d que se bajan de %s se comparan con su COUNT' % (len(suyos), prov))
    ok(len(proveedor) == 143 and set(proveedor.values()) <= set(B.PROVEEDORES) == set(B.NIVELES), 'y cada cúmulo dice de qué servidor sale')

    print('main() reparte por servidor (#843):')
    originales = B.poblacion, B.oraculo, B.generar_uno, B.validar_uno, sys.argv
    pedidos, comparados = [], []

    def uno_falso(g, zip_path, salida, trabajo, cuentas, tap, niveles):
        pedidos.append((g['id'], os.path.basename(trabajo), tap, niveles, cuentas[g['id']]))
        return dict(e, id=g['id'])
    suyo = {'NGC 104': ('aip', 1), 'NGC 5139': ('esa', 2)}
    B.poblacion = lambda zip_path: [dict(G, id=i) for i in suyo]
    B.oraculo = lambda prov=None: ({i: p for i, (p, _) in suyo.items()}, {i: 0 if prov else n for i, (_, n) in suyo.items()})
    B.generar_uno = uno_falso
    B.validar_uno = lambda g, salida, cuentas, sin_medir: comparados.append((g['id'], cuentas[g['id']])) or []
    for modo in (['--zip', 'z', '--trabajo', d], ['--validar']):
        sys.argv = ['x', '--solo', ','.join(suyo)] + modo
        try:
            B.main()
        except SystemExit as ex:
            ok(not ex.code, 'main() %s acaba bien' % modo[0])
    B.poblacion, B.oraculo, B.generar_uno, B.validar_uno, sys.argv = originales
    ok(sorted(pedidos) == [(i, p, B.PROVEEDORES[p], B.NIVELES[p], n) for i, (p, n) in suyo.items()],
       'cada cúmulo va a la carpeta, el TAP, los niveles y el COUNT de su servidor')
    ok(comparados == [(i, n) for i, (_, n) in suyo.items()], 'y --validar usa ese mismo COUNT')

    print('Manifiesto de otra release:')
    ruta_man = os.path.join(d, 'manifiesto.json')
    for man, vale in ((mf, True), (dict(mf, ruta='r1v2/{archivo}'), False)):
        with open(ruta_man, 'w', encoding='utf-8') as f:
            json.dump(man, f)
        try:
            ok(B.leer_manifiesto(d) == mf and vale, '--validar y --servidor leen el manifiesto de esta release')
        except ValueError as ex:
            ok(not vale, 'el de DR3 en la misma carpeta → falla: aprobaría lo que ya hay publicado (%s)' % ex)
    print('--servidor (#843):')
    entero = open(B.ruta_banco(os.path.join(d, 'out'), G['id']), 'rb').read()
    pedidas = []

    def servidor(cuerpo):
        def pedir(url):
            pedidas.append(url)
            return cuerpo[:4], len(cuerpo)
        return pedir
    ok(B.fallos_servidor(mf, 'https://x/b/', servidor(entero)) == [] and pedidas == ['https://x/b/r1v2_dr4/NGC_9999.bin'],
       'fichero entero → sin fallos (%s)' % pedidas)
    ok(len(B.fallos_servidor(mf, 'https://x/b/', servidor(b'<!DOCTYPE html>' + b' ' * 5000))) == 1, 'falta y contesta 200 con HTML → fallo')
    ok(len(B.fallos_servidor(mf, 'https://x/b/', servidor(entero[:-13]))) == 1, 'subida a medias (una fila menos) → fallo')
    ok(len(B.fallos_servidor(mf, 'https://x/b/', servidor(b''))) == 1, 'fichero vacío → fallo')

    print('--validar:')
    out = os.path.join(d, 'out')
    ok(B.validar_uno(G, out, {G['id']: N}) == [], 'pasa con el COUNT del oráculo')
    # Terzan 3 real: radio de VB21 = 4,0008 r_h → anillo exterior de 0,02′² sobre 235′².
    corto = dict(B.leer_banco(open(B.ruta_banco(out, G['id']), 'rb').read()), radio_vb21=4.0008 * G['rh'] / 60)
    pasa, texto = B.densidad_plana(corto, G['rh'])
    ok(pasa and '2-4 r_h' in texto, 'anillo 4-8 r_h recortado por VB21 a una tira → referencia 2-4 r_h (%s)' % texto)
    pasa, texto = B.densidad_plana(dict(corto, radio_vb21=2.5 * G['rh'] / 60), G['rh'])
    ok(pasa and texto.startswith('no medible'), 'VB21 por debajo de 3 r_h → no medible (%s)' % texto)
    sin = []
    ok(B.validar_uno(dict(G, rh=None), out, {G['id']: N}, sin) == [] and sin == [G['id']],
       'sin r_h en Harris (Liller 1, UKS 1, NGC 6540): no medible, listado, sin romper')
    f = B.validar_uno(G, out, {G['id']: N + 1})
    ok(len(f) == 1 and 'COUNT' in f[0], 'filas ≠ COUNT → falla (%s)' % f)
    # Caso malo: todo el núcleo marcado de campo (p < 0,5 sin exigir limpia).
    malo = bytearray(open(B.ruta_banco(out, G['id']), 'rb').read())
    filas = np.frombuffer(malo, dtype=B.DTYPE_FILA, offset=B.TAM_CABECERA).copy()
    rr = np.hypot((filas['ra'] - G['ra']) * np.cos(np.radians(G['dec'])), filas['dec'] - G['dec']) * 60
    filas['g'][rr < 2 * G['rh']] |= B.BIT_CAMPO
    malo[B.TAM_CABECERA:] = filas.tobytes()
    open(B.ruta_banco(out, G['id']), 'wb').write(bytes(malo))
    f = B.validar_uno(G, out, {G['id']: N})
    ok(any('densidad' in x for x in f), 'núcleo lleno de «campo» → densidad no plana, falla')
    bm = dict(B.leer_banco(open(B.ruta_banco(out, G['id']), 'rb').read()), radio_vb21=4.0008 * G['rh'] / 60)
    pasa, texto = B.densidad_plana(bm, G['rh'])
    ok(not pasa and '2-4 r_h' in texto, 'y también con la referencia 2-4 r_h (%s)' % texto)
finally:
    shutil.rmtree(d)

print('\n' + ('✓ Todo correcto.' if not fallos else '✗ %d fallo(s).' % fallos))
sys.exit(1 if fallos else 0)
