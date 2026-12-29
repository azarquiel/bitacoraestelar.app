Fecha: 2026-12-29
Estado: medido (no concluye: fallan el control nulo, el listón y la validación con M104), radio de 4,00″ **aceptado por el dueño** el 2026-12-29, sin validar con galaxias nuevas
Ticket #869. Toca producción: `resources/js/bitacora-ps1.js`.

# 0070 · Prerregistro: el centro de una galaxia no se borra al quitar estrellas

## Contexto

`ps1QuitarEstrellas` borra de la imagen de Pan-STARRS las fuentes de Gaia que el telescopio no alcanza (G mayor que
la magnitud límite, `mlim`), también dentro del objeto. Esa regla llegó con #210 por NGC 6888. Gaia cataloga además el
núcleo de muchas galaxias como si fuera una estrella, y entonces la regla borra el núcleo.

Las cifras de este apartado son del ticket #869 (copia en `simulador_ocular/docs/validacion/869/ticket.txt`). Sus guiones no
se conservan, así que aquí se citan y se vuelven a medir con `scripts/harness_869_nucleo.js`, que escribe en esa carpeta:

- A 300 mm, 300× y SQM 21,5 (mlim 15,77), los 2″ centrales pierden el 79 % de su luz en M104, el 66 % en M101 y el 27 %
  en M84.
- De 24 galaxias con una fuente débil en el centro, aunque sea más débil que G 20, 11 llegan a G 20 y pierden entre el 9 y el
  85 %; las otras 13, un 3 % como mucho.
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
  (`scripts/lib_parche_produccion.js`). `ref` es el mismo montaje sin `mlim`, que conserva todo lo de la escena. Se
  cuentan los píxeles finitos de `ref`; si `luz(R)` ha perdido uno (el anclaje corta bajo el cielo), vale 0.
- **Anillo de 6 a 20″:** `luz(R) / luz(ref) − 1` entre esos radios. Informa, no juzga.
- **Equipo:** 300 mm, 300×, SQM 21,5, pupila del ojo de 7 mm.
- **Imagen:** HiPS, la que pinta hoy producción (#849). **Estrellas:** Gaia DR4, G ≤ 20, archivo de la ESA.
- **Catálogo:** `simulador_ocular/resources/js/galaxias-datos.js` en `68934ef` (sha256 `8edde4e6…`), 3875 galaxias al norte
  de −30°.

### Muestra con la que se elige R

La del ticket no sirve: solo tiene fuentes a 3″ o menos, y daría 3″ por construcción.

- Las galaxias al norte de −30° se ordenan por `sha256('869|' + nombre + '|' + alt)`. Se cogen las **60 primeras** que
  tengan a 5″ o menos una fuente con mlim < G ≤ 20 y ninguna con G ≤ mlim.
- Quedan fuera las que ya se han visto, con su nombre del catálogo: NGC 4594 (M104), NGC 5457 (M101), NGC 4374 (M84), las
  11 del criterio 3, NGC 605 y NGC 5004. También las que el ticket deja fuera de alcance: NGC 3379, NGC 1068 (M77),
  NGC 253, NGC 3310 e IC 5078. Las otras 13 de la muestra del ticket no tienen fuente con G ≤ 20 a 3″ o menos.
- Se salta, y pasa la siguiente, la galaxia que no tiene imagen en HiPS, la que tiene luz de referencia cero o negativa y
  la que no tiene componente propio en la escena (9 del catálogo: ahí se quita todo con cualquier G y L vale 0 siempre).
- Un fallo de red se reintenta; si persiste, la corrida se para. No se salta la galaxia.

### Cómo se elige R

Rejilla: 0 (la regla de hoy, solo como control) y de 2,00 a 5,00″ cada 0,25″, la mitad del píxel de 0,5″ del parche.
Empieza en 2″ porque lo que se protege son los 2″ centrales.

1. **Tope de coste.** De las galaxias que conservan una fuente débil, las que la tienen por azar no pasan del **5 %**. Se
   mide en todo el catálogo con Gaia DR3 (XMatch del CDS): con el catálogo en su sitio, y desplazado 10′ al norte y 10′ al
   sur (media de los dos). R no puede pasar del mayor valor de la rejilla que lo cumple. No se espera que recorte: con la
   tabla del ticket sale entre el 2,9 y el 4,8 %.
2. **Listón de luz.** Una galaxia **falla** si L(R) ≥ 5 %. R vale si falla **como mucho una** de las juzgadas, con ese R y
   con todos los mayores de la rejilla.
3. **R es el menor valor de la rejilla que cumple los dos, y no pasa de 4,50″.** Si ninguno cumple, o sale mayor, el listón
   consta como no cumplido y decide el dueño del ticket.

**Juzgadas:** las 60 menos las que pierden luz por una fuente lejana. Para quitar una hacen falta las tres cosas: L(5,00″) ≥
5 %, una fuente débil con 5″ < d < `rAs` + 2 y |L nulo| < 5 % (con esa fuente conservada, el centro se recupera). El ticket
deja fuera las fuentes no centrales. Se listan una a una. Cualquier otra que falle con R = 5,00″ cuenta como fallo. Si quedan
menos de 40 juzgadas, se amplía la muestra en el mismo orden hasta tener 40.

El límite de 4,50″ viene de la potencia: cerca de 5″ casi no quedan fuentes más allá de R, y el listón aprobaría siempre.
Con la tabla del ticket, aunque fallara toda galaxia con la fuente más allá de R, la tasa máxima es el 11,2 % a 4,50″ (pasa
el 0,7 % de las veces), el 5,6 % a 4,75″ (pasa el 14 %) y 0 a 5,00″.

### Con qué se valida

No eligen R, y R no se retoca después de verlas. **Si falla M104, M101 o M84, el test sintético, la identidad de
NGC 6888 o más de una de las 11, la regla no se da por buena y decide el dueño del ticket.**

- **Galaxia sintética** de `scripts/test_quitar_estrellas.js`, fuente de G 18,5 a 1″, mlim 15,5: pierde < 5 % (hoy 43 %).
- **M104, M101 y M84**, con su textura publicada: L < 5 % en las tres.
- **Las 11 del ticket** (NGC 7332, UGC 1886, NGC 3861, NGC 4391, NGC 1187, NGC 5899, UGC 4671, NGC 5249, NGC 7223, NGC 7631
  y NGC 2697): L < 5 %. La que no llegue se explica una a una en el PR.
- **NGC 6888** a 457 mm y 100×: parche idéntico píxel a píxel al de hoy.
  El cociente dentro/fuera que pide el ticket (entre 0,67 y 1,5) **ya no se cumple hoy**, medido el 2026-12-29 antes de
  tocar producción: 0,00 con la textura publicada (`scripts/harness_costura_parche.js --publicado --viaA`) y 0,53 con esa
  textura recortada a los 12,728′ con los que se fijó el listón (`--lado 12.728`; entonces dio 0,82). El ADR 0034 agrandó el
  lado a 19,092′ y la escena ya solo cubre el 48,8 % del recorte. No puede juzgar esta regla: con el parche idéntico, el
  cociente es el mismo. Se informa como no cumplido.
- **Una estrella débil a 20″ del centro** se sigue quitando (`scripts/test_quitar_estrellas.js`).
- **Con 80 y 600 mm**, a 300× y SQM 21,5, se repite L en la muestra de 60 con el R elegido. Informa, no juzga.

## Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado.** *La regla de hoy (R = 0).* En el ticket fallan las 11 que tienen una fuente con G ≤ 20 a 3″ o
  menos. Aunque solo fallara el 46 %, que fallen una o ninguna de 60 tiene probabilidad 5·10⁻¹⁵, y de 40, 7·10⁻¹⁰. *Un R
  demasiado grande:* lo corta el final de la rejilla, no el tope de coste. Con la densidad del ticket (60 de 3233 a 5″), a 20″
  el azar solo ya alcanza al 26 % del catálogo.
- **Potencia en todo el rango libre.** Hay potencia hasta 4,50″ y por eso R no puede pasar de ahí. Con 60 juzgadas el listón
  rechaza con el 95 % de probabilidad un R que deje fallando al 7,7 % de las galaxias o más; con 55, al 8,3 %; con 40, al
  11,3 %. El caso malo de 4,50″ (11,2 %) pasa el 0,7 % de las veces con 60 juzgadas y el 5,1 % con 40. Un R que deje al 2 %
  pasa el 66 % de las veces con 60. El error va en los dos sentidos: un R algo mayor de lo necesario, o uno que deja
  fallando hasta al 7,7 % de las galaxias. De las 11 del ticket, a R = 2,5″ quedarían fallando al menos UGC 4671, NGC 7223
  y NGC 2697 (27 %): con 60 juzgadas, esa tasa no pasa casi nunca (1·10⁻⁷).
- **Referencia no degenerada.** L divide por la misma galaxia sin borrar nada, no por otra juzgada. El mínimo es 40.
- **Grados de libertad.** Un parámetro, R, elegido con la muestra nueva y comprobado con las 14 del ticket.
- **Forma y amplitud.** El anclaje reparte la luz del catálogo entre lo que queda, así que L mezcla lo borrado y el cambio
  de nivel. Los separa el control nulo.
- **Control nulo, medido.** En las mismas 60, por el mismo camino de código que la regla y cambiando solo la condición, se
  conservan todas las fuentes cuya máscara toca los 2″ centrales (d < `rAs` + 2) y se quitan las demás: lo que cambie el
  centro es solo el anclaje. Se escribe en el mismo fichero. Si
  |L nulo| llega al 5 % en más de una juzgada, el listón no mide el núcleo y la corrida no concluye.
- **Signo predicho.** *La máscara borra el núcleo* (la hipótesis): L > 0 con R = 0, L no sube al crecer R, y el anillo de 6
  a 20″, que hoy sale más brillante, vuelve hacia la referencia. *Lo hace el anclaje:* L < 0, porque la luz quitada se
  reparte y el centro sube; no puede explicar una pérdida. *El centro del catálogo está mal puesto:* L seguiría alta con
  R = 5″.
- **Predicción.** Con R = 0 fallan entre 35 y 58 de 60: unas 32 solo por las que tienen la fuente a 3″ o menos (679 de
  1259), más parte de las de 3 a 5″. R sale entre 3,00 y 4,50″. UGC 4671 está a 3,0″ redondeados: con
  R = 3,00″ podría fallar.
- **Alcance.** Fuera, como en el ticket: fuentes no centrales (NGC 3379), galaxias cuya imagen ya trae el centro oscuro
  (M77, NGC 253, NGC 3310) y el anclaje que cuenta como suya una estrella brillante (IC 5078). Fuera también las 9 galaxias
  sin componente en la escena. No quedan dos leyes: es la
  misma regla con una excepción más, y no abre issue de deuda.
- **Controles del mismo régimen.** La muestra nueva sale del mismo catálogo, con el mismo equipo y el mismo rango de G que
  las galaxias que se juzgan.
- **Qué es posterior a los datos.** El tope del 5 % y el final de la rejilla se han elegido viendo la tabla de fuentes del
  ticket. Las pérdidas de la muestra nueva no se han medido.

## Revisión del prerregistro

Un revisor con contexto limpio leyó `9bf81d0` antes de medir nada y encontró 14 huecos, tres de los que bloquean: la
exclusión por el resultado sin comprobar la causa, la validación sin regla de parada y el extremo de 5″ sin potencia. Se
cierran todos en `ca2f5e8`.

El mismo revisor leyó `ca2f5e8`: sin huecos que bloqueen. Quedaban cuatro, cerrados antes de medir: el arnés sale con error
si la muestra se queda corta, dos cifras de potencia corregidas y las salidas de NGC 6888 guardadas en
`docs/validacion/869/`. El cuarto es del dueño del ticket: aceptar que el cociente de NGC 6888 no juzgue esta regla.

## Desviaciones

- **Vía del tope de coste** (2026-12-29, escrita antes de ver el resultado). El XMatch del CDS no contestó. Se consulta la
  misma tabla, Gaia DR3, en el archivo de ESA (`gaiadr3.gaia_source`), con los mismos conos de 5″, desplazamientos y
  límites de magnitud. No cambia la regla ni el listón.
- **Origen de las cifras de papel** (después de medir, por la revisión de código). Las potencias y las 9 galaxias sin
  componente se calcularon sin guion. Ahora salen de `scripts/harness_869_nucleo.js papel` (`papel.txt`) y coinciden, salvo
  una: el caso malo de 4,50″ con 40 juzgadas pasa el 5,2 % de las veces, no el 5,1 %. Se juzgaron 60, así que no afecta.

## Resultado

Medido el 2026-12-29. Salidas en `simulador_ocular/docs/validacion/869/`: `azar.txt`, `muestra.txt` y `posthoc.txt`.

**La corrida no concluye y ningún R cumple las dos reglas.** Las 60 galaxias se miden y se juzgan; no se salta ninguna.

| R | 0 (hoy) | 2,00″ | 3,00″ | 3,50″ | 3,75″ | 4,00″ | 4,50″ | 4,75″ | 5,00″ |
|---|---|---|---|---|---|---|---|---|---|
| fallan de 60 (una como mucho) | 37 | 21 | 12 | 7 | 2 | 2 | 2 | 2 | 1 |
| azar / con fuente (5 % como mucho) | – | 3,7 % | 4,2 % | 4,7 % | 4,9 % | 5,2 % | 5,7 % | 5,7 % | 5,9 % |

- **Control nulo: falla.** |L nulo| llega al 5 % en 14 galaxias y solo se admitía una. Va siempre en el mismo sentido (de 0 a
  −17,8 %): el anclaje sube el centro. No inventa pérdidas, pero puede taparlas.
- **Listón de luz: falla.** Solo 5,00″ deja una, y el prerregistro no admite más de 4,50″ porque ahí no hay potencia.
- **Tope de coste: corta en 3,75″.** El prerregistro decía que no se esperaba que recortara.
- **Predicciones.** Con R = 0 fallan 37 (predicho, entre 35 y 58): se cumple. R entre 3,00 y 4,50″: no se cumple.
- **Signo predicho: se cumple a medias.** L > 0 con R = 0, sí. «L no sube al crecer R», no: sube más de un punto entre dos
  radios seguidos en 17 de 60. En tres la pérdida crece de verdad antes de desaparecer: NGC 2275 (de 48,4 a 82,5 %; −5,9 %
  desde 3,75″), ESO 489-35 (de 66,4 a 77,6 %; 0,0 % desde 2,25″) y NGC 3185 (de 53,2 a 56,8 %; −1,0 % desde 3,25″). La causa
  no se ha medido. Conservar solo una parte de las fuentes del centro puede ser peor que no conservar ninguna.
- **Anillo de 6 a 20″.** Vuelve hacia la referencia en 56 de 60 y se aleja en 4, 3,6 puntos como mucho.

### Análisis posterior a los datos

Explica el fallo; no cambia el veredicto.

- Descontando a cada galaxia su control nulo, con 3,75″ fallan las mismas dos, y con R = 0, 38.
- **NGC 4026** pierde el 25,3 %. La fuente de G 16,2 está a 4,9″ del centro del catálogo y a 0,3″ del pico de la imagen: es
  el núcleo, y el centro de la fila está desplazado.
- **NGC 2470** pierde el 44,4 %. Tiene una fuente de G 16,1 a 6,1″, en el pico de la imagen, y otra de G 19,2 a 3,8″. La
  máscara de la primera (más de 6,5″) llega a los 2″ centrales. No se excluye como lejana porque su nulo es −7,0 %.

### Radio provisional: 3,75″

**Se elige después de ver los datos y no queda validado por este prerregistro.** Es el mayor que admite el tope de coste y el
menor del tramo en el que ya solo fallan dos. Se escribe aquí antes de correr la validación, que no lo cambia. Adoptarlo es
decisión del dueño del ticket: sin ella, la rama no se fusiona.

### Validación con 3,75″: falla M104

Una sola corrida, `valida.txt`, con el radio ya en el commit `33734bd`. **La regla no se da por buena.**

| Pieza | Antes | Con 3,75″ | ¿< 5 %? |
|---|---|---|---|
| M104 (NGC 4594) | 78,9 % | 18,7 % | **no** |
| M101 (NGC 5457) | 65,9 % | −7,7 % | sí |
| M84 (NGC 4374) | 27,0 % | −1,1 % | sí |
| Las 11 del ticket | de 8,9 a 84,9 % | de −9,9 a 0,0 % | las 11 |
| Galaxia sintética | 43,2 % | 0,0 % | sí |
| NGC 6888 | – | 0 píxeles distintos de 4 194 304 | idéntico |

- El cociente de NGC 6888 no se mueve: 0,00 con la textura entera y 0,53 recortada, antes y después. Sigue sin cumplirse el
  criterio del ticket, igual que antes de este cambio.
- Con el mismo radio, en la muestra de 60 fallan 4 galaxias con 80 mm y 0 con 600 mm. Informa, no juzga.

**Por qué falla M104** (posterior a los datos, `posthoc.txt`). Tiene fuentes débiles a 3,76 y 3,78″ del centro, justo fuera
del radio. Con 4,00″ perdería −0,8 %. El radio no se retoca después de validar, y 4,00″ pasa del tope de coste (5,2 %).

### Lo que decide el dueño

El radio:

1. **Subir a 4,00″.** Cumplen las 14 galaxias del ticket, M104 con −0,8 % (`posthoc_4.00.txt`, medido después de validar). A
   cambio, el tope de coste elegido en el prerregistro se supera por 0,2 puntos: de 1151 galaxias, unas 60 conservarían una
   fuente por azar.
2. **Dejar 3,75″.** Respeta el tope y M104 se queda en el 18,7 %.
3. **Otra regla que mire el tamaño de la máscara.** Prerregistro y muestra nuevos: estas 60 ya están vistas.

Y aparte, **el criterio de NGC 6888**: aceptar que su cociente no juzgue esta regla. Ya no se cumplía antes del cambio y la
imagen sale idéntica.

### Decisión del dueño (2026-12-29)

- **Radio: 4,00″** (opción 1). Es el que lleva producción. Se eligió por M104 y después de validar, así que ninguna galaxia
  nueva lo confirma. Con él fallan las mismas dos de las 60: NGC 4026 (25,3 %) y NGC 2470 (36,2 %).
- **NGC 6888:** vale como prueba que su imagen salga idéntica. Su cociente no juzga esta regla.

`scripts/harness_869_nucleo.js` sigue en 3,75″ para reproducir `valida.txt` y `posthoc.txt`; con 4,00″, `valida <dir> 4`.
`scripts/test_quitar_estrellas.js` fija el radio.
