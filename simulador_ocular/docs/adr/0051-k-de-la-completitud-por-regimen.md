Fecha: 2026-12-10
Estado: prerregistro revisado (5d4d466) y medido: **no se adopta** (#721). Código retirado de main

# El k de la completitud de Gaia depende del régimen de densidad

Issue #721 (épica #685). Viene de #716 (ADR 0049: el problema es de amplitud, no de forma) y de
#722 (ADR 0050: M3 se desvía como M13; congelación de `c(m, r)` levantada para DR4).

Con un solo k = 75, el núcleo de M13 (r ≤ 0,25 r_h) queda 30 puntos por debajo de HST en G 16-17
y, con DR4, cuenta dos veces la luz (q = 1,218 frente a 1,155, ADR 0048). Con k = 50 global el
núcleo cuadra, pero el sesgo A de #595 sube a +4,38 (fuera de ±3). La historia prueba un k que
solo baja en el régimen denso.

## Prerregistro

La ley, la regla de ajuste, los listones y los casos malos no cambian después de correr el ajuste.

### Lo que ya se había visto al escribirlo (se declara)

- Todo el ADR 0048 (`dr4_684/`), el ADR 0049 (`dr4_716/`) y el ADR 0050 (`dr4_722/`): la medida HST
  de M13 y NGC 6752 con DR3 y DR4, la conservación con k = 75 y k = 50, la Tabla A.1 entera con
  k = 75 y k = 50 (A y B), y la celda G 16-17 de M3 y de los 12 controles con k = 75.
- `sesgo_por_cumulo_alcance.txt` (medias por cúmulo de la Tabla A.1 con k = 75).
- Los casos malos de abajo, con el código de este commit (`--solo-malos`), antes de ajustar.
- **No** se ha visto: el ajuste, ni ningún criterio con la ley en un k_d intermedio, ni el modelo de
  M3 o de los controles con ningún k distinto de 75.

### Ley (`kGaia` de `bitacora-cumulos.js`)

```
G_reg(r) = m_crowd(r; beam de Gaia, k = 75) + (G − V)(BP − RP de las subgigantes, 1,00)
t(r)     = clamp((16,1 + 0,25 − G_reg(r)) / 0,5, 0, 1)
log k(r) = (1 − t) · log 75 + t · log k_d
c(m, r)  = la de main con m_crowd(r; k(r))
```

- **Variable de régimen: G_reg**, la G de aglomeración del modelo con el k de campo. **No es
  idéntica** a la G_crowd de los ADR 0049 y 0050 (revisión H4): aquellas usan el G − V del tramo y
  G_reg el de las subgigantes, porque el del tramo salta en M_V = 0 y 3,5 y un salto de k en r dibuja
  anillos (invariante 7; lo fijaba `test_completitud_regimen.js`, retirado con la ley y presente en a88df99). Cambia, por ejemplo,
  NGC 6397 a 15″ (16,06 → 15,98) y NGC 6715 (15,86 → 16,01).
- **Fijos a mano, no libres:** el umbral (16,1) y la rampa (0,5 mag, dos bins de la LF). El 16,1 se
  eligió en los ADR 0049 y 0050 para **elegir cúmulos** a 15″; aquí hace de interruptor radial. Ni
  16,1 ni 0,5 tienen barrido de sensibilidad: se declara. Forma, `gaiaM50`, `gaiaAncho` y el k de campo (75) no se tocan (ticket, «Fuera de alcance»).
- **Un parámetro libre: k_d** (`gaiaCrowdingKDenso`). Con k_d = 75 la ley es `main`; con
  `null`, también.

**Por qué G_reg, si no ordena el desvío** (ticket; ADR 0050, «Para #721»). M3 (15,15) y M13 (15,12)
se desvían; NGC 104 (13,71), NGC 2808 (14,54) y M15 (14,73) son más densos y dan 0 frente a 0. Una
variable que los separe no hace falta para esta historia, por esto:

- En esos tres, G_reg a 0,25 r_h queda 1,6-2,0 mag por encima (más brillante) del centro de la celda,
  G 16,5 (NGC 104 −2,02, NGC 2808 −1,95, M15 −1,62; `malos.txt`). Argumento cualitativo, sin cifra
  propia: bajar k mueve m_crowd poco (log de k), y con la sigmoide de 0,4 mag c sigue cerca de 0. La
  medida es 0, así que la ley no los mueve ni ellos la pueden rechazar si no sube c más de 10
  puntos. El único juez es el criterio 3.
- Eso no prueba que la ley sea específica de M3 y M13 (ADR 0050). Lo único que lo puede rechazar
  son los cuatro controles con voz (criterio 3). Se escribe así en el resultado.
- Si el ajuste pide un k_d tan bajo que sube c en esos tres más de 10 puntos, el criterio 3 lo
  rechaza: entonces sí haría falta otra variable y la historia no pasa.

### Regla de ajuste (`node scripts/spike_721.js`)

k̂_d = el mínimo del rms (puntos) de modelo − medida en:

- todas las celdas de la Tabla A.1 (las dos regiones, todas las G) **sin NGC 5272, NGC 104 ni
  NGC 6397**: M3 es el fuera de muestra y los otros dos son controles de #722 (ticket: «M3 y los
  controles de #722 no entran en el ajuste»). Quedan 22 cúmulos, M13 y NGC 6752 dentro;
- y las 4 celdas HST del núcleo de M13 y NGC 6752 con DR3 (`dr4_684`, G 16-17 y 17-18).

Rejilla: log₁₀ k_d de 0,00 a 3,00 con paso 0,01, más k_d = 75 (revisión H2). Por la ruta de producción
(`fabricius_tabla.celdas`, `pob.completitud`), sin atajo.

**No se adopta** (y se escribe por qué) si: k̂_d cae en un borde de la rejilla (1 o 1000), k̂_d ≥ 75
(signo), la ley no mejora a `main` donde actúa o falla cualquiera de los criterios 1-4.

«No mejora a `main`» (revisión H1): en las **celdas del régimen**, las del ajuste cuyo modelo
cambia más de 1 punto entre k_d = 1 y k_d = 75 (conjunto fijo, sin depender de k̂), rms(75) ≤ 1,05 ·
rms(k̂_d). Sobre las 295 no sirve: k_d = 1 da 30,30 frente a 17,29 y la curva nunca es plana, y las
celdas que la ley no toca diluyen cualquier mejora. Se imprime, como información, el intervalo de
k_d con rms ≤ 1,05 · mínimo en las 295.

**Signo predicho (vota).** k̂_d < 75: la ley sube c en el régimen denso, donde el modelo queda por
debajo de la medida (M13 HST G 16-17: −30; Tabla A.1 core G 15-17: −27). Con la rejilla hasta 1000,
k̂_d ≥ 75 es posible y rechaza la ley.

**Signos por celda (informan, no votan).** Con k̂_d:

- sube c en el núcleo de M13 (G_reg 15,12-15,50), M3 (15,15-15,48), M5 (14,80-15,03) y NGC 6541
  (14,89-14,90), los cuatro a k_d pleno; en NGC 6752 sobre todo dentro de 15″ (14,87 a 15″, 16,04 a
  0,25 r_h);
- NGC 6715 (16,01 a 15″, 15,82 a 0,25 r_h) queda en la rampa: c sube algo, no del todo;
- NGC 6397 (15,98 a 15″, 16,76 a 0,25 r_h) queda casi fuera del régimen: c apenas sube. Con `main`
  ya está a d = +11,1, fuera de la regla del criterio 3: **se predice que la ley puede no
  arreglarlo**, y entonces el criterio 3 no pasa;
- empeora las celdas brillantes del núcleo que ya están por encima: NGC 6752 core G 13-15 (84,0
  frente a 61) y el núcleo de NGC 104 (+16,6 de media), que no está en el ajuste pero sí en A;
- no toca ninguna celda con G_reg ≥ 16,35 en todo su radio.

### Criterios (los del ticket, juzgados así)

1. **A y B** de `test_completitud_fabricius.js` con k̂_d, sin cambiar su definición: A (sesgo de
   las 327 celdas sin M13) en ±3; B (rms de M13) ≤ 10. A y B son **dentro de muestra**: M13 y la
   mayoría de A están en el ajuste. NGC 104, M3 y NGC 6397 entran en A aunque no en el ajuste.
2. **M3** (`ngc5272_dr3.csv`, métrica de `spike_684_k.js` sin tocar): celdas G 16-17 y 17-18 del
   núcleo. Pasa si **|d| < 10 en las dos** (fuera si |d| ≥ 10, revisión N3), el texto del ticket, sin p: es un solo cúmulo y no hay
   familia que corregir. El p contra el borde (abajo) se imprime. Por qué no el p para M3: con la
   regla de borde, un M3 a +20 pasaba en el 47 % de los sorteos (potencia 0,53, tabla de abajo);
   con |d| < 10 se rechaza en el 100 %.
3. **Controles**: los 4 con voz (NGC 6397, 5904, 6541, 6715) y los 8 sin voz (NGC 104, 362, 2808,
   6341, 6388, 6441, 7078, 7089), celda G 16-17 del núcleo, DR3.

   Regla de 3 (revisiones H3 y N1): igual que el 2, una celda queda **fuera** si **|d| ≥ 10**, en los
   dos signos (un modelo por encima de la medida también falla), el texto del ticket. Se imprime el p
   exacto contra el borde del lado de d (H0: c_verdad = c_modelo ± 0,10, cadena de medida de
   `spike_722.js`). Pasa si ninguna de las 12 celdas de control queda fuera. La regla de borde con
   Bonferroni del primer borrador dejaba pasar un +20 con N 209 el 47 % de las veces.

   **Excepción (N1):** un control que ya está fuera con `main` solo rechaza la ley si ella lo
   **aleja** (|d_ley| ≥ 10 y |d_ley| > |d_main|). Es NGC 6397 (+11,1 con `main`, celda casi fuera del
   régimen): sin la excepción, el criterio 3 suspendía cualquier k_d por una celda que la ley no
   toca, y el ticket lo da por «cuadra» con DR3. Que 6397 no empeore no prueba nada a favor de la ley.

   Falsa alarma de |d| ≥ 10 con el modelo exacto, a la N y el suelo de **cada** celda juzgada
   (`malos.txt`): con c igual a su medida con k 75 (casi todas cerca de 0), 0,00 en las 14 y en la
   familia; **con c = 0,30 en todas** (lo que la ley puede dar en M3, M5 o 6541; revisión N2),
   0,00-0,04 por celda y **0,15 la familia**. Es el riesgo de rechazar una ley correcta, y se acepta:
   el ticket pide |d| < 10 sin corrección de familia. En familias genéricas de N 100 la regla da
   0,43-0,72: no son las celdas de aquí.
4. **Conservación con DR4** (ADR 0048): `harness_fusion_blending.js` sin tocar, con k̂_d puesto en
   producción, en M13 y NGC 6752 con DR4. Pasa si las dos líneas del ADR 0048 (doble conteo en cada
   anillo juzgado y en el total, y cota inferior) dicen PASA en los dos. Si no pasa, se revierte la
   adopción.

   ```
   V=simulador_ocular/docs/validacion; D=$V/dr4_684; O=$V/dr4_721
   node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $D/m13_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.13 --q-ref 0.950 > $O/conservacion_m13_dr4.txt
   node scripts/harness_fusion_blending.js --cumulo 'NGC 6752' --gaia $D/ngc6752_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.88 --q-ref 0.908 > $O/conservacion_ngc6752_dr4.txt
   ```

### Casos malos y potencia (`node scripts/spike_721.js --solo-malos > dr4_721/malos.txt`)

Calculados con el código de este commit, antes de ajustar.

**Criterio 1** (A y B como el test; rms de la regla de ajuste en sus 295 celdas):

| caso | A (±3) | B (≤ 10) | rms ajuste |
|---|---|---|---|
| k global 75 (`main`) = ley con k_d = 75 (borde) | −0,44 pasa | 7,6 pasa | 17,29 |
| k global 50 (caso malo del ticket) | **+4,38 no pasa** | 9,1 | 18,75 |
| k global 30 (caso malo del test) | +10,18 no pasa | 19,8 no pasa | 23,33 |
| ley con k_d = 1 (borde) | +10,56 no pasa | 43,3 no pasa | 30,30 |

**Criterios 2 y 3 con k = 75** (cifras ya vistas en #722, reproducidas al decimal): M3 G 16-17
d = **+34,1** (p contra el borde 1,3·10⁻¹⁶): **no pasa el 2**. G 17-18 +1,5. Con la regla de N1, `main`
pasa el 3: NGC 6397 da +11,1 (ya fuera con `main`, que no se aleja de sí mismo); los otros 11,
dentro.

**Criterio 4 con k = 75 y k = 50** (ya corridos, sin tocar): M13 DR4 ≤ 0,25 r_h 1,218 → **NO PASA**
(`dr4_684/conservacion_m13_dr4_k75.txt`); k = 50 global, 1,141 → pasa
(`dr4_716/info_m13_dr4_k50main.txt`).

**Criterio 5 del ticket:** k = 75 queda rechazado por el 2 (+34,1) y el 4 (1,218); k = 50 por el 1
(+4,38). Los dos bordes de la rejilla (k_d = 1 y 75) quedan rechazados: 1 por el 1, 75 por el 2 y
el 4.

**Potencia de |d| ≥ 10** (una celda, c_modelo 0,30, 10⁴ sorteos), P(fuera):

| desvío verdadero | N 209 s 0,03 | N 100 s 0,03 | N 100 s 0,30 | N 400 s 0,06 |
|---|---|---|---|---|
| ±25 | 1,00 | 1,00 | 0,98 | 1,00 |
| −15 / +15 | 0,96 / 0,92 | 0,89 / 0,83 | 0,74 / 0,76 | 0,99 / 0,97 |
| ±10 (borde) | 0,50 | 0,50 | 0,50 | 0,51 |
| 0 | 0,00 | 0,04 | 0,18 | 0,00 |

Primer borrador (regla de borde con Bonferroni), para comparar: +20 con N 209 daba 0,53.

**Potencia del criterio 2** (|d| < 10, N 209, s 0,03, c_modelo 0,30), P(rechaza): −20 1,00;
−15 0,96; −10 0,50; −5 0,06; 0 0,00; +5 0,08; +10 0,49; +15 0,92; +20 1,00.

### Alcance

- DR3 para 1-3 y DR4 solo en la conservación de M13 y NGC 6752. El exceso de DR4 en M5 y NGC 6397
  va a #727: la ley se calibra con DR3 y aquí no lo mira.
- El régimen es G_reg ≤ 16,35 (rampa incluida). Las celdas juzgadas son núcleo, G 16-18.
- Los 8 controles sin voz no cuentan como prueba de especificidad (ADR 0050).
- Ticket, «Fuera de alcance»: todas las cifras son completitudes (ADR 0004).

### Puntos de `CODING_STANDARDS.md` § Prerregistros

| punto | respuesta |
|---|---|
| Caso malo rechazado | k 75: criterios 2 (+34,1) y 4 (1,218); k 50: criterio 1 (+4,38); k 30: 1; un desvío de +15/+20 en M3: 0,92/1,00 |
| Potencia en todo el rango libre | k_d = 1 rechazado por el 1 (A +10,56, B 43,3); k_d = 75 por el 2 y el 4; k_d ≥ 75 por el signo; k̂ en un borde (1 o 1000) no se adopta; |d| ≥ 10 ve ±15 con 0,74-0,99 |
| Referencia no degenerada | no divide por una celda de referencia; si falta alguna de las 14 celdas juzgadas o de las 4 de ajuste, no se decide |
| Grados de libertad | un parámetro (k_d) ajustado con la Tabla A.1 sin M3/104/6397 y las HST de M13 y 6752; 2 y 3 sin ajuste; 1 y 4 son dentro de muestra (se declara) |
| Forma frente a amplitud | solo amplitud (k) por régimen; la forma es la de `main` (ADR 0049 la descartó) |
| Signo predicho | k̂_d < 75 (vota; la rejilla llega a 1000); c sube con G_reg < 16,35: pleno en M13, M3, M5 y 6541, rampa en 6715, casi nada en 6397; empeoran NGC 6752 core G 13-15 y el núcleo de 104 |
| Alcance | DR3 en 1-3; DR4 solo en la conservación; régimen G_reg ≤ 16,35; núcleo G 16-18; #727 fuera |
| Controles del mismo régimen | los 12 de #722 (G_crowd ≤ 16,1, ACS GCS); 4 con voz, y de ellos solo M5 y NGC 6541 a k_d pleno (6715 en la rampa, 6397 casi fuera) |

### Revisión

Revisor con contexto limpio sobre a2e1545:

| Hueco | Cierre |
|---|---|
| H1 la regla de «curva plana» no podía saltar (k_d = 1 da 30,30) | «no mejora a `main`»: rms(75) ≤ 1,05 · rms(k̂) en las celdas que la ley mueve más de 1 punto; intervalo al 5 % impreso |
| H2 el signo no podía fallar (rejilla hasta 75) | rejilla hasta k_d = 1000; k̂ ≥ 75 rechaza |
| H3 el criterio 3 era más laxo que el ticket (+20 pasaba el 47 %) | |d| ≥ 10 en los 12 controles, como M3; falsa alarma con la N y el suelo de cada celda: 0,00; `main` ya suspende por NGC 6397 (+11,1) |
| H4 G_reg no es la G_crowd de 0049/0050; 16,1 y 0,5 a mano | declarado; G_reg a 15″ y a 0,25 r_h de las 14 celdas, M13 y NGC 6752 en `malos.txt`; signos por celda corregidos (6715 en la rampa, 6397 casi fuera) |
| H5 cifras sin fichero (1,8-2,8 mag, < 1 mag, < 1 punto) | G_reg − 16,5 de los tres densos en `malos.txt`; el resto, argumento cualitativo con el criterio 3 como juez |

Segunda revisión, sobre 61a9166: H1-H5 cerrados.

| Hueco | Cierre |
|---|---|
| N1 el 3 salía decidido antes de ajustar (NGC 6397 +11,1 con `main`, fuera del régimen) | un control ya fuera con `main` solo rechaza si la ley lo aleja; quitado «k 75 rechazado por el 3» |
| N2 la falsa alarma 0,00 era con c ≈ 0 | con c = 0,30 en cada celda: 0,00-0,04, familia 0,15; declarado y aceptado |
| N3 desigualdad del borde distinta en texto y código | fuera si |d| ≥ 10 en el 2, el 3 y la potencia |
| N4 régimen vacío daba NaN | `throw`: no se decide |

Tercera revisión, sobre 5d4d466: N1-N4 cerrados, «listo para ajustar». Dos etiquetas corregidas
sin cambiar la regla («> 10» → «≥ 10» en la cabecera impresa y en la tabla de puntos). Riesgos
declarados y aceptados: falsa alarma de la familia 0,15 con una ley correcta; de los controles
con voz solo M5 y NGC 6541 juzgan la ley a k_d pleno.

## Resultado (2026-12-10)

Corrido después del prerregistro revisado (5d4d466; regla sin cambios en 4bdb9db), con el código
de la ley de a88df99. Desde la raíz, con `O=simulador_ocular/docs/validacion/dr4_721`. La ley ya no
está en `main` y el spike se para sin ella; se trae solo su fichero y se devuelve después. a88df99
queda en la historia de `main` porque las PR se fusionan con merge, no con squash:

```
git checkout a88df99 -- resources/js/bitacora-cumulos.js
node scripts/spike_721.js --solo-malos > $O/malos.txt   # casos malos, antes de ajustar (~2 min)
node scripts/spike_721.js --info > $O/ajuste.txt        # regla, criterios 1-3 e informativo (~4 min)
git checkout HEAD -- resources/js/bitacora-cumulos.js
```

**Añadido tras el ajuste (revisión de código, no cambia el veredicto):** el borde superior de la
rejilla, k_d = 1000, también queda rechazado por el criterio 1: A −4,90 y B 27,7 (`malos.txt`).
Con eso, los dos bordes (1 y 1000) caen por el 1, no solo por el signo. `malos.txt` se regeneró con
la etiqueta «≥ 10» y esa fila; el resto de cifras es idéntico.

**Desviación del texto del ticket, declarada:** el criterio 3 dice «ninguno queda a más de 10 puntos
de su medida». La excepción N1 lo relaja para NGC 6397, que ya está a +11,1 con `main`. No cambia
el veredicto: la ley lo aleja a +14,0 y suspende igual.

HST rebajado de MAST el 2026-12-10 a `~/datos-externos/` (hst617, hst680 y 13 ficheros de hst722):
`spike_684_k.js` reproduce `dr4_684/k.txt` byte a byte y los casos malos reproducen al decimal la
medida de #722.

**Ajuste:** k̂_d = **123** (log 2,09), rms 17,14 en las 295 celdas (`main`: 17,29). No está en un
borde. Intervalo al 5 % en las 295: k_d 45-407.

**Veredicto (regla del prerregistro): no se adopta.** Falla por cuatro lados:

| condición | resultado |
|---|---|
| signo (k̂_d < 75) | **no**: 123. En el régimen, la Tabla A.1 pide **menos** completitud, no más |
| mejora a `main` en las 72 celdas del régimen (> 5 %) | **no**: rms 15,74 frente a 16,31 (3,6 %) |
| criterio 1 | **no pasa**: A −1,67 pasa, B 13,2 (> 10) |
| criterio 2 (M3) | **no pasa**: G 16-17 d = +34,3 (modelo 0,1 frente a 34,4); G 17-18 +1,5 |
| criterio 3 | **no pasa**: NGC 6397 se aleja (+11,1 con `main`, +14,0 con la ley); los otros 11, dentro |
| criterio 4 | no se corre: la ley no se adopta y no llega a producción |

**Lectura.** Con G_reg como variable, los datos del ajuste no dicen «el régimen denso necesita un k
más bajo»: dicen lo contrario. M13 (HST −15, tabla −3,5 de media en sus celdas del régimen) tira
hacia abajo, pero otros densos de la tabla tiran hacia arriba. Es lo que adelantó el ADR 0050: la
densidad del modelo no ordena el desvío.

**Informativo, sin voto** (añadido después del veredicto, `--info`). Media de modelo − medida en las
celdas del régimen, por cúmulo, con `main`: NGC 1261 −22,3 (3 celdas), M13 HST −15,1 (2), NGC 5986
−4,0 (6), NGC 6752 HST −3,8 (2), M13 tabla −3,5 (14), NGC 1851 −2,9 (10), NGC 6752 tabla +0,5 (11),
NGC 7099 +0,5 (6), NGC 5286 +1,8 (8), NGC 5927 +3,0 (2) y **NGC 5139 (ω Cen) +21,0 (8)**. ω Cen es
el que más empuja k hacia arriba. Es un dato post-hoc: sacarlo ahora del ajuste sería elegir el
conjunto por el resultado. Si se quiere probar, va en otro prerregistro, con el motivo fijado antes
de mirar (ω Cen no es un globular simple: varias poblaciones y r_h de 5′, ADR 0050 no pudo medirlo).

**Qué queda.**

- El 1,218 de M13 con DR4 (ADR 0048) sigue sin arreglar, y M3 repite su desvío. Ninguna ley de k por
  G_reg lo arregla sin romper la tabla.
- La ley (`kGaia`, `gaiaCrowdingKDenso`) se retira de `main` (revertido a88df99), como el ADR 0049
  retiró la suya. El spike corre sobre a88df99.
- No se escribe nada sobre la release: el desvío de M3 y M13 está en DR3, así que no es de la release
  y #727 no lo hereda.

Criterio «Fuera de alcance» del ticket (ADR 0004): todas las cifras son completitudes.
