Fecha: 2026-12-14
Estado: aceptado y medido (forma arreglada 4/4; ciego: entero preferido 4/4)
Ticket #780 (hijo de #779, épica #590). Toca producción: `resources/js/bitacora-gaia-render.js`.
Nota (2026-12-30): donde este ADR cita el 0007 contra tener dos leyes, vale `0072-el-reflejo-solo-se-compensa-donde-la-pantalla-de-la-norma-lo-pide.md` (#857).

# 0057 · El glow del globular se pinta como luminancia, igual que el cielo

## Contexto

ADR 0055 (#779) dio **error de forma**: el glow del núcleo de un globular no cae al subir los
aumentos. `pintarFot` pinta el difuso como `nivelFondo + valorDeFlujo(F, FcieloPintado, rango)`,
con `valorDeFlujo = 255·2,5·log10(1 + F/Fcielo)/rango`
(`resources/js/bitacora-gaia-render.js:556`, `:710-713`). F y Fcielo van antes de la pupila, así
que el contraste F/Fcielo no depende de M: solo `nivelFondo` se oscurece. Es lo que promete el
comentario de `ctxFotometrico` (`:316-327`): «conserva el contraste y baja el suelo».

En la retina el brillo superficial de un difuso cae con dim = (p_salida/p_ojo)², ×25 de 5 a 1 mm.
El cielo ya se pinta así (ADR 0009: `nivelCielo(SBe) = codigoSRGB(10^(−0,4·(SBe − SB_CIELO_BLANCO)))`,
luminancia proporcional al flujo tras la pupila). El objeto no.

Datos de partida (`simulador_ocular/docs/validacion/779/resumen.txt`, arnés en f1136b3), G en DN:

| Pareja | G a D/5 → D/2 → D/1 | glow solo | razón solo D/1:D/5 |
|---|---|---|---|
| M13, 200 mm | 31,8 → 42,3 → 44,9 | 105,9 → 92,1 → 83,3 | 0,79 |
| M13, 400 mm | 25,3 → 29,7 → 37,7 | 92,7 → 86,7 → 74,8 | 0,81 |
| M5, 200 mm | 38,9 → 51,6 → 57,6 | 120,9 → 108,2 → 95,9 | 0,79 |
| M5, 400 mm | 42,0 → 41,9 → 52,9 | 110,1 → 99,2 → 90,5 | 0,82 |

## Decisión (prerregistro)

### Ley

En los píxeles donde pinta el cúmulo (`difusoMask[i] === 1`, el único que escribe 1:
`pintarCumulo`, `:3227`), el difuso se pinta como luminancia sumada a la del cielo, con la misma
codificación que el fondo:

    DN = codigoSRGB((Fcielo + F)·dim·T / F_blanco)        F_blanco = 10^(−0,4·SB_CIELO_BLANCO)

Sobre el fondo, el incremento es `Δ = DN − nivelFondo`. En el código se devuelve a flujo
equivalente con `flujoDeValor(Δ, FcieloPintado, rango)` y entra en la cadena de siempre, así que
la suma con las estrellas sigue siendo la de ADR 0043 (P4) sin tocarla.

- **Sin constante nueva** (ADR 0004). Usa `codigoSRGB`, `SB_CIELO_BLANCO`, `dim` y `T`, que ya
  existen, y la regla de ADR 0009 para el cielo.
- **No es doble conteo de pupila.** Hoy el objeto no lleva dim en ningún sitio; solo el fondo.
  El comentario de `:316-327` se enmienda: para el cúmulo, el término de pupila entra en la
  codificación del objeto, una vez.

Leyes descartadas:

- **F·dim antes de `valorDeFlujo`.** Rompe el contrato de `:327` (dim aplicado al objeto sin
  aplicarlo al cielo de referencia del contraste): es el caso malo de abajo.
- **Mantener la ley de contraste y corregir solo la relación estrella/glow.** El glow solo cae
  0,79-0,82 (tabla de arriba): no llega al listón de 0,5 aunque la estrella no tape nada.
- **Una constante de caída ajustada** para dar 0,5: prohibida por ADR 0004 y sería un grado de
  libertad post-hoc.

### Alcance

**Solo el glow de los globulares** (decisión del dueño, 2026-12-14). PS1 (máscara 0), placas,
niebla, velo y estrellas siguen con la ley de contraste, byte a byte. Esto deja dos leyes para el
difuso, contra ADR 0007 (una sola capa física): es deuda, se apunta con `shortcut:` en el código y
abre ticket de seguimiento para extender la ley a todas las capas difusas.

Fuera del alcance (no se juzga): un error de escala de la ley (F×k, con F_blanco o T mal) entre
k ≈ 0,5 y k ≥ 2 pasa L1+L2+L3 (revisión: k = 0,5 da razón solo 0,13-0,15 y D/5 sobre 779; k =
0,25 cae por L3 en 3 de 4). Eso es amplitud, no forma: L3 mide amplitud a D/5 solo para separar
leyes. La amplitud se mide aparte (q̄, #596), la extensión (refutada en 0055), cielos
distintos de SQM 21, y la saturación del núcleo a D/5 (ver «Signo predicho»).

### Predicción (antes de tocar código)

Calculada con `scripts/spike_780_prediccion.js` (`node scripts/spike_780_prediccion.js`): invierte el DN versionado de 779 a
F/Fcielo, aplica la ley y vuelve a pintar con las medias del disco (la misma aproximación
reproduce el G de 779 con ±2 DN). Razón = D/1 : D/5.

| Pareja | G predicho | razón G | glow solo predicho | razón solo |
|---|---|---|---|---|
| M13, 200 mm | 99,7 → 19,7 → 5,3 | 0,053 | 181,6 → 61,5 → 27,2 | 0,149 |
| M13, 400 mm | 62,2 → 10,7 → 3,0 | 0,047 | 137,5 → 54,4 → 21,3 | 0,155 |
| M5, 200 mm | 146,8 → 33,9 → 10,8 | 0,074 | 234,4 → 87,0 → 37,5 | 0,160 |
| M5, 400 mm | 126,3 → 21,0 → 8,2 | 0,065 | 198,0 → 71,9 → 32,8 | 0,166 |

M3 y M15 (informativos): razón G 0,067-0,253, razón solo 0,15-0,35.

### Signo predicho, por celda

1. G y glow solo **decrecen** de D/5 a D/2 y de D/2 a D/1 en las 4 parejas.
2. A D/5 el núcleo sale **más brillante** que hoy (G y glow solo suben) en las 4 parejas; en M5 a
   200 mm el glow solo satura (234,4 = 255 − fondo). La saturación sube la razón (aplasta D/5),
   así que juega contra el listón: no lo ayuda.
3. A D/2 y D/1 el glow solo sale **más oscuro** que hoy en las 4 parejas.
4. El halo tenue (0 < sHalo < 1) sale más oscuro que hoy en todas las pupilas: con x = F/Fcielo
   pequeño, Δ ≈ (pendiente sRGB · L_cielo)·x: 14,5x a D/5 (fondo 20,6 DN), 4x a D/2 (fondo
   3,8 DN) y ~1x a D/1 (fondo 0,96 DN), frente a 24x de la ley de contraste (≈ 19x a D/1, donde
   el suelo SB_SUELO_PINTADO está activo: SBe > 25,08 con p < 1,12 mm). `scripts/test_halo_exterior_lineal.js` (DN ≤ DN_lineal) debe
   seguir en verde sin tocarlo.

### Listón (juzga #780)

Juzgan las 4 parejas de 0055: M13 y M5 a 200 y 400 mm, M = D/5, D/2, D/1. Cada pareja tiene 3
celdas; la razón usa su propia D/5, nunca una celda sola.

- **L1 (forma, del ticket).** G decrece en cada paso y G(D/1) ≤ 0,5·G(D/5).
- **L2 (glow solo, segunda medida juzgada).** Glow solo decrece en cada paso y
  0,05 ≤ G_solo(D/1)/G_solo(D/5) ≤ 0,5. G con estrellas lo confunde el tapado del núcleo (lo dice
  el ticket), así que el glow solo juzga también.
- **L3 (signo 2, separa la ley del caso malo F·dim).** A D/5 el glow solo sale **mayor** que el
  de 779 en la misma pareja (105,9 / 92,7 / 120,9 / 110,1 DN). F·dim da razón de glow solo
  0,113-0,168, que L2 no separa de la ley (0,149-0,166); a D/5 baja (90,0 / 77,0 / 104,9 /
  94,1) y la ley sube (181,6 / 137,5 / 234,4 / 198,0).
- **Veredicto.** «Forma arreglada» si L1, L2 y L3 se cumplen en ≥ 3 de 4 parejas. Si no: se revierte
  el cambio de producción, el ticket queda con el veredicto y no se prueba otra ley sin una
  enmienda revisada.

### Casos malos y rechazo

| Caso malo | razón G | razón solo | D/5 solo vs 779 | Lo rechaza |
|---|---|---|---|---|
| Ley de hoy (no arreglar) | 779: 1,22-1,49 | 0,79-0,82 | igual | L1 y L2 (> 0,5) |
| F·dim antes de `valorDeFlujo` (ley descartada) | no calculada | 0,113-0,168 | baja 13-17 % | L3 |
| Doble conteo (F·dim y luego luminancia) | −0,001 a 0,000 | 0,006-0,008 | baja | L2 (< 0,05) y L3 |
| Ley predicha | 0,047-0,074 | 0,149-0,166 | sube 48-94 % | pasa los tres |

La ley no tiene parámetro libre: no se ajusta y no hay rango que barrer.

**Post-hoc declarado.** El suelo 0,05 de L2 se eligió viendo la predicción (0,149) y el doble
conteo (0,008); queda a ×3 y ×6. El corte del ciego (0,5·r_p) y el «≥ 1 DN» del anillo, abajo,
se eligieron viendo el fracaso de 779 y la predicción del anillo. El tope 0,5 viene del ticket.
Aceptarlos es decisión del dueño.

### Invariantes (criterio 3 del ticket)

1. r_p, r_cola, r_C y q̄ de las 45 celdas, idénticos a 779: se calculan antes de `pintarFot`.
2. Toda escena con la casilla apagada (`campoEstadistico: false`), byte a byte igual: sin luz del
   cúmulo no hay máscara 1.
3. Batería rápida igual que la base (152 tests, solo `test_aureola_radio.js` #690 en rojo). Un
   test que fije DN del glow del cúmulo tras `pintarFot` y se mueva se actualiza en el mismo
   commit, con cita a este ADR; cualquier otro rojo es fallo.
4. Test nuevo: un píxel con máscara 1 sigue la ley; uno con máscara 0 (PS1) y uno sin máscara
   salen igual que con la ley de contraste.

### Test ciego (criterio 4 del ticket)

- Pares: M13 y M5 a 200 y 400 mm con M = D/2, más la trampa M3 a 200 mm (A = B). Orden por la
  semilla fija de 0055.
- **Corte: 0,5·r_p de la propia celda** (r_p a D/2, de 779: M13 3,86′ y 3,69′, M5 4,34′ y
  4,15′; cortes 1,93′, 1,85′, 2,17′, 2,08′). r_p no cambia con la ley (invariante 1), así que
  el corte se fija ya. Que caiga dentro del glow pintado no sale de sHalo (r_p es el mayor r con
  sHalo ≥ 0,5, y sHalo ≥ 0,5 no garantiza DN > 0), sino de la predicción del anillo con el
  difuso de producción a D/2 y la ley (`scripts/spike_780_anillo.js`, corrido sobre ac3658c: aplica la ley a mano sobre el difuso sin parchear): media en [0,5·r_p, r_p] de
  5,95 / 4,57 / 5,01 / 3,76 DN (M13 200, M13 400, M5 200, M5 400) y 4,94 en la trampa M3; el
  glow de la ley llega a 1 DN en 1,0-1,1·r_p. Con 0,75·r_p el anillo daría 1,7-2,6 DN, demasiado
  cerca del umbral de 1 DN: se descartó.
- El arnés comprueba A ≠ B byte a byte y que el anillo [corte, r_p] del glow entero tenga
  ≥ 1 DN de media sobre el fondo; si no, el par se descarta y se apunta.
- Regla de 0055: prefiere el cortado en 4/4 = el halo aún sobra. El ciego lo hace el dueño: hasta
  entonces el criterio 4 queda parcial.

### Corrida

`node scripts/harness_halo_ab_779.js --ciego simulador_ocular/docs/validacion/780/ciego
--corte-rp 0.5 --salida simulador_ocular/docs/validacion/780/resumen.txt`. El arnés añade L2, L3 y
el veredicto de este ADR; 779 queda intacto.

## Revisión del prerregistro

- Revisado caa89c1 (subagente limpio). Huecos cerrados en el commit siguiente:
  1. El listón no separaba la ley de F·dim (razón solo 0,113-0,168): se añade L3 (D/5 sube) y la
     fila en casos malos.
  2. Rango de 779 corregido a 1,22-1,49 (solo las 4 parejas juzgadas).
  3. Pendientes del signo 4 por pupila, con D/1 (~1x frente a ≈ 19x con el suelo activo).
  4. «Dentro del glow por construcción» era falso: el corte pasa a 0,5·r_p con el DN del anillo
     predicho (antes 0,75·r_p, anillo 1,7-2,6 DN).
  5. Post-hoc declarados: suelo 0,05, corte 0,5·r_p y umbral 1 DN.
- Revisado 43106c7 (segunda pasada, mismo subagente): todos los puntos OK. Hueco menor cerrado
  en el commit siguiente: el error de escala ×0,5-×2 pasa el listón y se declara amplitud, fuera
  de alcance. No cambia la regla, así que no hace falta una tercera revisión.

## Resultado (2026-12-14)

Corrida de la sección «Corrida» con la ley en `pintarFot`. **Forma arreglada: 4/4 parejas.**

| Pareja | L1 G (D/5→D/2→D/1) | L2 glow solo (razón) | L3 D/5 frente a 779 |
|---|---|---|---|
| M13 200 | 87,3 → 20,1 → 5,8 | 171,8 → 61,9 → 27,2 (0,158) | 171,8 > 105,9 |
| M13 400 | 70,7 → 12,0 → 5,3 | 148,7 → 54,3 → 21,4 (0,144) | 148,7 > 92,7 |
| M5 200 | 121,1 → 34,8 → 11,9 | 210,4 → 88,2 → 37,8 (0,180) | 210,4 > 120,9 |
| M5 400 | 122,8 → 23,7 → 11,6 | 196,5 → 73,7 → 33,1 (0,168) | 196,5 > 110,1 |

- Predicho frente a medido: la razón del glow solo, 0,149-0,166 predicha y 0,144-0,180 medida.
  G a D/5 sale por debajo de la predicción en M13 (87 frente a 100) y por encima en M5. La
  aproximación de medias del disco no ve la saturación de cada píxel.
- Invariantes: r_p, r_cola, r_C y q̄ de las 45 celdas son byte a byte iguales a los de 779. Batería
  rápida: 153 tests, que son los 152 de la base más el nuevo, y solo falla #690, que es ESPERADO.
  `scripts/test_glow_luminancia_780.js` comprueba la ley con máscara 1, la ley de contraste con
  máscara 0 y sin máscara, y el signo.
- Ciego: 5 pares (4 juzgados y la trampa M3), con el corte a 0,5·r_p. El anillo [corte, r_p]
  del glow solo da 5,77 / 4,38 / 4,83 / 3,58 DN y 4,75 en M3; lo predicho era 5,95 / 4,57 /
  5,01 / 3,76 / 4,94. Ningún par sale degenerado. Lo juzga el dueño (`validacion/780/ciego/`). La clave NO se versiona
  hasta el juicio: SHA-256 3cc23f1eb324f64fd2555ef967d16d7c053bafca5c7d1dbd8e0ae9f676129495;
  se commitea en `ciego/clave.txt` después del juicio y se comprueba el hash.
- El veredicto de 0055 en la misma corrida pasa a «forma mal en 0/4, refutada (amplitud/
  codificación)». La amplitud sigue pendiente, en #596.

### Juicio ciego (2026-12-14)

El dueño juzgó sin ver la clave. Después se versionó `ciego/clave.txt` y su SHA-256 coincide con el
de arriba. Prefiere el halo **entero en 4/4** y en la trampa M3 dice «no aprecio diferencia», que
es acierto. Según la regla de 0055, el halo exterior a 0,5·r_p no sobra; lo mismo dice la extensión
en 0055. Lo que el dueño usó para decidir fue el borde duro del corte («el fin del núcleo es
demasiado abrupto»). El ciego no prueba si una cola más tenue gustaría más: eso es amplitud y va
en #596. Detalle en `ciego/juicio.txt`.
