# Prerregistro — μ asumida en las regiones HII sin fotometría

Fecha: 2026-12-06
Estado: prerregistrado, pendiente de revisión. Ticket: #701.
Enmienda a: ADR 0031 (amplía su μ asumida a una segunda clase).

Comprometido ANTES de mirar ningún parche, render o medida de las filas nuevas.
Ningún listón se retoca tras ver la salida: si un listón falla, las filas que lo
fallan se quedan fuera del catálogo; el umbral no se mueve (disciplina de los
ADR 0012, 0015, 0022 y 0031).

## El hecho que lo motiva

El simulador no pinta NGC 1491: es `HII` en el OpenNGC, 9′×6′, sin `V-Mag` ni
`B-Mag`, y `gen_nebulosas.py` descarta toda fila sin magnitud salvo las `RfN`
(ADR 0031: «nada sobre `HII`… cada clase exige su validación»). Sin fila no hay
capa difusa ni entrada en el buscador «Cualquier objeto».

Contado el 2026-12-06 sobre `mapa/datos/ongc_nebulosas.csv`:

- **42** filas `HII` sin magnitud. **15** tampoco traen `MajAx` y el generador las
  seguiría descartando (`not maj`): fuera de alcance.
- De las **27** con tamaño, **8 son nudos de otra galaxia**: su centro cae a menos
  de 3 `r_e` de una fila de `galaxias.csv` (NGC 604, NGC 595 e IC 135 en M33, a
  0,2–0,6 `r_e`; NGC 1737, NGC 1760, NGC 1899, NGC 1935 y NGC 2032 en la LMC, a
  0,8–1,8 `r_e`). Ninguna de las otras 19 cae a menos de 3 `r_e` de ninguna
  galaxia.
- De las 19 restantes, **13 tienen parche posible** (Dec > −30° y
  `ps1CabeEnParche`): IC 417, IC 448, IC 1274, IC 1283, IC 1795, IC 1871,
  IC 2144, IC 2162, IC 4591, IC 4954, NGC 1491, NGC 2359, NGC 7822.
  **3 no caben** en el parche (NGC 281, NGC 1432, IC 5068) y **3 están al sur**,
  fuera de PS1 (IC 2599, NGC 2736, NGC 3576).

Lo que cambia respecto de las RfN: en la clase HII la magnitud del catálogo
**sí** se comporta como fotometría de la nebulosa. Las 40 HII con magnitud y
tamaño dan μ_e cruda de 15,95 a 27,71, **mediana 20,63** y cuartiles ≈19,5 y
≈21,7; solo **11 de 40** caen bajo el suelo `MU_MIN` = 20,0 (en las RfN eran 12
de 13). No hay amontonamiento en el suelo que haga de 20,0 «el valor de la clase».

## Lo que se decide (si pasa)

1. `CLASES_MU_ASUMIDA` pasa a `('RfN', 'HII')`, con la **misma** μ asumida =
   `MU_MIN` = 20,0. No hay parámetro nuevo. 20,0 cae dentro del rango
   intercuartílico de las HII medidas; es 0,63 mag/″² más brillante que su
   mediana. Este valor no se interpreta como una medición física.
2. **Regla de exclusión de nudos**, fijada aquí con la geometría de catálogo y
   sin ver ningún parche: una HII sin magnitud cuyo centro cae a menos de
   **3 `r_e`** de una galaxia de `galaxias.csv` no recibe μ asumida. Su brillo
   superficial es el de una región HII extragaláctica, no el de una galáctica, y
   su luz ya forma parte de la galaxia anfitriona (riesgo de duplicarla). Margen:
   los 8 nudos están a ≤1,8 `r_e` y ninguna de las otras 19 a menos de 3.
3. Las 6 sin parche posible (3 grandes, 3 al sur) **entran** al catálogo y al
   buscador, y no se pintan: `ps1CabeEnParche` y la cobertura de PS1 ya las
   apagan, igual que a las RfN equivalentes del ADR 0031. Ningún listón las juzga
   (ver «Alcance»).
4. Las que fallen L1 o L3 quedan fuera del catálogo con una lista explícita en
   el generador (`HII_FUERA`), cada una con su cifra medida.

## Banco

| Objeto | Papel | Por qué |
|---|---|---|
| NGC 1491 | positivo (el del ticket) | HII sin magnitud, 9′, Dec +51° |
| las otras 12 con parche posible | juzgadas | mismas reglas |
| NGC 7635 | control positivo | HII con magnitud; PS1 la ve (#263: 68 % >3σ en el centro) |
| NGC 2068 (M78) | control positivo | el control del ADR 0031 |
| NGC 6888 | **caso malo** | HII con magnitud cuya estructura **no está** en los datos de PS1 (#263, en g y en r) |
| NGC 604 | control de exclusión | nudo de M33: la regla 2 lo deja fuera |

## Listones

Medidos con `node scripts/harness_hii_mu_asumida.js --catalogo <js generado> …`,
que usa el montaje de producción (`lib_parche_produccion.js`), la descarga que
replica `ps1-proxy.php` (`lib_bajar_parche.js`) y Gaia DR4 con la consulta de
`gen_fixtures_gaia.js`. Las filas nuevas no tienen textura en el banco DSO: en
producción les llega el parche por el proxy (`cfg.proxyRespaldo` = `true`), que
es lo que replica el harness.

1. **L1 — el parche llega entero.** Para cada una de las 13: `halo.mordida`
   (`ps1MascaraMuerdeEscena`) = `false` y **0** NaN en el lienzo. Falla ⇒ esa
   fila queda fuera; no se toca la máscara.
2. **L2 — la luz integrada devuelve la magnitud asumida** con su fracción de
   parche, |Δ| < 0,3 mag (listón de M78 en `test_nebulosas_emision_reflexion.js`).
   Falla en cualquiera ⇒ la derivación está mal planteada y **ninguna** HII entra.
3. **L3 — PS1 ve la nebulosa.** Es el listón que juzga la hipótesis: con μ
   asumida, el anclaje reparte la magnitud inventada sobre lo que haya en el
   parche; si PS1 no ve nebulosa, lo que se pinta es ruido de cielo y relleno de
   estrellas a brillo de nebulosa. Medida:
   - todas las estrellas de Gaia (G ≤ `mascaraProf`) quitadas con
     `ps1QuitarEstrellas` y **escena nula**, para que ninguna quede amparada
     (ADR 0038, requisito 1);
   - referencia: un **campo vacío entero**, el mismo lado y la misma descarga
     desplazados 3 lados en Dec (hacia el sur si al norte cae otra difusa del
     catálogo). No es un anillo del propio parche, que en una difusa cae dentro
     del semieje (ADR 0038, requisito 2);
   - `Z = (med(r < r_e del objeto) − med(M)) / (1,4826·MAD(M))`, donde `M` son
     las medianas de 9 aperturas de radio `r_e` en rejilla 3×3 de paso 2·`r_e`
     sobre el vacío. Una apertura con menos del 30 % de píxeles válidos no
     cuenta; con menos de 7 aperturas, o con el interior del objeto bajo el
     30 %, el objeto es **no medible**;
   - **pasa** si `Z ≥ 10` **y** `Z ≥ 2·Zvac`, donde `Zvac` es el |Z| máximo de
     las 9 aperturas del vacío contra su propia mediana.

   Falla, o no medible ⇒ esa fila queda fuera.

   Desviación declarada del requisito 3 del ADR 0038 («un umbral en brillo
   superficial, no en σ por píxel»): el brillo superficial absoluto exigiría el
   `ZPT` de la cabecera, que el proyecto no usa porque a μ≈24 el residuo de
   cielo del stack pesa más que el error de punto cero (cabecera de
   `bitacora-ps1.js`). Lo que el 0038 rechaza es que el veredicto dependa de la
   σ por píxel de cada descarga; aquí el denominador es la dispersión de
   **medianas de apertura** del mismo tamaño, medida en una descarga gemela, y
   no entra ninguna σ por píxel.

4. **L4 — no se degrada lo que estaba.** M78, NGC 7635 y NGC 6888 conservan sus
   veredictos en `test_nebulosas_emision_reflexion.js`; `test_golden_difusas.js`
   sigue bit a bit; `node scripts/bateria.js --rapida` sin rojos nuevos. Falla ⇒
   se revierte entero.

## Caso malo rechazado (medido sobre controles, antes de fijar el umbral)

Corrida del harness sobre los controles, ninguno de ellos fila nueva:

| objeto | papel | Z | Zvac | ¿pasa L3? |
|---|---|---|---|---|
| NGC 7635 | positivo | 235,6 | 23,2 | sí (≥10 y ≥46,4) |
| NGC 2068 | positivo | 381,7 | 1,8 | sí |
| NGC 6888 | caso malo | **2,9** | 0,9 | **no** (2,9 < 10) |

El umbral 10 deja al caso malo a ×3,4 por debajo. La segunda condición
(`Z ≥ 2·Zvac`) cubre un vacío con estructura propia: en el de NGC 7635, en plena
Vía Láctea de Cassiopeia, una apertura del vacío llega a 23,2; un «objeto» que
no se despegue el doble de eso no se distingue del campo.

**Potencia en el rango libre:** no hay parámetro que se ajuste. El umbral, el
desplazamiento (3 lados), el tamaño de apertura (`r_e`), la rejilla (3×3) y los
mínimos (30 %, 7 aperturas) quedan fijados aquí.

**Referencia no degenerada:** L3 no divide por una celda juzgada: el
denominador sale del campo vacío de cada objeto, no del propio objeto ni de otro
del banco.

**Grados de libertad / forma frente a amplitud:** no aplican. No hay ajuste ni
prueba de forma; L3 es una detección.

## Signo predicho

- Hipótesis «PS1 ve la HII en g»: Z grande y positivo, como NGC 7635.
- Hipótesis contraria «la HII es Hα casi pura y la banda g no la recoge» (la del
  ADR 0026 y #263): Z ≈ 0, como NGC 6888 ⇒ la fila queda fuera. No hay
  republicación en otra banda: #263 midió que r da lo mismo que g.
- La μ asumida tiene signo conocido sin medir: 20,0 frente a la mediana medida
  de la clase (20,63) pinta, en mediana, **0,63 mag/″² más brillante** de lo
  típico. No hay listón que lo juzgue: se dice aquí.

## Alcance

- Juzgadas: las **13** con parche posible.
- Entran sin juicio: las **6** sin parche posible (no se pintan; solo ganan
  buscador y ficha).
- Fuera por regla: los **8** nudos de otra galaxia y las **15** sin tamaño.
- No se toca: las HII **con** magnitud, el suelo `MU_MIN`, el banco de texturas
  DSO, las otras clases sin magnitud (`Neb`, `Cl+N`, `EmN`, `SNR`).

## Vía de escape única

Si una fila falla L1 o L3, o es no medible, se queda fuera con su cifra. Si
falla L2 o L4, no entra ninguna HII. En ningún caso se mueve μ, el umbral de L3
ni el desplazamiento del vacío.

## Lo que hay que decir aunque todo pase

- El buscador y la ficha enseñan `mag X` también cuando la magnitud es
  derivada. Ya pasaba con las 25 RfN del ADR 0031; con esto pasa en hasta 19 HII
  más. No se arregla aquí.
- L3 prueba que PS1 ve algo donde dice el catálogo; no prueba que su brillo sea
  20,0.
