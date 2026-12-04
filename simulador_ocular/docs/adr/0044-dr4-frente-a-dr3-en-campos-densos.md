Fecha: 2026-12-04
Estado: prerregistro (#680); veredicto pendiente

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
  - M67, poco poblado y sin núcleo: cono de 0,5°. Con 0,06° salían 230 filas, sin potencia
    para el control.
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
   HST a ≤ 0,4″, y el caso B3 daba 12 de 700.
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

## Medida

Pendiente: va en el commit siguiente al de este prerregistro.

## Decisión

Pendiente.
