Fecha: 2026-12-10
Estado: prerregistro revisado (8a18e32) y medido: M5 cuenta dos veces la luz con DR4 en el núcleo (1,146 frente a 1,102); se abre la historia de `c` por release, #737 (#727)

# ¿DR4 cuenta dos veces la luz en M5 y NGC 6397?

Issue #727 (épica #685, «Migrar a Gaia DR4»). Viene de #722 (ADR 0050, «Lo que se imprime y no
vota») y se separó de #721 (ADR 0051).

En el núcleo (r ≤ 0,25 r_h), G 16-17, #722 midió con HST que DR4 trae mucho más que DR3 en M5 y
NGC 6397, donde DR3 cuadra con el modelo (`dr4_722/medida.txt`, sin voto):

| cúmulo | DR3: medida / modelo | DR4: medida / modelo |
|---|---|---|
| NGC 5904 (M5) | 7,1 / 0,0 | 48,5 / 0,0 |
| NGC 6397 | 40,4 / 29,4 | 73,6 / 29,4 |
| M13 (ADR 0048) | 30,6 / 0,3 | 73,9 / 0,3 |

En M13 ese exceso dio doble conteo en la conservación (q = 1,218 frente a 1,155, ADR 0048,
criterio 5). Una celda HST alta no basta: la conservación suma todos los anillos y todas las
magnitudes. Este spike **solo mide**: no ajusta k, no cambia `c` y no toca producción.

## Prerregistro

La regla, los listones, los anillos juzgados y los casos malos no cambian después de correr la
conservación con DR4.

### Lo que ya se había visto al escribirlo (se declara)

- La celda HST de arriba, con las dos releases (`dr4_722/medida.txt`).
- Todo lo de M13 y NGC 6752 en `dr4_684/` (ADR 0048).
- La conservación con los conos **DR3** de M5 y NGC 6397, en k = 75 y en k = 1e9 (abajo). Es lo
  que el ticket pide para sacar q_ref, y el caso malo.
- **No** se ha visto: ninguna corrida del arnés con los conos DR4 de M5 ni de NGC 6397, en
  ningún k. Tampoco el caso malo con DR4 (a diferencia del ADR 0048, que lo vio antes).

### Datos

- **Conos:** `dr4_722/ngc5904_{dr3,dr4}.csv` y `dr4_722/ngc6397_{dr3,dr4}.csv`, bajados por
  #722 (`scripts/spike_722_descargar.py`), centro de Harris, radio 0,06° (3,6′), sin corte en G,
  con BP−RP y la marca 5/6p. SHA-256 en `dr4_727/README.md`.
- **Código:** `scripts/harness_fusion_blending.js` de `main` en 4fb430f, sin tocar (el ticket
  prohíbe tocar la conservación).
- **Qué cuenta como catálogo:** solo filas 5/6p con BP−RP (`cuentaComoCatalogo`), como en el
  ADR 0048.

### Orden (una por campo, release y k)

```
node scripts/harness_fusion_blending.js --cumulo '<NGC 5904|NGC 6397>' \
  --gaia simulador_ocular/docs/validacion/dr4_722/<ngc5904|ngc6397>_<release>.csv --release <release> \
  --corte-g 99 --rmax-rh <2.03|1.24> --k <75|1e9> [--q-ref <0.885|0.924>] \
  > simulador_ocular/docs/validacion/dr4_727/conservacion_<campo>_<release>_k<k>.txt
```

- `--rmax-rh`: 3,6′ / r_h. r_h de Harris (el que usa el arnés): 1,77′ en M5 (2,03 r_h), 2,90′
  en NGC 6397 (1,24 r_h).
- `--corte-g 99`: los conos no tienen corte en G.
- Sin pertenencia (`--todas`, forzado por `--gaia`): el campo entra como catálogo en las dos
  releases. NGC 6397 está a b ≈ −12°, más cerca del plano que M13 (b ≈ +41°) y M5 (b ≈ +47°): su
  campo pesa más. Se declara y no se corrige (como el ADR 0048). Como entra igual en DR3 y en DR4,
  lo que el campo añade a q está también en el control.
- `--q-ref` solo en las corridas DR4.

### Anillos juzgados

Solo los que el cono cubre enteros, y su suma («total»):

- M5: ≤0,25, ≤0,5, ≤1 y ≤2 r_h (2 r_h = 3,54′ < 3,6′), y el total.
- NGC 6397: ≤0,25, ≤0,5 y ≤1 r_h (1 r_h = 2,90′; 2 r_h no cabe), y el total.

Son 5 y 4 juzgados por campo. El listón es contra el modelo, no contra una celda de referencia:
ninguna celda se juzga contra sí misma.

### Listón (el del ADR 0048, criterio 5, sin cambiar)

q = (ΣF_cat+sint + ∫V1) / ∫Σ·S1_total, y σ = √(∫Σ·S2)/∫Σ·S1, del modelo (ADR 0039 §0 ter). σ no
depende de la release: es el mismo en DR3 y en DR4.

1. **Una cola («no supera»):** q ≤ 1 + 2σ en cada anillo juzgado **y** en el total. Lo imprime el
   arnés en la línea «ADR 0048 (#684, criterio 5)».
2. **Cota inferior:** q_total(DR4) ≥ q_ref − 2σ_total, con q_ref el total de DR3 con k = 75 en el
   mismo cono. Línea «ADR 0048 (#684, cota inferior)».

Un campo **pasa** con DR4 si cumple las dos. El veredicto de dos colas de §0 ter («sin pot.»,
«NO PASA») sigue impreso y no vota, como en el ADR 0048.

Valores (vistos con DR3; no cambian con DR4):

| Campo | | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total |
|---|---|---|---|---|---|---|
| M5 | 2σ | 0,102 | 0,092 | 0,075 | 0,072 | 0,041 |
| M5 | tope 1 + 2σ | 1,102 | 1,092 | 1,075 | 1,072 | 1,041 |
| M5 | DR3, k = 75 (control, q_ref = 0,885) | 1,032 | 0,968 | 0,844 | 0,798 | 0,885 |
| M5 | cota inferior DR4 | | | | | ≥ 0,844 |
| NGC 6397 | 2σ | 0,318 | 0,303 | 0,253 | — | 0,166 |
| NGC 6397 | tope 1 + 2σ | 1,318 | 1,303 | 1,253 | — | 1,166 |
| NGC 6397 | DR3, k = 75 (control, q_ref = 0,924) | 0,889 | 1,102 | 0,821 | — | 0,924 |
| NGC 6397 | cota inferior DR4 | | | | | ≥ 0,758 |

Los dos controles DR3 pasan la una cola. La cota inferior con DR3 se cumple por construcción (es
la referencia).

### Caso malo: doble conteo completo (k = 1e9)

Con c ≈ 0, sintéticas y velo rellenan todo lo que el catálogo ya trae. Con DR3 (visto):

| Campo | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total | una cola |
|---|---|---|---|---|---|---|
| M5, DR3, 1e9 | 1,358 | 1,391 | 1,477 | 1,496 | 1,446 | no pasa |
| NGC 6397, DR3, 1e9 | 1,672 | 2,053 | 1,822 | — | 1,850 | no pasa |

Sale por encima de 1 + 2σ en **todos** los anillos juzgados y en el total de los dos campos: el
listón lo rechaza en cada uno. Con DR4 en k = 1e9 se corre después de la medida, con el signo
predicho q(DR4, 1e9) ≥ q(DR3, 1e9) en cada anillo (más catálogo sobre el mismo relleno). Si no lo
cumple, se escribe y no cambia el veredicto.

### Potencia contra un doble conteo del tamaño del de M13

El caso malo completo es grande. El que se teme es el de M13: el cambio DR3 → DR4 en k = 75 del
ADR 0048 fue Δq = +0,112 (≤0,25), +0,093 (≤0,5), +0,087 (≤1), +0,078 (≤2), +0,088 (total).
Sumado al control DR3 de cada campo:

| Campo | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total | ¿lo ve? |
|---|---|---|---|---|---|---|
| M5, DR3 + Δq(M13) | **1,144** > 1,102 | 1,061 | 0,931 | 0,876 | 0,973 | solo en el núcleo |
| NGC 6397, DR3 + Δq(M13) | 1,001 | 1,195 | 0,908 | — | 1,012 | no |

El menor Δq que el listón ve (1 + 2σ − q_DR3):

| Campo | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total |
|---|---|---|---|---|---|
| M5 | 0,070 | 0,124 | 0,231 | 0,274 | 0,156 |
| NGC 6397 | 0,429 | 0,201 | 0,432 | — | 0,242 |

**Límite declarado.** En M5 un doble conteo como el de M13 se ve solo en el núcleo. En NGC 6397
no se ve en ningún anillo: el cúmulo está a 2,3 kpc, el flujo lo llevan pocas gigantes y 2σ es
2 veces la de M13 en el núcleo (0,318 frente a 0,155) y 3,4 en el total (0,166 frente a 0,049). Un «pasa» de NGC 6397 solo descarta un exceso de ≥ 0,24 en el total de q
(≥ 0,20 en ≤0,5; ≥ 0,43 en el núcleo). Se escribe así en el veredicto y en el ADR 0050; no se cambia el listón para darle
potencia.

### Signo predicho

DR4 trae más flujo que DR3 en el núcleo (la celda HST de arriba: +41 puntos en M5, +33 en
NGC 6397) y las sintéticas no cambian con la release a k fijo:

- q_DR4 > q_DR3 en ≤0,25 y ≤0,5 r_h de los dos campos.
- Con la hipótesis de doble conteo, el exceso se concentra en el núcleo, como en M13: Δq(≤0,25)
  ≥ Δq(total). Se imprime; no vota.

Un q_DR4 < q_DR3 en el núcleo contradice la celda HST; se escribe y el veredicto sigue la regla.

### Veredicto (ticket, criterio 3)

Los dos controles DR3 pasan las dos pruebas (arriba), así que la condición del ticket «y sí con
DR3» se cumple en los dos campos.

Dos decisiones independientes, una por prueba:

1. **Doble conteo (una cola).**
   - Algún campo no pasa con DR4: se abre la historia de `c` por release, con ese campo (o los
     dos) y M13 como datos.
   - Los dos pasan: el exceso de la celda HST queda como límite declarado en el ADR 0050, con el
     límite de potencia de arriba. El motivo dice por escrito que NGC 6397 no tiene potencia
     contra un doble conteo del tamaño del de M13: su «pasa» solo descarta Δq ≥ 0,24 en el total
     (≥ 0,20 en ≤0,5).
2. **Déficit (cota inferior).** Si algún campo no la pasa con DR4, se escribe la cifra y se abre
   un ticket aparte para el déficit. No abre la historia de `c` por release: es luz que falta, no
   doble conteo. El signo predicho solo cubre ≤0,25 y ≤0,5 r_h; la cota se juzga en el total, así
   que un déficit no lo contradice por sí solo.

Las dos se aplican a la vez: un campo que falla las dos abre la historia de `c` y el ticket del
déficit. #727 se cierra en todos los casos cuando la medida esté escrita en este ADR: con la
decisión 1 como motivo, y con el ticket de déficit enlazado si lo hay.

Matiz del control: M5 con DR3 ya queda un 11,5 % por debajo del modelo (q_total = 0,885; el
juicio de dos colas de §0 ter, que no vota, da «NO PASA» en ≤1, ≤2 y el total). La cota inferior
se ancla a esa referencia, como en el ADR 0048.

### Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado:** k = 1e9 sale por encima del tope en todos los anillos juzgados de los
  dos campos (tabla). El doble conteo del tamaño de M13 solo en el núcleo de M5 (tabla de
  potencia): límite declarado.
- **Potencia en todo el rango libre:** no hay parámetro libre; k = 75 lo fija el ticket.
- **Referencia no degenerada:** el listón de una cola divide por el modelo, no por una celda. La
  cota inferior usa q_ref de DR3 solo en el total. 5 y 4 anillos juzgados por campo.
- **Grados de libertad:** no se ajusta nada; no se restan.
- **Forma frente a amplitud:** no se mide la forma. q es una amplitud por anillo; la prueba ve un
  exceso de flujo, no de dónde en magnitud viene.
- **Signo predicho:** escrito arriba.
- **Alcance:** dos núcleos más, en los anillos que el cono cubre, G sin corte, sin pertenencia. No
  dice nada de los otros 22 elegidos de #722 ni de M3 (#721).
- **Controles del mismo régimen:** DR3 en los mismos conos, mismo arnés y opciones; M13 con DR4
  (ADR 0048) como caso conocido de doble conteo.

### Revisión

Revisor con contexto limpio sobre 4a52bd0 (`CODING_STANDARDS.md` § Prerregistros). Cifras
comprobadas contra los ficheros de `dr4_727/` y el ADR 0048; `--rmax-rh` contra `globulares-datos.js`.

| Hueco | Cierre |
|---|---|
| R1 si DR4 falla solo la cota inferior, la regla abría la historia de `c` por release (es déficit, no doble conteo) | rama propia: no la abre; ticket aparte para el déficit |
| R2 (debilidad, no hueco) con «los dos pasan», NGC 6397 se cierra casi sin potencia | el motivo de cierre lo dice por escrito |
| R3 (matiz) el control M5 DR3 ya está en 0,885 | declarado bajo el veredicto |

Segunda revisión, sobre a4d02d3:

| Hueco | Cierre |
|---|---|
| R4 con déficit y sin doble conteo, no decía si #727 se cierra | se cierra siempre con la medida escrita; ticket de déficit enlazado |
| R5 fallo doble (una cola y cota) dejaba el déficit sin ticket | dos decisiones independientes; se abren los dos |
| R6 «Δq ≥ 0,20 en el total» de NGC 6397; el total es 0,242 | ≥ 0,24 en el total (≥ 0,20 en ≤0,5), en las dos menciones |
| R7 la cota no va contra el signo predicho (este solo cubre ≤0,25 y ≤0,5) | corregido |

Tercera revisión, sobre 8a18e32: R4-R7 cerrados, sin huecos nuevos.

## Medida (2026-12-10)

Después del prerregistro revisado (8a18e32), con el arnés de `main` en 4fb430f sin tocar y las
órdenes de `dr4_727/README.md`. Ficheros `dr4_727/conservacion_ngc5904_dr4_k75.txt`,
`conservacion_ngc6397_dr4_k75.txt`, `conservacion_ngc5904_dr4_k1e9.txt` y
`conservacion_ngc6397_dr4_k1e9.txt`.

### Conservación, DR4, k = 75

| Campo | | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total | una cola | cota inferior |
|---|---|---|---|---|---|---|---|---|
| M5 | tope 1 + 2σ | 1,102 | 1,092 | 1,075 | 1,072 | 1,041 | | |
| M5 | DR3 (control) | 1,032 | 0,968 | 0,844 | 0,798 | 0,885 | pasa | — |
| M5 | **DR4** | **1,146** | 1,080 | 0,926 | 0,875 | 0,977 | **no pasa** | pasa (≥ 0,844) |
| M5 | Δq = DR4 − DR3 | +0,114 | +0,112 | +0,082 | +0,077 | +0,092 | | |
| NGC 6397 | tope 1 + 2σ | 1,318 | 1,303 | 1,253 | — | 1,166 | | |
| NGC 6397 | DR3 (control) | 0,889 | 1,102 | 0,821 | — | 0,924 | pasa | — |
| NGC 6397 | **DR4** | 0,974 | 1,160 | 0,876 | — | 0,987 | pasa | pasa (≥ 0,758) |
| NGC 6397 | Δq = DR4 − DR3 | +0,085 | +0,058 | +0,055 | — | +0,063 | | |
| M13 (ADR 0048) | Δq = DR4 − DR3 | +0,112 | +0,093 | +0,087 | +0,078 | +0,088 | | |

- **Signo predicho:** se cumple. q_DR4 > q_DR3 en ≤0,25 y ≤0,5 de los dos campos, y
  Δq(≤0,25) ≥ Δq(total) (M5 0,114 ≥ 0,092; NGC 6397 0,085 ≥ 0,063).
- **M5:** el exceso del núcleo es 0,044 por encima del tope. El Δq de M5 es casi el de M13 anillo a
  anillo (+0,114 frente a +0,112 en el núcleo; +0,092 frente a +0,088 en el total). Lo que cambia
  es el punto de partida: el control DR3 de M5 ya está por encima de 1 en el núcleo (1,032).
- **NGC 6397:** pasa, pero sin potencia, como se declaró: su Δq (+0,085 en el núcleo, +0,063 en
  el total) es del mismo orden que el de M13 y queda muy por debajo de lo que el listón ve
  (0,429 y 0,242). Su «pasa» no descarta un doble conteo como el de M13.

### Caso malo con DR4 (k = 1e9)

| Campo | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total | una cola |
|---|---|---|---|---|---|---|
| M5, DR4, 1e9 | 1,472 | 1,502 | 1,559 | 1,572 | 1,537 | no pasa |
| NGC 6397, DR4, 1e9 | 1,756 | 2,111 | 1,877 | — | 1,914 | no pasa |

Signo predicho cumplido: q(DR4, 1e9) > q(DR3, 1e9) en todos los anillos de los dos campos.

### Veredicto

1. **Doble conteo:** M5 no pasa con DR4 y sí con DR3. Por la regla, **se abre la historia de `c`
   por release: #737**, con los tres cúmulos como datos. M5 y M13 salen fuera del tope con el
   mismo Δq ≈ +0,11 en el núcleo. NGC 6397 da Δq del mismo signo y orden (+0,085), pero su
   listón no puede juzgarlo (sin potencia).
   M5 falla solo en ≤0,25 r_h, el anillo con menos potencia de los cinco. Su Δq es igual al de
   M13; lo que lo saca del tope es que su control DR3 ya está en 1,032. No se escribe límite en el ADR 0050: esa rama era la de «los dos pasan».
2. **Déficit:** los dos campos pasan la cota inferior. No se abre ticket de déficit.

Riesgo que queda en producción: un globular denso dibujado con DR4 puede salir algo más brillante
en el centro (r ≤ 0,25 r_h). En M5, +0,11 sobre lo que ya daba DR3, 0,044 por encima del tope en q.
No se toca producción aquí (fuera de alcance del ticket).
