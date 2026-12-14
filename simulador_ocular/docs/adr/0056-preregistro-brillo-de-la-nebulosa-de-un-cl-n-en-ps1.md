Fecha: 2026-12-14
Estado: prerregistro (sin medir)
Ticket: #785 (sigue a #781). Enmienda de `0054-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md`.

# 0056 · Prerregistro — brillo de la nebulosa de un Cl+N medido en PS1 con las estrellas Gaia enmascaradas

## Contexto

En el ADR 0054 (`0054-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md`) la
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

Ningún píxel PS1 de un control ni de una fila juzgada se ha bajado antes de este commit.
Las cifras de selección salen del catálogo y de Gaia: `node scripts/spike_785_controles.js`.

## La medida

Para una fila con centro (α, δ), radio de apertura R = r_e / 0,30 (el de
`scripts/gen_nebulosas.py`) y magnitud de catálogo m_cat:

1. **Imagen.** Recorte PS1 3π, banda g, el de producción (`PS1.banda`, escala nativa
   0,25″/px), lado 5·R (cabe el anillo de cielo), linealizado y con zp = 25 + 2,5·log10(EXPTIME),
   igual que `scripts/harness_hii_fotometria.js` (`recorte`).
2. **Máscara.** Cada fuente Gaia DR3 con G ≤ 20 (`PS1.mascaraProf`) dentro del recorte
   recibe un disco de radio r(G) = 1,1″·10^(0,4·(22 − G)/3), con tope 60″
   (`ps1RadioMascaraAs`, `resources/js/bitacora-ps1.js:486`). Los píxeles
   enmascarados quedan **NaN, no se rellenan**: rellenar (`ps1QuitarEstrellas`) inventa
   nebulosa con la mediana del borde, y esa es justo la luz que se quiere medir.
   - Estrellas G < 6 a menos de 2·R del centro: sus halos y reflejos pasan de 60″.
     La fila es **no medible**.
   - Píxeles saturados de PS1 (valor ≥ el SATURATE de la cabecera) que caigan fuera de la
     máscara: también NaN, con un margen de 5″.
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
6. **σ de la medida.** Desviación típica de F en 8 campos vacíos: la misma apertura, máscara
   (con su Gaia) y anillo, centrados a 3·R del objeto, a 0°, 45°, …, 315°. Un campo
   que toque otra fila de nebulosa o un recorte sin datos se descarta. Con menos de 5 campos,
   la fila es **no medible**. σ_m = 1,086·σ_F / F.

Todo esto es nuevo, en un harness (`scripts/harness_cln_ps1_mascara.js`). No cambia
`bitacora-ps1.js` hasta que pase.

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
- en un círculo de 183″ (el A = 1,27·R de NGC 1931, ADR 0054): N(G < 19) entre 0,5× y 2×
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

## Listones

1. **Control positivo (AC2).** Las tres (IC 63, NGC 1952, NGC 6853) son medibles, con
   σ_m ≤ 0,2, y cumplen |Δ| ≤ 0,5 y |Δ_masc| ≤ 0,5, con Δ = m − m_cat. Si una
   no es medible, el control falla: quedarían 2, por debajo del mínimo de 3 que fija este ADR.
2. **Control negativo (AC3).** Al menos 3 cúmulos medibles con σ_k ≤ 0,02, y todos con
   k ≤ 0,05 + 2·σ_k. Si quedan menos de 3 con esa potencia, el control falla.
3. **Fila juzgada (AC4).** Una fila del régimen entra si es medible y cumple:
   - σ_m,tot ≤ 0,3, con σ_m,tot² = σ_m² + (1,086·k_max·L_in/F)², donde
     k_max = 0,05 es la fuga que el listón 2 deja pasar;
   - m ≥ m_cat − 0,3: la nebulosa sola no puede brillar más que nebulosa más cúmulo.
   La `mag_v` que se publica es m, en g sin convertir, dentro de lo que el listón 1 dejó pasar.
4. **AC6.** Si falla el listón 1 o el 2, no entra ninguna fila. `Cl+N` sigue cerrada y el
   Resultado dice cuál falló y con qué cifra. Nada de esto se cambia después de medir.

Si pasan los listones 1 y 2 y alguna fila pasa el 3, abrirla exige un cambio de
producción: pintar esa fila en PS1 sin ninguna estrella Gaia en el parche, para no contarlas
dos veces (AC4). En ese caso el ticket se parte, como él mismo prevé: #785 cierra el método,
los controles y la medida, y la apertura va a un ticket nuevo.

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
(el escalado R_control/R_1931), y es fija. El listón 2 a su extremo (k = 0,09) significa una
fuga de 0,09·L_in. En NGC 1931, L_in ≈ L_ancla (f_bruta ≈ 1,0 en
`simulador_ocular/docs/validacion/cln_doble_conteo_781.txt`). Si su nebulosa fuera la mitad
del ancla, esa fuga movería m en 2,5·log10(1 + 0,09/0,5) = 0,18 mag, por debajo del 0,3 del
listón 3; y el listón 3 ya la suma a σ_m,tot.

## Predicción

- IC 63 falla el listón 1 o sale no medible (ver arriba). Si es así, la clase sigue cerrada.
- Si pasa, NGC 1931 sale más débil que 10,1: parte de esa magnitud es cúmulo (ADR 0054).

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
- **Seguir con la aritmética de luz del 0054 con más hondura (G < 22).** Se descarta: C falló por
  la precisión de la aritmética, no por la hondura.
- **Controles fuera del plano (galaxias, como el 0046).** Se descarta: no ven la resta de fondo
  de PS1 en el régimen de NGC 1931 (`CODING_STANDARDS.md`, controles del mismo régimen).

## Cierre de revisiones

(pendiente: SHA revisado y huecos cerrados)

## Decisión

Pendiente de medir. Hasta entonces, `Cl+N` sigue cerrada y
`scripts/test_nebulosas_emision_reflexion.js` lo fija.
