Fecha: 2026-12-08
Estado: prerregistro revisado (4fd9445) y medido: **no se adopta** (#716). Código retirado de main

# La forma de la completitud de Gaia en el núcleo de los globulares

Issue #716 (seguimiento de #684, ADR 0048, criterio 5 no cumplido). Con DR4 y k = 75, el núcleo
de M13 (≤ 0,25 r_h) da q = 1,218 en la conservación, frente a un tope de 1,155. La causa
declarada en el ADR 0048 es de forma: en el núcleo, la completitud del modelo cae en m mucho
más deprisa que la medida.

## Prerregistro

La regla, los listones y los casos malos no cambian después de correr el ajuste.

### Lo que ya se había visto al escribirlo (se declara)

- Todo el ADR 0048 y sus ficheros (`dr4_684/`): la medida HST por celda con DR3 y DR4, la
  conservación con DR3 y DR4 en k = 75 y los casos malos.
- Las filas de M13 y NGC 6752 de la Tabla A.1 y el modelo de `main` en ellas
  (`node scripts/spike_716_main.js > simulador_ocular/docs/validacion/dr4_716/main.txt`):

  | celda «core» | M13 tabla | M13 modelo | NGC 6752 tabla | NGC 6752 modelo |
  |---|---|---|---|---|
  | G 13-15 | 89 | 94,9 | 61 | 84,0 |
  | G 14-16 | 65 | 65,8 | 39 | 45,9 |
  | G 15-17 | 35 | 7,6 | 14 | 6,3 |
  | G 16-18 | 7 | 0,1 | 3 | 0,5 |

  **Corrección del ticket.** El «7,6 % frente a 35 % en G 16-18» del ticket es la celda
  **G 15-17**. En G 16-18 la tabla da 7 % y el modelo 0,1 %: ya está dentro de 10 puntos.
- Los casos malos de abajo, calculados con el código de este commit antes de ajustar
  (`node scripts/spike_716.js --solo-malos`, `dr4_716/malos.txt`, y los ficheros `malo_` de `dr4_716/`
  del arnés). Incluyen AC1 en dos puntos de la rejilla (k = 75 con w = 0,10 y w = 3,00).
- El sesgo A de la Tabla A.1 restringido a G ≤ 19 con la forma de `main`: +5,96 en 184 celdas.
- **No** se ha visto: el ajuste, AC1 en ningún otro punto, ni la conservación con la forma nueva
  fuera de los casos malos.

### Forma

```
c(m, r) = c_campo(m) · 1 / (1 + 10^((m − m_crowd(r; k)) / w))
c_campo(m) = 1 / (1 + 10^((m − gaiaM50) / gaiaAncho))      (20 y 0,4, sin tocar)
```

- Dos pérdidas independientes: el límite del campo abierto y la aglomeración. Hoy son un solo
  codo, `min(gaiaM50, m_crowd)`, con el ancho del campo abierto (0,4 mag) también en el núcleo.
- `m_crowd(r; k)` es la de producción (beam de 0,6″, k·Σ·N(< m)·Ω = 1), sin tocar.
- Parámetros libres: k (`gaiaCrowdingK`) y w (`gaiaAnchoCrowding`, nuevo). Con
  `gaiaAnchoCrowding = null` el código da la forma de `main` byte a byte (interruptor del spike;
  se retira si se adopta).
- El corte de la consulta (#594) multiplica igual que antes.

**Signo predicho (vota).** ŵ > 0,4 **y** todo w ≤ 0,40 de la rejilla con rms(w) > 1,05 ·
rms_min: la caída por aglomeración es más lenta que la del campo abierto, y la tabla lo dice con
margen, no con una estimación puntual. Si no, la hipótesis de forma se descarta y la historia
no pasa.

**Signos por celda (informan, no votan; los acota AC1).** Con (k̂, ŵ), en el núcleo:
- sube c en las celdas medias: Tabla A.1 G 15-17 de los dos (35 y 14) y HST G 16-17 (30,6 y 8,4);
- baja c en las brillantes: G 13-15 (M13 94,9 → hacia 89; NGC 6752 84,0 → hacia 61);
- sube c en las celdas de medida ≈ 0 (HST G 17-18; tabla G 16-18 = 7 y 3): es el signo malo
  de la forma ancha, y lo acota el listón de 10 de AC1 (con w = 3,00 lo rompe, tabla abajo);
- q baja en ≤ 0,25 r_h de M13 con DR4 (desde 1,218): menos sintéticas. Con DR3 también (desde
  1,106); el de DR3 se imprime y no vota.

**Candidata descartada sin ajustar.** La forma de Poisson de #634/#636: su caída en m la da la
LF y no tiene ancho propio; ya falló el gradiente radial de ≤ 1 r_h (ADR 0039, #636).

### Regla de ajuste (`scripts/spike_716.js`)

(k, w) es el mínimo del rms de c_modelo − c_tabla, en puntos, en las celdas de la Tabla A.1
**sin M13 ni NGC 6752** (los dos que juzga AC1) con el bin acabando en G ≤ 19 (172 celdas de
23 cúmulos, las dos regiones). G > 19 es el codo del campo abierto (#634, #635): fuera de
alcance. Rejilla: log k de 0 a 3, paso 0,01; w de 0,10 a 3,00, paso 0,05. La rejilla no se
amplía.

- **Borde.** Si k̂ o ŵ caen en el borde de la rejilla, no se puede decidir: no se adopta.
- **Degeneración.** rms(w) = mínimo en k para cada w. Si rms(w) ≤ 1,05 · rms_min en **todo**
  w de la rejilla, la tabla no fija la forma: no se adopta.
- **Atajo.** El spike redondea m_crowd a 0,01 mag por píxel del campo ACS. Se comprueba
  contra `fabricius_tabla.celdas()` (producción): máx |Δ| 0,085 puntos en (75; 0,4) y 0,036 en
  (75; 1,5). En el mínimo tiene que quedar ≤ 0,5 puntos (5 % del listón de AC1); si no, no se
  adopta.
- **Origen del 1,05.** Es el de la regla de degeneración de #636 (ADR 0039), heredado sin
  medir el ruido de la tabla: un 5 % del rms. Se declara; no tiene caso malo propio.

### AC1: el núcleo a menos de 10 puntos de la medida (fuera de muestra)

Ocho celdas, M13 y NGC 6752, |c_modelo − c_medida| < 10 puntos en **cada una**, con (k̂, ŵ).
Si no llegan las ocho (una celda HST con N < 100), AC1 no se decide y no se adopta:

- Tabla A.1, región «core» (r < 30″), G 15-17 y G 16-18: las dos celdas de 2 mag que cubren
  G 16-18 (los bins se solapan). Modelo promediado como `fabricius_tabla.celdas()`.
- HST de `dr4_684` con **DR3**, r ≤ 0,25 r_h, G 16-17 y G 17-18: la medida del ADR 0048
  (`spike_684_k.js`, pareja de una cola y suelo casual restado). Modelo: media de `completitud`
  sobre las estrellas HST de la celda.

**Por qué DR3 y no DR4 en AC1.** La Tabla A.1 es EDR3; el modelo es uno para las dos releases
(hoy no hay `c` por release). Que el núcleo con DR4 no cuente dos veces es AC2. La medida DR4
de `dr4_684` se imprime y no vota (con `main`: M13 G 16-17 0,3 frente a 73,9).

**El 10.** Es el del ticket. Como referencia, la σ binomial de la celda HST de M13 G 16-17
(N = 130, c = 0,306) es 4 puntos.

**Dónde está la potencia.** Contra la forma de `main` rechazan solo las dos celdas de M13
(tabla G 15-17, −27,4; HST G 16-17, −30,3). Las de NGC 6752 y las de medida ≈ 0 solo ponen
techo a la forma ancha (rechazan w = 3,00).

**Casos malos** (`dr4_716/malos.txt`):

| modelo | celdas dentro | peor celda | AC1 |
|---|---|---|---|
| forma de `main` (k 75, un codo de 0,4) | 6 de 8 | M13 HST G 16-17: −30,3; tabla G 15-17: −27,4 | no pasa |
| c = 0 en el núcleo | 5 de 8 | −35,0 | no pasa |
| c = 1 en el núcleo | 0 de 8 | +100 | no pasa |
| extremo w = 0,10 (k 75) | 6 de 8 | −30,6 | no pasa |
| extremo w = 3,00 (k 75) | 2 de 8 | +14,2 | no pasa |

**Mismo régimen.** Con `main`, el G de aglomeración del núcleo (r = 15″) es 15,1 en M13 y 14,9
en NGC 6752. En el ajuste entran siete cúmulos del mismo régimen (≤ 16,1): NGC 104 (13,7),
1851 (15,3), 5139 (16,1), 5272 (15,2), 5286 (15,6), 6397 (16,1) y 7099 (15,7), unas 14 celdas
core G 15-18 de las 172. El rms global lo dominan las otras; se declara.

**Forma frente a amplitud.** AC1 juzga los dos parámetros juntos. Para saber si hace falta la
forma, se deja libre la amplitud con los datos que se juzgan: con w fijo (la forma de `main` y
el producto con w = 0,4), se barre k en toda la rejilla (1-1000) y se cuenta cuántos k pasan
AC1. **Si alguno pasa, la forma no está demostrada y no se adopta** (sería un cambio de k, otra
historia). No hay g.l. que restar: AC1 no es un χ² y (k̂, ŵ) vienen de fuera de las celdas
juzgadas.

### A y B de la Tabla A.1 (`test_completitud_fabricius.js`)

- **A**, sesgo sin M13 con G ≤ 19 (184 celdas, NGC 6752 dentro), dentro de ±3 puntos. El
  alcance pasa a G ≤ 19, como en #636, por el mismo motivo que la regla: G > 19 es el codo del
  campo abierto, que esta historia no toca. **Con la forma de `main` da +5,96: no pasaría.** El
  test se actualiza a este alcance si se adopta. Caso malo: k̂ × 0,4 con ŵ, tiene que salir
  fuera.
- **B**, rms de M13 con G ≤ 19 (12 celdas) ≤ 10 puntos (guardia; su fila ya se miró). Mismo
  alcance que A. Con `main` da 9,3. Caso malo: k̂ × 0,4 con ŵ, tiene que salir fuera (#636
  perdió aquí la potencia).
- Informativo, sin voto: A con todas las G (el listón actual del test, 327 celdas) y D de #635.
  **La forma toca G > 19**: el factor de aglomeración multiplica en todo m, y fuera del núcleo
  de los densos m_crowd cae en G 20-22. Se imprime para verlo; el codo del campo abierto
  (`gaiaM50`, `gaiaAncho`) no se ajusta aquí.

**Potencia de A y B en los bordes de w** (`dr4_716/malos.txt`; caso malo k = 30):

| k, w | A (184) | B (12) | A todas las G (327) | D |
|---|---|---|---|---|
| 75, `main` | 5,96 | 9,3 | −0,44 | 4,07 (119) |
| 30, `main` | **20,52** | **24,3** | 10,18 | 4,85 |
| 75, 0,10 | 6,20 | 10,2 | −0,55 | 4,40 |
| 30, 0,10 | **20,75** | **25,3** | 9,99 | 4,86 |
| 75, 3,00 | 1,49 | 12,5 | −2,21 | −8,28 |
| 30, 3,00 | **12,89** | **20,1** | 6,30 | −1,91 |

El caso malo sale fuera de A y de B en los dos bordes. El conjunto D se elige siempre con la
forma de `main` (`SELECCION_635` lleva `gaiaAnchoCrowding: null`): 119 celdas en todo w.

**B recorta la forma ancha.** Con G ≤ 19, B da 9,3 con `main` (0,7 del listón) y 12,5 con
w = 3,00: B vota también contra un w demasiado ancho. Se declara.

**El test, si se adopta.** `test_completitud_fabricius.js` pasa A y B a G ≤ 19 (los alcances de
arriba), con los casos malos en k̂ × 0,4. Lo demás del test no cambia.

### AC2: conservación con DR4 (ADR 0048, criterio 5, sin tocarla)

Las órdenes del ADR 0048 con los conos DR4 y la forma adoptada (`--k k̂ --ancho-crowding ŵ`),
`--q-ref 0.950` en M13 y `0.908` en NGC 6752 (los controles DR3 en k = 75 del ADR 0048, fijos:
no se recalculan con la forma nueva). Pasa si, en los dos campos, q ≤ 1 + 2σ en cada anillo
juzgado (≤0,25, ≤0,5, ≤1, ≤2 r_h en M13; ≤0,25, ≤0,5, ≤1 en NGC 6752) y en el total, **y**
q_total ≥ q_ref − 2σ_total. Es la línea «ADR 0048 (#684, criterio 5)» y «cota inferior» del
arnés.

**Casos malos en los extremos de la rejilla de w** (ficheros `malo_<campo>_dr4_k<k>_w<w>` de `dr4_716/`, p. ej. `dr4_716/malo_m13_dr4_k1e9_w3.txt`):

Doble conteo completo (k = 1e9: c ≈ 0, las sintéticas rellenan todo) y déficit (k = 1, el
extremo bajo de la rejilla: c alto, faltan sintéticas), con w en los dos bordes:

| campo | k, w | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total | una cola | cota inferior |
|---|---|---|---|---|---|---|---|---|
| M13, 1 + 2σ | | 1,155 | 1,108 | 1,082 | 1,084 | 1,049 | | ≥ 0,901 |
| M13 | 1e9, 0,10 | 1,682 | 1,589 | 1,695 | 1,736 | 1,686 | **no pasa** | pasa |
| M13 | 1e9, 3,00 | 1,639 | 1,436 | 1,572 | 1,697 | 1,593 | **no pasa** | pasa |
| M13 | 1, 0,10 | 0,813 | 0,717 | 0,752 | 0,861 | 0,788 | pasa | **no pasa** |
| M13 | 1, 3,00 | 0,867 | 0,755 | 0,762 | 0,862 | 0,805 | pasa | **no pasa** |
| NGC 6752, 1 + 2σ | | 1,172 | 1,165 | 1,140 | — | 1,091 | | ≥ 0,817 |
| NGC 6752 | 1e9, 0,10 | 1,587 | 1,661 | 1,785 | — | 1,693 | **no pasa** | pasa |
| NGC 6752 | 1e9, 3,00 | 1,493 | 1,502 | 1,633 | — | 1,555 | **no pasa** | pasa |
| NGC 6752 | 1, 0,10 | 0,635 | 0,652 | 0,795 | — | 0,707 | pasa | **no pasa** |
| NGC 6752 | 1, 3,00 | 0,685 | 0,663 | 0,796 | — | 0,725 | pasa | **no pasa** |

Los cuatro casos malos salen rechazados en los dos bordes de w y en los dos campos.

**Control del mismo régimen.** DR3 con la forma adoptada en los mismos conos (informa, no
vota) y DR4 con la forma de `main` (ADR 0048: no pasa).

### Batería

Si se adopta, la forma entra en producción y la batería se corre entera:

- Un rojo que es una **calibración** (cifras de censo, sorteo, P_solo...) se reancla con su
  publicador, como en #556, solo si el patrón de veredicto no cambia; se anota con su motivo.
- Un rojo que cambia un **veredicto** (`test_criterio_recuento.js`, `test_veredicto_rotura_nucleo.js`,
  o un listón de la Tabla A.1) hace que la historia no pase: el código vuelve a `main` y se
  escribe la cifra.

### Regla de adopción

Se adopta (k̂, ŵ) en producción solo si: atajo ≤ 0,5 puntos en el mínimo, sin borde, sin degeneración, signo (ŵ > 0,4 y todo
w ≤ 0,40 con rms > 1,05 · rms_min), AC1 pasa,
ningún k con w fijo pasa AC1, A y B pasan con sus casos malos rechazados, AC2 pasa y la batería
no cambia ningún veredicto. Si no, producción sigue con la forma de `main` y se escribe la
cifra.

### Alcance

- El núcleo (r ≤ 0,25 r_h o r < 30″) de dos globulares densos, G 15-18. La forma se aplica a
  todo globular y a todo radio; fuera del núcleo la juzgan A y B.
- Un modelo para DR3 y DR4. Si con DR4 queda doble conteo por debajo de 2σ, no se ve (límite
  del ADR 0048).
- El codo del campo abierto (`gaiaM50`, `gaiaAncho`) no se ajusta; su producto con la forma
  nueva sí cambia c en G > 19 (informativo arriba).

### Revisión

Revisor con contexto limpio sobre 367c769 (`CODING_STANDARDS.md` § Prerregistros):

| Hueco | Cierre |
|---|---|
| H1 signo con una estimación puntual | todo w ≤ 0,40 con rms > 1,05·mín; signos por celda escritos; el de DR3 no vota |
| H2 B juzgaba G > 19 | B con G ≤ 19 (12 celdas), como A |
| H3 «G > 19 no se toca» era falso | corregido; A con todas las G y D se imprimen sin voto |
| H4 potencia de A/B solo con `main` | caso malo k = 30 en w = 0,10 y 3,00: rechazado (tabla) |
| H5 la medida DR4 no se imprimía | se imprime sin voto |
| H6 mismo régimen sin escribir | siete cúmulos listados |
| H7 AC1 podía juzgar menos de 8 celdas | si no hay 8, no se decide; potencia en 2 celdas de M13, escrito |
| H8 ≤ frente a «a menos de» | < 10 |
| H9 atajo sin tolerancia | ≤ 0,5 puntos o no se adopta |
| H10 origen del 1,05 | heredado de #636, declarado |

Segunda revisión, sobre ffb95d8: H1-H10 cerrados.

| Hueco | Cierre |
|---|---|
| N1 el conjunto D de #635 cambiaba con w | `SELECCION_635` fija `gaiaAnchoCrowding: null`; 119 celdas en todo w |
| N2 regla de adopción sin el signo nuevo | actualizada |
| N3 qué pasa con B en el test | A y B a G ≤ 19 si se adopta; B recorta la forma ancha, declarado |

## Resultado (2026-12-08)

Después del prerregistro revisado (4fd9445). El interruptor `gaiaAnchoCrowding` y
`--ancho-crowding` están en **72dd428** y se retiran en 29f04af. Para reproducir, desde la
raíz, `git checkout 72dd428` y, con `V=simulador_ocular/docs/validacion` y
`D=$V/dr4_684`, `O=$V/dr4_716`:

- `node scripts/spike_716.js --solo-malos > $O/malos.txt` (casos malos, 2 s);
- `node scripts/spike_716.js > $O/ajuste.txt` (regla, AC1, A y B; ~2,5 min);
- arnés (casos malos de AC2 e informativos):

```
node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $D/m13_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.13 --k 1e9 --ancho-crowding 0.1 --q-ref 0.950 > $O/malo_m13_dr4_k1e9_w0.1.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6752' --gaia $D/ngc6752_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.88 --k 1e9 --ancho-crowding 0.1 --q-ref 0.908 > $O/malo_ngc6752_dr4_k1e9_w0.1.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $D/m13_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.13 --k 1e9 --ancho-crowding 3 --q-ref 0.950 > $O/malo_m13_dr4_k1e9_w3.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6752' --gaia $D/ngc6752_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.88 --k 1e9 --ancho-crowding 3 --q-ref 0.908 > $O/malo_ngc6752_dr4_k1e9_w3.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $D/m13_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.13 --k 1 --ancho-crowding 0.1 --q-ref 0.950 > $O/malo_m13_dr4_k1_w0.1.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6752' --gaia $D/ngc6752_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.88 --k 1 --ancho-crowding 0.1 --q-ref 0.908 > $O/malo_ngc6752_dr4_k1_w0.1.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $D/m13_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.13 --k 1 --ancho-crowding 3 --q-ref 0.950 > $O/malo_m13_dr4_k1_w3.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6752' --gaia $D/ngc6752_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.88 --k 1 --ancho-crowding 3 --q-ref 0.908 > $O/malo_ngc6752_dr4_k1_w3.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $D/m13_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.13 --k 97.72 --ancho-crowding 2.2 --q-ref 0.950 > $O/info_m13_dr4_ajuste.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6752' --gaia $D/ngc6752_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.88 --k 97.72 --ancho-crowding 2.2 --q-ref 0.908 > $O/info_ngc6752_dr4_ajuste.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $D/m13_dr3.csv --release dr3 --corte-g 99 --rmax-rh 2.13 --k 97.72 --ancho-crowding 2.2 --q-ref 0.950 > $O/info_m13_dr3_ajuste.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $D/m13_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.13 --k 50 --q-ref 0.950 > $O/info_m13_dr4_k50main.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6752' --gaia $D/ngc6752_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.88 --k 50 --q-ref 0.908 > $O/info_ngc6752_dr4_k50main.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $D/m13_dr3.csv --release dr3 --corte-g 99 --rmax-rh 2.13 --k 50 --q-ref 0.950 > $O/info_m13_dr3_k50main.txt
```

Las cifras con la forma de `main` (k = 50 en el test de #595) salen en `main`, sin checkout:
`node scripts/spike_716_main.js > $O/main.txt`.

**Ajuste.** k̂ = 97,72 (log 1,99), ŵ = 2,20; rms 14,81 puntos en 172 celdas. Atajo en el
mínimo: 0,019 puntos (≤ 0,5). Sin borde, sin degeneración (w = 0,10 da ×1,351 el mínimo).
**Signo: pasa** (todo w ≤ 0,40 queda ≥ ×1,3 por encima). La Tabla A.1 sin M13 ni NGC 6752 sí
pide una caída por aglomeración más lenta que la del campo abierto; el valle es plano entre
w ≈ 1,9 y 2,5 (≤ ×1,008).

**AC1: no pasa** (6 de 8):

| celda | modelo | medida | dif |
|---|---|---|---|
| M13 Tabla A.1 core G 15-17 | 18,2 | 35,0 | **−16,8** |
| M13 Tabla A.1 core G 16-18 | 7,0 | 7,0 | 0,0 |
| NGC 6752 Tabla A.1 core G 15-17 | 15,1 | 14,0 | +1,1 |
| NGC 6752 Tabla A.1 core G 16-18 | 7,5 | 3,0 | +4,5 |
| M13 HST DR3 G 16-17 | 14,4 | 30,6 | **−16,2** |
| M13 HST DR3 G 17-18 | 5,0 | 0,0 | +5,0 |
| NGC 6752 HST DR3 G 16-17 | 10,9 | 8,4 | +2,5 |
| NGC 6752 HST DR3 G 17-18 | 4,9 | 0,0 | +4,9 |

La forma ancha reparte bien NGC 6752 y las celdas de medida 0, pero en M13 se queda a mitad de
camino (de −27 / −30 con `main` a −17 / −16).

**Forma frente a amplitud: no se demuestra.** Con la forma de `main` y solo k libre, k = 49-50
pasa AC1; con el producto y w = 0,4, también 49-50. La amplitud sola basta para AC1: la forma
no hace falta para él.

**A y B:** A (184 celdas, G ≤ 19) −1,01, pasa (caso malo 12,10, rechazado). **B (M13, G ≤ 19)
15,3: no pasa** (≤ 10). Informativo: A con todas las G −4,54 (327), D −6,92 (119).

**Veredicto (regla de adopción): no se adopta.** Fallan AC1, la puerta de forma frente a
amplitud y B. Producción sigue con la forma de `main` y k = 75. El criterio 2 del ticket
(conservación con DR4) queda como en el ADR 0048: no cumplido en ≤ 0,25 r_h de M13 (1,218).

### Informativo, sin voto (ficheros `info_` de `dr4_716/`, p. ej. `dr4_716/info_m13_dr4_k50main.txt`)

Conservación con DR4 (órdenes del ADR 0048, mismas `--q-ref`):

| campo | modelo | ≤0,25 | ≤0,5 | ≤1 | ≤2 | total | una cola | cota inferior |
|---|---|---|---|---|---|---|---|---|
| M13, 1 + 2σ | | 1,155 | 1,108 | 1,082 | 1,084 | 1,049 | | ≥ 0,901 |
| M13 | `main`, k 75 (ADR 0048) | 1,218 | 1,044 | 1,013 | 1,007 | 1,038 | no pasa | pasa |
| M13 | (97,72; 2,20) | 1,322 | 1,122 | 1,018 | 1,031 | 1,074 | **no pasa** | pasa |
| M13, DR3 (control) | (97,72; 2,20) | 1,210 | 1,030 | 0,931 | 0,954 | 0,987 | no pasa | pasa |
| M13 | `main`, k 50 | 1,141 | 1,009 | 0,982 | 0,964 | 0,997 | pasa | pasa |
| NGC 6752 | (97,72; 2,20) | 1,033 | 0,966 | 1,039 | — | 1,015 | pasa | pasa |
| NGC 6752 | `main`, k 50 | 0,987 | 0,935 | 0,971 | — | 0,965 | pasa | pasa |

- El control DR3 con la forma ajustada (`dr4_716/info_m13_dr3_ajuste.txt`) también sube en
  ≤ 0,25 r_h: 1,210 frente a 1,106 con `main`, y ya no pasa la cola. La subida no es de DR4.
- La forma ajustada **empeora** el núcleo de M13 (1,322 frente a 1,218): el signo predicho para
  q no se cumple. Con k̂ = 97,7 el codo m_crowd se adelanta, y fuera de G 15-17 la forma ancha
  no compensa: hay más sintéticas en ≤ 0,25 r_h, no menos.
- `main` con k = 50 pasa AC1 y la conservación con DR4 en los dos campos (con DR3, M13 total
  0,909, por encima de la cota 0,901 por poco). **Es post-hoc**: k se miró sobre las celdas
  juzgadas. Y rompe el sesgo A de #595 con todas las G: +4,38 frente a ±3 (k = 75 da −0,44;
  B 9,1; `dr4_716/main.txt`). La Tabla A.1 en conjunto y el núcleo de M13 piden k distintos con la forma de `main`.

**Lectura.** El núcleo de M13 se separa del resto de la Tabla A.1 en el mismo sentido con las
dos formas: ningún (k, w) ajustado al resto lo alcanza, y lo que lo alcanza (k ≈ 50) desplaza
el resto. Es la misma tensión entre la tabla promediada y M13 que vieron #634 y #636. Lo que
queda por probar, en otra historia y con prerregistro propio: k por release o por régimen de
densidad, con el núcleo de M13 y NGC 6752 como datos de ajuste y otro conjunto fuera de muestra
(p. ej. M3 o M15 con HST), que hoy no existe.
