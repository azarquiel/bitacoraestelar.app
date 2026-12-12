Fecha: 2026-12-04
Estado: cerrado (#680): la regla da «no migrar» (la guarda de pureza no pasa); el dueño decide migrar

# Gaia DR4 frente a DR3 en campos densos: ¿migrar?

Issue #680 (US-2 de la épica #685, «Migrar a Gaia DR4»). La épica supone que DR4 resuelve mejor
que DR3 los campos densos. Este ADR mide esa hipótesis antes de tocar producción.

## Prerregistro

Fijado en este commit. La regla, los listones y los casos malos no cambian después de
descargar DR4. Las cifras de los casos malos salen de
`simulador_ocular/docs/validacion/dr4_680/casos_malos.txt`, generado con
`node scripts/spike_680_dr4.js > simulador_ocular/docs/validacion/dr4_680/casos_malos.txt`.
Esa ejecución usa solo DR3 y HST, porque DR4 aún no estaba en disco.

### Datos

- **Gaia:** `scripts/spike_680_descargar.py dr3|dr4`. Las dos releases salen del mismo servidor
  (ESA, `gaiadr3.gaia_source` y `gaiadr4.gaia_source`), con el mismo cono y sin corte en G.
  Así lo único que cambia entre ficheros es la release.
- **Campos:**
  - M13 (NGC 6205), denso: cono de 0,06°.
  - NGC 6752, denso y con núcleo colapsado: cono de 0,06°.
  - M67, poco poblado y sin núcleo: cono de 0,5°. Con 0,06° salían unas pocas centenas de
    filas, sin potencia para el control.
  - El cono de 0,06° cubre el campo de ACS entero.
- **Verdad:** HST/ACS GCS (Sarajedini et al. 2007), el mismo catálogo que en #614 y #657.
  En el núcleo de M13, HST es completo al 96-98 % en V 17-19 (`completitud_657.txt`). El
  alineado HST→Gaia y la transformación V, I → G se ajustan una sola vez con DR3, sobre
  estrellas aisladas a r > 0,5 r_h con G 15-18, y se aplican igual a las dos releases.
  La época de DR4 (J2017,5) difiere de la de DR3 (J2016,0) en unos 5 mas de movimiento propio,
  despreciable frente al radio de pareja.

### Métricas (todas en `scripts/spike_680_dr4.js`)

1. **Fuentes por intervalo de G** (criterio 2 de #680). Se cuentan en el cono, en el campo de
   ACS y en el núcleo (r ≤ 0,25 r_h). Esta métrica informa y no vota.
2. **Completitud frente a HST en el núcleo.** Por celda de G de HST (16-17, 17-18, 18-19,
   19-20), es la fracción de estrellas HST con una fuente de Gaia a ≤ 0,4″ y con |ΔG| ≤ 0,75.
   El 0,4″ es el radio de #614 (Fabricius et al. 2021 §2.3). El 0,75 es el «comparable» de
   `harness_thetasep.js`.
3. **Fracción espuria en el núcleo:** fuentes de Gaia con G ≤ 20 sin ninguna HST comparable a
   ≤ 0,4″. Sin el corte en ΔG la métrica era degenerada: en el núcleo cualquier punto tiene una
   HST a ≤ 0,4″, y el caso B3 casi no se distinguía de DR3.
4. **Dobles cerradas resueltas** (criterio 3). Son los pares de HST del campo ACS con las dos
   componentes en G ≤ 19 y |ΔG| ≤ 0,75: los «vecinos comparables» de `harness_thetasep.js`.
   Se agrupan por separación: 0,4-0,7″, 0,7-1,0″, 1,0-1,5″ y 1,5-2,0″. Un par está resuelto
   si cada componente tiene su propia fuente de Gaia, distinta de la otra, a ≤ min(0,4″, sep/2)
   y con |ΔG| ≤ 0,75. Una mezcla de las dos cuenta como no resuelta.

### Signo predicho

DR4 lleva unos 66 meses de datos, frente a 34 de DR3, y un tratamiento nuevo de las fuentes
cercanas. La predicción para el núcleo de los dos campos densos es completitud DR4 ≥ DR3 en
cada celda, con la ganancia mayor en G 18-20, donde DR3 se queda en 0,00-0,04. Se predice
también que DR4 resuelve más pares en 0,4-1,0″. En M67 se predice una diferencia nula con
G ≤ 19, porque allí DR3 ya es completo y no hay aglomeración.

Una celda con el signo contrario (DR4 < DR3 fuera de 2σ) se informa y vota en contra.

### Regla de decisión

**Migrar** solo si se cumplen todas estas condiciones:

- **Cada campo denso** (M13 y NGC 6752) vota sí por una de estas dos vías:
  - **Completitud:** en al menos 2 celdas con N_HST ≥ 100, ΔC = C_DR4 − C_DR3 ≥ 0,10 y
    además ΔC > 2σ, con σ = √(C₃(1−C₃)/N + C₄(1−C₄)/N).
  - **Pares:** sumando 0,4-0,7″ y 0,7-1,0″, los pares que resuelve DR4 superan a los de DR3
    en al menos un 20 %, y además Δ > 2√(k₃ + k₄). Esta vía solo vota si DR3 resuelve al
    menos 30 pares.
- **Guarda de pureza** en los dos campos densos: la fracción espuria del núcleo sube como
  mucho 0,02 (DR4 − DR3).
- **Control M67:** con G ≤ 19, |N_DR4 / N_DR3 − 1| ≤ 0,05.

Si un campo denso no vota por ninguna vía (menos de 2 celdas con N ≥ 100 y menos de 30 pares),
el veredicto es «no se puede decidir», que equivale a no migrar.

**Mejora mínima que justifica migrar:** 10 puntos de completitud en el núcleo, o un 20 % más
de dobles resueltas a 0,4-1,0″, en los dos campos densos. Por debajo de eso, DR4 no cambia
lo que dibuja el simulador en un globular. Allí el render reparte lo que Gaia no trae con
`pob.completitud` (k = 75, #595); recalibrarlo es US-6 y no compensa por menos.

### Casos malos (calculados con DR3, antes de ver DR4)

| Caso | Qué simula | Completitud: peor ΔC | Pares 0,4-1,0″ | Pureza Δ | Control M67 | Veredicto |
|---|---|---|---|---|---|---|
| B1 | DR4 = DR3, ninguna mejora | 0,000 | +0 % | 0,000 | 1,000 | no migrar |
| B2 | doble conteo completo (cada fuente duplicada a 0,1″) | ≤ +0,007 | ≤ +3 % (M13 588→606, NGC 6752 599→615) | ≤ +0,001 | 2,000 | no migrar |
| B3 | +15 % de fuentes espurias al azar (el +15 % de filas que vio #679) | ≤ +0,006 | ≤ +1 % | +0,033 (M13), +0,055 (NGC 6752) | 1,149 | no migrar |

Cada listón rechaza el fallo que busca. La completitud no deja pasar B2 ni B3: dan como mucho
+0,007, y el listón es 0,10. Los pares no dejan pasar B2: +3 % frente a un listón del 20 %.
La guarda de pureza no deja pasar B3: +0,033 y +0,055 frente a 0,02. Con el primer listón
propuesto, 0,05, la guarda dejaba pasar B3 en M13, y por eso se bajó a 0,02 antes de ver DR4.
El control rechaza B2 y B3: 2,000 y 1,149 frente a ±0,05. El arnés lanza un error si algún
caso malo sale «migrar».

No hay parámetros ajustados con los datos que se juzgan: el radio, el ΔG, las celdas y los
listones vienen de #614 y de `harness_thetasep.js`, o se fijan aquí.

### Alcance

- Se juzga G 16-20 en completitud, porque por encima de G 20 HST deja de ser verdad fiable y
  Gaia se acaba.
- Se juzgan las separaciones 0,4-1,0″ en los pares. Por debajo de 0,4″ Gaia no separa ningún
  par (Fabricius et al. 2021), y el radio de pareja no distingue las dos componentes.
- Las separaciones de 1,0-2,0″ y las cuentas por G se informan y no votan.
- Fuera de alcance quedan la astrometría, los colores BP−RP (US-4) y la recalibración de k
  (US-6).

## Medida (2026-12-04)

Los datos de DR4 se descargaron después del commit del prerregistro (0718d4a). Cifras de
`simulador_ocular/docs/validacion/dr4_680/medida.txt`, generado con
`node scripts/spike_680_dr4.js > simulador_ocular/docs/validacion/dr4_680/medida.txt`.
Los tres casos malos vuelven a salir «no migrar» en esa misma ejecución.

### Fuentes por intervalo de G

| Campo | Zona | Release | <15 | 15-16 | 16-17 | 17-18 | 18-19 | 19-20 | 20-21 | >21 |
|---|---|---|---|---|---|---|---|---|---|---|
| M13 | cono 0,06° | DR3 | 546 | 660 | 1 106 | 3 199 | 6 918 | 6 361 | 2 861 | 5 |
| M13 | cono 0,06° | DR4 | 554 | 687 | 1 233 | 4 341 | 9 881 | 10 128 | 6 364 | 184 |
| M13 | núcleo | DR3 | 69 | 65 | 113 | 187 | 12 | 0 | 0 | 0 |
| M13 | núcleo | DR4 | 76 | 74 | 177 | 468 | 150 | 13 | 0 | 0 |
| NGC 6752 | cono 0,06° | DR3 | 549 | 500 | 1 905 | 4 824 | 5 698 | 4 165 | 2 085 | 20 |
| NGC 6752 | cono 0,06° | DR4 | 571 | 586 | 2 167 | 5 726 | 7 406 | 6 294 | 4 066 | 208 |
| NGC 6752 | núcleo | DR3 | 116 | 84 | 273 | 167 | 4 | 0 | 0 | 0 |
| NGC 6752 | núcleo | DR4 | 141 | 159 | 490 | 456 | 81 | 6 | 0 | 0 |
| M67 | cono 0,5° | DR3 | 811 | 442 | 426 | 632 | 776 | 1 095 | 1 542 | 451 |
| M67 | cono 0,5° | DR4 | 813 | 438 | 430 | 631 | 768 | 1 118 | 1 549 | 509 |

El núcleo es r ≤ 0,25 r_h. M67 no tiene núcleo ni campo de HST, así que allí no hay
completitud frente a HST: su papel es el de control.

### Completitud frente a HST en el núcleo

| Campo | G | N_HST | DR3 | DR4 | ΔC |
|---|---|---|---|---|---|
| M13 | 16-17 | 130 | 0,877 | 0,938 | +0,062 |
| M13 | 17-18 | 417 | 0,427 | 0,734 | **+0,307** |
| M13 | 18-19 | 1 565 | 0,040 | 0,177 | **+0,137** |
| M13 | 19-20 | 2 348 | 0,000 | 0,016 | +0,016 |
| NGC 6752 | 16-17 | 422 | 0,630 | 0,808 | **+0,178** |
| NGC 6752 | 17-18 | 1 191 | 0,196 | 0,436 | **+0,240** |
| NGC 6752 | 18-19 | 1 491 | 0,013 | 0,075 | +0,062 |
| NGC 6752 | 19-20 | 1 237 | 0,000 | 0,012 | +0,012 |

En negrita, las celdas que pasan el listón de 0,10 con más de 2σ. Las ocho celdas tienen el
signo predicho (DR4 ≥ DR3).

### Dobles cerradas resueltas (pares de HST con G ≤ 19 y |ΔG| ≤ 0,75)

| Campo | Separación | Pares | DR3 | DR4 |
|---|---|---|---|---|
| M13 | 0,4-0,7″ | 2 386 | 153 | 807 |
| M13 | 0,7-1,0″ | 3 674 | 435 | 1 296 |
| M13 | 1,0-1,5″ | 9 020 | 1 186 | 2 885 |
| M13 | 1,5-2,0″ | 12 733 | 1 764 | 4 100 |
| NGC 6752 | 0,4-0,7″ | 2 186 | 174 | 609 |
| NGC 6752 | 0,7-1,0″ | 3 298 | 425 | 970 |
| NGC 6752 | 1,0-1,5″ | 8 353 | 1 191 | 2 414 |
| NGC 6752 | 1,5-2,0″ | 11 442 | 1 676 | 3 257 |

En 0,4-1,0″, M13 pasa de 588 a 2 103 pares resueltos (+258 %) y NGC 6752 de 599 a 1 579
(+164 %).

**Las mismas dobles con `harness_thetasep.js`.** El arnés define las dobles cerradas con las
posiciones de Gaia: estrellas visibles con una vecina comparable (Δmag ≤ 0,75) a menos de θ_sep.
Se pasó con `--gaia` sobre los dos conos de M13, con el equipo por defecto (467 mm, 173×, SQM
21, mlim 16,18) y θ_sep = 1,0 r_img = 1,01″. Las salidas están en
`simulador_ocular/docs/validacion/dr4_680/thetasep_m13_dr3.txt` y `thetasep_m13_dr4.txt`
(`node scripts/harness_thetasep.js --gaia simulador_ocular/docs/validacion/dr4_680/m13_<release>.csv > simulador_ocular/docs/validacion/dr4_680/thetasep_m13_<release>.txt`).

| Release | Visibles (G ≤ mlim) | Sin vecina a ≤ θ_sep | En doble cerrada | En el núcleo (≤ 0,25 r_h) |
|---|---|---|---|---|
| DR3 | 1 345 | 1 295 | 50 | 13 de 154 |
| DR4 | 1 398 | 1 253 | 145 | 40 de 172 |

DR4 lista 2,9 veces más estrellas en dobles cerradas que DR3. Es el mismo signo que con la
verdad de HST. Esta cuenta solo dice qué dobles trae cada catálogo, no cuántas son reales: por
eso el voto usa los pares de HST, que no dependen de la release.

Los otros arneses de la historia no se pasan con DR4. `harness_crowding_k.js`,
`harness_fusion_blending.js` y `test_pertenencia_m13.js` miden leyes de producción calibradas
con DR3 (k, la fusión, la pertenencia). Recalibrarlas con DR4 es US-6 (#684), y la completitud
frente a HST que necesitaba este ADR se mide aquí directamente.

### Guardas

- **Pureza: no pasa.** La fracción espuria del núcleo sube de 4/446 = 0,009 a 101/958 = 0,105
  en M13 (+0,096), y de 7/644 = 0,011 a 138/1 333 = 0,104 en NGC 6752 (+0,093). El listón es
  +0,02.
- **Control M67: pasa.** Con G ≤ 19 hay 3 087 fuentes en DR3 y 3 080 en DR4 (cociente 0,998).

### Votos

| Campo | Completitud | Pares | Pureza |
|---|---|---|---|
| M13 | sí (2 celdas) | sí | **no** |
| NGC 6752 | sí (2 celdas) | sí | **no** |

### Qué son las «espurias» de DR4 (informativo, sin voto; añadido tras ver DR4)

Este diagnóstico se añadió al arnés después de ver la medida, y no cambia ningún listón. Se
clasifica cada fuente del núcleo con G ≤ 20 que no tiene HST comparable a ≤ 0,4″, con los
cocientes de flujo de #614: Q1 es el flujo de Gaia dividido entre el de la HST más brillante,
y Qs el flujo de Gaia dividido entre la suma de las HST.

| Campo | Release | Mezcla (Gaia > cualquier HST, Qs 0,5-2) | Débil | Sin HST | Otra (el resto) |
|---|---|---|---|---|---|
| M13 | DR3 | 2 | 0 | 0 | 2 |
| M13 | DR4 | 75 | 8 | 1 | 17 |
| NGC 6752 | DR3 | 5 | 1 | 0 | 1 |
| NGC 6752 | DR4 | 51 | 15 | 8 | 64 |

Casi ninguna de las fuentes nuevas es inventada. Solo 1 en M13 y 8 en NGC 6752 no tienen
ninguna estrella de HST a ≤ 0,4″. La mayoría son **mezclas**: una fuente de DR4 que junta en
una sola el flujo de dos o más estrellas que HST separa. Son el 74 % en M13, con Qs mediana
1,16. En NGC 6752, con el núcleo colapsado, casi la mitad son «otra», el resto que no cae en
ninguna clase; la mediana de Qs (1,96) dice que Gaia suele traer más flujo que la suma de las
HST a ≤ 0,4″, que encaja con mezclas de radio mayor. DR3 no listaba esas
mezclas; DR4 sí. Una mezcla a ≤ 0,4″ no es un error visual: con un seeing de 1″ o más el ojo
tampoco separa esas dos estrellas, y en el ocular se ven como una sola. El riesgo es de flujo.
Si las sintéticas de `pob.completitud` (k = 75, calibrado con DR3, #595) rellenan además lo que
DR4 ya trae, el núcleo cuenta dos veces el mismo flujo: es el doble conteo del ADR 0039.

## Decisión

### Regla del prerregistro: no migrar

DR4 mejora la completitud y las dobles muy por encima del mínimo en los dos campos densos. En
el núcleo de M13 la completitud sube +0,31 en G 17-18, y en 0,4-1,0″ DR4 resuelve 3,6 veces más
pares. A cambio, mete en el núcleo un 10 % de fuentes sin HST comparable: +0,096 y +0,093,
frente a un listón de +0,02. La guarda de pureza no pasa en ninguno de los dos campos densos,
y la regla exige que pase en los dos. Este veredicto queda escrito tal cual: el prerregistro no
se reinterpreta después de medir.

### Decisión del dueño (2026-12-04): migrar

El dueño de la épica #685 decide migrar, por encima de la regla, con este argumento: si DR4
trae más estrellas porque tiene más información, eso anima a migrar cuanto antes para no
dibujar objetos incompletos. Las cifras lo apoyan:

- En el núcleo de M13, DR4 trae 483 fuentes más que DR3 con G 16-19 (DR3 312, DR4 795), y
  solo unas 100 de ellas no tienen HST comparable, y de esas la mayoría son mezclas.
- La guarda de pureza mide mezclas a ≤ 0,4″, no fuentes inventadas: solo 1 en M13 y 8 en
  NGC 6752 no tienen ninguna estrella de HST a ≤ 0,4″.
- El control M67 no cambia (0,998), así que DR4 no añade fuentes donde no hay aglomeración.

Con esta decisión, el criterio 4 de #680 sigue la rama «migrar» y la épica sigue con US-3 a
US-6. La condición que deja la medida va a US-6 (#684): al recalibrar `pob.completitud` (k)
con DR4, el doble conteo de flujo en el núcleo se comprueba con la conservación del ADR 0039.
Hasta que US-6 lo cierre, un globular denso dibujado con DR4 y el k de DR3 puede salir más
brillante en el núcleo.
