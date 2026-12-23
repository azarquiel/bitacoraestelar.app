# -*- coding: utf-8 -*-
"""Genera el banco del globular (#583, ADR 0041; en DR4 desde #843, ADR 0065):
todas las estrellas de Gaia DR4 con G ≤ 20 hasta R_MAX = 1,08° del centro de cada uno de los 143
globulares de globulares-datos.js, con la marca de estrella de campo de
Vasiliev & Baumgardt 2021 (simulador_ocular/docs/notas/pertenencia-vb21.md).

Glosario (simulador_ocular/CONTEXT.md): banco del globular, estrella de campo.

Descarga reanudable (si se corta, se relanza igual y sigue):

  1. CELDAS: el cono se parte en celdas HEALPix por rango de source_id
     (indexado). Cada celda es un job en AIP o en ESA: lo dice, por globular,
     la columna `proveedor` del oráculo de #843 (banco_globular_843_dr4.tsv).
     Si toca MAXREC o el job falla, se parte en sus hijas que tocan el cono.
  2. COMPLETITUD: la suma tiene que ser el COUNT(*) de ese mismo servidor en
     el oráculo, o el globular falla y no se escribe. ESA y AIP difieren en
     una estrella del borde en algún cúmulo.
  3. CAMPO: VB21 da source_id de DR3; se traducen a DR4 con
     gaiadr4.dr3_neighbourhood (probable_match), en ESA: AIP no admite listas
     largas. Las que se quedan sin pareja se cuentan en la salida.
  4. FICHERO (local): marca de campo, filas ordenadas por G y cabecera con el
     histograma (el cliente pide por Range solo hasta su magnitud).

Marca de campo (regla REGLA, la de la nota):
    campo ⇔ memberprob < 0,5 y (qflag & 2 o G_VB21 < 13)
Sin fila en VB21 (fuera de su radio, solución de 2 parámetros…) = miembro.

Criterio 6 de #583, decidido en la historia: el radio del catálogo de VB21 es
menor que r_t en 102 de los 143. Más allá de ese radio no hay memberprob y la
estrella cuenta como miembro, como antes. Por eso la cabecera lleva el radio
de VB21 y --validar exige que esté escrito (> 0), no que sea ≥ r_t.

Formato (little-endian), banco_globular/r<REGLA>v<VERSION>_<RELEASE>/<id con _>.bin
(DR3 iba en r1v2/, y su formato 1 en r1/):
  cabecera (212 B):
    firma   4s  b'BGLO'
    versión u16 VERSION_FORMATO
    regla   u16 REGLA (versión de la regla de pertenencia)
    ra, dec f64 centro (Harris, el mismo de globulares-datos.js)
    rmax    f32 R_MAX (°)
    rvb21   f32 radio del catálogo de VB21 (°)
    filas   u32
    campo   u32 filas con la marca
    tramos  u16 42
    paso    u16 500 (milésimas de mag; tramo k = [k/2, (k+1)/2))
    hist    42 × u32 filas por tramo (las filas van ordenadas por G: el
            tramo k empieza en la fila Σ hist[0..k-1])
  filas (13 B; las 12 primeras, las del Avance):
    ra f32 · dec f32 · G u16 = floor(G·1000) | 0x8000 si es de campo ·
    BP−RP i16 = round(BP−RP·1000), −32768 si es nulo ·
    astro u8 = 1 si astrometric_params > 3 (5/6p), 0 si es 2p (#623).
    El formato 1 no lleva el último byte (filas de 12 B).

Uso:
  python3 scripts/gen_banco_globulares.py --zip clusters.zip            # los 143
  python3 scripts/gen_banco_globulares.py --zip clusters.zip --solo 'NGC 6205,NGC 6656'
  python3 scripts/gen_banco_globulares.py --validar [--solo …]          # antes del FTP
  python3 scripts/gen_banco_globulares.py --servidor                    # tras subir los .bin
Opciones: --salida DIR (simulador_ocular/banco_globular) · --trabajo DIR (.scratch/banco_globular)

Publicar, solo si --validar sale limpio y en el orden de simulador_ocular/README.md, «Banco del
globular»: primero el JS, luego los .bin y, cuando --servidor salga limpio, el manifiesto.
"""
import argparse
import datetime
import functools
import glob
import json
import math
import os
import struct
import sys
import urllib.request
import zipfile

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gen_avance_gaia as av  # noqa: E402  (tap_async, en_paralelo, escribir_atomico, celdas, HEALPix)

# La fuente es la del Avance: DR4, la release del proxy (#683, #843).
TABLA, CATALOGO, RELEASE = av.TABLA, av.CATALOGO, av.RELEASE
import spike_601_banco_globular as spike  # noqa: E402  (población Harris ∩ VB21)

RAIZ = av.RAIZ
SALIDA = os.path.join(RAIZ, 'simulador_ocular', 'banco_globular')
TRABAJO = os.path.join(RAIZ, '.scratch', 'banco_globular')
ORACULO = os.path.join(os.path.dirname(spike.SALIDA_C), 'banco_globular_843_dr4.tsv')
PUBLICADO = 'https://bitacoraestelar.app/wp-content/uploads/bitacora/banco_globular/'

R_MAX = 1.08                 # ° (ADR 0041): radioConsulta(90′) cuantizado
G_MAX = 20.0
FIRMA = b'BGLO'
# 2 (#623): la fila lleva la marca de astrometría 5/6p. Los ficheros de la 1
# siguen valiendo: el cliente lee sus filas con la marca «se desconoce».
VERSION_FORMATO = 2
REGLA = 1                    # pertenencia-vb21.md; #596 la cambiará → REGLA 2, otra carpeta
CABECERA = struct.Struct('<4sHHddffIIHH')
NTRAMOS, PASO_MIL = av.NTRAMOS, av.PASO_MIL
TAM_CABECERA = CABECERA.size + 4 * NTRAMOS          # 212
BIT_CAMPO = 0x8000
# Fila del Avance + 1 B: 1 si la astrometría es de 5 o 6 parámetros
# (astrometric_params > 3), 0 si es de 2 (#623, ADR 0039).
DTYPE_FILA = np.dtype(av.DTYPE_FILA.descr + [('astro', 'u1')])
# Columna del oráculo → servidor. En AIP el plazo lo pone la cola (QUEUE).
PROVEEDORES = {
    'aip': functools.partial(av.tap_async, tap='https://gaia.aip.de/tap', extra={'QUEUE': '5m'}),
    'esa': av.tap_async,
}
MAX_FILAS_TROZO = 2_000_000    # MAXREC: tocarlo = partir la celda
# Celda HEALPix con la que se empieza: el primer nivel cuyo tope pasa del COUNT.
# AIP (2026-12-22): 1,2 M de filas, 10 s de consulta; cada job cuesta además
# ~15 s fijos, así que un cúmulo que cabe en uno no se parte. ESA (2026-12-23):
# corta el job a los 60 s y tarda por las estrellas de la celda, no del cono;
# estos topes son ~1,3 M de filas por celda (medido: 43 s).
NIVELES = {'aip': ((3, MAX_FILAS_TROZO), (6, math.inf)),
           'esa': ((4, 350_000), (5, 1_400_000), (6, math.inf))}
LOTE_CRUCE = 5000              # source_id por consulta: en ESA, 2545 tardan 32 s y 10 000, 76 s
MAX_SIN_PAREJA = 10            # por lote: más es un CSV cortado (medido: 2 como mucho, #843)
MARGEN_CELDAS = 0.05           # °: celdas_del_cono muestrea; sobran celdas, no faltan


def nombre_fichero(ident):
    return ident.replace(' ', '_') + '.bin'


def ruta_banco(salida, ident):
    return os.path.join(salida, carpeta(), nombre_fichero(ident))


def carpeta():
    """Otra regla, otro formato u otra release = otra carpeta: cada .bin
    publicado es inmutable y uno viejo en una caché no se mezcla con el nuevo."""
    return 'r%dv%d_%s' % (REGLA, VERSION_FORMATO, RELEASE)


# ───────────────────────── Población ─────────────────────────

def leer_harris():
    """Los de spike.leer_harris con r_h (′), para la densidad de --validar."""
    rh = {}
    for l in open(spike.DATOS, encoding='utf-8'):
        l = l.strip().rstrip(',')
        if l.startswith('["'):
            f = json.loads(l)
            rh[f[0]] = f[5]
    out = spike.leer_harris()
    for g in out:
        g['rh'] = rh[g['id']]
    return out


def poblacion(zip_path):
    """Los 143 con el fichero de VB21 que les toca (el más cercano, < 10′)."""
    vb = spike.centros_vb21(zip_path)
    out = []
    for g in leer_harris():
        cerca = [(spike.sep(g['ra'], g['dec'], ra, dec), n) for n, (ra, dec) in vb.items()]
        d, n = min(cerca)
        if d < spike.TOL_CRUCE:
            g['vb21'] = n
            out.append(g)
    assert len(out) == spike.N_POBLACION, len(out)
    return out


def es_campo(p, qflag, g):
    """La regla de la nota (y de gen_m13_pertenencia.py), vectorizada."""
    return (p < 0.5) & (((qflag & 2) != 0) | (g < 13))


def leer_vb21(zip_path, nombre):
    """source_id (de DR3) de campo y radio del catálogo (°) de un fichero de VB21."""
    sid, x, y, g, q, p = [], [], [], [], [], []
    with zipfile.ZipFile(zip_path) as z:
        for l in z.open('catalogues/%s.txt' % nombre):
            if l.startswith(b'#'):
                continue
            c = l.split()
            sid.append(int(c[0])); x.append(float(c[3])); y.append(float(c[4]))
            g.append(float(c[12])); q.append(int(c[15])); p.append(float(c[16]))
    campo = es_campo(np.array(p), np.array(q), np.array(g))
    radio = float(np.sqrt(np.max(np.square(x) + np.square(y)))) if sid else 0.0
    return set(np.array(sid, dtype=np.int64)[campo].tolist()), radio


# ───────────────────────── TAP ─────────────────────────

def cono(g):
    return "1=CONTAINS(POINT('ICRS',ra,dec),CIRCLE('ICRS',%r,%r,%r))" % (g['ra'], g['dec'], R_MAX)


def adql_trozo(g, nivel, ipix):
    """Las filas de una celda HEALPix de `nivel` (por source_id, indexado: la
    consulta recorre solo su celda, no el cono entero) dentro del cono."""
    lo, hi = av.rango_source_id(nivel, ipix)
    return ('SELECT source_id, ra, dec, phot_g_mean_mag AS g, phot_bp_mean_mag-phot_rp_mean_mag AS bprp,'
            ' astrometric_params AS sol FROM %s WHERE source_id BETWEEN %d AND %d AND phot_g_mean_mag<=%r AND %s'
            % (TABLA, lo, hi, G_MAX, cono(g)))


def dir_trabajo(trabajo, g):
    """Con la release en la ruta: las celdas de DR3 iban en trabajo/<id>/."""
    return os.path.join(trabajo, RELEASE, g['id'].replace(' ', '_'))


def guardar_npy(ruta, a):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    tmp = ruta + '.tmp%d.npy' % os.getpid()
    np.save(tmp, a)
    os.replace(tmp, ruta)


DTYPE_LOTE = np.dtype([('sid', '<i8'), ('ra', '<f8'), ('dec', '<f8'), ('g', '<f8'), ('bprp', '<f8'), ('sol', '<i2')])


def bajar_trozo(trabajo, g, nivel, ipix, tap):
    """Filas de una celda, o None si hay que partirla: tocó MAXREC (un recorte
    se ve: filas == MAXREC) o el job falló (plazo). Reanudable: cada celda
    terminada queda en su .npy."""
    # Con la versión en el nombre: un .npy del formato 1 no trae `sol`.
    ruta = os.path.join(dir_trabajo(trabajo, g), 'v%d_t%02d_%d.npy' % (VERSION_FORMATO, nivel, ipix))
    partida = ruta[:-4] + '.partida'      # reanudar baja directo a las hijas
    if os.path.exists(ruta):
        return np.load(ruta)
    if os.path.exists(partida):
        return None
    try:
        filas = tap(adql_trozo(g, nivel, ipix), MAX_FILAS_TROZO)[1:]
    except av.JobFallido:
        filas = None
    if filas is None or len(filas) >= MAX_FILAS_TROZO:
        av.escribir_atomico(partida, b'')
        return None
    a = np.empty(len(filas), dtype=DTYPE_LOTE)
    for k, (sid, ra, dec, gm, bprp, sol) in enumerate(filas):
        # Sin marca = 0: nunca cuenta como 5/6p sin serlo.
        a[k] = (int(sid), float(ra), float(dec), float(gm), av._num(bprp), int(sol or 0))
    guardar_npy(ruta, a)
    return a


def bajar_cono(trabajo, g, n, tap, niveles):
    """Todas las filas del cono (`n` según el oráculo), celda a celda; una
    celda que no cabe se parte en sus hijas que tocan el cono. Las celdas son
    rangos disjuntos de source_id: la unión es exacta, sin duplicados."""
    nivel = next(nv for nv, tope in niveles if n < tope)
    pendientes = [(nivel, ip) for ip in av.celdas_del_cono(g['ra'], g['dec'], R_MAX + MARGEN_CELDAS, nivel)]
    partes = []
    while pendientes:
        nivel, ip = pendientes.pop()
        a = bajar_trozo(trabajo, g, nivel, ip, tap)
        if a is not None:
            partes.append(a)
        elif nivel >= 9:
            # Una celda de nivel 9 cabe siempre: falla el servidor. Sin borrar las
            # marcas, relanzar repetiría este error sin volver a pedir nada.
            for r in glob.glob(os.path.join(dir_trabajo(trabajo, g), 'v%d_t*.partida' % VERSION_FORMATO)):
                os.remove(r)
            raise RuntimeError('%s: la celda %d de nivel %d no baja; ¿servidor caído?' % (g['id'], ip, nivel))
        else:
            del_cono = av.celdas_del_cono(g['ra'], g['dec'], R_MAX + MARGEN_CELDAS, nivel + 1)
            pendientes += [(nivel + 1, int(h)) for h in av.celdas_hijas(nivel, ip, nivel + 1) if h in del_cono]
    return np.concatenate(partes) if partes else np.empty(0, dtype=DTYPE_LOTE)


def traducir_campo(trabajo, g, sids, cruce):
    """source_id de DR3 → (los de DR4 de su pareja probable, cuántos no tienen).
    Reanudable por lotes, como las celdas: ESA aborta alguno."""
    s, pares = sorted(sids), []
    for k in range(0, len(s), LOTE_CRUCE):
        ruta = os.path.join(dir_trabajo(trabajo, g), 'campo_%d_%d.npy' % (LOTE_CRUCE, k))
        if os.path.exists(ruta):
            lote = np.load(ruta)
        else:
            filas = cruce('SELECT dr3_source_id, source_id, probable_match FROM gaiadr4.dr3_neighbourhood'
                          ' WHERE dr3_source_id IN (%s)' % ','.join(map(str, s[k:k + LOTE_CRUCE])), MAX_FILAS_TROZO)[1:]
            lote = np.array([(int(a), int(b)) for a, b, probable in filas if probable == 'true'], dtype=np.int64).reshape(-1, 2)
            # ESA no dice cuántas filas da (AIP sí, #773) y el COUNT no ve la marca de campo.
            faltan = len(set(s[k:k + LOTE_CRUCE]) - set(lote[:, 0].tolist()))
            if faltan > MAX_SIN_PAREJA:
                raise RuntimeError('%s: el cruce del campo deja %d sin pareja en un lote: ¿CSV cortado?' % (g['id'], faltan))
            if len(lote):                       # uno vacío no se guarda: se vuelve a pedir
                guardar_npy(ruta, lote)
        pares += lote.tolist()
    # El COUNT no ve la marca: un cruce vacío publicaría un banco sin campo.
    if sids and not pares:
        raise RuntimeError('%s: %d estrellas de campo y el cruce no da ninguna' % (g['id'], len(sids)))
    return {b for _, b in pares}, len(sids - {a for a, _ in pares})


# ───────────────────────── Formato ─────────────────────────

def codificar(lote, campo_sids):
    """Filas de 13 B ordenadas por G, con la marca de campo en el bit alto de G
    y la de astrometría 5/6p en el último byte."""
    orden = np.lexsort((lote['dec'], lote['ra'], lote['g']))
    lote = lote[orden]
    filas = np.empty(len(lote), dtype=DTYPE_FILA)
    filas['astro'] = lote['sol'] > 3
    filas['ra'] = np.mod(lote['ra'], 360.0)
    filas['ra'][filas['ra'] >= np.float32(360.0)] = 0.0
    filas['dec'] = lote['dec']
    gm = np.floor(lote['g'] * 1000.0).astype(np.int64)
    if gm.size and (gm.min() < 0 or gm.max() > G_MAX * 1000):
        raise ValueError('G fuera de [0, 20]')
    campo = np.isin(lote['sid'], np.fromiter(campo_sids, dtype=np.int64, count=len(campo_sids)))
    filas['g'] = gm | np.where(campo, BIT_CAMPO, 0)
    nulo = ~np.isfinite(lote['bprp'])
    c = np.clip(np.round(np.where(nulo, 0.0, lote['bprp']) * 1000.0), -32767, 32767).astype(np.int16)
    c[nulo] = av.CENTINELA_BPRP
    filas['bprp'] = c
    return filas


def bytes_banco(g, filas, radio_vb21):
    gm = filas['g'] & 0x7FFF
    hist = np.bincount(gm // PASO_MIL, minlength=NTRAMOS)[:NTRAMOS]
    campo = int(np.count_nonzero(filas['g'] & BIT_CAMPO))
    cab = CABECERA.pack(FIRMA, VERSION_FORMATO, REGLA, g['ra'], g['dec'], R_MAX, radio_vb21,
                        len(filas), campo, NTRAMOS, PASO_MIL)
    return cab + hist.astype('<u4').tobytes() + filas.tobytes()


def leer_banco(datos):
    """bytes → dict; ValueError si no es un banco íntegro."""
    if len(datos) < TAM_CABECERA:
        raise ValueError('banco truncado')
    firma, ver, regla, ra, dec, rmax, rvb, n, campo, nt, paso = CABECERA.unpack_from(datos)
    if firma != FIRMA or ver != VERSION_FORMATO or nt != NTRAMOS or paso != PASO_MIL:
        raise ValueError('cabecera desconocida')
    if len(datos) != TAM_CABECERA + DTYPE_FILA.itemsize * n:
        raise ValueError('tamaño incoherente con el nº de filas')
    hist = np.frombuffer(datos, dtype='<u4', count=NTRAMOS, offset=CABECERA.size).astype(np.int64)
    filas = np.frombuffer(datos, dtype=DTYPE_FILA, count=n, offset=TAM_CABECERA)
    return {'regla': regla, 'ra': ra, 'dec': dec, 'rmax': rmax, 'radio_vb21': rvb, 'n': n,
            'campo': campo, 'hist': hist, 'filas': filas}


# ───────────────────────── Generación ─────────────────────────

def generar_uno(g, zip_path, salida, trabajo, cuentas, tap, niveles, cruce=av.tap_async):
    lote = bajar_cono(trabajo, g, cuentas[g['id']], tap, niveles)
    # Completitud: el COUNT exacto del mismo servidor (#843). Un fallo aquí no escribe nada.
    if len(lote) != cuentas[g['id']]:
        # ESA no da `nrows`: una celda cortada solo se nota aquí. Se borran para que relanzar las pida.
        for f in glob.glob(os.path.join(dir_trabajo(trabajo, g), 'v%d_t*' % VERSION_FORMATO)):
            os.remove(f)
        raise RuntimeError('%s: %d filas, COUNT de Gaia %d' % (g['id'], len(lote), cuentas[g['id']]))
    campo, radio = leer_vb21(zip_path, g['vb21'])
    campo, sin_pareja = traducir_campo(trabajo, g, campo, cruce)
    datos = bytes_banco(g, codificar(lote, campo), radio)
    av.escribir_atomico(ruta_banco(salida, g['id']), datos)
    b = leer_banco(datos)
    return {'id': g['id'], 'ra': g['ra'], 'dec': g['dec'], 'archivo': nombre_fichero(g['id']),
            'filas': b['n'], 'campo': b['campo'], 'sin_pareja': sin_pareja, 'radio_vb21': round(radio, 4), 'bytes': len(datos)}


def manifiesto(entradas):
    return {
        'version': VERSION_FORMATO,
        'formato': 'BGLO',
        'regla': REGLA,
        'regla_texto': 'VB21 2021: campo si memberprob < 0,5 y (qflag & 2 o G < 13)',
        'catalogo': CATALOGO,
        'release': RELEASE,
        'tabla': TABLA,
        'rmax': R_MAX,
        'gmax': G_MAX,
        'ruta': carpeta() + '/{archivo}',
        'filas': sum(e['filas'] for e in entradas),
        'globulares': sorted(entradas, key=lambda e: e['id']),
        'fecha': datetime.date.today().isoformat(),
    }


def leer_manifiesto(salida):
    """El de carpeta(): con otro (el DR3 ya publicado, p. ej.) --validar y
    --servidor aprobarían lo que no se va a subir."""
    with open(os.path.join(salida, 'manifiesto.json'), encoding='utf-8') as f:
        man = json.load(f)
    if man.get('ruta') != carpeta() + '/{archivo}':
        raise ValueError('manifiesto.json apunta a %s, no a %s/' % (man.get('ruta'), carpeta()))
    return man


# ───────────────────────── --validar (criterio 6) ─────────────────────────

def oraculo(proveedor=None):
    """id → servidor del que se baja, e id → COUNT(*) en él (o en `proveedor`, para todos)."""
    filas = [l.rstrip('\n').split('\t') for l in open(ORACULO, encoding='utf-8') if not l.startswith('#')]
    filas = [dict(zip(filas[0], f)) for f in filas[1:]]
    return {f['id']: f['proveedor'] for f in filas}, {f['id']: int(f[proveedor or f['proveedor']]) for f in filas}


def densidad_plana(b, rh_arcmin):
    """Criterio 6, densidad de campo plana: en 0-2 r_h como mucho el doble que
    en 4-8 r_h, contando solo dentro del radio de VB21 (fuera no hay marca).
    El listón lleva margen de Poisson (3σ sobre el doble): el caso malo de la
    nota (p < 0,5 sin exigir astrometría limpia) da ~47× en M13 y no lo pasa.
    Devuelve (pasa, texto)."""
    f = b['filas']
    campo = (f['g'] & BIT_CAMPO) != 0
    c0 = math.cos(math.radians(b['dec']))
    dx = ((f['ra'].astype(np.float64) - b['ra'] + 540) % 360 - 180) * c0
    dy = f['dec'].astype(np.float64) - b['dec']
    r = np.hypot(dx, dy) * 60                       # ′ (plano tangente: r ≤ 8 r_h, pequeño)
    rv = b['radio_vb21'] * 60

    def anillo(a, z):
        z = min(z, rv)
        if z <= a:
            return None, 0.0
        return int(np.count_nonzero(campo & (r >= a) & (r < z))), math.pi * (z * z - a * a)

    if rh_arcmin is None:          # Harris no trae r_h (Liller 1, UKS 1, NGC 6540)
        return True, 'no medible (sin r_h en Harris)'
    n_in, a_in = anillo(0, 2 * rh_arcmin)
    if n_in is None:
        return True, 'no medible (radio VB21 %.1f′ < 2 r_h)' % rv
    # Referencia de campo: 4-8 r_h; si VB21 lo recorta a menos de la mitad de su
    # área, 2-4 r_h (Terzan 3: VB21 en 4,0008 r_h, 0,02′² → 0 estrellas). El caso
    # malo con 2-4 r_h sigue fuera: en M13, 48,5 contra 5,8/′² = 8,4× (nota de VB21).
    for a0, z0 in ((4, 8), (2, 4)):
        n_out, a_out = anillo(a0 * rh_arcmin, z0 * rh_arcmin)
        if n_out is not None and a_out >= 0.5 * math.pi * (z0 * z0 - a0 * a0) * rh_arcmin ** 2:
            break
    else:
        return True, 'no medible (radio VB21 %.1f′ < 3 r_h)' % rv
    lam = 2 * (n_out / a_out) * a_in               # el doble de lo esperado dentro
    techo = lam + 3 * math.sqrt(max(lam, 1.0))
    texto = '0-2 r_h %d (%.3f/′²), %d-%d r_h %d (%.3f/′²), techo %.1f' % (n_in, n_in / a_in, a0, z0, n_out, n_out / a_out, techo)
    return n_in <= techo, texto


def validar_uno(g, salida, cuentas, sin_medir=None):
    """Lista de fallos (vacía si pasa)."""
    ruta = ruta_banco(salida, g['id'])
    try:
        b = leer_banco(open(ruta, 'rb').read())
    except (OSError, ValueError) as e:
        return ['%s: %s' % (g['id'], e)]
    fallos = []
    if g['id'] not in cuentas:
        fallos.append('%s: sin COUNT en el oráculo' % g['id'])
    elif b['n'] != cuentas[g['id']]:
        fallos.append('%s: %d filas, COUNT de Gaia %d' % (g['id'], b['n'], cuentas[g['id']]))
    if int(b['hist'].sum()) != b['n']:
        fallos.append('%s: el histograma suma %d y hay %d filas' % (g['id'], b['hist'].sum(), b['n']))
    if abs(b['rmax'] - R_MAX) > 1e-6 or b['regla'] != REGLA:
        fallos.append('%s: rmax %.3f / regla %d' % (g['id'], b['rmax'], b['regla']))
    if not b['radio_vb21'] > 0:
        fallos.append('%s: sin radio de VB21 en la cabecera' % g['id'])
    gm = b['filas']['g'] & 0x7FFF
    if len(gm) and np.any(np.diff(gm.astype(np.int64)) < 0):
        fallos.append('%s: filas sin ordenar por G' % g['id'])
    pasa, texto = densidad_plana(b, g['rh'])
    if sin_medir is not None and texto.startswith('no medible'):
        sin_medir.append(g['id'])
    print('  %-10s %8d filas, %6d campo, VB21 %.2f°: %s' % (g['id'], b['n'], b['campo'], b['radio_vb21'], texto))
    if not pasa:
        fallos.append('%s: densidad de campo no plana (%s)' % (g['id'], texto))
    return fallos


# ───────────────────────── --servidor (#843) ─────────────────────────

def pedir_publicado(url):
    """(4 primeros bytes, tamaño entero) de un fichero publicado."""
    req = urllib.request.Request(url, headers={'Range': 'bytes=0-3', 'User-Agent': 'bitacoraestelar-gen-banco/1'})
    with av._abrir(urllib.request.urlopen, req, timeout=60, context=av._SSL) as r:
        return r.read(4), int((r.headers.get('Content-Range') or '/0').rsplit('/', 1)[1])


def fallos_servidor(man, base, pedir=pedir_publicado):
    """Los .bin del manifiesto que no están enteros en el servidor. El código
    HTTP no basta: uno que falta puede contestar 200 con HTML."""
    fallos = []
    for e in man['globulares']:
        try:
            firma, tam = pedir(base + man['ruta'].replace('{archivo}', e['archivo']))
        except OSError as ex:
            fallos.append('%s: %s' % (e['id'], ex))
            continue
        if firma != FIRMA or tam != e['bytes']:
            fallos.append('%s: firma %r, %d B de %d' % (e['id'], firma, tam, e['bytes']))
    return fallos


# ───────────────────────── Principal ─────────────────────────

def main():
    ap = argparse.ArgumentParser(description='#583 · banco del globular')
    ap.add_argument('--zip', help='clusters.zip de Zenodo 4891252 (VB21)')
    ap.add_argument('--solo', help='ids separados por comas')
    ap.add_argument('--validar', action='store_true')
    ap.add_argument('--servidor', metavar='URL', nargs='?', const=PUBLICADO, help='comprueba los .bin ya subidos')
    ap.add_argument('--salida', default=SALIDA)
    ap.add_argument('--trabajo', default=TRABAJO)
    a = ap.parse_args()

    if a.servidor:
        man = leer_manifiesto(a.salida)
        fallos = fallos_servidor(man, a.servidor)
        print('✗ %d fallo(s), NO subas el manifiesto:\n  ' % len(fallos) + '\n  '.join(fallos) if fallos
              else '✓ los %d .bin de %s están enteros: ya puedes subir el manifiesto' % (len(man['globulares']), man['ruta']))
        sys.exit(1 if fallos else 0)

    if a.validar:
        _, cuentas = oraculo()
        harris = {g['id']: g for g in leer_harris()}
        ids = a.solo.split(',') if a.solo else sorted(cuentas)
        fallos, sin_medir = [], []
        for i in ids:
            fallos += validar_uno(harris[i], a.salida, cuentas, sin_medir)
        if not a.solo:
            try:
                leer_manifiesto(a.salida)
            except (OSError, ValueError) as e:
                fallos.append(str(e))
        if sin_medir:
            # No es un fallo (criterio 6 decidido en #583), pero se dice en voz alta.
            print('\n⚠ %d sin densidad medible (VB21 < 3 r_h o sin r_h): %s' % (len(sin_medir), ', '.join(sin_medir)))
        print('\n' + ('✗ %d fallo(s):\n  ' % len(fallos) + '\n  '.join(fallos) if fallos else '✓ banco válido'))
        sys.exit(1 if fallos else 0)

    if not a.zip:
        ap.error('--zip es obligatorio para generar')
    pobl = poblacion(a.zip)
    if a.solo:
        quiero = set(a.solo.split(','))
        pobl = [g for g in pobl if g['id'] in quiero]
        assert len(pobl) == len(quiero), 'ids desconocidos'
    entradas = []
    proveedor, cuentas = oraculo()
    hechos = []                    # en_paralelo devuelve todo al final: se informa al terminar cada uno

    def uno(g):
        prov = proveedor[g['id']]
        try:
            # Las celdas de un proveedor no se mezclan con las de otro: el borde del cono no es idéntico.
            r = generar_uno(g, a.zip, a.salida, os.path.join(a.trabajo, prov), cuentas, PROVEEDORES[prov], NIVELES[prov])
            hechos.append(g)
            print('  ✓ %3d/%d %-10s %8d filas %6d campo, %d sin pareja en DR4'
                  % (len(hechos), len(pobl), g['id'], r['filas'], r['campo'], r['sin_pareja']), flush=True)
            return r
        except Exception as e:     # noqa: BLE001 — se informa y se sigue con los demás
            print('  ✗ %-10s %s' % (g['id'], e), flush=True)
            raise
    for g, r in av.en_paralelo(uno, pobl):
        if not isinstance(r, Exception):
            entradas.append(r)
    if len(entradas) != len(pobl):
        sys.exit('faltan %d globulares: relanzar (es reanudable)' % (len(pobl) - len(entradas)))
    # El manifiesto solo con los 143: uno parcial publicaría un banco a medias.
    if not a.solo:
        av.escribir_atomico(os.path.join(a.salida, 'manifiesto.json'),
                            (json.dumps(manifiesto(entradas), ensure_ascii=False, indent=1) + '\n').encode())


if __name__ == '__main__':
    main()
