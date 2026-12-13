Fecha: 2026-12-14
Estado: medido. Veredicto: error de forma
Spike #779 (sigue a #735, épica #590). No toca producción.

# 0055 · Arnés A/B del halo de los globulares: extensión, amplitud o codificación

## Contexto

El glow que pinta un globular es `Im = s·S1campo(m_res, r)` (`resources/js/bitacora-gaia-render.js:2985`),
y su visibilidad sale anillo a anillo de `sHalo = visibilidadDifusa(Im, Fcielo·Cmin)` con un solo
contexto `cHalo` de tamaño θ = 2·r_h·√(1 − e) (`pintarCumulo`). La casilla «campo estadístico» solo
quita la caja del glow (`:3142`, `if (o.campoEstadistico === false) y1 = y0 - 1;`). El informe
«Halo de globulares alternativas» (rama `worktree-investigacion-halo-globulares`, 8c8eaed) deja
tres causas posibles del halo que el dueño ve demasiado grande: extensión (alt. 1), amplitud
(alt. 2: cero de V_t frente a Trager, #570, #596) y codificación. Este spike mide cuál.

## Decisión (prerregistro)

### Barrido

- Cúmulos: M13 (NGC 6205), M5 (NGC 5904), M3 (NGC 5272), M15 (NGC 7078), NGC 6397. Datos de
  Harris (`globulares-datos.js`); los cinco traen perfil de Trager.
- Aperturas D = 100, 200, 400 mm. Aumentos por pupila de salida fija: M = D/5, D/2, D/1
  (5, 2 y 1 mm). Campo aparente 52° (campo real 3120/M arcmin). Cielo fijo SQM 21, T = 0,9,
  pupila 7 mm. 45 celdas × casilla encendida/apagada.
- Catálogo: conos DR4 de `simulador_ocular/docs/validacion/dr4_722/` (M5, M3, M15, NGC 6397) y
  `dr4_684/m13_dr4.csv`, filas marcadas `release: 'dr4'` (ADR 0048). Sintéticas de realización 0.
- Todo sale de producción (ADR 0008): `pintarCumulo`, `ctxFotometrico`, `visibilidadDifusa`,
  `capaEstrellas`, `pintarFot`. El arnés no reimplementa ley; una sola capa física (ADR 0007).

### Medidas

1. **Radio pintado** `r_p`: el mayor r de `tabla.r` con `tabla.sHalo ≥ 0,5` (la mitad de la
   rampa que el propio render usa). Se mide en la tabla, en segundos de arco, no en píxeles: a
   400 mm y M = 400 el campo (7,8′) es menor que el diámetro de catálogo y un radio en píxeles
   quedaría topado por el borde. Informativo: el mayor r con `sHalo > 0,01` (cola).
2. **Radio de Crumey** `r_C`: el mayor r con `visibilidadDifusa(Ī(r), Fcielo·Cmin(θ = 2r)) ≥ 0,5`,
   con `Ī(r)` la media de `Im` encerrada hasta r y `Cmin(θ)` el de `ctxFotometrico(cielo, θ)`.
   Curva umbral = la H2c del repo (elegida por este ADR, no por el ticket): misma amplitud que el
   render, así la diferencia solo es la codificación (local frente a encerrada). La Ec. 60 de
   Crumey no se usa para juzgar: su transcripción no está cotejada con el PDF y su Ec. 57 solo
   vale para 18 < µ_sky < 22, mientras que el cielo en el ocular (SBe) pasa de 22 a 1 mm.
3. **Razón glow/estrellas en el núcleo** frente a M: imagen final (`pintarFot` sobre
   `lib_lienzo_software`, 400 px), disco r ≤ 0,25·r_h. Glow = media(DN_on − DN_off); estrellas =
   media(DN_off) − fondo (mediana de las cuatro esquinas de la imagen apagada).
4. **Flujo por anillo** con la casilla encendida contra Trager→V_t: anillos 0–0,25–0,5–1–2–4–8 r_h
   (los del arnés de fusión). `q = (ΣF_dibujadas + ∫Im·sHalo dΩ) / ∫Σ·S1_total dΩ`, F = 10^(−0,4·V)
   con V de `magVGaia`. Es la cifra de producción que el ticket pide en lugar del q = 1,218 del
   modelo (b) (fila «Producción hoy (ADR 0012 A)» de `scripts/harness_fusion_blending.js`: misma
   partición, lo no dibujado va al anillo; aquí, además, el glow entra con su `sHalo`). Se cuenta
   también con `sHalo = 1` (glow físico). Anillos que el cono no cubre enteros: «fuera».
   Informativo, no juzga.
5. **Test ciego**: M13 y M5 a 200 y 400 mm con M = D/2. Par A/B: glow entero frente a glow
   cortado (difuso a 0 fuera del radio de corte, antes de `pintarFot`). Orden A/B por semilla fija;
   la clave va en un fichero aparte. El dueño apunta su elección antes de abrirla.

### Lo que se ve antes de correr: Crumey-H2c no puede confirmar

`Cmin(θ)` decrece con θ (factor (1 + θ_R/(θ_eff·M))², `ctxFotometrico`), y para un perfil que
decrece `Ī(r) ≥ Im(r)`. En `r_p`, `visibilidadDifusa(Im, Fcielo·Cmin(θ_cHalo)) = 0,5`; si
2·r_p ≥ θ_cHalo (= 2·r_h·√(1 − e)), entonces `Cmin(2·r_p) ≤ Cmin(θ_cHalo)` y `Ī(r_p) ≥ Im(r_p)`,
luego la visibilidad encerrada en r_p es ≥ 0,5 y **r_C ≥ r_p por construcción**. El signo que
predice el ticket (r_p > r_C) solo es alcanzable si r_p < r_h·√(1 − e). Consecuencias:

- El brazo «r_p > r_C» no confirma ni refuta nada fuera de ese caso; se publica, no juzga.
- Cortar el ciego en r_C no cambiaría la imagen (r_C ≥ r_p). **El corte se hace en el ancla de
  catálogo**: r_corte = 0,4·D_cat (radio de 0,8·D_cat). Enmienda al ticket, a aceptar por el dueño.

### Ancla de catálogo

D_cat = MajAx de OpenNGC (`database_files/NGC.csv`, rama master, bajado el 2026-12-14), copiado
en el arnés: NGC 5272 16,20′; NGC 5904 15,00′; NGC 6205 16,50′; NGC 6397 15,30′; NGC 7078 11,10′.
El ancla 0,5–1,0 × catálogo (mediana 0,8) del informe es inferencia de reportes sin SQM; si el
catálogo que usaban era otro, el 0,8 se mueve. Se declara como riesgo.

### Regla (orden de juicio)

Celdas juzgadas: M13 y M5 × D = 200, 400 mm × los tres aumentos (12 celdas). El resto, informativo.

1. **Error de forma** (va primero): en alguna de las 4 parejas (cúmulo, D) juzgadas, la razón de
   la medida 3 no decrece estrictamente de M = D/5 a D/2 a D/1. Signo predicho por la física: el
   difuso cae como 1/M² en la retina y la estrella no; si no cae, la codificación está mal antes
   que la extensión. Veredicto: «error de forma».
2. **Extensión refutada**: en al menos 3 de las 4 parejas, 2·r_p < 0,8·D_cat en los tres aumentos.
   El halo no pinta más allá del ancla: el exceso, si lo hay, es amplitud o codificación.
   Veredicto: «refutada (amplitud/codificación)».
3. **Extensión confirmada**: en al menos 3 de las 4 parejas, 2·r_p > 0,8·D_cat en al menos dos
   aumentos, **y** el ciego prefiere el glow cortado en al menos 3 de los 4 pares.
4. Si 2 no se cumple y el ciego aún no está hecho o prefiere el glow entero: «refutada (amplitud/
   codificación)» si prefiere el entero en ≥ 3 de 4; «pendiente de ciego» si no está hecho.
   Gana el ciego si discrepa con la geometría (ticket).

Hijo: extensión confirmada abre el ticket de la alt. 1 (umbral por área encerrada); refutada, el de
la alt. 2 (cero de V_t frente a Trager, #570, #596); error de forma, uno de la codificación.

### Caso malo y potencia

- **El arnés puede dar el signo contrario**: control `--control` con V_t + 2,5 mag (Im × 0,1, un
  cambio de dato, no de ley). Si el control no baja 2·r_p bajo 0,8·D_cat en M13 a 200 mm, la
  medida 1 no tiene potencia y el veredicto 2/3 no se emite.
- **Forma**: el control de forma es la propia caída 1/M² del difuso en ctxFotometrico (dim);
  con 3 aumentos por pareja hay 2 diferencias por pareja, 8 en total.
- **Rejilla**: r_p y r_C se leen al paso de la tabla (r_t/512); el aumento no se ajusta, va fijo.
- **Grados de libertad**: ninguno ajustado. 0,5 (rampa), 0,8 (ticket), D_cat (OpenNGC), las
  pupilas 5/2/1 mm y el campo 52° se fijan aquí, antes de ver datos.
- **Referencia no degenerada**: la regla 2 compara contra D_cat, externo a la imagen; Crumey-H2c
  queda fuera del juicio por lo demostrado arriba.
- **Forma separada de la amplitud**: la medida 3 juzga la monotonía con M, no la amplitud; la
  amplitud la mide la 4 y no juzga.
- **Alcance**: SQM 21, un solo cielo; DR4; sin resta de Gaia (ADR 0003); no se tocan c(m, r), k,
  release ni `resources/js/`. Celdas de 100 mm, M3, M15 y NGC 6397: informativas.

### Salida

`simulador_ocular/docs/validacion/779/resumen.txt` con orden, SHA y las cuatro medidas por celda;
imágenes del ciego en `simulador_ocular/docs/validacion/779/ciego/` y la clave en
`simulador_ocular/docs/validacion/779/ciego/clave.txt`. Dos corridas dan el mismo fichero byte a
byte (sin fecha ni aleatoriedad libre).

## Enmienda 1 al prerregistro (revisión de b28085f, antes de correr celdas juzgadas)

Un revisor limpio encontró diez huecos. Esta enmienda los cierra y **sustituye** la «Regla» y el
«Caso malo y potencia» de arriba donde choquen. Hasta aquí solo se ha corrido la celda no juzgada
M15 a 100 mm (prueba de humo).

1. **Forma, sobre el glow solo.** La razón glow/estrellas pasa a informativa: puede caer con M solo
   porque las estrellas suben, que es el caso malo. Juzga `G(M)` = media(DN_on − DN_off) en el disco
   r ≤ max(0,25·r_h, 1 px). Una pareja (cúmulo, D) tiene la forma bien si G decrece en cada paso
   y G(D/1) ≤ 0,5·G(D/5). La física pide mucho más: con pupila de salida de 5 a 1 mm, el brillo
   superficial en la retina cae ×25 (3,5 mag). **Signo que predice el código, escrito antes de
   correr:** `pintarFot` pinta el difuso como `valorDeFlujo(Im·sHalo, FcieloPintado)` =
   2,5·log10(1 + F/Fcielo) (l. 556, 710-712), con F y Fcielo antes de la pupila. Donde sHalo ≈ 1,
   el DN que el glow añade sobre `nivelFondo` no depende de M. Si se cumple, la forma falla: **error
   de forma** si falla en ≥ 3 de las 4 parejas.
2. **Fondo de la medida 3.** El fondo ya no sale de las esquinas, que a 400 mm y D/1 caen dentro
   del cúmulo. Sale de la misma escena pintada vacía (difuso a 0, sin estrellas).
3. **Extensión frente a amplitud.** r_p es una isofota de Im, así que un error de amplitud lo
   mueve. Se publica también `r_p,norm`: el mismo cálculo con Im dividida por q̄, el qFís medio de
   los anillos 0-1 r_h de la medida 4 (Im reescalada al flujo de Trager). La geometría solo apoya
   «extensión» si pasan r_p y r_p,norm.
4. **Controles de potencia, en las 12 celdas.** Se calculan sobre la tabla del render, con un
   factor en Im (`visibilidadDifusa(f·Im, Fcielo·Cmin)`; cambio de dato, no de ley):
   - f = 0,1: la geometría de refutar (2·r_p < 0,8·D_cat en los tres aumentos) tiene que salir en
     ≥ 3 de 4 parejas.
   - f = 10: la geometría de confirmar (2·r_p > 0,8·D_cat en ≥ 2 aumentos) tiene que salir en
     ≥ 3 de 4 parejas.

   Si falla un control, la geometría no tiene potencia y se abstiene: el veredicto sale solo del
   ciego (punto 7). Sustituye al `--control` de V_t + 2,5 mag.
5. **Rango libre del ancla.** El veredicto geométrico se calcula también con ancla 0,5 y 1,0 ×
   D_cat. Si cambia, se marca «frágil».
6. **Signo de la amplitud (alt. 2), informativo:** q > 1 en los anillos 0-1 r_h (más luz que Trager).
7. **Ciego.** Cuatro pares (M13 y M5 a 200 y 400 mm, M = D/2) más un par trampa con A = B (M3 a
   200 mm). El ciego prefiere el cortado si lo elige en 4 de 4: por azar sale 1/16, un 6 %. Prefiere
   el entero si lo elige en ≥ 3 de 4. Si en la trampa elige uno, se apunta como sesgo; no cambia el
   veredicto.
8. **Supuestos de la demostración.** El arnés comprueba que Im no crece en [0, r_p] y avisa si
   crece. θ = 2r/60: `tabla.r` va en segundos de arco y θ en minutos. Para r_C se usa
   `perceptual = true`, el mismo valor que el render.
9. **Alcance.** `perceptual = true` y `FOT.H2C` activo; el arnés lo afirma. Se informa además de
   2r_p/r_h y 2r_p/r_c (el ticket los pide), sin juzgarlos.
10. **Tabla de veredicto, exhaustiva** (siempre uno de los tres; «provisional» = el ciego aún no
    está hecho):

    | Forma (1) | Ciego (7) | Geometría con potencia (3, 4) | Veredicto |
    |---|---|---|---|
    | falla | — | — | error de forma |
    | bien | prefiere cortado 4/4 | — | extensión confirmada (gana el ciego) |
    | bien | prefiere entero ≥ 3/4 | — | refutada (amplitud/codificación) |
    | bien | mixto | confirma (r_p y r_p,norm) | extensión confirmada |
    | bien | mixto | no confirma o sin potencia | refutada |
    | bien | sin hacer | confirma (r_p y r_p,norm) | extensión confirmada (provisional) |
    | bien | sin hacer | no confirma o sin potencia | refutada (provisional) |

    La regla 2 de arriba ya no refuta antes del ciego: con ciego hecho, decide el ciego (ticket).

## Enmienda 2 (segunda revisión limpia, sobre 83015e6, antes de correr celdas juzgadas)

- **Forma en 1-2 parejas.** Cuenta como «bien» en la tabla y se publica como «forma parcial»
  con las parejas que fallan. Solo ≥ 3 de 4 da «error de forma».
- **Frágil.** Decide el ancla 0,8 (la del ticket). «Frágil» es una etiqueta que acompaña al
  veredicto, no una fila: no lo cambia.
- **Sin potencia.** Si falla un control y el ciego está mixto o sin hacer, el veredicto es
  «refutada (sin potencia)»: no hay prueba de extensión, pero tampoco una medida que la descarte.
- **Ciego asimétrico, a propósito.** El glow entero es la hipótesis nula (es lo que hay hoy): para
  cambiarlo se pide 4/4 (6 % por azar); para quedarse basta ≥ 3/4.
- **Predicción del punto 1, precisada.** Antes de `adaptacionLocal`, el DN del glow no depende
  de M. En la imagen final lo mueven tres cosas: `adaptacionLocal` (sube G en D/5), el suelo de
  pintado a 1 mm (SBe 25,34 > `SB_SUELO_PINTADO` 25,08; el 25,34 lo derivó el revisor y no está
  versionado; el efecto se ve en el fondo de la columna «glow solo» del resumen) y la compresión bajo las estrellas. Por eso
  se predice «casi constante, G(D/1)/G(D/5) ≥ 0,6, no idéntico», que la regla (≤ 0,5) rechaza.
- **Alcance.** El suelo de pintado actúa a 1 mm de pupila y queda dentro del barrido (es producción).
  Los controles f = 0,1 y 10 se juzgan con el ancla 0,8 y se publican también con 0,5 y 1,0, sin juzgar.

## Resultado

Corrida: `node scripts/harness_halo_ab_779.js --ciego simulador_ocular/docs/validacion/779/ciego
--salida simulador_ocular/docs/validacion/779/resumen.txt`, arnés en f1136b3. Dos corridas dan el
mismo resumen y las mismas imágenes, byte a byte.

**Veredicto: error de forma** (fila 1 de la tabla, no depende del ciego). En las 4 parejas
juzgadas, G (el glow en el núcleo) no cae con el aumento. Sube:

| Pareja | G a D/5 → D/2 → D/1 (DN) |
|---|---|
| M13, 200 mm | 31,8 → 42,3 → 44,9 |
| M13, 400 mm | 25,3 → 29,7 → 37,7 |
| M5, 200 mm | 38,9 → 51,6 → 57,6 |
| M5, 400 mm | 42,0 → 41,9 → 52,9 |

El signo encaja con lo predicho por el código, y es peor: la predicción era «casi constante», y G
sube. La columna «glow solo» del resumen (misma escena sin estrellas, informativa, no juzga) da el
mecanismo:

- **Glow solo.** En el núcleo baja poco: G(D/1)/G(D/5) va de 0,79 a 0,82 en las 4 parejas (M13 a
  200 mm: 105,9 → 92,1 → 83,3 DN). `valorDeFlujo` divide Im por el Fcielo de antes de la pupila,
  así que el contraste se mantiene; solo el fondo se oscurece (21,0 → 4,0 → 1,0 DN).
- **Por qué G sube en la escena completa.** A bajo aumento, las estrellas del núcleo ya llenan la
  compresión logarítmica, y el glow añade menos DN encima.

En la retina, el difuso tendría que caer ×25 de 5 a 1 mm de pupila. El render lo deja casi igual.

**Informativo (no cambia el veredicto):**
- **Extensión: no la hay.** 2·r_p/D_cat va de 0,39 a 0,70 en las 12 celdas. Las 4 parejas quedan
  bajo 0,8 en los tres aumentos, también con r_p,norm, y siguen bajo 1,0. Los controles tienen
  potencia: f = 0,1 refuta 4/4 y f = 10 confirma 4/4 (con ancla 0,8).
- **Amplitud: signo de la alt. 2 presente.** q̄ (qFís en 0-1 r_h) va de 1,04 a 1,37: hay más luz
  que Trager en el núcleo, más cuanto menor el aumento.
- **Crumey-H2c.** r_C es mayor que r_p en todas las celdas (2r_C/D_cat de 1,08 a 3,05), como se
  demostró antes de correr.

**Ciego: degenerado, sin hacer.** En 3 de los 4 pares (M13 a 200 y 400 mm, M5 a 400 mm) el glow
pintado acaba antes del corte en 0,4·D_cat: A y B salen iguales byte a byte, y el arnés los descarta
(lo apunta `clave.txt`). Es coherente con la extensión refutada: no sobra halo que cortar. Queda un
par (M5 a 200 mm) y la trampa en `simulador_ocular/docs/validacion/779/ciego/`, así que la regla
del ciego (4/4 para confirmar) ya no puede cumplirse. No cambia el veredicto: error de forma va
primero. El ciego se rehace en #780, con la forma arreglada y un corte dentro del glow pintado,
prerregistrado allí.

Hijo: #780 (codificación: el brillo del difuso no cae con el aumento).
