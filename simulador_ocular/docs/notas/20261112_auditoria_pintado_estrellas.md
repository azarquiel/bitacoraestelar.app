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
| E. Recorte de 8 bits | ninguno en estrellas no saturadas | pico 231 DN con g = 6 | — | INCIERTO | Falta medir g < 6 en `capaEstrellas` (pasadas de ganancia). |
| K. Viñeteo de borde | separado de la fotometría | no medido | — | INCIERTO | Falta: misma estrella a r = 0; 0,5 y 0,9 del campo. |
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
- Fila K: la misma estrella a tres radios del campo. El arnés ya lo admite con
  `--r 0.5` (#549, #546).
- Recorte de 8 bits con g < 6 (#546).
