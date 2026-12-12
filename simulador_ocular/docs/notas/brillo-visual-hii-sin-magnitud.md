# Brillo visual de las regiones HII sin magnitud: NGC 1491 y compañía (#701)

Fecha: 2026-12-07. Nota de investigación: no cambia producción ni catálogo.
Las cifras marcadas **[cálculo]** salen de los scripts exploratorios descritos en
§6. No están versionados (viven en `/tmp`), así que **no pueden citarse en un
ADR** sin antes pasarlos a `scripts/spike_*.py` (CODING_STANDARDS.md, «Cifras de
un ADR»). **[Fuente]** es lo que dice una fuente primaria. **[Inferencia]** es
razonamiento mío.

> **Errata (2026-12-07, revisión del ADR 0047).** La cadena dividía I(Hα), en
> rayleigh (fotones), entre 2,86, que es un cociente de energía. En fotones el
> divisor es 2,86·6563/4861, así que todas las μ de líneas de esta nota salen
> **0,33 mag más brillantes** de la cuenta. Corregido en
> `scripts/spike_701_radio_hii.py`: NGC 1491 da μ_e 22,46 (22,12–22,81) y un
> diámetro visible a 270× de 5,0–6,5′. Las conclusiones cualitativas no cambian.

## Resumen ejecutivo

1. **Recomendación:** dar a NGC 1491 un brillo sacado del **continuo de radio**
   (flujo libre-libre de Paladini+2003, sin extinción en radio). Se pasa a Hβ+[O III]
   con física estándar y se le aplica el enrojecimiento de su estrella excitadora.
   El perfil sería **gaussiano** (Sérsic n = 0,5) con r_e = HWHM de radio. Sale
   **μ_e ≈ 22,2 mag/″² (rango 21,8–22,6)**. Con el perfil actual (n = 1,
   r_e = 66″) e igualando el brillo medio dentro de r_e, la cifra es casi la misma: **22,2 (21,9–22,6)** [cálculo].
2. Tres pruebas independientes convergen en 22,1–22,4 frente a los 22,75 del
   ADR 0046: (a) el radio; (b) PS1 g con el término de color correcto para un
   espectro de líneas (−0,2 mag); (c) el exceso que PS1 quita fuera de ~1′, que
   es la resta de fondo documentada por Waters+2020 §3.7.
3. El fallo de fondo no es solo de amplitud, también es de **forma**. Con
   r_e = 66″, la exponencial n = 1 concentra demasiado. Con el umbral de Crumey
   (2014), a 270× con SQM 21,2 el ojo llega a μ ≈ 22,8–23,6. Con μ_e = 22,75,
   n = 1 se ven ~2,3–3,2′. Con μ_e = 20, n = 1 se ven ~5,6–6,5′, pero con un
   núcleo 3 mag demasiado brillante. Con la gaussiana de radio se ven ~5,5–6,9′
   y el centro queda en 21,4. Eso coincide con LBN 704 (6′×9′) y con lo que
   contó el dueño [inferencia sobre cálculo].
4. Esta vía solo alcanza a las HII que tienen radio en Paladini y A_V de su
   estrella. De las 7, solo NGC 1491 e IC 2162. Para el resto, ver la tabla §5.

## 1. Brillo superficial real de NGC 1491 (Sh2‑206) y de las otras

### Datos de catálogo

| Dato | Valor | Fuente |
|---|---|---|
| Sharpless 206 | diámetro 50′, forma 3, estructura 2, **brillo 3 (el máximo de la escala 1–3)** | [Fuente] Sharpless 1959, VizieR VII/20 |
| LBN 704 = NGC 1491 | 6′×9′, **brillo 1** (escala 1 = más brillante … 6) | [Fuente] Lynds 1965, VizieR VII/9 |
| LBN 705 (envoltura) | 25′×25′, brillo 3 | ídem |
| Radio 2,7 GHz | **S = 17,3 ± 5,2 Jy, θ = 4,1 ± 0,7′** | [Fuente] Paladini+2003, VizieR J/A+A/397/213 (Gname 150.6−00.9) |
| Radio 613 MHz | 20,0 Jy en 350 arcmin²; núcleo (nudo A, haz ~12″) EM = 3,93(±0,40)×10⁵ pc cm⁻⁶, T_e = 8350 ± 1600 K | [Fuente] Omar+2002, Tabla 2 y §4 |
| T_e [O III] | 0,95 ± 0,02 ×10⁴ K; 12+log(O²⁺/H⁺) = 8,11 ± 0,03 | [Fuente] Fernández‑Martín+2017, Tablas 4–5 (S206 tomada de Caplan+2000) |
| Estrella | BD+50 886, **O4V((fc))**; B = 12,27, V = 11,22; J−K = 0,44 | [Fuente] Maíz Apellániz+2016 (tipo); SIMBAD (B, V calidad E; J, K de 2MASS) |
| Distancia | 2,96 (+0,17/−0,15) kpc | [Fuente] Méndez‑Delgado+2022 (citado por arXiv:2207.11613) |
| Flujos Hα/Hβ/[O III] absolutos | diafragma de 95,4″ centrado en +51°10′37″ (B1950) | [Fuente] Caplan+2000, Tabla 3. **No pude leer los valores**: la tabla es una imagen y OUP/CDS no respondieron. Es la mejor comprobación óptica directa pendiente. |

En las otras: Paladini+2003 solo tiene **IC 2162 = S255** (1,4 Jy, θ = 2,7′, EM
de pico ≈ 2,0×10⁴ pc cm⁻⁶ [cálculo]). En un cono de 10′ no tiene IC 417, IC 1871,
IC 4591, IC 4954, NGC 2359, NGC 6888 ni NGC 7635 [cálculo: consulta VizieR]. Las
clases LBN de las juzgadas en el ADR 0046 son: NGC 1491 1, NGC 6888 1, IC 417 2,
IC 2162 2, IC 4954 2, NGC 2359 2, IC 1871 4, **IC 4591 6** [Fuente: VII/9].

**Los muestreos de Hα de cielo completo no sirven aquí.** SHASSA cubre el sur
(δ < +15°). WHAM tiene un haz de 1°. Finkbeiner 2003 tiene ~6′. VTSS (Dennison+1998)
e IPHAS (Drew+2005, |b| < 5°, que sí cubre S206) dan Hα, no Hβ ni [O III].
Pasar Hα al canal visual exige Balmer y A_V igualmente, como en el radio, y
además IPHAS resta fondo de cielo en sus mosaicos. Anderson+2014 (WISE) y
Fich & Blitz 1984 dan tamaño y distancia, no brillo óptico [Fuente/inferencia].

### Conversión radio → brillo visual (cadena usada)

1. τ_ν = 3,28×10⁻⁷ (T_e/10⁴)^−1,35 (ν/GHz)^−2,1 EM. Tb = S λ²/(2kΩ), con Ω = 1,133 θ²
   para una gaussiana [Fuente: Mezger & Henderson 1967].
2. I(Hα) [R] = EM / (2,75 T₄^0,9) [Fuente: Haffner+2003 §2]. Hα/Hβ = 2,86 en
   el caso B [Fuente: Osterbrock & Ferland 2006].
3. [O III] 5007/Hβ = 2,85, y 4959 = 5007/2,98. **[Inferencia]**: invierto la
   fórmula de Pagel+1992 con O²⁺/H⁺ = 8,11 y t = 0,95, que da
   I(4959+5007)/Hβ = 3,81. Probé 2,0 y 4,0: μ cambia ±0,3 mag, y g−V_escot no cambia.
4. Extinción. Con B−V y (B−V)₀ ≈ −0,3 de un O4V (Martins & Plez 2006):
   E(B−V) ≈ 1,35, A_V ≈ 4,2. Con J−K y (J−K)₀ ≈ −0,21: A_V = E(J−K)/0,170 ≈ 3,8
   (Rieke & Lebofsky 1985). **Uso A_V = 3,9 (3,6–4,2)** [inferencia]. Ley de
   Cardelli+1989 con R_V = 3,1: A(Hβ) = 1,164 A_V, A(5007) = 1,135 A_V.
5. «V escotópica equivalente», μ_Vescot: la μ_V de un continuo plano en f_λ
   (equivale a ~5800 K) con la misma luminancia escotópica que las líneas
   (CIE 1951 V′(λ), ∫V′dλ = 971 Å; V = 0 ↔ f_λ = 3,63×10⁻⁹ erg s⁻¹ cm⁻² Å⁻¹,
   Bessell+1998). Para un continuo de galaxia (~4800 K) la referencia es
   +0,08 mag más débil [cálculo]. Hα pesa V′(656) ≈ 4×10⁻⁴: es invisible para
   el ojo adaptado a la oscuridad [Fuente: tabla CIE].

### Resultados para NGC 1491 [cálculo]

| Zona | EM (pc cm⁻⁶) | μ_Vescot (A_V 3,6 / 3,9 / 4,2) | μ_g AB |
|---|---|---|---|
| Nudo del núcleo, haz 12″ (GMRT) | 3,9×10⁵ | 19,7 / **20,0** / 20,4 | 20,7 |
| Pico de la gaussiana θ = 4,1′ (2,7 GHz) | 1,1×10⁵ | 21,1 / **21,4** / 21,8 | 22,1 |
| Media de Sh2‑206 en 350 arcmin² (613 MHz) | 6,0×10³ | 24,2 / **24,6** / 24,9 | 25,2 |

El color de un espectro de líneas en PS1 es **g − V_escot = +0,65**. Casi no
depende de [O III]/Hβ ni de A_V (+0,64 a +0,65). Para una galaxia de B−V = 0,9
es g − V = +0,42 (Jester+2005), muy cerca del δ_gal = 0,46 del ADR 0046.
Calibrar con galaxias pone las HII **~0,2 mag más débiles** de como las ve el ojo,
y +0,08 más si el umbral del simulador va calibrado con luz de galaxia [cálculo].

## 2. ¿La mediana dentro de r_e mide «lo que se ve»?

**Como amplitud es coherente.** El arnés compara la mediana de PS1 con la
mediana del mismo modelo: μ_modelo = μ_e − 0,54 en n = 1, el área mitad en
r_e/√2. Así que Δ compara lo mismo con lo mismo. El fallo está en **lo que PS1
deja en la imagen** (§3) y en la **forma del modelo** [inferencia].

**Umbral visual.** Crumey 2014 (MNRAS 442, 2600), Ec. 56: el exceso límite de un
objeto «infinito» es ΔB∞ = F(k₁B^¾ + k₂B), con las constantes que ya usa
`scripts/harness_crumey.js`. En el ocular, el objeto y el cielo se atenúan por
t·(d/p)², y el fondo se congela en el nulo B = 10⁻⁵ cd m⁻² de la Ec. 70. Con
457 mm, p = 7 mm, SQM 21,2, t = 0,8–0,9 y F = 1–2 [cálculo]:

| Aumentos | Pupila de salida | μ límite (objeto, mag/″²) |
|---|---|---|
| 270× | 1,69 mm | **22,8–23,6** |
| 480× | 0,95 mm (fondo nulo) | 22,0–22,9 |

A 270×, 1′ de núcleo ocupa 4,5° aparentes. Se acerca a «infinito», pero el umbral
real será algo más alto [inferencia]. Blackwell 1946 y Clark 1990 dan el mismo
orden: con fondos ~10⁻⁵ cd m⁻² y objetos de grados, el contraste umbral es del
orden de la unidad. Diámetro visible a 270× (μ < 22,8–23,6) [cálculo]:

| Modelo | μ central | Diámetro visible |
|---|---|---|
| ADR 0045: n = 1, r_e 66″, μ_e 20,0 | 18,2 | 5,6–6,5′ |
| ADR 0046: n = 1, r_e 66″, μ_e 22,75 | 20,9 | 2,3–3,2′ |
| Radio: n = 0,5, r_e 123″, μ_e 22,2 | 21,4 | **5,5–6,9′** |
| n = 1, r_e 66″, μ_e 22,2 | 20,4 | 2,9–3,9′ |

Esto encaja con el dueño [inferencia]. Con 20,0 el núcleo sale 2–3 mag más
brillante que en radio («más débil que la simulación»). Con 22,75 se pierde todo
lo que hay más allá de ~1,5′ de radio («zonas que sí vio»). Con n = 1 no hay
μ_e que cuadre las dos cosas a la vez. Una gaussiana con el tamaño de radio sí
las cuadra. Este cálculo usa Crumey, no el render del simulador: falta comprobar
que el render da los mismos diámetros.

## 3. PS1: la resta de fondo se come la emisión extensa

[Fuente] Waters+2020 (ApJS 251, 4), §3.7: el fondo se modela por OTA en
superpíxeles de **800×800 px**, solapados 400 px. Se ajusta la parte baja del
histograma y se resta **en la etapa de chip, antes de apilar**. Cita literal:
«astronomical sources that are large compared to the 800×800 pixel subdivisions
can bias the calculated background level high, resulting in an oversubtraction
near that object». Solo a M31 se le devolvió el fondo: «this special processing
was not used for the large scale 3π PV3 reduction». En §3.10 el chequeo de
continuidad solo garantiza la fotometría de «extended sources smaller than a
single cell» (598 px = 150″). Magnier+2020 (ApJS 251, 5) da una rejilla de
400 px ≈ 100″ en PV3. Con 0,258″/px de GPC1 (Chambers+2016), 800 px son ≈ 206″.

**Cuánto pesa en NGC 1491** [cálculo, comparando el radio con el spike
exploratorio de `hii_mu_asumida_701.md`, ambos en g AB]:

| Anillo | PS1 μ_g | Radio (gaussiana + nudo), μ_g | PS1 más débil por |
|---|---|---|---|
| 0–15″ | 21,31 | nudo 20,7 / gaussiana 22,1 | ≈ 0 (el nudo compacto sobrevive) |
| 30–60″ | 22,68 | 22,2 | 0,5 |
| 60–90″ | 23,80 | 22,4 | 1,4 |
| 90–120″ | 25,41 | 22,6 | 2,8 |

La pérdida crece con el radio justo a la escala de 100–200″ del modelo de fondo.
Eso explica que el perfil de PS1 parezca una exponencial con r_e 66″ [inferencia].
Además, el «vacío» de L3 a 3–6 lados al norte cae dentro de los 50′ de Sh2‑206
(LBN 705 mide 25′). Resta emisión de la envoltura, aunque PS1 ya quitó casi toda
la de gran escala [inferencia].

Comprobación de rango con LBN: NGC 2359 (clase 2) sale en 25,44 e IC 4591
(clase 6, la más débil) en 22,75. Es un orden **al revés** y confirma que en las
HII extensas el método mide la resta de fondo, no la nebulosa. Mismo síntoma
que NGC 6888, con Δ ≈ 6. IC 4591 tiene además una estrella dentro (nota de
OpenNGC): su «nebulosa» en PS1 puede ser luz estelar [inferencia].

## 4. Aproximaciones propuestas

| | Aproximación | μ_e NGC 1491 | Fuentes | Coste | Riesgo | Prerregistro (caso malo · listón) |
|---|---|---|---|---|---|---|
| **A** (recomendada) | Radio de Paladini (S₂.₇, θ) → EM → Hβ+[O III] (caso B, Pagel) → A_V de la estrella excitadora → μ_Vescot. Perfil Sérsic n = 0,5 con r_e = θ/2. | **22,2** (21,8–22,6); con n = 1, r_e 66″: 22,2 (21,9–22,6) | Paladini+2003; Mezger & Henderson 1967; Haffner+2003; Cardelli+1989; CIE V′ | Bajo-medio: un `gen_*` con caché de J/A+A/397/213 y una tabla A_V por objeto con su fuente (SIMBAD B,V,J,K + tipo). La columna `sersic_n` ya existe en `nebulosas.csv`, pero no comprobé que el render la respete fila a fila. | A_V: ±0,3 mag en A_V da ±0,35 en μ. θ de radio con o sin deconvolucionar. [O III]/Hβ ±0,3. Solo cubre las HII de Paladini (2 de 7 aquí). | **Validación** con HII que tienen magnitud visual de catálogo **y** radio: comparar m_tot predicha con la del catálogo. **Caso malo 1:** A_V = 0 da ~−4 mag y tiene que caer fuera del listón. **Caso malo 2:** contar Hα con peso pleno en lugar de V′ da ~−1,2 mag y también tiene que caer fuera. **Listón** propuesto: \|mediana\| ≤ 0,5 y σ ≤ 0,7, con mínimo de N fijado antes de mirar. **Signo:** las HII grandes salen más brillantes que con PS1. Prueba de forma: el diámetro visible de NGC 1491 a 270×, entre 4′ y 8′, fijado antes de pintar. |
| **B** | PS1 corregido: (i) término de color propio de las HII, g − V_escot = +0,65 en vez de δ_gal = 0,46; (ii) medir solo r ≤ ~60″ (≪ 150″ de celda) o descartar filas con r_e > ~40″; (iii) vacío fuera del objeto Sharpless/LBN que lo contiene. | 22,75 − 0,19 (color) − 0,2…0,5 (resta) ≈ **22,1–22,4** | Waters+2020 §3.7, §3.10; Tonry+2012; Jester+2005 | Bajo: constantes y radio de medida en `scripts/harness_hii_fotometria.js`. | La corrección (ii) no recupera lo que se restó. M1 ya falló (σ_gal 0,52 > 0,45) y ese fallo sigue. NGC 6888 seguiría fallando. | **Caso malo:** NGC 6888, con magnitud 7,14, tiene que quedar en \|Δ − δ_HII\| ≤ 1. Hoy da 5,5: un método sin arreglar queda rechazado. **Signo:** el residuo crece con r_e/150″. Una pendiente de Theil‑Sen > 0 frente a r_e en las HII de control demuestra la resta. Listón sobre NGC 7635 + NGC 6888 + las HII con magnitud que entren en el parche. |
| **C** | Prior fijo intermedio para las HII sin radio ni medida válida: μ_e asumida = valor de A en NGC 1491 (≈ 22,2) en vez de 20,0. | 22,2 | Las de A | Mínimo: una constante en `gen_nebulosas.py`. | Un solo ancla. No distingue NGC 2359 de IC 4591. | **Caso malo:** prior 20,0 y 22,75. Ninguno puede pasar la prueba de forma de A en NGC 1491. Declarar por escrito que es un prior y no una medida (alcance). |

Descartada: **calibrar por clase LBN con HII de magnitud de catálogo.** Al
cruzar OpenNGC con VII/9 hay solo 9 HII con magnitud, y salen sin orden: clase 1
con μ_e mediana 23,7 (N 5), clase 3 con 24,2 (N 3), clase 4 con 20,4 (N 1).
IC 434 tiene mag 11 en 90′ y NGC 2183 mag 15,15 [cálculo]. Las magnitudes de las
HII de OpenNGC son heterogéneas, y la clase LBN viene de placas rojas (Hα). Sirve
solo como **comprobación de orden** (caso malo: IC 4591 más brillante que
NGC 2359), no para calibrar [inferencia].

## 5. Cómo aplicarlo a «HII de características similares»

- Las HII con entrada en Paladini y estrella excitadora de tipo y color
  conocidos van por **A**. En este lote: NGC 1491 e IC 2162/S255. IC 2162 pide
  la A_V de su estrella, LS 19, que no busqué.
- Las HII sin radio y con r_e ≲ 40″ van por **B**, si pasa su caso malo.
  Son IC 4954 (1,5′) e IC 2162 como control cruzado con A.
- Las HII extensas sin radio (IC 417, IC 1871, NGC 2359, IC 4591) no tienen
  medida fiable. Van por **C** o por la vía de escape actual, que las saca del
  catálogo. IC 4591 (LBN 6) no debería quedar por encima de las de clase 2.

## 6. Reproducir los cálculos

Scripts exploratorios en `/tmp/hii701/` (no versionados): `calc.py` (líneas →
μ_Vescot, μ_V Bessell, μ_g AB), `radio.py` (Paladini → gaussiana → μ_e),
`umbral.py` (Crumey Ec. 56 en el ocular), `color.py` (cuerpos negros) y `lbn.py`
(cruce OpenNGC × VII/9). Supuestos: g de PS1 como caja de 4050–5500 Å (Tonry+2012
da la curva real, con un efecto ≲ 0,1 mag) y V de Bessell 1990. Antes de
citarlos en un ADR hay que pasarlos a `scripts/spike_701_*.py` y volcar la
salida a `docs/validacion/`.

## Referencias

- Bessell, M. S. 1990, PASP 102, 1181 — curva V. [ADS 1990PASP..102.1181B](https://ui.adsabs.harvard.edu/abs/1990PASP..102.1181B)
- Bessell, Castelli & Plez 1998, A&A 333, 231 — punto cero V. [ADS 1998A&A...333..231B](https://ui.adsabs.harvard.edu/abs/1998A&A...333..231B)
- Blackwell, H. R. 1946, JOSA 36, 624 — umbrales de contraste. [doi:10.1364/JOSA.36.000624](https://doi.org/10.1364/JOSA.36.000624)
- Caplan, Deharveng, Peña, Costero & Blondel 2000, MNRAS 311, 317 — flujos Fabry‑Perot absolutos de S206 (Tabla 3, sin leer). [doi:10.1046/j.1365-8711.2000.03029.x](https://doi.org/10.1046/j.1365-8711.2000.03029.x)
- Cardelli, Clayton & Mathis 1989, ApJ 345, 245. [ADS 1989ApJ...345..245C](https://ui.adsabs.harvard.edu/abs/1989ApJ...345..245C)
- Chambers et al. 2016, arXiv:1612.05560 — PS1, escala de píxel. [arXiv](https://arxiv.org/abs/1612.05560)
- CIE 1951 V′(λ) — ISO 23539:2005 / CIE S 010:2004.
- Clark, R. N. 1990, *Visual Astronomy of the Deep Sky*, Cambridge UP / Sky Publishing.
- Crumey, A. 2014, MNRAS 442, 2600 — Ecs. 56 y 70. [doi:10.1093/mnras/stu992](https://doi.org/10.1093/mnras/stu992), [arXiv:1405.4209](https://arxiv.org/abs/1405.4209)
- Deharveng, Israel & Maucherat 1976, A&A 48, 63 — S206 en óptico y radio. [ADS 1976A&A....48...63D](https://ui.adsabs.harvard.edu/abs/1976A&A....48...63D)
- Fernández‑Martín et al. 2017 — HII del anticentro. [arXiv:1610.01194](https://arxiv.org/abs/1610.01194)
- Haffner et al. 2003, ApJS 149, 405 — relación EM–I(Hα). [ADS 2003ApJS..149..405H](https://ui.adsabs.harvard.edu/abs/2003ApJS..149..405H)
- Jester et al. 2005, AJ 130, 873 — g = V + 0,60(B−V) − 0,12. [ADS 2005AJ....130..873J](https://ui.adsabs.harvard.edu/abs/2005AJ....130..873J)
- Lynds, B. T. 1965, ApJS 12, 163 — LBN. VizieR [VII/9](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=VII/9)
- Magnier et al. 2020, ApJS 251, 5 — análisis de píxel de PS1. [doi:10.3847/1538-4365/abb82c](https://doi.org/10.3847/1538-4365/abb82c)
- Maíz Apellániz et al. 2016, ApJS 224, 4 — O4V((fc)) de BD+50 886. [ADS 2016ApJS..224....4M](https://ui.adsabs.harvard.edu/abs/2016ApJS..224....4M)
- Martins & Plez 2006, A&A 457, 637 — colores intrínsecos de estrellas O. [ADS 2006A&A...457..637M](https://ui.adsabs.harvard.edu/abs/2006A&A...457..637M)
- Méndez‑Delgado et al. 2022, MNRAS 510, 4436 — distancia de S206. [ADS 2022MNRAS.510.4436M](https://ui.adsabs.harvard.edu/abs/2022MNRAS.510.4436M)
- Mezger & Henderson 1967, ApJ 147, 471 — opacidad libre‑libre. [ADS 1967ApJ...147..471M](https://ui.adsabs.harvard.edu/abs/1967ApJ...147..471M)
- Omar, Chengalur & Anish Roshi 2002, A&A 395, 227 — GMRT de S201, S206 y S209. [arXiv:astro-ph/0209133](https://arxiv.org/abs/astro-ph/0209133)
- Osterbrock & Ferland 2006, *Astrophysics of Gaseous Nebulae and AGN*, 2.ª ed., University Science Books — Hα/Hβ = 2,86.
- Pagel et al. 1992, MNRAS 255, 325 — O²⁺/H⁺ a partir de [O III]/Hβ. [ADS 1992MNRAS.255..325P](https://ui.adsabs.harvard.edu/abs/1992MNRAS.255..325P)
- Paladini et al. 2003, A&A 397, 213 — catálogo de radio de HII galácticas. VizieR [J/A+A/397/213](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/A+A/397/213)
- Rieke & Lebofsky 1985, ApJ 288, 618 — A_J, A_K / A_V. [ADS 1985ApJ...288..618R](https://ui.adsabs.harvard.edu/abs/1985ApJ...288..618R)
- Sharpless, S. 1959, ApJS 4, 257 — Sh2. VizieR [VII/20](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=VII/20)
- Tonry et al. 2012, ApJ 750, 99 — bandas de PS1. [ADS 2012ApJ...750...99T](https://ui.adsabs.harvard.edu/abs/2012ApJ...750...99T)
- Waters et al. 2020, ApJS 251, 4 — §3.7 «Background subtraction» y §3.10. [doi:10.3847/1538-4365/abb82b](https://doi.org/10.3847/1538-4365/abb82b), [arXiv:1612.05245](https://arxiv.org/abs/1612.05245)
