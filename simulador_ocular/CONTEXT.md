# Contexto — Simulador óptico

Simulador de oculares (`simulador_ocular/`): cadena fotométrica, render de estrellas y difusas, adquisición y caché de Gaia/PS1/DSS.

## Escala aparente del dibujo

Lo que el ojo ve en el ocular tiene dos escalas distintas, y confundirlas es un fallo que se ve pero no se explica:

- **El cielo** (posiciones, separación de una doble, tamaño de una galaxia) va con el **campo real**: el lienzo cubre `campoReal = afov / aumentos` y las posiciones se proyectan con `SIZE / campoReal`.
- **El tamaño de una estrella** tiene dos términos, sumados en cuadratura por `BitacoraGaiaRender.radioEstrella({afov, apertura, arcmin, size})`:
  1. **El físico**, la imagen estelar de verdad: HWHM de Airy (FWHM 1,029·λ/D = `airyArcsec`/D · 1,029/1,22) ⊕ HWHM del seeing (`seeingArcsec`/2, perilla del sitio); es `radioImagenEstelar`, y su doble es la FWHM, llevado a píxeles con la escala de placa del campo. Al ser ángulos de CIELO, el aumento los agranda —las estrellas engordan— y el Airy va como 1/D —más apertura, estrellas más apretadas—.
  2. **El suelo de visibilidad**, `radioSuelo · escalaEstrellas(afov)`, que existe porque la ventana tiene ~500 px para 72-100° de campo aparente: a aumentos normales la imagen estelar real cae muy por debajo del píxel (una mag 13 de M13 a 133× son 0,23 px) y sin suelo el globular desaparece.

  A poco aumento manda el suelo; a mucho, la física. La cuadratura (y no un `max`) hace suave el paso de un régimen al otro.
- **El término FÍSICO no depende de la magnitud**: el disco lo fijan apertura, aumento y seeing, y es el mismo para todas las estrellas del campo. Quien engorda a las brillantes es el suelo (`radioSueloMag`/`radioSueloMax`, sobre el flujo absoluto `(D/200)²·10^(-0,4·g)`, con tope), y eso es **convención de atlas, no física**. Está acotado a 3,0× entre una brillante saturada y una del límite (sección 11 de `scripts/test_estrella_fisica.js`): con la escala anterior (3,8×) las brillantes salían como bolas, y ese mismo engorde era lo que se comía el hueco de los pares apretados —Almaak sumaba 5,5 px de discos contra 4,5 px de hueco—, que hoy protege aparte el recorte por `sep`. El brillo lo cuentan opacidad, glow, spikes y curva de tono, que además ensancha los núcleos saturados.
- El **glow** de las que no llegan a la magnitud límite se queda solo en el suelo aparente: representa estrellas que NO se resuelven, así que darles el tamaño físico de una resuelta sería contarlas dos veces.
- **Por qué 1/afov:** el lienzo se muestra a un diámetro ∝ `afov` (un ocular de 100° ocupa más ventana que uno de 50°: eso es tener más campo aparente). Lo que la ventana estira, la escala lo encoge, y en pantalla queda solo el aumento.
- **Invariante:** con el mismo aumento, cambiar de ocular no cambia ni el tamaño de las estrellas ni la separación de un par en pantalla; solo cuánto cielo se ve alrededor. Antes la escala usaba el campo real (`sqrt(90/arcmin)`, acotada a 2×): un Ethos de 6 mm y un AstroPhysics de 6 mm dibujaban la misma estrella 1,9× distinta, y el par se fundía con uno y se separaba con el otro. Test: `scripts/test_escala.js`.
- **Límite conocido:** la ventana deja de crecer en `AFOV_REF` (110°), así que por encima de ese campo aparente la compensación ya no es exacta. Es de la página, no de la ley.
- El **veredicto de desdoble** de una doble (`resolucionDoble`, que vive en el simulador —`bitacora-ocular.js`—, no en el render) no depende de nada de esto: es apertura (Dawes) y `aumentos · separación`. Un par de pocos segundos de arco cae por debajo del píxel en pantalla, así que en los pares justos el que dice si se resuelve es el veredicto, no la imagen.

## Estrellas que Gaia DR3 no trae

Gaia DR3 **satura por arriba**: por encima de G≈3 el detector no mide y esas estrellas no tienen fila en el catálogo. Vega, Arturo y Rigel faltan; la primaria de Almaak (γ And A, V 2,3 pero G ≈ 1,5 por ser gigante K3 muy roja) también, así que el Canvas-2D dibujaba una sola estrella —la compañera, G 4,86— mientras el veredicto de desdoble decía «se resuelve». Los dos tenían razón: no hablaban del mismo par. El agujero es **instrumental** —saturación y *gating*—, no falta de tiempo de integración: **no** hay que dar por hecho que DR4 lo cierre.

- **No es un caso especial de las dobles, es una fuente de datos.** `simulador_ocular/resources/js/estrellas-brillantes-datos.js` (`window.BITACORA_ESTRELLAS_BRILLANTES`) es un **catálogo hermano de Gaia** que contiene *solo* lo que Gaia no trae: 108 filas, ~10 KB, generadas *offline* por `scripts/gen_hipparcos.py`. `dibujar()` concatena las dos listas y pinta. No hay precedencia que arbitrar en el render porque no hay solapamiento: el cruce ya se resolvió en el generador. Al ser fuente y no dibujo, sirve a cualquier campo —doble o no— y arregla de paso `renderPlaca()`, el render del formulario de registro.
- **Solo el dibujo de estrellas.** La costura es `dibujar()`, no `consultar()`: `consultar()` alimenta también la capa difusa, de donde sale su función de luminosidad, y meterle estrellas de otro catálogo rompería esa ley. Las capas difusas siguen recibiendo la muestra de Gaia tal cual. Si el fichero no carga, el `|| []` deja el campo como estaba: un fallo de red no deja al observador sin cielo.
- **«Falta» significa vacío, no débil.** El generador cruza en local —Hipparcos Hp<9 propagado de J1991.25 a 2016.0 con su movimiento propio, `cKDTree` sobre la esfera unidad, radio 2″, contra Gaia G<10,5— y da por ausente a la que no tiene *ninguna* fuente dentro de ese radio. Criterio binario, sin perilla de magnitud que calibrar. Medido: **89 ausentes de 78 348**, el 0,1 %, con acantilado en G≈3 (72 de las 89 están a Hp<3). La tabla `gaiadr3.hipparcos2_best_neighbour` **no** se usa: su incompletitud hacía creer que faltaba el 16 %.
- **Cada fila declara su `origen`**, y con él lo fiable que es: `'medida'` (88 filas, astrometría propia de Hipparcos), `'derivada'` (18, compañera colocada a un ángulo medido del WDS o de Hipparcos) o `'asumida'` (2, compañera colocada al ángulo por defecto de 55° porque nadie publica el suyo). Solo ese último escalón se le confiesa al observador, con la insignia de fidelidad de la ficha (`INSIGNIA_ASUMIDA` en `bitacora-ocular.js`, texto del usuario, no generado): si el aviso saliera también con un ángulo medido, dejaría de significar algo.
- **El generador abre los sistemas en componentes.** Hipparcos publica una fila por sistema cerrado; el render dibuja estrellas, no sistemas. En la separación manda la `sep` del catálogo de dobles: la `rho` de Hipparcos solo se acepta si `|rho − sep| ≤ máx(0,3″, 15 %·sep)` —fuera de esa banda describe **otro** par: ζ UMa da 715,5″ en el catálogo contra 14,43″ en Hipparcos—. En el ángulo manda el `pa` del WDS sobre el `theta` de Hipparcos.
- **Ninguna doble gana una componente de más.** La compañera solo se escribe si el par, mirando Gaia *más* las filas de ausencia, no reúne ya sus dos componentes; y nunca si hay una fuente a menos de 2″ de su posición prevista. El recuento usa un círculo de `máx(3″, 1,5·sep, 25″)`: el suelo de 25″ cubre que el catálogo de dobles es J2000 con la AR redondeada a segundos enteros de tiempo (±7,5″·cos δ) mientras que Gaia y estas filas están en 2016.0. Ese suelo vive **en el generador**; en el render ya no hay ninguno.
- **Magnitud G y color BP−RP por relaciones publicadas**, no ajustadas a ojo: tablas 5.7/5.8 de la documentación de Gaia EDR3 con pivote V−I (Riello et al. 2021). Residuo medido: G con mediana +0,007 y σ 0,023. Usar V como si fuera G —lo que hacía el código viejo— daba mediana +0,125 y un 46,8 % de estrellas desviadas más de 0,2 mag. El sesgo de −0,037 en BP−RP se deja sin corregir a propósito. Sin fotometría no hay color: `null`, nunca inventado.
- **Ganancia medida: 24 pares ganan su segunda componente** (recuento de `scripts/test_hipparcos.py`). Mirando solo el tramo brillante: de los 44 pares con `mag1 < 4`, `sep` y `mag2`, 18 están incompletos en Gaia DR3 y **12 los cierra este catálogo**. Los 6 que quedan no son de saturación: tres son pares de sep ≤0,2″ que Gaia no resuelve, uno tiene la compañera por debajo de `G<10,5`, y en otro el `pa` publicado está caduco.
- **Derogado (issue #134):** `BitacoraGaiaRender.parDoble()` y su suelo de 25″ en el render **ya no existen**, ni tampoco `scripts/test_par_doble.js`; sus invariantes viven ahora en `scripts/test_hipparcos.py`. La regla que sintetizaba la componente que faltaba en tiempo de dibujo —PA asumido de 55° por defecto, magnitud visual usada como si fuera G, blanco sin tipo espectral— queda derogada entera. `test_almaak_doble.js` se conserva: prueba el render (dos núcleos, separación en píxeles), no `parDoble`.
- **Trampa:** `+null` es `0`, y como magnitud sería una estrella falsa deslumbrante; por eso los datos del catálogo entran por `numONulo`.
- **Trabajo futuro apuntado, no hecho — «D4: sistemas múltiples».** La regla de la separación descarta a propósito la componente interna que Hipparcos sí conoce en ζ UMa y ε Lyr. Y el `theta` de Hipparcos es de época 1991,25, caduco para los pares de órbita rápida (Cástor, σ Ori, δ Gem, Mekbuda): mejor que 55° inventados, no verdad.
- Decisiones: `simulador_ocular/docs/adr/0018-las-estrellas-que-gaia-dr3-no-trae-son-un-catalogo-aparte.md`. Historia y medidas: `simulador_ocular/docs/especificaciones/suplemento_hipparcos_objetivo.md` (D3, cerrado). Tests: `scripts/test_hipparcos.py` y `scripts/test_estrellas_brillantes.js`.

### Dónde se elige una doble

No hay pestaña «Estrellas dobles». El catálogo vive dentro del buscador de **«Cualquier objeto»** (`catalogoLibre`), con las galaxias, las nebulosas y los cúmulos abiertos y globulares. La ficha (mag A/B, separación, insignias de catálogo, veredicto de desdoble) se dispara con `objetoSel.doble`, no con la pestaña, así que sobrevive al cambio.

**Derogado:** el render ya no recibe `sep` en las opciones de `capaEstrellas`, así que el recorte del suelo de visibilidad por `margenSuelo` **no actúa nunca en el simulador**: las dos componentes de una doble se dibujan con el mismo suelo que cualquier otra estrella del campo. Era lo que hacía que Achird A cayera de 10,08 px a 0,76 px a 133×, y esa era la diferencia de aspecto entre la pestaña de dobles y «Cualquier objeto». `radioEstrella` sigue aceptando `sep` (lo ejercitan `scripts/test_estrella_fisica.js` y `scripts/test_lienzo_invariante.js`); lo que no hay es quien se lo pase.

## Vista de Gaia (`vistaGaia`)

El pipeline completo del modo Canvas-2D — fondo → consulta de Gaia → velo del campo denso → magnitud límite → cúmulo → capa de estrellas → pintado fotométrico → capa de galaxias — detrás de una sola entrada: `BitacoraGaiaRender.vistaGaia(ctx, opts)`. El ORDEN de la cadena es del módulo; los dos llamadores (el simulador de oculares y `render()`, el envoltorio que usa el generador de imagen del formulario) pasan datos y reciben resultado, sin conocer la secuencia.

- **Interfaz:** campos planos (el idioma de `magLimite`/`nivelFondo`): equipo (`apertura`, `aumentos`, `transmision|optica`, `arana`, `pupilaSalida`, `pupilaOjo`, `afov`), cielo (`sqm`), campo (`ra`, `dec`, `arcmin`, `size`) y objeto (`carbono`/`carbonoMag`, `cumulo` —la ficha física del catálogo, como DATO—, `catalogo` difuso, `conGlow`, `vivo`). Devuelve `{estrellas, estrellasDibujo, mlim, fondo, avisoCampo, galaxias}`.
- **Dos ritmos, un dato:** `galaxias` es LA PROMESA de la capa PS1 (`{aviso}`, nunca rechaza). El formulario la espera (la imagen que sube debe llevar la galaxia); el simulador pinta estrellas ya y engancha el aviso cuando llegue.
- **Cancelar no es un error:** con `vivo()` falso resuelve `{cancelada: true}` sin volver a tocar el ctx. El RECHAZO de la promesa significa «Gaia no responde» y en el simulador dispara el respaldo DSS.
- **Los avisos los redacta el módulo** (`avisoCampo`: catálogo agotado / resplandor de fondo): fuente única de texto; cada pantalla decide dónde pintarlos y con qué prioridad.
- **Dependencias implícitas documentadas:** los catálogos cargados por `<script defer>` en ambas páginas — `BITACORA_ESTRELLAS_BRILLANTES` (lo concatena `dibujar()`) y `BITACORA_GALAXIAS`/`BITACORA_NEBULOSAS` (catálogo difuso por defecto).
- **Pintado progresivo con el Avance (`alAvance`, #519, ADR 0033 punto 5):** con el manifiesto del Avance publicado, `consultar()` pide **a la vez** las celdas que tocan el cono y el **complemento débil** (`desde=15`), y resuelve el **conjunto completo** (Avance ∪ complemento). Mientras falta el complemento, `vistaGaia` pinta la **vista provisional** (las filas del Avance recortadas al cono que de verdad consulta el proxy, ya cuantizado) y llama al callback opcional `alAvance(r)` con `r.provisional`. El simulador deja entonces el aviso centrado pero transparente y más tenue (`.cargando.provisional`), «cargando estrellas», para que se vea el campo detrás. Si el campo es denso y ya hay aviso de pendiente, ese aviso manda.
  - **Regla de sustitución:** la provisional es **solo estrellas**: sin capa difusa (ni niebla, ni cúmulo, ni galaxias), sin velo y con la `magLimite` **del equipo**, que no se deriva del Avance. La **completa** repinta el lienzo **entero** y la sustituye. La promesa sigue significando «vista completa». Solo la completa entra en `consultar()` (su caché y lo que resuelve) y en la física; el Avance solo no pasa nunca. Durante un pendiente (202) la provisional se queda a la vista.
  - **Vista superada:** con `vivo()` falso no pinta ni la provisional ni la completa. Las **celdas** se cachean en `window` (`cacheAvance`, ~2000 en memoria, un `ArrayBuffer` por celda) y se comparten entre vistas con la misma cuenta de usuarios (`unirse`): solo se aborta una celda cuando no la espera nadie.
  - **Respaldo:** sin manifiesto, o si una celda da 404, falla la red o llega ilegible, se descarta el complemento y se pide **sin `desde`**, como antes, y sin ningún error visible. También va sin Avance cuando la profundidad pedida no pasa de G 15, porque el complemento saldría vacío, y cuando el complemento llega de **otra release** que el Avance (#683): el `release` de la respuesta frente al del manifiesto (sin él, `dr3`). Caso 15 de `test_vista_gaia.js`.
  - **Sin `alAvance`** todo sigue igual: la promesa resuelve la completa. Como la unión vive en `consultar()`, el precalentado del formulario pide la **misma** clave, `desde` incluido.
  - **Formulario (#529):** `render()` también acepta `alAvance` y lo reenvía a `vistaGaia`. El modal «Imagen del simulador» vuelca la provisional al círculo con el aviso centrado y tenue (`.sim-gen-spin.provisional`). «Usar» sigue desactivado hasta la completa: su promesa espera además la capa de galaxias, y es la única imagen que se sube, idéntica píxel a píxel a la de sin `alAvance`. `renderPlaca` (DSS) no tiene provisional. Tests: caso 14 de `test_vista_gaia.js` y `scripts/test_avance_registro.js`.
- **Test de contrato:** `scripts/test_vista_gaia.js` — entra por la interfaz (fetch de mentira, ctx falso), y debe sobrevivir a cualquier refactor interno del pipeline. Los casos 7-13 cubren el Avance con un servidor de mentira (manifiesto, celdas y proxy con y sin `desde`).
- _Evitar_: «escena» (ocupado por la escena difusa de PS1), «pipeline del render» sin nombre.

## Petición de vista (`BitacoraPeticionVista`)

Dueña ÚNICA de la frescura de una vista (`simulador_ocular/resources/js/bitacora-peticion-vista.js`): cuál es la petición actual, qué se aborta al quedar superada, cuánto espera una placa y en qué orden salen las peticiones. `bitacora-ocular.js` solo pinta lo que devuelve; no lleva contador de generación ni `AbortController` propios.

- **Interfaz:** `crear().nueva()` devuelve una petición (`vivo()`, `signal`, `gaia()`, `placa()`, `lanzar({gaia, placas})`); `clasificar(err)` dice `'cancelada' | 'red' | 'codigo'`. Una `nueva()` deja la anterior superada: `vivo()` es falso al instante.
- **Gaia sale a la vez que la placa** (HiPS y DSS): `lanzar` pide Gaia primero y las placas a continuación, en el mismo turno. La superposición espera a las dos, pero ya no se suman las latencias (la placa DSS tarda ~13 s en SkyView).
- **Abortar lo superado, sin tumbar lo compartido:** la consulta de Gaia y el parche PS1 de cache son peticiones compartidas entre vistas. Cada una lleva una cuenta de usuarios (`BitacoraGaiaRender.unirse`): el `fetch` solo se aborta cuando el último usuario con `signal` se va, y quien se une SIN `signal` (el precalentado del formulario) la hace inabortable. El aborto de la vista superada se aplaza un turno para que la nueva se una a lo que ya vuela (cambiar de pupila o de SQM no cambia la consulta de Gaia).
- **El trabajo de CPU del parche PS1 no empieza** para una vista superada: `ps1ParcheDeGalaxia` mira `vivo()` justo después de la descarga, antes de la máscara, el relleno y el anclaje.
- **La placa tiene timeout** (`PLACA_TIMEOUT_MS`, 60 s como Gaia): vencer, cancelar y fallar resuelven `null`, que para quien llama es una placa caída (el respaldo del ESO, el aviso).
- **Cancelar no es un fallo de red:** el error de Gaia cancelado sale con `cancelada` y sin `falloRed`, y no se reintenta.
- **Sin precalentado del simulador:** el del arranque salía antes de que llegase el catálogo, con 60′ y mag 17 por defecto, y casi nunca acertaba la clave real; con Gaia saliendo a la vez que la placa no tiene nada que adivinar. El del formulario de registro (`BitacoraGaiaRender.precalentar`) sigue como estaba.
- **`vistaGaia` no cambia de contrato:** solo acepta un `signal` opcional, que reenvía a la consulta y al parche; sin él nada se aborta.
- **Test:** `scripts/test_peticion_vista.js`, con `fetch` e `Image` inyectados, sin red.

## Desplazamiento del campo

**Centro del campo** es el par `ra`/`dec` que se le pasa al render, y no tiene por qué ser el del objeto: el observador encuadra un campo rico poniendo el centro a medio camino entre dos objetos, o sacando del campo la estrella que deslumbra. **Desplazamiento del campo** es lo que separa ese centro del objeto elegido, contado en **pasos** enteros.

- **Un paso = 10 % del campo real DIBUJADO.** El `arcmin` que come el render, no el que pide el ocular: en la placa del DSS viene recortado a 3° (2° si entra el ESO de respaldo) y el paso tiene que valer lo que se ve. `Δ = 0,10 · arcmin / 60` grados.
- **El paso de RA se divide por `cos(dec)`** porque el paso vale lo mismo EN CIELO en los dos ejes: los meridianos se juntan hacia el polo y sin esa división el 10 % se encogería con la declinación. El coseno es el de la declinación DE PARTIDA, así que un clic en diagonal mueve en RA lo mismo que un clic al este puro desde el mismo centro.
- **Fuente única:** `BitacoraGaiaRender.centroDesplazado({ra, dec, arcmin, pasoX, pasoY})`. Quien llama guarda los pasos ACUMULADOS y pide el centro de una sola vez desde el original; encadenar llamadas sobre el centro ya movido haría que el encuadre dependiera del orden de los clics. Hermanos del mismo idioma: `rotuloDesplazamiento` (el rótulo «desplazado 0,3° E, 0,1° N») y `marcaBorde` (dónde quedó el objeto cuando sale del campo).
- **Vive en los LLAMADORES, no en `vistaGaia`.** El motor de render ya recibía `ra`/`dec`: un campo desplazado es otro centro, no otro motor, y por eso no se tocan ni `vistaGaia` ni `renderPlaca` ni las dos armadoras de URL que también reciben el centro (`urlPlaca` en el render, `urlHips` dentro de `bitacora-ocular.js`). El estado de los pasos y el tope (±2 campos por eje, 20 pasos, que solo acota el número de consultas) son de `bitacora-ocular.js` y de `bitacora-formulario.js`.
- **Orientación en pantalla: Este a la IZQUIERDA, Norte arriba** (`resources/js/bitacora-gaia-render.js:1053`, la proyección resta la RA). `pasoX` cuenta hacia RA creciente —el Este— y `pasoY` hacia el norte.
- **Por qué los botones dicen N/S/E/O y no llevan triángulos:** «flecha arriba» tiene doble lectura (¿muevo el campo o empujo el cielo?) y además el Este a la izquierda contradice el reflejo de pantalla. «Llévame al norte» no se puede leer de dos maneras, y el observador piensa en cielo.
- _Evitar_: «desplazamiento» a secas cuando se habla del movimiento propio de una estrella, y «paso» para el píxel (eso es la escala de placa).

## Cadena de la placa (luma → flujo)

Cómo una placa fotográfica (DSS o PanSTARRS) se convierte en el **flujo de objeto por píxel** que come `pintarFot`. Es el otro motor que produce un `Fobj`, en paralelo a las capas difusas sintéticas del Canvas-2D.

- **Fuente única:** `resources/js/bitacora-gaia-render.js`, en tres pasos: `fusionarPlacas(profunda, corta)` (fusión HDR por mínimos cuadrados de la DSS2-red profunda con la DSS1 corta, que conserva los núcleos sin quemar), `repararNucleos(v, size)` = `rellenarNucleo(v, desenfocar(v,4,size))` (el agujero negro que PanSTARRS deja en el centro de una estrella brillante) y `flujoDePlaca(v, esHips)` (luma 0-255 → brillo superficial entre `SB_OBJ_MIN` y `SB_OBJ_MAX` → flujo).
- **Consumidores:** el **simulador de oculares**, que conserva su orquestación (avisos, respaldo a `<img>` si el navegador bloquea los píxeles, superposición de Gaia), y el **formulario de registro**, que entra por `renderPlaca(canvas, opts)`: el gemelo fotográfico de `render()` —misma vista, misma fotometría— que pide las dos placas, las fusiona, las pinta y realza encima las estrellas brillantes de Gaia. La URL del proxy la arma `urlPlaca()`, fuente única de los dos (test: `scripts/test_url_placa.js`): las coordenadas van en sexagesimal llano porque el validador de `dss-proxy.php` no admite ni «h» ni «°», y el campo se acota por fuente con `ladoPlaca(arcmin, fuente)`: **3°** en SkyView y **2°** en el ESO (#383). SkyView une las placas en su servidor y a 3° da cielo limpio (a 4° ya se ve la costura); el ESO, que solo es el respaldo, devuelve HTML de error por encima de 120′. El tope de SkyView vive en una sola constante del módulo (`dssMaxArcmin`); el proxy repite los dos topes del lado del servidor. A 3° la placa sigue saliendo a 1200 px (9″/px frente a 6″/px a 2°): subir el lienzo cuesta memoria con el cuadrado del lado.
- **Por qué dos fuentes en el registro:** el catálogo dibujado gana en cúmulos y dobles; la placa gana en nebulosidad y, sobre todo, en las **nebulosas oscuras** (los Barnard), que son ausencia de estrellas sobre fondo rico y un catálogo de puntos no puede contar. El observador elige en el modal y compara antes de decidir.
- **No es fotometría calibrada:** mapeo heurístico con parámetros puestos a ojo, y están para tocarlos. Lo que el test fija son los **invariantes**: más luma nunca es menos flujo, un píxel apagado no inventa luz (flujo 0), la escala es logarítmica en magnitudes, la fusión nunca oscurece lo que la placa profunda ya registró, y una fusión que no cuadra (pocos píxeles en común o pendiente no positiva) devuelve **la placa profunda tal cual** en vez de una recta inventada.
- **La regla se prueba aparte del desenfoque:** `rellenarNucleo` recibe el entorno ya calculado, porque lo que se comprueba es el umbral, no el kernel (filtro nativo del canvas, necesita DOM). Test: `scripts/test_placa.js`.

## PS1 (la capa difusa desde imagen)

En este repo **«PS1» nombra la ley, no el sondeo**: la capa que convierte una imagen real del
cielo en luz difusa visible —parche, PSF, quitar estrellas, perfil, fusión imagen/modelo,
anclaje al catálogo, opacidad—. Que su único proveedor de imagen hoy sea Pan-STARRS 1 es un
detalle de adquisición, no la definición.

- **Fuente única:** `resources/js/bitacora-ps1.js`, global `window.BitacoraPS1`; las funciones
  conservan el prefijo `ps1*` y la calibración vive en `BitacoraPS1.cfg`.
- **Frontera:** es la otra ley del render, con dueño propio frente a la
  [[cadena fotométrica]]. PS1 usa la fotometría; `vistaGaia` usa PS1 (`ps1MagConsulta`,
  `ps1CapaGalaxias`). El ciclo es de llamada, no de carga, con la forma de
  `bitacora-cumulos.js:92-93`. Decidido en ADR 0020.
- **No confundir con la [[cadena de la placa]]:** aquella convierte una placa (DSS o PanSTARRS)
  en `Fobj` para pintar el campo entero; ésta reconstruye un objeto extenso concreto y
  apunta su luz aparte ([[luz del parche]]). Las dos son imagen de sondeo y viven a distinto lado del muro.
- **Luz del parche (`cielo.difusoParche`):** la parte del flujo difuso de cada píxel que viene de la
  imagen de PS1, con su rampa de opacidad ya aplicada. `pintarFot` la pinta aparte del resto: ni
  otro umbral ni realce perceptual, y conserva en pantalla su contraste con el cielo (ADR 0069).
  Dura un render. _Evitar_: «máscara» (es una luz, no una marca).
- _Evitar_: «PS1» como sinónimo de Pan-STARRS 1 a secas cuando se habla de código; para el
  sondeo, decir «Pan-STARRS 1» o «PanSTARRS».


## Textura DSO

La imagen de un objeto difuso **como dato del proyecto**: un PNG de 16 bits en gris con la
codificación `asinh16` y su sidecar JSON, generados offline y servidos desde
`uploads/bitacora/dso/`. Es una **fuente** del parche, no una capa nueva del render.

- **Fuente única:** la ley de codificación, en `resources/js/bitacora-png16.js`
  (`window.BitacoraPNG16`), compartida por el generador (`scripts/gen_dso_texturas.js`) y el
  navegador; el manifiesto, en `dso-texturas-datos.js` (`window.BITACORA_DSO_TEXTURAS`),
  generado. Quién elige la fuente: `ps1FuenteParche`.
- **Consumidores:** en producción, `ps1LeerTextura` —**la única que decodifica**, en
  cualquier camino y también en los tests— y las dos páginas que cargan
  `bitacora-png16.js` y `dso-texturas-datos.js` antes de `bitacora-ps1.js`
  (`ocular-wordpress.html` y `registro/registrar-observacion-wordpress.html`). Fuera
  de producción, los guardianes montan parche por esa misma función desde
  `scripts/fixtures/dso/` (golden difuso, `test_fuente_parche`, `test_sin_red_dso`),
  y hay quien abre los ficheros por su cuenta para auditarlos, no para pintar:
  `test_dso_texturas` cuadra los sidecar con el manifiesto y llama a `BitacoraPNG16`
  directamente sobre lo escrito, y `harness_l1_coste.html` los sirve para
  cronometrarlos. La regla no es «solo tres los leen»: es que **en el camino del
  render solo `ps1LeerTextura` los convierte en parche**, y quien decodifica lo hace
  siempre con la ley de `bitacora-png16.js`, nunca con una copia suya.
- **Resolución por objeto (regla C):** el tamaño del parche lo decide el objeto, no una
  constante: `ps1SalidaParche(lado) = clamp(ceil(lado·60/0,5), 128, 2048)` px, a 0,5″/px
  —Nyquist del seeing de 1,1″ del stack, no su píxel nativo de 0,25″— y con el tope a
  2048 px, que tocan los objetos de ≥ 17,07′. Arregla los dos extremos a la vez: los
  pequeños dejaban de pedir píxeles interpolados y los grandes dejan de tener la PSF del
  telescopio por debajo del píxel. `salida` entra en `version()` (ADR 0026), así que
  cambiar la regla **republica el banco entero**. _Evitar_: «`PS1.salida`» como el tamaño
  del parche; es la constante de la fase 1 y ya no manda.
- **Lado medido (ADR 0034):** en una difusa sin borde real (HII, EmN, RfN) el lado del
  parche no sale de r_e. El generador sube una escalera determinista (×1,5, tope 20′)
  hasta que el **marco llega al cielo**: cada cuadrado del marco del 6 % queda bajo
  `cielo + kRuido·σ` del campo vecino. Sin eso, el recorte corta nebulosa con peso 1 y en
  pantalla sale un **canto recto** (M78, `scripts/test_costura_parches.js`). El lado con
  que se pinta lo dice el manifiesto (columna 7, `ps1LadoDeFila`), no el catálogo.
  - El campo vecino se coloca según el **lado publicado** (el que eligió la escalera),
    con el recorte del lado de catálogo (ADR 0036). Si el lado crece, el vecino se aleja
    y la escalera se rejuzga desde ahí, hasta punto fijo; nunca baja. `marco.ladoVecino`
    dice dónde quedó; si el vecino alejado no vale, el peldaño lleva motivo
    `vecino-alejado-*` y se publica la ronda anterior.
  - Un parche medido que contiene el centro de otra difusa sin borde la deja como
    `cubierta`: no pinta (su luz va dentro del dueño, con el brillo de ese) y lo avisa.
  - _Evitar_: «tesela» o «tile» para el parche, y «solape» para la cobertura (los
    cuadrados del caso M78 casi no se solapaban: eran cantos libres).
- **Invariante:** lo que devuelve `ps1LeerTextura` es indistinguible en forma de lo que
  devuelve `parseFITS`. Nada aguas abajo de esa frontera —`ps1AnclarACatalogo`, la mezcla,
  `ps1PsfParche`, H2c, `pintarFot`— puede saber de dónde vino el parche.
- **El cielo medido fuera del objeto (`vecino`)** es la única excepción a ese invariante, y
  es un DATO, no un origen: el sidecar publica el cielo y la σ de un segundo recorte
  apuntado fuera del objeto (#285, ADR 0028) y `ps1LeerTextura` los entrega como
  `cieloVecino`/`sigmaVecino`, que es de donde `ps1AnclarACatalogo` saca su suelo. Van los
  dos o no va ninguno; un parche que llega sin ellos —el del proxy, o una textura anterior
  a la republicación del banco— se rige por el marco del 6 % (`ps1Cielo`, `ps1SigmaCielo`),
  que sigue siendo la ley del régimen mixto y no una copia de aquella. Un campo vecino que
  no valió deja su `motivo` en el sidecar (`sin-cobertura`, `vecina-dentro`, `otra-escala`,
  `celda-perdida`, `descarga-fallida`) y NO publica cielo. Quién tiene cielo y quién no lo
  decide `ps1CieloDeSidecar` y solo ella: la lee el runtime al montar el parche y el informe
  del generador al listar, que si no acabaría listando menos de lo que la pantalla marca.
  Su comodín `sin-medir` nombra el sidecar que trae `vecino` sin motivo y sin los dos
  números —medio par no es una medida—: no debería existir, y por eso se nombra. Ese objeto **queda marcado**
  (#287): `ps1LeerTextura` deja el motivo en `notas.cieloMotivo` —otra nota que
  `notas.motivo`, que significa «no hay imagen»— y la capa lo convierte en aviso, porque
  pintar con el marco es pintar con un cielo que nadie midió. Una textura anterior a #285,
  sin `vecino` ninguno, no se marca: ahí no falló nada, es el régimen mixto.
- **La ausencia es un dato:** un objeto sin textura tiene igualmente su fila en el manifiesto,
  con `modelo = "fila"` y el motivo (`sur`, `no-cabe`, `sin-cobertura`, `pisada`,
  `ausencia-excesiva`, `celda-perdida`). No estar en el manifiesto es otra cosa: el catálogo
  va por delante de la generación y ese objeto se pide al proxy mientras `cfg.proxyRespaldo`
  siga encendido.
- **Media textura no se publica:** si al mosaico de PS1 le falta una skycell tras el
  reintento, el objeto sale con motivo `celda-perdida` en vez de con una imagen agujereada
  (#259). Es el único motivo que NO cierra el objeto —es una avería de red, no una propiedad
  del cielo— y la generación siguiente lo vuelve a pedir.
- **El nombre de una textura sale de sus parámetros, no de sus píxeles (ADR 0026).** Es lo que
  hace reanudable la tirada del banco —`yaResuelto` decide antes de pedir nada— y lo que
  obliga a que republicar una textura corregida pase por cambiarle el nombre a mano (subir
  `GENERADOR`). Lo que impide que el contenido cambie bajo un nombre fijo no es el hash: es
  la puerta de `celda-perdida`.
- **El aviso lee el manifiesto, no el resultado de una petición:** el motivo de la fila del
  objeto apuntado es el que se le enseña al observador (`ps1TextoAviso`), y por eso los del
  sur y los que no caben —de los que la capa ni siquiera pide parche— tienen causa. La
  frontera añade los suyos, que el manifiesto no puede saber: `sin-textura` (fila que falta),
  `sidecar` y los diez de `BitacoraPNG16.MOTIVOS`; todos dicen que la imagen no se pudo leer.
  «El servicio de imágenes no responde» es EXCLUSIVO del respaldo al proxy: ningún motivo
  del manifiesto puede acabar diciéndolo.
- **`asinh16` es una codificación, no una ley de display:** se deshace entera antes de
  `ps1Cielo`; el único valor con significado propio es el 0, ausencia (los NaN del stack).
  Quién decide qué es ausencia sigue siendo `ps1AnclarACatalogo` con su `kAusencia`.
- _Evitar_: «asset», «sprite» o «imagen maestra» sin calificar; y «textura» para la placa del
  campo entero, que es la [[cadena de la placa]].

## Adquisición de Gaia por celdas

Vocabulario del estudio de la capa de adquisición y caché de Gaia DR3 para campo arbitrario (ver `especificacion_optimizacion_gaia.md` y ADR 0030, dos ejes de Gaia). El estudio se cerró con veredicto NO PASA en sus dos ejes (informes en `simulador_ocular/docs/adr/0030-dos-ejes-gaia/`): nada de esto llegó a producción como adquisición en tiempo de petición; el vocabulario se conserva porque nombra los conceptos con los que se midió. La **celda** y el **histograma de profundidad** vuelven con el Avance de Gaia (ADR 0033), generado *offline*.

- **Celda:** unidad de caché espacial del cielo, independiente del telescopio, ocular, aumento y objeto observado. Identificada por `(catálogo, nivel, ipix)` HEALPix nested. La semántica «las N más brillantes» pertenece al **campo**, no a la celda: la celda solo contiene «todas las estrellas hasta su Gmax». _Evitar_: tesela, tile, región.
- **Profundidad monotónica:** el Gmax de una celda es **estado**, no parte de la clave: registra la profundidad más honda jamás pedida y solo crece (una re-consulta más honda reemplaza la entrada por su superconjunto). Evita la explosión `celda × magnitud`.
- **Histograma de profundidad:** cuenta acumulada de estrellas por escalón de magnitud (0,5 mag) de una región, obtenida sin ordenar. Sirve para elegir el Gmax mínimo que garantiza superconjunto de las 40 000 más brillantes: la corrección es estructural, no estadística.
- **Los tres regímenes de acceso:** **frío absoluto** (ninguna celda del campo en caché), **parcialmente caliente** (algunas) y **completamente caliente** (todas: coste ≈ reconstrucción local, sin red). Un coste de adquisición se juzga siempre diciendo en cuál de los tres se midió.
- **Reutilización:** fracción de filas de un campo servidas desde caché. No es propiedad del teselado: es propiedad del teselado **dado un patrón de acceso**, así que solo tiene sentido citada junto a su carga (observador de objetos, explorador libre o multiusuario).

## Adquisición de Gaia por régimen de densidad

Estrategia de producción del proxy (`gaia_proxy.php`, ADR 0014): qué consulta se lanza depende del volumen real del campo, no de su posición.

- **Límite físico vs computacional:** el límite **físico** de adquisición es el `mag` que manda el cliente (`magConsultaGaia`: equipo, aumentos, cielo, cola de glow y margen). El `TOP 40000` y el techo de la sonda son límites **computacionales**: protegen transferencia y servidor, no forman parte del modelo de observación y no deben usarse como constantes físicas.
- **Sonda:** consulta sin `ORDER BY` con `TOP` y `MAXREC` en el techo computacional (175 000: por debajo de 199 999, donde ARI deja de responder; #691). Si no toca el techo, la respuesta es el conjunto **completo** hasta el `mag` físico: campo **no denso**, se sirve sin truncamiento y sin pagar la ordenación (el coste dominante medido del TAP). Proveedores, en este orden: ARI y ESA (DR4, cada uno con su plazo de 40 s), GAVO y CDS (DR3). El 500 de plazo («timed out») de GAVO corta el failover y manda a la cadena: CDS tampoco terminaría. La segura y el fondo siguen sin ESA ni ARI, en DR3 (ADR 0042, enmiendas #692, #681 y #697); la cadena va a AIP DR4, con **relevo** a ESA DR4 si hay cuenta y luego a GAVO (ADR 0014, enmiendas #703 y #726).
- **Campo denso:** la sonda toca techo; se repliega a la consulta segura `ORDER BY + TOP 40000` (si hay que truncar, cae lo más débil). Un truncamiento sin `ORDER BY` sería arbitrario y podría perder estrellas brillantes. Con Avance, el `TOP 40000` se aplica al complemento débil: las estrellas individuales son el Avance más esas 40 000, y el corte del velo lo sigue poniendo el `TOP`, nunca la frontera G = 15.
- **Pista de densidad:** predicción del régimen de un campo *antes* de consultar, leída de un mapa HEALPix de recuentos de Gaia por celda (no de la latitud galáctica: a igual *b* la densidad varía un orden de magnitud por el polvo). Cada celda cuenta por la fracción de su área dentro del cono (sumar celdas enteras sobreestimaba hasta ×18,7). Es solo una pista: sirve para saltarse pasos que seguro que fallan, pero el régimen lo sigue decidiendo el volumen real que devuelve el TAP. Si la pista se equivoca, se pierde tiempo, nunca estrellas. _Evitar_: frontera, zona densa, bulbo (como regla). ADR 0033.
- **Salvaguarda de la pista:** regla de la cadena asíncrona que trae entero, sin corte ni velo, un campo cuyo histograma queda por debajo del techo de la sonda. Es lo que hace que una pista de densidad errónea cueste tiempo y nunca estrellas, sea cual sea la calidad de la estimación. #517, ADR 0033.
- **Avance de Gaia:** subconjunto local de Gaia hasta G < 15, de la misma release que el complemento débil (DR4 desde #683; el manifiesto dice cuál), organizado por **celda** y servido sin consultar al TAP. Tiene dos papeles. Primero, es la **vista provisional**: se pinta al instante, solo estrellas, sin capa difusa, sin velo ni `magLimite` y con el aviso de «cargando estrellas». Es parcial y lo dice (ADR 0004). Segundo, es la **mitad brillante del conjunto completo**: a Gaia solo se le pide el **complemento débil** (15 ≤ G ≤ `mag`). Cada celda lleva además su recuento total, que es la pista de densidad. _Evitar_: «catálogo brillante», «catálogo hermano» (ese es el suplemento Hipparcos) y «caché» (no se expulsa ni se rellena bajo demanda).
- **Complemento débil:** lo que se pide a Gaia cuando existe el Avance: las estrellas con 15 ≤ G ≤ `mag`. **Conjunto completo** = Avance ∪ complemento débil, sin solapamiento por construcción (frontera en G = 15). El proxy lo sirve con `desde=15` (#518): pide `G ≥ 15`, la negación exacta del `G < 15` del Avance (ESA `gaiadr4` desde #683; la medida de Cygnus que sigue es de GAVO DR3), y el Avance codifica G con `floor` para no moverla; medido con GAVO en Cygnus (r 1,2°, 15 estrellas en 14,999-15,001): unión = conjunto sin `desde`, por posición. Con un complemento de otra release (CDS o GAVO, DR3) el cliente no junta: descarta el Avance y pide sin `desde` (#683). Solo el conjunto completo entra en `consultar()` y en la física del campo; el Avance solo nunca la alimenta, porque el corte en G 15 deformaría la función de luminosidad de la capa difusa.
- **Tres poblaciones** de un campo: **individual** (filas Gaia, pipeline de estrellas actual), **mezclada/truncada** (contribuye al campo pero no llega como fila; solo existe en campos densos y su luz es físicamente relevante —en M7 el corte tiene SB media ~21,1 mag/arcsec², más brillante que el cielo oscuro—) y **descartada** (por debajo del `mag` físico, la elimina el `WHERE`). El límite computacional no debe decidir estas poblaciones.
- **Representación agregada (velo):** la población truncada de un campo denso conserva su contribución fotométrica como fondo agregado: el proxy manda sus momentos (clave `fondo: {corte, n, flujo, m2, rad}` hermana de `data`, agregada por el TAP, no una fila por estrella) y el cliente los convierte en la SB media del velo (`veloSB`), que entra en la física como **cielo extra** — `ctxFotometrico` y `magLimite` suman su flujo al del sqm y todo lo derivado lo hereda. Uniforme sobre el campo y con G ≈ V como aproximaciones. La placa del DSS no lleva velo (la foto ya contiene ese resplandor). Test: `scripts/test_fondo_agregado.js`.
- **Release:** edición del catálogo de Gaia (DR3, DR4). La sonda pide DR4 a ARI y ESA (#697); la cadena, a AIP (#726) y, de relevo, a ESA con cuenta (#703); GAVO y CDS solo sirven DR3, y la segura, el fondo y el relevo final de la cadena (GAVO) son DR3; el Avance (#683) y el banco del globular (#843) siguen la release del proxy (DR4). Cada respuesta del proxy lo dice en `release`, y la clave de caché lleva la release (`_rdr4`): al cambiarla, lo cacheado deja de servirse. Las tablas solo están en `GAIA_PROVEEDORES` (#681, #744). _Evitar_: «versión» (es la del plugin o el `?v=`).
- **Entrada provisional:** sonda cacheada en DR3 porque ni ARI ni ESA contestaron (429, caída). Lleva al lado la marca `<clave>.provisional` y caduca a `GAIA_PROVISIONAL_TTL` (1 día): luego se vuelve a pedir DR4. Las de la segura y la cadena no son provisionales: en la segura solo hay DR3 (#681), y rehacer una cadena densa cuesta minutos (#703). _Evitar_: «respuesta provisional» y «provisional» a secas (eso es la **vista provisional** del Avance).
- **Relevo (de la cadena):** los proveedores que siguen cuando la cadena asíncrona no termina en uno: AIP → ESA (solo con cuenta) → GAVO DR3. Un proveedor cae al relevo con el job no creado (un http 0 al crear se reintenta una vez), un paso en ERROR/ABORTED/404 o pasado su plazo de paso (200 s en AIP, 600 s en ESA); en ESA, también con un 401/403 que sigue tras renovar la sesión una vez (#711) o un login fallido. Una descarga vacía o cortada no es relevo: se reintenta mientras el paso no caduque (#726). La cadena se rehace entera detrás (los tres pasos, mismo proveedor). Todo relevo deja, después de relanzar, la marca `<clave sin desde>.relevo`: durante un día, ese cono va directo a GAVO, sin AIP ni ESA. Si el paso de AIP caducó sin resultado, además, AIP queda fuera de la cadena de todos los conos durante 6 h (marca `aip.corte`; un ERROR o una descarga vacía suelta no cortan). La DR3 que sale del relevo caduca en caché al día (`.provisional`), no queda definitiva. Sin `esa_gaia.ini` la cadena va de AIP a GAVO. ADR 0014, enmiendas #703 y #726. _Evitar_: «failover» (es el de la sonda, que cambia de proveedor a mitad).
- **AIP:** Leibniz-Institut für Astrophysik Potsdam (`gaia.aip.de`), espejo de Gaia DR4 y primer proveedor de la cadena (#726). Sin cuenta, solo asíncrono, resultado en CSV. _Evitar_: confundirlo con **ARI** (Heidelberg, `gaia.ari.uni-heidelberg.de`), que está en la sonda y no en la cadena.
- **Red del proxy:** toda petición al TAP (sonda, segura, fondo, espacial y la cadena UWS) pasa por un solo adapter, `gaia_red`, que entra como parámetro opcional `$pedir` por `gaia_fetch` y la cadena; solo el login de ESA queda fuera. Los tests del régimen ponen un doble en su lugar y la caché en un temporal (`BITACORA_GAIA_CACHE`): `scripts/test_gaia_regimen.php` (#743).

## Caché LRU de los proxies

Política con la que los tres proxies del simulador (`gaia_proxy.php`, `dss-proxy.php` y `ps1-proxy.php`) acotan su caché en disco. Las respuestas que guardan son **inmutables** —cada **release** de Gaia es catálogo fijo (la clave la lleva) y el DSS archivo fijo—, así que no caducan, salvo la **entrada provisional** de Gaia: lo único que acota el disco es la **expulsión por tamaño**, y la limpieza es **incremental** (como mucho una pasada cada 5 min y un número máximo de borrados por pasada, para no escanear el directorio en cada petición).

- **Fuente única:** `simulador_ocular/bitacora-cache-lru.php`. `cache_lru_seleccionar_evict(lista, total, max_bytes, lowwater, max_del)` decide qué cae (pura, no toca disco) y `cache_lru_limpieza({dir, patron, max_bytes, lowwater, max_del, cada, huerfano_ttl, caducan})` la ejecuta, más el barrido de `.lock` y `.tmp` huérfanos ya envejecidos y, con `caducan` (`[glob => ttl]`, opcional), el de los ficheros fuera del LRU que pasan su edad: en Gaia, las marcas `.relevo` a un día (#712).
- **Consumidores:** los tres proxies, cada uno con sus cifras (Gaia 1,5 GB y lowwater 0,90 sobre `*.json.gz`; DSS 150 MB y 0,80 sobre `*.gif`; PS1 150 MB y 0,80 sobre `*.fits`).
- **`ps1-proxy.php`** (capa de galaxias desde imagen real): entrega el parche de una galaxia **ya cosido** de sus skycells —resuelve los nombres, pide el mismo recorte a cada una y se queda con el primer píxel no NaN—, así que el navegador hace **una** petición por galaxia en vez de ocho. Clave `ra|dec|lado|salida|banda`: sin ocular ni aumento, porque el parche no depende del equipo. `wcs=1` obligatorio, y el nombre de skycell lo resuelve el servidor. Si STScI no entrega el recorte, lo pide a HiPS (`hips2fits`, CDS). Test: `scripts/test_ps1_proxy.php`.
- **Lo que NO es compartido:** la clave de caché, la ruta y el servido. Cada proxy sirve otra cosa (JSON con negociación gzip / GIF) y con sus propios cuerpos de error; unificarlo pediría más perillas de las que ahorra.
- **Test:** `scripts/test_cache_lru.php`, sobre directorio temporal de verdad. La limpieza —el patrón que acota qué se borra, el stamp que evita escanear en cada petición, el barrido de huérfanos— no la cubría ningún test antes; los de cada proxy solo comprobaban su copia de la selección.

## Lista de equipo

Telescopios que el simulador ofrece. Con sesión, los de `GET /equipo` delante del catálogo; sin sesión, solo el catálogo (`GET /equipo/catalogo`, público). El orden lo fija `BitacoraEquipo.flotaPrimero` (`resources/js/bitacora-equipo.js`): mi flota, lo compartido conmigo (rotulado «B · …», y «Equipo de B.» junto al resultado) y el catálogo. Los oculares compartidos van igual; los propios siguen sin ofrecerse. Si `GET /equipo` falla con sesión, el simulador avisa de que solo muestra el catálogo y ofrece reintentar. El vocabulario es el de `registro/CONTEXT.md`, sección «Equipo compartido».

- **La lista incluye el equipo compartido conmigo (#498).** `GET /equipo` trae también la flota que otros comparten conmigo, cada pieza con `de` (#495). No hay endpoint propio: el simulador usa el mismo que el registro.
- **Orden con lo compartido:** mi flota, luego lo compartido conmigo agrupado por propietario y por nombre, con la etiqueta «de B», y luego el catálogo. Con una pieza prestada elegida, «Equipo de B» se ve junto al resultado. Mismo orden y rotulado que el selector del formulario (#496), así que una pieza se verá igual en las dos pantallas.
- **Sin nada compartido, el orden es el de hoy;** sin sesión, solo catálogo. Elegir la pieza no es control de acceso: lo que se puede usar lo decide el servidor (`simulador_ocular/README.md`, «Qué cambia al iniciar sesión»).

## Transmisión y araña por tipo óptico

Dos tablas indexadas por la columna `Optics` del catálogo de equipo: la **transmisión** luminosa del tubo (refractor 0,9 · reflector 0,7 · catadióptrico 0,65–0,68, según Torres Lapasió) y si su secundario va sujeto por **araña** de brazos, que es lo que produce los *diffraction spikes*.

- **Fuente única:** `resources/js/bitacora-gaia-render.js`, expuestas como `transmisionOptica(optica)` → transmisión o `null`, y `opticaTieneArana(optica)` → bool.
- **Consumidores:** el propio render (spikes y magnitud límite) y el **simulador de oculares**, que antes tenía su propia copia de ambas tablas.
- Tipo no listado devuelve `null`: el valor por defecto (0,8) lo pone el llamador, que es quien sabe si además hay transmisión fijada a mano en el telescopio.

## Cadena fotométrica

Ley única con la que TODOS los motores del render deciden qué se ve: convierte el cielo de la sesión y la óptica en flujo de fondo, umbral de contraste y nivel de gris, y nada aguas abajo vuelve a aplicar la pupila de salida. Única excepción: el difuso con máscara (campo estadístico del globular) y la luz del parche de PS1, que se pintan como luminancia y llevan la pupila en su codificación, una sola vez (ADR 0057, 0059). Al parche se le suma además el reflejo de la pantalla, para que conserve en ella su contraste con el cielo, y todo lo que suma se comprime en el hueco que queda hasta el blanco (ADR 0069).

- **Umbral de contraste:** el contraste mínimo que un objeto extenso necesita para ser detectado. Depende de la luminancia que llega al ojo (vía pupila de salida y transmisión) y del **tamaño aparente** del objeto, que es por donde entran los aumentos.
- **H2c** es la ley vigente de ese umbral: área de Ricco con el seeing en cuadratura, **calibrada contra 12 observaciones visuales reales**. Es la capa de visión humana del proyecto entero, y está congelada: si un objeto no cuadra, el sospechoso es su modelo, no la ley. La ley histórica `C_MAG` sobrevive solo como regresión.
- **Es de detección, no de estructura.** Dice qué partes superan el umbral; no dice qué detalle se separa. Esa es otra ley y no deben mezclarse.
- **Reflejo de la pantalla (`FOT.REFLEJO_PANTALLA`):** la luz ambiente que la pantalla devuelve al ojo, en fracción de su blanco: 0,01, el «viewing flare» de sRGB. Se suma a todo lo pintado y se come el contraste de lo que va cerca del negro. Solo lo compensa la [[luz del parche]] (ADR 0069); el globular, la niebla y el velo no (#857).
- **El brillo de una ESTRELLA es umbral, no contraste (ADR 0018).** A igualdad de aumentos el contraste estrella/cielo no depende de la apertura: la pupila de salida sube estrella y fondo a la vez. Lo que el tubo grande da es iluminancia retinal absoluta, y eso vive en `mlim`. Una ley del alpha del disco que solo mire contraste pinta el 18" más apagado que el 8". La apertura entra además por el TAMAÑO (`sueloEstrella` lleva `(D/Dref)²`): repartir el flujo sobre el disco dibujado cancela ese mismo D². Guardián: `scripts/test_alfa_apertura.js`.
- **El alpha de una estrella no es su nivel en pantalla (ADR 0019).** `pintarFot` relee la capa de estrellas como FLUJO (`flujoDeValor(v, c.Fref, c.rango)`) antes de mapearla; el alpha es solo la codificación. De ahí que **emparejar la pendiente del pintado con la de la lectura la cancele**: las dos conversiones son inversas exactas y el píxel no se mueve. Lo único que aclara una estrella es el DESCUADRE deliberado — `CFG.magBlanco` (magnitudes bajo `mlim` que pintan blanco) separado de `CFG.rangoBrillo` (rango de la cadena, que es lo que `pintarFot` sigue leyendo) —, y su precio es que el disco deja de estar en la escala de flujo de la aureola y que por debajo del margen `mlim − g` la más brillante satura. Barrido: `harness_alfa_estrellas.js --blanco`.
- **La capa de estrellas es perceptual (ADR 0043).** Codifica el margen `mlim − g`, no flujo. Con `d ≤ P_eye`, su ΣF lineal **no** se conserva al cambiar de ocular: crece porque `mlim` sube con el aumento, y no es un fallo. El tamaño es convención (físico ⊕ suelo en cuadratura), y la física manda desde `r_fís ≥ suelo`.
- **Rasterizado por área (ADR 0061).** `capaEstrellas` no pinta el disco con el lienzo: `rasterizarEstrella` reparte el flujo por el área de cada píxel (4×4 submuestras y tabla de flujo), así que ΣF lineal no depende de la **fase subpíxel** (la posición del centro dentro del píxel: δ = 0, esquina; δ = 0,5, centro). Σ de pantalla sí, menos que antes (#810). El glow (g > mlim) y las estrellas con araña siguen por el lienzo (deuda en #808). `CFG.rasterArea = false` vuelve al lienzo, solo para diagnóstico.
- **Aureola:** la luz dispersada alrededor de una estrella brillante (`alfaAureola`), aparte del disco. Hasta su tope de opacidad (`aureolaAlfaMax`) crece en alfa con radio fijo `aureolaRadio`; pasado el tope crece en **radio** (√exceso, área ∝ flujo) y, por encima del **umbral de la aureola** (`aureolaUmbral`, en unidades de `aureolaRadio`), ese radio se comprime sin codo (`radioAureola`, #666). Es codificación perceptual del brillo, no conserva el flujo (ADR 0043). _Evitar_: halo (es el del globular).

## Modelo de observación de cúmulos

Cadena que responde «¿qué distribución de estrellas produciría esta imagen tras pasar por este telescopio, esta atmósfera y este ojo?» para un cúmulo globular. Cinco capas —población estelar, resolución, imagen óptica, sistema visual, display—, cada una sin leer parámetros de las posteriores. Sustituye al **halo de King continuo**, que pintaba el perfil como mapa de iluminación y producía un disco difuso con borde.

- **Población estelar:** qué estrellas existen. Gaia es una **observación parcial** del cúmulo, no el cúmulo: la LF tabulada, la distancia y el enrojecimiento dicen qué hay además, y la **completitud** `f_compl(m, r)` cose las dos sin escalón. Cuenta solo las filas con astrometría 5/6p y BP−RP, que es lo que cuenta la Tabla A.1 de Fabricius que la ancla. Una fila 2p o sin color no es «catálogo»: su luz entra por `(1 − c)` (ADR 0039, #621; en producción, #623). El perfil de King es la **PDF radial** por defecto, no un mapa de brillo.
- **Crowding de Gaia:** la parte de la incompletitud del catálogo que viene de la densidad: una estrella de magnitud m falta en Gaia porque una vecina más brillante cae dentro del haz de Gaia y el catálogo no las separa. Depende del radio en el cúmulo y de la magnitud. Es del instrumento que hizo el catálogo, no del ocular: el crowding del ocular (ADR 0012) es otro haz y otra pregunta. Lo distinto es el **límite del campo abierto**, la magnitud a la que Gaia deja de detectar aunque la estrella esté sola.
- **Techo de Gaia:** hipótesis de que el catálogo DR3 guarda como mucho una densidad fija de fuentes por área en un campo denso. Contarían todas las fuentes: miembros, campo y filas 2p o sin color. Al llegar a ella se quedarían las brillantes y faltarían las débiles, aunque no tengan una vecina dentro del haz. Sería otra causa de incompletitud, distinta del **crowding de Gaia**: el crowding pierde una estrella por una vecina concreta; el techo, por la cuenta del área. **No es una cifra universal**: las mesetas centrales de 47 Tuc, M15, ω Cen y NGC 6752 forman dos grupos separados por un factor 4, y `completitud` no la usa (ADR 0039, #654). _Evitar_: «límite de crowding» (se confunde con el crowding) y «saturación» (se confunde con las estrellas brillantes saturadas).
- **M10:** mediana de G de las fuentes Gaia de un parche del cielo con `astrometric_matched_transits ≤ 10`. Resume a la vez cuántas veces barrió Gaia el parche y cuánto crowding hay en él, y sale del propio catálogo, no del modelo del cúmulo. Es la variable de la función de selección de Cantat-Gaudin et al. 2023 (#735). Con DR4 se mide en el cono DR4: la columna existe. _Evitar_: confundirla con **G de aglomeración** (G_reg), que sale del modelo del cúmulo.
- **Campo estadístico (SBF):** la luz de las estrellas que el sistema NO separa, tratada como media más fluctuación en vez de como estrellas dibujadas. Su brillo sale de `S1(m_lim)` (primer momento de la LF en flujo) y su granulado de `S2(m_lim)` (segundo momento). El corte no es duro: las estrellas de la **banda de transición** se dibujan con peso `a(m) < 1`, y el `(1−a)` que no se dibuja es campo, así que los momentos que usa el render son `S1campo = S1(m_res+δ) + ∫banda (1−a)dF` y `S2campo = S2(m_res+δ) + ∫banda (1−a)²dF²` (ADR 0011). El contraste del grano es consecuencia de la LF, nunca un parámetro. `S1` y `S2` son **continuas** en `m_lim`: la LF está tabulada en bins de 0,25 mag, pero el bin que el límite parte entra en la cola por la fracción que le toca. Devolver el bin entero las hacía funciones escalón mientras `m_res(r)` era continua, y eso son los anillos concéntricos de 47 Tuc (v7 E4). Se pinta como **lognormal** de esa media y esa varianza, no como gaussiana: donde hay menos de una estrella no resuelta por beam σ supera a ⟨I⟩ y una gaussiana recortada a I ≥ 0 se inventa el flujo que le falta. En pantalla es **luminancia sumada a la del cielo**, con la codificación del fondo: cae con la pupila de salida como el cielo, como la niebla y el velo espacial desde ADR 0064 (#799); la luz del parche de PS1 conserva el contraste desde ADR 0069 (#856) y las placas aún lo conservan (#822) (ADR 0057, #780). _Evitar_: paquete, halo, textura. La casilla «Halo de los globulares» (palabra del observador, #660) lo apaga entero, con su máscara; las estrellas resueltas no cambian.
- **Frontera de resolución `m_res(r)`:** magnitud a la que una estrella deja de distinguirse como punto, **función del radio**: la misma estrella de m=16 puede ser resuelta a 8′ del centro y no resuelta a 0,5′. Es el mínimo entre el límite por confusión (`m_crowd`, geometría y conteos) y el límite por detección sobre el fondo local (`m_lim,sky`, que incluye el propio velo del cúmulo). _Evitar_: `magMin`, magnitud límite del cúmulo.
- **Banda de transición:** franja `m_res(r) ± Δ` donde la detección es probabilística. Esas estrellas se dibujan individualmente pero atenuadas, con la misma sigmoide de la [[cadena fotométrica]]; expresa «estrella parcialmente confundida» sin código especial.
- **Realización:** una muestra concreta de la población sintética, fijada por `seed = hash(cúmulo, versión de LF, realización)`. Cambiar telescopio, ocular, cielo o campo **no** cambia la realización: las mismas estrellas se ven mejor o peor. Dos realizaciones del mismo cúmulo son estadísticamente equivalentes y visualmente distintas.
- **Función de luminosidad:** tres tablas `Φ(M_V)` de isócronas PARSEC de 12 Gyr —metalicidad pobre, intermedia y rica—, interpoladas por el `[Fe/H]` del cúmulo (`resources/js/lf-globulares-datos.js`, regenerable). Fija a la vez el brillo del velo y el contraste del grano, así que **no hay ninguna perilla de textura**: si el grano sale mal, la sospechosa es la LF. `N_tot` es **derivado** de exigir que la LF integrada dé el `V_t` medido, nunca un parámetro ajustado.
- **Dos escalas angulares, una sola ley:** el umbral de contraste se pide **dos veces** al mismo H2c, con dos tamaños distintos —la mancha entera (`2·r_h·√(1−elip)`) para el velo, y para el grano su **escala de integración** `θ* = max(θ_beam, θ_R/M)`, la escala en la que el término de Ricco de `Cmin` vale 1—. Una textura no es un elemento aislado del tamaño del beam: es un campo aleatorio que el ojo integra sobre un parche, y promediar `n = (θ/θ_beam)²` celdas divide la amplitud juzgada por `√n` a la vez que baja el umbral. `θ*` es el máximo exacto de ese compromiso, sin barrido ni constante nueva (v8; antes se juzgaba en el beam). Solo afecta a la **detectabilidad**: `σ(r)` sale intacta a la tabla y lo pintado sigue siendo la física. Aun así el velo puede verse y su textura no: la textura se queda en el 12 % de su umbral con los equipos habituales y en el 15 % en el mejor caso de los 143 cúmulos del catálogo. No hay dos leyes ni una constante de granulado.
- **Iteración única:** `m_lim,sky` depende del fondo local, que incluye el velo, que depende de `m_lim,sky`. Se arranca por la cota superior (`m_crowd`, que no depende del cielo) y se cierra **una sola vez** con el fondo que ese arranque produce. Un punto fijo metería su criterio de parada dentro de la imagen.
- **El régimen es de aglomeración y seeing, no de difracción:** medido en M13 (`scripts/matriz_m13.js`), abrir la apertura mueve la **frontera** de resolución hacia el centro (1,86 → 0,99 r_h de 200 a 400 mm) pero **no vacía el núcleo**: dentro manda `m_crowd`, que solo mejora por la FWHM, y la FWHM la fija el seeing. Corolario: la textura SBF no llega nunca al umbral (0,5-3 % de lo que pide H2c), así que el «halo granular» que reporta el observador son las estrellas resueltas, no la fluctuación del campo.
- **Rotura del núcleo (métrica `Φ`):** veredicto por anillo de si el conjunto de estrellas dibujadas rompe el velo: `Φ(r) = f_res(r) · N_res(r)^(1/4)` (exponente fijo por literatura: sumación espacial, Robson & Graham 1981). `N_res(r)` = número de estrellas del anillo con `m < m_res(r) + 0,75` (banda de transición incluida; el 0,75 es `dmagCrowd`, **invariante**, no parámetro). `f_res(r)` = fracción del flujo total del anillo en esas mismas estrellas. **`U`** es el único parámetro libre: umbral **leído, no elegido**, en el ancla — Φ del anillo nuclear (r < 0,25 r_h) de M13, 200 mm, SQM 21, 120×, «primera rotura» —. `Φ ≥ U` = roto; `Φ < U` = nebuloso. Es un **instrumento de medida** sobre el canal de estrellas resueltas (ADR 0012), no un modelo de render: mira solo el catálogo de estrellas dibujadas y tiene prohibido usar la σ del campo SBF (la trampa que falsó la ley de textura, ADR 0015). ADR 0016. _Evitar_: textura, grano, P(ver).
- **Estrella de campo:** estrella de Gaia que se ve dentro de r_t pero no es miembro del cúmulo (VB21: `memberprob < 0,5` y astrometría limpia o G < 13; `simulador_ocular/docs/notas/pertenencia-vb21.md`). Es una propiedad de la estrella, no de dónde cae: no es «toda estrella dentro de la región del globular». _Evitar_: estrella dentro del campo del cúmulo.
- **Banco del globular:** catálogo estático de un globular con todas las estrellas de Gaia hasta G = 20 dentro de R_MAX = 1,08° (el campo de 90′; ADR 0041), de la release del proxy (DR4 desde #843, `simulador_ocular/docs/adr/0065-el-banco-del-globular-se-sirve-de-gaia-dr4.md`; el manifiesto la dice en `release` y, sin esa clave, es DR3), cada una con su marca de **estrella de campo** y, desde el formato 2, su **marca de astrometría** (5/6p o 2p). Una fila **sin marca** (banco del formato 1, Avance o respaldo CDS del proxy) es «se desconoce», nunca «no cumple»: no se le aplica el criterio de catálogo (#623). Es hermano del Avance de Gaia, no parte de él: es por objeto y no por celda, y depende de una regla de pertenencia (#583, #601). _Evitar_: Avance profundo, fichero de campo.
- **Dominio declarado:** la parte de un cúmulo (rango de radios) donde vale un veredicto. Lo que queda fuera no se juzga, ni a favor ni en contra: es un **límite declarado** y sigue con el modelo anterior. Se fija antes de medir y no lleva los listones consigo: quitar anillos del dominio no relaja el listón de los que quedan (ADR 0039, «Alcance y regla de parada»). _Evitar_: «excepción», «zona que no pasa».
- **Máscara difusa:** marca por píxel que dice «esta luz ya pasó su propio umbral de contraste, no se lo apliques otra vez», y de paso lleva el parámetro con que se realza. La escribe la capa de cúmulos, que trae su propia ley; la de PS1 dejó de escribirla en el ADR 0069 y apunta su luz aparte ([[luz del parche]]). Sin ella, dos umbrales sobre el mismo píxel lo dejan a nivel de cielo. _Evitar_: `galaxiaMask` (nombre antiguo, solo cubría una de las capas).
- **Radio de imagen estelar (`radioImagenEstelar`):** HWHM de la imagen de una estrella, en ″ de cielo; el doble es la FWHM física. Hasta #547 su término de Airy era el radio de Rayleigh. _Evitar_: «radio de Airy» para este valor (eso es `radioAiry`, 1,22·λ/D).

## Clase de un objeto difuso

Etiqueta explícita de catálogo (Type del OpenNGC: `PN`, `HII`, `SNR`, `RfN`…) que dice **qué filas entran** en la capa difusa de imagen real, no qué código corre. El modelo intrínseco del objeto no es código: **es la fila de catálogo** (r_e, b/a, PA, mag V, n, B/T), y el generador de cada catálogo responde de que esa fila sea fotometría honesta. Una galaxia y una nebulosa planetaria recorren el mismo pipeline de observación; abrir una clase nueva exige validarla, no ramificar el render (ADR 0013).

- **Borde real vs isofotal:** una galaxia se acaba donde su perfil cae bajo el ruido —su borde ES una isofota—, pero una planetaria tiene borde físico: la cáscara que trae el catálogo. La escena de protección y el tamaño intrínseco de la [[cadena fotométrica]] usan el borde real en las clases compactas y la isofota en el resto. Única divergencia por clase demostrada (M57: la isofota del ala exponencial cae 2,8 veces más lejos que la nebulosa).
- **La ausencia manda cuando la máscara pisa un borde real (ADR 0017):** si la
  máscara ancha de una estrella brillante pisa un componente compacto, su
  elipse entera —y la imagen entera del parche, si toda la escena está pisada—
  pasa a NaN y el objeto se pinta como su modelo de catálogo, forzando el
  perfil por encima del interruptor del halo. Rellenar «al cielo» es un 0
  medido que bloquea la mezcla (anillo oscuro), coser trozos pinta un remiendo,
  y el ala superviviente se lleva el presupuesto del anclaje (motitas). Solo
  compactas: las reglas de fusión de las galaxias están cerradas.
- **El grano del parche se recorta a la magnitud límite del equipo (#210):**
  dentro de la escena se conserva una fuente Gaia solo si el equipo la vería
  como estrella (g ≤ `mlim`); la más débil se enmascara y se rellena con su
  anillo inmediato, y vuelve a la capa de estrellas como niebla sub-mlim.
  Fuera del recorte los sprites ya se cortaban en `mlim`; sin esta regla una
  nebulosa que llena el parche mostraba 5,5 veces más estrellas dentro que
  fuera (NGC 6888, `docs/notas/costura-parche-nebulosas.md`). Sin `mlim`
  (golden, tests sintéticos) se conserva todo, como antes.
- **Clases abiertas: `PN`, `HII`, `EmN`, `RfN`, `SNR`** (`PS1_CLASES_DIFUSAS`). `Neb` y `Cl+N` tienen fila generada pero puerta cerrada; `Cl+N` se midió y sigue cerrada porque su `mag_v` puede ser luz de estrellas que Gaia ya pinta (ADR 0056), con una excepción por nombre: la [[nebulosa aproximada]]; si una clase necesita lo que una fila Sérsic no puede decir (filamentos, cáscara incompleta), la conversación es sobre el esquema del catálogo.
- **El tinte de una `PN` está prerregistrado, no implementado (ADR 0025).** Su entrada no es la `mag_v` de la fila (recortada al suelo 17,5) sino fotometría de líneas de Acker V/84 (`log F(Hβ)`, `I5007`, `I6563`, `I4686`); sin `I5007` no hay color. La ley declarada, F1, es una ventana de aumentos: puerta de iluminancia retinal (E_c leído en NGC 6905) por tamaño aparente (θ_c = 1°) por pureza del espectro. Listones y vía de escape en `docs/adr/0025-tinte-planetarias/prerregistro.md`; entradas en `scripts/entradas_tinte_np.py`.
- **Nebulosa aproximada:** un `Cl+N` que entra en la capa difusa por nombre (`PS1_CLN_APROXIMADAS`, hoy solo NGC 1931) sin poder medir su brillo aparte del de sus estrellas: forma de una [[textura DSO]] IPHAS Hα, nunca del proxy PS1; brillo, la `mag_v` entera del catálogo. Con parche lleva aviso en `#sim-aviso` y «≈» en el brillo; sin textura calla y quedan solo las estrellas de Gaia (ADR 0058 y 0060). Otro objeto así pide ADR propio.
- _Evitar_: «tipo» a secas (colisiona con el tipo de la [[observación]] y con la [[clasificación de objeto del mapa]]); «sistema de nebulosas».
