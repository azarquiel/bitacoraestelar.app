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
- **Reserva:** el ancla de M33 falla con el perfil del catálogo y el harness
  aborta sin `--sin-ancla`. La tabla del banco no está validada contra el
  paper.

Ninguna línea de producción cambia: el harness importa el render y el modelo de
Sérsic y solo los lee.

## Cómo se ejecuta

- `node scripts/harness_cruce_crumey.js`: anclas y M33. Hoy aborta con código 1.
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

Todas son a ojo desnudo. La rama con telescopio (`telescopio()`, Ec. 66 y 84)
no tiene ancla propia: la nota de referencia da la Ec. 89 de Herschel, pero no
el equipo ni el cielo con que se obtuvo.

## 1. M33 a ojo desnudo: el perfil del catálogo no reproduce el borde publicado

| | Crumey | Perfil del catálogo | Tolerancia | |
|---|---:|---:|---:|---|
| Cruce con F = 1,378 | 18,7′ | no hay cruce: no se ve | | |
| F de tangencia | 1,378 | 1,134 | — | |
| Radio de tangencia (circular equivalente) | 18,7′ | 20,93′ | 2′ | NO PASA |
| Brillo medio en el borde | 22,43 | 22,80 | 0,15 | NO PASA |

Con el F publicado el perfil del catálogo no llega a tocar la curva umbral. El
harness mide entonces la tangencia: el mayor F con el que la galaxia aún se ve
y el radio donde toca. Ese F (1,134) es un sustituto del publicado, no el
mismo dato.

La curva umbral es la del paper (tabla de arriba). Lo que difiere es el perfil:
Crumey usa las isofotas medidas de M33 y aquí se usa el Sérsic del catálogo
(`r_e` = 1116″, n = 1, V = 5,72; el modelo integra 5,74). La nota de referencia
no trae esas isofotas, así que el ancla no se puede repetir con sus datos.

## 2. Barrido de cielo de 21 a 22

El paper da un radio de 18,5′ a 18,75′ y un brillo de borde de 22,41 a 22,44.

| µsky | F de tangencia | Radio | Brillo de borde |
|---:|---:|---:|---:|
| 21,00 | 0,771 | 19,90′ | 22,73 |
| 21,25 | 0,865 | 20,22′ | 22,75 |
| 21,50 | 0,972 | 20,54′ | 22,78 |
| 21,75 | 1,092 | 20,86′ | 22,80 |
| 22,00 | 1,229 | 21,15′ | 22,82 |

Recorrido del radio: 1,25′, frente a 0,25′ del paper y a la tolerancia de 0,5′.
**NO PASA.** No se ha averiguado si la causa es el perfil liso o la
implementación. La rutina de búsqueda sitúa la tangencia de un disco uniforme
de 600″ en 600,1″, pero esa prueba no depende del cielo y no dice nada de la
insensibilidad.

## Sobre el orden de las decisiones

Las tolerancias (2′, 0,15 mag, 0,5′) se fijaron antes de la primera corrida y
no se han tocado. Van en la misma rama que la medida, así que git no puede
probar ese orden. Tras ver fallar el barrido se añadieron la prueba del disco
uniforme y la opción `--sin-ancla`; ninguna de las dos convierte un NO PASA en
PASA.

## 3. Borde pintado hoy frente a Crumey (sin validar, ver secciones 1 y 2)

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

- Tabla sin validar: el ancla de M33 falla (secciones 1 y 2). Los radios
  absolutos heredan el perfil del catálogo; el signo de cada Δ no, porque las
  tres columnas usan el mismo perfil.
- La rama con telescopio no tiene ancla que aborte.
- «hoy» es el modelo liso, no el parche de PS1 con su mezcla.
- Un solo equipo y un solo cielo. Sin observaciones de campo: esto compara
  reglas entre sí, no ninguna contra el ojo.
