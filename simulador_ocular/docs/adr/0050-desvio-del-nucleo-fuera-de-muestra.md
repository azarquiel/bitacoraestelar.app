Fecha: 2026-12-08
Estado: prerregistro (#722), sin medir

# ¿El desvío del núcleo de M13 aparece en otros globulares densos?

Issue #722 (bloquea #721). Viene de #716 (ADR 0049) y de la congelación de `c(m, r)` del ADR
0039, «Alcance y regla de parada», punto 2. Épica #685.

En el núcleo de M13 (r ≤ 0,25 r_h), el modelo de completitud de `main` (k = 75) queda muy por
debajo de la medida. La diferencia es de −27 puntos en la Tabla A.1 core G 15-17 y de −30 con HST
G 16-17. Con DR4, eso cuenta la luz dos veces (q = 1,218 frente al tope de 1,155, ADR 0048). Este
spike **solo mide**: no ajusta k, no cambia `c(m, r)` y no toca producción.

## Prerregistro

La regla, el umbral y los casos malos no cambian después de bajar los datos de los elegidos.

### Lo que ya se había visto al escribirlo (se declara)

- El sesgo medio por cúmulo de la Tabla A.1 (`simulador_ocular/docs/validacion/sesgo_por_cumulo_alcance.txt`).
  Son medias por región, sin celdas sueltas. Siete elegidos aparecen ahí: NGC 104 (núcleo +16,6),
  1851 (−4,9), 5139 (+26,4), 5272 (−7,4), 5286 (+2,1), 6397 (+5,4) y 7099 (+0,5). El signo de esa
  tabla es modelo − tabla, y en EDR3 sobre G 13-21; no es la celda que vota aquí.
- Todo lo de M13 y NGC 6752 en `dr4_684/` y `dr4_716/`. Sale aquí como control (abajo).
- La G de aglomeración del núcleo de los 72 cúmulos del ACS GCS (la regla de elección, abajo).
- **No** se ha visto: ningún cono de Gaia ni ningún catálogo HST de los elegidos.

### Regla de elección (`node scripts/spike_722.js --campos`)

Entran los cúmulos que cumplen las tres condiciones:

1. Están en el ACS Globular Cluster Survey (Sarajedini et al. 2007), MAST `/pub/hlsp/acsggct/`
   (72 directorios el 2026-12-08, lista en `scripts/spike_722.js`), y tienen fila de Harris.
2. Están en el mismo régimen que M13 y NGC 6752. La G de aglomeración del núcleo con el modelo de
   `main` es ≤ 16,10. Es la de ADR 0049, «Mismo régimen»: `mCrowd` a r = 15″, beam de Gaia y
   k = 75, pasada a G con el G − V del tramo. Reproduce el ADR 0049: M13 15,12, NGC 6752 14,87,
   NGC 5139 16,05 y NGC 6397 16,06.
3. No son M13 ni NGC 6752.

Salen **21**: NGC 104, 362, 1851, 2808, 5139, 5272, 5286, 5904, 6093, 6341, 6388, 6397, 6441,
6541, 6624, 6637, 6681, 6715, 7078, 7089 y 7099 (`dr4_722/campos.json`). Los más cercanos al
corte que quedan fuera son NGC 5986 (16,13) y NGC 6652 (16,25). Se miden todos los elegidos: no
hay elección a mano entre ellos.

### Métrica (la de `spike_684_k.js`, sin tocar)

`celdas()` de `scripts/spike_684_k.js`, con el cúmulo pasado como parámetro. La salida de M13
y NGC 6752 queda igual byte a byte (`dr4_684/k.txt`).

- Cuentan solo las filas de Gaia con astrometría 5/6p y BP−RP (Tabla A.1, #619).
- Una HST está en Gaia si hay una fuente que cuenta a ≤ 0,4″ y no más de 0,75 mag más débil que
  ella (pareja de una cola).
- Suelo casual: las HST desplazadas 3″ en 4 direcciones; c = (bruta − suelo) / (1 − suelo).
- El alineado HST → Gaia y la G de HST se ajustan una vez con el cono DR3 del propio cúmulo
  (`spike_680_dr4.prepararHst`). Control: DR3 a r > 0,5 r_h, G 15-18, aislada a 2″.
- Modelo: la media de `pob.completitud(V, r)` de `main` (k = 75) sobre las HST de la celda.

Conos: ESA, centro de Harris y radio 0,06°, como `dr4_680/campos.json`, sin corte en G
(`scripts/spike_722_descargar.py`). HST: `~/datos-externos/hst722/<id>.zpt`, fuera del repo.

### Medible (condiciones técnicas, fijadas antes de bajar)

Un elegido es **medible** si cumple las cuatro:

- tiene su catálogo HST;
- tiene los conos DR3 y DR4 completos (si el síncrono de la ESA llega al tope, se baja en bandas
  de G; si una banda llega también, no hay cono);
- el alineado encuentra ≥ 10 parejas sin ambigüedad (`flujo_hst.alinear`). En los de r_h grande
  (NGC 5139, 300″) puede que el campo ACS no llegue a 0,5 r_h; entonces no se mide;
- tiene N_HST ≥ 100 en el núcleo (r ≤ 0,25 r_h), G 16-17.

El que no cumple una sale en el informe con su motivo y no cuenta en N_med. Si quedan menos de 2
medibles, **no se decide** (ticket, criterio 2). El umbral no se relaja.

### Umbral de «desvío como M13»

Celda que vota: núcleo (r ≤ 0,25 r_h), G 16-17, **DR3**, N_HST ≥ 100. d = c_medida − c_modelo, en
puntos. Un cúmulo **se desvía** si se cumplen las dos condiciones:

- **d > 10** (ticket);
- **p < 0,05 / N_med**. p es la probabilidad de medir una c igual o mayor si el modelo fuera
  correcto. Es exacta: bruta ~ Bin(N, p₀), con p₀ = c_modelo·(1 − s) + s, y suelo ~ Bin(4N, s) / 4N.
  Se toma el mayor p con s en el suelo medido ± 2σ. El 0,05 es el error de familia con corrección
  de Bonferroni sobre los N_med medibles.

**Por qué hace falta el p.** Con 21 cúmulos y N = 100, el 10 solo marca a un modelo correcto en
el 27-51 % de las familias (tabla de abajo, última columna). La σ de una celda con N = 100 y
c = 0,5 es de 5 puntos. Las aproximaciones normales tampoco bastaban: con Wald da 0,06 y con
score 0,08. Además, el generador del primer borrador (el LCG de `spike_684_k.js`) multiplica por
encima de 2⁵³ y daba 0,12. `spike_722.js` usa mulberry32.

**Signo predicho.** Si el desvío es del régimen denso, d > 0 en la celda G 16-17 de los elegidos:
el modelo queda por debajo de la medida, como en M13. Un d < −10 con p pequeño (el modelo por
encima) **no** es un desvío como M13 y no vota. Se imprime y se escribe aparte.

### Casos malos y potencia (`node scripts/spike_722.js --solo-malos > dr4_722/malos.txt`, 7 s)

**El umbral rechaza un modelo correcto.** La medida se sortea alrededor del modelo con la misma
cadena (bruta, suelo con 4 desplazamientos y corrección). Son 4000 familias de N_med cúmulos. Se
cuenta en cuántas marca al menos uno:

| N_med | c | N_HST | suelo | P(≥ 1 desvío), regla | P(≥ 1), solo «> 10 puntos» |
|---|---|---|---|---|---|
| 21 | 0,50 | 100 | 0,09 | 0,039 | 0,51 |
| 21 | 0,30 | 100 | 0,03 | 0,034 | 0,38 |
| 21 | 0,10 | 100 | 0,09 | 0,028 | 0,27 |
| 21 | 0,02 | 100 | 0,09 | 0,036 | 0,11 |
| 21 | 0,30 | 400 | 0,06 | 0,001 | 0,00 |
| 2 | 0,50 | 100 | 0,09 | 0,041 | 0,06 |

El listón es ≤ 0,05 en todas las filas, en los dos extremos de N_med (2 y 21) y con el N_HST
mínimo. El error de Monte Carlo es ±0,003.

**Potencia.** Un solo cúmulo con desvío verdadero, el modelo en 0 y una familia de 21:

| c verdadera | N_HST | suelo | P(lo marca) |
|---|---|---|---|
| 0,31 (como M13) | 130 | 0,03 | 1,00 |
| 0,20 | 100 | 0,09 | 0,94 |
| 0,15 | 100 | 0,03 | 0,89 |

**Control con lo ya visto** (`dr4_684`, DR3, k = 75; regla con N = 21):

| campo | medida | modelo | d | p | resultado |
|---|---|---|---|---|---|
| M13 | 30,6 | 0,3 | +30,3 | 6,5·10⁻²⁷ | desvía |
| NGC 6752 | 8,4 | 0,9 | +7,5 | 5,0·10⁻⁹ | no desvía (d ≤ 10) |

La regla reproduce lo que motivó el ticket. NGC 6752 se separa del modelo de forma
significativa, pero por menos de 10 puntos. El 10 del ticket es lo que lo deja fuera.

### Veredicto (ticket, criterio 3)

Con ≥ 2 medibles:

- **Si al menos 1 se desvía:** se escribe la enmienda del ADR 0039, punto 2 (se levanta la
  congelación para DR4), y esos cúmulos pasan a ser el conjunto fuera de muestra de #721.
- **Si ninguno se desvía:** el 1,218 de M13 pasa a límite declarado en los ADR 0048 y 0049, y
  #721 se cierra con este motivo medido.

Con < 2 medibles, no se decide, y se escribe qué falló.

### Lo que se imprime y no vota

- La celda G 16-17 con **DR4** (sin voto, como en el ADR 0049).
- Si hay N ≥ 100, la celda G 17-18 con DR3 y DR4. Las celdas G 18-20 no se imprimen.
- El número de parejas de control del alineado.

### Alcance

- Núcleo (r ≤ 0,25 r_h), G 16-17, mismo régimen que M13 y NGC 6752 (G_crowd ≤ 16,10), y solo
  cúmulos del ACS GCS. Lo que se diga no vale para globulares menos densos ni para el halo.
- La celda G 16-17 cae en sitios distintos del CMD según la distancia: rama de subgigantes en los
  cercanos y gigantes o HB en los lejanos (NGC 2808, 6388, 6441, 6715). Es la misma celda del
  ticket y del ADR 0048. Se declara.
- Criterio 4 del ticket (ADR 0004): el informe usa solo cifras de completitud, nunca estrellas
  dibujadas.

### Puntos de `CODING_STANDARDS.md` § Prerregistros

| punto | respuesta |
|---|---|
| Caso malo rechazado | modelo correcto: 0,001-0,041 ≤ 0,05 (tabla); el 10 solo da 0,06-0,51 |
| Potencia en todo el rango libre | sin parámetro ajustado; N_med libre en 2-21: casos malos en los dos extremos |
| Referencia no degenerada | no divide por una celda de referencia; ≥ 2 medibles o no se decide |
| Grados de libertad | sin ajuste: no se resta nada |
| Forma frente a amplitud | no se prueba una forma; se mide una amplitud en una celda |
| Signo predicho | d > 0 (modelo por debajo); d < −10 no vota |
| Alcance | arriba |
| Controles del mismo régimen | los elegidos comparten régimen por construcción (G_crowd ≤ 16,10) y el instrumento (ACS GCS) con M13 y NGC 6752 |
