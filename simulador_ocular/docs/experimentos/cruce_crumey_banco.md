# Dónde cae el cruce de Crumey en las galaxias del banco (#346)

**Pregunta.** El render juzga cada píxel de una galaxia contra un único umbral,
calculado con el tamaño de la galaxia entera (`ps1PintarParche`). Crumey (2014,
§3.1, Fig. 12) juzga de otra forma: traza el brillo superficial medio encerrado
frente al área encerrada y toma como borde visible el punto donde esa curva
cruza la curva umbral, que depende del área (Ec. 60 a ojo desnudo, Ec. 84 con
telescopio). ¿Cuánto se separan los dos bordes?

**Predicción del ticket, a falsar.** En una galaxia grande y difusa el umbral
por radio es más estricto en el borde, y el halo se corta antes de donde se
pinta hoy.

**Resultado.** La predicción queda falsada. En las cinco galaxias y los dos
aumentos, el cruce de Crumey cae **fuera** del borde que se pinta hoy, entre un
40 % y un 194 % más lejos. Medido el 2026-12-21 sobre el commit `618d2f3`.

Ninguna línea de producción cambia: el harness importa el render y el modelo de
Sérsic tal cual y solo los lee.

## Cómo se ejecuta

`node scripts/harness_cruce_crumey.js`

Sin red ni dependencias. Reutiliza las ecuaciones de `scripts/harness_crumey.js`
(#339). Antes de medir aborta con código 1 si no reproduce:

| Comprobación | Dónde | Reproducido | Tolerancia |
|---|---|---:|---:|
| Autotest completo de #339 | `harness_crumey.js` | pasa | la suya |
| µlim = 22,43 en el radio 18,7′ (cielo 21,83, F = 1,378) | §3.1 | pasa | 0,01 |
| Asíntota horizontal 24,59 | §3.1 | pasa | 0,01 |
| Asíntota de Riccò 6,59 | §3.1 | pasa | 0,01 |
| Tangencia de un disco uniforme de 600″ en su borde, a cielo 21 y 22 | por construcción | 600,1″ | 1″ |

## 1. M33 a ojo desnudo: el perfil del catálogo no reproduce el borde publicado

Crumey define el tamaño visible de M33 como el punto de tangencia: el mayor F
con el que la galaxia aún se ve y el radio donde su curva toca la curva umbral.

| | Crumey | Perfil del catálogo | Tolerancia declarada | |
|---|---:|---:|---:|---|
| F de tangencia | 1,378 | 1,128 | — | |
| Radio visible (circular equivalente) | 18,7′ | 21,04′ | 2′ | NO PASA |
| Brillo medio en el borde | 22,43 | 22,82 | 0,15 | NO PASA |
| Magnitud visible | 5,93 | 6,07 | — | |

La curva umbral es la del paper (tabla de arriba). Lo que difiere es el perfil:
Crumey usa las isofotas medidas de M33 y aquí se usa el Sérsic del catálogo
(`r_e` = 1116″, n = 1, V = 5,72). Ese perfil es más tendido que la galaxia real: Crumey encierra el 89 % de la luz
(5,93 frente a 5,8) dentro de 18,7′, y el modelo solo el 72 % dentro de 21,0′.
Como comprobación suelta, fuera del harness: con `r_e` = 900″ en vez de 1116″,
el mismo código da 18,50′ y 22,48.

Las tolerancias se fijaron antes de correr y no se han tocado.

## 2. Barrido de cielo de 21 a 22

El paper da un radio de 18,5′ a 18,75′ y un brillo de borde de 22,41 a 22,44.

| µsky | F de tangencia | Radio | Brillo de borde |
|---:|---:|---:|---:|
| 21,00 | 0,766 | 20,02′ | 22,75 |
| 21,25 | 0,860 | 20,31′ | 22,77 |
| 21,50 | 0,966 | 20,63′ | 22,79 |
| 21,75 | 1,086 | 20,93′ | 22,81 |
| 22,00 | 1,222 | 21,26′ | 22,83 |

Recorrido del radio: 1,24′ (un 6 %), frente a la tolerancia declarada de 0,5′.
**NO PASA.** El radio es poco sensible al cielo, pero no tanto como en el paper.

Enmienda al procedimiento, con la tolerancia intacta: la primera corrida abortó
aquí, antes de medir el banco. El disco uniforme sitúa la rutina de tangencia a
0,1″, y el recorrido sigue en torno a 1′ con cualquier `r_e` probado (de 550″ a
1116″), así que es una propiedad del perfil exponencial liso y no un fallo de
las ecuaciones. El disco uniforme pasó a ser el test que aborta y el barrido se
informa sin abortar. No se ha comprobado por qué el paper da un recorrido
menor; sus isofotas son medidas, no un perfil analítico.

## 3. Borde pintado hoy frente al cruce

Equipo: D = 300 mm, cielo 21,5, transmisión 0,8, pupila del ojo 7 mm, F = 2
(φ = √2·F, monocular). Radios circulares equivalentes en minutos de arco; Δ es
cruce menos hoy. Ordenado de la más difusa a la más brillante.

- **hoy:** radio donde el perfil local del modelo iguala el umbral constante de
  producción. Es donde la opacidad empieza a subir desde cero; la opacidad
  plena llega 2,5 mag más adentro.
- **Crumey:** cruce exterior del brillo medio encerrado con la Ec. 84.
- **H2c por área:** el mismo cruce, pero con la ley de producción evaluada con
  el diámetro del área encerrada. Separa la regla del nivel de la ley.

| Galaxia | b/a | µ medio en r_e | × | hoy | Crumey | Δ′ | Δ % | H2c por área | Δ′ | Δ % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| NGC 5457 (M101) | 0,93 | 22,51 | 60 | 7,27 | 10,41 | +3,15 | +43 | 13,78 | +6,51 | +90 |
| | | | 158 | 5,02 | 7,06 | +2,03 | +40 | 8,81 | +3,79 | +75 |
| NGC 598 (M33) | 0,59 | 22,31 | 60 | 19,08 | 28,24 | +9,16 | +48 | 37,07 | +18,00 | +94 |
| | | | 158 | 13,55 | 19,62 | +6,06 | +45 | 24,41 | +10,85 | +80 |
| NGC 3031 (M81) | 0,53 | 20,84 | 60 | 7,61 | 15,66 | +8,05 | +106 | 19,58 | +11,98 | +157 |
| | | | 158 | 6,11 | 11,99 | +5,88 | +96 | 13,95 | +7,83 | +128 |
| NGC 5194 (M51) | 0,62 | 20,84 | 60 | 4,68 | 9,42 | +4,74 | +101 | 11,70 | +7,02 | +150 |
| | | | 158 | 3,85 | 7,27 | +3,42 | +89 | 8,38 | +4,53 | +118 |
| NGC 4594 (M104) | 0,41 | 19,51 | 60 | 3,19 | 9,37 | +6,18 | +194 | 11,60 | +8,41 | +264 |
| | | | 158 | 2,73 | 7,31 | +4,58 | +168 | 8,37 | +5,64 | +207 |

M101, M81, M51 y M104 son las cuatro galaxias del banco golden
(`GOLDEN` en `scripts/lib_banco_dso.js`); el resto del golden son nebulosas,
fuera del alcance de la curva de Crumey para galaxias. M33 se añade como
ancla, aunque no cabe en un parche de PS1 (allí es control `no-cabe`).

## Lectura

- **El signo es el contrario al predicho.** El brillo medio encerrado es
  siempre mayor que el brillo local del borde, así que la curva de Crumey sigue
  por encima del umbral mucho después de que el píxel del borde haya caído por
  debajo. Juzgar por radio con la regla de Crumey no recorta el halo: lo
  alarga.
- **La diferencia la pone la regla, no el nivel de la ley.** Con la ley de
  producción y la regla de Crumey (columna «H2c por área») el borde cae aún más
  lejos que con la ley de Crumey. H2c es algo más permisiva que Crumey con
  F = 2, y eso ya se sabía.
- **Crece con la concentración.** Las dos más difusas (M101 y M33) se alargan
  un 40–48 %; M104, la más concentrada, casi se triplica. Un núcleo brillante
  sube la media encerrada lejos de donde está.
- **Más aumentos, menos borde, en las tres reglas.** El fondo en el ojo baja
  con la pupila de salida y el umbral sube.

## Límites

- Los radios de Crumey dependen del perfil del catálogo, que para M33 es más
  tendido que el real (sección 1). Los radios absolutos heredan ese sesgo; el
  signo de Δ no, porque las tres columnas usan el mismo perfil.
- Las dos reglas no miden lo mismo. «hoy» es dónde se pinta un píxel; el cruce
  de Crumey es hasta dónde se detecta la galaxia como un todo. Crumey da dónde
  termina el halo, no cómo se desvanece.
- El bulbo se integra en la elipse del disco aunque su razón de ejes sea otra
  (comentario `shortcut:` en el harness). Pesa en M104 (B/T alto).
- Un solo equipo y un solo cielo. Sin observaciones de campo: esto compara dos
  reglas entre sí, no ninguna contra el ojo.

## Qué hace falta para #347, #348 y #836

- #348 y la regla C de #836 parten de que la regla por área recorta. Aquí
  alarga, y en M104 casi triplica. Antes de implementarla hay que decidir qué
  se compara con qué: brillo local frente a umbral del área encerrada, o media
  encerrada como hace Crumey.
- El perfil de M33 del catálogo merece ticket propio: no reproduce el borde
  publicado con `r_e` = 1116″, y sí se acerca con 900″ (sección 1).
