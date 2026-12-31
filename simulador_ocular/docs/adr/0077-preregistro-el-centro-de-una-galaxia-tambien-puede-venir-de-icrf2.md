Fecha: 2026-12-31
Estado: medido, NO CUMPLE en todo: UGC 6132 se mueve y NGC 1275 vuelve al centro del RC3. Enmienda posterior a los datos; la aceptó el dueño el 2026-12-31, antes de escribirla
Enmienda a: [ADR 0074](0074-preregistro-el-centro-de-una-galaxia-va-en-su-nucleo.md) (regla 1: admite ICRF2; reglas 1 y 6: una galaxia con ficha no se mueve sin ella; regla 4: cambian sus filas, y un centro que empeora la imagen vuelve al del RC3; regla 5: la que se aparte no cumple; regla 7: el test vigila trece; NGC 2470 sale de las catorce)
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

Lo que **no** se ha medido, y puede fallar: las reglas 4, 5 y 7 con esos dos centros nuevos. En NGC 1275 ya se sabe, por
geometría y sin haber medido, que lo esperable es que falle (ver «Signo predicho»). Lo encontró la revisión de este prerregistro.

## Decisión

F, las distancias, los redondeos y todos los listones son los del 0074. Cambian las fuentes, las fichas, la lista y qué pasa con un centro que empeora la imagen.

### 1. Una tercera fuente en la regla 1

Si ni HyperLEDA ni NED cumplen, **ICRF2** (Ma+ 2009, IERS TN 35; Fey+ 2015, AJ 150, 58; VizieR I/323): la fuente que esté a 15″ o
menos del centro del RC3. Tiene que haber una y solo una. Se redondea a 0,1 s y 1″ y, ya redondeada, tiene que quedar a **2,0″ o
menos de F**. Si no hay ninguna o hay más de una, no cumple; si el servicio no contesta, se repite. Se consulta y se apunta en
las quince, y solo decide en las trece de la lista donde las otras dos no cumplen: las nueve ya corregidas no cambian.

NGC 3313 queda fuera: se apunta lo que salga y no se mueve. Sigue en el caso 4 de la regla 3 del 0074.

**Independencia.** ICRF2 se publicó en 2009 y mide con radio (VLBI); las últimas observaciones de estas tres son de 2008, 1996 y
2008 (VizieR I/323, consultado el 2026-12-31). Gaia empezó a observar en 2014. Los ejes de Gaia se orientan con cuásares del
ICRF, pero la posición de cada fuente la mide Gaia. ICRF2 solo lleva fuentes extragalácticas, y en estas tres coincide con F a 0,00″ sin redondear: ahí F no es una estrella.
Eso vale para estas tres y a esa distancia, no para una que cumpla por los 2,0″. La regla 2 del 0074 sigue sin juzgar.

El texto que se escribe coincide con F redondeada, porque las dos miden el mismo punto. Lo que cambia es de dónde sale.

### 2. Una galaxia con ficha en el banco DSO no se mueve sin su ficha

NGC 3031 cumplirá la regla 1, y NGC 1068 ya la cumplía. Las dos siguen con el centro del RC3 hasta que su ficha se pueda
regenerar y pase la regla 6. El 0074 lo aplicó a NGC 1068 sin tenerlo escrito; aquí queda como regla.

### 3. NGC 2470 sale de la lista

La fuente de G 16,13 que el #924 tomó por su núcleo es una estrella de la Vía Láctea: paralaje de 0,790 ± 0,047 mas (16,7 σ),
RUWE 0,97, y SDSS la clasifica como estrella. El centro de la galaxia está a 9,75″ de ella según SDSS y a 10,0″ según 2MASS. En el
centro de SDSS, a 0,09″, hay otra fuente de Gaia, de G 19,35, a 3,83″ del centro del RC3: dentro de las 4″ de `centroGalaxiaAs`.
**El simulador ya respeta su núcleo**, con 0,17″ de margen, y borrar la estrella es lo correcto: su máscara mide 6,67″ y no llega
al núcleo. Es geometría; con la regla 4 no se ha medido.

Las catorce pasan a ser **trece**. El test vigila trece, y las dos filas de NGC 2470 salen de la regla 4. Los controles del 0074 no
se rehacen. NGC 2470 era uno de los de la regla 3: sin ella, C acierta en 9 de 13 y en 38 de 52 (73 %, listón 85 %), así que
sigue sin juzgar y NGC 3313 sigue en el caso 4.

### Qué se mide

Con UGC 6132 y NGC 1275 movidas. «La rama» es el catálogo del commit 3d4a87f, con nueve corregidas.

- **Regla 4**, en 16 filas: las trece con 80 mm 30x, NGC 4026 con 300 mm 300x y, nuevas, UGC 6132 y NGC 1275 con 300 mm 120x. El
  listón es el del 0074: P < 5 %, con su nula a 1 % o menos. Las filas nuevas se miden también con el catálogo de la rama. Las
  doce filas de las que no se mueven tienen que salir como en la rama, a 0,1 puntos o menos. Tres de ellas no pasan y seguirán
  sin pasar: NGC 1068 (93,8 %), NGC 3031 (82,7 %) e IC 342 (15,6 %). Si alguna de las doce se aparta más, la corrida no vale hasta
  saber por qué, y no se mueve ningún centro.
- **Regla 5**, factor a un 5 % o menos de ×1,00 y ×1,12 con 300 mm 120x. La que se aparte se explica y cuenta como no cumplida.
- **Regla 7**, once filas distintas frente al catálogo de antes, y dos frente al de la rama; solo la posición. El test da once
  verdes y dos rojos, NGC 1068 y NGC 3031. Si alguna vuelve al RC3, las cuentas son las de la tabla de abajo.

### Qué pasa con el centro según lo que salga

Para cada una de las dos, por separado, mirando sus dos filas de la regla 4 (80 y 300 mm). Vale también para NGC 1068 y NGC 3031
cuando tengan ficha.

Primero, la nula: si falla en alguna de las dos filas, con el catálogo de la rama o con el nuevo, la galaxia vuelve al centro del
RC3. Si no:

1. Las dos pasan: se queda movida.
2. Alguna no pasa y en esa misma fila P sube más de 1 punto frente a la rama, el mismo margen que la nula: **vuelve al centro del
   RC3**, aunque en la otra mejore. Cuenta como no corregida y el test la da en rojo.
3. Cualquier otro caso: se queda movida, como IC 342, y consta como no cumplida.

No se toca el radio de 4″ ni la máscara para que pase. Las cuentas de la regla 7, según cuántas vuelvan:

| Vuelven | Filas frente al de antes | Filas frente a la rama | Test: verdes y rojos |
| ------- | ------------------------ | ---------------------- | -------------------- |
| ninguna | 11                       | 2                      | 11 y 2               |
| una     | 10                       | 1                      | 10 y 3               |
| las dos | 9                        | 0                      | 9 y 4                |

**Aunque todo salga bien, el #924 no se cierra:** quedan NGC 1068, NGC 3031 e IC 342. Decide el dueño.

### Qué cambia en el arnés, antes de medir

`scripts/harness_924_centros.js`: `posiciones` consulta ICRF2, y ahí un cono sin fuentes es «ninguna», no un fallo del servicio;
NGC 2470 sale de la regla 4 y entran las dos filas de 300 mm 120x, con el límite de magnitud de la regla 5 (G 15,40).
`scripts/test_galaxias_sin_bt.js` exige trece. `ESPERADOS` queda en dos más las que vuelvan al RC3.

## Lo que pide `CODING_STANDARDS.md`

- **Caso malo rechazado:**
  - ICRF2 sigue en el centro del RC3: a 4,6, 4,8 y 5,2″ de F, y a 3,7″ o más tras el redondeo. Rechazado con 1,7″ de margen.
  - La fuente de ICRF2 es otra y cae ahí por azar: 3414 fuentes en todo el cielo dan 4,5·10⁻⁶ por círculo de 15″. En las quince,
    7·10⁻⁵.
  - Mover el centro y empeorar la imagen: lo rechaza el punto 2 de «Qué pasa con el centro». La regla 5 sola no lo vería.
  - No mover el centro: P = 99,9 y 97,5 % frente a 5 %; ×5,10 y ×1,76 frente a ×1,00 y ×1,12, un 410 y un 57 % de más.
- **Potencia en todo el rango libre, grados de libertad, forma frente a amplitud:** no aplica; no se ajusta nada.
- **Referencia no degenerada:** la del 0074, la misma foto sin quitar estrellas.
- **Signo predicho:**
  - UGC 6132: P baja a 0 % y el factor a ×1,00. No hay otra fuente que toque sus 2″.
  - NGC 1275: **se espera que no pase la regla 4.** Tiene al lado una fuente de G 15,91, a 2,15″ del centro del RC3 y a 6,41″ del
    nuevo: hoy se respeta y pasará a quitarse. Su máscara mide 7,13″ y está a 6,74″ de F, así que tapa el 59 % del círculo de 2″
    del núcleo. Con 80 mm, P baja desde 97,5 % sin llegar al 5 %. Con 300 mm 120x hoy F se ve y se conserva, y P sube: se espera el
    caso 2, y que vuelva al RC3. La otra, de G 18,9, pasa de 5,29 a 3,76″ y se respeta. El factor baja a ×1,12 o algo más.
- **Alcance:** las quince del 0074. Que ICRF2 valga para el resto del catálogo no se mira.
- **Controles del mismo régimen y control nulo medido:** los de la regla 4 del 0074, con las mismas galaxias.
- **Juez que no supone la constante:** no se barre ninguna. La regla 4 mide alrededor de F, no del centro escrito.

### Alternativas descartadas

- **Quitar el corte de 2016 en NED.** Las tres referencias son de VLBI, pero el corte protege también a las otras galaxias, y
  NED puede cambiar mañana su posición preferida por la de Gaia. ICRF2 no cambia.
- **ICRF3.** Es de 2020, posterior a Gaia.
- **Las placas publicadas de 1981 a 1990** (Clements; Argyle y Eldridge). Caen a entre 0,18 y 0,42″ de F y apoyan lo mismo, pero están en
  B1950, y pasarlas a J2000 añade un paso nuestro.
- **Corregir también el centro de NGC 2470.** El simulador ya respeta su núcleo. Es otro cambio, y no lo pide el #924.
- **Recortar la máscara de una estrella vecina para que no tape un núcleo.** Arreglaría NGC 1275, pero cambia el pintado de todas
  las galaxias. Es otro ticket.

## Resultado (2026-12-31)

Medido después de publicar la regla en el ticket (commit 0cb99f7). Salidas en `simulador_ocular/docs/validacion/centros_924.txt`.

| Galaxia  | Equipo      | P con la rama | P con el centro nuevo | Factor de luz |
| -------- | ----------- | ------------- | --------------------- | ------------- |
| UGC 6132 | 80 mm 30x   | 99,9 %        | 0,0 %                 | ×1,000        |
| UGC 6132 | 300 mm 120x | 0,0 %         | 0,0 %                 | ×1,000        |
| NGC 1275 | 80 mm 30x   | 97,5 %        | 62,6 %                | ×1,000        |
| NGC 1275 | 300 mm 120x | 16,5 %        | 62,6 %                | ×1,138        |

- **Regla 1.** ICRF2 cumple en UGC 6132, NGC 1275 y NGC 3031, como ya se sabía. En las otras doce no hay ninguna fuente a 15″.
- **UGC 6132: caso 1, se queda movida.** Pasa las reglas 4 y 5.
- **NGC 1275: caso 2, vuelve al centro del RC3.** Es lo predicho. Con 300 mm perdería 46,1 puntos más de su núcleo que hoy, porque la
  máscara de la estrella de G 15,9 lo tapa. La regla 5 sí la cumplía (×1,138 frente a ×1,12, un 1,6 %): sola no lo habría visto.
- **Controles.** La nula da 0,00 % en las 16 filas con los dos catálogos, y las doce de las que no se mueven no cambian.
- **Regla 7.** Vuelve una: diez filas distintas frente al catálogo de antes y una frente al de la rama, solo la posición. El test da diez
  verdes y tres rojos: NGC 1275, NGC 1068 y NGC 3031.

**Un fallo del arnés, corregido antes de estas cifras.** `--catalogo` no hacía nada: `lib_banco_dso.js` cargaba encima el catálogo del
repo. Las cifras del 0074 valen: en su «antes» las distancias de F al centro son las del RC3, así que el catálogo del repo era aún el
de antes, y su «después» se midió con el del repo ya corregido.

**Queda para el dueño:** NGC 1275 necesita que la máscara de una estrella vecina no tape un núcleo; NGC 1068 y NGC 3031, su ficha.

## Revisión del prerregistro

Un subagente con contexto limpio revisó el commit 3d4a87f y encontró siete huecos, cerrados aquí antes de tocar datos o arnés: la
predicción de NGC 1275 era errónea; no se decía qué pasa con un centro que empeora la imagen; «igual que antes» no decía antes de
qué; la coincidencia con ICRF2 se daba por veredicto; había enmiendas al 0074 sin declarar; el arnés no podía medirlo, y la regla no
constaba en el ticket.

El mismo revisor miró el commit db91c3a: los siete, cerrados, y cuatro nuevos, solo de texto y cerrados con el suyo. Los tres casos se
solapaban y dejaban un vacío; faltaba la cuenta de que vuelvan las dos; faltaban dos enmiendas por declarar, y las doce filas de control
no tenían consecuencia. No hubo tercera revisión: el revisor no la pidió si se copiaba su texto. De «vale también para NGC 1068 y
NGC 3031» preguntó si debía constar; la respuesta es nuestra.
