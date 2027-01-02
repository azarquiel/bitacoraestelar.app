# ADRs del simulador óptico

Decisiones propias de `simulador_ocular/`. Las que cruzan contextos viven en `docs/adr/` raíz.

**Cita por ruta, no solo por número.** Hay tres números repetidos (0015, 0018 y 0030):
cada par son dos decisiones distintas. Las subcarpetas `NNNN-tema/` guardan el prerregistro,
los informes y el veredicto del ADR con ese número.

Estado: `aceptada` si no se indica otra cosa. Tipo: **decisión** (fija cómo es el código) o
**prerregistro** (fija los listones de un experimento antes de medir).

## Método: cómo se investiga una discrepancia

| ADR | Tipo | Estado |
|---|---|---|
| [0003 · La conservación fotométrica es un test, no una imposición](0003-conservacion-fotometrica-como-test.md) | decisión | |
| [0004 · Nada de parámetros estéticos para tapar fotometría](0004-nada-de-parametros-esteticos-para-tapar-fotometria.md) | decisión | |
| [0005 · Un test vacuo no es evidencia positiva](0005-un-test-vacuo-no-es-evidencia-positiva.md) | decisión | |
| [0006 · Métricas fotométricas y perceptuales van separadas](0006-metricas-fotometricas-y-perceptuales-separadas.md) | decisión | |
| [0007 · Una sola capa física por investigación](0007-una-sola-capa-fisica-por-investigacion.md) | decisión | |
| [0008 · El arnés no reimplementa la ley que mide](0008-el-arnes-no-reimplementa-la-ley-que-mide.md) | decisión | |
| [0021 · La mordida se mide, no se toca](0021-la-mordida-se-mide-no-se-toca.md) | decisión | |

## Cadena fotométrica y cielo

| ADR | Tipo | Estado |
|---|---|---|
| [0009 · El fondo de cielo se pinta como luminancia codificada en sRGB](0009-fondo-cielo-luminancia.md) | decisión | |
| [0010 · El suelo de detección del ojo (27 mag/arcsec²)](0010-suelo-27-deteccion-ojo.md) | decisión | enmendada por 0030-el-27 |
| [0030 · El 27 de ADR-0010 eran dos cantidades físicas y una guarda](0030-el-27-de-adr-0010-eran-dos-cantidades.md) | decisión | enmendada por 0043 |
| [0018 · El brillo de una estrella es umbral, no contraste](0018-el-brillo-de-una-estrella-es-umbral-no-contraste.md) | decisión | |
| [0019 · La pendiente del alpha de estrella va separada del rango de la cadena](0019-la-pendiente-del-alpha-de-estrella-va-separada-del-rango-de-la-cadena.md) | decisión | |
| [0043 · La capa de estrellas es perceptual](0043-la-capa-de-estrellas-es-perceptual.md) | decisión y prerregistro | cierra #550; listones de #551, #666 y #690; enmienda 0030; base de L666-1 cambiada por 0061; L551-2 con banda [0,84; 1,16] por #807; P4 enmendada por 0071 para la cruz de la araña |

## Modelo de cúmulos y globulares

| ADR | Tipo | Estado |
|---|---|---|
| [0001 · H2c es la capa perceptual del modelo de cúmulos](0001-h2c-es-la-capa-perceptual-del-modelo-de-cumulos.md) | decisión | |
| [0002 · Frontera entre `bitacora-cumulos.js` y `bitacora-gaia-render.js`](0002-frontera-cumulos-render.md) | decisión | |
| [0011 · El `(1−a)` de la banda de transición es campo](0011-la-banda-de-transicion-es-parte-del-campo.md) | decisión | **derogada** por 0012 |
| [0012 · El crowding es una probabilidad por estrella](0012-el-crowding-es-una-probabilidad-por-estrella.md) · [apoyo](0012-crowding/) | decisión | enmienda propuesta por 0039 (pendiente) |
| [0015 · El grano SBF de los globulares tiene ley de umbral propia](0015-umbral-de-textura-para-el-grano-sbf.md) · [apoyo](0015-textura/) | decisión | |
| [0016 · La rotura del núcleo se mide con Φ](0016-phi-metrica-de-veredicto-de-la-rotura-del-nucleo.md) · [apoyo](0016-rotura-nucleo/) | decisión | |
| [0017 · La ausencia manda cuando la máscara pisa un borde real](0017-la-ausencia-manda-cuando-la-mascara-pisa-un-borde-real.md) | decisión | |
| [0035 · La forma radial de los globulares sale del perfil de Trager 1995](0035-perfil-medido-de-trager-para-el-halo-de-los-globulares.md) | decisión | |
| [0039 · La fusión del blending en globulares](0039-la-fusion-del-blending-en-globulares.md) | decisión | **propuesto**: «no se puede todavía»; gana la imagen sumada, enmendaría 0012 (A) · enmendado por 0040, 0050 (congelación de `c` levantada para DR4) y 0066 (con DR4, todas las filas con G y ninguna sintética) · #596: el exceso de 4-8 r_h de M13 no es campo (F 5,2 frente a E 130,9) · #615: el déficit de 1-2 r_h no es muestreo; la regla lo da por la rama horizontal de la LF (14-17, pasa justo) y el criterio de recuento basta para 17-19; gigantes de 2-4 r_h, marginal; sin arreglo · #591 (§0 quinquies): el fondo local deja el listón de 0,1 mag y se juzga por si queda bien definido; M13 con DR4 pasa (T 0,187 %, listón 0,30 %) |
| [0040 · Un solo umbral para ver una o dos estrellas](0040-un-solo-umbral-para-ver-una-o-dos-estrellas.md) | decisión | enmienda 0039; Rayleigh también para las dobles |

## Niebla y velo de los cúmulos abiertos

| ADR | Tipo | Estado |
|---|---|---|
| [0022 · Niebla sub-`mlim` en cúmulos abiertos](0022-preregistro-niebla-sub-mlim-en-cumulos-abiertos.md) | prerregistro | |
| [0023 · La niebla se juzga con H2c, a la escala de Riccò](0023-la-niebla-se-juzga-con-h2c-a-la-escala-de-ricco.md) | prerregistro | |
| [0029 · Velo espacial por celdas](0029-preregistro-velo-espacial-por-celdas.md) | prerregistro | |

## Adquisición de Gaia

| ADR | Tipo | Estado |
|---|---|---|
| [0014 · Adquisición de Gaia por régimen de densidad](0014-adquisicion-gaia-por-regimen-de-densidad.md) | decisión | medido (#772) · derogada en parte por 0033; enmienda #691: techo 175 000 (enmienda 0033 y 0041); enmienda #703: cadena en ESA DR4 con cuenta, GAVO de relevo a los 600 s; enmienda #726: AIP DR4 delante en la cadena (criterio 5 cumplido en #772) |
| [0015 · El color de una estrella se resuelve por identidad de Gaia](0015-color-de-estrella-por-identidad-no-por-posicion.md) | decisión | |
| [0018 · Las estrellas que Gaia DR3 no trae son un catálogo aparte](0018-las-estrellas-que-gaia-dr3-no-trae-son-un-catalogo-aparte.md) | decisión | |
| [0030 · Dos ejes ortogonales para Gaia](0030-dos-ejes-gaia-preregistro-de-listones.md) · [informes](0030-dos-ejes-gaia/) | prerregistro | cerrado: NO PASA |
| [0033 · Avance de Gaia y complemento débil](0033-avance-de-gaia-y-complemento-debil.md) | decisión | enmienda #683: el Avance sigue la release del proxy (DR4); enmienda #704: umbral de la pista medido con DR4, se queda en 159 090; enmienda #747: cota por source_id sin muestreo (todas las celdas n6, radio + 0,954°); enmienda #813: umbral de la pista por coste de la sonda (retirada sin correr, decide #526) |
| [0041 · Banco del globular: qué pasa fuera de r_t](0041-banco-del-globular.md) | prerregistro y decisión | la regla de #601 da (A); el dueño amplía a 1,25 GB y elige (C); formato 2: fila de 13 B con marca 5/6p (#623) · enmendado por 0065 (DR4, 1,75 GB) y 0066 (con DR4, la cola del glow no se filtra) |
| [0042 · ARI, tercer proveedor de la sonda (ESA desde #692, DR4 y primero desde #681, ARI vuelve delante desde #697)](0042-ari-tercer-proveedor-de-la-sonda.md) | decisión | enmienda 0014; enmendado por 0065 (el banco pasa a DR4); enmienda #870: corte de ARI 6 h y GAVO en DR4 |
| [0044 · Gaia DR4 frente a DR3 en campos densos: ¿migrar?](0044-dr4-frente-a-dr3-en-campos-densos.md) | prerregistro y decisión | #680: la regla da «no migrar» (~10 % de espurias en el núcleo, casi todas mezclas); **el dueño decide migrar** (+3,6× dobles, +0,31 de completitud) |
| [0048 · Recalibrar con DR4: k, G → V y el catálogo aparte](0048-recalibrar-con-dr4-k-g-v-y-catalogo-aparte.md) | prerregistro y medida | #684: k sigue en 75 (sin potencia); G → V de DR4 en sus filas; el catálogo aparte no duplica DR4; el núcleo de M13 con DR4 supera la conservación (1,218 frente a 1,155) |
| [0049 · La forma de la completitud de Gaia en el núcleo](0049-forma-de-la-completitud-de-gaia-en-el-nucleo.md) | prerregistro y medida | #716: el ancho propio de la caída por aglomeración (ŵ = 2,2) **no se adopta**: AC1 falla en M13 (−17) y k solo (49-50) ya pasa AC1; k = 50 rompe el sesgo de #595 |
| [0050 · ¿El desvío del núcleo de M13 aparece en otros globulares densos?](0050-desvio-del-nucleo-fuera-de-muestra.md) | prerregistro y medida | #722: HST fuera de muestra (ACS GCS, 24 elegidos, 13 medibles). **M3 se desvía como M13** (+34,1 puntos en el núcleo G 16-17); se levanta la congelación de `c` del ADR 0039 para DR4; M3 es el conjunto fuera de muestra de #721 y los otros 12, sus controles negativos |
| [0051 · El k de la completitud de Gaia depende del régimen de densidad](0051-k-de-la-completitud-por-regimen.md) | prerregistro y medida | #721: k por régimen (G_reg ≤ 16,1, un parámetro k_d) **no se adopta**: el ajuste pide k̂_d = 123 > 75 (signo contrario), B 13,2, M3 sigue a +34,3 y NGC 6397 empeora; ω Cen es el que más tira de k hacia arriba (informativo) |
| [0052 · ¿DR4 cuenta dos veces la luz en M5 y NGC 6397?](0052-conservacion-dr4-en-m5-y-ngc-6397.md) | prerregistro y medida | #727: con DR4 y k = 75, **M5 no pasa** la conservación del ADR 0048 en el núcleo (1,146 frente a 1,102); NGC 6397 pasa sin potencia. Se abre la historia de `c` por release, #737 (M5, M13 y NGC 6397 como datos) |
| [0053 · La completitud `c` sabe con qué release se dibuja el campo](0053-completitud-c-por-release.md) | prerregistro y medida | #737: `c` elige k por release (cableado adoptado). El k_DR4 ajustado con M13 y NGC 6752 (56) **no se adopta**: M5 sigue contando dos veces el núcleo (1,112 frente a 1,102) y bajar k quita luz por igual en todos los anillos. k_DR4 = 75; DR3 byte a byte igual |
| [0054 · La completitud `c` con M10 (Cantat-Gaudin et al. 2023)](0054-completitud-c-con-m10.md) | prerregistro y medida | #735: `c = min(1, f_rel·min(c_campo, S(G\|M10)))` por anillo y release. **No se adopta**: la principal suspende 1, 3, 4a, 5 y 7; la variante de 1,5′, 1-4b. Caso malo suspende (6 cumplido). Límite declarado; k = 75, producción igual |
| [0065 · El banco del globular se sirve de Gaia DR4](0065-el-banco-del-globular-se-sirve-de-gaia-dr4.md) | decisión | enmienda 0041 y 0042; #843: release del proxy (DR4), campo de VB21 traducido con `dr3_neighbourhood` y presupuesto de 1,75 GB. El exceso del núcleo de M13 y M5 es el límite declarado de 0054 |
| [0066 · Un globular servido de DR4 dibuja todas sus filas con G y no inventa ninguna](0066-preregistro-los-globulares-dr4-dibujan-todas-sus-filas.md) | prerregistro y medida | enmienda 0039 y 0041; #842: luz de las filas DR4 entre la de HST, G 12-18, en NGC 6388, NGC 6441 y M54. PASA: los nueve cocientes, entre 0,894 y 1,179. 47 Tuc, ya visto, no pasaría (1,209). Aceptada por el dueño el 2026-12-27, ya en producción. Enmendada el 2026-12-31 (#846, #688): el núcleo sigue con Gaia, sin Hubble ni inventadas |
| [0055 · Arnés A/B del halo de globulares](0055-arnes-ab-del-halo-de-globulares.md) | prerregistro y medida | #779: ¿el halo sobra por extensión, amplitud o codificación? Barrido 5 cúmulos × 3 aperturas × 3 aumentos; juzga M13 y M5 a 200 y 400 mm. **Error de forma**: el glow del núcleo no cae con el aumento (sube, 4/4 parejas). La extensión no sobra (2r_p ≤ 0,70 D_cat). Ciego degenerado (3/4 pares A = B), se rehace en #780 |
| [0057 · El glow del globular se pinta como luminancia](0057-el-glow-del-globular-se-pinta-como-luminancia.md) | prerregistro y medida | #780: el glow del cúmulo se codifica como luminancia sumada al cielo (ADR 0009), así cae con la pupila de salida. Solo globulares (PS1, placas y niebla siguen la ley de contraste). **Forma arreglada 4/4**: razón D/1:D/5 del glow solo 0,14-0,18; radios y q̄ iguales a 779 |
| [0059 · El difuso con máscara se pinta como luminancia](0059-el-difuso-con-mascara-se-pinta-como-luminancia.md) | prerregistro y medida · enmendado por 0064 y 0069 | #786: la ley de luminancia de 0057 pasa a todo difuso con máscara (PS1 galaxias y nebulosas, máscara 0). Placas, niebla y velo espacial siguen la de contraste (deuda #799; niebla y velo pasan en 0064) |
| [0062 · La cola del halo sale del LIMEPY de de Boer et al. 2019](0062-la-cola-del-halo-sale-de-de-boer-donde-gaia-la-mide.md) | rechazado | #596 AC2/AC4: la cola LIMEPY de de Boer 2019 fuera de `rtie` sube el modelo de M13 en 4-8 r_h solo un 9 % (k = 1,094; hacía falta 1,220-1,400). Sin arreglo; 0035 sigue |

## Objetos difusos: fila de catálogo, textura DSO y parche

| ADR | Tipo | Estado |
|---|---|---|
| [0013 · El modelo intrínseco vive en la fila de catálogo](0013-el-modelo-intrinseco-vive-en-la-fila-de-catalogo.md) | decisión | |
| [0020 · La frontera PS1–fotometría se dibuja por dueño](0020-la-frontera-ps1-fotometria-se-dibuja-por-dueno.md) | decisión | |
| [0024 · Catálogo propio de texturas DSO (fases 1-3)](0024-preregistro-catalogo-de-texturas-dso.md) | prerregistro | |
| [0025 · El tinte de las planetarias se prerregistra](0025-preregistro-tinte-de-las-planetarias-brillantes.md) · [apoyo](0025-tinte-planetarias/) | prerregistro | |
| [0026 · El nombre de una textura sale de sus parámetros](0026-el-nombre-de-una-textura-sale-de-sus-parametros.md) | decisión | |

Parche, cielo y anclaje:

| ADR | Tipo | Estado |
|---|---|---|
| [0027 · De dónde salen el cielo y la σ de un parche](0027-preregistro-de-donde-sale-el-cielo-y-la-sigma-de-un-parche.md) | prerregistro | enmendado por 0038 |
| [0028 · El cielo de un parche se mide fuera del objeto](0028-el-cielo-de-un-parche-se-mide-fuera-del-objeto.md) | decisión | |
| [0031 · μ asumida en nebulosas de reflexión](0031-preregistro-mu-asumida-en-nebulosas-de-reflexion.md) | prerregistro | enmendado por 0045 |
| [0034 · El lado de una difusa sin borde se mide](0034-el-lado-de-una-difusa-sin-borde-se-mide.md) | decisión | |
| [0036 · El campo vecino se aleja del lado medido](0036-el-campo-vecino-se-aleja-del-lado-medido.md) | decisión | |
| [0037 · El anclaje a catálogo se mide en la apertura del objeto](0037-el-anclaje-se-mide-en-la-apertura-del-objeto.md) | decisión | enmendada por 0073 |
| [0038 · El control negativo de NGC 6888 se retira](0038-el-control-negativo-de-ngc-6888-se-retira.md) | decisión | enmienda 0027 |
| [0045 · μ asumida en regiones HII](0045-preregistro-mu-asumida-en-regiones-hii.md) | prerregistro | enmienda 0031; enmendado por 0046 |
| [0046 · El brillo de las HII sin fotometría se mide en PS1](0046-preregistro-brillo-medido-en-ps1-para-regiones-hii.md) | prerregistro (M1 saltado por el dueño, post hoc) | enmienda 0045; enmendado por 0047 |
| [0047 · El brillo de las HII sin magnitud sale de su continuo de radio](0047-preregistro-brillo-de-radio-para-regiones-hii.md) | decisión del dueño (post hoc) | enmienda 0046 |
| [0056 · Un Cl+N entra en PS1 solo si su magnitud no es luz de sus estrellas](0056-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md) | prerregistro y medida · enmendado por 0058 y 0063 | #781: **C falla (3 de 8)**, `Cl+N` sigue cerrada (AC5); NGC 1931 da f_neta 0,09 con σ_f 0,66, no medible. |
| [0058 · NGC 1931 se abre sin medir, como nebulosa aproximada](0058-ngc-1931-abre-sin-medir-como-nebulosa-aproximada.md) | prerregistro y medida · enmendado por 0059 | #798: decisión de producto de abrir NGC 1931 sin medir, con aviso. La regla de forma (3 enmiendas post-hoc) **rechaza PS1**: r_eq 0,49× IPHAS. Se aplica con IPHAS en 0059 |
| [0060 · NGC 1931 se pinta con una textura IPHAS Hα](0060-ngc-1931-se-pinta-con-una-textura-iphas.md) | prerregistro y medida · enmienda post-hoc aceptada | #800: textura generada fuera de línea (astropy descomprime RICE; http solo al generar, con SHA-256). En el runtime r_eq 21,65″ (0,984 de IPHAS); barrido en rojo en 1,35× por la letra, filo del 0058 adoptado post-hoc |
| [0061 · La capa de estrellas se rasteriza por área, no con el lienzo](0061-la-capa-de-estrellas-se-rasteriza-por-area.md) | medido · pendiente del dueño · enmienda #808 medida: falla L808-6 (coste) · segunda enmienda #808 (post hoc): cumple los diez listones, aceptada por el dueño · enmienda #810: cumple los cinco listones, aceptada por el dueño · espigas enmendadas por 0071 | #664: ΣF lineal 0,00 % con la fase subpíxel (main hasta 7,8 %); pantalla parcial (10 de 30 celdas > 2 %), que cambia la enmienda #810: huella en tienda de 2 px y listón de 0,1 mag entre fases; L551-2 verde con la banda [0,84; 1,16] de #807 (ADR 0043). Enmienda #808: las espigas y el glow dejan el lienzo; la cruz y el glow, en el vértice de píxel más cercano |
| [0063 · Brillo de la nebulosa de un Cl+N en PS1 con estrellas Gaia enmascaradas](0063-preregistro-brillo-de-la-nebulosa-de-un-cl-n-en-ps1.md) | prerregistro y medida · 2ª revisión tras medir, veredicto en pie | enmienda 0056; #785: **control positivo falla** (NGC 1952 Δ +0,92; IC 63 y NGC 6853 no medibles), negativo pasa (4 cúmulos); NGC 1931 m 11,26 σ_tot 0,50, fuera. `Cl+N` sigue cerrada (AC6). |
| [0064 · Niebla y velo espacial se pintan como luminancia](0064-preregistro-niebla-y-velo-como-luminancia.md) | prerregistro y medida · pendiente del dueño | enmienda 0059; #799: la ley de luminancia de 0059 pasa al difuso sin máscara con flujo calibrado (niebla sub-mlim, exceso del velo). Cumple L0-L3 y L4 (píxel); niebla D/5 0,60-0,69 de hoy. Placas siguen en contraste (#822) |
| [0067 · El parche de PS1 conserva en pantalla el contraste del ocular](0067-preregistro-parche-conserva-contraste-en-pantalla.md) | prerregistro y medida | #856, **no se adopta**: cumple L1, L2 y L3 en lo reservado, pero el realce de detalle deja una sombra junto a NGC 6720. Propuesta: a pupila pequeña el parche se pinta por debajo del reflejo de la pantalla (NGC 5457, 0,21 DN a 1 mm). La ley suma el reflejo de 0,01 de la propuesta de sRGB de 1996, solo al flujo del parche. Con cielo claro y pupila grande pinta menos que la servida. Las dos leyes se quedan: 0072 |
| [0068 · El parche de PS1 conserva el contraste y el realce no le hace sombra](0068-preregistro-parche-sin-sombra-del-realce.md) | prerregistro y medida | #856, **no se adopta**: cumple todo en los 14 objetos reservados menos el quemado de NGC 6543 (3,3 % a 200 mm y 7,1 % a 400; tope 2 %). Propuesta: suma el reflejo de 0,01 de la propuesta de sRGB de 1996 al flujo del parche y, con parche en el campo, el realce de detalle no toca la luz de la imagen y en el resto solo aclara |
| [0069 · El parche de PS1 conserva el contraste, y lo que no cabe en la pantalla se comprime](0069-preregistro-parche-comprimido-en-el-hueco.md) | prerregistro y medida | #856, **cumple todo** en los 20 objetos reservados; pendiente del juicio del dueño en producción: la ley del 0068 con la luz del parche comprimida en el hueco que queda hasta el blanco (Reinhard et al. 2002, ec. 3), para no quemar los compactos; el realce de detalle vuelve a aclarar la imagen y no la oscurece. A 5 mm el núcleo se apaga. Enmienda post hoc: el reflejo de 0,01 es de la propuesta de sRGB de 1996; la norma da 0,0025 |
| [0070 · El centro de una galaxia no se borra al quitar estrellas](0070-preregistro-el-centro-de-una-galaxia-no-se-borra.md) | prerregistro y medida | #869, **no concluye** (fallan el control nulo, el listón de luz y la validación con M104); radio de 4,00″ aceptado por el dueño el 2026-12-29, sin validar con galaxias nuevas: una fuente que el equipo no ve a esa distancia o menos del centro de una galaxia se queda en la imagen. Con la regla anterior fallan 37 de 60 galaxias; con 4,00″, 2 |
| [0071 · La cruz de la araña es la de la difracción](0071-la-cruz-de-la-arana-es-la-de-la-difraccion.md) | medido · enmienda post hoc medida (L882-8, dentro del disco) | #882, cumple los ocho listones, pendiente del dueño en producción: la cruz mide lo mismo en el cielo (primer mínimo a 114″) y crece con el aumento; brazo de 1 mm y secundario de 0,25 D, constantes; en pantalla es luz extensa: enmienda 0043 (P4) y 0061 (luz, largo y ancho de las espigas) |
| [0072 · El reflejo de la pantalla solo se compensa donde hace falta incluso con la pantalla de la norma](0072-el-reflejo-solo-se-compensa-donde-la-pantalla-de-la-norma-lo-pide.md) | decisión · criterio post hoc, aceptado por el dueño | #857: se compensa la capa que, con la pantalla de IEC 61966-2-1 (0,25 %), enseña a 2 o 1 mm menos del 70 % que a 5 mm. La imagen de PS1, sí; globular, niebla y velo, no. Aclara que el 0007 no prohíbe dos leyes |
| [0073 · La luz de una galaxia se ancla sin contar las estrellas que se quedan en la foto](0073-la-luz-de-la-galaxia-se-ancla-sin-sus-estrellas.md) | aceptado | enmienda 0037; enmendado por 0074 y 0077; #915: las sumas del anclaje y la escala de la mezcla se miden en una copia de la foto sin las estrellas que se quedan; solo cambia la escala. Las nebulosas no cambian. La estrella que se queda sube con la galaxia |
| [0074 · El centro de una galaxia va en su núcleo, y qué fuente lo dice](0074-preregistro-el-centro-de-una-galaxia-va-en-su-nucleo.md) | prerregistro y medida | enmienda 0073; enmendado por 0077; #924: catorce galaxias con el centro del RC3 a más de 4″ del núcleo; se acepta HyperLEDA, o NED anterior a 2016, a 2,0″ o menos de la fuente de Gaia. NO CUMPLE en todo: nueve corregidas; UGC 6132, NGC 1275 y NGC 3031 no, por el año de NED; NGC 1068 espera a su ficha; NGC 2470 y NGC 3313 parecen estrellas. Decide el dueño |
| [0075 · La central y los nudos de una planetaria no se borran](0075-preregistro-la-central-y-los-nudos-de-una-planetaria-no-se-borran.md) | medido, **falla V1, V2 y V3**; enmendado por el 0076 | #898: siguen vigentes dos cosas en las planetarias: lo que está a 4,00″ o menos del centro se queda en la imagen, y lo que se borra se rellena desde el borde hacia dentro. La regla de los nudos (`astrometric_params = 3` y `ipd_gof_harmonic_amplitude` > 0,1) se quitó: el disco de una débil borrada tapaba nudos vecinos (148 de 301 perdían más del 10 % de su luz) |
| [0076 · Una fuente débil que no destaca sobre la planetaria no se borra](0076-preregistro-una-fuente-debil-que-no-destaca-sobre-la-planetaria-no-se-borra.md) | aceptado como excepción, **post hoc**: falla U1, U2 y U3 | #898, enmienda 0075 (los nudos): dentro de una planetaria, una fuente más débil que el límite solo se borra si su pico previsto llega al 10 % de la luz que tiene alrededor. Medido una vez en once planetarias reservadas, donde muerde menos que el código anterior en todas; sin llegar a producción. Lo que falla (NGC 6445 y los huecos de NGC 7027) sigue en #938 |
| [0077 · El centro de una galaxia también puede venir de ICRF2, y NGC 2470 sale de la lista](0077-preregistro-el-centro-de-una-galaxia-tambien-puede-venir-de-icrf2.md) | prerregistro y medida | enmienda 0074, después de ver los datos y aceptada por el dueño; #924: si ni HyperLEDA ni NED cumplen, vale ICRF2 (VLBI, 2009) con los mismos 2,0″. Una galaxia con ficha en el banco DSO no se mueve sin su ficha, y la que pierda más núcleo con el centro nuevo vuelve al del RC3. NGC 2470 sale: su fuente es una estrella. NO CUMPLE en todo: UGC 6132 se mueve; NGC 1275 vuelve al RC3, porque la máscara de una estrella vecina le taparía el núcleo |

## Un ADR nuevo

1. Número: el siguiente libre mirando también `docs/adr/` raíz (hoy, 0078).
2. Primeras líneas: `Fecha:` y `Estado:`, y `Deroga:`/`Enmienda a:` si toca.
3. Si deroga o enmienda otro, añade la marca inversa en ese otro y actualiza esta tabla.
