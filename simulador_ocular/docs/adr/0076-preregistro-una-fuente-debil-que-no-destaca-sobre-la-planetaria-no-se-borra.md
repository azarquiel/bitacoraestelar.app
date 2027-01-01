Fecha: 2026-12-31
Estado: aceptado como excepción por el dueño el 2026-12-31, **post hoc** (**A y B fallan U1, U2 y U3**; pasan U5, U6 y U7; U4 no concluye). En la rama del #898, sin llegar a producción; lo que falla sigue en #938
Enmienda a: `0075-preregistro-la-central-y-los-nudos-de-una-planetaria-no-se-borran.md` (quita su punto 3, los nudos; siguen la central y el relleno)
Ticket #898. Toca producción: `resources/js/bitacora-ps1.js`. Sucede a la salida 3 de ese ADR.

# 0076 · Prerregistro: una fuente débil que no destaca sobre la planetaria no se borra

## Contexto

La regla del ADR 0075 falla en dos criterios del ticket: el disco de una débil borrada tapa nudos vecinos (148 de 297
pierden más del 10 % de su luz) y queda parcheado por dentro (mordida de hasta 0,16 y tres píxeles negros). Los dos fallos
tienen la misma causa: se borra demasiado. A 100× borra 110 de las 411 fuentes débiles de dentro de las siete planetarias, y
casi todas son gas, no estrellas (`docs/validacion/898/umbral_vistas_0.1.txt`). El 0075 cuenta 148 de 301: aquí faltan cuatro
nudos que caen sobre píxeles sin dato, donde no hay luz que comparar.

Una estrella que apenas añade luz a la nebulosa no se ve. Borrarla hace más daño que dejarla: el hueco es mayor que ella.

El 2026-12-31 el dueño aceptó, sobre la prueba exploratoria
(`docs/referencias/nudos-y-relleno-en-planetarias.md`), el umbral del 10 % y su coste: alguna estrella débil real puede quedar
visible dentro de la nebulosa. Eso cambia el punto 4 de la regla del ticket («estrella débil se borra»).

**También cambia el punto 3 («un nudo se conserva»). El dueño lo aceptó el 2026-12-31, antes de medir.** A no mira si la fuente es un nudo:
si su parte llega al 10 %, la borra. En las siete vistas no borra ninguno de los 301. En las reservadas, si valiera el brillo de
catálogo, borraría 99 de 268 fuentes, casi todas gas; U1 admite perder un 5 % juntas y un 10 % en la peor.

## Decisión propuesta

**Dentro de una planetaria, una fuente más débil que el límite solo se borra si su pico previsto llega al 10 % de la luz de
la nebulosa que tiene alrededor.**

Veredicto de una fuente que cae dentro de una planetaria (clase `PN`), por orden:

1. Sin magnitud límite, o si la fuente no es más débil que ella: se conserva, como hoy.
2. A 4,00″ o menos del centro y dentro del borde: se conserva, como en el 0075.
3. Si su **parte** es menor que 0,10: se conserva.
4. Cualquier otra se borra, con el relleno hacia dentro del 0075.

**Parte** = 10^(11,0 − 0,4 G) / luz local. La luz local es la mediana de la corona de 1,5 a 3″ alrededor de la fuente, menos el
cielo, medida en la imagen antes de borrar nada. Si la corona no tiene píxeles con dato, o no supera al cielo, la fuente se
borra.

- **El 11,0** pasa de G a pico en la imagen de PS1. Es la mediana de 679 estrellas aisladas de los campos de las siete
  planetarias: 11,005, y por objeto de 10,812 a 11,283 (`docs/validacion/898/escala.txt`). Se midió con HiPS. STScI, de donde
  salen las texturas del banco, da la misma luz en las tres planetarias comparadas: 1,014, 1,000 y 0,998
  (`docs/validacion/898/origen.txt`).
- **El 11,0 no mira el color.** G es una banda ancha y la imagen es la g: una estrella roja pone en ella menos luz de la prevista. En
  un campo enrojecido la regla borra de más. Es un fallo conocido, con cifra en U6.
- **No usa ninguna columna del indicador de Gaia.** Funciona igual con cualquier servidor y con las filas del Avance (G < 15).
- **Sin tope de borde.** El 0075 paraba en 26″ porque en las grandes dejaba estrellas falsas. Aquí, en una nebulosa grande y
  débil la luz local es poca, la parte sale alta y la estrella se borra sola. Es lo que juzga U5.
- **Un solo veredicto** para la imagen y la capa: `ps1SeConserva`, que llaman `ps1QuitarEstrellas` y `ps1FuentesEnEscena`. La
  parte se calcula una vez por parche, antes de borrar. También la llama `ps1FotoSinEstrellas`, que solo actúa en galaxias.
- **El halo** queda fuera del borde: la regla no lo toca.
- Del 0075 siguen el centro de 4,00″, el relleno hacia dentro, la central sin atenuar y la planetaria tapada (≥ 0,6) sin dato.

### Dos reglas, en orden fijo

- **A:** el umbral solo, tal como está arriba.
- **B:** el umbral o el nudo del 0075 (`astrometric_params = 3` y `ipd_gof_harmonic_amplitude` > 0,1, borde ≤ 26″). Solo cuenta
  si A falla, según la regla de parada. En NGC 6543 B no puede ayudar: su borde es 27,0″ y ahí B da lo mismo que A.

Con A, la regla deja de necesitar la columna que pide el criterio 3 del ticket. La columna se queda en
`simulador_ocular/gaia_proxy.php` mientras el dueño no retire ese criterio. (Lo retiró el 2027-01-01: ver «Aceptación y
comprobación del código».)

### Relación con otros ADR

- **0075:** si gana A, sustituye su punto 3 (los nudos). Si gana B, lo completa. Su resultado no se toca.
- **0013** (la clase decide qué filas entran, no qué código corre): es la misma divergencia del 0075, solo para `PN`. En NGC 6888
  y las galaxias el código no cambia.

### Alternativas descartadas

- **Conservar todo dentro de una planetaria.** En las seis pequeñas da lo mismo que A. Pero en las grandes y débiles deja todas
  las estrellas del campo: en NGC 6781 se esperan 97,57 (`docs/validacion/898/reserva.txt`). U5 lo rechaza.
- **Bajar el corte de la asimetría y unir los dos indicadores.** Con 0,2 quedan nudos tapados y se toman por nudo 95 de 1663
  estrellas de campo (`docs/validacion/898/explora_corte.txt`).
- **Corregir la escala con el color de cada fuente.** En las estrellas de campo funciona: la dispersión baja de 0,199 a 0,096. Pero
  dentro de la nebulosa solo 262 de 411 fuentes tienen color, y su mediana por objeto va de −0,11 a −0,66: es el color del gas, no
  el de una estrella (`docs/validacion/898/color.txt`).
- **Juzgar cada estrella por su exceso de luz observado.** Sin añadir ninguna estrella, 25 de cada 100 sitios de estas nebulosas
  ya tienen un exceso ≥ 0,55 (`docs/validacion/898/nulo.txt`): el gas parece estrella.

## Prerregistro

### Qué se mide

`node scripts/harness_898_planetarias.js umbral 0.1 <lista>`, 200 mm, SQM 21,0, transmisión 0,9, a 40, 100 y 200×, imagen HiPS y
Gaia DR4 (ESA o ARI). El arnés simula la regla con el código del 0075: pone la marca de «se conserva» a lo que dicta A o B, así
que el centro, los discos y el relleno son los de producción. La salida se guardará en `docs/validacion/898/`, junto a las de las vistas.

**Once planetarias que no se han mirado para esto**, elegidas solo por catálogo y recuentos de Gaia (posición y G), sin abrir su
imagen ni las columnas del indicador (`docs/validacion/898/reserva.txt`):

| Objeto | borde | SB mag/″² | fuentes débiles dentro | de campo, esperadas | borraría A según el catálogo |
|---|---|---|---|---|---|
| NGC 6445 | 16,5″ | 18,2 | 20 | 21,61 | 18 |
| NGC 6751 | 10,2″ | 17,8 | 5 | 4,50 | 2 |
| NGC 6629 | 7,8″ | 16,8 | 9 | 6,84 | 3 |
| NGC 6818 | 23,1″ | 17,0 | 9 | 4,11 | 1 |
| IC 4673 | 7,5″ | 18,3 | 5 | 6,35 | 5 |
| NGC 2440 | 8,1″ | 16,8 | 85 | 0,57 | 13 |
| NGC 7027 | 6,9″ | 16,8 | 46 | 0,43 | 25 |
| NGC 6543 | 27,0″ | 17,1 | 137 | 0,80 | 61 |
| NGC 6804 | 17,4″ | 19,1 | 10 | 9,38 | 10 |
| NGC 6369 | 18,9″ | 18,7 | 3 | 7,76 | 3 |
| NGC 6781 (la débil) | 54,0″ | 20,9 | 88 | 97,57 | 88 |

- **La SB de 16,8 es el tope del catálogo** para las compactas (`MU_MIN_COMPACTA`, en `scripts/gen_nebulosas.py`), no una medida. En
  NGC 6629, 2440 y 7027 la última columna es una cota alta.
- **NGC 7026 no se juzga.** Una estrella de G 9,26 a 29″ la tapa entera, y con 0,6 o más producción deja la planetaria sin dato y la
  pinta con el modelo: ahí la regla no actúa (en la capa de estrellas sí actuaba; corregido
  el 2027-01-01, más abajo). Por lo mismo no se juzga ninguna otra tapada en 0,6 o más. Las once y las tres suplentes
  dan 0,00 (`docs/validacion/898/tapadas.txt`, sin imagen). NGC 7026 estaba en la lista hasta la segunda revisión; no entra otra por ella.
- **Suplentes**, en este orden: NGC 2438, NGC 6905 e IC 1295. Entran solo si a una de las once le falta la imagen o las filas de
  Gaia después de tres intentos separados al menos diez minutos. A NGC 6781 la suple solo IC 1295. Con menos de diez objetos, no
  concluye. Un intento cuenta solo si el servidor contesta a otra de las once: con ESA y ARI caídos para todas, se espera (aclarado el
  2026-12-31, con los dos caídos y nada medido).
- **Uso anterior:** NGC 6543 tiene textura publicada, así que su imagen pudo verse en otros tickets. NGC 6751 y NGC 6629 se
  midieron en el #856, para otra regla (`docs/validacion/856/central69_d200_ley_0069.txt`).
- **Color del campo:** al revisar este prerregistro se pidió a Gaia el BP−RP de las estrellas de fuera de cada objeto, a 60″ o más. Ni
  imagen ni columnas del indicador.
- **Se miden una vez.** No se reajusta nada sobre ellas. El barrido de `f` en ellas, si se corre después, solo informa.

**Fuentes que se juzgan:** las de dentro, a más de 4″ del centro y más débiles que el límite, todas a la vez.

- **Estrella:** `astrometric_params` ≠ 3 y asimetría ≤ 0,2. El resto es «no estrella». Solo lo usa el juez, no la regla A.
- **Imagen ideal:** la misma, borrando solo las estrellas cuya parte, con la escala propia de esa imagen, es ≥ 0,1.
- **Entera:** no estrella que se conserva y mantiene al menos el 0,90 de su luz (1″ de radio) respecto a la ideal.
- **Mordida:** parte de los píxeles del objeto que pierden más del 20 % de su luz respecto a la ideal.
- **Negro:** píxel sin dato en PS1 que queda por debajo de la mitad de la mediana de lo que lo rodea.
- **Punto visible:** estrella conservada que, en la imagen final, sobresale ≥ 0,55 de la luz local. Se le resta el azar: lo mismo,
  medido en los giros de 90, 180 y 270° sin fuente a menos de 2″. No usa G ni la escala. El 0,55 es el contraste más bajo que
  distingue el ojo en las siete vistas, con 400 mm a 400× (`docs/validacion/898/explora_ojo.txt`).
- **Escala propia:** la del 11,0, medida con las estrellas aisladas del campo de cada imagen.
- **Mordida frente a conservar todo:** por objeto, solo informa. Es lo que tapa todo lo borrado, también una estrella bien borrada.

### Listones

A los tres aumentos. En las siete vistas, a 100×:

| | Se exige | A en las vistas | Regla del 0075 | Conservar todo |
|---|---|---|---|---|
| U1 | no estrellas enteras ≥ 0,95 juntas y ≥ 0,90 en la peor (sin la débil; objetos con ≥ 10) | 1,00 / 1,00 | **0,38 / 0,14** | 1,00 / 1,00 |
| U2 | mordida ≤ 0,05 en la peor | 0,0058 | **0,1578** | 0,0097 |
| U3 | ningún píxel negro | 0 | **3** | 0 |
| U4 | solo informa: puntos visibles en las no débiles, con la regla entre conservándolo todo, ≤ 0,5 | no concluye | no concluye | no concluye |
| U5 | lo mismo en NGC 6781, ≤ 0,1 | sin objeto | sin objeto | **1,00** por construcción |
| U6 | escala propia ≤ 11,40 en todos los objetos con ≥ 10 estrellas; por abajo, solo informa | 11,283 | — | — |
| U7 | conservadas que pierden más del 10 % de su luz, ≤ 0,05 | 0,00 de 400 | **0,50 de 297** | 0,00 de 404 |

En negrita, lo que falla. **Mínimos para concluir:** U1, 3 objetos y 100 fuentes; U5, un exceso de 10 puntos visibles
conservándolo todo; U6, 10 objetos; U7, 100 fuentes. Las cifras son de `docs/validacion/898/umbral_vistas_0.1.txt`.

**Antes de medir, el dueño contesta dos preguntas.** Hasta entonces no se corre nada en las reservadas: contestarlas con el resultado
delante sería elegir el listón después.

1. *¿Acepta que A borre un nudo si destaca, contra el punto 3 del ticket?* Si no, A deja de ser candidata y solo se juzga B: se escribe en
   el código si pasa U1, U2, U3, U5, U6 y U7; si no, decide el dueño. B protege los nudos solo en planetarias de borde ≤ 26″: en las
   mayores, como NGC 6543, los borra igual que A.
2. *¿Acepta que U6 no decida por abajo?* Si no, U6 vuelve a pedir 0,40 por los dos lados y no se mide: NGC 6369 (10,07) e IC 4673 (10,15)
   lo fallarían con A y con B. Sigue el código de hoy y decide el dueño, sea cual sea la primera respuesta.

**Respuesta del dueño, 2026-12-31, sin nada medido en las reservadas: sí a las dos.** Se juzgan A y B, y U6 solo decide por arriba.

**Regla de parada.** Si solo se juzga B, valen las mismas normas, sin la línea de A.

- «No concluye» cuenta como fallo, salvo en U4, que solo informa.
- **A pasa U1, U2, U3, U5, U6 y U7:** A se escribe en el código.
- **A falla en alguno de U1, U2, U3 o U7, y B los pasa todos:** B se escribe en el código.
- **Cualquier otro caso:** decide el dueño. No se reajusta ni el 0,10, ni el 11,0, ni ningún listón. Un fallo de A en U5 o U6 lo
  tiene también B, que conserva lo mismo o más.
- Mientras el dueño no acepte, sigue en producción el código de hoy.

**Con la regla ya en el código**, antes de pedir la aceptación:

- **C1.** 0 píxeles distintos y la misma lista para la capa en NGC 6888 y las nueve galaxias del V6 del 0075.
- **C2.** 0 veredictos distintos entre imagen y capa, con todas las fuentes a la vez, en las siete vistas y las reservadas.
- **C3.** El disco de la estrella de G 15,56 de NGC 6720, entre 0,66 y 1,36 a 100 y 200× (el V5 del 0075). A la borra: su parte
  es 2,62.
- **C4.** El código da lo mismo que el arnés: las mismas fuentes borradas en las siete vistas y en las reservadas, ya medidas. En las
  vistas solo hay 4, todas en NGC 6720: no bastan para ver un error en la luz local.

Si falla C1, C2 o C4, el código está mal y se arregla. Si falla C3, decide el dueño.

**Test que lo fija:** `scripts/test_planetarias_fuente_tenue.js`, con una fuente a cada lado del 0,10, una sin luz local y NGC 7662 a
200 mm y 40×.

## Resultado

Medido una sola vez el 2026-12-31, a las 17:02, en las once reservadas (ninguna suplente). Salida íntegra:
`docs/validacion/898/umbral_reservadas_0.1.txt`. **A y B fallan U1, U2 y U3**, y dan lo mismo en las once. Los veredictos son iguales a
40, 100 y 200×. Cifras a 100×, 417 fuentes:

| Listón | A y B | Regla del 0075 | Conservar todo |
|---|---|---|---|
| U1, no estrellas enteras (≥ 0,95 juntas, ≥ 0,90 la peor) | 0,93 y 0,00, **falla** | 0,21 y 0,00, falla | 1,00 y 1,00, pasa |
| U2, mordida (≤ 0,05) | 0,1134, **falla** | 0,6273, falla | 0,0578, falla |
| U3, negros (0) | 23, **falla** | 179, falla | 52, falla |
| U4, puntos visibles (solo informa) | no concluye | no concluye | no concluye |
| U5, estrellas visibles en NGC 6781 (≤ 0,1) | 0,00 de 26,9, pasa | 0,00, pasa | 1,00, falla |
| U6, escala más alta (≤ 11,40) | 11,246, pasa | igual | igual |
| U7, conservadas que pierden > 10 % (≤ 0,05) | 0,01 de 267, pasa | 0,23 de 78, no concluye | 0,01 de 397, pasa |
| Fuentes borradas | 131 | 337 | 0 |

**De dónde sale cada fallo:**

- **U1: NGC 6445.** A borra sus 20 fuentes y no deja entera ninguna de las 15 no estrellas. Las otras tres que cuentan pasan: NGC 2440
  83 de 83, NGC 6543 123 de 123 y NGC 7027 35 de 38.
- **U2: NGC 6445 (0,1134), IC 4673 (0,0656) y NGC 6751 (0,0609).** Las otras ocho quedan en 0,0422 o menos.
- **U3: NGC 7027.** Son píxeles sin dato en PS1. Conservándolo todo salen 52, así que no los causa el borrado: los deja mal el relleno de
  huecos.

**Contra la predicción:** acierta en que los campos rojos fallarían U1 y U2 (NGC 6445 e IC 4673), y en U5, U6 y U7. Falla en NGC 6751,
que tiene la escala normal (11,034), y en U3, que esperaba 0 en los campos de color normal.

**Análisis posterior, no decide nada:**

- En NGC 6445 la escala real es 10,540 y la regla usa 11,0, así que exagera el brillo 2,9 veces. Con la suya, 10 de las 20 fuentes
  borradas tendrían parte menor que 0,10 y se quedarían. La escala no explica NGC 6751 ni los negros.
- B no ayuda en NGC 6445 porque ninguna de las 20 tiene `astrometric_params` = 3 (`scripts/fixtures/gaia/898/gaia_ngc6445.csv`).
- **Ambigüedad del juez:** cinco de esas 20 no traen asimetría, y el juez las cuenta como «no estrella». Contándolas como estrellas, A y B
  siguen fallando los mismos tres listones: U1 0,95 y 0,00, U2 0,1078 y U3 23
  (`docs/validacion/898/umbral_reservadas_0.1_vacias.txt`).

**Regla de parada: «cualquier otro caso», decide el dueño.** Al medir no se escribió ninguna regla en el código ni se reajustó nada; C1 a
C4 se hicieron después de la aceptación (más abajo). Las once ya están vistas: no sirven para juzgar otra regla.

En ninguna sale A con más mordida ni más negros que la regla del 0075.

### Comparación con el código de hoy

Pedida por el dueño el 2026-12-31, después de ver el resultado: informa y no cambia la regla de parada. «Hoy» es `resources/js/bitacora-ps1.js`
de `main` en `08cc180`, juzgado con la misma vara. Salida: `docs/validacion/898/umbral_reservadas_0.1_hoy.txt`. Cifras a 100×:

| | Hoy | A |
|---|---|---|
| Fuentes borradas | 417 de 417 | 131 de 417 |
| U1, no estrellas enteras | 0 de 299, falla | 258 de 299, falla |
| U2, mordida de la peor | 1,0000, falla | 0,1134, falla |
| U3, negros | 780, falla | 23, falla |

| Mordida por objeto | Hoy | A |
|---|---|---|
| NGC 2440 | 1,0000 | 0,0000 |
| NGC 7027 | 1,0000 | 0,0422 |
| NGC 6629 | 0,9409 | 0,0276 |
| NGC 6445 | 0,2593 | 0,1134 |
| NGC 6543 | 0,2427 | 0,0000 |
| IC 4673 | 0,1541 | 0,0656 |
| NGC 6751 | 0,1127 | 0,0609 |
| NGC 6818 | 0,0665 | 0,0000 |
| NGC 6781 | 0,0551 | 0,0125 |
| NGC 6804 | 0,0234 | 0,0008 |
| NGC 6369 | 0,0127 | 0,0029 |

A tiene menos mordida que hoy en las once, a 40, 100 y 200×, y nunca más negros. Los negros de hoy salen en NGC 6543 (451) y NGC 7027 (329).

Lo que esta comparación no dice:

- **No separa las causas.** De hoy a A cambian tres cosas: se protegen los 4,00″ centrales, se aplica el umbral y el relleno va del borde
  hacia dentro.
- **No es la pantalla.** Los jueces miran la foto ya limpia, antes de ajustarla a la magnitud de catálogo y de pasarla por el ocular.

### Aceptación y comprobación del código

El 2026-12-31 el dueño aceptó A como excepción, después de ver el resultado y la comparación con hoy. Es una decisión **post hoc**: A no
cumple U1, U2 ni U3, y aceptarla no la da por validada. Lo que falla (las 20 fuentes de NGC 6445, la mordida de IC 4673 y NGC 6751 y los
huecos de NGC 7027) sigue en #938.

La regla está en `resources/js/bitacora-ps1.js` (`ps1Tenue` y `ps1SeConserva`). Con ella en el código, a 40, 100 y 200×:

| | Resultado | Salida |
|---|---|---|
| C1 | pasa: 0 píxeles distintos y la misma lista en NGC 6888 y las nueve galaxias, contra `main` en `08cc180` | `docs/validacion/898/identidad_regla_a.txt` |
| C2 | pasa: 0 distintos de 755, 755 y 754. Con la lista de otro límite salen 14, 27 y 38 | `docs/validacion/898/codigo_regla_a.txt` |
| C3 | pasa: 1,13 a 100 y 200× | la misma |
| C4 | pasa: 0 distintas de 829, 828 y 825. Borra 136, 135 y 132: 4 en las vistas y el resto en las reservadas | la misma |

- **Lo que C2 no juzga:** 150 fuentes sobre píxeles sin dato y 72, 72 y 73 tapadas por el disco de otra borrada.
- **C3 mira la mitad de dentro del disco,** como el V5 del 0075. La de fuera sale 2,68 y no se juzga: su control nulo llega a 7,52.
- **Planetaria tapada, corregido el 2027-01-01.** Si una estrella de fuera tapa 0,6 o más, la foto va sin dato, pero la capa seguía sin
  pintar las fuentes «que se quedan en la foto»: desaparecían de las dos. Ahora las pinta la capa (`scripts/test_planetarias_fuente_tenue.js`).
  C2 no lo veía: ninguna de las medidas está tapada. C1, C2 y C4, repetidas con el arreglo, dan las mismas salidas. Vale también para los
  restos de supernova, donde ya pasaba en `main` con las más brillantes que el límite.
- **C4 no valida la regla.** El arnés y el código hacen la misma cuenta; solo dice que el código está bien escrito.

La marca de nudo del 0075 se ha quitado del código. Los modos del arnés que la usan (`umbral`, `azar`, `fallos` y `jueces` con marca) solo se
repiten con el código del commit `d63df82`, desde la raíz del repo:

```
git show d63df82:resources/js/bitacora-ps1.js > .tmp/ps1_d63df82.js
PS1_JS="$PWD/.tmp/ps1_d63df82.js" node scripts/harness_898_planetarias.js umbral 0.1 "NGC 6445,NGC 6751,NGC 6629,NGC 6818,IC 4673,NGC 2440,NGC 7027,NGC 6543,NGC 6804,NGC 6369,NGC 6781" > simulador_ocular/docs/validacion/898/umbral_reservadas_0.1.txt
```

**La columna `ipd_gof_harmonic_amplitude` sale del proxy.** Ninguna regla la lee, y traerla obligaba a volver a pedir cada campo guardado. El
2027-01-01 el dueño retiró el criterio 3 del ticket, y `simulador_ocular/gaia_proxy.php` queda como en `main`.

## Puntos de `CODING_STANDARDS.md` § Prerregistros

Cifras del barrido: regla A a 100×, un fichero por valor de `f`, de `docs/validacion/898/umbral_vistas_0.txt` a
`docs/validacion/898/umbral_vistas_2.txt`.

- **Caso malo rechazado:** hay dos, uno por cada lado.
  - *Borrar de más* (regla del 0075): lo rechazan U1, U2, U3 y U7, con las cifras de la tabla.
  - *Borrar de menos* (conservar todo): lo rechaza solo U5, con 1,00 contra 0,1. Borrar una estrella de cada dos lo aprueba U5 con
    probabilidad 0,02 como mucho, y U4 con 0,45 a 0,63: por eso U4 no decide (`docs/validacion/898/potencia.txt`).
  - *Lo que los listones no rechazan:* un umbral más alto. U1, U2, U3 y U7 pasan hasta `f` = 2, y U5 puede aprobar `f` = 0,5 y `f` = 1.
    **Pasar no demuestra que 0,10 sea el valor bueno por arriba.** Solo descarta borrar de más y conservarlo todo.
  - *Escala demasiado alta:* deja estrellas que se ven. Un umbral efectivo de 0,5, casi el 0,55 que distingue el ojo, es una escala de
    11,70, y U6 la rechaza. Su límite, 11,40, es un umbral efectivo de 0,25. La escala demasiado baja borra de más: 10,48 equivale a
    `f` = 0,03, y ahí fallan U1, U2, U3 y U7. Ver el punto siguiente.
- **Potencia en todo el rango libre:** no se ajusta ningún parámetro en las reservadas. Lo que puede variar es la escala, que equivale
  a mover `f`:

  | `f` | U1 juntas / la peor | U2 | U3 | U7 | |
  |---|---|---|---|---|---|
  | 0,02 | 0,74 / 0,33 | 0,1281 | 7 | 0,19 | falla |
  | 0,03 | 0,83 / 0,56 | 0,1113 | 7 | 0,14 | falla |
  | 0,035 | 0,89 / 0,60 | 0,0729 | 5 | 0,10 | falla |
  | 0,04 | 0,96 / 0,92 | 0,0374 | 0 | 0,03 | pasa |
  | 0,05 | 0,99 / 0,95 | 0,0088 | 0 | 0,01 | pasa |
  | 0,10 | 1,00 / 1,00 | 0,0058 | 0 | 0,00 | pasa |
  | 0,25 | 1,00 / 1,00 | 0,0000 | 0 | 0,00 | pasa |

  Los cuatro fallan justo por debajo de 0,04. Por arriba no falla ninguno, ni con `f` = 2: ese lado solo lo vigilan U5 y U6.
- **Potencia de U5** (`docs/validacion/898/potencia.txt`). La escala que se espera en NGC 6781 es 10,54, un pico de 0,35 veces el
  previsto; simulado, 0,3. Con ella U5 concluye con probabilidad 1,00 si la nebulosa junto a las fuentes tiene el brillo de catálogo o
  1 mag más, 0,67 con 2 mag más y 0,14 con 3. Con escala 1 concluye 1,00 hasta 2 mag y 0,87 con 3.
- **Qué umbrales aprueba U5**, si concluye:

  | Luz de NGC 6781 sobre el catálogo | pico / previsto | `f` = 0,10 | 0,25 | 0,5 | 1 |
  |---|---|---|---|---|---|
  | igual | 0,3 o 1 | 1,00 | 1,00 | 1,00 | 1,00 |
  | 1 mag más | 0,3 | 1,00 | 1,00 | 0,90 | 0,46 |
  | 2 mag más | 0,3 | 1,00 | 0,59 | 0,38 | 0,20 |
  | 3 mag más | 0,3 | 0,31 | 0,08 | 0,02 | 0,00 |
  | 1 mag más | 1 | 1,00 | 1,00 | 0,84 | 0,00 |
  | 2 mag más | 1 | 1,00 | 0,71 | 0,14 | 0,00 |
  | 3 mag más | 1 | 0,66 | 0,39 | 0,13 | 0,00 |

  Con el brillo de catálogo se borran las 88 con cualquiera de los cuatro: ahí U5 no pone a prueba el valor.
- **Escala prevista por el color del campo**, sin abrir ninguna imagen (`docs/validacion/898/color.txt`):

  | | BP−RP | escala |
  |---|---|---|
  | NGC 6369 | 3,16 | 10,07 |
  | IC 4673 | 3,02 | 10,15 |
  | NGC 6445 | 2,46 | 10,45 |
  | NGC 6781 | 2,28 | 10,54 |
  | NGC 7027 y 6629 | 1,93 a 1,98 | 10,69 a 10,71 |
  | Las otras cinco | 1,21 a 1,77 | 10,79 a 11,02 |

  En las vistas la medida se aparta de esta cuenta entre −0,13 y +0,28. La conversión es la de Riello et al. 2021 a la g de SDSS, no a la
  de PS1, y por encima de BP−RP ≈ 3 extrapola.
- **Referencia no degenerada:** los mínimos de la tabla. En U1 se esperan tres objetos con diez o más no estrellas (NGC 2440, 7027 y
  6543: 268 fuentes, 1,80 de campo). **Es justo el mínimo:** si a uno le falta la imagen o Gaia, U1 no concluye, y ningún suplente lo
  arregla (NGC 2438 tiene 12 fuentes y 12,20 de campo). U5 juzga un solo objeto: no dice nada de otras nebulosas débiles, y así se escribirá.
- **Grados de libertad:** ninguno ajustado en las reservadas. El 0,10 y el 11,0 vienen de las siete vistas.
- **Forma y amplitud:** los jueces comparan la imagen con ella misma, antes de anclar el parche al brillo del catálogo. U1, U2 y U7 son
  cocientes de luz del mismo sitio. La amplitud, que es la escala de G a pico, se juzga aparte en U6.
- **Signo predicho:**

  | Hipótesis | U1 | U2 | U3 | U5 | U6, la más alta | U7 |
  |---|---|---|---|---|---|---|
  | El gas junto a las fuentes brilla más que la media de catálogo, como en las vistas (75 borradas previstas, 4 de verdad) | ≥ 0,95 | baja, ≤ 0,05 | 0 | ≈ 0 | igual | ≈ 0 |
  | En las reservadas vale el brillo de catálogo | 0,63: borra 99 de 268 | sube | sube | ≈ 0 | igual | sube |
  | La escala real es menor que 11,0 | baja | sube | sube | ≈ 0 | baja | sube |
  | La escala real es mayor que 11,0 | igual | igual | igual | sube | sube | igual |

  La predicción es la primera fila en los campos de color normal y la tercera en los rojos. U6 pasará: la más alta prevista es 11,02, y
  11,30 con el mayor desvío visto. Riesgos:
  - *NGC 7027:* con el brillo de catálogo perdería 25 de 46 (U1).
  - *IC 4673, NGC 6369 y NGC 6445:* A borrará estrellas cuya parte de verdad es solo 0,012 a 0,014 en las dos primeras y 0,028 en la
    tercera. La ideal no las borra, así que U2 puede fallar, sobre todo en IC 4673 y NGC 6445: NGC 6369 solo tiene tres fuentes. Sería un
    fallo de la regla, no del juez.
- **Alcance:** solo planetarias, 200 mm e imagen HiPS. Quedan dos leyes de borrado (con umbral en planetarias; sin él en el resto) y
  dos de relleno. La deuda de las cuatro está en el #918. No se juzga el centro de 2″ (V1 del 0075): la regla no lo cambia.
- **Controles del mismo régimen:** las reservadas son del mismo tipo que las vistas: diez con SB de 16,8 a 19,1, más una débil. Las
  vistas tienen de 16,8 a 17,6. NGC 6445, 6751, 6629, 6818, IC 4673, NGC 6804 y 6369 añaden el campo denso que faltaba. **El color del
  campo no es el mismo:** BP−RP de 1,10 a 1,64 en las vistas y hasta 3,16 en las reservadas. Por eso U6 no decide por abajo.
- **Juez que no supone la constante:** U3, U5 y la escala de U6 no usan el 0,10. U1, U2 y U7 comparan con la imagen ideal, que sí borra
  las estrellas de parte ≥ 0,1. No decide el barrido: los valores de 0,04 a 2 pasan con ese juez fijo. **Punto ciego:** lo que tapa el
  disco de una estrella bien borrada falta igual en la ideal, y esos tres no lo cuentan. Importa en los campos densos (NGC 6629, 6445 e
  IC 4673). Por eso la salida trae la mordida frente a conservar todo, que solo informa.
- **Control nulo medido:** el azar de los puntos visibles se mide en la misma imagen, en sitios sin fuente. En las vistas, 0,25 de 229
  sitios sin estrella llegan a 0,55, de 0,00 en NGC 7662 a 0,96 en NGC 6210 (`docs/validacion/898/nulo.txt`). Para la mordida y los negros
  el nulo es conservar todo: 0,0097 y 0.
- **Qué es posterior a los datos:**
  - El 0,10: se eligió con las siete planetarias a la vista. Lo aceptó el dueño el 2026-12-31. Su única razón independiente es que
    queda 5 veces por debajo del contraste más bajo que distingue el ojo (0,55).
  - El 11,0 y todos los listones, U7 incluido, puestos conociendo la tabla de las vistas.
  - El 0,40 de U6: salió del lado de abajo, donde el barrido de las vistas empieza a fallar. Por arriba no falla nada, y su razón es la
    del caso malo: deja el umbral efectivo en 0,25, menos de la mitad de lo que distingue el ojo.
  - **Que U6 no decida por abajo.** Antes pedía estar a 0,40 de 11,0 por los dos lados. El color de los campos reservados dice que NGC 6369
    e IC 4673 no llegarían a 10,60, y eso habría parado la regla sin mirar una imagen. Por abajo la regla borra de más, y eso ya lo miden
    U1, U2, U3 y U7 en la propia imagen. El dueño lo aceptó el 2026-12-31, antes de medir.
  - Que U4 solo informe: se decidió al ver su potencia, antes de mirar ninguna reservada.

## Revisión del prerregistro

**Primera:** subagente con contexto limpio sobre `1241877`, 2026-12-31. Cinco huecos, cerrados antes de medir nada en las reservadas:

1. U6 iba a fallar por el color de las estrellas del campo, no por la regla: ahora solo decide por arriba.
2. Ningún juez veía lo que tapa una estrella bien borrada: declarado, y la salida lo informa por objeto.
3. U5 puede aprobar `f` = 0,5 y `f` = 1: calculado y declarado.
4. A cambia el punto 3 del ticket sin decirlo: declarado, y aceptado por el dueño antes de medir.
5. C4 solo comparaba 4 fuentes borradas: ahora también las reservadas.

**Segunda:** otro subagente con contexto limpio sobre `d28d5f4`, 2026-12-31, porque el primer hueco cambió un listón. Tres huecos,
cerrados también antes de medir. No cambian ni las reglas ni los valores de los listones:

1. NGC 7026 está tapada entera y habría hecho fallar U1 con cualquier regla: sale de la lista, con la norma escrita.
2. Las dos respuestas del dueño no tenían fecha ni consecuencia: van antes de medir, y está escrito qué pasa con cada «no».
3. U6 se había quedado sin caso malo por arriba: calculado.

**Al cerrarlos** se vio que el azar de `potencia` se repetía cada 10 466 números. Con el generador corregido, las probabilidades de U4 y U5
se rehicieron. Lo que decide cada listón no cambia.

**Comprobación del cierre:** el mismo subagente, sobre `3696354`, 2026-12-31. Da los tres huecos por cerrados y el generador por bueno.
Pidió tres retoques de texto, ya hechos: qué nudos no protege B, qué normas rigen si solo se juzga B y una cifra vieja del 0075. No pide
otra revisión.
