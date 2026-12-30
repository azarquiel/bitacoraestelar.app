Fecha: 2026-12-17
Estado: medido; pendiente del juicio del dueño en producción · enmienda #808 (las espigas y el glow dejan el lienzo): medida, falla L808-6 (coste) · segunda enmienda #808 (post hoc): cumple los diez listones, aceptada por el dueño el 29-12-2026 · enmienda #810 (huella en tienda y listón de pantalla en magnitudes): cumple los cinco listones, aceptada por el dueño el 29-12-2026 · la luz, el largo y el ancho de las espigas, enmendados por `0071-la-cruz-de-la-arana-es-la-de-la-difraccion.md` (#882)
Ticket #664 (US-9, épica #543; sale de #546). Toca producción: `resources/js/bitacora-gaia-render.js`.

# 0061 · La capa de estrellas se rasteriza por área, no con el lienzo

## Contexto

#546 midió que el brillo de una estrella aislada depende de su fase subpíxel. δ = 0 es el
centro de la estrella sobre una esquina de píxel (x = y = 360); δ = 0,5, el centro de un píxel.
Con `main` (e1f9b52 y 8f9a6ee), g 10 en el equipo de referencia (200/1200, P 7, T 0,8, sqm 21,
AFOV 68°, lienzo 720 px), desplazada en x, en y y en diagonal:

| f_e | máx \|ΔΣF\| lineal | máx \|ΔΣ pantalla\| |
|---|---|---|
| 55 | 7,84 % | 9,15 % |
| 12 | 3,08 % | 5,92 % |
| 2,5 | 4,09 % | 2,52 % |

Las cifras del ticket (−10,2 % / +5,5 %) eran de la base de #546; desde entonces el sprite cambió
(#551, #666) y la base de hoy es esta tabla. `node scripts/harness_auditoria_estrellas.js posicion`
la reproduce.

## Causas (criterio 1)

`posicion` quita, en este orden, cada causa del lienzo de software (`scripts/lib_lienzo_software.js`,
que coincide con Chrome 158 a ≤ 0,5 %) y mide el máximo |ΔΣF| lineal con la fase. Las causas no son
aditivas: cada columna lleva quitadas también las de su izquierda.

> **Enmienda (2026-12-28, #663).** Ese «≤ 0,5 %» no se cumple siempre: el disco y la aureola que pinta
> el lienzo difieren de Chrome hasta un 1,72 % en ΣF (g 8 a f_e 40), con GPU y sin ella. La tabla de
> abajo es del lienzo software y no se ha repetido en Chrome. La decisión no cambia: rasterizada por
> área, la capa sale idéntica en los dos
> (`simulador_ocular/docs/validacion/lienzo_frente_a_chrome_663.txt`, secciones 1 y 4).

| f_e | lienzo (Chrome) | − 8 bits | − antialias 4×4 (a 16×16) | − degradado en el centro del píxel | − convexidad (área en flujo) |
|---|---|---|---|---|---|
| 55 | −7,84 % | −7,42 % | −7,58 % | +2,17 % | 0,00 % |
| 12 | +3,08 % | −3,03 % | −3,06 % | +1,81 % | 0,00 % |
| 2,5 | −4,09 % | −3,36 % | −3,35 % | −0,51 % | 0,00 % |

- **Muestreo del degradado en el centro del píxel:** la causa principal. Pasar de muestrear el
  degradado en el centro a promediarlo en el píxel baja la variación de 7,6 a 2,2 puntos en f_e 55.
- **Cuantización a 8 bits:** hasta 0,7 puntos, y cambia el signo en f_e 12 (de +3,1 a −3,0 %). No
  la nombraba el ticket.
- **Antialias del disco:** ≤ 0,2 puntos. Despreciable.
- **Convexidad de `flujoDeValor`:** el resto, hasta 2,2 puntos. Promediar v en el píxel no conserva
  ΣF porque F(v) es convexa; promediar F sí.

## Decisión

`capaEstrellas` rasteriza cada estrella (`rasterizarEstrella`): integra el flujo del
perfil continuo del sprite (disco + aureola, los mismos stops que el lienzo: `perfilSprite`,
`STOPS_AUREOLA`) en 4×4 submuestras por píxel, con una tabla radial de F, y escala la estrella a su
ΣF continuo (`flujoContinuo`, Gauss-Legendre por tramo). El tope de 255 del lienzo se conserva
(`CFG.topeCapa`). En #664 el glow (g > mlim) y las estrellas con araña seguían por el lienzo; desde la
enmienda #808 (abajo) tampoco pasan por él.

> **Cambiado por #810.** Las 4×4 submuestras cubren ahora una huella de 2×2 px con peso en tienda, no el píxel
> solo (§ Enmienda #810).

`CFG.rasterArea = false` vuelve al lienzo; solo es para diagnóstico y para el caso malo del guardián.

Descartado: **reescalar cada estrella del lienzo a su ΣF continuo** (un factor por estrella). Da ΣF
0,00 % pero deja la forma deformada por la fase, y Σ de pantalla sigue dependiendo de ella porque
`pintarFot` no es lineal (se probó y se retiró; sin cifra versionada).

## Resultado

### Criterio 2: ΣF lineal y Σ de pantalla, 30 celdas × 9 desplazamientos

ΣF lineal: 0,00 % en las 30 celdas (g 6, 10 y 12,5 × los diez oculares), en x, en y y en diagonal.

Σ de pantalla: máximo |Δ| por celda, en % (`simulador_ocular/docs/validacion/fase_664.txt`; `posicion` da la fila de g 10):

| g \ f_e | 55 | 40 | 32 | 25 | 17 | 12 | 9 | 6 | 4 | 2,5 |
|---|---|---|---|---|---|---|---|---|---|---|
| 6 | 0,26 | 0,53 | 0,46 | 0,38 | 0,37 | 0,70 | 0,76 | 0,43 | 0,24 | 0,06 |
| 10 | 1,21 | 1,84 | 1,23 | 1,53 | 1,44 | **2,51** | **4,66** | **4,79** | 1,74 | **2,003** |
| 12,5 | **4,55** | **2,66** | 1,56 | **2,87** | **2,75** | **3,02** | **2,40** | 0,80 | 1,45 | 1,48 |

En negrita, las 10 celdas que pasan del 2 %. Antes de las mejoras de coste (criterio 6) eran 11, con
máximo 5,17 %. La tabla más gruesa (8 tramos por píxel de radio frente a 96 fijos) baja unas celdas
y sube otras: g 12,5 / f_e 55 pasa de 3,41 a 4,55 % y g 10 / f_e 40 de 1,17 a 1,84 %. Con 24 tramos
por píxel vuelven las cifras de 96, pero M45 a 52× cuesta +15 % en Chrome. Con `main`, 20 de 30 celdas pasaban del 2 % en pantalla (máximo 16,3 %, g 12,5) y 29 de 30 en ΣF
(máximo 15,3 %). **El criterio 2 queda parcial en pantalla;** lo que falta sigue en #810.

Por qué no baja más: `pintarFot` codifica cada píxel con una curva no lineal. Con ΣF fijo, Σ de
pantalla depende de cómo se reparte el flujo entre píxeles, y una estrella de FWHM ~2,5 px lo reparte
distinto en el centro de un píxel que en una esquina. Ningún pintado que conserve ΣF lo evita sin
ensanchar la estrella o moverla de su sitio.

> **Corregido por #810.** Aquí se decía que en g 12,5 / f_e 55 no era el redondeo a 8 bits. Sí lo es: la medida de
> `spike_664.txt` (bloque 3) quitaba el redondeo del lienzo, pero no el de la salida de `pintarFot`. La enmienda #810
> ensancha la huella y cambia el listón de pantalla a magnitudes.

### Criterio 3: Chrome

`node scripts/comparar_lienzo_chrome.js --fe F --dy D` (Chrome headless, la página carga el
`bitacora-gaia-render.js` de producción). Chrome y Node coinciden al 0,0 %
(`simulador_ocular/docs/validacion/coste_chrome_664.txt`):

| f_e | ΣF δ=0 → δ=0,5 | Σ pantalla (ventana 20×20) δ=0 → δ=0,5 |
|---|---|---|
| 55 | 103,2 → 103,2 (0,0 %) | 912 → 908 (−0,4 %) |
| 12 | 581,1 → 581,1 (0,0 %) | 1796 → 1806 (+0,6 %) |
| 2,5 | 831,3 → 831,3 (0,0 %) | 3644 → 3688 (+1,2 %) |

> **Enmienda (2026-12-28, #663).** Esta tabla se midió con Chrome sin GPU. El comparador lo arranca
> ahora con GPU: para repetirla, añade `--sin-gpu`. Con GPU la capa sigue saliendo idéntica; en
> pantalla, el lienzo software queda por encima de Chrome a f_e 12, un 0,45 % (δ = 0) y un 0,22 %
> (δ = 0,5) (`simulador_ocular/docs/validacion/lienzo_frente_a_chrome_663.txt`, sección 4).

### Criterio 4: la estrella centrada cambia más de un 2 %

Con δ = 0, ΣF pasa del valor del lienzo al ΣF continuo que ya pedía `imagenEstrella`
(G(a)·Rtot² = G(a_rampa)·suelo², ADR 0043). Frente a `main`: de −11,1 % (g 12,5, f_e 32) a +4,6 %
(g 10, f_e 6). Tabla completa: `simulador_ocular/docs/validacion/fase_664.txt`.

`auditoria_estrellas_544.txt` ya no es la base: `main` se separa de ella hasta un +57 % (g 6,
f_e 55), por #551 y #666. Este ADR justifica el cambio:

- El valor nuevo es el que la ley de ADR 0043 pretendía. Ejemplo: g 10 a f_e 6, 4 y 2,5, con la pupila
  de salida ya bajo P_eye, da 831,3 en las tres. `main` daba 794,9 / 795,8 / 859,7: el ruido de la
  fase en la estrella centrada.
- Lo que cambia es la cifra de la estrella centrada, no la ley.

### Criterio 6: coste

`node scripts/medir_coste_capa_estrellas.js --n 10`, en Node, `main` (`--raiz`) frente a la rama en la misma
máquina, mediana: M45 200 mm 30× 399 → 375 ms; M45 406 mm 52× 441 → 230 ms; M13 406 mm 52× 229 → 145 ms
(`simulador_ocular/docs/validacion/coste_chrome_664.txt`).
Node favorece a la rama: quita justo el lienzo emulado. En Chrome (`node scripts/medir_coste_chrome.js
--n 30`, 4 rondas alternas con `main`, mediana): M45 30× +0,4 %, M45 52× +5,6 %, M13 −7,8 %. Por mínimos (la columna más estable):
M45 30× +2,2 %, M45 52× +9,8 %, M13 −10,0 %. **Cumple el +10 %, con poco margen en M45 52×.** Para llegar hubo que quitar trabajo al rasterizado: tabla de 8 tramos por píxel de radio,
búferes reusados, píxeles fuera del disco saltados, aureola fuera del núcleo con una muestra por
píxel y el solape sumado sin callback. Con 24 tramos por píxel, M45 52× sube a +15 %.

## Efectos sobre otros listones

- **L666-1 (ADR 0043 § Enmienda #690):** el centinela de ±0,001 salta, como prevé el aviso del
  revisor. Sigue pasando los listones. Nueva base en ADR 0043 § «Cambio de base por #664».
- **L551-2 (ADR 0043, FWHM lineal/física ∈ [0,85; 1,15]):** dos celdas de las diez salen del listón:
  70/10 a 684× (1,148 → 1,154) y 200/10 a 910× (1,139 → 1,167). Integrar por píxel ensancha la FWHM
  medida. El árbitro (lienzo con el degradado promediado en 16×16 y sin redondeo) da 6,470 px frente a
  6,507 del rasterizado y 6,349 del lienzo en 200/10 a 910×: el ensanche es de integrar por área, no un
  fallo de `rasterizarEstrella` (`simulador_ocular/docs/validacion/spike_664.txt`, bloques 1 y 2). Lo resolvió #807: ADR 0043 § Enmienda #807 (4), media de fase en [0,84; 1,16].
  A cambio, la FWHM ya es monótona en M (70/10: 1,154 / 1,108 / 1,087 / 1,057; `main`: 1,148 / 1,120 /
  1,107 / 1,114).
- **`test_solape_flujo.js`:** su fixture suponía que dos estrellas iguales en fases distintas dan el
  mismo v central. Ahora cada una lleva el v de su capa a solas. El pico por píxel sigue variando con la
  fase aunque ΣF se conserve. La de «seis en el mismo punto» pasa a siete, para que 7v > 255.

## Fuera de alcance

- **Estrellas con araña y glow (cerrado en #808):** en #664 siguieron por el lienzo. Con espigas (g 6,
  f_e 55 y 12) ΣF variaba +127 % y +105 % con la fase (pantalla 16,2 y 11,7 %; `spike_664.txt`,
  bloque 4). Los pasa al rasterizado la enmienda #808, abajo.
- **`dibujar()`:** pinta directo con el lienzo, sin `capaEstrellas`; no lo toca este ADR.

## Guardián (criterio 5)

> **La parte de pantalla la cambia la enmienda #810:** sin excepciones, ≤ 0,1 mag, en 50 celdas (completa) y 12 (rápida).
> Lo que sigue es lo que se fijó en #664.

`scripts/test_fase_rejilla_664.js` (LENTOS, ≈ 4 min): la rejilla entera del criterio 2.

- ΣF lineal con la fase ≤ 2 % en las 30 celdas.
- Σ de pantalla ≤ 2 % salvo las 10 celdas EXCEPCIONES (las de negrita), congeladas con su cifra de la tabla del
  criterio 2 (+0,1 puntos de tolerancia): no pueden empeorar.
- Caso malo: el lienzo (`rasterArea: false`) en g 10 a f_e 40 pasa del 2 % en ΣF y en pantalla
  (−6,83 % y −10,14 %).

**Post-hoc.** Las excepciones y el caso malo de g 10 a f_e 40 se fijaron después de medir la rejilla:
son un trinquete contra regresiones, no un listón de aceptación. No pasaron por la skill
`prerregistro`. Que el criterio 2 quede parcial con estas 10 celdas lo decide el dueño.

`scripts/test_arnes_auditoria_estrellas.js`, batería rápida (subconjunto):

- ΣF lineal con la fase ≤ 2 % en g 10 a f_e 55, 12 y 2,5; g 6 y g 12,5 a f_e 55.
- Caso malo: el lienzo (`rasterArea: false`) a f_e 55 tiene que pasar del 2 % (da −7,84 %).
- Σ de pantalla ≤ 2 % en g 10 a f_e 55 (1,21 %), y con el exceso congelado en g 10 a f_e 12 (2,51 %)
  y g 12,5 a f_e 55 (4,55 %). Las excepciones viven en `H.EXCEPCIONES_PANTALLA` (arnés), compartidas por los dos tests.

La referencia del 2 % es δ = 0, la misma que en el criterio 2.

`scripts/test_fase_espigas_808.js`, batería rápida: las espigas y el glow (enmienda #808), con el lienzo
como caso malo.

## Enmienda #808: las espigas y el glow dejan el lienzo

**Por qué.** Con araña, `main` pinta la estrella entera en el lienzo, y el lienzo reparte un brazo de 3 px
de ancho según la fase. A 15 px del centro (g 2, f_e 55) las filas del brazo valen 47 y 47 v con δ = 0,
y 2, 136 y 2 v con δ = 0,5. Como F(v) es exponencial, ΣF cambia más del 2 % en 39 de 40 celdas de espiga
(hasta +216 %) y en las 30 de glow (4,3 / 11,9 / 8,2 % a g − mlim 0,05 / 1 / 2). En pantalla fallan 37 de
40 y 30 de 30. Cifras: `simulador_ocular/docs/validacion/fase_808.txt`, bloques 1, 2 y 6.

- **Regla nueva.** No tiene parámetros que ajustar. Con `CFG.rasterArea`, ninguna estrella de
  `capaEstrellas` pasa por el lienzo:
  - *Espigas.* El disco y la aureola se rasterizan por área y en su sitio, como en las demás estrellas.
    La cruz se centra en el vértice de píxel más cercano (`Math.round`, que lleva ,5 hacia arriba) y se
    evalúa una vez por píxel, en el centro del píxel. `u` es la distancia al vértice a lo largo del brazo,
    dividida por su largo, y `t`, la distancia al eje, dividida por medio grosor. Cuentan los píxeles con
    0 ≤ u ≤ 1 y |t| ≤ 1 − 1e-9 (el margen es para que los cuatro brazos cuenten las mismas filas), y la cruz se
    recorta en el borde del lienzo. Conserva el perfil, el largo, el grosor, el alfa y el color de hoy
    (`spriteSpike`, `largoSpikes`, `dibujarSpikes`), sin redondear a 8 bits. Cada brazo suma en flujo, como otra
    fuente (#541), también donde se pisan. *Desde #882 la luz, el largo y el ancho de la cruz son los de
    `0071-la-cruz-de-la-arana-es-la-de-la-difraccion.md`; de esta regla queda dónde se centra y que se evalúa en el centro del píxel.*
  - *Glow.* `rasterizarEstrella` con el perfil del sprite de glow, como si fuera un disco: 4×4 submuestras
    por píxel y ΣF llevada a la integral continua. Es blanco, con el alfa de hoy (como mucho 1), y se centra
    en el vértice más cercano.
  - *Precio.* La cruz y el glow quedan hasta 0,5 px por eje (0,71 px en diagonal) fuera de su sitio. El
    disco no se mueve.
- **Origen (post hoc).** La regla sale de simular siete en doce celdas (f_e 55, 12 y 4 × g 2, 6, 8 y 9,5;
  bloque 4) con tres desplazamientos: δ 0,25 en diagonal, 0,5 en x y 0,5 en diagonal. La elegida se repitió
  después con los nueve y da los mismos peores valores, salvo la forma, que pasa a 0,02 (bloque 11). Esas doce
  celdas y las nueve de glow de los mismos oculares (bloque 9) ya están vistas; las otras 28 de espiga y 21 de
  glow son predicción. Peor |Δ| de cada regla con los tres, en %, con lo que pasa del 2 % en negrita:

  | Regla | ΣF | pantalla, g 2 y 6 | espiga, g 8 | forma |
  |---|---|---|---|---|
  | **en flujo, como otra fuente (elegida)** | 0,00 | 0,75 | 0,80 | 0,01 |
  | en flujo, a lo largo en su sitio | 0,27 | 0,71 | 0,74 | **34,0** |
  | en v, disco en el vértice | 0,00 | **2,05** | **4,63** | 0,00 |
  | en v, disco en su sitio | **6,21** | 0,57 | 1,53 | **44,3** |
  | en v, disco en su sitio, ΣF fija | 0,00 | **14,1** | **2,14** | **44,3** |
  | en v, a lo largo en su sitio | **10,9** | 0,64 | 1,85 | **46,0** |
  | en v, a lo largo en su sitio, media 4×4 | **5,01** | 0,86 | 1,29 | **27,5** |

  La segunda solo falla en forma, y ahí el movimiento es legítimo. Se descarta porque descentra los brazos
  entre sí hasta 0,5 px y pide una regla más sin mejorar nada. También se descarta pintar por área y en su
  sitio, sin vértice (bloque 5): un brazo cambia Σ de pantalla −15,9 % a δ 0,25 y −31,9 % a δ 0,5 (g 2), y
  el glow entre 3,1 y 33,3 %, porque `pintarFot` no es lineal.
- **Listones.** Peor de los nueve desplazamientos del criterio 2 frente a δ = 0, en cada celda. Se juzgan
  todas las celdas de la tabla; ninguna se puede quitar. Una celda sin luz que comparar (NaN) es un fallo.

  | Listón | Pide | Celdas | `main`, caso malo | Previsto |
  |---|---|---|---|---|
  | L808-1 | \|ΔΣF\| ≤ 2 % | 40 de espiga (g 2, 6, 8 y 9,5 × diez oculares) y 30 de glow (g − mlim 0,05, 1 y 2 × diez) | falla en 39 de 40 y en 30 de 30 | 0,00 |
  | L808-1b | \|Δ del flujo de la cruz sola\| ≤ 2 % | las 40 de espiga | falla en las 40 (20,9-1980 %) | ≤ 0,02 |
  | L808-2 | \|ΔΣ de pantalla\| ≤ 2 % | g 2 y g 6 (20) y glow (30) | falla en 20 de 20 y en 30 de 30 | espiga ≤ 0,8; glow 0,00 |
  | L808-3 | \|Δ de la espiga\| ≤ 2 % de Σ de pantalla | g 8 (10) | falla en 9 de 10 | ≤ 0,8 |
  | L808-4 | forma ≤ 2 % | las 40 de espiga y las 30 de glow | falla en las 40 (51,5-80,6 %) y en las 30 (18,2-20,8 %) | espiga ≤ 0,02; glow 0,00 |
  | L808-5a | cruz centrada: \|Δv\| ≤ 3 frente al lienzo en los tres canales, donde este no satura | blanca, g 2, 6, 8 y 9,5 × diez; roja (BP−RP 2), g 2 × diez; cortada por el borde (centro a 340 px), g 2 × diez | no aplica: es la referencia | ≤ 1,9 |
  | L808-5b | glow centrado: ΣF a ≤ 1 % de la integral continua (7,69 / 3,02 / 1,17) | glow (30) | falla en las 30 (−3,8 / −2,3 / −13 %) | 0,0 |
  | L808-5c | glow centrado: \|Δv\| ≤ 1 frente al lienzo | g − mlim 0,05 y 1 (20) | no aplica: es la referencia | ≤ 0,6 |
  | L808-6 | coste en Chrome ≤ +10 % | M45 200 mm 30×, M45 406 mm 52× y M13 406 mm 52×, sin araña y con ella | no aplica: es la referencia | sin predicción |
  | L808-7 | capa idéntica en Chrome y en Node: máx \|Δv\| < 1e-6 por canal, sin redondear, con GPU y sin ella | las doce filas que quedaron fuera en #663 | falla en las doce (1 a 3 v) | 0 |

- **Casos malos de L808-5a y L808-5c.** Cinco errores simulados, y los listones los rechazan:
  - *Cruz muestreada por área.* Las dos filas centrales pasan a 145,0 / 83,5 / 34,8 v donde la muestra en el
    centro da 62,3 / 39,9 / 19,9 (g 2 / 6 / 8, bloque 5). En g 9,5 son 6,9 frente a 5,0: ahí no se vería.
  - *Sin cruz.* Faltan 63 / 40 / 20 / 8 v (g 2 / 6 / 8 / 9,5, bloque 7).
  - *Cruz blanca en la estrella roja.* 47,3 v en g 2 (bloque 8).
  - *Brazo sin recortar,* que reaparece al otro lado del lienzo una fila más abajo. 62,3 v en g 2 (bloque 8). En
    g 6 y g 8 son 0,8 y 0,7: ahí no hay potencia, y por eso la cortada se juzga solo en g 2.
  - *Glow un píxel fuera de su sitio.* 3,4 y 1,7 v a g − mlim 0,05 y 1. A 2 son 0,8, sin potencia, y no se
    juzga. L808-4 también lo ve: 22,4-23,1 % (bloque 10).
- **Caso malo de L808-6.** `subRaster=8` sube el coste de `main` un 18 % en los dos campos de M45 sin araña:
  rechazado. Con araña sube 4,2 y 5,3 %, y en M13 0,8 y 2,3 %: ahí no se rechaza. Lo que da potencia en esos
  campos es el ruido del control nulo, ≤ 1,8 %: una subida real del 13 % no pasa (1,13 × 0,982 = 1,110). Tras
  programar se mide también la rama con `subRaster=8` y araña; si tampoco se rechaza, el listón se declara sin
  potencia ahí. Cifras: `simulador_ocular/docs/validacion/coste_chrome_808.txt`.
- **Celdas repetidas.** El largo, el grosor y el alfa de la cruz no dependen del ocular, y tampoco el radio ni el
  alfa del glow. Las 60 celdas de L808-5a son seis casos, y las 30 de glow, tres en la capa. En pantalla, Σ del
  glow sí cambia con el ocular (bloque 9).
- **Control del mismo régimen.** La misma estrella sin araña (bloque 3). ΣF 0,00 en las 40. En pantalla, ≤ 0,76 %
  en g 2 y g 6, pero más del 2 % en 12 de las 20 celdas de g 8 y g 9,5: falla el disco, no la cruz, y es la
  deuda #810. Por eso en g 8 se juzga solo la parte de la espiga (la estrella con araña menos la misma sin
  ella), y el total de g 8 y g 9,5 se publica sin juzgar. La parte de la espiga en g 9,5 tampoco se juzga en
  pantalla: pesa del 2,0 al 6,6 % de Σ, y `main` pasaría en las diez. En la capa sí (L808-1b, 4 y 5a).
- **Control nulo.** La fase no tiene ruido: el cálculo es determinista y el control da 0,00 en ΣF. El del coste es
  `main` frente a una copia de `main`: 1,001 / 1,006 / 1,005 sin araña y 0,982 / 0,994 / 1,005 con ella. El de
  L808-7 son las estrellas que ya van por área: en seis corridas de #664, sin redondear, Chrome y Node dan el
  mismo valor en los 258 píxeles con luz (`simulador_ocular/docs/validacion/coste_chrome_664.txt`). Dos de #663 se
  repiten junto a las doce filas: `--g 8 --dy 0.25 --ventana 20` y `--g 2 --dy 0.25 --ventana 40`. El de L808-5a es
  la misma estrella en dos lienzos, el de Chrome y el emulado de Node: suelta, centrada y con araña discrepa 1 o
  2 v, y en un campo entero, hasta 3 (`simulador_ocular/docs/validacion/lienzo_frente_a_chrome_663.txt`). De ahí
  salen los 3 v. El 1 v de L808-5c sale del mismo fichero: es lo más que discrepa un glow suelto.
- **Forma frente a amplitud.** L808-4 divide cada fase por su propio flujo: mide qué fracción de la luz cambia de
  píxel, sin contar cuánta hay. La cantidad la miden L808-1b y L808-5a. En L808-1 no se vería: la cruz nueva es
  del 0,17 al 2,43 % de ΣF (bloque 4).
- **Signo predicho.** En pantalla, cada celda con araña lleva el signo de la misma sin araña donde esta pasa de
  0,5 % (así salen las doce simuladas, bloque 11). ΣF de la estrella centrada baja en las 40 celdas respecto a
  `main`: g 2 de −0,4 a −5,3 %, g 6 de −31,7 a −46,6 %, g 8 de −39,3 a −44,6 % y g 9,5 de −15,3 a −25,0 %. El
  glow sube +3,9 / +2,4 / +14,7 %, lo que `main` pierde al redondear a 8 bits.
- **La estrella centrada cambia más del 2 % (criterio 4).** Se acepta por la misma razón que en #664: el ΣF de `main`
  no era el de la ley. Al sumar en v sobre el disco, la araña añadía a su estrella entre un 47 y un 87 % de luz en
  g 6, y entre un 65 y un 81 % en g 8. Una araña de verdad reparte la luz de la estrella, no la crea. Con la regla
  nueva la cruz añade solo su flujo: del 0,2 al 2,5 %. En pantalla, con la estrella en un vértice, el
  cambio va de −7,8 a +8,7 % en las doce celdas simuladas (bloque 7): se verá una cruz menos marcada encima del
  disco y de la aureola, y la misma fuera de ellos. En un campo la estrella cae en cualquier fase, y ahí el
  cambio es mayor, porque la cruz de `main` crecía al descentrarse: a 15 px, de dos filas de 47 v a una de 136
  (bloque 6). Frente a la peor fase de `main`, Σ de pantalla baja hasta un 24 % en g 2, un 19 % en g 6 y un 17 %
  en g 8, y sube hasta un 7 % en g 9,5 (bloques 1 y 7). Si se quiere más marcada, el mando es
  `CFG.spikes.intensidad`, no esta regla.
  > **Enmienda (2026-12-28, #808).** El mando es `CFG.spikes.grosor`, no `CFG.spikes.intensidad`. `alfaSpikes`
  > (`resources/js/bitacora-gaia-render.js:2294-2297`) no pasa de 1, y con la `intensidad` de hoy, 0,8, ya vale 1
  > en g 3,75 y en todas las más brillantes: ahí subirla no cambia nada. Subir el `grosor` tampoco acerca la cruz
  > a la de un telescopio real: a 22× ya lleva de 1,2 a 3,1 veces su luz, con brazos de 1 mm
  > (`simulador_ocular/docs/referencias/espigas-de-la-arana.md`).
- **Alcance.** Queda fuera el total en pantalla de g 8 y g 9,5 con araña, 20 de las 40 celdas de espiga. Ahí el
  criterio de #808 no se cierra con cifras, sino por su segunda vía («un ADR justifica dejarlas fuera»), porque
  lo que falla es el disco. La deuda está abierta en #810, que cuenta esas celdas desde el 2026-12-28
  (https://github.com/azarquiel/bitacoraestelar.app/issues/810#issuecomment-8153481864). También queda fuera el
  desenfoque de `adaptacionLocal`, que sigue en el lienzo (#863): por eso L808-7 juzga la capa y no la
  pantalla. La fase en pantalla se juzga solo en Node. `dibujar()` tampoco entra, pero no deja una segunda ley para
  esto: sus dos llamadas en producción van con `conGlow: false` y no pintan ni glow ni espigas.
  `CFG.rasterArea = false` conserva el lienzo para diagnóstico y para el caso malo del guardián.
  > **Enmienda (2026-12-28, #808).** «Lo que falla es el disco» vale en 12 de las 13 celdas que pasan del 2 %: ahí la
  > misma estrella sin araña también pasa. En la otra, g 8 a f_e 12, el disco solo da 1,66 % y la cruz añade hasta
  > 0,80 %: cada parte cumple por separado y es la suma la que pasa, 2,36 %. Se deja fuera igual, en #810
  > (`simulador_ocular/docs/validacion/fase_808.txt`, bloque 12).
- **Si un listón falla,** la regla no se retoca en esta enmienda. Se publica la cifra, y la parte que falle (espigas o
  glow) se queda en el lienzo con #808 abierto. Si L808-6 falla sin araña, vuelve al lienzo el glow; si solo falla
  con ella, las espigas.
- **Qué se corre después del commit revisado.** `node scripts/spike_808_fase.js` con los bloques `arana`, `glow`,
  `centrada` y `corte` (L808-1 a L808-5); `node scripts/medir_coste_chrome.js` con y sin `--arana`, `main` y rama
  alternados, mediana de 4 rondas de `--n 30` (L808-6); y `node scripts/comparar_lienzo_chrome.js` en las doce filas, con
  GPU y sin ella (L808-7). Una parte pequeña de L808-1 a L808-5a pasa a la batería rápida como guardián
  (`scripts/test_fase_espigas_808.js`): g 2 a 55 mm, g 6 a 12 mm, g 8 a 55 mm y el glow a g − mlim 1 y 55 mm, con
  δ 0,5 en diagonal, más la estrella roja y la cortada por cada borde, en g 2 a 55 mm.
- **Revisión del prerregistro.** Subagente limpio sobre `c27b2ca`: «no correr aún». Recalculó las cifras y cuadran,
  salvo las del punto 6. Cerrado aquí, antes de correr nada con la regla programada:
  1. Una cruz ausente a g 9,5 pasaba todos los listones: L808-1b, y g 9,5 en L808-5a.
  2. El total de g 8 y g 9,5 no tenía listón ni ticket, porque #810 excluía las espigas: § Alcance.
  3. Solo había estrellas blancas y centradas: la roja y la cortada de L808-5a.
  4. Nada miraba dónde cae el glow: L808-4 en sus 30 celdas, y L808-5c.
  5. Lo que se verá estaba contado solo con la estrella en un vértice: criterio 4.
  6. Cifras: el bloque 4 usa tres desplazamientos, los 3 v no son de una estrella suelta, la subida del 12 % sí
     pasaba, L808-7 redondeaba y el previsto de L808-5a no tenía fichero.
  7. Texto ambiguo de la regla: submuestras del glow, `u`, el borde y el solape de los brazos.

  Los listones nuevos y sus previstos se fijaron viendo la ley simulada (bloques 7 a 11), no la programada.

  Segunda revisión, sobre `b498b76`: «se puede correr». Da los huecos por cerrados y encuentra seis implementaciones
  equivocadas que pasarían todos los listones. Las seis contradicen la regla escrita, así que no piden listones
  nuevos, sino pruebas del código. Se añaden al guardián antes de programar:
  1. Un brazo sin recortar por la izquierda: la estrella cortada por los cuatro bordes.
  2. El largo de la cruz fijado a 68° y 720 px: la cruz centrada, también a 100° y con un lienzo de 1440 px.
  3. Un alfa un 5 % menor: el flujo de la cruz centrada, a ±1 % del de la ley simulada (bloque 11 menos bloque 3).
  4. El glow del color de su estrella: el de una estrella roja sale blanco.
  5. Una estrella que pisa a otra en vez de sumar: un glow sobre una cruz, en `scripts/test_solape_flujo.js`.
  6. El disco llevado también al vértice: el centro de una estrella movida 0,25 px sigue a 0,25 px.

  El revisor no ha visto esas pruebas escritas. Lo demás que cambia después de `b498b76` aclara el texto (el margen
  de `t`, los controles nulos y un redondeo en L808-5b), sin mover la regla ni ningún umbral.

### Resultado de la enmienda #808 (28-12-2026): falla el coste

Medido sobre `10f989f`, la primera versión con la regla programada. De los diez listones, ocho cumplen, L808-6 falla y
L808-7 no se ha corrido. Cifras: `simulador_ocular/docs/validacion/fase_808.txt` (bloques 12 a 15) y
`simulador_ocular/docs/validacion/coste_chrome_808.txt` («Tras programar la regla»).

| Listón | Pide | Previsto | Medido, peor celda | |
|---|---|---|---|---|
| L808-1 | ≤ 2 % | 0,00 | espiga 0,00; glow 0,00 | cumple |
| L808-1b | ≤ 2 % | ≤ 0,02 | 0,02 (g 6, f_e 9) | cumple |
| L808-2 | ≤ 2 % | espiga ≤ 0,8; glow 0,00 | espiga 0,91 (g 6, f_e 9); glow 0,00 | cumple |
| L808-3 | ≤ 2 % de Σ | ≤ 0,8 | 0,80 (g 8, f_e 12) | cumple |
| L808-4 | ≤ 2 % | espiga ≤ 0,02; glow 0,00 | espiga 0,02 (g 6, f_e 9); glow 0,00 | cumple |
| L808-5a | ≤ 3 v | ≤ 1,9 | blanca 1,85; roja 1,83; cortada 1,85 (g 2) | cumple |
| L808-5b | ≤ 1 % | 0,0 | 0,00 | cumple |
| L808-5c | ≤ 1 v | ≤ 0,6 | 0,54 | cumple |
| L808-6 | ≤ +10 % | sin predicción | **+12,2 %** (M45, 200 mm, 30×, sin araña) | **falla** |
| L808-7 | < 1e-6 v | 0 | sin correr | |

- **L808-6 falla en una de las seis celdas, y no es ruido.** M45 a 30× sin araña pasa de 51,5 a 57,8 ms. Por rondas
  sale 1,083 / 1,125 / 1,146 / 1,127 y por mínimos 1,137; el control nulo se movía un 1,8 % como mucho. Las otras cinco
  cumplen: 1,055 (M45 a 52×) y 0,284 (M13) sin araña, y 0,952 / 1,024 / 0,310 con ella. La medida no se repite para
  buscar otra cifra.
- **Qué manda la enmienda.** Si L808-6 falla sin araña, el glow vuelve al lienzo y #808 sigue abierto. En `10f989f` el
  glow aún va por área: este apartado publica el fallo antes de tocar el código, y no se reescribe. Lo que se haga
  después va en su propio apartado.
- **Caso malo de L808-6.** La rama con `subRaster=8` cuesta en M45 2,41 y 2,26 veces lo que `main` sin araña, y 1,95 y
  2,12 con ella: rechazado. En M13 da 0,60 y 0,65 y no se rechaza, porque ahí la regla es tres veces más rápida que
  `main`. En M13 el listón queda sin potencia.
- **Fallan dos predicciones, y ningún listón por ellas.** Las dos están entre las 28 celdas que nadie había simulado.
  La pantalla de g 6 a f_e 9 da 0,91 y se esperaba ≤ 0,8. El signo coincide en 21 de 22 celdas: en g 9,5 a f_e 40 sale
  −0,67 con araña y +0,95 sin ella. Ahí ningún desplazamiento suelto cambia de signo (`medir`, en
  `scripts/harness_auditoria_estrellas.js`); cambia cuál de los nueve es el peor.
- **El total de pantalla de g 8 y g 9,5, sin juzgar.** Pasa del 2 % en 13 de las 20 celdas con araña y en 12 sin ella. La
  peor es la misma, g 9,5 a f_e 9: 5,70 y 5,53. La de más es g 8 a f_e 12, con 2,36 y 1,66: ahí quien cruza el 2 % es la
  espiga, y § Alcance decía que fallaba el disco. Sigue en #810.
- **Lo que se ve** (`simulador_ocular/docs/validacion/cruz_808.png`). La cruz sale igual con δ 0, 0,25 y 0,5. Frente a la
  fase de `main` que más se aparta, Σ de pantalla baja entre un 18,6 y un 24,7 % en g 2, entre un 5,9 y un 18,9 % en g 6 y
  entre un 1,7 y un 16,6 % en g 8, y sube entre un 1,2 y un 11,5 % en g 9,5. La enmienda decía un 7 % en g 9,5 porque
  solo tenía tres oculares. En g 8 la cruz pasa de ser el 7-21 % de Σ a ser el 0-6 %: casi no se ve.

### Segunda enmienda #808 (28-12-2026, post hoc): el glow se calcula en un canal

- **Qué es post hoc.** Se escribe después de ver fallar L808-6. No cambia la regla, el listón ni las celdas. Cambia la
  consecuencia: la primera enmienda mandaba el glow al lienzo al primer fallo, y esta le da un segundo intento, uno solo.
  Aceptarlo es decisión del dueño. No se espera a su respuesta para medir, así que decidirá con el resultado delante. Su
  sí no salva un listón que falle. Sin su sí por escrito, en #808 o en la PR, no se fusiona el glow por área: vuelve al
  lienzo y #808 sigue abierto. Ahí ΣF del glow falla con la fase en las 30 celdas (4,3 / 11,9 / 8,2 %), y su luz depende
  de si el navegador usa la GPU (sin ella, entre un 22,6 y un 116,7 % más,
  `simulador_ocular/docs/validacion/lienzo_frente_a_chrome_663.txt`).
- **El fallo no es ruido.** Pasa del listón por 2,2 puntos y el control nulo se mueve 1,8 como mucho. Tres de las cuatro
  rondas dan más de 1,10 (1,083 / 1,125 / 1,146 / 1,127). Por eso no se toca el margen del listón.
- **Qué cambia en el código.** El glow es blanco: sus tres canales son el mismo número, y `10f989f` lo calcula tres veces.
  `rasterizarEstrella` pasa a calcular el flujo del glow (la única estrella con `e.stops`) en un canal y a sumarlo en los
  tres. Se comparte el flujo, no el valor que se escribe, porque debajo puede haber una estrella de color. El perfil, el
  alfa, el vértice, las 4×4 submuestras y la integral son los de la regla.
- **Qué código se mide.** El render queda fijado antes de medir: `resources/js/bitacora-gaia-render.js` es el blob
  `b28093ed427513e1801d0504b9ffe9a3f390e59a` de git, el que leyó el revisor. Con otro fichero, esta enmienda no vale.
- **Condición: la capa no cambia ni un bit.** Comprobado en una copia antes de escribir esto. La huella sha256 de la capa
  es la misma en doce campos enteros: los tres de L808-6, con araña y sin ella, con el color del catálogo y con un BP−RP
  puesto. Una copia mal hecha, que comparte el valor en vez del flujo, da otra huella en los cuatro de M45 con color; en
  los otros ocho no se distingue, porque ahí ningún píxel de la capa tiene color. También la rechaza el caso 6 de
  `scripts/test_solape_flujo.js`. Las huellas y los bloques de fase pintan el glow con un solo radio, 4,41 px: un error
  que solo salga con otro no lo ven. Lo cierra fijar el fichero, y el guardián gana dos casos: el glow cortado por el
  borde del lienzo y el glow en otro campo aparente.
- **Previsto.** El cociente que dio `10f989f` en Chrome, por el ahorro medido en Node; se redondea solo el producto. Las
  cifras, en `simulador_ocular/docs/validacion/coste_chrome_808.txt`:

  | Campo | Araña | `10f989f`/`main` | Ahorro en Node | Previsto | Caso malo previsto |
  |---|---|---|---|---|---|
  | M45 200 mm 30× | sin | **1,122** | × 0,849 | 0,953 | 1,90 |
  | M45 406 mm 52× | sin | 1,055 | × 0,834 | 0,880 | 1,72 |
  | M13 406 mm 52× | sin | 0,284 | × 0,838 | 0,238 | 0,44 |
  | M45 200 mm 30× | con | 0,952 | × 0,855 | 0,814 | 1,53 |
  | M45 406 mm 52× | con | 1,024 | × 0,848 | 0,868 | 1,64 |
  | M13 406 mm 52× | con | 0,310 | × 0,828 | 0,257 | 0,47 |

  En la celda que falló se espera 0,98 como mucho: la peor ronda de Node (0,858) y el 1,8 % del control nulo. Llevar el
  ahorro de Node a Chrome es una suposición. La apoya que `10f989f` cuesta casi lo mismo en los dos: 56,4 / 62,5 / 73,3 ms
  en Node y 57,8 / 63,1 / 72,9 en Chrome, sin araña.
- **Listón.** L808-6 tal como está: rama/`main` ≤ 1,10 en las seis celdas, sin redondear. Decide el cociente de las dos
  medianas, y cada una es la mediana de las cuatro medianas de ronda (la media de las dos centrales). Los cocientes por
  mínimos y por ronda se publican y no deciden. Los otros nueve listones se juzgan otra vez sobre el código final; lo que
  dio `10f989f` no vale para él.
- **Protocolo.** El de la primera tanda: `main` (`git archive b184da9`), la rama y el caso malo (la rama con
  `subRaster=8`), en ese orden, cuatro rondas, sin araña y con ella, `scripts/medir_coste_chrome.js --n 30`. Son 72 filas.
  Empieza cuando la media de 1 minuto de `vm.loadavg` está por debajo de 4 (la máquina tiene 4 núcleos y 8 hilos) y no hay
  otra medida en marcha. La carga solo decide cuándo se empieza: se publican la del principio y la del final, y ninguna
  invalida la tanda. Se publica también la versión de Chrome.
- **Qué tanda vale.** La primera que dé sus 72 filas, salga lo que salga. Si se corta antes, se publica lo que haya dado.
  Si ahí una celda con sus cuatro rondas ya pasa de 1,10, L808-6 falla y no se repite; si no, se repite entera, una vez.
  Si se corta otra vez, o si la corta alguien a mano, L808-6 no se cumple y vuelve al lienzo el glow.
- **Orden.** 1) Un commit con el render fijado, y sobre él: las doce huellas, iguales a la columna `base` de
  `simulador_ocular/docs/validacion/coste_chrome_808.txt`; los cuatro bloques de fase, idénticos a los bloques 12 a 15 de
  `simulador_ocular/docs/validacion/fase_808.txt`; y la batería completa sin ningún rojo (un test que no pueda llegar a la
  red o abrir un puerto se repite suelto, sin tocarlo, y no cuenta el que también salga rojo con `10f989f`). El SHA y
  estos resultados se confirman en otro commit antes de la tanda. Si el render fijado no pasa algo de esto, no se mide el
  coste: el intento se acaba y el glow vuelve al lienzo. 2) El coste. 3) L808-7, con GPU y sin ella. Una fila se repite
  una vez si Chrome no devuelve la medida; si tampoco la devuelve, falla.
- **Parada.** Si una sola de las seis celdas pasa de 1,10, se publica y se hace lo que mandaba la primera enmienda: vuelve
  al lienzo el glow si falla alguna sin araña, o las espigas si solo fallan con ella. En L808-7 vuelve lo que pinta la
  fila que falle: las espigas en las seis de una estrella con araña, el glow en las tres de glow suelto y en la de M13, y
  las dos cosas en las dos de M45 con araña. Si una parte vuelve al lienzo, también por el paso 1 o porque el dueño no
  acepte, y la otra sigue por área, el render es el fijado con esa parte en el lienzo, sin otra mejora de coste. Es código
  nuevo: antes de fusionarlo pasa los listones de la parte que queda, sin las dos filas de M45 de L808-7, y su propia
  tanda de L808-6, con estas reglas. Si falla alguno, esa parte vuelve también al lienzo y el render queda como en `main`.
  En todos estos casos #808 sigue abierto y no hay tercera enmienda.
- **Puntos de `CODING_STANDARDS.md` § Prerregistros.**
  - *Caso malo rechazado.* El propio `10f989f`: con este protocolo dio 1,122. Y `subRaster=8`, con lo previsto en la tabla,
    en las cuatro celdas de M45. En las dos de M13 no se rechaza ni así: la rama cuesta ahí la cuarta parte que `main`, y
    el listón solo vería una subida de más de cuatro veces.
  - *Potencia.* No hay parámetro que ajustar. Con el ruido del control nulo, una subida real del 13 % sobre `main` no pasa
    (1,13 × 0,982 = 1,110). Pero en la tanda de `10f989f`, `main` salió en M45 hasta un 3,7 % más lento que en el control
    nulo, quizá porque corre detrás del caso malo, que en el control nulo pesaba la mitad. Si eso se repite, una subida
    del 13 % puede pasar, y solo es seguro que no pasa una del 17 % (1,17 × 0,982 / 1,037 = 1,108). No se corrige: se
    juzga el cociente tal como sale, y si una celda queda entre 1,06 y 1,10 se publica que ese sesgo puede taparla. Lo
    previsto en la celda que falló queda a 14,7 puntos del listón, y a 11,2 sin el sesgo (0,953 × 1,037 = 0,988).
  - *Referencia no degenerada.* Cada celda se divide por `main`, medido en la misma tanda, y ninguna se juzga contra sí
    misma. Se juzgan las seis. Las dos de M13 son la misma capa, porque su estrella más brillante es de g 10,18 y la araña
    empieza en g < 10: cuentan como una medida repetida.
  - *Grados de libertad, forma y amplitud.* No se ajusta nada, y la capa idéntica cubre la forma y la cantidad.
  - *Signo predicho.* El coste baja en las seis celdas respecto a `10f989f`. Si no baja de 1,10 en la que falló, los tres
    canales del glow no eran lo que costaba, y el intento se acaba.
  - *Alcance.* Las seis celdas de L808-6, con lienzo de 720 px y en esta máquina. En otro tamaño u otra máquina no se
    mide.
  - *Controles y control nulo.* Los de la primera enmienda, con el mismo Chrome (159.0.8154.113), los mismos campos y el
    mismo orden: `main` frente a una copia de `main`, de 0,982 a 1,006 por celda y de 0,939 a 1,046 por ronda. No se
    repite.
- **Revisión del prerregistro.** Subagente limpio sobre `2eabe1c`: «no se puede correr todavía». Da por bueno el cambio de
  código: la misma capa que `10f989f` en los doce campos y con otros tres radios de glow. Cerrado aquí, antes de correr
  nada:
  1. El código que se mide no estaba fijado, y la batería iba después de la tanda. Probó cuatro cambios mal hechos que
     pasan los bloques de fase. Compartir el valor lo ven las huellas y el caso 6; una tabla de 8 tramos y un glow que se
     pierde al tocar el borde, solo las huellas; el flujo total guardado por alfa, sin mirar el radio, no lo veía nada. §
     Qué código se mide, § Condición y § Orden.
  2. No quedaba claro qué tanda vale: § Listón, § Protocolo y § Qué tanda vale.
  3. No quedaba claro qué parte vuelve al lienzo, ni que haya que medir lo que quede: § Parada.
  4. La decisión del dueño no tenía plazo. El revisor pedía no lanzar la tanda sin ella, y en eso no se le sigue: medir no
     compromete a nada, y lo que espera a su sí es la fusión. § Qué es post hoc.
  5. Cifras: los 8 núcleos eran 4 con 8 hilos, la versión de Chrome no estaba apuntada y una previsión de la
     tabla, 0,879, salía de un cociente ya redondeado: es 0,880.
  6. `main` puede salir más lento por ir detrás del caso malo: § Potencia. El revisor proponía, como opcional, otro
     control nulo con el caso malo de la rama. No se mide, porque no cambiaría ni el listón ni la decisión: la potencia se
     declara con ese sesgo dentro.
- **Segunda pasada del revisor.** Sobre `20c30ec`: «No se puede correr todavía. Faltan dos frases. Con ellas, no hace
  falta otra pasada». Cerrado aquí, también antes de correr nada:
  1. Una tanda cortada se podía repetir aunque una celda ya hubiera fallado, y no decía qué parte vuelve al lienzo tras el
     segundo corte: § Qué tanda vale.
  2. Si una parte vuelve al lienzo por el paso 1 o porque el dueño no acepte, nadie medía el código que queda: § Parada.
  3. Lo opcional también entra: el sí del dueño no salva un listón que falle (§ Qué es post hoc) y un rojo que ya dé
     `10f989f` no acaba el intento (§ Orden).

### Resultado de la segunda enmienda #808 (28-12-2026)

- **Paso 1, antes de medir el coste.** El render fijado entra en `3bb71d6` (blob
  `b28093ed427513e1801d0504b9ffe9a3f390e59a`). Sobre ese commit, las doce huellas salen iguales a la columna `base` de
  `coste_chrome_808.txt` y los cuatro bloques de fase, idénticos byte a byte a los 12 a 15 de `fase_808.txt`: de L808-1 a
  L808-5c vale la tabla de la primera enmienda, y cumplen las trece filas. La batería completa da 176 de 176 tests en
  verde.
- **Dos cifras del prerregistro, corregidas antes de medir.** El control nulo de L808-7 decía 238 píxeles con luz: las
  seis corridas de `coste_chrome_664.txt` suman 258, todos a 0 v. Y el fichero del control nulo de L808-6 no apunta la
  versión de Chrome: 159.0.8154.113 es la que estaba instalada ese día. La de la tanda queda escrita con ella. No cambia
  ningún listón.
- **Paso 2, coste (L808-6): cumple.** Una sola tanda sobre `3bb71d6`, con sus 72 filas y sin cortes. Chrome
  159.0.8154.113; carga de la máquina, 3,75 al empezar y 5,33 al acabar. Deciden los cocientes de las medianas, sin
  redondear, y el listón es ≤ 1,10 en las seis celdas (`simulador_ocular/docs/validacion/coste_chrome_808.txt`):

  | Araña | Campo | rama/main | Previsto | Por ronda | Caso malo/main | Previsto |
  |---|---|---|---|---|---|---|
  | sin | M45, 200 mm, 30× | 0,933 | 0,953 | 0,926 / 0,923 / 0,940 / 0,937 | 1,83 | 1,90 |
  | sin | M45, 406 mm, 52× | 0,884 | 0,880 | 0,862 / 0,845 / 0,925 / 0,904 | 1,79 | 1,72 |
  | sin | M13, 406 mm, 52× | 0,244 | 0,238 | 0,237 / 0,234 / 0,253 / 0,281 | 0,47 | 0,44 |
  | con | M45, 200 mm, 30× | 0,826 | 0,814 | 0,809 / 0,853 / 0,804 / 0,850 | 1,56 | 1,53 |
  | con | M45, 406 mm, 52× | 0,886 | 0,868 | 0,887 / 0,886 / 0,881 / 0,894 | 1,74 | 1,64 |
  | con | M13, 406 mm, 52× | 0,257 | 0,257 | 0,245 / 0,233 / 0,279 / 0,274 | 0,49 | 0,47 |

  La celda que falló con 1,122 da 0,933. El coste baja en las seis respecto a `10f989f`, como se predijo, y ninguna
  queda entre 1,06 y 1,10, donde el sesgo de orden podría tapar un fallo. El caso malo se rechaza en las cuatro celdas
  de M45. En las dos de M13 pasa: son la misma capa y ahí el listón no tiene potencia, como ya decía la enmienda. Por
  mínimos, que no deciden, los cocientes van de 0,286 a 0,967.
- **Paso 3, Chrome frente a Node (L808-7): cumple.** El máximo |Δv| en un canal, sin redondear, es 0 en las doce
  filas, con GPU y sin ella, y en las dos de control. `main` daba de 1 a 3 v. No se repitió ninguna fila. En pantalla,
  que no se juzga, un píxel cambia 1 DN como mucho y Σ, entre −0,29 y +0,44 %: es el desenfoque de `adaptacionLocal`,
  que sigue en el lienzo (#863). Cifras: `simulador_ocular/docs/validacion/lienzo_frente_a_chrome_808.txt`.
- **Qué cierra y qué no.** Los diez listones cumplen sobre el mismo render, `3bb71d6`, y ninguna parte vuelve al
  lienzo. Siguen abiertos el total en pantalla de g 8 y g 9,5 con araña, con 13 de 20 celdas por encima del 2 %
  (#810), y el desenfoque (#863). Es un segundo intento, decidido después de ver fallar el primero: no se fusiona sin
  el sí por escrito del dueño, en #808 o en la PR.
- **Aceptación (29-12-2026).** El dueño acepta el segundo intento. Queda escrito en #808, a petición suya:
  https://github.com/azarquiel/bitacoraestelar.app/issues/808#issuecomment-8167912303.

## Enmienda #810 (29-12-2026): huella en tienda y listón de pantalla en magnitudes

**Estado:** cumple los cinco listones. El dueño acepta el listón de 0,1 mag y la subida de brillo (29-12-2026):
https://github.com/azarquiel/bitacoraestelar.app/issues/810#issuecomment-8194540715.

**Qué pasa.** ΣF no depende de la fase, pero la suma en pantalla sí. En las 40 celdas de #810 (g 10 y 12,5 sin araña,
g 8 y 9,5 con araña, diez oculares), `main` pasa del 2 % en 23 (`simulador_ocular/docs/validacion/fase_810.txt`, bloque 2).
Hay dos causas:

- **La curva de `pintarFot` no es lineal.** Con una huella de 1 px, el píxel central sale más o menos picudo según la
  fase, y la curva no devuelve en los vecinos lo que quita en el centro.
- **La salida va a 8 bits.** En g 12,5 / f_e 55 la estrella son 89 DN. Con la huella nueva varía un 4,55 %, que son
  4 DN; sin redondear la salida baja a 0,4 DN (bloques 1 y 4).

**Decisión.** Cada píxel promedia el flujo en una huella de 2×2 px con peso en tienda, en vez de 1×1 px. ΣF y el
brillo de cada estrella en flujo no cambian. Las submuestras caen en una rejilla común a los píxeles vecinos: se
calculan 4 por píxel, no 16.

**Por qué no se llega al 2 %.** Con la tienda quedan 10 de 40 celdas por encima (bloque 1). Sin los 8 bits de salida
quedarían 4 (bloque 4), pero la pantalla tiene 8 bits. Una huella más ancha no parece caber: la tienda ya sube 0,015 la
celda más justa de L551-2, de 1,138 a 1,153 con tope 1,16 (bloque 5), y otro paso igual la dejaría en 1,168 (extrapolado,
no medido).

**Por qué no se lleva el disco a un vértice de píxel**, como la cruz y el glow (#808). Daría 0 % en las 40 celdas: todas
las estrellas caerían en la misma fase. Pero cada disco se movería hasta 0,5 px por eje, y la separación de una doble
quedaría en píxeles enteros. Con 68° de campo en 720 px, un par de 1″ mide 2,21 px a 752× (0,452″/px) y 2,94 px a 1000×
(0,340″/px), y se pintaría a 2 o 3 px: entre un −32 y un +36 % de error, distinto según dónde caiga el par. El simulador
existe para mirar esas separaciones; una variación de brillo por debajo de 0,1 mag molesta menos.

**Por qué en magnitudes.** El 2 % no vale lo mismo en todas las celdas. En g 8 a 10, 0,1 mag cambia la suma entre un
3,5 y un 5,7 %; en g 12,5, hasta un 16,9 % (bloque 1). El observador compara magnitudes: «A visual estimate is typically
accurate to ±0.1 to 0.2 mag» (Krisciunas 2001, https://arxiv.org/abs/astro-ph/0106313, pie de la figura 1). Se toma el extremo estricto,
0,1 mag, y sobre el rango entero entre fases, no sobre la desviación frente a δ 0.

**Regla** (`H.faseMag` de `scripts/harness_auditoria_estrellas.js`; se corre con `scripts/spike_810_fase.js`):

- Diez fases: δ 0 y 0,25 / 0,5 / 0,75 px en x, y y diagonal. `mag = ln(máx/mín de la suma en pantalla) / pend`.
- `pend` es la pendiente de ln(suma) por magnitud: diferencia central a ±0,15 mag, media de 8 fases de una rejilla 4×4.
- Una celda se juzga en magnitudes si 0,1 mag cambia la suma un 1 % o más. Si no, la suma no sigue a la magnitud y se
  juzga en DN: máx − mín ≤ 3·√(n/6), con n píxeles encendidos en δ 0 (tres sigmas de la diferencia de dos sumas de n
  píxeles redondeados).

**Listones.**

| | qué | listón | sobre qué celdas |
| --- | --- | --- | --- |
| L810-1 | suma en pantalla con la fase | ≤ 0,1 mag, o el tope en DN | 100 ciegas |
| L810-2 | ΣF con la fase | ≤ 2 % | 100 ciegas, 40 de #810 y g 6 (la rejilla de #664) |
| L810-3 | FWHM, el L551-2 de #807 (4) | 0,84 a 1,16 | las de `scripts/test_551_reparto.js` |
| L810-4 | coste de `capaEstrellas` en Chrome | rama/`main` ≤ 1,10 | M45 200 mm 30×, M45 406 mm 52× y M13 406 mm 52×, sin araña y con ella |
| L810-5 | baterías rápida y completa | sin rojos nuevos | todas |

- **Ciegas.** g 7, 8,5, 9, 10,5, 11, 11,5 y 12 sin araña, y g 7, 8,5 y 9 con araña, por los diez oculares. No se han
  corrido con ningún render. Con araña solo valen magnitudes por debajo de 10: desde ahí no hay espigas y la celda sería la
  misma que sin araña. Las 40 de #810 eligieron la huella y el listón: se publican y las vigila la batería, pero no
  deciden.
- **Mínimo de celdas.** Al menos 80 de las 100 se juzgan en magnitudes, y al menos 7 de las 10 de cada fila (g y araña).
  Si no, L810-1 queda sin veredicto.
- **Una celda que falla**, en magnitudes o en DN, hace fallar L810-1. No hay excepciones por celda. El tope en DN está
  calculado para dos fases y se aplica al rango de diez: es más estricto de lo que dice su σ y puede dar un rojo falso, que
  cuenta igual como fallo.
- **Sin veredicto no es cumplir.** Vale para el mínimo de celdas y para los casos malos de abajo: si un caso malo no se
  rechaza lo que se pide, su listón queda sin veredicto y se trata como un fallo.
- **Los guardianes, fijados aquí.** `test_fase_rejilla_664.js` (completa) pasa a las 50 celdas de g 6, 10 y 12,5 sin araña
  y g 8 y 9,5 con ella, con esta regla. `test_arnes_auditoria_estrellas.js` (rápida) vigila g 8, 9,5, 10 y 12,5 en f_e 25,
  9 y 4, y rechaza el lienzo en tres celdas. `EXCEPCIONES_PANTALLA`, la tabla de excesos en %, desaparece: con el listón de
  #664 quedarían rojas seis celdas de g 10 y 12,5 (g 10 en f_e 25 y 17; g 12,5 en f_e 40, 32, 25 y 2,5; g 6 no está en
  `fase_810.txt`). `test_aureola_radio.js` cambia tres valores de referencia de ±0,001, no sus listones
  (`simulador_ocular/docs/adr/0043-la-capa-de-estrellas-es-perceptual.md`, «Cambio de base por #810»). Ningún otro test se toca para ponerlo verde.
- **Protocolo de L810-4.** El de L808-6: cuatro rondas de `main` (68934ef), rama (render `ac7d060a`) y caso malo, en ese
  orden, sin araña y con ella, con `--n 30`: 72 filas. Empieza con `vm.loadavg` de 1 min < 4 y sin otra medida en marcha. Decide el cociente de las medianas de las
  cuatro rondas, sin redondear. Vale la primera tanda completa; si se corta, se repite entera una vez, y si se corta otra
  vez no se cumple. `main` va siempre primero, y en #808 salió hasta un 3,7 % más caro que en el control
  nulo, quizá por ese orden: un cociente entre 1,06 y 1,10 cumple, pero se declara que el sesgo podría tapar un fallo. Las dos
  celdas de M13 son la misma capa (ninguna estrella de g < 10): cuentan como una medida repetida.
- **Control nulo de L810-4.** Justo antes, otra tanda igual con una copia de `main` (68934ef) en el sitio de la rama. Si algún
  cociente copia/`main` se sale de 0,95 a 1,05, la mitad del margen del listón, la máquina mete demasiado ruido y L810-4 queda
  sin veredicto. El de #808 dio 0,982 a 1,006, pero con otro `main` (b184da9): orienta, no vale de control.

**Casos malos.**

- **L810-1, el lienzo de antes de #664 (`--lienzo`).** En las 40 vistas pasa de 0,1 mag en 30 de 31 celdas con f_e ≥ 6
  y en 3 de 8 con f_e < 6 (bloque 3). Listón de potencia: en las ciegas se rechaza en al menos el 75 % de las celdas juzgadas con
  f_e ≥ 6.
- **L810-1, `main`.** En las vistas pasa en 4 de 39, las cuatro con f_e 6 a 12 y g 9,5 a 10, hasta 0,155 mag (bloque 2).
  En las ciegas se tiene que rechazar en magnitudes en al menos 3 celdas; un rechazo en DN no cuenta. Si no, el listón no
  distingue la rama de `main`.
- **L810-2.** `--lienzo` pasa del 2 % en ΣF en 39 de 40 (bloque 3). El render reescala cada estrella a su flujo, así que
  sale 0,000 % por construcción, también en `main`: es un control de regresión, no prueba nada sobre la huella.
- **L810-3.** Los dos de #807: 1,173 y 1,172 en 70/10 a 684×
  (`simulador_ocular/docs/adr/0043-la-capa-de-estrellas-es-perceptual.md`). Con la huella ya está medido, 1,153 en la peor
  (bloque 5): también es un control de regresión.
- **L810-4, la rama con `subRaster=16`.** Son 64 submuestras por píxel. De 4 a 16 por píxel (versión
  descartada, sin commit: la cifra no se puede repetir) cuesta entre 6,6 y 12,5 ms en la medida orientativa (`simulador_ocular/docs/validacion/coste_chrome_810.txt`, bloque 1); 60 más costarían entre 33 y
  63 ms, o sea cocientes de 1,5 a 1,9. Tiene que pasar de 1,10 en los seis campos. `subRaster=8` no sirve de caso malo: daría de 1,05 a 1,16.

**Dónde no hay potencia.** L810-1 solo distingue la rama de `main` en f_e 6 a 12 con g cerca de 9,5 a 10. Fuera de ahí
`main` ya cumple: en lo visto no pasa de 0,073 mag con f_e ≥ 17, de 0,088 con f_e < 6, de 0,069 en g 8 ni de 0,051 en
g 12,5 (bloque 2). Cumplir en esas celdas solo dice que la huella no empeora nada hasta el listón. Con f_e < 6 ni siquiera
eso prueba mucho: hasta el lienzo antiguo cumple en 5 de 8.

**Predicción.** `main` falla en f_e 6 a 12 con g 8,5 a 10,5, con el máximo cerca de 0,15 mag. La rama no pasa de
0,08 mag en ninguna. No mejora en todas: en 12 de las 39 vistas la rama varía más que `main` (seis de g 12,5, dos de
g 10, tres de g 8 y una de g 9,5), y la peor sube de 0,044 a 0,064 mag (g 10 / f_e 25). En las ciegas de g 9 a 10,5 con f_e
25 y 17 debe pasar lo mismo.

**Grados de libertad.** Se eligieron con las 40 celdas vistas: el ancho de la huella (2 px), las submuestras (2 por píxel
y lado) y el listón de 0,1 mag, que tiene fuente externa pero se fijó después de ver las cifras. Por eso es **post hoc** y
lo acepta el dueño. Tras este commit no se ajusta nada.

**Consecuencia que el listón no juzga.** Las estrellas suman más en pantalla que en `main`, porque la huella reparte la
luz y la curva premia lo repartido. De los bloques 1 y 2: entre un 5 y un 14 % en g 8 a 10 (0,12 a 0,37 mag) y entre un −0,5 y un
5,6 % en g 12,5 (0,09 mag como mucho). Es igual en todo el campo, pero las medianas ganan más que las débiles. El ΣF
no cambia. Esa subida es mayor que el listón de 0,1 mag: la acepta o la rechaza el dueño mirando el campo.

**Fuera de alcance.** Espigas de g 2 y 6 y glow, que cumplían con la huella de 1 px. El disco y el glow
pasan ahora por la tienda; la cruz no, la pinta `rasterizarSpikes` (desde #882, `rasterizarCruz`: `0071-la-cruz-de-la-arana-es-la-de-la-difraccion.md`). Los controla `scripts/test_fase_espigas_808.js`, dentro de L810-5; techo del alpha con g ≤ 2 (#548);
desenfoque del lienzo (#863), que en Chrome mueve la suma hasta un 0,78 % frente a Node (#663).

**Revisión.** Un subagente limpio revisó `b9aed58` antes de correr nada y encontró nueve huecos. Dos cambiaban la regla:
una fila ciega repetía otra (g 10,5 con araña, ahora g 8,5) y faltaba decir qué pasa sin veredicto. Los otros siete eran de
texto: guardianes, potencia, protocolo de coste, tope en DN, una cifra (28 por 30), listones verdes por construcción y
alcance. Otro subagente limpio revisó `d7033f0`, también antes de correr nada: dio siete por cerrados y pidió el control nulo
con este `main`, escribir qué pasa si se cumple y tres precisiones de texto. Todo está ya arriba y abajo.

**Si cumple.** Con los cinco listones cumplidos, la huella se propone para fusionar y el dueño decide sobre lo que es post hoc y
sobre la subida de brillo. Si la rechaza, la huella no entra, el ADR lo dice y #810 sigue abierto.

**Si no cumple.** Si falla L810-1, L810-2 o L810-3, la huella no entra y el ADR lo dice. Si falla L810-4, no se fusiona
sin otro prerregistro. Un rojo nuevo en L810-5 se arregla sin tocar la huella; si no se puede, L810-5 falla y no se fusiona.

### Resultado de la enmienda #810 (29-12-2026)

Las ciegas se corrieron una vez, con el prerregistro cerrado en `6e68656` (`simulador_ocular/docs/validacion/fase_810.txt`,
bloques 6 a 8).

| | resultado | veredicto |
| --- | --- | --- |
| L810-1 | 100 de 100 juzgadas en magnitudes; ninguna pasa de 0,1 mag, máximo 0,085 (g 8,5 / f_e 9) | cumple |
| L810-1, casos malos | `--lienzo` rechazado en 63 de 80 con f_e ≥ 6 (78,75 %, hacía falta 75); `main` en 19 (hacían falta 3) | rechazados |
| L810-2 | ΣF ≤ 2 % en las 100 ciegas, las 40 de #810 y g 6 | cumple |
| L810-3 | peor celda 1,153, tope 1,16 (bloque 5) | cumple |
| L810-4 | rama/`main` de 0,962 a 0,996 en las seis filas, tope 1,10 (`simulador_ocular/docs/validacion/coste_chrome_810.txt`, bloque 3) | cumple |
| L810-4, control nulo | copia/`main` de 0,998 a 1,025, dentro de 0,95 a 1,05 (bloque 2 del mismo fichero) | válido |
| L810-4, caso malo | `subRaster=16`: de 3,13 a 3,69 en las seis filas de la tanda, hacía falta más de 1,10 | rechazado |
| L810-5 | completa en local, 177 de 177; rápida en CI, en verde (PR #890) | cumple |

**La predicción falló en cuatro puntos**, ninguno de los cuales es un listón:

- `main` falla en más sitios de los previstos: 19 celdas, 13 de ellas fuera de f_e 6 a 12 con g 8,5 a 10,5. Doce son de
  g 8,5 y 9 con f_e 17 a 40 y la otra de g 11 / f_e 6. El máximo sí sale donde se dijo: 0,157 mag en g 9 / f_e 12.
- La rama llega a 0,085 mag, no a 0,08.
- La rama varía más que `main` en 19 de 100, pero en ninguna de g 9 a 10,5 con f_e 25 y 17, que es donde se esperaba. La
  peor de las 19 sube de 0,065 a 0,085 mag (g 8,5 / f_e 9).
- El caso malo del coste sale el doble de caro de lo escrito: de 3,13 a 3,69 veces `main`, no de 1,5 a 1,9.

**En %, 15 de las 100 siguen por encima del 2 %** (`main`, 55). La subida de brillo frente a `main` llega en las ciegas al
14,7 % y a 0,39 mag (g 9), algo más que en las vistas.

**El coste se midió en la segunda tanda.** En la primera, a las 18:04, Chrome abortó al arrancar (`SIGABRT`, causa desconocida)
en la primera corrida, igual que en su control nulo, y no dio ninguna cifra. Es la repetición única que admite el protocolo.
Entre las dos se comprobó tres veces que Chrome arrancaba, con `main` y `--n 1`; la rama no se midió. Ningún cociente llega a
1,06, así que el sesgo del orden no puede tapar un fallo. Un cociente por debajo de 1 no prueba que la rama sea más rápida:
queda dentro del ruido del control nulo.

**La batería completa** empezó antes del último arreglo de `cumpleFase`. `scripts/test_fase_rejilla_664.js`, que ya había
corrido, se repitió después y sigue en verde.

**En Chrome** (bloque 9) la peor celda ciega sale idéntica a Node en las cuatro fases de y, y en g 10,5 / f_e 12 el rango
entre fases es el mismo, 1,1 %, aunque la suma difiere hasta un 0,97 %. Las otras seis fases y las demás celdas no se han
medido en Chrome.

**Revisión del código, después de correr las ciegas.** No cambia ninguna regla ni ninguna cifra de los bloques 1 a 8:

- `cumpleFase` daba por buena una estrella que no enciende ningún píxel (0 DN con tope 0). Ahora falla, y lo fija
  `scripts/test_arnes_auditoria_estrellas.js`. En las 140 celdas publicadas todas las estrellas encienden píxeles.
- Se añade arriba por qué no se lleva el disco a un vértice de píxel, y se marca como extrapolado el 1,168.
- El glow también pasa por la tienda, aunque el ticket lo dejaba fuera. Va en un vértice, así que su fase sigue en 0 %. En
  siete celdas de glow, la suma en pantalla es la de `main` en seis y baja de 116 a 108 DN en g 14,5 / f_e 25 (bloque 10).
