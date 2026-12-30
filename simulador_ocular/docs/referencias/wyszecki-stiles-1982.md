# Wyszecki y Stiles 1982: lo que el libro dice del ojo y sirve al simulador

Fecha: 2026-12-30. Estado: resumen de lectura, sin cambios en producción. Origen: #856 y la PR #900.

**Referencia:** G. Wyszecki y W. S. Stiles, *Color Science: Concepts and Methods, Quantitative Data and Formulae*, 2.ª ed.,
Wiley, 1982.

**Método.** Edición escaneada, sin capa de texto: se ha pasado por OCR y las cifras y ecuaciones de aquí se han comprobado en
la imagen de la página, salvo las marcadas «solo OCR». No se ha leído el libro entero, solo los apartados citados. Tiene derechos
de autor: ni el PDF ni sus páginas van al repo. «Cálculo propio» marca lo que no está en el libro.

## Respuesta corta

- **No dice nada de pantallas**, ni de sRGB, ni de la luz que reflejan. El 0,01 de `FOT.REFLEJO_PANTALLA` no gana ni pierde
  respaldo: sigue siendo una elección (ADR 0069, enmienda del 30-12-2026).
- **Apoya tres números** que el simulador ya usa: el contraste mínimo en pantalla, el umbral del ojo a oscuras y el exponente del
  brillo percibido.
- **Trae un efecto que el simulador no tiene:** el velo que una estrella brillante echa dentro del ojo sobre lo que tiene al lado. Es
  el spike #902.

## El velo de una fuente brillante (§7.8, pp. 552-554)

Una fuente brillante dispersa luz dentro del ojo. Para el umbral, esa luz cuenta como si el fondo fuera más brillante:

`L_eq = L + k · E / θⁿ`

| Símbolo | Qué es |
|---|---|
| `L`, `L_eq` | brillo del fondo, real y equivalente, en cd/m² |
| `E` | iluminancia de la fuente en el ojo, en lux |
| `θ` | ángulo entre la fuente y el punto que se mira, en grados |
| `k`, `n` | 10 y 2 en la fóvea; fuera de ella, `n` igual y `k` sube de 10 a 16 |

Vale para 0,5° < θ < 25°, `E` < 10 lux y `L` < 5 cd/m². Varias fuentes se suman. El fondo equivalente apenas depende del objeto que
se intenta ver. En un ojo joven, cerca del 10 % de la luz que entra acaba dispersa, y sin color apreciable (pp. 114-115).

**En el telescopio (cálculo propio).** `θ` es el ángulo aparente. La abertura y el aumento se cancelan: velo dividido por cielo es el
mismo en todos los equipos mientras la pupila de salida quepa en la del ojo y la estrella esté dentro del campo. Distancia en el
cielo a la que el velo iguala un cielo de SQM 21, y a la que es su 10 %, con 25,08 mag/arcsec² = 10⁻⁵ cd/m² y
E = 10^(−0,4·(V + 13,98)) lux:

| V de la estrella | Velo = cielo | Velo = 10 % del cielo |
|---|---|---|
| 0 | 14,7′ | 46,4′ |
| 2 | 5,8′ | 18,5′ |
| 4 | 2,3′ | 7,3′ |
| 6 | 0,9′ | 2,9′ |

## Contraste mínimo entre dos mitades de un campo (§7.10.1, pp. 567-569)

El libro da 0,01 como estimación práctica por encima de unos 100 cd/m². Por debajo sube, con un codo cerca de 5·10⁻³ cd/m², donde
mandan los bastones. Valores leídos por mí en la figura 1(7.10.1), aproximados:

| Fondo, cd/m² | 0,020 | 0,046 | 0,24 | 0,84 | 1,3 | 4,4 | 29 |
|---|---|---|---|---|---|---|---|
| Contraste mínimo | 9,7 % | 6,4 % | 3,6 % | 2,6 % | 2,4 % | 2,0 % | 1,5 % |

**Frente al arnés de #856 (cálculo propio).** Con blanco de 80 cd/m² y reflejo 0,01, el fondo del ocular en pantalla va de 0,82 a
1,38 cd/m² entre 1 y 5 mm de pupila, y ahí el ojo distingue de 2,4 a 2,6 %. El `C_PANTALLA` de 0,06 es unas 2,4 veces eso: un listón
prudente, no uno laxo. El libro usa campos grandes de borde nítido, y los objetos del simulador son difusos y necesitan más.

## Umbral absoluto del ojo a oscuras (pp. 519-523)

- Estímulo muy grande, exposición larga, pupila natural, 22 personas jóvenes, 50 % de aciertos (Pirenne): **0,75·10⁻⁶ cd/m²**. Entre
  personas va de la mitad al doble.
- En unidades del simulador (cálculo propio): 27,9 mag/arcsec², entre 27,1 y 28,6. El 27 de Torres Lapasió (Q1 del ADR 0030) queda
  junto al extremo menos sensible, y muy lejos del 25,08 del fondo nulo (Q2). Apoya que sean dos cantidades distintas.
- Adaptarse a la oscuridad fuera de la fóvea lleva unos 40 minutos hasta quedar a 0,2 log del valor final (solo OCR).

## Pupila del ojo (pp. 105-106)

`log d = 0,8558 − 4,01·10⁻⁴ · (log L + 8,6)³`, de De Groot y Gebhard, con `d` en mm y `L` en cd/m². Con
10⁻⁵ cd/m² da 6,9 mm, junto a los 7 mm por defecto de `pupilaOjo`. Baja con la edad y cambia mucho de una persona a otra.

## Brillo percibido (§6.3, pp. 493-499)

`B = a · L^p − B₀`, con `p` cerca de 1/3; Bodmann y otros (1980) dan 0,31 ± 0,03, para un objeto de 2° en un entorno de 180°. Apoya
el 0,33 de Stevens que
[`nucleo-quemado-globulares-rango-dinamico.md`](../notas/nucleo-quemado-globulares-rango-dinamico.md) marca sin verificar. Es
una fuente secundaria: el artículo original sigue sin leer.
