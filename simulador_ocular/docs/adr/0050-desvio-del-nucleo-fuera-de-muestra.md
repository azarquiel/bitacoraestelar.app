Fecha: 2026-12-08
Estado: prerregistro revisado (f956eb3) y medido: M3 se desvía como M13; se levanta la congelación del ADR 0039, punto 2, para DR4 (#722)

# ¿El desvío del núcleo de M13 aparece en otros globulares densos?

Issue #722 (bloquea #721). Viene de #716 (ADR 0049) y de la congelación de `c(m, r)` del ADR
0039, «Alcance y regla de parada», punto 2. Épica #685.

En el núcleo de M13 (r ≤ 0,25 r_h), el modelo de completitud de `main` (k = 75) queda muy por
debajo de la medida: −27 puntos en la Tabla A.1 core G 15-17 y −30 con HST G 16-17. Con DR4, eso
hace que se cuente dos veces la luz (q = 1,218 frente al tope de 1,155, ADR 0048). Este spike
**solo mide**: no ajusta k, no cambia `c(m, r)` y no toca producción.

## Prerregistro

La regla, el umbral y los casos malos no cambian después de bajar los datos de los elegidos.

### Lo que ya se había visto al escribirlo (se declara)

- El sesgo medio por cúmulo de la Tabla A.1, el fichero entero
  (`simulador_ocular/docs/validacion/sesgo_por_cumulo_alcance.txt`). Son medias por región, sin
  celdas sueltas. Ocho elegidos aparecen ahí: NGC 104 (núcleo +16,6), 1851 (−4,9), 5139 (+26,4),
  5272 (−7,4), 5286 (+2,1), 5986 (−4,0), 6397 (+5,4) y 7099 (+0,5). Los otros 16 no están en la
  Tabla A.1. El signo de esa tabla es modelo − tabla, en EDR3 y sobre G 13-21: no es la celda que
  vota aquí.
- Todo lo de M13 y NGC 6752 en `dr4_684/` y `dr4_716/`. Aquí sale como control (abajo).
- La G de aglomeración del núcleo de los 71 cúmulos del ACS GCS, a 15″ y a 0,125 r_h
  (`dr4_722/campos.txt`).
- **No** se ha visto ningún cono de Gaia ni ningún catálogo HST de los elegidos.

### Regla de elección (`node scripts/spike_722.js --campos > dr4_722/campos.txt`)

Entran los cúmulos que cumplen las tres condiciones:

1. Están en el ACS Globular Cluster Survey (Sarajedini et al. 2007), MAST `/pub/hlsp/acsggct/`
   (71 directorios el 2026-12-08, contados en el listado; lista en `scripts/spike_722.js`), y
   tienen fila de Harris (Lynga 7 y Pyxis no la tienen).
2. Están en el mismo régimen que M13 y NGC 6752: la G de aglomeración del núcleo con el modelo de
   `main`, **redondeada a 0,1**, es ≤ 16,1 **a 15″ o a 0,125 r_h**. Las dos medidas son
   `mCrowd`, con el beam de Gaia y k = 75, pasada a G con el G − V del tramo:
   - a 15″ es la de ADR 0049, «Mismo régimen», y reproduce sus cifras: M13 15,12, NGC 6752 14,87,
     NGC 5139 16,05 y NGC 6397 16,06;
   - a 0,125 r_h, la mitad de la celda que vota (revisiones H2 y N2), porque el radio de la celda
     va de 11″ (NGC 6681) a 75″ (NGC 5139);
   - el ticket dice «G de aglomeración del núcleo ≤ 16,1» sin fijar el radio, y el redondeo es el
     del ADR 0049, que da las cifras a un decimal (NGC 5139 sale como «16,1» con 16,05).
3. No son M13 ni NGC 6752.

Salen **24**: NGC 104, 362, 1851, 2808, 5139, 5272, 5286, 5904, 5986, 6093, 6341, 6388, 6397,
6441, 6541, 6584, 6624, 6637, 6652, 6681, 6715, 7078, 7089 y 7099 (`dr4_722/campos.json`). Se
miden todos los elegidos: no se elige a mano entre ellos.

- Entran solo por el redondeo: NGC 5986 (16,13 a 15″; 16,09 a 0,125 r_h).
- Entran solo a 0,125 r_h: NGC 6652 (16,25 a 15″; 15,11 en la celda, como M13) y NGC 6584
  (16,43; 16,06).
- Entran solo a 15″: NGC 5139 (16,05; 16,17) y NGC 6397 (16,06; 16,27). Son los menos densos del
  conjunto en su celda.

### Métrica (la de `spike_684_k.js`, sin tocar)

Es `celdas()` de `scripts/spike_684_k.js`, con el cúmulo pasado como parámetro. La salida de M13 y
NGC 6752 queda igual byte a byte (`dr4_684/k.txt`).

- Cuentan solo las filas de Gaia con astrometría 5/6p y BP−RP (Tabla A.1, #619).
- Una HST está en Gaia si hay una fuente que cuenta a ≤ 0,4″ y no más de 0,75 mag más débil que
  ella (pareja de una cola).
- Suelo casual: las HST desplazadas 3″ en 4 direcciones; c = (bruta − suelo) / (1 − suelo).
- El alineado HST → Gaia y la G de HST se ajustan una vez con el cono DR3 del propio cúmulo
  (`spike_680_dr4.prepararHst`). Control: estrellas DR3 a r > 0,5 r_h, G 15-18, aisladas a 2″.
- Modelo: la media de `pob.completitud(V, r)` de `main` (k = 75) sobre las HST de la celda.

Conos: ESA, con el centro de Harris y radio 0,06° (como `dr4_680/campos.json`), sin corte en G
(`scripts/spike_722_descargar.py`). HST: `~/datos-externos/hst722/<id>.zpt`, fuera del repo.

### Medible (condiciones técnicas, fijadas antes de bajar)

Un elegido es **medible** si cumple las cuatro:

- Tiene su catálogo HST y su cono DR3 completo.
- El alineado encuentra ≥ 10 parejas sin ambigüedad (`flujo_hst.alinear`). En los de r_h grande
  (NGC 5139, 300″), el campo ACS puede no llegar a 0,5 r_h; entonces no se mide.
- La G de HST se ajusta con ≥ 30 parejas de control (`nControl`; `ajustarG` tiene 3 parámetros).
  Como referencia, M13 tiene 255 y NGC 6752 387 (`dr4_680/medida.txt`).
- Tiene N_HST ≥ 100 en el núcleo (r ≤ 0,25 r_h), G 16-17.

Las cuatro dependen solo de HST y de DR3 (revisión H3). El cono DR4 no vota: si falta o no se puede
leer, el cúmulo se mide igual, DR4 no se imprime y se anota el motivo (revisión N5).

Para que un fallo de red no excluya un cúmulo, cada consulta y cada descarga se reintenta 3 veces
con 30 s de espera. Además, cada cono se compara con un `COUNT(*)` de la misma consulta (revisión
H11). Si faltan filas, se baja en bandas de G disjuntas, cada una comprobada igual. Si una banda
no cuadra, ese cúmulo queda sin cono.

El que no cumple una condición sale en el informe con su motivo y su G de aglomeración, y no
cuenta en N_med.

**Sesgo declarado.** El alineado y el tope de la consulta pesan más en los cúmulos más densos,
que son los que señala la hipótesis. Si los excluidos se concentran en G_crowd bajo, se escribe
en el veredicto.

Si quedan menos de 2 medibles, **no se decide** (ticket, criterio 2). El umbral no se relaja.

### Umbral de «desvío como M13»

Celda que vota: núcleo (r ≤ 0,25 r_h), G 16-17, **DR3**, N_HST ≥ 100. d = c_medida − c_modelo, en
puntos. Un cúmulo **se desvía** si se cumplen las dos condiciones:

- **d > 10** (ticket).
- **p < 0,05 / N_med**. p es la probabilidad de medir una c igual o mayor si el desvío verdadero
  fuera **exactamente de 10 puntos** (H0: c_verdad = c_modelo + 0,10). El cálculo es exacto:
  - bruta ~ Bin(N, p₀), con p₀ = c_verdad·(1 − s) + s;
  - suelo ~ Bin(4N, s) / 4N;
  - se toma el mayor p con s en el suelo medido ± 2σ;
  - el 0,05 es el error de familia, con corrección de Bonferroni sobre los N_med medibles.

**Por qué el p contrasta el borde y no d = 0** (revisión H1). Con H0 en el modelo, el p solo
filtra el ruido alrededor de d = 0. Con N grande, la regla se queda en el estimador d > 10. Así,
22 cúmulos con +7,5, como NGC 6752, salían marcados en el 76-99,8 % de las familias.

**Por qué hace falta el p.** Con 24 cúmulos y N = 100, el 10 a solas marca a un modelo correcto
en el 31-89 % de las familias (última columna de la tabla de abajo). Las aproximaciones normales
tampoco bastaban: Wald daba 0,06 y score 0,08. Además, el generador del primer borrador (el LCG
de `spike_684_k.js`) multiplica por encima de 2⁵³ y daba 0,12. `spike_722.js` usa mulberry32.

**Signo predicho** (revisión H9). En M13 con DR3 (`dr4_684/k.txt`), d = +30 en G 16-17 y d ≈ 0 en
G 17-18, donde la medida y el modelo valen 0. Si el desvío es del régimen denso:

- d > 0 en G 16-17 de los elegidos: el modelo queda por debajo de la medida.
- d ≈ 0 en G 17-18. Se imprime y no vota.
- Si #721 tiene razón (k por régimen), d crece cuanto más baja es G_crowd. Se imprime G_crowd
  junto a d; la tendencia no vota.

Signos que dejan las alternativas, para leer un desvío:

- Un centro de Harris desplazado evalúa el modelo a una r mayor, con menos aglomeración: da
  d < 0.
- Un error en la G de HST puede dar cualquier signo. En el caso malo δG de abajo, ±0,1 mag mueve
  d de M13 entre +22,6 y +35,9.

Un d < −10 (el modelo por encima de la medida) **no** es un desvío como el de M13 y no vota. Se
imprime y se escribe aparte.

### Casos malos y potencia (`node scripts/spike_722.js --solo-malos > dr4_722/malos.txt`, ~3 min)

**El umbral rechaza un modelo correcto y un desvío por debajo del umbral.** La medida se sortea
alrededor de c_verdad con la misma cadena (bruta, suelo con 4 desplazamientos y corrección). Son
4000 familias de N_med cúmulos. Se cuenta en cuántas marca al menos uno:

| caso | N_med | c_mod | c_verdad | N_HST | suelo | P(≥ 1), regla | P(≥ 1), solo «> 10 puntos» |
|---|---|---|---|---|---|---|---|
| modelo correcto | 24 | 0,50 | 0,500 | 100 | 0,09 | 0,000 | 0,55 |
| modelo correcto | 24 | 0,30 | 0,300 | 100 | 0,03 | 0,000 | 0,42 |
| modelo correcto | 24 | 0,10 | 0,100 | 100 | 0,09 | 0,000 | 0,31 |
| modelo correcto | 24 | 0,02 | 0,020 | 100 | 0,30 | 0,000 | 0,89 |
| modelo correcto | 2 | 0,50 | 0,500 | 100 | 0,09 | 0,000 | 0,07 |
| como NGC 6752 (+7,5) | 24 | 0,009 | 0,084 | 422 | 0,03 | 0,000 | 0,79 |
| como NGC 6752 (+7,5) | 24 | 0,009 | 0,084 | 100 | 0,03 | 0,002 | 1,00 |
| +5 | 24 | 0,00 | 0,050 | 200 | 0,05 | 0,000 | 0,38 |
| en el borde (+10) | 24 | 0,00 | 0,100 | 100 | 0,09 | 0,037 | 1,00 |
| en el borde (+10) | 24 | 0,20 | 0,300 | 400 | 0,06 | 0,041 | 1,00 |
| en el borde (+10) | 2 | 0,00 | 0,100 | 100 | 0,30 | 0,043 | 0,75 |
| en el borde (+10) | 24 | 0,00 | 0,100 | 1000 | 0,30 | 0,039 | 1,00 |

El listón (≤ 0,05) se cumple en todas las filas. Eso cubre los dos extremos de N_med (2 y 24), el
N_HST de 100 a 1000 (revisión N6), el suelo de 0,03 a 0,30 y el borde exacto del umbral. El error
de Monte Carlo es de ±0,003.

**Potencia** (revisión H7). Un cúmulo con el modelo en 0, dentro de una familia de 24 (1000
sorteos por celda), con el suelo barrido de 0,03 a 0,30:

| c verdadera | N_HST | s 0,03 | 0,06 | 0,09 | 0,12 | 0,15 | 0,18 | 0,21 | 0,24 | 0,27 | 0,30 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0,306 (como M13) | 130 | 0,99 | 0,98 | 0,95 | 0,92 | 0,87 | 0,79 | 0,72 | 0,69 | 0,61 | 0,55 |
| 0,25 | 100 | 0,77 | 0,66 | 0,51 | 0,44 | 0,37 | 0,31 | 0,25 | 0,24 | 0,18 | 0,15 |
| 0,20 | 100 | 0,35 | 0,26 | 0,20 | 0,15 | 0,12 | 0,09 | 0,08 | 0,06 | 0,06 | 0,05 |
| 0,15 | 100 | 0,05 | 0,04 | 0,04 | 0,03 | 0,02 | 0,02 | 0,01 | 0,01 | 0,01 | 0,01 |
| 0,25 | 400 | 1,00 | 1,00 | 1,00 | 0,99 | 0,99 | 0,98 | 0,96 | 0,94 | 0,89 | 0,85 |

Con H0 en el borde, la regla solo ve desvíos claramente mayores que 10 puntos. Un «no se desvía»
en una celda con N = 100 no aporta información. Por eso:

- **Un medible solo vota «no se desvía» si P(marca | c_modelo + 0,25) ≥ 0,80**, calculada a su
  N, su suelo medido y su c_modelo, con 10⁴ sorteos (±0,004 en 0,8; revisión N4).
- Si no llega, sale como «sin potencia»: no vota «no» y no cuenta para el veredicto negativo. Sí
  puede votar «se desvía».
- El «no» solo descarta desvíos de **25 puntos o más** (revisión N1). Entre 10 y 25, ninguna
  celda con N ≈ 100 tiene potencia; el veredicto negativo lo dice así.
- La potencia la pone sobre todo N, y N depende de la distancia (revisión N3): la celda G 16-17
  cae en subgigantes en los cercanos, con N grande, y en gigantes o HB en los lejanos. El
  veredicto lista los que votan «no» con la M_G de su celda (≈ 16,5 − módulo de distancia), y el
  alcance del «no» se limita a ellos.

**Control con lo ya visto, y con la G de HST movida ±0,1 mag** (`dr4_684`, DR3, k = 75; regla con
N = 24; revisión H4):

| campo | δG | N | medida | modelo | d | p | resultado |
|---|---|---|---|---|---|---|---|
| M13 | 0 | 130 | 30,6 | 0,3 | +30,3 | 1,2·10⁻⁸ | desvía |
| M13 | −0,10 | 131 | 22,8 | 0,2 | +22,6 | 1,2·10⁻⁴ | desvía |
| M13 | +0,10 | 122 | 36,1 | 0,3 | +35,9 | 7,3·10⁻¹² | desvía |
| NGC 6752 | 0 | 422 | 8,4 | 0,9 | +7,5 | 0,93 | no desvía |
| NGC 6752 | −0,10 | 481 | 5,9 | 0,9 | +5,0 | 1,0 | no desvía |
| NGC 6752 | +0,10 | 366 | 9,9 | 0,8 | +9,1 | 0,69 | no desvía |

La regla reproduce lo que motivó el ticket, y un error de ±0,1 mag en la G de HST no cambia
ningún resultado. NGC 6752 queda fuera aunque su desvío de 7,5 puntos es real.

### Veredicto (ticket, criterio 3)

- **Si al menos 1 medible se desvía** (con ≥ 2 medibles):
  - se escribe la enmienda del ADR 0039, punto 2 (se levanta la congelación para DR4);
  - esos cúmulos pasan a ser el conjunto fuera de muestra de #721;
  - los medibles que no se desvían también entran, como **controles negativos** (revisión H8):
    una ley que suba c en todos los densos tiene que fallar en ellos.
- **Si ninguno se desvía y hay ≥ 2 medibles con potencia:**
  - el 1,218 de M13 pasa a ser un límite declarado en los ADR 0048 y 0049;
  - #721 se cierra con este motivo medido, con el alcance escrito: ningún desvío de ≥ 25 puntos
    en los cúmulos con potencia (y la M_G de su celda); de 10 a 25 puntos, sin potencia.
- **En cualquier otro caso** no se decide, y se escribe qué faltó (medibles o potencia).

### Lo que se imprime y no vota

- La celda G 16-17 con **DR4** (sin voto, como en el ADR 0049).
- La celda G 17-18 con DR3 y DR4, si tiene N ≥ 100. Las celdas G 18-20 no se imprimen.
- El número de parejas de control de la G de HST.
- La G de aglomeración de cada excluido.

Las órdenes, el SHA del código que mide y los ficheros de salida van en la sección «Resultado» de
este ADR (ticket, criterio 2). Conos y salidas: `simulador_ocular/docs/validacion/dr4_722/`. HST:
`~/datos-externos/hst722/`.

### Alcance

- Núcleo (r ≤ 0,25 r_h), G 16-17, mismo régimen que M13 y NGC 6752 (G_crowd ≤ 16,1) y solo
  cúmulos del ACS GCS. El resultado no vale para globulares menos densos ni para el halo.
- La celda G 16-17 cae en sitios distintos del CMD según la distancia: rama de subgigantes en los
  cercanos, gigantes o HB en los lejanos (NGC 2808, 6388, 6441, 6715). Es la misma celda del
  ticket y del ADR 0048. Se declara.
- Criterio 4 del ticket (ADR 0004): el informe usa solo cifras de completitud, nunca estrellas
  dibujadas.

### Puntos de `CODING_STANDARDS.md` § Prerregistros

| punto | respuesta |
|---|---|
| Caso malo rechazado | modelo correcto, +7,5 como NGC 6752, +5 y el borde exacto (+10): todos ≤ 0,043 (tabla); el 10 a solas da 0,07-1,00 |
| Potencia en todo el rango libre | casos malos con N_med de 2 a 24, N_HST de 100 a 1000 y suelo de 0,03 a 0,30; potencia barrida en el suelo; voto «no» solo con potencia ≥ 0,8, y su alcance (≥ 25 puntos) escrito |
| Referencia no degenerada | no divide por una celda de referencia; ≥ 2 medibles (y ≥ 2 con potencia para el «no») o no se decide |
| Grados de libertad | sin ajuste en las celdas juzgadas; `ajustarG` usa r > 0,5 r_h, fuera de la celda |
| Forma frente a amplitud | no se prueba una forma; se mide una amplitud en una celda |
| Signo predicho | d > 0 en G 16-17 y ≈ 0 en 17-18; un centro mal puesto da d < 0; d < −10 no vota |
| Alcance | arriba; régimen a 15″ o en la celda; el «no» limitado a los cúmulos con potencia |
| Controles del mismo régimen | mismo régimen (G_crowd) e instrumento (ACS GCS); los que no se desvían son controles negativos de #721 |

### Revisión

Revisor con contexto limpio sobre 235b471:

| Hueco | Cierre |
|---|---|
| H1 el p contrastaba d = 0; 22 × NGC 6752 marcados en 0,76-0,998 | H0 en el borde (c_modelo + 0,10); casos malos +7,5, +5 y +10 ≤ 0,043 |
| H2 régimen a 15″, celda a 0,25 r_h | régimen a 15″ o a 0,125 r_h (N2) |
| H3 «medible» dependía de DR4 y de fallos de red | solo HST + DR3; 3 reintentos; G_crowd de cada excluido impresa; sesgo declarado |
| H4 la G de HST sin mínimo de parejas | nControl ≥ 30; el caso malo δG ±0,1 no cambia ningún resultado |
| H5 16,10 frente a «16,1» | redondeo a 0,1, como el ADR 0049: entra NGC 5986; su −4,0 ya visto, declarado |
| H6 71 nombres, no 72 | MAST tiene 71 directorios (contados en el listado del 2026-12-08); corregido |
| H7 potencia solo con suelo 0,03-0,09 | barrido de 0,03 a 0,30; voto «no» solo con potencia ≥ 0,8 por cúmulo |
| H8 conjunto de #721 elegido por el resultado | los medibles que no se desvían entran como controles negativos |
| H9 signo predicho incompleto | escritos G 17-18, la tendencia con G_crowd, el centro y la G de HST |
| H10 restos de código; dónde van SHA y órdenes | limpiados; sección «Resultado» |
| H11 tope de 50 000 sin fuente | COUNT(*) frente a filas devueltas, por cono y por banda |

Segunda revisión, sobre dacaf27: H1, H3-H5 y H7-H11 cerrados.

| Hueco | Cierre |
|---|---|
| H2 (parcial) y N2 el corte a 15″ dejaba fuera a NGC 6652, que en su celda es tan denso como M13 | régimen a 15″ **o** a 0,125 r_h: entran NGC 6652 y NGC 6584 (24 elegidos) |
| H6 sin verificar | contado en el listado de MAST: 71 |
| N1 el «no» solo descarta ≥ 25 puntos | escrito en el veredicto negativo y en el texto del script |
| N3 quién vota «no» depende de N, y N de la distancia | el veredicto lista los que votan «no» con la M_G de su celda; el alcance del «no» se limita a ellos |
| N4 umbral de 0,8 con 1000 sorteos | 10⁴ sorteos (±0,004) |
| N5 un CSV DR4 roto tumbaba la medida | try/catch; DR4 vacío y motivo impreso |
| N6 sin caso malo en el borde con N grande y suelo alto | fila N = 1000, s = 0,30: 0,039 |

Tercera revisión, sobre 35820c8: N1-N6 y H2 cerrados, «listo para medir». Una etiqueta corregida sin cambiar la regla: la magnitud absoluta de la celda es M_G (16,5 − módulo), no M_V.

## Resultado (2026-12-09)

Corrido después del prerregistro revisado (f956eb3), con el mismo código. Desde la raíz, con
`V=simulador_ocular/docs/validacion` y `O=$V/dr4_722`:

```
node scripts/spike_722.js --campos > $O/campos.txt        # elección (escribe campos.json)
node scripts/spike_722.js --solo-malos > $O/malos.txt     # casos malos, ~3 min
python3 -I scripts/spike_722_descargar.py hst dr3 dr4     # HST a ~/datos-externos/hst722/, conos a $O
node scripts/spike_722.js > $O/medida.txt                 # medida y veredicto
```

**Descarga** (ESA y MAST, 2026-12-09): 24 catálogos HST, 24 conos DR3 y 23 conos DR4.

- NGC 5139 (ω Cen) DR4 no tiene cono: la banda G 19-20 no cuadra con su `COUNT(*)`. DR4 no vota,
  así que no cambia nada.
- NGC 104 DR4 trae 122 468 filas frente a las 16 983 de DR3. Tampoco vota; queda anotado.

**Medibles: 13 de 24** (p < 0,05/13 = 3,8·10⁻³). Fuera quedan 11:

- 10 por N_HST < 100 en el núcleo G 16-17: NGC 1851 (G_crowd 15,33), 5286 (15,60), 5986 (16,13),
  6093 (15,48), 6584 (16,43), 6624 (16,03), 6637 (15,89), 6652 (16,25), 6681 (15,89) y 7099
  (15,72). Son los de núcleo más pequeño (r_h ≤ 62″).
- NGC 5139: el alineado no encuentra parejas («alinear: 0 parejas a ≤ 1″»). El campo ACS no llega
  a 0,5 r_h (150″).

Los excluidos van de G_crowd 15,33 a 16,43 a 15″, frente a 13,71-16,06 de los medibles. A 0,125 r_h
(`campos.txt`), los excluidos van de 13,83 a 16,17 y los medibles de 13,75 a 16,27. NGC 6652 se
queda en 15,11, tan denso en su celda como M13. Con ninguna de las dos medidas se concentran los
excluidos en los más densos: el sesgo declarado no se da. `medida.txt` imprime de los excluidos
solo la G a 15″.

**Celda que vota** (núcleo, G 16-17, DR3; `dr4_722/medida.txt`):

| cúmulo | N_HST | control | suelo | medida | modelo | d | p | voto |
|---|---|---|---|---|---|---|---|---|
| NGC 5272 (M3) | 209 | 91 | 0,03 | 34,4 | 0,3 | **+34,1** | 1,3·10⁻¹⁶ | **desvía** |
| NGC 6397 | 376 | 260 | 0,03 | 40,4 | 29,4 | +11,1 | 0,34 | no (potencia 1,00) |
| NGC 5904 | 163 | 386 | 0,03 | 7,1 | 0,0 | +7,1 | 0,87 | no (0,97) |
| NGC 6541 | 101 | 244 | 0,02 | 4,8 | 0,0 | +4,8 | 0,96 | no (0,85) |
| NGC 6715 | 175 | 243 | 0,02 | 0,9 | 0,3 | +0,5 | 1,0 | no (0,99) |
| NGC 104 | 2168 | 475 | 0,01 | 0,0 | 0,0 | 0,0 | 1,0 | no (1,00) |
| NGC 362 | 113 | 177 | 0,04 | 0,0 | 0,0 | 0,0 | 1,0 | no (0,84) |
| NGC 2808 | 175 | 267 | 0,04 | 0,0 | 0,0 | 0,0 | 1,0 | no (0,97) |
| NGC 6341 | 109 | 151 | 0,04 | 0,0 | 0,0 | 0,0 | 1,0 | no (0,81) |
| NGC 6388 | 205 | 282 | 0,03 | 0,0 | 0,0 | 0,0 | 1,0 | no (0,99) |
| NGC 6441 | 124 | 446 | 0,03 | 0,0 | 0,2 | −0,2 | 1,0 | no (0,91) |
| NGC 7078 | 159 | 145 | 0,03 | 0,0 | 0,0 | 0,0 | 1,0 | no (0,96) |
| NGC 7089 | 194 | 162 | 0,03 | 0,0 | 0,1 | −0,1 | 1,0 | no (0,99) |

Los 12 que votan «no» tienen potencia ≥ 0,8 (la de M3 no se calcula: vota «desvía»). Los 13
tienen nControl ≥ 91. Ninguno tiene d < −10.

**Veredicto (regla del prerregistro): M3 se desvía como M13.**

- Se escribe la enmienda del ADR 0039, punto 2: se levanta la congelación de `c(m, r)` para DR4.
- M3 es el conjunto fuera de muestra de #721.
- Los otros 12 medibles son sus controles negativos.

**Lo que se imprime y no vota:**

- M3 repite el patrón de M13 completo. G 17-18 con DR3 da +1,5 (≈ 0), y con DR4 sube: G 16-17 da
  59,6 frente a 0,3, y G 17-18 da 17,6.
- NGC 6397 se queda en el borde: d = +11,1 con p = 0,34. Con DR4, su celda sube a 73,6 frente a
  29,4.
- NGC 5904 (M5) no se desvía con DR3 (+7,1), pero con DR4 da 48,5 frente a 0,0. El doble conteo
  de DR4 que el ADR 0048 vio en M13 puede aparecer también donde DR3 cuadra (medido en el
  ADR 0052: en M5 aparece, 1,146 frente a 1,102; NGC 6397 sin potencia).
- La tendencia con G_crowd no sale. M3 (15,15) y M13 (15,12) se desvían, pero cúmulos más densos
  (NGC 104 13,71, NGC 2808 14,54, M15 14,73) dan medida 0 y modelo 0 en la celda.
- La lectura de cada celda depende de dónde cae G 16-17 en el CMD (M_G ≈ 16,5 − `pob.dm`, el módulo aparente de `C.poblacion`; M3 15,07, M13 14,32, M5 14,47,
  NGC 6397 12,37). En los
  dos que se desvían cae en la subgigante: M_G ≈ 1,4 en M3 y 2,2 en M13. M5 (≈ 2,0) cae en el
  mismo sitio y no se desvía con DR3 (+7,1). La distancia sola no lo explica. NGC 6397 (≈ 4,1) cae
  en la secuencia principal.

**Qué controles negativos tienen voz** (`CODING_STANDARDS.md`, «Controles del mismo régimen»).
De los 12, ocho dan medida 0 y modelo 0 en la celda: NGC 104, 362, 2808, 6341, 6388, 6441, 7078 y
7089. Ahí una ley que suba c solo se ve si la sube de más, no si la deja igual. Los cuatro con
medida o modelo > 0 (NGC 6397, 5904, 6541 y 6715) son los únicos que comparten el modo de fallo
y pueden rechazar una ley que suba c donde no hace falta. #721 lo tiene que escribir así.

**Para #721.** Una ley de `c` por régimen de densidad (G_crowd) tiene que subir c en el núcleo de
M3 y de M13 sin subirla en NGC 104, 2808 o M15, que son más densos y dan 0 frente a 0. Esto no se
lee en la densidad del modelo. Es un dato para su prerregistro, no un veredicto de este ADR.

Criterio 4 del ticket: todas las cifras de este ADR son completitudes; ninguna sale de estrellas
dibujadas.
