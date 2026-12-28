Fecha: 2026-12-17
Estado: medido; pendiente del juicio del dueño en producción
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

`capaEstrellas` rasteriza cada estrella sin araña (`rasterizarEstrella`): integra el flujo del
perfil continuo del sprite (disco + aureola, los mismos stops que el lienzo: `perfilSprite`,
`STOPS_AUREOLA`) en 4×4 submuestras por píxel, con una tabla radial de F, y escala la estrella a su
ΣF continuo (`flujoContinuo`, Gauss-Legendre por tramo). El tope de 255 del lienzo se conserva
(`CFG.topeCapa`). El glow (g > mlim) y las estrellas con araña siguen por el lienzo, como en `main`.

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
ensanchar la estrella. En g 12,5 / f_e 55 tampoco es el redondeo a 8 bits del lienzo: sin él la celda
sigue en 4,55 % (`simulador_ocular/docs/validacion/spike_664.txt`, bloque 3).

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

- **Estrellas con araña:** siguen por el lienzo. Con espigas (g 6, f_e 55 y 12) ΣF varía +127 % y
  +105 % con la fase (pantalla 16,2 y 11,7 %; `spike_664.txt`, bloque 4), igual que en `main`. Las
  espigas son líneas de 1 px. Quedan dos leyes de pintado (área y lienzo): deuda en #808, citada en
  el `shortcut:` de `capaEstrellas`. El glow (g > mlim) sigue el mismo camino y entra en #808.
- **`dibujar()`:** pinta directo con el lienzo, sin `capaEstrellas`; no lo toca este ADR.

## Guardián (criterio 5)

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
