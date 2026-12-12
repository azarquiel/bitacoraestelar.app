# Brillo y forma de las regiones HII sin magnitud: perfil gaussiano anclado en el radio de NGC 1491

Fecha: 2026-12-07
Estado: **decisión del dueño, post hoc. No es un prerregistro validado.** Aceptada por el dueño el 2026-12-07. Ticket: #701.
Enmienda a: ADR 0046 (sustituye la μ medida en PS1 de las 9 HII que pasan L3
del ADR 0045).

## Por qué no es un prerregistro

El primer texto de este ADR (`8e57280`) lo era. La revisión de contexto limpio
encontró que no había datos sin ver con que validarlo:

- La investigación ya había cruzado todas las filas con Paladini+2003: solo
  NGC 1491 e IC 2162 tienen radio, y las dos estaban medidas en PS1.
- El listón de forma (diámetro visible de 4–9′) se fijó después de ver
  NGC 1491.
- El spike tenía un error físico: Hα/Hβ en energía aplicado a rayleigh, que
  cuentan fotones. Inflaba las líneas 0,33 mag. Se corrigió en `cddfea1`.

El dueño decidió aplicarlo como decisión fundada en física y en su
observación, declarando el riesgo.

## El hecho

- Con μ_e 20,0 (ADR 0045), el dueño vio NGC 1491 más débil que la simulación.
- Con μ_e 22,75 medida en PS1 (ADR 0046), le faltan zonas que sí vio (18",
  270× y 480×, SQM 21,2, sin filtro).
- `docs/notas/brillo-visual-hii-sin-magnitud.md` lo explica:
  - PS1 resta el fondo a escala de ~150–200″ (Waters+2020, §3.7) y se come el
    borde de una HII extensa;
  - con perfil exponencial ninguna μ_e cuadra a la vez el núcleo y el borde.

## La decisión

Las **9 HII sin magnitud que pasan L3 del ADR 0045** (NGC 1491, IC 417,
IC 1795, IC 1871, IC 2144, IC 2162, IC 4591, IC 4954 y NGC 2359) pasan a tener:

- **Perfil gaussiano**, Sérsic n = 0,5. Es la forma de la fuente de radio, con
  el borde que la exponencial perdía.
- **μ_e = 22,58**, del continuo de radio de NGC 1491. La cadena va de Paladini
  (17,3 Jy a 2,7 GHz, θ 4,1′) a la medida de emisión y luego a Hβ + [O III].
  La A_V = 4,00 es la media de dos estimaciones sobre BD+50 886 (O4V): 4,18
  por B − V y 3,82 por J − K. El último paso es la luminancia escotópica.
  Fijos: T_e 8000 K, [O III] 5007/Hβ 2,85, caso B, R_V 3,1.
- **r_e:**
  - NGC 1491: θ/2 = 123″;
  - las otras 8: 0,558 × semieje de catálogo, la fracción que da NGC 1491.

Las 6 HII sin parche siguen con μ asumida 20,0 y n = 1. El rango del ADR 0046
deja de aplicarse, así que IC 1795 e IC 2144 vuelven al catálogo.

Todas las cifras salen de `python3 scripts/spike_701_radio_hii.py`, cuya salida
está en `docs/validacion/hii_mu_asumida_701.md`.

## Lo que se espera ver (cálculo, no render)

Umbral de Crumey 2014 (Ec. 56) a 270×, 457 mm, SQM 21,2: μ_lim 22,82–23,61.

| Fila de NGC 1491 | Centro | Diámetro visible |
|---|---|---|
| ADR 0045: n 1, μ_e 20,00 | 18,18 | 5,6–6,6′ (núcleo ~3 mag demasiado brillante) |
| ADR 0046: n 1, μ_e 22,75 | 20,93 | 2,3–3,2′ |
| **ADR 0047: n 0,5, μ_e 22,58, r_e 123″** | **≈21,8** | **4,7–6,3′** |

El tamaño de catálogo de LBN 704 es 6′×9′. La forma visible vuelve a ese orden
sin que el núcleo se queme.

## Riesgos aceptados

1. **Un solo ancla.** La μ_e de las otras 8 es la de NGC 1491, no una medida
   suya. No distingue IC 4591 (LBN clase 6) de NGC 2359 (clase 2).
2. **IC 2162 tiene radio** (Paladini 1,4 Jy, θ 2,7′), pero no se pudo sacar la
   A_V de su estrella, LS 19: SIMBAD devolvía 404 el 2026-12-07. Queda como
   `shortcut:` en `scripts/gen_nebulosas.py`.
3. **El diámetro visible sale de la fórmula de Crumey, no del render.** El render
   respeta la n de cada fila (`bitacora-ps1.js:872`) y corta en `PS1.muHalo`.
   La prueba definitiva es la del dueño en el ocular.
4. **La A_V** mueve μ_e ±0,34 por ±0,3 mag, y T_e −0,08/+0,10 entre 7000 y
   9500 K.

## Cómo se revierte

Volver a `278dbbd` (ADR 0046) o a `c978126` (vía de escape: sin estas HII). Los
datos no se pierden.
