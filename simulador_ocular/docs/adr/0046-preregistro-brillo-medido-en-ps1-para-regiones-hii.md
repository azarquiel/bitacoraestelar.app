# Prerregistro — el brillo de las regiones HII sin fotometría se mide en PS1

Fecha: 2026-12-06
Estado: prerregistrado, pendiente de revisión. Ticket: #701.
Enmienda a: ADR 0045 (sustituye la μ asumida = 20,0 por una medida en las filas
que se pintan).

Comprometido ANTES de medir ningún control ni ninguna fila. Ningún listón se
retoca tras ver la salida.

## El hecho que lo motiva

El dueño observó NGC 1491 con un dobson de 18" a 270× y 480×, SQM 21,2 y sin
filtro, y la vio bastante más débil que la simulación. Una medida exploratoria,
no prerregistrada (`scripts/spike_701_exploratorio_ngc1491.js`, salida en
`docs/validacion/hii_mu_asumida_701.md`), comparó la fotometría PS1 g con punto
cero contra el parche anclado. El simulador pinta NGC 1491 **2,21–2,49 mag/″²
más brillante** que PS1 entre 0 y 60″, mientras que en M78 los dos coinciden a
0,19–0,23 mag en el mismo radio.

El ADR 0045 ya avisaba de que L3 prueba que PS1 ve la nebulosa, no que su brillo
sea 20,0. Este prerregistro pone a prueba ese brillo.

**Lo ya visto que no puede validar la regla:** las cifras exploratorias de
NGC 1491, NGC 7635 y M78. La regla se valida solo con los controles de abajo,
que nadie ha medido.

## Lo que se decide (si pasa)

1. **La banda.** El brillo visual de una HII se toma de PS1 **g**, calibrada con
   galaxias. Es la misma razón por la que `cfg.banda` = `'g'`: es la banda más
   cercana al pico escotópico (507 nm), y en una HII ahí caen [OIII] 5007 y Hβ,
   que es lo que ve el ojo sin filtro. No hay término de color HII-galaxia: no
   hay controles HII fiables para medirlo (abajo) y, por esa razón del ojo, la g
   es la banda que se quiere.
2. **La magnitud.** Cada una de las 9 HII que pasan L3 del ADR 0045 toma

       mag = mag_asumida + (Δ − δ_gal)

   con el suelo de siempre: si la μ_e resultante queda por debajo de `MU_MIN` =
   20,0, se queda en 20,0.
3. Las **6 sin parche** (no caben o están al sur) conservan la μ asumida: no hay
   parche que medir y no se pintan. Su magnitud solo sale en el buscador, el
   problema ya apuntado en el ADR 0045.

## La medida

`scripts/harness_hii_fotometria.js`, sobre filas de catálogo:

- `Δ = μ_PS1 − μ_modelo`, en mag/″²:
  - `μ_PS1`: mediana de los píxeles de PS1 g dentro de r < `r_e`. Las estrellas
    de Gaia se quitan con `ps1QuitarEstrellas` y escena nula, que **rellena**
    sus discos por isofotas (no los deja en NaN). A esa mediana se le resta la
    misma mediana en el vacío norte de L3 (ADR 0045: Dec + k lados, primer k de
    3 a 6 con los dos vacíos limpios y al norte de −30°). Recorte nativo
    (0,25″/px) de una sola skycell, lado 2·`r_e`, `wcs=1`. Punto cero del stack:
    25 + 2,5·log10(`EXPTIME`), cada recorte con el suyo. Si el recorte llega en
    asinh (`BSOFTEN`/`BOFFSET`), se linealiza con
    `BOFFSET + BSOFTEN·2·sinh(x·ln10/2,5)`.
  - `μ_modelo`: mediana de `ps1PerfilEnParche` (el modelo de producción de la
    fila: magnitud, `r_e`, n, b/a, PA) sobre los mismos píxeles.
- **No medible** si, dentro de r < `r_e`, quedan menos del 70 % de píxeles
  válidos (los NaN son los de fuera de la skycell y los huecos saturados) en el
  objeto o en el vacío; si no hay vacío limpio; o si no hay señal sobre el
  vacío. Una fila juzgada no medible queda **fuera** del catálogo.

## Controles (fijados por regla, `scripts/spike_701_controles_fotometria.js`)

**Galaxias, para el método.** Las de `galaxias-datos.js` con Dec > −30°,
`ps1CabeEnParche`, 9″ ≤ `r_e` ≤ 110″ (el rango de las 9 HII que se pintan:
IC 2144, 9″; IC 1795, 108″) y ninguna otra difusa del catálogo en su campo.
Son 1504; se toman 20 a paso fijo en AR: A 2357+47, NGC 596, NGC 940,
NGC 1309, NGC 1888, NGC 2543, NGC 2782, NGC 3115, NGC 3423, NGC 3682, NGC 3976,
NGC 4210, NGC 4385, NGC 4540, NGC 4754, NGC 5084, NGC 5440, NGC 5792,
NGC 6269, NGC 7241.

**HII con magnitud medida, solo informativas.** IC 63, NGC 1982, NGC 6888 y
NGC 7635 (HII con magnitud de catálogo, Dec > −30°, `ps1CabeEnParche`, a más
de 3 `r_e` de toda galaxia y con μ_e de la fila > `MU_MIN` + 0,01, es decir,
sin recortar). Se miden y se publican, pero **no juzgan nada**. La revisión de
`42ade38` mostró por qué no pueden: IC 63 es en buena parte de reflexión; en
M43 entra luz de M42 y su vacío cae en Orión; NGC 7635 reparte la magnitud de la
burbuja (~3′) en un tamaño de 15′; NGC 6888 falla L3. Con dos de ellas, el caso
malo de un listón de color pasaba (rangos 0,82 y 0,71 frente a 1,0).

## Listones

1. **M1 — el método mide.** Sobre las galaxias medibles, mínimo **15 de 20**:
   `δ_gal = mediana(Δ)` y `σ_gal = 1,4826·MAD(Δ)` ≤ **0,45 mag**.
2. **M1b — sin sesgo de tamaño.** Pendiente de la recta de mínimos cuadrados de
   Δ frente a log10(`r_e`) en las mismas galaxias: |pendiente| ≤
   **0,5 mag/dex**. Busca la resta de fondo del stack, que se come la emisión
   extendida y haría Δ mayor cuanto más grande es el objeto.
3. **M1c — sin sesgo de brillo.** Pendiente de Δ frente a `μ_PS1`: |pendiente| ≤
   **0,2 mag por mag/″²**. Busca el residuo de cielo, que pesa más cuanto más
   débil es el objeto (`bitacora-ps1.js`, cabecera).
4. **Dentro del rango calibrado.** Una de las 9 filas solo toma su magnitud
   medida si su `μ_PS1` cae entre el mínimo y el máximo de `μ_PS1` de las
   galaxias medibles; si no, queda **fuera** del catálogo.
5. **L4 del ADR 0045, otra vez:** `test_nebulosas_emision_reflexion.js`,
   `test_golden_difusas.js` y la batería rápida, sin rojos nuevos.

Con menos de 15 galaxias medibles, o si falla M1, M1b o M1c, se aplica la vía de
escape.

## Caso malo rechazado

- **Fotometría que no mide nada.** Daría `Δ = constante − μ_modelo`, con la
  dispersión del μ del modelo entre las 20 galaxias: **σ = 1,07** (sin red, con
  el spike). M1 (0,45) la rechaza a ×2,4.
- **Resta de fondo que se come lo extendido.** Un sesgo de 1 mag de punta a
  punta del rango de tamaños (log10 110/9 = 1,09 dex) es una pendiente de
  0,92 mag/dex. M1b (0,5) lo rechaza a ×1,8.
- **Residuo de cielo que crece hacia lo débil.** Un sesgo de 1 mag a lo largo de
  ~3 mag/″² de rango en `μ_PS1` es una pendiente de 0,33. M1c (0,2) lo rechaza a
  ×1,7.

## Potencia, referencia, grados de libertad, forma

- **Rango libre:** no se ajusta ningún parámetro. El k de los vacíos lo elige el
  catálogo (que estén limpios), no los datos.
- **Grados de libertad:** M1 estima la mediana con los datos que juzga; M1b y
  M1c estiman dos parámetros (recta). La MAD y las pendientes llevan dentro esos
  grados de libertad; con 15–20 galaxias no cambian el veredicto.
- **Referencia no degenerada:** `δ_gal` sale de las galaxias y se aplica a las
  HII; ninguna fila se juzga contra sí misma.
- **Forma frente a amplitud.** Δ compara medianas dentro de `r_e` con el modelo
  de la fila. En las HII ese modelo es redondo y exponencial (n = 1, b/a = 1).
  Una HII con cáscara o plana cambia la mediana del modelo sin cambiar el nivel,
  así que en esas filas Δ mezcla forma y amplitud. Signo: en una cáscara con el
  centro vacío (NGC 2359), la mediana de PS1 baja ⇒ Δ sube ⇒ la fila sale **más
  débil** de lo que le tocaría por nivel. Se acepta y se dice: el error va hacia
  pintar de menos, el lado contrario al que vio el dueño.

## Signo predicho

- Hipótesis «20,0 es demasiado brillante para estas HII»: `Δ − δ_gal` > 0 en la
  mayoría de las 9. En NGC 1491, en torno a +2 (ya visto, no cuenta).
- Hipótesis contraria «20,0 es justo o se queda corto»: `Δ − δ_gal` ≤ 0. El
  suelo las deja en 20,0 y nada cambia.
- **Sesgos de método con el MISMO signo que la hipótesis:** la resta de fondo
  del stack y una nebulosidad galáctica difusa más débil en el objeto que en el
  vacío dan los dos Δ > 0. No se separan por el signo. Los separan M1b (el
  primero deja Δ creciendo con el tamaño en las galaxias) y el vacío propio de
  cada fila (el segundo lo resta).
- **Color:** en una HII, [OIII] y Hβ caen en g y poco en V, así que su g − V es
  más azul que el de una galaxia. Calibrar con galaxias la hace, en V, algo más
  brillante de lo que es. Es lo que se quiere para el ojo (decisión 1); se dice
  aquí para que nadie lo lea como error.

## Alcance

- Se juzga el brillo de las **9** HII que pasan L3. Solo cambian las que quedan
  dentro del rango calibrado.
- Las 6 sin parche conservan la μ asumida.
- No se toca: las HII con magnitud, las RfN (M78 incluida), las galaxias, el
  suelo `MU_MIN`, el render.

## Vía de escape única

Si M1, M1b o M1c fallan, o hay menos de 15 galaxias medibles, no hay forma
medida de fijar el brillo y vuelve a valer la disciplina del ADR 0031: **las 15
HII sin magnitud salen del catálogo**, como en `main`. No se mueve ningún
umbral. Las filas no medibles o fuera de rango salen una a una.

## Cierre de la revisión de `42ade38`

1. **El caso malo de M2 pasaba con dos controles HII** (0,82 y 0,71 ≤ 1,0). M2 se
   retira: las HII de control pasan a informativas y el brillo se toma de g
   calibrada con galaxias (decisión 1).
2. **Referencia con mínimo 2, justo donde el caso malo pasa.** Desaparece con M2.
3. **Forma frente a amplitud.** Se reconoce que Δ mezcla las dos en las HII, con
   su signo (sección propia).
4. **Signo de los sesgos de método.** Escrito; M1b y el vacío por fila los
   separan.
5. **Alcance:** controles calibrados ~3 mag/″² más débiles que el modelo de las
   filas, y tamaños de galaxia que no cubrían 9–30″. Ahora las galaxias van de 9
   a 110″, y el listón 4 exige que el `μ_PS1` **medido** de cada fila caiga
   dentro del rango de las galaxias. El régimen que importa es el de la medida,
   no el del modelo, que es justo lo que está en duda.
6. **Cifras sin origen.** Las exploratorias salen ahora de
   `scripts/spike_701_exploratorio_ngc1491.js`, con la salida en el fichero de
   validación. Las de «~1,3 / ~1,9» desaparecen con M2.
7. **Asinh.** El harness linealiza en vez de abortar.
8. **«Mínimo 15 de 20» sin consecuencia.** Escrita: vía de escape.
9. **Cifras del spike que no estaban en el ADR** (3 `r_e`, `MU_MIN` + 0,01):
   escritas en «Controles».
10. **El 70 % no cuenta estrellas quitadas.** Escrito en «La medida».
