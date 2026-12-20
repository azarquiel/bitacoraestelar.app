Fecha: 2026-12-20
Estado: prerregistro revisado (f7b4587), pendiente de la corrida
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
pupila 5/2/1 mm). Anclar su flujo y medir su forma frente a la pupila es #822.

Niebla y velo sí traen F absoluto por arcsec², las unidades de `Fcielo = 10^(−0,4·sqm)` de
`ctxFotometrico`. La niebla lo trae en V (`magVGaia`); el velo, en G sobre un cielo en V, sin la
corrección G−V (así viene de ADR 0014/0029; no se toca aquí).

### Arnés y línea base

`node scripts/harness_niebla_velo_799.js --ley <l>` monta las dos capas con las funciones de
producción (ADR 0008), sin estrellas, SQM 21, T 0,9, AFOV 52°, lienzo 400 px. `--ley` elige la
ley con una variante del render montada en el propio arnés, que cambia solo la rama de luminancia
de `pintarFot` (como `spike_786_casos.js`). G = DN de la escena con la capa − DN de la misma
escena sin ella (mismo objeto `cielo`, mismo `veloSB`), media en la zona de la capa.

- Niebla: los dos positivos del banco de ADR 0022, M11 (R 7′) y NGC 7789 (R 8′), con sus filas
  pineadas (`scripts/fixtures/gaia/niebla_<id>.csv`, hasta G 20). Cadena de `vistaGaia`:
  `magLimite` → `mlimNiebla` → `nieblaCampo` → `pintarFot` con su θ de juicio. Zona: disco de
  radio min(0,8·R, 0,45·lado). D 200/400 mm a M = D/5, D/2, D/1.
- Velo: M7 a M 80, con el `fondo` real que devuelve `gaia_proxy.php` a la consulta que haría
  producción (rad = `radioConsulta(39′)` = 0,468°, mag = `magConsultaGaia(400, 0,9, 80)` = 18,3;
  truncada: corte G 16,39, 71 celdas de 1/8°), pineado en `scripts/fixtures/gaia/velo_m7_799.json`.
  El velo solo existe con la consulta truncada, así que el campo se fija y la pupila se cambia
  con la apertura: D 400/160/80. Zona: píxeles con depósito.

Línea base, ley de hoy (`--ley hoy` → `validacion/799/hoy.txt`):

| Capa | Objeto | Equipo | G a pupila 5 → 2 → 1 mm | D/2÷D/5 |
|---|---|---|---|---|
| niebla | M11 | D 200 | 13,91 → 14,01 → 7,43 | 1,007 |
| niebla | M11 | D 400 | 10,08 → 5,49 → 0,00 | 0,544 |
| niebla | NGC 7789 | D 200 | 4,20 → 0,00 → 0,00 | 0 |
| niebla | NGC 7789 | D 400 | 0,00 → 0,00 → 0,00 | — |
| velo | M7 | M 80 | 1,36 → 0,14 → 0,00 | 0,103 |

Hoy la niebla ya baja con la pupila, pero no por la ley: la banda (mlim + colaGlowMag, 20] se
estrecha con el aumento y `visibilidadDifusa` corta cuando F/Fcielo < Cmin, que crece al
oscurecerse el cielo. El bloque «diagnóstico» de `hoy.txt` lo da por celda: la banda trae de
1 632 a 24 829 filas (nunca vacía; las filas llegan a G 20); F/Fcielo va de 0,010 a 0,486 y Cmin
de 0,140 a 0,404; los ceros son celdas con F/Fcielo muy por debajo de Cmin (`s = 0`). M11 a D 200
de 5 a 2 mm no baja (14,01 frente a 13,91): F/Fcielo pasa de 0,49 a 0,31 y Cmin de 0,20 a 0,29.

Control nulo (mismo fichero): dos pintadas de la escena sin capa difieren en 0 DN como máximo; el
render es determinista y toda G ≠ 0 es de la capa.

## Decisión (prerregistro)

### Ley

La condición de la rama de luminancia de `pintarFot` pasa de `marcado` a `marcado || perceptual`,
con el `perceptual` local de `pintarFot` (`!!o.perceptual && FOT.GAMMA_PERCEPTUAL !== 1`): con
cielo calibrado y realce activo, todo difuso se pinta como luminancia sumada a la del cielo, tenga
máscara o no. Para los píxeles sin máscara nada más cambia:

- `s = visibilidadDifusa(F, Fcielo·Cmin)` sigue multiplicando a F (el umbral H2c a la escala de
  juicio de ADR 0023 se conserva) y `realzarPerceptual` sigue recibiendo `s`, como hoy. No se
  escribe la máscara: marcar forzaría `s = 1` y cambiaría el realce, dos cambios a la vez;
- sin constante nueva (ADR 0004). `FOT.NIEBLA_GANANCIA_ESTETICA` (1,0) multiplica el flujo de la
  niebla antes de la ley y se queda como está: no se ajusta con estos datos;
- sin `perceptual` (placas, `renderPlaca`; o gamma 1 desde la consola) la ley de contraste sigue.

Llegan a esa rama sin máscara y con F > 0:

- niebla y velo desde `vistaGaia` (`bitacora-gaia-render.js`, llamada a `pintarFot` tras
  `veloEspacial`): lo que mide el arnés. PS1 y cúmulo marcan todo lo que depositan;
- la misma niebla y el mismo velo cuando `ps1CapaGalaxias` repinta el `difuso` entero con
  `cieloParche` (`bitacora-ps1.js:2600`, solo en campos con galaxia PS1): esa llamada no pasa
  `thNiebla`, así que su umbral cae en `C_MAG` (bug H1 previo, ADR 0023) y lleva `realceMax`. Con
  este cambio esa niebla también pasa a luminancia. **No se mide aquí.**

El velo cambia en producción sin veredicto propio (ver «Filas juzgadas»): comparte la rama y no
se puede separar sin escribir la máscara.

### Predicción

`--ley ley` → `validacion/799/prediccion.txt` (variante con la condición cambiada sobre el render
de hoy). La corrida tras el cambio (`--ley prod` → `validacion/799/resumen.txt`) debe
reproducirla cifra a cifra:

| Capa | Objeto | Equipo | G a pupila 5 → 2 → 1 mm | D/2÷D/5 | D/5 ÷ hoy | D/2 ÷ hoy |
|---|---|---|---|---|---|---|
| niebla | M11 | D 200 | 9,31 → 3,07 → 0,71 | 0,330 | 0,67 | 0,219 |
| niebla | M11 | D 400 | 6,98 → 1,30 → 0,00 | 0,186 | 0,69 | 0,237 |
| niebla | NGC 7789 | D 200 | 2,52 → 0,00 → 0,00 | 0 | 0,60 | — |
| niebla | NGC 7789 | D 400 | 0,00 → 0,00 → 0,00 | — | — | — |
| velo | M7 | M 80 | 0,98 → 0,02 → 0,00 | 0,022 | 0,72 | 0,14 |

**Signo predicho por celda:** la ley baja G frente a hoy en todas las celdas con G_hoy > 0; ninguna
sube. También a D/5: con p = 5 mm, dim = 0,51 atenúa cielo y objeto juntos, y en la curva sRGB la
misma razón F/Fcielo da menos DN sobre un fondo más oscuro.

Con esa ley los tests de la capa siguen en verde salvo el esperado: `test_niebla_abiertos`
(banco de ADR 0022), `test_parche_niebla`, `test_velo_espacial`, `test_h2_realimentacion` y
`test_placa_ley_contraste_799` pasan; `test_glow_luminancia_780` falla en «sin máscara sin
cambio», que es justo lo que este ADR cambia.

### Casos malos (calculados antes de fijar los listones)

| Caso (`--ley`, fichero) | Qué es | D/2÷D/5 M11 200 / 400 | D/5 ÷ hoy M11 200 / M11 400 / NGC 7789 200 | D/2 ÷ hoy M11 200 / 400 |
|---|---|---|---|---|
| `hoy`, `hoy.txt` | contraste sin atenuar | 1,007 / 0,544 | 1 / 1 / 1 | 1 / 1 |
| `doble`, `doble.txt` | `F·dim` dentro de la ley | 0 / 0 | 0,36 / 0,39 / 0,28 | 0 / 0 |
| `contraste`, `contraste.txt` | contraste con el objeto atenuado (`F·dim`) y el cielo no | 0,224 / 0,136 | 0,57 / 0,59 / 0,50 | 0,128 / 0,149 |

`contraste` es la ley errónea clásica: atenúa el objeto con la pupila pero deja el cielo pintado
en su nivel. La revisión limpia de f7b4587 la marcó sin calcular; calculada, pasaba L0-L2 tal
como estaban, y por eso entra L3.

### Filas juzgadas

Las de niebla con G_hoy(D/5) ≥ 2 DN: M11 D 200, M11 D 400, NGC 7789 D 200 (3 filas). NGC 7789
D 400 da 0 DN con todas las leyes: no juzgable. L1 (razón) y L3 se juzgan solo donde hay señal a
D/2, G_hoy(D/2) ≥ 2 DN: M11 D 200 y D 400. NGC 7789 D 200 solo aporta L0 y L2; con la ley de hoy
también pasa L1 (4,20 → 0 → 0), así que no separa leyes por la forma.

El velo de M7 da 1,36 DN hoy a D/5: por debajo de 2 DN la razón la decide la cuantización de
8 bits. Es informativo y no entra en el veredicto.

Mínimo de celdas juzgadas: las 3 filas para L0/L2 y las 2 de M11 para L1/L3. Si una corrida deja
menos (una fila por debajo de 2 DN donde se predijo por encima), la fila cuenta como fallo.

### Listones

- **L0 (fila juzgable):** G(D/5) con la ley ≥ 2 DN.
- **L1 (forma):** G estrictamente decreciente de D/5 a D/2 y no creciente de D/2 a D/1; y en M11
  D 200 y D 400, 0,05 ≤ G(D/2) / G(D/5) ≤ 0,40. Rechaza hoy (1,007 y 0,544) y la doble atenuación
  (0).
- **L2 (amplitud a pupila grande, suelo):** G(D/5) con la ley ≥ 0,50 × G(D/5) de hoy. Rechaza la
  doble atenuación (0,28-0,39).
- **L3 (amplitud a pupila media, suelo):** en M11 D 200 y D 400, G(D/2) con la ley ≥ 0,18 ×
  G(D/2) de hoy. Rechaza `contraste` (0,128 y 0,149) y la doble atenuación (0). Compara la ley con
  hoy en la misma celda, con la misma banda y el mismo `s`: lo que queda es la ley.

**Veredicto:** «ley adoptada» si L0, L1, L2 y L3 se cumplen en todas sus filas. Si falla una, se
revierte el cambio de producción y la deuda sigue en #799 con lo medido.

Los umbrales 0,05 / 0,40 / 0,50 / 0,18 se eligieron **después** de ver la predicción y los casos
malos (post-hoc): aceptarlos es decisión del dueño. Margen con la predicción: L1 0,186 frente a
0,05 (×3,7) y 0,330 frente a 0,40 (×1,2); L2 0,60 frente a 0,50 (×1,2); L3 0,219 frente a 0,18
(×1,2). Margen con los casos malos: L1 0,544 frente a 0,40; L2 0,39 frente a 0,50 (×1,3); L3
0,149 frente a 0,18 (×1,2). `contraste` queda separada solo por L3 y con ×1,2 a cada lado: es el
límite de potencia de estos datos.

L2 no es el 0,90 de 0059: allí el disco PS1 llegaba con `s = 1` y a D/5 la ley quedaba en
0,97-1,21 de hoy. Aquí F llega ya multiplicado por `s < 1` y la ley pone dim = 0,51 donde el
contraste no lo ponía; la predicción da 0,60-0,69. Que la niebla a D/5 pierda un tercio frente a
hoy es parte de lo que el dueño acepta o no en producción.

### Puntos de CODING_STANDARDS § Prerregistros

- **Caso malo rechazado:** tres, calculados (tabla de arriba). Hoy: L1 en 2/2 filas. Doble
  atenuación: L1 2/2, L2 3/3, L3 2/2, L0 en NGC 7789 (1,16 DN). `contraste`: L3 2/2.
- **Potencia en todo el rango libre:** la ley no tiene parámetro libre; no hay intervalo que
  barrer. Potencia limitada por los datos: 3 filas, 2 con señal a D/2; el veredicto es unánime.
- **Referencia no degenerada:** L1 divide por la celda D/5 de la misma fila; L2 y L3 dividen por
  la misma celda con la ley de hoy. Mínimo de celdas fijado en «Filas juzgadas».
- **Control nulo medido:** 0 DN entre dos pintadas de la escena sin capa (`hoy.txt`). El suelo de
  2 DN no sale de ese control (el render no tiene ruido): es el mismo que en ADR 0059, por debajo
  del cual un DN de cuantización mueve la razón más de un 50 %.
- **Grados de libertad:** ninguno ajustado con estos datos; `NIEBLA_GANANCIA_ESTETICA` fija.
- **Forma separada de la amplitud:** L1 es razón (forma con la pupila); L2 y L3 son amplitud
  frente a hoy en la misma celda. L1 en solitario mezcla banda, `s` y ley; L3 los separa porque
  hoy y la ley comparten banda, mlim, núcleo y `s` en cada celda.
- **Signo predicho:** por celda, arriba.
- **Alcance:** SQM 21, T 0,9, AFOV 52°, D 200/400 mm, M11 y NGC 7789 para la niebla. El velo no se
  juzga (un solo campo real, por debajo de 2 DN) y cambia igual en producción. El repintado de
  `ps1CapaGalaxias` no se mide. Placas fuera: test de no regresión y #822.
  **No medido:** `mlimNiebla` realimenta el cielo con la niebla (`cielo.veloSB` de 22,77 a 27,10
  mag/arcsec², del 0,4 % al 16,4 % de Fcielo; columnas veloSB y velo/Fcielo del diagnóstico), y la
  ley suma F encima: esa luz cuenta dos veces y sube el punto de trabajo de la curva sRGB. Pasa
  igual con la ley de hoy (H2, ADR 0022), las escenas con y sin capa comparten ese cielo y la
  predicción ya lo lleva; queda anotado, no se corrige aquí.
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

### Revisión

Revisión limpia de f7b4587 (subagente con el commit, #799 y CODING_STANDARDS § Prerregistros).
Reprodujo la línea base cifra a cifra. Huecos cerrados en este commit:

- caso malo `contraste` sin calcular → calculado, y L3 para rechazarlo;
- placas sin ticket → #822;
- velo cambiado sin veredicto y repintado de `bitacora-ps1.js:2600` → declarados en «Ley» y «Alcance»;
- control nulo sin fichero → medido en el arnés;
- cifras sin origen versionado (diagnóstico, veloSB, predicción y casos malos de copias sin
  versionar, cabeceras editadas a mano) → todas las imprime el arnés con `--ley`;
- columna juzgada (D/2÷D/5) ausente en las salidas → impresa;
- `perceptual` ambiguo y unidades del velo → precisados.

L3 cambia la regla: segunda revisión limpia antes de correr.
