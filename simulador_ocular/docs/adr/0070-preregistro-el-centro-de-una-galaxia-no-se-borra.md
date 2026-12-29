Fecha: 2026-12-29
Estado: prerregistro, sin correr
Ticket #869. Toca producción: `resources/js/bitacora-ps1.js`.

# 0070 · Prerregistro: el centro de una galaxia no se borra al quitar estrellas

## Contexto

`ps1QuitarEstrellas` borra de la imagen de Pan-STARRS las fuentes de Gaia que el telescopio no alcanza (G mayor que
la magnitud límite, `mlim`), también dentro del objeto. Esa regla llegó con #210 por NGC 6888. Gaia cataloga además el
núcleo de muchas galaxias como si fuera una estrella, y entonces la regla borra el núcleo.

Las cifras de este apartado son del ticket #869. Sus guiones no se conservan, así que aquí se citan y se vuelven a medir
con `scripts/harness_869_nucleo.js`, que escribe en `simulador_ocular/docs/validacion/869/`:

- A 300 mm, 300× y SQM 21,5 (mlim 15,77), los 2″ centrales pierden el 79 % de su luz en M104, el 66 % en M101 y el 27 %
  en M84.
- De 24 galaxias con una fuente débil a 3″ o menos, 11 pierden entre el 9 y el 85 %; las otras 13, un 3 % como mucho.
- Galaxias de las 3233 del catálogo de entonces con una fuente débil (mlim < G ≤ 20) dentro de cada distancia, y las que
  la tendrían por azar:

  | distancia | 1″ | 2″ | 3″ | 4″ | 5″ |
  |---|---|---|---|---|---|
  | con fuente | 118 | 396 | 679 | 976 | 1259 |
  | por azar | 4 | 12 | 20 | 41 | 60 |
  | azar / con fuente | 3,4 % | 3,0 % | 2,9 % | 4,2 % | 4,8 % |

La tabla no tiene codo: el número de galaxias crece igual de 2 a 5″. Contar fuentes no dice dónde acaba el centro, así
que el radio se elige por la luz que se pierde.

## Decisión propuesta

**Una fuente débil que está a R segundos de arco o menos del centro de una galaxia no se quita: se queda en la imagen, y
la capa de estrellas no la pinta otra vez.**

- **Distancia:** circular, en ″ del cielo, entre la fuente y el centro del componente de la escena (`cx`, `cy` de
  `ps1EscenaEnParche`). No es el radio elíptico: el error de posición del catálogo no sigue la elipse.
- **Galaxia:** fila del catálogo sin clase (`!clase`), más las de `PS1_PROTECCION_SIN_MODELO`, que hoy es solo la galaxia
  NGC 7335. Las nebulosas y los cúmulos con nebulosa (clases PN, SNR, HII, EmN, RfN y Cl+N) no entran, y en ellos no
  cambia ni un píxel.
- **Galaxias compañeras:** cada galaxia de la escena protege su propio centro.
- **Un solo veredicto:** lo comparten `ps1QuitarEstrellas` y `ps1FuentesEnEscena`, para que ninguna fuente se pinte dos
  veces ni se quede sin pintar.
- **R es un solo número**, igual para todos los equipos, y es lo único que se ajusta.

### Alternativas descartadas en el papel

- **Radio según la máscara** (proteger si la máscara de la fuente toca los 2″ centrales, `d < rAs + 2`). Cumple el
  listón por construcción, pero la máscara crece con el brillo: con 80 mm y mlim cerca de 13, `rAs` vale 17″ y se
  conservaría una estrella de verdad a 19″ del centro.
- **Recortar la máscara en los 2″ centrales.** Deja el pico y borra el bulbo de alrededor: con la fuente de M104 (G 16,2,
  `rAs` 6,5″) queda un punto dentro de un disco plano.

## Prerregistro

### Qué se mide

- **Pérdida L(R):** `1 − luz(R) / luz(ref)`. `luz` es la media de los píxeles finitos con el centro a 2″ o menos del
  centro de la galaxia, en `parche.datos` de `montar(F, gal, estrellas, catalogo, mlim)`
  (`scripts/lib_parche_produccion.js`). `ref` es el mismo montaje sin `mlim`, que conserva todo.
- **Equipo:** 300 mm, 300×, SQM 21,5, pupila del ojo de 7 mm.
- **Imagen:** HiPS, la que pinta hoy producción (#849). **Estrellas:** Gaia DR4, G ≤ 20, archivo de la ESA.
- **Catálogo:** `simulador_ocular/resources/js/galaxias-datos.js` en `68934ef` (sha256 `8edde4e6…`), 3875 galaxias al norte
  de −30°.

### Muestra con la que se elige R

La del ticket no sirve: solo tiene fuentes a 3″ o menos, y daría 3″ por construcción.

- Las galaxias al norte de −30° se ordenan por `sha256('869|' + nombre + '|' + alt)`. Se cogen las **60 primeras** que
  tengan a 5″ o menos una fuente con mlim < G ≤ 20 y ninguna con G ≤ mlim.
- Quedan fuera las que ya se han visto: M104, M101, M84, las 11 del criterio 3, NGC 605, NGC 5004 y NGC 3379. El ticket
  no nombra las otras 13 de su muestra. Si cae alguna, casi no influye: perdían un 3 % como mucho.
- Si HiPS no tiene imagen, o la luz de referencia no es positiva, pasa la siguiente. Un fallo de red se reintenta.

### Cómo se elige R

Rejilla: 0 (la regla de hoy, solo como control) y de 2,00 a 5,00″ cada 0,25″, la mitad del píxel de 0,5″ del parche.
Empieza en 2″ porque lo que se protege son los 2″ centrales.

1. **Tope de coste.** De las galaxias que conservan una fuente débil, las que la tienen por azar no pasan del **5 %**. Se
   mide en todo el catálogo con Gaia DR3 (XMatch del CDS): con el catálogo en su sitio, y desplazado 10′ al norte y 10′ al
   sur (media de los dos). R no puede pasar del mayor valor de la rejilla que lo cumple.
2. **Listón de luz.** Una galaxia **falla** si L(R) ≥ 5 %. R vale si falla **como mucho una** de las juzgadas.
3. **R es el menor valor de la rejilla que cumple los dos.** Si ninguno cumple, se toma el del tope, el listón consta como
   no cumplido y decide el dueño del ticket.

**Juzgadas:** las 60 menos las que siguen fallando con R = 5,00″. Esas pierden luz por una fuente a más de 5″, que no es
central, y el ticket deja fuera las fuentes no centrales. Se listan una a una. Si quedan menos de 40 juzgadas, se amplía la
muestra en el mismo orden hasta tener 40.

Con R = 5,00″ el listón se cumple por esa definición, así que ese extremo no demuestra nada. Si R sale 5,00″, se escribe que
la curva no ha cerrado.

### Con qué se valida

No eligen R, y R no se retoca después de verlas:

- **M104, M101 y M84**, con su textura publicada: L < 5 % en las tres.
- **Las 11 del ticket** (NGC 7332, UGC 1886, NGC 3861, NGC 4391, NGC 1187, NGC 5899, UGC 4671, NGC 5249, NGC 7223, NGC 7631
  y NGC 2697): L < 5 %. La que no llegue se explica una a una en el PR.
- **NGC 6888** a 457 mm y 100×: cociente dentro/fuera entre 0,67 y 1,5 con su textura publicada, y el parche idéntico píxel
  a píxel al de hoy.
- **Una estrella débil a 20″ del centro** se sigue quitando (`scripts/test_quitar_estrellas.js`).
- **Con 80 y 600 mm** se repite L en la muestra de 60 con el R elegido. Informa, no juzga.

## Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado.** *La regla de hoy (R = 0).* En el ticket fallan 11 de 24 (46 %). Con esa tasa, que fallen una o
  ninguna de 60 tiene probabilidad 5·10⁻¹⁵, y de 40, 7·10⁻¹⁰. *Un R demasiado grande:* con la densidad del ticket (60 de
  3233 a 5″), a 20″ el azar solo ya alcanza al 26 % del catálogo.
- **Potencia en todo el rango libre.** El listón es el mismo en los 13 valores de la rejilla. Con 60 juzgadas rechaza con
  el 95 % de probabilidad un R que deje fallando al 7,7 % de las galaxias o más; con 55, al 8,3 %; con 40, al 11,3 %. Un R
  que deje al 2 % pasa el 66 % de las veces con 60. El error va hacia un R algo mayor, y lo limita el tope de coste. De las
  24 del ticket, a R = 2,5″ quedarían fallando al menos UGC 4671, NGC 7223 y NGC 2697 (12,5 %): con 60 juzgadas, esa tasa
  pasa el 0,3 % de las veces.
- **Referencia no degenerada.** L divide por la misma galaxia sin borrar nada, no por otra juzgada. El mínimo es 40.
- **Grados de libertad.** Un parámetro, R, elegido con la muestra nueva y comprobado con las 14 del ticket.
- **Forma y amplitud.** El anclaje reparte la luz del catálogo entre lo que queda, así que L mezcla lo borrado y el cambio
  de nivel. Los separa el control nulo.
- **Control nulo, medido.** En las mismas 60, se conservan todas las fuentes cuya máscara toca los 2″ centrales
  (d < `rAs` + 2) y se quitan las demás: lo que cambie el centro es solo el anclaje. Se escribe en el mismo fichero. Si
  |L nulo| llega al 5 % en más de una juzgada, el listón no mide el núcleo y la corrida no concluye.
- **Signo predicho.** *La máscara borra el núcleo* (la hipótesis): L > 0 con R = 0, L no sube al crecer R, y el anillo de 6
  a 20″, que hoy sale más brillante, vuelve hacia la referencia. *Lo hace el anclaje:* L < 0, porque la luz quitada se
  reparte y el centro sube; no puede explicar una pérdida. *El centro del catálogo está mal puesto:* L seguiría alta con
  R = 5″.
- **Predicción.** Con R = 0 fallan entre 12 y 35 de 60. R sale entre 3,00 y 4,50″. UGC 4671 está a 3,0″ redondeados: con
  R = 3,00″ podría fallar.
- **Alcance.** Fuera, como en el ticket: fuentes no centrales (NGC 3379), galaxias cuya imagen ya trae el centro oscuro
  (M77, NGC 253, NGC 3310) y el anclaje que cuenta como suya una estrella brillante (IC 5078). No quedan dos leyes: es la
  misma regla con una excepción más, y no abre issue de deuda.
- **Controles del mismo régimen.** La muestra nueva sale del mismo catálogo, con el mismo equipo y el mismo rango de G que
  las galaxias que se juzgan.
- **Qué es posterior a los datos.** El tope del 5 % y el final de la rejilla se han elegido viendo la tabla de fuentes del
  ticket. Las pérdidas de la muestra nueva no se han medido.
