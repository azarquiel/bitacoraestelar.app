Fecha: 2026-12-14
Estado: medido; segunda revisión hecha después de medir (veredicto en pie). Controles: positivo FALLA, negativo pasa; `Cl+N` sigue cerrada.
Ticket: #785 (sigue a #781)
Enmienda a: `0056-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md`

# 0063 · Prerregistro — brillo de la nebulosa de un Cl+N medido en PS1 con las estrellas Gaia enmascaradas

## Contexto

En el ADR 0056 (`0056-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md`) la
aritmética de luz Gaia contra la magnitud integrada del catálogo no pudo separar cúmulo de
nebulosa: el control C falló (3 de 8) y NGC 1931 quedó no medible (f_neta 0,09, σ_f 0,66).
La clase `Cl+N` sigue cerrada. Ese ADR propuso como siguiente paso esta enmienda: medir
la luz de la nebulosa en la imagen PS1 con las estrellas Gaia enmascaradas, y no inferirla
restando estrellas a una magnitud de catálogo.

Dos avisos previos condicionan el diseño:

- **PS1 resta el fondo a escala de ~150–200″** (Waters et al. 2020, §3.7;
  `simulador_ocular/CLAUDE.md`). En el ADR 0046 las HII grandes del plano salieron
  entre 5,4 y 6,0 mag más débiles de lo esperado (NGC 6888 Δ 5,95,
  `simulador_ocular/docs/validacion/hii_mu_asumida_701.md`). NGC 1931 tiene R = 144″:
  está justo en la escala donde PS1 empieza a comerse luz.
- **Controles del mismo régimen** (`CODING_STANDARDS.md` § Prerregistros). Los del 0046
  (galaxias fuera del plano) no podían ver ese fallo. Aquí los controles comparten tamaño
  y plano galáctico con las filas juzgadas; el tipo de luz solo lo comparte uno (abajo).

Para este ADR no se ha bajado ni medido ningún píxel PS1. Las cifras de selección salen del
catálogo y de Gaia: `node scripts/spike_785_controles.js`. Hay dos salvedades, ambas de antes
de este ticket:

- El banco DSO ya publica la PS1 g de los tres controles positivos (`simulador_ocular/dso/`:
  `NGC1952`, `NGC6853` e `IC0063`, a 0,5″/px en asinh, del 2026-11-15). Quien escribe este ADR
  no las ha mirado para elegir. La medida usa un recorte nuevo a 0,25″/px, no el banco.
- IC 63 ya se midió en #701 (abajo).

## La medida

Para una fila con centro (α, δ), radio de apertura R = r_e / 0,30, o r_e / 0,60 en PN y SNR (los de
`scripts/gen_nebulosas.py`; errata tras la revisión de código: el harness ya usaba 0,60) y magnitud de catálogo m_cat:

1. **Imagen.** Recorte PS1 3π, banda g, el de producción (`PS1.banda`, escala nativa
   0,25″/px), lado 5·R (cabe el anillo de cielo), linealizado y con zp = 25 + 2,5·log10(EXPTIME),
   igual que `scripts/harness_hii_fotometria.js` (`recorte`).
2. **Máscara.** Cada fuente Gaia DR3 con G ≤ 20 (`PS1.mascaraProf`) dentro del recorte
   recibe un disco de radio r(G) = 1,1″·10^(0,4·(22 − G)/3), con tope 60″
   (`ps1RadioMascaraAs`, `resources/js/bitacora-ps1.js:486`). Los píxeles
   enmascarados quedan **NaN, no se rellenan**: rellenar (`ps1QuitarEstrellas`) inventa
   nebulosa con la mediana del borde, y esa es justo la luz que se quiere medir.
   - Estrellas G < 6 a menos de 4,5·R del centro de la apertura (el anillo de cielo llega
     a 2,5·R, y los halos de estas estrellas pasan de 2·R): sus halos y reflejos pasan de 60″.
     Si es el objeto, la fila es **no medible**; si es un campo vacío, ese campo se descarta.
   - Píxeles saturados de PS1 (valor linealizado ≥ el `SATURATE` de la cabecera del recorte):
     NaN con un margen de 5″. Si la cabecera no trae `SATURATE`, la máscara es solo la de Gaia,
     y la salida lo dice («sin SATURATE»). No se elige otro umbral después de ver los datos.
   - Las estrellas G > 20 no se enmascaran. Su luz queda como residuo; la mide el control
     negativo (abajo).
3. **Cielo.** Mediana de los píxeles válidos del anillo 1,5·R–2,5·R (cielo vecino del ADR 0028).
4. **Flujo.** F_obs = Σ (px − cielo) de los píxeles válidos con r < R. La luz que tapa
   la máscara se corrige con el modelo de la fila (exponencial n = 1 con su r_e):
   **F = F_obs / w**, con w = Σ_válidos modelo / Σ_todos modelo dentro de R.
   Con w < 0,5 la fila es **no medible**.
5. **Magnitud.** m = −2,5·log10(F) + zp. Sin conversión g → V: la diferencia de color entre g
   y V de una nebulosa no está medida en este proyecto, así que esa conversión no se aplica. La
   absorbe el listón del control positivo, y solo para el tipo de luz que ese control tiene.
6. **σ de la medida.** Desviación típica de F en 8 campos vacíos, centrados a 4·R del objeto,
   a 0°, 45°, …, 315°. A 4·R su apertura (de 3·R a 5·R del objeto) no pisa el anillo de cielo
   del objeto (hasta 2,5·R). Cada campo se mide igual que el objeto: recorte propio de lado 5·R,
   máscara con su Gaia, su anillo y la división por su w. Los píxeles sin datos (borde de la
   skycell) cuentan como enmascarados, así que un recorte vacío cae por w < 0,5. Se descarta el
   campo que toque otra fila de nebulosa (separación < R + R_fila) o tenga w < 0,5. Con menos
   de 5 campos, la fila es **no medible**. σ_m = 1,086·σ_F / F.
   **Sesgo de los campos:** si |media de F en los campos| > 2·σ_F/√n, el cielo o la máscara
   dejan un resto sistemático y la fila es **no medible**.

Todo esto es nuevo, en un harness (`scripts/harness_cln_ps1_mascara.js`). No cambia
`bitacora-ps1.js`.

**w_min = 0,5 se fijó sabiendo que w(NGC 1931) = 0,533.** Lo justifica que por debajo de 0,5 la
mitad del flujo sería modelo, no medida. Pero no se eligió a ciegas y se declara. Su riesgo
está acotado por el spike: si la nebulosa se concentra alrededor de las estrellas (modelo
∝ Σ L_i/(d² + 10″²) con las G < 19 dentro de R) en vez de seguir la exponencial, w baja a 0,490.
m sale entonces **0,09 mag más débil**. El sesgo va en un solo sentido, una nebulosa menos
brillante, que es el lado seguro frente al doble conteo. Se publica como está y se cita.

## Conjunto juzgado (alcance)

Las seis filas `Cl+N` decisivas de #781: IC 1848, NGC 1333, NGC 1624, NGC 1931, NGC 6997 y NGC 7129.
**Régimen**: 60″ ≤ R ≤ 300″ y |b| ≤ 10°. Por arriba, PS1 ya resta la emisión (0046);
por abajo, no hay controles. Salida del spike:

| fila | R (″) | b (°) | mag | régimen |
|---|---|---|---|---|
| IC 1848 | 600 | 0,9 | 6,5 | fuera (R) |
| NGC 1333 | 585 | −20,5 | 10,6 | fuera (R y b) |
| NGC 1624 | 90 | 2,6 | 11,8 | dentro |
| NGC 1931 | 144 | 0,3 | 10,1 | dentro |
| NGC 6997 | 207 | −0,5 | 10,0 | dentro |
| NGC 7129 | 63 | 9,9 | 11,5 | dentro |

IC 1848 y NGC 1333 no se miden y siguen fuera, pase lo que pase. La historia no habla de ellas.

**Solo se juzga NGC 1931** (cierre de la revisión). El control negativo se elige y se mide con
el campo y la apertura de NGC 1931. NGC 1624 (R 90″), NGC 6997 (R 207″, Cygnus) y NGC 7129
(R 63″) tienen otra apertura y otra densidad de campo, y ningún control las cubre: quedan
**fuera, sin control**, y la historia no habla de ellas. La cobertura de tamaño es por
monotonía: los controles positivos van de 164″ a 201″. NGC 1931 (144″) es más pequeña, y la
resta de fondo de PS1 se come menos luz cuanto menor es R. Lo que valga para 164″ vale, como
mínimo, para 144″.

## Controles

### Control positivo (AC2): nebulosa abierta de brillo conocido, sin cúmulo

Regla, aplicada sobre `nebulosas-datos.js` por el spike:

- clase abierta (`PN`, `HII`, `EmN`, `RfN`, `SNR`), Dec > −30°, `ps1CabeEnParche`;
- `mag_v` igual a la V cruda del OpenNGC, o a la B − 0,30 si no hay V. Se excluyen las filas
  rebajadas por el suelo `MU_MIN` y las de magnitud derivada de una μ asumida;
- fuera las HII medidas con la propia PS1 (`HII_MU_MEDIDA`, `HII_GAUSS`), que serían
  circulares;
- el régimen de arriba: 60″ ≤ R ≤ 300″ y |b| ≤ 10°;
- fuera si la magnitud de catálogo es la de la estrella central: una fuente Gaia a < 5″
  del centro con G < m_cat + 0,75.

Salen cuatro: IC 63 (HII, R 164″, b −1,9, 13,03), NGC 1952 (SNR, la Cangrejo, R 170″,
b −5,8, 8,4), M 1-67 (PN, R 60″, b 3,3, 11,5) y NGC 6853 (PN, Dumbbell, R 201″,
b −3,7, 7,4). M 1-67 cae en el último punto: Gaia da una fuente de G 10,61 en el centro (WR 124),
así que su 11,5 es la estrella. Juzgan **IC 63, NGC 1952 y NGC 6853**.

Qué comparten con NGC 1931:

- **Tamaño y plano**, las tres: R entre 164″ y 201″ y |b| < 6°. Ven la resta de fondo de PS1.
- **Tipo de luz**, solo IC 63 (emisión más reflexión, como NGC 1931). La Cangrejo
  (sincrotrón y líneas) y la Dumbbell ([O III] y Hβ, que caen en g) no. Por eso IC 63
  **tiene que pasar** para que el listón hable del color de NGC 1931.

IC 63 ya se miró en #701, con otro estadístico (μ mediana r < r_e, estrellas rellenadas):
NO MEDIBLE, señal negativa. γ Cas (V 2,4) está a ~20′. Se declara antes de medir:
**lo más probable es que IC 63 falle y la clase siga cerrada**. Se juzga igual. Sacarla
porque ya falló dejaría un control sin el tipo de luz de NGC 1931, y elegir los controles
por su resultado.

**Máscara ajena.** En cada control se mide dos veces: con su propia máscara (Δ) y además con
la máscara de NGC 1931 (Δ_masc). La de NGC 1931 son sus fuentes Gaia G ≤ 20 a < R, puestas
en las mismas posiciones relativas al centro, escaladas por R_control / R_1931, con los radios
r(G) escalados igual. Así se prueba la corrección por w con la geometría de máscara de la fila
que se juzga, sobre nebulosas de brillo conocido.

### Control negativo (AC3): cúmulo abierto sin nebulosa con el campo de NGC 1931

Regla, aplicada por el spike sobre `mapa/datos/cumulos_abiertos.csv`:

- Dec > −30°, |b| ≤ 10°;
- ninguna fila de `nebulosas-datos.js`, de ninguna clase (también `Neb` y `Cl+N`), a menos
  de 30′;
- en un círculo de 183″ (el A = 1,27·R de NGC 1931, `0056-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md`): N(G < 19) entre 0,5× y 2×
  el de NGC 1931 y la estrella más brillante a ±1,5 mag de la de NGC 1931.

Resultado del spike: NGC 1931 tiene N = 187 y G más brillante 11,34. Pasan 15 cúmulos.
NGC 1912 (M38) no pasa: su estrella más brillante tiene G 9,46. Se juzgan los 5 con N más
cercano al de NGC 1931 (|ln N/187|, desempate por nombre): **NGC 1496 (N 181, b 0,2),
Berk 55 (203, 1,8), SAC 9916 (203, −9,7), Cr 34 (171, 1,5) y Tr 6 (211, −3,8)**.

Se miden con la apertura de NGC 1931 (R = 144″, r_e = 43,2″ para w). Estadístico:
**k = F / L_in**, con L_in la luz V de sus fuentes Gaia G < 19 dentro de R
(`luz()` de `scripts/harness_cln_doble_conteo.js`, misma conversión G → V de Riello et al.).
Es la fracción de luz estelar que se escapa de la máscara, sumada a la de las G > 20.
σ_k = σ_F / L_in, con σ_F de sus 8 campos vacíos.

- **Unidades.** F está en g de PS1 y L_in en V de Gaia, así que k no es una fracción pura:
  es «flujo g por flujo V». Se aplica a NGC 1931 con su L_in en V, la misma definición. El color
  se cancela en la medida en que las poblaciones se parezcan, y el emparejamiento por campo
  busca justo eso.
- **Cola débil.** Los 5 cúmulos tienen menos estrellas de 19 ≤ G < 20 a < 144″ que NGC 1931
  (111): entre 0,51× (SAC 9916, 57) y 0,93× (Tr 6, 103), según el spike. La fuga de las débiles
  puede ser mayor en NGC 1931. Para trasladar el listón a NGC 1931 se escala por el peor
  cociente: **k_1931 = 0,09 · 111/57 = 0,18**, con 0,09 = 0,05 + 2·0,02, el máximo que deja
  pasar el listón 2.
- **Falsos rojos.** Con 5 cúmulos y «todos ≤ k + 2σ_k» de un lado, un método bueno falla
  ~11 % de las veces (1 − 0,977⁵). Se acepta: el error caro es dejar pasar el doble conteo.

## Listones

1. **Control positivo (AC2).** Las tres (IC 63, NGC 1952, NGC 6853) son medibles, con
   σ_m ≤ 0,2, y cumplen |Δ| ≤ 0,5 y |Δ_masc| ≤ 0,5, con Δ = m − m_cat. Si una
   no es medible, el control falla: quedarían 2, por debajo del mínimo de 3 que fija este ADR.
2. **Control negativo (AC3).** Al menos 3 cúmulos medibles con σ_k ≤ 0,02, y todos con
   k ≤ 0,05 + 2·σ_k. Si quedan menos de 3 con esa potencia, el control falla.
3. **Fila juzgada (AC4), solo NGC 1931.** Entra si es medible y cumple:
   - σ_m,tot ≤ 0,3, con σ_m,tot² = σ_m² + (1,086·k_1931·L_in/F)², k_1931 = 0,18;
   - m ≥ m_cat − 0,3: la nebulosa sola no puede brillar más que nebulosa más cúmulo;
   - m ≤ m_cat + 2,5: más débil que eso es que PS1 se ha comido la nebulosa (las HII del 0046
     dieron 5,4–6,0). Si pasa, la fila queda **fuera**, no se publica como cota.
   La `mag_v` medida es m, en g sin convertir, dentro de lo que el listón 1 dejó pasar.
4. **AC6.** Si falla el listón 1 o el 2, no entra ninguna fila. `Cl+N` sigue cerrada y el
   Resultado dice cuál falló y con qué cifra. Nada de esto se cambia después de medir.

**Partición, decidida antes de medir.** El ticket prevé partirse si pasa de 8 puntos en dos
piezas: 1) método y controles; 2) apertura de la clase. Pasa: el método, los dos controles y
el harness ya llenan la estimación. Abrir la clase exige además:

- que el parche de producción quite **todas** las estrellas Gaia de la nebulosa (hoy rellena
  con `ps1QuitarEstrellas` y conserva las brillantes, `0056-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md`), mientras el simulador las
  sigue pintando encima;
- que la cifra que ancla el parche (apertura y cielo de `ps1AnclarACatalogo`) sea la misma
  cantidad que m;
- el subconjunto en `scripts/gen_nebulosas.py` (AC5) y los goldens vecinos de M78/NGC 2071,
  M43/NGC 1980-1981 y NGC 7000/NGC 6997 (AC7).

Así que **#785 cierra el método, los controles y la medida de NGC 1931** (AC1, AC2, AC3, AC6 y
la mitad «medida» de AC4). Si NGC 1931 pasa el listón 3, un ticket nuevo prerregistra el
anclaje y abre la fila. Si no pasa, o falla un control, nada cambia en producción:
`scripts/test_nebulosas_emision_reflexion.js` ya fija que `Cl+N` sigue cerrada (AC5 y AC7).

## Caso malo rechazado

| caso malo | qué daría | lo rechaza |
|---|---|---|
| PS1 se come la mitad de la nebulosa (resta de fondo) | Δ = +0,75 | listón 1 (0,5) |
| Las HII grandes del plano en 0046 | Δ 5,4–6,0 | listón 1 |
| Sin corrección por máscara (w = 1) con la máscara de NGC 1931 | Δ_masc = 2,5·log10(1/w_1931) = 0,68 (w = 0,533, spike) | listón 1 (0,5) |
| Máscara corta: se escapa el 20 % de la luz estelar | k = 0,20 | listón 2 (0,05 + 2·0,02 = 0,09) |
| Doble conteo completo en NGC 1931 (toda la luz del cúmulo cuenta como nebulosa) | k ≈ 1 en los cúmulos | listón 2 |
| Control sin potencia (σ grande) | pasaría «compatible con cero» | σ_k ≤ 0,02 y σ_m ≤ 0,2 obligatorios |

**Potencia en el rango libre.** El único parámetro libre es la geometría de la máscara ajena
(el escalado R_control/R_1931), y es fija. Con el listón 2 en su extremo, escalado por la cola débil
(k_1931 = 0,18), la fuga es 0,18·L_in. En NGC 1931, L_in(R = 144″, G < 19) = 0,884·L_ancla
(spike). Si su nebulosa fuera la mitad del ancla (F = 0,5·L_ancla), el término de fuga de
σ_m,tot sería 1,086·0,18·0,884/0,5 = 0,35 > 0,3: **la fila no entra**. Con F = L_ancla, el
término es 0,17 y entra si σ_m lo permite. El listón 3 rechaza una nebulosa débil frente a la
luz de su cúmulo, que es justo donde el doble conteo pesa.

## Predicción

- IC 63 falla el listón 1 o sale no medible (ver arriba). Si es así, la clase sigue cerrada.
- Si los controles pasan: NGC 1931 sale entre 10,1 y 12,6 (de 0 % a 90 % de la luz del
  catálogo fuera de la nebulosa), más débil que 10,1 porque parte de esa magnitud es cúmulo
  (`0056-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md`). Ese ADR no acota más: f_neta 0,09 con σ_f 0,66.
- Con IC 63 fuera, el listón 1 no dice nada sobre si PS1 se come la nebulosa con la luz de
  NGC 1931. En las PN y la SNR, la emisión [O III] y Hβ en g (Δ < 0) puede tapar la resta de
  fondo (Δ > 0).

## Referencia, grados de libertad y forma

- **Referencia:** ninguna celda se divide por otra que también se juzgue. Cada control se
  compara con su propia magnitud de catálogo y cada cúmulo con su propia L_in.
- **Grados de libertad:** no se ajusta nada. Radios de máscara, apertura, anillo, régimen y
  listones salen de producción o de este texto.
- **Forma frente a amplitud:** se mide amplitud (el flujo integrado), no forma. El modelo
  exponencial solo entra en w.

## Signo predicho

| hipótesis | signo en m (o k) | dónde |
|---|---|---|
| Resta de fondo de PS1 | m más débil (Δ > 0) | más fuerte cuanto mayor es R: NGC 6853 > NGC 1952 > IC 63 |
| Estrellas en el núcleo, nebulosa más concentrada que el modelo | m más débil (w sobrestima la luz visible) | Δ_masc > Δ |
| Estrellas G > 20 sin máscara, fuga por el borde del disco | m más brillante, k > 0 | cúmulos más densos |
| Halos de estrellas brillantes en el anillo de cielo | cielo alto, m más débil | filas con G < 8 cerca |
| Color: emisión Hα fuera de g | m_g más débil que V | IC 63 y NGC 1931 |

Una hipótesis que prediga Δ < 0 en las tres PN/SNR y Δ > 0 en IC 63 apunta al color, no a la máscara.

## Alternativas

- **Rellenar las estrellas (`ps1QuitarEstrellas`), como en el 0046.** Se descarta: el relleno
  es la mediana del borde de cada disco, es decir, nebulosa inventada justo donde está la estrella.
- **Seguir con la aritmética de luz de `0056-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md` con más hondura (G < 22).** Se descarta: C falló por
  la precisión de la aritmética, no por la hondura.
- **Controles fuera del plano (galaxias, como el 0046).** Se descarta: no ven la resta de fondo
  de PS1 en el régimen de NGC 1931 (`CODING_STANDARDS.md`, controles del mismo régimen).

## Cierre de revisiones

Revisado b583632 (96ea369 tras el rebase sobre main, que renumeró este ADR de 0056 a 0058; después pasó a 0063 porque main ya usaba el 0058) por un subagente limpio (13 huecos). Cerrados en este commit:

1. Control negativo solo vale para NGC 1931 → solo se juzga NGC 1931; las otras tres, fuera sin control.
2. Nebulosa concentrada en las estrellas → sesgo acotado en 0,09 mag (spike), de un solo sentido; w_min declarado.
3. AC4 en producción indefinido → partición decidida antes de medir; el anclaje va a otro ticket.
4. k_max y L_in → k_1931 = 0,18 (extremo del listón 2 × cola débil) y L_in/L_ancla = 0,884 del spike.
5. Régimen sin controles → solo NGC 1931 (144″) y monotonía de la resta de fondo.
6. «Ningún píxel» era falso → salvedades del banco DSO y de #701.
7. SATURATE y halos → plan B sin umbral nuevo; G < 6 a 4,5·R de cada apertura.
8. Campos vacíos → a 4·R, recorte propio, divididos por w, borde = máscara, listón de sesgo.
9. Predicción y cota → rango 10,1–12,6 y m ≤ m_cat + 2,5.
10. Unidades, cola débil, falsos rojos → declarados y escalados.
11. AC5/AC7 → en la partición.
12. Formato → línea «Enmienda a:», marca inversa en `0056-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md`.
13. PN tapan la resta → declarado en la predicción.

El cierre se commiteó en 0d1b5c3 antes de bajar ningún recorte; se midió con ese commit, sin segunda revisión.

## Resultado

Medido con `scripts/harness_cln_ps1_mascara.js` en 0d1b5c3; salida íntegra en
`simulador_ocular/docs/validacion/cln_ps1_mascara_785.txt`.

**Listón 1 (control positivo): FALLA.**

| control | m | m_cat | Δ | Δ_masc | w | veredicto |
|---|---|---|---|---|---|---|
| IC 63 | — | 13,03 | — | — | 0,45 | no medible (w < 0,5) |
| NGC 1952 | 9,32 | 8,4 | +0,92 | +0,95 | 0,86 / 0,59 | falla (|Δ| > 0,5; sesgo de campos con la máscara ajena) |
| NGC 6853 | — | 7,4 | — | — | 0,41 | no medible (w < 0,5) |

La Cangrejo sale 0,92 mag más débil que el catálogo: PS1 pierde hasta ~57 % de su luz en g (sin descontar g−V ni la apertura circular), el
caso malo «PS1 se come la nebulosa» (+0,75) que el listón 1 debía rechazar. IC 63 falla
como se predijo. La Dumbbell queda no medible por la máscara de las estrellas de campo.

**Listón 2 (control negativo): pasa.** 4 cúmulos con potencia (Berk 55 k 0,003 σ_k 0,011;
SAC 9916 −0,003/0,002; Cr 34 0,005/0,020; Tr 6 0,004/0,005); NGC 1496 no medible (w 0,42).
La máscara no deja escapar luz estelar medible: el método no hace doble conteo.

**Listón 3 (NGC 1931): fuera** aunque los controles hubieran pasado. m = 11,26 (cat 10,1,
dentro de la predicción 10,1–12,6), w 0,53, L_in/F = 2,58 ⇒ término de fuga
1,086·0,18·2,58 = 0,50 > 0,3. La nebulosa medida es ~0,39 de la luz de sus estrellas
G < 19: demasiado débil frente a su cúmulo para descartar el doble conteo con este listón.

**Sin verificar:** σ_m de NGC 1952 sale 0,00 (dispersión de los campos < 0,5 % de F); es
coherente con un objeto de V 8,4, pero no se ha inspeccionado.

## Decisión

Falla el listón 1 ⇒ AC6: `Cl+N` sigue cerrada, ninguna fila entra por esta vía y nada cambia en producción para la clase. NGC 1931 se abrió después por otro camino (IPHAS, `0060-ngc-1931-se-pinta-con-una-textura-iphas.md`, #800).
`scripts/test_nebulosas_emision_reflexion.js` ya lo fija. No se reabre ajustando listones: el
fallo de la Cangrejo es el de PS1 restando fondo a nebulosas de ~3′, el mismo del ADR 0046.
Un intento nuevo necesita otra fuente de imagen sin esa resta (fuera de #785).

## Segunda revisión (después de medir, 2026-12-20)

Hecha sobre 11e5df0 por un subagente limpio. El AC1 de #785 pedía revisar antes de medir; esta
ronda llega tarde y solo puede anotar huecos, no cambiar listones. Veredicto: **se sostiene**. El
listón 1 falla por tres caminos independientes (IC 63 w 0,45; NGC 6853 w 0,41; NGC 1952 Δ +0,92) y
el harness aplica lo prerregistrado (entre 0d1b5c3 y HEAD solo cambian comentarios). Cifras del
Resultado cotejadas con `simulador_ocular/docs/validacion/cln_ps1_mascara_785.txt`: cuadran.

Huecos anotados; ninguno cambia el veredicto:

1. w < 0,5 cuenta también el borde de la skycell como máscara; «máscara de las estrellas de campo»
   no está separado del borde.
2. La pérdida de la Cangrejo es una cota («hasta ~57 %»): no descuenta g−V (~0,25) ni la apertura
   circular sobre 7′×5′. Atribuirla a la resta de fondo es interpretación posterior; la refuerza,
   de forma independiente, el ADR 0058 (`0058-ngc-1931-abre-sin-medir-como-nebulosa-aproximada.md`:
   r_eq de PS1 0,49× el de IPHAS en NGC 1931).
3. σ_m 0,00 sale de campos aplanados por la misma resta de fondo: no mide el error sistemático.
4. SATURATE faltó en las cabeceras; se aplicó el plan B (solo máscara Gaia), pero la salida solo lo
   avisa en NGC 1952.
5. Estrellas a más de 8 px fuera del recorte no se enmascaran aunque su halo entre: sube el cielo y
   empuja Δ hacia positivo (mismo sentido que el fallo).
6. Ambigüedades resueltas por el harness sin declararlas: «todos» del listón 2 = los cúmulos con
   potencia; la máscara ajena de NGC 1931 se suma a la propia.
