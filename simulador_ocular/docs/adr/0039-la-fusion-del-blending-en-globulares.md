Fecha: 2026-11-16
Estado: propuesto
Enmienda a: 0012 (ver «Qué sustituye»)
Enmendado por: 0040 (fija el umbral de resolución); 0050 (levanta para DR4 la congelación del punto 2 de «Alcance y regla de parada»); `0066-preregistro-los-globulares-dr4-dibujan-todas-sus-filas.md` (con DR4 se dibujan todas las filas con G y ninguna sintética)

# La fusión del blending en globulares

Spike #542. Pregunta: ¿la fusión geométrica (friends-of-friends sobre el
catálogo) es la ley física correcta del blending en los globulares, en lugar del
sorteo Bernoulli del ADR 0012 (A)?

## 0. Prerregistro (escrito ANTES de correr el prototipo)

Prototipo: `scripts/harness_fusion_blending.js`, sobre
`simulador_ocular/docs/validacion/m13_gaia_dr3.csv`, con el equipo de los
arneses del ADR 0012 (D = 467 mm, 173×, SQM 21). Lee de producción `pob`
(`sigma`, `magnitudes`, `estrellasPorBin`, `completitud`, `radioPropio`),
`tabla.mRes`, `radioImagenAs`, `cHalo`, `cGrano` y `thGranoAs` (ADR 0008). Solo
la partición y el agrupamiento son código nuevo. Nada de esto toca producción.

**Convención de flujo.** La de producción: `F = 10^(−0,4·m)`, con la G de Gaia
tratada como la `m` de la LF (V). `estrellasCumulo` ya compara G contra `m_res`
así. La diferencia de banda no se arregla aquí; se declara.

**La partición (pregunta 4).** Cada estrella del catálogo lleva su flujo `F_j`
en su posición. El velo analítico lleva solo lo que el catálogo no trae:

```
V1(r) = Σ(r) · Σ_k num_k · f_k   · (1 − c(m_k, r))
V2(r) = Σ(r) · Σ_k num_k · f_k²  · (1 − c(m_k, r))
```

con `c = pob.completitud`. Nunca `F_total − ΣF_Gaia` (ADR 0003 lo prohíbe por
nombre).

**Flujo total de una región** (anillo o celda): `T = Σ_{j∈región} F_j + ∫ V1 dΩ`,
con `F_j` contado en la posición de la estrella. La partición produce
`P = D + U + ∫ V1 dΩ`: `D` es el flujo dibujado como punto, contado en la
posición donde se dibuja, y `U` es la luz catalogada no resuelta, contada donde
la deja cada ley. `∫ V1 dΩ` es el mismo término en los dos lados. Por eso el
criterio 2 es, por definición, una prueba de contabilidad del catálogo: dónde
acaba la luz de cada estrella.

- Celdas: rejilla cuadrada de lado `θ_sep = CFG.thetaSepRadios · radioImagenAs`
  sobre los offsets de cielo respecto al centro. Solo cuentan las celdas con
  `T > 0`. `∫ V1` en una celda se toma como `V1(r_centro)·θ_sep²`.
- Anillos: los seis de `harness_crowding_k.js` (≤ 0,25 / 0,5 / 1 / 2 / 4 / 8
  r_h).
- Residuo: `|P − T| / T`. Listón: **< 1e-6 en cada anillo y en cada celda**.

**Grano (criterio 3).** Por anillo:

```
R2 = ( ∫ V2 dΩ  +  Σ_{j∈anillo} F_j² ) / ∫ Σ(r)·S2_total dΩ
S2_total = Σ_k num_k · f_k²   (toda la LF)
σ_R2 = sqrt(Σ_{j∈anillo} F_j⁴) / ∫ Σ·S2_total dΩ
```

`σ_R2` es la dispersión de muestreo de la suma real. Listón: **R2 ≤ 1 + 2·σ_R2
en cada anillo**. Si falla, se mira la causa: catálogo, banda o estrellas de
campo. El listón no se mueve. Se imprime al lado el término que la partición
quita, `∫ Σ·Σ num f² c dΩ`, que es la parte que el `S2campo` de producción
contaría dos veces si la luz catalogada se quedara en su sitio.

**Las candidatas de la pregunta 2, tal cual:**

- (a) FoF con longitud de enlace `θ_sep` sobre todo el fixture. Flujo del blob
  `ΣF` y posición en el centroide pesado por flujo. Se dibuja si
  `m_blob ≤ m_res(r_centroide)`; si no, cada miembro queda en su posición. El
  flujo `D` del blob se cuenta en la celda del centroide. **No** se cuenta en
  las de sus miembros: eso haría pasar el criterio sin medirlo (ADR 0005).
- (b) La imagen es `Σ_j F_j·PSF(x − x_j)` y no se agrupa a mano. La detección
  actúa sobre los picos de esa imagen. Ningún flujo se mueve. En (b) el
  criterio 2 es una **identidad**, no evidencia: se corre como comprobación de
  que el prototipo no reubica luz. El argumento a favor o en contra de (b) es
  óptico.

**Micro-casos** para las preguntas 1 a 3, sin cuentas de estrellas. Son pares y
cadenas sintéticos con una PSF gaussiana de FWHM `0,84·θ_sep`, que es la FWHM
de Airy contra el radio del primer anillo oscuro (`1,03/1,22`). Atajo
declarado: la PSF de producción es un sprite, no una función.

**Pregunta 5.** Hay que decidir si `m_res` tiene que pasar a ser local. Se
calcula `m_res` con el fondo local: `cHalo.Fcielo` más la luz no resuelta en
celdas de lado `thGranoAs`, que es la escala a la que el ojo integra el fondo de
un punto. Se compara con el `m_res(r)` radial. Listón: **si el p95 de
|Δm_res| < 0,1 mag en todos los anillos, el radial vale como aproximación**;
si no, `m_res(x, y)`.

**Pregunta 6.** Contraste RMS de la luz no resuelta a la escala `thGranoAs`,
`δI / (Fcielo + ⟨I⟩)`, contra `cGrano.Cmin`. Si queda bajo `Cmin` en todos los
anillos, la luz no resuelta no puede dibujar los ríos y los dibujan los puntos
resueltos.

**Prohibido como argumento:** cualquier cifra de estrellas dibujadas. El
prototipo imprime flujos, residuos, razones y magnitudes, no cuentas de
dibujadas.

## 0 bis. Segundo prerregistro (#577, 2026-11-19, escrito ANTES de medir)

Repite el veredicto con criterios que puedan fallar. Arnés:
`node scripts/harness_fusion_blending.js` (banda V por defecto, solo
miembros, mismo equipo que §0). El arnés imprime el veredicto aplicando esta
regla; nadie lo decide a mano.

**Lo que ya se había visto al escribir esto** (ADR 0005, se declara):

- La salida del arnés antes de las sintéticas (#575): R2 de §0 entre 0,47 y
  1,10, diagnóstico ADR 0003 1,108 / 0,988 / 0,953 / 0,836 / 0,758 / 0,985,
  p95 |Δm_res| = 0,107 en ≤1. Con las sintéticas esas cifras cambian.
- La tabla de potencia de abajo. Lleva la realización del catálogo dentro
  (`R2cf = R2 + Δcf`). En el dominio del velo `Δcf` no se imprime, así que
  R2v no se lee de ella. En las columnas «LF entera» `Δcf` es despreciable,
  así que sí dejan ver el R2 de §0 (ya visto arriba). Ese R2 no entra en el
  veredicto.
- Del arnés con sintéticas (AC1) solo se miró el criterio 2.

**Partición (AC1).** Las sintéticas de producción (`pob.sinteticas`,
realización 0, las que dibuja `pintarCumulo`) entran en la suma como cualquier
estrella. `V1`/`V2` llevan solo los bins `m_k > mCutGeneracion`
(`C.config.mCutGeneracion = 18`, leído de producción). Las LF van en bins de
0,25 mag; el borde que parte el corte es 18,068 («borde» en lo que sigue).

**Criterio 2.** Sin cambios: (b), `< 1e-6` en cada anillo y en cada celda.

**Criterio 3, nuevo.** El doble conteo solo puede vivir donde hay velo,
`m > borde`. Por encima no hay velo: la luz la traen catálogo y sintéticas.
Dividir por el S2 de toda la LF lo diluye bajo las gigantes, y por eso §0 no
tenía potencia. Por anillo:

```
R2v = ( ∫V2 dΩ + Σ_{j∈anillo, m_j>borde} F_j² ) / ∫ Σ·S2(m>borde) dΩ
σ   = sqrt( Σ_{j∈anillo, m_j>borde} F_j⁴ ) / ∫ Σ·S2(m>borde) dΩ
```

Listón: **R2v ≤ 1 + 2σ**. **Sustituido por §0 quater (#599)** antes de medir con las correcciones de #590. `j` recorre catálogo y sintéticas (las sintéticas
nacen ≤ 17,94 y no entran).

**Doble conteo completo = contrafactual que se corre:** la misma partición con
`V2` sin el factor `(1 − c)`, o sea, el velo vuelve a llevar la luz que el
catálogo ya trae. Un anillo tiene potencia si su `R2cf` **no** pasa el listón.
Un anillo sin potencia no cuenta ni a favor ni en contra. Tabla de potencia
(corrida antes de medir):

```
              dominio del velo m > 18,068        LF entera (estadístico de §0)
anillo     R2cf    1+2σ  potencia             R2cf    1+2σ  potencia
≤0,25      1,013   1,008  sí                  1,099   1,566  NO
≤0,5       1,051   1,010  sí                  0,938   1,476  NO
≤1         1,289   1,017  sí                  0,958   1,352  NO
≤2         1,421   1,020  sí                  0,996   1,370  NO
≤4         1,483   1,030  sí                  0,700   1,427  NO
≤8         1,603   1,061  sí                  0,476   1,198  NO
```

Los seis anillos tienen potencia con `R2v`. El de ≤0,25 la tiene por poco
(1,013 contra 1,008): en el núcleo Gaia es incompleta y `c` es pequeña, así
que el doble conteo allí es pequeño. El estadístico de §0 no tiene potencia
en ninguno: confirma la lección de `AGENTS.md`.

**Conservación contra el modelo (AC3).** `(ΣF_cat+sint + ∫V1) / ∫Σ·S1_total`
por anillo. Listón **0,9-1,1** en cada anillo (fase 1 del ADR 0003). **Sustituido por §0 ter (#597)** antes de medir con las
correcciones de #590. El arnés
imprime al lado el mismo cociente con `V1` sin `(1 − c)`. Es solo
informativo: el ±10 % busca deriva del modelo y no doble conteo, y no se
fija con él.

**Fondo local.** p95 |Δm_res| **≤ 0,1** en cada anillo con celdas (pregunta 5
de §0, escala `θ_R/M`). Con las sintéticas, la luz no resuelta las incluye.
**Sustituido por §0 quinquies (#591)** antes de medir el fondo local.

**Regla del veredicto.** «Sí» exige las cuatro cosas: criterio 2, criterio 3
en todos los anillos con potencia (si no hubiera ninguno con potencia, el
criterio 3 cuenta como no pasado), conservación contra el modelo y p95 ≤ 0,1
(**esta última, sustituida por el fondo local de §0 quinquies, #591; con la
partición de DR4, el criterio 3 lo sustituye el velo contra Hubble de §0 sexies,
#590**).
Cualquier fallo da **«no se puede todavía»**. Ningún listón se mueve después
de medir.

## Resultados del segundo prerregistro (#577, 2026-11-19)

Salida: `node scripts/harness_fusion_blending.js` (M13, 467 mm, 173×, SQM 21,
`θ_sep = 1,043″`, 11 634 filas de miembros + 845 sintéticas dentro de 8 r_h).
La salida completa, con (a) FoF, producción, la pregunta 6 y los micro-casos,
está en `simulador_ocular/docs/validacion/fusion_blending_577.txt`. Abajo va
solo lo que decide.

Interpretación de AC4 (#577): «p95 |Δm_res| ≤ 0,1» se aplica tal cual, con el
estadístico de la pregunta 5 (local contra radial). El arnés no prototipa
`m_res(x, y)`, así que esa condición mide si el radial basta (#591).

```
── Criterio 2 (listón < 1e-6)
(b) imagen   0 en los seis anillos, peor celda 0, 0/12099 celdas   PASA

── Conservación contra el modelo (listón 0,9-1,1)
                   ≤0,25     ≤0,5       ≤1       ≤2       ≤4       ≤8
medida             1,110    0,986    0,953    0,836    0,758    0,985
                 NO PASA     PASA     PASA  NO PASA  NO PASA     PASA
contrafactual      1,110    0,990    0,990    1,003    0,978    1,205   (informativo)

── Criterio 3 (listón R2v ≤ 1 + 2σ; los seis anillos con potencia)
anillo      R2v       σ    1+2σ  veredicto     R2 LF entera (§0, sin potencia)
≤0,25      1,010   0,004   1,008  NO PASA            1,099
≤0,5       1,028   0,005   1,010  NO PASA            0,938
≤1         1,048   0,009   1,017  NO PASA            0,957
≤2         0,634   0,010   1,020  PASA               0,994
≤4         0,564   0,015   1,030  PASA               0,697
≤8         0,684   0,031   1,061  PASA               0,473

── Fondo local, p95 |Δm_res| (listón ≤ 0,1)
≤0,25 0,025 · ≤0,5 sin celdas · ≤1 0,109 · ≤2 0,084 · ≤4 0,046 · ≤8 0,014

══ Veredicto (§0 bis): NO SE PUEDE TODAVÍA — falla: criterio 3,
   conservación contra el modelo, p95 |Δm_res| ≤ 0,1
```

**Qué dicen los fallos** (lectura después de medir; los listones no se
mueven):

- **El criterio 3 no detecta doble conteo, detecta el modelo.** En ≤0,25 el
  contrafactual solo suma 0,003 (1,013 contra 1,010). Lo que saca R2v de
  `1 ± 2σ` es la realización del catálogo débil contra `LF·c`: exceso del
  1-5 % dentro de 1 r_h y déficit del 32-44 % fuera. Con `σ` de solo muestreo,
  el listón tiene potencia contra el doble conteo y también rechaza cualquier
  desajuste del modelo de unos pocos por ciento. Los dos efectos no se
  separan hasta que el modelo cuadre.
- **La conservación falla igual que antes de las sintéticas** (1,108 / … /
  0,758 sin ellas). #575 solo arregló el anillo exterior, como avisaba el
  ticket. El contrafactual `V1` sin `(1 − c)` queda dentro del ±10 % en ≤2 y
  ≤4: ese listón no distinguiría doble conteo (por eso era informativo).
- **El fondo radial no vale en ≤1 r_h** (0,109). Ya lo decía el punto 5 con
  0,111; el arnés todavía clasifica con el `m_res` radial.

**Prerrequisitos nuevos:**

- #590: que el modelo del cúmulo (perfil, normalización de la LF y
  completitud `c(m, r)` para m > 18) cuadre con el catálogo de M13. Cubre el
  criterio 3 y la conservación.
- #591: que el arnés mida con `m_res(x, y)` y que la condición del fondo se
  vuelva a prerregistrar. **Hecho en §0 quinquies: pasa** (guion aparte, sobre
  DR4).

## Atribución de los fallos del modelo (#590, spike, 2026-11-20)

Solo mide (criterio 1 de #590). No toca producción, ni el velo, ni los
listones de §0 bis, y no cambia el veredicto. Arnés:
`node scripts/harness_fusion_blending.js --atribucion [--corte-g 18.5]`.
Cuando se escribió, sin flags la salida era idéntica a
`fusion_blending_577.txt`. Desde #594 el arnés aplica por defecto el corte
del fixture; `--corte-g 99` lo quita. Salida completa en
`simulador_ocular/docs/validacion/atribucion_590.txt`.

**Medida.** Por anillo y por rango de V (bordes en `borde ± 1, 2, 4` mag, en
bordes de bin): catálogo contra `∫Σ·num·c dΩ`, sintéticas contra
`∫Σ·num·(1 − c) dΩ`, en cuentas, flujo y flujo². `ΔS1` y `ΔR2v` son lo que
aporta cada rango al residuo de la conservación y de R2v. Por construcción
suman el residuo de §0 bis (≤4: `ΣΔS1 = −0,241` ⇒ 0,759).

**1. Truncado de la consulta, que `c(m, r)` no conoce.** Es el fallo de
≤2 y ≤4. El fixture llega a G ≤ 18,50 (V ≲ 18,61; V−G mediana 0,109 en
G > 18,25), y `completitud` pone el codo en `gaiaM50 = 20`. Producción
también corta: `magConsultaGaia(467, 0,9, 173) = 19,17`, techo
`GAIA_MAG_TOPE = 20`.

| anillo | cat/`num·c` 18,07-19,07 | 19,07-20,07 | ΣΔS1 (m > borde) | ΣΔR2v |
|---|---|---|---|---|
| ≤2 | 0,429 (c 0,91) | 2 de 3 684 | −0,103 | −0,366 |
| ≤4 | 0,454 (c 1,00) | 2 de 3 838 | −0,147 | −0,436 |
| ≤8 | 0,576 (c 1,00) | 4 de 1 123 | −0,128 | −0,316 |

Contrafactual `c·[V ≤ 18,609]` (`--corte-g 18.5`, fracción del bin): la
conservación de ≤2/≤4 pasa de 0,836/0,758 a 0,932/0,906 y R2v de
0,634/0,564 a 0,954/1,007. Las cuatro pasan.

**2. Completitud del núcleo demasiado pesimista.** Es el fallo de R2v en
≤0,25 / ≤0,5 / ≤1. El catálogo trae más estrellas que `num·c` justo donde
`c < 1`. En los brillantes con `c = 1` (14,07-16,07) cuadra: 0,96 / 0,99 /
0,84. Así que no es ni el perfil ni la normalización.

| anillo | 17,07-18,07 cat/mod (c medio) | 18,07-19,07 cat/mod (c medio) | ΔR2v 18-19 | R2v − 1 |
|---|---|---|---|---|
| ≤0,25 | 3,23 (0,16) | 3,9 (0,002) | 0,010 | 0,010 |
| ≤0,5 | 1,70 (0,46) | 1,9 (0,02) | 0,028 | 0,028 |
| ≤1 | 1,15 (0,88) | 1,04 (0,23) | 0,050 | 0,048 |

El codo de crowding (`mCrowd` con `gaiaCrowdingK = 30` y
`gaiaFwhmAs = 0,6`, ancla sin revisar) adelanta la pérdida de Gaia en el
núcleo. Con el corte de 1, ≤1 sube a 1,30 y R2v a 1,073.

**3. Anillo ≤8: exceso a toda magnitud.** Con `c = 1`, el catálogo da 1,01 /
1,69 / 1,98 / 1,31 sobre el modelo en los rangos ≤18,07 (433 contra 295
estrellas, 1,47), y 1,28 en 18-19 con el corte. En ≤4 da 1,03 y en ≤2 1,00.
Es el perfil exterior o el campo residual tras VB21. El exceso crece hacia
los brillantes, lo que encaja mejor con campo (LF más plana), pero esta
medida no separa las dos causas. Con el corte, ≤8 se va al otro lado:
conservación 1,133 y R2v 1,128.

**4. Muestreo de las gigantes.** El σ de Poisson del flujo por anillo,
`√(∫Σ·S2)/∫Σ·S1`, vale 0,077 / 0,054 / 0,041 / 0,042 / 0,058 / 0,107.
- La conservación de ≤0,25 (1,110) está a 1,4σ. Aportan +0,076 las V < 14,07
  (26 gigantes contra 18,8) y +0,065 el punto 2.
- En ≤4, V < 14,07 aporta −0,102 (20 contra 33,7).
- El listón ±10 % no tiene término de muestreo: en ≤8 es más estrecho que
  1σ. No se mueve (#590, criterio 2). Se declara para quien prerregistre.

**5. Forma de la LF en 14-17 (no decide ningún fallo).** 16,07-17,07 sale
1,27-1,98 sobre el modelo en todos los anillos con `c ≈ 1` (≥ 3σ), y
14,07-16,07 sale 0,84-0,86 en ≤1 y ≤2. Puede ser la LF o el G→V de las
gigantes rojas (3 174 filas sin color se quedan en G). En flujo pesa poco:
`|ΔS1| ≤ 0,03` por rango.

**Veredicto.** Sin cambios: «no se puede todavía». Con el contrafactual
también, porque fallan el criterio 3 en ≤0,25/≤0,5/≤1/≤8, la conservación
en ≤0,25/≤8 y el p95. El criterio 3 de #590 (repetir el veredicto tras el
arreglo) no aplica a este spike.

**Lo que tendría que arreglar la implementación de #590** (criterio 2: cada
parámetro con ancla):

1. `c(m, r)` multiplicada por `[G ≤ G_consulta]`. El ancla es la propia
   consulta: `magConsultaGaia` en producción y el corte del fixture en el
   arnés. Mejor por fila (V−G de cada estrella) que con la mediana del
   contrafactual.
2. Completitud del núcleo: re-anclar `gaiaCrowdingK` y `gaiaFwhmAs` con una
   medida externa de la completitud de Gaia en globulares. No vale ajustarlas
   a este catálogo: sería calibrar con la misma realización que se mide.
3. ≤8: separar perfil de campo, por ejemplo con la LF del exceso o con otra
   pertenencia.
4. El listón de conservación sin término de muestreo: lo decide el dueño,
   con un prerregistro nuevo. Hecho en §0 ter (#597).

## Corte de la consulta en la completitud (#594, 2026-11-23)
Primera corrección de la atribución. `pob.completitud(m, r, G_c)` vale
`c(m, r)·[G(m) ≤ G_c]`, interpolado dentro del bin con G − V del color
sintético del tramo de la LF (el que llevan las sintéticas). En la gigante
G − V = −0,366: con la mediana 0,109 del contrafactual el bin caería fuera
entero (`scripts/test_completitud_corte.js`).

**Por bin y no por fila (desviación de AC1 de #594).** El ticket pedía el
V − G de cada estrella del catálogo. `completitud` se evalúa sobre los bins
de la LF del modelo, que no tienen fila de catálogo detrás: el velo es
`Σ num·f·(1 − c)` por bin. El color que corresponde es el del tramo de la LF,
el mismo con que nacen las sintéticas. Las filas del catálogo no pasan por `c`:
o llegaron (G ≤ magQ) o no.

**Ancla.** `G_c = magQ`, lo que se pidió: `magConsultaGaia` cuantizada 0,5
hacia arriba, la misma que llega al banco y al proxy. `consultar` la deja en
`estrellas.corte` por los tres caminos (proxy, Avance, banco). Con banco
por encima del techo **no** es `fondo.corte`: la banda
`(fondo.corte, magQ]` entra por `veloSB`, y `G_c = fondo.corte` la metería
otra vez en `(1 − c)` (×54 en la banda; test con su caso malo). En el arnés,
el corte declarado del fixture (`--corte-g`, 18,5 por defecto; `--corte-g 99`
reproduce el arnés de #590).

**Decisión: el corte entra solo en el velo, no en la realización.** Las
sintéticas siguen con `c` sin corte y la clave de `poblacionCacheada` no
lleva el equipo («cambiar de telescopio reclasifica, no regenera»). Coste:
con `magQ < mCutGeneracion` las estrellas con G entre `magQ` y 18 no se
generan ni las trae Gaia. Medido que ese hueco queda bajo `m_res` en todo
radio, con el cielo más oscuro de la UI: 80 mm 40× (`magQ` 16,0, `m_res`
máx 12,95 contra V ≥ 16,37), 80/20×, 120/60×, 150/75×. El margen es la
cola del glow + 0,3 de `magConsultaGaia`; el test lo vigila. Revertir esta
decisión es meter el corte en la clave de la caché y regenerar por equipo.

**Producción hoy.** `S1campo`/`S2campo` siguen sin `c` (ADR 0012): el corte
no cambia ningún píxel hasta que el velo `V1`/`V2` entre en el render.

**Arnés con el corte del fixture** (`fusion_blending_594.txt`, sobre el de
#590):

| anillo | conservación (antes) | R2v (antes) | 2σ de R2v |
|---|---|---|---|
| ≤2 | 0,929 (0,836) | 0,941 (0,634) | 0,022 |
| ≤4 | 0,903 (0,758) | 0,994 (0,564) | 0,030 |

Con los listones sin mover, ≤2 y ≤4 quedan en 0,9-1,1 y `R2v ≤ 1 + 2σ`,
que es lo que pedía AC2. Margen justo: la conservación de ≤4 está 0,003 por
encima del suelo (y sin potencia en §0 ter), y con el listón de dos colas de
§0 quater ≤2 sigue sin pasar (0,941, 5σ por debajo). Las cuatro cifras
salen algo peores que con el contrafactual de la mediana (0,932 / 0,906 /
0,954 / 1,007): con el color del bin (|G − V| ≥ 0,132 contra 0,109) el
corte cae algo más débil en V, el modelo da más estrellas por catalogadas y
el velo lleva algo menos.
El veredicto sigue en NO SE PUEDE TODAVÍA (criterio 3 en ≤0,5/≤1/≤8 y la
pregunta 5): son las correcciones 2 y 3, fuera de #594.

## Completitud del núcleo con medida externa (#595, 2026-11-23)
Segunda corrección de la atribución. `gaiaCrowdingK` pasa de 30 a **75**;
`gaiaFwhmAs` se queda en 0,6″ y la forma de `c` no cambia.

**Medida.** Fabricius et al. 2021 (A&A 649, A5), Tabla A.1: completitud de
Gaia EDR3 contra HST/ACS (Sarajedini et al. 2007) en 26 globulares, por bins
de G de 2 mag, en el núcleo (r < 0,5′) y fuera (0,5′-2,2′). Copia en
`simulador_ocular/docs/validacion/fabricius2021_tabla_a1.csv`. El modelo se
promedia como mide la tabla: campo ACS de 202″ centrado, pesos `Σ(r)·num(m)`,
G del color sintético del bin.

**Ajuste sin M13.** `c` solo depende de `k·FWHM²` (`mCrowd` usa
`1/(k·Σ·Ω)`), así que basta un parámetro. Sobre los 24 cúmulos que no son
M13 (Lynga 7 no está en el catálogo), 327 celdas:

| k | sesgo (puntos %) | rms |
|---|---|---|
| 30 (antes) | +10,2 | 23,5 |
| 50 | +4,4 | 19,3 |
| 75 | −0,4 | 17,7 |
| 100 | −4,0 | 18,0 |

El sesgo se anula en k ≈ 72 y el rms es plano entre 70 y 90: k = 75. El
listón de sesgo del test es dentro de muestra (guarda k, no lo valida). M13
queda fuera del ajuste y es la prueba: rms 7,6 puntos con k = 75 y 19,8
con k = 30. Los cúmulos poco densos (NGC 5053, NGC 5466, Pal 1, Pal 2)
prefieren k → 0: ahí no manda el crowding sino el codo de campo abierto
(`gaiaM50`, `gaiaAncho`), que no se toca aquí.
`scripts/test_completitud_fabricius.js` fija sesgo |·| ≤ 3 y rms de M13
≤ 10, con k = 30 como caso malo (lo rechazan los dos).

**La hipótesis del ticket era la contraria.** La medida externa dice que con
k = 30 la `c` del núcleo era **optimista**, no pesimista: Gaia pierde más
estrellas de las que el modelo creía. Con k = 75 el cociente catálogo /
`∫Σ·num·c` en 17-19 se aleja de 1 (`fusion_blending_595.txt`):

| anillo | 17,07-18,07 k=30 → 75 | 18,07-19,07 k=30 → 75 | R2v k=30 → 75 |
|---|---|---|---|
| ≤0,25 | 3,2 → 68 000 (c 0,16 → 0,000) | 4,2 → 2·10⁵ | 1,011 → 1,013 |
| ≤0,5 | 1,7 → 285 (c 0,46 → 0,003) | 2,1 → 2 400 | 1,028 → 1,051 |
| ≤1 | 1,15 → 2,8 (c 0,88 → 0,36) | 1,28 → 13,7 | 1,071 → 1,267 |

AC2 no se cumple dentro de ±2σ y **se declara el residuo**: no es `c`. El
catálogo trae en el núcleo filas que no son una estrella recuperada con su
magnitud. Indicios:
- Filas miembro con G 16,5-18,5 sin BP−RP (`fusion_blending_595.txt`,
  «Filas sin BP−RP»): 205/260 (79 %) en ≤0,25, 597/804 (74 %) en ≤0,5,
  1 486/2 683 (55 %) en ≤1, 702/3 230 (22 %) en ≤2, 9/707 (1 %) en ≤8. Es la firma de fuentes mezcladas:
  Fabricius et al. 2021 dan 20-30 % sin BP/RP en globulares y fotometría del
  núcleo desplazada en color y magnitud.
- Esas filas quedan en G (sin color no hay G→V) y su flujo incluye el de
  vecinas más débiles, que el velo `(1 − c)` también cuenta.

El doble conteo es de **flujo de las mezclas**, no de `c`: la `c` de
Fabricius es la de una estrella recuperada con su magnitud (lo que el velo
necesita), y la cuenta del catálogo mezcla esas con mezclas. Arreglarlo es
quitar al velo el flujo que las filas mezcladas ya traen: #611, fuera de
#595.

**Conservación (§0 ter).** Mejora el total (0,966 → 1,015) y ≤1
(0,958 → 1,024, pasa). **Empeora** ≤0,25 (1,110 → 1,232, sin potencia) y
≤0,5 (0,987 → 1,062, sin potencia): es el mismo doble conteo de mezclas.

**R2v (AC3, listones sin mover).** Coste declarado:

| anillo | k = 30 | k = 75 |
|---|---|---|
| ≤0,25 | 1,011, sin potencia | 1,013, sin potencia |
| ≤0,5 | 1,028, **NO PASA** | 1,051, sin potencia |
| ≤1 | 1,071, NO PASA | **1,267**, NO PASA |

≤0,5 no pasa a aprobar: sale del juicio, porque con `c ≈ 0` no quedan
catalogadas en el dominio del velo y 2σ ≈ 0. ≤1 empeora por el doble conteo
de las mezclas. El veredicto sigue en NO SE PUEDE TODAVÍA.

**En producción.** `c` decide qué sintéticas nacen: con k = 75 nacen más en el
núcleo (M13 dentro de 8 r_h: 845 → 2 204). El velo `V1`/`V2` sigue fuera del
render (ADR 0012), así que la `c` nueva cambia las sintéticas que se dibujan,
no el difuso.

## Filas mezcladas del núcleo (#611, 2026-11-23)
Tercera corrección de la atribución: el doble conteo de flujo que dejó #595.

**Criterio (AC1).** Fila mezclada = la que no pasa el filtro de fuente única
de Fabricius et al. 2021, §3.3: `ruwe < 1,4` y `ipd_frac_multi_peak ≤ 2` y
`ipd_gof_harmonic_amplitude < 0,1`. Sin `ruwe` (solución 2p) también es
mezcla: más de la mitad de las 2p a G < 19 se deben a una vecina (mismo
artículo, §2.6). Es la fuente que ancla `gaiaCrowdingK`, y ningún umbral se
ha tocado. Descartados por definición, no por su resultado en M13:
`ipd_frac_multi_peak > 2` solo (Tokovinin 2023: criterio de pares resueltos
de binarias, no un filtro de fuente única publicado para cúmulos) y el exceso corregido C*
(Riello et al. 2021), que necesita BP−RP: justo lo que les falta a las
mezclas. Columnas en `m13_gaia_dr3_mezcla.csv` (`scripts/gen_m13_mezcla.py`,
Gaia DR3, cruce 1:1 con el fixture).

**Qué hace con ellas.** Una fila mezclada pesa `c(m, r)` de su propia
magnitud en la contabilidad de luz del arnés (conservación, R2v, pregunta 5 y
atribución). `c` es la fracción que Fabricius cuenta como estrella recuperada;
la parte `(1 − c)` ya la ponen las sintéticas y el velo. Sin parámetro nuevo.
Donde `c ≈ 1` (fuera del núcleo, brillantes) la fila queda entera. El
criterio 2 (dibujo) no cambia: la mezcla se dibuja igual.
`--mezcla 0` reproduce `fusion_blending_595.txt` byte a byte; `--mezcla 2`
pesa todas las filas por `c` (contrafactual sin criterio).

**Marcadas** (G 16,5-18,5, miembros y campo): 260/260 en ≤0,25, 804/804 en
≤0,5, 2 629/2 683 en ≤1, 2 296/3 230 en ≤2, 437/1 891 en ≤4, 41/847 en ≤8.
Dentro de 1 r_h el filtro marca casi todo, porque ahí toda fila tiene vecina.

**AC2, atribución en 17-19** (`fusion_blending_611.txt`), cat/`num·c` ± 1σ:

| anillo | 17,07-18,07 (#595 → #611) | 18,07-19,07 (#595 → #611) |
|---|---|---|
| ≤0,25 | 68 000 → 0 filas contra 0,07 (sin potencia) | 2·10⁵ → 0,08 ± 131 (sin potencia) |
| ≤0,5 | 285 → 0,95 ± 0,70 | 2 357 → 0,30 ± 4,7 (sin potencia) |
| ≤1 | 2,79 → **1,06 ± 0,046** | 13,7 → **1,05 ± 0,11** |

Dentro de ±2σ en los tres. Potencia real solo en ≤1: en ≤0,25 y ≤0,5 el
modelo espera 0,07 y 2 estrellas. **El criterio aporta fuera del núcleo**: con
todas las filas pesadas por `c` (`--mezcla 2`, contrafactual sin marcar), ≤1
18-19 cae a 0,84 y ≤2 18-19 a 0,85 (−5,8σ); con el criterio, 1,05 y 0,91.
El 0,91 de ≤2 sigue a −3,5σ: no pasa, y ≤2 está fuera de AC2.

**Límite: dentro de 1 r_h la prueba es débil.** El filtro marca casi todas las
filas (2 629 de 2 683 en ≤1), así que el catálogo pesado vale ≈ N_filas·c̄ y
`c` se cancela en cat/`num·c`: el cociente pasa a medir N_filas / `num`
(≤1 17-18: 2,79 × 0,363 = 1,01). Que pase dice que hay tantas filas como
estrellas del modelo, no que sean mezclas. Las dos lecturas siguen abiertas:
(a) mezclas, con la `c` de Fabricius buena (79 % sin BP−RP, filtro de fuente
única fallado), o (b) la `c` del núcleo demasiado baja para M13, que es
`gaiaCrowdingK` (#595, fuera de alcance). En ≤0,25 y ≤0,5, `c ≈ 0` borra el
catálogo del dominio del velo, y por eso R2v sale 1,000. Las separaría una
medida que no pase por `c`: el G de las filas mezcladas contra la suma de
sus vecinas en HST (Sarajedini et al. 2007). Tampoco se ha comprobado si la
Tabla A.1 de Fabricius cuenta como recuperadas las fuentes que no pasan el
filtro de §3.3; si las cuenta, pesar las marcadas con `c` descuenta de más.

**AC3, arnés de #577 con los listones de §0 bis/ter/quater sin mover:**

| anillo | conservación #595 → #611 (2σ) | R2v #595 → #611 (2σ) |
|---|---|---|
| ≤0,25 | 1,232 → 1,052 (0,155, sin potencia) | 1,013 → 1,000 (sin potencia) |
| ≤0,5 | 1,062 → 0,941 (0,108, sin potencia) | 1,051 → 1,000 (sin potencia) |
| ≤1 | 1,024 → 0,939 (0,082, **PASA**) | 1,267 → **1,002** (0,005, **PASA**) |

Fuera de 1 r_h (informativo): R2v de ≤2 pasa de 1,084 a 0,977 (sigue NO
PASA, ahora por debajo: −2,6σ), ≤4 0,994 → 0,989 (PASA), ≤8 1,114 → 1,111.

**Coste declarado: la conservación total pasa de 1,015 (PASA) a 0,950
(NO PASA, 2σ = 0,044).** No es la corrección la que falta: el total de #595
pasaba porque el doble conteo del núcleo (≤0,25 a 1,232) tapaba el déficit
que ya tenían ≤2 y ≤4 (0,955 y 0,903, punto 4 de la atribución: muestreo de
las gigantes). Con el doble conteo fuera, ese déficit se ve. Contra el
contrafactual «todas por `c`» el total no cambia (0,949): no lo produce el
criterio sino quitar el doble conteo.

**Veredicto.** Sigue NO SE PUEDE TODAVÍA. Falla el criterio 3 en ≤2 y ≤8
(≤1 ya pasa) y la conservación total. El p95 de la pregunta 5 pasa (≤1:
0,121 → 0,097). Queda #596 (≤8) y el déficit de ≤2/≤4.

**Producción, sin cambios.** La consulta a Gaia no pide `ruwe` ni las `ipd_*`
y el velo `V1`/`V2` sigue fuera del render (ADR 0012). Llevarlo a
producción es pedir esas tres columnas (proxy, banco, Avance) y pesar las
mezclas al entrar el velo en el render. Ningún guardián del ADR cambia de
valor: el arnés no lo vigila ningún test salvo `test_filas_mezcladas.js`
(nuevo), que fija R2v ≤1 dentro de 2σ y rechaza `--mezcla 0` (1,267).

## Mezclas o completitud baja (#614, spike, 2026-11-23)
Spike sobre el «Límite» de #611: dentro de 1 r_h el cociente cat/`num·c`
mide N_filas / `num` y no separa (a) mezclas con la `c` de Fabricius buena de
(b) `c` del núcleo demasiado baja. Ni `gaiaCrowdingK` ni el peso de #611
cambian aquí.

### Cómo cuenta Fabricius una fuente recuperada (AC3)
Fabricius et al. 2021, §2.4: «The procedure and the sample are the same as
described in Arenou et al. (2018)», contra Sarajedini et al. (2007); la Tabla
A.1 da «the combined completeness of the astrometry and the photometry».
Arenou et al. 2018, §3.2: «we compared the number of sources in various
magnitude slices» en r < 0,5′ y 0,5-2,2′, con G de F606W/F814W ajustada por
cúmulo con sus estrellas. Arenou et al. 2017, §4.3.2 (el método de origen):
«in each bin we counted the number of stars present in the HST photometry
and in the Gaia DR1, by slice in magnitude».

1. **No hay cruce fuente a fuente.** La completitud es un cociente de cuentas
   por tramo de G. No hay radio de cruce ni definición de «recuperada» más
   allá de «está en el catálogo con G en ese tramo».
2. **No hay filtro de calidad.** Ninguno de los tres artículos filtra las
   fuentes de Gaia de la comparación con HST. Una fuente que no pasa el
   filtro de §3.3 **cuenta como recuperada**, en el tramo de su G mezclada.
3. **El filtro de §3.3 no es de cúmulos.** Fabricius lo aplica a la muestra de
   QSO del mapa de paralajes («filtered … from potential non-single objects
   using: ruwe < 1.4 and ipd_frac_multi_peak ≤ 2 and
   ipd_gof_harmonic_amplitude < 0.1»). El predicado de #611 sigue siendo
   publicado, pero no es el que ancla `gaiaCrowdingK`: la frase «la misma
   fuente que ancla `gaiaCrowdingK`» de #611 vale para el artículo, no para la
   Tabla A.1.

**Consecuencia para #611.** La `c` de la Tabla A.1 no es «la fracción que
Fabricius cuenta como estrella recuperada con su magnitud»: es N_Gaia(G) /
N_HST(G) con las mezclas dentro, cada una en el tramo de su G mezclada. Pesar
las marcadas con `c` aplica dos veces la pérdida de las fuentes mezcladas: una
en la cuenta de Fabricius (que ya las incluye como recuperadas) y otra en el
peso. Es lo que el ticket temía («si las cuenta, pesar las marcadas con `c`
descuenta de más»), y queda **confirmado por lectura**. Cuánto descuenta de
más depende de cuánta luz de vecinas lleva cada fila: eso lo mide el cruce de
abajo, no la lectura.

### Prerregistro del cruce (AC2, escrito ANTES de medir)
**Datos.** Catálogo HST/ACS de M13 de Sarajedini et al. 2007 (MAST,
`hlsp_acsggct_hst_acs-wfc_ngc6205_r.rdviq.cal.adj.zpt`) y el fixture
`m13_gaia_dr3.csv` con `m13_gaia_dr3_mezcla.csv`.

**Filas juzgadas.** Las marcadas por #611 con G 16,5-18,5 dentro de 1 r_h
(el dominio del «Límite»: 2 629 filas). Control: las no marcadas del campo ACS
con G 16,5-18,5 a cualquier radio.

**Pasos** (`scripts/flujo_hst.js`, fijado por `scripts/test_flujo_hst.js`):
1. Alineado: traslación HST → Gaia por mediana sobre parejas únicas a ≤ 1″ y
   luego a ≤ 0,1″, con las filas de control.
2. G de HST: G − V = a + b(V−I) + c(V−I)², ajustada sobre las filas de control
   con su estrella HST más cercana a ≤ 0,1″ (Arenou et al. 2018, §3.2: ajuste
   por cúmulo). Las marcadas no entran en el ajuste.
3. Por fila marcada, con **R = 0,4″** (Fabricius et al. 2021, §2.3: por debajo
   de 0,4″ «as many as 74% of the pairs are composed of 2p solutions», Gaia no
   los separa): **Q1** = flujo G de Gaia / flujo de la estrella HST más
   brillante a ≤ R; **Qs** = flujo G de Gaia / suma del flujo HST a ≤ R. Sin
   estrella HST a ≤ R, la fila no cuenta y se declara cuántas son.

**Regla y listón** (mediana de Q1 de las marcadas, intervalo bootstrap del
95 %, 1 000 remuestreos):

| intervalo de la mediana de Q1 | lectura | qué sigue (AC4) |
|---|---|---|
| todo > **1,10** | **(a) mezclas** | #611 validada en su criterio; el peso `c` se revisa por el punto 2 de AC3 |
| todo < 1,10 | **(b) `c` baja** | ticket para revisar `gaiaCrowdingK`; peso de #611 «en revisión» |
| contiene 1,10 | inconcluso | se declara; ni (a) ni (b) |

**Por qué 1,10.** (b) pura da Q1 = 1 en mediana (una estrella por fila, G
bien transformada). La (a) que explicaría el doble conteo de #595 en ≤1
(R2v 1,267) necesita filas que lleven del orden de un 27 % más de flujo que su
estrella principal: Q1 ≈ 1,27. El listón queda entre los dos. Comprobado en
sintético (`test_flujo_hst.js`, D): Q1 = 1,00 ± 15 % con 2 600 filas sale (b),
intervalo 0,995-1,004; Q1 = 1,27 sale (a); Q1 = 1,10 con 300 filas sale
inconcluso. El listón rechaza el caso malo de cada lectura.

**Informativo, sin voto.** Mediana de Qs (con (a) y R bien elegido, ≈ 1) y
mediana de Q1 del control (≈ 1 por construcción del paso 2; si no, el ajuste
falla y el cruce no vale). La sensibilidad a R se da con 0,6″ (`gaiaFwhmAs`,
ya en el modelo) como segunda columna; el veredicto es el de 0,4″.

**Prohibido** (ticket): cifras de estrellas dibujadas; mover R o el listón tras
ver Q1.

### Resultado del cruce (AC1)
`scripts/spike_614_cruce.js` sobre el `.zpt` de MAST (152 392 estrellas, no
está en el repo: 26 MB; tampoco en VizieR). Salida:
`simulador_ocular/docs/validacion/cruce_hst_614.txt`. Se descartó el Hubble
Source Catalog como sustituto: su fotometría de apertura pierde las vecinas
débiles del núcleo y empujaría Q1 hacia (a).

**Dominio.** «Dentro de 1 r_h» es el anillo «≤1» del arnés, 0,5-1 r_h:
2 629 filas marcadas, las que da el «Límite» de #611. Las 260 de ≤0,25 y las
804 de ≤0,5 van aparte, como información.

**Dos detalles que el prerregistro no fijaba.** Se declaran, no se ajustaron a
Q1:
- En el alineado, las HST se limitan a V < 20: con todas, ninguna pareja a
  ≤ 1″ es única (≈ 3,7 estrellas HST por segundo de arco cuadrado).
- El control dentro del campo ACS son ≈ 300 filas (el resto del fixture cae
  fuera del campo); 168 tienen HST a ≤ 0,1″ y entran en el ajuste.

Alineado: −0,193″, −0,143″. G − V = 0,0034 + 0,0726(V−I) − 0,0955(V−I)²
(V, I = F606W, F814W VEGA). Control: Q1 = 1,000. El ajuste vale.

| R | filas con HST a ≤ R | mediana Q1 [95 %] | mediana Qs | lectura |
|---|---|---|---|---|
| **0,4″** (veredicto) | 2 628 de 2 629 | **1,028 [1,026-1,030]** | 0,972 | **(b)** |
| 0,6″ (sin voto) | 2 629 | 1,028 [1,026-1,029] | 0,856 | (b) |

Anillos interiores, sin voto (R = 0,4″): ≤0,25 Q1 = 1,088, Qs = 0,848;
≤0,5 Q1 = 1,057, Qs = 0,892. Los dos quedan por debajo del listón.

**Veredicto (AC4): (b).** Cada fila marcada lleva el flujo de su estrella HST
principal más un ≈ 3 %, y menos que la suma de sus vecinas a 0,4″ (Qs < 1):
Gaia ajusta una estrella, no la mezcla. El filtro de §3.3 marca en el núcleo
filas que tienen vecina, no filas mezcladas. Con el punto 2 de AC3, que dice
que Fabricius ya las cuenta como recuperadas, pesar las marcadas por `c`
descuenta de más.

**Qué no dice.** La regla llama a (b) «`c` baja», pero el cruce no mide `c`.
En #595, k = 75 reproduce la fila de M13 de la Tabla A.1 fuera de muestra
(rms 7,6). Si las filas son estrellas y la `c` cuadra con Fabricius, el
exceso de cat/`num·c` (2,79 en 17-18) puede estar en `num` o en el promedio
radial de `c`, no en k. Lo separa **#617**.

**Peso de #611: en revisión (#617).** El código no cambia (el spike decide,
no corrige). Hasta #617, los números de «Filas mezcladas del núcleo» que
dependen del peso `c` (atribución en 17-19, R2v y conservación de ≤1) quedan
condicionados a ese peso. Decidido en «El exceso de filas en 0,5-1 r_h» (AC4): se mantiene como compensación declarada. **Retirado en #621** (ver «`c` y el catálogo cuentan lo mismo»).

## El exceso de filas en 0,5-1 r_h: `num` o `c` (#617, 2026-11-23)

Sale de #614: las filas de ≤1 son estrellas sueltas, y el cociente cat/`num·c`
de 17,07-18,07 (2,79, `fusion_blending_595.txt`) sigue sin dueño. Aquí no se
toca `gaiaCrowdingK` ni el código del arnés: se mide y se decide.

### Prerregistro (escrito ANTES de contar)

**Identidad que se usa.** Con N_HST las estrellas reales del tramo,
cat/`num·c` = (N_cat / N_HST) / c_mod × N_HST / `num`. El primer factor es
c_emp / c_mod (¿falla `c`, es decir k?); el segundo es R_num = N_HST / `num`
(¿falla el modelo de densidad?). El producto tiene que dar del orden de 2,8;
si no, el método no cuadra y no hay veredicto.

**Dominio.** Anillo 0,5-1 r_h (50,7-101,4″ del centro de Harris, radio
circular como el del arnés) **dentro del campo ACS**. El campo se fija con
las estrellas HST, sin mirar Gaia: celdas de 4″ con ≥ 3 estrellas HST
(cualquier magnitud) cuyas 8 vecinas también cumplen (borde erosionado). Se
declara la fracción del anillo que cubre.

**Medidas** (`scripts/spike_617_exceso.js`, mismo `.zpt` de MAST que #614 y
el mismo alineado):

- **Tramo V 17,07-18,07**, los bordes de bin del arnés. Para HST, la V de
  tierra del propio catálogo (`Vground`, la que dan los autores); para
  Gaia, `magVGaia`, la de producción y el arnés.
- N_HST: estrellas HST del tramo en el dominio. N_Gaia: filas del fixture
  (miembros y campo, como HST) del tramo en el dominio.
- `num` del dominio: Σ celdas Σ(r)·A_celda·Σ `num`_k de los bins del tramo;
  c_mod: la media de `pob.completitud` (k = 75, corte G 18,5 como el arnés)
  con el mismo peso.
- R_num = N_HST / `num`; c_emp = N_Gaia / N_HST.

**Regla** (σ de Poisson; para c_emp, binomial sobre N_HST):

| término | falla si | entonces |
|---|---|---|
| `num` | R_num fuera de [0,80, 1,25] **y** a más de 2σ de 1 | ticket sobre el modelo de densidad (AC3) |
| k | c_emp / c_mod fuera de [0,80, 1,25] **y** a más de 2σ de 1 | cambio de k con listón propio, antes de medirlo (AC3) |

Pueden fallar los dos. Si no falla ninguno, el producto no explica el 2,79 y
se declara que el método no cuadra.

**Por qué [0,80, 1,25].** Simétrico en log y lejos del caso malo: si todo el
exceso fuera de un término, ese término valdría 2,79 y el otro 1; el listón
rechaza 2,79 en el que falla y deja pasar el que no. Cabe el sistemático de
banda (V de tierra contra `magVGaia`, ≈ 0,1 mag en un tramo de 1 mag, que en
la LF de la subgigante mueve la cuenta ≲ 15 %).

**Control del método** (sin él no hay veredicto). La misma cuenta, en G
(G de HST con el ajuste de #614) y en la región de la Tabla A.1 (0,5-2,2′ ∩
campo ACS), en el tramo G 16-18, tiene que dar la completitud de Fabricius
para M13, **47 %**, a ±10 puntos. G 17-19 no sirve: el fixture se pidió hasta
G 18,5.

**Prohibido** (ticket): cifras de estrellas dibujadas; ajustar k a este
fixture (M13 es la prueba fuera de muestra de #595); mover listón o dominio
tras contar.

### Resultado (`simulador_ocular/docs/validacion/exceso_617.txt`)

| medida | valor | regla |
|---|---|---|
| control, 0,5-2,2′ ∩ ACS (cobertura 75,5 %), G 16-18 | N_Gaia / N_HST = 2 527 / 2 643 = **95,6 %** (Fabricius 47 %) | **NO VALE** |
| anillo 0,5-1 r_h ∩ ACS (cobertura 99,8 %), V 17,07-18,07 | N_HST 1 187, N_Gaia 1 296, `num` 1 281,0, c_mod 0,362 | — |
| AC1, R_num = N_HST / `num` | **0,927 ± 0,027** | dentro de [0,80, 1,25] (sin voto) |
| AC2, c_emp / c_mod | 1,092 / 0,362 = **3,02 ± 0,12** | fuera (sin voto) |
| producto | 2,795 (arnés 2,79) | cuadra |

Informativo: en G 17-18, mismo dominio, N_Gaia / N_HST = 1 205 / 1 214 = 0,993.

**Veredicto formal: sin veredicto.** El control no vale. La regla dice que,
sin control, ningún término falla ni pasa. Lo que sigue es lectura de las
cifras, no veredicto.

**Tres cosas que el prerregistro no fijaba** (se declaran; ninguna cambia
qué término sale de la banda):
- El código del spike se escribió después del prerregistro, sin mover
  dominio, tramo ni listón.
- La σ de c_emp / c_mod era binomial y daba ±0,002. La binomial supone que
  las filas de Gaia son un subconjunto de las estrellas HST, y c_emp = 1,092
  dice que no lo son: el fixture lleva campo y la V de las dos bandas no es la
  misma. Se pasa a Poisson de las dos cuentas: ±0,12.
- «Del orden de 2,8» se lee con la misma banda: producto / 2,79 dentro de
  [0,80, 1,25].

**Qué no se puede leer.** c_emp = 1,092 en V y 0,993 en G, en el mismo
dominio: el sistemático de banda es de ≈ 9 %. Cabe en el ≲ 15 % que admite la
banda, pero tampoco es pequeño. Ninguna de las dos cifras dice que `c`
sea 1. Dicen que Gaia trae aquí tantas filas como estrellas tiene HST.

**Lectura (sin voto).** `num` sale a −7 %, dentro de la banda; el término
que se aleja es c_emp / c_mod, a 3. Si el control valiera, el 2,79 sería de
`c` y no de `num`.

**Hipótesis del control fallido (post hoc, sin voto, sin comprobar).**
Fabricius describe la Tabla A.1 como «the combined completeness of the
astrometry and the photometry». Con solo las filas con BP−RP, la cuenta baja
a 57,0 % en 0,5-2,2′ (Fabricius 47 %, justo en el borde de ±10) y a 17,1 %
en r < 0,5′ (Fabricius 7 %). No cuadra del todo. Faltaría exigir además
astrometría de 5 o 6 parámetros, pero el fixture no trae
`astrometric_params_solved`. Si se confirma, la `c` de la tabla mide «fuente
con astrometría completa y BP−RP», no «fila en el catálogo». El arnés y
producción cuentan todas las filas, y `gaiaCrowdingK = 75` estaría ajustado a
otra cantidad. Eso explicaría el 3.

**AC3.** No se abre ticket de `num`: sale dentro de la banda, aunque sin voto.
Tampoco se propone un k nuevo: sin control, no hay base para mover k, y si la
hipótesis vale, reajustar k a la Tabla A.1 no arregla nada. Siguiente paso,
en **#619**: confirmar la hipótesis con una cuenta que se compare con
la Tabla A.1. Se pide `astrometric_params_solved` para el fixture y se repite
el control con «5/6 parámetros + BP−RP». Si el control vale, se repite este
reparto con su veredicto. Si además falla `c`, en ese ticket se escribe el
prerregistro de una `c` de filas (N_filas / N_HST).

**AC4, peso `c` de las marcadas por #611: decisión, se mantiene.** Motivo:
con la `c` de hoy, cat·c ≈ `num`·c en ≤1 (#611, 1,06 ± 0,046). Quitar el peso
sin cambiar `c` devuelve el 2,79 de #595. Se retirará en el mismo cambio que
toque `c`, y no antes. El texto de #614 que lo justificaba («cada fila marcada
es una mezcla») ya no vale: el peso queda como compensación declarada, no
como ley.

## Qué cuenta como recuperada la Tabla A.1 (#619, 2026-11-23)

Sale de #617: su control falló (todas las filas, 95,6 % contra 47 %), así que
no dio veredicto. Aquí no se toca `gaiaCrowdingK`, `completitud` ni el peso de
#611.

### Lo que dicen los textos (AC1)
Fabricius et al. 2021 (arXiv:2012.06242), §2.4: Table A.1 «shows the
combined completeness of the astrometry and the photometry». A continuación:
«the Gaia photometry is only published for sources with an astrometric
solution», y la completitud fotométrica «can, however, be lower, in
particular in high density regions for the GBP and GRP photometry». También:
«in globular clusters, a percentage of about 20%-30% of stars having five or
six parameter solutions … do not have GBP and GRP magnitudes». El pie de la
tabla solo da las regiones: «Core: r<0.5 arcmin. Out: 0.5<r<2.2 arcmin».
Arenou et al. 2018, §3.2 y Tabla B.1: «we compared the number of sources in
various magnitude slices», sin más condición.

**El texto no dice qué fuente cuenta como recuperada.** No define si
«astrometry» es cualquier solución (2p incluida) o solo 5p/6p, ni si
«photometry» es G o G + BP + RP. Se declara y se pasa a la hipótesis (AC2).

### Prerregistro (AC2, escrito ANTES de contar con el criterio)
**Criterio.** Cuenta como recuperada la fila con astrometría de 5 o 6
parámetros **y** BP−RP. Es la lectura literal de «combined completeness of
the astrometry and the photometry», con la astrometría y la fotometría
completas.
- **5/6 parámetros = `ruwe` no nulo.** Esquema de `gaia_source` de DR3:
  `ruwe` «is set to null for sources with only a two-parameter solution», y
  «all the sources in DR3 have only values of 3, 31 or 95 for the
  astrometric_params_solved». El sidecar `m13_gaia_dr3_mezcla.csv` ya trae
  `ruwe` para las 11 972 filas del fixture (comprobado: ninguna sin cruce).
  No se pide el fixture de nuevo.
- BP−RP: la columna `bp_rp` del fixture, no vacía.

**Lo que ya se había visto** (ADR 0005, se declara): con todas las filas,
95,6 % en 0,5-2,2′ y 59,7 % en r < 0,5′. Con solo BP−RP, 57,0 % y 17,1 %
(diagnóstico post hoc de #617). La cuenta con `ruwe` no se ha hecho.

**Control** (el de #617, sin mover nada): región 0,5-2,2′ ∩ campo ACS, G
16-18, N_crit / N_HST contra el 47 % de Fabricius, **±10 puntos**. Rechaza el
caso malo «todas las filas» (95,6 %, a 48,6 puntos). Informativo, sin voto:
r < 0,5′ contra el 7 %.

**Si el control vale** (AC4), se repite el reparto de #617 con su regla y su
banda [0,80, 1,25]: dominio 0,5-1 r_h ∩ ACS, V 17,07-18,07, la misma `num` y
la misma c_mod. Como N_HST y `num` no dependen del criterio, R_num no cambia
(0,927). Lo nuevo es c_crit / c_mod, con c_crit = N_crit / N_HST. Veredicto:

| resultado | veredicto | qué sigue (AC5) |
|---|---|---|
| R_num falla | `num` | ticket sobre el modelo de densidad |
| c_crit / c_mod falla | **k** | historia que cambia k, con prerregistro |
| ninguno falla, y todas las filas sí (c_emp / c_mod = 3,02 en #617) | **lo que cuenta `c`** | historia que hace que `c` y el catálogo cuenten lo mismo; decide k y retira el peso de #611 |
| ninguno falla, y todas las filas tampoco | ninguno | se declara |

**Si el control no vale**, se declara y se cierra sin tocar `c` (AC5).

**Prohibido** (ticket): elegir el criterio por lo cerca que deja el 47 %;
mover listón, región o tramo tras contar; cifras de estrellas dibujadas.

### Resultado (`simulador_ocular/docs/validacion/exceso_619.txt`)
`node scripts/spike_617_exceso.js <.zpt> --619`. Sin `--619`, la salida de
#617 sale byte a byte igual. Cumplen el criterio 8 071 de las 11 972 filas del
fixture.

| medida | valor | regla |
|---|---|---|
| control, 0,5-2,2′ ∩ ACS, G 16-18 | N_crit / N_HST = 1 186 / 2 643 = **44,9 %** (Fabricius 47 %) | **VALE** |
| informativo, r < 0,5′ ∩ ACS | 58 / 685 = 8,5 % (Fabricius 7 %) | sin voto |
| R_num (0,5-1 r_h, V 17,07-18,07) | 0,927 ± 0,027 | `num` vale |
| c_crit / c_mod | 0,418 / 0,362 = **1,154 ± 0,062** | k vale |
| todas las filas: c_emp / c_mod | 3,016 ± 0,121 | fuera |

**Veredicto (AC4): `c`, por lo que cuenta.** Es la salida «`c`» del AC4 del
ticket, en la fila «lo que cuenta `c`» de la tabla del prerregistro. Con el
criterio, `num` y k quedan dentro de la banda. Con todas las filas, `c` sale a
3. Si el criterio es el de Fabricius (hipótesis, ver «Qué no dice»), el
modelo de densidad y `gaiaCrowdingK = 75` están bien, y lo que no casa es la
cantidad: el arnés y producción cuentan todas las filas, incluidas las 2p y
las que no tienen color. En 0,5-1 r_h, V 17-18, son 1 296 filas, y solo 496
cumplen el criterio. `(1 − c)` repone las otras 800 como sintéticas o velo,
y el catálogo ya las trae. Ese sería el 2,79 de #595.

**La comprobación «cuadra» de #617 no se aplica aquí.** Con el criterio, el
producto R_num · c_crit / c_mod vale ≈ 1,07, no 2,8. Es lo esperado: el 2,79
es de todas las filas, y la regla de #619 lo lee en la fila «todas las filas»
de su tabla, no en el producto.

**AC1-3 de #617.** Con el control de #619 tienen veredicto: `num` vale (AC1),
k vale (AC2), y falla lo que cuenta `c`, que no es ninguna de las dos salidas
del AC3 de #617. Su sustituto es la historia del AC5 de aquí.

**AC5: #621.** Historia que hace que `c` y el catálogo cuenten lo mismo. Hay dos
caminos, y la historia elige con prerregistro:
1. una `c` de filas (N_filas / N_HST), con ancla externa nueva, porque la
   Tabla A.1 no la da;
2. que el arnés y producción cuenten como «catálogo» solo las filas con el
   criterio, y que las demás entren por `(1 − c)`. Producción tendría que
   pedir `ruwe` o `astrometric_params_solved`.

En la misma historia se retira el peso de #611 (AC4 de #617).

**Qué no dice.** El criterio es una hipótesis fijada antes de contar, no una
frase del artículo (AC1). Pasa el control en 0,5-2,2′ y queda a 1,5 puntos
en r < 0,5′, pero un solo cúmulo no prueba que Fabricius contara así. La
historia del AC5 lo repite en otro globular de la Tabla A.1 con HST (#621,
AC4).
- **El control no prueba la parte 5/6p.** «Solo BP−RP» daba 57,0 %
  (diagnóstico post hoc de #617), y `control(57, 100)` pasa: |57 − 47| = 10.
  El listón rechaza el caso malo que nombra el ticket (todas las filas,
  95,6 %), pero no separa el criterio de esa variante. El criterio sale del
  texto del ticket y de la lectura literal de §2.4, no de este control.
- **El orden lo prueba solo git.** El prerregistro (`511b19c`) y el resultado
  (`dcff65d`) se commitearon con minutos de diferencia. No hay otra prueba de
  que se contó después.
- **Uno de los dos datos ya se conocía.** El 3,02 de «todas las filas» es de
  #617. El veredicto dependía solo de si c_crit / c_mod caía en
  [0,80, 1,25].
- Si fallan `num` y k a la vez, la regla devuelve los dos (`lectura619`). No
  ha pasado.

## `c` y el catálogo cuentan lo mismo (#621, 2026-11-24)

Sale del AC5 de #619. Aquí se elige camino, se fija el listón antes de medir,
se cambia el arnés y se repite el control fuera de M13.
`gaiaCrowdingK` no se toca (#619 dice que vale).

### Camino elegido (AC1): el 2, contar como catálogo solo las filas con el criterio
Una fila del catálogo cuenta como catálogo si tiene astrometría 5/6p (`ruwe`
no nulo) **y** BP−RP. Es el criterio de #619 (`exceso_617.js`, `recuperada`).
Las demás filas salen del catálogo, y su luz la ponen las sintéticas y el
velo por `(1 − c)`, como la de cualquier estrella que Gaia no trae.

**Motivo.** El camino 1 necesita un ancla para una `c` de filas
(N_filas / N_HST por magnitud y radio), y no existe: la Tabla A.1 cuenta con
el criterio (#619), y no hay otra tabla publicada de completitud de Gaia en
globulares contra HST. Construirla sería medirla con el `.zpt` de MAST en los
mismos cúmulos que la validan. El camino 2 conserva la `c` de hoy,
`gaiaCrowdingK = 75` y su ancla.

**Coste.**
- Arnés (este cambio): lee `ruwe` del sidecar `m13_gaia_dr3_mezcla.csv`, que
  ya existe. Sin datos nuevos.
- Producción (historia aparte, solo si AC4 vale): la consulta a Gaia tiene que
  pedir `ruwe` (o `astrometric_params_solved`). Eso toca el proxy de Gaia, el
  banco de catálogos cacheados y el Avance, y el cliente tiene que aplicar el
  criterio antes de `pintarCumulo`. Las filas sin el criterio dejan de
  dibujarse como catálogo.
- Se pierden como estrellas con posición real las 2p brillantes y las que no
  tienen color. Las sustituyen sintéticas en posición aleatoria con la misma
  LF.

**Peso de #611: retirado.** La compensación declarada de #617 (AC4) deja de
existir: ninguna fila del catálogo pesa `c`. `--mezcla` desaparece del arnés.
`--criterio 0` cuenta todas las filas sin peso, que es el arnés de #595
(`--mezcla 0` de antes), byte a byte.

### Prerregistro (AC2, escrito ANTES de correr el arnés con el criterio)
**Medida.** Atribución del arnés (`--atribucion`), anillo ≤1 (0,5-1 r_h),
rango V 17,07-18,07: cat/`num·c`, con su ±1σ de la columna del arnés
(σ = 1/√(∫Σ·num·c), Poisson del modelo).

**Listón.** Pasa si |cat/`num·c` − 1| ≤ 2σ. Con la `c` de hoy, σ = 0,046
(#611), así que 2σ ≈ 0,09.
- Caso malo: el 2,79 de #595 (todas las filas sin peso) está a 1,79 de 1,
  unas 39σ. El listón lo rechaza.
- Caso bueno: 1 pasa por construcción.

**Lo que ya se había visto** (ADR 0005, se declara). El reparto de #619 en
el dominio ACS, con todas las filas del fixture (miembros y campo) y V de
tierra para HST, dio R_num · c_crit / c_mod ≈ 0,927 × 1,154 ≈ 1,07. Si el arnés
da lo mismo, queda a ≈ 1,5σ y pasa. El arnés usa solo miembros y el anillo
entero, así que la cifra puede moverse. No se toca el listón si se mueve.

**Contrafactual que se imprime.** `--criterio 0` (todas las filas sin peso)
tiene que salir a 2,79 y el listón tiene que rechazarlo.

**Prohibido** (ticket): cifras de estrellas dibujadas; ajustar k o el criterio
a M13; mover listón o tramo tras correr.

### Prerregistro del control fuera de M13 (AC4, escrito ANTES de contar)
**Cúmulos.** NGC 6752 y NGC 7099 (M30). Están en el ACS Survey de Sarajedini
et al. 2007 y en la Tabla A.1. Se eligieron por su Tabla A.1 en 0,5-2,2′,
G 16-18, sin mirar Gaia: NGC 6752 tiene 48 %, el régimen de M13 (47 %); M30
tiene 77 %, otro régimen.

**Datos.** El `.zpt` de MAST de cada cúmulo
(`hlsp_acsggct_hst_acs-wfc_<ngc>_r.rdviq.cal.adj.zpt`, fuera del repo). Una
consulta a `gaiadr3.gaia_source` en un cono de 2,5′ alrededor del centro de
Harris, G ≤ 18,5, con `ra, dec, phot_g_mean_mag, bp_rp, ruwe` y las dos
`ipd_*` (`scripts/gen_gaia_a1_621.py`, a `<ngc>_gaia_dr3_621.csv`).

**Método.** El de #617/#619 sin mover nada: alineado y G de HST como en #614,
con las filas que pasan el filtro de §3.3 como control del ajuste. Huella ACS
con celdas de 4″ y borde erosionado. Región 0,5-2,2′ ∩ ACS, G 16-18.
N_crit / N_HST y N_todas / N_HST contra la fila «out» del cúmulo en la Tabla
A.1, ±10 puntos.

**Regla.**
- Un cúmulo **tiene potencia** si «todas las filas» queda a más de 10 puntos
  de su Tabla A.1. Sin potencia no vota, porque no separa el criterio del caso
  malo.
- Con potencia, el criterio **vale** en ese cúmulo si N_crit / N_HST queda a
  ≤ 10 puntos.
- **El criterio vale fuera de M13** si vale en todos los cúmulos con potencia
  y al menos uno la tiene. Si falla en alguno, se declara y la historia no
  pasa a producción. Si ninguno tiene potencia, se declara «sin veredicto», y
  tampoco pasa.

Informativo, sin voto: r < 0,5′ contra la fila «core».

**Prohibido:** cambiar de cúmulo, de región o de tramo tras contar.


### Resultado del arnés (AC3, `simulador_ocular/docs/validacion/fusion_blending_621.txt`)
`node scripts/harness_fusion_blending.js --atribucion`. Dentro de 8 r_h quedan
7 735 filas de catálogo (miembros) de 11 634; las sintéticas no cambian
(2 204). `--criterio 0` reproduce byte a byte el `--mezcla 0` de antes (el
arnés de #595), comprobado contra `main`.

**Listón de AC2: PASA.** ≤1, V 17,07-18,07: cat/`num·c` = 497 / 464,8 =
**1,069 ± 0,046** (1,5σ). `--criterio 0`: 2,792, rechazado. Lo fija
`scripts/test_criterio_recuento.js`. Es la cifra que anticipaba #619 (1,07).

**Atribución, informativa** (cat/`num·c` ± 1σ, #611 → #621):

| anillo | 17,07-18,07 | 18,07-19,07 |
|---|---|---|
| ≤0,5 | 0,95 → 18,3 (37 filas contra 2,0; sin potencia) | 0,30 → 66 (3 contra 0,05) |
| ≤1 | 1,058 → **1,069 ± 0,046** | 1,045 → **2,21 ± 0,11** |
| ≤2 | 0,970 → **0,819 ± 0,029** | 0,910 → 0,838 ± 0,026 |
| ≤4 | 0,971 → 0,934 ± 0,039 | 0,943 → 0,918 ± 0,029 |
| ≤8 | 1,313 → 1,297 | 1,200 → 1,197 |

Dos cosas nuevas, fuera del listón (no votan, se declaran):
- **≤1, 18-19: 2,21.** El modelo espera 87 filas (c ≈ 0,02 por el corte
  G 18,5 y el crowding) y hay 193 con el criterio. Con #611 salía 1,05 porque
  el peso `c` hundía esas filas. Sin peso, el exceso del borde del corte
  vuelve a verse.
- **≤2, 17-18: 0,82, a −6σ.** En 1-2 r_h (101-203″) la `c` del modelo
  vale 0,95, y solo el 82 % de las estrellas del modelo traen el criterio.
  La región «out» de la Tabla A.1 (0,5-2,2′ = 30-132″) cubre solo el borde
  interior de este anillo. Fuera de ella, la `c` del modelo no está anclada
  a lo que cuenta el criterio.

**Conservación (§0 ter, listones sin mover), #611 → #621:**

| anillo | ≤0,25 | ≤0,5 | ≤1 | ≤2 | ≤4 | ≤8 | total |
|---|---|---|---|---|---|---|---|
| q | 1,052 → 1,092 | 0,941 → 0,951 | 0,939 → **0,926** | 0,936 → **0,914** | 0,902 → 0,894 | 1,129 → 1,112 | 0,950 → **0,944** |
| 2σ | 0,155 | 0,108 | 0,082 | 0,084 | 0,115 | 0,213 | 0,044 |
| #621 | sin pot. | sin pot. | PASA | **NO PASA** (antes PASA) | sin pot. | sin pot. | NO PASA |

**R2v (§0 quater), #611 → #621:** ≤0,25 1,000 → 1,000 y ≤0,5 1,000 → 1,002
(sin potencia); **≤1 1,002 (PASA) → 1,024 (NO PASA, 2σ = 0,004)**; ≤2
0,977 → 0,943 (NO PASA); ≤4 0,989 → 0,973 (PASA); ≤8 1,111 → 1,107 (NO
PASA).

**Coste declarado.** La conservación de ≤2 deja de pasar (0,936 → 0,914,
a 2σ = 0,084 justo fuera): es el déficit de 17-19 en ≤2 de la atribución. R2v de ≤1 deja de pasar: el peso de #611 lo dejaba en
1,002 descontando de más (#614). Ahora sobra un 2,4 % de F² en el dominio del
velo, el que trae el exceso de ≤1 18-19. La pregunta 5 sigue pasando (≤1:
p95 0,094).

**Veredicto del arnés.** Sigue NO SE PUEDE TODAVÍA. Fallan el criterio 3
(≤1, ≤2, ≤8) y la conservación (≤2 y total). El listón de AC2 pasa, sin
compensación.

### Resultado del control fuera de M13 (AC4, `simulador_ocular/docs/validacion/control_621.txt`)
`node scripts/control_621.js <dir de los .zpt>`, con `<ngc>_gaia_dr3_621.csv`
de `scripts/gen_gaia_a1_621.py`. Ajuste G − V: 672 pares en NGC 6752 y 299
en M30, con mediana de G_Gaia − G_HST de 0,002 y −0,001. El ajuste vale.

| cúmulo | Tabla A.1 out | N_HST | todas las filas | criterio | voto |
|---|---|---|---|---|---|
| NGC 6752 | 48 % | 4 040 | 84,2 % (potencia) | **38,5 %** (−9,5) | **vale** |
| NGC 7099 (M30) | 77 % | 450 | 97,3 % (potencia) | **80,2 %** (+3,2) | **vale** |

Informativo, sin voto, r < 0,5′: NGC 6752 2,7 % (Tabla A.1 3 %), M30 19,0 %
(17 %). Con todas las filas, 29,1 % y 78,2 %.

**Veredicto (AC4): el criterio vale fuera de M13.** Puede pasar a producción.

**Qué no dice.**
- NGC 6752 pasa a 0,5 puntos del borde. El criterio cuenta allí 9,5 puntos
  menos que Fabricius. En M13 contaba 2,1 menos. Si Fabricius contase algo más
  ancho, como «5/6p o BP−RP», saldría por encima, pero eso no se ha contado:
  contarlo ahora sería elegir el criterio por el resultado.
- La σ de Poisson de M30 es de ±4 puntos (450 estrellas HST). La de NGC 6752
  es de ±1.
- La región es la de la Tabla A.1. No dice nada de la `c` del modelo fuera de
  2,2′, que es el déficit de ≤2 de arriba.

### Producción (siguiente historia)
El camino 2 en producción es pedir `ruwe` a Gaia (proxy, banco, Avance) y
pasar a `pintarCumulo` solo las filas con el criterio. Ningún guardián del
render cambia en esta historia: el código de producción no se ha tocado.

## La cola de `c` en el borde del corte (#624, 2026-11-26)

Sale de #621: en ≤1 (0,5-1 r_h), V 18,07-19,07, cat/`num·c` = 193 / 87,2 =
**2,21 ± 0,11**, y ese rango es todo el residuo de R2v de ≤1 (ΔR2v = +0,024).

### Atribución (AC1)
Medido con el fixture de #621 (miembros, criterio 5/6p + BP−RP): 196 filas en
el rango (193 en el arnés, que reparte por bordes de bin).
`node scripts/spike_624_borde.js`, salida en
`simulador_ocular/docs/validacion/spike_624_borde.txt`. El barrido de
`gaiaAnchoCrowding` contra la Tabla A.1 se hizo con el código de 2a4f5e7.

- **(a) Corte G → V.** El color del bin de la LF da G − V = −0,132 (BP−RP
  0,75, secuencia principal); las filas, mediana −0,129 (p10-p90 −0,175 a
  −0,095). El error de color es de 0,003 mag. Quitar el corte entero sube el
  modelo de 87,2 a 93,9; integrar el corte dentro del bin en vez de en su
  centro, a 92,7. **(a) explica ≤ 7 de las 106 filas de exceso.**
- **(c) `num`.** El mismo rango de V fuera del crowding sale por debajo, no
  por encima: ≤2 0,838 ± 0,026 y ≤4 0,918 ± 0,029. Un `num` alto en 18-19
  que diera 2,21 en ≤1 daría > 2 también ahí. **(c) no explica nada** (el
  signo es el contrario; ese déficit es #615).
- **(b) Crowding en el borde.** El cociente sube cuando `c` baja, en una
  rejilla r × V dentro del anillo (obs / modelo, `c` media):
  0,85-1 r_h, V 18,07-18,3: 1,21 (c 0,21); 0,7-0,85, 18,07-18,3: 1,99 (c 0,07);
  0,7-0,85, 18,3-18,5: 4,58 (c 0,02); 0,85-1, 18,5-19,07: 4,75 (c 0,005). Es
  la firma de una cola de `c(m)` demasiado estrecha: con `gaiaAncho = 0,4`,
  `c` cae ×316 por magnitud pasado el codo del crowding. Lo confirma el ancla
  externa: en la Tabla A.1 sin M13, donde la tabla da 1-30 % y G ≤ 19, la
  mediana de c_modelo/c_tabla es **0,60** (33 celdas), y en M13 «out»
  G 17-19 el modelo da 7,3 % contra 16 % y en G 18-20 0,9 % contra 4 %.
  **(b) explica el resto: ≈ 99 de las 106 filas.** No es k (el codo):
  con k = 75, el sesgo del conjunto es −0,4 puntos y el 17-18 de ≤1 da 1,069.
  Es la forma de la cola.

### Arreglo
`completitud` pasa de una sigmoide con `m50 = min(gaiaM50, m_crowd)` a dos
en producto: la del campo abierto (`gaiaM50 = 20`, `gaiaAncho = 0,4`, sin
tocar) por la del crowding (codo `m_crowd`, cola **`gaiaAnchoCrowding`**).
Lejos del núcleo `m_crowd` → ∞ y el factor vale 1: continua en r
(invariante 7). k = 75 no se mueve.

**Ancla.** `gaiaAnchoCrowding` es el valor que hace 1 la mediana de
c_modelo/c_tabla en las 33 celdas de la Tabla A.1 sin M13 con tabla 1-30 % y
G ≤ 19 (barrido en pasos de 0,1-0,4): 1,0 → 0,47 sin separar G; separando,
1,2 → **0,96**, 1,6 → 1,33. Se fija **1,2**. Dentro de muestra para el
conjunto; M13 queda fuera del ajuste y su rms (criterio B) baja de 7,6 a 5,8
puntos. El sesgo A pasa de −0,44 a −1,08 (listón ±3). Lo fijaba, en
2a4f5e7, el criterio C de `scripts/test_completitud_fabricius.js` (caso malo
0,4 → 0,60); se retiró con el arreglo.

**Lo que no arregla.** Las celdas de G > 19 siguen bajas (mediana 0,31 con
1,2) con cualquier ancho del crowding: es el codo del campo abierto
(`gaiaM50`, `gaiaAncho`). No afecta al fixture (G ≤ 18,5) y queda fuera.

### Prerregistro (AC2, escrito ANTES de correr el arnés con el arreglo)
**Medida.** Atribución del arnés (`--atribucion`), anillo ≤1, rango V
18,07-19,07: cat/`num·c`, ±1σ de la columna del arnés (σ = 1/√(∫Σ·num·c),
Poisson del modelo).

**Listón.** Pasa si |cat/`num·c` − 1| ≤ 2σ.
- Caso malo: la cola estrecha (`--ancho-crowding 0.4`) tiene que reproducir
  el 2,21 ± 0,11 de #621. Está a 11σ de 1: el listón lo rechaza.
- Caso bueno: 1 pasa por construcción.

**Lo que ya se había visto** (ADR 0005, se declara). La rejilla de la
atribución y M13 «out» G 17-19 en la Tabla A.1 (0,99 con 1,2). El arnés no se
ha corrido con el arreglo.

**Además, sin mover listones:** R2v de ≤1 contra su listón de §0 quater, y
≤1 17-18 contra el de #621 (`test_criterio_recuento.js`).

**Prohibido** (ticket): cifras de estrellas dibujadas; ajustar
`gaiaAnchoCrowding` o k al arnés de M13; mover listón o tramo tras correr;
ampliar el fixture más allá de G 18,5.

### Resultado (AC3, `simulador_ocular/docs/validacion/fusion_blending_624.txt`)
`git checkout 2a4f5e7 && node scripts/harness_fusion_blending.js --atribucion`
(`gaiaAnchoCrowding = 1,2`); con `--ancho-crowding 0.4`, el caso malo
(`fusion_blending_624_cola04.txt`).

**Listón de AC2: NO PASA, por el otro lado.** ≤1, V 18,07-19,07:
cat/`num·c` = 193 / 453,5 = **0,426 ± 0,047** (−12σ). Caso malo
(`--ancho-crowding 0.4`): 2,214 ± 0,107, el de #621 byte a byte; el listón
lo rechaza.

| medida (≤1) | #621 | #624 (1,2) | listón |
|---|---|---|---|
| cat/`num·c` 18-19 | 2,214 ± 0,107 | **0,426 ± 0,047** | NO PASA |
| cat/`num·c` 17-18 (#621) | 1,069 ± 0,046 | 0,919 ± 0,043 | pasa (1,9σ) |
| R2v (§0 quater) | 1,024 (2σ 0,004) | **0,945** (2σ 0,010) | NO PASA |
| conservación | 0,926 | 0,918 | pasa |
| p95 pregunta 5 | 0,094 | **0,100** | NO PASA (antes pasaba) |

**Dónde se pasa** (rejilla r × V, obs / modelo; `spike_624_borde.js` sobre
2a4f5e7): 0,5-0,7 r_h 0,05-0,18;
0,7-0,85 r_h 0,03-0,49; 0,85-1 r_h 0,53-0,69. El defecto se invierte donde el
crowding es más hondo. Con la cola de 0,4 el modelo cae demasiado deprisa en
m; con la de 1,2, `c` sube demasiado en el radio interior. Una sola cola no
reproduce a la vez la Tabla A.1 (que pide 1,2) y el gradiente radial de M13
dentro de 1 r_h. Dentro de M13 la tabla ya lo apuntaba: con 1,2, «core»
G 16-18 sale 0,43× y «out» G 18-20 1,37×.

**Veredicto (#624).** La atribución vale: el exceso es de (b), la forma de
`c` en el crowding, no del corte ni de `num`. El arreglo de una constante
no vale. **No pasa a producción: el código vuelve a `main`**
(`gaiaAnchoCrowding`, el test C y `--ancho-crowding` se retiran). El
prerregistro prohíbe ajustar la cola al arnés.

**Siguiente.** Hacen falta dos grados de libertad en `c(m, r)` (codo y cola
juntos, o la cola en función de la densidad) ajustados a la Tabla A.1 sin
M13, con M13 y este arnés fuera de muestra. El listón de AC2 se reutiliza tal
cual. (#634 acabó eligiendo un grado de libertad, no dos: la sección siguiente.)

## El crowding de Gaia es una probabilidad de Poisson (#634, 2026-11-28)

Sale de #624. Las decisiones se tomaron en grilling (comentario de #634 del
2026-11-28) antes de escribir código.

### Forma elegida (AC1), escrita ANTES de ajustar

    c(m, r) = c_campo(m) · exp(−k′ · Σ(r) · N(≥ m + Δ) · Ω_Gaia)

- `c_campo` es la sigmoide del campo abierto de siempre (`gaiaM50 = 20`,
  `gaiaAncho = 0,4`), sin tocar.
- El segundo factor es la probabilidad de Poisson de que no haya ninguna
  vecina más brillante que m + Δ dentro del haz de Gaia, con
  Ω_Gaia = π·(0,3″)². Es la ley del ADR 0012 (`aCrowd`) aplicada a otro
  instrumento. Sin sigmoide: la caída en m la da la LF y la caída en r la
  da Σ(r). Ninguna de las dos pendientes es un parámetro.
- Δ = `dmagCrowd` = 0,75, el del render. No es parámetro libre.
- **Un solo parámetro libre: k′** (`gaiaCrowdingKPoisson`). `gaiaCrowdingK`
  = 75 sigue existiendo solo para `mCrowd` y para los arneses viejos que la
  usan. `completitud` deja de leerla.
- El corte de la consulta (#594) se aplica igual que antes, multiplicando.

**Motivo.** #624 mostró que una sola cola no da a la vez el ritmo en m y el
gradiente en r, porque los dos dependían del mismo codo `m_crowd(r)`. Con la
forma de Poisson los dos salen de datos que ya están anclados: la LF y el
perfil de Trager. Candidatas descartadas:
- (i) la cola en función de Σ, porque la forma de la función sería
  inventada;
- (ii) codo y cola ajustados juntos, porque mover k solo desplaza el
  problema de #624.

**Límites declarados.**
- Σ se evalúa en el centro del haz. El término de segundo orden,
  ½∇²Σ·σ_beam²/Σ con σ_beam = 0,25″, vale en M13 ≤ 1,5e-4 entre 0,05 y
  1 r_h, contra un σ del listón de ≈ 0,05.
- La orientación del haz en el barrido y las binarias no resueltas
  (Σ_eff = Σ·(1 + f_bin)) son factores multiplicativos de λ, degenerados
  con k′, que los absorbe.
- **Independencia.** Poisson supone vecinas independientes sobre Σ(r). La
  binomial negativa (NB2) se descarta: añade un parámetro que la Tabla A.1
  no puede separar de k′, porque solo da dos regiones radiales por cúmulo.
  Si el arnés falla con un patrón radial que Poisson no puede dar, NB2 se
  prueba en otra historia.

**Lo que ya se había visto** (ADR 0005): la fila de M13 en la Tabla A.1 y
la rejilla r × V del arnés de #624 (`spike_624_borde.txt`).

### Regla de ajuste (AC2), escrita ANTES de ajustar
k′ es el valor que minimiza el rms de c_modelo − c_tabla, en puntos, en
todas las celdas de la Tabla A.1 **sin M13** con el bin acabando en
G ≤ 19. Barrido logarítmico. Las celdas de G > 19 son el codo del campo
abierto y están fuera de alcance. Los criterios de
`test_completitud_fabricius.js` son listones, no objetivo:
- **A**, sesgo del conjunto sin M13: dentro de ±3 puntos.
  - Caso malo: k′ × 0,4 (el cociente 30/75 del caso malo de #595). Tiene
    que salir fuera.
- **C** (nuevo), forma de la cola: mediana de c_modelo/c_tabla en las
  celdas de 1-30 % con G ≤ 19, sin M13, dentro de [0,8; 1,25].
  - Caso malo: la sigmoide de `main`, que da 0,60.
- **B**, M13 (guardia declarada, su fila ya se miró): rms ≤ 10 puntos.
  - Caso malo: k′ × 0,4.

Si A o C no pasan con el k′ de la regla, la historia no pasa. No se cambia
la regla.

### Prerregistro del arnés (AC4 y AC5), escrito ANTES de correrlo
Se mide con `node scripts/harness_fusion_blending.js --atribucion` y la
forma nueva.
- **AC4:** el listón de #624 AC2, sin moverlo. En ≤1, V 18,07-19,07, pasa
  si |cat/`num·c` − 1| ≤ 2σ, con σ = 1/√(∫Σ·num·c).
  - Caso malo: `--crowding sigmoide` (la `c` de `main` en la partición).
    Tiene que reproducir el 2,214 ± 0,107 de #621, y el listón lo rechaza
    (11σ).
- **AC5**, todo sin mover ningún listón:
  - R2v de ≤1 pasa §0 quater;
  - ≤1 17-18 pasa el listón de #621 (`test_criterio_recuento.js`, que
    vuelve a fijar su caso malo `--criterio 0`; su cifra 2,79 puede
    cambiar con la `c` nueva y se actualiza con su motivo);
  - el p95 de la pregunta 5 en ≤1 no pasa de PASA a NO PASA.

**Prohibido:** ajustar k′ al arnés o a la fila de M13; mover un listón o un
tramo tras correr; ampliar el fixture más allá de G 18,5; cifras de
estrellas dibujadas.

### Resultado
Código en el commit 0bedd08, retirado en el siguiente. Para reproducir:
`git checkout 0bedd08`, y después:
- `node scripts/spike_634_ajuste.js` (ajuste, `docs/validacion/ajuste_634.txt`);
- `node scripts/test_completitud_fabricius.js` (`fabricius_634.txt`);
- `node scripts/test_criterio_recuento.js` (`criterio_recuento_634.txt`);
- el sesgo por G, con `scripts/spike_634_sesgo.js`, que no está en 0bedd08 y se
  copia fuera antes: `cp scripts/spike_634_sesgo.js /tmp/ && git checkout 0bedd08
  && node /tmp/spike_634_sesgo.js` (`sesgo_634.txt`);
- `node scripts/harness_fusion_blending.js --atribucion` (`fusion_blending_634.txt`), y lo mismo con
  `--crowding sigmoide` (`fusion_blending_634_sigmoide.txt`).

**Ajuste (regla de AC2).** k′ = **26,3**: rms de 13,9 puntos en 184 celdas
sin M13 con G ≤ 19. Barrido de 1 a 1000, en pasos de 0,01 dex.

**Listones de la Tabla A.1:**

| criterio | valor | listón | caso malo |
|---|---|---|---|
| A, sesgo sin M13 | **−3,49** (327 celdas) | ±3: **NO PASA** | k′ × 0,4: +6,60, rechazado |
| B, rms de M13 | 7,5 | ≤ 10: pasa | k′ × 0,4: 12,2, rechazado |
| C, mediana de la cola | 1,19 (33 celdas) | [0,8; 1,25]: pasa | sigmoide: 0,60, rechazada |

Según la regla, **la historia no pasa**. Informativo, sin cambiar la regla:
el sesgo es +1,06 en las 184 celdas con G ≤ 19 y **−9,35** en las 143 con
G > 19. Lo que hunde A es el codo del campo abierto (`gaiaM50`,
`gaiaAncho`), que estaba fuera de alcance y que esta forma no toca. Con la
sigmoide de antes ese defecto quedaba tapado.

**Arnés (AC4 y AC5), informativo porque la historia ya no pasa:**

| medida (≤1) | #621 | #624 (cola 1,2) | #634 (Poisson) | listón |
|---|---|---|---|---|
| cat/`num·c` 18-19 | 2,214 ± 0,107 | 0,426 ± 0,047 | **0,754 ± 0,062** | NO PASA (−4σ) |
| cat/`num·c` 17-18 | 1,069 ± 0,046 | 0,919 ± 0,043 | **1,239 ± 0,050** | NO PASA (+4,8σ) |
| R2v (§0 quater) | 1,024 | 0,945 | 0,988 (2σ 0,008) | NO PASA |
| p95, pregunta 5 | 0,094 | 0,100 | 0,099 | pasa |

- El caso malo `--crowding sigmoide` reproduce el 2,214 ± 0,107, y el listón
  lo rechaza.
- `test_criterio_recuento.js` falla con 0bedd08 (`criterio_recuento_634.txt`):
  su 17-18 se va a 1,239 ± 0,050, y `--criterio 0` da 3,236 en vez de 2,79.
  El caso malo se sigue rechazando; lo que cambia es la cifra, porque la `c`
  nueva mueve el denominador.
- **Conservación (§0 ter): pasa en todos los anillos con potencia, y en
  total** (0,979, 2σ 0,044). Es la primera vez desde #611. El veredicto
  queda en NO SE PUEDE TODAVÍA solo por el criterio 3.

**Lectura.** Poisson se queda **entre** las dos sigmoides. En ≤1 trae
demasiada `c` en 18-19 y poca en 17-18. Para M13 cae en m más despacio de
lo que hace falta, cuando la cola de 0,4 caía demasiado deprisa y la de 1,2
demasiado despacio. Dentro de la Tabla A.1 con G ≤ 19 cuadra (sesgo +1,06,
mediana 1,19). La tensión que queda es entre la Tabla A.1, promediada en
dos regiones, y el gradiente fino de M13 en m dentro de 0,5-1 r_h. Es la
señal que el límite de independencia declaraba como falsación (NB2), aunque
el patrón es en m, no en r. No se separa aquí.

**Veredicto (#634).** No pasa el criterio A. **El código vuelve a `main`.**
La forma de Poisson no se descarta: falla un listón que mide sobre todo un
defecto fuera de su alcance (G > 19). Siguiente:
1. Primero el codo del campo abierto (`gaiaM50`, `gaiaAncho`) contra las
   celdas de G > 19 de la Tabla A.1, con prerregistro propio.
2. Después, repetir #634 tal cual, con la misma forma, la misma regla y los
   mismos listones. AC4 y 17-18 ya avisan de que el arnés de M13 puede seguir
   sin pasar.

## El límite del campo abierto cuadra con la Tabla A.1 (#635, 2026-11-28)

Sale de #634 (punto 1 de su veredicto). Modelo de `main`: `completitud` con
`m50 = min(gaiaM50, m_crowd)`, k = 75.

### Prerregistro (AC1 y AC2), escrito ANTES de ajustar

**Conjunto.** Celdas de la Tabla A.1 sin M13 con factor de crowding ≥ 0,9,
donde factor = c_modelo / c_modelo sin crowding (k = 0, `m_crowd` = ∞), los
dos promediados en la celda como mide el test. Se eligen con el modelo vigente
al escribir esto (k 75, `gaiaM50` 20, `gaiaAncho` 0,4), fijado en
`SELECCION_635` de `scripts/test_completitud_fabricius.js`: el ajuste no puede
mover el conjunto. Salen **119 celdas** (30 core, 89 out; por bin de G:
11-13 4, 12-14 8, 13-15 17, 14-16 22, 15-17 17, 16-18 12, 17-19 9, 18-20 10,
19-21 10, 20-22 10). `node scripts/spike_635_limite.js --conjunto`
(`docs/validacion/conjunto_635.txt`).

**Ajuste.** `gaiaM50` y `gaiaAncho` por mínimo rms de c_modelo − c_tabla en
esas 119 celdas. Rejilla `gaiaM50` 19-21 × `gaiaAncho` 0,1-1,5 en pasos de
0,1, y después ±0,1 alrededor del mínimo en pasos de 0,02 (la rejilla entera
a 0,02 son 7171 puntos; cambiado en 693360a, antes de correr ningún punto). Si el mínimo cae
en un borde, se amplía la rejilla (no el conjunto).

**Listón.** Pasa si el sesgo del conjunto con el ajuste está en ±3 puntos.
- Caso malo: los valores de hoy (20 / 0,4) sobre el mismo conjunto dan sesgo
  **+4,07** (rms 22,80). El listón lo rechaza, así que el ticket sigue (no es
  el caso de «ya está dentro»).
- Lo fija el criterio D de `test_completitud_fabricius.js`.

**Lo que ya se había visto** (ADR 0005, se declara): el sesgo por G de #634
con Poisson (`sesgo_634.txt`: −9,35 en G > 19), la mediana 0,31 de
c_modelo/c_tabla en G > 19 de #624, y la salida de `--conjunto` de arriba
(recuento y caso malo). Ningún valor de la rejilla se ha corrido.

**Predicción de AC4** (antes de correr el arnés): el fixture de M13 se corta
en G 18,5 y ≤1 mide V 18,07-19,07 (G ≈ 17,9-18,9), donde `c_campo` vale 0,997
con 20 / 0,4. Si el ajuste deja `gaiaM50` ≥ 19,5 y `gaiaAncho` ≤ 0,6,
`c_campo` en G 18,5 sigue ≥ 0,99 y en el núcleo manda `m_crowd`: cat/`num·c`
de ≤1 en 18-19 y 17-18 cambia ≤ 0,003. Si el ajuste sale fuera de esa caja,
se espera más de 0,003 y se declara para #636.

### Resultado
Código en el commit 97fc208, retirado en el siguiente. Para reproducir:
`git checkout 97fc208`, y después:
- `node scripts/spike_635_limite.js --ajuste` (`docs/validacion/ajuste_635.txt`);
- `node scripts/test_completitud_fabricius.js` (`fabricius_635.txt`);
- `node scripts/harness_fusion_blending.js --atribucion` (`fusion_blending_635.txt`);
- `node scripts/bateria.js --rapida` (`bateria_635.txt`, el resumen).

**Corrección de la predicción de AC4** (se declara; no cambia el
resultado). La caja se calculó a mano y está mal: `c_campo` en G 18,5 vale
1,000 con 20 / 0,4 (el 0,997 del ticket es en G 19) y 0,979 con 19,5 / 0,6,
no ≥ 0,99 (`conjunto_635.txt`, última parte). El ajuste cayó fuera de la caja
de todas formas, y la predicción para ese caso (> 0,003) se cumple.

**Ajuste (AC2).** El mínimo de la rejilla gruesa cayó en el borde
(`gaiaAncho` 1,5) y la rejilla se amplió como estaba escrito (1 mag por
borde), a `gaiaM50`
19-22 × `gaiaAncho` 0,1-2,5. Mínimo fino: **`gaiaM50` = 21,00, `gaiaAncho` =
2,36**, rms 14,15 puntos, **sesgo +1,97** en las 119 celdas: **pasa** (±3).
Caso malo 20 / 0,4: +4,07, rechazado. El atajo del spike se comprueba
contra `celdas()` del test en los dos puntos.

**Tabla A.1 (AC3), contra `main`** (`fabricius_635_main.txt` y
`fabricius_635.txt`):

| criterio | `main` (20 / 0,4) | #635 (21,0 / 2,36) | listón |
|---|---|---|---|
| A, sesgo sin M13 (327 celdas) | −0,44 | **+2,79** | ±3: pasa, empeora 2,35 |
| B, rms de M13 | 7,6 | **8,8** | ≤ 10: pasa, empeora 1,2 |
| D, sesgo de las 119 | +4,07 | +1,97 | ±3 |

**Arnés (AC4).** La predicción decía > 0,003 fuera de la caja (≥ 19,5,
≤ 0,6), y el ajuste cayó fuera (2,36). `fusion_blending_635_main.txt` y
`fusion_blending_635.txt`, bloque ≤1:

| medida (≤1) | `main` | #635 | cambio |
|---|---|---|---|
| cat/`num·c` 18-19 | 2,214 ± 0,107 | **0,261 ± 0,037** | −1,953 |
| cat/`num·c` 17-18 | 1,069 ± 0,046 | **0,850 ± 0,041** | −0,219 |
| c medio 18-19 | 0,018 | 0,149 | |

**El límite también toca el arnés.** La causa no es `c_campo` en G 18,5
(0,920 con 21 / 2,36, `conjunto_635.txt`): es que en esta forma `gaiaAncho` es la anchura de la
ÚNICA sigmoide, `m50 = min(gaiaM50, m_crowd)`, y en el núcleo de M13 es la
cola del crowding. Ensancharla a 2,36 es cambiar la forma del crowding, que
está fuera de alcance (US-5q). Elegir celdas sin crowding no separa los dos
parámetros: solo `gaiaM50` es del campo abierto.

**Batería (AC5): 3 rojos nuevos**, los tres por esa cola:
- `test_criterio_recuento.js`: ≤1 17-18 = 0,85 ± 0,041, fuera de 1 ± 2σ; y
  `--criterio 0` ya no da el 2,79 de #595.
- `test_veredicto_rotura_nucleo.js`: la precondición falla (N_res del núcleo
  a 250× = 39 contra 36 ±5 %). Según el ADR 0016, la calibración de Φ deja de
  valer; no es un guardián que se actualice.
- `test_censo_crumey.js`: a 250× el render dibuja 439 contra 447.

**Signo.** El −9,35 de G > 19 que motivó el ticket es de la forma de
Poisson (#634). En la forma de `main` el conjunto sale **por encima** de la
tabla (+4,07): el defecto que mide D aquí no es el mismo.

**Veredicto (#635).** AC2 pasa, AC5 no. Con el código retirado la batería
vuelve a verde salvo `ESPERADOS` (`bateria_635_retirado.txt`). **El código vuelve a `main`.** El
criterio D queda en el test como informativo (conjunto de 119 fijado,
sesgo +4,07 con 20 / 0,4). Para #636:
1. El límite solo se puede ajustar donde `completitud` lo separa del
   crowding: el producto `c_campo · factor_crowding` de #634, donde
   `gaiaAncho` no toca el núcleo. Ahí se repite este ajuste con el mismo
   conjunto, la misma regla y el mismo listón (D).
2. 21,0 / 2,36 es el valor de esta forma, no el de esa: no se arrastra.
3. Una cola de 2,36 mag en campo abierto es ancha para un límite de
   detección; recoge también pérdidas de Gaia lejos del codo (celdas
   brillantes con tabla < 100 %). Informativo; no cambia la regla.

## El umbral Δ propio del crowding de Gaia (#636, 2026-11-29)

Sale de #634 («Lectura»: al modelo le falta pendiente en m en M13) y de
#635 (punto 1 de su veredicto: el campo abierto solo se separa del crowding
en la forma de Poisson). La forma es la de #634, con Δ libre:

    c(m, r) = c_campo(m) · exp(−k′ · Σ(r) · N(≥ m + Δ) · Ω_Gaia)

- Δ deja de ser `dmagCrowd` (0,75, del render, «SIN ANCLA PROPIA») y pasa a
  ser una constante de Gaia: `gaiaCrowdingDmag`.
- k′ sigue en `gaiaCrowdingKPoisson`. La k = 75 de la sigmoide vieja se
  renombra a `gaiaCrowdingKSigmoide`: solo la usan `mCrowd`, los casos malos
  y los arneses viejos. No queda ninguna clave `gaiaCrowdingK`.
- `c_campo` (`gaiaM50` 20, `gaiaAncho` 0,4) no se toca: es #635.

### Prerregistro (AC1 y AC5), escrito ANTES de ajustar

**Regla.** (k′, Δ) es el mínimo del rms de c_modelo − c_tabla, en puntos,
en las celdas de la Tabla A.1 **sin M13** con el bin acabando en G ≤ 19
(las 184 de #634). Rejilla en (log k′, Δ): log k′ de 0 a 3 en pasos de
0,01; Δ de 0 a 2 en pasos de 0,05. Si el mínimo cae en el borde de log k′,
se amplía log k′ (no Δ: [0; 2] es el intervalo físico). El ajuste lo hace
`scripts/spike_636_ajuste.js`, que precalcula N(≥ m + Δ) por cúmulo; se
comprueba contra `celdas()` del test en el mínimo y en (26,3; 0,75).

**Signo** (convención `cat/num·c`, ≤1 del arnés `--atribucion`):
- Δ̂ < 0,75.
- Con (k̂′, Δ̂) contra (26,3; 0,75) de #634: 17,07-18,07 **baja** desde
  1,239 y 18,07-19,07 **sube** desde 0,754.

**Magnitud.** Δ̂ ∈ [0; 0,4]. El ticket estima, con las `c` medias del
anillo, que M13 pide subir el cociente λ(18,5)/λ(17,5) casi hasta el
máximo físico: Δ = 0 lo sube 1,35× sobre Δ = 0,75
(`docs/validacion/cociente_636.txt`). Así que Δ̂ cerca de 0 es lo que
predice la explicación.

Si Δ̂ cae fuera de [0; 0,4], o si 17-18 y 18-19 se mueven en el mismo
sentido, **Δ no es la explicación y la historia no pasa**. No se cambia la
regla.

**Degeneración.** Sea rms(Δ) el mínimo en k′ para cada Δ de la rejilla. Si
rms(Δ) ≤ 1,05 · rms(Δ̂) en **todo** [0; 2], la Tabla A.1 no separa Δ de k′.
Entonces se declara, y Δ se fija por el criterio de M13 de AC4: el Δ de la
rejilla que minimiza χ² = Σ z² de las dos celdas de ≤1 (17,07-18,07 y
18,07-19,07), z = (cat/`num·c` − 1)/σ, con k′ = k′(Δ) de la regla. Ese Δ es
**dentro de muestra** para AC3 y AC4, y se dice así.

**Listones de la Tabla A.1** (AC2, `test_completitud_fabricius.js`), con el
alcance de AGENTS.md (G > 19 es #635 y queda fuera):
- **A**, sesgo sin M13 y G ≤ 19 (las mismas 184 celdas de la regla), dentro
  de ±3 puntos. Dentro de muestra. Caso malo: k′ × 0,4 con Δ̂.
- **C**, mediana de c_modelo/c_tabla en las celdas de 1-30 % con G ≤ 19,
  sin M13, en [0,8; 1,25]. Caso malo: la sigmoide de antes de #634 (0,60).
- **B**, rms de M13 ≤ 10 puntos (guardia declarada, su fila ya se miró).
  Caso malo: k′ × 0,4.

Valores de partida con (26,3; 0,75), ya vistos: A +1,06, B 7,5, C 1,19.

**Arnés** (AC3 y AC4), sin mover ningún listón:
- ≤1, V 18,07-19,07: |cat/`num·c` − 1| ≤ 2σ, σ = 1/√(∫Σ·num·c) (#624 AC2).
  `--crowding sigmoide` reproduce el 2,214 ± 0,107 y el listón lo rechaza.
- ≤1, V 17,07-18,07: listón de #621 (`test_criterio_recuento.js`).
- R2v de ≤1 pasa §0 quater; la pregunta 5 en ≤1 no pasa de PASA a NO
  PASA; la conservación (§0 ter) sigue pasando en todos los anillos con
  potencia y en total.

**Independencia (AC5).** Residuos de M13 z = (cat/`num·c` − 1)/σ de la
atribución, en los anillos de Σ dentro de ≤1 r_h (≤0,25, ≤0,5 y ≤1, que
son anillos disjuntos) y los dos tramos de V del crowding (17,07-18,07 y
18,07-19,07). Entran las celdas con ∫Σ·num·c ≥ 5 (con menos, σ no es
gaussiana). χ²_forma = Σ z², con n − 2 grados de libertad (k′ y Δ). Nivel
de rechazo: **p < 0,01**.
- Si no rechaza: Poisson basta y NB2 no hace falta.
- Si rechaza: se repite con Δ libre en toda la rejilla (k′ = k′(Δ) de la
  regla) y se toma el χ²_forma mínimo. **NB2 se dispara solo si** ese mínimo
  también rechaza. Una diferencia solo de amplitud la absorben k′ o Δ y no
  la dispara. NB2 como modelo es otra historia.

**Lo que ya se había visto** (ADR 0005): la tabla de cocientes del ticket
(Δ = 0 da 4,11, Δ = 0,75 da 3,05; `node scripts/spike_636_cociente.js >
simulador_ocular/docs/validacion/cociente_636.txt`, sobre `main`; corrección
de cita tras la revisión: la cifra no cambia), el arnés con (26,3; 0,75)
(`fusion_blending_634.txt`) y la Tabla A.1 con esa forma
(`fabricius_634.txt`, `sesgo_634.txt`).

**Prohibido:** ajustar k′ o Δ al arnés o a la fila de M13 de la Tabla A.1
(salvo la regla de degeneración, declarada); mover un listón o un tramo
tras correr; ampliar el fixture más allá de G 18,5; cifras de estrellas
dibujadas.

### Resultado
Código en el commit 5065ebd (k′ = 9,55, Δ = 2,0); la evidencia y los spikes,
con `--cfg clave=valor` en el arnés, en el commit a41a4d0. Todo
se retira en el siguiente. Para reproducir, `git checkout a41a4d0` y, desde
la raíz, con `V=simulador_ocular/docs/validacion`:
- `node scripts/spike_636_ajuste.js > $V/ajuste_636.txt` (regla);
- `node scripts/test_completitud_fabricius.js > $V/fabricius_636.txt`;
- `node scripts/harness_fusion_blending.js --atribucion > $V/fusion_blending_636.txt`;
- `node scripts/harness_fusion_blending.js --atribucion --crowding sigmoide > $V/fusion_blending_636_sigmoide.txt`;
- `node scripts/test_criterio_recuento.js > $V/criterio_recuento_636.txt`;
- `node scripts/spike_636_forma.js $V/fusion_blending_636.txt > $V/forma_636.txt`;
- `node scripts/spike_636_forma.js $V/fusion_blending_634.txt > $V/forma_634.txt`;
- `node scripts/spike_636_barrido.js > $V/barrido_636.txt` (Δ libre, ~7 min).

**Ajuste (regla de AC1).** Mínimo en **Δ̂ = 2,00, k̂′ = 9,55**: rms 13,29
puntos en las 184 celdas. Cae en el borde superior de Δ, que es el
intervalo físico y no se amplía. El atajo del spike coincide con `celdas()`
del test en el mínimo y en (26,3; 0,75): máx |Δ| 2e-12 puntos.

**Degeneración: no.** rms(Δ = 0) = 14,14, 1,064 × el mínimo (> 1,05). El
valle es muy plano (todo [0; 2] entra en +7,1 %, el peor en Δ = 0,10), pero la regla no se
cumple y Δ no se fija por M13.

**Magnitud y signo: NO PASA.** Δ̂ = 2,00 está fuera de [0; 0,4] y por
encima de 0,75. La Tabla A.1 sin M13 pide **menos** pendiente en m, no más.

**Tabla A.1 (AC2)** (`fabricius_636.txt`):

| criterio | (9,55; 2,0) | listón | caso malo |
|---|---|---|---|
| A, sesgo sin M13, G ≤ 19 (184) | +0,67 | ±3: pasa | k′ × 0,4: +14,15, rechazado |
| B, rms de M13 | 9,1 | ≤ 10: pasa | k′ × 0,4: 9,8, **NO rechazado** |
| C, mediana de la cola (33) | 1,19 | [0,8; 1,25]: pasa | sigmoide: 0,60, rechazada |

B pierde potencia con Δ = 2: su caso malo ya no sale fuera. D
(informativo): −5,29 en las 119 celdas.

**Arnés (AC3 y AC4)**, ≤1 (`fusion_blending_636.txt`):

| medida | #634 (26,3; 0,75) | #636 (9,55; 2,0) | listón |
|---|---|---|---|
| cat/`num·c` 18-19 | 0,754 ± 0,062 | **0,738 ± 0,062** | NO PASA |
| cat/`num·c` 17-18 | 1,239 ± 0,050 | **1,638 ± 0,057** | NO PASA |
| R2v | 0,988 ± 0,004 | 0,988 ± 0,004 | NO PASA |
| pregunta 5, p95 | 0,099 | **0,105** | pasa a NO PASA |
| conservación total | 0,979 | 0,982 | pasa |

- `--crowding sigmoide` reproduce el 2,214 ± 0,107 y el listón lo rechaza.
- `test_criterio_recuento.js` falla: 17-18 = 1,638 ± 0,057, y `--criterio 0`
  da 4,279 en vez de 2,79 (`criterio_recuento_636.txt`).
- La pregunta 5 en `main` (sigmoide) vale 0,094 (`fusion_blending_635_main.txt`).

**El signo con Δ libre** (`barrido_636.txt`, k′ = k′(Δ) de la regla en
cada Δ). De Δ = 0,75 a Δ = 0, ≤1 17-18 baja de 1,239 a 0,931, como se
predijo, pero 18-19 **también baja**, de 0,754 a 0,573. Los dos tramos se
mueven en el mismo sentido. Según el prerregistro, Δ no es la explicación,
y esto vale con cualquier Δ, no solo con Δ̂. En ningún Δ de [0; 2] pasan
los dos tramos a la vez.

**Independencia (AC5).** χ²_forma con (9,55; 2,0): 148,5 con 2 g.l.,
p = 6e-33 (`forma_636.txt`). Rechaza. Con Δ libre, el mínimo es 63,6 con
3 g.l. en Δ = 0,75 (p = 1e-13): **también rechaza, así que NB2 se
dispara** (`barrido_636.txt`). El patrón es radial: en 17-18, ≤0,25 y ≤0,5
salen por debajo de 1 (0,305 y 0,553 con #634) y ≤1 por encima (1,239).
Mover Δ cambia la pendiente en m, no el gradiente en r.

**Lectura.** El defecto de #634 en M13 no es la pendiente en m. Es un
gradiente radial dentro de 1 r_h que Poisson sobre Σ(r) no da con ningún
(k′, Δ). La Tabla A.1, con dos regiones por cúmulo, empuja Δ al borde
contrario, y lo hace con un valle casi plano: no tiene potencia para fijar
Δ. Era el «patrón radial que Poisson no puede dar» que #634 declaró como
falsación.

**Batería (AC6)** con la forma de #636 (ficheros de a41a4d0,
`node scripts/bateria.js --rapida`, resumen en `bateria_636.txt`): **4 rojos
nuevos**. Son el caso malo de B en `test_completitud_fabricius.js`,
`test_criterio_recuento.js`, `test_veredicto_rotura_nucleo.js` (falla la
precondición, N_res 250× = 39 contra 36 ±5 %) y `test_censo_crumey.js`
(439 contra 449). Los tres últimos son los mismos de #635. Son cambios del
veredicto, no guardianes desactualizados. El renombrado (`gaiaCrowdingK` a
`gaiaCrowdingKSigmoide`, y `gaiaCrowdingDmag` como clave propia) se hizo en
5065ebd y se retira con el resto. Con el código retirado, la batería está
en verde salvo `ESPERADOS`.

**Diagnóstico posterior: ¿forma o amplitud?** El χ²_forma de AC5 dejaba k′
fijo con el valor de la Tabla A.1, así que no separaba la forma de la
amplitud. Además, el σ solo era de Poisson. Para comprobarlo se ajustan
(k′, Δ) a las 5 celdas de M13 con ∫Σ·num·c ≥ 5 en #634. Es un diagnóstico
DENTRO DE MUESTRA, que no cuenta para el veredicto. Hay 3 grados de
libertad, y se usan la desviación de Poisson y una gaussiana con suelo
sistemático del 5 % y del 10 %. Para reproducir: con los ficheros de
a41a4d0, `node scripts/spike_636_amplitud.js > $V/amplitud_636.txt`.
- **Rechaza con los tres:** D 44,4 (p = 1e-9), G5 28,7 (p = 3e-6) y G10
  19,3 (p = 2e-4). El mínimo cae en Δ = 0, k′ = 70,8, en el borde físico
  de Δ.
- **Lo que no se puede dar** es el centro. En el mejor punto, obs/mod vale
  0,31 en ≤0,25 17-18, 0,54 en ≤0,5 17-18 y 0,45 en ≤0,5 18-19, mientras
  que ≤1 17-18 vale 1,20. El catálogo tiene en ≤0,5 r_h la mitad de
  estrellas de V 17-19 que predice el modelo. Con Δ = 0, la diferencia en
  magnitud dentro de ≤1 casi desaparece (1,20 frente a 0,97): esa parte
  era sobre todo de Δ y de amplitud. Lo que queda es radial.
- **Signo de las candidatas** (razonado, sin medir). NB2 sube P₀ donde λ es
  grande, es decir en el centro: va en contra. La segregación de masas
  (menos estrellas débiles en el centro de lo que da el perfil de luz de
  Trager) y un límite de densidad propio de Gaia van a favor.

**Veredicto (#636).** No pasa: AC1 (magnitud y signo), AC2 (el caso malo
de B no sale fuera), AC3 (18-19) y AC4 (17-18 y pregunta 5). **El código vuelve a `main`.** En
`main` siguen la sigmoide, `gaiaCrowdingK` y `dmagCrowd`. AC5 deja un
resultado que sí sirve: NB2 se dispara. Siguiente:
1. Una historia de NB2 (u otra ley con agrupamiento) contra el gradiente
   radial de ≤1. Su prerregistro tiene que fijar antes qué parte del
   patrón puede dar el perfil de Trager por sí solo.
2. El campo abierto de #635 sobre la forma de Poisson espera a que el
   crowding pase: ajustar el límite sobre un crowding que no pasa repite
   lo de #635.

**Revisión de las candidatas (2026-11-30, sesión de diseño, sin código).**
- **La segregación de masas se descarta para este patrón** (razonado, sin
  medir). En M13, V 17-19 es subgigante y turnoff: M_V 2,5-4,5 con
  (m−M)_V ≈ 14,5, unas 0,80-0,82 M☉. La luz de Trager es sobre todo de
  gigantes, también ~0,8 M☉. Con masas iguales, la segregación no separa
  su reparto radial: daría obs/mod ≈ 1, no el 0,31 de ≤0,25. El signo
  razonado arriba era correcto; la amplitud es casi nula. Una LF que cambie
  con el radio para el velo es otra pregunta, sin fallo visual que la pida
  hoy (`modelo_observacion_cumulos_v2.md`, Nivel 4).
- **Ya visto, se declara (ADR 0005):** la densidad de todas las fuentes del
  banco de M13 (`densidad_m13_techo.txt`, formato 1). El script se
  generalizó después en `scripts/spike_techo_gaia.py` (#654); para
  reproducir, `git checkout 350efc3` y, desde la raíz,
  `python3 scripts/spike_techo_gaia_m13.py > $V/densidad_m13_techo.txt`
  (lee `simulador_ocular/banco_globular/r1/NGC_6205.bin`). Dentro de 1 r_h el total apenas sube hacia el centro
  (2,26 → 2,50 → 2,86 M/deg², ×1,27) y G 17-19 **baja**
  (1,74 → 1,46 → 1,28 M/deg²). Es la firma de un techo de densidad con
  prioridad por brillo, no de Poisson ni de segregación.
- **Siguiente:** la historia del **techo de Gaia** (glosario), en lugar de
  NB2. Prerregistro en su issue (#654): N_techo se mide en seis globulares
  externos, con la muestra a ciegas, y M13 queda fuera de muestra para
  N_techo.

## El techo de Gaia (#654, 2026-11-30)

### Prerregistro (escrito ANTES de leer los bancos de los seis externos)

Lo que se ha corrido antes de este commit es solo el modelo:
`node scripts/spike_654_prediccion.js > $V/prediccion_654.txt`, que no
abre ningún banco. De datos, solo se ha visto M13 en formato 1
(`densidad_m13_techo.txt`, ya declarado).

**Modelo.**
- `c = c_techo(m, r) · c_Poisson(m, r)`.
- `c_techo`: en cada radio, las fuentes predichas (Trager × LF × corte
  G ≤ 20 del banco + fondo de campo) se ordenan por G y se guardan hasta
  N_techo por deg². c_techo(m, r) es la fracción de las de magnitud m que
  caben. Sin parámetro de forma.
- El techo lo llenan **todas** las fuentes: miembros, campo, 2p y sin color.
  La `c` del arnés sigue contando solo 5/6p + BP−RP (#621).
- k′ se reajusta en la Tabla A.1 sin M13, con el techo puesto y con la regla
  de #634 sin moverla. Δ se queda en 0,75 (`dmagCrowd`). La forma de Poisson
  es la de 5065ebd/a41a4d0, que hoy no está en `main`: vuelve con el techo.
- **Anillos.** c_techo es un escalón en m, en m_techo(r). Se interpola dentro
  del bin igual que `cola` (invariante 7). Así, para cada m, c_techo(m, r) es
  continua en r, y también lo son `S1campo` y `S2campo`. No se suaviza el
  escalón: **no** es la opción (iii). Si el test de AC7 encuentra un salto,
  la historia no pasa; no se cambia la forma después de correr.

**Datos (precondición).**
- Bancos de formato 2 (`r1v2/`) de producción
  (`bitacoraestelar.app/wp-content/uploads/bitacora/banco_globular/r1v2/`)
  de M13 y de los seis externos: 47 Tuc (NGC 104), NGC 6397, M15 (NGC 7078),
  M22 (NGC 6656), ω Cen (NGC 5139) y NGC 6752.
- Se leen con `leer_banco` (`gen_banco_globulares.py`). El spike aborta si
  falta el byte `astro` (el dtype no tiene ese campo), si el número de filas
  con la marca de campo no es el `campo` de la cabecera, o si una fila
  (ra, dec, G idénticos) sale en dos bancos.
- Si aborta, el mensaje dice qué banco y qué invariante falló, y no escribe
  ninguna salida de validación.
- r_h es el de Harris (`globulares-datos.js`); el radio es la separación
  de gran círculo (haversine) desde (ra, dec) de la cabecera. Corregido en
  la revisión de código: decía «plano tangente»; por debajo de 1,08° la
  diferencia no cambia ninguna fila de anillo.

**Fondo de campo.** Densidad de todas las filas del banco en el anillo
0,95-1,08° (fuera de r_t en los 7; el mayor es NGC 6752, 0,90°). Se suma a la
predicción sin techo de cada anillo.

**Muestra (admisión), fijada aquí con el modelo.** Entra un externo si su
densidad predicha sin techo en ≤0,25 r_h (miembros + fondo) es ≥ 2× la de M13
en 0,5-1 r_h (miembros + fondo). Con solo miembros (`prediccion_654.txt`),
el listón es 2 × 9,08 = 18,15 M/deg², y quedan:

| cúmulo | sin techo ≤0,25 (M/deg²) | admite |
|---|---|---|
| 47 Tuc | 96,29 | sí |
| M15 | 103,32 | sí |
| ω Cen | 20,41 | sí |
| NGC 6752 | 38,10 | sí |
| M22 | 11,79 | no (necesitaría ≥ 6,4 M/deg² de fondo) |
| NGC 6397 | 8,20 | no (necesitaría ≥ 10,0 M/deg² de fondo) |

El fondo de cada externo solo suma; el de M13 sube el listón (2× su
fondo). ω Cen, el más justo, sale si el fondo de M13 pasa de 1,13 M/deg²
(`prediccion_654.txt`); en 2-4 r_h M13 tiene 0,336 M/deg² de todas las filas
(`densidad_m13_techo.txt`) contra 0,286 de miembros predichos, así que su
fondo es ≲ 0,05 y no saca a nadie. Se
recalcula con el fondo medido; si cambia la lista, manda la regla, no esta
tabla. Quedan **4**: es el mínimo de potencia, y el criterio 1 pide entonces
los cuatro.

**N_techo y universalidad** (sobre los admitidos).
- Meseta_i = densidad de todas las filas del banco en ≤0,25 r_h.
  **N_techo = mediana** de las mesetas.
- Pasan, **las dos a la vez**:
  1. cada meseta dentro de ±25 % de la mediana, en ≥ 4 cúmulos;
  2. en cada cúmulo, el cociente observado densidad(≤0,25)/densidad(0,5-1),
     todas las filas, ≤ ½ del cociente predicho sin techo (miembros + fondo).
- Con menos de 4 admitidos: sin potencia, se declara y la historia no pasa.
- **Caso malo de 1** (sin techo, la densidad sigue a la predicción): las
  mesetas serían 96, 103, 20 y 38 M/deg² (+ fondo), mediana 67,2, banda
  [50,4; 84,0]: caen **0 de 4** (`prediccion_654.txt`): **rechazado**.
- **Caso malo de 2**: cociente observado = predicho, que es > ½ del predicho
  en todos (predichos 12,1, 8,6, 3,1 y 7,9 sin fondo): **rechazado**.
- **Lo que la puerta no separa (alcance, calculado).** Los dos crowdings
  que ya tenemos también son topes y pasan la puerta en el modelo
  (`prediccion_654.txt`):
  - la sigmoide de `main` (m50 = min(20, m_crowd), k = 75): mesetas
    0,63-0,64 M/deg² en los cuatro, pasa 1 y 2;
  - Poisson sin techo (5065ebd) con (26,3; 0,75): mesetas 0,74-0,90
    M/deg² (los cuatro en ±25 %), cociente ≤ ½ del predicho en todos, y
    f_débil(≤0,25) ≈ 0,000 frente a 0,04-0,10 en 0,5-1 en 47 Tuc, ω Cen y
    NGC 6752 (M15: 0,001, no pasa el margen): 3 de 4, también da el signo.
    Pasa la puerta entera;
  - con (9,55; 2,0): mesetas 0,65-1,06, mediana 0,79; M15 (1,06) cae fuera
    de ±25 %: 3 de 4, la universalidad 1 lo **rechaza**.
  La puerta es **necesaria, no suficiente**: descarta «sin tope» y mide
  N_techo. El techo frente a un crowding de Poisson lo separa el veredicto
  en M13, donde Poisson sin techo ya está rechazado (D = 44,4).

**Signo de la prioridad por brillo.**
- f_débil = fracción de filas del anillo con G mayor que la mediana de G
  del anillo 0,5-1 r_h del propio cúmulo.
- Predicción: f_débil(≤0,25) < f_débil(0,5-1) − 2σ, con
  σ = √(f₀(1−f₀)/N₀ + f₂(1−f₂)/N₂) (binomial de los dos anillos), en ≥ 5 de 6
  cúmulos; con 4 admitidos, «todos menos uno»: **≥ 3 de 4**.
- **Campo.** f_débil cuenta también el campo, más débil y con más peso en
  0,5-1 que en ≤0,25, que empuja hacia pasar. Se resta su cota:
  pasa si f₀ < f₂ − 2σ − ½·fondo/densidad(0,5-1) (todo el campo en un
  extremo de G, el peor caso).
- **Caso malo** (techo plano, sin prioridad): las dos iguales salvo ruido.
  Sin el margen de 2σ, cada cúmulo pasaría con p ≈ ½ y 3 de 4 con
  p = 0,31; con el margen, p = 0,023 por cúmulo y 3 de 4 con p = 5e-5
  (`prediccion_654.txt`):
  **rechazado**. El modelo sin techo da f_débil igual en los dos anillos en
  los 7 (`prediccion_654.txt`): la LF no cambia con el radio.

**Puerta antes de tocar `completitud`.** Si la universalidad o el signo no
pasan, la historia se cierra ahí: no se toca `completitud`, el resultado
negativo va a esta sección con sus cifras y no se sube nada.

**Veredicto en M13** (fuera de muestra para N_techo, ya visto).
- Las 5 celdas de `amplitud_636.txt`: desviación de Poisson D sin rechazar
  a p < 0,01, con **5 g.l.** (en M13 no se ajusta nada: k′ viene de la
  Tabla A.1 y N_techo de los externos). Listón: D < 15,09
  (P(χ²₅ > 15,09) = 0,0100, `prediccion_654.txt`). D juzga forma y
  amplitud juntas, con k′ fijo: si rechaza, no se atribuye a la forma.
- **Signo predicho por celda** (obs/mod; Poisson sin techo, Δ = 0,75 y k′
  libre: 0,37 / 0,64 / 0,39 / 1,33 / 0,87, `amplitud_636.txt`). El techo
  baja el modelo donde la densidad predicha pasa de N_techo: en ≤0,25 y
  ≤0,5 (sube obs/mod, a favor) y también en ≤1 (M13 0,5-1 predice 9,1
  M/deg², `prediccion_654.txt`), donde 17-18 ya está en 1,33: **en
  contra**, salvo que el k′ reajustado baje lo bastante. Se predice que
  ≤1 17-18 es la celda que puede fallar; si falla, es este signo, y no se
  mueve nada.
- ≤1 17-18 y 18-19: |cat/(num·c) − 1| ≤ 2σ (#624 AC2, sin moverlo).
- Conservación, R2v ≤1 (§0 quater) y pregunta 5 sin empeorar contra `main`.
- Tabla A.1 (`test_completitud_fabricius.js`) con k′ reajustado: A dentro
  de ±3; C en [0,8; 1,25], rechazando la sigmoide; B ≤ 10.
- **A es un ajuste, no una prueba**: k′ se ajusta a esas mismas celdas (la
  versión de #636: sin M13, G ≤ 19, 184 celdas). Se informa, con su caso
  malo de #636 (k′ × 0,4: +14,15, `fabricius_636.txt`), pero no cuenta
  como evidencia en ningún veredicto. C tampoco libera k′ en sus celdas:
  mide la cola con la amplitud fijada fuera; sin techo daba 1,19, pegado
  a 1,25. El techo (c_techo ≤ 1) la baja, a favor.
- **Caso malo de B:** el modelo sin techo con el k′ reajustado (mismo corte
  de fila de M13, misma rms, mismo k′). Si da ≤ 10, B no discrimina: se
  declara «sin potencia» y no cuenta para el veredicto. Se espera eso:
  Poisson sin techo dio 7,5 con k′ = 26,3 (`fabricius_634.txt`).
- **Precondición del arnés con techo** (solo si la puerta pasa): antes de
  correrlo se calculan y se commitean, en esta sección, los casos malos
  de ≤1 #624 (17-18 y 18-19) y de B con Poisson sin techo, en el k′
  reajustado y en los extremos de su rejilla, y la tolerancia de
  conservación, R2v y pregunta 5 (la de `main`, con su σ). Sin ese
  commit no se corre el arnés. Un listón cuyo caso malo cae dentro de su
  tolerancia se declara «sin potencia» y no cuenta, como B. Si así no
  queda en el veredicto de producto **ningún** listón que rechace a
  Poisson sin techo, el producto no pasa: no se sube.
- **Caso malo global:** el modelo actual sin techo sigue rechazado
  (D = 44,4 en su mejor (k′, Δ)).
- `node scripts/bateria.js --rapida` sin rojos nuevos.

**Dos veredictos.**
- **Científico:** pasa si pasa todo lo anterior.
- **Producto:** se sube aunque D rechace si pasan ≤1 de #624, R2v,
  conservación, batería, Tabla A.1 C, y la puerta entera (universalidad
  y signo). A no cuenta (es el ajuste). Poisson sin techo no pasa esta
  regla: cae por ≤1 17-18 (1,239 ± 0,050, `fusion_blending_634.txt`). Se escribe
  como «decisión de producto, no la regla» (como el ADR 0041). Si la
  universalidad falla, **no** se sube.

**Prohibido.** Leer la densidad de los externos antes de este commit;
ajustar k′, Δ o N_techo a M13; mover un listón (±25 %, ½, 2×, 4, 5/6, 2σ)
o la muestra después de correr; sustituir un cúmulo excluido.

**Revisión del prerregistro.** Revisor con contexto limpio sobre 43eb7f4,
contra `CODING_STANDARDS.md` § Prerregistros. Huecos cerrados en el commit
siguiente, antes de abrir ningún banco externo:
1. signo predicho por celda de M13 (≤1 17-18, en contra);
2. caso malo «Poisson sin techo» de la puerta, calculado: también pasa, y
   la puerta queda declarada necesaria, no suficiente;
3. A de la Tabla A.1 es el ajuste: fuera de los veredictos;
4. y 5. casos malos de ≤1 #624 y de B: precondición del arnés con techo;
6. el veredicto de producto exige la puerta entera (con el signo);
7. el caso malo de la universalidad 1 da 0 de 4, no 2 de 4;
8. el fondo de M13 en la admisión, acotado;
9. D y C miden con la amplitud fijada fuera, declarado;
10. cifras sin fichero, ahora en `prediccion_654.txt`;
11. el sesgo del campo en f_débil, restado como cota en el margen.

Segunda pasada sobre 65d9aea: corregidas dos cifras del caso malo de
Poisson (con (9,55; 2) la universalidad 1 lo rechaza; M15 no da el signo),
fijado qué pasa si un caso malo cae dentro de su tolerancia, y un test de
la cota de campo con fondo > 0.
Tercera pasada sobre f927192: sin huecos.

### Resultado (`simulador_ocular/docs/validacion/techo_654.txt`)

Para reproducir: bajar los 7 `.bin` de `r1v2/` de producción a una carpeta
y `python3 scripts/spike_techo_gaia.py <carpeta> --salida $V/techo_654.txt`.
Los bancos pasan las tres precondiciones (formato 2 con `astro`, filas de
campo = cabecera, ninguna fila en dos bancos).

**Admisión:** igual que la prerregistrada. Con el fondo medido, el listón es
18,16 M/deg²; entran 47 Tuc, M15, ω Cen y NGC 6752, y M22 (12,22) y
NGC 6397 (8,29) quedan fuera.

**Universalidad: NO PASA.**

| cúmulo | meseta ≤0,25 (M/deg²) | /N_techo | ±25 % | cociente obs | ½·predicho | crit. 2 |
|---|---|---|---|---|---|---|
| 47 Tuc | 0,998 | 0,47 | no | 0,65 | 6,02 | sí |
| M15 | 3,960 | 1,87 | no | 1,54 | 4,28 | sí |
| ω Cen | 0,986 | 0,47 | no | 0,93 | 1,55 | sí |
| NGC 6752 | 3,237 | 1,53 | no | 1,57 | 3,95 | sí |

N_techo (la mediana) = 2,12 M/deg². El criterio 1 da **0 de 4** en ±25 %:
las mesetas se reparten en dos grupos, ~1,0 y 3,2-4,0 M/deg², con un
factor 4 entre ellos. El criterio 2 pasa en los cuatro: el centro está muy
por debajo de lo que predice el modelo sin techo.

**Signo: pasa**, 4 de 4. f_débil(≤0,25) vale 0,000-0,011 frente a 0,500 en
0,5-1, muy por encima de 2σ + cota de campo (≤ 0,025). En el centro, el
catálogo solo trae las fuentes brillantes.

**Puerta: NO PASA.** Según la regla, `completitud` no cambia, no se sube
nada y la historia se cierra. El signo y el criterio 2 confirman un tope
con prioridad por brillo, pero también los da Poisson sin techo (ver
«Lo que la puerta no separa»). Lo que la historia necesitaba es que ese
tope fuera **una sola cifra** para todos los cúmulos, y no lo es.

**Lectura** (declarada; no se prueba nada con ella):
- En 47 Tuc y ω Cen, la densidad **baja** hacia el centro (1,54 → 1,00 y
  1,06 → 0,99 M/deg², de 0,5-1 a ≤0,25). Con eso no hay meseta: es un
  hueco. Son los dos más cercanos y con más estrellas brillantes por
  unidad de área.
- M13 (2,86), fuera de muestra, cae entre los dos grupos. NGC 6397 (2,49),
  excluido, también.
- Un N_techo universal en fuentes/deg² no describe Gaia. Si hay techo,
  depende de algo propio de cada campo: el brillo de las fuentes que lo
  llenan (las brillantes ocupan más ventana) o la cobertura del barrido.
  Eso sería otra historia, con su propio prerregistro. No se ajusta aquí:
  la muestra ya está vista.

**Veredicto (#654).** No pasa la puerta: ni veredicto científico ni de
producto. `completitud` sigue como en `main`, con la sigmoide,
`gaiaCrowdingK` y `dmagCrowd`. El déficit central de M13 sigue sin explicar.
Coste: el spike, sin tocar producción.

## El exceso de 4-8 r_h: perfil o campo (#596, 2026-12-14)

Punto 3 de la atribución (#590). En 4-8 r_h, con `c = 1` (V ≤ 18,07), el
catálogo de miembros trae más que `∫Σ·num` y en ≤4 no. Aquí se mide qué
lo causa; el arreglo va después, según el veredicto.

### Lo que ya se ha visto (declarado antes del prerregistro)

- Cocientes cat/`num·c` por anillo y rango: `atribucion_590.txt`,
  `fusion_blending_621.txt` y la corrida de hoy del arnés
  (`node scripts/harness_fusion_blending.js --atribucion`), guardada en
  `simulador_ocular/docs/validacion/atribucion_596.txt` (tablas «≤4 r_h» y
  «≤8 r_h»; de ahí salen todas las cifras de esta lista). En 4-8, V ≤ 18,07:
  N_cat = 10 + 89 + 82 + 245 = **426** contra `∫Σ·num` = 9,9 + 54,5 + 41,8 +
  188,9 = **295,1**, exceso E = **130,9**. En 2-4 el mismo total da 1 011
  contra 1 008,7 (1,002). El 433 de la atribución (#590) es anterior al
  criterio de #621 (catálogo = 5/6p + BP−RP), que quita 7 filas.
- Por rango, el cociente de 4-8 dividido por el de 2-4 sale 1,71 / 1,46 /
  1,56 / 1,39 (y 1,30 en 18,07-19,07): plano o algo decreciente hacia las
  débiles. La premisa del ticket («crece hacia los brillantes») se apoya en
  cocientes contra el modelo, que llevan en todos los anillos el bulto de
  16-17 (punto 5 de la atribución). Contra 2-4 el gradiente es débil. Por
  eso la LF **no decide** aquí.
- Las densidades de campo de `simulador_ocular/docs/notas/pertenencia-vb21.md`
  (p < 0,5, por anillo), y que el fixture llega a 8,51 r_h, con 227 filas de
  campo de 1 084 en 4-8.
- El perfil: para M13 el último nodo de Trager (10^3,106 = 1 276″) cae más
  allá de r_t (≈ 1 261″), así que el empalme con King nunca entra. «Perfil»
  aquí es el ajuste `muVf` de Trager en 406-811″, que sigue los puntos
  crudos de `trager1995.tsv` (residuos ≲ 0,2 mag con peso ≥ 0,5).

No se ha mirado: el movimiento propio ni la paralaje de ninguna fila, ni nada
de VB21 fuera del fixture.

### Prerregistro (AC1, escrito ANTES de medir)

**Pregunta.** ¿El campo que imita al cúmulo en astrometría da para el exceso
E de 4-8 r_h?

**Medida decisiva: campo imitador fuera de r_t** (`scripts/spike_596_exceso.js`,
salida `simulador_ocular/docs/validacion/exceso_596.txt`). La pertenencia de
VB21 lleva un prior radial de Plummer, así que su `memberprob` fuera de r_t
no es del mismo régimen que dentro. Por eso no se usa: se cuenta densidad en
una caja astrométrica, igual dentro y fuera.

- **Datos.** El catálogo de M13 de VB21 (Zenodo 4891252, el mismo de #575),
  recortado por `scripts/gen_m13_vb21_astrometria.py` a G ≤ 18,5 y r ≥ 2 r_h,
  con pmra, pmdec, paralaje y su error: 
  `simulador_ocular/docs/validacion/m13_vb21_astrometria_596.csv`.
- **Cortes iguales en todas las muestras** (los del arnés): G ≤ 18,5 (el del
  fixture), BP−RP presente, V = `magVGaia` de producción, V ≤ 18,07 (el borde
  de `c = 1`). Todas las filas de VB21 tienen astrometría 5/6p.
- **Centro de la caja.** Mediana de pmra, pmdec y paralaje de los miembros
  del arnés en 2-4 r_h (filas del fixture que cuentan como catálogo y no
  son campo), cruzados con VB21 por posición (< 0,05″, como #575).
- **Caja.** |Δμ| ≤ R_μ, con R_μ el percentil 95 de |Δμ| de esos mismos
  miembros de 2-4, y |ϖ − ϖ_cl| ≤ 3·σ_ϖ de cada fila. 2-4 no es el anillo
  juzgado.
- **Control.** Filas de VB21 en r_t-25′ (r_t = `pob.rtAs` del arnés; 25′ es
  el radio de VB21) que entran en la caja y pasan los cortes. Densidad
  ρ = N_ctrl / A_ctrl.
- **Predicción de campo, sin parámetros libres.** F = ρ · A(4-8 r_h), con
  σ_F = F / √N_ctrl. Supone que todo imitador dentro de 4-8 sale miembro
  (p ≥ 0,5), una cota alta: la caja contiene el 95 % del cúmulo.
- **E y su σ.** E = N_cat − `∫Σ·num·c` lo recalcula el spike con los mismos
  cortes que el arnés; tiene que dar 130,9 ± 0,5 (arriba) o el spike no vale.
  σ_E = √N_cat = 20,6 (Poisson del catálogo; el modelo no tiene ruido de
  conteo). σ_F = √max(N_ctrl, 1) · A(4-8) / A_ctrl (con N_ctrl = 0 vale la
  de una estrella, no 0). σ = √(σ_E² + σ_F²).
- **Umbral de «campo despreciable»: T = 2·√M**, con M = `∫Σ·num·c` de 4-8
  (295,1, T = 34,4). Un campo F ≤ T no puede mover el anillo más que su
  propio ±2σ de Poisson, que es lo que juzga AC4: quitarlo no cambia nada.
  No es libre: sale del listón de AC4. Se usa el total del anillo, no cada
  rango: AC1 juzga el anillo entero. Un F ≤ T concentrado en un rango (en
  17,07-18,07, 2√188,9 = 27,5) puede aún romper AC4 en ese rango: eso se
  mira en AC4, no aquí. F se toma tal cual, sin sumarle σ_F.

**Regla.**

Se evalúa en este orden; la primera fila que se cumple decide.

| veredicto | condición | qué sigue |
|---|---|---|
| sin veredicto | F − E > 2σ, o gradiente extratidal (abajo) | la caja o el control no valen; 🟡 |
| campo | \|E − F\| ≤ 2σ | AC3, con su propio prerregistro; se actualiza #583 |
| no campo | E − F > 2σ y F ≤ T | AC2, con su propio prerregistro (abajo) |
| ambos | E − F > 2σ y F > T | ni arreglo ni ajuste; se reparte E en informe, 🟡 |

Las cuatro filas cubren todo el plano (E, F): o F − E > 2σ, o |E − F| ≤ 2σ,
o E − F > 2σ, y en este último F ≤ T o F > T. En «ambos» y «sin veredicto»
no se arregla nada en esta historia.

**«No campo» no es «perfil».** La medida solo prueba campo: un veredicto «no
campo» (que admite F hasta T = 34, más del 25 % de E) deja abiertos el
perfil de Trager, el prior radial de la pertenencia
de VB21 (que en 4-8 sube p) y el punto 5. Antes de tocar la forma (AC2) hace
falta un prerregistro propio con una prueba positiva de perfil y ancla
publicada, sin ajustar a este catálogo; su objetivo es E − F, no E. AC3 igual: la regla de pertenencia
y su ancla se prerregistran antes de aplicarlas. Esta historia solo
garantiza el veredicto de AC1.

**Validez del control: extratidales.** Si la densidad en la caja en
r_t-23′ supera a la de 23-25′ en más de 2σ (Poisson de las dos cuentas),
el control lleva estrellas de M13 y el veredicto es «sin veredicto».
Potencia declarada (caso malo): con ≈ 175 en la caja, 274 arcmin² en
r_t-23′ y 302 en 23-25′, pasan sin detectar ≈ 25 extratidales, que suben F
en ≈ 19. Basta para pasar de «no campo» a «ambos»: un «ambos» con F cerca
de T se lee con esa duda.

**Signo predicho por hipótesis.**
- Campo: F del orden de E (≈ 131), es decir N_ctrl ≈ 131 · A_ctrl / A(4-8)
  ≈ 175 (A(4-8) = 430,7 arcmin², A_ctrl = 575,5).
- No campo: F ≤ T = 34,4, es decir N_ctrl ≤ 46. El campo halo a b = +41°
  tiene PM de varios mas/año, y la caja de M13 es de décimas: se espera una
  fracción pequeña del campo, del orden de unidades a pocas decenas.

**Caso malo rechazado.**
- Si todo E fuera campo (F = 131): σ_F ≈ 131/√175 = 9,9, E − F = 0 < 2σ
  ≈ 46: «campo». «No campo» sale rechazado (pide E − F > 2σ).
- Si todo E fuera no campo (F ≈ 0): E − F = 131 contra 2σ ≈ 41. «Campo» sale
  rechazado con 6σ, y F ≤ T da «no campo».
- La franja «ambos» (F entre T = 34 y E − 2σ ≈ 85) no se cuenta como
  ninguno de los dos: ahí el campo pesa más que el ruido de AC4 y tampoco lo
  explica todo.

**Mismo régimen.** Control y anillo juzgado comparten latitud (los separan
< 25′), cortes de magnitud, color y astrometría, y aglomeración despreciable
(fuera de 4 r_h). Lo que no comparten: el control no tiene cúmulo, que es lo
que se busca. Sesgos declarados:
- Estrellas extratidales reales de M13 en el control suben F (hacia
  «campo»). Informativo: densidad de la caja en r_t-23′ contra 23-25′.
- El campo que ya marca #575 (p < 0,5) dentro de 4-8 no está en E; los
  imitadores de la caja casi nunca tienen p < 0,5. Si alguno lo tiene, F
  sobrestima (hacia «campo»).

**Alcance.** Solo 4-8 r_h y V ≤ 18,07. Fuera: 18,07-19,07 (corte de #594,
`c < 1`), el bulto de 16-17 de todos los anillos y el G→V (punto 5 de la
atribución).

**Informativo, sin voto** (cada uno con su signo escrito ahora):
- **Forma radial del exceso** en 4-5, 5-6, 6-7, 7-8 r_h: campo predice
  densidad de exceso (obs − modelo) plana por arcmin²; un factor de perfil
  predice exceso ∝ Σ(r), que cae. No separa una pendiente mal de Trager del
  campo (las dos suben obs/modelo hacia fuera), por eso no vota.
- **LF**: la de los imitadores del control contra la de los miembros de
  2-4, por rango.
- **Fracción dentro de la caja** de los miembros de 4-8: si es mucho menor
  que 95 %, la caja no es la del cúmulo en 4-8.
- **Sensibilidad de la caja**: F con R_μ en el percentil 90 y 99 en lugar
  del 95. No vota.

**AC4 (cómo se juzgará, fijado ahora).** Tras el arreglo, en ≤8 cada rango
con cat/mod a más de 2σ de 1 se mira también en ≤4: si allí tampoco pasa,
el residuo es del punto 5 (fuera de alcance) y AC4 sale **parcial** para ese
rango, sin forzarlo. Esta lectura suaviza el AC4 del ticket: aceptarla es
decisión del dueño.

**Revisión.** Revisor con contexto limpio sobre `8a0cb39`. Huecos cerrados en
el commit siguiente: «perfil» ganado por exclusión (pasa a «no campo» y AC2/AC3
piden prerregistro propio); umbral de F sin cifra (T = 2√M, del listón de
AC4); N_ctrl = 0 sin σ; extratidales sin voto (pasan a condición de validez);
corrida del arnés sin fichero (`atribucion_596.txt`) y el 433 frente a 426;
casilla sin cubrir de la regla (orden de evaluación). Segunda pasada sobre
`12b68c5`: T sobre el total y no por rango (declarado), F sin σ_F, objetivo
de AC2 = E − F, potencia del control extratidal (≈ 25 estrellas, F + 19) y
texto del caso malo. Ninguno cambia la regla.

### Resultado (#596)

Corrida: `node scripts/spike_596_exceso.js`, salida en
`simulador_ocular/docs/validacion/exceso_596.txt`; datos de VB21 en
`simulador_ocular/docs/validacion/m13_vb21_astrometria_596.csv` (generador
`scripts/gen_m13_vb21_astrometria.py`).

- Control de E: N_cat 426, `∫Σ·num·c` 295,1, E = 130,9 ± 20,6. Reproduce el
  arnés.
- Caja: centro μ = (−3,146; −2,574) mas/año, ϖ = 0,129 mas; R_μ (p95) =
  0,870 mas/año. Los 1 011 miembros de 2-4 tienen pareja en VB21.
- Control r_t-25′ (577,0 arcmin² con r_t = 1 261″; el 575,5 del prerregistro
  usaba r_t = 21,0′ redondeado): 236 filas con cortes, **7 en la caja**.
  F = 5,2 ± 2,0, lejos de los ≈ 131 que pedía «campo» (N_ctrl ≈ 175).
- E − F = 125,7, σ = 20,7: **6,1σ**. F = 5,2 ≤ T = 34,4.
- Extratidales: 3 en r_t-23′ y 4 en 23-25′, −0,26σ. El control vale.

**Veredicto: NO CAMPO.** El campo que imita a M13 en movimiento propio y
paralaje explica ≈ 4 % del exceso. AC3 no aplica.

Informativo, sin voto:
- La caja no depende del percentil: p90 da F = 4,5 y p99 (R_μ = 4,7
  mas/año, ya fuera del cúmulo) F = 24,6, aún ≤ T.
- 374 de 426 miembros de 4-8 caen en la caja (88 %; 2-4: 92 %).
- Forma radial: cat/modelo por subanillo 1,35 (4-5), 1,47 (5-6), 1,70
  (6-7), 1,48 (7-8). El exceso sigue a Σ(r) y no es plano como el campo
  (0,012 /arcmin² frente a 0,63-0,09): apunta a la amplitud o pendiente del
  perfil en 406-811″, o a la pertenencia de VB21 con su prior radial. La
  prueba no separa esas dos (ver «“No campo” no es “perfil”»).

Qué queda: AC2 pide su propio prerregistro con prueba positiva de perfil y
ancla publicada (objetivo E − F ≈ 126), sin ajustar a este catálogo. Un
cambio de perfil toca a todos los globulares de Trager. AC2 y AC4 siguen
abiertos en #596: separarlos en otra historia lo decide el dueño. La
pregunta de amplitud de la cola del halo (comentario de #780, ADR 0057)
entra en ese prerregistro de AC2: es la misma prueba de perfil.

### AC4 frente a un arreglo de perfil (#596, aritmética antes de buscar ancla)

Un arreglo de perfil multiplica el modelo de 4-8 por un factor k igual en
todas las magnitudes (Σ(r) no depende de m). Con el modelo k·M, un rango
pasa AC4 si |N − k·M| ≤ 2√N, es decir si |cat/mod − k| ≤ 2σ con las cifras
de hoy. Ventanas de k por rango (tabla «≤8 r_h» de `atribucion_596.txt`):

| rango V | cat/mod ± σ | k que pasa |
|---|---|---|
| –14,07 | 1,014 ± 0,318 | 0,38-1,65 |
| 14,07-16,07 | 1,633 ± 0,135 | 1,36-1,90 |
| 16,07-17,07 | 1,960 ± 0,155 | 1,65-2,27 |
| 17,07-18,07 | 1,297 ± 0,073 | 1,15-1,44 |
| 18,07-19,07 | 1,197 ± 0,054 | 1,09-1,31 |

14-16 y 18-19 no se solapan: **ningún k cumple AC4**, ni dejando fuera
16-17. 14-16 no lo excusa la lectura «parcial» de arriba (en ≤4 pasa a
1,6σ). Con k = 1 + (E − F)/M ≈ 1,43, 18-19 sale a −4σ: E − F lo infla el
bulto de 16-17 y no sirve de objetivo para AC2. Un arreglo de campo
tampoco: F = 5,2. **Lo que queda de 4-8 depende de la magnitud**: es forma
de la LF con el radio, y eso está fuera del alcance del ticket (punto 5).

Coste de un k en los anillos interiores: 4-8 lleva el 4,2 % de ∫Σ, así que
con k = 1,3 ≤2 y ≤4 bajan un 1,2 % (k = 1,43: 1,8 %), por debajo de 1σ en
todos sus rangos. AC2 no lo frenan los anillos interiores; lo frena AC4.

Ancla publicada para AC2: VizieR (CDS) no respondía el 2026-12-14 (página
«unavailable» también para J/AJ/109/218, Trager). Sin ancla no hay arreglo.

**Prohibido** (ticket, ADR 0004): cifras de estrellas dibujadas; ajustar un
umbral de pertenencia o un factor de perfil a este catálogo; mover caja,
control o listón tras contar.

## El déficit de flujo en 1-4 r_h: muestreo, criterio o forma de la LF (#615, 2026-12-22)

Puntos 4 y 5 de la atribución (#590). La conservación de ≤2 (1-2 r_h) no
pasa (0,914, 2σ = 0,084) y la de ≤4 (2-4 r_h) sale 0,894 sin potencia
(2σ = 0,115). Aquí se declara qué parte del residuo es muestreo y qué parte
no. Es el único intento de #615 (regla de parada, «Alcance y regla de
parada», punto 3): si no hay arreglo con ancla, el «no» queda como límite
declarado y no se abre otra hija de atribución.

### Lo que ya se ha visto (declarado antes del prerregistro)

- La corrida de hoy del arnés en `main`
  (`node scripts/harness_fusion_blending.js --atribucion`), guardada en
  `simulador_ocular/docs/validacion/atribucion_615.txt`. Reproduce
  `fusion_blending_621.txt`: conservación 0,914 / 0,894 / total 0,944, R2v
  0,943 (≤2, NO PASA) y 0,973 (≤4, PASA). De ahí salen las cifras de esta lista.
- Por rango, cat/`num·c` ± 1σ **de cuentas** y ΔS1 (lo que aporta al residuo):

  | rango V | ≤2 cat/mod | ≤2 ΔS1 | ≤4 cat/mod | ≤4 ΔS1 |
  |---|---|---|---|---|
  | < 14,07 | 0,888 ± 0,125 | −0,0093 | 0,593 ± 0,172 | −0,1022 |
  | 14,07-16,07 | 0,843 ± 0,053 | −0,0683 | 1,117 ± 0,073 | −0,0066 |
  | 16,07-17,07 | 1,260 ± 0,061 | +0,0123 | 1,259 ± 0,084 | +0,0118 |
  | 17,07-18,07 | 0,819 ± 0,029 | −0,0120 | 0,934 ± 0,039 | −0,0037 |
  | 18,07-19,07 | 0,838 ± 0,026 | −0,0084 | 0,918 ± 0,029 | −0,0051 |
  | suma | | −0,0857 | | −0,1058 |

- El cociente (14,07-16,07)/(16,07-17,07) dentro de cada anillo, que deja
  libre la amplitud del anillo: 0,70 / 0,67 / 0,89 / 0,83 en ≤1 / ≤2 / ≤4 /
  ≤8. Los cuatro por debajo de 1. Con el σ de cuentas de arriba, el de ≤2
  está a −4,1σ de 1. Que 14-17 tiene un fallo de forma y no de muestreo
  **ya se sabe**: lo que sigue no lo prerregistra, lo reparte.
- Las gigantes (V < 14,07) en los seis anillos: 1,33 / 0,85 / 1,02 / 0,89 /
  0,59 / 1,01; suma 213 contra 232,2 (0,917, −1,3σ). En cuentas, ≤4 está
  a −2,4σ.
- «Filas sin BP−RP con G 16,5-18,5»: 0 en todos los anillos. Con el criterio
  de #621 ninguna fila sin color cuenta como catálogo, así que el término
  «G→V de las filas sin color» del ticket vale 0 por construcción.
- La LF (`resources/js/lf-globulares-datos.js`, PARSEC 12 Gyr): las tablas
  de [Fe/H] −2,0 y −1,5 tienen un pico aislado en M_V = +0,375 y +0,625 (la
  rama horizontal, HB). Con el módulo aparente de M13 (14,32) cae en V ≈ 14,7
  a 14,95, dentro de 14,07-16,07. `num` se normaliza al flujo total de Harris
  (`Ntot = Ftotal / Σφ·f`, `resources/js/bitacora-cumulos.js:276`).
- `atribucion_590.txt` (sin corte de la consulta): es el caso malo de abajo.

- Cuántas filas quita el criterio por rango, restando el `N cat` de
  `atribucion_590.txt` (sin criterio) y el de hoy, que comparten modelo
  hasta V = 17,07. En ≤2: 306 − 299 = 7, 367 − 343 = 24, 1184 − 959 = 225.
  En ≤4: 3, 3 y 24. En 14,07-16,07 de ≤2 son 7 filas de un déficit de 55,6
  (354,6 − 299): sin criterio queda 0,863 ± 0,053, −2,6σ. El criterio **no**
  explica 14-17. En 17,07-18,07 de ≤2 quita unas 225 donde el modelo espera
  perder 58,4.
- La LF del modelo interpolada a [Fe/H] = −1,53, sin catálogo: φ de los
  bins de V = 14,19 a 15,19 es 3,30e-5 / 7,57e-5 / 1,62e-4 / 3,75e-4 /
  6,73e-5. El pico ocupa dos bins (V = 14,69 y 14,94). Módulo aparente
  14,32 (`dm` de `resources/js/bitacora-cumulos.js:263`).

No se ha mirado: el flujo de ninguna realización de Poisson por rango, el
color de ninguna fila por rango, el flujo de las filas que quita el
criterio, ni la corrida con `--criterio 0` de hoy.

**Revisión del prerregistro.** Un revisor con contexto limpio leyó el
commit `09da38a` y marcó 14 huecos. Cerrados en esta versión: restas del
criterio declaradas como vistas y regla 2 pasada a reparto (1); caso malo
rehecho con el rango y su σ (2); límite de la regla para las gigantes
declarado, con celda conjunta (3, 4); forma juzgada con amplitud libre (5);
regla 1 por rango (6); mínimos con tolerancia en los signos (7); pico,
línea base y renormalización definidos (8); tabla de veredicto (9); caso
malo y potencia de la regla 3 (10); deriva 9,1 % de §0 ter (11); control
nulo medido y falsa alarma conjunta (12); origen de las cifras (13);
destino del arreglo (14).

Segunda revisión, sobre `24af23b`: cuatro huecos bloqueantes, cerrados en
esta versión. La regla 3 ya no exige en ≤4 lo que lo visto excluía (B1);
(b) y (c) van escaladas por la amplitud medida (B2); los casos malos están
escritos con la estadística de la regla y el sesgo del bulto declarado
(B3); la celda conjunta de gigantes es informativa, sin potencia y con
frases fijadas (B4). Menores cerrados: enteros, resultado esperado por
celda, semilla y generador, banda marginal, intervalo asimétrico, flujo
frente a cuentas, σ del caso malo.

Tercera revisión, sobre `d3350d0`: un hueco bloqueante (N1). La (a) de ≤4,
con la estadística de la regla y lo ya visto, daba ρ = 1,452 sin azules y
casi excluía el veredicto «HB»; se cierra dejando ≤4 fuera del veredicto
de la regla 3, con el cierre que dio el revisor. Reprodujo el resto de las
cifras. Menores anotados: (c) es un 33 fijo y el 2√HB_mod de (b) no lleva
el error de A (con A = 1,26 el margen real del caso «HB azul en su sitio»
es ≈ 1,5σ); la falsa alarma conjunta con el umbral 0,04 es 33,5 %, no
40 %; la celda conjunta de gigantes saldrá previsiblemente «compatible»
(F o/m ≈ 0,924, −0,9σ) y su frase de «no es muestreo» supone déficit; el
17,07-18,07 de ≤4 saldrá previsiblemente «muestreo, con potencia» (2/√N =
7,9 %, −1,3σ); los semianchos se miden desde el flujo del modelo.

### Prerregistro (AC1, escrito ANTES de medir)

Todo se mide con `node scripts/harness_fusion_blending.js --atribucion`
(bloque nuevo «#615»); la salida se guardará en `docs/validacion/` como la
corrida de fusión de #615 (aún no existe). Alcance: anillos ≤2 y ≤4, rangos
V ≤ 19,07, catálogo con el criterio de #621 (el del arnés por defecto). Los
demás anillos se imprimen pero no se juzgan (núcleo: #657; ≤8: #596). No se
mueve ningún listón de §0 bis, §0 ter ni §0 quater, y no se toca el campo
(ADR 0003).

**Qué queda por decidir y qué no.** Lo ya visto decide dos cosas, que este
prerregistro no vuelve a «predecir»: el criterio no explica 14-17 y `c` no
está anclada al criterio en las débiles de ≤2 (regla 2, reparto). Quedan
abiertas dos preguntas: si el flujo de cada rango es compatible con muestreo
(regla 1) y si el fallo de forma de 14-17 es la rama horizontal (regla 3).

**Regla 1: muestreo, por rango de V (control nulo medido).** Se juzga por
rango, no por grupo: un grupo «14-17» sumaría signos opuestos. Para cada
anillo juzgado y cada uno de los cinco rangos, 4000 realizaciones del
modelo con semilla fija: en cada bin del rango, `n ~ Poisson(∫Σ·num·e)` y
flujo `n·f`, con `e` el factor que el arnés ya pone al flujo del modelo (1
hasta el borde, `c` por encima). `p` = fracción de realizaciones con flujo
≤ el observado; `p2 = 2·min(p, 1 − p)`. Se usa la distribución medida y no
un 2σ gaussiano porque el flujo de las gigantes lo dominan pocas estrellas.

- `p2 < 0,04`: **no es muestreo**.
- `0,04 ≤ p2 ≤ 0,06`: **marginal**. Con 4000 tiradas `p2` baila ± 0,005
  cerca de 0,05; se escribe «marginal» y no cuenta ni como muestreo ni como
  causa.
- `p2 > 0,06` y el intervalo central del 95 % de las realizaciones mide
  menos de ± 9,1 % del flujo del modelo en el rango (el mayor de sus dos
  semianchos; 9,1 % es la deriva de potencia de §0 ter): **muestreo, con
  potencia**.
- `p2 > 0,06` sin esa potencia: **compatible con muestreo, sin potencia**.
  No cuenta como causa descartada.

Generador, fijado aquí: mulberry32 con semilla 615, reiniciado en cada
celda. Poisson por multiplicación de uniformes (Knuth) si la media es
< 30; si no, normal de Box-Muller redondeada y recortada en 0.

Se imprime también, solo como dato, el `p2` de las **cuentas** del rango.
La regla juzga el flujo porque el AC1 pregunta por el flujo, pero esa
elección se hace después de ver que en cuentas las gigantes de ≤4 están a
−2,4σ: en flujo la regla es menos sensible, y se declara.

Una celda aparte, informativa y fuera del veredicto (usa anillos fuera del
alcance): las gigantes (V < 14,07) de los seis anillos juntas. Tampoco
alcanza potencia: su intervalo es de unos ± 15 %. Frases fijadas: con «no
es muestreo», «al cúmulo entero le faltan gigantes frente al modelo»; con
cualquier otra, «el déficit de gigantes de ≤4 es compatible con reparto
entre anillos, sin potencia para afirmarlo».

*Resultado esperado por celda, declarado.* `atribucion_615.txt` ya trae el
F o/m de las diez celdas, así que casi todas son previsibles:

| rango V | ≤2 F o/m | esperado | ≤4 F o/m | esperado |
|---|---|---|---|---|
| < 14,07 | 0,965 | compatible, sin potencia | 0,614 | **abierta** |
| 14,07-16,07 | 0,743 | no es muestreo | 0,975 | compatible, sin potencia |
| 16,07-17,07 | 1,261 | no es muestreo | 1,252 | no es muestreo |
| 17,07-18,07 | 0,840 | no es muestreo | 0,950 | muestreo, con potencia |
| 18,07-19,07 | 0,835 | no es muestreo | 0,933 | marginal o no es muestreo |

Lo único de verdad abierto es la celda de gigantes de ≤4, que domina su
residuo (−0,1022 de −0,1058). «Con potencia» es inalcanzable en seis de las
diez celdas: gigantes (intervalo del orden de ± 40 % en ≤4: el flujo del
modelo en el rango es ≈ 0,265 de ∫Σ·S1 y el σ del anillo entero 0,058) y
14,07-17,07 (2/√N entre 10,6 % y 16,7 %). La regla **no rechaza** una
pérdida real de gigantes menor que ~40 % en un anillo: es su límite y se
declara en el resultado, salga lo que salga. Para el AC1: «es muestreo de
gigantes» solo se podrá escribir como «compatible, sin potencia».

*Falsa alarma conjunta.* Diez celdas juzgadas al 5 % (once con la
informativa; no son independientes): con todo en muestreo, alguna saldría
«no es muestreo» el ≈ 40 % de las veces. Por eso las celdas se leen una a
una y ninguna abre un arreglo por sí sola.

*Caso malo (mismo régimen que las débiles).* El truncado de la consulta
(#590, punto 1) es un déficit real. Con `--corte-g 99`, el rango
18,07-19,07 de ≤4 aporta ΔS1 = −0,0563 (`atribucion_590.txt`; el arnés de
hoy lleva además el criterio, que lo hace más negativo) contra un σ del
rango de unos 0,003 (0,13 del flujo del anillo entre √2493 estrellas): la
regla tiene que decir «no es muestreo». Lo fijará
`scripts/test_atribucion_615.js`, que se escribe con el bloque. *Caso malo
de las gigantes:* no hay ninguno que la regla rechace por debajo del
~40 %; es el límite declarado arriba. *14,07-17,07:* su caso malo es lo ya
visto (0,743 y 1,261 en ≤2), que la regla debe dar «no es muestreo».

**Regla 2: criterio de recuento frente a LF (reparto, ya visto).** Por
anillo y rango se imprime N y flujo de las filas de miembros que el
criterio de #621 quita (V de `magVGaia`; G si no hay color; se supone el
mismo fixture y la misma G→V que en #590, como en la resta de arriba), y
`ΔS1_crit = −F_quitadas / ∫Σ·S1`. No hay veredicto nuevo: lo visto ya dice
que en 14,07-16,07 de ≤2 el criterio quita 7 filas de un déficit de 55,6, y
en 17,07-18,07 de ≤2 unas 225 contra 58,4 que el modelo espera perder
(`∫Σ·num·(1 − c)`). El bloque deja el reparto en flujo, que no se ha visto,
y la frase «`c` no anclada al criterio fuera de la Tabla A.1» se escribe en
el resultado como hecho ya conocido, no como predicción acertada.

**Regla 3: la rama horizontal (forma con amplitud libre, signo predicho).**
Hipótesis: la LF de PARSEC pone la HB de M13 en un pico en V ≈ 14,7-14,9
(Harris 2010 da V_HB = 14,90; leído hoy de
`physics.mcmaster.ca/~harris/mwgc.dat`, no versionado en el repo), y la HB
real de M13 es azul y baja en V hasta más allá de 16. Esto último es la
hipótesis, sin cita comprobada: la contrasta el fixture.

Definiciones, fijadas con el modelo y sin mirar colores:

- **Pico:** bins 12 y 13 de la LF interpolada (V = 14,69 y 14,94).
  **Línea base:** recta en log φ entre los bins 11 y 14. El exceso del pico
  es 0,389 del modelo de 14,07-16,07. shortcut: lleva también el bulto de
  la RGB, que PARSEC pone cerca; no se separa.
- **HB_mod** = 0,389 · `∫Σ·num` de 14,07-16,07: 137,9 en ≤2 y 72,4 en ≤4.
  **Modelo sin pico** = 0,611 · el de 14,07-16,07: 216,7 y 113,8. Sin
  renormalizar a Harris: la regla usa un cociente y el factor se cancela.
- **Azul:** BP−RP < 0,5; **roja:** BP−RP ≥ 0,5 (con el criterio de #621
  toda fila contada trae color). Corte fijado antes de mirar colores, como
  hipótesis: la RGB de 14-17 es más roja y a V < 17,07 no hay secuencia
  principal. Puede colar rezagadas azules; por eso (c) lleva un mínimo.
- **A** = rojas de 16,07-17,07 / modelo de 16,07-17,07: la amplitud del
  anillo, medida donde el modelo no tiene pico.
- **ρ** = (rojas de 14,07-16,07 / modelo sin pico) / A.
  σ_ρ = √(1/mod₁ + 1/mod₂): 0,091 en ≤2 y 0,126 en ≤4.

Las tres condiciones dejan libre la amplitud del anillo. La hipótesis
predice, en **≤2**:

- (a) `|ρ − 1| ≤ 2σ_ρ` (0,182);
- (b) azules de 14,07-16,07 ≤ A·HB_mod − 2√HB_mod = 137,9·A − 23,5 (la HB
  no está donde el modelo la pone);
- (c) azules de 16,07-17,07 ≥ 2√mod = 33 (hay una población azul donde el
  modelo no pone ninguna, mayor que una fluctuación de 2σ del rango).

**≤4 queda fuera del veredicto**: se imprimen sus A, ρ y condiciones solo
como dato, igual que la celda conjunta de gigantes. Declarado: con los
`N cat` vistos (208 y 180) y sin azules, el ρ de la regla en ≤4 es
(208/113,8)/(180/143) = 1,452, a +3,6σ (2σ = 0,252) y 0,20 por encima del
límite, más que el sesgo del bulto. Para pasar (a) haría falta azules de
14,07-16,07 ≥ 29 + azules de 16,07-17,07, lo contrario de lo que (b) y (c)
piden en ≤2. Una regla que cruzara los dos anillos dejaría el veredicto
casi fijado en «sin atribuir» antes de mirar colores; por eso ≤4 no juzga.
Lo previsible es que ≤4 falle (a) por arriba, y se escribirá como límite:
la hipótesis se contrasta solo en ≤2.

| resultado en ≤2 | veredicto |
|---|---|
| (a), (b) y (c) | la HB explica la forma de 14-17 en ≤2 |
| cualquier otro | forma de la LF sin atribuir |

Con lo visto, la región de paso en ≤2 no es un filo: azules de 16,07-17,07
entre 33 y 120 y, para cada valor, decenas de azules de 14,07-16,07
admitidas (8-97 con 33; 43-114 con 71). Sin azules, (c) la rechaza.

*Signo por rango.* La hipótesis no toca gigantes ni débiles: no predice
nada de V < 14,07 ni de V > 17,07. En 14,07-16,07 predice déficit frente a
16,07-17,07, que es lo que mide ρ; el cat/mod crudo de ≤4 (1,117) va por
exceso y solo el cociente (0,887) la sostiene.

*Sesgo declarado.* El pico lleva el bulto de la RGB. Si todo el exceso del
bin 12 (0,088 del rango, unas 31 estrellas en ≤2) fuera bulto rojo, ρ
subiría hasta +0,14 contra un 2σ de 0,18. El sesgo va siempre hacia
arriba. Si ρ falla (a) por arriba por menos de 0,14, el veredicto sigue
siendo «sin atribuir», pero se escribe «dentro del sesgo del bulto» y el
límite declarado lo dice.

*Casos malos, con la estadística de la regla.*

- «El fallo es de la RGB y no hay azules»: ρ = (299/216,7)/(343/272,2) =
  1,095, que pasa (a); A = 1,26, (b) pasa. Lo rechaza **(c)**: 0 < 33.
- «La HB está donde el modelo la pone, y es azul»: azules de 14,07-16,07
  ≈ 137,9·A, por encima de 137,9·A − 23,5. Lo rechaza **(b)**.
- «No hay HB que quitar» (modelo con pico, todas las filas): ρ = 0,669 con
  σ = 0,081, −4,1σ en ≤2. Es otra estadística (con pico), no el ρ de la
  regla; en ≤4 da 0,887 con σ = 0,111, −1,0σ, **no** rechazado: otra razón
  para que ≤4 no juzgue.

`scripts/test_atribucion_615.js` fija el primero y el tercero. Falsa
alarma: con la hipótesis cierta, la (a) de ≤2 cae fuera el ≈ 5 % de las
veces. Cuentas de cientos: aquí el 2σ es gaussiano y no lleva
control medido.

**Regla 4: el arreglo (AC2).** En este intento **no se implementa ningún
arreglo**, salga lo que salga: la LF es un fichero generado que sirve a
todos los globulares y corregir solo M13 dejaría dos leyes.

- Si la regla 3 da «HB»: se anota `ΔS1_HB` por anillo y el signo que deja
  renormalizar (`num` se normaliza al flujo total: quitar flujo del pico
  sube el resto en todos los anillos, lo que empeora ≤0,25 y ≤8, que ya
  van por exceso, y las débiles de ≤2). El arreglo, con ancla publicada de
  la morfología de la HB, va a un ticket del generador de la LF
  (`scripts/gen_lf_globulares.py`), que no es una hija de atribución.
- Si da «sin atribuir»: el «no» va a «Límites declarados» y no se abre
  nada (regla de parada, punto 3).
- En los dos casos la conservación de ≤2 sigue sin pasar y así se anota.

**Lo que no se hará después de medir:** cambiar el corte de color, los
bins del pico, los rangos, la semilla, la banda 0,04-0,06 ni el 2σ, ni añadir una segunda hipótesis
de forma. Ninguna cifra de estrellas dibujadas entra como argumento
(ADR 0004).

### Resultado (#615)

Corrida única tras cerrar el prerregistro (`ac4510c`):
`node scripts/harness_fusion_blending.js --atribucion`, salida en
`simulador_ocular/docs/validacion/fusion_blending_615.txt`. Repetida, da la
misma salida (semilla fija). Guardián: `scripts/test_atribucion_615.js`.

**Regla 1 (muestreo).** `±95 %` es el mayor semiancho del intervalo, en %
del flujo del modelo del rango.

| anillo | rango V | F o/m | p2 flujo | ±95 % | p2 cuentas | veredicto | ΔS1 |
|---|---|---|---|---|---|---|---|
| ≤2 | < 14,07 | 0,965 | 0,866 | 30,3 | 0,419 | compatible con muestreo, sin potencia | −0,0093 |
| ≤2 | 14,07-16,07 | 0,743 | 0,000 | 11,4 | 0,0035 | no es muestreo | −0,0683 |
| ≤2 | 16,07-17,07 | 1,261 | 0,000 | 12,4 | 0,000 | no es muestreo | +0,0123 |
| ≤2 | 17,07-18,07 | 0,840 | 0,000 | 5,8 | 0,000 | no es muestreo | −0,0120 |
| ≤2 | 18,07-19,07 | 0,835 | 0,000 | 5,2 | 0,000 | no es muestreo | −0,0084 |
| ≤4 | < 14,07 | 0,614 | 0,045 | 41,3 | 0,018 | **marginal** | −0,1022 |
| ≤4 | 14,07-16,07 | 0,975 | 0,775 | 15,4 | 0,100 | compatible con muestreo, sin potencia | −0,0066 |
| ≤4 | 16,07-17,07 | 1,252 | 0,0035 | 17,2 | 0,002 | no es muestreo | +0,0118 |
| ≤4 | 17,07-18,07 | 0,950 | 0,2125 | 8,0 | 0,096 | muestreo, con potencia | −0,0037 |
| ≤4 | 18,07-19,07 | 0,933 | 0,024 | 5,8 | 0,004 | no es muestreo | −0,0051 |

Las diez celdas salen como se declaró; la abierta, gigantes de ≤4, cae en
la banda marginal (p2 = 0,045): no cuenta ni como muestreo ni como causa.
Celda conjunta de gigantes (informativa): F o/m 0,924, p2 0,309, ± 14,8 %:
«el déficit de gigantes de ≤4 es compatible con reparto entre anillos, sin
potencia para afirmarlo». Caso malo (`--corte-g 99`, ≤4, 18,07-19,07): «no
es muestreo», lo fija el test.

**Regla 2 (criterio).** Filas de miembros que el criterio de #621 quita y
su flujo sobre `∫Σ·S1`:

| rango V | ≤2 N | ≤2 ΔS1_crit | ≤4 N | ≤4 ΔS1_crit |
|---|---|---|---|---|
| < 14,07 | 0 | 0,0000 | 0 | 0,0000 |
| 14,07-16,07 | 7 | −0,0032 | 3 | −0,0024 |
| 16,07-17,07 | 24 | −0,0035 | 3 | −0,0009 |
| 17,07-18,07 | 225 | −0,0131 | 24 | −0,0025 |
| 18,07-19,07 | 620 | −0,0213 | 44 | −0,0030 |

En 14,07-16,07 de ≤2 el criterio explica −0,0032 de −0,0683: no es la
causa. En 17,07-19,07 de ≤2 quita −0,0344, más que el residuo de esos dos
rangos (−0,0204). Es un reparto, sin veredicto: no resta lo que `c` ya
espera perder, así que solo dice que el criterio basta para explicar ese
déficit, con `c` no anclada al criterio fuera de la Tabla A.1 (hecho ya
conocido, no predicción). «G→V de
las filas sin color» no aplica: el criterio no cuenta esas filas.

**Regla 3 (rama horizontal).** Pico = 0,3888 del modelo de 14,07-16,07.

| anillo | rojas / azules 14-16 | rojas / azules 16-17 | A | ρ | (a) | (b) | (c) |
|---|---|---|---|---|---|---|---|
| ≤2 (juzga) | 214 / 85 (máx. 132,0) | 307 / 36 (mín. 33,0) | 1,128 | 0,875 ± 0,091 | sí | sí | sí |
| ≤4 (informativa) | 146 / 62 (máx. 61,0) | 154 / 26 (mín. 23,9) | 1,077 | 1,191 ± 0,126 | sí | no | sí |

Veredicto: **la HB explica la forma de 14-17 en ≤2**. Casos malos en la
misma corrida: «RGB sin azules» ρ 1,095, lo rechaza (c); «no hay HB que
quitar» ρ 0,669 ± 0,081, lo rechaza (a).

Lo que el veredicto no dice, y se declara:

- Pasa justo: (c) con 36 azules contra un mínimo de 33, y ρ a −1,4σ.
- En ≤4 se declaró previsible que (a) fallara por arriba y no falla (ρ
  1,191, +1,5σ); (b) falla por una estrella (62 contra 61,0). ≤4 ni
  confirma ni contradice.
- Quitadas las azules, las rojas de 16,07-17,07 siguen un 12,8 % (≤2) y un
  7,7 % (≤4) por encima del modelo. La HB no explica ese exceso.

**Regla 4 (arreglo, AC2): ninguno en este intento.** El pico lleva 0,1148
del flujo del modelo (`∫Σ·S1`), igual en todos los anillos porque es de la
LF. Quitarlo y renormalizar sube el resto un 13 % en todos los anillos:
acerca ≤2 y ≤4, y empeora ≤0,25 y ≤8, que ya van por exceso (1,092 y
1,112). El arreglo, con ancla publicada de la morfología de la HB de M13,
va a un ticket del generador de la LF (`scripts/gen_lf_globulares.py`); no
es una hija de atribución. Ese ticket no está abierto: abrirlo o no es
decisión del dueño de #615, y hasta entonces el rojo de ≤2 no tiene otro
dueño que el límite declarado.

**Origen de las cifras del prerregistro (revisión de código).** Las φ de
los bins de V = 14,19 a 15,19 (3,30e-5 … 6,73e-5), el 0,088 del bin 12 y
el 0,3888 del pico salen de la LF versionada, desde la raíz del repo:

```
node -e "global.window={};require('./resources/js/lf-globulares-datos.js');require('./simulador_ocular/resources/js/globulares-datos.js');require('./resources/js/bitacora-cumulos.js');var p=window.BitacoraCumulos.lfInterpolada(-1.53).phi,s=0,i;for(i=10;i<=17;i++)s+=p[i];var b=j=>Math.exp(Math.log(p[11])+(j-11)/3*Math.log(p[14]/p[11]));console.log(p.slice(10,15).map(x=>x.toExponential(2)).join(' '),((p[12]-b(12))/s).toFixed(3),((p[12]-b(12)+p[13]-b(13))/s).toFixed(4))"
```

El 0,14 del sesgo del bulto es 0,088 / 0,611 (el bin 12 sobre el modelo
sin pico). V_HB = 14,90 de Harris 2010 no está versionado: es contexto y
ninguna regla lo usa.

**Atribución del residuo (AC1).**

- ≤2 (−0,0857): −0,0683 en 14,07-16,07 no es muestreo ni criterio; la
  regla 3 lo da por forma de la LF (rama horizontal mal puesta), pasando
  justo. −0,0204 en 17,07-19,07 no es muestreo; el criterio de recuento
  basta para explicarlo (reparto, sin veredicto). +0,0123 en 16,07-17,07
  es exceso, parte HB azul. −0,0093 de gigantes es compatible con
  muestreo, sin potencia.
- ≤4 (−0,1058): −0,1022 son gigantes, **marginal**: sin atribuir. La regla
  no rechaza una pérdida real menor que ~40 % en un anillo.

**Conservación y R2v tras el intento (AC3), sin arreglo y sin cambio.**

| | ≤0,25 | ≤0,5 | ≤1 | ≤2 | ≤4 | ≤8 | total |
|---|---|---|---|---|---|---|---|
| conservación | 1,092 | 0,951 | 0,926 | 0,914 | 0,894 | 1,112 | 0,944 |
| 2σ | 0,155 | 0,108 | 0,082 | 0,084 | 0,115 | 0,213 | 0,044 |
| | sin pot. | sin pot. | pasa | **no pasa** | sin pot. | sin pot. | **no pasa** |

R2v: ≤2 0,943 ± 0,009 (no pasa), ≤4 0,973 ± 0,015 (pasa). Listones de §0
bis, ter y quater sin mover. El veredicto del ADR sigue en «no se puede
todavía».

## 0 ter. Tercer prerregistro: listón de conservación (#597, 2026-11-20, escrito ANTES de medir con las correcciones)

Sustituye **solo** el listón de la conservación contra el modelo de §0 bis.
El resto de §0 bis (criterio 2, criterio 3, fondo local, regla del veredicto)
no cambia. Se fija antes de correr el arnés con #594, #595, #596 y #591.

**Lo que ya se había visto al escribir esto** (ADR 0005, se declara):

- Toda la salida de §0 bis y de la atribución de #590 (arriba), sin
  correcciones: conservación 1,110 / 0,986 / 0,953 / 0,836 / 0,758 / 0,985.
- El σ de Poisson del flujo por anillo, 0,077 / 0,054 / 0,041 / 0,042 /
  0,058 / 0,107 (punto 4 de la atribución), y la tabla de potencia de abajo.
- Con el arnés sin correcciones, la regla nueva da: ≤1 pasa, ≤2 no pasa,
  total 0,912 no pasa, el resto sin potencia. No cambia el veredicto.

**Por qué cambia.** El ±10 % de §0 bis no tiene término de muestreo. En ≤8 es
más estrecho que 1σ: con un modelo perfecto ese anillo falla en torno a un
tercio de las realizaciones. En ≤0,25 la conservación de 1,110 está a 1,4σ, y
+0,076 lo traen 26 gigantes contra 18,8 esperadas.

**Listón.** Por anillo, y para la suma de los seis anillos (columna «total»):

```
q = (ΣF_cat+sint + ∫V1) / ∫Σ·S1_total        (igual que §0 bis)
σ = sqrt( ∫Σ·S2_total dΩ ) / ∫Σ·S1_total dΩ    (Poisson del flujo, del modelo)
pasa si |q − 1| ≤ 2σ
```

`σ` sale del modelo (perfil y LF de producción, Capa 1), no del catálogo: no
se ajusta a la realización que se mide. Si #596 cambia el perfil, `σ` y la
potencia se recalculan solos con el modelo nuevo; el listón no se toca a mano.

**Caso malo: deriva del modelo del 10 %** (lo que busca la fase 1 del ADR
0003). Si el modelo sobra un 10 %, `q` esperado es 1/1,1 = 0,909; si falta,
1/0,9 = 1,111. La distancia menor a 1 es **0,091**. Un anillo tiene
**potencia** si `2σ < 0,091`; sin potencia no cuenta ni a favor ni en contra
(como en el criterio 3).

**El ±10 % cambia de papel, y es una decisión consciente.** En la fase 1 del
ADR 0003 (y en §0 bis) el ±10 % era la tolerancia: lo que se dejaba pasar.
Aquí es la deriva que hay que detectar. Por eso el listón es más estricto que
la fase 1: el total exige que el modelo cuadre al ~4,4 % (`2σ = 0,044`), y
los anillos con potencia al ~8 %. Una deriva del 10 % que antes pasaba por
definición ahora tiene que rechazarse.

Tabla de potencia (corrida antes de medir con las correcciones):

```
anillo     2σ     deriva 10 %   con potencia   P(rechaza | q = 0,909)
≤0,25    0,155      0,091        NO             —
≤0,5     0,108      0,091        NO             —
≤1       0,082      0,091        sí             ≈ 0,59
≤2       0,084      0,091        sí             ≈ 0,57
≤4       0,115      0,091        NO             —
≤8       0,213      0,091        NO             —
total    0,044      0,091        sí             ≈ 0,98
```

`P(rechaza | q = 0,909)` es la probabilidad de que una deriva del 10 % caiga
fuera de `±2σ` con ruido gaussiano de anchura σ. «Con potencia» significa
que el listón rechaza la deriva **media** (`0,091 > 2σ`), no que la rechace
siempre: ≤1 y ≤2 la cazan algo más de la mitad de las veces. **El que
sostiene el criterio es el total**, que la rechaza 98 de cada 100.

**Regla.** La conservación pasa si pasan todos los anillos con potencia y el
total. Si nada tuviera potencia, cuenta como no pasada. Con un modelo
perfecto, cada fila juzgada falla un 5 % de las veces; con tres juzgadas,
una falsa alarma en torno al 13 %. Va en la dirección conservadora: un falso
«no pasa» no aprueba nada, solo retrasa el «sí»; un «sí» de más no se
detectaría.

**Límites declarados.** Una deriva del 10 % confinada en ≤0,25, ≤0,5, ≤4 o
≤8 no la ve ningún anillo: solo entra en el total, diluida. El ruido de las
gigantes no deja hacerlo mejor con un solo cúmulo. `σ` trata todo el flujo
como sorteo de Poisson, aunque `∫V1` es una esperanza: queda algo ancho (el
listón, algo blando), poco, porque las débiles del velo apenas pesan en S2.
El contrafactual `V1` sin
`(1 − c)` sigue siendo informativo.

**Arnés.** `node scripts/harness_fusion_blending.js` imprime `q`, `2σ` y
PASA / NO PASA / «sin pot.» por anillo y para el total, y aplica la regla en
el veredicto. Nadie lo decide a mano. Ningún listón se mueve después de medir.
Desde aquí, la salida sin flags difiere de `fusion_blending_577.txt` solo en
el bloque de conservación y en la etiqueta del veredicto (ampliado por §0
quater, #599).

## 0 quater. Cuarto prerregistro: criterio 3 de dos colas (#599, 2026-11-22, escrito ANTES de medir con las correcciones)

Sustituye **solo** el listón y la potencia del criterio 3 de §0 bis. La
definición de `R2v`, el dominio `m > borde`, el criterio 2, la conservación
de §0 ter, el fondo local y la regla del veredicto no cambian. Se fija antes
de correr el arnés con #594, #595, #596 y #591 (ninguna está en el código
al escribir esto). Commit: el que introduce esta sección en la rama de #599,
sobre `main` en `2bedfc4` o posterior y anterior a cualquier merge de #594.

**Lo que ya se había visto al escribir esto** (ADR 0005, se declara):

- Toda la salida de §0 bis, §0 ter y la atribución de #590. En concreto,
  con el arnés de #577 (una cola, σ de la realización):

  ```
                ≤0,25   ≤0,5    ≤1     ≤2     ≤4     ≤8
  R2v           1,010  1,028  1,048  0,634  0,564  0,684
  σ realización 0,004  0,005  0,009  0,010  0,015  0,031
  R2cf          1,013  1,051  1,289  1,421  1,483  1,603
  ```

- Las dos tablas de potencia de abajo y, con ellas, la medida del arnés sin
  correcciones con la regla nueva: ≤0,5, ≤1, ≤2, ≤4 y ≤8 NO PASA; ≤0,25 sin
  potencia. No cambia el veredicto (ya era «no se puede todavía»).
- La variante de σ con `S4` sin `c` (la que pedía #599 al abrirse; límites,
  abajo), corrida con el mismo arnés: juzgaba solo ≤1 a ≤8, con el mismo
  veredicto. El dueño del spike eligió `S4·c` viendo las dos tablas, para
  ganar potencia en ≤0,5 y ≤1.

**Por qué cambia.** Con una cola, ≤2, ≤4 y ≤8 «pasan» con déficits del
32-44 %: es el truncado de la consulta a Gaia (#594, atribución de #590,
punto 1). Un déficit tan grande es un fallo del modelo de la partición y el
criterio tiene que verlo. Y el doble conteo en sí es álgebra (`c + (1 − c) =
1`): con los datos no se distingue de un desajuste del modelo de unos pocos
por ciento, así que se fija con un test (abajo) y el criterio 3 pasa a medir
lo que de verdad puede medir: que el segundo momento cuadra con el modelo.

**Listón.** Por anillo:

```
R2v = ( ∫V2 dΩ + Σ_{j∈anillo, m_j>borde} F_j² ) / D,   D = ∫ Σ·S2(m>borde) dΩ   (igual que §0 bis)
σ   = sqrt( ∫ Σ·S4·c(m>borde) dΩ ) / D                                     (del modelo, Capa 1: pob.S4 − pob.velo)
pasa si |R2v − 1| ≤ 2σ
```

`σ` es el ruido de Poisson del único término sorteado, la suma del catálogo
(`∫V2` es una esperanza): `Var(Σ F_j²) = ∫Σ·S4·c`, con `S4·c = S4 − velo₄`.
Sale del modelo (perfil, LF y completitud de producción), no de la realización del
catálogo: no se ajusta a lo que se mide, y si #596 cambia el perfil se
recalcula solo. **No** se usa `sqrt(δ² + (kσ)²)`: con `δ` igual a la deriva
buscada, no puede rechazarla (§0 ter).

**Potencia: contrafactuales corridos.** Cada contrafactual pasa por la misma
partición (`pob.velo`, la ley de la Capa 1) con el catálogo en su media del
modelo, `∫Σ·S2·c = D − ∫V2`. Su valor esperado:

- **doble conteo completo**, `V2` sin `(1 − c)`: `(D + Cat) / D`;
- **deriva del modelo del 10 %**, `num × x` en `m > borde` (entra en `V2` y
  en `D`), con `c` y el perfil sin tocar: `(x·V2 + Cat) / (x·D)`, con
  `x = 1,1` y `x = 0,9`. Cuenta la dirección más débil (la de menor
  `P(rechaza)`; con el mismo σ en las dos, la de menor `|E − 1|`). Lectura:
  deriva el **modelo** y el cielo no (el catálogo sigue en `Cat`), que es lo
  que la fase 1 del ADR 0003 busca. La otra lectura (deriva el cielo, modelo
  fijo) da `1 ± 0,1·Cat/D`, casi igual. σ no se reescala con `x` (sería
  `σ/√x`, efecto de ~5 %).

Un anillo tiene potencia contra un contrafactual si su valor esperado cae
fuera de `±2σ`. `P(rechaza)` es la probabilidad gaussiana (anchura σ) de caer
fuera de `±2σ`, como en §0 ter. **Se juzga un anillo si tiene potencia contra
al menos uno de los dos**; sin potencia contra ninguno, no cuenta ni a favor
ni en contra. **Si ningún anillo tiene potencia contra la deriva, el criterio
3 cuenta como no pasado.**

Tabla de potencia (corrida antes de medir con las correcciones; arnés sin
flags):

```
anillo     2σ   doble conteo  pot.  P(rech.)   deriva ×1,1  ×0,9  pot.  P(rech.)   juzgado
≤0,25    0,003      1,003      NO     0,38        1,000    1,000   NO     0,05       NO
≤0,5     0,006      1,024      sí     1,00        0,998    1,003   NO     0,09       sí
≤1       0,015      1,240      sí     1,00        0,978    1,027   sí     0,82       sí
≤2       0,023      1,787      sí     1,00        0,928    1,087   sí     1,00       sí
≤4       0,033      1,919      sí     1,00        0,916    1,102   sí     1,00       sí
≤8       0,061      1,919      sí     1,00        0,916    1,102   sí     0,77       sí
```

La deriva del 10 % mueve `R2v` en `0,1 × Cat/D` (≈ 0,091 o 0,111 veces la
fracción catalogada del segundo momento): en el núcleo Gaia es incompleta,
`Cat/D` es pequeña y la deriva no se ve. Los que sostienen el criterio contra
la deriva son ≤1, ≤2, ≤4 y ≤8. ≤0,5 entra por el doble conteo.

**Falsa alarma.** Con un modelo perfecto, cada anillo juzgado falla un 4,6 %
de las veces (dos colas a 2σ). Con `n` juzgados, `1 − 0,954^n`: 21 % con los
cinco de la tabla, ~24 % si fueran seis. Va en la dirección conservadora: un
falso «no pasa» no aprueba nada, solo retrasa el «sí».

**El doble conteo, en el código.** `scripts/test_velo_uno_menos_c.js` (batería
rápida) comprueba que el velo de producción aplica `(1 − c)`: para una LF y
una `c(m, r)` de juguete, `V1 + Σ·S1·c = Σ·S1` y `V2 + Σ·S2·c = Σ·S2` en
`m > mCutGeneracion`, a `< 1e-6`. Lee la ley de la Capa 1 (`pob.velo`, ADR
0008), que es la que usa el arnés. Control positivo: con `c ≡ 0` (velo sin
`(1 − c)`) el test falla. `pob.velo` es nuevo (#599): antes la ley solo vivía
en el arnés. El render todavía no la usa (su `S1campo` no lleva `c`); el test
guarda la ley que la implementación del ADR tendrá que llamar.

**Límites declarados.** `σ` usa la completitud del modelo: si `c` está mal
(lo que corrige #594), σ y la fracción catalogada `Cat` también, y con ellas
la potencia contra la deriva. La variante `sqrt(∫Σ·S4)/D` (sin `c`, la que
pedía #599 al abrirse) trata el velo como sorteo y deja el listón mucho más
ancho en el núcleo: 2σ = 0,044 / 0,031 / 0,024 en ≤0,25 / ≤0,5 / ≤1, contra
0,003 / 0,006 / 0,015 con `S4·c`. Con ella ≤0,5 perdía la potencia contra el
doble conteo y ≤1 contra la deriva. El listón estrecho tiene un coste: en el
núcleo, un desajuste de `c` de unos pocos por ciento ya basta para el «no
pasa». Va en la dirección conservadora.

**Arnés.** `node scripts/harness_fusion_blending.js` imprime las dos tablas
(potencia y medida), aplica la regla y la etiqueta del veredicto nombra
«criterio 3 de §0 quater». Nadie lo decide a mano. Ningún listón se mueve
después de medir. Desde aquí, la salida sin flags difiere de
`fusion_blending_577.txt` en el bloque de conservación (§0 ter), en los dos
bloques del criterio 3 y en la etiqueta del veredicto.

## 0 quinquies. Quinto prerregistro: el fondo local queda bien definido (#591, 2026-12-31, escrito ANTES de medir sobre M13)

Sustituye **solo** la condición del fondo local de §0 bis (p95 |Δm_res| ≤ 0,1).
El criterio 2, el criterio 3 (§0 quater), la conservación (§0 ter), el dominio
r ≥ 0,5 r_h y la regla «cualquier fallo da "no se puede todavía"» no cambian.

**Lo que ya se había visto al escribir esto** (ADR 0005, se declara):

- Los p95 de las 14 salidas guardadas: de 0,094 a 0,121 en 0,5-1 r_h. Con
  `main` la condición vieja **pasa** (0,094). Se retira una condición que hoy
  no estorba al «sí».
- Las dos corridas del campo de juguete, `juguete_591.txt` y
  `juguete_591_dr4.txt`: 200 campos sorteados del modelo de M13, sin filas de
  Gaia. Las parejas que se tapan medidas con T y el campo con huecos se añadieron
  tras la revisión; el listón no se movió al verlas.
- La primera condición que aceptó el dueño, «los arranques +∞ y −∞ dan el mismo
  reparto», suspendía el 54 % de los campos sanos. Se cambió por la de abajo
  **después** de verlo: el listón es post-hoc respecto al juguete, no respecto
  a M13. Lo aceptó el dueño.
- Con filas de M13 no se ha corrido la ley de abajo. El guion se probó con un
  banco inventado.

**Por qué cambia.** El 0,1 mag no tiene ancla, ni caso malo, ni potencia, y el
veredicto dependía de qué modelo de completitud se midiera. La condición
preguntaba si basta el radial. La literatura contesta que para juzgar una
estrella el fondo es local, centrado en ella y sin su propia luz (Anderson et
al. 2008, §5.5; Stetson 1987, §III.B; citas en
`simulador_ocular/docs/referencias/fondo-local-en-campos-densos.md`). Queda por
saber si ese fondo está bien definido, porque depende de su propio resultado.

**La ley.** Para cada estrella, el fondo es el cielo, más el velo en su radio,
más la luz de las estrellas **no vistas** a ≤ θ_R/(2M) de ella, sin contarse a
sí misma, repartida en el área del círculo. Se ve si `m ≤ m_res(fondo)`, con el
`magLimite` de producción. Se repite hasta que ninguna estrella cambia (tope 60
pasadas). Código: `scripts/fondo_local.js`. Se apartan de la letra del AC1 de
#591 (celdas fijas y N = 5), por lo dicho arriba y por la tabla de abajo.

**Con qué datos.** M13, 467 mm, 173×, SQM 21, y las filas de Gaia DR4 que dibuja
la web (ADR 0066): miembros con G, sin repetidas a ≤ 0,2″, ninguna inventada. La
V sale con la relación de color de DR4, y la fila sin BP−RP lleva el color
estimado de la web; si a una le falta la marca de DR4, el color o la V, el guion
se para.
Velo, `(1 − c)` de DR4 solo para V > 18. Banco `NGC_6205.bin` con sha256
`bb369a48…c8255`; con otro, el guion se para.

**Qué se mide.** Se itera desde los dos extremos, +∞ (todo se ve) y −∞ (nada se
ve). T es la luz de las estrellas que acaban vistas en uno y no en el otro,
entre la luz de las de V ≤ 18, en 0,5-8 r_h.

**Veredicto**, en este orden:

| salida | condición |
|---|---|
| NO SE PUEDE DECIDIR | el control (parar en 2 pasadas, en el mismo campo) no da T > 0,30 % |
| PASA | los dos arranques se quedan quietos antes de 60 pasadas **y** T ≤ 0,30 % |
| NO PASA | lo demás |

«No se puede decidir» cuenta como no pasado. Un solo intento. Si el guion se
para antes de imprimir T, se arregla solo lo que impide correr. Si no pasa, su
«no» se anota como límite declarado («Alcance y regla de parada», punto 3).

**Qué rechaza la regla** (`juguete_591_dr4.txt`, campos distintos de los que
dieron el listón):

| caso | suspende | T mediana |
|---|---|---|
| sano: la ley, sin defecto | 7,0 % (falsa alarma) | 0,08 % |
| cada estrella cuenta su propia luz | 94,0 % | 0,60 % |
| parar en 1 pasada | 100 % | 7,62 % |
| parar en 2 pasadas | 100 % | 1,52 % |
| parar en 3 pasadas | 67,0 % | 0,40 % |
| parar en 4 pasadas | 20,0 % | 0,15 % |
| parar en 5 pasadas | 9,0 % | 0,09 % |
| 1 pareja que se tapa, plantada a 1 r_h | 10,5 % | 0,14 % |
| 2 parejas | 17,5 % | 0,19 % |
| 3 parejas | 28,0 % | 0,24 % |
| 5 parejas | 62,5 % | 0,35 % |
| 8 parejas | 100 % | 0,52 % |
| sano, con los huecos de DR4 en V ≤ 18 | 10,5 % | 0,09 % |

Una pareja que se tapa son dos vecinas en las que cada una solo se ve si se ve la
otra: el caso con dos soluciones, que es lo que la condición busca. Cada pareja
lleva el 0,05 % de la luz. **PASA no quiere decir «solución única»**: la regla
tolera unas pocas parejas, y con 5 aún aprueba el 37,5 % de los campos. Quiere
decir «no más ambiguo que un campo sano del modelo».

T no caza parar en 4 o 5 pasadas. De eso se ocupa la otra mitad de la condición,
que ninguna estrella cambie, y que se comprueba directamente. La falsa alarma va
en la dirección conservadora: un falso «no pasa» no aprueba nada. Son 14 campos
de 200: con ese número, entre el 4 y el 11 % (intervalo binomial del 95 %).

**El listón.** 0,30 % es el p95 de los campos sanos de `juguete_591.txt`
(0,3011 %), que dejaba lisa toda la luz de V > 18. Con la mezcla de DR4 el p95
sale 0,3179 %. No se mueve: el dueño aceptó 0,30 %, y el nuevo es más blando.

**Signo predicho.** `m_res` no baja nunca al oscurecer el fondo, así que +∞ ve
siempre todo lo que ve −∞ (0 excepciones en 200 campos). Al revés es un error
del código, y el guion se para. Si M13 se parece al modelo, PASA (93 %), con T
cerca de 0,08 % y casi toda en 0,5-1 r_h. La predicción es floja: M13 no sigue
la LF del modelo en esas magnitudes (medido en ≤2 r_h con DR3, #615: ×0,743,
×1,261 y ×0,840 por rango). Si M13 está más apelotonado que el modelo, T debería
subir, pero esto no se ha medido: un PASA no descarta apelotonamiento y un NO
PASA no lo demuestra.

**Grados de libertad y forma.** No aplican: no se ajusta ningún parámetro y T no
dice medir una forma.

**Límites declarados.**

- La condición prueba que el resultado casi no depende de por dónde se empiece.
  No prueba que el fondo sea el correcto: un error común a los dos arranques (el
  radio del círculo, el velo) apenas mueve T. Tampoco prueba que el ojo lo vea:
  el 0,30 % sale del modelo, no de una medida del ojo.
- «Se quedan quietos» no se espera que falle: la cuenta va siempre en el mismo
  sentido y en el juguete acabó en 8 pasadas o menos. Está para que nadie pare
  antes de tiempo, no como prueba sobre M13. Lo que puede suspender es T.
- El control solo puede cambiar un PASA por un «no se puede decidir»: parar
  antes deja T igual o mayor.
- En la práctica T vigila 0,5-1 r_h. De 2 a 8 r_h cambia de lado menos del
  0,01 % de la luz del anillo en los campos sanos: un defecto que solo estuviera
  ahí tendría que ser enorme para llegar a 0,30 %. El guion imprime T por anillo.
- Las otras tres condiciones se miden sobre DR3 con sintéticas
  (`harness_fusion_blending.js`), y esta sobre DR4. El arnés no se adapta: sus
  salidas publicadas se rehacen con la regla de DR3. #590 decidirá con qué
  catálogo se repite el veredicto.
- Las estrellas de V ≤ 18 que le faltan a DR4 en el núcleo no están ni como
  estrella ni como velo (ADR 0066).
- «Se ve» es `m ≤ m_res`, no el umbral sobre la imagen sumada de la respuesta 2.
- Un solo cúmulo y un solo equipo. No deja dos leyes nuevas: el reparto por
  radio con el ADR 0012 ya lo declaró #657, y esto no toca producción.

**Guion.** `node scripts/spike_591_m13.js` mide y aplica la regla. Nadie lo
decide a mano. El arnés sigue imprimiendo el p95, ya solo informativo. Las
cuatro condiciones no las junta ningún guion: tres las da el arnés y esta el
suyo, y el «sí» exige las dos salidas. Juntarlas es de #590, que repite el
veredicto.

**Revisión del prerregistro.** Un revisor con contexto limpio leyó `3d4b6bd`. La
regla y el listón no cambian. Huecos cerrados antes de medir:

1. El guion marcaba como DR4 la lista y no cada fila, así que la V no era la de
   la web (V = G sin color, y la relación de EDR3 con él). Corregido, y el guion
   se para si vuelve a pasar.
2. Faltaba el caso con dos soluciones medido con T. Está en la tabla.
3. «Prueba que la cuenta está bien hecha» era demasiado. Reescrito, con las
   partes que no se espera que fallen.
4. El juguete no llevaba los huecos de DR4 en V ≤ 18 (está en la tabla), y la
   predicción no decía que la LF de M13 no cuadra con el modelo.
5. T casi no vigila de 2 a 8 r_h. Declarado.
6. La «Regla del veredicto» de §0 bis seguía pidiendo el p95. Anotada.

**Resultado (2026-12-31, `fondo_local_591.txt`): PASA.** Un solo intento, con el
guion y la regla de `7920656`.

| qué | M13 con DR4 | listón | juguete sano |
|---|---|---|---|
| pasadas hasta quedarse quieto, desde +∞ y desde −∞ | 3 y 3 | menos de 60 | mediana 4 y 4 |
| T en 0,5-8 r_h | 0,1870 % | ≤ 0,30 % | mediana 0,08 % (campos nuevos), p95 0,3179 % (campos del listón) |
| T del control, parar en 2 pasadas | 0,3785 % | > 0,30 % | mediana 1,52 % |

- El signo sale como se predijo: ninguna estrella que solo vea −∞, y la luz que
  cambia de lado está en 0,5-1 r_h (0,1501 %) y 1-2 r_h (0,0368 %). Más allá, 0.
- T es más del doble de la mediana del juguete, y queda dentro de lo que dan los
  campos sanos. No se lee como apelotonamiento.
- Corrección al cerrar #591: el «8 pasadas o menos» de «Límites declarados» vale para el
  juguete con DR4; en el primero (`juguete_591.txt`) el máximo es 9. No cambia
  la regla.
- **El control pasa por poco.** M13 se queda quieto antes que el modelo, así que
  parar en 2 pasadas estropea menos. La regla puede decidir, pero en M13 caza
  peor el parar antes de tiempo que en el juguete. Que nada cambie se comprueba
  aparte.
- Informativo: si cada estrella contara su propia luz, T sería 0,4461 %.
- Con esto el fondo local deja de ser una de las condiciones pendientes. El
  veredicto de §0 bis sigue en «no se puede todavía» por el criterio 3 y la
  conservación, que son de #590.

## 0 sexies. Sexto prerregistro: el reparto con DR4 y el velo contra Hubble (#590, 2026-12-31, escrito ANTES de medir)

Cambia la partición de la respuesta 4 y el juez del criterio 3, y la
conservación (§0 ter) juzga además 0,5-8 r_h. No cambian sus otros anillos ni
sus 2σ, el fondo local (§0 quinquies: ley, listón y control), el dominio r ≥ 0,5
r_h ni la regla «cualquier fallo da "no se puede todavía"». El dueño eligió este
reparto al cerrar #591; no toca producción.

**Lo que ya se había visto al escribir esto** (ADR 0005, se declara):

- Hubble contra el modelo en celdas vecinas: 0,927 ± 0,027 en 0,5-1 r_h y V
  17,07-18,07 (`exceso_617.txt`); 0,939 ± 0,018 en 0,25-0,5 r_h y 1,063 ± 0,028
  en 0-0,25 r_h, las dos en V 18,07-19,07; 0,902 ± 0,035 y 1,096 ± 0,055 en esos
  dos anillos y V 17,07-18,07 (`nucleo_657.txt`). Corregidas de completitud, como
  hace esta prueba, las del núcleo son 0,953, 1,086, 0,912 y 1,146
  (`completitud_657.txt`).
- La luz total con DR4 y la partición vieja: 1,013 (≤1), 1,007 (≤2) y 1,038
  (total de un cono que acaba en 2 r_h); con el velo sin `(1 − c)`, 1,017 y 1,084
  (`dr4_684/conservacion_m13_dr4_k75.txt`). Con otra completitud, 0,990, 0,976 y
  1,007 (`dr4_737/conservacion_m13_dr4_k56.txt`). Con DR3, 0,926, 0,914 y 0,944:
  no pasa (`fusion_blending_621.txt`, repetido en #590 el 2026-12-31).
- El criterio 3 con DR4 y la partición vieja **no pasa**: `R2v` 1,282 en ≤1 y 1,234
  en ≤2 (mismo fichero de `dr4_684`); 1,247 y 1,106 con la otra completitud. Con
  DR3 tampoco: 1,024 y 0,943 (`fusion_blending_621.txt`).
- El fondo local con DR4 y la partición vieja: T = 0,1870 % (`fondo_local_591.txt`).
- De Hubble en 0,5-1 r_h y V > 18,07 no se ha comparado nada con el modelo. Hay
  publicado un recuento que entra en parte en esa zona: G < 20, 1408 estrellas en
  30-60″ y 2000 en 60-132″ (`dr4_842/vistos.txt`; la zona es 51-101″). Sí se han
  usado sus posiciones (cobertura), las inyectadas (completitud) y las de V < 18
  (el cero de la V). Con esos datos se eligió hasta qué magnitud llega la prueba.

**La partición.**

```
imagen = Σ_{filas de DR4 con V ≤ 18,068} F_j·PSF + V1(r)
V1(r) = Σ(r)·Σ_k num_k·f_k        [todo m_k > 18,068, sin completitud]
V2(r) = Σ(r)·Σ_k num_k·f_k²       [ídem]
```

Las filas son las que dibuja la web (ADR 0066); ninguna inventada. Las de
V > 18,068 no entran: su luz ya está en el velo. 18,068 es el borde del bin de la
LF que parte `mCutGeneracion = 18`.

**Por qué cambia el criterio 3.** Con esta partición, `R2v` (§0 quater) vale 1
por construcción: no puede fallar. El velo es modelo puro y solo se puede juzgar
desde fuera. El juez es el ACS Globular Cluster Survey (Sarajedini et al. 2007).

**Este cambio de juez es post-hoc y lo tiene que aceptar el dueño.** Se escribe
sabiendo que `R2v` no pasaba con DR4, y el ticket pide que «los listones de §0 bis
no se mueven» (#590, criterio 2). El dueño eligió la partición sabiendo que había
que buscar otra prueba para el grano; no se le había dicho cuál. Lo que acepta son
cuatro cosas: Hubble como juez; la banda del 10 %; que el grano se juzgue solo en
0,5-1 r_h, cuando §0 quater lo juzgaba hasta 8 r_h; y que la luz de 0,5-8 r_h tenga
voto. Lo acepta sabiendo que hay un solo intento y que lo más probable es un «no»
(«Signo predicho»). **Aceptación: el dueño aceptó las cuatro el 2027-01-02, sobre
`a3f1ca7` y antes de medir.**

**Qué se mide**, con `node scripts/spike_590_reparto.js --medir` (M13, 467 mm, 173×,
SQM 21; banco de DR4 con el sha256 de §0 quinquies):

1. **Luz total.** `q` y `2σ` de §0 ter. Pasa si `|q − 1| ≤ 2σ` en ≤1, ≤2, el total y
   0,5-8 r_h.
2. **Velo contra Hubble**, en 0,5-1 r_h y V 18,07-21,82. `q` = suma de Hubble,
   corregida de completitud, entre lo que deposita el reparto en esa zona. Dos
   veces: con F (la luz) y con F² (el grano). Al extremo de cada `q` se le suman
   2σ de muestreo y el error del cero de la V (±0,04 mag). PASA si el intervalo
   cabe entero en [1/1,1; 1/0,9]; NO PASA si queda entero fuera; si no, NO
   CONCLUYE. Tienen que pasar las dos.
3. **Fondo local.** La regla de §0 quinquies, con el velo nuevo.

El criterio 2 no se repite: es una identidad con cualquier partición (§0).

**Veredicto.** «Sí, en r ≥ 0,5 r_h de M13» si pasan las tres. Si no, «no se puede
todavía», y «no concluye» o «no se puede decidir» cuentan como no pasado. Un solo
intento, que el dueño pidió con esta partición; los de la vieja están gastados. El
guion calcula las tres pruebas enteras antes de escribir ninguna, y comprueba el
sha256 de Gaia y de los cuatro ficheros de Hubble. Sin `--medir`, o con una opción
mal escrita, no mide. Si se para, no se ha visto
ningún cociente y se arregla solo lo que impide correr. Con el resultado escrito no
se repite. Si no pasa, su «no» se anota como límite declarado y no se abre otra
hija («Alcance y regla de parada», punto 3).

**De dónde sale cada número de la prueba 2.**

- **La banda** es la deriva del 10 % de §0 ter, fijada antes de tener este juez.
  No se usa `|q − 1| ≤ 2σ` porque con tantas estrellas pediría un 1,5 %, menos que
  el error del cero. Tampoco la banda [0,80; 1,25] de #657, que no ve una deriva
  del 10 %.
- **El límite débil**, 15 tramos de 0,25 mag: hasta donde Hubble recupera el
  95 % de las inyectadas en cada tramo (mínimo 0,955; el siguiente da 0,948). Es el
  listón de completitud de #657. Ahí está el 88,5 % de la luz y el 99,6 % del grano
  de todo lo que hay bajo el borde.
- **El cero de la V:** Hubble menos Gaia da −0,009 mag en 0,5-1 r_h y −0,035 en
  1-2 r_h (medianas, V 16,5-18). Se cuenta ±0,04 sin corregirlo.
- **Puertas:** cobertura ≥ 90 % (sale 99,9 %), completitud ≥ 0,95 en cada tramo y
  ninguno sin inyectadas. Si una falla, la prueba 2 no pasa.

**Qué rechaza la regla** (`reparto_590_diseno.txt`, 4000 cúmulos inventados):

| si M13 es… | pasa la luz total | pasa el velo | velo con la V corrida ±0,04 |
|---|---|---|---|
| igual que el modelo | 86,7 % | 99,8 % | 92,4 % y 61,5 % |
| el modelo sobra un 10 % | 17,8 % | 0,0 % | 1,3 % y 0,0 % |
| el modelo falta un 10 % | 7,9 % | 0,0 % | 0,0 % y 1,4 % |
| el modelo sobra un 20 % | 0,1 % | 0,0 % | 0,0 % y 0,0 % |
| el modelo falta un 20 % | 0,0 % | 0,0 % | 0,0 % y 0,0 % |
| igual, y a Gaia le faltan estrellas de V ≤ 18 | 58,4 % | 99,9 % | 91,0 % y 59,9 % |
| el modelo sobra un 10 % fuera, y en el núcleo falta como en la partición vieja | 29,9 % | 0,0 % | 1,3 % y 0,0 % |

La penúltima fila quita las que DR4 no trae según la completitud del simulador. Es una
cuenta pesimista: esa completitud es la de antes de dibujar todas las filas, y en
M13 Gaia suma más luz que Hubble, no menos (1,087 en 30-60″, 1,022 en 60-132″). El
86,7 % solo vale para un catálogo completo hasta V 18.

| defecto del reparto | q de la luz | q del grano | lectura |
|---|---|---|---|
| no se quitan las filas de V > 18,07 (doble conteo) | 0,900 | 0,839 | NO PASA por el grano |
| se quitan, y el velo lleva `(1 − c)` (hueco) | 1,125 | 1,236 | NO PASA por el grano |

La prueba ve los dos defectos porque compara Hubble con el velo que se dibuja más
las filas de V > 18,07 que hubieran quedado. El camino entero se ha ensayado con
estrellas inventadas (`reparto_590_ensayo.txt`): un cúmulo igual que el modelo da
«sí»; con un 20 % menos o más de estrellas, «no» por la luz y por el velo.

**La luz total vigila menos de lo que decía §0 ter.** Un tercio de la luz (V >
18,07) sale del modelo en los dos lados de la cuenta: una deriva del 10 % mueve
`q` un 6 %, no un 9 %. En ≤1 y ≤2 esa deriva pasa el 60-72 % de las veces; la
sostienen el total y 0,5-8 r_h. El listón no se toca, y se siguen juzgando los tres
de §0 ter porque quitar alguno lo haría más blando.

**Por qué vota también 0,5-8 r_h.** El total incluye el núcleo, que está fuera del
dominio, y un exceso ahí puede tapar una falta de fuera. Con el núcleo como en la
partición vieja (1,218 y 1,044) y el modelo un 10 % sobrado fuera, el total pasa el
86,9 % de las veces y 0,5-8 r_h, el 35,5 %. Si la deriva es igual en todo el cúmulo
el más duro es el total: 22,3 % y 10,5 %, frente a 34,8 % y 20,8 %. Ninguno
sustituye al otro, y se exigen los dos (2σ de 0,5-8 r_h: 0,051). Solo puede
endurecer: el falso «pasa» de la luz total en el caso del núcleo baja del 50,4 % al
29,9 %, y un modelo perfecto pasa el 86,7 % en vez del 87,8 %.

**El fondo local** usa un listón ya hecho para esto: `juguete_591.txt` dejaba lisa
toda la luz de V > 18, que es esta partición. En campos nuevos suspende el 6,0 % de
los sanos, el 95,0 % si cada estrella cuenta su propia luz y el 100 % parando en 2.
Son campos sin los huecos de DR4. Con velo liso y huecos no hay cifra; en §0
quinquies los huecos subieron el suspenso de los sanos del 7,0 al 10,5 %
(`juguete_591_dr4.txt`).

**Signo predicho.**

- Luz total: pasa. En ≤2, `q < 1`, porque al modelo le sobra luz de la rama
  horizontal (#615) y ya no hay filas débiles que lo compensen. En ≤1, en el total y
  en 0,5-8 r_h no se predice signo: las corridas anteriores dan de 0,990 a 1,013 en
  ≤1 y de 1,007 a 1,038 en el total, con estrellas inventadas que ahora no están.
- Velo: `q < 1` en luz y grano, por las celdas vecinas fuera de 0,25 r_h, que dan un
  déficit del 5-9 %. Con el menor (0,953) la luz pasaría y el grano no: sale NO
  CONCLUYE y el veredicto es «no». Es lo más probable, y se sabía al fijar la banda.
- Fondo local: pasa, con T cerca de 0,19 %. El control pasó por poco en #591
  (0,3785 %); si baja de 0,30 % no se puede decidir.

**Grados de libertad y forma.** No se ajusta ningún parámetro. La luz mide la
amplitud del velo; el grano pesa más las brillantes, así que los dos juntos ven un
cambio de forma de la LF que la luz sola no vería.

**Límites declarados.**

- El grano solo tiene juez en 0,5-1 r_h. Hubble cubre el 11 % de 1-2 r_h y nada
  más allá, y es donde DR4 más filas débiles trae. Ahí el doble conteo lo vigila el
  código (`scripts/test_spike_590_reparto.js`), no una medida.
- La prueba 2 suma todo el tramo: un exceso en unas magnitudes puede tapar una
  falta en otras. El 11,5 % de la luz más débil que V 21,82 no la juzga nadie.
- Las estrellas de campo de Hubble no se restan: empujan `q` hacia arriba. Si por
  magnitud fueran tantas como en G 17-18,5 (`modelo_657.txt`), sumarían el 0,04 % de
  la luz y el 0,06 % del grano.
- Si falla la luz total, se sabrá en qué anillo pero no en qué magnitudes. Con DR3
  esa atribución está en `atribucion_590.txt` y `atribucion_615.txt`.
- La completitud se pesa con el perfil del modelo, no con las estrellas reales.
- Las estrellas de V ≤ 18 que le faltan a DR4 no están en ninguna parte (ADR 0066).
- Un solo cúmulo y un solo equipo. El arnés de la fusión no se adapta: sus salidas
  se rehacen con la partición de DR3.

**Revisión** (subagente con contexto limpio, sin correr la medida). Primera, sobre
`d0030ee`: la prueba 2 no veía los defectos que la tabla decía, los cocientes salían
uno a uno, el cambio de juez no constaba como post-hoc y faltaban datos ya vistos,
límites y sha256. Cerrados en `d5a5368`. Segunda, sobre `d5a5368`: una opción mal
escrita lanzaba la medida, el argumento del total estaba inclinado y faltaban las
celdas corregidas y el criterio 3 con DR3. Cerrados en `a3f1ca7`. Tercera, sobre
`84cfca0`, por el voto de 0,5-8 r_h: ningún hueco que bloquee.

**Resultado (2027-01-02, `reparto_590.txt`): NO SE PUEDE TODAVÍA.** Un solo intento,
con el guion y la regla de `84cfca0`. No pasan la luz total ni el velo.

| prueba | M13 con DR4 | listón | salida |
|---|---|---|---|
| luz ≤1 | q 0,944 | 2σ 0,082 | pasa |
| luz ≤2 | q 0,932 | 2σ 0,084 | pasa |
| luz total | q 0,971 | 2σ 0,044 | pasa |
| luz 0,5-8 r_h | q 0,943 | 2σ 0,051 | **no pasa** |
| velo, luz | 0,864 (0,831 a 0,898) | dentro de 0,909-1,111 | **no pasa** |
| velo, grano | 0,907 (0,856 a 0,959) | dentro de 0,909-1,111 | **no concluye** |
| fondo local | T 0,0000 %; control 0,3545 % | ≤ 0,30 %; control > 0,30 % | pasa |

- **El velo decide.** En 0,5-1 r_h y V 18,07-21,82, Hubble suma un 13,6 % menos de
  luz que el velo del modelo. El intervalo queda entero fuera de la banda, así que
  ahí sobra velo. El veredicto sería el mismo sin el voto de 0,5-8 r_h.
- **Ese voto suspende por poco** (0,057 frente a 0,051). Sin él, la luz total pasaría.
  El velo es del modelo por construcción: lo que falta en `q` son estrellas de
  V ≤ 18,07 del catálogo.
- **Lo predicho.** Acierta el «no», el signo del velo y `q < 1` en ≤2. Falla en que la
  luz total pasaba, en el tamaño del déficit del velo (se esperaba un 5-9 %) y en T
  (se esperaba cerca de 0,19 %).
- T = 0 quiere decir que los dos arranques acaban igual. Le pasa al 46 % de los campos
  del juguete con esta partición (`juguete_591.txt`).
- No se ha medido por qué sobra velo, ni en qué magnitudes. No se toca la LF ni el
  perfil: serían un parámetro movido después de ver el resultado.
- El intento está gastado. Producción no cambia.

## Resultados (2026-11-16)

Salida completa: `node scripts/harness_fusion_blending.js --banda G` (M13, 467 mm, 173×,
SQM 21, `θ_sep = 1,043″`, 11 912 filas dentro de 8 r_h). Diagnóstico de banda:
`--banda V`. Desde #574 el arnés corre en V por defecto (la conversión es la de
producción, `magVGaia`) y la columna prerregistrada sale con `--banda G`.
Desde #575 el arnés deja fuera las estrellas de campo. Las tablas de este ADR
salen con `--todas`.

### Criterio 2: conservación por anillo y por celda (listón < 1e-6)

```
ley             ≤0,25    ≤0,5     ≤1      ≤2      ≤4      ≤8    peor celda  celdas ≥1e-6
(b) imagen      0       0       0       0       0       0       0             0/11739  PASA
(a) FoF         0     8e-16   3e-16   3e-16    0     1e-16    5,0e+2        144/11746  NO PASA
prod. 0012 A  2e-16   1e-15    0      3e-15    0     1e-15    1,0e+0      11735/11739  NO PASA
```

- **(b) pasa, y es una identidad** (prerregistrado así): la luz no se mueve.
  Lo que prueba es que la partición cierra. A favor de (b) no prueba nada.
- **(a) no pasa.** Pasa por anillo, pero el blob en el centroide saca de la
  celda de su estrella el 1,47 % del flujo catalogado. El peor caso lleva a
  una celda 500 veces su flujo. Es la objeción del criterio, medida.
- **Producción no pasa en ninguna celda.** Conserva por anillo: lo que el
  sorteo quita se reparte por el anillo, y por eso solo conserva en media. Es el
  «límite que NO arregla» del ADR 0012, ahora con número.

### Criterio 3: el grano no cuenta dos veces (listón R2 ≤ 1 + 2σ)

```
              G tratada como V (prerregistrado)        G→V EDR3 (diagnóstico)
anillo        R2      1+2σ    veredicto              R2      1+2σ    veredicto
≤0,25       2,099    2,194    PASA                 1,132    1,570    PASA
≤0,5        2,010    2,260    PASA                 0,938    1,476    PASA
≤1          2,006    1,872    NO PASA              0,957    1,352    PASA
≤2          2,189    1,922    NO PASA              1,019    1,373    PASA
≤4          1,592    2,131    PASA                 0,748    1,433    PASA
≤8         55,52    45,38     NO PASA             29,77    23,26     NO PASA
```

**Tal como se prerregistró, el criterio 3 NO PASA** (3 de 6 anillos). El
listón no se mueve. Además, ni sus PASA ni sus NO PASA dicen nada del doble
conteo, por dos motivos:

- **La ausencia de doble conteo es álgebra, no medida.** `c + (1 − c) = 1`: el
  velo lleva exactamente la parte que el catálogo no trae. Lo que R2 compara
  es la realización del catálogo contra la LF, o sea el diagnóstico del ADR
  0003 en el segundo momento.
- **El estadístico no tiene potencia.** `1 + 2σ` llega a 2,26, así que un
  doble conteo completo (R2 ≈ 2) pasaría. Los anillos ≤0,25 y ≤0,5 «pasan»
  con R2 ≈ 2. Prerregistrarlo así fue un error del prerregistro, y se
  registra (ADR 0005).

Lo que sí informa es la causa del exceso, medida en un diagnóstico **añadido
después de ver el fallo** y marcado como tal:

1. **La banda.** El S2 lo dominan las gigantes rojas (BP−RP ≈ 1-1,5), y ahí
   G − V ≈ −0,2 a −0,45 mag. Tratar G como V infla F² por 1,7-2,3. Con la
   conversión G→V de Gaia EDR3 (doc. CU5, tabla 5.7, σ = 0,03 mag), R2 queda
   entre 0,75 y 1,13 en los cinco anillos interiores. Producción también trata
   G como V (`estrellasCumulo`). Es una deuda previa que la partición destapa.
2. **El anillo exterior son estrellas de campo.** También en V sigue sin
   pasar (R2 = 29,8). El diagnóstico ADR 0003 da `(ΣF_cat + ∫V1)/∫Σ·S1 = 3,2`
   en 4-8 r_h, y la estrella más brillante del anillo (V = 10,6) no es del
   cúmulo. El fixture no separa miembros: es el mismo riesgo de #570.

**Cuánto grano contaría dos veces el velo de producción.** Restringido a lo
que no se resuelve (`m > m_res(r)`), la parte catalogada de S2 es del 95 % al
98 % según el anillo. Si la luz catalogada sub-`m_res` se queda en su sitio y
el velo sigue con el `S2campo` de producción, esa fracción se cuenta dos veces.
El velo **tiene** que llevar `(1 − c)`.

### Micro-casos (preguntas 1 a 3)

El número de picos depende de la profundidad de valle que se exija para
contar dos. Se corre con las dos referencias. La primera es 0, Sparrow: basta
un mínimo. La segunda es 0,265, Rayleigh: es el valle del par igual de Airy, y
la gaussiana da 26,6 % a 1 θ, así que reproduce el ancla de `θ_sep`.

```
caso                               (a) FoF    (b) Sparrow   (b) Rayleigh   pico − centroide
par igual, 0,50 θ                  1          1             1               0,000 θ
par igual, 0,75 θ                  1          2             1 alargada
par igual, 0,95 θ                  1          2             1 alargada
par Δm=2, 0,95 θ                   1          1             1              −0,126 θ
par Δm=2, 1,50 θ                   2          2             2
par Δm=0,75, 0,95 θ                1          2             1 alargada
cadena A–B–C igual, paso 0,60 θ    1          1             1               0,000 θ
cadena A–B–C igual, paso 0,90 θ    1          3             1 alargada
```

**Con el umbral de Rayleigh, (a) y (b) dan el mismo número de puntos en todos
los micro-casos.** La ventaja de (b) en las cadenas y en los pares desiguales
solo existía con Sparrow. A eso se suma el criterio de la casa para el OJO
(`resolucionDoble`, `bitacora-ocular.js`): hace falta `aum·sep ≥ 300″` para
empezar a partir un par. A 173× eso son 1,73″ = 1,66 θ_sep. A este aumento el
ojo funde más de lo que funde `θ_sep`.

### Preguntas 5 y 6 (escala `θ_R/M = 32,5″`)

```
anillo   p95|Δm_res|  máx|Δm_res|  pregunta 5     RMS δI/(Fcielo+I)  RMS/Cmin
≤0,25       0,015        0,039     radial vale        3,1e-2          0,050
≤0,5        (ninguna celda de 32,5″ tiene su centro en el anillo)
≤1          0,111        0,138     LOCAL              1,1e-1          0,170
≤2          0,090        0,110     radial vale        9,6e-2          0,155
≤4          0,046        0,085     radial vale        5,0e-2          0,080
≤8          0,019        0,056     radial vale        1,9e-2          0,031
```

## Respuestas

**1. La ley del blob.** Flujo `ΣF`, sí: todo el que cae en el pico. La
posición **no** es el centroide pesado por flujo. Si el pico es uno de verdad,
es el máximo de la imagen sumada, que se va hacia la componente brillante
(−0,13 θ en un par Δm = 2 a 0,95 θ). Si el umbral de valle funde dos picos,
no es un punto: es una mancha alargada, y dibujarla en el centroide le
inventa una forma. Visibilidad: la misma
ley de umbral que una estrella sola, aplicada al flujo del pico. Argumento
óptico: un pico sin estructura interna es, para el ojo, indistinguible de una
estrella de ese flujo. El umbral puntual integra en el área de Riccò
(`θ_R/M = 31 θ_sep` aquí), así que no ve la estructura por debajo de `θ_sep`.
Dos estrellas a `m_res + 0,6` a 0,5 θ dan un pico a `m_res − 0,15`, que se ve.
Hoy no aparecen.

**2. Cómo se agrupa: gana (b), pero no por el número de puntos.** Argumento
óptico: el telescopio no agrupa estrellas, suma sus PSF. (a) es una
aproximación de (b). Con un umbral de valle de Rayleigh, las dos coinciden en
cuántos puntos hay en todos los micro-casos. Lo que separa a (b) no depende
del umbral:
- **Conservación local:** (a) dibuja el blob en el centroide y saca de su
  celda el 1,47 % del flujo catalogado de M13. (b) no mueve luz (criterio 2).
- **Forma y posición:** (b) dibuja lo que hay, un pico desplazado hacia la
  brillante o una mancha alargada. (a) dibuja un punto en el centroide. El
  56 % de los grupos múltiples de M13 son más anchos que `θ_sep`, y el más
  ancho mide 3,3 θ: FoF los convierte en puntos.
- **Sin agrupamiento a mano:** las cadenas no necesitan regla. La imagen las
  resuelve con el mismo umbral que un par.

**Lo que (b) no resuelve sin decidir antes:** el umbral de resolución, que es
un parámetro (ver «Parámetros»). Hay dos anclas en la casa y no coinciden.
Rayleigh sobre la PSF es el ancla de `θ_sep` del ADR 0012. El ojo pide
`aum·sep ≥ 300″` (`resolucionDoble`), que a 173× es 1,66 θ_sep y depende del
aumento, cosa que `θ_sep` no hace.

**3. `Δmag` sobra.** La razón de brillos entra por el perfil de la imagen, sin
parámetro propio. Con Rayleigh, un par Δm = 2 a 0,95 θ da un pico desplazado y
un par Δm = 0,75 da una mancha alargada. Con Sparrow, el primero da un pico y
el segundo dos. En los dos casos lo decide el perfil y no un `Δmag`. FoF
tampoco lo usa: funde a cualquier Δm. `Δmag = 0,75` solo existía porque
`aCrowd` es un conteo sin perfil.

**4. La partición.**

```
imagen   = Σ_{catálogo} F_j·PSF(x − x_j)  +  Σ_{sintéticas} F_s·PSF(x − x_s)  +  V1(r)
V1(r)    = Σ(r) · Σ_k num_k·f_k  ·(1 − c(m_k, r))   [solo m_k > mCutGeneracion]
V2(r)    = Σ(r) · Σ_k num_k·f_k² ·(1 − c(m_k, r))   [ídem]
```

- Conserva por anillo y por celda (criterio 2). No cuenta dos veces el grano,
  por álgebra (`c + (1 − c) = 1`); el criterio 3 no lo podía medir (ver arriba).
- La fluctuación de la luz catalogada es real y la trae el catálogo. El grano
  sintético (ADR 0015) solo lleva `V2`, la parte no catalogada.
- **Sintéticas:** entran en la suma como cualquier estrella. Son una
  realización de `(1 − c)·LF` para `m ≤ mCutGeneracion`, así que su parte sale
  de `V1`/`V2` (de ahí el corchete). Sus posiciones son aleatorias, y por eso
  sus fusiones son una realización de Poisson, no estructura. Es la misma
  estadística que el ADR 0012 sorteaba, ahora sin sorteo. Excluirlas de la suma
  obligaría a tratar su luz aparte, y eso es un doble camino.
- **Prerrequisitos** (destapados por el criterio 3, no son de la partición):
  flujo del catálogo en la banda de la LF (G→V con BP−RP) y separar miembros de
  campo en el halo exterior.

**Enmienda propuesta en §0 sexies (#590), que no pasó su medida:** con DR4 el velo
lleva toda la luz de V > 18,07, sin `(1 − c)`, y las filas más débiles no entran.

**5. El fondo local deja de ser radial: `m_res(x, y)`.** Por el listón
prerregistrado: p95 |Δm_res| = 0,111 > 0,1 en 0,5-1 r_h. Es un margen
estrecho, y se declara así. La escala correcta del fondo de un punto es la de
integración del ojo, `θ_R/M` (Riccò, ya calibrada en H2c), no `θ_sep`. El
punto fijo del ADR 0012 (B) (N = 5 desde `m_res = +∞`) se conserva como
esquema numérico; lo que cambia es su dominio, que pasa de anillos a celdas de
`θ_R/M`. Límite: el anillo 0,25-0,5 r_h no tiene celdas a esta escala.
**Enmendada por §0 quinquies (#591):** la razón pasa a ser la literatura, no el
0,111; la celda pasa a ser una apertura centrada en cada estrella, sin su propia
luz; y las pasadas siguen hasta que ninguna estrella cambia.

**6. Los ríos oscuros.** No hay fuente primaria que diga positivamente que son
fluctuación de la distribución de estrellas. Lo que se encontró es divulgación
(APOD 2025-08-14, Sky & Telescope) y no se cita como evidencia. Lo que sí hay
es la fuente primaria que **descarta el polvo**: Barmby et al. 2009 (AJ 137,
207; Spitzer/MIPS, M13 entre los ocho cúmulos). Da para M13 una masa de polvo
< 1,5e-4 M☉ en total y < 2,3e-5 M☉ en el núcleo (3σ). Argumento de orden de
magnitud:
- **Supuesto de geometría, no medida:** tres bandas de 1′ × 0,1′ a 7,1 kpc,
  que ocupan 1,2e37 cm².
- Con `N_H/A_V = 1,87e21 cm⁻² mag⁻¹` (Bohlin, Savage & Drake 1978, ApJ 224, 132:
  `N_H/E(B−V) = 5,8e21`, con R_V = 3,1; **original no abierto**, valor
  comprobado en citas secundarias)
  y polvo/gas 0,01, una banda de `A_V = 0,02` (un 2 % de oscurecimiento, del
  orden del contraste umbral) pide unos 5e-3 M☉ de polvo.
- Son unas 35 veces el límite total de Barmby.

Por eliminación, los ríos son distribución de estrellas, y la ley candidata
los tiene que reproducir sin parámetro nuevo.

**Qué componente los dibuja: los puntos resueltos.** Leído de producción
(ADR 0008): la ley del grano del ADR 0015 (`tabla.sGrano`, P(ver)) da **0 en
todos los anillos** para el `S2campo` de producción. Esa es la varianza
esperada de toda la luz sub-`m_res`. La partición la reparte entre `V2` y la
fluctuación real del catálogo no resuelto, con el mismo valor esperado. Por
eso la luz no resuelta no puede dibujar ríos con la ley de la casa.
- Límite: es el valor esperado; una realización concreta puede fluctuar por
  encima.
- El contraste RMS contra `Cmin` que también imprime el arnés (0,03-0,17) es
  el estadístico que el ADR 0015 (punto 2) descarta para esta luz. Queda como
  indicio y no se usa como argumento.

Los ríos, si se ven, los dibujan los puntos resueltos, que ya están en sus
posiciones de Gaia. `capaEstrellas` ya suma en flujo los sprites solapados
(#541), así que un par muy cerrado no se ve hoy como dos puntos. Lo que (b)
cambia de verdad es otra cosa:
- se va el sorteo, que borra estrellas al azar según la densidad media del
  anillo y no según sus vecinas reales;
- el umbral se juzga sobre el pico, de modo que dos estrellas sub-`m_res`
  juntas se ven;
- la luz sub-`m_res` se queda en su sitio.

Que los ríos de M13 se vean es una predicción de (b) que se comprueba
después, no un argumento a favor.

## Veredicto

**«No se puede todavía»**, por la regla fijada en el ticket: el criterio 3
prerregistrado no pasa. Lo que sí queda decidido:

- **Pregunta 2: gana (b), la imagen sumada; (a) se descarta.** Es por
  conservación local, forma y posición, no por el número de puntos.
  Esta parte no depende de #590 ni de #591 (2026-11-20). La partición
  `(1 − c)` y la retirada de 0012 (A) siguen pendientes del criterio 3 de
  §0 bis: con `c` mal, `(1 − c)` es un doble conteo (atribución de #590).
- **La partición con `(1 − c)`** cierra por anillo y por celda.

**Qué falta para el «sí»:**

1. El flujo del catálogo en la banda de la LF (G→V con BP−RP). Con eso, R2
   queda entre 0,75 y 1,13 en los cinco anillos interiores.
   **Hecho en #574**: `estrellasCumulo` juzga el catálogo en V; sin color
   válido la fila se queda en G (3 174 de 11 972 filas del fixture de M13).
2. Separar miembros de campo en el halo exterior (#570).
   **Hecho en #575** para el arnés: pertenencia de Vasiliev & Baumgardt 2021
   (`memberprob < 0,5` y astrometría limpia o G < 13;
   `simulador_ocular/docs/notas/pertenencia-vb21.md`). Con solo miembros, el
   diagnóstico ADR 0003 de 4-8 r_h pasa de 3,20 a 0,985 en V, y R2 de 29,8 a
   0,47. `estrellasCumulo` saca como campo la fila marcada. Las filas de
   producción todavía no llevan la marca (#583).
3. Fijar el umbral de resolución de (b): Rayleigh sobre la PSF (ancla de
   `θ_sep`) o la resolución del ojo `aum·sep ≥ 300″` (`resolucionDoble`).
   Las dos anclas de la casa no coinciden.
   **Hecho en #576** (ADR 0040): valle 0,265 (Rayleigh) para el blending y
   para las dobles; el `aum·sep ≥ 300″` del ojo queda sin ancla y fuera.
4. Un criterio 3 con potencia. El de este prerregistro dejaba pasar un doble
   conteo completo.
   **Hecho en #577** (§0 bis): R2v en el dominio del velo, con contrafactual
   corrido; tiene potencia en los seis anillos.
5. La conservación contra el flujo del MODELO, que no es el criterio 2. El
   criterio 2 solo prueba que la contabilidad cierra. El diagnóstico ADR 0003
   `(ΣF_cat + ∫V1)/∫Σ·S1` da 1,29 / 1,13 / 1,11 / 1,02 / 0,95 / 4,08 por
   anillo en G. El anillo del núcleo y el exterior quedan fuera del ±10 % de
   la fase 1. Es la misma causa que el criterio 3 (banda y campo), y en V da
   1,12 / 0,99 / 0,95 / 0,84 / 0,79 / 3,20.
   **Medido en #577** como criterio (±10 %): con sintéticas y solo miembros,
   1,110 / 0,986 / 0,953 / 0,836 / 0,758 / 0,985. No pasa (#590).

**Veredicto repetido en #577 (§0 bis): sigue «no se puede todavía».** Fallan
el criterio 3, la conservación contra el modelo y el fondo radial. Los
prerrequisitos nuevos son #590 (el modelo cuadra con el catálogo) y #591
(`m_res(x, y)` en el arnés). No se abre ticket de implementación y #542 sigue
abierto. **La condición del fondo la sustituye §0 quinquies (#591): pasa.**

**Veredicto repetido en #590 con DR4 (§0 sexies, 2027-01-02): sigue «no se puede
todavía».** Con todo lo de V > 18,07 en el velo, Hubble ve un 13,6 % menos de luz
débil que el modelo en 0,5-1 r_h, y la luz de 0,5-8 r_h se queda un 5,7 % corta. El
fondo local pasa. El intento está gastado.

## Alcance y regla de parada (2026-11-30, escrito ANTES del spike #657)

**Contexto.** De #594 a #636 (13 hijas de #590), cada fallo abrió otra
historia de atribución sin techo. La rama de `c(m, r)` (#634, #635, #636,
#654) probó la sigmoide, Poisson, el límite del campo abierto, un Δ propio y
el techo de Gaia, y no pasó. Hacía falta una regla que pare el bucle. Esta sección la fija sin
mover ningún listón.

**Lo que ya se había visto al escribir esto** (ADR 0005): todo lo anterior
de este ADR y el sesgo modelo − Tabla A.1 por cúmulo y región con el CFG de
`main` (`node scripts/sesgo_por_cumulo.js`, salida en
`simulador_ocular/docs/validacion/sesgo_por_cumulo_alcance.txt`; media
simple de las celdas G ≤ 19, sin σ).

**1. No se segmenta la ley de completitud por clase de concentración.** Se
propuso partir `c(m, r)` por la clase de Shapley-Sawyer (o la `c` de King
de Harris, su versión continua). La Tabla A.1 no lo apoya: el sesgo no sigue
a la concentración. Los colapsados (`c` = 2,5: NGC 6397, 6752, 7099) quedan
en +0,5 a +5,4 puntos en el núcleo. Los peores (ω Cen +26,4, M22 +17,1) están
en `c` 1,3-1,4, y los laxos con pocas celdas van en los dos sentidos (NGC
5053 −34,5, NGC 6366 +5,5). Shapley-Sawyer queda solo como descripción
(ADR 0015, §4). Perfil (ADR 0035) y LF (`[Fe/H]`) ya son propios de cada
cúmulo.

**2. La forma de `c(m, r)` se congela** en la sigmoide de `main`
(`gaiaCrowdingK`, `dmagCrowd`). No se abre otra historia de `c` (tampoco
la de NB2 que proponía #636, punto 1 de «Siguiente») mientras la Tabla A.1
no muestre un sesgo nuevo. Motivo: M13 cuadra con la tabla en su núcleo
(−4,0 puntos, 7 celdas; fuera, −2,2), y ese cociente Gaia/HST no depende
de `num`. El déficit radial de #636 (obs/mod 0,31 en ≤0,25 y 0,54 en ≤0,5,
V 17-18) apunta a `num` (perfil de Trager, LF o segregación de masas) o al
catálogo, no a `c`.

**Enmienda del punto 2 (2026-12-09, ADR 0050, #722): se levanta la congelación para DR4.**
El «sesgo nuevo» que pedía el punto 2 está medido fuera de muestra. En el núcleo
(r ≤ 0,25 r_h), G 16-17, con DR3 y la métrica de `spike_684_k.js`, NGC 5272 (M3) se desvía
como M13: medida 34,4 frente a modelo 0,3 (d = +34,1; p = 1,3·10⁻¹⁶ contra un desvío
verdadero de 10 puntos; `dr4_722/medida.txt`). El motivo del punto 2 («M13 cuadra con la
tabla en su núcleo, −4,0») era una media de 7 celdas que no dejaba ver la G 15-17. Desde
ahora se puede abrir una historia de `c` para DR4 (#721), con prerregistro propio. Su
conjunto fuera de muestra es M3. Sus controles negativos son los 12 medibles que no se
desvían, pero solo cuatro (NGC 6397, 5904, 6541 y 6715) tienen la celda distinta de 0 frente
a 0 (ADR 0050, «Resultado»). El punto 1 (no segmentar por clase de concentración) no
cambia.

**3. Regla de parada.** Cada pregunta abierta de #590 tiene **un** intento:
el spike #657 (`num` del núcleo contra HST) y las historias #615, #596 y
#591. Si un intento no pasa, su «no» se anota aquí como límite declarado y
no se abre otra hija de atribución. **Con la partición de DR4 (§0 sexies, #590) hay
un intento más, pedido por el dueño el 2026-12-31. No pasó (2027-01-02).**

**4. Dominio declarado del veredicto.** El «sí» de #542 puede valer en un
dominio declarado y no en todo el cúmulo. Regla de #657, fijada antes de
medir:

| salida de #657 | dominio del veredicto |
|---|---|
| `num` cuadra con HST (el déficit es del catálogo) | r ≥ 0,5 r_h; ≤0,25 y ≤0,5 pasan a límite declarado |
| `num` sobra | se corrige perfil o LF con el ancla HST; veredicto con todos los anillos |
| no concluye (cobertura, completitud o potencia) | igual que la primera fila |

El 0,5 r_h no se elige ahora: es el borde donde #636 midió el déficit (0,31 y
0,54 dentro, 1,20 en ≤1). Dentro del límite declarado, producción sigue con
ADR 0012 tal como está.

**5. Quitar anillos no mueve listones.** Siguen vigentes los de §0 ter
(conservación, |q − 1| ≤ 2σ), §0 quater (criterio 3, |R2v − 1| ≤ 2σ, solo
anillos con potencia), el criterio 2 y el fondo local (p95 ≤ 0,1; **sustituido
por §0 quinquies, #591, que pasó el 2026-12-31**). **Con la partición de DR4, el
criterio 3 se juzga con §0 sexies (#590), y en la conservación vota además
0,5-8 r_h.** Esta sección cambia el **alcance** de la implementación, no la regla.

**Candidato apuntado, sin decidir: suelo sistemático en σ.** Los σ de §0 ter
y §0 quater son solo de Poisson del modelo. En el núcleo, σ ≈ 0,004, así que
el listón rechaza errores del ~1 %, más finos que los de sus anclas (Tabla
A.1, listón de sesgo ±3 puntos). El diagnóstico de #636 ya usó suelos del
5 % y del 10 %. Añadir `σ_sist` necesita su propio prerregistro con una cifra
anclada. Elegirla aquí, después de ver los resultados, sería mover el listón.

## `num` del núcleo contra HST (#657, 2026-11-30)

Spike de un intento (§«Alcance y regla de parada», punto 3). Pregunta: en
≤0,5 r_h de M13, ¿el número de estrellas de V 17-19 que predice el modelo
(`num` = perfil de Trager × LF) cuadra con la cuenta de HST?

### Prerregistro (escrito ANTES de contar con HST)

**Lo ya visto** (ADR 0005): todo lo anterior de este ADR, en particular el
obs/mod de #636 con `c` incluido (0,31 en ≤0,25 V 17-18, 0,54 y 0,45 en ≤0,5
V 17-18 y 18-19; `amplitud_636.txt`) y el cruce de #614
(`cruce_hst_614.txt`: en 0,5-1 r_h, 2 628 de las 2 629 filas **marcadas**
por #611 con G 16,5-18,5 tienen estrella HST a ≤ 0,4″). Y el modelo de las cuatro celdas, sin HST
(`node scripts/spike_657_nucleo.js --modelo >
simulador_ocular/docs/validacion/modelo_657.txt`). No se ha contado HST en
≤0,5 r_h en V.

**Ancla.** ACS Globular Cluster Survey, NGC 6205 (Sarajedini et al. 2007;
el `.zpt` de MAST de #614 y #617, 26 MB, fuera del repo). Completitud:
Anderson et al. 2008 (AJ 135, 2055), §6.2: «the completeness is essentially
100% above the SGB throughout almost all the clusters»; §6.3, NGC 5272 (M3,
densidad central como M13): «almost 100% for the brighter stars in the core,
but fainter stars are lost there». No hay tabla numérica: es cualitativa, y
por eso hay puerta de datos (abajo). V 17-19 es SGB y turnoff, no la cola
débil. Los saturados en las largas se miden en la corta (§5.4, §8.1).

**Celdas** (alcance: solo estas; el resto del cúmulo no se juzga aquí).
Anillos del arnés, anulares: **0-0,25 r_h** (0-25,4″) y **0,25-0,5 r_h**
(25,4-50,7″) del centro de Harris, dentro de la huella ACS de #617 (celdas de
4″ con ≥ 3 HST y sus 8 vecinas, sin mirar Gaia). Tramos: los bordes de bin
del arnés, **V 17,07-18,07** y **18,07-19,07** («17-18» y «18-19» del
ticket). Cuatro celdas.

**Medidas** (`scripts/spike_657_nucleo.js`, alineado de #614 y huella de
#617 sin cambios):
- N_HST: estrellas del `.zpt` con `Vground` en el tramo, en la celda.
  Miembros y campo: el campo no se resta. Cota por arriba: 1,52 estrellas en
  todo 0-0,5 r_h (fixture, G 17-18,5 en 700-863″, que aún lleva miembros;
  `modelo_657.txt`), frente a `num` ≥ 360 por celda. Se desprecia.
- `num`: Σ subceldas de 1″ de la huella dentro del anillo de
  `pob.sigma(r)` × Σ `pob.estrellasPorBin` de los bins del tramo (producción,
  leído; ADR 0008). Sin `c`: es la pregunta.
- **R = N_HST / `num`**, σ de Poisson de N_HST (`num` es el modelo, sin
  error).

**Puertas** (si una falla: «no concluye», con el motivo):
1. Cobertura: fracción del anillo dentro de la huella ≥ 0,90 en los dos
   anillos (el hueco entre chips de ACS cruza el centro).
2. Completitud de HST, con datos: de las filas de Gaia 5/6p + BP−RP
   (`recuperada` de #619) con G 16-18 en el anillo ∩ huella, ≥ 95 % tienen
   estrella HST a ≤ 0,4″ (el radio de cruce de #614). Por qué 0,95: una
   pérdida de HST de ≤ 5 % baja R ≤ 5 %, un cuarto de la distancia de 1 al
   borde 0,80; con más pérdida, el déficit de HST y el de `num` se mezclan.
   Es una cota floja (Gaia ve las aisladas), declarada: no prueba que HST no
   pierda las que Gaia tampoco ve. **Solo cubre V 17-18**: G 16-18 ≈ V 16-18
   (G − V ≈ 0 en el ajuste de #614), y el fixture se pidió hasta G 18,5, así
   que no hay Gaia para V 18-19. En V 18-19 la completitud descansa solo en
   Anderson §6.2-6.3 (cualitativo).
3. Potencia: `num` ≥ 32 en cada celda. Con `num` ×0,5 son 16 estrellas,
   σ = 0,125, y el caso malo queda a ≥ 4σ de 1 (con `num` = 8 quedaría a
   2σ, justo en el listón; 32 da margen de un factor 2 en σ).

**Regla** (`salida657`, `scripts/exceso_617.js`; por celda, la de #617:
banda **[0,80; 1,25]** y 2σ):

| resultado | salida (tabla del punto 4 de «Alcance») |
|---|---|
| alguna celda **de V 17-18** con R < 0,80 y a más de 2σ de 1 | **`num` sobra** |
| solo sobran celdas de V 18-19 | **no concluye** (completitud: sin puerta de datos en 18-19, «HST incompleto» da el mismo signo) |
| ninguna sobra y alguna con R > 1,25 a más de 2σ | **no concluye** (signo contrario a todas las hipótesis) |
| las cuatro dentro de la banda o a ≤ 2σ de 1 | **`num` cuadra** |
| alguna puerta falla | **no concluye** |

Los dos «no concluye» nuevos (solo 18-19, signo contrario) amplían los
motivos de la fila 3 de «Alcance» (cobertura, completitud, potencia). El
dominio que dan es el mismo: r ≥ 0,5 r_h.

**Caso malo** (`num` ×0,5): R = 0,5 en las cuatro celdas, a 13,4-37,8σ de 1
con los `num` del anillo entero (`modelo_657.txt`), y fuera de la banda.
La regla lo da como «sobra» (`test_exceso_617.js`). El caso bueno (R = 1)
no puede salir «sobra»: está dentro de la banda.

**Por qué la banda de #617.** Cubre el sistemático de banda de un
desplazamiento de ±0,1 mag entre `Vground` y la V de la LF: `num` de V
17,07-18,07 pasa a 0,827-1,243 y el de 18,07-19,07 a 0,924-1,079
(`modelo_657.txt`). La banda de #617 decía «≲ 15 %»; en 17-18 la LF de la
subgigante da hasta 24 %, que aún cabe en [0,80; 1,25]. Un desplazamiento
mayor que 0,1 mag sí podría sacar 17-18 de la banda; por eso se lee también
el signo de abajo.

**Potencia en el rango libre, grados de libertad, forma.** No se ajusta
ningún parámetro: no hay rango libre, ni g.l. que restar. El único
sistemático, δ = ±0,1 mag, lleva el caso malo de V 17-18 a 0,5 × 0,827 =
0,41 y 0,5 × 1,243 = 0,62: los dos fuera de la banda y a más de 2σ. La prueba es de
amplitud por celda, no de forma; el gradiente (0-0,25 frente a 0,25-0,5) se
lee sin voto.

**Signo predicho por hipótesis** (R por celda, antes de contar):

| hipótesis | 0-0,25, 17-18 | 0-0,25, 18-19 | 0,25-0,5, 17-18 | 0,25-0,5, 18-19 |
|---|---|---|---|---|
| déficit del catálogo (`num` vale) | ≈ 1 | ≈ 1 | ≈ 1 | ≈ 1 |
| `num` sobra por el perfil de Trager | ≈ 0,3 | < 1 | ≈ 0,5 | ≈ 0,45 |
| `num` sobra por la LF | < 1, igual en los dos anillos | idem | idem | idem |
| HST incompleto en el centro | < 1 | más bajo que 17-18 | ≈ 1 | ≈ 1 |

R > 1 no lo predice ninguna. «HST incompleto» y «`num` sobra» tienen el
mismo signo: en V 17-18 las separa la puerta 2; en V 18-19 no hay con qué, y
por eso un «sobra» solo de 18-19 no concluye. Si sale «sobra», el reparto entre perfil y LF
se lee de este patrón sin voto, y la corrección con el ancla HST (salida 2 de
«Alcance») se hace con su propio prerregistro en esta misma historia, antes
de tocar nada.

Riesgo residual, declarado: en V 18-19, una pérdida de HST podría tapar un
`num` que se queda corto (R > 1) y dejarlo en «cuadra». Ninguna hipótesis
predice R > 1.

**Prohibido** (ticket): tocar `c(m, r)`, mover listones o puertas tras
contar, abrir otra hija si no concluye.

**Revisión del prerregistro** (subagente con contexto limpio, antes de
contar). Primera pasada sobre `85cfb27`, con cinco huecos, cerrados en
`4d84128`: (1) la puerta de completitud no cubría V 18-19, y ahora «sobra»
solo vota en V 17-18; (2) no constaba de dónde salían 0,95 y 32; (3) la cifra
2 628/2 629 de #614 son las filas marcadas; (4) faltaba citar
`amplitud_636.txt`; (5) faltaban el caso malo en δ = ±0,1 y los motivos
nuevos de la fila 3. La segunda pasada, sobre `4d84128`, no encontró huecos.
Sus dos notas menores se aplicaron: el riesgo residual de arriba y un
`assert` del orden de los tramos en el spike.

### Resultado (`simulador_ocular/docs/validacion/nucleo_657.txt`)

Para reproducir, desde la raíz: `node scripts/spike_657_nucleo.js
ruta/hlsp_acsggct_hst_acs-wfc_ngc6205_r.rdviq.cal.adj.zpt >
simulador_ocular/docs/validacion/nucleo_657.txt`. El `.zpt` es el de #614
(152 392 estrellas, alineado dx = −0,193″, dy = −0,143″, igual que entonces).

| puerta | 0-0,25 r_h | 0,25-0,5 r_h | listón |
|---|---|---|---|
| cobertura de la huella ACS | 100,0 % | 100,0 % | ≥ 90 %: pasa |
| cruce Gaia 5/6p + BP−RP, G 16-18, con HST a ≤ 0,4″ | 39 / 39 | 155 / 155 | ≥ 95 %: pasa |
| `num` mínimo de la celda | 360,6 | 739,3 | ≥ 32: pasa |

| celda | N_HST | `num` | R = N_HST / `num` | regla |
|---|---|---|---|---|
| 0-0,25 r_h, V 17,07-18,07 | 395 | 360,6 | **1,096 ± 0,055** | dentro |
| 0-0,25 r_h, V 18,07-19,07 | 1 481 | 1 393,3 | **1,063 ± 0,028** | dentro |
| 0,25-0,5 r_h, V 17,07-18,07 | 667 | 739,3 | **0,902 ± 0,035** | dentro |
| 0,25-0,5 r_h, V 18,07-19,07 | 2 683 | 2 857,0 | **0,939 ± 0,018** | dentro |

**Salida: `num` cuadra.** Las cuatro celdas caen dentro de [0,80; 1,25]
y pasan las tres puertas. Según el punto 4 de «Alcance», el déficit de #636
es del catálogo, no del modelo de densidad. **El dominio del veredicto
empieza en r ≥ 0,5 r_h**: 0-0,25 y 0,25-0,5 r_h pasan a límite declarado
(ver «Límites declarados»), y en ellos producción sigue con el ADR 0012.

**Lectura (sin voto).**
- El patrón es el de «déficit del catálogo»: R ≈ 1 en las cuatro celdas.
  Ni sale el ≈ 0,3 / 0,5 que daría el perfil, ni baja más V 18-19 que
  V 17-18 en el centro, que es lo que daría HST incompleto.
- Hay un gradiente leve y de signo contrario al de #636: R está algo por
  encima de 1 en 0-0,25 (+1,7σ y +2,3σ) y algo por debajo en 0,25-0,5
  (−2,8σ y −3,4σ). Todo cae dentro de la banda, que cubre ±0,1 mag de
  sistemático de banda. Con el obs/mod de #636 (0,31 y 0,54, con `c`), lo
  que falta en ≤0,5 r_h es que Gaia trae en el núcleo menos filas de las
  que `c` da por recuperadas. `c` está congelada («Alcance», punto 2), y
  aquí no se toca.
- Los anillos salen en 25,3″ (0,25 × 101,4″ = 25,35″) y no en los 25,4″
  que redondeó el prerregistro. Es el mismo borde del arnés; no cambia
  nada.

**Lo que no hace** (ticket): no toca `c(m, r)`, no mueve listones, no abre
otra hija.

### Completitud de HST en el núcleo (enmienda, 2026-12-02, escrita ANTES de contar recuperadas)

**Por qué.** El ancla del ticket («la completitud de la ACS en V 17-19 es ~1
o tiene corrección publicada») quedó parcial: en V 18-19 solo había apoyo
cualitativo (Anderson et al. 2008, §6.2-6.3). El equipo del ACS GCS
(Sarajedini) ha mandado sus tests de estrellas artificiales de NGC 6205
(`NGC6205.M13/final/ARTS` del tar `n6093_to_n6341_ARTS.tar.gz`, fuera del
repo, unos 190 MB). Esta enmienda mide con ellos la completitud de las cuatro
celdas. **No cambia el veredicto de #657** («`num` cuadra», prerregistrado y
medido arriba). Solo decide si el ancla pasa de parcial a cumplida.

**Lo ya visto** (ADR 0005): todo lo anterior, incluido `nucleo_657.txt` (R
por celda). Del fichero de estrellas artificiales, solo el diseño: formato,
calibración, posiciones y estrellas inyectadas por celda
(`node scripts/spike_657_nucleo.js ruta/ngc6205.zpt --arts ruta/ARTS >
simulador_ocular/docs/validacion/completitud_657_diseno.txt`, la parte
desde «══»). No se ha contado ninguna recuperada.

**Datos y método** (Anderson et al. 2008, §6; Paust et al. 2010 para f por
magnitud y radio):
- `NGC6205A.INPUT`: 99 999 estrellas inyectadas, con x, y y magnitudes
  instrumentales F606W y F814W. `NGC6205A.XYVIQ`: la salida, fila a fila;
  sin encontrar, x = 0.
- **Recuperada** (Milone et al. 2012, §2.2): salida a < 0,5 px de la
  entrada, y F606W y F814W a < 0,75 mag de la entrada. La cuenta de HST de
  #657 no aplica cortes de calidad, así que aquí tampoco (la guía del equipo
  pide los mismos cortes en las dos).
- **V de entrada**: la calibración del propio fichero,
  Vground = a + b·v + c·(v − i), ajustada en las salidas encontradas de V
  16,5-19,5 (`.cal.zpt`) y aplicada a la entrada. La ventana es la de las
  celdas (17,07-19,07) con medio magnitud de margen a cada lado, para que el
  borde de la calibración no caiga en un tramo. Diseño: rms 0,011 mag, diez
  veces por debajo del sistemático de banda de ±0,1 mag.
- **Posición**: ajuste afín de píxel a plano alineado con las 152 392
  estrellas reales del `.zpt` (rms 0,009″ y 0,006″). Mismo marco: el centro
  del núcleo artificial de `INPUT.sm`, el píxel (3000, 3000), cae a 2,1″ del
  centro de Harris.
- **Celdas**: las cuatro de #657 (anillos del arnés ∩ huella ACS, tramos
  17,07-18,07 y 18,07-19,07), por la V y la posición **de entrada**.
- **Ponderación** (cierra el hueco 1 de la revisión): las artificiales
  llevan LF plana en F606W y densidad uniforme en el núcleo (`INPUT.sm`,
  RCOR = 1 000 px; Milone et al. 2012). Las reales se concentran hacia el
  centro y hacia lo débil, así que un f sin ponderar saldría alto frente a la
  cuenta real. Cada celda se parte en 12 subceldas: 3 anillos de igual área
  × 4 tramos de 0,25 mag, el bin de la LF de producción. f de la celda =
  Σ w_j f_j / Σ w_j, con w_j las estrellas HST reales de la subcelda y f_j =
  recuperadas / inyectadas. σ binomial propagada. El f sin ponderar se da sin
  voto.

**Regla** (`puertaCompletitud` y `fPonderada`, `scripts/exceso_617.js`),
por celda:
- **pasa** si f ≥ 0,95;
- **no pasa** si f + 2σ₉₅ < 0,95, con σ₉₅ la σ de la celda si todas sus
  subceldas tuvieran f = 0,95 (el contraste contra el listón; la σ de Wald
  vale 0 en una subcelda con f_j = 1 y daría «no pasa» de más). La σ
  observada se da sin voto;
- **no concluye** si cae entre las dos, si la celda no tiene potencia
  (σ con f = 0,80 en todas sus subceldas > 0,075, es decir, el caso malo no
  quedaría a 2σ de 0,95), o si una subcelda con estrellas HST no tiene
  inyectadas.

Global: un «no pasa» manda, después un «no concluye». El 0,95 es el de la
puerta 2 de #657 (una pérdida de ≤ 5 % es un cuarto de la distancia de 1 al
borde 0,80). El mínimo de potencia sale del caso malo, no se elige aparte
(sustituye al «≥ 30 inyectadas» de `88e8fdf`, que no tenía origen).

| resultado | ancla de completitud (V 17-19) | veredicto de #657 |
|---|---|---|
| pasa en las cuatro | **cumplida**; las celdas de V 18-19 ganan voto en `salida657` | se recalcula con las cuatro con voto: con los R de `nucleo_657.txt`, todas dentro, sigue «cuadra» |
| no concluye (ninguna «no pasa») | **sigue parcial**; se declara f por celda | sin cambios |
| no pasa en alguna | **no cumplida**: HST pierde estrellas ahí; se declara f por celda | sin cambios («cuadra», prerregistrado); R/f se da como lectura sin voto |

**Caso malo y potencia.** Caso malo: HST pierde un 20 % (f = 0,80), lo que
llevaría R al borde de la banda. Con la ponderación del diseño (39 a 145
inyectadas por subcelda), la σ de la celda con f = 0,80 es ≤ 0,020: 0,95 queda
a ≥ 7,5σ y el caso malo sale «no pasa». Entre 0,95 y 0,97, el ruido puede
dejar un f real bueno por debajo de 0,95; por eso esa franja da «no concluye»
y no «no pasa» (`completitud_657_diseno.txt`; `test_exceso_617.js`).

**Grados de libertad, forma, rango libre.** La calibración (3 parámetros)
y el ajuste afín (6) se fijan sobre la salida y las estrellas reales, sin
mirar qué se recupera, y no se restan g.l. de la cuenta. No hay parámetro
libre en la puerta. La prueba es de amplitud por celda.

**Signo predicho.** f ≤ 1 salvo mezclas, que el criterio de 0,75 mag deja
pasar como recuperadas: f > 1 no puede salir. Si HST pierde estrellas, f
baja más en 0-0,25 que en 0,25-0,5, y más en V 18-19 que en V 17-18
(Anderson §6.3, núcleo de M3: «fainter stars are lost there»). Si sale f < 1,
R/f > R: corregir por completitud **sube** R, nunca lo baja. «`num` sobra»
solo podría volverse más improbable. Si la forma sale al revés (f más bajo
fuera que dentro, o en V 17-18 que en V 18-19), se declara como lectura sin
voto: no cambia la puerta.

**Alcance.** Solo las cuatro celdas de #657. Fuera queda todo lo demás,
incluida la completitud de V > 19.

**Limitaciones declaradas.**
- Las estrellas artificiales se inyectaron con una LF plana en F606W, sobre
  la secuencia del cúmulo, y con densidad constante en el núcleo
  (Milone et al. 2012). La ponderación por subcelda lo corrige a primer
  orden. Dentro de una subcelda (≈ 8″ × 0,25 mag) queda un resto que no se
  corrige.
- El peso es la cuenta HST observada, que ya lleva su propia pérdida. Es la
  corrección habitual de primer orden. Con f ≥ 0,95, el error que deja es
  de segundo orden.
- La puerta mide si HST pierde estrellas que existen. No mide si las
  mezclas se cuentan como una (eso sube f).

**Prohibido.** Mover el 0,95, las celdas o el criterio de recuperación
después de contar. Tocar `c(m, r)`.

**Revisión del prerregistro** (subagente con contexto limpio, sin contar
recuperadas). Primera pasada sobre `88e8fdf`, con cuatro huecos cerrados en
`bff4e49`:
1. El peso dentro de la celda sesgaba f hacia arriba: ahora f se pondera
   con la cuenta HST real por subcelda.
2. La franja 0,95-0,97 no tenía salida: ahora es «no concluye».
3. El «≥ 30» y la ventana de calibración no tenían origen: el 30 se cambia
   por la potencia derivada del caso malo y la ventana queda justificada.
4. La forma predicha no tenía consecuencia: queda como lectura sin voto.

La segunda pasada, sobre `bff4e49`, encontró uno leve. La σ de Wald vale 0 en
una subcelda con f_j = 1, así que «no pasa» salía de más. Se cierra en el
commit siguiente con σ₉₅. La tercera pasada, sobre `9d728d7`, no encontró
huecos: el prerregistro quedó congelado ahí.

### Resultado de la completitud (`simulador_ocular/docs/validacion/completitud_657.txt`)

Para reproducir, desde la raíz: `node scripts/spike_657_nucleo.js
ruta/ngc6205.zpt --arts ruta/NGC6205.M13/final/ARTS --medir`, la parte desde
«══».

| celda | inyectadas | f ponderada | sin ponderar (sin voto) | regla |
|---|---|---|---|---|
| 0-0,25 r_h, V 17,07-18,07 | 627 | **0,956 ± 0,011** | 0,968 | pasa |
| 0-0,25 r_h, V 18,07-19,07 | 611 | **0,979 ± 0,006** | 0,975 | pasa |
| 0,25-0,5 r_h, V 17,07-18,07 | 1 963 | **0,989 ± 0,003** | 0,991 | pasa |
| 0,25-0,5 r_h, V 18,07-19,07 | 1 846 | **0,985 ± 0,003** | 0,987 | pasa |

**La puerta pasa en las cuatro celdas.** Según la tabla prerregistrada:
- **El ancla de completitud de V 17-19 queda cumplida**: HST recupera ≥ 95 %
  de las estrellas de V 17-19 en ≤ 0,5 r_h.
- Las celdas de V 18-19 ganan voto en `salida657`, que con las cuatro
  votando da **«`num` cuadra»**, el mismo veredicto que antes. El dominio
  sigue siendo r ≥ 0,5 r_h.

**Lectura (sin voto).**
- R/f: 1,146, 1,086, 0,912 y 0,953. Las cuatro siguen dentro de [0,80; 1,25].
  Corregir por completitud sube R, como se predijo.
- La forma radial sale como se predijo: f es más bajo en 0-0,25 que en
  0,25-0,5. En magnitud sale **al revés** en el centro: V 17-18 (0,956) queda
  por debajo de V 18-19 (0,979). Una explicación posible, sin comprobar: la
  saturación de las exposiciones largas empieza hacia la magnitud
  instrumental −13,75 (Anderson et al. 2008, §6.2), unos V ≈ 18 con la
  calibración del diseño. Las más brillantes se miden en la corta, que tiene
  menos señal en el fondo del núcleo.
- La ponderación baja f en la celda central de V 17-18 (0,968 sin ponderar
  frente a 0,956 ponderada), en el sentido que señaló la revisión. En las
  demás mueve ≤ 0,004.

## Qué sustituye del ADR 0012

Si se implementa (b):

- **(A), entera.** Fuera el sorteo Bernoulli de las catalogadas: el blending
  sale de las posiciones, de forma determinista.
- **`Δmag`** (`CFG.dmagCrowd`) sale.
- **`aCrowd` y `θ_sep` como ley** salen para el catálogo. `θ_sep` sobrevive
  solo como tamaño de celda de los tests.
- **(B)** se conserva como esquema numérico, con dominio local `θ_R/M`. El
  número de pasadas deja de ser 5: se repite hasta que ninguna estrella cambia
  (§0 quinquies).
- **El reparto `(1−a)·F` al velo** sale. El velo lleva `(1 − c)`, no `(1 − a)`; con
  DR4, ni eso: lleva toda la luz de V > 18,07 (§0 sexies, propuesto; no pasó).

## Parámetros

| parámetro | entra/sale | ancla |
|---|---|---|
| `Δmag = 0,75` | sale | sin ancla (ADR 0012 ya lo declaraba) |
| `thetaSepRadios = 1` como ley de mezcla | sale | tenía ancla (Rayleigh); lo sustituye el umbral de valle sobre la PSF |
| sorteo Bernoulli `C.sorteo` | sale | sin parámetro |
| umbral de resolución de la imagen sumada (profundidad de valle, o `aum·sep` del ojo) | entra | **Rayleigh, valle 0,265** (ADR 0040), el ancla de `θ_sep`. Descartados: Sparrow 1916 (valle 0) y `resolucionDoble` (`aum·sep ≥ 300″`, sin ancla) |
| forma de la PSF del pico | entra | `radioImagenEstelar` (Airy ⊕ seeing), ya anclado |
| escala del fondo local `θ_R/M` | entra | Riccò, la de H2c (ya calibrada) |
| `completitud` en el velo (`gaiaM50`, `gaiaAncho`) | entra en el velo | los existentes de `CFG`; su ancla no se revisa aquí |
| `gaiaCrowdingK = 75` con `gaiaFwhmAs = 0,6″` en `completitud` (#595) | entra en el velo y en las sintéticas | Fabricius et al. 2021, Tabla A.1 (Gaia EDR3 contra HST en 24 globulares sin M13): sesgo −0,4 puntos. Ver «Completitud del núcleo con medida externa» |
| criterio de fila mezclada (#611): no cumple `ruwe < 1,4` y `ipd_frac_multi_peak ≤ 2` y `ipd_gof_harmonic_amplitude < 0,1`; sin `ruwe`, también | **ya no entra en el arnés**: el peso `c(m, r)` de #611 se retiró en #621, que cuenta como catálogo solo las filas 5/6p + BP−RP; el predicado queda para `control_621.js` (control del ajuste G − V), **no** en producción | Fabricius et al. 2021, §3.3 (filtro de la muestra de QSO; el artículo es el de `gaiaCrowdingK`, la Tabla A.1 no lo aplica). Ver «Filas mezcladas del núcleo» y «Mezclas o completitud baja (#614)» |
| criterio de recuento (#621): fila con astrometría 5/6p (`ruwe` no nulo) y BP−RP | entra en el arnés (solo esas filas son catálogo; el resto va por `(1 − c)`); **no** en producción todavía | lo que cuenta la Tabla A.1 de Fabricius et al. 2021: hipótesis de #619, control en M13 (#619), NGC 6752 y M30 (#621). Ver «`c` y el catálogo cuentan lo mismo» |
| corte de la consulta `G_c` en `completitud(m, r, G_c)` (#594) | entra en el velo, **no** en las sintéticas | lo pedido: `magQ` en producción (`estrellas.corte`), G ≤ 18,50 en el fixture; G − V del color sintético del bin (Riello et al. 2021). Ver «Corte de la consulta» |
| G→V con BP−RP | entra (prerrequisito) | Gaia EDR3, doc. CU5, tabla 5.7 (σ = 0,03 mag) |
| `mCutGeneracion = 18` como corte de `V1`/`V2` | entra en el velo | el existente de `CFG` (profundidad de la realización sintética); ancla no revisada aquí |
| `pasadasPuntoFijo = 5` | se queda para el fondo radial; con el local, sale | ADR 0012 (B), medido en `punto_fijo.md`. Con el fondo local, 5 pasadas dejan alguna estrella por cambiar en el 11 % de los campos de juguete (`juguete_591_dr4.txt`): se repite hasta que ninguna cambia, con tope 60 |
| listón de la pregunta 5 (p95 < 0,1 mag) | **sale** (§0 quinquies) | sin ancla; queda como dato informativo |
| listón de T (0,30 %) | solo del spike (§0 quinquies) | p95 de 200 campos sanos del modelo (`juguete_591.txt`); no mide el ojo y no entra en el modelo |
| banda [1/1,1; 1/0,9] del velo contra Hubble, y ±0,04 mag del cero de la V | solo del spike (§0 sexies) | la deriva del 10 % de §0 ter; el cero, medido en M13 con V 16,5-18 (`reparto_590_diseno.txt`) |
| PSF gaussiana FWHM 0,84 θ (micro-casos) | solo del spike | razón FWHM/radio del primer anillo de Airy (1,03/1,22); atajo declarado |

Ninguna cifra de estrellas dibujadas se usa en este ADR a favor ni en contra.

## Límites declarados

- **Con DR4, al velo de M13 le sobra luz (#590, §0 sexies).** En 0,5-1 r_h y V
  18,07-21,82, Hubble / modelo = 0,864 en luz y 0,907 en grano. La luz de 0,5-8 r_h
  da `q` 0,943 (2σ 0,051). Causa sin medir. Por la regla de parada, no se abre otra
  hija de atribución.
- **Déficit de flujo de M13 en 1-4 r_h (#615).** La conservación de ≤2
  (0,914) y la total (0,944) siguen sin pasar. En ≤2 el mayor término
  (14,07-16,07) no es muestreo, y la regla prerregistrada lo da por la
  rama horizontal: la LF de PARSEC la pone en un pico en V ≈ 14,7-14,9 y
  en el fixture hay azules hasta V ≈ 17 (`fusion_blending_615.txt`). El
  veredicto pasa justo (36 azules contra un mínimo de 33) y ≤4 no lo
  confirma. No se corrige aquí porque la LF es un fichero generado común a todos los
  globulares. En ≤4 el déficit son gigantes (F o/m 0,614, p2 0,045,
  marginal): la regla no distingue muestreo de pérdida real por debajo de
  ~40 % en un anillo. El exceso de rojas de 16,07-17,07 (8-13 %) queda sin
  atribuir. Por la regla de parada, no se abre otra hija de atribución.
- **Núcleo de M13, r < 0,5 r_h (#657).** El veredicto vale para r ≥ 0,5 r_h.
  En 0-0,25 y 0,25-0,5 r_h, `num` cuadra con HST (R 0,90-1,10,
  `nucleo_657.txt`), con la completitud de HST medida con las estrellas
  artificiales del equipo (f ≥ 0,956, `completitud_657.txt`). El déficit de
  #636 es del catálogo de Gaia, no del modelo. Ahí producción sigue con el
  ADR 0012. Por la regla de parada, no
  se abre otra hija.
- El fixture no trae los pares más cerrados que 0,6″ (FWHM de Gaia). Lo
  fundido sobre el catálogo se queda corto en el núcleo.
- La PSF de los micro-casos es gaussiana (FWHM 0,84 θ). Su valle a 1 θ (26,6 %)
  reproduce Rayleigh. Con Airy ⊕ seeing se moverán las separaciones umbral; la
  conclusión del criterio 2 no depende de la PSF.
- La pregunta 5 usa el `m_res` de producción para clasificar «no resuelta».
  Con el velo `V1` el `m_res` cambia algo.
- Un solo cúmulo y un solo equipo. Generalizar es trabajo de la implementación.
- ~~La parte sintética de la partición no se ha prototipado.~~ Prototipada en
  #577: las sintéticas entran en la suma y `V1`/`V2` llevan solo
  `m_k > mCutGeneracion`. Con `--banda G` las sintéticas siguen en V.
- La decisión de la pregunta 5 («local») descansa en un solo anillo (0,111
  contra 0,1). El anillo 0,25-0,5 r_h no tiene celdas a esa escala. Desde
  §0 quinquies la razón es la literatura, no ese anillo.
- La pregunta 6 se cierra por eliminación del polvo, no con una fuente
  positiva.
- El FoF es código nuevo. El bucle de `harness_crowding_k.js:99` pregunta, para
  cada estrella, si tiene vecina, pero no construye grupos transitivos, así que
  no servía para agrupar. Las definiciones de anillo sí se reutilizan.
- Los micro-casos cuentan picos de configuraciones sintéticas, no estrellas
  dibujadas del catálogo. La conclusión de la pregunta 2 no se apoya en ese
  número, sino en la conservación, la forma y la posición.

## Guardianes que la implementación tendrá que reescribir

`grep -lE "aCrowd|sorteo\(|S1campo|S2campo|Fdibujado|dmagCrowd|estrellasCumulo|pasadasPuntoFijo" scripts/*.js`:

- Tests: `test_crowding_psolo`, `test_conservacion_sorteo` (pasa a conservación
  por celda), `test_cumulo_render`, `test_cumulos`, `test_grano_sbf`,
  `test_sbf_momentos`, `test_halo_v7_e1`/`e2`/`e4`, `test_cola_glow_rt`,
  `test_halo_exterior_lineal`, `test_censo_crumey`,
  `test_veredicto_rotura_nucleo`.
- Matrices y arneses: `matriz_m13`, `veredicto_rotura_nucleo`,
  `harness_atenuacion_bernoulli`, `harness_thetasep`, `harness_punto_fijo`,
  `harness_crowding_k`, `harness_doble_conteo_cola`, `harness_halo_v7`,
  `harness_grano_sbf`, `harness_mres_vs_schaefer`,
  `harness_tres_modelos_mres`, `harness_censo_crumey`.
