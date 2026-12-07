Fecha: 2026-12-08
Estado: prerregistro (#684)

# Recalibrar con DR4 lo que se midió sobre DR3: k, G → V y el catálogo aparte

Issue #684 (US-6 de la épica #685, «Migrar a Gaia DR4»). El ADR 0044 decidió migrar y dejó
una condición: con DR4, las sintéticas de `pob.completitud` (k = 75, calibrado con EDR3 en
#595) pueden rellenar en el núcleo lo que DR4 ya trae, y contar dos veces el mismo flujo
(ADR 0039).

## Prerregistro

Fijado en este commit, antes de correr `spike_684_k.js`, `spike_684_gv.js` y la conservación
con DR4. La regla, los listones y los casos malos no cambian después.

### Lo que ya se había visto al escribirlo (se declara)

- Toda la medida del ADR 0044 (`dr4_680/medida.txt`): la completitud DR3 y DR4 frente a HST
  por celda, contando todas las fuentes de Gaia.
- El cruce del catálogo aparte con DR4 (`brillantes_dr4_684.txt`, criterio 3): 40 de 108
  filas tienen una fuente DR4 a ≤ 2″. Sin propagar el movimiento propio, las 40 quedan a
  ≤ 1,68″ de una fuente DR4 con G < 10,5, y la fila no duplicada más cercana a 2,14″.
- La conservación con los conos **DR3** de este ADR (control y caso malo, tabla de abajo).
- Una cuenta a mano de G − V, EDR3 frente a DR4 compuesta, en BP−RP 0,75, 1,35, 2 y 3:
  diferencias de +0,01 a +0,05 mag. La regla de G → V se escribe después de esa cuenta; el
  listón (la σ de la propia relación EDR3) no se eligió con ella.
- **No** se ha corrido: el ajuste de k con ninguna release, la conservación con DR4, ni el
  peso de la diferencia G − V sobre los colores reales de los conos.

### Datos

- **Conos:** `scripts/spike_684_descargar.py dr3|dr4`, ESA, mismos centros y radios que el
  ADR 0044 (0,06°), con BP−RP y la marca de astrometría 5/6p (`astrometric_params_solved` en
  DR3, `astrometric_params` en DR4, #681). Ficheros en `simulador_ocular/docs/validacion/dr4_684/`.
- **Verdad:** HST/ACS (Sarajedini et al. 2007) con el alineado y la G de HST del ADR 0044, sin
  tocar (`spike_680_dr4.js`, ahora exportado).
- **Qué cuenta como catálogo:** solo filas 5/6p con BP−RP, lo que cuenta `c` en producción
  (`cuentaEnC`, #619, #621). Es la misma definición en el ajuste de k y en la conservación.

### Criterio 1: k para DR4 (`scripts/spike_684_k.js`)

**Métrica.** En el núcleo (r ≤ 0,25 r_h) de M13 y NGC 6752, por celda de G de HST (16-17,
17-18, 18-19, 19-20) con N_HST ≥ 100: fracción de estrellas HST con fuente de Gaia que cuenta
a ≤ 0,4″ y |ΔG| ≤ 0,75. El modelo se evalúa estrella a estrella: `pob.completitud(V, r)` con el
radio de la estrella y la V que da su G con el color sintético del tramo de la LF.

**Ajuste.** χ²(k) = Σ (c_modelo − c_medida)² / σ², σ² = (c(1 − c) + 1/N)/N (el 1/N evita σ = 0
en las celdas vacías), sobre las celdas de los dos campos a la vez. Rejilla k = 1-400, paso 1.
Un parámetro libre: g.l. = celdas − 1. `gaiaM50` y `gaiaAncho` no se tocan: son el codo de
campo abierto, y el control M67 del ADR 0044 no cambió con G ≤ 19.

**Regla.**

1. Se ajusta k_DR3 y k_DR4, cada uno con sus conos.
2. **Control:** el método reproduce #595 si 75 está dentro del intervalo Δχ² ≤ 4 de k_DR3.
3. **Mover k** solo si los datos DR4 rechazan k_DR3: χ²_DR4(k_DR3) − χ²_DR4,min > 4, y el
   signo es el predicho (k_DR4 < k_DR3).
4. Si se mueve: k = k_DR4 si el control pasa; si no, k = 75 · k_DR4 / k_DR3 (la métrica no es
   la de Fabricius y solo se transfiere el cociente).
5. Si no se mueve, DR4 sigue con 75.

**Signo predicho.** DR4 es más completo en el núcleo (ADR 0044), así que pide menos
aglomeración: k_DR4 < k_DR3. En cada celda, c_modelo(k_DR4) ≥ c_modelo(k_DR3). Un k_DR4 mayor
se descarta sin adoptarlo.

**Caso malo B1 (DR4 = DR3).** Por construcción Δχ² = 0 y la regla no mueve k. El script lo
comprueba y se para si no.

**Forma frente a amplitud.** k es el único parámetro libre: la prueba no separa forma de
amplitud y no dice nada de la forma. χ²_min / g.l. se informa; no vota.

**Potencia en el rango libre.** La regla se aplica en toda la rejilla (1-400). El caso malo que
importa, adoptar un k que todavía rellena lo que DR4 trae, lo juzga el criterio 5 con el k
que salga.

### Criterio 5: conservación con DR4 (`scripts/harness_fusion_blending.js`)

**Orden** (una por campo y release; `R` es la cobertura del cono, 2,13 r_h en M13 y 1,88 r_h
en NGC 6752):

```
node scripts/harness_fusion_blending.js --cumulo '<NGC 6205|NGC 6752>' \
  --gaia simulador_ocular/docs/validacion/dr4_684/<m13|ngc6752>_<release>.csv --release <release> \
  --corte-g 99 --rmax-rh <R> --k <k> > simulador_ocular/docs/validacion/dr4_684/conservacion_<campo>_<release>_k<k>.txt
```

- `--corte-g 99`: los conos se bajaron sin corte en G.
- Sin pertenencia de VB21 para estas filas: entra todo (`--todas`). A 0,06° del centro el campo
  no es del cúmulo en una fracción despreciable; se declara y no se corrige.
- Solo se juzgan los anillos que el cono cubre enteros: ≤0,25, ≤0,5, ≤1, ≤2 r_h en M13;
  ≤0,25, ≤0,5, ≤1 en NGC 6752. La columna «total» es la suma de esos anillos.

**Listón (de un lado, «no supera»).** q = (ΣF_cat+sint + ∫V1) / ∫Σ·S1_total y σ del modelo,
los del ADR 0039 §0 ter. Pasa si q ≤ 1 + 2σ en cada anillo juzgado **y** en el total de cada
campo, con DR4 y el k que salga del criterio 1. El déficit (q < 1 − 2σ) se informa y no vota:
el criterio 5 de #684 busca el doble conteo, y DR3 ya sale con déficit (abajo).

**Caso malo: doble conteo completo** (k = 1e9: c ≈ 0, las sintéticas y el velo rellenan todo lo
que el catálogo ya trae), calculado con DR3:

| Campo | Release, k | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total | 2σ (≤0,25 / … / total) |
|---|---|---|---|---|---|---|---|
| M13 | DR3, 75 (control) | 1,106 | 0,951 | 0,926 | 0,929 | 0,950 | 0,155 / 0,108 / 0,082 / 0,084 / 0,049 |
| M13 | DR3, 1e9 (caso malo) | 1,463 | 1,407 | 1,578 | 1,703 | 1,574 | igual |
| NGC 6752 | DR3, 75 (control) | 0,923 | 0,856 | 0,934 | — | 0,908 | 0,172 / 0,165 / 0,140 / — / 0,091 |
| NGC 6752 | DR3, 1e9 (caso malo) | 1,477 | 1,555 | 1,700 | — | 1,594 | igual |

Ficheros: `dr4_684/conservacion_<campo>_dr3_k<75|1e9>.txt`. El caso malo sale por encima de
1 + 2σ en todos los anillos y en el total de los dos campos: el listón lo rechaza con margen
(el menor, 1,407 contra 1,108). El control DR3 pasa el listón de un lado en todo.

**Potencia y alcance.** El listón detecta un exceso de 2σ: un doble conteo de más de 0,155 del
flujo en ≤0,25 r_h de M13, o de 0,049 en el total. Un doble conteo menor no se ve; se declara.

**Control del mismo régimen.** DR3 con k = 75 en los mismos conos, mismo arnés y mismas
opciones: mismo campo, misma densidad, mismo tipo de luz.

### Criterio 2: G → V (`scripts/spike_684_gv.js`)

La documentación de DR4 (GDR4 §5.5.1, tabla 5.3) no publica G − V en BP−RP, que es la que usa
`magVGaia`. Publica G − G_BP y V − G_RP en G_BP − G_RP; se componen:
G − V = (G − G_BP) + (G_BP − G_RP) − (V − G_RP).

**Regla.** La G − V de EDR3 sigue valiendo para DR4 si, sobre los colores de las filas DR4 de
los dos conos con G ≤ 20 y BP−RP en −0,5 a 4,2 (rango de validez de las dos relaciones):
rms(EDR3 − DR4) ≤ 0,030 mag **y** al menos el 90 % de las filas tiene |EDR3 − DR4| ≤ 0,030.
El 0,030 es la σ publicada de la relación EDR3 (Riello et al. 2021, la del comentario de
`gMenosV`): una diferencia menor que el error que producción ya acepta. Si no, `gMenosV` pasa a
la DR4 compuesta para las filas de DR4.

**Caso malo:** usar G como V, el error que corrigió #574. Con la propia `gMenosV`, |G − V| vale
0,13 / 0,21 / 0,37 mag en BP−RP 0,75 / 1,00 / 1,35, los tres colores de la LF sintética:
de 4 a 12 veces el listón.

**Alcance.** La corrección de pasabanda de DR4 (G_true = G_archivo + 0,0036) se informa y no
entra. DR4 no publica el σ de sus ajustes: la regla no lo usa.

### Criterio 3: el catálogo aparte

**Regla.** Ninguna fila de `estrellas-brillantes-datos.js` se dibuja si el catálogo de Gaia del
campo trae una fuente con G < 10,5 a ≤ 2″ (ADR 0018, decisión 5: el mismo radio y el mismo corte
en G con que `gen_hipparcos.py` cruzó DR3). Se aplica en el cliente, al concatenar, porque el
cliente recibe DR3 o DR4 según el camino (banco, proxy, Avance) y la fila solo sobra con DR4.

**Comprobación.** Con las posiciones de DR4 sin propagar (lo que ve el cliente), las 40 filas
duplicadas quedan a ≤ 1,68″ y ninguna no duplicada a menos de 2,14″
(`brillantes_dr4_684.txt`). Un test del render fija que una fila con fuente G < 10,5 a 0,3″ no
se dibuja, y que sí se dibuja con la fuente a 2,5″ o con G ≥ 10,5.

**Fuera de alcance.** Hay filas no duplicadas con una fuente DR4 de la misma G a 2,1-4,4″: son
probablemente la misma estrella con la posición de Hipparcos desplazada. Quedan fuera de la
tolerancia del ADR 0018 y no se tocan aquí.

### Criterio 4: la release en la cabecera

`harness_fusion_blending.js` escribe en su primera línea el cúmulo, la release y la conversión
(«NGC 6205 · Gaia DR4 (m13_dr4.csv) · G→V EDR3 · k = …»). Los informes de este ADR salen así.
