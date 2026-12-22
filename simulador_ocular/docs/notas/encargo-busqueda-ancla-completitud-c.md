# Encargo de búsqueda: ancla publicada para la completitud `c` de Gaia fuera de 2,2′ en globulares

Documento para un agente con acceso a internet y **sin acceso al repo**. Todo lo que necesitas está aquí. Sale del ticket #615 (2026-12-22).

## Qué necesito saber

Dos preguntas, por orden de prioridad:

1. **Ancla.** ¿Hay una medida publicada de la completitud de Gaia (DR3 o DR4) en cúmulos globulares, por magnitud y por radio o densidad, que valga **fuera de 2,2′ del centro** y que cuente solo las fuentes con **astrometría de 5 o 6 parámetros y color BP−RP**?
2. **Listón.** ¿Cómo juzga la literatura si una completitud modelada es buena? Busco la tolerancia que usan los artículos (residuo en puntos de completitud, χ², error en magnitud integrada) para comparar un modelo de completitud con un conteo de referencia (HST).

Es posible que la respuesta ya exista y no la hayamos encontrado. También sirve una respuesta negativa bien documentada («no existe; lo más cercano es X»).

## Contexto mínimo

Un simulador dibuja cúmulos globulares con las estrellas de Gaia y añade lo que Gaia no ve. Usa una completitud `c(m, r)`: fracción de las estrellas del cúmulo de magnitud `m` a radio `r` que están en el catálogo. La luz de la fracción `1 − c` se reparte como velo sin resolver.

Forma actual de `c`:

```
c = 1 / (1 + 10^((m − m50) / ancho))
m50 = min(m50_campo, mCrowd(r))        mCrowd depende de 1 / (k · Σ(r) · Ω)
```

- `Σ(r)` es la densidad superficial de estrellas (perfil de King), `Ω` el área de una PSF de Gaia de 0,6″ de FWHM.
- Un solo parámetro libre, `k = 75`, ajustado a la Tabla A.1 de Fabricius et al. 2021 con 24 cúmulos, sin M13.

## El problema

- **El ancla solo cubre el centro.** Fabricius et al. 2021 (A&A 649, A5; arXiv:2012.06242), Tabla A.1: completitud de Gaia EDR3 contra HST/ACS (Sarajedini et al. 2007) en 26 globulares, bins de G de 2 mag, dos regiones: «Core: r<0.5 arcmin. Out: 0.5<r<2.2 arcmin».
- **M13 tiene r_h ≈ 1,69′.** El anillo de 1 a 2 r_h (1,7′ a 3,4′) queda casi entero fuera de la tabla, y el de 2 a 4 r_h, del todo.
- **El criterio de recuento.** El simulador cuenta como «catálogo» solo las filas con solución de 5 o 6 parámetros (`astrometric_params_solved` 31 o 95; en DR3 se aproxima con `ruwe` no nulo) **y** con BP−RP. Es nuestra lectura de «the combined completeness of the astrometry and the photometry» (§2.4 del artículo), que el texto no define.
- **Lo medido en M13, 1-2 r_h** (fixture de Gaia DR3):

| V | modelo `c` | fracción del catálogo que pasa el criterio |
| --- | --- | --- |
| 17-18 | ≈ 0,95 | 0,82 |
| 18-19 | ≈ 0,95 | 0,84 |

  El criterio quita 845 filas entre V 17 y 19 y el modelo solo espera perder un 5 %. Esa luz no se repone: es parte de un déficit de flujo del 9 % en ese anillo.
- La propia fuente avisa: «in globular clusters, a percentage of about 20%-30% of stars having five or six parameter solutions … do not have GBP and GRP magnitudes». Eso encaja con el 18 % perdido, pero no da la dependencia con radio ni magnitud.

## Lo que ya se probó (no lo repitas, salvo dato nuevo)

- **Fabricius et al. 2021, Tabla A.1:** es el ancla actual. No dice qué fuente cuenta como recuperada ni cubre r > 2,2′.
- **Arenou et al. 2018** (Gaia DR2, validación del catálogo), §3.2 y Tabla B.1: cuenta fuentes por tramos de magnitud, sin condición de astrometría ni color.
- **Cantat-Gaudin et al. 2023** (función de selección empírica de Gaia DR3, con la magnitud M10): se cableó `c` con M10 por anillo y release y **no se adoptó**; suspendía cinco criterios prerregistrados.
- **k por régimen de densidad, un ancho propio de la caída y un k distinto para DR4:** tres variantes medidas, ninguna adoptada.
- **Sarajedini et al. 2007** (ACS Survey of Galactic Globular Clusters): es la referencia HST de la Tabla A.1; el campo ACS mide 202″, así que tampoco llega muy lejos del centro.

## Qué buscar

Por orden de utilidad:

1. **Completitud de la fotometría BP/RP de Gaia en campos densos**, por separado de la de G o de la astrometría: fracción de fuentes sin `bp_rp` en función de densidad y magnitud. Candidatos: Riello et al. 2021 (fotometría EDR3), Evans et al. 2018, documentación de DR3 y DR4 (capítulos de completitud y de `phot_bp_rp_excess_factor`), artículos de validación de DR4.
2. **Completitud de la solución de 5/6 parámetros frente a la de 2 parámetros** en función de la densidad: Lindegren et al. 2021 (astrometría EDR3), y el equivalente de DR4.
3. **Funciones de selección de subconjuntos de Gaia**: Castro-Ginard et al. 2023 («Estimating the selection function of Gaia DR3 sub-samples»), el paquete `gaiaunlimited` y sus artículos (Cantat-Gaudin et al. 2023, 2024). ¿Dan la del subconjunto «con BP−RP» o «con 5/6p» en globulares?
4. **Completitud de Gaia en globulares contra fotometría terrestre de campo ancho o HST fuera del núcleo**: Vasiliev & Baumgardt 2021 (catálogo de miembros EDR3), Baumgardt et al. (catálogo de parámetros y funciones de masa), Stetson et al. 2019 (fotometría homogénea de globulares), el HUGS (Piotto et al. 2015, Nardiello et al. 2018), y campos paralelos de ACS (Simioni et al. 2018).
5. **M13 (NGC 6205) en concreto**: cualquier comparación Gaia frente a HST o terrestre entre 1,7′ y 7′ del centro.
6. **Cómo juzgan el ajuste** los artículos anteriores: qué residuo aceptan y con qué barras de error.

## Qué NO vale como respuesta

- Una fórmula sin tabla o figura de datos detrás.
- Una completitud «de G» cuando lo que falta es la de BP−RP o la de 5/6p: di siempre cuál es.
- Una cifra recordada sin localizar: si no puedes abrir la fuente, dilo.
- Un valor ajustado a M13 por ti: el ancla tiene que ser publicada e independiente de nuestro fixture.

## Formato de la respuesta

Un fichero Markdown con estas secciones:

1. **Veredicto**, una de tres: «hay ancla», «hay ancla parcial», «no hay ancla». Una frase de por qué.
2. **Fuentes**, una tabla con: cita (autores, año, revista, arXiv o DOI y URL), qué mide exactamente (qué cuenta como fuente recuperada), release de Gaia, rango de radio o densidad, rango de magnitud, y dónde está el dato (tabla, figura o sección, con número).
3. **Citas literales** de las frases que definen la medida, en su idioma original, con la sección.
4. **Cifras** que podamos usar tal cual: valores de completitud por magnitud y radio o densidad, con su error, copiados de la fuente.
5. **Listón**: qué tolerancia usan esas fuentes para dar por bueno un modelo de completitud.
6. **Lo que no encontraste** y dónde miraste, para no repetir la búsqueda.

Distingue siempre lo que leíste en la fuente de lo que deduces.

## Para qué se usará

Con una ancla publicada se abre un ticket que ata `c` al criterio de recuento fuera de la Tabla A.1, con prerregistro escrito antes de medir. El listón que ya rige es la conservación de flujo por anillo: (estrellas dibujadas + velo) / modelo dentro de ±2σ de Poisson, juzgado solo donde 2σ < 0,091. En 1-2 r_h de M13 hoy da 0,914 contra un mínimo de 0,916.
