Fecha: 2026-12-13
Estado: prerregistrado (sin correr)

# 0054 · La completitud `c` con M10 (Cantat-Gaudin et al. 2023)

## Contexto

Issue #735 (hija de #590, sub-issue de #716). Los ADR 0051 (k por régimen) y 0053 (k por release)
no cierran el doble conteo del núcleo de M13 con DR4 (q 1,218 frente al tope 1,155) ni el de M5
(1,146 frente a 1,102). Bajar k quita luz casi por igual en todos los anillos (ADR 0053). Antes de
otra perilla empírica se prueba un modelo publicado de la función de selección de Gaia, con todos
sus parámetros fijados por la literatura.

Respuestas del dueño a las preguntas de #735
([comentario](https://github.com/azarquiel/bitacoraestelar.app/issues/735#issuecomment-7674357527)):

- Opción A (M10).
- Un ciclo, con una sola variante.
- Listón sin relajar: cada cúmulo con su tope 1 + 2σ.
- M10 sale del cono de la release que se dibuja.

## Decisión

Se prerregistra (lo corrido irá en «Resultado»).

### La función

**S(G | M10)**: la del código de GaiaUnlimited, `src/gaiaunlimited/selectionfunctions/surveyTCG.py`,
commit 7472a9a, `sigmoid` (l.256-272) y constantes (l.291-302):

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
- Test del portado a JS, con tres puntos calculados con esa forma y esas constantes:

  | G | M10 | S |
  |---|---|---|
  | 16,5 | 17,2 | 0,863887 |
  | 17,5 | 19,0 | 0,978768 |
  | 20,5 | 21,1 | 0,998197 |

**M10(r)**: la mediana de G de las fuentes con `astrometric_matched_transits ≤ 10` y G publicada.
No se filtra por astrometría (es la ADQL del paquete, l.190-194). Sale del cono de la release que
se dibuja: DR3 con DR3 y DR4 con DR4.

**Anillos de M10** (en r_h de Harris): 0-0,125, 0,125-0,25, 0,25-0,5, 0,5-1, 1-2 y 2-4.

- Un anillo con menos de **20 trazadores** (el mínimo del paquete) se funde con el de fuera, y así
  hasta llegar a 20.
- La salida imprime cada fusión. Fundir nunca activa la variante.
- **Continuidad en r** (invariante 7: un escalón dibuja anillos): M10(r) es lineal en r entre los
  centros de los anillos (ya fundidos). Por dentro del primer centro y por fuera del último es
  constante.

**Fracción del subconjunto** f(G, r): de las entradas con G del cono, la fracción que cuenta en
`c` (`cuentaEnC`: 5/6p y BP−RP; es lo que miden la Tabla A.1 y la métrica HST).

- Se mide en los mismos anillos, ya fundidos, con este corte en G: ≤ 14, luego de 1 en 1 mag
  hasta 21, y > 21.
- Una celda con menos de 20 entradas se funde con su vecina más débil. La última se funde con la
  más brillante.
- Lleva la misma interpolación lineal en r. Es constante dentro de cada celda de G.
- No se ajusta a HST ni a q. Es la ec. 6 del paper (S = S^sample · S^parent) medida en el propio
  cono.

**La `c` nueva**:

```
c(m, r) = f(G, r) · min( c_campo(m), S(G | M10(r)) )
G = m + gMenosV(bprp(m − dm))           (la conversión de gCorte, sin tocar)
c_campo(m) = 1 / (1 + 10^((m − gaiaM50)/gaiaAncho)),  gaiaM50 = 20,0, gaiaAncho = 0,4
```

- Sustituye a m_crowd(r; k). El corte de #594 (`gCorte`) se aplica igual que hoy.
- **Por qué `min` y no producto.** S ya lleva el límite débil, y c_campo también. El producto lo
  contaría dos veces.
- Con M10 de campo (≈ 21; `dr4_735/escala_m10.txt`), S vale ≈ 1 en G ≤ 20. Así `min` deja el
  límite débil a c_campo, como hoy, y S solo actúa donde hay aglomeración.
- `f` multiplica fuera del `min` porque es condicional a estar en el catálogo.

**Sin tabla**: un cúmulo sin M10 tabulado (y cualquier cúmulo en producción hasta que se adopte)
usa la `c` de hoy, con k = 75.

### Variante (la única; familia de dos)

Es M10 en una sola celda de 0-1,5′, la «core» del paper, en lugar de los anillos que caen dentro
de 1,5′. Por fuera de 1,5′ siguen los anillos de arriba, y f no cambia.

- **Solo se corre si la principal suspende algún criterio.** Si la principal pasa, la variante no
  se mira.
- Al ser dos intentos, el falso aprobado de la familia es mayor que el de uno: se declara.
- Si las dos suspenden, se acaba el ciclo. El q 1,218 del núcleo de M13 con DR4 queda como límite
  declarado (ADR 0039, punto 3) y no se abre otra hija.

### Datos

`scripts/spike_735_descargar.py` (se escribe y corre **después** de este commit) baja conos ESA
con `astrometric_matched_transits`. Columnas: ra, dec, g, bp_rp, p56, t. Por criterio:

| criterio | release | cúmulos | radio |
|---|---|---|---|
| 1 Tabla A.1 | DR3 (la A.1 es EDR3; misma astrometría) | los 26 de `fabricius_tabla.js` | 4 r_h o 132″, el mayor |
| 2 M3 | DR3 | NGC 5272 | 4 r_h |
| 3 controles | DR3 | los 12 de #722 | 4 r_h |
| 4 conservación | DR4 | M13, NGC 6752, M5 | 4 r_h |
| 5 HST M13 | DR4 | M13 (el cono del 4) | — |

- Un cono que llega a las 50 000 filas del modo síncrono no vale: se baja por ESA asíncrono.
- La tabla de M10 y f por cúmulo, anillo y release la genera un script en
  `simulador_ocular/docs/validacion/dr4_735/`.
- M10 de los campos juzgados no se ha calculado antes de este commit.

## Criterios (los de #735; la regla se adopta solo si pasan todos)

1. **A y B** de `test_completitud_fabricius.js`, sin cambiar su definición: A (sesgo de las celdas
   sin M13) en ±3; B (rms de M13) ≤ 10.
   - **Mejora ≥ 5 % sobre `main` donde actúa:** rms_main ≥ 1,05 · rms_nueva en las celdas de la
     A.1 donde |c_nueva − c_main| > 1 punto. Es la definición del ADR 0051 (revisión H1).
   - Dentro de muestra en el sentido de 0051: estas celdas calibraron k = 75 de `main`. La `c`
     nueva no se ajusta a ellas.
2. **M3** (`spike_684_k.js` sin tocar): celdas G 16-17 y 17-18 del núcleo. Pasa si |d| < 10 en
   las dos. Hoy G 16-17 da +34,3.
3. **Controles**: las 12 celdas G 16-17 del núcleo de #722, en DR3. Pasa si ninguna queda en
   |d| ≥ 10.
   - Se aplica la excepción N1 del ADR 0051: NGC 6397 (+11,1 con `main`) solo rechaza si la regla
     lo aleja, es decir |d_nueva| ≥ 10 y |d_nueva| > |d_main|.
4. **Conservación con DR4**: `harness_fusion_blending.js` sin tocar, con las órdenes del
   ADR 0053 (`--q-ref` y `--rmax-rh` de cada cúmulo).
   - **M13 y NGC 6752** (el ticket): q del núcleo ≤ 1,155, ningún anillo juzgado fuera de
     0,9-1,1, y las dos líneas del ADR 0048 en PASA.
   - **M5** (decisión P4): topes 1,102, 1,092, 1,075, 1,072 | 1,041, y q_total ≥ 0,844.
   - M5 no se juzga con la banda 0,9-1,1: su q_ref de DR3 ya es 0,885.
5. **Celda HST del núcleo de M13**, G 16-17 de `dr4_684/` (`spike_684_k.js`): |d| < 10. Hoy da
   −16,2.
6. **Caso malo**: con M10 igual a 21,1 en todos los anillos (el campo abierto de
   `dr4_735/escala_m10.txt`) y f igual que en la regla, la regla tiene que suspender. Si pasa,
   la regla no se adopta: el aprobado vendría de f y no de M10.

**Si pasa:**

- Se adopta en producción: la rama de `completitud` lee la tabla de M10 y f del cúmulo.
- Los cúmulos sin tabla siguen con k = 75.
- Cierra #716.

**Si no pasa** (con la variante): criterio no cumplido, `main` queda igual y #716 se cierra como
«not planned».

## Signo predicho

- M10 del núcleo de M13 con DR4 cae por debajo de M_break. S(G 15-17) baja menos que la `c` de
  hoy, que es c 7,6 en el núcleo de M13 a G 15-17.
- Por eso c **sube** (hacia ≈ 35, la medida HST), salen menos sintéticas y q del núcleo baja.
- En M5 y NGC 6752, q del núcleo baja más que q del anillo ≤ 2 r_h. Es lo que k no lograba
  (ADR 0053).
- Signo contrario en el núcleo de M13 (q sube) ⇒ no cumplido, aunque 4 pase.

## Lo ya visto (se declara)

| dato | dónde | cifra |
|---|---|---|
| M13, M5, NGC 6752, NGC 6397 con DR4 y k 75 / 56 / 1 / 1e9 | ADR 0048, 0049, 0052, 0053 | p. ej. núcleo de M13 1,218 y de M5 1,146 con k 75 |
| M3 y los 12 controles con `main` | ADR 0050, 0051 | M3 +34,3; NGC 6397 +11,1 |
| HST M13 G 16-17 | ADR 0049 | −16,2 |
| Tabla A.1 con `main` | ADR 0039, 0051 | A y B pasan |
| escala de M10 DR3 frente a DR4 | `dr4_735/escala_m10.txt` (769114a) | campos vacíos \|ΔM10\| ≤ 0,18; NGC 6266 y NGC 6864, fuera de todo criterio: 7 de 8 anillos dentro de 3 puntos de c |

**Sin ver:** M10 y f de cualquier campo juzgado, en las dos releases.

## Límite declarado (decisión del dueño, 2026-12-13)

- La sonda de escala (`dr4_735/escala_m10.txt`) falla en un anillo: NGC 6266, 0-0,5′,
  M10 ≈ 17,2. Ahí ΔM10 = −0,11 (187 trazadores en DR3 y 289 en DR4), pero Δc = −11,6 puntos a
  G 17,5, y la tolerancia era de 3.
- Con M10 < 17,5 la pendiente de S convierte el ruido de la mediana en puntos de c. No está
  probado que el M10 de DR4 esté en la escala calibrada con DR3.
- Se sigue con el M10 del cono DR4. Todo anillo juzgado con M10_DR4 < 17,5 se marca en la salida,
  y su veredicto se escribe como «sobre escala no verificada». **No cambia el veredicto.**
- Además, la regla extrapola por debajo de 19,11, el borde de calibración del paper. El paper ya
  falla un 20 % en el 1,5′ interior de ω Cen.

## Casos malos

| caso | qué simula | listón que lo debe rechazar | ¿rechaza? |
|---|---|---|---|
| `main` (k = 75) | el fallo del ticket | 2 (+34,3), 4 (M13 1,218; M5 1,146), 5 (−16,2) | sí (visto) |
| M10 = 21,1 constante, f real | M10 sin información | criterio 6. Se predice que lo rechaza el 4: con S ≈ 1 en G ≤ 18, c = f·c_campo, y el déficit de sintéticas lo da solo f | se corre después; si no lo rechaza ninguno, la regla no se adopta |
| doble conteo completo (k = 1e9) | sin `c` | 4 (M13 1,661 total; M5 1,472 núcleo) | sí (visto) |
| déficit (k = 1) | sin sintéticas en el núcleo | 4, cota inferior (M13 0,788 < 0,901; NGC 6752 0,707 < 0,817) | sí (visto) |

## Puntos de CODING_STANDARDS

| punto | cómo |
|---|---|
| Caso malo rechazado | tabla de arriba. El de M10 constante es el criterio 6 |
| Potencia | sin parámetro libre: no hay rango que barrer. Los listones rechazan `main`, k = 1 y k = 1e9 (vistos) |
| Referencia no degenerada | HST (2, 3, 5), Tabla A.1 (1), q_ref de DR3 (4) |
| Grados de libertad | 0 ajustados. Elegidas antes de ver los campos juzgados: anillos, mínimo de 20, cortes de G de f, `min`. La variante es el segundo intento (familia de dos) |
| Forma frente a amplitud | M10(r) cambia la forma radial de c, no solo su nivel. El signo predicho lo prueba |
| Signo predicho | arriba |
| Alcance | conos de la tabla de «Datos». En producción, solo cúmulos con tabla. El límite de escala va en su sección |
| Controles del mismo régimen | 12 núcleos de #722 (3) y M5 con DR4 (4) |
| Origen de cada cifra | constantes: 7472a9a. Listones: ADR 0048, 0051, 0053 y #735. Escala: 769114a |

## Revisiones

(pendiente: revisión del prerregistro por un subagente limpio)
