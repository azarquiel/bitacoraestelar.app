# -*- coding: utf-8 -*-
"""Genera el catálogo de galaxias del simulador a partir del RC3.

Fuente: G. de Vaucouleurs et al. (1991), «Third Reference Catalogue of Bright
Galaxies», vía VizieR VII/155/rc3. El fichero de partida
(mapa/datos/rc3_brillantes.tsv) es la consulta ya filtrada a BT < 14.

El RC3 deja sin BT a muchas galaxias brillantes —las Antennae (NGC 4038/4039),
IC 5332, NGC 4696…—, y filtrar por BT las tiraba sin aviso: el render de Gaia
no las pintaba. Para esas filas se usa mB, la magnitud fotográfica del mismo
RC3 (mapa/datos/rc3_mb.tsv, la consulta filtrada a mB < 14).

El corte es el mismo con las dos: B < 14 (BT_MAX). mB es menos fiable y la fila
no dice cuál de las dos lleva: ver el comentario de BT_MAX.

El RC3 trae sin PA a algunas galaxias alargadas. Las de B 13,5 o más, compañeras
(abajo) incluidas, lo toman de HyperLEDA (mapa/datos/pa_hyperleda.tsv) o de NED y el
Siena Galaxy Atlas (mapa/datos/pa_ned.tsv, #418); sin ángulo fiable en ninguna no
entran, porque pintarlas a 0° sería inventar la orientación. Si HyperLEDA da más de 20°
de error, manda NED o Siena; si no tienen ángulo fiable, una del corte general se queda
con el de HyperLEDA y una compañera no entra (#886,
simulador_ocular/docs/validacion/angulos_886.txt). Las más brillantes siguen a 0°.

Compañeras débiles (#418): las que se ven junto a una galaxia brillante quedan por
debajo de cualquier corte general razonable. Una fila del RC3 que el corte general no
coge entra también si:
  · su B es 15,5 o menos (B_MAX_COMPANERA). BT si lo hay; si no, mB. En B porque es
    la banda que mide el RC3, y hasta 15,5 porque ahí deja de ser completo;
  · está a 10′ o menos (RADIO_COMPANERA_ARCMIN) de una galaxia del corte general.
    El radio es fijo, no relativo a la galaxia, porque lo que se pinta es el campo
    del ocular, que no depende de su tamaño. Y son 10′ porque con menos de 8,1′ se
    pierde NGC 7340, junto a NGC 7331, y con 15′ entraría casi la mitad más. Una
    compañera no trae a otras;
  · está al norte de −30°: más al sur no hay imagen de PanSTARRS.
Aporta 647 filas. No cuentan para la mediana de r_e/semieje.
Partida: rc3_debiles.tsv (por BT) y rc3_debiles_mb.tsv (por mB), solo filas con D25.
Decisión y medidas: simulador_ocular/docs/validacion/companeras_418.txt.

Posiciones (#867): el RC3 da parte de las suyas redondeadas a 0,1 min de AR y 1′ de
declinación, a 1′ de su sitio de mediana. Esas, dos mal sin estar redondeadas
(UGC 4856 y MCG 5-22- 20) y diez con el centro fuera de su núcleo (#924, ADR 0074 y 0077 del
simulador) salen de posiciones_hyperleda.tsv (HyperLEDA, NED e ICRF2), por nombre, antes de decidir
qué compañeras entran y antes del cruce con S4G, que van por posición.

Para qué: el perfil de SÉRSIC de esta fila es el PRESUPUESTO DE LUZ de la galaxia.
Desde la capa de imagen difusa, quien manda en la morfología es la imagen
profunda: el parche de PanSTARRS, que llega por el proxy y, según se vayan
publicando, como textura DSO propia del proyecto. El perfil hace dos papeles
distintos: es el presupuesto al que `ps1AnclarACatalogo` amarra ese
parche (la mag total de aquí fija cuánta luz pinta), y es lo que se dibuja cuando
no hay imagen: objeto sin fila de textura con `imagen`, ausencia excesiva, o el
halo por fuera del recorte. Los papeles y la frontera están en el ADR 0020 y en
`simulador_ocular/CONTEXT.md` («capa de imagen difusa», «textura DSO»).

Lo que el perfil NO es: una alternativa más honesta que la foto profunda. Esa
doctrina —la de este mismo docstring hasta la fase 1 del catálogo de texturas—
la sustituyó la imagen real: brazos y bandas de polvo exigen apertura grande y
cielo oscuro, sí, pero eso lo decide el modelo visual sobre la luz que la imagen
trae, no un óvalo suave dibujado de antemano.

De RC3 salen los cuatro parámetros que definen el perfil:
  · r_e  — radio efectivo (semieje mayor que encierra la mitad de la luz).
           De 'Ae' (apertura efectiva) cuando está; si no, se DEDUCE: el
           semieje mayor (D25/2) por la mediana de r_e/semieje de las galaxias de
           su tipo que sí tienen Ae, sin las compañeras. Así entran objetos sin Ae como Centaurus A.
  · b/a  — razón de ejes, de log R25.
  · PA   — ángulo de posición del eje mayor.
  · n    — índice de Sérsic, del tipo morfológico T: 4 (de Vaucouleurs) para
           elípticas y lenticulares, 1 (exponencial) para espirales e irregulares.
La normalización usa la magnitud TOTAL (BT), así que el perfil integra la luz
que el catálogo mide, no una constante inventada.

Salidas:
  mapa/datos/galaxias.csv
  simulador_ocular/resources/js/galaxias-datos.js   (window.BITACORA_GALAXIAS)

Uso:  python3 scripts/gen_galaxias.py
"""
import csv
import math
import os
from statistics import median

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(RAIZ, 'mapa', 'datos', 'rc3_brillantes.tsv')
SRC_MB = os.path.join(RAIZ, 'mapa', 'datos', 'rc3_mb.tsv')
SRC_DEBILES = os.path.join(RAIZ, 'mapa', 'datos', 'rc3_debiles.tsv')
SRC_DEBILES_MB = os.path.join(RAIZ, 'mapa', 'datos', 'rc3_debiles_mb.tsv')
SRC_PA = [os.path.join(RAIZ, 'mapa', 'datos', f) for f in ('pa_hyperleda.tsv', 'pa_ned.tsv')]
SRC_POS = os.path.join(RAIZ, 'mapa', 'datos', 'posiciones_hyperleda.tsv')
SRC_N = os.path.join(RAIZ, 'mapa', 'datos', 'sersic_s4g.tsv')
OUT_CSV = os.path.join(RAIZ, 'mapa', 'datos', 'galaxias.csv')
OUT_JS = os.path.join(RAIZ, 'simulador_ocular', 'resources', 'js', 'galaxias-datos.js')

FUENTE = ('de Vaucouleurs+ (1991) RC3, vía VizieR VII/155/rc3 · '
          'https://vizier.cds.unistra.fr/viz-bin/VizieR-3?-source=VII/155')
FUENTE_PA = ('Paturel+ (2003) HyperLEDA, vía VizieR VII/237 (mapa/datos/pa_hyperleda.tsv); '
             'NED y Moustakas+ (2023) SGA (mapa/datos/pa_ned.tsv)')
FUENTE_POS = ('Paturel+ (2003) HyperLEDA, vía VizieR VII/237, NED e ICRF2, vía VizieR I/323 '
              '(mapa/datos/posiciones_hyperleda.tsv)')
FUENTE_N = ('Salo+ (2015) S4G, ajuste de Sérsic único a 3,6 µm, vía VizieR '
            'J/ApJS/219/4 · descarga: -out=Name,_RA,_DE,n,Re,q')

# Radio de cruce con S4G. Los centros de los dos catálogos no coinciden al
# segundo: 20″ recoge los emparejamientos buenos sin colar vecinas.
CRUCE_ARCSEC = 20.0

# Tope de magnitud, en B porque es la banda del RC3 y la de los TSV de partida,
# cortados ya ahí. Lo que cuenta en el ocular es V: con el color de color_bv, 14
# en B es V ≈ 13,1 (elípticas) a 13,45 (espirales tardías). Vale para BT, la medida
# (#854), y para mB, la fotográfica (#859), que se acepta tal cual: en las 505
# galaxias del RC3 con las dos y BT entre 13,5 y 14, mB − BT tiene mediana 0,03 y
# va de −0,33 a +0,51 (p10–p90; la consulta, en
# simulador_ocular/docs/validacion/catalogo_mb14_859.txt).
BT_MAX = 14.0
# Desde aquí, una alargada (b/a por debajo de Q_EXIGE_PA) sin PA no entra.
BT_EXIGE_PA = 13.5
Q_EXIGE_PA = 0.7

# Compañeras (#418): hasta esta B, a este radio o menos de una galaxia del corte
# general, y al norte del límite de PanSTARRS (PS1.decMin en bitacora-ps1.js).
B_MAX_COMPANERA = 15.5
RADIO_COMPANERA_ARCMIN = 10.0
DEC_MIN_COMPANERA = -30.0

# Color B−V típico por tipo morfológico, para pasar de la magnitud B del RC3 a
# la banda visual. Aproximación deliberada: RC3 no trae V para todas.
def color_bv(t):
    if t is None:
        return 0.8
    if t <= 0:
        return 0.90     # elípticas y lenticulares, población vieja y roja
    if t <= 4:
        return 0.75     # espirales tempranas
    return 0.55         # espirales tardías e irregulares, con formación estelar


def indice_sersic(t):
    return 4.0 if (t is not None and t <= -0.5) else 1.0


def lee_sersic_medido():
    """[(RA°, Dec°, n)] del ajuste de Sérsic único de S4G.

    Es un índice MEDIDO, no el del tipo de Hubble. Va a una columna aparte
    (n_medido) y solo lo usa la PUERTA del halo del simulador: el perfil que se
    pinta sigue saliendo de sersic_n, con el que se reparte la luz y
    cambiarlo movería el tamaño de todas las galaxias."""
    if not os.path.exists(SRC_N):
        return []
    out = []
    for linea in open(SRC_N, encoding='utf-8'):
        if linea.startswith('#'):
            continue
        c = linea.rstrip('\n').split('\t')
        if len(c) < 4:
            continue
        ra, dec, n = numero(c[1]), numero(c[2]), numero(c[3])
        if ra is None or dec is None or n is None or not (0.1 < n < 20):
            continue
        out.append((ra, dec, n))
    return out


def lee_pa():
    """{(nombre, alt): PA°} de HyperLEDA y NED, para las que el RC3 trae sin PA."""
    out = {}
    for ruta in SRC_PA:
        with open(ruta, encoding='utf-8') as fh:
            filas = [l.rstrip('\n').split('\t') for l in fh if not l.startswith('#')]
        out.update({(c[0], c[1]): float(c[2]) for c in filas})
    return out


def lee_posiciones():
    """{(nombre, alt): (AR, Dec)} en sexagesimal, de HyperLEDA, NED o ICRF2, para las que el RC3 da redondeadas, mal o fuera del núcleo."""
    with open(SRC_POS, encoding='utf-8') as fh:
        filas = [l.rstrip('\n').split('\t') for l in fh if not l.startswith('#')]
    return {(c[0], c[1]): (c[2], c[3]) for c in filas}


def sersic_medido(medidos, ra, dec):
    """n medido de la fuente más cercana dentro de CRUCE_ARCSEC, o 0 si no hay."""
    cos_d = math.cos(math.radians(dec))
    tope = CRUCE_ARCSEC / 3600.0
    mejor, mejor_d = 0.0, tope
    for m_ra, m_dec, n in medidos:
        d_dec = m_dec - dec
        if abs(d_dec) > tope:
            continue
        d = math.hypot((m_ra - ra) * cos_d, d_dec)
        if d < mejor_d:
            mejor, mejor_d = n, d
    return mejor


def fraccion_bulbo(t):
    """Fracción de la luz total que aporta el BULBO, por tipo de Hubble.

    Un Sérsic único con n=1 es un disco exponencial puro: no tiene núcleo
    destacado, y por el ocular una espiral SÍ enseña el bulbo antes que nada. El
    reparto bulbo/disco por tipo morfológico es la aproximación estándar; los
    valores son los típicos de las descomposiciones fotométricas."""
    if t is None:
        return 0.3
    if t <= -3:
        return 1.0      # elíptica: todo bulbo
    if t <= 0:
        return 0.6      # lenticular
    if t <= 1:
        return 0.5      # Sa
    if t <= 3:
        return 0.3      # Sab-Sb
    if t <= 5:
        return 0.15     # Sbc-Sc
    if t <= 7:
        return 0.08     # Scd-Sd
    return 0.03         # Sm e irregulares


# Radio efectivo del bulbo, como fracción del del disco. Los bulbos son mucho
# más compactos que su disco; 0,2 es el orden de magnitud habitual.
RE_BULBO_REL = 0.2
# Razón de ejes mínima del bulbo: por muy de canto que esté el disco, el bulbo
# se ve casi redondo.
Q_BULBO_MIN = 0.6


def perfil_total(r, re_disco, n_disco, frac_bulbo, mag_total, q):
    """Flujo del modelo bulbo+disco a lo largo del semieje mayor."""
    f_total = 10 ** (-0.4 * mag_total)
    i = 0.0
    if frac_bulbo < 1:
        f_d = f_total * (1 - frac_bulbo)
        i_e = f_d / (re_disco * re_disco * factor_luz(n_disco) * q)
        i += i_e * math.exp(-b_n(n_disco) * ((r / re_disco) ** (1.0 / n_disco) - 1))
    if frac_bulbo > 0:
        re_b = re_disco * RE_BULBO_REL
        q_b = max(q, Q_BULBO_MIN)
        f_b = f_total * frac_bulbo
        i_e = f_b / (re_b * re_b * factor_luz(4.0) * q_b)
        i += i_e * math.exp(-b_n(4.0) * ((r / re_b) ** 0.25 - 1))
    return i


def luz_dentro(a, re_disco, n_disco, frac_bulbo, mag_total, q, pasos=400):
    """Luz encerrada dentro del semieje mayor a (integración en anillos)."""
    total, paso = 0.0, a / pasos
    for k in range(pasos):
        r = (k + 0.5) * paso
        total += perfil_total(r, re_disco, n_disco, frac_bulbo, mag_total, q) * 2 * math.pi * r * q * paso
    return total


def ajustar_re_disco(re_objetivo, n_disco, frac_bulbo, mag_total, q):
    """Escala el r_e del DISCO para que el modelo bulbo+disco siga encerrando la
    mitad de su luz dentro del r_e del catálogo.

    Sin esto, añadir un bulbo compacto concentra la luz y el objeto saldría más
    pequeño de lo que el catálogo mide."""
    if frac_bulbo >= 1:
        return re_objetivo
    mitad = 0.5 * 10 ** (-0.4 * mag_total)
    lo, hi = re_objetivo * 0.5, re_objetivo * 4.0
    for _ in range(50):
        med = math.sqrt(lo * hi)
        if luz_dentro(re_objetivo, med, n_disco, frac_bulbo, mag_total, q) > mitad:
            lo = med      # demasiada luz dentro: hay que estirar el disco
        else:
            hi = med
    return math.sqrt(lo * hi)


def b_n(n):
    """Constante de Sérsic: b_n tal que r_e encierra la mitad de la luz.
    Aproximación de Ciotti & Bertin (1999), buena para n > 0,36."""
    return 2 * n - 1.0 / 3.0 + 0.009876 / n


def factor_luz(n):
    """Integral del perfil: L_total = I_e · r_e² · factor · (b/a)."""
    b = b_n(n)
    return 2 * math.pi * n * math.exp(b) * math.gamma(2 * n) / (b ** (2 * n))


def numero(texto):
    texto = (texto or '').strip()
    if not texto:
        return None
    try:
        return float(texto)
    except ValueError:
        return None


def sex_a_grados(texto, es_ra):
    partes = (texto or '').split()
    if len(partes) < 3:
        return None
    signo = -1.0 if partes[0].lstrip().startswith('-') else 1.0
    valor = abs(float(partes[0])) + float(partes[1]) / 60 + float(partes[2]) / 3600
    return signo * valor * (15.0 if es_ra else 1.0)


def limpia_nombre(texto):
    """'NGC   224' → 'NGC 224'."""
    return ' '.join((texto or '').split())


def lee_tsv(ruta):
    with open(ruta, encoding='latin-1') as fh:
        lineas = fh.read().splitlines()
    inicio = next(k for k, l in enumerate(lineas) if l.startswith('---'))
    return [l.split('\t') for l in lineas[inicio + 1:] if l.strip()]


def lee_mb(ruta):
    """Las filas sin BT de una consulta por mB, con mB en el sitio de BT."""
    return [c[:8] + [c[11]] + c[9:11] for c in lee_tsv(ruta)
            if len(c) >= 12 and numero(c[8]) is None]


def hay_cerca(ra, dec, filas, radio_arcmin):
    radio, cos_d = radio_arcmin / 60, math.cos(math.radians(dec))
    return any(abs(f['dec_grados'] - dec) <= radio and
               math.hypot(((f['ra_grados'] - ra + 180) % 360 - 180) * cos_d,
                          f['dec_grados'] - dec) <= radio for f in filas)


def main():
    corte = lee_tsv(SRC) + lee_mb(SRC_MB)
    debiles = lee_tsv(SRC_DEBILES) + lee_mb(SRC_DEBILES_MB)

    medidos = lee_sersic_medido()
    pa_aparte = lee_pa()
    posiciones = lee_posiciones()
    filas, sin_pa, sin_datos, con_n = [], [], 0, 0
    radios = []    # por fila: (r_e medido o None, semieje, q, mag_v), sin redondear
    n_corte = 0    # las primeras n_corte filas son las del corte general
    for c, companera in [(c, False) for c in corte] + [(c, True) for c in debiles]:
        if len(c) < 11:
            continue
        bt = numero(c[8])
        clave = (limpia_nombre(c[0]), limpia_nombre(c[1]))
        ra_sex, dec_sex = posiciones.get(clave, c[2:4])
        ra = sex_a_grados(ra_sex, True)
        dec = sex_a_grados(dec_sex, False)
        log_d25 = numero(c[5])
        tope = B_MAX_COMPANERA if companera else BT_MAX
        if bt is None or bt > tope or ra is None or dec is None or log_d25 is None:
            sin_datos += 1
            continue
        if companera and (dec <= DEC_MIN_COMPANERA or
                          not hay_cerca(ra, dec, filas[:n_corte], RADIO_COMPANERA_ARCMIN)):
            continue

        t = numero(c[4])
        n = indice_sersic(t)
        # log D25 y log Ae vienen en unidades de 0,1 arcmin (convenio del RC3).
        d25_arcsec = (10 ** log_d25) * 0.1 * 60
        log_r25 = numero(c[6]) or 0.0
        q = min(1.0, max(0.1, 10 ** (-log_r25)))    # b/a
        mag_v = bt - color_bv(t)
        pa = numero(c[7])
        if pa is None:
            pa = pa_aparte.get(clave)
        if pa is None and bt >= BT_EXIGE_PA and q < Q_EXIGE_PA:
            sin_pa.append(clave[0] or clave[1])
            continue

        log_ae, r_e = numero(c[9]), None
        if log_ae is not None:
            # Ae es un DIÁMETRO de apertura efectiva: r_e es su mitad, y se toma
            # sobre el semieje mayor, así que se corrige por la razón de ejes.
            r_e = (10 ** log_ae) * 0.1 * 60 / 2 / math.sqrt(q)
            if r_e > d25_arcsec:
                sin_datos += 1
                continue

        frac_bulbo = fraccion_bulbo(t)
        # Banda de polvo: solo en espirales vistas suficientemente de canto. Es lo
        # que parte en dos a NGC 891, y no aparece si la galaxia se ve de frente.
        polvo = 1 if (t is not None and t >= 1 and q <= 0.35) else 0
        n_medido = sersic_medido(medidos, ra, dec)
        if n_medido:
            con_n += 1

        filas.append({
            'nombre': clave[0],
            'alt': clave[1],
            'ra_grados': round(ra, 5),
            'dec_grados': round(dec, 5),
            're_arcsec': None,    # segunda pasada: las medianas piden todas las filas
            'razon_ejes': round(q, 3),
            'pa_grados': int(pa or 0),
            'mag_v': round(mag_v, 2),
            'sersic_n': n,
            'frac_bulbo': round(frac_bulbo, 2),
            'polvo': polvo,
            'n_medido': round(n_medido, 2),
        })
        radios.append((r_e, d25_arcsec / 2, q, mag_v))
        if not companera:
            n_corte = len(filas)

    # r_e / semieje mayor típico de cada clase, medido en las que traen Ae (#868).
    # Sin las compañeras: con ellas, el radio deducido de las demás dependería de
    # cuáles entran.
    medianas = {n: median(r_e / a for f, (r_e, a, _, _) in zip(filas[:n_corte], radios)
                          if r_e is not None and f['sersic_n'] == n)
                for n in (1.0, 4.0)}
    for f, (r_e, a, q, mag_v) in zip(filas, radios):
        if r_e is None:
            r_e = a * medianas[f['sersic_n']]
        # El r_e del catálogo es el del OBJETO ENTERO. Al partirlo en bulbo+disco
        # hay que estirar el disco para que el conjunto siga encerrando la mitad
        # de su luz donde el catálogo dice.
        f['re_arcsec'] = round(ajustar_re_disco(r_e, f['sersic_n'], f['frac_bulbo'], mag_v, q), 2)

    n_companeras = len(filas) - n_corte
    filas.sort(key=lambda f: f['ra_grados'])

    with open(OUT_CSV, 'w', encoding='utf-8', newline='') as fh:
        escritor = csv.DictWriter(fh, fieldnames=list(filas[0].keys()))
        escritor.writeheader()
        escritor.writerows(filas)

    with open(OUT_JS, 'w', encoding='utf-8') as fh:
        fh.write('/* Galaxias — GENERADO, no editar a mano.\n')
        fh.write('   Regenerar con: python3 scripts/gen_galaxias.py\n')
        fh.write('   Fuente: %s\n' % FUENTE)
        fh.write('   PA que falta en el RC3: %s\n' % FUENTE_PA)
        fh.write('   Posiciones redondeadas o fuera del núcleo en el RC3: %s\n' % FUENTE_POS)
        fh.write('   n medido: %s\n' % FUENTE_N)
        fh.write('   Campos: [nombre, alt, RA°, Dec°, r_e("), b/a, PA°, mag V, n, B/T, polvo,\n')
        fh.write('            n medido]\n')
        fh.write('   r_e es el semieje mayor efectivo DEL DISCO; n el índice de Sérsic del\n')
        fh.write('   disco; B/T la fracción de luz del bulbo; polvo=1 marca espiral de canto\n')
        fh.write('   con banda de polvo. «n medido» es el Sérsic AJUSTADO de S4G (0 = no hay):\n')
        fh.write('   no lo usa el perfil —ese va con n, el del tipo—, solo la\n')
        fh.write('   puerta del halo extrapolado del simulador. */\n')
        fh.write('window.BITACORA_GALAXIAS = [\n')
        for f in filas:
            fh.write('  ["%s","%s",%s,%s,%s,%s,%s,%s,%s,%s,%s,%s],\n' % (
                f['nombre'], f['alt'], f['ra_grados'], f['dec_grados'],
                f['re_arcsec'], f['razon_ejes'], f['pa_grados'], f['mag_v'],
                int(f['sersic_n']), f['frac_bulbo'], f['polvo'], f['n_medido']))
        fh.write('];\n')

    print('galaxias: %d  (r_e deducido con la mediana de su tipo en %d; descartadas %d; n medido en %d)'
          % (len(filas), sum(r[0] is None for r in radios), sin_datos, con_n))
    print('compañeras: %d' % n_companeras)
    print('r_e / semieje mayor: %.4f espirales e irregulares, %.4f elípticas y lenticulares'
          % (medianas[1.0], medianas[4.0]))
    print('fuera por alargadas sin PA: %s' % ', '.join(sin_pa))
    print('->', OUT_CSV)
    print('->', OUT_JS)


if __name__ == '__main__':
    main()
