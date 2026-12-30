Fecha: 2026-12-20
Estado: medido (niebla y velo cumplen L0-L4, reproduce la predicción), pendiente del juicio del dueño en producción
Ticket #799 (deuda de #786, épica #590). Toca producción: `resources/js/bitacora-gaia-render.js`.
Enmienda a: `0059-el-difuso-con-mascara-se-pinta-como-luminancia.md` (su deuda: niebla y velo pasan a luminancia; las placas siguen en contraste, #822)
Nota (2026-12-30): donde este ADR cita el 0007 contra tener dos leyes, vale `0072-el-reflejo-solo-se-compensa-donde-la-pantalla-de-la-norma-lo-pide.md` (#857).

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

### Qué decide la corrida y qué no

La variante `ley` del arnés hace sobre el render de hoy el mismo cambio de texto que irá a
producción, y el render es determinista: `prediccion.txt` ya es el resultado. Los listones L0-L3 se
fijaron después de verlo (post-hoc). Por eso:

- **la corrida solo comprueba la implementación**: `--ley prod` tiene que reproducir
  `prediccion.txt` cifra a cifra y con el signo predicho;
- **la forma de la ley la fija L4**, un test de píxel contra la expresión cerrada, no el arnés:
  L0-L3 no separan la luminancia de un contraste con el objeto atenuado por `dim^k`, k de 0,6 a
  0,8 (ver «Casos malos»);
- **L0-L3 son aceptación de amplitud**: cuánto pierde la niebla frente a hoy a cada pupila. La
  puerta real es que el dueño acepte esas amplitudes al verlas en producción.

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

El velo comparte la rama y no se puede separar sin escribir la máscara. Sus filas juzgadas las
añade la enmienda «Filas de velo juzgables».

### Predicción

`--ley ley` → `validacion/799/prediccion.txt`. La corrida tras el cambio (`--ley prod` →
`validacion/799/resumen.txt`) debe reproducirla cifra a cifra. El arnés imprime todas las columnas
(los ÷hoy salen de la misma corrida con la variante `hoy`) y el veredicto sobre las cifras sin
redondear:

| Capa | Objeto | Equipo | G a pupila 5 → 2 → 1 mm | D/2÷D/5 | D/5÷hoy | D/2÷hoy |
|---|---|---|---|---|---|---|
| niebla | M11 | D 200 | 9,31 → 3,07 → 0,71 | 0,330 | 0,669 | 0,219 |
| niebla | M11 | D 400 | 6,98 → 1,30 → 0,00 | 0,186 | 0,693 | 0,236 |
| niebla | NGC 7789 | D 200 | 2,52 → 0,00 → 0,00 | 0,000 | 0,600 | — |
| niebla | NGC 7789 | D 400 | 0,00 → 0,00 → 0,00 | 0,000 | 0,536 | — |
| velo | M7 | M 80 | 0,98 → 0,02 → 0,00 | 0,022 | 0,717 | 0,151 |

(«—»: G de hoy a D/2 es 0. NGC 7789 D 400 da menos de 0,005 DN con las dos leyes.)

**Signo predicho por celda:** la ley baja G frente a hoy en todas las celdas con G_hoy > 0; ninguna
sube. También a D/5: con p = 5 mm, dim = (5/7)² = 0,51 atenúa cielo y objeto juntos, y en la curva
sRGB la misma razón F/Fcielo da menos DN sobre un fondo más oscuro.

Tests de la capa con la variante `ley` montada (comprobado en las revisiones limpias con una copia
del render en `$TMPDIR`; se repite al implementar): `test_niebla_abiertos`, `test_parche_niebla`,
`test_velo_espacial`, `test_h2_realimentacion`, `test_placa_ley_contraste_799` y
`test_glow_luminancia_780` (ya reescrito como L4) en verde. Con el render de hoy L4 da 9 rojos, uno
por pupila y flujo, todos en «sin máscara sigue la ley con su s».

### Casos malos (calculados antes de fijar los listones)

Todos con `--ley <caso>`; cada uno en su fichero de `validacion/799/` (`hoy.txt`, `doble.txt`, `contraste.txt`, `potencia_0.5.txt` a `potencia_0.9.txt`).

| Caso | Qué es | D/2÷D/5 M11 200 / 400 | D/5÷hoy M11 200 / M11 400 / NGC 7789 200 | D/2÷hoy M11 200 / 400 | Lo rechaza |
|---|---|---|---|---|---|
| `hoy` | contraste sin atenuar | 1,007 / 0,544 | 1 / 1 / 1 | 1 / 1 | L1, signo |
| `doble` | `F·dim` dentro de la ley | 0 / 0 | 0,359 / 0,395 / 0,276 | 0 / 0 | L0, L1, L2, L3 |
| `contraste` | contraste con el objeto atenuado (`F·dim`) y el cielo no | 0,224 / 0,136 | 0,574 / 0,594 / 0,500 | 0,128 / 0,149 | L3 |
| `potencia --k 0.6/0.7/0.8` | contraste con `F·dim^k` | 0,396-0,282 / 0,215-0,155 | 0,72-0,65 / 0,70-0,64 / 0,67-0,58 | 0,283-0,181 / 0,276-0,184 | solo L4 |

`contraste` es la ley errónea clásica. La familia `potencia` la generaliza: con k de 0,6 a 0,8 cae
dentro de L0-L3 (k 0,7 queda a ≤ 0,14 DN de la predicción) y k 0,5 y 0,9 salen por L1 (0,464) y L3
(0,143 / 0,159). Con
estos datos la amplitud no separa leyes de esa familia: solo L4 la rechaza, porque fija la
expresión píxel a píxel.

### Filas juzgadas

Las de niebla con G_hoy(D/5) ≥ 2 DN: M11 D 200, M11 D 400, NGC 7789 D 200 (3 filas). NGC 7789
D 400 da 0 DN con todas las leyes: no juzgable. L1 (razón) y L3 se juzgan solo donde hay señal a
D/2, G_hoy(D/2) ≥ 2 DN: M11 D 200 y D 400. NGC 7789 D 200 solo aporta L0, L2 y signo; con la ley de
hoy también pasa L1 (4,20 → 0 → 0), así que no separa leyes por la forma. Es frágil: 2,52 DN con la
ley, ×1,26 sobre el suelo de L0, y un DN de cuantización mueve su L2 en 0,24.

El velo de M7 da 1,36 DN hoy a D/5: por debajo de 2 DN la razón la decide la cuantización de
8 bits. Es informativo y no entra en el veredicto.
La enmienda «Filas de velo juzgables» (abajo) cambia esto: a la consulta real (mag 20) el velo
entra con tres filas.

Mínimo de celdas juzgadas: las 3 filas para L0/L2 y las 2 de M11 para L1/L3 (más las de velo de la
enmienda: las tres para L0/L2, M7 M 40 y M24 M 40 para la razón de L1 y L3). Si una corrida deja
menos (una fila por debajo de 2 DN donde se predijo por encima), la fila cuenta como fallo.

### Listones

Todos sobre las cifras sin redondear, tal como los evalúa el arnés.

- **L0 (fila juzgable):** G(D/5) con la ley ≥ 2 DN.
- **L1 (forma con la pupila):** G estrictamente decreciente de D/5 a D/2 y no creciente de D/2 a
  D/1; y en M11 D 200 y D 400, 0,05 ≤ G(D/2) / G(D/5) ≤ 0,40.
- **L2 (amplitud a pupila grande, suelo):** G(D/5) con la ley ≥ 0,50 × G(D/5) de hoy.
- **L3 (amplitud a pupila media, suelo):** en M11 D 200 y D 400, G(D/2) con la ley ≥ 0,18 ×
  G(D/2) de hoy. Hoy y la ley comparten en cada celda banda, mlim, núcleo y `s`: L3 mide cuánta
  amplitud quita la ley, no qué ley es.
- **L4 (expresión de la ley, píxel a píxel):** `scripts/test_glow_luminancia_780.js` con un píxel sin
  máscara y `perceptual`: su DN es `max(nivelFondo, codigoSRGB((Fcielo + F')·dim·T / F_blanco))` con
  `F' = realzarPerceptual(F·s, …, s)`, a pupila 5/2/1 mm y F = 0,3/3/30·Fcielo, con margen 10⁻³ DN;
  y sin `perceptual`, la ley de contraste de hoy. Rechaza toda la familia `potencia` (atenúa F en
  vez de sumar luminancias).
- **Implementación:** `--ley prod` reproduce `prediccion.txt` cifra a cifra (todo igual salvo la
  primera línea, que nombra la ley), y el signo por celda se cumple (columna «signo» del veredicto
  del arnés).

**Veredicto:** «ley adoptada» si L0-L4, la reproducción y el signo se cumplen en todas sus filas.
Si falla uno, se revierte el cambio de producción y la deuda sigue en #799 con lo medido.

Los umbrales 0,05 / 0,40 / 0,50 / 0,18 se eligieron **después** de ver la predicción y los casos
malos (post-hoc): aceptarlos es decisión del dueño. Margen con la predicción: L1 0,186 frente a
0,05 (×3,7) y 0,330 frente a 0,40 (×1,2); L2 0,600 frente a 0,50 (×1,2); L3 0,219 frente a 0,18
(×1,2). Margen con los casos malos que separan: L1 `hoy` 0,544 frente a 0,40 (×1,4); L2 `doble`
0,395 frente a 0,50 (×1,3); L3 `contraste` 0,149 frente a 0,18 (×1,2). `contraste` en NGC 7789
cae justo en el suelo de L2 (0,500): no la separa L2 sino L3.

L2 no es el 0,90 de 0059: allí el disco PS1 llegaba con `s = 1` y a D/5 la ley quedaba en
0,97-1,21 de hoy. Aquí F llega ya multiplicado por `s < 1` y la ley pone dim = 0,51 donde el
contraste no lo ponía; la predicción da 0,60-0,69. Que la niebla a D/5 pierda un tercio frente a
hoy es parte de lo que el dueño acepta o no en producción.

### Alternativas descartadas

- **Escribir la máscara de la niebla y el velo** (`difusoMask = 1`): `s = 1` y realce lineal, dos
  cambios a la vez, y se pierde el umbral H2c (ADR 0023). `--ley mascara` → `mascara.txt`:
  6,04 / 3,03 / 1,02 DN a D/5 en las tres filas juzgadas; rechazada por L2 (3/3), L0 (NGC 7789) y
  L3 (M11 D 200).
- **Seguir con la ley de contraste**: es el caso `hoy`, rechazado por L1 y el signo.
- **Atenuar solo el objeto** (`contraste`, `potencia`): no suma luminancias como la retina (ADR
  0007/0059); rechazado por L3 o L4.

### Puntos de CODING_STANDARDS § Prerregistros

- **Caso malo rechazado:** cuatro, calculados (tabla de arriba): `hoy` por L1 y signo, `doble` por
  L0-L3, `contraste` por L3, `potencia` k 0,6-0,8 solo por L4.
- **Potencia en todo el rango libre:** la ley no tiene parámetro libre. El caso malo sí (k): barrido
  en 0,5-0,9 con `--ley potencia`; el intervalo que L0-L3 no rechazan (0,6-0,8) lo cierra L4.
  Potencia limitada por los datos: 3 filas, 2 con señal a D/2.
- **Referencia no degenerada:** L1 divide por la celda D/5 de la misma fila; L2 y L3 dividen por
  la misma celda con la ley de hoy. Mínimo de celdas fijado en «Filas juzgadas».
- **Control nulo medido:** 0 DN entre dos pintadas de la escena sin capa (`hoy.txt`). Solo prueba
  que el render es determinista. El suelo de 2 DN no sale de ese control: es el de ADR 0059 (L0),
  por debajo del cual un DN de cuantización mueve la razón más de un 50 %.
- **Grados de libertad:** ninguno ajustado con estos datos; `NIEBLA_GANANCIA_ESTETICA` fija.
- **Forma separada de la amplitud:** L1 es razón (forma con la pupila); L2 y L3 son amplitud
  frente a hoy en la misma celda; L4 es la expresión. L1 sola mezcla banda, `s` y ley.
- **Signo predicho:** por celda, y en el veredicto.
- **Alcance:** SQM 21, T 0,9, AFOV 52°, D 200/400 mm, M11 y NGC 7789 para la niebla. El velo, en la
  enmienda «Filas de velo juzgables». El repintado de
  `ps1CapaGalaxias` no se mide. Placas fuera: test de no regresión y #822.
  **No medido:** `mlimNiebla` realimenta el cielo con la niebla (`cielo.veloSB` de 22,77 a 27,10
  mag/arcsec², del 0,4 % al 16,4 % de Fcielo; columnas veloSB y velo/Fcielo del diagnóstico), y la
  ley suma F encima: esa luz cuenta dos veces y sube el punto de trabajo de la curva sRGB. Pasa
  igual con la ley de hoy (H2, ADR 0022), las escenas con y sin capa comparten ese cielo y la
  predicción ya lo lleva; queda anotado, no se corrige aquí.
- **Controles del mismo régimen:** los dos son cúmulos abiertos del plano galáctico, con el campo
  de fondo que la niebla debe llevar.

### Invariantes (comprobados al implementar, ver «Resultado»)

- I1. `harness_halo_ab_779.js` y `harness_ley_difusa_786.js` dan el mismo `resumen.txt` (los
  píxeles con máscara no cambian).
- I2. `scripts/test_placa_ley_contraste_799.js` en verde (placas byte a byte).
- I3. `scripts/test_niebla_abiertos.js` en verde (banco de ADR 0022).
- I4. `scripts/test_glow_luminancia_780.js` (L4, reescrito en d5c5b14) en verde. No cubre
  `thetaDifusaArcmin`, `realceMax` ni estrellas: el cambio solo toca la condición de la rama.
- I5. `node scripts/bateria.js --rapida` en verde salvo `ESPERADOS`.

### Revisión

Primera revisión limpia (f7b4587; subagente con el commit, #799 y CODING_STANDARDS § Prerregistros).
Reprodujo la línea base. Huecos cerrados en 6db56a8: caso `contraste` sin calcular (→ L3); placas
sin ticket (→ #822); velo cambiado sin veredicto y repintado de `bitacora-ps1.js:2600` sin declarar;
control nulo sin fichero; cifras sin origen versionado y cabeceras editadas a mano; columna
D/2÷D/5 ausente; `perceptual` ambiguo; unidades del velo.

Segunda revisión limpia (6db56a8). Reprodujo todas las cifras byte a byte. Bloqueantes cerrados
aquí:

- B1, falso pase: `contraste` con `F·dim^k`, k 0,6-0,8, pasaba L0-L3 → `--ley potencia`
  versionado, L4 (test de píxel) en el veredicto, y L3 reescrito como amplitud;
- B2, umbrales post-hoc con el resultado ya conocido → «Qué decide la corrida» al principio;
  reproducción y signo dentro del veredicto.

No bloqueantes cerrados: redondeo (el veredicto es sin redondear), ÷hoy impresos por el arnés, fila
NGC 7789 marcada como frágil, máscara escrita como alternativa calculada, origen de la predicción
de los tests y de dim, reemplazo de variante que no encaja ahora falla, etiqueta «banda» precisada,
estado `prerregistro`, sección de alternativas. Índices (`docs/INDEX.md`, README del simulador): al
cerrar la corrida.

L4 entra en la regla: el test de píxel se escribe antes de tocar producción (rojo con el render de
hoy), y la corrida se hace después.

Tercera revisión limpia (d5c5b14): B1 y B2 cerrados, sin bloqueantes nuevos. L4 verde con la ley
candidata y rojo con hoy, `contraste` y `potencia` k 0,6-0,8. No bloqueantes cerrados: texto
viejo de «Predicción» e I4, `potencia_0.5.txt` y `potencia_0.9.txt` versionados, cómo se compara
la reproducción. Anotado: L4 no cubre `realceMax` (repintado de PS1) ni estrellas.

### Enmienda: filas de velo juzgables (20-12-2026, antes de correr la ley en ellas)

Motivo: el velo cambia en producción y no tenía fila juzgada (criterio «parcial» de #799). Se buscan
campos de velo que pasen el mismo listón de juzgabilidad que la niebla, sin tocar ningún umbral.

- **La consulta de producción es a mag 20, no `magConsultaGaia`.** `vistaGaia` pide
  `profundidadConsulta(D, T, M, true)` (`bitacora-gaia-render.js:1436`), que pasa por
  `ps1MagConsulta` (`bitacora-ps1.js:2442`): con la capa de galaxias PS1 encendida (por defecto) la
  consulta baja a `PS1.mascaraProf` = 20. El `fondo` cubre la banda (corte, mag], así que el velo
  crece con mag. La fila M 80 de arriba (mag 18,3) no medía el velo de producción.
- **Búsqueda, en orden** (todas con `rad = radioConsulta(52°·60/M)`):
  1. M24 (274,233 −18,483) a mag 18,3 / M 80 (78 155 filas) y mag 16,8 / M 40 (105 863): bajo el
     techo de 175 000 filas, sin `fondo`. Descartadas por la mag equivocada.
  2. M7 a M 40, mag 17,2 y luego mag 16,8: truncadas, corte G 15,09; 3,06 y 2,91 DN hoy a D/5.
     Descartadas por la mag equivocada (primera revisión limpia, B1).
  3. A mag 20, la consulta de producción: M7 M 80 (39 605 filas, corte 16,39, 71 celdas), M7 M 40
     (39 594, corte 15,09, 248 celdas), M24 M 40 (39 774, corte 15,72, 218 celdas). Fijadas en
     `scripts/fixtures/gaia/velo_{m7,m7_m40,m24_m40}_799.json` con `--desde <id> <respuesta>`.
     No se han probado otros campos.
- **Selección solo con la ley de hoy** (`--ley hoy` → `validacion/799/hoy.txt`), G a pupila 5 → 2 → 1 mm:

| Capa | Objeto | Equipo | G hoy | D/2÷D/5 |
|---|---|---|---|---|
| velo | M7 | M 80 | 3,17 → 1,78 → 0,15 | 0,561 |
| velo | M7 | M 40 | 4,36 → 2,37 → 0,23 | 0,543 |
| velo | M24 | M 40 | 3,66 → 2,43 → 1,00 | 0,663 |

  Las tres pasan G_hoy(D/5) ≥ 2 DN y entran en L0, L1 (monotonía), L2 y signo. M7 M 40 y M24 M 40
  pasan también G_hoy(D/2) ≥ 2 DN y entran en la razón de L1 (0,05-0,40) y en L3 (≥ 0,18·hoy), los
  mismos listones que M11, sin cambios. La ley candidata no se ha corrido en estas filas.
- **Caso malo:** la ley de hoy suspende en dos (razón 0,543 y 0,663 > 0,40) y en el signo en las tres.
  Las variantes `contraste`, `doble` y `potencia` no se corren en el velo (darían la cifra de la ley);
  se estiman con las razones de la niebla: `contraste` ≈ 0,57·hoy y `doble` ≈ 0,36·hoy a D/5, así
  que en el velo solo L2 (≥ 0,50) rechaza `doble`, y `contraste` no se separa de la ley aquí (sí en
  L4).
- **Cifras viejas de M 80:** las de mag 18,3 de arriba (1,36, 0,98, 0,717/0,151) salen del fixture
  anterior, ya sobrescrito: `git show 882b7b3:scripts/fixtures/gaia/velo_m7_799.json`.
- **Valor esperado y potencia, antes de correr:** con las razones de la niebla (D/5÷hoy 0,60-0,69,
  D/2÷hoy 0,22-0,24) y la de M7 M 80 con el fixture anterior (0,717 y 0,151):
  - L0: G_ley(D/5) ≈ 1,90-2,27 (M7 M 80), 2,62-3,13 (M7 M 40), 2,20-2,62 (M24 M 40). **M7 M 80 puede
    caer bajo 2 DN**: margen de −5 % a +14 %.
  - L1 razón: ≈ 0,543·(0,15-0,24)/(0,60-0,72) ≈ 0,11-0,22 y 0,663·… ≈ 0,14-0,27; margen holgado.
  - L3: D/2÷hoy ≈ 0,15-0,24 frente a 0,18: **puede fallar** en las dos filas de M 40. El extremo bajo
    (0,151) sale solo de la celda vieja de M 80 (0,14 → 0,02 DN, ruido); con la niebla sola (0,22-0,24)
    pasaría.
  - Es una estimación, no una corrida de la ley en estas filas.
- **D/1:** las celdas a pupila 1 mm de M7 (0,15 y 0,23 DN hoy) son ruido de cuantización, y la de M24
  (1,00 DN) queda bajo el suelo de 2 DN: el signo pasa con 0,00 pero ninguna de las tres prueba nada.
- **Alcance:** la pupila se cambia con la apertura (D 5M/2M/M) con un solo fixture por fila, el de la
  consulta a mag 20, que no depende de D. Mide el velo con la capa PS1 encendida; con ella apagada
  la consulta es `magConsultaGaia` y el velo, menor. El velo va en G sobre un cielo en V.
- **Mínimo de celdas:** las tres filas de velo cuentan como las de niebla: si una queda bajo 2 DN con
  la ley, falla L0.
- **Qué pasa si falla, decidido ahora:** rige la regla general de «Listones»: si una fila de velo
  falla un listón, el veredicto global sale «NO cumple» y **se revierte el cambio de producción entero**
  (niebla incluida), porque las dos capas comparten la rama. Separar sus leyes sería una decisión
  aparte, con ticket propio.
- **Reproducción tras la enmienda:** la salida del arnés cambió de formato (el veredicto nombra la
  capa) y suma filas. Procedimiento: `--ley ley` regenera `prediccion.txt`, `--ley prod` regenera
  `resumen.txt`, y deben coincidir salvo la primera línea. Las filas de niebla tienen que mantener las
  cifras de la versión anterior de `prediccion.txt`; solo cambian el formato y las filas de velo.

## Resultado

Cambio en `resources/js/bitacora-gaia-render.js` (`pintarFot`): la condición de la rama de luminancia
pasa a `(marcado || perceptual) && difuso > 0`; el `shortcut:` queda solo para las placas (#822).

- **Implementación:** `--ley prod` → `validacion/799/resumen.txt`, igual a `prediccion.txt` salvo la
  primera línea. Veredicto del arnés: «cumple L0-L3 y el signo» en las tres filas juzgadas.
- **L4:** `scripts/test_glow_luminancia_780.js` en verde (era rojo, 9 de 9, antes del cambio).
- **I1:** `harness_halo_ab_779.js` da la misma salida con y sin el cambio (los píxeles con máscara no
  se mueven); `harness_ley_difusa_786.js` reproduce `validacion/786/resumen.txt` byte a byte. El
  `validacion/779/resumen.txt` versionado ya no coincidía con el arnés antes de este cambio (fila 2
  de varias celdas, G 103,0 frente a 44,8): deriva previa, no de 0064; se deja para quien rehaga 779.
- **I2, I3:** `test_placa_ley_contraste_799` y `test_niebla_abiertos` en verde; también
  `test_parche_niebla`, `test_velo_espacial` y `test_h2_realimentacion`.
- **Amplitud que juzga el dueño** (antes de la enmienda del velo): la niebla a D/5 queda en 0,60-0,69 de hoy y a D/2 en 0,22-0,24;
  el velo de M7 (no juzgado) en 0,72 a D/5.

### Resultado de la enmienda del velo (21-12-2026)

`--ley ley` → `prediccion.txt`, `--ley prod` → `resumen.txt`: iguales salvo la primera línea. Las filas
de niebla mantienen las cifras de la versión anterior de `prediccion.txt`. Veredicto del arnés:
«cumple L0-L3 y el signo» en las seis filas juzgadas.

| Capa | Objeto | Equipo | G con la ley, pupila 5 → 2 → 1 mm | D/2÷D/5 | D/5÷hoy | D/2÷hoy |
|---|---|---|---|---|---|---|
| velo | M7 | M 80 | 2,62 → 0,57 → 0,00 | 0,216 | 0,825 | 0,318 |
| velo | M7 | M 40 | 3,80 → 0,99 → 0,02 | 0,261 | 0,871 | 0,418 |
| velo | M24 | M 40 | 2,70 → 0,64 → 0,09 | 0,237 | 0,736 | 0,263 |

- L0 en M7 M 80, el riesgo declarado, pasa con 2,62 DN (×1,31). D/5÷hoy 0,74-0,87 queda por encima
  del rango estimado (0,60-0,72): la estimación venía de la niebla y del fixture viejo.
- L3 pasa en las dos filas de M 40 (0,418 y 0,263 frente a 0,18).
- Casos malos regenerados con el formato nuevo: `doble`, `contraste`, `mascara` y `potencia` k 0,5, 0,8
  y 0,9 salen «NO cumple»; `potencia` k 0,6 y 0,7 pasan L0-L3, como estaba previsto, y los rechaza L4.
- **Amplitud que juzga el dueño:** el velo a D/5 queda en 0,74-0,87 de hoy y a D/2 en 0,26-0,42.
