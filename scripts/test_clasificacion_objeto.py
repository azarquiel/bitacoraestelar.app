#!/usr/bin/env python3
"""Test de la CLASIFICACIÓN DE OBJETO DEL MAPA.

Parsea la tabla de reglas REAL de bitacora_clasificar_objeto() en el plugin PHP
(no duplica la tabla) y la leyenda del mapa en mapa/mapa.html, y verifica:
  1. Mapeos dorados: otype de SIMBAD -> (tipo, color) esperados.
  2. Sincronía: todo color que asigna el clasificador a un objeto MW existe como
     data-color en la leyenda #mw-legend (si no, un objeto se pintaría con un color
     que la leyenda no sabe nombrar/toggle).

Sin dependencias:  python3 scripts/test_clasificacion_objeto.py
"""
import json, re, sys, pathlib

RAIZ = pathlib.Path(__file__).resolve().parent.parent
PHP = (RAIZ / "resources/plugins/bitacora-registro/bitacora-registro.php").read_text(encoding="utf-8")
HTML = (RAIZ / "mapa/mapa.html").read_text(encoding="utf-8")

fallos = []
def check(cond, etiqueta):
    print(("  ok   " if cond else "  FALLA ") + etiqueta)
    if not cond: fallos.append(etiqueta)

# ── Parsear la tabla de categorías (compartida clasificador/semilla) ─────────
# array( 'carbono', array( 'C*' ), '#ff9d5a' ),
tabla = PHP[PHP.index("function bitacora_categorias_mapa"):]
tabla = tabla[:tabla.index("\n}\n")]
cuerpo = PHP[PHP.index("function bitacora_clasificar_objeto"):]
cuerpo = cuerpo[:cuerpo.index("\n}\n")]
reglas = []  # (tipo, [codigos_mayus], color)
for m in re.finditer(r"array\(\s*'([a-z_]+)',\s*array\(([^)]*)\),\s*'(#[0-9a-fA-F]{6})'\s*\)", tabla):
    tipo, codes_raw, color = m.group(1), m.group(2), m.group(3).lower()
    codes = [c.strip().strip("'").upper() for c in codes_raw.split(",") if c.strip()]
    reglas.append((tipo, codes, color))
check(len(reglas) >= 6, f"tabla de reglas parseada ({len(reglas)} categorías MW)")

# Los dos finales del clasificador: 'estrella' (el otype es estelar) y
# 'desconocido' (no se pudo clasificar). Son hechos DISTINTOS, así que tienen tipo
# y color propios: antes compartían el cajón 'otro' y quien los separaba era un
# regex de prefijos de catálogo en la capa del vecindario del mapa.
def color_final(tipo):
    m = re.search(r"'tipo'\s*=>\s*'" + tipo + r"',\s*'color'\s*=>\s*'(#[0-9a-fA-F]{6})'", cuerpo)
    return m.group(1).lower() if m else None

color_estrella    = color_final("estrella")
color_desconocido = color_final("desconocido")
check(color_estrella is not None, f"color 'estrella' parseado ({color_estrella})")
check(color_desconocido is not None, f"color 'desconocido' parseado ({color_desconocido})")
check(color_estrella != color_desconocido,
      "'estrella' y 'desconocido' NO comparten color (si no, el cajón sigue existiendo para el observador)")

# La regla estelar del PHP, sin tabla de códigos: el otype lleva '*' (salvo 'As*',
# un asterismo, que son varias estrellas y no una). Se comprueba que siga siendo esa.
check("strpos( $codigo, '*' )" in cuerpo and "'AS*'" in cuerpo and "'MUL', 'HXB', 'LXB', 'XB'" in cuerpo and "$variable_dudosa" in cuerpo,
      "la regla estelar es «el otype lleva '*', menos As*»")

# ── Galaxias: lista de otypes extragalácticos y colores por clase, del PHP ───
# «¿es una galaxia?» lo contesta el otype y «¿de qué clase?» la morfología: son
# dos preguntas, y mezclarlas era el bug (una galaxia con la morfología en etapa
# numérica de de Vaucouleurs acababa en 'desconocido').
galax = PHP[PHP.index("function bitacora_es_otype_galaxia"):]
galax = galax[:galax.index("\n}\n")]
OTYPES_GALAXIA = set(re.findall(r"'([A-Z0-9?*]+)'", galax))
check(len(OTYPES_GALAXIA) >= 8, f"otypes de galaxia parseados ({len(OTYPES_GALAXIA)})")

clases = PHP[PHP.index("function bitacora_color_por_clase"):]
clases = clases[:clases.index("\n}\n")]
COLOR_CLASE = {m.group(1): m.group(2).lower()
               for m in re.finditer(r"'?([A-Za-z0-9]+)'?\s*=>\s*'(#[0-9a-fA-F]{6})'", clases)}
check(set(COLOR_CLASE) >= {"E", "S0", "S", "SB", "Irr", "galaxia"},
      f"colores por clase de Hubble parseados ({sorted(COLOR_CLASE)})")

# ── OpenNGC: segunda fuente del clasificador (ADR 0002) ──────────────────────
# bitacora_categorias_ongc(): qué Type del OpenNGC pisa a SIMBAD y a qué categoría
# va. 'GALAXIA' es un centinela que deriva a la rama de galaxia (clase de Hubble);
# lo demás son categorías MW ya existentes.
ongc_fn = PHP[PHP.index("function bitacora_categorias_ongc"):]
ongc_fn = ongc_fn[:ongc_fn.index("\n}\n")]
ONG_CATEGORIAS = {m.group(1).upper(): m.group(2)
                  for m in re.finditer(r"'([A-Za-z*+]+)'\s*=>\s*'([A-Za-z_]+)'", ongc_fn)}
check(len(ONG_CATEGORIAS) >= 9, f"categorías del OpenNGC parseadas ({sorted(ONG_CATEGORIAS)})")
tipos_mw = {t for t, _c, _col in reglas}
check(all(v == "GALAXIA" or v in tipos_mw for v in ONG_CATEGORIAS.values()),
      f"todo Type del OpenNGC va a 'GALAXIA' o a una categoría MW existente ({ONG_CATEGORIAS})")

# Réplica de bitacora_clase_hubble: letras de Hubble o etapa T de de Vaucouleurs.
# Los CORTES de la etapa T sí se copian del PHP a mano, a diferencia de la tabla de
# categorías y de los colores: son el dato que este test fija (T=-1 es lenticular y
# T=5 es espiral), y parsearlos de la función sería preguntarle al acusado.
def clase_hubble(morph):
    m = (morph or "").strip()
    if not m:
        return ""
    if re.fullmatch(r"[+-]?\d+(\.\d+)?", m):
        t = float(m)
        if t < -6 or t > 11: return ""
        if t <= -4: return "E"
        if t <= 0:  return "S0"
        if t <= 8:  return "S"
        return "Irr"
    if re.match(r"S0|L[^y]?", m, re.I): return "S0"
    if re.match(r"E", m, re.I):  return "E"
    if re.match(r"SB", m, re.I): return "SB"
    if re.match(r"(SA|S)", m, re.I): return "S"
    if re.match(r"I", m, re.I) or re.search(r"Irr", m, re.I): return "Irr"
    return ""

# ── Réplica del match (misma prioridad que el PHP) ───────────────────────────
def clasificar_mw(otype, tipo_obs="", morph="", ongc=""):
    cod = otype.strip().upper()
    tob = tipo_obs.strip().lower()
    ongc = ongc.strip().upper()
    # 1) El tipo del registro gana.
    for tipo, codes, color in reglas:
        if tob == tipo:
            return tipo, color
    # 2) OpenNGC (catálogo DSO) para designaciones NGC/IC: solo tipos específicos.
    cat_ongc = ONG_CATEGORIAS.get(ongc, "")
    if cat_ongc and cat_ongc != "GALAXIA":
        for tipo, codes, color in reglas:
            if tipo == cat_ongc:
                return tipo, color
    # 3) Tabla de categorías MW por otype SIMBAD.
    for tipo, codes, color in reglas:
        if cod in codes:
            return tipo, color
    # 4) Galaxia: otype SIMBAD extragaláctico, o el 'G' del OpenNGC.
    if cod in OTYPES_GALAXIA or cat_ongc == "GALAXIA":
        clase = clase_hubble(morph)
        return (clase, COLOR_CLASE[clase]) if clase else ("galaxia", COLOR_CLASE["galaxia"])
    dudosa = cod.endswith("?") and cod[:-1] in ("LP", "MI", "SR", "IR", "ER", "CE", "RR", "OR", "RO", "AE")
    if ("*" in cod and cod != "AS*") or dudosa or cod in ("MUL", "HXB", "LXB", "XB"):
        return "estrella", color_estrella
    clase = clase_hubble(morph)
    if clase:
        return clase, COLOR_CLASE[clase]
    return "desconocido", color_desconocido

# ── 1) Mapeos dorados (otype real de SIMBAD, ver consulta en vivo) ────────────
DORADOS = [
    ("GlC", "", "globular"),      # M13
    ("OpC", "", "abierto"),       # M45
    ("PN",  "", "planetaria"),    # M57
    ("HII", "", "emision"),       # M42
    ("SNR", "", "snr"),           # M1 (Crab)
    ("C*",  "", "carbono"),       # Y CVn
    ("glc", "", "globular"),      # case-insensitive
    ("*",   "", "estrella"),      # estrella normal (NO snr, NO 'desconocido')
    ("**",  "", "estrella"),      # doble: Gamma And, Gamma Del
    ("V*",  "", "estrella"),      # variable
    ("PM*", "", "estrella"),      # movimiento propio alto: la estrella de Barnard
    ("WD*", "", "estrella"),      # enana blanca: Sirio B
    ("mul", "", "estrella"),      # sistema múltiple sin '*': Kappa Boötis
    ("HXB", "", "estrella"),      # binaria de rayos X sin '*': Gamma Cas
    ("LP?", "", "estrella"),      # candidata a variable sin '*': Aldebaran
    ("mi?", "", "estrella"),      # idem, case-insensitive
    ("SN?", "", "desconocido"),   # otras dudas ('?') NO son estrella
    ("As*", "", "desconocido"),   # asterismo: lleva '*' pero son VARIAS estrellas
    ("G",   "", "galaxia"),       # galaxia sin morph: galaxia, NO 'desconocido'
    ("pA*", "", "protoplanetaria"),  # Frosty Leo: lleva '*' pero es objeto extenso
    ("PN?", "", "desconocido"),   # planetaria DUDOSA: la duda no la hace protoplanetaria
    ("GrG", "", "desconocido"),   # grupo de galaxias: son VARIAS, fuera a propósito
    ("DNe", "", "oscura"),        # nebulosa oscura: Barnard 33
    ("glb", "", "oscura"),        # glóbulo de Bok (B68), case-insensitive
    ("CGb", "", "oscura"),        # glóbulo cometario
    ("MoC", "", "desconocido"),   # nube molecular: a propósito FUERA de 'oscura'
    ("RNe", "", "reflexion"),     # nebulosa de reflexión: M78, NGC 1788/1999/2023
    ("ISM", "", "desconocido"),   # NGC 1435 (Mérope): SIMBAD no la llama 'RNe'
    ("",    "", "desconocido"),   # SIMBAD no respondió: no se adivina que sea estrella
    ("PN",  "carbono", "carbono"),# override del registro gana sobre otype
]
print("Mapeos otype -> tipo:")
for otype, tob, esperado in DORADOS:
    tipo, _ = clasificar_mw(otype, tob)
    check(tipo == esperado, f"otype={otype!r} tipo_obs={tob!r} -> {tipo!r} (esperado {esperado!r})")

# Regla clave del bug: un objeto MW NO debe caer en el azul de 'Resto de supernova'
# salvo que SEA un SNR.
for otype in ("GlC", "OpC", "PN", "HII", "C*", "*", "RNe"):
    _, color = clasificar_mw(otype)
    check(color != "#7ec8ff", f"otype={otype!r} NO se pinta de #7ec8ff (SNR)")

# Emisión y reflexión son categorías DISTINTAS: gas ionizado frente a polvo que
# dispersa la luz de una estrella vecina. Si compartieran color, la leyenda no
# podría apagar una sin apagar la otra.
check(clasificar_mw("RNe")[1] != clasificar_mw("HII")[1],
      "'reflexion' y 'emision' NO comparten color")

# ── 1 bis) Galaxias: otype + morfología (las dos escalas de SIMBAD) ──────────
# La morfología viene tanto en letras de Hubble ("SB(s)bc") como en etapa T de de
# Vaucouleurs ("5", "-1"), y el otype extragaláctico ('GiG', 'Sy2', 'AGN') no está
# en ninguna tabla ni lleva '*': sin la rama de galaxia caían todas en gris.
DORADOS_GALAXIA = [
    ("Sy2", "5",    "S"),        # NGC 593: espiral por etapa T=5
    ("GiG", "-1",   "S0"),       # NGC 3115: lenticular por etapa T=-1
    ("G",   "-5",   "E"),        # elíptica por etapa T=-5
    ("G",   "10",   "Irr"),      # irregular por etapa T=10
    ("G",   "SB(s)bc", "SB"),    # letras de Hubble: sigue igual que antes
    ("G",   "",     "galaxia"),  # sin morfología: galaxia, no 'desconocido'
    ("AGN", "???",  "galaxia"),  # morfología ilegible: galaxia igual
    ("LSB", "",     "galaxia"),
    ("*",   "",     "estrella"), # una estrella con morph vacío sigue siendo estrella
    ("*",   "5",    "estrella"), # y con un número en morph TAMBIÉN: la morfología no
    ("V*",  "E",    "estrella"), # clasifica sola, solo matiza a la que ya es galaxia
    ("GrG", "",     "desconocido"), # grupo de galaxias: son varias, no entra por otype
    ("PGC", "SB(s)bc", "SB"),    # otype que la lista no conoce: la morfología entra
    ("",    "-1",   "S0"),       # sin otype (fila vieja) se acepta lo guardado
    ("G",   "99",   "galaxia"),  # 99 no es una etapa T: galaxia sin clase, no Irr
    ("",    "99",   "desconocido"),
]
print("Galaxias otype+morph -> tipo:")
for otype, morph, esperado in DORADOS_GALAXIA:
    tipo, color = clasificar_mw(otype, "", morph)
    check(tipo == esperado, f"otype={otype!r} morph={morph!r} -> {tipo!r} (esperado {esperado!r})")
    check(color != color_desconocido or esperado == "desconocido",
          f"otype={otype!r} morph={morph!r} NO se pinta del gris de 'sin clasificar'")

# ── 1 ter) OpenNGC, segunda fuente (ADR 0002): ongc pisa o no a SIMBAD ───────
DORADOS_ONG = [
    # Los cuatro del bug: SIMBAD resuelve mal el número NGC/IC, OpenNGC lo corrige.
    ("WR*", "", "", "HII",  "emision"),   # NGC 6888 -> HD 192163 (estrella WR central)
    ("ISM", "", "", "SNR",  "snr"),       # NGC 6960, Velo oeste
    ("sh",  "", "", "SNR",  "snr"),       # NGC 6992, Velo este
    ("OpC", "", "", "CL+N", "cumulo_nebulosa"),   # IC 5146 y NGC 6997 (SIMBAD: cúmulo)
    ("HII", "", "", "CL+N", "cumulo_nebulosa"),   # M42: el OpenNGC manda sobre SIMBAD
    # OpenNGC gana sobre un otype estelar: si hay catálogo, no se adivina "estrella".
    ("*",   "", "", "HII",  "emision"),
    # OpenNGC solo, sin SIMBAD: ya clasifica.
    ("",    "", "", "SNR",  "snr"),
    # Type 'G' deriva a la rama de galaxia y la morfología da la clase de Hubble.
    ("",    "", "SB(s)bc", "G", "SB"),
    ("G",   "", "", "G",    "galaxia"),
    # OpenNGC genérico NO pisa un otype específico de SIMBAD.
    ("PN",  "", "", "Neb",  "planetaria"),
    ("OpC", "", "", "",     "abierto"),
    # El tipo del registro sigue ganando sobre el OpenNGC.
    ("OpC", "carbono", "", "CL+N", "carbono"),
]
print("OpenNGC ongc+otype -> tipo:")
for otype, tob, morph, ongc, esperado in DORADOS_ONG:
    tipo, color = clasificar_mw(otype, tob, morph, ongc)
    check(tipo == esperado, f"otype={otype!r} ongc={ongc!r} -> {tipo!r} (esperado {esperado!r})")
    check(color != color_desconocido or esperado == "desconocido",
          f"otype={otype!r} ongc={ongc!r} NO se pinta del gris de 'sin clasificar'")

# ── 1 quater) El dato real: datos/ongc-tipo.json trae los anclas ─────────────
ONG_TIPO = json.loads((RAIZ / "resources/plugins/bitacora-registro/datos/ongc-tipo.json").read_text(encoding="utf-8"))
ANCLAS_ONG = {"NGC6888": "HII", "NGC6960": "SNR", "NGC6992": "SNR", "IC5146": "Cl+N"}
for nombre, esperado in ANCLAS_ONG.items():
    check(ONG_TIPO.get(nombre) == esperado, f"{nombre} -> {ONG_TIPO.get(nombre)!r} (esperado {esperado!r})")

# Migración de filas antiguas: TODO Cl+N del catálogo (no solo NGC 6997) cae en la
# categoría nueva, y la migración PHP filtra por ese mismo Type.
n_cln = [k for k, v in ONG_TIPO.items() if v == "Cl+N"]
check(len(n_cln) >= 60 and "NGC6997" in n_cln, f"{len(n_cln)} objetos Cl+N en el catálogo, NGC6997 entre ellos")
mig = PHP[PHP.index("function bitacora_objetos_migrar_cumulo_nebulosa"):]
mig = mig[:mig.index("\n}\n")]
check("tipo IN ('emision', 'abierto')" in mig and "'Cl+N' !== $ongc" in mig,
      "la migración revisa las filas 'emision' y 'abierto' y filtra por Type Cl+N")
check("bitacora_objetos_migrar_cumulo_nebulosa();" in PHP and "bitacora_cumulo_nebulosa_v1" in PHP,
      "la migración corre una vez desde bitacora_crear_tabla")


def clave_ongc(s):
    """Normaliza 'NGC 6888' / 'ngc6888' -> 'NGC6888' (ceros a la izquierda)."""
    m = re.fullmatch(r"(NGC|IC)\s*(\d+)", (s or "").strip(), re.I)
    return (m.group(1).upper() + str(int(m.group(2))).zfill(4)) if m else None


check(clave_ongc("NGC 6888") == "NGC6888", "normaliza 'NGC 6888' -> NGC6888")
check(clave_ongc("ngc6888") == "NGC6888", "normaliza 'ngc6888' -> NGC6888")
check(clave_ongc("NGC 40") == "NGC0040", "normaliza 'NGC 40' -> NGC0040")
check(ONG_TIPO.get(clave_ongc("NGC 40")) == "PN", "NGC0040 -> PN en el catálogo")

# Los colores de galaxia son los de la leyenda del Grupo Local, y esa leyenda es
# otra: #mw-legend-hubble en el HTML y HUBBLE_COLORS en grupo-local.js.
GL_JS = (RAIZ / "mapa/js/grupo-local.js").read_text(encoding="utf-8")
bloque_gl = GL_JS[GL_JS.index("var HUBBLE_COLORS"):]
bloque_gl = bloque_gl[:bloque_gl.index("};")]
hubble_js = {m.group(1): m.group(2).lower()
             for m in re.finditer(r"([A-Za-z0-9]+):\s*'(#[0-9a-fA-F]{6})'", bloque_gl)}
leyenda_gl = set(c.lower() for c in re.findall(
    r'class="gl-legend-item"[^>]*data-tipo="[^"]+"[^>]*>\s*<span[^>]*background:(#[0-9a-fA-F]{6})', HTML))
print("Sincronía clases de galaxia -> grupo-local.js y #mw-legend-hubble:")
for clase, color in COLOR_CLASE.items():
    check(hubble_js.get(clase) == color, f"HUBBLE_COLORS.{clase} = {hubble_js.get(clase)} (PHP: {color})")
    check(color in leyenda_gl, f"color de '{clase}' ({color}) presente en #mw-legend-hubble")

# ── 2) Sincronía con la leyenda #mw-legend ───────────────────────────────────
# Colores data-color de los mw-legend-item (leyenda del mapa MW).
# [^>]* y no \s+: entre `class` y `data-color` hay hoy un `aria-pressed`, y con la
# regex pegada el test leía 0 colores y daba por sincronizada una leyenda que no
# estaba mirando. Un guardián que no ve nada pasa siempre.
leyenda = set(c.lower() for c in re.findall(r'class="mw-legend-item"[^>]*data-color="(#[0-9a-fA-F]{6})"', HTML))
check(len(leyenda) >= 6, f"leyenda #mw-legend parseada ({len(leyenda)} colores)")
print("Sincronía clasificador -> leyenda:")
for tipo, codes, color in reglas:
    check(color in leyenda, f"color de '{tipo}' ({color}) presente en la leyenda")
check(color_estrella in leyenda, f"color 'estrella' ({color_estrella}) presente en la leyenda")
check(color_desconocido in leyenda, f"color 'desconocido' ({color_desconocido}) presente en la leyenda")

# Dos entradas de leyenda, no una: el rótulo «Estrella / otro» era el cajón mezclado
# llegando impreso hasta el usuario.
rotulos = re.findall(r'<span class="mw-legend-text">([^<]+)</span>', HTML)
check("Estrella" in rotulos, f"la leyenda rotula «Estrella» ({rotulos})")
check("Sin clasificar" in rotulos, f"la leyenda rotula «Sin clasificar» ({rotulos})")
check(not any("/" in r for r in rotulos), f"ningún rótulo de la leyenda mezcla dos categorías con «/» ({rotulos})")

# ── 3) El nombre del tipo cabe en la columna `tipo` de la tabla de objetos ────
# NGC 2022 (PN) no llegó nunca al mapa: 'planetaria' son 10 caracteres y la
# columna era varchar(8), así que MySQL en modo estricto rechazaba el INSERT.
m_col = re.search(r"CREATE TABLE \$tabla_objetos.*?\n\s*tipo varchar\((\d+)\)", PHP, re.S)
ancho = int(m_col.group(1)) if m_col else None
check(ancho is not None, f"ancho de la columna `tipo` parseado ({ancho})")
print("Cada tipo del clasificador cabe en la columna:")
for tipo, _codes, _color in reglas + [("estrella", [], ""), ("desconocido", [], "")]:
    check(ancho is not None and len(tipo) <= ancho, f"'{tipo}' ({len(tipo)} car.) cabe en varchar({ancho})")

# ── 4) Todo objeto de la semilla acaba con tipo ──────────────────────────────
# La semilla solo declara el color, así que el importador deriva el tipo con
# bitacora_tipo_por_color(). Si un color de la semilla no está en la tabla, ese
# objeto entra al mapa con el tipo vacío (le pasaba a las cinco planetarias).
import json
ADMIN = (RAIZ / "resources/plugins/bitacora-registro/bitacora-admin.php").read_text(encoding="utf-8")
importador = ADMIN[ADMIN.index("function bitacora_importar_objetos_seed"):]
importador = importador[:importador.index("\n}\n")]
check("bitacora_tipo_por_color" in importador, "el importador de la semilla deriva el tipo del color")
por_color = {color: tipo for tipo, _c, color in reglas}
semilla = json.loads((RAIZ / "resources/plugins/bitacora-registro/datos/objetos-seed.json").read_text(encoding="utf-8"))
check(len(semilla) > 0, f"semilla parseada ({len(semilla)} objetos)")
sin_tipo = [o["id"] for o in semilla
            if not o.get("tipo") and not por_color.get(str(o.get("color", "")).lower())]
check(not sin_tipo, f"ningún objeto de la semilla se queda sin tipo (sin: {sin_tipo})")
PLANETARIAS = ("ngc40", "ngc6826", "ngc6905", "m27", "m57")
for slug in PLANETARIAS:
    o = next((x for x in semilla if x.get("id") == slug), None)
    tipo = o and (o.get("tipo") or por_color.get(str(o.get("color", "")).lower()))
    check(tipo == "planetaria", f"{slug} -> {tipo!r} (esperado 'planetaria')")

if fallos:
    print(f"\n{len(fallos)} fallo(s).")
    sys.exit(1)
print("\nTodo verde.")
