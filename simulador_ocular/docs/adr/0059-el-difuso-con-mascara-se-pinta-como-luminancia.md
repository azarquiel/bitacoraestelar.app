Fecha: 2026-12-14
Estado: medido (forma arreglada 16/16), pendiente del juicio del dueño en producción
Ticket #786 (deuda de #780, épica #590). Toca producción: `resources/js/bitacora-gaia-render.js`.
Enmendado por: `0064-preregistro-niebla-y-velo-como-luminancia.md` (niebla y velo espacial pasan a luminancia, #799); `0067-preregistro-parche-conserva-contraste-en-pantalla.md` (propuso otra ley para el parche de PS1; medida y **no adoptada**, #856); `0068-preregistro-parche-sin-sombra-del-realce.md` (lo mismo, medida y **no adoptada**, #856); `0069-preregistro-parche-comprimido-en-el-hueco.md` (el parche de PS1 conserva su contraste sobre el reflejo de la pantalla, comprimido en el hueco hasta el blanco; sus L1 y L2 dejan de regir para el parche, #856)
Nota (2026-12-30): donde este ADR cita el 0007 contra tener dos leyes, vale `0072-el-reflejo-solo-se-compensa-donde-la-pantalla-de-la-norma-lo-pide.md` (#857).

# 0059 · El difuso con máscara se pinta como luminancia, no solo el globular

## Contexto

ADR 0057 (#780) pintó el glow del globular (máscara 1) como luminancia sumada a la del cielo:

    DN = codigoSRGB((Fcielo + F)·dim·T / F_blanco)        F_blanco = 10^(−0,4·SB_CIELO_BLANCO)

y lo devolvió a flujo equivalente con `flujoDeValor(DN − nivelFondo, FcieloPintado, rango)`. El
resto del difuso siguió con la ley de contraste (`nivelFondo + valorDeFlujo(F, FcieloPintado,
rango)`), cuyo contraste F/Fcielo no depende de la pupila de salida. Son dos leyes para una misma
capa física (ADR 0007); la deuda es #786.

Línea base medida con la ley de hoy (`node scripts/spike_786_casos.js` →
`simulador_ocular/docs/validacion/786/hoy.txt`: el arnés de este ADR sobre el render con la
rama solo en `t === 1`, que es el de `origin/main` d7b94ae; texturas fijas de
`scripts/fixtures/dso/` y `simulador_ocular/dso/`, parche montado por `ps1ParcheDeGalaxia` de
producción, sin estrellas, SQM 21, T 0,9, AFOV 52°, lienzo 400 px). G = DN del objeto menos DN de
la misma escena sin objeto, media en el anillo de 1′ a 3′ del centro («disco»):

| Objeto | D | G_disco a D/5 → D/2 → D/1 | razón D/1:D/5 |
|---|---|---|---|
| NGC 5194 (M51) | 200 | 34,66 → 28,61 → 19,94 | 0,58 |
| NGC 3031 (M81) | 200 | 46,92 → 37,93 → 28,51 | 0,61 |
| NGC 5457 (M101) | 200 | 23,63 → 18,52 → 11,84 | 0,50 |
| NGC 4594 (M104) | 200 | 23,46 → 17,40 → 12,22 | 0,52 |
| NGC 6888 | 200 | 14,76 → 11,86 → 9,08 | 0,62 |
| NGC 1952 (M1) | 200 | 32,22 → 25,67 → 18,93 | 0,59 |
| NGC 2068 (M78) | 200 | 20,04 → 13,83 → 8,43 | 0,42 |
| NGC 7635 | 200 | 2,77 → 1,95 → 1,34 | 0,48 |

A 400 mm las razones son 0,44-0,65. En la retina el brillo superficial cae con
dim = (p_salida/p_ojo)²: ×25 de 5 a 1 mm. La ley de hoy deja caer el disco a la mitad.

## Decisión (prerregistro)

### Ley

La condición de la rama de ADR 0057 pasa de `t === 1` a `t >= 0`: todo píxel que una capa
calibrada marcó en `difusoMask` (PS1 escribe 0 en `ps1PintarParche`, `pintarCumulo` escribe 1)
se pinta con la ley de luminancia de arriba. Nada más cambia:

- sin constante nueva (ADR 0004); la ley y su codificación son las de 0057 y ADR 0009;
- la gamma y el techo de `realzarPerceptual` (máscara 0 con `t = 0`, gamma plena y
  `PS1.realceMax`), la rampa de `ps1Opacidad` y `visibilidadDifusa` siguen igual y se aplican
  antes, como hoy;
- la rama solo se alcanza con `o.perceptual` (máscara escrita solo con cielo calibrado).

### Fuera de alcance (deuda #799, abierta con este prerregistro)

- **Placas** (`renderPlaca`, `flujoDePlaca`): flujo heurístico de luma, no anclado a catálogo; la
  ley necesita F absoluto. Entran en `pintarFot` sin `perceptual` ni máscara: byte a byte iguales.
- **Niebla sub-mlim** (`nieblaCampo`) y **exceso del velo espacial** (`veloEspacial`): sin máscara
  (`t = −1`), sin arnés de forma con la pupila. Siguen con la ley de contraste. La media del velo
  ya va al cielo (`veloSB`) y se pinta como luminancia desde antes.
- Estrellas: ADR 0043, sin cambio.

### Predicción

Copia de `resources/js/bitacora-gaia-render.js` con la condición cambiada (copia no versionada; el
resultado versionado es la corrida tras el cambio, `validacion/786/resumen.txt`, que la reproduce
cifra a cifra), el mismo arnés, mismas
celdas (la predicción usó `perceptual` como condición; en estas escenas los píxeles sin máscara
tienen F = 0 y la rama no se alcanza, así que da lo mismo que `t >= 0`):

| Objeto | D | G_disco a D/5 → D/2 → D/1 | razón D/1:D/5 | D/5 ley ÷ hoy |
|---|---|---|---|---|
| NGC 5194 | 200 / 400 | 37,17 → 13,27 → 3,71 / 37,38 → 13,55 → 3,80 | 0,100 / 0,102 | 1,07 / 1,09 |
| NGC 3031 | 200 / 400 | 56,44 → 19,88 → 6,71 / 54,16 → 20,32 → 6,85 | 0,119 / 0,126 | 1,20 / 1,21 |
| NGC 5457 | 200 / 400 | 23,08 → 7,66 → 1,89 / 23,51 → 7,78 → 1,93 | 0,082 / 0,082 | 0,98 / 0,99 |
| NGC 4594 | 200 / 400 | 24,82 → 8,65 → 2,68 / 25,88 → 8,94 → 2,80 | 0,108 / 0,108 | 1,06 / 1,10 |
| NGC 6888 | 200 / 400 | 15,06 → 6,34 → 2,58 / 14,78 → 6,59 → 2,54 | 0,171 / 0,172 | 1,02 / 1,01 |
| NGC 1952 | 200 / 400 | 35,97 → 12,73 → 4,01 / 37,28 → 13,70 → 4,32 | 0,111 / 0,116 | 1,12 / 1,14 |
| NGC 2068 | 200 / 400 | 19,38 → 5,38 → 1,21 / 20,95 → 6,31 → 1,42 | 0,062 / 0,068 | 0,97 / 0,98 |
| NGC 7635 | 200 / 400 | 3,14 → 0,91 → 0,34 / 3,43 → 1,03 → 0,36 | 0,108 / 0,105 | 1,13 / 1,08 |

**Signo predicho por celda:** a D/2 y D/1 el disco baja frente a hoy en las 16 parejas
(D/1: de 0,42-0,65 a 0,06-0,17 de la razón); a D/5 (p_salida 5 mm, dim ≈ 0,51) queda dentro de
−3 % / +21 % de hoy. Ninguna celda predice subida a D/1.

### Casos malos (calculados antes de fijar los listones)

| Caso | Qué es | razón D/1:D/5 del disco | D/5 caso ÷ hoy |
|---|---|---|---|
| Ley de hoy (`validacion/786/hoy.txt`) | contraste, no cae con la pupila | 0,42-0,65 (16/16 ≥ 0,42) | 1 |
| Doble atenuación (`validacion/786/doble.txt`) | `F·dim` dentro de la ley (dim dos veces) | 0,000-0,010 (16/16 ≤ 0,010) | 0,63-0,82 |

La doble atenuación es el fallo «la rampa la da por vista pero no llega a la pantalla»: a D/1 el
disco pinta < 0,2 DN en las 16 parejas.

### Listones (celdas juzgadas: 8 objetos × D 200 y 400 mm = 16 parejas)

- **L1 (forma):** G_disco estrictamente decreciente D/5 > D/2 > D/1 **y**
  0,02 ≤ G_disco(D/1) / G_disco(D/5) ≤ 0,30. Rechaza hoy (≥ 0,42) y la doble atenuación (≤ 0,010).
- **L2 (amplitud a pupila grande, suelo):** G_disco(D/5) con la ley ≥ 0,90 × G_disco(D/5) de hoy.
  Rechaza la doble atenuación (≤ 0,82). Es la guarda contra «visible para la rampa, invisible en
  pantalla» en el régimen donde el objeto debe verse.

- **L0 (pareja juzgable):** G_disco(D/5) con la ley ≥ 2 DN. Si no, la pareja cuenta como fallo
  (el total sigue en 16): por debajo, la razón de L1 la decide la cuantización de 8 bits. La
  predicción más baja es NGC 7635 a 200 mm, 3,14 DN.

**Veredicto:** «forma arreglada» si L0, L1 y L2 se cumplen en ≥ 15 de 16 parejas. Si no, se revierte
el cambio de producción y la deuda #786 sigue abierta con lo medido.

Los umbrales 0,02 / 0,30 / 0,90 se eligieron **después** de ver la predicción y los casos malos
(post-hoc): aceptarlos es decisión del dueño. Margen con la predicción: L1 0,062 frente a 0,02
(×3,1) y 0,172 frente a 0,30 (×1,7); L2 0,97 frente a 0,90. Margen con los casos malos: L1 0,42
frente a 0,30 y 0,010 frente a 0,02 (×2); L2 0,82 frente a 0,90.

### Puntos de CODING_STANDARDS § Prerregistros

- **Caso malo rechazado:** tabla de arriba; los dos rechazados por L1 en 16/16, la doble también
  por L2 en 16/16.
- **Potencia en todo el rango libre:** la ley no tiene parámetro libre (sin constante nueva); no hay
  intervalo que barrer.
- **Referencia no degenerada:** L1 divide por la celda D/5 del mismo objeto y apertura; cada
  combinación juzga 3 celdas (D/5, D/2, D/1), no solo la de referencia.
- **Grados de libertad:** ninguno ajustado con estos datos.
- **Forma separada de la amplitud:** L1 es una razón (forma con la pupila, amplitud fuera); L2 es
  amplitud a D/5, por separado.
- **Signo predicho:** escrito por celda arriba.
- **Alcance:** juzga solo PS1 con máscara (galaxias y nebulosas), con SQM 21, T 0,9, AFOV 52°,
  D 200/400 mm y el anillo de 1′-3′; el veredicto vale para esas condiciones, no para otro cielo
  u otra apertura. Placas, niebla y velo espacial
  fuera, deuda #799 abierta ahora. NGC 6720 (M57) fuera del juicio: el anillo de 1′-3′ cae fuera
  del objeto (G_disco ≤ 0,2 DN con las tres leyes); su núcleo es informativo. Los núcleos no se
  juzgan: con la ley a D/5 saturan (234 DN = 255 − fondo) y la razón queda capada.
- **Controles del mismo régimen:** las galaxias están fuera del plano; NGC 6888, M1, M78 y
  NGC 7635 son nebulosas de la Vía Láctea (emisión y reflexión), con el entorno y la luz que #701
  pedía.

### Invariantes (se comprueban al implementar)

- I1. Glow del globular: `harness_halo_ab_779.js` da el mismo `resumen.txt` que en 0057 (la rama
  para t = 1 es la misma expresión).
- I2. Escena sin máscara (sin PS1 ni cúmulo) y placas: píxel a píxel iguales a hoy
  (`scripts/test_glow_luminancia_780.js`, que pasa a afirmar la ley nueva en máscara 0).
- I3. Batería rápida: solo los rojos de `ESPERADOS`. Un test de PS1 que fije DN y se mueva se
  actualiza citando este ADR, y se lista en el informe.

### Revisión del prerregistro

Revisado por un subagente limpio sobre b024af9: listo salvo un hueco (suelo del denominador de L1
y regla de la pareja no juzgable), cerrado con L0, y un matiz de alcance (condiciones del juicio),
escrito arriba. Ningún umbral cambió tras la revisión.

### Juicio del dueño

No hay ciego. La aceptación es del dueño tras ver M51 y M101 en producción a bajo y alto aumento.

## Resultado

Medido tras el cambio con `node scripts/harness_ley_difusa_786.js --salida
simulador_ocular/docs/validacion/786/resumen.txt`: **16/16 parejas con L0, L1 y L2 → forma
arreglada**. Las cifras coinciden con la predicción (razón D/1:D/5 0,063-0,172; D/5 ÷ hoy
0,97-1,21; D/5 mínimo 3,14 DN). M57 informativo, sin cambio de lectura.

- I1: `harness_halo_ab_779.js` da el mismo `resumen.txt` de 0057 (solo cambia la línea del SHA).
- I2: `scripts/test_glow_luminancia_780.js` en verde, con la máscara 0 afirmando la ley nueva y
  los píxeles sin máscara igual que antes.
- I3: batería rápida 153/153 en verde; ningún test de PS1 tuvo que moverse.

### Cifras rehechas en la revisión de código

La revisión de Standards pidió origen versionado para las tablas «hoy» y «casos malos». Se
rehicieron con `scripts/spike_786_casos.js`. «Hoy» sale idéntica. La doble atenuación da 0,000-0,010 y
0,63-0,82 donde el prerregistro decía 0,002-0,009 y 0,63-0,79 (la primera copia no se guardó).
Sigue rechazada por L1 y L2 en 16/16. Ningún umbral cambió.

## Alternativas descartadas

- **Unificar también placas y niebla ahora:** su F no es absoluto (placas) o no tienen máscara ni
  arnés de forma (niebla, velo); aplicarles la ley sería un número sin anclar. Va a #799.
- **Quitar la gamma de `realzarPerceptual` en la máscara 0 antes de la ley:** cambiaría a la vez
  forma con la pupila y amplitud a D/5, dos efectos en un solo cambio. Se mantiene igual que hoy.
  Medirlo por separado si el dueño ve PS1 demasiado contrastado.

## Consecuencias

- Las galaxias y nebulosas PS1 se apagan con el aumento como el cielo: M101 a D/1 queda a ~2 DN
  sobre el fondo. Es lo físico, pero cambia lo que el usuario veía.
- Queda una sola ley para todo difuso con máscara (juzgada en las condiciones del alcance); la deuda se estrecha a placas, niebla y velo
  espacial (#799).
