# Dónde cae el cruce de Crumey en las galaxias del banco (#346)

**Pregunta.** El render juzga cada píxel de una galaxia contra un único umbral,
calculado con el tamaño de la galaxia entera (`ps1PintarParche`). Crumey (2014,
§3.1, Fig. 12) juzga de otra forma: traza el brillo superficial medio encerrado
frente al área encerrada y toma como borde visible el punto donde esa curva
cruza la curva umbral, que depende del área (Ec. 60 a ojo desnudo, Ec. 84 con
telescopio). ¿Cuánto se separan los dos bordes?

**Predicción del ticket.** En una galaxia grande y difusa el umbral por radio
es más estricto en el borde, y el halo se corta antes de donde se pinta hoy.

**Resultado, con una reserva.** Medido el 2026-12-22 con
`node scripts/harness_cruce_crumey.js`.

- El umbral de Crumey para el área del borde de hoy **es más estricto** que el
  de producción en las diez filas: entre 0,30 y 0,49 mag.
- Aplicado al píxel (brillo local contra el umbral de su área encerrada), el
  borde cae **antes**: entre un 9 % y un 24 % más adentro. La predicción se
  cumple en esta lectura.
- Con el método de Crumey tal cual (brillo medio encerrado), el cruce cae
  **después**: entre un 41 % y un 106 % más afuera, y en M104 todo el modelo
  queda por encima del umbral.
- **Reserva:** la curva umbral y las rutinas de cruce pasan todas las anclas
  declaradas (sección 1) y el harness ya no aborta. Pero la tabla del banco
  usa el Sérsic del catálogo, que para M33 es 0,19–0,24 mag más débil que las
  isofotas medidas: sus radios absolutos dependen de ese perfil.

- **Borde que pinta el render (sección 4):** medido sobre el parche de PS1
  por el camino de producción, con la fracción 0,5 sale entre un 26 % y un
  57 % más adentro que el del Sérsic liso. El cruce de Crumey por media
  encerrada (calculado sobre el Sérsic, no sobre la imagen) cae más afuera
  que el borde pintado con las tres fracciones; el cruce local solo con
  0,5 y 0,75: con 0,25 el borde pintado lo supera en tres filas. Seis de
  las ocho filas no dan un borde limpio: el borde se da como intervalo entre
  las fracciones 0,25 y 0,75. Con el criterio 3 reescrito por el dueño el
  2026-12-22 (después de la medida) queda cumplido; con la regla declarada
  antes de medir era parcial.

Ninguna línea de producción cambia: el harness importa el render y el modelo de
Sérsic y solo los lee.

## Cómo se ejecuta

- `node scripts/harness_cruce_crumey.js`: anclas, M33, banco y borde del parche
  de PS1 pintado (sección 4). Sale con código 0; abortaría con 1 si un listón no pasara.
- `node scripts/harness_cruce_crumey.js --sin-ancla`: mide el banco aunque un
  listón no pase.
- `node scripts/harness_cruce_crumey.js --controles`: igual, pero se para
  tras los dos controles del medidor y no pinta ninguna imagen.
- `node scripts/harness_cruce_crumey.js --curva "NGC 5457" 60`: las dos curvas
  de una galaxia, punto a punto, y su cruce.

Sin red ni dependencias. Reutiliza las ecuaciones de `scripts/harness_crumey.js`
(#339). El brillo encerrado sale de integrar `ps1FlujoModelo` de producción.

Anclas de la curva umbral, que pasan:

| Comprobación | Dónde | Tolerancia |
|---|---|---:|
| Autotest completo de #339 | `harness_crumey.js` | la suya |
| µlim = 22,43 en el radio 18,7′ (cielo 21,83, F = 1,378) | §3.1 | 0,01 |
| Asíntota horizontal 24,59 | §3.1 | 0,01 |
| Asíntota de Riccò 6,59 | §3.1 | 0,01 |

Las anclas de M33 y de la rama con telescopio se declararon antes de medir en
`prerregistro_ancla_m33_isofotas.md`. Salida de la corrida:
`simulador_ocular/docs/validacion/cruce_crumey_346.txt`.

## 1. M33 a ojo desnudo sobre isofotas medidas

Perfil: de Vaucouleurs 1959 (ApJ 130, 728, Tabla 2), 17 isofotas en B.
Fichero `isofotas_m33_devaucouleurs1959.csv`. Pasan a V con el B−V **por
región** de su Tabla 4: 0,59 (B < 22,4), 0,57 (22,4 a 23,4) y 0,50 (> 23,4).
Esa regla no la declara Crumey: se dedujo de los puntos de su Fig. 12
(`simulador_ocular/docs/referencias/crumey-2014-barrido-cielo-m33.md`).
Interpolación PCHIP en log del área. Cielo 21,83.

| Listón | Qué | Crumey | Medido | Tolerancia | |
|---|---|---:|---:|---:|---|
| L1 | Coherencia de m(r) entre filas, peor desvío | | 0,005 mag | 0,05 | PASA |
| C1 | Control del interpolador, desvío radio a radio | | 0,02′ | 0,25′ | PASA |
| L2 | Radio de tangencia | 18,7′ | 18,93′ | 0,5′ | PASA |
| L3 | Brillo medio en el borde | 22,43 | 22,45 | 0,05 | PASA |
| L8 | F de tangencia | 1,378 | 1,368 | 0,02 | PASA |
| L9 | V dentro del borde (derivado de L2 y L3) | 5,93 | 5,932 | 0,05 | PASA |
| L7 | F de tangencia frente a la recta del paper, peor de cinco cielos | | 0,027 | 0,04 | PASA |
| L5 | Herschel 157×, asíntota µ∞ | 23,18 | 23,180 | 0,01 | PASA |
| L6 | Herschel 157×, coeficiente de la Ec. 89 | 0,468 | 0,4680 | 0,002 | PASA |

Sin listón:

| | Crumey | Isofotas, color por región | Isofotas, B−V 0,55 (medida anterior) | Sérsic del catálogo |
|---|---:|---:|---:|---:|
| F de tangencia | 1,378 | 1,368 | 1,432 | 1,134 |
| Radio de tangencia | 18,7′ | 18,93′ | 18,93′ | 20,93′ |
| Brillo medio en el borde | 22,43 | 22,45 | 22,40 | 22,80 |
| V dentro del borde | 5,93 | 5,93 | 5,88 | |
| Cielo en que F de tangencia = 2 | 22,63 | 22,64 | | |
| Recorrido con el cielo 21 → 22 | 0,25′ | 0,80′ | 0,80′ | 1,25′ |

- **El color por región arregla F y la magnitud, no el radio.** F pasa de
  1,432 a 1,368 (paper 1,378) y la magnitud dentro del borde de 5,88 a 5,93
  (paper 5,93). El radio sigue en 18,93′, a 0,23′ del paper, porque toda la
  zona de tangencia lleva el mismo color (0,50).
- **No es la precisión del paper.** El paper publica 18,7′ y 22,43 con una y
  dos cifras decimales; aquí salen 18,93′ y 22,45. Con F = 1,378 ya no hay
  cruce (la tangencia pide 1,368). El criterio 2 del ticket queda cumplido a
  la tolerancia declarada, no «a la precisión del paper».
- **La fila 23,30 no influye:** sin ella salen los mismos 18,93′, 22,45 y
  1,368. Crumey no la dibuja; aquí se queda.
- **El Sérsic del catálogo de M33 es más débil que las isofotas medidas:**
  0,24, 0,22 y 0,19 mag en brillo medio encerrado a 15′, 18′ y 21′ (con el
  color fijo salían 0,29, 0,27 y 0,24). Es un hallazgo sobre el perfil de
  producción; aquí no se toca.
- **La rama con telescopio tiene ancla:** `telescopio(475, 157, 2,36, 5,08,
  1/1,6)` reproduce las dos cifras de la Ec. 89. Los cinco parámetros vienen
  del tercero (Crumey §3.3 según él), no leídos aquí en el paper.
- **Cotejo con el tercero**, M33 sobre las isofotas con el equipo del banco.
  Con el color fijo 0,55 las dos implementaciones coincidían a 0,05′ (16,38′
  y 12,54′ frente a 16,4′ y 12,5′; media 22,95′ frente a 23,0′). Con el color
  por región salen 16,08′ a 60× y 12,69′ a 158× en brillo local, y 22,30′ a
  158× en media: ya no coinciden, como se esperaba, porque él usó 0,55.
- La interpolación lineal da 19,14′, que es el nodo A = 1151 arcmin². No se
  juzga.

## 2. Dependencia con el cielo, de 21 a 22

El criterio 5 del ticket (recorrido del radio de 0,25′) **lo retiró el dueño
el 2026-12-22**. Motivo: el recorrido no es una cantidad robusta; 0,01 mag en
una sola fila de la tabla lo lleva de 0,79′ a 0,2′ o a 2,5′
(`simulador_ocular/docs/referencias/crumey-2014-barrido-cielo-m33.md`, §4).
Lo sustituye L7: el F de tangencia frente a la recta que da el paper,
`F ≈ 0,5482·µsky − 10,585` (error máximo declarado por Crumey: 0,02).

| µsky | F de tangencia | F de la recta | Desvío | Radio | Brillo de borde |
|---:|---:|---:|---:|---:|---:|
| 21,00 | 0,935 | 0,927 | +0,008 | 18,23′ | 22,40 |
| 21,25 | 1,048 | 1,064 | −0,017 | 18,49′ | 22,42 |
| 21,50 | 1,175 | 1,201 | −0,027 | 18,69′ | 22,43 |
| 21,75 | 1,318 | 1,338 | −0,020 | 18,88′ | 22,45 |
| 22,00 | 1,480 | 1,475 | +0,005 | 19,04′ | 22,46 |

- **L7 PASA:** peor desvío 0,027 frente a 0,04, y las cinco tangencias caen
  entre los nodos de 836 y 1296 arcmin². Con el color fijo 0,55 el peor desvío
  era 0,075: L7 lo habría rechazado.
- **Qué prueba y qué no.** La pendiente es lo independiente: F(22)/F(21) da
  1,583 frente a 1,591 de la recta. El nivel no lo es: el color se adoptó
  porque lleva F a ≈ 1,378. La tolerancia 0,04 se fijó conociendo ya el
  resultado esperado, y el prerregistro lo dice.
- **Casos malos que L7 rechaza** (calculados por el revisor, no por el
  harness): congelar `R_a` y `C_a` al cielo 21,83 da un desvío de 0,290; solo
  `R_a`, 0,248; solo `C_a`, 0,067.
- **Fuera del rango de la recta:** F de tangencia vale 2 a cielo 22,64
  (Crumey: 22,63). Sin listón.
- **El recorrido del radio, sin juzgar:** 0,80′ (paper: 18,5′ a 18,75′). El
  brillo de borde recorre 22,40 a 22,46 (paper: 22,41 a 22,44). Tres perfiles
  lisos recorren entre 0,8′ y 1,25′: isofotas 0,80′, exponencial 0,93′,
  Sérsic del catálogo 1,25′. El 0,25′ del paper sigue sin explicar.
- **El control C1 descarta el interpolador:** un disco exponencial de escala
  6,06′ recorre 0,93′ en forma analítica y 0,93′ muestreado en las 17 áreas.

## Sobre el orden de las decisiones

- **Primera medida** (`e2ebfcd`, `b2971d6`): tolerancias y resultado en el
  mismo commit. Git no prueba el orden.
- **Ancla sobre isofotas** (`7e01647`, `62df18f`, `36ef3db`): declarada antes
  de medir. Un subagente revisó los dos primeros commits; el tercero se midió
  sin tercera revisión, aunque cambiaba la regla. Las cifras del tercero
  (18,93′, 22,40, 0,81′) ya se conocían.
- **Enmienda del color** (`f157cd3`, `1d13ce2`): declarada, revisada dos veces
  por un subagente con contexto limpio y medida después. La primera revisión
  halló un hueco bloqueante (un segundo máximo de F en 13,1′ creado por el
  escalón de color) y la segunda dio el visto bueno sobre `1d13ce2`. Tampoco
  fue ciega: la nota de investigación ya traía 1,368, 18,93′ y 22,45.
- Las tolerancias de L2 y L3 fueron 2′ y 0,15 mag hasta la segunda enmienda,
  que las apretó a 0,5′ y 0,05 y añadió L8 y L9. Se fijaron conociendo el
  resultado (18,93′, 22,45, 1,368, 5,93): son regresión, no predicción. Las
  cifras 0,02 / 0,05 / 0,05 son de quien escribió la enmienda, confirmadas
  por el dueño del ticket el 2026-12-22, después de medir. L4 (0,5′) no se relajó: se retiró con su
  criterio.

## 3. Borde del perfil de catálogo frente a Crumey (referencia: producción no pinta el perfil, ver § 4)

Equipo: D = 300 mm, cielo 21,5, transmisión 0,8, pupila del ojo 7 mm, F = 2
(φ = √2·F, monocular). Radios circulares equivalentes en minutos de arco; Δ
respecto a hoy. Ordenado de la más difusa a la más brillante.

- **modelo:** radio donde el perfil de producción se corta (µ = 28,5).
- **hoy:** radio donde el brillo local del modelo iguala el umbral constante de
  producción (`sbUmbralContraste` con `ps1ThetaIntDeGal`). Es el modelo de
  Sérsic liso, no la mezcla con la imagen de PS1.
- **umbral / µlim:** el umbral de producción y el de Crumey para el área que
  encierra ese borde. µlim menor es más estricto.
- **local:** mayor radio donde el brillo local supera el umbral de Crumey de su
  área encerrada.
- **media:** mayor radio donde el brillo medio encerrado supera ese mismo
  umbral. Es el método de Crumey.

| Galaxia | b/a | × | modelo | hoy | umbral | µlim | local | Δ′ | Δ % | media | Δ′ | Δ % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| NGC 5457 (M101) | 0,93 | 60 | 23,32 | 7,27 | 23,69 | 23,20 | 5,53 | −1,74 | −24 | 10,43 | +3,16 | +44 |
| | | 158 | | 5,02 | 23,00 | 22,66 | 3,84 | −1,19 | −24 | 7,10 | +2,08 | +41 |
| NGC 598 (M33) | 0,59 | 60 | 56,06 | 19,08 | 23,76 | 23,27 | 15,18 | −3,90 | −20 | 28,27 | +9,19 | +48 |
| | | 158 | | 13,55 | 23,05 | 22,71 | 10,94 | −2,61 | −19 | 19,71 | +6,16 | +45 |
| NGC 3031 (M81) | 0,53 | 60 | 18,20 | 7,61 | 23,67 | 23,20 | 6,52 | −1,08 | −14 | 15,64 | +8,04 | +106 |
| | | 158 | | 6,11 | 23,00 | 22,68 | 5,39 | −0,72 | −12 | 11,99 | +5,88 | +96 |
| NGC 5194 (M51) | 0,62 | 60 | 11,00 | 4,68 | 23,59 | 23,13 | 4,04 | −0,64 | −14 | 9,41 | +4,73 | +101 |
| | | 158 | | 3,85 | 22,95 | 22,63 | 3,43 | −0,42 | −11 | 7,27 | +3,42 | +89 |
| NGC 4594 (M104) | 0,41 | 60 | 6,97 | 3,19 | 23,49 | 23,04 | 2,81 | −0,38 | −12 | todo el modelo | | |
| | | 158 | | 2,73 | 22,89 | 22,59 | 2,48 | −0,24 | −9 | todo el modelo | | |

M101, M51, M104 y M81 son las cuatro galaxias de `GOLDEN`
(`scripts/lib_banco_dso.js`); el harness las lee de ahí. El resto del golden
son nebulosas. M33 se añade como ancla, aunque en el banco es control
`no-cabe`.

## 4. Borde del parche de PS1 pintado frente a Crumey

Regla declarada antes de medir: `prerregistro_ancla_m33_isofotas.md`, segunda
enmienda, revisada dos veces por un revisor con contexto limpio (`761ef4c`,
`3d336d3`, `86a5f70`). Los dos controles se corrieron y se guardaron antes de
pintar ninguna imagen (`ed0e0e0`).

Camino: `ps1LeerTextura` sobre las texturas de `scripts/fixtures/dso/`,
`montar` de `scripts/lib_parche_produccion.js` con la `mlim` del equipo y
`ps1PintarParche`, en un lienzo de 1024 px. Píxel pintado: `difuso > 0`.
Borde: límite exterior del anillo elíptico (2 px, b/a y PA del catálogo) más
externo con al menos la mitad de sus píxeles pintados. El umbral es el mismo
número que en la sección 3 (el arnés aborta si `thetaIntArcmin` difiere).
M33 no entra: producción no le pinta capa de PS1.

**Controles (pasan los ocho).** Perfil liso por la rama del halo (medidor) y
perfil liso escrito en `datos` por el camino de imagen (mismo régimen): borde
igual a la referencia analítica al píxel en M101, M81 y M51, y a 2 px en
M104 (bandas de 6 a 16 px). El medidor de anillos devuelve el borde del
Sérsic con un sesgo de 0,0 a +2,0 % (bulbo de M104).

| Galaxia | × | umbral | Sérsic | pintado | a 0,25 | a 0,75 | 1.er hueco | parche | estado | local | Δ % | media | Δ % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|
| NGC 5457 (M101) | 60 | 23,69 | 7,27 | 4,03 | 5,19 | 2,45 | 3,49 | 9,63 | no conexo | 5,53 | +37 | 10,43 | +159 |
| | 158 | 23,00 | 5,02 | 3,11 | 4,65 | 1,45 | 1,74 | 9,63 | no conexo | 3,84 | +23 | 7,10 | +128 |
| NGC 3031 (M81) | 60 | 23,67 | 7,61 | 3,28 | 4,79 | 2,97 | 3,28 | 7,53 | mal definido | 6,52 | +99 | 15,64 | +376 |
| | 158 | 23,00 | 6,11 | 2,86 | 3,42 | 2,58 | 2,86 | 7,53 | de umbral | 5,39 | +88 | 11,99 | +319 |
| NGC 5194 (M51) | 60 | 23,59 | 4,68 | 2,80 | 4,38 | 2,28 | 2,80 | 7,24 | mal definido | 4,04 | +44 | 9,41 | +236 |
| | 158 | 22,95 | 3,85 | 2,71 | 3,99 | 2,19 | 2,71 | 7,24 | mal definido | 3,43 | +27 | 7,27 | +168 |
| NGC 4594 (M104) | 60 | 23,49 | 3,19 | 2,12 | 2,67 | 2,03 | 2,12 | 4,21 | mal definido | 2,81 | +32 | todo | |
| | 158 | 22,89 | 2,73 | 2,03 | 2,42 | 1,89 | 2,03 | 4,21 | de umbral | 2,48 | +22 | todo | |

Radios circulares equivalentes en ′. «parche» = mayor elipse de catálogo que
cabe en el parche. Δ = cruce de Crumey menos borde pintado.

- **Con la fracción 0,5 el render pinta menos que el Sérsic:** −26 a −57 %
  (M104 a 158×, M81 a 60×). Con 0,25 no siempre: en M51 a 158× el borde
  (3,99′) supera al del Sérsic (3,85′). Ninguna fila sale recortada por el
  parche ni fuera del lienzo.
- **El borde pintado no es nítido.** Dos filas dan «borde de umbral» (M81 y
  M104 a 158×). En cuatro, el borde a 0,25 queda a más del 20 % del de 0,5;
  en M101 hay un hueco antes del borde (brazos). Con la fracción 0,25 el
  borde se acerca al del Sérsic (M51: 4,38′ frente a 4,68′).
- **Frente al borde pintado, el signo depende de la fracción.** El cruce por
  media encerrada cae más afuera con las tres fracciones, en las ocho filas.
  El cruce local, con 0,5 y 0,75 sí; con 0,25 el borde pintado lo supera en
  M101 a 158× (4,65′ frente a 3,84′) y en M51 a 60× (4,38′ frente a 4,04′)
  y a 158× (3,99′ frente a 3,43′), las tres filas sin borde nítido. En las
  filas no nítidas el Δ % de la tabla vale solo para 0,5. No contradice la
  sección 3: allí las tres columnas usan el Sérsic; aquí el borde pintado
  sale de la imagen y el cruce de Crumey sigue sobre el Sérsic. Con 0,5, la
  diferencia entre imagen y Sérsic (−26 a −57 %) es mayor que la que hay
  entre las dos leyes de umbral sobre un mismo perfil (−9 a −24 %).
- **Por qué la imagen se queda corta no está medido.** Candidata conocida:
  PS1 resta fondo a 150–200″ (#701). No se ha separado de la estructura real
  (brazos), ni del recorte de estrellas.
- **Estado del criterio 3:** cumplido con el texto reescrito por el dueño
  del ticket el 2026-12-22, que pide el borde como intervalo 0,25–0,75 y
  la lista de filas no nítidas. El listón se cambió después de ver la
  medida: con la regla declarada antes era parcial (dos filas no conexas y
  cuatro mal definidas), y la medida no es más nítida por ello. Por qué la
  imagen se apaga antes que el perfil pasa a #840.

## Lectura

- **El umbral por radio es más estricto en el borde**, como predecía el ticket:
  0,30–0,49 mag en todas las filas.
- **Que el halo se corte antes o después depende de qué se compara con ese
  umbral.** El píxel del borde (brillo local) cae antes. La media encerrada,
  que es lo que Crumey compara, es siempre más brillante que el píxel del borde
  y cruza mucho después.
- **Las dos lecturas no miden lo mismo.** «hoy» y «local» dicen dónde se pinta
  un píxel. El cruce de Crumey dice hasta dónde se detecta la galaxia como un
  todo, no cómo se desvanece.
- **La difusa pierde más con la regla local** (M101 y M33, −19 a −24 %) y la
  concentrada gana más con la media (M81 y M51 doblan; M104 se sale del
  modelo).
- **Más aumentos, menos borde, en las tres reglas.**

## Límites

- La curva umbral y las rutinas de cruce están ancladas; el perfil del banco
  no. Los radios absolutos heredan el Sérsic del catálogo, que en M33 es
  0,19–0,24 mag más débil que el medido; el signo de cada Δ no, porque las
  tres columnas usan el mismo perfil.
- La tabla de isofotas la transcribió un tercero. Un subagente cotejó la
  columna m(r) de 16 filas con el escaneo de 1959 (la errata 7,755 de la fila
  23,30 es del original impreso); las áreas no constan como cotejadas, y el
  área fija el radio.
- La regla de color es una deducción. Ningún listón juzga los valores 0,59 y
  0,57 ni las fronteras; L7 acepta un color de la zona exterior entre 0,49 y
  0,52 (cuenta del revisor).
- La rama con telescopio tiene ancla del umbral (Ec. 89), no de un tamaño
  visible: no hay ninguno publicado.
- «hoy» de la sección 3 es el modelo liso. El parche pintado va en la
  sección 4, y su cruce de Crumey sigue calculado sobre el Sérsic, no sobre
  la imagen: PS1 no vale para brillo absoluto de extensos (#701).
- El borde pintado depende de la fracción elegida (0,5): en seis filas el de
  0,25 o el primer hueco difieren más de lo declarado como aceptable.
- Los listones L2, L3, L8 y L9 (0,5′, 0,05, 0,02, 0,05) se fijaron conociendo
  el resultado; las tres últimas tolerancias son de quien escribió el arnés y
  el dueño del ticket las confirmó el 2026-12-22, después de medir.
- Un solo equipo y un solo cielo. Sin observaciones de campo: esto compara
  reglas entre sí, no ninguna contra el ojo.
