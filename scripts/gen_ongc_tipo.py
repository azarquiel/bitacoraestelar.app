# -*- coding: utf-8 -*-
"""Genera el mapa «designación NGC/IC -> tipo DSO» a partir del OpenNGC.

Fuente: Mattia Verga, «OpenNGC» (https://github.com/mattiaverga/OpenNGC),
fichero maestro database_files/NGC.csv (contiene NGC e IC juntos, ordenados por
AR). Es el MISMO catálogo del que ya beben gen_nebulosas.py y gen_abell_pn.py;
aquí se extrae solo la columna que le falta al clasificador del mapa: el tipo
del objeto por su número NGC/IC, sin pasar por SIMBAD.

Por qué hace falta: el clasificador del mapa (bitacora_clasificar_objeto en el
plugin) decide `tipo`+`color` a partir del otype de SIMBAD. SIMBAD a veces
resuelve un número NGC/IC a la ESTRELLA central (NGC 6888 -> HD 192163, otype
WR*) o a un código genérico (NGC 6960 -> ISM, NGC 6992 -> sh), y el OpenNGC sí
tiene el tipo DSO correcto (HII, SNR). Ver ADR 0002 del contexto mapa.

Salida:
  resources/plugins/bitacora-registro/datos/ongc-tipo.json

  Un objeto JSON { "NGC0040": "PN", "NGC6888": "HII", ... } con SOLO las
  entradas de designación canónica (Name que case con `^(NGC|IC)\\d{4}$`);
  los componentes con sufijo (IC0186A, IC0080 NED01) se descartan. El tipo se
  guarda TAL CUAL lo publica el OpenNGC (G, OCl, GCl, PN, HII, SNR, RfN, EmN,
  Neb, Cl+N, Dup, NonEx, Other, *, **, *Ass, GPair, GTrpl, GGroup, Nova). La
  decisión de qué tipos PISAN a SIMBAD vive en el plugin
  (bitacora_categorias_ongc), no en este fichero: así el dato es el catálogo
  completo y la política está en el código.

  resources/plugins/bitacora-registro/datos/ongc-reserva.json

  Lo que el plugin usa cuando SIMBAD no da el dato (enmienda del ADR 0002):
    {"hubble": {"NGC2775": "Sab", ...}, "messier": {"M48": "NGC2548", ...},
     "posicion": {"NGC2775": [137.58383, 7.03794], ...}}
  `hubble` es la columna Hubble de las galaxias (Type G) que la traen; `messier`,
  la columna M. M40, M45 y M102 no están: el OpenNGC no les asigna número.
  `posicion` es RA/Dec J2000 en grados.

Uso:
  python3 scripts/gen_ongc_tipo.py                 # descarga el OpenNGC
  python3 scripts/gen_ongc_tipo.py --fuente NGC.csv  # usa un CSV local
"""
import csv
import json
import os
import re
import sys
import urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'https://raw.githubusercontent.com/mattiaverga/OpenNGC/master/database_files/NGC.csv'
OUT = os.path.join(RAIZ, 'resources', 'plugins', 'bitacora-registro', 'datos', 'ongc-tipo.json')
OUT_RESERVA = os.path.join(os.path.dirname(OUT), 'ongc-reserva.json')

# Designaciones canónicas: el número NGC/IC a secas, con sus ceros a la
# izquierda tal y como los escribe el OpenNGC. Fuera quedan los componentes con
# sufijo (IC0186A, IC0080 NED01): son trozos del mismo objeto o galaxias sueltas
# de un par, no la designación que escribe un observador.
RE_CANONICA = re.compile(r'^(NGC|IC)\d{4}$')

# Los cuatro que motivan el cambio, para que el generador falle en voz alta si
# el OpenNGC cambia su tipo y deja de servir de ancla (ADR 0002).
ANCLAS = {
    'NGC6888': 'HII',   # Crescent Nebula (SIMBAD la resuelve a la WR central)
    'NGC6960': 'SNR',   # Velo oeste, Bucle de Cygnus
    'NGC6992': 'SNR',   # Velo este, Bucle de Cygnus
    'IC5146':  'Cl+N',  # Cocoon Nebula (SIMBAD la tipa como el cúmulo OpC)
}


def descargar(url):
    """Baja el fichero maestro del OpenNGC y devuelve su texto decodificado."""
    with urllib.request.urlopen(url, timeout=120) as fh:
        return fh.read().decode('utf-8', 'replace')


def parsear(texto):
    """{nombre canónico: Type} desde el CSV del OpenNGC. Avisa y gana la última
    fila si un mismo número aparece dos veces con tipos distintos."""
    filas = csv.DictReader(texto.splitlines(), delimiter=';')
    mapa = {}
    conflictos = 0
    for f in filas:
        nombre = (f.get('Name') or '').strip()
        if not RE_CANONICA.match(nombre):
            continue
        tipo = (f.get('Type') or '').strip()
        if nombre in mapa and mapa[nombre] != tipo:
            conflictos += 1
            print('  conflicto %s: %s vs %s (gana la última)' % (nombre, mapa[nombre], tipo))
        mapa[nombre] = tipo
    return mapa, conflictos


def grados(sexagesimal):
    """'-05:23:15.0' -> -5.3875. El signo va aparte: '-00:30:00' es negativo."""
    d, m, s = sexagesimal.lstrip('+-').split(':')
    v = int(d) + int(m) / 60 + float(s) / 3600
    return -v if sexagesimal.startswith('-') else v


def parsear_reserva(texto):
    """{'hubble': {galaxia: clase}, 'messier': {'M48': 'NGC2548'},
    'posicion': {nombre: [ra, dec]}} desde el mismo CSV."""
    hubble, messier, posicion = {}, {}, {}
    for f in csv.DictReader(texto.splitlines(), delimiter=';'):
        nombre = (f.get('Name') or '').strip()
        if not RE_CANONICA.match(nombre):
            continue
        clase = (f.get('Hubble') or '').strip()
        if clase and (f.get('Type') or '').strip() == 'G':
            hubble[nombre] = clase
        m = (f.get('M') or '').strip()
        if m:
            messier['M%d' % int(m)] = nombre
        if f['RA'] and f['Dec']:
            posicion[nombre] = [round(grados(f['RA']) * 15, 5), round(grados(f['Dec']), 5)]
    return {'hubble': hubble, 'messier': messier, 'posicion': posicion}


def autocomprobacion(mapa, reserva):
    for nombre, esperado in ANCLAS.items():
        assert mapa.get(nombre) == esperado, '%s -> %r (esperado %r)' % (
            nombre, mapa.get(nombre), esperado)
    assert reserva['hubble'].get('NGC2775') == 'Sab', 'NGC2775 sin su clase de Hubble'
    assert reserva['messier'].get('M48') == 'NGC2548', 'M48 no apunta a NGC2548'
    assert grados('-00:30:00') == -0.5
    ra, dec = reserva['posicion']['NGC1976']   # M42: 83.8201, -5.3876 en SIMBAD
    assert abs(ra - 83.82) < 0.02 and abs(dec + 5.39) < 0.02, 'M42 fuera de sitio'
    assert len(reserva['posicion']) > 13000, 'faltan posiciones'
    assert len(reserva['hubble']) > 9000 and len(reserva['messier']) > 100, 'reserva incompleta'


def main():
    fuente = None
    if '--fuente' in sys.argv:
        fuente = sys.argv[sys.argv.index('--fuente') + 1]
    texto = open(fuente, encoding='utf-8').read() if fuente else descargar(URL)
    mapa, conflictos = parsear(texto)
    reserva = parsear_reserva(texto)
    autocomprobacion(mapa, reserva)

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    # Compacto: es dato de máquina, no para leer a mano. El dif de git importa
    # menos que no cargar 13k entradas con indentación al pedir la página.
    with open(OUT, 'w', encoding='utf-8') as fh:
        json.dump(mapa, fh, ensure_ascii=True, separators=(',', ':'))
    with open(OUT_RESERVA, 'w', encoding='utf-8') as fh:
        json.dump(reserva, fh, ensure_ascii=True, separators=(',', ':'))

    print('OpenNGC: %d designaciones canónicas (conflictos %d) -> %s'
          % (len(mapa), conflictos, OUT))
    print('reserva: %d clases de Hubble, %d Messier, %d posiciones -> %s'
          % (len(reserva['hubble']), len(reserva['messier']), len(reserva['posicion']), OUT_RESERVA))
    print('anclas:', ', '.join('%s=%s' % (n, mapa[n]) for n in sorted(ANCLAS)))


if __name__ == '__main__':
    main()
