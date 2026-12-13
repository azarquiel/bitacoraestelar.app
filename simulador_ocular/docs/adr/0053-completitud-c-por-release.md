Fecha: 2026-12-13
Estado: medido
Criterio **no cumplido**: M5 rechaza el k_DR4 ajustado. Cableado adoptado, k_DR4 = 75. Seguimiento: #735 (M10; #764 cerrado como duplicado).
Prerregistro revisado en d4a1520 y 23972cf (huecos cerrados en 23972cf y 53500f1).

# 0053 · La completitud `c` sabe con qué release se dibuja el campo

## Contexto

Issue #737 (épica #685, «Migrar a Gaia DR4»). Viene del ADR 0052 (#727): con DR4 y k = 75 el
núcleo de M5 cuenta dos veces la luz (q = 1,146 frente al tope 1,102). M13 ya daba lo mismo
(1,218 frente a 1,155, ADR 0048). Hoy hay un solo modelo de `c` con k = 75 para las dos releases
(ADR 0049: un solo modelo; ADR 0051: k por régimen, no adoptado).

## Decisión

Se prerregistra (lo corrido va en «Resultado»):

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
  (k_DR4) y uno DR3 o sin marca da los números de hoy (k = 75), en `completitud`, en
  `sinteticas` y por `pintarCumulo`.

**Signo físico.** DR4 resuelve más en el núcleo, así que su límite de aglomeración llega más
débil: m_crowd sube, `c` sube y salen menos sintéticas. Eso es k_DR4 < 75 (k grande = más
sintéticas: q crece con k en todos los ficheros de `dr4_684/` y `dr4_727/`).

## Resultado

Corrido sobre el cableado de cc5abd0. Salidas en `simulador_ocular/docs/validacion/dr4_737/`.

**Ajuste** (`ajuste.txt`): de 75 a 57, M13 no pasa el criterio 5 (núcleo 1,218 → 1,155); NGC 6752
pasa todo en cada k. **k_DR4 = 56**, primer k que pasa las dos líneas en los dos campos: M13
núcleo 1,149 ≤ 1,155, total 1,007; NGC 6752 total 0,976. La parada anticipada no actuó.
Las filas 55 a 52 de `ajuste.txt` se corrieron en el mismo lote, después del punto de parada que
fija la regla. No mueven k (la regla toma el mayor k que pasa) y no se usan en nada.

**Juicio, M5 con k = 56** (`conservacion_ngc5904_dr4_k56.txt`):

| | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total |
|---|---|---|---|---|---|
| q, k = 75 (ADR 0052) | 1,146 | 1,080 | 0,926 | 0,875 | 0,977 |
| q, k = 56 | **1,112** | 1,043 | 0,904 | 0,843 | 0,947 |
| tope criterio 5 | 1,102 | 1,092 | 1,075 | 1,072 | 1,041 |

1. Doble conteo: **NO PASA**. El núcleo queda 0,010 por encima del tope.
2. Déficit: pasa, 0,947 ≥ 0,844. M5 con k = 1 da 0,701 y NO PASA
   (`conservacion_ngc5904_dr4_k1.txt`): el criterio tiene potencia en M5.
3. Signo: pasa. q baja en los cinco. La predicción de que el núcleo baja más que ≤2 no se cumple:
   −0,034, −0,037, −0,022, −0,032 | −0,030. Bajar k quita luz casi por igual en todos los anillos,
   no donde sobra.
4. DR3 intacto: pasa. M13, NGC 6752, M5 y NGC 6397, DR3 k = 75, salen byte a byte iguales a sus
   ficheros versionados (`dr4_684/`, `dr4_727/`) por el camino nuevo (SHA-256 en `intacto.txt`).

Guarda en k = 56 (`guarda_k56.txt`): peor celda +0,3, pasa (informa). NGC 6397 en k = 56 (informa): 0,944, 1,132,
0,857 | 0,963, pasa las dos líneas sin potencia.

**Decisión, la prerregistrada:** criterio no cumplido. k_DR4 vuelve a 75 y producción dibuja DR4
igual que hoy: M5 DR4 sin `--k` sale byte a byte igual a `dr4_727/conservacion_ngc5904_dr4_k75.txt`
(`intacto.txt`). Ticket de seguimiento: #735 (#764 cerrado como duplicado).
El cableado se queda: `c` ya sabe la release, y un k o una forma de DR4 futuros solo cambian
`gaiaCrowdingKDr4` o la rama `'dr4'` de `completitud`. El seguimiento va por la forma de `c`
(ADR 0049) y trata M5 como visto. El resultado de la predicción de signo dice por qué: un k solo
no separa el núcleo del resto.

## Lo ya visto (se declara)

| dato | dónde | cifra |
|---|---|---|
| M13 DR4, k 75 / 50 / 1 / 1e9 | ADR 0048, 0049; k = 1 en `dr4_737/` | núcleo 1,218 / 1,141 / 0,813 / —; total 1,038 / 0,997 / 0,788 / 1,661 |
| NGC 6752 DR4, k 75 / 50 / 1 | ADR 0048, 0049; k = 1 en `dr4_737/` | total 1,006 / 0,965 / 0,707; criterio 5 ya PASA en k = 75 |
| M5 DR4, k 75 / 1e9 | ADR 0052 | núcleo 1,146 / 1,472; total 0,977 / 1,537 |
| NGC 6397 DR4, k 75 / 1e9 | ADR 0052 | núcleo 0,974 / 1,756; total 0,987 / 1,914 |
| HST, transferencia DR3→DR4 | `dr4_684/k.txt` | k_DR4 = 65 (61-400, Δχ² ≤ 40,7), sin potencia (P2 no mueve k) |
| guarda: modelo(k) − HST en el núcleo, 13 medibles **incluidos M5 y NGC 6397**, k = 1…75 | `dr4_737/guarda.txt` | ver «Guarda» |
| flujo DR4 − DR3 por G y anillo, M13 y NGC 6752 | diagnóstico a mano, sin salida versionada | el grueso de la ganancia del núcleo cae en G < 18, donde nacen las sintéticas (V ≤ 18,068); no entra en ninguna regla ni listón |

**Sin ver:** la **conservación** (q del arnés) de M5 y NGC 6397 con DR4 en cualquier k distinto
de 75 y 1e9. De esos dos conos sí se vio, en la guarda, la `c` del modelo frente a HST en sus
celdas de núcleo G 16-18 para k = 1…75: no es q, pero sale del mismo cono y de la misma `c(k)`.
Por eso M5 y NGC 6397 no cuentan en el veredicto de la guarda. El corte por G no se ha corrido
en los conos de M5 ni de NGC 6397.

## Regla de ajuste (campos de ajuste: M13 y NGC 6752)

Órdenes (las del ADR 0048, sin tocar; `V = simulador_ocular/docs/validacion`):

```
node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $V/dr4_684/m13_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.13 --q-ref 0.950 --k <k>
node scripts/harness_fusion_blending.js --cumulo 'NGC 6752' --gaia $V/dr4_684/ngc6752_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.88 --q-ref 0.908 --k <k>
```

**Predicado** pasa(k): las dos órdenes imprimen `PASA` en las dos líneas, «ADR 0048 (#684,
criterio 5)» y «ADR 0048 (#684, cota inferior)». Se juzga por esas dos líneas, no por q.

k_DR4 = **el mayor entero k en [23, 75] con pasa(k)**.

- El mayor: el cambio mínimo desde k_DR3 que quita el doble conteo.
- Búsqueda: de 75 hacia abajo, a paso 1 (cada corrida ≈ 1 min). Se para en el primer k que
  pasa. Si el criterio 5 pasa en un k pero la cota inferior falla, ningún k menor puede pasar
  si q_total baja con k: se para ahí y no pasa ninguno. Si al parar q_total no ha bajado
  respecto al k anterior, no se para: se sigue a paso 1 hasta 23.
- El suelo 23 lo pone la guarda (abajo), fijada antes de ajustar. Solo actúa si M13 pide k < 30
  (con k = 50 ya pasa el núcleo de M13: 1,141 ≤ 1,155, ADR 0049).
- NGC 6752 ya pasa el criterio 5 en k = 75: el doble conteo lo decide de hecho M13; NGC 6752
  aporta la cota inferior.
- Si ningún k de [23, 75] pasa: el criterio queda **no cumplido**, k_DR4 = 75 (producción igual
  que hoy, con el cableado puesto) y se abre ticket de seguimiento por la forma de `c`
  (ADR 0049). No se baja de 23 para forzar el verde. M5 se corre igual (con k_DR4 = 75 da lo del
  ADR 0052) y el criterio 4 (DR3 byte a byte) se comprueba igual: el cableado entra.

M13 y NGC 6752 ajustan, así que **no juzgan**: se informa su tabla en k_DR4.

El ajuste de HST (k_DR4 = 65) no fija k: sus celdas no tienen potencia (`k.txt`, «Potencia: NO»).
El sesgo A de Fabricius acota solo k_DR3 (su Tabla A.1 es EDR3). Lo que acota k_DR4 por abajo es
la cota inferior de q_total y la guarda.

## Juicio (campo fuera de muestra: M5)

Con k_DR4 fijado, se corre M5 con DR4, sin `--k` (el de producción):

```
node scripts/harness_fusion_blending.js --cumulo 'NGC 5904' --gaia $V/dr4_722/ngc5904_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.03 --q-ref 0.885
```

**Cumplido** si pasan a la vez:

1. **Doble conteo** (ADR 0048, criterio 5): q ≤ 1 + 2σ en ≤0,25, ≤0,5, ≤1, ≤2 r_h y total:
   topes 1,102, 1,092, 1,075, 1,072 | 1,041 (2σ de `dr4_727/conservacion_ngc5904_dr4_k75.txt`).
   El núcleo cuenta aunque el arnés lo marque «sin pot.»: con k = 75 el criterio 5 de M13 y de M5
   sale NO PASA solo por esa celda. El veredicto de M5 depende sobre todo de ella, con 0,044 de
   margen sobre el tope (límite declarado abajo).
2. **Déficit** (ADR 0048, cota inferior): q_total ≥ 0,885 − 0,041 = 0,844.
3. **Signo** (abajo): q(k_DR4) ≤ q(75) en cada anillo juzgado de M5. Signo contrario ⇒ no
   cumplido aunque 1 y 2 pasen.
4. **DR3 intacto:** los cuatro DR3 k = 75 (M13, NGC 6752, M5, NGC 6397) salen byte a byte iguales
   a los ficheros versionados (M13 y NGC 6752 con su `--q-ref`), por el camino nuevo.

**Comprobación, sin voto:** la guarda en k_DR4. Pasa en todo [23, 75] por construcción (de ahí
sale el suelo), así que no tiene potencia como criterio y se informa.

NGC 6397 se corre igual (`--q-ref 0.924`, `--rmax-rh 1.24`) y **solo informa**: su Δq mínimo
visible es 0,429 en el núcleo y 0,242 en el total (ADR 0052), sin potencia para el doble conteo.

**Predicción (signo).** En M5, q(k_DR4) ≤ q(75) en cada anillo; la bajada es mayor en ≤0,25 y
≤0,5 que en ≤2, porque k solo mueve m_crowd, que pesa donde la densidad es alta. Con DR3 nada se
mueve. Si M5 baja en el núcleo menos de lo que pide el tope (0,044), no pasa y no se toca k.

**Si M5 no pasa:** criterio no cumplido, la cifra se escribe tal cual, k_DR4 vuelve a 75 y se
abre ticket de seguimiento. No se reajusta k con M5. Ese ticket trata M5 como **visto**: no podrá
juzgar con él.

## Casos malos (calculados antes de fijar los listones donde el dato ya se había visto)

| caso | qué simula | listón que lo debe rechazar | valor | ¿rechaza? |
|---|---|---|---|---|
| DR4 con `c` de hoy (k = 75) | el fallo del ticket | criterio 5, M5 | núcleo 1,146 > 1,102 (visto, ADR 0052) | sí |
| doble conteo completo (k = 1e9) | sin `c` | criterio 5, M5 | núcleo 1,472, total 1,537 (visto) | sí |
| déficit (k = 1, DR4) | sin sintéticas en el núcleo | cota inferior | M13 0,788 < 0,901; NGC 6752 0,707 < 0,817 (`dr4_737/`) | sí |
| déficit en M5 (k = 1, DR4) | lo mismo en el campo que juzga | cota inferior, 0,844 | se corre **después** de fijar k_DR4 y de juzgar M5; no puede mover k ni el veredicto: solo etiqueta el criterio 2 «sin potencia en M5» si pasa | — |
| `c` sobrepredicha fuera de muestra (k ≤ 22) | quitar luz de otros núcleos para cuadrar M13 | guarda (11 controles) | k = 22: peor +10,6; k = 20: +14,1 > 10 | sí |

**Potencia en el rango libre [23, 75].** Los listones de doble conteo y déficit de M5 no dependen
de k_DR4 (los 2σ son los mismos en los ficheros k75 y k1e9 de M5; q_ref es de DR3), y sus casos
malos (k = 75 y k = 1e9; k = 1) quedan fuera del rango o en su borde alto: se rechazan sea cual sea
k_DR4. La guarda se barrió a paso 1 en [20, 30] y en 35, 40, 50, 55, 60, 65, 70, 75
(`dr4_737/guarda.txt`); la peor celda baja con k en todos los puntos. **Límite declarado:** un
doble conteo de menos de 2σ (0,102 en el núcleo de M5; 0,041 en su total) o un déficit de menos
de 0,041 en el total no se ven.

## Guarda (fuera de M13 y M5)

`node scripts/spike_737_guarda.js` (salida en `dr4_737/guarda.txt`): en las medibles de
`dr4_722/medida.txt`, núcleo, celdas G 16-17 y 17-18 con DR4, modelo(k) − medida en puntos.
**Sobrepredice** si alguna celda pasa de +10 (el umbral del ADR 0050 con el signo contrario).
Vota con los **11 controles independientes** (sin M5, que juzga, ni NGC 6397, que informa); los
13 se imprimen y solo informan. Peor celda, vista antes del ajuste:

| k | 1 | 10 | 20 | 21 | 22 | 23 | 25 | 28 | 29 | 30 | 40 | 50 | 75 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 11 controles | +100,0 | +81,7 | +14,1 | +11,9 | +10,6 | +9,4 | +7,5 | +5,4 | +4,8 | +4,3 | +1,6 | +0,6 | +0,2 |
| guarda | no | no | no | no | no | pasa | pasa | pasa | pasa | pasa | pasa | pasa | pasa |
| los 13 (informa) | +100,0 | +81,7 | +24,6 | +21,5 | +18,5 | +16,9 | +14,5 | +10,8 | +9,4 | +8,1 | +1,6 | +0,6 | +0,2 |

De ahí el suelo del rango libre: 23. Con los 13 saldría 29; si k_DR4 cae en [23, 28] se escribe
que M5 o NGC 6397 sobrepredicen allí (en M5 o en NGC 6397, celda G 17-18). Es el control del
mismo régimen: núcleos densos de la misma lista ACS (ADR 0050), con DR4, donde varios miden ≈ 0
(NGC 6388, 6441, 7078, 6715).

## Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado:** tabla de casos malos.
- **Potencia en el rango libre:** listones de M5 independientes de k_DR4; guarda a paso 1 en el
  borde; límite de 2σ declarado.
- **Referencia no degenerada:** q divide por el modelo (∫Σ·S1), no por una celda juzgada; la cota
  usa q_ref de DR3, que no se juzga. M5 juzga 5 celdas (4 anillos y total).
- **Grados de libertad:** k_DR4 se ajusta con M13 y NGC 6752 y juzga M5, que no entra en el
  ajuste: no se restan g.l. en M5.
- **Forma frente a amplitud:** k es amplitud (adelanta o retrasa el codo de la aglomeración). Esta
  prueba mide conservación de flujo, no la forma: el desvío de forma del núcleo (HST mide 48,5 %
  en M5 G 16-17 y el modelo 0, `dr4_722/medida.txt`) sigue abierto en el ADR 0049.
- **Signo predicho:** k_DR4 baja q donde la densidad es alta (núcleo), que es donde sobra; signo
  contrario en M5 ⇒ no cumplido. Subir `gaiaM50` para DR4 (más profundidad) actuaría en el halo y
  en G > 18, donde m50 no es m_crowd, y dejaría el núcleo igual: signo nulo donde sobra, se
  descarta sin ajustarla.
- **Alcance:** solo `c` en campos DR4 (sintéticas y velo del arnés); fuera: k por régimen (ADR
  0051), el núcleo de M3 (#721), la forma de `c` (ADR 0049), las estrellas dibujadas (ADR 0004:
  el criterio es de completitud y flujo, nunca de aspecto).
- **Controles del mismo régimen:** M5 es globular denso del mismo corte ACS que M13; la guarda,
  11 núcleos densos con DR4, sin los dos campos que juzgan o informan.

## Revisiones

- **Revisión 1** (subagente limpio, sobre d4a1520). Huecos cerrados en el commit siguiente:
  1. La celda «déficit en M5, k = 1» queda vacía y su corrida va después del juicio.
  2. La guarda se barre a paso 1 en el borde, con la salida versionada.
  3. M5 y NGC 6397 salen del voto de la guarda; el suelo pasa de 30 a 23. **Este cambia la regla.**
  4. La frase de lo no visto se corrige.
  5. La guarda pasa a ser comprobación sin voto.
  6. Se declara que M13 decide el doble conteo.
  7. Se escriben las órdenes del ajuste y el predicado.
  8. Se añade: signo contrario ⇒ no cumplido.
  9. El núcleo de M5 cuenta aunque el arnés lo marque «sin pot.».
  10. El seguimiento trata M5 como visto.
- **Revisión 2** (el mismo subagente, sobre 23972cf): sin huecos de fondo. Menores cerrados en el
  commit siguiente: si q_total no baja al parar, se sigue a paso 1; qué se corre si no pasa ningún
  k; `dr4_737/README.md` con las órdenes; el suelo solo actúa si M13 pide k < 30.
