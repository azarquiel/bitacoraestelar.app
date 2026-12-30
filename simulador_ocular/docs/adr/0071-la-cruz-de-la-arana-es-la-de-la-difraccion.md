Fecha: 2026-12-30
Estado: medido (cumple los ocho listones; L882-8, dentro del disco, es de una enmienda post hoc del 30-12-2026); pendiente del juicio del dueño en producción
Ticket #882. Toca producción: `resources/js/bitacora-gaia-render.js`.
Enmienda a: `0043-la-capa-de-estrellas-es-perceptual.md` (P4: la cruz de la araña deja de contar como luz de la capa de estrellas al pasar a pantalla) y `0061-la-capa-de-estrellas-se-rasteriza-por-area.md` (enmienda #808: la luz, el largo y el ancho de las espigas; dónde se centran no cambia)
Nota (2026-12-30): donde este ADR cita el 0007 contra tener dos leyes, vale `0072-el-reflejo-solo-se-compensa-donde-la-pantalla-de-la-norma-lo-pide.md` (#857).

# 0071 · La cruz de la araña es la de la difracción

## Contexto

Los cuatro brazos que sujetan el secundario (la araña) desvían parte de la luz de la estrella y forman una cruz. En el cielo
esa cruz mide siempre lo mismo: con brazos de 1 mm su primer mínimo está a 114″ de la estrella. Por eso en el ocular crece con
el aumento. La ley está en `simulador_ocular/docs/referencias/espigas-de-la-arana.md`, § 6.

El simulador da el largo en píxeles de lienzo, según el brillo y sin mirar el aumento. Medido en `main` (`24db396`,
`cruz_882_antes.txt`; el guion que lo mide está desde `0c4ff99`, con ese mismo render), con 200 mm f/6, 720 px y AFOV 68°:

| | 22× | 30× | 48× | 100× | 200× |
|---|---|---|---|---|---|
| Primer mínimo, g 2 (″) | 1644 | 1196 | 747 | 359 | 179 |
| Primer mínimo, g 6 (″) | 257 | 187 | 117 | 56 | 28 |
| Primer mínimo, g 8 (″) | 101 | 74 | 46 | 22 | 11 |
| Luz de la cruz / la del modelo, g 2 | 1,19 | 0,78 | 0,30 | 0,07 | 0,02 |
| Luz de la cruz / la del modelo, g 6 | 3,09 | 2,01 | 0,79 | 0,18 | 0,05 |
| Luz de la cruz / la del modelo, g 8 | 2,79 | 1,82 | 0,71 | 0,16 | 0,04 |

Los mínimos son los de la tabla «Hoy» del ticket, medidos allí con otro guion: el medidor es de fiar.

## Decisión propuesta

**1. La cruz se calcula con la ley de una rendija, en segundos de arco, y pasa a píxeles con la escala del campo real.**

- **Luz por píxel.** `px` es el lado del píxel en ″ (`arcmin · 60 / SIZE`) y `paso = px · w / λ`. Cada trazo se ancla a
  un vértice de píxel (#808) y ocupa `m = max(1, SIZE / 720)` filas a cada lado, la última con la fracción que le toque: con
  720 px, las dos filas que tocan el vértice. El píxel `i` de una espiga lleva en cada fila, en cielos de SQM 21 por píxel,
  `10^(0,4·(21 − g)) / px² · fracción / 2 · paso / (2·m) · sinc²((i + 0,5) · paso)`, con el sinc² promediado en una banda de
  100 nm. Se evalúa una vez por píxel, en su centro. `g` es la magnitud con la que el plan pinta la estrella, la V de `magVGaia`: SQM
  es un brillo en V. Sin color en el catálogo es la G; con BP−RP 2, una G de 2,00 es una V de 2,75.
- **Por qué el ancho sigue al lienzo.** El simulador pinta Gaia hasta en 1440 px (`PROC_MAX_GAIA`). Con dos filas fijas, la cruz
  sería allí la mitad de ancha y el doble de viva, y la de g 8 se vería a 100× (`cruz_882_grande.txt`).
- **Fracción:** `8·w / (π·(Def + d))`. `Def = min(D, pupila del ojo · aumentos)` es el espejo cuya luz llega al ojo.
- **Grosor del brazo: 1 mm, constante.** Los brazos comerciales van de 0,5 a 2 mm y la ficha del equipo no lo guarda.
  **Secundario: `d` = 0,25 · D**; entre 0,20 y 0,33 la luz va de 1,05 a 0,93 veces la elegida (`cruz_882_prediccion.txt`).
  **`λ`** = 555 nm, el máximo de la visión diurna.
- **Corte: 0,02 cielos por píxel.** La espiga acaba donde su envolvente en `i · paso` baja de ahí; el primer píxel, solo si su luz lo pasa. En pantalla son entre 0,36 niveles (22×) y 0,02 (200×).
  Sustituye a la magnitud máxima, al largo de referencia, al tope de largo, a la intensidad y a los lóbulos. No se ajusta con
  los datos. Al quitar la magnitud máxima, también llevan cruz estrellas de g 10 o más; a esa magnitud no se ve (abajo, g 11).

**2. La cruz es luz extensa: en pantalla pierde brillo con la pupila de salida, como el cielo y los objetos difusos.** El ADR
`simulador_ocular/docs/adr/0043-la-capa-de-estrellas-es-perceptual.md` (P4) exime de esa pérdida a la fuente puntual, no a la
luz extendida, y la cruz se extiende por minutos de arco. P4 exime de hecho a toda la capa de estrellas,
que hoy incluye la cruz: por eso este ADR lo enmienda. La aureola del disco también es luz extendida y sigue como hasta ahora:
es parte del disco, que el ticket deja fuera (#810).

- **La capa** guarda la luz entera de la cruz aparte de los discos: `capa.cruz`, en cielos de SQM 21 y por canal. Solo existe si
  alguna estrella la lleva.
- **`pintarFot`** la suma a la luminancia del cielo y del difuso (*y, desde la enmienda L882-8, a la de la estrella*), en los píxeles donde hay cruz, canal a canal. Le aplica el mismo
  oscurecimiento por pupila de salida y la misma transmisión que al cielo. **No le aplica ni umbral de visibilidad ni realce.** La
  niebla, el globular y el parche de PS1 de esos píxeles conservan su umbral y su realce. Lo único que cambia es el hueco que les queda
  hasta el blanco, porque la cruz ya ocupa parte: se nota más cuanto más viva es la cruz. No hay constante nueva.
- **Las unidades** son siempre cielos de SQM 21 (`Fref`), no el cielo de la escena: con un cielo contaminado, la estrella manda la misma luz.
- **El color** se aplica a la luz, no al nivel: el canal `c` lleva la luz de la ley por el color de la estrella en ese canal,
  descodificado de sRGB. El canal más vivo lleva la luz de la ley. Es el tinte de la estrella; el color propio de la difracción, que cambia
  a lo largo de la espiga, queda fuera de alcance en el ticket.

**3. Una sola ley.** Se borra la cruz por el lienzo (`perfilSpike`, `dibujarSpikes` y sus sprites). En producción no la pinta
nadie: las dos llamadas a `dibujar()`, en `renderPlaca` y en `dibujarGaia` de `bitacora-ocular.js`, llegan con `conGlow: false`.
Con `rasterArea: false` (diagnóstico) la cruz sale por el mismo código nuevo.

**4. La pupila del ojo y los aumentos** pasan de `vistaGaia` a la capa de estrellas (`opEstrellas`), que hoy no los recibe. El
repintado de PS1 usa ese mismo objeto. Sin pupila, 7 mm. Sin aumentos, `afov · 60 / arcmin`; ese valor es falso cuando el campo se
recorta a 6° (`GAIA_MAX_ARCMIN`), y por eso `vistaGaia` pasa los del ocular.

### Alternativas descartadas en el papel

- **Subir `intensidad` o `grosor`:** la cruz seguiría sin crecer con el aumento.
- **Pintar la cruz como luz puntual, con las estrellas.** Era la propuesta de la primera versión (`5fb69a1`). La fórmula predice que
  la de g 8 se vería a 100 y 200× (17 y 44 px por espiga) y la de g 7 a 200× (64 px), contra el criterio 6 del ticket. Se cambió al ver esa
  predicción, antes de pintar nada con la ley nueva; el umbral de 5 niveles y 5 píxeles es el mismo.
- **Dos filas fijas con cualquier lienzo:** a 1440 px y 100×, la cruz de g 8 se vería (9,5 px).
- **Guardar el grosor en la ficha del equipo:** fuera de alcance en el ticket.

## Prerregistro

Mide `scripts/test_cruz_882.js`, con el arnés de la auditoría. La cruz es la estrella con araña menos la misma sin ella. Las
predicciones salen de la fórmula (`cruz_882_prediccion.txt`); las de pantalla la pasan por el `pintarFot` de `24db396` como luz
difusa. Se juzga con estrellas blancas centradas y SQM 21; el color, con una roja, y las unidades, con SQM 18 (L882-6).

| Listón | Regla | Celdas | Predicción | Caso malo y su valor |
|---|---|---|---|---|
| L882-1 | primer mínimo a 114″ (114,5), a 1 px como mucho | g 2 y 6 a 48, 100 y 200×: las seis | de −0,17 a +0,34 px | la ley de `24db396`: falla en cinco (de −50,8 a +89,3 px) y pasa en g 6 a 48× (+0,34) por casualidad |
| L882-2 | luz de la cruz entera / la del modelo entre 0,80 y 1,20 | g 2, 6 y 8 a 22, 30, 48, 100 y 200×, y además 406 mm a 52×, 100 mm a 30×, pupila de 5 mm a 22× y lienzo de 1440 px a 100×: las veintisiete | de 0,908 a 0,996 | la ley de `24db396`: falla en 14 de las 15 primeras; espejo fijo en 200 mm: 1,75-1,85 con 406 mm y 0,46-0,50 con 100; pupila fija en 7 mm: 0,71-0,78 con 5; sin recorte de pupila: 0,58-0,63 con 5 |
| L882-3 | con la fase, ≤ 2 % (`scripts/test_fase_espigas_808.js`) | las del test | 0 en la cruz | la cruz sin anclar al vértice: forma de 25,1 a 26,1 % |
| L882-4 | `capaEstrellas` en Chrome ≤ 1,10 × `24db396`, con araña; y también la suma de `capaEstrellas` y `pintarFot` | M45 200 mm 30×, M45 406 mm 52×, M13 406 mm 52×: las tres | ≤ 1,10, sin más cálculo; el caso malo tampoco tiene cifra previa | la rama sin corte (`--config spikes.corte=1e-9`): cada estrella lleva una cruz hasta el borde, más de 1,10 en las tres |
| L882-5 | sin araña, la capa y la pantalla son idénticas byte a byte a las de `24db396` | g 2, 6 y 8, M45 (dos equipos), M13 y M45 con luz difusa, máscara y parche: las siete de `cruz_882_huella.txt` | idénticas | M45 a 30× con araña, sin difuso y con él: distinta |
| L882-6 | en pantalla, la cruz se ve si añade 5 niveles o más en 5 píxeles o más de la espiga, fuera del disco. **a)** La de g 2 se ve a los cinco aumentos y tiene al menos el triple de esos píxeles a 200× que a 22×; la de g 8 no se ve a ninguno. **b)** Píxel a píxel, la espiga está a 1 nivel como mucho de la que da la ley por el `pintarFot` de `24db396`. **c)** Con 1440 px, la de g 8 no se ve. **d)** Lo mismo que en b, y canal a canal, con un cielo de SQM 18 y con una estrella roja (BP−RP 2) | a y b: g 2 y 8 a 22, 30, 48, 100 y 200×, las diez; c: g 8 a 48 y 100×; d: g 2 a 100×, las dos | a: ver abajo; b: 0; c: 0 px; d: 0 | a: la ley de `24db396`, 65 px a 22× y 63 a 200×, y la cruz puntual, g 8 visible a 100 y 200×; b: la ley con un 5 % más o menos de luz, 4 niveles; c: dos filas fijas, 9,5 px a 100×; d: con SQM 18, la cruz en unidades del cielo de la escena, 183 niveles; con la roja, la cruz gris, 76, el color sin descodificar, 28, y la G en vez de la V, 38 |
| L882-7 | la pupila del ojo llega por `vistaGaia`: con 5 mm la cruz lleva 1,27 ± 0,03 veces la luz que con 7, y el repintado de PS1 recibe la misma pupila y los aumentos (`scripts/test_vista_gaia.js`, caso 17) | g 2, 200 mm a 22×, en un campo de 30′ que no es el de ese ocular | 1,27, de (154 + 50) / (110 + 50) | sin pasar la pupila, o con los aumentos deducidos del campo: 1 |

- **Potencia.** De los grosores entre 0,30 y 3,00 mm, de 0,01 en 0,01, L882-1 solo deja pasar de 1,00 a 1,02 mm, y L882-2 de
  0,89 a 1,20 mm. L882-1 juzga la forma y no depende de la luz; L882-2 juzga la amplitud. En L882-4, dos copias del mismo árbol
  dieron entre 0,998 y 1,009 en #810 (`coste_chrome_810.txt`): un 10 % se distingue.
- **Potencia de L882-6.** La parte *a* sola deja pasar cualquier cruz con entre 0,7 y 1,5 veces la luz de la ley; rechaza 0,5 y 2. La
  parte *b* rechaza ya un 5 %. La parte *d* calcula el nivel de cada canal con `ctxFotometrico` y lo mete por el `pintarFot` de
  `24db396`; con la estrella blanca da lo mismo que la luz difusa gris, 0 niveles de diferencia (control, en `cruz_882_prediccion.txt`).
  Desde la enmienda, *b* y *d* suman la cruz a la capa; fuera del disco da lo mismo, 0 niveles a 100 y 200× (mismo control).
- **Origen del umbral.** Los 5 niveles, los 5 píxeles y el triple de L882-6 son convenciones puestas a mano, sin
  medida con observadores. La cruz de g 8 llega a 4 niveles a 48 y 100×: queda a uno del umbral. Lo que se ve de verdad lo dice la
  revisión en el navegador.
- **Margen que gasta el corte.** Quita como mucho un 9,2 % de la luz (g 8 a 22×), dentro del 20 % de L882-2.
- **Coste.** Medianas de cuatro rondas alternas de `node scripts/medir_coste_chrome.js --n 30 --arana`, en serie: `24db396`, copia, rama
  y caso malo. El control nulo es la copia, en las mismas rondas. Todo va a un fichero nuevo de `docs/validacion/`, el del coste de #882.
  Si la copia se sale de 0,95-1,05, en `capaEstrellas` o en la suma con `pintarFot`, la medida no vale y se
  repite una vez; si vuelve a salirse, L882-4 queda sin medir y el criterio 4 del ticket no está cumplido. M13 no tiene
  estrellas brillantes y apenas ejercita la cruz: es el control de que no se paga donde no se usa. Las que la ejercitan son las dos de M45.
- **Referencia no degenerada.** Ningún listón de la cruz divide por una celda medida: el modelo sale de la fórmula.
- **Grados de libertad.** Una elección: luz extensa o puntual, hecha al ver la predicción de L882-6 con la fórmula y antes de pintar nada.
  Grosor, secundario, longitud de onda, corte y ancho quedan fijados aquí y no se ajustan con los datos.
- **Alcance.** Cuatro brazos rectos, luz media de la banda visual, y solo la capa de estrellas de Gaia. La ley de la cruz
  es una sola. Desde la enmienda del 30-12-2026 sí quedan dos formas de sumar luz extensa a una estrella, contra
  `0007-una-sola-capa-fisica-por-investigacion.md`: la deuda es la #892.
- **Para cerrar, además:** `node scripts/bateria.js --rapida` sin rojos nuevos, con este test dentro, y la revisión en el navegador
  del criterio 6 (200 mm con araña, g 2 y g 8, de 22× a 200×).

### Lo que se espera en pantalla (L882-6)

Píxeles de cada espiga con 5 niveles o más fuera del disco, contando hasta 180, y entre paréntesis los niveles que añade en su
punto más vivo:

| | 22× | 30× | 48× | 100× | 200× |
|---|---|---|---|---|---|
| g 2, `24db396` | 65 (83) | 65 (83) | 66 (84) | 67 (84) | 63 (83) |
| g 2, ley nueva | 9 (14) | 19 (40) | 40 (41) | 85 (137) | 120 (123) |
| g 6, ley nueva | 0 (0) | 0 (1) | 0 (2) | 8 (11) | 19 (9) |
| g 7, ley nueva | 0 (1) | 0 (4) | 4 (8) | 11 (8) | 0 (4) |
| g 8, ley nueva | 0 (0) | 0 (2) | 0 (4) | 0 (4) | 0 (2) |
| g 11, ley nueva | 0 (0) | 0 (0) | 0 (1) | 0 (1) | 0 (0) |

El ojo sigue la cruz hasta magnitud 4,5 / 4,9 / 5,1 / 5,7 / 6,2 a esos aumentos, ±1 (§ 5 de la nota). La pantalla la enseñará
hasta 2,0 / 3,0 / 4,5 / 7,5 / 6,5. A 22 y 30× se queda corta porque el disco pintado tapa la cruz; a 100× se pasa 1,8 magnitudes.
Ningún listón juzga esa diferencia.

### Si falla L882-6

Si con el render de verdad se ve la cruz de g 8, no se alarga la de g 2 o hace falta otra ley, se vuelve a la cruz puntual de la primera
versión (`5fb69a1`), el criterio 6 del ticket queda no cumplido y decide el dueño.

### Revisiones antes de correr

Las hizo un subagente limpio, antes de pintar nada con la ley nueva. La cuarta dio el visto bueno.

1. `5fb69a1`: la cruz puntual enseñaba la de g 8, contra el criterio 6 del ticket. Pasó a luz extensa.
2. `0c4ff99`: faltaban el lienzo de 1440 px, cómo entra la cruz en `pintarFot`, el color, quién juzga L882-5 y la pupila (L882-7), y
   L882-6 casi no rechazaba la ley vieja.
3. `7a4aa2a`: faltaban juzgar las unidades (SQM 18) y pasar los aumentos; el listón del color no distinguía los errores que debía cazar; no
   decía que `g` es la V, y había cifras mal copiadas.
4. `77bb245`: se puede correr. Se precisaron dos frases, el primer píxel del corte y el hueco del parche de PS1.

### Cambios en los tests que fijaban la ley anterior

- `scripts/test_fase_espigas_808.js`: el caso malo de la fase con araña deja de ser el lienzo y pasa a ser la cruz sin anclar;
  la § 3 compara con la ley en vez de con el lienzo, a ±3 niveles; la § 4 cambia sus cifras fijas por las de la ley, a ±1 %.
  Esas cifras salen de la fórmula escrita aparte en `scripts/test_cruz_882.js`, no del render. Los listones no cambian.
  Tras ver el primer resultado, la § 3 pasó del ocular de 55 mm al de 12 (de 22 a 100×) y compara con la V de la estrella: a 22× la cruz roja de fuera del
  disco solo llega a 9 niveles de rojo y no alcanza los 10 que pide el test. En las dos celdas la diferencia con la ley es de 0,00 niveles.
- `scripts/test_dobles_spikes.js`: § 1, la cruz de una doble es la suma de las de sus dos componentes sueltas, a una millonésima del pico (redondeo de Float32). § 3, al doblar el
  aumento (48 y 96×, g 2) el primer mínimo pasa de 16,5 a 32,5 px (±1); la ley anterior lo deja donde estaba. § 4, entre g 2 y g 4,5, a
  48×, el primer mínimo no se mueve (±1 px) y la luz se multiplica por 10 (±5 %); la ley anterior lo mueve ×3,16.
- `scripts/test_simetria_estrella.js`: las cuatro espigas iguales se comprueban en la capa, no en las llamadas al lienzo.
- El arnés suma `capa.cruz` a la capa en el marco lineal, para que esos tests sigan midiendo la cruz.

## Resultado

Medido el 2026-12-30 con el render de `00a097f`. Cumple los siete listones sin cambiar ninguna constante. Las cifras están en
`cruz_882_despues.txt` y `coste_chrome_882.txt`.

| Listón | Medido | |
|---|---|---|
| L882-1 | de −0,17 a +0,34 px en las seis | cumple |
| L882-2 | de 0,908 a 0,996 en las veintisiete | cumple |
| L882-3 | `scripts/test_fase_espigas_808.js` en verde | cumple |
| L882-4 | capa, de 0,974 a 1,017; capa y `pintarFot`, de 1,039 a 1,071; copia, de 0,992 a 1,007; sin corte, de 1,79 a 2,64. Una sola tanda | cumple |
| L882-5 | las siete huellas idénticas | cumple |
| L882-6 | g 2: 9, 19, 40, 85 y 120 px; g 8: 0 a los cinco aumentos; a 0 niveles de la ley en las diez celdas y en las dos de color y cielo | cumple |
| L882-7 | 1,275 (la imprime `scripts/test_vista_gaia.js`, caso 17) | cumple |

El caso malo de L882-4 se fijó sin calcular antes su valor, contra lo que pide `CODING_STANDARDS.md`. Medido después, se rechaza en las tres
celdas.

En Chrome, por `vistaGaia` (`cruz_882.png`), la cruz de g 2 es tenue a 22×, se alarga con el aumento y a 200× se ve claramente; la de
g 8 no se ve a ninguno. A 22, 30 y 48× la de g 2 queda más corta que antes, y a 100 y 200×, más larga y más viva. A 48× se ve a trozos: son los
mínimos de la difracción.

## Enmienda (30-12-2026, post hoc): la cruz no oscurece el disco de su estrella

- **Qué es post hoc.** Se escribe después de medir y de que la revisión del código encontrara el fallo. Ninguno de los siete listones
  mira dentro del disco. No cambia la ley de la cruz, ninguna constante, ni la regla o las celdas de L882-1 a L882-7. Sí cambia cómo
  calcula el arnés la ley con la que comparan L882-6 *b* y *d*: antes entraba como luz difusa y ahora se suma a la capa (0 niveles de
  diferencia a 100 y 200×). Añade un listón, L882-8, y cambia cómo se suma la cruz donde ya hay estrella. Atar el disco al criterio 6 del
  ticket, que no lo nombra, es decisión de este ADR. Aceptarlo es decisión del dueño.
- **El fallo.** Con el render de `c320eda`, a 200× en 200 mm, encender la araña quita 12 niveles a un píxel del disco de g 2; a 400×,
  57, y en 100 mm a 200×, 60 (`simulador_ocular/docs/validacion/cruz_882_disco_antes.txt`). La cruz es luz: no puede oscurecer.
- **La causa.** P4 del ADR `simulador_ocular/docs/adr/0043-la-capa-de-estrellas-es-perceptual.md` usa dos cielos: el que se pinta y el
  que ve la estrella. Con 200 mm y pupila de 7 mm se separan a partir de 167,3×. Lo que añade la estrella se calcula sobre la luz
  difusa con la curva del segundo, y la decisión 2 metía la cruz en esa luz difusa. En el disco, casi blanco, lo que se resta por la cruz
  es más de lo que ella suma.
- **La regla nueva.** En cada píxel y canal con cruz se calcula primero `n`, el nivel de hoy sin la cruz: la estrella con la luz
  difusa que tenga debajo. Con `V` la conversión de luz a nivel sobre el cielo pintado y `V⁻¹` su inversa, el nivel final es
  `V(V⁻¹(n) + S(difusa + cruz) − S(difusa))`. `S` es la luz pintada de una luz extensa, con la pérdida por la pupila de salida de la
  decisión 2, y «difusa» es toda la que haya debajo: niebla, globular y parche de PS1. Se suma ese incremento y no `S(cruz)`, la cruz
  sola sobre el cielo, porque `S` no es lineal. Con los dos cielos iguales da lo mismo que hoy; fuera del disco, a 1 nivel como mucho.
  Donde no hay cruz, la cuenta no se toca, y L882-5 lo sigue juzgando byte a byte.
- **Descartado: sumar los niveles de la cruz y de la estrella.** Tampoco oscurece, pero la escala de niveles es logarítmica y la
  cruz saldría más viva sobre la estrella que la suma de las dos luces: se separa de ella entre 58 y 109 niveles.

| Listón | Regla | Celdas | Predicción | Caso malo y su valor |
|---|---|---|---|---|
| L882-8 | en pantalla y dentro del disco: **a)** encender la araña no quita más de 6 niveles a ningún píxel; **b)** el disco con cruz está a 1 nivel como mucho del que da la regla escrita aparte en el arnés, canal a canal; **c)** fuera del disco y con luz difusa de 18 mag/arcsec² debajo, la espiga está a 1 nivel como mucho de la luz difusa más la cruz | a y b, doce: g 2 en 200 mm a 22, 30, 48, 100, 171, 200, 300 y 400×; g 4 a 200×; g 2 con 100 mm a 200×; g 2 con BP−RP 2 a 200×; g 2 a 200× con lienzo de 1440 px. c, dos: g 2 en 200 mm a 100 y 200× | a: de −1 a −6; b: 0; c: 0 | la cruz debajo de la estrella (el render de `c320eda`): *a* rechaza siete celdas (de −7 a −60) y *b* ocho (de 2 a 59; a 171× solo la caza *b*, con 2). Sumar niveles: *b* rechaza las doce, de 58 a 109. Sumar la cruz sola sobre el cielo: *c* la rechaza a 100×, con 7 |

- **De dónde sale el 6.** De la celda de 100×, donde los dos cielos son iguales y la regla nueva no cambia nada: ahí la cruz ya
  quita 6 niveles. Con la cruz de `24db396` eran 3. Lo causa `adaptacionLocal`, que oscurece el entorno de lo que brilla. Se declara y no se
  arregla aquí. El 6 es una cifra vista antes de fijarla y vale solo para estas doce celdas: con estrellas más brillantes que g 2 la
  caída será mayor (*medida después, sin listón: g 0 pierde 11 niveles a 100 y a 200×, y 2 con la cruz de `24db396`,
  `cruz_882_disco_despues.txt`*).
- **Qué se había visto ya.** Antes de escribir esto, la regla nueva se probó en una copia del render en memoria. Se vio la caída de nueve
  de las doce celdas: g 2 en 200 mm a 22, 30, 48, 100, 200, 300 y 400×, g 4 a 200× y 100 mm a 200×. En ellas *a* no predice nada: comprueba
  que el render hace lo escrito. Sin ver quedaban 171×, la roja y la de 1440 px. Lo que juzga la regla es *b*, contra el arnés.
- **Potencia.** *b* juzga la regla y *a* lo que ve el usuario, con la media de los tres canales. *a* sola no rechaza sumar niveles en
  diez de las doce celdas. A 100× o menos, *b* no distingue la regla nueva de la de `c320eda`, porque ahí son la misma. *c* tampoco las
  distingue, porque las dos dan 0: solo caza la lectura mala, y solo a 100×, porque a 200× esa lectura mezcla la resta de los dos cielos
  (#892). El arnés comparte con el render las conversiones entre luz y nivel, `ctxFotometrico` y `adaptacionLocal`: un error en ellas no se vería.
- **Grados de libertad.** Uno: cómo se suma la cruz, elegido entre dos tras medir las dos en una copia. La descartada allí sumaba niveles solo
  donde los dos cielos se separan; no es la de la tabla, que los suma siempre. Se eligió la suma de luces porque es la
  que coincide con la cuenta de hoy cuando los dos cielos son iguales.
- **Se vuelve a medir con el render nuevo:** L882-1 a L882-7 enteros, L882-4 con otras cuatro rondas en Chrome (cambia `pintarFot`) y las mismas
  reglas, la batería completa y la revisión en el navegador a 200×.
- **Si falla L882-8**, el criterio 6 del ticket queda no cumplido y decide el dueño.
- **Fuera de alcance.** La niebla, el globular y el parche de PS1 debajo de una estrella viva pasan por la misma resta y también la
  oscurecen: con luz difusa uniforme de 18 mag/arcsec², 4,0 niveles a 200× y 11,6 a 400× (`cruz_882_disco_antes.txt`, sin araña). Arreglarlo
  cambia la pantalla sin araña, contra el criterio 5. Quedan dos formas de sumar luz extensa y estrella: deuda #892.
- **Revisión antes de correr.** Un revisor limpio leyó `7ae61c5` y encontró cinco huecos: la regla admitía dos lecturas, faltaba la issue
  de deuda, no se decían las nueve celdas ya vistas, la razón del salto era de otra variante y no se declaraba el cambio del arnés en
  L882-6. Los cinco se cierran aquí. Se añade la parte *c*; *a*, *b* y sus celdas no cambian. El mismo revisor leyó `69a9f80`, dio los
  cinco por cerrados y encontró uno más: el caso malo de *c* a 200× medía otro defecto. Se quita esa cifra; la regla no cambia.

### Resultado de la enmienda

Medido el 2026-12-30 con el render de `92018e0`. Cumple L882-8 y siguen cumpliendo los otros siete. Las cifras están en
`cruz_882_disco_despues.txt`, `cruz_882_despues.txt` y `coste_chrome_882_disco.txt`.

| Listón | Medido | |
|---|---|---|
| L882-8 | a: quita de 1 a 6 niveles (a 200×, 5 donde antes 12; a 400×, 3 donde antes 57; en 100 mm a 200×, 3 donde antes 60); b: 0 en las doce; c: 0 en las dos | cumple |
| L882-1, 2, 3, 5, 6 y 7 | las mismas cifras de «Resultado»; 3, 5 y 7 las dan `scripts/test_fase_espigas_808.js`, las huellas de `scripts/test_cruz_882.js` y el caso 17 de `scripts/test_vista_gaia.js` | cumplen |
| L882-4 | capa, de 0,960 a 1,027; capa y `pintarFot`, de 1,054 a 1,098; copia, de 0,990 a 0,996; sin corte, de 1,75 a 3,02. Segunda tanda | cumple |

- La primera tanda de coste no valió: la copia salió a 0,886 en una celda, con carga ajena en la máquina. Se repitió una vez, como manda «Coste».
- El 1,098 (M45, 406 mm, 52×) cumple por dos milésimas, menos de lo que se mueve la copia: ahí el listón está al límite. Es la suma con
  `pintarFot`; `capaEstrellas`, que es lo que pide el criterio 4 del ticket, queda en 1,010 en esa celda.
- En Chrome, por `vistaGaia`, la cruz de g 2 da 19, 27, 48, 84 y 121 px de 22 a 200×, y la de g 8, 0 (`cruz_882.png`).
