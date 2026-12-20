# 0058 · NGC 1931 se abre sin medir, como nebulosa aproximada

Fecha: 2026-12-14
Estado: enmendado por [0060-ngc-1931-se-pinta-con-una-textura-iphas.md](0060-ngc-1931-se-pinta-con-una-textura-iphas.md) (aplica la «Decisión» con imagen IPHAS, #800)
Ticket: #798
Enmienda a: [0056](0056-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md) (solo para una fila)

## Resultado (2026-12-14)

La regla de forma, tras tres enmiendas post-hoc revisadas antes de cada
corrida, pasó sus controles en la corrida 4 y rechazó PS1: r_eq(PS1) es 0,49×
el de IPHAS, fuera de ±30 %. Según el ticket la forma saldría de IPHAS, pero
no hay camino de entrega de IPHAS. El dueño decidió (2026-12-14) **entregar
sin imagen**:

- NGC 1931 sigue como en `main`: la clase `Cl+N` fuera de la capa PS1, solo
  las estrellas de Gaia, sin aviso de «aproximada» y sin «≈». No hay lista
  de excepción en el código.
- La decisión de abrir NGC 1931 sin medir (abajo) queda en pie como decisión
  de producto, pero no se aplica hasta tener una imagen que la regla acepte.
  El camino de IPHAS es el #800.
- Las cifras de las cuatro corridas están en
  `simulador_ocular/docs/validacion/ngc1931_forma_798.md`.

## Contexto

El ADR 0056 dejó la clase `Cl+N` fuera de la capa PS1: el control C falló
(3 de 8) y NGC 1931 dio f_neta = 0,09 con σ_f = 0,66, una fracción de luz
nebular que no se puede medir. Entre sus alternativas descartadas está
**«Abrir la clase sin medir»**, porque rompía su AC4 (no contar dos veces la
luz de las estrellas) a ciegas.

El #785 intentó medir NGC 1931 en PS1 g con máscara y su control falló
(informe de /burn en el propio #785): tampoco hay medida.

## Decisión

> Aplicada en el #800 con la textura IPHAS del [0060](0060-ngc-1931-se-pinta-con-una-textura-iphas.md):
> `PS1_CLN_APROXIMADAS` (`resources/js/bitacora-ps1.js`), el aviso, el «≈» y
> el test de una fila (`scripts/test_nebulosas_emision_reflexion.js`).

NGC 1931 entra en la capa PS1 **sin medir su brillo**, por decisión de
producto del dueño (#798): el observador ve una nebulosa donde la hay, en vez
del cúmulo solo, y la interfaz le avisa de que es aproximada.

- **Por qué ahora, si el 0056 lo descartó.** El 0056 lo descartó como regla de
  clase y sin aviso. Aquí es una fila con nombre, y el error se le dice al
  observador en pantalla («Nebulosa aproximada…», `#sim-aviso`, y «≈» en la
  lectura de brillo). El riesgo deja de ser silencioso.
- **Alcance.** Una fila, NGC 1931. La clase `Cl+N` sigue cerrada: no entra en
  `PS1_CLASES_DIFUSAS`. La excepción es una lista de un elemento
  (`PS1_CLN_APROXIMADAS` en `resources/js/bitacora-ps1.js`), y
  `scripts/test_nebulosas_emision_reflexion.js` falla si entra otra fila.
- **Brillo.** La mag_v del catálogo (10,1) entera. **Doble conteo**: esa
  magnitud incluye estrellas que Gaia ya pinta. Con la f_neta = 0,09 del 0056
  el exceso sería del orden de 0,1 mag, pero σ_f = 0,66 no lo acota. No se
  corrige: es lo que el aviso dice.
- **Revertir.** Quitar `'NGC1931'` de `PS1_CLN_APROXIMADAS`. El aviso y el «≈»
  dependen de esa lista y desaparecen con ella.
- **Sin imagen** (proxy caído, sur, lo que sea): solo estrellas de Gaia, sin
  error en consola y sin el aviso de aproximada.

## Prerregistro: de qué imagen sale la forma

El ticket fija la regla; aquí se le quitan los grados de libertad antes de
mirar.

### Imágenes

- **PS1**: la que pintaría el simulador. NGC 1931 no tiene fila en el
  manifiesto de texturas, así que llega por el proxy en vivo: banda g, centro
  (82,85563, 34,24656), lado 6·r_e = 6·43,2″ = 4,32′, salida
  ⌈4,32·60/0,5⌉ = 519 px (0,5″/px). Se baja con `scripts/lib_bajar_parche.js`
  (réplica de `ps1-proxy.php`).
- **IPHAS Hα**: el CCD r598669-1 (A++, 2007, 0,333″/px) que identificó
  `simulador_ocular/docs/investigacion/cln-halpha-788.md` (rama
  `research/cln-halpha-788`, commit b369ce4; no está en `main`; se recupera con
  `git show b369ce4:simulador_ocular/docs/investigacion/cln-halpha-788.md`). Se reproyecta a la rejilla del parche PS1
  (WCS de cada FITS, interpolación bilineal).

### Medida, igual para las dos

1. **Fondo.** PS1: la ley del marco (`ps1Cielo`: mediana del borde del 6 %),
   que es lo que usa el simulador con un parche sin sidecar. IPHAS: mediana
   del anillo 4–6′ en el CCD (IPHAS no resta el cielo; el #788 vio que el
   perfil llega al cielo a 4–5′), con los píxeles del anillo que caigan
   dentro del CCD; si caen menos del 25 % del área del anillo, la referencia
   es degenerada.
2. **Estrellas.** Todas las de Gaia DR3 (tabla `gaia.dr3lite` del TAP de
   GAVO, sin corte en G) del cono de 3,1′ (la diagonal del parche). Cada una
   se tapa con un disco de radio `ps1RadioMascaraAs(G)` (G de Gaia en lugar
   de la g de PS1: la diferencia de color típica, ~0,3 mag, cambia el radio
   un 10 %) y el disco se rellena con la mediana del anillo r–2r de esa
   estrella, sin los píxeles de otros discos. Es el relleno plano «un valor
   por estrella» de `ps1QuitarEstrellas`, sin su relleno por isofotas ni su
   conservación de fuentes dentro de la escena: **desviación declarada**, la
   medida es la forma de la nebulosa sin estrellas, no el parche píxel a
   píxel. Mismo trato en las dos imágenes, y desde aquí no queda ningún NaN.
3. **Suavizado.** Gaussiana de σ = 2″ = 4 px.
4. **Pico.** Máximo de (suavizado − fondo) dentro de 1,5′ del centro de
   catálogo (el parche llega a 2,16′; así el pico no cae en el borde).
5. **Contorno.** Píxeles con (suavizado − fondo) ≥ 0,5·pico; la componente
   conexa (vecindad 8) que contiene el pico.
6. **Tamaño.** Radio equivalente r_eq = √(área/π) de la componente con los
   huecos rellenos.
7. **Hueco en el centro.** Región conexa (vecindad 4, la complementaria de
   la 8) por debajo del umbral, encerrada por la componente (relleno de
   huecos menos componente), de área ≥ 16 px (≈ π·FWHM² con FWHM 1,1″ a
   0,5″/px), con algún píxel a menos de r_eq del pico.

### Regla

Se acepta PS1 si **|r_eq(PS1)/r_eq(IPHAS) − 1| ≤ 0,30 y PS1 no tiene hueco
en el centro**. Si no, la forma sale de IPHAS.

- **Si sale IPHAS**: no hay camino de entrega (ni proxy ni fila de texturas
  para IPHAS). La implementación para y lo decide el dueño; no se improvisa
  otro pipeline en el mismo ticket.
- **Si IPHAS no se puede leer o bajar**: la regla no se puede juzgar. No se
  acepta PS1 a ojo; el criterio queda no cumplido.
- **Referencia degenerada**: si el contorno IPHAS mide r_eq < 2,2″ (2 FWHM)
  o toca el borde del parche, la regla tampoco se puede juzgar (mismo trato).

### Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado.** Dos imágenes sintéticas hechas del IPHAS ya
  reproyectado y sin estrellas (paso 2), antes de mirar PS1: (a) un disco de
  6″ de radio centrado en el pico, puesto al valor del fondo, que debe dar
  «hueco»; (b) la imagen reescalada a 0,6× en radio alrededor del pico
  (interpolación bilineal), que debe dar razón fuera de ±30 %. Si la regla
  acepta cualquiera de las dos, no se aplica a los datos.
- **Potencia.** (i) Tamaño: barrido del reescalado de 0,50× a 1,50×, paso
  0,05, alrededor del pico y bilineal; la regla debe aceptar exactamente el
  tramo |razón − 1| ≤ 0,30 (tolerancia de un paso por los píxeles). (ii)
  Hueco: barrido del radio del disco de (a) de 1″ a 8″, paso 0,5″ (un píxel);
  se publica el radio mínimo que la regla ve. El suavizado de 2″ la deja
  ciega a huecos más pequeños, y eso se acepta: lo que no sobrevive a 2″ no
  se ve en el ocular.
- **Referencia no degenerada.** La condición de r_eq y borde de arriba.
- **Grados de libertad.** Todos los de la lista están fijados aquí (fondo,
  máscara, σ, radio del pico, umbral 0,5, vecindad, área mínima de hueco,
  ±30 %). El ±30 % y el «sin hueco» vienen del ticket; los demás, de leyes
  ya en producción (`ps1Cielo`, `ps1RadioMascaraAs`) o del #788 (anillo
  4–6′). La G por g y el relleno plano son desviaciones declaradas en el
  paso 2. La máscara `ps1RadioMascaraAs` y la G por g quedan sustituidas por
  el disco fijo de 3″ de la Enmienda 1. La definición de hueco del paso 7 y
  el aprobado de su barrido quedan sustituidos por la Enmienda 2. La
  definición de hueco de la Enmienda 2 gana la condición de profundidad de la
  Enmienda 3. Ninguno se toca tras ver datos; si alguno se toca, se declara
  post-hoc aquí y lo acepta el dueño.
- **Forma separada de la amplitud.** La regla mira solo el contorno
  normalizado al pico; el brillo sale de mag_v y no de la imagen.
- **Signo predicho.** r_eq(PS1) < r_eq(IPHAS): la ley del marco toma un fondo
  más alto (el borde del parche, a 2,16′, aún tiene nebulosa; la cifra es de
  Hα, no de g: el #788 da 51 cuentas a 2–3′ contra 39,7 de cielo) y la g de banda ancha la dominan las
  estrellas enmascaradas. Se espera dentro de ±30 % con confianza baja.
- **Alcance.** Una fila; no es una ley de clase, así que no hay segunda ley
  ni issue de deuda por ella.
- **Controles del mismo régimen.** No hay: la regla decide la imagen de una
  fila, no valida una ley para más objetos. Los casos malos sintéticos hacen
  de control de la propia regla.

### Lo que ya se sabía antes de fijar la regla

- El perfil radial IPHAS de NGC 1931 (#788, medianas por anillo): 0–0,5′
  379, 1–2′ 110, 2–3′ 51, 3–4′ 45, 4–5′ 43, 6–8′ 40; cielo 39,67.
- Fuentes de los parámetros fijos: r_e = 43,2″ es la columna 4 de la fila de
  NGC 1931 en `simulador_ocular/resources/js/nebulosas-datos.js`; FWHM 1,1″ es `PS1.seeingAs`
  de `resources/js/bitacora-ps1.js`; la diferencia G−g ~0,3 mag es un orden
  de magnitud para estrellas de tipo solar, no una medida, y solo mueve el
  radio de máscara un 10 %.
- Que la fotometría PS1 g con máscara del #785 falló. Ninguna imagen PS1 de
  NGC 1931 se ha mirado para este ticket.

### Revisión

Revisado por un subagente limpio sobre e38f253. Huecos cerrados en el commit
siguiente: el hueco de relleno quedaba invisible bajo los NaN (ahora relleno
plano, sin NaN); el caso malo de hueco se centra en el pico y crece a 6″;
barrido del radio del hueco; centro e interpolación del reescalado; fuente y
corte de Gaia; umbral sobre suavizado − fondo; vecindad del hueco; anillo
4–6′ incompleto; cifras del #785 sin fichero versionado (retiradas) y SHA de
la investigación del #788. Segunda revisión limpia sobre 550fd5e: sin huecos
en § Prerregistros; en § Cifras, la orden para recuperar el #788 y la fuente
de r_e, FWHM y G−g, cerradas en el commit siguiente (no cambian la regla).
Tercera revisión limpia, sobre la Enmienda 1 (0467fa6): pico sobre una
estrella sin condición fijada, discos sin anillo libre, fuente del seeing,
lista de grados de libertad y signo. Cerrados en el commit siguiente, antes
de la corrida 2. Cuarta revisión limpia, sobre la Enmienda 2: lectura ambigua
de «región dentro de la envolvente» y falta del aprobado del barrido de hueco.
Cerrados antes de la corrida 3. Quinta revisión limpia, sobre la Enmienda 3:
faltaba en la lista de grados de libertad. Cerrado antes de la corrida 4, con
dos aclaraciones (qué pico y qué umbral, y regiones solo NaN).

**Fuga declarada (2026-12-14, antes de la corrida 3).** Al comprobar que el
script reproducía la corrida 1, un fallo de edición quitó la parada «la regla
no pasa sus controles» y el modo `--corrida1` midió PS1. Se vio un número, con
la máscara de la corrida 1 (ya descartada): r_eq(PS1) = 20,0″ frente a 13,4″
de IPHAS, razón 1,48, signo contrario al predicho. El texto de la Enmienda 2 y
el cierre de sus huecos estaban ya escritos en disco antes de esa ejecución, y
no se tocan después. La corrida 3 aplica la regla tal como está aquí; el dueño
sabe de la fuga y la puede ponderar.

### Enmienda 1: máscara al tamaño del seeing (post-hoc)

**Post-hoc respecto a los controles de IPHAS.** La corrida 1 (ver
`simulador_ocular/docs/validacion/ngc1931_forma_798.md`) no pasó sus casos
malos. Con `ps1RadioMascaraAs(G)`, cinco estrellas de G 11–14 a menos de 22″
del centro llevan discos de 13–29″ y tapan el 67 % del núcleo. El relleno
plano borra la nebulosa que se quiere medir. PS1 no se midió en esa corrida
ni antes de esta enmienda. La enmienda la decidió el dueño del ticket
(2026-12-14) entre tres opciones: esta, renunciar a PS1, o cerrar el ticket.

Solo cambia el paso 2:

- **Radio del disco:** 3″ fijo para toda fila de Gaia del cono, tenga G o no
  (así entran también las dos filas sin G). 3″ son 3,1 FWHM en IPHAS
  (cabecera `SEEING` = 0,97″ del CCD r598669-1, «Average FWHM (arcsec)») y
  2,7 FWHM en PS1 (`PS1.seeingAs` = 1,1″). No depende de G.
- **Relleno:** mediana del anillo r–2r sin píxeles de otros discos, como
  antes. Si ese anillo no tiene ningún píxel libre, se prueba r–4r y luego
  r–8r; si tampoco, el disco toma el fondo del paso 1. Así no queda ningún
  NaN ni ninguna estrella sin tapar (en la corrida 1 quedaron 100 discos sin
  rellenar).
- **Lo que deja:** las alas de las estrellas brillantes más allá de 3″. El
  suavizado de 2″ las reparte. Si el pico de la referencia cae sobre una de
  ellas, el contorno es el de una estrella y no el de la nebulosa, y los
  casos malos no lo cazan (miden la regla, no qué es la referencia). Por eso
  se añade una condición de **referencia degenerada**: el pico de IPHAS a
  menos de 6″ (2 radios de disco) de una estrella de Gaia con G < 14. En la
  corrida 1 estaba a 26″.
- **Signo predicho:** se mantiene, r_eq(PS1) < r_eq(IPHAS). La ley del marco
  sigue tomando un fondo más alto en PS1, y las alas que deja el disco de 3″
  pesan más en g de banda ancha que en Hα. Las dos cosas suben el pico de PS1
  frente a su nebulosa y estrechan el contorno. Confianza baja, como antes.

El resto queda igual: fondo, σ, pico, umbral, vecindad, área de hueco, ±30 %,
casos malos y barridos. Si con esta enmienda los controles siguen en rojo, no
hay segunda enmienda: el criterio queda no cumplido y decide el dueño.

### Enmienda 2: el entrante abierto cuenta como hueco (post-hoc)

**Post-hoc respecto a los controles de IPHAS.** La corrida 2 pasó el control
de tamaño pero no el de hueco. Un disco de ≥ 5″ en el pico abre el contorno
hacia fuera y queda como entrante, no encerrado, y el paso 7 no lo ve. PS1 no
se ha medido. La enmienda la decidió el dueño del ticket (2026-12-14), que
pide contar el entrante abierto como hueco. Contradice la Enmienda 1, donde
se decía «no hay segunda enmienda»: la excepción es por decisión expresa del
dueño, no del analista.

Solo cambia el paso 7:

- **Hueco en el centro:** región conexa (vecindad 4) de píxeles por debajo
  del umbral que caen dentro de la **envolvente convexa** de la componente
  del paso 5 (centros de píxel; un píxel está dentro si su centro está en la
  envolvente o en su borde). Cuenta si su área es ≥ 16 px y algún píxel queda
  a menos de r_eq del pico. Un hueco encerrado sigue contando; un entrante
  abierto también, si cae dentro de la envolvente.
- **Pasa a ser también condición de la referencia:** si IPHAS sin tocar ya
  tiene un hueco con esta definición, la referencia es degenerada (la regla
  no podría distinguir la nebulosa de sí misma).
- **Lectura fijada:** primero se hace la intersección (píxeles por debajo
  del umbral **y** dentro de la envolvente) y después se buscan sus
  componentes conexas, con el área contada dentro de la envolvente. No vale
  partir de las componentes del conjunto bajo el umbral entero, que unirían
  el entrante con el cielo de fuera.
- **Aprobado del barrido de hueco:** sigue en rojo si algún radio del barrido
  entre el mínimo que la regla ve y 8″ queda sin ver, o si ese mínimo pasa de
  6″. Así el caso malo se rechaza en todo el tramo desde que la regla empieza
  a verlo («Potencia en todo el rango libre»).
- El tamaño (paso 6) no cambia: área de la componente con los huecos
  encerrados rellenos, no la envolvente.

El resto queda igual que tras la Enmienda 1. Si los controles siguen en rojo,
el criterio queda no cumplido y decide el dueño.

### Enmienda 3: el hueco tiene que ser hondo (post-hoc)

**Post-hoc respecto a la corrida 3 y después de la fuga de PS1** (ver
«Revisión»). En la corrida 3, IPHAS sin tocar ya tenía dos entrantes dentro de
la envolvente (51 y 31 px), y la referencia salió degenerada. No se miró la
profundidad de esos entrantes antes de escribir esta enmienda. La decidió el
dueño del ticket (2026-12-14) frente a la recomendación del analista, que era
renunciar a PS1. Es la última: si los controles siguen en rojo o la
referencia sale degenerada, el criterio queda no cumplido y NGC 1931 se queda
sin imagen.

Solo cambia la definición de hueco de la Enmienda 2, con una condición más:

- **Profundidad:** la región cuenta como hueco si además su mínimo de
  (suavizada − fondo) es ≤ 0,5 × umbral, es decir ≤ 0,25 × pico. El mínimo se
  toma sobre los píxeles de la región dentro de la envolvente. «Pico» y
  «umbral» son los de la imagen que se mide (en el caso malo, los del pico
  nuevo). Los NaN no entran en el mínimo; una región que solo tiene NaN cuenta
  como honda (no hay señal).
- **Por qué 0,5:** un hueco de verdad (núcleo tapado, falta de señal) cae
  hasta el fondo. En la corrida 2, el centro del disco de 5–6″ quedó al
  2–14 % del umbral. Una concavidad normal del borde se queda cerca del
  umbral. La mitad del umbral está entre las dos, y la cifra se fija sin
  haber medido los entrantes naturales.
- Todo lo demás sigue igual: la lectura (primero la intersección), los 16 px,
  «algún píxel a menos de r_eq del pico», la referencia degenerada si IPHAS
  sin tocar tiene un hueco, y el aprobado del barrido (rojo si queda un radio
  sin ver entre el mínimo y 8″, o si el mínimo pasa de 6″).
- **Lo que puede pasar:** con σ = 2″, los huecos pequeños quizá no caigan a
  la mitad del umbral, y el radio mínimo visto subiría. Si pasa de 6″, rojo.

### Dónde quedan las cifras

Script `scripts/spike_ngc1931_forma.py` (diagnósticos de las corridas:
`scripts/spike_ngc1931_forma_diag.py`); resultado en
`simulador_ocular/docs/validacion/ngc1931_forma_798.md`.
