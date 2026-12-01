Fecha: 2026-12-01
Estado: aceptado (decisión) · prerregistro de #551 y #666 abierto
Enmienda a: 0030 (la guarda de pintado deja de aplicarse a la capa de estrellas, ver P4)

# La capa de estrellas es perceptual: el brillo es margen, el tamaño es convención, el aumento solo reparte

Issue #548 (épica #543). La auditoría del pintado de estrellas
(`simulador_ocular/docs/notas/20261112_auditoria_pintado_estrellas.md`,
remedida con el render real en #544 y #546) encontró que, con `d ≤ P_eye`, el
ΣF lineal de una estrella crece ×5,2–9,4 al pasar del ocular de 40 mm al de
2,5 mm, cuando la referencia física pide ×1, y que la FWHM dibujada apenas
cambia (×1,03) cuando la física pide ×16. Este ADR decide qué representan el
brillo y el tamaño de una estrella, y fija los listones de las historias que
salen de ahí (#550, #551, #666) antes de implementarlas.

Todas las cifras salen del arnés de #544 (render de producción sobre el lienzo
software, igual que Chrome 158 a ±0,5 %): los volcados de
`simulador_ocular/docs/validacion/` que se citan en cada sitio. Los `*_548.txt`
los produce `node scripts/spike_548_medidas.js <modo> > <volcado>` (modos
`apertura`, `fwhm`, `aureola`, `suelo`). Equipo de referencia salvo que se
diga otra cosa: 200 mm, f 1200, P_eye 7 mm, T 0,8, sqm 21, AFOV 68°, lienzo de
720 px, estrella en el centro, blanca, sin araña.

## Resumen

| Pregunta (criterio de #548) | Respuesta |
|---|---|
| 1. Con d ≤ P_eye, ¿ΣF constante al cambiar de ocular? | **No.** La capa de estrellas es marco perceptual. El efecto del fondo más oscuro vive en `mlim` y de ahí en el alpha. #550 se cierra sin ejecutar. |
| 2. ¿Sigue I1? | Sí. Doblar la apertura a igual aumento sube ΣF ×1,57–5,23 y Σ de pantalla ×1,20–2,25. La rama B se queda fuera. |
| 3. Tamaño | La física manda desde `r_fís ≥ suelo` (px de lienzo, por estrella): la cuadratura de hoy se queda. `radioSueloMag` se queda. #551 se ejecuta. |
| 4. Contraste y `SB_SUELO_PINTADO` | En la capa, la estrella se mide contra el umbral (`mlim`), codificada sobre `Fref`. En pantalla se compone sobre `Fcielo`, no sobre el fondo pintado. La guarda deja de aplicarse a la estrella (va con #551). |
| 5. Listones | Prerregistrados abajo para #551 y #666. #550 no tiene: se cierra. |
| 6. Techo de g ≤ 2 | Se queda. La jerarquía entre brillantes la lleva el radio de la aureola (#666). |
| 7. Ley de #666 | `umbral` = 28, en unidades de `CFG.aureolaRadio`. Cociente Σ_pantalla(g 0)/Σ_pantalla(g 2) ≥ ×1,50 con f_e 40 y 12, y ≥ ×1,35 con f_e 2,5. |
| 8. Capa en 8 bits | Si un día tiene que ser flujo fiel, la vía es acumular en float. `hdrRescate` queda descartado (#667). |

## P1. El brillo: margen sobre el umbral, no flujo

**Decisión: no.** Con `d ≤ P_eye`, el ΣF lineal de la capa de estrellas **no**
tiene que ser constante al cambiar de ocular. La capa es un marco
**perceptual** (ADR 0006): su valor codifica el margen de detección
`mlim − g` con la rampa del ADR 0018 y la pendiente del ADR 0019. El efecto
perceptual del fondo más oscuro vive en `mlim`, que sube con el aumento hasta
el corte de fondo nulo (ADR 0030, Q2), y entra en la capa a través del alpha.

La invariancia fotométrica de la referencia sí se cumple, en el marco donde
vive la fotometría: la magnitud `g` de la estrella no cambia con el ocular, y
la luz que entra en `magLimite` es la de toda la apertura mientras `d ≤ P_eye`.
Lo que crece es el margen, porque baja el umbral.

Por qué no se pasa la capa a flujo:

1. **El efecto del fondo oscuro es de umbral, y el umbral ya está en `mlim`.**
   Es la regla 3 del ADR 0018: la rampa anclada a `mlim` es la ley de flujo
   sobre el umbral. Para que ΣF fuera constante habría que quitar `mlim` del
   alpha y volver a meterlo en otra capa. Una estrella cerca del umbral tiene
   que aparecer poco a poco al subir aumentos, así que esa otra capa también
   necesitaría un desvanecido que dependa de `mlim − g`. Serían dos leyes
   para el mismo margen.
2. **Lo que ve el observador no crece ×6.** El ΣF lineal decodifica la capa
   con `flujoDeValor`, que es exponencial en `v`. El mismo cambio, en
   pantalla, es moderado. Con g 10 (`auditoria_estrellas_544.txt`), de 40 a
   9 mm ΣF crece ×3,76 (194 → 729) y Σ de pantalla ×1,47 (1108 → 1628).
3. **«No multiplicativa» es lo esperado.** El cociente depende de g (×5,2 con
   g 6, ×9,4 con g 12,5) porque una misma bajada del umbral pesa más cerca de
   él. Es el comportamiento de Fechner que la rampa codifica.

Lo que sí es ΣF: la cantidad aditiva que `pintarFot` compone con la luz
difusa y con otras estrellas (#541). Es perceptual en origen, pero aditiva.
Por eso P3 exige que la **geometría** la conserve: el aumento reparte la luz de
una estrella, pero no la crea ni la destruye.

Consecuencias:

- **#550 se cierra sin ejecutar**, con enlace a este ADR.
- **#549 (d > P_eye) mide en el marco de la ley.** La pupila recorta la
  estrella en `Δm = 5·log10(d/P_eye)` sobre el margen. En pantalla ese
  recorte no sale como un factor ×(P_eye/d)² sobre ΣF. Los criterios 1 y 3
  de #549 piden hoy ese cociente en ΣF lineal, y hay que reescribirlos sobre
  `mlim` (o sobre `mlim − g`) antes de ejecutarla.
- **La aureola también es perceptual** (decisión del grilling del
  2026-12-01). Su ΣF lineal se mide y se documenta, pero no se exige.

## P2. La apertura: I1 se sigue cumpliendo, sin la rama B

La ley de P1 es la de producción (`CFG.alfaPorFlujo = false`), así que I1 de
`scripts/test_alfa_apertura.js` sigue en verde. Además se mide con el arnés de
#544 en los dos marcos: misma M y misma f/D, con 200 mm/1200 frente a
400 mm/2400 (`apertura_548.txt`).

| g | M | ×ΣF lineal 400/200, ley A | ×Σ pantalla 400/200, ley A | ×ΣF lineal 400/200, rama B |
|---|---|---|---|---|
| 6 | 48 / 100 / 200 | ×3,06 / ×5,23 / ×3,97 | ×2,03 / ×2,14 / ×2,25 | ×0,97 / ×0,95 / ×0,95 |
| 10 | 48 / 100 / 200 | ×1,57 / ×2,47 / ×3,22 | ×1,20 / ×1,32 / ×1,54 | ×0,88 / ×0,86 / ×0,90 |
| 12,5 | 48 / 100 / 200 | ×1,67 / ×2,48 / ×2,99 | ×1,42 / ×1,52 / ×1,89 | ×0,95 / ×1,00 / ×0,93 |

- **Ley A.** Las 18 celdas son > 1: más apertura pinta la estrella más
  brillante en los dos marcos.
- **Rama B.** En el marco lineal falla en 8 de 9 celdas y empata en la otra:
  el arnés discrimina igual que el test.
- **La rama B sigue fuera.** `CFG.alfaPorFlujo` queda en `false`, como banco de
  comparación (ADR 0018).

## P3. El tamaño: el suelo manda hasta `r_fís = suelo`, y el aumento solo reparte

**Decisión.** Se queda la cuadratura de `radioEstrella`:
`Rtot = √(suelo² + r_fís²)`. El suelo de visibilidad deja de mandar cuando el
radio físico (`radioImagenEstelar` en px de lienzo) **alcanza el suelo de esa
estrella**. Ese cruce no es una constante nueva: es el mismo en el que hoy
arranca `factorDilucion`. Para g 10, `fwhm_548.txt` da:

| D | suelo (px) | M del cruce |
|---|---|---|
| 70 mm | 2,18 | 333× |
| 200 mm | 2,41 | 667× |

Con g 6 el suelo es mayor (4,35 px con 200 mm), así que la física llega más tarde.

**#551 se ejecuta.** Por encima del cruce, la imagen hoy no es la física:

- **FWHM lineal.** Respecto a la de `M·√((1,03λ/D)² + seeing²)` va de ×1,29
  a ×1,42 con 70 mm, y de ×0,73 a ×0,75 con 200 mm por encima de 667×. El
  signo cambia con D porque `radioImagenEstelar` mezcla el radio del primer
  nulo de Airy con la HWHM del seeing. Eso es #547, y #551 depende de él.
- **ΣF.** La dilución de hoy conserva ΣV, no ΣF. Con 70 mm y `mlim`
  congelado, ΣF va de 91 (70×) a 155 (333×) y luego cae a 53 (1000×).

Las dos cosas fallan los listones de abajo.

**La ley de #551: el aumento reparte, no crea luz.** Con el margen fijo
(`mlim` congelado), el ΣF lineal de una estrella no depende del término físico,
y el término físico solo cambia cómo se reparte. Hoy no se cumple en ninguno
de los dos regímenes:

- **Por debajo del cruce**, sin dilución, Rtot crece con el alpha fijo y ΣF
  sube un +70 % (70 mm, 70× → 333×).
- **Por encima**, la dilución reparte ΣV, y en una capa logarítmica eso baja
  ΣF.

Cómo conservarlo (por ejemplo, corregir el alpha en el dominio del flujo y no
en el de `v`) es decisión de #551.

**`radioSueloMag` se queda.** Hay tres razones:

1. Es la convención de atlas que codifica el brillo en el tamaño mientras manda
   el suelo. Es la misma idea que P6 aplica a la aureola.
2. Lleva el segundo canal de la apertura (`factorApertura` en `sueloEstrella`,
   regla 2 del ADR 0018). I2 de `test_alfa_apertura.js` lo vigila: quitarlo
   rompería ese canal.
3. En el régimen físico se apaga sola por la cuadratura.

El precio es que una estrella brillante tarda más en mostrar la física, porque
su suelo es mayor. Se acepta.

**El tamaño de la aureola frente al aumento sigue la misma ley que el suelo.**
Es una convención en px que solo depende de `escalaEstrellas(afov, size)`, no
de M. Hay además una razón física: la aureola es dispersión en el ojo, que no
escala con el aumento del telescopio.

## P4. El contraste: contra el umbral en la capa, contra el cielo en pantalla

**En la capa**, la estrella se mide contra su umbral (`mlim − g`). `Fref`
(sqm 21) no es un fondo: es la constante con la que se codifica `v`, para que
la capa no dependa del cielo de la escena (comentario de `pintarFot` sobre la
contaminación lumínica). Se queda.

**En pantalla**, la estrella se suma sobre `Fcielo`, el cielo de la escena
antes de la pupila, y **no** sobre el fondo pintado (SBe, que lleva `dim`).
Medirla contra el fondo pintado contaría dos veces la ganancia del fondo
oscuro, que ya está en `mlim`. De 40 a 2,5 mm, SBe sube 6,02 mag (21,35 →
27,37, un factor ×256 de contraste) mientras `mlim` sube 1,54 mag
(`auditoria_estrellas_544.txt`).

**`SB_SUELO_PINTADO` y el pico a mucho aumento.** Hoy la guarda se aplica
también a la estrella. Con `SBe > 25,08`, `FcieloPintado = 10^(−0,4·25,08)/(dim·T)`
crece al bajar `dim` y comprime la estrella. Es correcto para un objeto
extenso, que pierde luz con `dim` igual que el cielo. No lo es para una fuente
puntual con `d ≤ P_eye`, que no la pierde. Medido en `suelo_pintado_548.txt`:

| D | g | M | `mlim` | pico − fondo hoy (DN) | sin la guarda (DN) |
|---|---|---|---|---|---|
| 200 | 10 | 133 / 480 / 1000 | 14,74 / 14,89 / 14,89 | 169 / 104 / 13 | 169 / 178 / 110 |
| 70 | 10 | 333 / 700 / 1000 | 12,61 | 9 / 0 / 0 | 93 / 31 / 14 |
| 70 | 6 | 333 / 700 / 1000 | 12,61 | 120 / 7 / 1 | 243 / 135 / 75 |

Con 70 mm a 700×, la g 10 desaparece de la pantalla aunque `mlim` dice que
está 2,6 mag por encima del límite. La pantalla y la magnitud límite cuentan
dos historias distintas, que es justo lo que el ADR 0010 quería evitar.

**Decisión.** La guarda deja de aplicarse a la capa de estrellas. Para la
estrella, la protección contra un cielo irreal se pone sobre `sqm`, sin `dim`.
El pico de una estrella sobreaumentada baja por el **reparto** de P3 (ΣF
conservado en un disco mayor), no por la guarda.

Los dos cambios van juntos en #551. Sin la guarda y sin conservar ΣF, la
estrella engorda en brillo a mucho aumento: Σ de pantalla de la g 10 con
200 mm pasa de 1628 a 2984 entre 133× y 1000× (columna «sin la guarda»). Para
las capas difusas la guarda sigue como la dejó el ADR 0030.

## P5 y P6. Las estrellas brillantes

**El techo de g ≤ 2 se queda** (alpha = 1 y la aureola en `aureolaAlfaMax`). En
una estrella aislada no se ve: `pintarFot` deja el núcleo en 225–255 DN para
toda g ≤ 6 (#546). Subirlo no cabe en un sprite de 8 bits.

**La jerarquía entre las brillantes la lleva el radio de la aureola (#666).**
La ley es la del grilling: amplitud desde g, crecimiento en radio por encima
del tope y compresión sin codo. `aureola_548.txt` prueba un prototipo de esa
ley sobre el render de producción. Para no tocar el módulo, fija
`CFG.aureolaRadio` por estrella.

El «×1,23» de #546 y del criterio 2 de #666 es ΣF lineal sin tope. **Hoy, en
pantalla, el cociente Σ_pantalla(g 0)/Σ_pantalla(g 2) es ×1,023**: g −1,5, 0
y 1 dan el mismo Σ (23 072 con f_e 40), así que la monotonía del criterio 1 de
#666 hoy falla.

## P7. Capa de 8 bits

- **Flujo fiel.** Si algún día algo tiene que leer la capa de estrellas como
  flujo fiel, la vía es **acumularla en coma flotante**. Hoy el tope de 255 se
  come el 61–69 % de ΣF con g ≤ 2 y no se ve en pantalla (#546). No se abre
  ticket: con P1, nada lo exige.
- **`hdrRescate` se descarta**, ya borrado en #667. Era una segunda pasada a
  1/16 en 8 bits y metía un +12–17 % de ΣF con g ≤ 2 por el redondeo del
  núcleo (`recorte_estrellas_546.txt`).

## Prerregistro

Se fija antes de implementar #551 y #666. Las cifras de «hoy» son los casos
malos, medidos en `main` (`bf54427`) y versionados. Las de «predicción» salen
de un prototipo o de álgebra, y se dice de cuál.

### #550

Sin listones: P1 la cierra.

### #551. El aumento reparte la luz y la imagen crece donde se puede ver

El arnés de todos los listones es `scripts/harness_auditoria_estrellas.js`
(#544). La rejilla es la misma para todos:

- **Equipos:** D 70 mm (f 700) y D 200 mm (f 1200).
- **Estrellas:** g ∈ {6, 10}, en el centro, blancas y sin araña.
- **Oculares:** los que dan d ≤ 1 mm (`mlim` congelado), hasta 1000×.

Los oculares de `fwhm_548.txt` y `suelo_pintado_548.txt` son el mínimo. Cada
listón dice su marco, y ningún assert mezcla los dos (ADR 0006).

**L551-1. ΣF se conserva (marco lineal).** Con `mlim` congelado,
ΣF(M)/ΣF(M₀) ∈ [0,90; 1,10] en toda la rejilla. M₀ es el aumento con d = 1 mm:
70× con 70 mm y 200× con 200 mm.

- **Caso malo (hoy, g 10):** 70 mm da 1,70 (333×) y 0,58 (1000×); 200 mm da
  1,75 (667×) y 0,52 (1000×) (`fwhm_548.txt`). Rechazado.
- **Por qué ±10 % y no ±5 %:** en sprites de 2–3 px la forma de muestrear
  mueve ΣF hasta un 23 % (#544), y Rtot va de 2,2 a 6,9 px. La banda sigue
  rechazando el caso malo con un margen de ×4 (el error más pequeño de
  hoy es −42 %).

**L551-2. La FWHM sigue a la física donde manda (marco lineal).** Donde
`r_fís/suelo ≥ 1,76`, FWHM lineal / FWHM física ∈ [0,85; 1,15]. La FWHM física
es `M·√((1,03λ/D)² + seeing²)`, con λ = 550 nm y seeing = `CFG.seeingArcsec`.

- **De dónde sale el 1,76:** con la cuadratura, Rtot/r_fís = √(1 + (suelo/r_fís)²),
  que vale ≤ 1,15 si y solo si `r_fís/suelo ≥ 1/√(1,15² − 1) = 1,761`. Es la
  predicción algebraica si #547 calibra el sprite para que `Rtot = r_fís` dé
  la FWHM física.
- **Caso malo (hoy):** 70 mm da ×1,33 (700×, r_fís/suelo 2,10) y ×1,29
  (1000×, 2,99) (`fwhm_548.txt`). Rechazado.
- **Alcance:** solo las celdas con r_fís/suelo ≥ 1,76. Con 200 mm y g 10
  ninguna lo alcanza hasta 1000×, así que el listón se juzga con 70 mm. Entre
  1 y 1,76 solo se exige L551-3.

**L551-3. Sin saltos (marco lineal).** Con oculares en progresión geométrica de
razón ≤ 1,1 se exigen dos cosas entre oculares consecutivos:

- `|Δ ln FWHM| ≤ |Δ ln M| + 0,02`: ningún paso crece más rápido que el aumento,
  con un 2 % de holgura;
- `|Δ ln ΣF| ≤ 0,05`.

- **Caso malo:** el salto del −50 % de la dilución vieja (fila E de la
  auditoría) da `|Δ ln| = 0,69`. Rechazado.

**L551-4. La estrella no desaparece (marco pantalla, test aparte).** Para toda
celda de la rejilla con `g ≤ mlim − 2`, pico − fondo ≥ 20 DN.

- **Caso malo (hoy):** 70 mm g 10 da 9 DN (333×) y 0 DN (700×); 70 mm g 6 da
  7 DN (700×); 200 mm g 10 da 13 DN (1000×) (`suelo_pintado_548.txt`).
  Rechazado.
- **Predicción** para la celda más débil (70 mm, g 10, 1000×), por álgebra
  sobre las cifras medidas:
  - con L551-1, ΣF se queda en el valor de 70× (91) y no en el de 333× (155);
  - el sprite es autosimilar, así que el flujo de pico va como ΣF/Rtot²;
  - sin la guarda, el pico a 333× es v = 93 (flujo de pico 46,6·Fref,
    `suelo_pintado_548.txt`, Rtot 3,07);
  - a 1000×: 46,6 · (91/155) · (3,07/6,87)² = 5,5·Fref, que da v ≈ 45 DN.

  El listón de 20 DN deja un margen de ×4 en flujo.

**Signo predicho por celda:**

- **Pico de pantalla:** sube en toda celda con SBe > 25,08 (es quitar la
  guarda).
- **ΣF:** baja donde hoy está por encima de ΣF(M₀) (70 mm de 140× a 467×;
  200 mm de 300× a 667×) y sube donde está por debajo (70 mm desde 583×;
  200 mm a 1000×).

Un cambio con el signo contrario en alguna celda se revisa antes de seguir.

**Fuera de alcance:**

- d > P_eye (#549);
- `sqm` ≠ 21: los tests de la guarda de cielo irreal deben seguir en verde,
  sin listón nuevo;
- la fase subpíxel (#664);
- el color y la araña.

**Sin grados de libertad ni amplitud libre:** ningún listón ajusta un
parámetro con los datos que juzga. El calibrado del sprite viene de #547, que
es una entrada y no un ajuste.

### #666. El radio de la aureola por encima de su tope

**La ley, con sus unidades.**

- **Exceso:** `exceso = aureolaAlfaK · (D/aureolaAperturaRef)² · 10^(−0,4·g) / aureolaAlfaMax`.
- **Radio sin comprimir:** con `exceso ≤ 1`, `r = aureolaRadio` y nada cambia.
  Con `exceso > 1`, `r = aureolaRadio · √exceso`.
- **Compresión:** `f(r) = r` si `r ≤ umbral`, y
  `f(r) = umbral + 2·(√(1 + r − umbral) − 1)` si no.
- **Radio dibujado:** `Ra = f(r) · escalaEstrellas(afov, size)`.

`r` y `umbral` van en **unidades de `CFG.aureolaRadio`**: px de un lienzo de
720 px con AFOV `CFG.escalaMagAfov` (60°). En ese lienzo coinciden con los px
de lienzo de `Ra`.

#666 pedía `r` en px de lienzo. Se cambia porque la compresión no es lineal:
aplicada sobre `Ra`, un lienzo Retina (×2) o un AFOV distinto cambiaría la
forma de la aureola, y el resto del dibujo de estrellas no depende del tamaño
del lienzo (`escalaLienzo`).

**El `umbral` = 28, es decir, 2 · `aureolaRadio`.** Es una regla, no un ajuste:
la compresión empieza donde el radio dobla el de hoy (exceso 4, 1,5 mag por
encima del tope). Tiene dos consecuencias:

- **Los dos codos quedan separados.** El codo del tope (exceso 1) y el de la
  compresión (exceso 4) caen a 1,5 mag, 15 pasos de 0,1 mag, así que el
  criterio 3 de #666 los puede medir por separado. Con `umbral` = 14 caerían
  en el mismo sitio.
- **El radio queda acotado.** Con 200 mm, Sirio (g −1,5) queda en 38,6
  (`aureola_548.txt`), por debajo de 3 · `aureolaRadio`: Ra = 34 px en el
  lienzo de 720 px con AFOV 68°. Sin compresión serían 66,8.

No hay parámetro libre: `aureolaRadio`, `aureolaAlfaK` y `aureolaAlfaMax` no
se tocan (fuera de alcance en #666).

**L666-1. Cociente (marco pantalla).** Σ_pantalla(g 0)/Σ_pantalla(g 2), medido
con el arnés y el equipo de referencia:

| f_e | listón | predicción (prototipo, `umbral` 28) | hoy | `umbral` 21 (compresión de más) |
|---|---|---|---|---|
| 40 | ≥ ×1,50 | ×1,580 | ×1,023 | ×1,380 |
| 12 | ≥ ×1,50 | ×1,568 | ×1,023 | ×1,375 |
| 2,5 | ≥ ×1,35 | ×1,421 | ×1,014 | ×1,301 |

- **Margen:** el listón queda un 4,3–5,1 % por debajo de la predicción. Cubre el
  ±3 % frente a Chrome (criterio 7 de #666) y el redondeo.
- **Caso malo rechazado:** hoy (sin crecer) y una compresión de más
  (`umbral` 21) caen por debajo en las tres filas.
- **Lo que este listón no rechaza:** la fórmula literal de Stellarium (factor 1
  en vez de 2) deja la g 0 en r = 29,5, entre las columnas de 21 y 28, y
  pasaría. El codo lo caza el criterio 3 de #666, no este.

**L666-2. Monotonía (marco pantalla).** Σ_pantalla crece estrictamente al bajar
g en {−1,5; 0; 1; 2; 3; 4; 6}, con f_e 40, 12 y 2,5.

- **Predicción:** el prototipo es monótono en las tres.
- **Caso malo:** hoy falla en las tres (g −1,5, 0 y 1 empatan).

**Signo predicho por celda:**

- **Con 200 mm y g ≥ 2,** Δ = 0 exacto: `exceso` vale 0,906 en g 2 y menos en
  las más débiles, así que Ra no cambia.
- **Con g ≤ 1,** Σ sube.

Una celda con g ≥ 2 que cambie es un fallo de implementación.

**Alcance:**

- Solo 200 mm, estrella aislada en el centro, blanca, sin araña.
- Con 406 mm el tope se pasa ya con g < 3,43, pero ninguna estrella de M13
  llega (criterio 4a de #666).
- El coste (criterio 6) y la revisión visual quedan como los escribe #666.

## Revisión del prerregistro

Pendiente: la anota el commit que cierre los huecos del revisor.
