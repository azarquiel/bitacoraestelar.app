# Prerregistro — el brillo de las regiones HII sin fotometría se mide en PS1

Fecha: 2026-12-06
Estado: prerregistrado, pendiente de revisión. Ticket: #701.
Enmienda a: ADR 0045 (sustituye la μ asumida = 20,0 por una medida en las filas
que se pintan).

Comprometido ANTES de medir ningún control ni ninguna fila. Ningún listón se
retoca tras ver la salida.

## El hecho que lo motiva

El dueño observó NGC 1491 con un dobson de 18" a 270× y 480×, SQM 21,2, sin
filtro, y la vio bastante más débil que la simulación. Una medida exploratoria
(fuera del repo, no prerregistrada) comparó la fotometría de PS1 g, con el punto
cero de la cabecera, con el parche anclado: el simulador pinta el núcleo y el
cuerpo de NGC 1491 **2,2–2,5 mag/″² más brillante** que PS1. En M78 los dos
coincidían a ~0,2 mag.

El ADR 0045 ya avisaba de que L3 prueba que PS1 ve la nebulosa, no que su brillo
sea 20,0. Este prerregistro pone a prueba ese brillo.

**Lo que ya se ha visto y no puede validar la regla:** la cifra exploratoria de
NGC 1491. La regla se valida solo con los controles.

## Lo que se decide (si pasa)

Para cada HII con μ asumida que pasa L3 del ADR 0045 (las 9 que se pintan), la
magnitud de la fila deja de ser la derivada de μ = 20,0 y pasa a ser

    mag = mag_asumida + (Δ − δ_HII)

con el suelo de siempre: si la μ_e resultante queda por debajo de `MU_MIN` =
20,0, se queda en 20,0. Las 6 que no se pintan (no caben o están al sur) siguen
con la μ asumida, porque no hay parche que medir; su magnitud solo aparece en el
buscador, que es el problema ya apuntado en «Lo que hay que decir» del 0045.

## La medida

`scripts/harness_hii_fotometria.js`, sobre filas de catálogo:

- `Δ = μ_PS1 − μ_modelo`, en mag/″², con:
  - `μ_PS1`: mediana de los píxeles de PS1 g dentro de r < `r_e`, con todas las
    estrellas de Gaia quitadas (escena nula) y restada la misma mediana en el
    vacío norte de L3 (ADR 0045: Dec + k lados, primer k de 3 a 6 con los dos
    vacíos limpios y al norte de −30°). Recorte nativo (0,25″/px) de una sola
    skycell, de lado 2·`r_e`, con `wcs=1`. Punto cero del stack de PS1:
    25 + 2,5·log10(`EXPTIME`), cada recorte con el suyo.
  - `μ_modelo`: mediana de `ps1PerfilEnParche` (el modelo de producción de la
    fila: magnitud, `r_e`, n, b/a, PA) sobre los mismos píxeles.
- Objeto no medible: menos del 70 % de píxeles válidos dentro de r < `r_e` (en
  el objeto o en el vacío), sin vacío limpio, o sin señal sobre el vacío. Una
  fila juzgada no medible queda **fuera** del catálogo.

Si la magnitud de la fila es la verdadera, Δ es solo el desfase entre la banda g
y V y el sistema de medida. Δ mayor que ese desfase = la fila pinta de más.

## Controles (fijados por regla, `scripts/spike_701_controles_fotometria.js`)

- **Galaxias, para el método (M1).** De `galaxias-datos.js`: Dec > −30°,
  `ps1CabeEnParche`, 30″ ≤ `r_e` ≤ 110″ y ninguna otra difusa del catálogo en
  su campo. Son 909; se toman 20 a paso fijo en AR: A 2357+47, NGC 596,
  NGC 924, NGC 1248, NGC 1625, NGC 2347, NGC 2742, NGC 3067, NGC 3370,
  NGC 3642, NGC 3955, NGC 4185, NGC 4371, NGC 4516, NGC 4697, A 1304+67,
  NGC 5364, NGC 5750, NGC 6173, NGC 7171.
- **HII con magnitud medida, para el color (M2).** HII con magnitud de catálogo,
  Dec > −30°, `ps1CabeEnParche`, no nudo y μ_e de la fila por encima del suelo
  (una fila recortada no lleva magnitud medida): IC 63, NGC 1982, NGC 6888 y
  NGC 7635. Solo cuentan las que pasan L3 del ADR 0045 (NGC 6888 ya lo falla:
  Z = 2,9).

## Listones

1. **M1 — el método mide.** Sobre las galaxias medibles (mínimo 15 de 20):
   `σ_gal = 1,4826·MAD(Δ)` ≤ **0,45 mag**. Falla ⇒ el método no sirve y se
   aplica la vía de escape.
2. **M2 — el color de las HII es estable.** Sobre las HII de control medibles
   que pasan L3 (mínimo 2): `δ_HII = mediana(Δ)` y el rango máx − mín de sus Δ
   ≤ **1,0 mag**. Falla ⇒ vía de escape.
3. **Aplicación.** Con M1 y M2 en verde, cada una de las 9 filas toma
   `mag_asumida + (Δ − δ_HII)` con el suelo de 20,0. Sin listón: es la medida.
4. **L4 del ADR 0045 otra vez:** `test_nebulosas_emision_reflexion.js`,
   `test_golden_difusas.js` y la batería rápida, sin rojos nuevos.

## Caso malo rechazado

Una fotometría que no midiera nada daría `Δ = constante − μ_modelo`, y su
dispersión sería la del μ del modelo entre los controles. Calculado sin red con
`spike_701_controles_fotometria.js`: **σ = 0,94** en las 20 galaxias y **1,13**
en las 4 HII. M1 (0,45) lo rechaza a ×2,1. M2 (rango ≤ 1,0) lo rechaza porque
con σ = 1,13 el rango esperado entre dos controles es ~1,3 y entre tres ~1,9.

## Potencia, referencia, grados de libertad, forma

- **Rango libre:** ningún parámetro se ajusta. k lo elige el catálogo (los
  vacíos limpios), no los datos.
- **Grados de libertad:** M1 y M2 estiman una sola cantidad, la mediana, con los
  mismos datos que juzgan. La MAD lleva ese grado de libertad dentro; con 15–20
  galaxias no cambia el veredicto.
- **Referencia no degenerada:** `δ_HII` sale de los controles y se aplica a otras
  filas; ninguna fila se juzga contra sí misma. Con un solo control HII medible,
  M2 no se puede evaluar ⇒ vía de escape.
- **Forma frente a amplitud:** no aplica. Se mide un nivel de brillo, no una
  forma.

## Signo predicho

- Hipótesis «20,0 es demasiado brillante para estas HII» (la que motiva esto):
  `Δ − δ_HII` > 0 en la mayoría de las 9, y en NGC 1491 en torno a +2 (ya visto,
  no cuenta como prueba).
- Hipótesis contraria «20,0 es justo o se queda corto»: `Δ − δ_HII` ≤ 0. Con el
  suelo, esas filas se quedan en 20,0 y nada cambia.
- **Signo del color, predicho:** las líneas de una HII (Hβ, [OIII]) caen casi
  enteras en g y poco en V, así que se espera `δ_HII` < `δ_gal`: la HII es más
  brillante en g que en V respecto de una galaxia. Si sale al revés, se anota;
  no cambia ninguna regla, porque se aplica `δ_HII` y no `δ_gal`.

## Alcance

- Se juzga el brillo de las **9** HII que pasan L3. Las 6 sin parche conservan
  la μ asumida y no se pintan.
- No se toca: las HII con magnitud, las RfN del ADR 0031 (M78 incluida), las
  galaxias, el suelo `MU_MIN`, el render.

## Vía de escape única

Si M1 o M2 fallan, no hay forma medida de fijar el brillo y vuelve a valer la
disciplina del ADR 0031: **las 15 HII sin magnitud salen del catálogo**, como en
`main`. No se mueve ningún umbral. Las filas no medibles salen una a una.
