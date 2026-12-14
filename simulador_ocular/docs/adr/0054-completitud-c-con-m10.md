Fecha: 2026-12-13
Estado: medido
Criterio **no cumplido**: ni la principal ni la variante pasan; sus dos casos malos suspenden (6 se cumple). No se adopta; límite declarado. k = 75 en las dos releases; la costura queda sin tabla cargada.

# 0054 · La completitud `c` con M10 (Cantat-Gaudin et al. 2023)

## Contexto

Issue #735 (hija de #590, sub-issue de #716). Los ADR 0051 (k por régimen) y 0053 (k por release)
no cierran el doble conteo del núcleo de M13 con DR4 (q 1,218 frente al tope 1,155) ni el de M5
(1,146 frente a 1,102). Bajar k quita luz casi por igual en todos los anillos (ADR 0053). Antes de
otra perilla empírica se prueba un modelo publicado de la función de selección de Gaia, con la
sigmoide fijada por la literatura.

Respuestas del dueño a las preguntas de #735
([comentario](https://github.com/azarquiel/bitacoraestelar.app/issues/735#issuecomment-7674357527)):

- P1: opción A (M10).
- P2: un ciclo, con una sola variante. Si falla, el límite declarado cubre el núcleo de M13 (1,218)
  y el de M5 (1,146).
- P4: listón sin relajar: cada cúmulo con su tope 1 + 2σ; anillos 0,9-1,1.
- P3 (2026-12-13): M10 sale del cono de la release que se dibuja, y se declara el límite de escala.

## Decisión

Se prerregistra (lo corrido irá en «Resultado»).

### La función

**S(G | M10)**: la del código de GaiaUnlimited, `src/gaiaunlimited/selectionfunctions/surveyTCG.py`,
commit 7472a9a, `sigmoid` (l.256-272) y `m10_to_completeness` (constantes l.291-302):

```
S = 1 − (0,5·(tanh((G − x)/y) + 1))^z
p = a·M10 + b                    si M10 ≤ M_break
p = c·M10 + (a − c)·M_break + b  si no                  (p ∈ {x, y, z})
ax 0,9848761  bx 0,6473156  cx 0,6929085
ay −0,0039354 by 0,2230529  cy −0,0933188
az 0,0061441  bz 0,0368171  cz 0,3514056   M_break 20,5193696
```

- Se usa la forma del código y no la ec. 1 del paper. Extraída del PDF, la ec. 1 da S → 0 en las
  estrellas brillantes.
- Las constantes del código difieren de la Tabla 1 en bx (0,649) y bz (0,034). Las dos caen
  dentro del intervalo posterior del paper.
- Test del portado a JS: tres puntos calculados con las dos funciones del paquete en 7472a9a, sin
  tocar (`simulador_ocular/docs/validacion/dr4_735/fixture_s.txt`):

  | G | M10 | S |
  |---|---|---|
  | 16,5 | 17,2 | 0,863887 |
  | 17,5 | 19,0 | 0,978768 |
  | 20,5 | 21,1 | 0,998197 |

**M10(r)**: la mediana de G de las fuentes con `astrometric_matched_transits ≤ 10` y G publicada.
No se filtra por astrometría (es la ADQL del paquete, l.190-194). Sale del cono de la release que
se dibuja: DR3 con DR3 y DR4 con DR4.

**Geometría**: centro del cúmulo y r_h de `BITACORA_GLOBULARES` (Harris 2010), los mismos que
usan `harness_fusion_blending.js`, `spike_684_k.js` y `test_completitud_fabricius.js`.

**Anillos de M10** (en r_h): 0-0,125, 0,125-0,25, 0,25-0,5, 0,5-1, 1-2 y 2-4.

- Un anillo con menos de **20 trazadores** (el mínimo del paquete) se funde con el de fuera, y así
  hasta llegar a 20. Si el último no llega, se funde con el de dentro.
- La salida imprime cada fusión. Fundir nunca activa la variante.
- **Centro de un anillo** = (r_in + r_out)/2, tras fundir.
- **Continuidad en r** (invariante 7: un escalón dibuja anillos): M10(r) es lineal en r entre los
  centros. Por dentro del primer centro y por fuera del último es constante (también más allá de
  4 r_h, donde el arnés de conservación sigue hasta 8 r_h).

**Fracción del subconjunto** f(G, r): de las entradas con G del cono, la fracción que cuenta en
`c` (`cuentaEnC`: 5/6p y BP−RP; es lo que miden la Tabla A.1 y la métrica HST).

- Se mide en los mismos anillos, ya fundidos, con este corte en G: ≤ 14, luego de 1 en 1 mag
  hasta 21, y > 21.
- Fusión de celdas de G, **común a todos los anillos** del par (cúmulo, release), para que el
  cociente de f_rel tenga siempre la misma celda: se recorre de brillante a débil; si la celda
  siguiente (más débil) tiene menos de 20 entradas en cualquier anillo (ya fundido), se quita el
  borde entre ella y la actual, iterando hasta
  que todas tengan ≥ 20 en todos. La última, si no llega, se funde con la anterior.
- Misma interpolación lineal en r que M10. Constante dentro de cada celda de G.
- **Se usa relativa al campo**: f_rel(G, r) = f(G, r) / f(G, anillo más externo). `c_campo`
  (`gaiaM50` = 20, ADR 0039) es la `c` de hoy en el halo, y la de hoy ya pasa los criterios ahí.
  Con f absoluta, la pérdida del subconjunto que ya recoja `c_campo` se contaría dos veces. Con
  f_rel, en el anillo más externo vale 1 y el límite débil queda el de hoy. Celda con f = 0 en el
  anillo externo: f_rel = 1.
- **Enmienda 1 (2026-12-13), retirada el mismo día sin correr criterio alguno.** Proponía
  f_rel = 1 en anillos con M10 ≥ M_break (20,52), con el motivo «en NGC 5466 no hay crowding y
  Gaia separa las estrellas». La Tabla A.1 lo desmiente: en NGC 5466 la completitud núcleo/fuera es
  79/97 = 0,81 (G 18-20), 46/67 = 0,69 (19-21) y 14/21 = 0,67 (20-22). La f_rel previa (0,76 y
  0,46) seguía un déficit real. Gaia pierde estrellas en el núcleo aunque M10 no mida crowding.
  Vigente: la regla de e432d29, f_rel en todos los anillos. Revisión R5.
- f_rel no se ajusta a HST ni a q, pero **se mide en el cono juzgado**: su numerador es el de la
  `c` medida. Es una corrección empírica por celda, no un parámetro de literatura. Lo que se prueba
  con independencia es S. Defensas: el criterio 6 y el informe sin veredicto con f_rel = 1 (abajo).

**La `c` nueva**:

```
c(m, r) = min( 1, f_rel(G, r) · min( c_campo(m), S(G | M10(r)) ) )
G = m + gMenosV(bprp(m − dm))           (la conversión de gCorte, sin tocar)
c_campo(m) = 1 / (1 + 10^((m − gaiaM50)/gaiaAncho)),  gaiaM50 = 20,0, gaiaAncho = 0,4
```

- El `min(1, …)` de fuera evita c > 1 cuando el ruido da f_rel > 1 en G brillante. f_rel no se
  recorta.
- Sustituye a m_crowd(r; k). El corte de #594 (`gCorte`) se aplica igual que hoy.
- **Por qué `min` y no producto.** S ya lleva el límite débil, y c_campo también. El producto lo
  contaría dos veces.
- Con M10 de campo (≈ 21; `dr4_735/escala_m10.txt`), S vale ≈ 1 en G ≤ 20, y `min` deja el límite
  débil a c_campo, como hoy.
- **Costura**: entra por la misma `completitud(m, rAs, gCorte, release)` de
  `resources/js/bitacora-cumulos.js`. La tabla se elige por la `release` que se pasa; sin release,
  la `c` de hoy (lo exige `test_completitud_release.js`, l.48). Sus l.49-50 («'dr3' = la c de hoy»,
  «'dr4' = cConK(K4)») usan M13, un par juzgado: pasan a «par sin tabla = la c de hoy» con un
  cúmulo no juzgado, más una aserción nueva para la tabla de M13.
- **Producción**: el único llamador, `resources/js/bitacora-gaia-render.js` l.3301, pasa hoy
  `release: dr4 ? 'dr4' : undefined`; pasa a `dr4 ? 'dr4' : 'dr3'` (las filas sin marca de release,
  banco viejo, son DR3). Sin eso la tabla DR3 no llega nunca a producción. `undefined` solo lo pasan
  llamadores ajenos al render y da la c de hoy. Test nuevo: el render con catálogo DR3 de M13 usa
  la tabla DR3.
- Cambios en los arneses (hoy llaman `completitud(m, r)` sin release): cada uno pasa la release
  explícita, DR3 en los criterios 1, 2, 3 y 4b, DR4 en 3b, 4a y 5. En `spike_684_k.js` las celdas
  DR3 y DR4 llevan cada una su release. La caché de `modelo` se indexa por (k, tabla), para que
  principal, variante, caso malo y f_rel = 1 no se pisen en un mismo proceso.
  `spike_737_guarda.js` añade una columna «M10» junto a la de k = 75.
- `harness_fusion_blending.js`: `REL_C = RELEASE` (hoy l.41 da `undefined` en DR3, que es la c de
  hoy); `momentos()` (l.147-160) y l.555 pasan la release, y a `pob.velo` se le da una closure con
  ella; `cacheMom` (l.164) se indexa por (r, tabla). Aborta si RELEASE ∉ {dr3, dr4} (hoy `--gaia` sin `--release` da
  `'?'`, l.37, y saldría la c de hoy sin avisar). El resto de la cadena, idéntico.

**Sin tabla**: un par (cúmulo, release) sin tabla usa la `c` de hoy, con k = 75.

### Variante (la única; familia de dos)

Los anillos se cortan en 1,5′. Dentro de 1,5′ hay una sola celda 0-1,5′ (la «core» del paper),
con un M10 y una f, el mismo mínimo de 20 (si no llega, se funde hacia fuera) y centro en 0,75′.
Fuera de 1,5′ quedan los anillos de la principal, recortados en 1,5′, con las mismas reglas.

- **Solo se corre si la principal suspende algún criterio.** Si la principal pasa, la variante no
  se mira.
- Familia de dos intentos: el falso aprobado es ≤ 2α (Bonferroni). La variante pasa todos los
  criterios (1-8) y el signo, igual que la principal.
- Si las dos suspenden, se acaba el ciclo. Quedan como límite declarado (ADR 0039, punto 3) el
  núcleo de M13 con DR4 (1,218) y el de M5 (1,146), y no se abre otra hija.

### Datos

`scripts/spike_735_descargar.py` (se escribe y corre **después** de este commit) baja conos ESA
con `astrometric_matched_transits`. Columnas: ra, dec, g, bp_rp, p56, t. Por criterio:

| criterio | release | cúmulos | radio |
|---|---|---|---|
| 1 Tabla A.1 | DR3 (la A.1 es EDR3; misma astrometría) | los 26 de `fabricius_tabla.js` | 4 r_h o 132″, el mayor |
| 2 M3 | DR3 | NGC 5272 | 4 r_h |
| 3 controles | DR3 | los 12 de #722 | 4 r_h |
| 3b guarda | DR4 | los 13 medibles de `spike_737_guarda.js` | 4 r_h |
| 4 conservación | DR4 y DR3 | M13, NGC 6752, M5 (y NGC 6397 en DR3) | 4 r_h |
| 5 HST M13 | DR4 | M13 (el cono del 4) | — |

- Un cono que llega a las 50 000 filas del modo síncrono no vale: se baja por ESA asíncrono.
- La tabla de M10 y f_rel por cúmulo, anillo y release la genera un script en
  `simulador_ocular/docs/validacion/dr4_735/`, que escribe `resources/js/bitacora-cumulos-m10.js`
  (`window.BitacoraM10[cúmulo][release]`, cargado con `<script>` antes de `bitacora-cumulos.js`;
  entra en la lista de despliegue).
- M10 de los campos juzgados no se ha calculado antes de este commit.
- **Alcance en producción**: solo llevan tabla los pares (cúmulo, release) juzgados aquí; los
  que solo informan (NGC 6397 en 3b y 4b) no llevan. Los demás
  siguen con k = 75.

## Criterios (los de #735 más los heredados de #737; la regla se adopta solo si pasan todos)

1. **A y B** de `test_completitud_fabricius.js`, sin cambiar su definición: A (sesgo de las celdas
   sin M13) en ±3; B (rms de M13) ≤ 10.
   - **Mejora ≥ 5 % sobre `main` donde actúa:** rms_main ≥ 1,05 · rms_nueva en las celdas de la
     A.1 donde |c_nueva − c_main| > 1 punto (definición del ADR 0051, revisión H1).
   - Hacen falta **≥ 3 celdas** con |Δc| > 1 punto. Con menos, la mejora no se puede medir y el
     criterio 1 cuenta como no cumplido.
   - Dentro de muestra en el sentido de 0051: estas celdas calibraron k = 75 de `main`.
2. **M3** (`spike_684_k.js`): celdas G 16-17 y 17-18 del núcleo. Pasa si |d| < 10 en las dos.
   **Convención en todo este ADR: d = c_medida − c_modelo** (la del ADR 0050, l.105, y la del
   ticket). Hoy G 16-17 da +34,3 (medida 34,4, modelo 0,1; ADR 0051 l.265).
3. **Controles**: las 12 celdas G 16-17 del núcleo de #722, en DR3. Pasa si ninguna queda en
   |d| ≥ 10.
   - Excepción N1 del ADR 0051: NGC 6397 (+11,1 con `main`) solo rechaza si la regla lo aleja,
     es decir |d_nueva| ≥ 10 y |d_nueva| > |d_main|.
   - **3b. Guarda de #737 en DR4** (`spike_737_guarda.js`, regla del ADR 0053): ninguna celda con
     d < −10 (`guarda.txt` escribe modelo − HST: > +10). M5 y NGC 6397 informan y no cuentan, como en 0053.
4. **Conservación** (`harness_fusion_blending.js`, con las órdenes del ADR 0053: `--q-ref` y
   `--rmax-rh` de cada cúmulo). Topes 1 + 2σ por anillo (≤0,25 | ≤0,5 | ≤1 | ≤2 | total) y cota
   inferior de q_total:
   - **M13**: 1,155 | 1,108 | 1,082 | 1,084 | 1,049; q_total ≥ 0,901 (ADR 0048, l.357-359).
   - **NGC 6752**: 1,172 | 1,165 | 1,140 | — | 1,091; q_total ≥ 0,817 (ADR 0048, l.360-362).
   - **M5** (P4): 1,102 | 1,092 | 1,075 | 1,072 | 1,041; q_total ≥ 0,844 (ADR 0053, l.55-58).
   - M13 y NGC 6752 además: ningún anillo juzgado fuera de 0,9-1,1. M5 no se juzga con esa banda:
     su q_ref de DR3 ya es 0,885.
   - **4a, DR4**: los tres cúmulos.
   - `--q-ref` y las cotas son los fijos del ADR 0053, con `main`: no se recalculan con la regla
     nueva.
   - **4b, DR3**: los tres cúmulos con los mismos topes y cotas (el 2σ sale de la dispersión del
     modelo, y es el mismo en los ficheros DR3 y DR4 de `dr4_727/`; M5 en DR3 con `main` pasa:
     núcleo 1,032, total 0,885 ≥ 0,844). NGC 6397 informa (sin potencia, ADR 0052).
     `dr4_737/intacto.txt` deja de valer como «byte a byte»: la regla cambia DR3 a propósito, y 4b
     lo sustituye.
   - **Banda 0,9-1,1** (solo M13 y NGC 6752; M5 no se juzga con banda ni en 4a ni en 4b): en 4a,
     todo anillo juzgado dentro. En 4b, un anillo dentro con `main` sigue dentro; uno fuera con
     `main` (NGC 6752 DR3 ≤0,5: 0,856, ADR 0048 l.361) cumple |q_nueva − 1| ≤ |q_main − 1|.
     Los anillos que el arnés marca «sin pot.» cuentan para topes y banda, como en el ADR 0053.
5. **Celda HST del núcleo de M13**, G 16-17, DR4 (`spike_684_k.js`): |d| < 10, es decir
   c_modelo en [63,9, 83,9]. Hoy (k = 75, `dr4_684/k.txt` l.21): medida 73,9, modelo 0,3,
   d = +73,6. El «−16,2» del ticket era la celda DR3 con la forma ancha del ADR 0049 (l.295), no
   adoptada: no es `main` ni DR4. El listón es mucho más duro de lo que el ticket suponía.
6. **Caso malo**: M10 = 21,1 en todos los anillos (el campo abierto de `dr4_735/escala_m10.txt`),
   con la misma f_rel. **Suspende si incumple al menos uno de los criterios 1-5 (incluidos 3b, 4a
   y 4b).** Tiene que
   suspender. Si no suspende, la regla no se adopta: el aprobado vendría de f_rel y no de M10. Se
   corre con la principal y, si se corre, con la variante; el de la variante usa la f_rel de la
   variante.
7. **Forma frente a amplitud**: en M5 y en NGC 6752 (DR4), con Δq respecto a k = 75 y «ext» el
   anillo juzgado más externo (≤2 r_h en M5; ≤1 r_h en NGC 6752, que no tiene ≤2):
   - Δq(≤0,25) − Δq(ext) ≤ −0,02, **y**
   - Δq(≤0,25) ≤ Δq(≤0,5).
   - Si no, la regla solo mueve la amplitud, como k, y no se adopta.
   - Margen: bajar k a 56 en M5 (ADR 0053, l.53-54) da Δq −0,034 | −0,037 | −0,022 | −0,032:
     diferencia núcleo − ≤2 = −0,002, y ≤0,5 baja más que el núcleo. Falla las dos condiciones.
     En NGC 6752 (k = 56 `dr4_737/conservacion_ngc6752_dr4_k56.txt` frente a k = 75
     `dr4_684/conservacion_ngc6752_dr4_k75.txt`): Δq −0,035 | −0,021 | −0,035, diferencia
     núcleo − ≤1 = 0,000: falla la primera; la segunda pasa. En NGC 6752 discrimina solo la
     primera. Sus tres anillos salen «sin pot.».
   - El −0,02 se fijó después de ver esas cifras (diez veces la diferencia de k = 56 en M5).
8. **Signo** (sección siguiente): una celda con el signo al revés ⇒ no cumplido, aunque pasen 1-7.
   |Δc| ≤ 0,1 punto (o |Δq| ≤ 0,001) cuenta como signo al revés.

**Informes sin veredicto**:

- Todos los criterios con f_rel = 1 (cuánto aporta S sola).
- Bootstrap (1000) de M10 por anillo y el intervalo de c que da en cada celda juzgada.
- Por cúmulo: f(G, ext) / f(G, campos de b alta de `escala_m10.txt`), y mCrowd(k = 75) en el
  centro del anillo externo. Más de un 5 % por debajo del campo se marca: f_rel infla ahí la c de
  los anillos de dentro.
- M3 con DR4, G 16-17 (hoy d = +59,3 con k = 75; −59,3 en `dr4_737/guarda.txt`, que usa
  modelo − medida): la guarda solo vigila la sobrepredicción.

**Si pasa:**

- Se adopta en producción para los pares juzgados (ver «Alcance en producción»).
- Cierra #716.

**Si no pasa** (con la variante): criterio no cumplido, `main` queda igual y #716 se cierra como
«not planned».

## Signo predicho

Se juzga sobre c_nueva − c_main en la celda y sobre q, no sobre S sola (f_rel también mueve c):

| celda | hoy | signo de c_nueva − c_main |
|---|---|---|
| M13 núcleo, A.1 core G 15-17 (DR3) | c 7,6 (Tabla A.1: 35) | sube |
| M13 núcleo HST G 16-17 (DR4) | d +73,6 | sube (≥ 63,6 puntos para pasar el 5) |
| M3 núcleo G 16-17 (DR3) | d +34,3 | sube (> 24,3 puntos para pasar el 2) |
| NGC 6397 núcleo G 16-17 (DR3) | d +11,1 | signo exigido (criterio 8): sube, c_nueva > c_main (0,294, ADR 0050 l.324). **Visto `tabla.txt`:** M10 17,425 (S ≈ 0,89) y f_rel 0,26 ⇒ c ≈ 0,23 < 0,294, d ≈ +17: se predice que suspende el 3 (N1) y el 8 |
| q del núcleo de M13 (DR4) | 1,218 | baja |

- Las cuatro celdas piden subir c en el núcleo, y q del núcleo tiene que bajar: el freno es la
  conservación (4) y la cota inferior de q_total, que rechazan subir c de más.
- En M5 y NGC 6752, q del núcleo baja más que q del anillo ext (≤2 r_h en M5, ≤1 r_h en
  NGC 6752; criterio 7).
- En M13 G 16-17 la c medida pasa de 0,306 (DR3) a 0,739 (DR4), y |ΔM10| entre releases es
  ≤ 0,28 en `escala_m10.txt`: S apenas cambia, el factor ≈ 2,4 lo pone f_rel. Se predice
  f_rel_DR4 / f_rel_DR3 ≈ 2 en el núcleo de M13 (**visto en `tabla.txt`: 0,56 / 0,23 = 2,4**). Si sale ≈ 1, la regla no puede cuadrar a la vez la
  A.1 en DR3 y el 5 en DR4 (se informa).

## Lo ya visto (se declara)

| dato | dónde | cifra |
|---|---|---|
| M13, M5, NGC 6752, NGC 6397 con DR4 y k 75 / 56 / 1 / 1e9 | ADR 0048, 0049, 0052, 0053 | p. ej. núcleo de M13 1,218 y de M5 1,146 con k 75 |
| los mismos cuatro con DR3 y k 75 | ADR 0048, 0053 (`intacto.txt`) | p. ej. M13 núcleo 1,106 |
| M3 y los 12 controles con `main` | ADR 0050, 0051 | M3 +34,3; NGC 6397 +11,1 |
| guarda DR4 en k 1…75 | ADR 0053 (`dr4_737/guarda.txt`) | — |
| HST M13 G 16-17 con `main` | `dr4_684/k.txt` l.5 y l.21 | DR3 +30,3; DR4 +73,6 |
| Tabla A.1 con `main` | ADR 0039, 0051 | A y B pasan |
| escala de M10 DR3 frente a DR4 | `dr4_735/escala_m10.txt` (769114a) | campos vacíos \|ΔM10\| ≤ 0,18; NGC 6266 y NGC 6864, fuera de todo criterio: 7 de 8 anillos dentro de 3 puntos de c |

| M10 y f_rel de todos los pares (cúmulo, release) | `dr4_735/tabla.txt` (e432d29; vigente) | núcleo de M13: M10 17,50 (DR3) y 17,58 (DR4); f_rel G 16-17 0,23 y 0,56; núcleo de NGC 6397 DR3: M10 17,43, f_rel G 16-17 0,26; NGC 5466: f_rel núcleo 0,76 / 0,46 |
| Tabla A.1 de NGC 5466 y NGC 5053 (cocientes núcleo/fuera) | `fabricius2021_tabla_a1.csv`, al revisar la enmienda 1 | NGC 5466 0,81 / 0,69 / 0,67 |

**Sin ver:** ningún criterio (1-8) con la regla nueva. Las predicciones de «Potencia» y de la fila
de NGC 6397 se rehicieron a la vista de `tabla.txt` (sin tocar listones): son estimaciones a mano
(S·f_rel, sin el `min` con c_campo ni el promedio en la celda).

## Límite declarado (decisión del dueño, 2026-12-13)

- La sonda de escala (`dr4_735/escala_m10.txt`) falla en un anillo: NGC 6266, 0-0,5′,
  M10 ≈ 17,2. Ahí ΔM10 = −0,11 (187 trazadores en DR3 y 289 en DR4), pero Δc = −11,6 puntos a
  G 17,5, y la tolerancia era de 3.
- Con M10 < 17,5 la pendiente de S convierte el ruido de la mediana en puntos de c. No está
  probado que el M10 de DR4 esté en la escala calibrada con DR3.
- Se sigue con el M10 del cono DR4. Todo anillo juzgado con M10_DR4 < 17,5 se marca en la salida,
  y su veredicto se escribe como «sobre escala no verificada». **No cambia el veredicto.**
- El umbral 17,5 se eligió **después** de ver `escala_m10.txt` (cualquier valor en (17,13;
  18,55] separa el anillo que falla). Es una etiqueta, no un listón.
- Además, la regla extrapola por debajo de 19,11, el borde de calibración del paper. El paper ya
  falla un 20 % en el 1,5′ interior de ω Cen.

## Potencia frente al caso malo (declarada antes de ver M10 juzgados; rehecha a la vista de `tabla.txt`, e432d29)

Media de S en la celda (forma fijada, reproduce `fixture_s.txt` a 1e-6):

| M10 | 16,6 | 16,8 | 17,0 | 17,2 | 17,4 | 17,6 | 18,0 |
|---|---|---|---|---|---|---|---|
| S, G 16-17 | 0,534 | 0,670 | 0,772 | 0,844 | 0,894 | 0,929 | 0,969 |
| S, G 17-18 | 0,008 | 0,046 | 0,127 | 0,244 | 0,387 | 0,543 | 0,786 |

- El 5 se podía pasar con M10 17,0-17,4 y f_rel 0,76-0,99. **Visto `tabla.txt`:** núcleo de M13
  DR4, M10 17,575 y f_rel G 16-17 0,56 ⇒ c ≈ 0,56 · 0,93 ≈ 52 puntos, fuera de [63,9, 83,9]: el 5
  apunta a suspender. M10 está en el borde (≥ 17,6 ⇒ sin potencia), así que el caso malo dará casi
  lo mismo en el 5.
- Si el M10 del núcleo es ≥ 17,6, S ≈ 0,95-1 en G ≤ 17: la principal da c ≈ f_rel y coincide
  con el caso malo en 2, 3 y 5. El 6 se decide entonces en el 4 o en el 1, y lo esperable es «no
  se adopta».
- La zona con potencia (M10 < 17,6) es casi la de la etiqueta «escala no verificada» (< 17,5):
  donde M10 discrimina, su escala DR3/DR4 es la menos comprobada (NGC 6266 0-0,5′).

## Casos malos

| caso | qué simula | listón que lo debe rechazar | ¿rechaza? |
|---|---|---|---|
| `main` (k = 75) | el fallo del ticket | 2 (+34,3), 4 (M13 1,218; M5 1,146), 5 (+73,6) | sí (visto) |
| M10 = 21,1 constante, f_rel real | M10 sin información | criterio 6 (cualquiera de 1-5). Se predice que lo rechaza el 4 o el 5: con S ≈ 1 en G ≤ 18, c = f_rel·c_campo. La predicción no es requisito | se corre después; si no lo rechaza ninguno, la regla no se adopta |
| doble conteo completo (k = 1e9) | sin `c` | 4 (M13 1,661 total; M5 1,472 núcleo) | sí (visto) |
| déficit (k = 1) | sin sintéticas en el núcleo | 4, cota inferior (M13 0,788 < 0,901; NGC 6752 0,707 < 0,817) | sí (visto) |
| solo amplitud (k más bajo) | bajar la luz en todos los anillos | 7 (k = 56 en M5, ADR 0053 l.53-54: núcleo − ≤2 = −0,002 > −0,02) | sí (visto; margen fijado tras verlo) |

## Puntos de CODING_STANDARDS

| punto | cómo |
|---|---|
| Caso malo rechazado | tabla de arriba. El de M10 constante es el criterio 6 |
| Potencia | la sigmoide no tiene parámetro libre: no hay rango que barrer. Los listones rechazan `main`, k = 1, k = 1e9 y la pura amplitud (vistos). Frente al caso malo, solo con M10 del núcleo < 17,6 (sección propia). Visto: núcleo de M13 DR4 17,575, en el borde; en el 5 casi no hay potencia y lo esperable es «no se adopta» |
| Referencia no degenerada | HST (2, 3, 3b, 5), Tabla A.1 (1), q_ref de DR3 (4) |
| Grados de libertad | 0 ajustados en S. f_rel es una corrección empírica medida en el cono juzgado (declarada; defensas: 6 e informe con f_rel = 1). Elegidas antes de ver los campos juzgados: anillos, mínimo de 20, centros, cortes de G de f, normalización de f, `min`. La variante es el segundo intento (familia de dos, ≤ 2α) |
| Forma frente a amplitud | criterio 7 |
| Signo predicho | tabla por celda; criterio 8 |
| Alcance | conos de la tabla de «Datos». En producción, solo pares juzgados. El límite de escala va en su sección |
| Controles del mismo régimen | 12 núcleos de #722 (3), guarda DR4 (3b), M5 con DR4 (4) |
| Origen de cada cifra | constantes y fixture: 7472a9a (`fixture_s.txt`). Listones: ADR 0048, 0051, 0053 y #735. Escala: 769114a. M10 y f_rel: e432d29 (`dr4_735/tabla.txt`). Retirada de la enmienda 1: `fabricius2021_tabla_a1.csv` |

## Resultado

Corrido sobre 0be6a67 + arneses de f8564ba. Salidas en `simulador_ocular/docs/validacion/dr4_735/`
(un fichero por criterio y modo, p. ej. `criterio1_principal.txt` o `criterio4_variante.txt`; resumen en `resumen.txt`, de `scripts/spike_735_resumen.js`).
d = medida − modelo; [E] = escala no verificada (M10_DR4 < 17,5), no cambia el veredicto.

| Criterio | principal | caso malo (M10 21,1) | variante 0-1,5′ | variante, caso malo |
|---|---|---|---|---|
| 1 A / B / mejora | **suspende**: sesgo −5,73 (±3); rms M13 7,4; 19,48 ≥ 1,05·14,98 | pasa: −2,68 / 9,1 / 18,11 ≥ 1,05·16,87 | **suspende**: rms M13 12,8 | suspende: rms 13,5 |
| 2 M3 G 16-17 / 17-18 | pasa: −2,2 / −3,0 | pasa: −3,5 / −4,5 | **suspende**: −30,7 / −37,8 | suspende |
| 3 controles #722 | **suspende**: NGC 6541 d −24,0 (modelo 28,8, medida 4,8); NGC 6397 −2,9 pasa | suspende (4) | **suspende** (11) | suspende (12) |
| 3b guarda DR4 | pasa: peor +2,9 [E] | suspende: +12,4 | **suspende**: +66,5 | suspende |
| 4a DR4 | **suspende**: M13 ≤0,25 1,138 (banda 0,9-1,1; tope 1,155 sí); NGC 6752 ≤0,5 0,883 [E ≤0,25]; M5 pasa [E] | suspende | **suspende**: NGC 6752 ≤0,25 0,858 | suspende |
| 4b DR3 | pasa (los 3) | suspende | **suspende**: NGC 6752 ≤0,25 0,833 | suspende |
| 5 HST M13 G 16-17 | **suspende**: c 56,9 (medida 73,9; [63,9; 83,9]) | suspende: 61,1 | pasa: 80,9 | pasa: 82,1 |
| 7 forma | **suspende**: NGC 6752 Δq(≤0,25) −0,065 > Δq(≤0,5) −0,080 (M5 pasa) | suspende | pasa | pasa |
| 8 signo | pasa (q ≤0,25 M13 DR4 −0,080) | pasa | pasa | pasa |
| 6 caso malo | suspende 3, 3b, 4a, 4b, 5 ⇒ **cumplido** | | suspende 1-4b ⇒ **cumplido** | |

**Veredicto: no se adopta.** La principal suspende 1, 3, 4a, 5 y 7; la variante, 1, 2, 3, 3b, 4a y
4b. Familia de dos agotada: límite declarado (M13 DR4 núcleo 1,218, M5 1,146 con k = 75) y fin del
ciclo. Producción no cambia: `bitacora-cumulos-m10.js` no se carga en ninguna página; la costura de
`completitud` (lee la tabla si está) y el `'dr3'` explícito del render se quedan, con k = 75 la c es
la de siempre.

**Lo que dice, más allá del veredicto:**
- Predicciones: el 5 suspendió como se predijo (56,9 frente a ≈ 52). El 3/N1 de NGC 6397 **no**:
  d −2,9 (modelo 29,4 → 43,3, medida 40,4); se predijo +17 con f_rel·S sin `c_campo` ni interpolación.
- La principal reparte mal en radio: sube M13 DR4 en ≤0,25 (q 1,138) y deja NGC 6752 corto en ≤0,5.
  El caso malo pasa el criterio 1 y la principal no: en la A.1 el M10 medido empeora el sesgo
  (−5,73 frente a −2,68). Lo que mueve el núcleo es f_rel, no S: con f_rel = 1 (informe) todo sale
  muy por encima (M3 d −60,9; HST 93,1).
- La variante acierta el 5 (80,9) y la forma (7), pero falla los controles y M3 por 30-70 puntos:
  una sola celda de 1,5′ es demasiado gruesa fuera de M13.
- Informe M3 DR4 (sin veredicto): principal d +9,5; variante −10,0.

**Lecturas literales** tomadas antes de ver cifras (al pie de `resumen.txt`): criterio 4 con conos
y órdenes del ADR 0053 («sin pot.» cuenta); banda 0,9-1,1 en todo anillo con cifra y total de M13 y
NGC 6752; mejora del 1 sobre todas las celdas de la A.1 con M13; 2 y signos de M3/NGC 6397 desde
`spike_722`; 7 contra las conservaciones k = 75 versionadas; el 6 de la variante con su propio caso
malo. **No corridos** (informes sin veredicto): bootstrap de M10 y f(G, ext)/f(campo).

## Revisiones

**R1** (subagente limpio sobre 3511c04): 19 huecos, 11 bloqueantes. Cerrados en este commit:

| hueco | arreglo |
|---|---|
| 1, 2 signo por celda y sobre c | tabla de signo por celda; criterio 8 |
| 3 forma sin prueba | criterio 7 |
| 4 f contaba dos veces en el halo | f_rel, normalizada al anillo más externo |
| 5 f del cono juzgado | declarada como corrección empírica; informe con f_rel = 1 |
| 6 qué es suspender en 6 | incumplir ≥ 1 de 1-5 |
| 7 tope de NGC 6752 | topes y cotas por cúmulo con línea de origen |
| 8 límite de M5 | añadido 1,146 |
| 9 herencia de #737 | criterios 3b y 4b |
| 10 variante ambigua | corte en 1,5′ definido |
| 11 centros | (r_in + r_out)/2; geometría de Harris |
| 12-19 menores | mínimo de 3 celdas; bootstrap; 17,5 declarado a posteriori; fixture del paquete; costura; ≤ 2α; alcance; fusión de f |

No comprobado en R1: si `gaiaM50 = 20` se calibró con el subconjunto `cuentaEnC` o con todas las
entradas. f_rel lo hace indiferente en el anillo externo.

**R2** (subagente limpio sobre ef0455f): 11 huecos, 6 bloqueantes. Cerrados:

| hueco | arreglo |
|---|---|
| 1 el 7 no rechazaba «solo amplitud» (k = 56: −0,034 frente a −0,032) | margen −0,02 y núcleo ≤ ≤0,5 |
| 2 NGC 6752 sin ≤2 | «ext» = ≤1 r_h |
| 3 banda en 4b ya fallaba con `main` | banda solo en 4a; en 4b no alejarse |
| 4 f_rel con celdas de G distintas por anillo | fusión común a todos los anillos |
| 5 c > 1 | min(1, …) |
| 6 costura sin release ni caché | release explícita por criterio; caché por (k, tabla); columna en la guarda |
| 7-11 menores | informe f externo frente a campo; > 24,3; empate; 6 incluye 3b, 4a, 4b; origen de los topes DR3 |

**R3** (subagente limpio sobre d5ab277): 9 huecos, 3 bloqueantes. Cerrados:

| hueco | arreglo |
|---|---|
| 1 signo de d al revés (M3 y NGC 6397 tienen modelo < medida: c sube) | convención d = medida − modelo (ADR 0050); tabla de signo: todo sube; fuera «correcciones opuestas» |
| 2 −16,2 no era la celda juzgada | criterio 5 con `dr4_684/k.txt` l.21: d = +73,6, c_modelo en [63,9, 83,9] |
| 3 banda en 4b ambigua | dentro sigue dentro; fuera no se aleja; M5 sin banda |
| 4-9 menores | «Tabla A.1: 35»; ext en signo; cifras de NGC 6752 en el 7; costura de `harness_fusion_blending.js` y `test_completitud_release.js`; rango (17,13; 18,55]; q_ref fijo |

**R4** (subagente limpio sobre b255b7a): 9 huecos, 1 bloqueante. Cerrados:

| hueco | arreglo |
|---|---|
| 1 la tabla DR3 no llegaba a producción (render pasa `undefined` en DR3) | `bitacora-gaia-render.js` l.3301 pasa `'dr3'`; test nuevo |
| 2 potencia frente al caso malo depende de M10 | sección «Potencia frente al caso malo» con la rejilla de S |
| 3 el salto DR3→DR4 de M13 lo pone f_rel | predicción f_rel_DR4/f_rel_DR3 ≈ 2 en «Signo» |
| 4 NGC 6397 depende de f_rel | fila de signo: f_rel > 0,294 |
| 5-9 menores | 3b con d; fusión de G sin ambigüedad; arnés aborta con `'?'`; fichero `bitacora-cumulos-m10.js`; caso malo de la variante y pares que informan sin tabla |

**R5** (subagente limpio sobre 105d327, enmienda 1): 3 bloqueantes, 5 menores. La enmienda se
retira (decisión del dueño): su motivo choca con la Tabla A.1 (NGC 5466 núcleo/fuera 0,81/0,69/0,67)
y solo cambiaba celdas del criterio 1. Con ella caen los huecos de la puerta (caso malo, umbral
en el borde, grados de libertad, alcance). Cerrados aparte: «Potencia» y la fila de NGC 6397 con
las cifras de `tabla.txt` (el 5 y el 3/N1 apuntan a suspender).

**R6** (subagente limpio sobre c94eb10, retirada): 0 bloqueantes, 6 de redacción, cerrados: signo de
NGC 6397 sin «si», unidades del 5 en puntos, título y fila de «Potencia» con lo visto, cociente
2,4 marcado como visto, origen de cifras con e432d29 y la Tabla A.1.
