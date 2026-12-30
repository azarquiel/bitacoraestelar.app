Fecha: 2026-12-01
Estado: aceptado (decisión) · prerregistro de #551 enmendado tras #547 · #666 abierto · enmienda #751 (suelo por magnitud 30 / 6,8, prerregistro) · base de L666-1 cambiada por 0061 (#664 y #810) · enmienda #807 (fase promediada) prerregistrada y no aceptada: 1,1503 > 1,15 · enmienda #807 (2) (8×8 submuestras) no aceptada: el submuestreo no es la causa · enmienda #807 (3) (término del píxel) no aceptada · enmienda #807 (4) (banda [0,84; 1,16] con fase promediada) aceptada: L551-2 verde · P4 enmendada por `0071-la-cruz-de-la-arana-es-la-de-la-difraccion.md` (#882: la cruz de la araña pierde brillo con la pupila de salida)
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
`simulador_ocular/docs/validacion/` que se citan en cada sitio. Los cuatro
de este ADR los produce `node scripts/spike_548_medidas.js <modo>`:
`apertura` da `apertura_548.txt`, `fwhm` da `fwhm_548.txt`, `aureola` da
`aureola_548.txt` y `suelo` da `suelo_pintado_548.txt`. Equipo de referencia salvo que se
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
- **Una celda sale del régimen.** Con M 48, el 400 mm da d = 8,3 mm, por
  encima de P_eye: esa celda ya es de #549. I1 se cumple igual.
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
| 200 mm | 2,41 | ≈ 667× (r_fís/suelo 0,99) |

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
  núcleo (`recorte_estrellas_546.txt`). El criterio 8 de #548 dice +14–17 %; la cifra del
  volcado y del comentario de #667 es +12–17 %.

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

- **Caso malo (hoy):** `suelo_pintado_548.txt`, columna ΣF/Fref. Rechazado en
  las cuatro combinaciones:
  - 70 mm, g 10: 1,70 (333×) y 0,58 (1000×);
  - 70 mm, g 6: 1,46 (333×) y 0,083 (1000×);
  - 200 mm, g 10: 1,75 (667×) y 0,52 (1000×);
  - 200 mm, g 6: 1,82 (1000×).
- **Por qué ±10 % y no ±5 %:** mover la misma estrella medio píxel ya cambia ΣF
  de −10,24 % a +5,46 % según el ocular (`posicion_campo_546.txt`), y Rtot va
  de 2,2 a 7,1 px. La fase de la estrella del centro es la misma en toda la
  rejilla, pero el muestreo del sprite cambia con Rtot. La banda sigue
  rechazando cada combinación por su peor celda: el menor de esos errores es
  +70 % (70 mm, g 10, 333×).

**L551-2. La FWHM sigue a la física donde manda (marco lineal).** Donde
`r_fís/suelo ≥ 1,76`, FWHM lineal / FWHM física ∈ [0,85; 1,15]. La FWHM física
es `M·√((1,03λ/D)² + seeing²)`, con λ = 550 nm y seeing = `CFG.seeingArcsec`.

- **De dónde sale el 1,76:** con la cuadratura, Rtot/r_fís = √(1 + (suelo/r_fís)²),
  que vale ≤ 1,15 si y solo si `r_fís/suelo ≥ 1/√(1,15² − 1) = 1,761`. Es la
  predicción algebraica si #547 calibra el sprite para que `Rtot = r_fís` dé
  la FWHM física.
- **En px de lienzo** (criterio 1 de #551; 720 px, AFOV 68°, `fwhm_548.txt`),
  el umbral es `r_fís ≥ 1,761 · suelo`:
  - 70 mm: 3,84 px (g 10) y 5,00 px (g 6);
  - 200 mm: 4,24 px (g 10) y 7,66 px (g 6).
- **Caso malo (hoy):** 70 mm, g 10 da ×1,33 (700×, r_fís/suelo 2,10) y ×1,29
  (1000×, 2,99). Rechazado.
- **Signo predicho:** con 70 mm y g 10 el cociente baja (de 1,33 y 1,29 a
  ≤ 1,15). Con 70 mm y g 6 a 1000× (r_fís/suelo 2,30) hoy da 0,94, ya dentro
  de la banda: no se predice signo, solo que siga dentro. Que el error cambie
  de signo con g dice que la FWHM del sprite depende del `blur` de cada
  estrella. Eso lo tiene que absorber el calibrado de #547.
- **Alcance:** solo las celdas con r_fís/suelo ≥ 1,76. Con 200 mm ninguna lo
  alcanza hasta 1000× (g 10 llega a 1,48 y g 6 a 0,82), así que el listón se
  juzga con 70 mm. Entre 1 y 1,76 solo se exige L551-3.

**L551-3. Sin saltos de tamaño (marco lineal).** Con oculares en progresión
geométrica de razón ≤ 1,1, al subir M entre oculares consecutivos
`−0,02 ≤ Δ ln FWHM ≤ Δ ln M + 0,02`: la imagen no encoge al subir el aumento
y ningún paso crece más rápido que él, con un 2 % de holgura. Se juzga en la
rejilla, con `mlim` congelado. Fuera de ella la FWHM lineal sí baja al subir
el alpha (`flujoDeValor` es convexa; 2,80 → 2,65 px de 55 a 40 mm con g 10,
`auditoria_estrellas_544.txt`). Los saltos de ΣF no llevan listón propio: L551-1 ya
acota su nivel en toda la rejilla.

- **Caso malo:** cambiar de régimen de golpe para cumplir L551-2 sin la
  cuadratura (`Rtot = r_fís` en cuanto `r_fís ≥ 1,761·suelo`). En el cambio,
  Rtot pasa de √(1 + 1,761²)·suelo = 2,025·suelo a 1,761·suelo, así que
  Δ ln = −0,140 con un paso de M nulo. Con un paso de razón 1,1 da −0,044 (r
  justo bajo el umbral antes del paso) o −0,070 (r justo en él después).
  Las tres cifras quedan por debajo de −0,02. Rechazado.
- **Signo predicho:** Δ ln FWHM ≥ 0 en cada paso de la rejilla, porque la
  cuadratura crece con M. Hoy ya pasa: en `fwhm_548.txt`, dentro de la
  rejilla, ninguna FWHM lineal baja al subir M.
- **Cota superior:** no tiene caso malo propio. Está para no dejar pasar un
  salto hacia arriba, y hoy ningún paso de la rejilla se acerca a ella.

**L551-4. La estrella no desaparece (marco pantalla, test aparte).** Para toda
celda de la rejilla con `g ≤ mlim − 2`, pico − fondo ≥ 15 DN.

- **Caso malo (hoy, `suelo_pintado_548.txt`):** rechazado en estas celdas:
  - 70 mm, g 10: 9, 2, 1, 0 y 0 DN (333×, 467×, 583×, 700× y 1000×);
  - 70 mm, g 6: 7 y 1 DN (700× y 1000×);
  - 200 mm, g 10: 13 DN (1000×).
- **Predicción:** columna «pico previsto» del mismo volcado. Toma el flujo de
  pico medido sin la guarda y lo escala por ΣF(M₀)/ΣF(M), es decir, conserva
  ΣF con el perfil diluido de hoy. Es la cota baja: un perfil autosimilar
  concentra más luz en el pico. La celda más débil (70 mm, g 10, 1000×) da
  21 DN, 6 DN por encima del listón.
- **Por qué 15 y no 20 DN:** con 20 DN, la cota baja de la celda más débil
  pasaría por 1 DN.

**Signo predicho por celda:**

- **Pico de pantalla:** en las celdas con SBe > 25,08 (es quitar la guarda) no
  baja más de 3 DN. Sube en todas salvo en las saturadas (≥ 250 DN: 200 mm, g 6, de
  200× a 480×), que se quedan a ±3 DN (la predicción da 252 frente a 255 a 480×).
- **ΣF:** baja donde hoy está por encima de ΣF(M₀) y sube donde está por
  debajo:
  - 70 mm, g 10: baja de 140× a 467×, sube desde 583×;
  - 70 mm, g 6: baja de 140× a 467×, sube desde 583×;
  - 200 mm, g 10: baja de 300× a 667×, sube a 1000×;
  - 200 mm, g 6: baja en todas.

Un cambio con el signo contrario en alguna celda se revisa antes de seguir.

**Los criterios 3, 4 y 6 de #551** son de no regresión (`test_escala.js`,
`test_almaak_doble.js`, `test_lienzo_invariante.js`, `test_frontend.js`) y de
revisión visual. No llevan listón nuevo.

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
  en vez de 2) deja la g 0 en r = 28 + √(1 + 33,47 − 28) − 1 = 29,5 (álgebra sobre el r sin
  comprimir de `aureola_548.txt`), entre las columnas de 21 y 28, y
  pasaría. El codo lo caza el criterio 3 de #666, no este.

**L666-2. Monotonía (marco pantalla).** Σ_pantalla crece estrictamente al bajar
g en {−1,5; 0; 1; 2; 3; 4; 6}, con f_e 40, 12 y 2,5.

- **Predicción:** el prototipo es monótono en las tres.
- **Caso malo:** hoy falla en las tres (g −1,5, 0 y 1 empatan).

**L666-3. Radio acotado (unitario, sin render).** Con 200 mm,
`f(r)` de g −1,5 ≤ 3 · `aureolaRadio` = 42, en las unidades de arriba.

- **Predicción:** 38,61 (`aureola_548.txt`).
- **Caso malo:** sin compresión da 66,77 y `umbral` 42 da 50,15. Rechazado. Es
  el hueco de L666-1 y L666-2, que solo ponen un mínimo: una aureola sin
  acotar los pasaría.
- **Los dos lados quedan cerrados:** `umbral` 21 cumple L666-3 (32,68) pero
  falla L666-1.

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

La hizo un revisor con contexto limpio contra § Prerregistros y § Cifras de
`CODING_STANDARDS.md`, en tres pasadas:

- **`d86971a`.** Huecos:
  - L551-1 sin g 6;
  - L551-2 sin signo y sin el umbral en px;
  - L551-3 con un caso malo de una nota y no de un volcado;
  - L551-4 con una predicción sin origen y un margen real de ×1,2;
  - L666-1 y L666-2 sin cota superior.

  Se cerraron en `c3c067f`: se añadieron g 6, el umbral en px, la columna
  «pico previsto» y L666-3, y el listón de L551-4 bajó a 15 DN.
- **`c3c067f`.** Huecos:
  - L551-3 dejaba pasar su caso malo con un paso de 1,1;
  - el signo de L551-4 contradecía su columna.

  Se cerraron en `900612b`: L551-3 lleva signo y L551-4 dice «no baja más de
  3 DN».
- **`900612b`.** Sin huecos.

Aviso que no es un hueco: con 200 mm, g 10 y 1000×, hoy da 13 DN, a 2 DN del
listón de L551-4. Las demás celdas del caso malo lo rechazan con más margen.

## Enmienda del prerregistro de #551 tras #547 (2026-12-01)

**Por qué.** L551-2 suponía que #547 calibraba el sprite para que `Rtot = r_fís`
diera la FWHM física. #547 (PR #673) dejó `radioImagenEstelar` como HWHM de
Airy ⊕ seeing, pero no tocó el sprite. Con el radio nuevo, ninguna celda de la
rejilla llega a `r_fís/suelo ≥ 1,761`: la mejor, 70 mm, g 10 a 1000×, da 1,760
(`umbral_551.txt`). El listón quedaba vacío. Esta enmienda cierra el calibrado
dentro de #551 y remide los casos malos. Sustituye, solo para #551, a las
cifras de `bf54427`. Lo de #666 no cambia.

**Volcados** (en `main` = `d8361ee`, desde la raíz):

- `node scripts/spike_551_medidas.js rejilla > simulador_ocular/docs/validacion/rejilla_551_main.txt`
- `node scripts/spike_548_medidas.js suelo > simulador_ocular/docs/validacion/suelo_pintado_551_main.txt`
- `node scripts/spike_551_medidas.js umbral > simulador_ocular/docs/validacion/umbral_551.txt`
  y `node scripts/spike_551_medidas.js pasos > simulador_ocular/docs/validacion/pasos_551.txt`.
  Son álgebra y un prototipo numérico de la ley de abajo, sin render.
- `node scripts/spike_551_medidas.js sintetico > simulador_ocular/docs/validacion/sintetico_551.txt`.
  Es el prototipo pasado por el estimador del arnés: el sprite de producción
  con el `(a, Rtot, blur)` del prototipo, decodificado a flujo y medido con
  `fwhmRadial`. Predice la cifra **medida**, no la continua.
- `node scripts/spike_551_medidas.js validar > simulador_ocular/docs/validacion/validar_551.txt`.
  Valida el estimador sintético contra el arnés en `main`, y da la aureola de
  cada estrella y el mayor salto del sesgo entre pasos.
- `node scripts/spike_551_medidas.js sesgo > simulador_ocular/docs/validacion/sesgo_fwhm_551_main.txt`.
  Es el sesgo del estimador de FWHM del arnés: FWHM medida frente a la continua
  del sprite dibujado, `2·ρ½(alfa)·Rtot`, con el `Rtot` y el alfa de cada celda
  de `rejilla_551_main.txt`.

**Rejilla (sustituye a la de arriba).** Es la misma para los cuatro listones:

- D 70 mm (f 700) y 200 mm (f 1200); g ∈ {6, 10}, en el centro, blanca, sin araña.
- Aumentos en progresión geométrica desde M₀ = D (d = 1 mm) hasta 1000×, con
  razón ≤ 1,1: 29 aumentos con 70 mm (razón 1,0997) y 18 con 200 mm (1,0993).

### La ley que se implementa

No tiene parámetros libres: sale del sprite y de la cadena que ya hay.

**El perfil.** `p(ρ)` es el perfil del sprite en `v`, con `ρ` en fracción de su
radio dibujado. Lo dan los stops de `dibujarEstrellaColor`, que no se tocan. El
flujo de cada píxel de la capa es `10^(k·a·p) − 1` (en `Fref`), con
`k = (SB_NEGRO − SB_BLANCO)/2,5 = 4,6` y `a` el alpha del sprite.

1. **Media altura en flujo.** `ρ½(a)` es el radio, en fracción del sprite, donde
   el flujo cae a la mitad del central. No es una constante: con `a` alto, la
   convexidad de `flujoDeValor` estrecha mucho el perfil lineal. Con 200 mm y
   g 6 vale 0,195 con el alpha de la rampa, frente a 0,549 en `v`
   (`umbral_551.txt`). Un calibrado con el `ρ½` de `v` deja L551-2 en
   0,507–0,730 para g 6 en el prototipo (columna «calibrado con ρ½ de v»).
2. **Tamaño.** El término físico se dibuja en las unidades del sprite:
   `Rtot = √(suelo² + (r_fís/ρ½(a))²)`. Donde manda la física, la media altura
   lineal cae en `r_fís` y la FWHM lineal es la física. El suelo sigue siendo el
   radio dibujado de siempre.
3. **ΣF.** `G(a) = ∫₀¹ (10^(k·a·p(ρ)) − 1)·2ρ dρ` es el flujo del sprite por
   unidad de área. El alpha cumple `G(a)·Rtot² = G(a_rampa)·suelo²`: el mismo
   ΣF que un sprite de radio `suelo` con el alpha de la rampa. Sustituye a
   `factorDilucion`, que conservaba ΣV.
4. **El sistema.** El tamaño y ΣF se resuelven juntos: hay un solo `a` en
   `(0, a_rampa]` que cumple las dos ecuaciones, porque
   `G(a_rampa)·suelo²/G(a) − suelo² − (r_fís/ρ½(a))²` baja con `a`. Se busca
   por bisección.
5. **Guarda.** La estrella se compone sobre `Fcielo`, con tope en
   `sqm ≤ SB_SUELO_PINTADO`, sin `dim`. El difuso sigue sobre `FcieloPintado`.
   Cuando `FcieloPintado = Fcielo`, la salida es la de hoy bit a bit.

**Lo que cuesta** (prototipo, `umbral_551.txt`, columna Rtot/hoy):

- En M₀, el disco crece +2–4 % con 70 mm, +14 % con 200 mm y g 10, y +20 % con
  200 mm y g 6. Es el término físico en las unidades del sprite: con 200 mm y
  g 6, `r_fís/ρ½` ya es 3,0 px frente a un suelo de 4,35.
- A 1000×, el disco dibujado es ×1,35–2,37 el de hoy, con alpha menor. Sus alas
  llevan poca luz, y el ΣF y la FWHM lineal son los que piden L551-1 y L551-2.

### Los listones

**L551-1.** La banda no cambia: [0,90; 1,10].

- **Caso malo (hoy, `rejilla_551_main.txt`).** Peor celda de cada combinación:
  - 70 mm, g 10: ×1,777 (566×) y ×0,850 (1000×);
  - 70 mm, g 6: ×1,803 (752×) y ×0,454 (1000×);
  - 200 mm, g 10: ×1,697 (753×) y ×0,815 (1000×);
  - 200 mm, g 6: ×1,560 (1000×).

  Rechazado en las cuatro. El menor de esos errores es +56 % (200 mm, g 6).
- **Predicción:** ×1 por construcción en el continuo. Lo que quede es el
  muestreo del sprite en píxeles, que `posicion_campo_546.txt` acota en
  −10,24 % / +5,46 %.

**L551-2.** La banda no cambia: [0,85; 1,15]. Lo que cambia es dónde se
juzga.

- **La condición algebraica** pasa a ser `r_fís/suelo ≥ 1,761·ρ½(a)`. Es la
  misma álgebra de antes, ahora con el sprite calibrado:
  `FWHM/física = √(1 + (ρ½(a)·suelo/r_fís)²) ≤ 1,15`. En el prototipo
  (`umbral_551.txt`) la cumplen 25 celdas:
  - 70 mm, g 6: de 514× a 1000×, 8 celdas;
  - 70 mm, g 10: de 684× a 1000×, 5 celdas;
  - 200 mm, g 6: de 623× a 1000×, 6 celdas;
  - 200 mm, g 10: de 623× a 1000×, 6 celdas.

  La celda de entrada de cada estrella queda en 1,128–1,149 por construcción.
- **El sesgo del estimador.** La media altura interpolada en píxeles sale más
  ancha que la continua. En `main` (`sesgo_fwhm_551_main.txt`) va de +3,2 % a
  5,7 px a +16,5 % a 2,9 px. Con el prototipo pasado por el estimador
  (`sintetico_551.txt`, columna «sesgo»), no depende solo del ancho, sino del
  perfil: con 70 mm, g 10 es +0,1 % / +1,4 %; con 70 mm, g 6, +5–8 %; y con
  200 mm, g 6, +11–15 % aun con FWHM ≥ 5 px, con saltos de paso a paso por el
  píxel (de +16 % a +46 % entre 200× y 753×).
- **La predicción es la medida, no la continua:** columna «medida/física» de
  `sintetico_551.txt`. Por eso las celdas de entrada, a 1,128–1,149 en el
  continuo, salen por encima de 1,15 al medirse.
- **Celdas que se juzgan.** Quedan congeladas aquí, no se recalculan con el
  módulo bajo prueba. La regla: de las 25 de la condición algebraica, las que
  cumplen a la vez
  - FWHM física `2·r_fís ≥ 5 px`, que deja 16;
  - y medida prevista (`sintetico_551.txt`) dentro de [0,85; 1,15], que deja 9.

  Fuera quedan siete celdas, por el sesgo del píxel, que es del orden de la
  banda: ahí el listón mediría el estimador, no la ley.
  - 70 mm, g 6: 684× y 752× (1,155 y 1,152);
  - 70 mm, g 10: 684× (1,165);
  - 200 mm, g 6: 828×, 910× y 1000× (1,186–1,244);
  - 200 mm, g 10: 828× (1,174).

  | D | g | M | prevista (medida) | hoy | sin calibrar (medida) | ρ½ de v (medida) |
  |---|---|---|---|---|---|---|
  | 70 | 6 | 827 / 909 / 1000 | 1,126 / 1,104 / 1,108 | 0,539 / 0,531 / 0,520 | 0,540 / 0,520 / 0,497 | 0,705 / 0,695 / 0,673 |
  | 70 | 10 | 752 / 827 / 909 / 1000 | 1,129 / 1,120 / 1,102 / 1,075 | 0,806 / 0,779 / 0,774 / 0,765 | 0,824 / 0,809 / 0,768 / 0,767 | 1,038 / 0,985 / 1,019 / 1,003 |
  | 200 | 10 | 910 / 1000 | 1,138 / 1,138 | 0,631 / 0,620 | 0,636 / 0,621 | 0,821 / 0,797 |

  «hoy» sale de `rejilla_551_main.txt`; el resto, de `sintetico_551.txt`. Las
  otras 16 celdas de la rejilla con `r_fís/suelo ≥ 1,761·ρ½(a)` se miden y se
  vuelcan, pero no se juzgan. Es alcance, por escrito.
- **El estimador sintético, validado** (`validar_551.txt`, tabla 1). El
  `(alfa, Rtot)` de `main` pasado por `fwhmSintetica` da la FWHM que midió el
  arnés:
  - en las 52 celdas con M ≥ 300, mediana 0,09 % y peor 2,4 % (70 mm, g 10,
    387×, Rtot 2,63 px);
  - con Rtot ≥ 4,7 px, que es el tamaño de los 9 sprites juzgados (de 4,88 a
    10,18 px), el peor es 0,17 % (8 celdas, Rtot de 4,75 a 5,32 px).

  El volcado redondea Rtot a 0,01 px, así que eso es la cota.
- **Margen:** la medida prevista va de 1,075 a 1,138. La peor celda queda un
  1,05 % por debajo de 1,15, por encima del 0,17 % de error del sintético. Lo
  que el prototipo no copia es la aureola. Según `validar_551.txt` (tabla 2),
  solo 200 mm, g 6 pasa el corte de dibujo (0,00796 > 0,004), y no se juzga.
- **Caso malo 1 (hoy):** de 0,520 a 0,806. Rechazado en las 9.
- **Caso malo 2 (sin calibrar,** el `Rtot` de hoy con ΣF conservado, medido):
  de 0,497 a 0,824. Rechazado en las 9.
- **Caso malo 3 (calibrado con el `ρ½` de `v`,** medido). Es la primera
  versión de esta enmienda, antes de ver que el perfil lineal depende de `a`.
  Pasa en las cuatro de 70 mm, g 10 (0,985–1,038), porque su `a` es bajo. En
  las otras cinco da de 0,673 a 0,821: rechazado.
- **Signo predicho:** el cociente sube en las 9.

**L551-3.** La regla y el caso malo algebraico no cambian.

- **Hoy** (`rejilla_551_main.txt`) ya pasa. Ningún paso baja
  (`Δln FWHM ≥ 0,000`), y el mayor `Δln FWHM − Δln M` es +0,013 (70 mm, g 10,
  752×).
- **Signo predicho:** `Δln FWHM ≥ 0` en cada paso. Al subir M, `Rtot` crece,
  el alpha baja y `ρ½(a)` sube: las tres cosas ensanchan la media altura
  lineal.
- **Continuo (prototipo, `pasos_551.txt`):** en los 90 pasos, `Δln FWHM`
  va de +0,0068 a más, y `Δln FWHM − Δln M` no pasa de −0,0068 (70 mm, g 6,
  1000×).
- **Medido (`sintetico_551.txt`).** El estimador mide a saltos de píxel:
  - Con 70 mm (g 6 y 10) y con 200 mm, g 10, `Δln FWHM` va de 0,000 a más,
    y `Δln FWHM − Δln M` llega como mucho a +0,015 (70 mm, g 10, 468×). Las
    dos cotas aguantan.
  - Con 200 mm y g 6, un paso da +0,0203 (753×) frente a −0,029 en el
    continuo. Es el salto del píxel de L551-2.
- **Alcance:** L551-3 se juzga en 70 mm (g 6 y 10) y en 200 mm, g 10. Con
  200 mm y g 6 se mide y se vuelca, pero no se juzga. Lo que importa en un
  listón de pasos no es el nivel del sesgo sino cuánto salta entre un paso y
  el siguiente. Según `validar_551.txt` (tabla 3), el mayor `|Δln sesgo|` por
  estrella es:
  - 0,0231 en 70 mm, g 6;
  - 0,0446 en 70 mm, g 10;
  - 0,0262 en 200 mm, g 10;
  - 0,0556 en 200 mm, g 6, a 685×.

  Solo en 200 mm, g 6 ese salto deja un paso previsto fuera de la cota:
  +0,0203 a 753×. En las otras tres los saltos caen donde el continuo tiene
  margen, y el peor paso previsto es +0,015.
- **Caso malo:** el algebraico de arriba (−0,140, −0,044, −0,070) sigue
  rechazado en las tres estrellas que se juzgan. Es un salto de régimen, no
  depende de D ni de g.

**L551-4.** El listón no cambia: 15 DN.

- **Caso malo (hoy, `rejilla_551_main.txt`):** rechazado en estas celdas:
  - 70 mm, g 10: de 13 a 0 DN, de 265× a 1000×;
  - 70 mm, g 6: 10 DN a 1000×.

  Con 200 mm, g 10 y 1000×, hoy da 26 DN: el aviso de arriba ya no aplica.
- **Predicción (cota baja):** con sqm 21 y sin la guarda, `Fcielo = Fref`. El
  incremento de pantalla del centro es entonces `255·a` antes de
  `adaptacionLocal`, que lo sube un 27 %: hoy, 70 mm, g 10, 1000× da 43 DN con
  `a` 0,134 (`suelo_pintado_551_main.txt`, `rejilla_551_main.txt`). La celda con
  menor `a` es 70 mm, g 10, 1000×, con `a` 0,094 (`umbral_551.txt`):
  `255·a` = 24 DN, 9 por encima del listón. Con el +27 % serían unos 30.
- **Signo predicho del pico de pantalla:**
  - sube en toda celda donde hoy marca < 100 DN, porque hoy lo aplastan la
    guarda y la dilución en `v`;
  - en el resto no se predice signo, porque quitar la guarda lo sube y
    conservar ΣF lo baja. Solo se exige ≥ 15 DN.
- **Signo predicho de ΣF:** baja donde hoy `ΣF/ΣF₀ > 1,10`, sube donde hoy
  `< 0,90`, y donde hoy ya está en la banda sigue dentro.

**Alcance y fuera de alcance:** los de arriba, sin cambios.

**Grados de libertad:** ninguno. Ningún listón ajusta nada con los datos que
juzga.

- `p(ρ)` son los stops del sprite, que no se tocan.
- `k` sale de `FOT.SB_NEGRO − FOT.SB_BLANCO`.
- El tope de la guarda es el `SB_SUELO_PINTADO` de siempre.
- La bisección no tiene tolerancia libre: converge a la raíz.

### Revisión de la enmienda

La hizo un revisor con contexto limpio, contra § Prerregistros y § Cifras de
`CODING_STANDARDS.md`, en cuatro pasadas:

- **`f5c4cae`.** Tres huecos:
  - L551-2 tomaba sus celdas del módulo bajo prueba;
  - L551-2 no acotaba el sesgo del estimador de FWHM;
  - L551-3 no volcaba todos los pasos.

  Se cerraron en `e5ada90`, con celdas congeladas, `sesgo_fwhm_551_main.txt` y
  `pasos_551.txt`.
- **`e5ada90`.** Dos huecos:
  - el sesgo con FWHM ≥ 5 px salía de dos celdas de 70 mm, g 10, y no valía
    para las g 6;
  - el ruido del estimador entre pasos (hasta −0,039) rompía la cota baja de
    L551-3.

  Se cerraron en `a167ace`: `sintetico_551.txt` pasa el prototipo por el
  estimador y predice la medida.
- **`a167ace`.** Tres huecos:
  - la regla de L551-2 dejaba 16 celdas y el texto decía 12;
  - el sintético no estaba validado contra el arnés, y la cifra de la aureola
    no tenía volcado;
  - el motivo para sacar de L551-3 a 200 mm, g 6 estaba mal escrito.

  Se cerraron en `46876b2`: 9 celdas, `validar_551.txt` y el motivo reescrito.
- **`46876b2`.** Sin huecos. Una cifra mal copiada (el Rtot de los sprites
  juzgados llega a 10,18 px), corregida en el commit siguiente.

Dos avisos que no son huecos:

- la validación con Rtot ≥ 4,7 px sale de 8 celdas, de hasta 5,32 px;
- el salto de sesgo de 70 mm, g 10 (0,0446) es casi el de 200 mm, g 6
  (0,0556). Lo que saca a 200 mm, g 6 de L551-3 es que su paso previsto
  (+0,0203) cae fuera de la cota.

### Resultado de la corrida (#551)

Las tres capas de la ley de arriba están implementadas en `imagenEstrella`, que
sustituye a `factorDilucion`, y en el tope de la guarda de `pintarFot`. Los
listones se corrieron sobre el prerregistro revisado (`80ddc4e`):
`scripts/test_551_sigmaf.js` (L551-1), `scripts/test_551_reparto.js` (L551-2
y L551-3) y `scripts/test_551_no_desaparece.js` (L551-4). L551-1 va en su
propio fichero para que su rojo conocido no tape a los otros dos. El volcado de la rejilla con la
rama está en `rejilla_551_rama.txt`.

- **L551-2: verde.** Las 9 celdas quedan dentro de [0,85; 1,15].
- **L551-3: verde** en las tres estrellas que se juzgan.
- **L551-4: verde.** Pasan las 94 celdas. La más débil es 70 mm, g 10, 1000×,
  con 28 DN, frente a una cota baja prevista de 24 DN y unos 30 con
  `adaptacionLocal`.
- **Signos:** se cumplen en las 94 celdas. ΣF baja donde hoy pasa de 1,10 y
  sube donde hoy no llega a 0,90. El pico sube en toda celda que hoy marca
  menos de 100 DN.
- **L551-1: rojo en 70 mm, g 10.** ΣF/ΣF₀ baja a 0,864 a 352×. Las otras tres
  combinaciones quedan entre 0,967 y 1,066.
  - **Causa: no es la ley.** El ΣF continuo, `π·Rtot²·G(a)`, vale 80,5 en las
    29 celdas (`continuo_551_rama.txt`, de
    `node scripts/spike_551_medidas.js continuo > simulador_ocular/docs/validacion/continuo_551_rama.txt`).
  - **Es el muestreo del sprite.** Medido frente al continuo, el arnés da
    +10,4 % en M₀ (Rtot 2,24 px) y +10,6 % a 85×. De ahí baja, con el sprite
    que crece, hasta −4,6 % a 352×. El cociente con M₀ hereda la diferencia:
    0,9543/1,1039 = 0,864.
  - **La predicción no lo cubría.** El prerregistro acotaba el muestreo con
    `posicion_campo_546.txt` (−10,24 % / +5,46 %), que mide otra cosa: mover
    la estrella, no encoger el sprite a 2 px. Por eso no cubría el sesgo de la
    referencia.
  - **El listón no se toca después de correr.** Queda como rojo conocido en
    `ESPERADOS` (`scripts/bateria.js`), con #551. Medir ΣF₀ en el continuo, o
    con un M₀ cuyo sprite pase de unos 3 px, es decisión del dueño: cambia el
    listón y pide prerregistrarlo otra vez.

## Enmienda de L551-1: dónde se mide ΣF₀ (#674, 2026-12-01)

Decisión del dueño, tras el rojo de arriba. Cambia la referencia de L551-1,
no la banda: sigue siendo [0,90; 1,10].

**L551-1 (#674).** Se juzgan las celdas cuyo sprite tiene **Rtot ≥ 3 px**.
ΣF₀ es el ΣF lineal de la de menor aumento entre ellas. Las celdas con
Rtot < 3 px se miden y se listan con su ΣF, pero no se juzgan. Una
combinación necesita **al menos 2 celdas juzgadas**: con una sola, el
cociente vale 1 por construcción y no prueba nada. La regla está en
`scripts/regla_551_sigmaf.js`.

- **Origen del umbral: post-hoc.** El 3 px no es ex-ante. Se eligió después
  de ver la corrida de #551 y `continuo_551_rama.txt`, que es determinista y
  ya estaba a la vista. Lo que lo sostiene es el barrido, no el momento.
- **Por qué no el continuo.** Juzgar medido/continuo celda a celda compara un
  muestreo en píxeles con `π·Rtot²·G(a)`, que no lo resuelve para sprites
  pequeños. Además, la rama seguiría en rojo: 1,106 en 70 mm, g 10, 85×,
  con Rtot 2,26 px (`continuo_551_rama.txt`).
- **Por qué no ensanchar la banda.** Sería mover el listón después de correr.
- **Alcance.** Quedan fuera las celdas con Rtot < 3 px: 16 de 29 con 70 mm,
  g 10 (70×–291×), 2 de 29 con 70 mm, g 6, y 2 de 18 con 200 mm, g 10. Ahí
  el arnés mide por encima del continuo: +10,4 % en el M₀ antiguo (70×) y
  +10,6 % como máximo (85×), los dos con 70 mm, g 10
  (`continuo_551_rama.txt`). Es sesgo de la referencia, no de la ley. Es el
  mismo patrón que las celdas medidas y no juzgadas de L551-2.
- **Caso malo:** la ley de `main` (`rejilla_551_main.txt`), con la regla
  nueva y 3 px, sale roja en las cuatro combinaciones (`m0_674_main.txt`):
  - 70 mm, g 6: 0,423 y 1,682 (M₀ 265×);
  - 70 mm, g 10: 0,477 (M₀ 566×);
  - 200 mm, g 6: 1,560 (M₀ 200×);
  - 200 mm, g 10: 0,577 y 1,201 (M₀ 623×).
- **Potencia en el rango del umbral.** Barrido de 2,5 a 4 px en pasos de
  0,01 px (151 umbrales):
  - `main` sale roja en los 151, en las cuatro combinaciones
    (`m0_674_main.txt`). En 200 mm, g 10, entre 3,69 y 3,90 px solo queda
    la celda de 1000×, y por encima de 3,90 px ninguna. Las dos cosas salen
    rojas por el mínimo de 2 celdas. Sin ese mínimo, el tramo de 3,69 a
    3,90 px salía verde: lo encontró la revisión de #675.
  - La rama sale verde en los 151, en las cuatro combinaciones, de 0,956 a
    1,097 (`m0_674_rama.txt`). El margen más corto es 1,097, con 70 mm, g 6,
    a 0,003 del borde: cae dentro del barrido, no en 3 px.
  - `test_551_sigmaf.js` repite el barrido con el arnés en vivo y el caso
    malo sobre `rejilla_551_main.txt`, así que un cambio del arnés que rompa
    cualquiera de los dos sale rojo.
- **Grados de libertad:** no aplica. No se ajusta ningún parámetro con el
  cociente que se juzga. La banda está fija, y el umbral es un corte de
  dominio elegido sobre el sesgo medido/continuo, no sobre ΣF/ΣF₀. Que se
  eligiera viendo los datos lo cubre el barrido, no una resta de g.l.
- **Forma frente a amplitud:** no aplica. L551-1 mide amplitud (ΣF) a
  propósito. ΣF₀ es la normalización y sale de una celda, no de un ajuste.
- **Signo predicho:** no aplica. No se prueba ninguna hipótesis nueva sobre
  la ley, solo dónde se toma la referencia.
- **Volcados:** `node scripts/spike_551_medidas.js barrido-m0 simulador_ocular/docs/validacion/rejilla_551_main.txt > simulador_ocular/docs/validacion/m0_674_main.txt`,
  y lo mismo con `continuo_551_rama.txt` a `m0_674_rama.txt`. Ese volcado
  redondea ΣF a una décima, así que sus cocientes pueden diferir en la
  tercera cifra de los del test en vivo (0,997 frente a 0,996 con 70 mm,
  g 10 y 3 px).

**Resultado** (`node scripts/test_551_sigmaf.js`, arnés en vivo, 3 px). Sale
verde en las cuatro combinaciones y deja de estar en `ESPERADOS`:

- 70 mm, g 6: de 0,983 a 1,078 (M₀ 85×, 27 celdas);
- 70 mm, g 10: de 0,996 a 1,070 (M₀ 320×, 13 celdas);
- 200 mm, g 6: de 0,986 a 1,061 (M₀ 200×, 18 celdas);
- 200 mm, g 10: de 0,993 a 1,065 (M₀ 242×, 16 celdas).

## Resultado de la corrida de #666 (2026-12-02)

La ley de § «#666» está en `radioAureola` (`resources/js/bitacora-gaia-render.js`),
con `CFG.aureolaUmbral` = 28, y `planEstrellas` hace `Ra = radioAureola · escala`.
Los listones se corrieron con `scripts/test_aureola_radio.js`, sobre `main`
en `7398fe8`.

- **L666-3: verde.** `f(r)` de g −1,5 con 200 mm = 38,61 ≤ 42, la predicción exacta.
- **L666-2: verde** en f_e 40, 12 y 2,5.
- **Signos:** con g ≥ 2, Σ de pantalla y ΣF lineal son idénticos a `main` en
  todas las celdas; con g ≤ 1 suben.
- **L666-1: verde en f_e 40 y 12, rojo en f_e 2,5.**

  | f_e | listón | predicción | rama | `main` hoy |
  |---|---|---|---|---|
  | 40 | ≥ ×1,50 | ×1,580 | ×1,578 | ×1,024 |
  | 12 | ≥ ×1,50 | ×1,568 | ×1,530 | ×1,025 |
  | 2,5 | ≥ ×1,35 | ×1,421 | ×1,254 | ×1,027 |

  - **Causa: no es la ley.** El radio coincide con el prototipo. Cambió el
    denominador: desde el prototipo, #551 y #547 hacen crecer el disco con el
    aumento. Σ_pantalla(g 2) con f_e 2,5 pasa de 12404 (`aureola_548.txt`) a
    53884. La aureola de la g 0 añade 12208 DN, más que los 5048 del prototipo,
    pero sobre un disco cuatro veces mayor. Con f_e 12 el mismo efecto come
    la mitad del margen (×1,568 a ×1,530).
  - **Chrome lo confirma.** `node scripts/comparar_lienzo_chrome.js --fe 2.5 --g 0|2 --ventana 60`
    da ×1,256 en Chrome y ×1,254 en el lienzo software.
  - **El listón no se toca después de correr.** Queda en `ESPERADOS`, con
    #690. Las salidas posibles (bajar el listón de f_e 2,5 a la vista de la
    nueva base, o cambiar `umbral`) son decisión del dueño, y cualquiera pide
    prerregistrarse otra vez.

**Lienzo software frente a Chrome (criterio 7).** `node scripts/comparar_lienzo_chrome.js --fe 12 --g 0|2 --ventana 40`:
Σ(DN − fondo) 38438 / 25111 en Chrome (×1,531) y 38524 / 25172 en software
(×1,530). Coinciden a 0,1 %, dentro del ±3 %.

**Criterio 3 de #666 (sin codo): el texto literal no lo cumple esta ley.**

- **Lo que pide:** con g a pasos de 0,1 mag, que el salto de pendiente junto
  al umbral no supere al de lejos.
- **Lo que da:** 0,273 junto al umbral, frente a 0,051 lejos.
- **Por qué:** la compresión `u + 2(√(1 + r − u) − 1)` deja la pendiente
  continua (1 a los dos lados), pero `f''` salta de 0 a −½ en el empalme, así
  que la curvatura es máxima justo ahí. Con cualquier compresión de raíz pasa
  lo mismo.
- **Lo que separa un codo de una curva:** el test parte el paso. Junto al
  umbral, el salto de pendiente cae ×0,27 al pasar de 0,01 a 0,005 mag
  (≈ ¼: sin codo). Con la fórmula literal de Stellarium (factor 1) cae
  ×0,49 (≈ ½: codo).
- **El assert literal** queda en `ESPERADOS` junto al de L666-1. El paso
  partido sale como medida informativa, sin listón: no estaba prerregistrado.
  Reescribir el criterio con él (y prerregistrarlo) es decisión del dueño.

**Coste (criterio 6).** `node scripts/medir_coste_capa_estrellas.js`, mediana
de 20, misma máquina, dos pasadas alternas con `main`. Sin cambio por encima
del ruido (±1 %):

- M45 con 406 mm: 398 / 395 ms en `main`, 396 / 390 ms en la rama. Solo
  Alcyone crece.
- M45 con 200 mm: Alcyone no llega al tope.
- M13: 203 ms en los dos.

## Enmienda #751: el suelo por magnitud sube a 30 / 6,8 (prerregistro)

**Origen.** Salida real del dueño (#751): 18" (457 mm), focal 1900, ocular
14 mm de 72° (136×, pupila 3,4 mm, campo 31,8′), NGC 1528. Las estrellas
intermedias del cúmulo se ven más gruesas en el ocular que en el simulador.
El juicio es visual y no tiene cifra: lo que sigue no prueba que 30 / 6,8 sea
«el tamaño correcto» (P3: el tamaño es convención), solo fija qué listones se
mueven, cuánto y por qué.

**Decisión.** En `resources/js/bitacora-gaia-render.js`, `radioSueloMag`
24 → 30 y `radioSueloMax` 6,0 → 6,8. `radioSuelo` (2,0) y `radioSueloExp`
(0,5) no cambian, así que el extremo débil tampoco. Es un punto entre hoy y
los 40 / 8,0 que había antes de 575fa97 («estrellas brillantes menos
gruesas»). El dueño lo eligió mirando el prototipo
`simulador_ocular/prototipo-tamano-estrellas/` (render real de producción,
Gaia DR4 de NGC 1528 congelado, 1136 estrellas, `mlim` 15,98).

**Cifras del cambio** (`radioEstrella`, px de lienzo, lienzo 720 px,
`mlim` 16):

| Equipo | g 0–5 | g 6 | g 7 | g 8 | g 9 | g 10 | g 11 | g 13 | g 15 |
|---|---|---|---|---|---|---|---|---|---|
| 18", 136× hoy | 11,5 | 10,6 | 8,5 | 7,0 | 6,0 | 5,4 | 5,0 | 4,4 | 4,0 |
| 18", 136× con 30 / 6,8 | 12,8 | 12,0 | 9,3 | 7,5 | 6,3 | 5,6 | 5,1 | 4,4 | 4,0 |

**Post-hoc, por escrito.** Todo lo que sigue se fijó después de correr 30 / 6,8
contra la batería y ver tres rojos. Los listones nuevos están elegidos viendo
esos datos; aceptarlos es decisión del dueño.

### Sección 11: el techo del engorde pasa de 3,0× a 3,3×

`scripts/test_estrella_fisica.js`, sección 11: radio de una g 2 frente a una
g 13 en el campo típico.

- **Valores medidos** (mismo test, con las constantes cambiadas):
  24 / 6,0 → 2,90×; 26 / 6,2 → 2,99×; 28 / 6,5 → 3,12×; **30 / 6,8 → 3,26×**;
  32 / 7,0 → 3,35×; 40 / 8,0 → 3,79×.
- **Caso malo rechazado:** 40 / 8,0, las «bolas» que motivaron 575fa97, da
  3,79× y sale rojo. 32 / 7,0 (3,35×) también sale rojo.
- **Lo que este techo no ve** (lo encontró la revisión): la g 2 está topada,
  así que el cociente g 2 / g 13 solo depende de `radioSueloMax`. Subir solo
  la escala pasa: 40 / 6,8 da 3,22× y 60 / 6,8 da 3,15×. Y #751 trata
  justo de las intermedias, que gobierna `radioSueloMag`.
- **Techo nuevo para las intermedias:** g 6 / g 13 en el campo típico
  ≤ **1,9×**. Post-hoc, elegido viendo el barrido (`s11_751.txt`,
  `node scripts/spike_751_s11.js`):
  24 / 6,0 → 1,699; 26 / 6,2 → 1,756; 28 / 6,5 → 1,812; 29 / 6,8 → 1,840;
  **30 / 6,8 → 1,868**; 31 / 6,8 → 1,896; 32 / 7,0 → 1,924; 34 / 6,8 →
  1,980; 40 / 6,8 → 2,144; 60 / 6,8 → 2,678. La g 6 no está topada en ningún
  valor del barrido, así que no depende de `radioSueloMax`.
  - Caso malo: 40 / 6,8 (escala de antes de 575fa97, tope de hoy) da 2,144
    y sale rojo; 40 / 8,0 también (2,144). 32 / 7,0 sale rojo (1,924).
  - Margen: 1,868 queda a 0,032 (1,7 %), sin ruido, como el de arriba.
  - Los dos techos juntos cierran las dos perillas: el de g 2 acota
    `radioSueloMax`, el de g 6 acota `radioSueloMag`, **siempre que la g 6 no
    esté topada**. Con un tope bajo se esquivan los dos (segunda revisión):
    60 / 4,1 da g 2 / g 13 = g 6 / g 13 = g 7 / g 13 = 1,899, todo lo
    brillante igual de gordo y el brillo ya no se lee.
- **Tercera aserción, g 6 sin topar:** r(g 6) / r(g 2) ≤ **0,9**. Con
  24 / 6,0 da 0,586; con 30 / 6,8, 0,573; con 40 / 6,8, 0,666. Caso malo:
  60 / 4,1 y 64 / 3,05 dan 1,000 y salen rojos. Con las tres aserciones, lo
  peor que pasa en una rejilla de Mag 5–120 (paso 0,5) y Max 2,5–12 (paso
  0,05) es g 7 / g 13 = 1,551 y g 8 / g 13 = 1,334, es decir, 30 / 6,8 más
  el margen. La cifra de esa rejilla es de la revisión, no de un volcado.
- **Fuera de los techos:** `radioSuelo` (2,0) y `radioSueloExp` (0,5). #751
  no los toca y ningún listón de esta enmienda los vigila.
- **Signo predicho:** los dos cocientes suben con su constante, el de g 2 con
  `radioSueloMax` y el de g 6 con `radioSueloMag`.
- **Margen:** 3,26× queda a 0,04 del techo (1,2 %). Es una función continua
  de las constantes, sin píxeles de por medio, así que ese margen no tiene
  ruido.
- **Potencia en todo el rango libre:** no aplica. Las constantes son fijas, no
  un intervalo ajustable.
- **Alcance:** solo el campo típico (200 mm, 133×). El equipo de #751
  (18", 136×) sale solo en la tabla de cifras: P3 dice que el tamaño es
  convención, y el listón vigila la forma de la escala, no un equipo.
- **Segunda aserción, sin cambio:** la g 13 sigue en el suelo puro (1,86 px
  frente a 1,79 px sin magnitud, tope ×1,08).

### Pares apretados y campos densos: coste, no listón

Almaak a 333× (sección 5 de `test_estrella_fisica.js`) **no sirve de caso
malo**: mide con `radioPantalla`, sin magnitud, y da 3,72 px frente a 4,53 px
de hueco con cualquier valor de 24 a 40. Se declara y no se usa.

Lo que sí se mueve, en `coste_751.txt` (`node scripts/spike_751_coste.js`; Gaia DR4 de NGC 1528 en `ngc1528_gaia_751.json`, el del prototipo;
hueco en px de pantalla, `Rtot` como borde del sprite):

- **Dobles del catálogo (con `sep`):** el hueco de Almaak (g 2,3 y 5,0) es
  −4,86 px con todos los valores. El recorte por `sep` manda; el cambio no
  toca las dobles.
- **Pares de campo de Gaia (sin `sep`):** el mismo par, 114 mm a 333×, pasa de
  −8,94 a −9,73 px (−0,79 px); con 200 mm a 133×, de −8,42 a −9,57 px.
- **Campo denso, NGC 1528:** estrellas con el sprite solapado con el de una
  vecina, 41,9 % → 42,5 % (18", 136×) y 67,9 % → 68,7 % (200 mm, 48×).
  Cuenta 931 de las 1136 estrellas con 18" (las del círculo del campo con
  `g ≤ mlim`) y 383 con 200 mm.

**Alcance:** ningún listón juzga pares sin `sep` ni campos densos. El coste
queda medido aquí; si un campo concreto sale empastado, es otro ticket.

### L551-2: la regla de las celdas se aplica otra vez, sin tocarla

La banda [0,85; 1,15] y la regla de las celdas juzgadas no cambian. Lo que
cambia es el suelo, y con él qué celdas cumplen la regla.

- **Diagnóstico del rojo.** La celda 70 mm, g 10 a 752× pasa de 1,130 a
  1,156. Su suelo sube un 1,0 % (3,862 → 3,900 px) y su `Rtot` un 0,3 %
  (12,31 → 12,35 px), pero la FWHM medida salta de 6,51 a 6,66 px: es el salto
  del píxel del estimador, el mismo que ya sacó de la regla a otras celdas con
  1,152–1,165. Con 26 / 6,2 y 28 / 6,5 sale igual (1,156).
- **La regla, reaplicada** (`umbral_751.txt`, `sintetico_751.txt`):
  condición algebraica `r_fís/suelo ≥ 1,761·ρ½(a)` → 23 celdas (200 mm pierde
  623×); con `2·r_fís ≥ 5 px` → 16; con medida prevista en [0,85; 1,15] → 10.
  La misma regla sobre `umbral_551.txt` y `sintetico_551.txt` reproduce las 9
  celdas congeladas de hoy, una a una.
- **Celdas juzgadas, congeladas:**
  - 70 mm, g 6: 752×, 827×, 909×, 1000× (1,141 / 1,105 / 1,105 / 1,091);
  - 70 mm, g 10: 684×, 827×, 909×, 1000× (1,148 / 1,120 / 1,106 / 1,114);
  - 200 mm, g 10: 910×, 1000× (1,139 / 1,141).

  Entran 70/6 a 752× y 70/10 a 684×; sale 70/10 a 752× (1,156). La medida
  prevista coincide con el arnés en vivo en las 13 celdas comprobadas.
- **Margen:** la peor es 1,148 (70 mm, g 10, 684×), a 0,17 % del borde. Es el
  mismo orden que el error del sintético con `Rtot ≥ 4,7 px` (0,17 %). Aquí no
  hace falta esa cota, porque la cifra es del arnés, pero el margen es corto:
  cualquier cambio futuro del sprite puede sacarla por el píxel.
- **Caso malo 1 (hoy, `rejilla_551_main.txt`):** de 0,520 a 0,795 en las 10
  (las dos que entran, 0,533 y 0,795). Rechazado en las 10.
- **Caso malo 2 (sin calibrar):** de 0,500 a 0,832. Rechazado en las 10.
- **Caso malo 3 (`ρ½` de `v`):** pasa en las cuatro de 70 mm, g 10 (0,996 a
  1,074), como antes; en las otras seis, de 0,673 a 0,821. Rechazado en seis.
- **Signo predicho:** en el continuo el cociente es `√(1 + (ρ½·suelo/r_fís)²)`
  y sube con el suelo en las 10 (`umbral_551.txt` y `umbral_751.txt`; p. ej. 70/6 a 752×,
  1,067 → 1,073). Medido, sube o baja por el píxel. Las 8 celdas comunes,
  hoy → 30 / 6,8:
  - 70/6: 827× 1,126 → 1,105 (baja); 909× 1,104 → 1,105; 1000× 1,108 → 1,091
    (baja);
  - 70/10: 827× 1,120 → 1,120; 909× 1,102 → 1,106; 1000× 1,075 → 1,114
    (+0,039);
  - 200/10: 910× 1,138 → 1,139; 1000× 1,138 → 1,141.

  El signo medido no se juzga; solo el continuo.

### L551-1: ΣF₀ pasa a ser la mediana de las celdas juzgadas

`scripts/regla_551_sigmaf.js` toma hoy ΣF₀ de la celda de menor aumento con
`Rtot ≥ umbral`.

- **Diagnóstico del rojo.** Con 30 / 6,8, 70 mm, g 6 sale rojo en 3,10–3,12 px
  (`m0_751_minM.txt`): la referencia pasa a 77×, con hi 1,104. El ΣF continuo
  de esa estrella es constante en toda la rejilla (5403,7 con 30 / 6,8; 4879,3
  hoy, `continuo_751.txt` y `continuo_551_rama.txt`), así que la ley se cumple. Lo que oscila es el
  medido/continuo de cada celda, de 0,937 a 1,035 por el muestreo en píxeles.
  La celda de 77× cae en 0,937, y todo el cociente hereda su ruido. Hoy ya
  estaba al borde: 1,097 con 70 mm, g 6 (sección «Enmienda L551-1» de arriba).
- **Regla nueva:** ΣF₀ = mediana del ΣF de las celdas con `Rtot ≥ umbral`
  (media de las dos centrales si son pares), y al menos **3** celdas juzgadas.
  La banda [0,90; 1,10], el umbral de 3 px y el barrido de 2,5 a 4 px al paso
  de 0,01 no cambian.
- **Por qué 3 y no 2:** con 2 celdas la mediana es la media, y la banda deja
  pasar pares de hasta ×1,22 (con la regla de hoy, ×1,10). El caso malo de
  70 mm, g 10 tiene 2 celdas de 3,85 a 4 px (ΣF 87 y 74, ×1,18): la regla de
  hoy las rechaza por banda (0,851), la mediana con 2 celdas las dejaría
  verdes (0,919 / 1,081). Con el mínimo de 3 salen rojas, **por cuenta y no
  por ΣF**: en esos 16 umbrales el listón no tiene potencia sobre ΣF. Se
  eligió viendo el caso malo; queda por escrito.
- **Referencia no degenerada:** con 3 celdas o más, al menos dos se juzgan
  contra una referencia que no son ellas.
- **Resultados** (`m0_751_mediana.txt`, `node scripts/spike_751_mediana.js`):

  | Volcado | 70/6 | 70/10 | 200/6 | 200/10 |
  |---|---|---|---|---|
  | hoy, `continuo_551_rama.txt` | 151 verdes, 0,943–1,039 | 151, 0,960–1,043 | 151, 0,988–1,063 | 151, 0,954–1,034 |
  | 30 / 6,8, `continuo_751.txt` | 151, 0,944–1,050 | 151, 0,966–1,036 | 151, 0,989–1,067 | 151, 0,952–1,025 |
  | caso malo, `rejilla_551_main.txt` | 0 verdes | 0 (16 rojos solo por el mínimo de 3) | 0 | 0 (32 con 0–1 celdas, 18 con 2 rojos por banda) |

- **Caso malo rechazado** en los 151 umbrales de las cuatro combinaciones.
  El mínimo de 3 solo decide los 16 umbrales de 70 mm, g 10 (3,85–4 px).
  En 200 mm, g 10, los 32 umbrales con 0 o 1 celdas ya eran rojos con el
  mínimo de 2, y los 18 con 2 celdas (3,51–3,68 px) salen rojos por banda.
  La rama tiene al menos 7 celdas (70 mm, g 10) en todo el barrido, así que
  el mínimo no la amenaza. Al paso de 0,001 px el resultado no cambia.
- **Margen:** el más corto es 1,067 (200 mm, g 6), a 0,033 del borde; con la
  regla de hoy era 0,003.
- **Grados de libertad, forma frente a amplitud, signo predicho:** no aplican,
  por lo mismo que en la enmienda de #674: no se ajusta nada con el cociente,
  L551-1 mide amplitud a propósito y no se prueba una hipótesis nueva sobre la
  ley, solo dónde se toma la referencia.

### L551-3 y L551-4

- **L551-3** no se toca. Con 30 / 6,8 (`sintetico_751.txt`), `Δln FWHM ≥ 0`
  en cada paso y `Δln FWHM − Δln M` llega como mucho a +0,0071 (70 mm, g 10),
  frente a la cota de 0,02.
- **L551-4** no se toca; lo dice la batería completa del paso 6 de abajo.

### Cómo se rehacen los volcados

Con `radioSueloMag: 30` y `radioSueloMax: 6.8` en el árbol:
`node scripts/spike_551_medidas.js umbral|sintetico|continuo` a
`umbral_751.txt`, `sintetico_751.txt` y `continuo_751.txt`, con la línea de
cabecera añadida a mano. `m0_751_minM.txt` es `barrido-m0` sobre
`continuo_751.txt`, y `m0_751_mediana.txt`, `coste_751.txt` y `s11_751.txt`
salen de sus `spike_751_*.js` (estos dos últimos cambian las constantes ellos
mismos).

### Revisión

Subagente limpio, dos rondas. La primera, sobre 65afdd0, encontró tres huecos
(el techo de g 2 no veía `radioSueloMag`; el rechazo por cuenta de L551-1 sin
declarar; el plan de corrida sin `test_551_sigmaf.js`); se cerraron en 73cdc3a.
La segunda encontró que los dos techos se esquivan con un tope bajo; se cerró
en cd599bb con la aserción de g 6 sin topar. Commit revisado: **cd599bb**.

### Lo que se corre después del commit revisado

1. Constantes 30 / 6,8 en `bitacora-gaia-render.js`.
2. `TECHO_ENGORDE = 3.3` en `test_estrella_fisica.js`, y la aserción nueva
   g 6 / g 13 ≤ 1,9 con su caso malo 40 / 6,8 en rojo, y g 6 / g 2 ≤ 0,9
   con su caso malo 60 / 4,1 en rojo.
3. `CELDAS_L2` de `test_551_reparto.js` con las 10 celdas de arriba.
4. `juzgar` de `regla_551_sigmaf.js` con la mediana y `MIN_CELDAS = 3`
   (cabecera incluida; `M0` deja de existir y pasa a `ref`, el ΣF₀). Sus
   usuarios: `test_551_sigmaf.js` (el caso de juguete `jd.M0 === 200` pasa a
   la mediana; casos nuevos: 2 celdas dentro de banda salen rojas, n par usa
   la media de las centrales) y `spike_551_medidas.js` (`barrido-m0`, columna
   M₀).
5. Prototipo `simulador_ocular/prototipo-tamano-estrellas/` fuera de esta
   rama: se queda en una rama `prototype/`. El dato que usan los spikes ya
   está versionado (`ngc1528_gaia_751.json`).
6. Batería completa; los rojos que no estén aquí se anotan antes de tocar nada.

## Enmienda #690: L666-1 sobre la base de #751 y criterio 3 con paso partido (prerregistro)

**Origen.** Tras #666 y #751, `scripts/test_aureola_radio.js` da cuatro rojos
en `ESPERADOS` (#690): L666-1 en f_e 40, 12 y 2,5, y el criterio 3 literal.
El dueño elige A + C:

- **A:** recalibrar el listón de L666-1.
- **C:** reescribir el criterio 3 con la prueba del paso partido.

Descarta B (subir `CFG.aureolaUmbral`). El prototipo de la rama
`prototype/aureola-umbral-690` (`scripts/prototipo_690_aureola_umbral.js`)
mostró que ningún `umbral` lleva f_e 2,5 a ×1,35, porque se estanca en ×1,271.
`umbral` 32 recupera f_e 40 y 12 por 0,008 y deja Sirio a 0,04 del techo de
L666-3. A ojo, en los PNG, no se distingue de 28.

**Nada cambia en el código de producción.** `radioAureola`, `CFG.aureolaUmbral`
(28) y la ley de § «#666» se quedan igual. Solo cambian dos asserts de
`scripts/test_aureola_radio.js`.

### A. L666-1: listón sobre la base de hoy (post-hoc)

**Post-hoc, por escrito.** Los listones nuevos se fijan después de ver las
cifras de `main` tras #751. Aceptarlos es decisión del dueño (#690).

**Por qué se mueve la base.** La ley de la aureola es la misma; lo que cambió es
el denominador. #551 y #547 hacen crecer el disco con el aumento (§ «Resultado
de la corrida de #666»). #751 sube el suelo por magnitud a 30 / 6,8, y el disco
de la g 2 crece más que el de la g 0, que ya iba al tope. La aureola de la g 0
pesa menos en la suma. Ópticamente es lo esperado: a mucho aumento el disco de
seeing se extiende y diluye la diferencia entre las dos.

**Regla del listón.** El listón es el mayor múltiplo de 0,01 que queda al
menos un 4,3 % por debajo de la predicción. El 4,3 % es el margen más
estrecho del prerregistro de #666. Cubre el ±3 % frente a Chrome (criterio 7
de #666) y el redondeo. La regla da un solo valor por fila, sin elegir:
1,464 · 0,957 = 1,401 → 1,40; 1,435 · 0,957 = 1,373 → 1,37;
1,228 · 0,957 = 1,175 → 1,17. La predicción es la cifra
de `main` (`umbral` 28), con el arnés y el equipo de referencia.

Celdas medidas con el arnés, todas con el mismo procedimiento:

- variantes de la ley: render parcheado en memoria, sin tocar el fichero;
- `umbral` 21–27: `CFG.aureolaUmbral` en memoria.

| f_e | listón nuevo (antes) | margen | `main` (`umbral` 28) | sin crecer | `umbral` 21 | `umbral` 24 | `umbral` 25 | factor 1 (Stellarium) |
|---|---|---|---|---|---|---|---|---|
| 40 | ≥ ×1,40 (×1,50) | 4,4 % | ×1,464 | ×1,019 | ×1,306 | ×1,376 | ×1,399 | ×1,413 |
| 12 | ≥ ×1,37 (×1,50) | 4,5 % | ×1,435 | ×1,021 | ×1,285 | ×1,350 | ×1,372 | ×1,385 |
| 2,5 | ≥ ×1,17 (×1,35) | 4,7 % | ×1,228 | ×1,028 | ×1,155 | ×1,186 | ×1,197 | ×1,203 |

**Caso malo rechazado.** En las tres filas caen por debajo del listón (1,40 / 1,37 / 1,17):

- **sin crecer** (`radioAureola` devuelve siempre `aureolaRadio`);
- **compresión de más** (`umbral` 21, el caso malo de #666).

**Potencia en el rango libre.** No hay parámetro libre: `umbral` está fijo en 28.
Aun así se barrió `umbral` de 21 a 27 a pasos de 1 (22 da ×1,329 / ×1,306 /
×1,166; 23 da ×1,354 / ×1,329 / ×1,177; 26 da ×1,423 / ×1,395 / ×1,209;
27 da ×1,444 / ×1,415 / ×1,218) para saber hasta dónde rechaza cada fila:

- **f_e 40:** rechaza la compresión hasta `umbral` 25 (×1,399, por 0,001) y
  la deja pasar desde 26.
- **f_e 12:** la rechaza hasta `umbral` 24 y la deja pasar desde 25.
- **f_e 2,5:** solo rechaza hasta `umbral` 22. Es la fila débil. Ahí la
  aureola ya pesa poco en la suma, y es justo la dilución que acepta A.

**Lo que este listón no rechaza:**

- **La fórmula literal de Stellarium (factor 1).** Pasa en las tres filas,
  igual que con el listón de #666. La caza C.
- **Una compresión algo mayor que la de hoy.** Pasa con `umbral` ≥ 26 en
  f_e 40, ≥ 25 en f_e 12 y ≥ 23 en f_e 2,5. Ninguna otra fila la rechaza:
  L666-3 solo acota el radio por arriba. Se acepta porque el tamaño es
  convención (P3).
- **El margen de f_e 2,5 frente al caso malo** (`umbral` 21) es 1,3 %, menos
  que el ±3 % de Chrome. El test corre en el lienzo software, que coincidió
  con Chrome a 0,1 % (§ «Resultado de la corrida de #666»). Si se corriera
  en Chrome con un 3 % de desvío, `umbral` 21 podría pasar esa fila.

**Referencia no degenerada.** El cociente divide por Σ(g 2), que no se juzga
contra sí misma. Hay tres celdas juzgadas (una por f_e) y cada una tiene su
listón. Las tres son obligatorias. Si alguna no se puede medir (Σ(g 2) = 0 o un
cociente que no es finito), el assert falla: `NaN ≥ listón` es falso.

**Controles del mismo régimen.** Los casos malos (sin crecer, `umbral` 21–27,
factor 1) corren con el mismo arnés, el mismo equipo, la misma estrella y las
mismas f_e que las celdas juzgadas. Solo cambia la ley del radio.

**Grados de libertad y forma.** Ninguno de los dos aplica: no se ajusta nada y
el cociente no separa forma de amplitud.

**Signo predicho.** El código no cambia, así que todas las celdas de
`test_aureola_radio.js` dan lo mismo que en `main`. Los asserts de L666-2,
L666-3, el criterio 4a y Δ = 0 con g ≥ 2 siguen verdes, y L666-1 pasa a
verde con las cifras de la tabla. Si una cifra de L666-1 no coincide a
±0,001 con la tabla, es que la base se ha movido y hay que volver a juzgar.

**Alcance.** El mismo de L666-1: 200 mm, estrella aislada en el centro, blanca,
sin araña y f_e 40, 12 y 2,5.

### C. Criterio 3: sin codo en el umbral, con paso partido

**El criterio literal deja de ser listón.** Pedía que el salto de pendiente
junto al umbral no superara al de lejos. Ninguna compresión de raíz con
pendiente continua lo cumple: `f''` salta de 0 a −½ en el empalme, así que la
curvatura es máxima justo ahí (§ «Resultado de la corrida de #666»). Mide la
curvatura, no el codo.

**La prueba nueva.** `q = S(h/2) / S(h)`, donde `S(h)` es el mayor
`|(f(g−h) − f(g)) − (f(g) − f(g+h))|` en g = g_U + k·h, con k = −3 … 3. g_U es
la g del empalme (`r = umbral`, 200 mm) y `f` es `radioAureola(g, 200)`.
Se usa h = 0,01 mag, la misma función `saltoUmbral` que ya escribe la medida
informativa.

- **Sin codo** (pendiente continua), `S` ∝ h²·f'', así que `q` → ¼.
- **Con codo** (salto Δf' en la pendiente), `S` ∝ h·Δf', así que `q` → ½.

**Listón: `q` ≤ 0,375**, el punto medio entre ¼ y ½. Sale de la teoría, no de
los datos. La medida informativa (×0,27 y ×0,49) ya se había visto en #666;
el corte no se elige con ella.

**Caso malo rechazado y potencia.** Se barre el factor `c` de la compresión
`u + c·(√(1 + r − u) − 1)`. La pendiente en el empalme es `c/2`; la ley usa
`c` = 2 y Stellarium `c` = 1.

| paso h | ley (`c` 2) | `c` 1 | `c` 1,5 | `c` 1,8 | `c` 1,9 | `c` 1,95 |
|---|---|---|---|---|---|---|
| 0,1 | 0,391 | 0,477 | 0,440 | 0,388 | 0,357 | 0,387 |
| 0,05 | 0,338 | 0,482 | 0,451 | 0,398 | 0,358 | 0,338 |
| 0,02 | 0,292 | 0,490 | 0,471 | 0,429 | 0,388 | 0,300 |
| **0,01** | **0,272** | **0,494** | **0,483** | **0,455** | **0,421** | **0,379** |
| 0,005 | 0,262 | 0,497 | 0,491 | 0,474 | 0,450 | 0,416 |

- **Con h = 0,01**, la ley pasa con 0,272. Hacia abajo se rechaza todo codo
  con `c` ≤ 1,95, que es un salto de pendiente del 2,5 % o mayor. Ahí hay
  precipicio: `c` 1,96 da 0,337 y pasa.
- **Codos hacia arriba (`c` > 2), barridos a pasos de 0,01 con h = 0,01:** de
  `c` 1,98 a 2,08, `q` = 0,272, igual que la ley. El máximo de `S` lo pone la
  curvatura en los puntos lejos del empalme, no el codo. Luego 2,09 da 0,296,
  2,10 da 0,342 y desde 2,11 se rechaza (0,387; 2,15 da 0,563).
- **En resumen,** la prueba no ve los codos con `c` entre 1,96 y 2,10, es
  decir, un salto de pendiente de menos del 2,5 % hacia abajo o de menos del
  5,5 % hacia arriba. El caso malo que se busca, la compresión de Stellarium,
  es hacia abajo y del 50 %.
- **Con h = 0,02**, `c` 1,95 ya pasa (0,300).
- **Con h = 0,1**, la ley misma suspende (0,391): el término de curvatura todavía
  no es pequeño frente al de codo.

Por eso h queda fijo en 0,01, el paso que ya usaba la medida informativa de
#666 (escrita antes de esta enmienda). Con ese paso, `S`(0,01) = 6,5·10⁻³ y
`S`(0,005) = 1,8·10⁻³, lejos del redondeo de coma flotante. Bajar a 0,005
daría algo más de potencia, pero no se elige el paso mirando esta tabla.

**El caso malo que ya estaba se queda.** El assert de que la fórmula literal
(factor 1) hace codo pasa a la prueba nueva: `q` = 0,494 > 0,375.

**Grados de libertad, forma y referencia.** No aplican: no se ajusta nada, y
`q` es un cociente de la misma función consigo misma a dos pasos.

**Signo predicho.** `q` de la ley es ×0,272 (la medida informativa de hoy). Si
sale por encima de 0,375, la ley tiene codo y es un fallo de implementación.

**Alcance.** Es solo el codo de la compresión (`r = umbral`), con 200 mm. El
codo del tope (exceso 1) es otro y queda fuera, como en #666.

### Revisión de la enmienda #690

Subagente limpio, en dos rondas.

**Primera ronda, sobre 03a6deb.** Encontró cinco huecos y se cerraron en 3f0b34b:

- La regla del listón era un intervalo y no fijaba el valor de cada fila. Ahora
  es «el mayor múltiplo de 0,01 a ≥ 4,3 %», y f_e 40 pasa de 1,39 a 1,40.
- La potencia de C no miraba los codos con `c` > 2.
- El plan no decía qué borrar ni comprobaba la tabla a ±0,001.
- Faltaba decir qué pasa si una celda no se puede medir.
- Faltaba escribir que los controles son del mismo régimen.

**Segunda ronda, sobre 3f0b34b.** Sin huecos. El revisor amplió el barrido de
`c` a 0–4 y, fuera del tramo 1,90–2,30, todo `q` es ≥ 0,421. Commit revisado:
**3f0b34b**.

**Aviso del revisor, aceptado.** El assert de ±0,001 convierte L666-1 en una
prueba de valor fijo. Cualquier cambio del render que toque Σ lo pondrá en
rojo, aunque el listón siga pasando. Es lo que pide «Signo predicho»: un
cambio de base obliga a volver a juzgar.

### Lo que se corre después del commit revisado

1. En `scripts/test_aureola_radio.js`:
   - **L666-1:** listones 1,40 / 1,37 / 1,17, y un assert más por fila: la
     cifra coincide con la tabla (×1,464 / ×1,435 / ×1,228) a ±0,001.
   - **Criterio 3:** el assert literal y su caso malo se cambian por `q ≤ 0,375`
     para la ley y `q > 0,375` para el factor 1, con h = 0,01.
   - Se borran la función `saltos`, que queda muerta, y las dos líneas `info`
     del paso partido, que pasan a ser asserts. También el comentario «Medida
     informativa, no listón: no está en el prerregistro», que deja de ser
     verdad. La cabecera del criterio 3 apunta a esta sección.
2. Sacar `test_aureola_radio.js` de `ESPERADOS` en `scripts/bateria.js`.
3. `node scripts/test_aureola_radio.js` y la batería rápida. Los rojos que no
   estén aquí se anotan antes de tocar nada.

### Cambio de base por #664 (2026-12-17)

El rasterizado por área de la capa de estrellas (ADR 0061) mueve Σ de pantalla y
el centinela de L666-1 salta, como estaba previsto. Se vuelve a juzgar con la
misma regla, sin tocar los listones:

| f_e | listón | ×q de la tabla (base #751) | ×q con #664 | ¿pasa? |
|---|---|---|---|---|
| 40 | ≥ ×1,40 | ×1,464 | ×1,457 | sí |
| 12 | ≥ ×1,37 | ×1,435 | ×1,462 | sí |
| 2,5 | ≥ ×1,17 | ×1,228 | ×1,232 | sí |

L666-2 (Σ crece estrictamente al bajar g) sigue en verde en los tres oculares.
El assert de ±0,001 de `scripts/test_aureola_radio.js` pasa a la columna «con #664».

### Cambio de base por #810 (2026-12-29)

La huella en tienda de `rasterizarEstrella` (`simulador_ocular/docs/adr/0061-la-capa-de-estrellas-se-rasteriza-por-area.md`,
enmienda #810) mueve otra vez Σ de pantalla, y con ella el centinela. La misma regla, sin tocar los listones:

| f_e | listón | ×q con #664 | ×q con #810 | ¿pasa? |
|---|---|---|---|---|
| 40 | ≥ ×1,40 | ×1,457 | ×1,451 | sí |
| 12 | ≥ ×1,37 | ×1,462 | ×1,461 | sí |
| 2,5 | ≥ ×1,17 | ×1,232 | ×1,233 | sí |

L666-2 sigue en verde en los tres oculares. El assert de ±0,001 pasa a la columna «con #810».

### Enmienda #807: L551-2 se mide promediando la fase subpíxel (prerregistro)

Escrita después de ver el rojo de #807, y declarada **post-hoc**: aceptarla es
decisión del dueño.

- **Diagnóstico del rojo.** Con el rasterizado por área (ADR 0061), dos celdas
  pasan de 1,15 en δ = 0: 70/10 a 684× da 1,154 y 200/10 a 910× da 1,167. La
  FWHM lineal/física cambia con la fase de la estrella dentro del píxel. Ya visto
  antes de escribir esto, en tres fases diagonales (δ = dx = dy = 0 / 0,25 /
  0,5 px; `simulador_ocular/docs/validacion/fase_807_diagonal.txt`,
  `node scripts/spike_807_diagonal.js`):

  | celda | pintado | δ 0 | δ 0,25 | δ 0,5 | media | máx − mín |
  |---|---|---|---|---|---|---|
  | 70/10 a 684× | rama | 1,154 | 1,150 | 1,142 | 1,149 | 0,013 |
  | 70/10 a 684× | `main` | 1,148 | 1,168 | 1,127 | 1,147 | 0,041 |
  | 70/10 a 684× | árbitro | 1,147 | 1,141 | 1,135 | 1,141 | 0,012 |
  | 200/10 a 910× | rama | 1,167 | 1,132 | 1,123 | 1,141 | 0,044 |
  | 200/10 a 910× | `main` | 1,139 | 1,105 | 1,069 | 1,104 | 0,070 |
  | 200/10 a 910× | árbitro | 1,160 | 1,126 | 1,116 | 1,134 | 0,044 |

  `main` ya pasaba de 1,15 en δ = 0,25. El test mira una sola fase, δ = 0, así
  que el veredicto depende de dónde caiga el centro en el píxel.
- **Regla nueva.** Para L551-2, la FWHM lineal/física de cada celda es la
  **media aritmética sobre la rejilla uniforme de fases 4×4**: dx, dy ∈ {0;
  0,25; 0,5; 0,75} px, 16 medidas. La banda [0,85; 1,15], las 10 celdas
  congeladas de la enmienda #751 y la FWHM física no cambian. L551-3 sigue en
  δ = 0, porque compara pasos en la misma fase.
- **Grados de libertad.** Dos, sin ajuste numérico:
  - *Conjunto de fases.* La rejilla 4×4 muestrea uniforme la celda del píxel,
    que es lo que recorre una estrella al mover el campo. Se descartó el
    conjunto de #664 (δ 0 + 9 desplazamientos) porque sobrepondera los ejes
    (x e y entran 6 veces, la diagonal 3, el centro 1); lo señaló el revisor,
    no los datos.
  - *Estadístico.* La media, porque es lo que ve quien mueve el campo. Se eligió
    **después** de ver las tres diagonales de la tabla: queda por escrito.
  - *Robustez.* El veredicto de las 10 celdas debe salir igual con la mediana
    de las 16 y con la media de las 10 fases de #664. Si cambia en alguna
    celda, la regla depende de la elección y la enmienda no se acepta.
- **Forma separada de la amplitud (estimador frente a sprite).** `fwhmRadial`
  toma como pico la muestra máxima, así que su FWHM depende de la fase aunque el
  sprite no cambie. Dos hipótesis, con signo:
  - *estimador:* la dispersión (máx − mín sobre las 16) de la rama y la del árbitro
    difieren ≤ 0,01 en las dos celdas rojas;
  - *sprite:* la rama oscila más que el árbitro en más de 0,01.

  Se predice **estimador** (en la diagonal ya vista difieren 0,001 y 0,000). Se
  publica la dispersión de rama, `main` y árbitro en las 10 celdas. Si gana
  *sprite* en alguna de las dos celdas rojas, la enmienda **no se acepta**: el
  ensanche es del pintado y se vuelve a las opciones de pintado.
- **Signo predicho de la media frente a δ = 0.** Por debajo en las dos celdas
  rojas: 200/10 a 910× (< 1,167; poco arriesgado, las diagonales ya bajan) y
  70/10 a 684× (< 1,154; arriesgado, x e y no se han visto).
- **Cifra predicha.** Pasan las 10 celdas. La peor es 70/10 a 684×, en
  [1,135; 1,150]. Si sale de 1,15, la enmienda **no se ajusta**: L551-2 sigue
  rojo con #807 y se vuelve a las opciones de pintado.
- **Casos malos 1 y 2: sin potencia demostrada con la media.** Ninguno se puede
  medir a 16 fases: el 1 es código viejo (`rejilla_551_main.txt`, 0,520 a 0,795)
  y el 2 sale del prototipo `fwhmSintetica` (`sintetico_551.txt`, 0,500 a
  0,832), no del arnés. La media puede quedar sobre δ = 0 tanto como todo el
  recorrido de fase. Con el mayor visto, 0,070 (`main`, 200/10 a 910×), las
  cotas peores son 0,865 y 0,902, dentro de la banda. Condición cerrada, con las
  cifras de `fases_807.txt`: si la dispersión relativa máxima r = (máx − mín) /
  media de las 16 fases, en rama, `main` y árbitro y en las 10 celdas, cumple
  0,832 × (1 + r) < 0,85 (r < 2,2 %), los dos siguen rechazados; si no, se
  escribe que no tienen potencia demostrada con la media. Se predice que **no**
  se cumple (`main` ya da 6,3 % en la diagonal). Un estrechamiento uniforme sí
  queda cubierto: la media de valores escalados es la media escalada, así que la
  regla lo rechaza igual que en δ = 0. El riesgo que no queda cubierto es un
  sprite estrecho a menos de r de 0,85.
- **Caso malo de fase: la media diluye.** Un ensanche uniforme del sprite no
  sirve de caso malo, porque la media de valores escalados es la media escalada.
  El riesgo que añade la regla es un defecto que solo aparece en algunas fases.
  Caso malo: la rama con la FWHM ×1,10 solo en las 3 fases diagonales no nulas
  de la rejilla ((0,25; 0,25), (0,5; 0,5), (0,75; 0,75)), aplicado a las medidas.
  La media sube 3/16 × 10 % = 1,9 %.
  - Se predice rechazo solo donde la media de la rama pase de 1,15/1,019 =
    1,129: las dos celdas rojas. En las otras 8, la media **no** lo rechaza
    (sin cifra de la rama en esas celdas; en `main` con δ = 0, 70/6 a 752× y
    200/10 a 1000× ya dan 1,141). Esta predicción es informativa: si falla, se
    anota y no cambia el veredicto.
  - Es potencia limitada, y queda dicho. Un listón de dispersión de la FWHM con
    la fase falta, y es deuda en #809. El guardián de #664 no lo cubre: mide ΣF
    y Σ de pantalla, no la FWHM.
- **Controles del mismo régimen.** Con la misma regla se juzgan `main`
  (`rasterArea: false`) y el árbitro (lienzo con degradado promediado, 16×16,
  sin redondeo ni recorte). Se predice que los dos pasan en las 10. Si `main` no
  pasa, se anota que la regla de celdas de #751 ya estaba al borde en `main` y
  se cita en #809; no cambia el veredicto de la rama.
- **Referencia no degenerada.** El denominador es la FWHM física teórica,
  constante por celda; no hay celda de referencia.
- **Alcance.** Solo L551-2, en las 10 celdas congeladas. No toca L551-1,
  L551-3, L666 ni el guardián de #664. Una sola ley de pintado en esas celdas:
  g 6 y g 10 sin araña ni glow van por el área (la araña es #808).
- **Revisión del prerregistro.** Subagente limpio sobre b218881: huecos en el caso
  malo (un ensanche uniforme no prueba la media), el conjunto de fases (ejes
  sobreponderados → rejilla 4×4), cifras sin versionar, la frase sobre el
  guardián y estimador frente a sprite; cerrados en 53a3bb0. Segunda vuelta sobre
  53a3bb0: casos malos 1 y 2 sin potencia con la media, qué pasa si gana
  *sprite* y el carácter informativo del caso malo de fase; cerrados en el commit
  siguiente, sin cambiar la regla.
- **Resultado (2026-12-20, `simulador_ocular/docs/validacion/fases_807.txt`,
  `node scripts/spike_807_fases.js`): la enmienda no se acepta.**
  - **Cifra:** 70/10 a 684× da 1,1504 de media en la rama (mediana 1,150; media
    de las 10 de #664 1,153). Sale de 1,15 por 0,0004. Como estaba escrito, no
    se ajusta: L551-2 sigue rojo con #807 y el test sigue en δ = 0.
  - **Las otras 9 celdas** pasan, incluida 200/10 a 910× (1,138). Robustez: el
    veredicto es el mismo con media 16, mediana 16 y media 10.
  - **Signo:** acertado en las dos celdas rojas (1,150 < 1,154 y 1,138 < 1,167).
  - **Estimador frente a sprite:** gana *estimador*. La dispersión de la rama y la
    del árbitro difieren ≤ 0,003 en las 10 celdas.
  - **Controles:** el árbitro pasa en las 10 (peor, 1,142 en 70/10 a 684×).
    `main` **no**: 1,173 en 70/10 a 684×. Con la fase promediada, L551-2 ya era
    rojo en `main`; se cita en #809.
  - **Caso malo de fase:** rechazado en las dos celdas rojas, pasa en las otras
    8. Coincide con la predicción.
  - **Casos malos 1 y 2:** r máx = 7,6 %, 0,832 × 1,076 = 0,895 ≥ 0,85. No tienen
    potencia demostrada con la media, como se predijo.
  - **Lectura:** lo que queda en 70/10 a 684× es la diferencia entre el
    rasterizado (4×4 submuestras) y el árbitro (16×16): 1,150 frente a 1,142.
    El siguiente paso es la opción de pintado con más submuestras, con su coste
    y un prerregistro propio. Decisión del dueño.

### Enmienda #807 (2): 8×8 submuestras y fase promediada (prerregistro)

Escrita después de ver el resultado de la enmienda #807 (arriba), y declarada
**post-hoc**: aceptarla es decisión del dueño. Cambia dos cosas a la vez, y las
dos se juzgan juntas.

- **Por qué las dos.** En δ = 0 ni el árbitro (16×16 submuestras) pasa:
  200/10 a 910× da 1,160 (`fase_807_diagonal.txt`). Ningún número de submuestras
  deja verde L551-2 en δ = 0. Con la media de 16 fases el árbitro pasa las 10
  celdas (peor, 1,142), y la rama de 4×4 no por 0,0004 (`fases_807.txt`). Lo que
  falta es acercar la rama al árbitro.
- **Regla.** `rasterizarEstrella` pasa de 4×4 a 8×8 submuestras por píxel
  (constante de producción, `CFG.subRaster`). L551-2 se juzga como en la
  enmienda #807: media de la FWHM lineal/física sobre la rejilla 4×4 de fases,
  banda [0,85; 1,15], las mismas 10 celdas. Se acepta si se cumplen las cuatro
  condiciones, todas en la misma corrida:
  1. L551-2 con la media de 16 fases en las 10 celdas.
  2. La robustez de la enmienda #807: mismo veredicto con mediana 16 y media de
     las 10 fases de #664.
  3. Los guardianes de #664 en `scripts/test_arnes_auditoria_estrellas.js`
     (ΣF ≤ 2 % con la fase) y L551-3, L666-1 y el resto de la batería rápida
     sin rojos nuevos. Se juzga con `subRaster: 8` puesto en producción, sin
     commit, en la misma sesión: `NODE_USE_ENV_PROXY=1 node scripts/bateria.js
     --rapida`, con su resumen junto a `sub8_807.txt` (no llegó a correrse:
     ver el resultado).
     Los rojos que el cambio de `test_551_reparto.js` arreglaría (L551-2 en
     δ = 0) no cuentan: ese test se juzga con la condición 1.
  4. Coste: `node scripts/medir_coste_capa_estrellas.js --n 10`, mediana, en
     las tres escenas, ≤ 1,10 × `main` (`--raiz`, c84a521) en la misma máquina
     y la misma sesión. El 1,10 es el criterio 6 del cuerpo de la issue #664
     (https://github.com/azarquiel/bitacoraestelar.app/issues/664: «no crece más
     de un 10 % frente a `main`»), y `main` es el de ese criterio: el lienzo, sin
     rasterizado por área. Se publica además el cociente frente a la rama con
     4×4, solo informativo: puede salir hasta un 40-70 % más lento que hoy y
     pasar.
  5. Signo en las dos celdas rojas: la media con 8×8 baja más de 0,0005 frente
     a 4×4 en 70/10 a 684× y 200/10 a 910×. Si no baja, no se acepta aunque
     L551-2 salga verde: el mecanismo no sería el submuestreo.
  6. El caso malo de fase (×1,10 en las 3 diagonales no nulas, enmienda #807)
     sobre la rama con 8×8 rechaza al menos 1 celda de 10. Si no rechaza
     ninguna, la regla no tiene potencia frente a la fase con 8×8.
- **Grados de libertad.** Uno, el número de submuestras, fijado en 8 sin
  barrido: es el siguiente valor que divide el píxel en potencias de 2, y 16 es
  el árbitro. Si sale rojo, no se prueba 6, 10 ni 12 sin otro prerregistro.
- **Límite propio.** El árbitro no es `rasterizarEstrella` con 16×16: es el
  lienzo emulado (`degradado: 'area'`, sin recorte ni redondeo). Por eso la
  corrida mide también la rama con `CFG.subRaster = 16` como límite del
  rasterizado. Si la rama con 16 no cae cerca del árbitro (|Δ| > 0,003 en la
  media 16), lo que queda no es submuestreo (tabla de NTAB, corte en R); se
  anota, y vale el veredicto de las seis condiciones.
- **Cifra predicha.** Con error en 1/n² (punto medio), de 4 a 8 queda la cuarta
  parte de la distancia al límite: 70/10 a 684× en 1,142 + 0,008 / 4 ≈
  **1,144**. Con el corte duro `d2 >= R2` del borde, el error baja como 1/n y
  queda la mitad: ≈ 1,146. Las dos pasan; el margen peor es 0,004. Coste: no se
  predice cifra. El bucle interior hace 4× más trabajo y su peso en M13 no está
  medido; puede salir rojo.
- **Signo predicho.** En las 10 celdas la rama de 4×4 queda sobre el árbitro
  (0,004 a 0,009 en la media 16, `fases_807.txt`). Con 8×8 la media baja en las
  10 (más de 0,0005) y queda entre 4×4 y la rama con 16. En las dos celdas
  rojas es la condición 5; en las otras 8 es diagnóstico: si sube alguna, se
  anota y no cambia el veredicto.
- **Forma frente a amplitud.** No aplica: la FWHM es de forma, y ΣF se escala a
  `flujoContinuo`, que no depende del número de submuestras.
- **Caso malo rechazado.** La rama con 4×4 (lo de hoy): 1,150 en 70/10 a 684×
  (`fases_807.txt`, 3 decimales; el cuarto, 1,1504, salió de una orden suelta
  sin versionar). Se vuelve a medir en la corrida con 4 decimales y se cita de
  `sub8_807.txt`; la regla tiene que rechazarlo.
- **Caso malo de coste.** 16×16 (16× el bucle de 4×4) tiene que dar rojo en el
  listón de coste, o el listón no rechaza nada. Se mide en la misma corrida. Si
  16×16 pasa, la condición 4 no cuenta y la enmienda no se acepta.
- **Potencia de la media frente a δ = 0.** Los casos malos 1 y 2 siguen sin
  potencia demostrada con la media (enmienda #807, r máx = 7,6 %). No cambia
  aquí.
- **L666-1.** Se juzga su listón. Su centinela de base no es condición: si se
  mueve, se actualiza la tabla con #807 como origen y se publica cuánto se movió.
- **Alcance.** Solo disco y aureola. Si se acepta, `CFG.subRaster` pasa a 8 y
  `scripts/test_551_reparto.js` juzga L551-2 con la media de la rejilla 4×4 (hoy
  lo hace en δ = 0); sale de `ESPERADOS`. La araña y el glow siguen en el lienzo
  (#808). La dispersión de la FWHM con la fase sigue sin vigilar (#809). El coste
  en Chrome no se mide; si Node sale verde, queda como «no verificado».
- **Revisión del prerregistro.** Subagente limpio sobre 7209b79: árbitro ≠ límite
  del rasterizado, signo sin umbral, caso malo de fase no repetido, origen del
  1,10, forma/amplitud, 1,1504 sin versionar; cerrados en ce4daa3. Segunda vuelta
  sobre ce4daa3: cita del 1,10, cómo se corre la condición 3 y el caso malo de
  coste que pasa; cerrados en el commit siguiente (procedimiento, sin cambiar
  la regla).
- **Resultado (2026-12-20, `simulador_ocular/docs/validacion/sub8_807.txt`,
  `node scripts/spike_807_sub8.js --raiz <git archive de c84a521>`): no se
  acepta.** `CFG.subRaster` sigue en 4.
  - **Condición 1, cumplida:** L551-2 verde en las 10 celdas con 8×8. La peor es
    70/10 a 684×, con 1,1498.
  - **Condición 2, no cumplida:** en esa celda la media de las 10 fases de #664
    da 1,1519 y cambia el veredicto.
  - **Condición 5, no cumplida:** 70/10 a 684× baja justo 0,0005 (1,1503 →
    1,1498), no más. 200/10 a 910× sube 0,0005.
  - **Condición 6, cumplida:** el caso malo de fase rechaza 2 de 10.
  - **Condición 4, cumplida en las tres escenas:** 0,99×, 1,05× y 0,70× `main`.
    16×16 da rojo (1,21× en M45 30×), así que el listón rechaza. Las medianas
    no son monótonas: M45 52× da 444,6 ms con 8×8 y 372,5 con 16×16; hay ruido
    de unos 20 %.
  - **Condición 3:** no se corrió la batería, porque las condiciones 2 y 5 ya
    deciden.
  - **Caso malo 4×4:** 1,1503, rechazado.
  - **Cifra predicha, fallida:** 1,144 o 1,146 predichos frente a 1,1498
    medido.
  - **Lectura:** el rasterizado ya está convergido en 4×4. La rama con 16×16
    queda a ≤ 0,0008 de la de 4×4 en las 10 celdas, y la distancia al árbitro
    sigue siendo de 0,003 a 0,009. Lo que separa la rama del árbitro **no es el
    submuestreo**: es otra diferencia entre `rasterizarEstrella` y el lienzo con
    `degradado: 'area'` (tabla de NTAB = 96 tramos, interpolación en flujo
    frente a interpolación en valor, o el corte en R). Antes de otra opción de
    pintado hay que aislarla. Decide el dueño.
- **Diagnóstico (2026-12-20, `simulador_ocular/docs/validacion/diagnostico_807.txt`,
  `node scripts/spike_807_diagnostico.js` sobre 46fcd1e; sin regla nueva, no toca producción).**
  Se quitan una a una las diferencias entre la rama y el árbitro:
  - **El tope 255, la tabla de 96 tramos, interpolar en flujo y la escala a
    `flujoContinuo` no cuentan:** con todas quitadas la distancia sigue en
    +0,0042 a +0,0085.
  - **La causa es promediar el flujo en vez del valor dentro del píxel**, la
    convexidad que #664 ya aislaba como última causa. Con media de v por píxel
    queda ≤ 0,0015, y con 16×16 coincide con el árbitro en las 10 celdas
    (|Δ| < 0,00005).
  - **Lectura:** el árbitro no es la referencia física: promedia en el espacio
    perceptual. La media en flujo es la integral por píxel que pide #664 (ΣF sin
    fase) y ensancha la FWHM lo propio de muestrear con píxeles de área finita.
    L551-2 se calibró sobre un pintado que no integraba en flujo. Salidas: (a)
    enmendar L551-2 para que la referencia física incluya el píxel (cambio de
    regla, con prerregistro); (b) estrechar el sprite para compensar (cambia el
    aspecto); (c) volver a promediar en valor, lo que rompe ΣF sin fase (#664).
    Decide el dueño.

### Enmienda #807 (3): la FWHM física de L551-2 incluye el píxel (prerregistro)

Escrita después del diagnóstico de la enmienda #807 (2), y declarada
**post-hoc**: aceptarla es decisión del dueño.

- **Por qué.** La distancia de la rama al árbitro es la media en flujo dentro
  del píxel (`diagnostico_807.txt`). Esa media es la integral por píxel que pide
  #664 para que ΣF no dependa de la fase: un píxel de lienzo muestra el flujo
  medio de su área. La imagen de una estrella hecha de píxeles es, por tanto, el
  perfil continuo convolucionado con un píxel cuadrado. L551-2 la comparaba con
  el perfil continuo solo, y lo calibró un pintado que muestreaba el centro del
  píxel y no integraba en flujo.
- **Regla.** L551-2 se juzga como en la enmienda #807: media de la FWHM lineal
  sobre la rejilla 4×4 de fases, banda [0,85; 1,15], las mismas 10 celdas. Solo
  cambia el denominador:
  `FWHM_ref = √(FWHM_fís² + c²)`, con FWHM_fís en px de lienzo como hasta ahora
  y `c² = 8 ln 2 / 12 = 0,4621 px²`. Es la varianza de un píxel cuadrado de
  1 px (1/12 px² por eje) pasada a FWHM con la aproximación gaussiana
  (FWHM² = 8 ln 2 · σ²). `CFG.subRaster` sigue en 4 y producción no cambia.
- **Grados de libertad.** Uno, el término del píxel, sin ajuste: sale de la
  geometría (1 px de lienzo de lado). Dos elecciones declaradas: la aproximación
  gaussiana (el perfil no es gaussiano; no se calcula la convolución exacta del
  perfil real) y el píxel del lienzo de 720 px, no el de la pantalla del
  usuario, porque es en el lienzo donde se integra. Si sale rojo, no se cambia
  `c²` ni se prueba otra forma del término sin otro prerregistro.
- **Cifra predicha.** El factor es `FWHM_fís / FWHM_ref`. Con la FWHM física
  sacada de las medidas versionadas (FWHM px / cociente en δ = 0,
  `spike_664.txt` y `fase_807_diagonal.txt`):
  - 70/10 a 684×: FWHM_fís = 6,048 / 1,154 = 5,241 px, factor 0,9917. Media 16
    de la rama 1,1503 (`sub8_807.txt`, 4×4) → **1,1407**.
  - 200/10 a 910×: 6,506 / 1,167 = 5,575 px, factor 0,9926. 1,1376 →
    **1,1292**.

  Las otras 8 ya están bajo 1,15 sin el término (`sub8_807.txt`) y solo bajan.
  Tolerancia ±0,002 en las dos: fuera de ella hay un fallo de implementación, y
  no se acepta hasta encontrarlo. Esta cifra solo comprueba la implementación
  (es una cifra ya medida por un factor analítico); la física del término la
  arriesga la condición 7.
- **Banda equivalente, a la vista del dueño.** Dividir por FWHM_ref es lo mismo
  que subir el tope de cada celda a 1,15 / factor: 1,1596 en 70/10 a 684×,
  1,1585 en 200/10 a 910×, ≈ 1,1545 en 70/10 a 1000×. La enmienda rescata un
  déficit de 0,0003 (1,1503) con un margen de 0,009.
- **Signo predicho.** Baja en las 10 celdas, porque `FWHM_ref > FWHM_fís`. Es
  aritmética y no arriesga nada. Lo que arriesga es la condición 7.
- **Condiciones de aceptación**, todas en la misma corrida:
  1. L551-2 verde en las 10 celdas con la regla nueva.
  2. Robustez de la enmienda #807: mismo veredicto con mediana 16 y media de las
     10 fases de #664, con el mismo denominador. Predichas en la peor celda:
     mediana 16 ≈ 1,153 × 0,9917 = 1,1434 (`fases_807.txt`) y, en 200/10 a 910×,
     1,143 × 0,9927 = 1,1346.
  3. Cifras dentro de la tolerancia de la cifra predicha.
  4. Caso malo de fase (×1,10 en las 3 diagonales no nulas, enmienda #807):
     rechaza al menos 1 celda de 10. Una segura, 70/10 a 684× (1,172 × 0,9917
     = 1,162, `fases_807.txt`). La segunda, 200/10 a 910×, queda indeterminada:
     con las diagonales reales (`fase_807_diagonal.txt`) el caso malo multiplica
     la media por r = 1,0186 y el listón efectivo es 1,15 / r = 1,1290, frente a
     1,1292 predicho: 1,150 ± 0,001. El término quita ≈ 0,009 de potencia frente
     a la fase en cada celda. Si no rechaza ninguna, la regla no tiene potencia
     frente a la fase.
  5. Caso malo de δ = 0: el término del píxel solo, sin la media de fases, no
     basta. 200/10 a 910× en δ = 0 con la regla nueva debe seguir rojo (se
     predice 1,167 × 0,9926 = 1,158). Si pasa, la media de fases sobra y la
     enmienda se reescribe.
  6. Batería rápida (`NODE_USE_ENV_PROXY=1 node scripts/bateria.js --rapida`)
     con `test_551_reparto.js` cambiado a la regla nueva: verde salvo
     `ESPERADOS`, y se quita su entrada de #807. Va en el mismo commit que el
     cambio del test, no en la corrida del script.
  7. **La física del término, con riesgo.** Si un píxel que muestra el flujo
     medio de su área es una convolución con una caja de 1 px, la rama (media
     en flujo, `rasterArea: true`, `recorte: false`) frente a un pintado que
     muestrea el centro del píxel (`rasterArea: false`, `recorte: false`,
     lienzo `degradado: 'centro'`, 16 submuestras de cobertura, sin redondeo)
     debe cumplir, con la media de la FWHM lineal sobre la rejilla 4×4:
     d = FWHM_área² − FWHM_centro² dentro de [0,303; 0,563] px² en las 10
     celdas.
     - **Cifra predicha: 0,433 px².** La rama integra el píxel con 4×4
       muestras puntuales, no con una caja continua: su varianza por eje es
       (1 − 1/16) / 12, y d = 0,9375 · c².
     - **Hipótesis nula (no hay caja): d ≈ 0 ± 0,03.** Las otras diferencias
       entre la rama y el lienzo (tope, tabla de 96 tramos, interpolar en
       flujo, escala a `flujoContinuo`) mueven el cociente ≤ 0,0002
       (`diagnostico_807.txt`), ≈ 0,012 px² en d; el ruido de medida añade
       ≈ 0,03 px² (estimación del revisor, sin medir). Las 16 submuestras de cobertura del centro solo tocan el
       borde del disco, lejos de media altura.
     - **La banda (±30 % de 0,433) es ad hoc,** sin derivar del perfil real.
       Su trabajo es separar d ≈ 0 (no hay caja) de d ≈ 0,43 (caja con la
       magnitud gaussiana). El perfil del sprite no es gaussiano, y la
       aproximación en cuadratura puede errar más de un 30 %. Por eso la
       lectura es doble y se fija ahora:
       - d < 0,1 en alguna celda: el término es una racionalización.
       - d entre 0,1 y 0,303, o sobre 0,563: la caja existe, pero c²
         gaussiano no es su magnitud.

       En los dos casos la enmienda no se acepta tal como está escrita, y un
       término calculado con el perfil real necesita otro prerregistro.
- **Potencia frente a un ensanche uniforme.** El término baja los cocientes
  entre un 0,4 % (70/10 a 1000×, FWHM_fís ≈ 7,66 px) y un 0,8 % (70/10 a 684×). En la peor celda queda un margen de
  ≈ 0,009: un ensanche uniforme del sprite de más de ≈ 0,8 % se rechaza, uno
  menor no. Hasta ahora el margen era negativo (rojo). Por abajo, el término
  sube el denominador, así que los casos malos 1 y 2 (0,520 a 0,832) bajan y
  siguen rechazados.
- **Forma frente a amplitud.** No aplica: la FWHM es de forma, y el término
  solo cambia la referencia.
- **Controles.** Se publican el árbitro y `main` (`rasterArea: false`) con la
  regla nueva, solo informativos. Se predice que el árbitro pasa (peor 1,142 ×
  0,9916 ≈ 1,133) y que `main` sigue rojo en 70/10 a 684× (1,173 × 0,9916 ≈
  1,163, `fases_807.txt`).
- **Alcance.** Solo L551-2 en las 10 celdas congeladas. No toca L551-1, L551-3,
  L666, los guardianes de #664 ni el umbral 1,76 de qué celdas se juzgan (las
  fijó #751). La dispersión de la FWHM con la fase sigue sin listón (#809).
- **Revisión del prerregistro.** Subagente limpio sobre f332ad6: rango del
  0,4–0,8 %, segundo rechazo del caso malo indeterminado, cifras de robustez,
  banda equivalente y, lo más grave, que nada ponía a prueba la física del
  término (condición 7). Cerrados en el commit siguiente.
- **Segunda revisión** (sobre 4aee66f): la cifra predicha pasa a 0,433 por
  las 4×4 muestras; la banda se declara ad hoc con su doble lectura; la nula,
  d ≈ 0 ± 0,03, con su origen. Cerrados en el commit siguiente.
- **Resultado (2026-12-20, `simulador_ocular/docs/validacion/pixel_807.txt`,
  `node scripts/spike_807_pixel.js` sobre 3ddf3d5): no se acepta.** Falla la
  condición 7. `test_551_reparto.js` no cambia y L551-2 sigue rojo en
  `ESPERADOS` con #807.
  - **Condiciones 1 a 5, cumplidas, con las cifras predichas:**
    - L551-2 verde en las 10 celdas; la peor es 70/10 a 684×, con 1,1408
      (predicha 1,1407).
    - 200/10 a 910× da 1,1292 (predicha 1,1292).
    - Robustez: mediana 16 en 1,1406 y media 10 en 1,1430; mismo veredicto.
    - El caso malo de fase rechaza 2 de 10. La segunda, 200/10 a 910×, sale
      1,1502, la indeterminada.
    - En δ = 0, 200/10 a 910× da 1,1582: rojo, como se predijo (1,158).
  - **Condición 7, no cumplida.** d no se parece a 0,433 en ninguna celda ni
    tiene un signo fijo:
    - g 6 y 200/10: de +1,04 a +1,45 px².
    - 70/10: de −1,12 a −3,77 px², es decir, el centro sale más ancho que el
      área.
  - **Lectura.** La condición 7 no aisló la caja. La nula d ≈ 0 ± 0,03 se
    apoyaba en `diagnostico_807.txt`, pero ese diagnóstico compara la rama con
    el árbitro (área, en valor), no con el lienzo que muestrea el centro. Entre
    la rama y ese lienzo hay diferencias de FWHM de ±0,1 a 0,2 px que no son la
    caja, y cambian de signo con g. Así que el resultado no confirma el término
    del píxel, pero tampoco lo refuta: el control estaba mal construido. Por
    regla, la enmienda no se acepta tal como está escrita.
  - **Siguiente:** aislar la caja con un control limpio, sin la rama de por
    medio. Por ejemplo, el mismo `rasterizarEstrella` con una muestra por píxel
    en el centro frente a 4×4, o pintar a 2880 px frente a 720. Necesita otro
    prerregistro. Decide el dueño.

### Enmienda #807 (4): L551-2 con margen ±0,01 y fase promediada (prerregistro)

**Por qué.** Los tres intentos anteriores persiguieron un déficit de 0,0003
sobre 1,15 (70/10 a 684×, media 16 en 1,1503, `sub8_807.txt`, columna 4×4).
Mandar el test a `ESPERADOS` lo deja ciego a un fallo futuro por otra causa.
La skill `prerregistro` (paso 0) pide en ese caso dar margen al listón, no
cambiar el código.

- **Regla nueva.** La FWHM lineal/física de cada una de las 10 celdas
  congeladas es la media sobre `REJILLA4` (dx, dy ∈ {0; 0,25; 0,5; 0,75}),
  como en la Enmienda #807 (1); no es un grado de libertad nuevo. La banda
  pasa de [0,85; 1,15] a **[0,84; 1,16]**. δ = 0 deja de juzgarse; si se
  juzgara, 200/10 a 910× daría 1,167 y saldría rojo (`fases_807.txt`).
- **Origen del 0,01 (post hoc).** Lo fija el dueño después de ver los datos.
  No es solo dispersión de medida: absorbe dos términos.
  - Un sesgo conocido y positivo del producto: el rasterizado promedia flujo
    y no valor dentro del píxel. Vale hasta 0,0086 (`diagnostico_807.txt`,
    de R4 a R5). La diferencia total rama16 − árbitro llega a 0,0090
    (`sub8_807.txt`).
  - La dispersión del estimador de FWHM entre pintados: |Δ| ≤ 0,003
    (`fases_807.txt`).
  - **Banda simétrica por decisión del dueño.** El sesgo es positivo, así
    que bajar el límite inferior a 0,84 no se justifica con él. Solo resta
    potencia a un lado que ya no la tenía (ver «Caso malo»). Se declara.
  Aceptarlo es decisión del dueño.
- **Predicción** (rama, media 16): verde en las 10 celdas. La peor es 70/10 a
  684×, con 1,1503 (`sub8_807.txt`; 8×8 y rama16 dan 1,1498 y 1,1495, así
  que el submuestreo la mueve ≤ 0,0008). Queda a 0,0097 del listón. 200/10 a
  910× da 1,138 (`fases_807.txt`). Si alguna celda sale de [0,84; 1,16], la
  enmienda no se ajusta: L551-2 sigue rojo.
- **Robustez (solo la rama).** Con la mediana 16 (peor 1,150) y la media 10
  de #664 (peor 1,153) el veredicto es el mismo: verde (`fases_807.txt`). Los
  casos malos se juzgan solo con la media 16, que es la regla.
- **Caso malo rechazado.**
  - `main` (fase sin corregir): 70/10 a 684× da 1,173 con la media 16, fuera
    por 0,013. Con la mediana 16 da 1,172 y con la media 10, 1,165: rojo con
    los tres estimadores (`fases_807.txt`).
  - Caso malo de fase (rama ×1,10 en las tres diagonales no nulas): 70/10 a
    684× da 1,172, rechazado con un margen de 0,012, unas 4 veces la
    dispersión de 0,003. 200/10 a 910× da 1,159 y ahora pasa (con 1,15 se
    rechazaba). Queda un rechazo de 10, no dos (`fases_807.txt`).
  - Caso malo original de L551-2 (70 mm, g 10, ×1,33 y ×1,29, en «L551-2.
    La FWHM sigue a la física» de este ADR): rechazado.
  - Lado inferior: los casos malos 1 y 2 ya no tenían potencia con 0,85
    (0,895, `fases_807.txt`). Con 0,84 tampoco la tienen.
- **Control del mismo régimen.** El árbitro (lienzo por área, 16×16, sin
  redondeo) usa las mismas 10 celdas y el mismo pintado. Da 0 de 10 fuera, y
  la peor es 70/10 a 684× con 1,142 (`fases_807.txt`). Tiene que seguir
  dentro de [0,84; 1,16].
- **Control nulo.** No hay control nulo: la enmienda no predice ninguna
  diferencia, solo un veredicto sobre cifras ya medidas.
- **Forma frente a amplitud.** No aplica, como en la Enmienda #807 (2): la
  FWHM mide forma, y el ΣF se escala a `flujoContinuo`.
- **Signo predicho.** No hay hipótesis nueva: el código no cambia. Solo
  cambian la medida y la banda.
- **Alcance.** Solo L551-2. No toca L551-1, L551-3, L666, los guardianes de
  #664 ni las celdas congeladas (#751). La dispersión de la FWHM con la fase
  sigue sin listón (#809). Si el test pasa, sale de `ESPERADOS` en
  `scripts/bateria.js`.
- **Revisión del prerregistro.** Subagente limpio sobre 90adcaf. Huecos
  cerrados en el commit siguiente:
  - el 0,01 se llamaba «de medida» cuando es sobre todo el sesgo del píxel;
  - la banda simétrica no estaba declarada;
  - 1,1504 sin versionar (ahora 1,1503) y el ±0,001 sin origen;
  - robustez de los casos malos, control del mismo régimen y forma frente a
    amplitud.
- **Resultado (`margen_807.txt`, `node scripts/test_551_reparto.js` sobre
  8cf8e5b con la regla nueva): se acepta.** L551-2 queda verde en las 10
  celdas. La peor es 70/10 a 684×, con 1,1506 (la predicción era 1,1503). La
  diferencia de 0,0003 está por debajo de la dispersión de 0,003. 200/10 a
  910× da 1,1376. `test_551_reparto.js` sale de `ESPERADOS`, y #807 queda
  resuelto por margen, sin tocar el código de producción.
  Tras las mejoras de coste de #664 (criterio 6, ADR 0061) la peor da 1,1500
  y 200/10 a 910×, 1,1378 (`node scripts/test_551_reparto.js`).
