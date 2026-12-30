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

**1. La cruz se calcula con la ley de una rendija, en segundos de arco, y pasa a píxeles con la escala del campo real.**

- **Luz por píxel.** `px` es el lado del píxel en ″ (`arcmin · 60 / SIZE`) y `paso = px · w / λ`. Cada trazo ocupa las dos
  filas de píxeles que tocan el vértice donde se ancla la cruz (#808). El píxel `i` de una espiga lleva en cada fila, en
  cielos de SQM 21 por píxel, `10^(0,4·(21 − g)) / px² · fracción / 2 · paso / 2 · sinc²((i + 0,5) · paso)`, con el sinc²
  promediado en una banda de 100 nm. Se evalúa una vez por píxel, en su centro.
- **Fracción:** `8·w / (π·(Def + d))`. `Def = min(D, pupila del ojo · aumentos)` es el espejo cuya luz llega al ojo.
- **Grosor del brazo: 1 mm, constante.** Los brazos comerciales van de 0,5 a 2 mm y la ficha del equipo no lo guarda.
  **Secundario: `d` = 0,25 · D**; entre 0,20 y 0,33 la luz va de 1,05 a 0,93 veces la elegida (`cruz_882_prediccion.txt`).
  **`λ`** = 555 nm, el máximo de la visión diurna.
- **Corte: 0,02 cielos por píxel.** La espiga acaba donde su envolvente baja de ahí: 0,48 niveles de 255, medio nivel.
  Sustituye a la magnitud máxima, al largo de referencia, al tope de largo, a la intensidad y a los lóbulos. No se ajusta con
  los datos. Al quitar la magnitud máxima, también llevan cruz estrellas de g 10 o más; a esa magnitud no se ve (abajo, g 11).

**2. La cruz es luz extensa: en pantalla pierde brillo con la pupila de salida, como el cielo y los objetos difusos.** El ADR
`simulador_ocular/docs/adr/0043-la-capa-de-estrellas-es-perceptual.md` (P4) exime de esa pérdida a la fuente puntual, no a la
luz extendida, y la cruz se extiende por minutos de arco. La capa guarda la luz entera de la cruz, aparte de los discos
(`capa.cruz`), y `pintarFot` la suma por la rama de luminancia que ya usa el difuso (ADR 0057, 0059 y 0064). No hay constante
nueva ni ley nueva.

**3. Una sola ley.** Se borra la cruz por el lienzo (`perfilSpike`, `dibujarSpikes` y sus sprites). En producción no la pinta
nadie: las dos llamadas a `dibujar()`, en `renderPlaca` y en `dibujarGaia` de `bitacora-ocular.js`, llegan con `conGlow: false`.
Con `rasterArea: false` (diagnóstico) la cruz sale por el mismo código nuevo.

**4. La pupila del ojo** pasa de `vistaGaia` a la capa de estrellas (`opEstrellas`), que hoy no la recibe. El repintado de PS1
usa ese mismo objeto. Sin ella, 7 mm.

### Alternativas descartadas en el papel

- **Subir `intensidad` o `grosor`:** la cruz seguiría sin crecer con el aumento.
- **Pintar la cruz como luz puntual, con las estrellas.** Era la propuesta de la primera versión (`5fb69a1`). La fórmula predice que
  la de g 8 se vería a 100 y 200× (16 y 44 px por espiga) y la de g 7 a 200× con 54 px, contra el criterio 6 del ticket. Se cambió al ver esa
  predicción, antes de pintar nada con la ley nueva; los listones y el umbral de L882-6 son los mismos.
- **Guardar el grosor en la ficha del equipo:** fuera de alcance en el ticket.

## Prerregistro

Mide `scripts/test_cruz_882.js`, con el arnés de la auditoría. La cruz es la estrella con araña menos la misma sin ella. Las
predicciones salen de la fórmula (`cruz_882_prediccion.txt`); las de pantalla la pasan por el `pintarFot` de `24db396` como luz
difusa. Se juzga con estrellas blancas centradas; en una de color, el canal más vivo lleva la luz de la ley.

| Listón | Regla | Celdas | Predicción | Caso malo y su valor |
|---|---|---|---|---|
| L882-1 | primer mínimo a 114″ (114,5), a 1 px como mucho | g 2 y 6 a 48, 100 y 200×: las seis | de −0,17 a +0,34 px | la ley de `24db396`: falla en cinco (de −50,8 a +89,3 px) y pasa en g 6 a 48× (+0,34) por casualidad |
| L882-2 | luz de la cruz entera / la del modelo entre 0,80 y 1,20 | g 2, 6 y 8 a 22, 30, 48, 100 y 200×, y además 406 mm a 52×, 100 mm a 30× y pupila de 5 mm a 22×: las veinticuatro | de 0,908 a 0,996 | la ley de `24db396`: falla en 14 de las 15 primeras; espejo fijo en 200 mm: 1,75-1,85 con 406 mm y 0,46-0,50 con 100; pupila fija en 7 mm: 0,71-0,78 con 5; sin recorte de pupila: 0,58-0,63 con 5 |
| L882-3 | con la fase, ≤ 2 % (`scripts/test_fase_espigas_808.js`) | las del test | 0 en la cruz | la cruz sin anclar al vértice: forma de 25,1 a 26,1 % |
| L882-4 | `capaEstrellas` en Chrome ≤ 1,10 × `24db396`, con araña; y también la suma de `capaEstrellas` y `pintarFot` | M45 200 mm 30×, M45 406 mm 52×, M13 406 mm 52×: las tres | ≤ 1,10, sin más cálculo | la rama sin corte (`--config spikes.corte=1e-9`): cada estrella lleva una cruz hasta el borde, más de 1,10 en las tres |
| L882-5 | sin araña, la capa y la pantalla son idénticas byte a byte a las de `24db396` | g 2, 6 y 8, M45 (dos equipos) y M13: `cruz_882_huella.txt` | idénticas | la misma celda con araña: distinta |
| L882-6 | en pantalla, la cruz se ve si añade 5 niveles o más en 5 píxeles o más de la espiga, fuera del disco. La de g 2 se ve a los cinco aumentos y tiene más de esos píxeles a 200× que a 22×; la de g 8 no se ve a ninguno | g 2 y 8 a 22, 30, 48, 100 y 200×: las diez | ver abajo | la ley de `24db396`: g 2 tiene 65 px a 22× y 63 a 200×; la cruz puntual: g 8 se ve a 100 y 200× |

- **Potencia.** De los grosores entre 0,30 y 3,00 mm, de 0,01 en 0,01, L882-1 solo deja pasar de 1,00 a 1,02 mm, y L882-2 de
  0,89 a 1,20 mm. L882-1 juzga la forma y no depende de la luz; L882-2 juzga la amplitud. En L882-4, dos copias del mismo árbol
  dieron entre 0,998 y 1,009 en #810 (`coste_chrome_810.txt`): un 10 % se distingue.
- **Margen que gasta el corte.** Quita como mucho un 9,2 % de la luz (g 8 a 22×), dentro del 20 % de L882-2.
- **Coste.** Medianas de cuatro rondas alternas de `node scripts/medir_coste_chrome.js --n 30 --arana`, en serie: `24db396`, copia, rama
  y caso malo. El control nulo es la copia, en las mismas rondas. Todo va a un fichero nuevo de `docs/validacion/`, el del coste de #882.
  Si la copia se sale de 0,95-1,05, la medida no vale y se repite una vez; si vuelve a salirse, L882-4 queda sin medir. M13 no tiene
  estrellas brillantes y apenas ejercita la cruz: es el control de que no se paga donde no se usa. Las que la ejercitan son las dos de M45.
- **Referencia no degenerada.** Ningún listón de la cruz divide por una celda medida: el modelo sale de la fórmula.
- **Grados de libertad.** Ninguno. Grosor, secundario, longitud de onda y corte quedan fijados aquí.
- **Alcance.** Cuatro brazos rectos, luz media de la banda visual, y solo la capa de estrellas de Gaia. No quedan dos leyes,
  así que no hay deuda con el ADR 0007.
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

### Cambios en los tests que fijaban la ley anterior

- `scripts/test_fase_espigas_808.js`: el caso malo de la fase con araña deja de ser el lienzo y pasa a ser la cruz sin anclar;
  la § 3 compara con la ley en vez de con el lienzo, a ±3 niveles; la § 4 cambia sus cifras fijas por las de la ley, a ±1 %.
  Esas cifras salen de la fórmula escrita aparte en `scripts/test_cruz_882.js`, no del render. Los listones no cambian.
- `scripts/test_dobles_spikes.js` y `scripts/test_simetria_estrella.js`: lo que medía los brazos en el lienzo pasa a la capa.
- El arnés suma `capa.cruz` a la capa en el marco lineal, para que esos tests sigan midiendo la cruz.
