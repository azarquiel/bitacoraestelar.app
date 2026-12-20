Fecha: 2026-12-20
Estado: prerregistro (pendiente de revisión limpia antes de la corrida)
Ticket #799 (deuda de #786, épica #590). Toca producción: `resources/js/bitacora-gaia-render.js`.

# 0064 · Prerregistro: la niebla sub-mlim y el exceso del velo se pintan como luminancia

## Contexto

ADR 0059 (#786) pintó como luminancia sumada a la del cielo todo difuso con máscara
(`difusoMask ≥ 0`: PS1 y glow del globular):

    DN = codigoSRGB((Fcielo + F)·dim·T / F_blanco)

Quedaron con la ley de contraste (ADR 0007) tres capas sin máscara (`t = −1`): placas, niebla
sub-mlim (`nieblaCampo`, ADR 0022) y exceso del velo espacial (`veloEspacial`, ADR 0029). Es la
deuda #799, con el comentario `shortcut:` de `pintarFot`.

Las placas no entran aquí: su flujo sale de la luma de DSS (`flujoDePlaca`), no de un catálogo,
y la ley necesita F absoluto. Se fija solo que no cambian: `scripts/test_placa_ley_contraste_799.js`
(`renderPlaca` de punta a punta frente a la ley de contraste cerrada, 256/256 píxeles iguales a
pupila 5/2/1 mm). Anclar su flujo es otro ticket.

Niebla y velo sí traen F absoluto: flujo de estrellas G/V = 0 por arcsec², las mismas unidades
que `Fcielo = 10^(−0,4·sqm)` de `ctxFotometrico`.

### Arnés y línea base

`node scripts/harness_niebla_velo_799.js` monta las dos capas con las funciones de producción
(ADR 0008), sin estrellas, SQM 21, T 0,9, AFOV 52°, lienzo 400 px. G = DN de la escena con la
capa − DN de la misma escena sin ella (mismo objeto `cielo`, mismo `veloSB`), media en la zona
de la capa.

- Niebla: los dos positivos del banco de ADR 0022, M11 (R 7′) y NGC 7789 (R 8′), con sus filas
  pineadas (`scripts/fixtures/gaia/niebla_<id>.csv`, hasta G 20). Cadena de `vistaGaia`:
  `magLimite` → `mlimNiebla` → `nieblaCampo` → `pintarFot` con su θ de juicio. Zona: disco de
  radio min(0,8·R, 0,45·lado). D 200/400 mm a M = D/5, D/2, D/1.
- Velo: M7 a M 80, con el `fondo` real que devuelve `gaia_proxy.php` a la consulta que haría
  producción (rad = `radioConsulta(39′)` = 0,468°, mag = `magConsultaGaia(400, 0,9, 80)` = 18,3;
  truncada: corte G 16,39, 71 celdas de 1/8°), pineado en `scripts/fixtures/gaia/velo_m7_799.json`.
  El velo solo existe con la consulta truncada, así que el campo se fija y la pupila se cambia
  con la apertura: D 400/160/80. Zona: píxeles con depósito.

Línea base, ley de hoy (`validacion/799/hoy.txt`):

| Capa | Objeto | Equipo | G a pupila 5 → 2 → 1 mm |
|---|---|---|---|
| niebla | M11 | D 200 | 13,91 → 14,01 → 7,43 |
| niebla | M11 | D 400 | 10,08 → 5,49 → 0,00 |
| niebla | NGC 7789 | D 200 | 4,20 → 0,00 → 0,00 |
| niebla | NGC 7789 | D 400 | 0,00 → 0,00 → 0,00 |
| velo | M7 | M 80 | 1,36 → 0,14 → 0,00 |

Hoy la niebla ya baja con la pupila, pero no por la ley: la banda (mlim + cola, ∞) se estrecha
con el aumento y `visibilidadDifusa` corta cuando F/Fcielo < Cmin, que crece al oscurecerse el
cielo. Los ceros son `s = 0` (F/Fcielo de 0,01 a 0,22 con Cmin de 0,23 a 0,40), no banda vacía:
las filas llegan a G 20 y la banda trae de 3 750 a 26 600 estrellas en todas las celdas. M11 a
D 200 de 5 a 2 mm no baja (14,01 frente a 13,91): el contraste se mantiene y la banda casi no
cambia.

## Decisión (prerregistro)

### Ley

La condición de la rama de luminancia de `pintarFot` pasa de `marcado` a `marcado || perceptual`:
con cielo calibrado, todo difuso se pinta como luminancia sumada a la del cielo, tenga máscara o
no. Para los píxeles sin máscara nada más cambia:

- `s = visibilidadDifusa(F, Fcielo·Cmin)` sigue multiplicando a F (el umbral H2c a la escala de
  juicio de ADR 0023 se conserva) y `realzarPerceptual` sigue recibiendo `s`, como hoy. No se
  escribe la máscara: marcar forzaría `s = 1` y cambiaría el realce, dos cambios a la vez;
- sin constante nueva (ADR 0004). `FOT.NIEBLA_GANANCIA_ESTETICA` multiplica el flujo de la niebla
  antes de la ley y se queda como está: no se ajusta con estos datos;
- solo con `o.perceptual`: placas (`renderPlaca`, sin `perceptual`) iguales byte a byte.

En producción los únicos píxeles sin máscara con F > 0 que llegan a `pintarFot` con `perceptual`
son niebla y velo (comentario de `vistaGaia`: «La niebla es la única capa difusa sin máscara
propia»; el velo tampoco marca; PS1 y cúmulo marcan todo lo que depositan).

### Predicción

Copia no versionada de `bitacora-gaia-render.js` con la condición cambiada, mismo arnés (el
resultado versionado será la corrida tras el cambio, `validacion/799/resumen.txt`, que debe
reproducirla cifra a cifra):

| Capa | Objeto | Equipo | G a pupila 5 → 2 → 1 mm | D/2 ÷ D/5 | D/5 ley ÷ hoy |
|---|---|---|---|---|---|
| niebla | M11 | D 200 | 9,31 → 3,07 → 0,71 | 0,33 | 0,67 |
| niebla | M11 | D 400 | 6,98 → 1,30 → 0,00 | 0,19 | 0,69 |
| niebla | NGC 7789 | D 200 | 2,52 → 0,00 → 0,00 | 0 | 0,60 |
| niebla | NGC 7789 | D 400 | 0,00 → 0,00 → 0,00 | — | — |
| velo | M7 | M 80 | 0,98 → 0,02 → 0,00 | 0,02 | 0,72 |

**Signo predicho por celda:** la ley baja G frente a hoy en todas las celdas con G_hoy > 0
(también a D/5: p_salida 5 mm da dim = 0,51, y la ley lleva dim dentro). Ninguna sube.

Con esa ley los tests de la capa siguen en verde salvo el esperado: `test_niebla_abiertos`
(banco de ADR 0022), `test_parche_niebla`, `test_velo_espacial`, `test_h2_realimentacion` y
`test_placa_ley_contraste_799` pasan; `test_glow_luminancia_780` falla en «sin máscara sin
cambio», que es justo lo que este ADR cambia.

### Casos malos (calculados antes de fijar los listones)

| Caso | Qué es | D/2 ÷ D/5 (M11 200 / 400) | D/5 caso ÷ hoy (M11 200, M11 400, NGC 7789 200) |
|---|---|---|---|
| Ley de hoy (`validacion/799/hoy.txt`) | contraste | 1,007 / 0,545 | 1 / 1 / 1 |
| Doble atenuación (`validacion/799/doble.txt`) | `F·dim` dentro de la ley | 0 / 0 | 0,36 / 0,39 / 0,28 |

### Filas juzgadas

Las de niebla con G_hoy(D/5) ≥ 2 DN: M11 D 200, M11 D 400, NGC 7789 D 200 (3 filas). NGC 7789
D 400 da 0 DN con todas las leyes: no juzgable. El velo de M7 da 1,36 DN hoy a D/5: por debajo de
2 DN la razón la decide la cuantización de 8 bits, así que es informativo; cambia con la ley
porque comparte la rama, y se informa su cifra.

### Listones

- **L0 (fila juzgable):** G(D/5) con la ley ≥ 2 DN. Si no, la fila cuenta como fallo.
- **L1 (forma):** G estrictamente decreciente de D/5 a D/2 y no creciente de D/2 a D/1; y, en las
  filas con G_hoy(D/2) ≥ 2 DN (M11 D 200 y D 400), 0,05 ≤ G(D/2) / G(D/5) ≤ 0,40. Rechaza hoy
  (1,007 y 0,545) y la doble atenuación (0).
- **L2 (amplitud a pupila grande, suelo):** G(D/5) con la ley ≥ 0,50 × G(D/5) de hoy. Rechaza la
  doble atenuación (0,28-0,39).

**Veredicto:** «ley adoptada» si L0, L1 y L2 se cumplen en las 3 filas juzgadas. Si falla una, se
revierte el cambio de producción y la deuda sigue en #799 con lo medido.

Los umbrales 0,05 / 0,40 / 0,50 se eligieron **después** de ver la predicción y los casos malos
(post-hoc): aceptarlos es decisión del dueño. Margen con la predicción: L1 0,19 frente a 0,05
(×3,8) y 0,33 frente a 0,40 (×1,2); L2 0,60 frente a 0,50 (×1,2). Margen con los casos malos: L1
0,545 frente a 0,40 y 0 frente a 0,05; L2 0,39 frente a 0,50.

L2 no es el 0,90 de 0059: allí el disco PS1 llegaba con `s = 1` y a D/5 la ley quedaba en
0,97-1,21 de hoy. Aquí F llega ya multiplicado por `s < 1` y la ley pone dim = 0,51 donde el
contraste no lo ponía; la predicción da 0,60-0,69. Que la niebla a D/5 pierda un tercio frente a
hoy es parte de lo que el dueño acepta o no en producción.

### Puntos de CODING_STANDARDS § Prerregistros

- **Caso malo rechazado:** tabla de arriba; hoy lo rechaza L1 (2/2 filas), la doble atenuación L1
  (2/2) y L2 (3/3), y L0 en NGC 7789 (1,16 DN).
- **Potencia en todo el rango libre:** la ley no tiene parámetro libre; no hay intervalo que
  barrer. Potencia limitada por los datos: 3 filas y 2 con razón; el veredicto es unánime, sin
  margen para una fila fallida.
- **Referencia no degenerada:** L1 divide por la celda D/5 de la misma fila y juzga D/2 y D/1.
- **Grados de libertad:** ninguno ajustado con estos datos; `NIEBLA_GANANCIA_ESTETICA` fija.
- **Forma separada de la amplitud:** L1 es razón (forma con la pupila); L2 es amplitud a D/5.
  Banda y ley van separadas porque hoy y la ley se miden en las mismas celdas, con la misma banda,
  el mismo mlim y el mismo núcleo: la diferencia entre las dos es solo la ley.
- **Signo predicho:** escrito por celda arriba.
- **Alcance:** SQM 21, T 0,9, AFOV 52°, D 200/400 mm, M11 y NGC 7789 para la niebla. El velo no se
  juzga (un solo campo real, por debajo de 2 DN). Placas fuera: solo el test de no regresión.
  **No medido:** `mlimNiebla` realimenta el cielo con la niebla (`cielo.veloSB`, de 22,8 a
  27,1 mag/arcsec² en estas celdas, del 0,3 % al 20 % de Fcielo), y la ley suma F encima: esa luz
  cuenta dos veces. Pasa igual con la ley de hoy (H2, ADR 0022) y las escenas con y sin capa
  comparten ese cielo; queda anotado, no se corrige aquí.
- **Controles del mismo régimen:** los dos son cúmulos abiertos del plano galáctico, con el campo
  de fondo que la niebla debe llevar.

### Invariantes (se comprueban al implementar)

- I1. `harness_halo_ab_779.js` y `harness_ley_difusa_786.js` dan el mismo `resumen.txt` (los
  píxeles con máscara no cambian).
- I2. `scripts/test_placa_ley_contraste_799.js` en verde (placas byte a byte).
- I3. `scripts/test_niebla_abiertos.js` en verde (banco de ADR 0022).
- I4. `scripts/test_glow_luminancia_780.js` cambia «sin máscara sin cambio» por «sin máscara,
  luminancia con `perceptual`» citando este ADR, y añade el caso sin `perceptual` sin cambio.
- I5. `node scripts/bateria.js --rapida` en verde salvo `ESPERADOS`.

## Consecuencias

Si se adopta, `pintarFot` tiene una sola ley con cielo calibrado y el `shortcut:` queda solo
para las placas. Si no, se revierte y #799 sigue con estas cifras.
