Fecha: 2026-12-14
Estado: prerregistro (sin correr)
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

## Resultado

Pendiente.
