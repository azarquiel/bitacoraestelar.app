Fecha: 2026-12-31
Estado: prerregistro
Enmienda a: [ADR 0073](0073-la-luz-de-la-galaxia-se-ancla-sin-sus-estrellas.md) (el límite «un núcleo a más de 4″ del centro del catálogo se toma por estrella»)
Ticket #924. Toca datos: `mapa/datos/posiciones_hyperleda.tsv` y lo que sale de él.

# 0074 · El centro de una galaxia va en su núcleo, y qué fuente lo dice

## Contexto

El simulador tiene por núcleo la fuente de Gaia a 4″ o menos del centro del catálogo (`PS1.centroGalaxiaAs`,
[0070](0070-preregistro-el-centro-de-una-galaxia-no-se-borra.md)). En catorce galaxias el centro del RC3 está a entre
4,6 y 8,5″ del núcleo: se toma por estrella, y la galaxia gana luz de más con 300 mm o pierde el núcleo con 80 mm.

Este prerregistro fija cómo se acepta un centro nuevo **antes** de consultar HyperLEDA, NED o Gaia para estas galaxias.

**Lo que ya se ha visto** (no cuenta como prueba): la distancia de cada fuente al centro del RC3 y su G (tabla del #924);
que la posición de SIMBAD cae a 0,0″ de la fuente de Gaia en once de doce y a 1,0″ en IC 342; que en NGC 4026 y
NGC 2470 la fuente está a 0,3″ del pico de la foto o en él; que NGC 3313 tiene la suya a 4,5″ del RC3 y a 6,0″ de
SIMBAD; y las pérdidas de hoy: 25,3 % en NGC 4026 y 36,2 % en NGC 2470 (`posthoc.txt`), y el pico en el 2 % en
NGC 5548 y en el 13 % en NGC 4151.

## Decisión

### Regla 1. Qué posición se escribe

Fuente F: la fuente de Gaia de cada galaxia en la tabla del #924 (doce) o en `posthoc.txt` (NGC 4026 y NGC 2470).

1. **HyperLEDA**, Paturel+ (2003), VizieR VII/237, por el PGC del RC3: la misma fuente que el resto del fichero. Si cae a
   **2,0″ o menos de F**, se escribe la de HyperLEDA, con su redondeo (0,1 s y 1″).
2. Si no, **NED** (ObjectLookup por PGC), con el mismo 2,0″, solo si la referencia de su posición es anterior a 2016.
3. Si ninguna de las dos cumple, el centro **no se mueve** y se dice en la PR.
4. Aunque cumplan, no se mueve si la regla 2 dice que F es una estrella.

Se consultan y se apuntan las dos para las quince. Si una cumple y la otra no, se escribe la que cumple y la PR explica la
diferencia. Nunca se escribe la posición de Gaia ni la de SIMBAD: compararlas con F sería compararla consigo misma.

**Independencia.** VII/237 es de 2003 y la primera entrega de Gaia, de septiembre de 2016: HyperLEDA no puede haber
copiado a Gaia. En NED lo garantiza el año de la referencia.

**Por qué 2,0″.** El caso malo es una fuente externa que siga en el centro del RC3. El más cercano está a 4,6″ de F
(UGC 6132 y NGC 4569). El redondeo de la tabla mueve la posición 0,9″ como mucho (0,05 s = 0,75″ en AR y 0,5″ en Dec),
así que el caso malo da 3,7″ o más en las catorce: rechazado con 1,7″ de margen. El centro escrito queda a 2,0″ de F como
mucho, la mitad del radio de 4″.

### Regla 2. ¿Es F una estrella?

Con Gaia DR3 (`gaiadr3.gaia_source`), que es donde están publicados el umbral de RUWE y los errores:

- **Estrella:** solución de 5 o 6 parámetros, RUWE < 1,4 y paralaje o movimiento propio a 5σ o más de cero.
- **Quieta:** solución de 5 o 6 parámetros, con los dos por debajo de 5σ. Es lo que se espera de un núcleo.
- **Sin dato:** solución de 2 parámetros, o RUWE ≥ 1,4 con señal: la astrometría no sirve en una fuente extensa.

«Quieta» y «sin dato» no prueban que sea un núcleo; no estorban a la regla 1. Una estrella por azar a 2,0″ o menos de la
posición externa es rara: con 3.000 estrellas por grado cuadrado de G ≤ 16,2 (supuesto alto; se comprueba con las de
Gaia del campo) son 0,003 por galaxia y 0,04 en las catorce.

**Controles, del mismo régimen** (G 13 a 16,5, mismos campos). Si uno falla, la regla 2 no juzga y se dice:

- **Positivo:** las estrellas de G 13 a 16,5 a entre 60 y 600″ de las quince galaxias salen «estrella» en el 90 % o más
  de las que tienen RUWE < 1,4.
- **Negativo:** NGC 4151, NGC 5548, NGC 1275 y UGC 6132, núcleos activos conocidos, no salen «estrella» en ninguna.

### Regla 3. NGC 3313

Se contesta con F (G 13,72), HyperLEDA, NED y la foto de PS1, en este orden:

1. F es **estrella** por la regla 2: no es el núcleo. El centro no se mueve.
2. F no es estrella, y HyperLEDA **y** NED caen a 2,0″ o menos de ella: es el **núcleo**. El centro se mueve por la regla 1.
3. F no es estrella, y las dos caen a más de 2,0″ de ella y a 2,0″ o menos entre sí: **no es el núcleo**, sea lo que sea.
   El centro no se mueve.
4. Cualquier otro caso: **sin decidir**, y se dice.

La foto tiene que estar de acuerdo. Se busca un segundo pico: un máximo local de la imagen a más de 2,0″ de F y a 2,0″ o
menos de la posición externa. En 1 y 3 tiene que haberlo; en 2 no. Si la foto contradice, el caso pasa a ser el 4.

### Regla 4. «Ninguna pierde el núcleo»

Se monta el parche de producción con el catálogo de antes y con el nuevo: las catorce con 80 mm 30x, y NGC 4026 y
NGC 2470 también con 300 mm 300x, SQM 21,5. Se mide **alrededor de F**, no del centro del catálogo, que cambia:

- **P** = 1 − luz en los 2″ centrales / la misma luz sin quitar ninguna estrella.
- **Pico** = máximo en esos 2″ / el mismo máximo sin quitar ninguna estrella. Se apunta; no juzga.
- Las dos se dividen por la escala del anclaje (mediana del cociente entre los dos montajes en los píxeles que ninguno
  toca). El anclaje sube la galaxia hasta un 17,8 % (control nulo del 0070) y taparía una pérdida.

**Listón: P < 5 % en las 16 filas**, el del 0070.

**Control positivo:** con el catálogo de antes, NGC 5548 y NGC 4151 con 80 mm, y NGC 4026 y NGC 2470 con 300 mm, tienen
que fallar. Si alguna pasa, la medida no ve el fallo y no vale.

Si después una falla por **otra** fuente (una a más de 4″ del centro nuevo cuya máscara llega a los 2″), se dice cuál. No
se cambia ni el centro ni el radio para que pase.

### Regla 5. La luz con 300 mm 120x

El listón es el del ticket: el factor de cada una de las doce, a un 5 % o menos de la columna «Debería». No hay grado de
libertad: el centro ya lo ha fijado la regla 1. El caso malo es no mover el centro.
Lo rechaza en once de las doce, de NGC 4569 (un 9,8 % de más) a UGC 6132 (un 410 %); en NGC 3031, por poco: ×1,34 frente
a ×1,27, un 5,5 %, y las cifras del ticket van redondeadas. **En IC 342 no distingue** (×11,74 frente a ×11,51, un 2,0 %).
A esas dos las juzgan las reglas 1 y 4.

### Regla 6. Las dos fichas del banco DSO

NGC 1068 y NGC 3031: el brillo del núcleo se mide con el arnés de #560 (media de 30″ alrededor del centro) antes de dar
las fichas por buenas. Listón del arnés: 0,05 mag/″². Aquí el centro del cuadrado también se mueve (7,6 y 5,2″), así que
un salto mayor no es por sí solo un fallo: se repite la medida de las dos fichas alrededor de F, y ese es el que juzga.

## Lo que pide `CODING_STANDARDS.md`

- **Caso malo rechazado:** reglas 1 (3,7″ frente a 2,0″), 4 (25,3 % frente a 5 %) y 5 (con la excepción de IC 342).
- **Potencia en todo el rango libre:** no aplica, ningún parámetro se ajusta. En la regla 1 el caso malo se ha mirado en
  las catorce distancias, no solo en la menor: van de 4,6 a 8,5″, y menos 0,9″ de redondeo todas pasan de 3,7″.
- **Referencia no degenerada:** la referencia de la regla 4 es la misma foto sin quitar estrellas, no una fila juzgada.
- **Grados de libertad y forma frente a amplitud:** no aplica, no hay ajuste. La escala del anclaje se quita aparte.
- **Signo predicho:** al mover el centro, P baja en las 16 filas y el factor de la regla 5 baja en las doce.
- **Alcance:** las catorce y NGC 3313. NGC 147, NGC 918, NGC 2935, UGC 12234, NGC 4856 y NGC 536, y cualquier fuente de
  G > 15,4 fuera de NGC 4026 y NGC 2470, quedan fuera y sin medir.
- **Controles del mismo régimen y control nulo medido:** regla 2 (mismo G y mismos campos) y regla 4 (el catálogo de
  antes). El nulo del anclaje no se supone cero: se divide por la escala medida en cada fila.
- **Juez que no supone la constante:** el radio de 4″ no se barre. La regla 4 mide alrededor de F, sin usarlo.

### Alternativas descartadas

- **Escribir la posición de Gaia.** Dejaría el centro a 0,0″, pero si F fuera una estrella nada lo delataría.
- **Subir el radio de 4″.** A esa distancia también hay estrellas de verdad; el ticket lo deja fuera.
- **Tolerancia de 4″.** Deja pasar el caso malo: una fuente externa en el centro del RC3 puede dar 3,7″.
