Fecha: 2026-12-13
Estado: prerregistro (sin revisar todavía)

# La completitud `c` sabe con qué release se dibuja el campo

Issue #737 (épica #685, «Migrar a Gaia DR4»). Viene del ADR 0052 (#727): con DR4 y k = 75 el
núcleo de M5 cuenta dos veces la luz (q = 1,146 frente al tope 1,102). M13 ya daba lo mismo
(1,218 frente a 1,155, ADR 0048). Hoy hay un solo modelo de `c` con k = 75 para las dos releases
(ADR 0049: un solo modelo; ADR 0051: k por régimen, no adoptado).

## Decisión que se prerregistra

`c(m, r)` usa un k por release: **k_DR3 = 75** (el de hoy, sin tocar) y **k_DR4**, que se ajusta
con la regla de abajo. Nada más cambia: ni la forma de `c`, ni `gaiaM50`, ni `gaiaAncho`.

- **Cableado.** `completitud(m, rAs, gCorte, release)` y `sinteticas({ …, release })` eligen k
  por release; sin release (o `'dr3'`) es exactamente la `c` de hoy. En producción la release
  del campo sale de sus filas: `estrellasCumulo` (`bitacora-gaia-render.js`) pasa `'dr4'` si
  alguna fila del catálogo trae `release = 'dr4'` (la marca `marcarRelease`, la misma que lee
  `magVGaia`). El sorteo de las sintéticas no cambia de semilla ni de clave de caché: con DR3
  la realización sale idéntica byte a byte; con DR4 cambia (otra `c`, otros sorteos).
- **El arnés.** `harness_fusion_blending.js` pasa `--release` a `completitud` y a `sinteticas`,
  así que mide el camino de producción. `--k N` fija **el k de la release del cono** (k_DR3 con
  `--release dr3`, k_DR4 con `--release dr4`); la otra queda como está.
- **Test.** `scripts/test_completitud_release.js`: un campo marcado DR4 llega a la `c` de DR4
  (k_DR4) y uno DR3 o sin marca da los números de hoy (k = 75), en `completitud` y en
  `sinteticas`.

**Signo físico.** DR4 resuelve más en el núcleo, así que su límite de aglomeración llega más
débil: m_crowd sube, `c` sube y salen menos sintéticas. Eso es k_DR4 < 75 (k grande = más
sintéticas: q crece con k en todos los ficheros de `dr4_684/` y `dr4_727/`).

## Lo ya visto (se declara)

| dato | dónde | cifra |
|---|---|---|
| M13 DR4, k 75 / 50 / 1 / 1e9 | ADR 0048, 0049; k = 1 en este ADR | núcleo 1,218 / 1,141 / 0,813 / —; total 1,038 / 0,997 / 0,788 / 1,661 |
| NGC 6752 DR4, k 75 / 50 / 1 | ADR 0048, 0049; k = 1 en este ADR | total 1,006 / 0,965 / 0,707 |
| M5 DR4, k 75 / 1e9 | ADR 0052 | núcleo 1,146 / 1,472; total 0,977 / 1,537 |
| NGC 6397 DR4, k 75 / 1e9 | ADR 0052 | núcleo 0,974 / 1,756; total 0,987 / 1,914 |
| HST, transferencia DR3→DR4 | `dr4_684/k.txt` | k_DR4 = 65 (61-400, Δχ² ≤ 40,7), sin potencia (P2 no mueve k) |
| guarda en 13 medibles | `spike_737_guarda.js`, este ADR | ver «Guarda» |
| flujo DR4 − DR3 por G y anillo, M13 y NGC 6752 | diagnóstico de este ADR | núcleo: el 87 % (M13) y el 98 % (NGC 6752) en G < 18, donde nacen las sintéticas (V ≤ 18,068) |

**Sin ver:** M5 y NGC 6397 con DR4 en cualquier k distinto de 75 y 1e9, y M5 DR4 en k = 1. El
corte por G no se ha corrido en los conos de M5 ni de NGC 6397.

## Regla de ajuste (campos de ajuste: M13 y NGC 6752)

k_DR4 = **el mayor entero k en [30, 75]** con el que M13 y NGC 6752, con DR4, pasan las dos líneas
del ADR 0048 en el arnés: criterio 5 (q ≤ 1 + 2σ en cada anillo juzgado y en el total) y cota
inferior (`--q-ref 0.950` y `--q-ref 0.908`).

- El mayor: el cambio mínimo desde k_DR3 que quita el doble conteo.
- Se busca por bisección sobre enteros, con q monótona en k (se comprueba en cada punto corrido;
  si un punto rompe la monotonía, se escribe y se recorre la rejilla entera a paso 1).
- El suelo 30 lo pone la guarda (abajo), fijada antes de ajustar.
- Si ningún k de [30, 75] pasa en M13 y NGC 6752: el criterio queda **no cumplido**, k_DR4 = 75
  (producción igual que hoy, con el cableado puesto) y se abre ticket de seguimiento por la forma
  de `c` (ADR 0049). No se baja de 30 para forzar el verde.

M13 y NGC 6752 ajustan, así que **no juzgan**: se informa su tabla en k_DR4.

El ajuste de HST (k_DR4 = 65) no fija k: sus celdas no tienen potencia (`k.txt`, «Potencia: NO»).
El sesgo A de Fabricius acota solo k_DR3 (su Tabla A.1 es EDR3). Lo que acota k_DR4 por abajo es
la cota inferior de q_total y la guarda.

## Juicio (campo fuera de muestra: M5)

Con k_DR4 fijado, se corre M5 con DR4 (`--cumulo 'NGC 5904' --gaia dr4_722/ngc5904_dr4.csv
--release dr4 --corte-g 99 --rmax-rh 2.03 --q-ref 0.885`, sin `--k`: el de producción).
**Cumplido** si pasan a la vez:

1. **Doble conteo** (ADR 0048, criterio 5): q ≤ 1 + 2σ en ≤0,25, ≤0,5, ≤1, ≤2 r_h y total:
   topes 1,102, 1,092, 1,075, 1,072 | 1,041 (2σ de `dr4_727/conservacion_ngc5904_dr4_k75.txt`).
2. **Déficit** (ADR 0048, cota inferior): q_total ≥ 0,885 − 0,041 = 0,844.
3. **Guarda** (abajo) en k_DR4: ninguna celda sobrepredice más de 10 puntos.
4. **DR3 intacto:** los cuatro DR3 k = 75 (M13, NGC 6752, M5, NGC 6397) salen byte a byte iguales
   a los ficheros versionados (M13 y NGC 6752 con su `--q-ref`), por el camino nuevo.

NGC 6397 se corre igual (`--q-ref 0.924`, `--rmax-rh 1.24`) y **solo informa**: su Δq mínimo
visible es 0,429 en el núcleo y 0,242 en el total (ADR 0052), sin potencia para el doble conteo.

**Predicción (signo).** En M5, q(k_DR4) < q(75) en cada anillo; la bajada es mayor en ≤0,25 y ≤0,5
que en ≤2, porque k solo mueve m_crowd, que pesa donde la densidad es alta. Con DR3 nada se mueve.
Si M5 baja en el núcleo menos de lo que pide el tope (0,044), no pasa y no se toca k.

**Si M5 no pasa:** criterio no cumplido, la cifra se escribe tal cual, k_DR4 vuelve a 75 y se
abre ticket de seguimiento. No se reajusta k con M5.

## Casos malos (calculados antes de fijar los listones donde el dato ya se había visto)

| caso | qué simula | listón que lo debe rechazar | valor | ¿rechaza? |
|---|---|---|---|---|
| DR4 con `c` de hoy (k = 75) | el fallo del ticket | criterio 5, M5 | núcleo 1,146 > 1,102 (visto, ADR 0052) | sí |
| doble conteo completo (k = 1e9) | sin `c` | criterio 5, M5 | núcleo 1,472, total 1,537 (visto) | sí |
| déficit (k = 1, DR4) | sin sintéticas en el núcleo | cota inferior | M13 0,788 < 0,901; NGC 6752 0,707 < 0,817 (este ADR) | sí |
| déficit en M5 (k = 1, DR4) | lo mismo en el campo que juzga | cota inferior, 0,844 | se corre tras el commit revisado; si pasa, la cota no tiene potencia en M5 y el criterio 2 queda «sin potencia» | — |
| `c` sobrepredicha fuera de muestra (k ≤ 20) | quitar luz de otros núcleos para cuadrar M13 | guarda | k = 20: peor +24,6 (NGC 6397, G 17-18) > 10 | sí |

**Potencia en el rango libre [30, 75].** Los listones de doble conteo y déficit de M5 no dependen
de k_DR4 (topes de σ y q_ref de DR3 fijos), y sus casos malos (k = 75 y k = 1e9; k = 1) quedan
fuera del rango o en su borde alto: se rechazan sea cual sea k_DR4. **Límite declarado:** un doble
conteo de menos de 2σ (0,102 en el núcleo de M5; 0,041 en su total) o un déficit de menos de
0,041 en el total no se ven.

## Guarda (fuera de M13 y M5)

`node scripts/spike_737_guarda.js`: en las 13 medibles de `dr4_722/medida.txt`, núcleo, celdas G 16-17
y 17-18 con DR4, modelo(k) − medida en puntos. **Sobrepredice** si alguna celda pasa de +10 (el
umbral del ADR 0050 con el signo contrario). Rejilla vista antes del ajuste (peor celda):

| k | 1 | 10 | 20 | 30 | 40 | 50 | 60 | 75 |
|---|---|---|---|---|---|---|---|---|
| peor | +100,0 | +81,7 | +24,6 | +8,1 | +1,6 | +0,6 | +0,3 | +0,2 |
| guarda | no | no | no | pasa | pasa | pasa | pasa | pasa |

De ahí el suelo del rango libre: 30. Es el control del mismo régimen: núcleos densos de la misma
lista ACS (ADR 0050), con DR4, donde varios miden ≈ 0 (NGC 6388, 6441, 7078, 6715).

## Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado:** tabla de casos malos.
- **Potencia en el rango libre:** listones independientes de k_DR4; límite de 2σ declarado.
- **Referencia no degenerada:** q divide por el modelo (∫Σ·S1), no por una celda juzgada; la cota
  usa q_ref de DR3, que no se juzga. M5 juzga 5 celdas (4 anillos y total).
- **Grados de libertad:** k_DR4 se ajusta con M13 y NGC 6752 y juzga M5, que no entra en el
  ajuste: no se restan g.l. en M5.
- **Forma frente a amplitud:** k es amplitud (adelanta o retrasa el codo de la aglomeración). Esta
  prueba mide conservación de flujo, no la forma: el desvío de forma del núcleo (HST mide 48,5 %
  en M5 G 16-17 y el modelo 0, `dr4_722/medida.txt`) sigue abierto en el ADR 0049.
- **Signo predicho:** k_DR4 baja q donde la densidad es alta (núcleo), que es donde sobra. Subir
  `gaiaM50` para DR4 (más profundidad) actuaría en el halo y en G > 18, donde m50 no es m_crowd,
  y dejaría el núcleo igual: signo nulo donde sobra, se descarta sin ajustarla.
- **Alcance:** solo `c` en campos DR4 (sintéticas y velo); fuera: k por régimen (ADR 0051), el
  núcleo de M3 (#721), la forma de `c` (ADR 0049), las estrellas dibujadas (ADR 0004: el criterio
  es de completitud y flujo, nunca de aspecto).
- **Controles del mismo régimen:** M5 es globular denso del mismo corte ACS que M13; la guarda,
  núcleos densos con DR4.
