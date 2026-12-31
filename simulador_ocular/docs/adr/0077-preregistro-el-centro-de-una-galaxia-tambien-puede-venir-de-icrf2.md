Fecha: 2026-12-31
Estado: prerregistro, enmienda posterior a los datos; la aceptó el dueño el 2026-12-31, antes de escribirla
Enmienda a: [ADR 0074](0074-preregistro-el-centro-de-una-galaxia-va-en-su-nucleo.md) (regla 1: admite ICRF2; NGC 2470 sale de las catorce)
Ticket #924. Toca datos: `mapa/datos/posiciones_hyperleda.tsv` y lo que sale de él.

# 0077 · El centro de una galaxia también puede venir de ICRF2, y NGC 2470 sale de la lista

## Contexto

La regla 1 del 0074 no movió a UGC 6132, NGC 1275 ni NGC 3031: HyperLEDA cae a 2,42, 3,42 y 6,34″ del núcleo, y NED, que cae a
0,26, 0,46 y 0,15″, cita referencias de 2016, 2019 y 2017. El corte de 2016 está para no comparar a Gaia consigo misma. Tampoco
movió a NGC 2470, porque lo que hay en su F parece una estrella.

La búsqueda posterior está en [`nucleos-de-cinco-galaxias-posiciones-publicadas.md`](../referencias/nucleos-de-cinco-galaxias-posiciones-publicadas.md).

**Esto se escribe después de ver los datos.** Ya se sabe que:

- ICRF2 pone a las tres a 0,00″ de F, y a 0,26, 0,46 y 0,15″ una vez redondeada. **Que cumplan la regla nueva no prueba nada:**
  la fuente se eligió sabiéndolo.
- Con el centro del RC3, la regla 4 da P = 99,9 % en UGC 6132 y 97,5 % en NGC 1275, y la 5, ×5,10 y ×1,76. Sin contar F, ×1,00
  y ×1,12 (`centros_924.txt`).

Lo que **no** se ha medido, y puede fallar: las reglas 4, 5 y 7 con esos dos centros nuevos.

## Decisión

F, las distancias, los redondeos y todos los listones son los del 0074. Cambian tres cosas.

### 1. Una tercera fuente en la regla 1

Si ni HyperLEDA ni NED cumplen, **ICRF2** (Ma+ 2009, IERS TN 35; Fey+ 2015, AJ 150, 58; VizieR I/323): la fuente que esté a 15″ o
menos del centro del RC3. Tiene que haber una y solo una. Se redondea a 0,1 s y 1″ y, ya redondeada, tiene que quedar a **2,0″ o
menos de F**. Si no hay ninguna o hay más de una, no cumple; si el servicio no contesta, se repite. Se consulta y se apunta en
las quince, y solo decide donde las otras dos no cumplen: las nueve ya corregidas no cambian.

NGC 3313 queda fuera: se apunta lo que salga y no se mueve. Sigue en el caso 4 de la regla 3 del 0074.

**Independencia.** ICRF2 se publicó en 2009 y mide con radio (VLBI); las últimas observaciones de estas tres son de 2008, 1996 y
2008. Gaia empezó a observar en 2014. Los ejes de Gaia se orientan con cuásares del ICRF, pero la posición de cada fuente la mide
Gaia. ICRF2 solo lleva fuentes extragalácticas: si F coincide con una, no es una estrella. Es lo que la regla 2 no pudo juzgar.

El texto que se escribe coincide con F redondeada, porque las dos miden el mismo punto. Lo que cambia es de dónde sale.

### 2. Una galaxia con ficha en el banco DSO no se mueve sin su ficha

NGC 3031 cumplirá la regla 1, y NGC 1068 ya la cumplía. Las dos siguen con el centro del RC3 hasta que su ficha se pueda
regenerar y pase la regla 6. El 0074 lo aplicó a NGC 1068 sin tenerlo escrito; aquí queda como regla.

### 3. NGC 2470 sale de la lista

La fuente de G 16,13 que el #924 tomó por su núcleo es una estrella de la Vía Láctea: paralaje de 0,790 ± 0,047 mas (16,7 σ),
RUWE 0,97, y SDSS la clasifica como estrella. El centro de la galaxia está a 9,75″ de ella según SDSS y a 10,0″ según 2MASS. En el
centro de SDSS, a 0,09″, hay otra fuente de Gaia, de G 19,35, a 3,83″ del centro del RC3: dentro de las 4″ de `centroGalaxiaAs`.
**El simulador ya respeta su núcleo**, con 0,17″ de margen, y borrar la estrella es lo correcto.

Las catorce pasan a ser **trece**. El test vigila trece, y las dos filas de NGC 2470 salen de la regla 4, que queda en 14 filas:
trece con 80 mm 30x y NGC 4026 con 300 mm 300x. Los controles del 0074 no se rehacen.

### Qué se mide

Con UGC 6132 y NGC 1275 movidas:

- **Regla 4**, P < 5 % en las dos con 80 mm 30x, con su nula a 1 % o menos. Las otras doce filas tienen que salir igual que antes.
- **Regla 5**, factor a un 5 % o menos de ×1,00 y ×1,12 con 300 mm 120x. La que se aparte se explica.
- **Regla 7**, once filas distintas frente al catálogo de antes, y dos frente al de la rama; solo la posición. El test da once
  verdes y dos rojos, NGC 1068 y NGC 3031.

**Si algo no cumple:** lo mismo que en el 0074. Consta, el #924 no se cierra y decide el dueño. No se toca ni el centro ni el
radio para que pase.

## Lo que pide `CODING_STANDARDS.md`

- **Caso malo rechazado:**
  - ICRF2 sigue en el centro del RC3: a 4,6, 4,8 y 5,2″ de F, y a 3,7″ o más tras el redondeo. Rechazado con 1,7″ de margen.
  - La fuente de ICRF2 es otra y cae ahí por azar: 3414 fuentes en todo el cielo dan 4,5·10⁻⁶ por círculo de 15″. En las quince,
    7·10⁻⁵.
  - No mover el centro: P = 99,9 y 97,5 % frente a 5 %; ×5,10 y ×1,76 frente a ×1,00 y ×1,12, un 410 y un 57 % de más.
- **Potencia en todo el rango libre, grados de libertad, forma frente a amplitud:** no aplica; no se ajusta nada.
- **Referencia no degenerada:** la del 0074, la misma foto sin quitar estrellas.
- **Signo predicho:** P y el factor bajan en las dos. En UGC 6132, a 0 % y ×1,00. En NGC 1275 hay otras dos fuentes que tocan sus
  2″, de G 15,9 y 19,0. La que quede a más de 4″ del centro nuevo se seguirá quitando y P no bajará a 0, como en IC 342. La que
  quede dentro se respeta y puede dejar el factor por debajo de ×1,12, nunca por encima.
- **Alcance:** las quince del 0074. Que ICRF2 valga para el resto del catálogo no se mira.
- **Controles del mismo régimen y control nulo medido:** los de la regla 4 del 0074, con las mismas galaxias.
- **Juez que no supone la constante:** no se barre ninguna. La regla 4 mide alrededor de F, no del centro escrito.

### Alternativas descartadas

- **Quitar el corte de 2016 en NED.** Las tres referencias son de VLBI, pero el corte protege también a las otras galaxias, y
  NED puede cambiar mañana su posición preferida por la de Gaia. ICRF2 no cambia.
- **ICRF3.** Es de 2020, posterior a Gaia.
- **Las placas de 1981 a 1990** (Clements; Argyle y Eldridge). Caen a entre 0,18 y 0,42″ de F y apoyan lo mismo, pero están en
  B1950, y pasarlas a J2000 añade un paso nuestro.
- **Corregir también el centro de NGC 2470.** Hoy se ve bien. Es otro cambio, y no lo pide el #924.
