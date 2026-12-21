# Dónde cae el cruce de Crumey en las galaxias del banco (#346)

**Pregunta.** El render juzga cada píxel de una galaxia contra un único umbral,
calculado con el tamaño de la galaxia entera (`ps1PintarParche`). Crumey (2014,
§3.1, Fig. 12) juzga de otra forma: traza el brillo superficial medio encerrado
frente al área encerrada y toma como borde visible el punto donde esa curva
cruza la curva umbral, que depende del área (Ec. 60 a ojo desnudo, Ec. 84 con
telescopio). ¿Cuánto se separan los dos bordes?

**Predicción del ticket.** En una galaxia grande y difusa el umbral por radio
es más estricto en el borde, y el halo se corta antes de donde se pinta hoy.

**Resultado, con una reserva grande.** Medido el 2026-12-21 con
`node scripts/harness_cruce_crumey.js --sin-ancla`.

- El umbral de Crumey para el área del borde de hoy **es más estricto** que el
  de producción en las diez filas: entre 0,30 y 0,49 mag.
- Aplicado al píxel (brillo local contra el umbral de su área encerrada), el
  borde cae **antes**: entre un 9 % y un 24 % más adentro. La predicción se
  cumple en esta lectura.
- Con el método de Crumey tal cual (brillo medio encerrado), el cruce cae
  **después**: entre un 41 % y un 106 % más afuera, y en M104 todo el modelo
  queda por encima del umbral.
- **Reserva:** la curva umbral y las rutinas de cruce reproducen M33 sobre
  isofotas medidas (sección 1), pero el barrido de cielo no pasa (sección 2) y
  el harness aborta sin `--sin-ancla`. La tabla del banco usa el Sérsic del
  catálogo, que para M33 es 0,24–0,29 mag más débil que las isofotas medidas.
  No está validada contra el paper.

Ninguna línea de producción cambia: el harness importa el render y el modelo de
Sérsic y solo los lee.

## Cómo se ejecuta

- `node scripts/harness_cruce_crumey.js`: anclas y M33. Hoy aborta con código 1
  (solo por L4).
- `node scripts/harness_cruce_crumey.js --sin-ancla`: mide el banco igualmente.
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
`prerregistro_ancla_m33_isofotas.md` (commits `7e01647`, `62df18f` y
`36ef3db`). Un subagente con contexto limpio revisó los dos primeros; el
tercero aplica sus precisiones de la segunda pasada y se midió **sin una
tercera revisión**, aunque cambia la regla (C1 radio a radio, banda no
juzgable de L4). Salida de
la corrida: `simulador_ocular/docs/validacion/cruce_crumey_346.txt`.

## 1. M33 a ojo desnudo sobre isofotas medidas

Perfil: de Vaucouleurs 1959 (ApJ 130, 728, Tabla 2), 17 isofotas en B pasadas
a V con B−V = 0,55. Fichero `isofotas_m33_devaucouleurs1959.csv`. **La tabla
la transcribió un tercero desde el OCR del escaneo y no está cotejada con él.**
Interpolación PCHIP en log del área. Cielo 21,83.

| Listón | Qué | Crumey | Medido | Tolerancia | |
|---|---|---:|---:|---:|---|
| L1 | Coherencia de m(r) entre filas, peor desvío | | 0,005 mag | 0,05 | PASA |
| C1 | Control del interpolador, desvío radio a radio | | 0,02′ | 0,25′ | PASA |
| L2 | Radio de tangencia | 18,7′ | 18,93′ | 2′ | PASA |
| L3 | Brillo medio en el borde | 22,43 | 22,40 | 0,15 | PASA |
| L5 | Herschel 157×, asíntota µ∞ | 23,18 | 23,180 | 0,01 | PASA |
| L6 | Herschel 157×, coeficiente de la Ec. 89 | 0,468 | 0,4680 | 0,002 | PASA |

Sin listón:

| | Crumey | Isofotas | Sérsic del catálogo |
|---|---:|---:|---:|
| F de tangencia | 1,378 | 1,432 | 1,134 |
| Radio de tangencia | 18,7′ | 18,93′ | 20,93′ |
| Brillo medio en el borde | 22,43 | 22,40 | 22,80 |
| V dentro del borde | 5,93 | 5,88 | |
| Recorrido con el cielo 21 → 22 | 0,25′ | 0,80′ | 1,25′ |

- **El fallo anterior del ancla era el perfil, no la implementación.** Con las
  isofotas medidas el radio y el brillo de borde salen a 0,23′ y 0,03 mag del
  paper. La falsación declarada (L2 o L3 no pasan, o el radio sale mayor que
  con el catálogo) no se da.
- **No es la precisión del paper.** F de tangencia sale 1,432, no 1,378. Con
  F = 1,378 las curvas se cruzan y el cruce exterior cae en 23,16′, no en
  18,7′: el radio publicado es el de tangencia. El criterio 2 del ticket queda
  cumplido a la tolerancia declarada, no «a la precisión del paper».
- **El Sérsic del catálogo de M33 es más débil que las isofotas medidas:**
  0,29, 0,27 y 0,24 mag en brillo medio encerrado a 15′, 18′ y 21′. Es un
  hallazgo sobre el perfil de producción; aquí no se toca.
- **La rama con telescopio tiene ancla:** `telescopio(475, 157, 2,36, 5,08,
  1/1,6)` reproduce las dos cifras de la Ec. 89. Los cinco parámetros vienen
  del tercero (Crumey §3.3 según él), no leídos aquí en el paper.
- **Cotejo con el tercero**, M33 sobre las isofotas con el equipo del banco:
  brillo local 16,38′ a 60× y 12,54′ a 158× (él: 16,4′ y 12,5′); media
  encerrada 22,95′ a 158× (él: 23,0′) y fuera de la tabla a 60×. Dos
  implementaciones independientes coinciden a 0,05′. Eso valida el código,
  no los datos: las dos leen la misma tabla sin cotejar.
- La interpolación lineal da 19,14′, que es el nodo A = 1151 arcmin². No se
  juzga.

## 2. Barrido de cielo de 21 a 22: NO PASA

El paper da un radio de 18,5′ a 18,75′ y un brillo de borde de 22,41 a 22,44.

| µsky | F de tangencia | Radio | Brillo de borde |
|---:|---:|---:|---:|
| 21,00 | 0,979 | 18,23′ | 22,35 |
| 21,25 | 1,097 | 18,49′ | 22,37 |
| 21,50 | 1,230 | 18,69′ | 22,38 |
| 21,75 | 1,380 | 18,88′ | 22,40 |
| 22,00 | 1,550 | 19,04′ | 22,41 |

- **L4:** recorrido 0,80′ frente a la tolerancia de 0,5′. **NO PASA**, como
  predecía el prerregistro (0,7′ a 1,0′). Queda a 0,05′ de la banda no
  juzgable (0,25′ a 0,75′) que fija la resolución del control. Esa banda se
  declaró conociendo ya el 0,81′ del tercero. Para el criterio 5 da igual:
  ni NO PASA ni NO JUZGABLE lo cumplen.
- **El control C1 descarta el interpolador.** Un disco exponencial de escala
  6,06′ recorre 0,93′ calculado en forma analítica y 0,93′ muestreado en las
  mismas 17 áreas; el mayor desvío radio a radio es 0,02′.
- **Tres perfiles lisos recorren entre 0,8′ y 1,25′:** isofotas medidas 0,80′,
  exponencial 0,93′, Sérsic del catálogo 1,25′. Ninguno se acerca a 0,25′.
- **Sin explicar.** L4 no separa perfil de implementación, y C1 usa la misma
  curva umbral en sus dos brazos: un error en cómo depende del cielo no lo
  vería. El tercero da una cuenta analítica (un perfil liso no baja de unos
  0,9′) y supone que la curva del paper está trazada a mano; es una
  conjetura, no un dato.
- **Indicio, sin listón y añadido después de medir:** el paper da la recta
  `F ≈ 0,5482·µsky − 10,585`. El F de tangencia medido dividido por esa recta
  vale 1,056, 1,031, 1,024, 1,031 y 1,051 de cielo 21 a 22: la dependencia
  con el cielo sigue la del paper a un 3 %, con un desplazamiento del 2–6 %.
  Apunta al perfil y no a la implementación; no lo prueba.
- **Decisión que queda para el dueño del ticket:** mantener el 0,25′ del
  criterio 5, relajarlo o retirarlo. Mientras, el harness aborta.

## Sobre el orden de las decisiones

Las tolerancias (2′, 0,15 mag, 0,5′) se fijaron antes de la primera corrida y
no se han tocado. En esa primera medida (`e2ebfcd`, `b2971d6`) iban en el
mismo commit que el resultado, así que git no prueba ese orden. La enmienda
del ancla sí lo prueba: declaración en `7e01647`, `62df18f` y `36ef3db`,
medida después. No fue una declaración ciega: las cifras del tercero (18,93′,
22,40, 0,81′) ya se conocían, y el prerregistro lo dice.

## 3. Borde pintado hoy frente a Crumey (sin validar, ver sección 2)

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

- Tabla sin validar: L4 no pasa (sección 2). Los radios absolutos heredan el
  perfil del catálogo, que en M33 es 0,24–0,29 mag más débil que el medido; el
  signo de cada Δ no, porque las tres columnas usan el mismo perfil.
- La tabla de isofotas no está cotejada con el escaneo. L1 solo cubre la
  columna m(r): un dígito mal leído en el área pasaría, y el área fija el
  radio.
- La rama con telescopio tiene ancla del umbral (Ec. 89), no de un tamaño
  visible: no hay ninguno publicado.
- «hoy» es el modelo liso, no el parche de PS1 con su mezcla.
- Un solo equipo y un solo cielo. Sin observaciones de campo: esto compara
  reglas entre sí, no ninguna contra el ojo.
