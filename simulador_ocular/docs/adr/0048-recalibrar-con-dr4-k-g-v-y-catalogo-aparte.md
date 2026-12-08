Fecha: 2026-12-08
Estado: medido y decidido (#684). Prerregistro revisado en d311e3a

# Recalibrar con DR4 lo que se midió sobre DR3: k, G → V y el catálogo aparte

Issue #684 (US-6 de la épica #685, «Migrar a Gaia DR4»). El ADR 0044 decidió migrar y dejó
una condición: con DR4, las sintéticas de `pob.completitud` (k = 75, calibrado con EDR3 en
#595) pueden rellenar en el núcleo lo que DR4 ya trae, y contar dos veces el mismo flujo
(ADR 0039).

## Prerregistro

Primera versión en c46e644; segunda en cf7fb8c; esta cierra los huecos de las dos revisiones
(abajo, «Revisión»).
La regla, los listones y los casos malos no cambian después de correr la medida con DR4.

### Lo que ya se había visto al escribirlo (se declara)

- Toda la medida del ADR 0044 (`dr4_680/medida.txt`): la completitud DR3 y DR4 frente a HST
  por celda, contando todas las fuentes de Gaia.
- El cruce del catálogo aparte con DR4 y su control con DR3 (`brillantes_dr4_684.txt`,
  criterio 3).
- La conservación con los conos **DR3** en k = 1, 75, 400 y 1e9, y con los conos **DR4** en
  k = 1e9 (el caso malo). No se ha visto la conservación con DR4 en ningún k de la rejilla.
- Con la regla de cf7fb8c (ya retirada), el ajuste directo de k a DR3 daba k_DR3 = 46
  (intervalo 36-69, χ²_min = 171 con 7 g.l.): el método no reproducía 75. Por eso la regla de
  abajo ya no ajusta k a la medida, sino el cambio de DR3 a DR4 sobre el modelo en 75.
- Los casos malos y el control positivo del criterio 1 con la regla de abajo, que corren solo
  con DR3 (`dr4_684/k_malos.txt`), con la completitud DR3 corregida por el suelo casual.
- Una cuenta a mano de G − V, EDR3 frente a DR4 compuesta, en BP−RP 0,75, 1,35, 2 y 3:
  diferencias de +0,01 a +0,05 mag. El listón (la σ publicada de EDR3) no se eligió con ella.
- **Ejecución accidental:** tras c46e644, una orden de comprobación corrió `spike_684_k.js` y
  `spike_684_gv.js` enteros con la salida a `/dev/null`. No se leyó ninguna cifra. Las dos
  versiones se cambiaron después por la revisión.
- **No** se ha visto: el ajuste de k con DR4, la conservación con DR4 en la rejilla, ni la
  diferencia G − V pesada sobre los colores de los conos.

### Datos

- **Conos:** `scripts/spike_684_descargar.py dr3|dr4`, ESA, mismos centros y radios que el
  ADR 0044 (0,06°), con BP−RP y la marca de astrometría 5/6p (`astrometric_params_solved` en
  DR3, `astrometric_params` en DR4, #681). Ficheros en `simulador_ocular/docs/validacion/dr4_684/`.
- **Verdad:** HST/ACS (Sarajedini et al. 2007) con el alineado y la G de HST del ADR 0044, sin
  tocar (`spike_680_dr4.js`, ahora exportado).
- **Qué cuenta como catálogo:** solo filas 5/6p con BP−RP, lo que cuenta `c` en producción
  (`cuentaEnC`, #619, #621). Es la misma definición en el ajuste de k y en la conservación.

### Criterio 1: k para DR4 (`scripts/spike_684_k.js`)

**Por qué no el arnés de #595 tal cual.** #595 ajustó k contra la Tabla A.1 de Fabricius et al.
2021 (EDR3 frente a HST en 26 globulares, `test_completitud_fabricius.js`). No hay tabla
equivalente para DR4. Se mide con HST en los dos núcleos densos del ADR 0044, con las dos
releases, y se transfiere solo el cambio.

**Métrica.** En el núcleo (r ≤ 0,25 r_h) de M13 y NGC 6752, por celda de G de HST (16-17,
17-18, 18-19, 19-20) con N_HST ≥ 100: fracción de estrellas HST que están en Gaia. Una HST está
en Gaia si hay una fuente que cuenta a ≤ 0,4″ que **no** es más de 0,75 mag más débil que ella;
más brillante, sin límite. Así una mezcla cuenta como una sola fuente que lleva dentro el flujo
de sus HST (ticket #684).

**Suelo casual.** Esa pareja acierta también por casualidad: en un núcleo denso cualquier punto
tiene a menudo una fuente más brillante a ≤ 0,4″. El suelo f se mide con las mismas HST
desplazadas 3″ en cuatro direcciones (fuera del radio de pareja, misma densidad local), y
c = max(0, (c_bruta − f)/(1 − f)). Con DR3, f vale 0,025-0,042 y las celdas G 17-20 quedan en
c = 0 (`k_malos.txt`).

**Celdas informativas.** Solo se juzgan las celdas con bruta > suelo + 2σ en las dos releases
(σ de la bruta y del suelo, binomiales). Con DR3 informan 2 de 8: G 16-17 de los dos campos. En
G 17-20 el suelo medido a 3″ supera a la bruta (las HST débiles se detectan lejos de las
brillantes): esas celdas no dicen nada y no entran. Mínimo: 1 celda informativa por campo; si
no se alcanza, k no se mueve.

**Transferencia.** El modelo de producción está anclado en k = 75 por #595, pero en estas celdas
queda ×10-100 por debajo de la medida (0,003 frente a 0,306 en M13; 0,009 frente a 0,084 en
NGC 6752). Sumar el cambio no tiene sentido entre niveles tan distintos. Como el modelo es una
sigmoide, el cambio se transfiere en logit, donde no depende del nivel:

```
logit(objetivo_i) = logit(c_modelo,i(75)) + logit(c_DR4,i) − logit(c_DR3,i)
χ²(k) = Σ (c_modelo,i(k) − objetivo_i)² / σ²_i      (σ del objetivo, propagada desde σ_DR3 y σ_DR4)
```

Rejilla k = 1-400, paso 1; umbral Δχ² ≤ 4 · max(1, χ²_min/g.l.), g.l. = celdas − 1. `gaiaM50` y
`gaiaAncho` no se tocan. Con DR4 = DR3 el objetivo es el modelo en 75 y k no se mueve por
construcción. No se supone ninguna ley de escala entre métricas: si la medida de DR3 y la de
Fabricius difieren, la diferencia está en las dos releases y se cancela en el cambio (es el
supuesto, y se declara).

**Regla.** Se mueve k a k_DR4 solo si:

1. el control positivo P da potencia (abajo);
2. los datos rechazan 75: χ²(75) − χ²_min > umbral;
3. el signo es el predicho: k_DR4 < 75;
4. k_DR4 no cae en el borde de la rejilla (1 o 400): en el borde, el veredicto es «no se puede
   decidir» y k sigue en 75.

Si no, DR4 sigue con 75.

**Signo predicho.** DR4 es más completo en el núcleo (ADR 0044): objetivo ≥ modelo(75) en cada
celda, y k_DR4 < 75. Un k_DR4 mayor se descarta.

**Casos malos y control positivo** (`node scripts/spike_684_k.js --solo-malos > simulador_ocular/docs/validacion/dr4_684/k_malos.txt`, solo DR3):

| Caso | Qué simula | Listón | Resultado |
|---|---|---|---|
| B1 | DR4 = DR3 | no mueve k | no lo mueve (k = 75) |
| B2 | DR4 = DR3 con ruido de Poisson, 20 réplicas | mueve en ≤ 2 de 20 | 0 de 20 |
| P | DR4 con el cambio que daría k = 30 (el de antes de #595), con ruido, 20 réplicas | mueve en ≥ 18 de 20 | 20 de 20; k recuperado 52-58, mediana 57 |
| P2 | DR4 con +0,20 de completitud **medida** en cada celda informativa, con ruido | mueve en ≥ 18 de 20 | **0 de 20**; k 69-71 |

P recupera 57 y no 30: el cambio de k = 75 a 30 tiene otra forma que un desplazamiento en logit,
así que la transferencia en logit sesga la recuperación hacia 75. Como el ajuste ya no vota, no
cambia nada; se declara.

B2 sortea también el suelo con su N.

El 2 de 20 y el 18 de 20 son el 10 % de falsas alarmas y de fallos, el mismo orden que la
falsa alarma del 13 % que el ADR 0039 §0 ter acepta con tres filas juzgadas.

**Potencia: no hay** (visto con DR3, antes de DR4). Una subida de 0,20 en la completitud medida,
del tamaño de la que vio el ADR 0044 en M13 G 17-18 (+0,31), solo lleva k de 75 a ~70 en logit,
dentro del intervalo. Con 2 celdas y el modelo tan por debajo de la medida, estos datos no
pueden recalibrar k. Por la regla (paso 1), **k sigue en 75 para DR4**, se mida lo que se mida.
El ajuste con DR4 se corre igual y se informa sin voto. La prueba del doble conteo es el
criterio 5 con k = 75, que es lo que pide el criterio 5 del ticket.

Queda abierto, como seguimiento: el modelo de completitud da en el núcleo de M13 y NGC 6752
×10-100 menos que la medida (también con DR3 y contra Fabricius: 7,6 % frente a 35 % en
G 16-18 del núcleo de M13). Es un fallo de forma del modelo, no de k.

**Forma frente a amplitud.** k es el único parámetro libre: la prueba no separa forma de
amplitud y no dice nada de la forma. χ²_min/g.l. se informa (y escala el umbral); no vota.

**Alcance.** El k se mide en dos núcleos (r ≤ 0,25 r_h, G 16-20) y se aplicaría a todo globular
servido en DR4. Es una extrapolación, como la de #595, que juzgó un k global con 24 cúmulos;
aquí solo hay dos. Se declara. Si k se mueve, solo cambia para las filas de DR4: el banco del
globular y los caminos que siguen en DR3 se quedan con 75. Hoy producción tiene un k único
(`bitacora-cumulos.js`, `gaiaCrowdingK`); elegirlo por release es trabajo de esta historia
**solo si** k se mueve.

### Criterio 5: conservación con DR4 (`scripts/harness_fusion_blending.js`)

**Orden** (una por campo y release; `R` es la cobertura del cono, 2,13 r_h en M13 y 1,88 r_h
en NGC 6752):

```
node scripts/harness_fusion_blending.js --cumulo '<NGC 6205|NGC 6752>' \
  --gaia simulador_ocular/docs/validacion/dr4_684/<m13|ngc6752>_<release>.csv --release <release> \
  --corte-g 99 --rmax-rh <R> --k <k> --q-ref <0.950|0.908> > simulador_ocular/docs/validacion/dr4_684/conservacion_<campo>_<release>_k<k>.txt
```

- `--corte-g 99`: los conos se bajaron sin corte en G.
- Sin pertenencia de VB21 para estas filas: entra todo (`--todas`). A 0,06° del centro el campo
  no es del cúmulo en una fracción despreciable; se declara y no se corrige.
- Solo se juzgan los anillos que el cono cubre enteros: ≤0,25, ≤0,5, ≤1, ≤2 r_h en M13;
  ≤0,25, ≤0,5, ≤1 en NGC 6752. La columna «total» es la suma de esos anillos.

**Listón (de una cola, «no supera»).** q = (ΣF_cat+sint + ∫V1) / ∫Σ·S1_total y σ del modelo,
los del ADR 0039 §0 ter. Pasa si q ≤ 1 + 2σ en cada anillo juzgado **y** en el total, en los
dos campos, con DR4 y el k del criterio 1. Lo imprime el arnés en la línea «ADR 0048 (#684,
criterio 5)». Es la única que vota; el veredicto de dos colas de §0 ter sigue impreso y no vota.

**Por qué no la regla de potencia de §0 ter.** §0 ter busca una deriva del modelo del 10 % y
quita los anillos que no la ven. Aquí el fallo que se busca es el doble conteo, y su caso malo
sale por encima de 1 + 2σ en **todos** los anillos (tabla): todos tienen potencia contra él. El
déficit (q < 1) no es lo que pide el ticket («no supera»); se informa y no vota. Con DR3 y
k = 75 ya hay déficit (0,950 y 0,908 de total).

**Caso malo: doble conteo completo** (k = 1e9: c ≈ 0, las sintéticas y el velo rellenan todo
lo que el catálogo ya trae), con las dos releases:

| Campo | Release, k | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total | veredicto |
|---|---|---|---|---|---|---|---|
| M13 | 2σ | 0,155 | 0,108 | 0,082 | 0,084 | 0,049 | |
| M13 | DR3, 75 (control) | 1,106 | 0,951 | 0,926 | 0,929 | 0,950 | pasa |
| M13 | DR3, 1e9 (caso malo) | 1,463 | 1,407 | 1,578 | 1,703 | 1,574 | no pasa |
| M13 | DR4, 1e9 (caso malo) | 1,565 | 1,491 | 1,656 | 1,769 | 1,652 | no pasa |
| NGC 6752 | 2σ | 0,172 | 0,165 | 0,140 | — | 0,091 | |
| NGC 6752 | DR3, 75 (control) | 0,923 | 0,856 | 0,934 | — | 0,908 | pasa |
| NGC 6752 | DR3, 1e9 (caso malo) | 1,477 | 1,555 | 1,700 | — | 1,594 | no pasa |
| NGC 6752 | DR4, 1e9 (caso malo) | 1,579 | 1,652 | 1,773 | — | 1,683 | no pasa |

**Potencia en los extremos de la rejilla de k** (DR3; `conservacion_m13_dr3_k1.txt`, `conservacion_m13_dr3_k400.txt`, `conservacion_ngc6752_dr3_k1.txt` y `conservacion_ngc6752_dr3_k400.txt`):

| Campo | k | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total | veredicto |
|---|---|---|---|---|---|---|---|
| M13 | 1 | 0,701 | 0,625 | 0,664 | 0,783 | 0,700 | pasa (déficit, no vota) |
| M13 | 400 | 1,273 | 1,176 | 1,138 | 1,070 | 1,136 | no pasa |
| NGC 6752 | 1 | 0,525 | 0,545 | 0,710 | — | 0,609 | pasa (déficit, no vota) |
| NGC 6752 | 400 | 1,109 | 1,060 | 1,075 | — | 1,080 | pasa |

q crece con k. En k = 400 M13 lo rechaza y NGC 6752 no (1,080 contra 1,091): la regla exige
los dos campos, así que k = 400 no pasa. **Límite declarado:** un doble conteo de menos de
2σ (0,155 en ≤0,25 r_h de M13; 0,049 en su total; 0,091 en el total de NGC 6752) no se ve.

**Si DR4 con k = 75 no pasa.** k no se puede mover (criterio 1, sin potencia), así que no hay
otro k de reserva. El criterio 5 del ticket queda **no cumplido**, la cifra se escribe aquí tal
cual, y se abre un ticket de seguimiento: la forma del modelo de completitud en el núcleo
(el fallo ×10-100 del criterio 1), que es lo que dejaría bajar las sintéticas donde DR4 ya
trae las estrellas. No se toca producción para forzar el paso.

**Cota inferior.** Un k demasiado bajo deja el núcleo sin sintéticas y sale con déficit, que
el listón de una cola no ve (k = 1 «pasa» con q = 0,700 y 0,609). Se exige además, en el total
de cada campo: q_total(DR4, k) ≥ q_total(DR3, 75) − 2σ_total, con el control DR3 como
referencia (`--q-ref 0.950` en M13, `--q-ref 0.908` en NGC 6752). Resultado con DR3: k = 75
pasa (es la referencia), k = 1 no pasa (0,700 < 0,901; 0,609 < 0,817). Ficheros
`conservacion_m13_dr3_k1.txt`, `conservacion_m13_dr3_k75.txt`, `conservacion_ngc6752_dr3_k1.txt` y `conservacion_ngc6752_dr3_k75.txt`.

**Signo predicho.** A k fijo (75), DR4 trae más flujo que DR3 en el núcleo y las sintéticas no
cambian: q_DR4 > q_DR3 en ≤0,25 y ≤0,5 r_h de los dos campos. Con el k recalibrado (menor),
q baja respecto de k = 75. Se informa la tabla DR4 en k = 75 y en el k adoptado.

**Control del mismo régimen.** DR3 con k = 75 en los mismos conos, mismo arnés y opciones.

### Criterio 2: G → V (`scripts/spike_684_gv.js`)

La documentación de DR4 (GDR4 §5.5.1, tabla 5.3) no publica G − V en BP−RP, que es la que usa
`magVGaia`. Publica G − G_BP y V − G_RP en G_BP − G_RP; se componen:
G − V = (G − G_BP) + (G_BP − G_RP) − (V − G_RP). Los coeficientes están copiados en el script
con la URL de la página.

**Regla.** La G − V de EDR3 sigue valiendo para DR4 si se cumplen las dos condiciones:

- a) rms(EDR3 − DR4) ≤ 0,030 mag sobre los colores de las filas DR4 de los dos conos con
  G ≤ 20 y BP−RP en −0,5 a 4,2 (rango de validez de las dos relaciones);
- b) |EDR3 − DR4| ≤ 0,060 mag (2σ) en toda la rejilla de BP−RP −0,5 a 4,2, paso 0,01.
  `magVGaia` convierte todo el cielo, no solo los globulares, y la cola roja está mal
  representada en dos globulares.

El 0,030 es la σ publicada de la relación EDR3 (Riello et al. 2021, la del comentario de
`gMenosV`): una diferencia menor que el error que producción ya acepta. Entre 4,2 y 5 DR4 no
publica relación y sigue EDR3.

**Si no vale:** `gMenosV` pasa a la DR4 compuesta para las filas de DR4, y los criterios 1 y 5
se rehacen con ella (la cabecera de los informes lleva la relación usada, `RELACION_GV` del
arnés).

**Caso malo** (`node scripts/spike_684_gv.js --solo-malos`): G como V, el error que corrigió
#574, con la misma regla: rms 0,227 y máximo en la rejilla 2,714, frente a 0,030 y 0,060. No
pasa.

**Alcance.** La corrección de pasabanda de DR4 (G_true = G_archivo + 0,0036) se informa y no
entra. DR4 no publica el σ de sus ajustes; la regla no lo usa.

### Criterio 3: el catálogo aparte

**Regla.** Ninguna fila de `estrellas-brillantes-datos.js` se dibuja si el catálogo de Gaia del
campo trae una fuente con G < 10,5 a ≤ 2″. El corte en G es más estrecho que «cualquier fuente»; la medida
comprueba que las 40 filas que DR4 duplica (en cualquier G) caen todas dentro de él. El radio es el de la decisión 5 del ADR 0018; el
corte G < 10,5 es el de `gen_hipparcos.py`, con el que se hizo ese cruce. Se aplica en el
cliente, al concatenar (`brillantesQueFaltan`), porque el cliente recibe DR3 o DR4 según el
camino.

**Medida** (`python3 -I scripts/spike_684_brillantes_dr4.py > simulador_ocular/docs/validacion/brillantes_dr4_684.txt`):

- DR4: 40 de 108 filas tienen una fuente DR4 a ≤ 2″ (posición propagada a 2016,0). Con las
  posiciones de DR4 sin propagar (lo que ve el cliente) y G < 10,5, las 40 quedan a ≤ 1,68″ y
  ninguna no duplicada a menos de 2,14″. La regla del cliente borra exactamente esas 40.
- **Control DR3:** la regla borra 7 filas con DR3, listadas en el mismo fichero. No es un fallo
  de la regla: las 7 son compañeras `derivada`, a 0,04-1,21″ de una fuente DR3 de G parecida
  (|ΔG| ≤ 0,33 salvo una, 7,07 frente a 8,59), que el generador colocó donde DR3 ya tenía la
  estrella. Hoy ya se dibujan dos veces; la regla las arregla también.
  Las 101 restantes no se tocan con DR3.

Un test del render (`test_estrellas_brillantes.js`, caso 6) fija que una fila con fuente G 2,1
a 0,3″ no se dibuja, y que sí se dibuja con la fuente a 2,5″ o con G 10,6.

**Fuera de alcance.** Hay filas no duplicadas con una fuente DR4 de la misma G a 2,1-4,4″:
probablemente la misma estrella con la posición de Hipparcos desplazada. Quedan fuera de la
tolerancia del ADR 0018 y no se tocan aquí.

### Criterio 4: la release en la cabecera

`harness_fusion_blending.js` escribe en su primera línea el cúmulo, la release y la conversión
(«NGC 6205 · Gaia DR4 (m13_dr4.csv) · G→V EDR3 · k = …»). Los informes de este ADR salen así.

### Revisión

Revisor con contexto limpio sobre c46e644 (`CODING_STANDARDS.md` § Prerregistros). Huecos y
cierre:

| Hueco | Cierre |
|---|---|
| H1 χ² dominado por c ≈ 0 y Δχ² sin escalar; B1 es una identidad | umbral escalado por χ²/g.l.; caso malo B2 con ruido de Poisson (0 de 20) |
| H2 sin caso malo en los extremos de la rejilla | conservación en k = 1 y 400 (tabla) |
| H3 sin mínimo de celdas por campo | 2 celdas por campo y release, o k no se mueve |
| H4 alcance de 2 núcleos a todo globular; qué k reciben los caminos DR3 | declarado; solo las filas DR4 cambian de k |
| H5 las mezclas a ≤ 0,4″ no cuentan como una fuente | pareja de una cola: la fuente puede ser más brillante sin límite |
| H6 por qué no el arnés de #595 | no hay Tabla A.1 para DR4; DR3 como control y transferencia del cociente |
| H7 caso malo solo con DR3 | también con DR4 (tabla) |
| H8 sin signo para q_DR4 − q_DR3 | escrito |
| H9 el arnés juzga a dos colas con la regla de potencia | línea de veredicto propia; por qué no vale aquí la potencia de §0 ter |
| H10 caso malo de G → V con 3 colores | con la métrica de la regla |
| H11 G → V solo con colores de globulares | condición b) en toda la rejilla |
| H12 el 90 % sin fuente | retirado; condición b) con 2σ de la σ publicada |
| H13 qué pasa si G → V cambia | criterios 1 y 5 se rehacen; cabecera desde `RELACION_GV` |
| H14 sin control DR3 del catálogo aparte | medido: 7 filas, explicadas |

Segunda revisión, sobre cf7fb8c:

| Hueco | Cierre |
|---|---|
| H4/N5 k por release en presente | en futuro y condicionado a que k se mueva |
| H14 detalle de las 7 filas fuera del fichero | el script las lista con su separación y G |
| N1 suelo casual de la pareja de una cola | medido con HST desplazadas 3″ y restado |
| N2 transferencia del cociente sin apoyo; borde de la rejilla | se transfiere el cambio de c sobre el modelo en 75; el borde no se adopta |
| N3 sin control positivo; 2 de 20 sin fuente | P (k = 30 inyectado) 20 de 20; listones del 10 % con su referencia |
| N4 ningún listón rechaza un k bajo | cota inferior contra el control DR3; k = 1 no pasa |
| Nota H12 | el 0,060 de b) queda a 0,01 de la cuenta a mano; se declara |

Tercera revisión, sobre a70b024:

| Hueco | Cierre |
|---|---|
| N6 transferencia aditiva entre niveles ×100 distintos; P con la forma del modelo | logit; control P2 con +0,20 sobre la medida. Resultado: sin potencia, k sigue en 75 |
| N7 suelo mayor que la bruta; celdas en c = 0 como paredes del χ² | solo celdas informativas (bruta > suelo + 2σ), mínimo 1 por campo |
| N8 B2 no sortea el suelo | lo sortea |
| `--q-ref` fuera de la orden | añadido |

## Medida (2026-12-08)

Después del prerregistro (d311e3a). Las cifras de los criterios 2, 1 y 5 salen del código de
**b7ebba5** (la G → V de DR4 en `magVGaia` y en el arnés), con las órdenes de cada criterio
(la del criterio 5, con `--k 75 --q-ref 0.950` en M13 y `--q-ref 0.908` en NGC 6752). Los
ficheros están en `simulador_ocular/docs/validacion/dr4_684/`.

### Criterio 2: G → V (`g_v.txt`)

| | valor | listón | |
|---|---|---|---|
| a) rms(EDR3 − DR4) en 30 189 filas DR4 de los dos conos | 0,015 | ≤ 0,030 | pasa |
| b) máx \|EDR3 − DR4\| en BP−RP −0,49 a 4,2 | 0,070 | ≤ 0,060 | **no pasa** |

El máximo está en el extremo azul (BP−RP −0,4: −0,061; −0,49: 0,070); en la cola roja llega a
0,047 (BP−RP 3). **Veredicto: la G − V de EDR3 no vale para DR4 en todo el rango.**
Producción usa la DR4 compuesta en las filas de DR4 (`gMenosVDr4`, `magVGaia`), y EDR3 en las de
DR3 y fuera de −0,5 < BP−RP < 4,2.

Arreglo del script tras la primera corrida (no cambia la regla): la rejilla empezaba en
BP−RP = −0,5 exacto, donde `gMenosV` no está definida (intervalo abierto). La corrida falló con
una excepción antes de imprimir el veredicto. Ahora empieza en −0,49.

### Criterio 1: k (`k.txt`, informativo, no vota)

Con DR4, las celdas informativas en las dos releases son G 16-17 de los dos campos (DR4 también
informa en G 17-18, pero DR3 no). Mejor ajuste k_DR4 = 65, intervalo 61-400, Δχ²(75) = 19,3
frente a un umbral de 40,7: no rechaza 75. **Veredicto: k = 75 para DR4.** Ya estaba fijado
por la falta de potencia (P2), y la medida tampoco pide moverlo. Producción no cambia `k`.

La conversión de HST a V del modelo (`vDeG`) usa el color sintético de la LF, no una fila de
Gaia: el cambio de G → V no le afecta.

### Criterio 5: conservación, DR4, k = 75, G → V de DR4

| Campo | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total | una cola | cota inferior |
|---|---|---|---|---|---|---|---|
| M13, 1 + 2σ | 1,155 | 1,108 | 1,082 | 1,084 | 1,049 | | |
| M13, DR3 (control) | 1,106 | 0,951 | 0,926 | 0,929 | 0,950 | pasa | pasa |
| M13, DR4 | **1,218** | 1,044 | 1,013 | 1,007 | 1,038 | **no pasa** | pasa (≥ 0,901) |
| NGC 6752, 1 + 2σ | 1,172 | 1,165 | 1,140 | — | 1,091 | | |
| NGC 6752, DR3 (control) | 0,923 | 0,856 | 0,934 | — | 0,908 | pasa | pasa |
| NGC 6752, DR4 | 1,034 | 0,963 | 1,019 | — | 1,006 | pasa | pasa (≥ 0,817) |

Ficheros `conservacion_m13_dr4_k75.txt` y `conservacion_ngc6752_dr4_k75.txt`. Con la G → V de EDR3 (primera corrida, antes de
cambiarla por el criterio 2) salía lo mismo: M13 ≤0,25 1,208 y total 1,028; NGC 6752 total 0,996.

El signo predicho se cumple: q_DR4 > q_DR3 en ≤0,25 y ≤0,5 r_h de los dos campos.

**Veredicto: el criterio 5 de #684 no se cumple.** En el núcleo de M13 (≤0,25 r_h) el catálogo
DR4 más las sintéticas de k = 75 dan un 21,8 % más de flujo que el modelo, 0,063 por encima de
1 + 2σ. El total de los dos cúmulos y el núcleo de NGC 6752 sí quedan dentro. Por la rama
prerregistrada no se toca producción para forzar el paso: k no puede moverse con estos datos
(criterio 1), y lo que lo resolvería es la forma del modelo de completitud en el núcleo, que
queda ×10-100 por debajo de lo que Gaia trae (también con DR3 y contra Fabricius). Es el
ticket de seguimiento #716.

Riesgo que queda en producción: un globular denso dibujado con DR4 puede salir algo más
brillante en el centro (r ≤ 0,25 r_h). En M13 son 0,11 por encima de lo que ya daba DR3
(1,218 frente a 1,106), y ese 1,106 ya estaba dentro del ruido.

### Criterio 3: catálogo aparte

Medido antes del prerregistro (arriba): la regla del cliente borra las 40 filas que DR4 trae, y
7 con DR3 que ya se duplicaban. Test: `test_estrellas_brillantes.js`, caso 6.

### Criterio 4: release en la cabecera

Los informes de `dr4_684/conservacion_*` dicen en su primera línea la release y la G → V usada.
