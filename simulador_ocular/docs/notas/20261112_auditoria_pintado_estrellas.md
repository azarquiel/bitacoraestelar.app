# Auditoría del pintado de estrellas al cambiar de ocular (2026-11-12)

Pregunta: ¿el simulador de ocular reproduce el comportamiento físico de una estrella Gaia
(flujo integrado, pico, tamaño de PSF, fondo, contraste) al cambiar la focal del ocular, y por
tanto el aumento `M` y la pupila de salida `d`?

## Veredicto

**Incorrecto frente al modelo físico lineal de referencia.** Con `d ≤ P_eye`, el flujo integrado
de la estrella crece ×5–10 al subir aumentos (debería ser constante) y el tamaño aparente de la
PSF apenas cambia (debería crecer ∝ M). Fondo de cielo, campo real y escala de píxel son
correctos. Había además un bug confirmado, el salto del −50 % en `factorDilucion`, ya arreglado (ver
«Bugs, por prioridad»).

Causa raíz: el brillo de la estrella se pinta como **margen de detección sobre `mlim`**, no como
flujo, y el tamaño lo fija un **suelo de visibilidad en píxeles**, no la PSF multiplicada por `M`.
Las dos cosas son decisiones documentadas (ADR 0018, ADR 0019 y la sección «Escala aparente del
dibujo» de `simulador_ocular/CONTEXT.md`), así que el fallo de B, D y G no es un error de código
sino un desacuerdo entre el diseño y la referencia física.

**Decidido en el ADR 0043 (#548):** la capa de estrellas es marco perceptual, así que B no es un
fallo (ΣF lineal no se exige constante). D y E siguen en #551, y G en #549.

## Modelo de referencia

- `M = f/f_e`, `d = D/M = f_e/N`.
- Flujo en el ojo: `F_eye = F_star · A · T · min(1, (P_eye/d)²)`; constante con `d ≤ P_eye`.
- Fondo: `B_eye ∝ B_sky · T · min(d, P_eye)²` por ángulo sólido.
- PSF aparente: FWHM ≈ `M · √((1,03 λ/D)² + θ_seeing²)`.
- Pico ∝ `F_eye · Ω_pix / Ω_PSF`; el flujo integrado no depende de la escala de píxel.

## Montaje de la medida

- Equipo: D 200 mm, f 1200 mm (N = 6), P_eye 7 mm, T 0,8, sqm 21, AFOV 68°, lienzo de 720 px,
  λ 550 nm, seeing 2″ (`CFG.seeingArcsec`).
- Oculares: 55, 40, 32, 25, 17, 12, 9, 6, 4 y 2,5 mm → d de 9,17 a 0,42 mm (21,8× a 480×).
- Estrellas: g = 6, 8, 10, 11,5 y 12,5, en el centro del campo. A partir de g = 10 la aureola
  queda bajo su corte (`alfaAureola ≤ 0,004`).
- Funciones reales del módulo `resources/js/bitacora-gaia-render.js`: `magLimite`,
  `radioEstrella`, `sueloEstrella`, `factorDilucion`, `alfaEstrella`, `ctxFotometrico`,
  `flujoDeValor`/`valorDeFlujo` y la última línea de `pintarFot`
  (`nivelFondo + valorDeFlujo(F, FcieloPintado, rango)`).
- Unidad de flujo: ΣF es el flujo lineal del propio programa, `flujoDeValor(v, Fref)` sumado por
  píxel. Un píxel del lienzo equivale a 5,67′ aparentes y no depende de M.
- **Limitación de esta medida del 12-11 (ADR 0008):** el arnés copiaba a mano los stops del
  degradado de `dibujarEstrellaColor` y rasterizaba con supermuestreo 4×4. No pasaba por
  `drawImage`, ni por el recorte de `lighter`, ni por `adaptacionLocal`. Desde el 2026-11-30
  (#544) el arnés mide el render real: ver «Remedida con el render real».
- Reproducir: `node scripts/harness_auditoria_estrellas.js tabla` y
  `node scripts/harness_auditoria_estrellas.js dil` (hoy dan las cifras de la remedida).

## Geometría y fondo por ocular

| f_e (mm) | M | d (mm) | campo real | ″/px | mlim | SBe | fondo (DN) | FcieloPintado/Fcielo |
|---|---|---|---|---|---|---|---|---|
| 55 | 21,8 | 9,17 | 187,0′ | 15,58 | 12,49 | 21,24 | 29,6 | 1,00 |
| 40 | 30,0 | 6,67 | 136,0′ | 11,33 | 13,35 | 21,35 | 27,8 | 1,00 |
| 32 | 37,5 | 5,33 | 108,8′ | 9,07 | 13,60 | 21,83 | 20,7 | 1,00 |
| 25 | 48,0 | 4,17 | 85,0′ | 7,08 | 13,85 | 22,37 | 14,3 | 1,00 |
| 17 | 70,6 | 2,83 | 57,8′ | 4,82 | 14,22 | 23,21 | 6,8 | 1,00 |
| 12 | 100,0 | 2,00 | 40,8′ | 3,40 | 14,52 | 23,96 | 3,4 | 1,00 |
| 9 | 133,3 | 1,50 | 30,6′ | 2,55 | 14,74 | 24,59 | 1,9 | 1,00 |
| 6 | 200,0 | 1,00 | 20,4′ | 1,70 | 14,89 | 25,47 | 0,9 | 1,43 |
| 4 | 300,0 | 0,67 | 13,6′ | 1,13 | 14,89 | 26,35 | 0,4 | 3,22 |
| 2,5 | 480,0 | 0,42 | 8,5′ | 0,71 | 14,89 | 27,37 | 0,1 | 8,23 |

`mlim` se congela en 14,89 a partir de d ≈ 1 mm por el corte de fondo nulo (Crumey Ec. 70,
`FOT.SB_FONDO_NULO` = 25,08). `FcieloPintado` sube por encima de `Fcielo` cuando SBe pasa de
`FOT.SB_SUELO_PINTADO` (25,08) y comprime el incremento de la estrella en pantalla.

## Estrella g = 10 por ocular (sin aureola)

| f_e | Rtot (px) | suelo (px) | alfa | pico antes de pintarFot | pico en pantalla | ΣV | Σ en pantalla | FWHM aparente | FWHM física esperada |
|---|---|---|---|---|---|---|---|---|---|
| 55 | 2,41 | 2,41 | 0,263 | 64,1 | 64,1 | 559 | 559 | 19,1′ | 0,76′ |
| 40 | 2,41 | 2,41 | 0,352 | 86,1 | 86,1 | 751 | 751 | 19,1′ | 1,04′ |
| 25 | 2,42 | 2,41 | 0,405 | 99,1 | 99,1 | 867 | 867 | 19,2′ | 1,67′ |
| 12 | 2,44 | 2,41 | 0,475 | 116,2 | 116,2 | 1034 | 1034 | 19,3′ | 3,47′ |
| 9 | 2,46 | 2,41 | 0,499 | 121,9 | 121,9 | 1102 | 1102 | 19,5′ | 4,63′ |
| 6 | 2,51 | 2,41 | 0,515 | 126,1 | 117,5 | 1191 | 1058 | 19,9′ | 6,95′ |
| 4 | 2,64 | 2,41 | 0,515 | 126,3 | 98,5 | 1312 | 872 | 20,9′ | 10,42′ |
| 2,5 | 2,96 | 2,41 | 0,515 | 126,8 | 77,0 | 1650 | 747 | 23,5′ | 16,67′ |

Flujo lineal ΣF/Fref (antes de `pintarFot`), cociente entre 2,5 mm y 40 mm: ×5,3 con g = 6,
×6,4 con g = 10 y ×10,0 con g = 12,5. Cociente entre 55 mm (d > P_eye) y 40 mm: ×0,442 con g = 6,
×0,449 con g = 10, ×0,357 con g = 11,5, contra ×0,583 esperado.

## Tabla de pruebas

| Prueba | Esperado | Observado | Error | Veredicto | Causa / corrección |
|---|---|---|---|---|---|
| A. Campo real | AFOV/M | `arcmin = afov·60/M` exacto | 0 % | OK | — |
| A. Escala de píxel | ∝ 1/M | de 15,58″/px (21,8×) a 0,71″/px (480×) | 0 % | OK | — |
| B. Flujo con d ≤ P (40 → 2,5 mm) | constante (×1,00) | ΣF ×5,3 (g6), ×6,4 (g10), ×10,0 (g12,5) | +430 % a +900 % | **FALLO** | alpha = rampa(mlim − g) y mlim sube 1,54 mag hasta congelarse en d0 ≈ 1 mm. Decisión documentada (ADR 0018); no cumple la referencia. |
| B. ¿Ley multiplicativa? | mismo cociente para todo g | el cociente depende de g (×5,3 frente a ×10) | — | **FALLO** | La rampa es lineal en magnitudes: el margen añadido pesa más en las tenues. |
| G. d > P (55 frente a 40 mm) | ×0,583 | ×0,442 (g6), ×0,449 (g10), ×0,357 (g11,5) | −24 % a −39 % | **FALLO** | El viñeteo entra por mlim (D_eff y fondo), no como factor de flujo. Dirección correcta, tamaño no. |
| C. Fondo por píxel | ∝ T·min(d,P)²; satura con d ≥ P | SBe de 21,24 → 23,96 (d = 2) → 27,37; con d = 9,17 vale sqm − 2,5·log T | < 0,01 mag | OK | Satura bien a nivel de ojo desnudo. |
| D. FWHM aparente | de 1,04′ a 16,7′ (×16) | de 19,1′ a 23,5′ (×1,23), g = 10 | ×18 a 30×; ×1,41 a 480× | **FALLO** | Manda el suelo de visibilidad (`sueloEstrella`), fijo en px. Por debajo de ~300× el lienzo tampoco puede muestrear la PSF (5,67′/px). |
| D. FWHM según g | no depende de g | 3,21 px (g12,5) frente a 4,9 px (g6) | — | FALLO (decisión) | `radioSueloMag` da más tamaño a las brillantes; convención de atlas, acotada a 3,0×. |
| E. Dilución | continua y conserva ΣV | D = 70 mm, f = 700 mm, g = 10: ΣV pasa de **1030 a 515** entre 333× y 341× | **−50 % de golpe** | **FALLO (bug)** | `factorDilucion` vale 1 hasta `Rtot = suelo·√2` y en ese punto devuelve `suelo²/Rtot² = 0,5`. Corrección: `2·suelo²/Rtot²`. |
| E. Dilución en uso real | conserva flujo en sobreaumento | con 200 mm no se activa por debajo de ~600× | — | FALLO | Hasta ahí ΣV crece sin freno. |
| Pico en pantalla, g = 10 | constante hasta ~160× (PSF < 1 px) y luego ∝ 1/M² | 86 (30×) → 122 (133×) → 77 DN (480×) | sube +42 % y luego baja | FALLO / INCIERTO | Sube por mlim. Solo baja por `SB_SUELO_PINTADO`. |
| F. Contraste pico/fondo | consistente con fondo y PSF | el fondo cae a 0,1 DN y el contraste en DN deja de tener sentido | — | INCIERTO | La estrella se mide contra `Fref`/`Fcielo` antes de la pupila, no contra el fondo pintado. |
| PSF física | combinar FWHM con FWHM | Airy como *radio* 1,22λ/D más seeing como *HWHM*, en cuadratura | radio +17 % (200 mm), +70 % (70 mm) | INCIERTO | Mezcla de convenciones. Con el perfil del sprite (FWHM = 0,70·Rtot) queda un −18 % neto. |
| I. Banda G → V | mlim es visual (V); habría que convertir G | el render no convierte G→V | — | INCIERTO | Falta medir G − V (Riello et al. 2021) en función de BP−RP. Si G − V ≈ −0,4 en las rojas, se pintan ~0,4 mag de más. |
| E. Recorte de 8 bits | ninguno en estrellas no saturadas | g ≤ 2: el tope de 255 se come el 61–69 % de ΣF; g ≥ 4: 0 % | — | OK en pantalla | Medido en #546: en pantalla Σ cambia ≤ 0,05 %. Quien lea la capa como flujo sí lo pierde (#548). Ver «Recorte y posición en el campo». |
| K. Viñeteo de borde | separado de la fotometría | ΔΣF = 0,00 % a r = 0,5 y 0,9 (g 10, diez oculares) | 0 % | OK | Medido en #546. La fase subpíxel sí mueve ΣF (−10,2 % a +5,5 %): ver «Recorte y posición en el campo». |
| L. Estrella frente a extensa | leyes separadas | estrellas por mlim/alpha; extensas por SBe/Cmin | — | OK (estructura) | — |

## Bugs, por prioridad

1. **Confirmado y ARREGLADO: salto del −50 % en `factorDilucion`.** Al cruzar `Rtot = suelo·√2`
   el factor pasaba de 1 a 0,5 en un paso. Ahora devuelve `2*suelo*suelo/(Rtot*Rtot)`: vale 1 en
   el umbral y desde ahí congela `alfa·Rtot²`. Medido con el arnés (70 mm, g 10): ΣV se queda en
   1030 entre 333× y 378×, donde antes caía a 515. Guardián: sección 10 de
   `scripts/test_estrella_fisica.js`.
2. **Decisión del proyecto que falla la referencia: el flujo estelar crece con M** (ADR 0018/0019).
   No se propone volver a la rama de flujo (`CFG.alfaPorFlujo`), probada y descartada en el
   ADR 0018. Lo pendiente es separar «flujo» (constante con d ≤ P_eye) de «margen de detección».
3. **Decisión del proyecto que falla la referencia: la PSF no escala con M.** El suelo de
   visibilidad tapa el término físico hasta ~300× con 200 mm.
4. **Sospechoso: el viñeteo con d > P_eye cae un 24–39 % más que (P_eye/d)².**
5. **Sospechoso: Gaia G usada como V contra un mlim visual.** Pendiente de la medida de la fila I.

## Remedida con el render real (2026-11-30, #544)

El arnés ya no copia la ley. Pasa por la misma cadena que `vistaGaia`, sin red ni capas
difusas: `capaEstrellas` (`planEstrellas` + `pintarPlan` + suma en flujo, #541) y `pintarFot`
con `adaptacionLocal`. Lo pinta sobre un lienzo 2D por software de 8 bits
(`scripts/lib_lienzo_software.js`, probado en `scripts/test_lienzo_software.js`). El guardián
del arnés es `scripts/test_arnes_auditoria_estrellas.js`.

**Método:**

- Saca dos tablas separadas (ADR 0006):
  - **lineal:** `v` de la capa y ΣF = Σ `flujoDeValor(v, Fref)` / Fref, antes de `pintarFot`;
  - **pantalla:** DN tras `pintarFot`, menos el fondo.
- La FWHM sale del radio a media altura interpolado en el perfil radial de cada marco. Ya no
  sale del recuento de píxeles: es continua frente a d, con un salto máximo del 2,8 % entre 30
  oculares en progresión geométrica.
- La estrella entra como fila sin BP−RP. Desde #579, `planEstrellas` convierte G a V con
  `magVGaia`, pero sin color se queda en G, así que la g de estas tablas es la de la nota.
- Sin araña (sin espigas), como en la medida del 12-11.

Volcados completos: `auditoria_estrellas_544.txt` (tabla) y `auditoria_estrellas_544_dil.txt`
(dilución), en `simulador_ocular/docs/validacion/`.

### g = 10 frente a la tabla del 12-11

| f_e | ΣV del 12-11 | ΣV con el render real | diferencia | pico v del 12-11 | pico v real | FWHM en pantalla |
|---|---|---|---|---|---|---|
| 55 | 559 | 600 | +7,3 % | 64,1 | 62 | 19,3′ |
| 40 | 751 | 800 | +6,5 % | 86,1 | 83 | 19,4′ |
| 25 | 867 | 928 | +7,0 % | 99,1 | 95 | 19,6′ |
| 12 | 1034 | 1100 | +6,4 % | 116,2 | 112 | 19,6′ |
| 9 | 1102 | 1156 | +4,9 % | 121,9 | 117 | 19,6′ |
| 6 | 1191 | 1220 | +2,4 % | 126,1 | 121 | 19,6′ |
| 4 | 1312 | 1288 | −1,8 % | 126,3 | 122 | 19,4′ |
| 2,5 | 1650 | 1616 | −2,1 % | 126,8 | 123 | 19,9′ |

**El lienzo software es Chrome (2026-12-01).** `node scripts/comparar_lienzo_chrome.js` pinta la
misma estrella con la misma cadena en Chrome 158 headless y en el lienzo software, y compara la
ventana de 20×20 px que la rodea (volcado: `lienzo_frente_a_chrome_544.txt`):

| caso | ΣF/Fref, software − Chrome | pico v | Σ(DN − fondo) | máx. diferencia por píxel |
|---|---|---|---|---|
| g = 10, 40 mm (30×) | +0,5 % | igual (83) | −0,2 % | 2 v, 2 DN |
| g = 6, 40 mm (aureola) | +0,2 % | igual (187) | +0,4 % | 2 v, 3 DN |
| g = 10, 2,5 mm (480×) | 0,0 % | igual (123) | 0,0 % | 1 v, 0 DN |

Las cifras de estas tablas son, por tanto, las del navegador a ±0,5 %.

**Por qué no coinciden con la nota del 12-11 (criterio 4 de #544).** La diferencia es del arnés
viejo, no del render:

- **Dónde se muestrea el degradado.** El arnés viejo promediaba el degradado en 4×4
  submuestras por píxel. Chrome lo evalúa en el centro de cada píxel. Con el degradado promediado
  como antes, el lienzo queda entre −1,8 % y −3,1 % de la nota en los ocho oculares.
- **Su propia rasterización.** El resto lo ponía el arnés viejo al rasterizar por su cuenta: sin
  redondeo a 8 bits por operación y sin el antialias del borde del disco. No se ha separado
  entre esas dos causas porque el arnés viejo ya no es la referencia: lo es Chrome, y el lienzo
  software coincide con él.
- **El pico.** El pico real es un 3–4 % más bajo porque la estrella del centro cae en la
  esquina común de cuatro píxeles, a 0,71 px de todos. Chrome da el mismo pico.

**ΣF y sus cocientes.** La nota del 12-11 solo publicó ΣF como cocientes. Con el mismo lienzo
se miden las dos maneras de muestrear el degradado:

| g | ΣF/Fref a 40 mm, centro del píxel (real) | ΣF/Fref a 40 mm, promedio 4×4 (12-11) | ×2,5/40, nota | ×2,5/40, real | ×2,5/40, 4×4 | ×55/40, nota | ×55/40, real | ×55/40, 4×4 |
|---|---|---|---|---|---|---|---|---|
| 6 | 15 881 | 14 903 | ×5,3 | ×5,24 | ×5,25 | ×0,442 | ×0,436 | ×0,437 |
| 10 | 193,6 | 157,9 | ×6,4 | ×5,91 | ×6,83 | ×0,449 | ×0,442 | ×0,448 |
| 11,5 | 41,9 | 33,4 | — | ×6,45 | ×7,93 | ×0,357 | ×0,343 | ×0,370 |
| 12,5 | 10,7 | 9,5 | ×10,0 | ×9,41 | ×10,47 | — | — | — |

Qué dice la tabla:

- **g = 6.** La estrella tiene muchos píxeles y apenas cambia nada.
- **Estrellas tenues.** Con 2–3 px de radio, la forma de muestrear mueve ΣF a 40 mm un 23 % con
  g = 10. Por eso los cocientes con el render real bajan de ×6,4 a ×5,9 y de ×10,0 a ×9,4.
- **Lo que queda.** Con el muestreo viejo el lienzo queda a un 7 % de los cocientes de la nota.
  Ese resto es la rasterización propia del arnés viejo (ver arriba). Los cocientes válidos son
  los de la columna «real», que coinciden con Chrome.

El veredicto B (ΣF crece ×5–10 donde la referencia pide ×1) no depende de ninguno de estos dos
efectos.

### Lo que la remedida confirma

Las conclusiones de la tabla de pruebas no cambian.

- **B. Flujo con d ≤ P.** ΣF de 40 a 2,5 mm crece ×5,2 (g 6), ×5,9 (g 10) y ×9,4 (g 12,5); el
  12-11 daba ×5,3, ×6,4 y ×10,0. Sigue sin ser una ley multiplicativa.
- **G. d > P.** De 40 a 55 mm, ΣF cae ×0,44 (g 6), ×0,44 (g 10) y ×0,34 (g 11,5), contra
  ×0,583 esperado.
- **D. FWHM aparente en pantalla, g = 10.** Va de 19,3′ a 19,9′ (×1,03). La física pide de
  1,04′ a 16,7′. En el marco lineal la FWHM es menor (14,3–15,9′): `flujoDeValor` es convexa y
  estrecha el perfil.

### Lo que la remedida añade

- **E. La dilución conserva ΣV, no ΣF.** Con 70 mm, f = 700 mm y g = 10, a partir de 333×
  `factorDilucion` congela ΣV (992 → 984–1064 hasta 583×), pero ΣF cae de 155 a 74 (−52 %). La
  capa codifica en logaritmo (ADR 0019), así que repartir el mismo ΣV en un disco mayor baja el
  flujo lineal. La fila E de la tabla de pruebas medía ΣV y daba la dilución por buena. Lo
  decide #548 y lo mide #549.
- **Recorte en pantalla (para US-8, #546).** g = 6 llega a 255 DN en pantalla con d ≤ 0,67 mm.
  En el marco lineal el pico es v = 227, sin recorte. Lo que satura es la suma de
  `adaptacionLocal` sobre un fondo casi negro.
- **Pantalla frente a lineal.** Con d < 1 mm, Σ en pantalla baja aunque ΣF siga subiendo: es el
  `SB_SUELO_PINTADO` de la nota del 12-11 (g = 10: 1552 → 1048 DN entre 6 y 2,5 mm).

## Medidas que faltan

- Gráficas de ΣF, pico, FWHM y fondo frente a d: los datos están en
  `auditoria_estrellas_544.txt`.
- ~~Render real~~: hecho (#544).
- ~~Fila I: G − V~~: medida en #545 (`sesgo-g-contra-v.md`) y aplicada en #579.
- ~~Fila K: la misma estrella a tres radios del campo~~: medida en #546.
- ~~Recorte de 8 bits con g < 6~~: medido en #546.

## Recorte y posición en el campo (2026-12-01, #546)

Una estrella **aislada**, blanca (sin BP−RP) y sin araña, con el equipo de referencia y el arnés de
#544. El solape entre estrellas es #541.

**Veredicto.**

- **Recorte de 8 bits.** La capa de estrellas recorta con g ≤ 2 y el tope de 255 se come el
  61–69 % de ΣF. En pantalla no se nota: el pico es el mismo y Σ cambia como mucho 8 DN
  (0,05 %). Con g ≥ 4 no recorta.
- **Antes del lienzo ya hay otro techo.** Es la ley del alpha, no el recorte: con g ≤ 2,
  `alfa` = 1,000 y la aureola está en su tope (0,35 en g 0, 0,317 en g 2). Por eso ΣF sin tope
  de g 0 es solo ×1,23 el de g 2 (1 686 696 frente a 1 375 352 a 12 mm), donde 2 mag piden
  ×6,3. Las pérdidas de esta sección se miden contra el lienzo sin tope y no cuentan ese techo,
  que es parte de B (#548).
  No hace falta corregirlo para el dibujo de hoy. Sí habrá que corregirlo si algo lee la capa
  como flujo (#548).
- **Pasadas HDR (`CFG.hdrRescate`).** Rescatan el pico, pero dan un 12–17 % de flujo de más
  que el lienzo sin tope con g ≤ 2 (contra la ley física siguen perdiendo, por el techo del
  alpha). Con g 4, que sin ellas no pierde nada, van de un 9,8 % de más a un 3,2 % de menos. Están apagadas en
  producción. No conviene encenderlas tal cual, como proponen `nucleo-quemado-globulares-rango-dinamico.md`
  y `tonalidad-azul-estrellas.md`.
- **Posición en el campo.** Sin efecto: ΔΣF = 0,00 % a r = 0,5 y 0,9, en lineal y en pantalla.
  El simulador no modela viñeteo, y el borde del lienzo no recorta a la estrella.
- **Fase subpíxel.** Desplazar la misma g 10 medio píxel cambia ΣF de −10,2 % a +5,5 %, y Σ de
  pantalla de −10,5 % a +5,15 %, según el ocular. Supera el ±2 % y se ve, así que pide una historia
  aparte (#664).

### Método

- **Referencia sin recorte.** `scripts/lib_lienzo_software.js` con `opciones.recorte = false`
  guarda en coma flotante. `'lighter'` suma sin el tope de 255, pero sigue redondeando a entero,
  así que la diferencia con el lienzo normal es solo el recorte. Pérdida = 1 − ΣF / ΣF_ref;
  negativa, sobra flujo. Lo prueba `scripts/test_lienzo_software.js` (caso 9).
- **HDR.** Es `CFG.hdrRescate = true` solo durante la medida, con el tope de 255.
- **Chrome.** El lienzo software coincide con Chrome 158 en las estrellas recortadas (g 0, 2 y 4:
  ΣF a ±0,8 %, el mismo pico) y con la estrella desplazada (ΣF a ±0,7 %). Volcado:
  `fase_chrome_546.txt`.

Volcados en `simulador_ocular/docs/validacion/`: `recorte_estrellas_546.txt`
(`node scripts/harness_auditoria_estrellas.js recorte`) y `posicion_campo_546.txt` (`… posicion`).

`hdrRescate` borrado en #667; las cifras de arriba quedan como registro.

### Criterio 1: recorte (g ∈ {0, 2, 4, 6})

Lineal, una selección de filas (las cuarenta, en el volcado):

| g | f_e | pico v sin tope | pico v | pico v HDR | pérdida | pérdida HDR |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 55 | 305 | 255 | 304 | 68,4 % | −13,8 % |
| 0 | 2,5 | 305 | 255 | 304 | 68,8 % | −11,7 % |
| 2 | 55 | 299 | 255 | 304 | 61,4 % | −16,6 % |
| 2 | 2,5 | 299 | 255 | 304 | 61,6 % | −15,4 % |
| 4 | 40 | 250 | 250 | 256 | 0,0 % | −9,8 % |
| 4 | 12 | 254 | 254 | 256 | 0,0 % | 3,2 % |
| 6 | 2,5 | 227 | 227 | 227 | 0,0 % | 0,0 % |

- **Por qué pierde tanto.** El pico sin tope pasa de 255 a 305 en g 0 y a 299 en g 2. Solo
  sobran unos 50 DN, pero la capa codifica en logaritmo: con `rango` = 11,5 mag, 50 DN son
  ×10^(50·11,5/637,5) ≈ ×8 de flujo en el núcleo. Por eso la pérdida casi no depende del ocular.
- **Por qué no se ve en pantalla.** `pintarFot` deja el pico entre 225 y 255 DN para toda g ≤ 6.
  El núcleo ya está en el techo de la pantalla antes de que la capa recorte, así que Σ(DN − fondo)
  es igual con y sin tope (g 0 a 12 mm: 23 904 DN en los tres casos).
- **Por qué el HDR da flujo de más: no es el recorte.** Con el HDR encendido sobre el lienzo sin
  tope (columna «pérdida HDR sin tope» del volcado), la pérdida es la misma en las cuarenta filas
  (g 0: −13,8 %; g 2: −16,6 %; g 4: 3,2 %, a 12 mm). El error lo mete la pasada baja.
- **Dónde está el error.** La pasada baja pinta con ganancia 1/16. Cada componente del sprite
  (disco, aureola, halo) se compone y se redondea a entero a esa escala. Luego se multiplica ×16,
  así que cada medio DN de redondeo se convierte en varios DN. La tabla «De dónde sale lo que
  cambia el HDR» del volcado lo reparte por banda de v de la referencia (a 12 mm):

| g | zona (v ref) | píxeles | Δv medio | Δv mín / máx | ΔF / ΣF_ref |
| --- | --- | --- | --- | --- | --- |
| 0 | < 230 (alas) | 436 | 0 | 0 / 0 | 0 % |
| 0 | > 255 | 12 | +9,00 | −1 / +14 | +13,8 % |
| 2 | > 255 | 12 | +1,67 | 0 / +5 | +16,6 % |
| 4 | 230–252 | 8 | −4,21 | −4,2 / −4,2 | −6,8 % |
| 4 | 252–255 | 4 | +2,00 | +2 / +2 | +3,6 % |

- **Las alas no cambian.** Todo sale de los 12 píxeles del núcleo, o de la banda de mezcla
  230–252 en g 4.
- **El error no es aleatorio: casi siempre es del mismo signo.** En g 0 va de −1 a +14 DN, con
  +9 de media. No se compensa entre píxeles. Por qué sale positivo está sin aislar.
- **Pocos DN mueven mucho ΣF.** La capa codifica en logaritmo (1 DN ≈ 4,2 % de flujo), y los
  píxeles más brillantes llevan casi todo el ΣF. En g 2, +1,67 DN de media (máximo +5) basta
  para un +16,6 %.
- **Corrige una explicación anterior.** El primer borrador de esta sección (`7de05e4`) lo
  atribuía a la convexidad de `flujoDeValor` sobre un error simétrico. No es eso: con un error
  simétrico de ±8 DN, la convexidad daría ~+2 %: la media de 10^(0,018·u) con u
  uniforme entre −8 y +8 vale 1,019, y 0,018 = 11,5/637,5 es lo que pesa 1 DN en la capa.
- **g 4 no recorta, y aun así el HDR le cambia el núcleo.** El núcleo de g 4 cae en la banda de
  mezcla, así que el HDR lo cambia sin rescatar nada. El signo depende del ocular: +9,8 % a
  40 mm, −3,2 % de 32 a 4 mm y +4,5 % a 2,5 mm.

### Criterio 2: posición (g = 10 a r = 0; 0,5; 0,9)

- **Radio.** ΔΣF = 0,00 % y ΔΣ de pantalla = 0,00 % en los diez oculares. Con el centro a 36 px
  del borde (r = 0,9), el sprite (≤ 32 px pintados) y `adaptacionLocal` caben enteros.
- **Fase de píxel.** r = 0; 0,5 y 0,9 caen en la misma fase de píxel (y = 360, 180 y 36), así que
  el 0,00 % no prueba nada sobre la fase. Separada, con la estrella δ px al norte:

| f_e | ΔΣF δ 0,25 | ΔΣF δ 0,5 | ΔΣ pantalla δ 0,5 | ΔΣF δ 0,5 a r = 0,9 |
| --- | --- | --- | --- | --- |
| 55 | −5,72 % | −10,24 % | −10,50 % | −10,24 % |
| 12 | −4,14 % | −9,24 % | −8,87 % | −9,24 % |
| 4 | 0,67 % | −0,20 % | −0,63 % | −0,20 % |
| 2,5 | 2,88 % | 5,46 % | 5,15 % | 5,46 % |

- **Qué separa la tabla.** El efecto es el mismo en el centro y a r = 0,9: es de la fase, no del
  radio.
- **Chrome.** Mismo signo y tamaño parecido con δ = 0,5: f_e 55, de 85,0 a 76,3 (−10,2 %, el
  software −10,24 %); f_e 12, de 590,6 a 541,8 (−8,3 %, el software −9,24 %); f_e 2,5, de 1144,9
  a 1207,7 (+5,5 %, el software +5,46 %).
- **Causa.** Sin aislar. El sprite de una g 10 ocupa 16–32 px; el degradado se muestrea en el
  centro del píxel y la capa codifica en logaritmo.
- **Aislada por #664 (ADR 0061).** Máx |ΔΣF| con la fase, g 10, quitando cada causa en este orden
  (no son aditivas): lienzo 7,84 / 3,08 / 4,09 % (f_e 55 / 12 / 2,5); sin 8 bits 7,42 / 3,03 / 3,36;
  sin antialias 7,58 / 3,06 / 3,35; sin degradado en el centro del píxel 2,17 / 1,81 / 0,51; sin
  convexidad (área en flujo) 0,00. Domina el muestreo del degradado en el centro del píxel. Tabla:
  `node scripts/harness_auditoria_estrellas.js posicion`.

### Pendiente

- **Historia aparte: la fase subpíxel (#664, hecho: ADR 0061).** El criterio de éxito es que ΣF y Σ de pantalla varíen
  ≤ 2 % con δ, en los diez oculares.
- **Sin historia.** El recorte de g ≤ 2 y el exceso del HDR no afectan al dibujo de hoy. Se
  apuntan aquí para #548 y para quien quiera encender `hdrRescate`.

## ΣF lineal con la aureola que crece en radio (2026-12-02, #666)

Criterio 5 de #666: se documenta, no se exige (la aureola es perceptual, ADR 0043).
Estrella aislada en el centro, blanca, sin araña, equipo de referencia.
`node scripts/harness_auditoria_estrellas.js recorte --g -1.5,0,1,2,3,4,6 --fe 40,12,2.5`,
con `main` (`7398fe8`) y con la rama. «ref» es sin el tope de 255 (`recorte: false`);
la otra columna, con él. ΣF en unidades de Fref.

| g | f_e | ΣF ref main | ΣF main | ΣF ref rama | ΣF rama |
|---|---|---|---|---|---|
| -1,5 | 40 | 1702075 | 532749 | 3260632 | 668430 |
| -1,5 | 12 | 1646672 | 546695 | 3238508 | 715710 |
| -1,5 | 2,5 | 1020304 | 711152 | 2473908 | 1313645 |
| 0 | 40 | 1702075 | 532749 | 2977662 | 631264 |
| 0 | 12 | 1646672 | 546695 | 2938822 | 667113 |
| 0 | 2,5 | 1020304 | 711152 | 2128346 | 1168462 |
| 1 | 40 | 1702075 | 532749 | 2368582 | 570828 |
| 1 | 12 | 1646672 | 546695 | 2316869 | 593118 |
| 1 | 2,5 | 1020304 | 711152 | 1531060 | 924760 |
| 2 | 40 | 1376649 | 531387 | 1376649 | 531387 |
| 2 | 12 | 1353397 | 544066 | 1353397 | 544066 |
| 2 | 2,5 | 854590 | 648634 | 854590 | 648634 |
| 3 | 40 | 528523 | 425461 | 528523 | 425461 |
| 3 | 12 | 508293 | 426458 | 508293 | 426458 |
| 3 | 2,5 | 415970 | 415970 | 415970 | 415970 |
| 4 | 40 | 317550 | 317550 | 317550 | 317550 |
| 4 | 12 | 361228 | 361228 | 361228 | 361228 |
| 4 | 2,5 | 337319 | 337319 | 337319 | 337319 |
| 6 | 40 | 15895 | 15895 | 15895 | 15895 |
| 6 | 12 | 49372 | 49372 | 49372 | 49372 |
| 6 | 2,5 | 76067 | 76067 | 76067 | 76067 |

- **g ≥ 2:** idéntico a `main`, como predecía el signo de L666 (la aureola no pasa su tope).
- **g ≤ 1, sin recorte:** ΣF ya no empata. g −1,5 / 0 / 1 dan 3,26 / 2,98 / 2,37 M con f_e 40,
  frente a 1,70 M las tres en `main`. El cociente g 0 / g 2 sin recorte pasa de ×1,24 a ×2,16
  (el flujo pide ×6,3).
- **g ≤ 1, con recorte:** el tope de 255 se come el 74–80 % con f_e 40 y 12, y el 40–47 % con
  f_e 2,5; la aureola crece sobre todo por fuera del núcleo, así que lo que queda también sube
  (×1,19 con g 0 y f_e 40).
