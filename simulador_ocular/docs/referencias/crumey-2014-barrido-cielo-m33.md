# Crumey 2014: el barrido de cielo de M33, contra fuentes primarias

Fecha: 2026-12-22. Ticket #346.

**Pregunta.** ¿Por qué el paper da un recorrido de 0,25′ (18,5–18,75′) al barrer el cielo de 21 a 22 y nuestro arnés da 0,80′ sobre la misma tabla?

**Veredicto.** Explicado en parte. El método es el nuestro (tangencia, F recalculado en cada cielo). Los datos no: Crumey pasa de B a V con el color **por región** de la Tabla 4 (0,59 / 0,57 / 0,50), no con 0,55 fijo, y no dibuja la fila 23,30. Con sus 16 puntos leídos de la Fig. 12 salen F = 1,378, 18,7′, 22,43 y un recorrido de 0,23–0,32′. Con la tabla a precisión completa y su color salen 0,79′: el recorrido está mal condicionado (0,01 mag en un punto lo lleva de 0,79′ a 0,2′ o a 2,5′), así que el 0,25′ exacto **no está reproducido** desde la tabla.

Fuentes primarias usadas:

- Crumey 2014, fuente TeX de arXiv:1405.4209 (`HumanContrastThreshold.tex`, líneas citadas como «TeX L…») y su `Fig12.pdf` (vectorial).
- de Vaucouleurs 1959, ApJ 130, 728: escaneo de ADS (`articles.adsabs.harvard.edu/pdf/1959ApJ...130..728D`), leído como imagen, págs. 732–737.

Convención: **[fuente]** = lo dice la fuente. **[deduzco]** = lo deduzco yo.

## 1. Qué hizo Crumey con M33

**[fuente]** Datos (TeX L553):

> «Tables 2 and 4 of \citet{devaucouleurs33} give the galaxy's total magnitude as 5.8 […] The data give an equivalent circular radius of 25.3 arcmin, but this is to an isophote 25.3 mag arcsec⁻², fainter than the eye can detect.»

**[fuente]** Curva y criterio (TeX L555):

> «Data points show the enclosed area and average surface brightness for successive isophotes of M33 (with an interpolated curve, dashed) as well as the threshold curve Eq. \ref{bcurve} (curve A, solid) for a background µsky=21.83 mag arcsec⁻² and F=1.378, the latter parameter having been chosen so that the two curves are just touching, i.e. the target is at threshold. […] The co-ordinates of the intersection point give the visible size and brightness of the galaxy: equivalent circular radius 18.7 arcmin, surface brightness 22.43 mag arcsec⁻², magnitude 5.93. The Ricco asymptote is a line of constant magnitude 6.59 […] while the horizontal asymptote shows a large-target limit 24.59 mag arcsec⁻².»

Lo que el texto fija:

- **[fuente]** Puntos tabulados: área encerrada y brillo medio de isofotas sucesivas.
- **[fuente]** Curva «interpolated». No dice con qué método.
- **[fuente]** Radio visible = punto de **tangencia** («just touching»). F es el parámetro que se ajusta para lograrla.
- **[fuente]** No hay tabla de M33 en el paper. Solo el resultado y la figura.

Lo que el texto no dice y sale de la figura y de la tabla original:

- **[deduzco] Color por región, no 0,55 fijo.** La Fig. 12 trae 16 marcadores de M33. Leídos del PDF vectorial y comparados con `m(r) + 2,5·log10(3600·A)` de la Tabla 2, el B−V implícito es 0,591–0,595 en las cinco filas 21,30–22,30; 0,571–0,581 en 22,55–23,05; 0,501–0,516 en 23,55–25,80. La Tabla 4 de de Vaucouleurs (pág. 737) da ⟨B−V⟩ = +0,59 (B < 22,4), +0,57 (22,4–23,4), +0,50 (> 23,4), media +0,55. Coincide región a región.
- **[deduzco] El propio texto lo confirma.** «Isophote 25.3» con radio 25,3′: la última isofota fiable de la Tabla 2 es B = 25,80 con A = 2016 (r = 25,33′). 25,80 − 0,50 = 25,30. Y «total magnitude 5.8»: m(r) = 6,30 − 0,50 = 5,80. Con 0,55 saldrían 25,25 y 5,75.
- **[deduzco] Falta la fila 23,30.** La figura tiene 16 puntos, la tabla 17 filas. No hay marcador en log A = 2,713. Es la fila cuyo m(r) está mal impreso (sección 3). Motivo probable, no declarado por Crumey.
- **[deduzco] Interpolador no identificado.** La curva discontinua es una polilínea de 180 vértices que pasa por los 16 puntos (desvío ≤ 0,004 mag). Frente a PCHIP y a spline cúbico natural por esos puntos: rms 0,0035 en ambos. Lineal: 0,0042. La cuantización de la figura (rejilla de 0,8 px = 0,011 mag) no deja separarlos.

Calibración de mi lectura de la figura: la curva A leída queda 0,012–0,018 mag por encima de `muLimite(21,83; F = 1,378)` del arnés en todo el eje. Resto 0,016 a los puntos. Es un ajuste mío, no un dato de la fuente.

## 2. Qué dice del barrido de cielo

**[fuente]** Texto literal (TeX L563):

> «The same procedure can be repeated for different values of the surrounding sky background µsky […]. Visibility at F=2 is found to require µsky=22.63 mag arcsec⁻², darker than the natural sky. For 21 ≤ µsky ≤ 22 mag arcsec⁻², F ≈ 0.5482µsky − 10.585 (maximum error 0.02). As µsky increases within this range the meeting point of the curves moves very little (slowly upwards), so that for all µsky the visible target has total magnitude 5.9 while the required stellar limit falls slowly from 6.67 to 6.57 mag. The visible radius and surface brightness hardly change as darkness increases within the stated range (18.5–18.75 arcmin, 22.41–22.44 mag arcsec⁻²); both differ substantially from the figures measured to the 25.3 mag arcsec⁻² isophote, and instead refer to an (interpolated) isophotal limit 23.71–23.75 mag arcsec⁻².»

Respuestas:

- **[fuente]** El 18,5–18,75′ está tal cual.
- **[fuente]** F se **recalcula** en cada cielo: «the same procedure», y la recta da F en función de µsky.
- **[fuente]** La afirmación es sobre radio **y** brillo de borde, con cuatro intervalos: radio, brillo medio, isofota límite, límite estelar.
- **[fuente]** El paper no da el radio en cada cielo. Solo los extremos del intervalo. No dice a qué cielo corresponde cada extremo; «slowly upwards» indica que crece con la oscuridad.
- **[deduzco]** El 0,25′ es una resta nuestra de dos cifras redondeadas a 0,05′ o 0,25′. El paper no escribe «0,25».

Nuestra nota (`crumey-2014-halo-dso.md` §2.2–2.4):

- Transcribe bien todas las cifras: 21,83; 1,378; 18,7′; 22,43; 5,93; 6,59; 24,59; 18,5–18,75′; 22,41–22,44; 23,71–23,75; la recta; 22,63.
- **Error 1.** En la tabla de §2.2 pone «Isofota límite 23,71–23,75» en la columna de cielo 21,83. En el paper ese intervalo es del barrido 21–22, no de 21,83.
- **Error 2 (de omisión).** No dice que las isofotas 25,3 y 23,71–23,75 son V obtenidas con B−V = 0,50. En la tabla de de Vaucouleurs son B = 25,80 y B ≈ 24,21–24,25.
- **Omisión.** No recoge «maximum error 0.02» de la recta ni el límite estelar 6,67 → 6,57.
- **Errata.** Línea 39: «isótopa» por «isofota».

## 3. Cotejo de la Tabla 2 con el CSV

El escaneo es legible. Tabla 2, pág. 734 («Integrated Luminosities», área A «in square minutes of arc»).

**[fuente]** Columnas B, A y m(r), fila a fila, frente a `isofotas_m33_devaucouleurs1959.csv`:

| B | A escaneo | A CSV | m(r) escaneo | m(r) CSV | |
|---|---|---|---|---|---|
| 21,30 | 10,3 | 10,3 | 9,55 | 9,55 | coincide |
| 21,55 | 29,3 | 29,3 | 8,69 | 8,69 | coincide |
| 21,80 | 58,0 | 58 | 8,14 | 8,14 | coincide |
| 22,05 | 83,3 | 83,3 | 7,87 | 7,87 | coincide |
| 22,30 | 129,0 | 129 | 7,58 | 7,58 | coincide |
| 22,55 | 196,4 | 196,4 | 7,31 | 7,31 | coincide |
| 22,80 | 304,5 | 304,5 | 7,04₅ | 7,045 | coincide |
| 23,05 | 398,8 | 398,8 | 6,89 | 6,89 | coincide |
| 23,30 | 516,8 | 516,8 | **7,75₅** | 6,755 | difiere: ver abajo |
| 23,55 | 679,5 | 679,5 | 6,63 | 6,63 | coincide |
| 23,80 | 836 | 836 | 6,54 | 6,54 | coincide |
| 24,05 | 969 | 969 | 6,48₅ | 6,485 | coincide |
| 24,30 | 1151 | 1151 | 6,42₅ | 6,425 | coincide |
| 24,55 | 1296 | 1296 | 6,39 | 6,39 | coincide |
| 24,80 | 1463 | 1463 | 6,36 | 6,36 | coincide |
| 25,30 | 1766 | 1766 | 6,32 | 6,32 | coincide |
| 25,80 | 2016 | 2016 | 6,30 | 6,30 | coincide |

- **[fuente]** La Tabla 2 tiene dos filas más que el CSV no lleva: la nuclear (A = 4,2; m = 10,28) y la asintótica (m = 6,27).
- **Fila 23,30.** **[fuente]** El papel impreso dice 7,75₅. No es un fallo del OCR: es errata del original. El comentario del CSV («el OCR dice 7.755») atribuye mal el origen.
- **[deduzco]** 6,755 es la corrección correcta. La misma fila da k(r) = 0,640 y la tabla da m_T = 6,27: 6,27 − 2,5·log10(0,640) = 6,7545. Además ΣI·ΔA = 550,4 sobre 861 es 0,639.
- **B−V = 0,55.** **[fuente]** Tabla 4, pág. 737, fila «Mean»: ⟨B−V⟩ = +0,55 ± 0,02 (p.e.). También pág. 734: «the adopted mean color index of M33, (B − V) = +0.55». Es la **media** de tres regiones: A (B < 22,4) +0,59; B (22,4–23,4) +0,57; C (> 23,4) +0,50. Texto: «the nebula is redder near the center and bluer in the outlying regions».
- **[fuente]** El color se midió solo «within ±15′ of the declination of the nucleus» (pág. 735, §VI).

## 4. Reproducción numérica

Arnés usado como biblioteca (`muLimite`, `ojoDesnudo`, `interpolador`), sin modificarlo. Tangencia = máximo de F sobre log A, paso 0,0002–0,001. Toda esta sección es **[deduzco]**.

Fila de referencia del paper: F 1,378; 18,7′; 22,43; V 5,93; límite estelar 6,59; µ∞ 24,59. Barrido: 18,5–18,75′; 22,41–22,44; isofota 23,71–23,75; estelar 6,67 → 6,57.

| Datos · interpolador | F (21,83) | r (21,83) | µ̄ | V | estelar 21 → 22 | recorrido |
|---|---|---|---|---|---|---|
| CSV, 0,55 fijo, 17 filas · PCHIP (el arnés) | 1,432 | 18,93′ | 22,40 | 5,88 | 6,62 → 6,53 | 0,81′ |
| CSV, color por región, sin 23,30 · PCHIP | 1,368 | 18,93′ | 22,45 | 5,93 | 6,67 → 6,58 | 0,81′ |
| Igual, m(r) truncado a 2 decimales · PCHIP | 1,375 | 18,75′ | — | — | — | 0,56′ |
| 16 puntos de la Fig. 12 (−0,016) · PCHIP | **1,378** | **18,73′** | **22,43** | **5,93** | **6,67 → 6,57** | **0,32′** |
| 16 puntos de la Fig. 12 (−0,016) · spline natural | 1,380 | 18,61′ | 22,42 | 5,93 | 6,66 → 6,57 | 0,23′ |

Los cinco radios (cielo 21 / 21,25 / 21,5 / 21,75 / 22):

- Puntos de la figura · PCHIP: 18,46 / 18,55 / 18,63 / 18,71 / 18,78′. Isofota 23,71–23,76. µ∞ a 21,83: 24,59.
- Puntos de la figura · spline: 18,42 / 18,49 / 18,54 / 18,60 / 18,65′. Isofota 23,70–23,73.
- Tabla con color por región · PCHIP: 18,24 / 18,49 / 18,68 / 18,88 / 19,03′.

Lectura:

1. **El F queda explicado.** El 1,432 del arnés frente a 1,378 es el color: el arnés resta 0,55, Crumey 0,50 en la zona de tangencia. 0,05 mag son un factor 1,047 en F. Con el color por región sale 1,368–1,378. El límite estelar y la magnitud visible (5,93, no 5,88) también pasan a coincidir.
2. **El recorrido no depende del color.** Un desplazamiento constante en la zona de tangencia no mueve el punto: 0,81′ con 0,55 y con 0,50.
3. **El recorrido está mal condicionado.** Sobre la tabla con color por región, bajar **un** punto 0,01 mag da: fila 23,80 → 2,52′; fila 24,05 → 0,23′; fila 24,30 → 0,20′; fila 24,55 → 0,18′; fila 24,80 → 0,79′. Monte Carlo con ruido uniforme de ±0,4 px de la figura en los 16 puntos (2000 tiradas): mediana 0,44′, p5 0,14′, p95 3,41′.
4. **Los puntos de la figura no son la tabla exacta.** Difieren de mi reconstrucción entre −0,016 y −0,001 mag. Están redondeados a 0,8 px (0,011 mag; 0,008 dex). Esa diferencia basta para pasar de 0,79′ a 0,3′.
5. **Por tanto:** con los puntos que Crumey dibujó se reproducen todas sus cifras de 21,83 y un recorrido de 0,23–0,32′ frente a su 0,25′. Con la tabla a precisión completa, no. No sé qué valores exactos usó (redondeos de m(r), de A, o lectura propia). **El 0,25′ exacto: no explicado.** Lo que sí queda establecido es que no es una propiedad robusta del perfil: es del tamaño del redondeo de los datos.

Consecuencia para el listón L4 del prerregistro (tolerancia 0,5′ sobre 0,25′): mide una cantidad que 0,01 mag en una fila mueve más que la tolerancia. No separa perfil de implementación, y tampoco valida la tabla.

## Tabla final

| Afirmación de nuestra nota o informe | Fuente primaria | |
|---|---|---|
| Cielo 21,83; F = 1,378; 18,7′; 22,43; 5,93; asíntotas 6,59 y 24,59 | Crumey TeX L555, literal | coincide |
| Radio visible = tangencia entre brillo medio encerrado y curva umbral | «just touching» (L555) | coincide |
| Barrido 21–22: 18,5–18,75′ y 22,41–22,44 | L563, literal | coincide |
| «Recorrido 0,25′» | El paper da el intervalo, no la resta ni los radios por cielo | coincide como resta; precisión ±0,05′ o peor |
| `F ≈ 0,5482·µsky − 10,585`, F recalculado por cielo | L563, con «maximum error 0.02» | coincide; la nota omite el error |
| Isofota límite 23,71–23,75 puesta a cielo 21,83 (nota §2.2) | L563: es el intervalo del barrido | difiere |
| Radio de catálogo 25,3′ a isofota 25,3 | L553. En de Vaucouleurs es B = 25,80, A = 2016 | coincide con Crumey; es V con B−V 0,50 |
| Paso de B a V con B−V = 0,55 fijo (arnés, prerregistro línea 42) | Crumey no declara la conversión. Fig. 12 y Tabla 4 implican 0,59 / 0,57 / 0,50 | difiere |
| B−V medio 0,55 en la Tabla 4 | dV59 Tabla 4, fila «Mean», +0,55 ± 0,02 | coincide |
| CSV, 17 filas de A y m(r) | dV59 Tabla 2, pág. 734 | coincide en 16; la 17.ª es la de abajo |
| Fila 23,30: «el OCR dice 7,755» | El impreso dice 7,75₅: errata del original | difiere en el origen |
| Fila 23,30 corregida a 6,755 | k(r) = 0,640 y m_T = 6,27 dan 6,7545 | coincide (deducido) |
| La tabla de M33 tiene 17 filas útiles | Fig. 12 dibuja 16: falta 23,30 | difiere |
| F de tangencia 1,432 «no es la precisión del paper» | Con el color por región: 1,368–1,378 | explicado |
| Recorrido 0,80′ frente a 0,25′, «sin explicar» | Con los puntos de la figura: 0,23–0,32′. Con la tabla: 0,79′ | explicado en parte |
| Interpolación de Crumey | «interpolated», sin método | no comprobable |

## No comprobado

- Los valores numéricos exactos que usó Crumey para los 16 puntos. Solo tengo la figura, cuantizada a 0,8 px.
- El método de interpolación de Crumey.
- Por qué omitió la fila 23,30. La errata es mi hipótesis.
- Que la regla de color por región sea exactamente «color de la región de la isofota aplicado a m(r)». Encaja con residuos ≤ 0,016 mag; no hay texto que lo diga.
- A qué cielo corresponde cada extremo de 18,5–18,75′.
- Mi calibración de ejes de la Fig. 12 (el 0,016) se apoya en la curva umbral del arnés, no en la figura sola.
- Columnas de la Tabla 2 fuera de B, A y m(r). No cotejadas.
- Los números de ecuación que cita nuestra nota (Ec. 18, 60, 84). No renumeré el TeX.
- Versión publicada en MNRAS. Leí la fuente de arXiv, no el PDF de la revista.
- M31 y de Vaucouleurs 1958. No abiertos.
- No ejecuté el arnés entero ni toqué nada más del repositorio.
