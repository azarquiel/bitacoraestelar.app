Fecha: 2026-12-30
Estado: prerregistro, sin medir
Ticket #882. Toca producción: `resources/js/bitacora-gaia-render.js`.

# 0071 · Prerregistro: la cruz de la araña es la de la difracción

## Contexto

Los cuatro brazos que sujetan el secundario (la araña) desvían parte de la luz de la estrella y forman una cruz. En el cielo
esa cruz mide siempre lo mismo: con brazos de 1 mm su primer mínimo está a 114″ de la estrella. Por eso en el ocular crece con
el aumento. La ley está en `simulador_ocular/docs/referencias/espigas-de-la-arana.md`, § 6.

El simulador da el largo en píxeles de lienzo, según el brillo y sin mirar el aumento. Medido en `main` (`24db396`,
`cruz_882_antes.txt`), con 200 mm f/6, 720 px y AFOV 68°:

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

**La cruz se pinta con la ley de una rendija, en segundos de arco, y pasa a píxeles con la escala del campo real.**

- **Luz por píxel.** `px` es el lado del píxel en ″ (`arcmin · 60 / SIZE`) y `paso = px · w / λ`. Cada trazo ocupa las dos
  filas de píxeles que tocan el vértice donde se ancla la cruz (#808). El píxel `i` de una espiga lleva en cada fila, en
  cielos de SQM 21 por píxel, `10^(0,4·(21 − g)) / px² · fracción / 2 · paso / 2 · sinc²((i + 0,5) · paso)`, con el sinc²
  promediado en una banda de 100 nm. Se evalúa una vez por píxel, en su centro.
- **Fracción:** `8·w / (π·(Def + d))`. `Def = min(D, pupila del ojo · aumentos)` es el espejo cuya luz llega al ojo.
- **Grosor del brazo: 1 mm, constante.** Los brazos comerciales van de 0,5 a 2 mm y la ficha del equipo no lo guarda.
  **Secundario: `d` = 0,25 · D**; entre 0,2 y 0,33 la luz cambia un 11 %. **`λ`** = 555 nm, el máximo de la visión diurna.
- **Corte: 0,02 cielos por píxel.** La espiga acaba donde su envolvente baja de ahí, que son 0,48 niveles de 255: medio
  nivel, lo que no cambia ninguno al redondear. Sustituye a la magnitud máxima, al largo de referencia, al tope de largo, a la
  intensidad y a los lóbulos. No se ajusta con los datos.
- **Una sola ley.** Se borra la cruz por el lienzo (`perfilSpike`, `dibujarSpikes` y sus sprites): en producción no la pinta
  nadie, porque la única llamada a `dibujar()` lleva `conGlow: false`. Con `rasterArea: false` (diagnóstico) la cruz sale por
  el mismo código nuevo.
- **La pupila del ojo** llega a la capa de estrellas desde `vistaGaia`, que ya la tiene; sin ella, 7 mm.

### Alternativas descartadas en el papel

- **Subir `intensidad` o `grosor`:** la cruz seguiría sin crecer con el aumento.
- **Atenuar la cruz con la pupila de salida, como la luz extensa.** Dentro de la capa rompe el criterio 2 a 48, 100 y 200×.
  Solo en el paso a pantalla obliga a separar la cruz de la capa de estrellas, que hoy no lleva término de pupila
  (`simulador_ocular/docs/adr/0043-la-capa-de-estrellas-es-perceptual.md`, P4). El ticket no lo pide; ver «Choque entre los criterios 2
  y 6».
- **Guardar el grosor en la ficha del equipo:** fuera de alcance en el ticket.

## Prerregistro

Mide `scripts/test_cruz_882.js`, con el arnés de la auditoría. La cruz es la estrella con araña menos la misma sin ella. Las
predicciones salen de la fórmula, sin el render (`cruz_882_prediccion.txt`). Se juzga con estrellas blancas centradas; en una
de color, el canal más vivo lleva la luz de la ley.

| Listón | Regla | Celdas | Predicción | Caso malo y su valor |
|---|---|---|---|---|
| L882-1 | primer mínimo a 114″ (114,5), a 1 px como mucho | g 2 y 6 a 48, 100 y 200×: las seis | de −0,17 a +0,34 px | la ley de `24db396`: falla en cinco (de −50,8 a +89,3 px) y pasa en g 6 a 48× (+0,34) por casualidad |
| L882-2 | luz de la cruz entera / la del modelo entre 0,80 y 1,20 | g 2, 6 y 8 a 22, 30, 48, 100 y 200×: las quince | de 0,908 a 0,995 | la ley de `24db396`: falla en 14 y pasa en g 2 a 22× (1,19); sin recorte de pupila: falla a 22× en g 6 (0,78) y g 8 (0,73); brazo de 2 mm: de 1,92 a 2,00 |
| L882-3 | con la fase, ≤ 2 % (`scripts/test_fase_espigas_808.js`) | las del test | 0 en la cruz | la cruz sin anclar al vértice: forma de 25,1 a 26,1 % |
| L882-4 | `capaEstrellas` en Chrome ≤ 1,10 × `main`, con araña | M45 200 mm 30×, M45 406 mm 52×, M13 406 mm 52×: las tres | ≈ 1 | `subRaster=16`, que en #810 dio más de 3 veces (`coste_chrome_810.txt`) |
| L882-5 | sin araña, la capa es idéntica valor a valor a la de `main` | g 2, 6 y 8 y los campos de M45 y M13 | idéntica | la misma celda con araña: distinta |
| L882-6 | en pantalla, la cruz se ve si añade 5 niveles o más en 5 píxeles o más de la espiga, fuera del disco. La de g 2 se ve a los cinco aumentos y tiene más de esos píxeles a 200× que a 22×; la de g 8 no se ve a ninguno | g 2 y 8 a 22, 30, 48, 100 y 200× | ver abajo | la ley de `24db396`: la espiga de g 2 no se alarga (65 px a 22×, 63 a 200×) |

- **Potencia.** De los grosores entre 0,30 y 3,00 mm, de 0,01 en 0,01, L882-1 solo deja pasar de 1,00 a 1,02 mm, y L882-2 de
  0,89 a 1,20 mm. L882-1 juzga la forma y no depende de la luz; L882-2 juzga la amplitud.
- **Margen que gasta el corte.** Quita como mucho un 9,2 % de la luz (g 8 a 22×), dentro del 20 % de L882-2. A 200× lo que
  falta en g 2 es sobre todo lo que se sale del campo.
- **Coste.** Medianas de cuatro rondas alternas de `--n 30 --arana`, en serie: `main`, rama y caso malo. El control nulo son
  dos copias de `main` en las mismas rondas; si se sale de 0,95-1,05, la medida no vale y se repite.
- **Referencia no degenerada.** Ningún listón de la cruz divide por una celda medida: el modelo sale de la fórmula.
- **Grados de libertad.** Ninguno. Grosor, secundario, longitud de onda y corte quedan fijados aquí.
- **Alcance.** Cuatro brazos rectos, luz media de la banda visual, y solo la capa de estrellas de Gaia. No quedan dos leyes,
  así que no hay deuda con el ADR 0007.

### Choque entre los criterios 2 y 6

El criterio 6 del ticket pide que la cruz de una estrella de magnitud 2 se alargue de 22× a 200× y se vea claramente, y que la
de magnitud 8 no se vea a ningún aumento. Píxeles de cada espiga con 5 niveles o más, según la fórmula, contando hasta 180:

| | 22× | 30× | 48× | 100× | 200× |
|---|---|---|---|---|---|
| g 2 | 11, se ve | 25, se ve | 66, se ve | 166, se ve | 164, se ve |
| g 8 | 0, no | 0, no | 2, no | **16, se ve** | **44, se ve** |

**Se predice que L882-6 falla en magnitud 8 a 100 y 200×.** El criterio 2 fija la luz que lleva la capa, y con esa luz la cruz
de magnitud 8 añade 16 y 27 niveles junto al disco. Al subir el aumento, el cielo del ocular se oscurece y las estrellas no;
la cruz va con las estrellas aunque es luz extendida. El ojo dejaría de verla en magnitud 6,2 a 200× (§ 5 de la nota).

Regla: se implementa la ley del criterio 2 y L882-6 se informa con lo que mida. Si falla, el criterio 6 queda **no cumplido** y
el dueño elige entre aceptar la cruz física o atenuarla en pantalla en otro ticket. El umbral de 5 niveles y 5 píxeles no se
mueve después de medir.

### Cambios en los tests que fijaban la ley anterior

- `scripts/test_fase_espigas_808.js`: el caso malo de la fase con araña deja de ser el lienzo y pasa a ser la cruz sin anclar;
  la § 3 compara con la ley en vez de con el lienzo, a ±3 niveles; la § 4 cambia sus cifras fijas por las de la ley, a ±1 %.
  Los listones no cambian.
- `scripts/test_dobles_spikes.js` y `scripts/test_simetria_estrella.js`: lo que medía los brazos en el lienzo pasa a la capa.
