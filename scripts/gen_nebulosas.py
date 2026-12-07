# -*- coding: utf-8 -*-
"""Genera el catálogo de nebulosas del simulador a partir del OpenNGC.

Fuente: Mattia Verga, «OpenNGC» (NGC.csv + IC.csv), revisión de NGC/IC con
tamaños, magnitudes y tipos. El fichero de partida (mapa/datos/ongc_nebulosas.csv)
es la unión de ambos ya filtrada a los tipos nebulares.

Por qué no un mapa all-sky de Hα: la alternativa era muestrear el mapa de
Finkbeiner a 6'/px. A esa resolución un campo de 30' recibe 5×5 píxeles —un
degradado, no estructura— y el ojo es casi ciego a 656 nm (la visión escotópica
pica en 507 nm), así que un mapa Hα crudo pone brillo donde el ojo ve poco. Eso
sigue en pie; lo que ya NO se sostiene es la parte que decía «y por eso el
perfil sintético basta». La estructura de una nebulosa la pinta la imagen
profunda cuando la hay: las de emisión, las de reflexión, las planetarias y los
restos de supernova entran en el banco de texturas DSO igual que las galaxias
(NGC 6888, NGC 2068, NGC 7008, NGC 1952…), y
el perfil de esta fila queda de presupuesto de luz al que se ancla ese parche y
de dibujo de respaldo cuando no hay imagen (ADR 0020 y ADR 0024).

Las nebulosas comparten la tubería de las galaxias: se emiten con el MISMO
esquema de fila, y el render las pinta con `capaGalaxias`. El perfil es
exponencial (n = 1, el mismo del disco de una espiral): núcleo marcado y alas que
se desvanecen. Una gaussiana (n = 0,5) se probó antes y salía plana como una
tortita —el pico queda a solo 0,75 mag de μ_e—, sin el núcleo que se ve por el
ocular. Sin bulbo (B/T = 0) y sin banda de polvo.

Decisiones que cuestan precisión a cambio de honestidad:
  · Sin PA en el catálogo -> se pinta REDONDA, con el radio medio geométrico.
    Solo 81 de 431 filas traen ángulo de posición. Inventar una orientación es
    un error visible (M16 saldría como un trazo norte-sur); un óvalo sin
    orientación conocida pintado redondo conserva el tamaño y la luz total.
  · La magnitud de los tipos Cl+N mezcla cúmulo y nebulosa, y esas estrellas ya
    las pinta Gaia. Se acepta el doble conteo: excluir Cl+N dejaría fuera M42.

Fotometría de líneas de las planetarias (ADR 0025): las filas `PN` llevan cuatro
columnas más al final —log F(Hβ) e intensidades de [OIII] 5007, Hα 6563 y
HeII 4686 relativas a Hβ = 100— tomadas de Acker et al. 1992 (VizieR V/84), más
una quinta que marca los 14 objetos cuyo I5007 es en realidad el 4959 porque el
5007 estaba saturado (ver el bloque de COLS_LINEAS).
Dónde van, que era la decisión abierta del ticket #220: AL FINAL DE LA MISMA
FILA, con `null` en las clases que no las tienen. Las otras dos opciones eran un
objeto aparte indexado por nombre y un fichero hermano; las dos obligan a quien
consuma el dato a cargar y cruzar una segunda estructura para una fila que ya
tiene delante, y el CSV necesita columnas uniformes de todas formas. La igualdad
de esquema con las galaxias sigue valiendo para los TRECE primeros campos, que
son los que lee `capaGalaxias`: lo que va detrás lo ignora el render.

La `mag_v` de la fila NO sirve para esto: viene recortada al suelo
MU_MIN_COMPACTA, que le quita 1,6 mag a NGC 6826. Las columnas nuevas son
fotometría publicada sin recortar y sin corregir de enrojecimiento —cuentan lo
que llega al ojo, no lo intrínseco.

Salidas:
  mapa/datos/nebulosas.csv
  simulador_ocular/resources/js/nebulosas-datos.js   (window.BITACORA_NEBULOSAS)
  mapa/datos/pn_lineas_v84.csv   (caché del cruce con V/84; es la FUENTE del test)

Uso:  python3 scripts/gen_nebulosas.py
      python3 scripts/gen_nebulosas.py --refrescar-v84   (rebaja V/84 de VizieR)
"""
import csv
import math
import os
import re
import urllib.parse
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(RAIZ, 'mapa', 'datos', 'ongc_nebulosas.csv')
SRC_ABELL = os.path.join(RAIZ, 'mapa', 'datos', 'abell_pn.csv')
SRC_V84 = os.path.join(RAIZ, 'mapa', 'datos', 'pn_lineas_v84.csv')
OUT_CSV = os.path.join(RAIZ, 'mapa', 'datos', 'nebulosas.csv')
OUT_JS = os.path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'nebulosas-datos.js')

FUENTE = ('Verga, OpenNGC (NGC + IC) · '
          'https://github.com/mattiaverga/OpenNGC · '
          '+ suplemento Abell/Minkowski/Jones (gen_abell_pn.py: SIMBAD + Acker V/84)')

TIPOS = ('Neb', 'HII', 'Cl+N', 'RfN', 'EmN', 'PN', 'SNR')

MAG_MAX = 14.0      # más débil no se ve por un ocular (14: alcance de un dobson grande)
SERSIC_N = 1.0      # exponencial: núcleo marcado y alas que se desvanecen

# Del semieje de catálogo al radio efectivo. Es el mando de calibración de esta
# capa: subirlo agranda y apaga, bajarlo encoge y aviva. Hay dos, porque el
# tamaño de catálogo no significa lo mismo en los dos casos:
#   · Difusas (HII, reflexión, Cl+N) — el eje mayor llega a una isofota tenue.
#     Para un exponencial la isofota al 10 % del pico cae en 2,4·r_e y la del 1 %
#     en 3,7·r_e; 0,30 deja el tamaño aparente entre ambas.
#   · Compactas (planetarias, restos de supernova) — el tamaño de catálogo ES el
#     objeto, con borde definido. La mitad de la luz de un disco casi uniforme
#     cae en 0,7·R. Con 0,30 M57 salía a μ_e = 16,8 contra los ~18,6 reales.
RE_SOBRE_SEMIEJE = 0.30
RE_SOBRE_SEMIEJE_COMPACTA = 0.60
COMPACTAS = ('PN', 'SNR')

# Suelo de brillo superficial en r_e, en mag/arcsec². Muchas filas traen la
# magnitud de la ESTRELLA que ilumina la nebulosa, no la de la nebulosa: NGC 1980
# aparece con V = 2,5, que es ι Orionis. Sin tope sale a μ_e = 14,5 —más brillante
# que el núcleo de M42— y encima duplica luz, porque esa estrella ya la pinta
# Gaia. El tope se pone por encima de M42, que con μ_e = 20,8 y pico en 19,0 es
# la región HII más brillante del cielo: nada recortado debe superarla mucho. Las
# compactas llevan otro suelo, porque su brillo superficial alto sí es real.
# El recorte baja la luz total y deja el tamaño intacto: lo que sobra es estelar.
MU_MIN = 20.0
MU_MIN_COMPACTA = 17.5

# μ ASUMIDA de las nebulosas de reflexión sin magnitud de catálogo (ADR 0024).
# En la clase RfN la magnitud del OpenNGC tampoco es fotometría de la nebulosa:
# muchas filas traen la de la estrella que la ilumina, y de las 13 que sí la
# traen, 12 caen bajo MU_MIN y acaban en ese mismo valor por el recorte de
# arriba. Otras 25 no traen ninguna y se perdían enteras, NGC 2023 incluida.
#
#   En ausencia de fotometría nebular utilizable, la implementación actual
#   representa las RfN con μ asumida = 20,0, coincidente con el suelo actual de
#   la tubería. Este valor no se interpreta como una medición física.
#
# De ahí se deriva la magnitud invirtiendo mu_efectivo() con el tamaño de
# catálogo. Las otras clases también tienen filas sin magnitud (56 'Neb',
# 26 'Cl+N', 4 'EmN', 5 'SNR') y cada una exige su validación.
#
# HII (ADR 0045, #701): misma μ asumida. Aquí la magnitud del catálogo SÍ es
# fotometría de la nebulosa (μ_e mediana 20,62 en las 40 con magnitud, solo 11
# bajo el suelo), así que 20,0 no es «el valor de la clase»: cae en su rango
# intercuartílico y pinta 0,62 mag/″² más brillante que la mediana. Dos filtros
# más que en las RfN, ambos del prerregistro:
#   · los NUDOS de otra galaxia (centro a < DIST_NUDO_RE r_e de una fila de
#     galaxias.csv) no reciben μ asumida: su brillo es extragaláctico y su luz ya
#     es de la anfitriona (NGC 604 en M33);
#   · HII_FUERA: las que no pasaron L1/L3 del ADR 0045, con su cifra.
MU_ASUMIDA = MU_MIN
CLASES_MU_ASUMIDA = ('RfN', 'HII')
SRC_GALAXIAS = os.path.join(RAIZ, 'mapa', 'datos', 'galaxias.csv')
DIST_NUDO_RE = 3.0
# Medido el 2026-12-06 con scripts/harness_hii_mu_asumida.js sobre 6e5e18e.
# Pasa L3 si Z ≥ máx(10, 2·máx(Zvac, |Znulo|)); estas cuatro no.
HII_FUERA = {
    'IC0448': 'L3: Z 12,6 frente a listón 24,4 (Znulo 12,2: el fondo no se distingue)',
    'IC1274': 'L3: Z 60,5 frente a listón 313,5 (Znulo 156,8: el fondo no se distingue)',
    'IC1283': 'L3: Z 4,3 frente a listón 10,0 (PS1 no la ve, como NGC 6888)',
    'NGC7822': 'L3: Z −9,8 frente a listón 12,9 (PS1 no la ve)',
}
# ADR 0047 (decisión del dueño, post hoc): las 9 HII que pasan L3 del ADR 0045
# llevan perfil GAUSSIANO (n = 0,5). PS1 restaba el borde (Waters+2020 §3.7) y
# la exponencial no cuadraba lo observado. Cifras de
# scripts/spike_701_radio_hii.py:
#   · NGC 1491: continuo de radio (Paladini+2003, 17,3 Jy, θ 4,1′) → Hβ+[O III],
#     A_V 4,00 de BD+50 886 → μ_e 22,58, r_e = θ/2 = 123″;
#   · las otras 8 (sin A_V o sin radio): misma μ_e, r_e = 0,558·semieje (la
#     fracción de NGC 1491).
# Las 6 HII sin parche siguen con MU_ASUMIDA y n = 1.
# shortcut: un solo ancla (NGC 1491) para 8 filas; cuando haya A_V de sus estrellas
# (SIMBAD caído el 2026-12-07), IC 2162 por radio (Paladini 1,4 Jy, θ 2,7′).
HII_GAUSS = ('NGC1491', 'IC0417', 'IC1795', 'IC1871', 'IC2144', 'IC2162', 'IC4591', 'IC4954', 'NGC2359')
HII_GAUSS_N = 0.5
HII_GAUSS_MU = 22.58
HII_GAUSS_RE_SOBRE_SEMIEJE = 0.558
HII_RADIO_RE = {'NGC1491': 123.0}

# B−V típico para pasar la magnitud azul a visual cuando falta V. La emisión
# nebular reparte luz entre Hβ/[OIII] (verde-azul) y Hα, así que sale casi neutra.
BV_NEBULAR = 0.30

# Fotometría de líneas de V/84 (Acker+ 1992). Las tres tablas son las mismas que
# ya consulta gen_abell_pn.py para el suplemento Abell: no hay fuente nueva.
#   · log_fhb  = V/84/hbeta, columna log(Fbeta), erg cm⁻² s⁻¹
#   · i5007, i6563, i4686 = V/84/intens con LineRef = 'b' (Hβ de referencia),
#     relativas a Hβ = 100 y SIN corregir de enrojecimiento.
# [OIII] 4959 no es columna: sale de i5007 / 2,98 y lo calcula quien use el dato.
#
# Y una quinta columna que el ticket no pedía, i5007_es_4959, porque sin ella la
# cuarta miente en 14 objetos del catálogo: V/84 marca con n_I5007 = '*' las
# observaciones en las que «the measurement refers to 495.9nm because 500.7nm
# line is saturated», y ninguno de esos 14 —NGC 6826, NGC 7662, NGC 3242 y
# NGC 6572 entre ellos, o sea cuatro de las ocho anclas del ADR 0025— tiene otra
# observación con LineRef = b que traiga el 5007 de verdad. Aquí se publica el
# valor MEDIDO y se marca lo que es; multiplicarlo por 2,98 para reconstruir el
# 5007 mueve la colorimetría de esas anclas, y esa es una decisión de la ley del
# tinte (#84), no de la fila. La marca vale 1 o null, como las demás.
# El cruce se cachea en SRC_V84 porque la descarga de V/84/intens tarda y este
# generador se ejecuta a menudo; --refrescar-v84 lo vuelve a bajar.
VIZIER_ASU = 'https://vizier.cds.unistra.fr/viz-bin/asu-tsv'
COLS_LINEAS = ('log_fhb', 'i5007', 'i6563', 'i4686', 'i5007_es_4959')
CLASES_LINEAS = ('PN',)


def numero(s):
    s = (s or '').strip()
    if not s:
        return None
    try:
        return float(s)
    except ValueError:
        return None


def sexagesimal(s, horas):
    """'00:57:28.61' -> grados. horas=True multiplica por 15."""
    partes = (s or '').strip().replace('+', '').split(':')
    if len(partes) != 3:
        return None
    try:
        d, m, sg = float(partes[0]), float(partes[1]), float(partes[2])
    except ValueError:
        return None
    signo = -1.0 if (s or '').strip().startswith('-') else 1.0
    valor = abs(d) + m / 60.0 + sg / 3600.0
    return signo * valor * (15.0 if horas else 1.0)


def limpia_nombre(s):
    return (s or '').strip().replace('"', "'").replace('\\', '')


def factor_luz(n):
    """L_total = I_e · r_e² · factor_luz(n) · (b/a). Espejo exacto del render."""
    b = 2 * n - 1 / 3.0 + 0.009876 / n
    return 2 * math.pi * n * math.exp(b) * math.gamma(2 * n) / b ** (2 * n)


def mu_efectivo(mag, re_arcsec, q, n):
    """Brillo superficial en r_e, mag/arcsec²."""
    return mag + 2.5 * math.log10(re_arcsec ** 2 * factor_luz(n) * q)


def mag_desde_mu(mu, re_arcsec, q, n):
    """Inversa de mu_efectivo: qué magnitud da ese brillo superficial."""
    return mu - 2.5 * math.log10(re_arcsec ** 2 * factor_luz(n) * q)


def separacion_arcsec(ra1, dec1, ra2, dec2):
    r = math.radians
    c = (math.sin(r(dec1)) * math.sin(r(dec2)) +
         math.cos(r(dec1)) * math.cos(r(dec2)) * math.cos(r(ra1 - ra2)))
    return math.degrees(math.acos(max(-1.0, min(1.0, c)))) * 3600.0


def galaxias_anfitrionas():
    """(ra°, dec°, r_e″) de galaxias.csv, para la regla de nudos (ADR 0045)."""
    with open(SRC_GALAXIAS, encoding='utf-8') as fh:
        return [(float(g['ra_grados']), float(g['dec_grados']), float(g['re_arcsec']))
                for g in csv.DictReader(fh)]


def anfitriona(ra, dec, galaxias):
    """La primera galaxia a menos de DIST_NUDO_RE r_e del punto, o None."""
    for g in galaxias:
        if separacion_arcsec(ra, dec, g[0], g[1]) < DIST_NUDO_RE * g[2]:
            return g
    return None


def nombre_catalogo(nombre_v84):
    """Nombre de V/84 -> nombre de nuestro catálogo. 'NGC  40' -> 'NGC0040',
    'A 12' -> 'Abell 12', 'M 1-79' -> 'M 1-79', 'JnEr 1' -> 'JnEr 1' (espejo
    de gen_abell_pn.py). El ancla de fin de cadena ($) en el regex de Jn ya
    basta para no colar 'JnEr 1' (después de 'Jn' vendría 'Er', ni espacio ni
    dígito): el orden de los dos `if` no importa.
    Devuelve None para los que no son NGC/IC/Abell/Minkowski/Jones."""
    s = (nombre_v84 or '').strip()
    m = re.match(r'^(NGC|IC)\s*(\d+)$', s)
    if m:
        return '%s%04d' % (m.group(1), int(m.group(2)))
    m = re.match(r'^A\s*(\d+)$', s)
    if m:
        return 'Abell %d' % int(m.group(1))
    m = re.match(r'^M\s*([\d-]+)$', s)
    if m:
        return 'M %s' % m.group(1)
    m = re.match(r'^JnEr\s*(\d+)$', s)
    if m:
        return 'JnEr %s' % m.group(1)
    m = re.match(r'^Jn\s*(\d+)$', s)
    return ('Jn %s' % m.group(1)) if m else None


def vizier(tabla):
    """Tabla completa de VizieR en TSV -> lista de dicts por nombre de columna.
    Las filas cortas se rellenan: en V/84/intens faltan las columnas finales
    cuando la observación no midió esas líneas, y un zip a secas las desplaza.

    Sí, gen_abell_pn.py tiene otra casi igual, y a propósito: aquella DESCARTA
    la fila corta en vez de rellenarla, y de sus medianas sale una magnitud que
    ya está publicada en mapa/datos/abell_pn.csv. Unificarlas movería ese
    catálogo, que no es lo que se está tocando aquí."""
    url = VIZIER_ASU + '?' + urllib.parse.urlencode(
        {'-source': tabla, '-out.max': 'unlimited', '-out.form': 'TSV', '-out': '**'})
    with urllib.request.urlopen(url, timeout=300) as fh:
        crudo = fh.read().decode('utf-8', 'replace')
    lineas = [l for l in crudo.split('\n') if l and not l.startswith('#')]
    cols = lineas[0].split('\t')
    filas = []
    for l in lineas[2:]:                       # [1] es la regla de guiones
        v = [x.strip() for x in l.split('\t')]
        if set(''.join(v)) <= set('-'):
            continue
        v += [''] * (len(cols) - len(v))
        filas.append(dict(zip(cols, v)))
    return filas


def descarga_v84():
    """Cruza V/84 con los nombres NGC/IC/Abell/Minkowski/Jones y escribe la caché SRC_V84."""
    png_de = {}
    for f in vizier('V/84/main'):
        n = nombre_catalogo(f.get('Name'))
        if n:
            png_de[n] = f['PNG'].strip()
    hbeta = {f['PNG'].strip(): numero(f.get('log(Fbeta)')) for f in vizier('V/84/hbeta')}
    intens = {}
    for f in vizier('V/84/intens'):
        if f.get('LineRef', '').strip() == 'b':
            intens.setdefault(f['PNG'].strip(), []).append(f)

    filas = []
    for nombre, png in sorted(png_de.items()):
        obs = intens.get(png, [])
        fila = {'nombre': nombre, 'png': png, 'log_fhb': hbeta.get(png)}
        for col in ('i5007', 'i6563', 'i4686'):
            # Primera observación con la línea medida: las hay sin ella en blanco
            # (NGC 40 no tiene I5007) y la ausencia se conserva como ausencia.
            # Es la regla de entradas_tinte_np.py, no la mediana de
            # gen_abell_pn.py: aquí la fila publica el dato tal cual, y allí se
            # promedia porque de ahí sale una magnitud.
            # El filtro es por PRESENCIA, no por verdad: si algún día V/84
            # publicase una intensidad de 0,0, medido a cero no es no medido.
            # (Hoy no hay ninguna en las 944 observaciones con LineRef = b, así
            # que esto no mueve ningún número; es la simétrica de null ≠ 0.)
            usada = next((x for x in obs if numero(x.get('I' + col[1:])) is not None), None)
            fila[col] = numero(usada.get('I' + col[1:])) if usada else None
            if col == 'i5007':
                # La marca acompaña a la observación que se usa, no al objeto:
                # otra fila del mismo PNG puede no estar saturada.
                fila['i5007_es_4959'] = (
                    1 if usada and usada.get('n_I5007', '').strip() == '*' else None)
        filas.append(fila)

    with open(SRC_V84, 'w', encoding='utf-8', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=['nombre', 'png'] + list(COLS_LINEAS))
        w.writeheader()
        for f in filas:
            w.writerow({k: ('' if v is None else v) for k, v in f.items()})
    print('V/84: %d planetarias NGC/IC/Abell/Minkowski/Jones -> %s' % (len(filas), SRC_V84))


def lineas_v84(refrescar=False):
    """{nombre de catálogo: {columna de COLS_LINEAS: valor}} desde la caché."""
    if refrescar or not os.path.exists(SRC_V84):
        descarga_v84()
    with open(SRC_V84, encoding='utf-8') as fh:
        return {f['nombre']: {c: numero(f[c]) for c in COLS_LINEAS}
                for f in csv.DictReader(fh)}


def autocomprobacion():
    """Lo que puede salir mal en silencio: el signo de una declinación sur, y que
    `factor_luz` deje de coincidir con el `factorLuz` del render —si divergen, las
    nebulosas salen todas del brillo equivocado sin deformarse, que a ojo no se
    distingue de una calibración distinta."""
    assert abs(sexagesimal('05:35:16.48', True) - 83.81867) < 1e-4
    assert abs(sexagesimal('-05:23:22.8', False) + 5.38967) < 1e-4
    assert abs(sexagesimal('+61:08:37.2', False) - 61.14367) < 1e-4
    assert abs(factor_luz(1.0) - 11.95264) < 1e-4       # mismos valores que en JS
    assert abs(factor_luz(4.0) - 22.66534) < 1e-4
    # El recorte deja el objeto justo en el suelo, ni por encima ni por debajo.
    mag = 2.5
    mu = mu_efectivo(mag, 83.7, 1.0, SERSIC_N)
    assert mu < MU_MIN, mu
    assert abs(mu_efectivo(mag + (MU_MIN - mu), 83.7, 1.0, SERSIC_N) - MU_MIN) < 1e-9
    # La mu asumida entra por la puerta de atras: mag_desde_mu debe devolver
    # EXACTAMENTE el suelo al pasar por mu_efectivo, o la fila entraria con un
    # brillo que nadie ha decidido (ADR 0024).
    m_as = mag_desde_mu(MU_ASUMIDA, 80.5, 1.0, SERSIC_N)
    assert abs(mu_efectivo(m_as, 80.5, 1.0, SERSIC_N) - MU_ASUMIDA) < 1e-9
    # El nombre de V/84 va con espacios variables y sin ceros: si el normalizador
    # se rompe, el cruce sale vacío y las cuatro columnas quedan todas a null sin
    # que nada falle.
    assert nombre_catalogo('NGC  40') == 'NGC0040'
    assert nombre_catalogo('IC 289') == 'IC0289'
    assert nombre_catalogo('A 12') == 'Abell 12'
    assert nombre_catalogo('M  1-79') == 'M 1-79'
    assert nombre_catalogo('Jn    1') == 'Jn 1'
    assert nombre_catalogo('JnEr    1') == 'JnEr 1'
    assert nombre_catalogo('H 1-62') is None


def main(refrescar_v84=False):
    autocomprobacion()
    lineas = lineas_v84(refrescar_v84)
    filas = []
    sin_datos = 0
    redondas = 0
    recortadas = 0
    asumidas = 0
    nudos = 0
    fuera_hii = 0
    galaxias = galaxias_anfitrionas()

    registros = []
    for src in (SRC, SRC_ABELL):
        with open(src, encoding='utf-8') as fh:
            registros.extend(csv.DictReader(fh, delimiter=';'))
    for c in registros:
        if c['Type'] not in TIPOS:
            continue
        ra = sexagesimal(c['RA'], True)
        dec = sexagesimal(c['Dec'], False)
        maj = numero(c['MajAx'])          # arcmin, eje mayor completo
        mag_v = numero(c['V-Mag'])
        mag_b = numero(c['B-Mag'])
        if mag_v is None and mag_b is not None:
            mag_v = mag_b - BV_NEBULAR
        # Sin magnitud solo se salvan las clases con μ asumida (ADR 0024); la
        # magnitud se deriva más abajo, cuando ya hay r_e y b/a que invertir.
        mu_asumida = mag_v is None and c['Type'] in CLASES_MU_ASUMIDA
        if ra is None or dec is None or not maj or maj <= 0 or (mag_v is None and not mu_asumida):
            sin_datos += 1
            continue
        if mag_v is not None and mag_v > MAG_MAX:
            sin_datos += 1
            continue
        if mu_asumida and c['Type'] == 'HII':
            nombre_hii = limpia_nombre(c['Name'])
            if nombre_hii in HII_FUERA:
                fuera_hii += 1
                continue
            if anfitriona(ra, dec, galaxias):
                nudos += 1
                continue

        minor = numero(c['MinAx'])
        pa = numero(c['PosAng'])
        if pa is not None and minor and minor > 0:
            semieje = maj / 2.0
            q = max(0.05, min(1.0, minor / maj))
        else:
            # Sin orientación conocida: redonda de igual área.
            medio = math.sqrt(maj * minor) if (minor and minor > 0) else maj
            semieje = medio / 2.0
            q, pa = 1.0, 0.0
            redondas += 1

        compacta = c['Type'] in COMPACTAS
        escala = RE_SOBRE_SEMIEJE_COMPACTA if compacta else RE_SOBRE_SEMIEJE
        re_arcsec = escala * semieje * 60.0
        n_fila = SERSIC_N
        if mu_asumida and limpia_nombre(c['Name']) in HII_GAUSS:
            n_fila = HII_GAUSS_N
            re_arcsec = HII_RADIO_RE.get(limpia_nombre(c['Name']), HII_GAUSS_RE_SOBRE_SEMIEJE * semieje * 60.0)
        suelo = MU_MIN_COMPACTA if compacta else MU_MIN
        if mu_asumida:
            # No hay magnitud que recortar: se ENTRA por el brillo superficial.
            mu_fila = HII_GAUSS_MU if n_fila == HII_GAUSS_N else MU_ASUMIDA
            mag_v = mag_desde_mu(mu_fila, re_arcsec, q, n_fila)
            asumidas += 1
        mu = mu_efectivo(mag_v, re_arcsec, q, n_fila)
        if mu < suelo:
            mag_v += suelo - mu
            recortadas += 1

        nombre = limpia_nombre(c['Name'])
        # Fotometría de líneas: solo las clases de CLASES_LINEAS la reciben, y
        # el objeto sin dato se queda con None —que se emite null, no cero.
        med = lineas.get(nombre, {}) if c['Type'] in CLASES_LINEAS else {}

        filas.append({
            'nombre': nombre,
            'alt': limpia_nombre((c['Common names'] or '').split(',')[0]),
            'ra_grados': round(ra, 5),
            'dec_grados': round(dec, 5),
            're_arcsec': round(re_arcsec, 2),
            'razon_ejes': round(q, 3),
            'pa_grados': int(pa),
            'mag_v': round(mag_v, 2),
            'sersic_n': n_fila,
            'frac_bulbo': 0,
            'polvo': 0,
            'clase': c['Type'],
            'log_fhb': med.get('log_fhb'),
            'i5007': med.get('i5007'),
            'i6563': med.get('i6563'),
            'i4686': med.get('i4686'),
            'i5007_es_4959': med.get('i5007_es_4959'),
        })

    filas.sort(key=lambda f: f['ra_grados'])

    with open(OUT_CSV, 'w', encoding='utf-8', newline='') as fh:
        escritor = csv.DictWriter(fh, fieldnames=list(filas[0].keys()))
        escritor.writeheader()
        escritor.writerows(filas)

    with open(OUT_JS, 'w', encoding='utf-8') as fh:
        fh.write('/* Nebulosas — GENERADO, no editar a mano.\n')
        fh.write('   Regenerar con: python3 scripts/gen_nebulosas.py\n')
        fh.write('   Fuente: %s\n' % FUENTE)
        fh.write('   Campos: [nombre, alt, RA°, Dec°, r_e("), b/a, PA°, mag V, n, B/T, polvo,\n')
        fh.write('            0, clase, log F(Hβ), I5007, I6563, I4686, I5007-es-4959]\n')
        fh.write('   Los TRECE primeros son el mismo esquema que las galaxias: las pinta la\n')
        fh.write('   misma capa, y las de fotometría de líneas las ignora. n = 1 es un\n')
        fh.write('   exponencial; sin bulbo y sin banda de polvo. b/a = 1 significa que el\n')
        fh.write('   catálogo no trae ángulo de posición, no que el objeto sea redondo.\n')
        fh.write('   El 0 ocupa la columna del n de S4G de las galaxias (aquí no hay medida)\n')
        fh.write('   y la clase es el Type del OpenNGC (PN, HII, SNR, RfN, EmN, Neb, Cl+N):\n')
        fh.write('   decide qué filas entran en la capa difusa (ps1CatalogoDifuso).\n')
        fh.write('   OJO con las RfN: en esa clase la magnitud del OpenNGC es la de la\n')
        fh.write('   estrella que ilumina, no la de la nebulosa. Las que no traían ninguna\n')
        fh.write('   llevan mag DERIVADA de mu asumida = 20,0, que no es una medición\n')
        fh.write('   física (ADR 0024); y de las que sí la traían, 12 de 13 acaban en ese\n')
        fh.write('   mismo valor por el suelo MU_MIN.\n')
        fh.write('   Las HII sin magnitud llevan la MISMA mag derivada (ADR 0045), salvo\n')
        fh.write('   los nudos de otra galaxia y las que PS1 no ve, que se quedan fuera. */\n')
        fh.write('/* Las últimas columnas son fotometría de líneas de Acker+ 1992\n')
        fh.write('   (VizieR V/84): log F(Hβ) de V/84/hbeta (erg cm⁻² s⁻¹) e intensidades de\n')
        fh.write('   [OIII] 5007, Hα 6563 y HeII 4686 de V/84/intens con LineRef = b,\n')
        fh.write('   relativas a Hβ = 100 y SIN corregir de enrojecimiento: cuentan lo que\n')
        fh.write('   llega al ojo, no lo intrínseco. [OIII] 4959 no es columna: es I5007/2,98.\n')
        fh.write('   Solo las llevan las PN; en el resto de clases van a null, y null también\n')
        fh.write('   en la PN sin dato publicado (M57 no tiene fila en intens; NGC 40 tiene\n')
        fh.write('   I5007 en blanco). null NO es cero: no medido no es medido a cero.\n')
        fh.write('   La ÚLTIMA columna avisa de que ese I5007 es en realidad el 4959: V/84\n')
        fh.write('   marca esas observaciones porque el 5007 salió saturado, y esos 14\n')
        fh.write('   objetos (NGC 6826, NGC 7662, NGC 3242, NGC 6572...) no tienen ninguna\n')
        fh.write('   otra observación con LineRef = b. El valor se publica MEDIDO; quien\n')
        fh.write('   quiera el 5007 lo reconstruye multiplicando por 2,98, y eso mueve la\n')
        fh.write('   colorimetría de esas anclas: es decisión de la ley del tinte.\n')
        fh.write('   La mag V de la fila no vale para esto: va recortada al suelo del\n')
        fh.write('   brillo superficial (MU_MIN_COMPACTA). */\n')
        fh.write('window.BITACORA_NEBULOSAS = [\n')
        js = lambda v: 'null' if v is None else ('%g' % v)
        for f in filas:
            fh.write('  ["%s","%s",%s,%s,%s,%s,%s,%s,%s,%s,%s,0,"%s",%s],\n' % (
                f['nombre'], f['alt'], f['ra_grados'], f['dec_grados'],
                f['re_arcsec'], f['razon_ejes'], f['pa_grados'], f['mag_v'],
                f['sersic_n'], f['frac_bulbo'], f['polvo'], f['clase'],
                ','.join(js(f[c]) for c in COLS_LINEAS)))
        fh.write('];\n')

    print('nebulosas: %d  (redondas por falta de PA %d; recortadas por brillo %d; '
          'con mu asumida %d; descartadas %d; HII nudo de galaxia %d; HII fuera por ADR 0045 %d)'
          % (len(filas), redondas, recortadas, asumidas, sin_datos, nudos, fuera_hii))
    pn = [f for f in filas if f['clase'] in CLASES_LINEAS]
    print('líneas V/84 en las %d PN: ' % len(pn) + ', '.join(
        '%s %d' % (c, sum(1 for f in pn if f[c] is not None)) for c in COLS_LINEAS))
    # Sin este recuento, una caché rancia —p. ej. tras meter Abell nuevos con
    # gen_abell_pn.py— sale idéntica a «esa PN no está en V/84»: todo a null y
    # ni un aviso. Si el número crece sin motivo, toca --refrescar-v84.
    fuera = [f['nombre'] for f in pn if f['nombre'] not in lineas]
    print('  PN sin fila en la caché de V/84: %d%s'
          % (len(fuera), (' (' + ', '.join(fuera[:6]) + ')') if fuera else ''))
    print('->', OUT_CSV)
    print('->', OUT_JS)


if __name__ == '__main__':
    import sys
    main('--refrescar-v84' in sys.argv)
