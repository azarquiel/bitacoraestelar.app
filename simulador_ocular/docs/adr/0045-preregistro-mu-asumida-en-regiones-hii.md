# Prerregistro — μ asumida en las regiones HII sin fotometría

Fecha: 2026-12-06
Estado: **ejecutado** el 2026-12-06: pasa (9 de 13 juzgadas dentro, 4 fuera por L3). Ticket: #701.
Enmienda a: ADR 0031 (amplía su μ asumida a una segunda clase).
Enmendado por: ADR 0046 (las 7 HII que se pintan llevan la μ medida en PS1, aplicada por decisión post hoc del dueño; IC 1795 e IC 2144 salen; las 6 sin parche siguen con la μ asumida de este ADR).

Comprometido ANTES de mirar ningún parche, render o medida de las filas nuevas.
Ningún listón se retoca tras ver la salida: si un listón falla, las filas que lo
fallan se quedan fuera del catálogo; el umbral no se mueve (disciplina de los
ADR 0012, 0015, 0022 y 0031).

## El hecho que lo motiva

El simulador no pinta NGC 1491: es `HII` en el OpenNGC, 9′×6′, sin `V-Mag` ni
`B-Mag`, y `gen_nebulosas.py` descarta toda fila sin magnitud salvo las `RfN`
(ADR 0031: «nada sobre `HII`… cada clase exige su validación»). Sin fila no hay
capa difusa ni entrada en el buscador «Cualquier objeto».

Contado el 2026-12-06 sobre `mapa/datos/ongc_nebulosas.csv` con
`python3 scripts/spike_701_hii_censo.py` (salida en
`docs/validacion/hii_mu_asumida_701.md`, que es la fuente de todas las cifras de
este ADR):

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
tamaño dan μ_e cruda de 15,95 a 27,71, **mediana 20,62** y cuartiles 19,65 y
22,01; solo **11 de 40** caen bajo el suelo `MU_MIN` = 20,0 (en las RfN eran 12
de 13). No hay amontonamiento en el suelo que haga de 20,0 «el valor de la clase».

## Lo que se decide (si pasa)

1. `CLASES_MU_ASUMIDA` pasa a `('RfN', 'HII')`, con la **misma** μ asumida =
   `MU_MIN` = 20,0. No hay parámetro nuevo. 20,0 cae dentro del rango
   intercuartílico de las HII medidas; es 0,62 mag/″² más brillante que su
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
| NGC 604 | control de exclusión | nudo de M33: la regla 2 lo deja fuera; lo fija un test (no está en el catálogo, M33 sí) |
| IC 1283 | juzgada (entra o sale por su L1/L3, como las otras 12) | su campo PS1 incluye NGC 6590 (RfN, ya pintada) a 410″. La luz de NGC 6590 (≈3,7·`r_e` = 115″) queda a ≥ 295″ del centro, fuera de la apertura de L3 (r < 135″): su Z no puede subir con luz ajena. Se monta con sus vecinos, como NGC 2064/2067 junto a M78 en el ADR 0031 |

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
   - referencia: **dos campos vacíos enteros**, el mismo lado y la misma
     descarga, a Dec **± k lados** con el primer k de 3 a 6 en que **ninguno de
     los dos** tiene una difusa del catálogo en su campo ni cae al sur de −30°
     (fuera de PS1); sin k limpio, el objeto
     es **no medible**. No es un anillo del propio parche, que en una difusa cae
     dentro del semieje (ADR 0038, requisito 2);
   - `Z = (med(r < r_e del objeto) − med(M)) / (1,4826·MAD(M))`, donde `M` son
     las medianas de 9 aperturas de radio `r_e` en rejilla 3×3 de paso 2·`r_e`
     sobre el vacío **norte**;
   - `Zvac`: el |Z| máximo de las 9 aperturas del vacío norte contra su propia
     mediana (estructura dentro de un vacío);
   - `Znulo`: la apertura central del vacío **sur** juzgada con la misma fórmula
     que el objeto (desnivel de fondo entre dos descargas sin nebulosa que
     flanquean al objeto en latitud);
   - fracción válida de una apertura = píxeles válidos / píxeles del círculo
     **entero**, contando como no válidos los que caen fuera de la imagen. Una
     apertura del vacío bajo el 30 % no cuenta; con menos de 7, o con el interior
     del objeto o la apertura nula bajo el 30 %, el objeto es **no medible**;
   - **pasa** si `Z ≥ máx(10, 2·máx(Zvac, |Znulo|))`.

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

Corrida del harness **de `f173799`** (fracción sobre el círculo entero, dos vacíos) sobre los controles, ninguno de ellos fila nueva. En los tres, k = 3 (los dos vacíos limpios al primer intento); Z y Zvac coinciden con los de la primera versión porque ninguna apertura tocaba el borde y el vacío norte es el mismo:

| objeto | papel | Z | Zvac | Znulo | listón | ¿pasa L3? |
|---|---|---|---|---|---|---|
| NGC 7635 | positivo | 235,6 | 23,2 | −5,2 | 46,4 | sí |
| NGC 2068 | positivo | 381,7 | 1,8 | 0,8 | 10,0 | sí |
| NGC 6888 | caso malo | **2,9** | 0,9 | 2,1 | 10,0 | **no** |

El umbral 10 deja al caso malo a ×3,4 por debajo. Los tres nulos vacío contra
vacío (−5,2, 2,1 y 0,8) son tres muestras más del caso «Z sin nebulosa», y la
mayor queda a la mitad del suelo de 10. La parte relativa del listón
(`2·máx(Zvac, |Znulo|)`) cubre el campo con estructura propia: en la Vía Láctea
de Cassiopeia, una apertura del vacío de NGC 7635 llega a 23,2. Un «objeto» que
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
- Hipótesis «Z positivo sin nebulosa»: luz de estrellas sin resolver
  (G > `mascaraProf`, más densa hacia el plano) o un desnivel de cielo entre
  descargas. Predice el **mismo signo** que la positiva, así que no se separa
  por el signo sino por la medida: `Znulo` es exactamente ese caso, medido por
  fila entre dos vacíos que flanquean al objeto en latitud, y el listón exige
  despegarse el doble de él.
- Hipótesis contraria «la HII es Hα casi pura y la banda g no la recoge» (la del
  ADR 0026 y #263): Z ≈ 0, como NGC 6888 ⇒ la fila queda fuera. No hay
  republicación en otra banda: #263 midió que r da lo mismo que g.
- La μ asumida tiene signo conocido sin medir: 20,0 frente a la mediana medida
  de la clase (20,62) pinta, en mediana, **0,62 mag/″² más brillante** de lo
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

## Cierre de la revisión (2026-12-06)

Revisado el commit `385175f` por un subagente con contexto limpio. Huecos y
cómo se cierran:

1. **Un solo caso malo, y sin el caso «Z positivo sin nebulosa».** Se añade
   `Znulo` por fila (vacío sur contra vacío norte) y entra en el listón. Medido
   en los tres controles: −5,2, 2,1 y 0,8.
2. **Desnivel de cielo entre descargas no recogido por el denominador.** Lo mide
   `Znulo`, con los dos vacíos a ±k lados del objeto.
3. **La fracción válida no contaba los píxeles fuera de la imagen.** Ahora
   cuenta el círculo entero (`apertura()` en el harness).
4. **El vacío sur no se comprobaba.** Se exige que los dos estén limpios, k de 3
   a 6; si no, no medible.
5. **NGC 604 sin test, y el criterio 4 del ticket sustituido sin decirlo.** El
   criterio 4 («la luz de M33 no sube») se cumple **por construcción**: la regla
   de nudos deja NGC 604 fuera del catálogo, así que el campo de M33 recibe las
   mismas filas que hoy. Lo fija un test.
6. **El harness solo imprimía L2 y `Zvac`.** Ahora imprime PASA/FALLA de L1, L2
   y L3 con el listón calculado.
7. **Luz duplicada con otras nebulosas.** Medido con la geometría de catálogo:
   de las 13 juzgadas, solo IC 1283 comparte campo PS1 con una difusa ya
   pintada (NGC 6590). Va como informativa; el montaje con vecinos es el de
   siempre.

L2 pasa casi por construcción, porque el anclaje escala a `magV`: detecta un
montaje roto, no juzga la hipótesis. Así se queda.

Orden de los commits: el generador se cambió **después** de `385175f` y
**antes** de correr L3 sobre ninguna fila nueva. La única corrida previa del
harness fue sobre los tres controles.

**Revisiones:** `385175f` (7 huecos), `f173799` (3 huecos, 2 riesgos) y
`6e5e18e` (**sin huecos**). L3 sobre las filas juzgadas se corre sobre
`6e5e18e`.

### Segunda revisión (sobre `f173799`)

1. **IC 1283, ¿juzgada o informativa?** Juzgada, con las mismas reglas. Su
   vecina no alcanza la apertura de L3 (cifras en la tabla del banco).
2. **El test de NGC 604 no existía.** Existe: `scripts/test_hii_mu_asumida.js`.
   Falla con 8 nudos dentro si se quita la regla (`DIST_NUDO_RE = 0`), y pasa con
   ella.
3. **La procedencia de la tabla de controles.** Escrita: harness de `f173799`,
   con k = 3.
4. **Vacío sur fuera de PS1.** Un vacío al sur de −30° cuenta como no limpio. De
   las 13, el vacío sur más meridional a 6 lados queda en −28,9° (IC 4591): no
   le toca a ninguna, pero la regla queda escrita.

## Lo que hay que decir aunque todo pase

- El buscador y la ficha enseñan `mag X` también cuando la magnitud es
  derivada. Ya pasaba con las 25 RfN del ADR 0031; con esto pasa en hasta 19 HII
  más. No se arregla aquí.
- L3 prueba que PS1 ve algo donde dice el catálogo; no prueba que su brillo sea
  20,0.

## Resultado (2026-12-06), sobre `6e5e18e`

`node scripts/harness_hii_mu_asumida.js NGC1491 IC0417 IC0448 IC1274 IC1283 IC1795
IC1871 IC2144 IC2162 IC4591 IC4954 NGC2359 NGC7822`; salida literal en
`docs/validacion/hii_mu_asumida_701.md`. Las 13 con k = 3: el rango 4…6 no
llegó a usarse, así que ningún veredicto depende de él. L1 y L2
pasan en las 13 (mordida `false`, 0 NaN en el lienzo, |Δ| ≤ 0,00 mag), así que
la clase entra. L3:

| fila | Z | Zvac | Znulo | listón | L3 |
|---|---|---|---|---|---|
| NGC 1491 | 412,2 | 3,9 | 1,9 | 10,0 | **pasa** |
| IC 417 | 18,5 | 4,5 | −1,2 | 10,0 | pasa |
| IC 1795 | 101,9 | 13,2 | 6,5 | 26,5 | pasa |
| IC 1871 | 18,8 | 3,0 | −2,4 | 10,0 | pasa |
| IC 2144 | 1160,2 | 1,5 | 9,5 | 19,1 | pasa |
| IC 2162 | 251,3 | 1,4 | 0,1 | 10,0 | pasa |
| IC 4591 | 856,1 | 4,9 | 187,9 | 375,9 | pasa |
| IC 4954 | 185,9 | 1,4 | −2,7 | 10,0 | pasa |
| NGC 2359 | 29,9 | 1,3 | −7,1 | 14,2 | pasa |
| IC 448 | 12,6 | 1,6 | 12,2 | 24,4 | **fuera** |
| IC 1274 | 60,5 | 1,0 | 156,8 | 313,5 | **fuera** |
| IC 1283 | 4,3 | 1,2 | 1,6 | 10,0 | **fuera** |
| NGC 7822 | −9,8 | 2,2 | −6,5 | 12,9 | **fuera** |

Las cuatro fuera van a `HII_FUERA` en `gen_nebulosas.py`, con su cifra. No se ha
movido ningún umbral. Lo que dicen:

- IC 1283 y NGC 7822: PS1 no las ve (Z por debajo de 10, como NGC 6888).
- IC 448 e IC 1274: el objeto se despega del vacío norte, pero el vacío sur se
  despega igual (`Znulo` 12,2 y 156,8). Con ese desnivel de fondo, la señal no se
  puede atribuir a la nebulosa. Es justo el caso que el nulo se añadió a cazar.
- IC 4591 pasa con un `Znulo` de 187,9: su vacío sur también tiene luz, pero el
  objeto la dobla de largo (856,1 frente a 375,9).

Catálogo: 348 filas (333 + 15 HII). Entran con μ asumida las 9 que pasan y las 6
sin juicio. Fijado en `scripts/test_hii_mu_asumida.js`, que en `main` da 19
fallos y aquí ninguno.

**L4 — pasa.** Sobre el catálogo final: `test_nebulosas_emision_reflexion.js`
sale con 0 (38 `ok`; M78, NGC 2023, NGC 7635 y NGC 6888 conservan sus cinco
veredictos), `test_golden_difusas.js` da «todo bit a bit» y
`bateria.js --rapida` no deja rojos nuevos: los 3 rojos son los de
`ESPERADOS` (#294, #672), y el único nuevo, `test_dso_texturas.js`, era el
informe de texturas sin regenerar (ahora cuenta 9 pendientes del banco, servidas
por el proxy).

**El riesgo 3 del ticket (NGC 1432, la nebulosa de Maia tipada HII).** No se
pinta: no cabe en el parche (`ps1CabeEnParche` = `false`), así que no hay render
que medir. Entra al buscador con la mag derivada 4,08, que es el problema general
de «Lo que hay que decir»: el buscador no distingue una magnitud derivada de una
medida.


**Corrección tras la revisión del código.** La mediana y los cuartiles de las
HII con magnitud se escribieron a mano en `385175f` (20,63; ≈19,5 y ≈21,7). Ahora
salen del script (20,62; 19,65 y 22,01). Ninguna regla ni listón dependía de
ellas: 20,0 sigue dentro del rango intercuartílico.
