# Prerregistro — el brillo de las regiones HII sin fotometría se mide en PS1

Fecha: 2026-12-06
Estado: ejecutado. M1 falla; **el dueño decide aplicar la regla igualmente** (post hoc, sección final). Ticket: #701.
Enmendado por: ADR 0047 (brillo desde el continuo de radio; PS1 resta el borde de las HII extensas).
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
Son 1504. Se estratifican en 4 tramos de igual anchura en log10(`r_e`) entre
9″ y 110″ (142, 497, 564 y 301 candidatas), y en cada tramo se toman 10 a paso
fijo en AR: **40 galaxias**. NGC 7808, NGC 940, NGC 2314, NGC 3070, NGC 3652,
NGC 4087, IC 786, NGC 4648, NGC 5337, A 1717+73, A 2359+23A, NGC 1012, IC 2179,
NGC 2960, NGC 3485, NGC 4033, NGC 4476, NGC 5061, NGC 5645, NGC 6792,
A 2357+47, NGC 799, NGC 1569, NGC 2713, NGC 3294, NGC 3898, A 1222+70,
NGC 4691, NGC 5375, NGC 6166, NGC 7814, NGC 1090, NGC 1638, NGC 2742,
NGC 3351, NGC 3930, NGC 4314, NGC 4694, Holmberg V, NGC 6015.

La muestra cubre `r_e` 9,16–104,29″ (1,06 dex, desviación típica de log10 `r_e`
0,29) y `μ_modelo` 20,08–24,46 mag/″² (4,38; desviación típica 1,09). Todas las
cifras salen de `node scripts/spike_701_controles_fotometria.js`.

**HII con magnitud medida, solo informativas.** IC 63, NGC 1982, NGC 6888 y
NGC 7635 (HII con magnitud de catálogo, Dec > −30°, `ps1CabeEnParche`, a más
de 3 `r_e` de toda galaxia y con μ_e de la fila > `MU_MIN` + 0,01, es decir,
sin recortar). Se miden y se publican, pero **no juzgan nada**. La revisión de
`42ade38` mostró por qué no pueden: IC 63 es en buena parte de reflexión; en
M43 entra luz de M42 y su vacío cae en Orión; NGC 7635 reparte la magnitud de la
burbuja (~3′) en un tamaño de 15′; NGC 6888 falla L3. Con dos de ellas, el caso
malo de un listón de color pasaba (rangos 0,82 y 0,71 frente a 1,0).

## Listones

1. **M1 — el método mide.** Sobre las galaxias medibles, mínimo **30 de 40**:
   `δ_gal = mediana(Δ)` y `σ_gal = 1,4826·MAD(Δ)` ≤ **0,45 mag**.
2. **M1b — sin sesgo de tamaño.** Pendiente de Theil-Sen (mediana de las
   pendientes de todos los pares; igual en M1c) de Δ frente a log10(`r_e`) en las mismas galaxias: |pendiente| ≤
   **0,47 mag/dex** (0,5 mag de sesgo a lo largo de los 1,06 dex de la
   muestra). Busca la resta de fondo del stack, que se come la emisión extendida
   y haría Δ mayor cuanto más grande es el objeto.
3. **M1c — sin sesgo de brillo.** Pendiente de Δ frente a `μ_modelo` (no frente
   a `μ_PS1`, que comparte el error de medida con Δ y daría pendiente positiva
   aunque el método fuera perfecto): |pendiente| ≤ **0,114 mag por mag/″²**
   (0,5 mag a lo largo de los 4,38 mag/″² de la muestra). Busca el residuo de
   cielo, que pesa más cuanto más débil es el objeto (`bitacora-ps1.js`,
   cabecera).
4. **Dentro del rango calibrado.** Una de las 9 filas solo toma su magnitud
   medida si su `μ_PS1` cae entre el mínimo y el máximo de `μ_PS1` de las
   galaxias medibles **y** su `r_e` entre el mínimo y el máximo de las mismas;
   si no, queda **fuera** del catálogo. Con la muestra prevista (hasta 104,29″),
   IC 1795 (108″) quedaría fuera por tamaño.
5. **L4 del ADR 0045, otra vez:** `test_nebulosas_emision_reflexion.js`,
   `test_golden_difusas.js` y la batería rápida, sin rojos nuevos.

Con menos de 30 galaxias medibles, o si falla M1, M1b o M1c, se aplica la vía de
escape.

## Caso malo rechazado

- **Fotometría que no mide nada.** Daría `Δ = constante − μ_modelo`, con la
  dispersión del μ del modelo entre las 40 galaxias: **σ = 1,05** (sin red, con
  el spike). M1 (0,45) la rechaza a ×2,3.
- **Resta de fondo que se come lo extendido.** Un sesgo de 1 mag de punta a
  punta de la muestra (1,06 dex) es una pendiente de **0,95 mag/dex**. M1b
  (0,47) lo rechaza a ×2,0.
- **Residuo de cielo que crece hacia lo débil.** Un sesgo de 1 mag a lo largo de
  los 4,38 mag/″² de la muestra es una pendiente de **0,228**. M1c (0,114) lo
  rechaza a ×2,0.

**Potencia con ruido** (lo imprime el spike). Error típico de la pendiente en el
peor caso que M1 admite (σ = 0,45, n = 30): por mínimos cuadrados con ruido
normal, 0,28 mag/dex en M1b y 0,077 en M1c. Theil-Sen, con una eficiencia
asintótica del ~91 % (Sen 1968), lo multiplica por 1/√0,91: **0,297** y
**0,081**. A cambio, un atípico no arrastra la pendiente. El listón queda a
**1,59** errores típicos de 0 y del caso malo en M1b, y a **1,41** en M1c. Con
aproximación normal, un método bueno falla M1b el **11 %** de las veces y M1c el
**16 %**; el caso malo pasa M1b el **5,6 %** y M1c el **7,9 %**. Con σ menor,
todas estas tasas bajan. Se acepta: la muestra no puede crecer sin horas de
descargas, y el fallo de un método bueno cae en la vía de escape, que es la
situación de `main`, no un daño.

## Potencia, referencia, grados de libertad, forma

- **Rango libre:** no se ajusta ningún parámetro. El k de los vacíos lo elige el
  catálogo (que estén limpios), no los datos.
- **Grados de libertad:** M1 estima la mediana con los datos que juzga; M1b y
  M1c estiman dos parámetros (recta). La MAD y las pendientes llevan dentro esos
  grados de libertad; el error típico de arriba usa n − 1 con n = 30.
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
5. **Alcance:** controles HII calibrados ~3 mag/″² más débiles que el modelo de
   las filas, y tamaños de galaxia que no cubrían 9–30″. Ahora las galaxias van de 9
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

## Cierre de la revisión de `a016a24`

1. **M1b sin potencia.** Con 20 galaxias a paso fijo, la muestra cubría
   0,88 dex y el error típico (~0,60) se tragaba el listón. Ahora la muestra es
   de 40, estratificada en log10 `r_e` (1,06 dex, desviación típica 0,29), con
   el error típico calculado (0,28) y la potencia escrita.
2. **M1c sesgado por construcción.** La regresión es ahora contra `μ_modelo`, que
   no comparte el error de medida con Δ.
3. **Alcance de tamaño.** El listón 4 exige también que `r_e` caiga dentro del
   rango medido. IC 1795 quedará fuera si la muestra no pasa de 104,29″.
4. **Cifras sin origen.** Los rangos (1,06 dex, 4,38 mag/″²), las desviaciones
   típicas, los listones, los casos malos y los errores típicos los imprime el
   spike. El «1,09 dex» de la regla desaparece.

## Cierre de la revisión de `f75ec25`

1. **Atípicos en la pendiente.** El error típico daba por hecho un ruido normal,
   y un Δ atípico (NGC 1569 con su extinción, NGC 6166 con su luz intracúmulo,
   galaxias débiles) movía una pendiente de mínimos cuadrados más de lo que ese
   error dice. Se fija antes de medir: **pendiente de Theil-Sen** en M1b y M1c,
   sin cambiar los umbrales. Nada se recorta: σ ya era MAD, δ ya era mediana.

## Cierre de la revisión de `fd081bc`

1. La autocomprobación de Theil-Sen no corría con `--juicio`: ahora va antes.
2. Las tasas de potencia no recogían el factor de Theil-Sen: ahora las imprime
   el spike (arriba).

Revisiones: `42ade38` (10 huecos), `a016a24` (4 huecos), `f75ec25` (1 hueco
menor), `fd081bc` (1 hueco y 1 cifra), cerrados en el commit siguiente a cada
uno; `4008c2a`, sin huecos.

## Resultado

Salida literal en `docs/validacion/hii_mu_asumida_701.md`.

| Listón | Medido | Umbral | Veredicto |
|---|---|---|---|
| Galaxias medibles | 38 de 40 (IC 786 y Holmberg V sin señal) | ≥ 30 | pasa |
| M1, σ_gal | **0,52** (δ_gal 0,46) | ≤ 0,45 | **falla** |
| M1b, pendiente frente a log10 `r_e` | 0,30 | ≤ 0,47 | pasa |
| M1c, pendiente frente a `μ_modelo` | 0,029 | ≤ 0,114 | pasa |

Por el prerregistro tocaba la vía de escape, y se aplicó en `c978126`. El dueño
la revocó después (abajo).

**Lo que dicen las cifras sin juzgar nada** (post hoc, para el dueño):

- Aunque M1 falla, el método no es ruido. El caso malo daba σ 1,05, y en las
  galaxias hay 0,52. Con esa σ, NGC 1491 da `Δ − δ_gal` = 3,21 − 0,46 =
  **+2,75**, unas 5 σ: la μ = 20,0 la pintaba mucho más brillante de lo que es.
  Eso coincide con lo que vio el dueño.
- Las HII grandes salen con Δ de 5,4–6,0: IC 417, IC 1795, IC 1871, NGC 2359 y
  NGC 6888, esta última con magnitud de catálogo. La Media Luna y el Casco de
  Thor se ven sin filtro en un 18", así que esas cifras no son su brillo: la
  resta de fondo de los stacks de PS1 se come la emisión que se extiende más allá
  del recorte. M1b no lo veía porque las galaxias de control acaban en 104″ y
  terminan dentro del recorte. Aunque M1 hubiera pasado, la regla habría apagado
  esas nebulosas sin razón.
- **Opción para el dueño, no aplicada:** meter solo NGC 1491 con su magnitud
  medida (μ_e ≈ 22,75). Exige un prerregistro nuevo, con un control de la resta
  de fondo en HII grandes. Hoy no hay una regla que lo sostenga.

## Decisión post hoc del dueño (2026-12-06): se salta M1

Tras ver el resultado, se miró si los dos grupos de Δ coincidían con el tipo
morfológico (n y B/T de la fila; salida en el fichero de validación):

| Grupo | N | Mediana Δ | σ dentro |
|---|---|---|---|
| n = 4 (elípticas y lenticulares) | 13 | 0,05 | 0,19 |
| espirales con B/T ≥ 0,3 | 15 | 0,65 | 0,23 |
| espirales con B/T < 0,3 | 10 | 0,48 | 0,54 |

Dentro de cada tipo, el método da 0,19–0,23. El 0,52 de M1 es sobre todo un
desfase de ~0,6 mag entre elípticas y espirales, y viene del catálogo o del
modelo de galaxias, no de la fotometría. El signo va contra el color esperado
(una elíptica es más roja en g − V y debería dar Δ mayor). Se abre aparte como
posible sesgo por tipo en `gen_galaxias.py` (B − V fijo por tipo, modelo n = 4).

Con esto, **el dueño decide aplicar la regla tal cual, sin cambiar ningún otro
listón**. Es una decisión post hoc, y queda declarada aquí como tal:

| HII | Δ | μ_e |
|---|---|---|
| NGC 1491 | 3,21 | 22,75 |
| IC 2162 | 3,18 | 22,72 |
| IC 4591 | 3,21 | 22,75 |
| IC 4954 | 2,98 | 22,52 |
| IC 417 | 5,36 | 24,90 |
| IC 1871 | 5,89 | 25,43 |
| NGC 2359 | 5,90 | 25,44 |
| IC 1795 | — | fuera: `r_e` 108″ > 104,29″ |
| IC 2144 | — | fuera: `r_e` 9″ < 9,16″ |

δ_gal = 0,4586. Las 6 sin parche siguen con μ = 20,0 (decisión 3). Va en
`HII_MU_MEDIDA` y `HII_FUERA` de `scripts/gen_nebulosas.py`, y lo fija
`scripts/test_hii_mu_asumida.js`.

**Riesgo aceptado y escrito:** IC 417, IC 1871 y NGC 2359 salen casi invisibles
(Δ > 5). NGC 6888, que tiene magnitud de catálogo, da el mismo Δ (5,95), así que
en las HII metidas en la nebulosidad de la Vía Láctea el método probablemente
resta nebulosa como si fuera cielo. Se avisó al dueño antes de decidir. Está
anotado como `shortcut:` en el generador.

