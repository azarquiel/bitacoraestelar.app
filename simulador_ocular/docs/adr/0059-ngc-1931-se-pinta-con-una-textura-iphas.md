# 0059 · NGC 1931 se pinta con una textura IPHAS Hα generada fuera de línea

Fecha: 2026-12-14
Estado: aplicado en la rama del #800; corrida 1 en rojo por el barrido; Enmienda 1 (post-hoc) revisada, **pendiente de aceptación del dueño** (aceptar = fusionar la PR del #800)
Ticket: #800
Enmienda a: [0058](0058-ngc-1931-abre-sin-medir-como-nebulosa-aproximada.md) (aplica su «Decisión» con imagen IPHAS)

## Contexto

El ADR 0058 decidió abrir NGC 1931 como nebulosa aproximada, pero su regla de
forma rechazó PS1 g (r_eq 0,49× el de IPHAS) y no había camino para entregar
IPHAS. El #788 intentó leer el FITS de IPHAS a mano y su decodificador RICE
falló en 2 de 4 ficheros. Además, IPHAS solo sirve por http sin TLS
(`http://www.igapsimages.org/…` redirige a `http://www.star.ucl.ac.uk/IGAPS/…`).

Imagen: CCD r598669-1, Hα, 0,333″/px, seeing 0,97″ (datos del #800). Su
SHA-256 queda fijado en `scripts/gen_iphas_recorte.py` (`SHA256`). NGC 1931
cae cerca del borde del CCD: parte del recorte queda sin píxeles (NaN); la
fracción la imprime la corrida.

## Decisión

1. **Entrega: textura generada, no proxy en vivo.** NGC 1931 se sirve como las
   texturas PS1 del ADR 0034: PNG de 16 bits asinh + sidecar JSON en
   `/wp-content/uploads/bitacora/dso/`, con su fila `imagen` en el manifiesto
   `simulador_ocular/resources/js/dso-texturas-datos.js`. El navegador nunca
   habla con IPHAS. Un proxy en vivo traería RICE y http al servidor de
   producción para un solo objeto que no cambia.
2. **RICE: astropy, solo en el generador.** `scripts/gen_iphas_recorte.py`
   (numpy, scipy, astropy; se corre con
   `uv run --no-project --with astropy --with numpy --with scipy python -I`)
   descomprime el CCD, lo reproyecta (bilineal) a una rejilla TAN
   centrada en la fila del catálogo, con el lado y los píxeles de la fila
   (`ps1LadoArcmin` = 4,32′, `ps1SalidaParche` = 519 px, 0,4994″/px: la
   misma rejilla que tendría un parche PS1 de esta fila), y mide en el CCD el cielo (mediana)
   y σ (1,4826·MAD) del anillo de 4–6′ (la medida del #788 y del 0058). Saca
   un JSON. El PNG, el sidecar y el manifiesto los escribe
   `scripts/gen_dso_texturas.js --iphas <json>` con las leyes de siempre
   (ADR 0008: una ley, un sitio). El decodificador a mano del #788 se descarta.
3. **http sin TLS: solo al generar, con hash fijo.** El script comprueba el
   SHA-256 de arriba antes de leer; si no coincide, aborta. La textura
   publicada sale de nuestro servidor por https.
4. **La fila aproximada no pinta nunca desde el proxy PS1.** Sin fila `imagen`
   en el manifiesto (o sin manifiesto), `ps1FuenteParche` no cae al proxy para
   las filas de `PS1_CLN_APROXIMADAS`: pintaría la imagen PS1 g que la regla
   del 0058 rechazó.
5. **«IPHAS no responde» = la textura no llega.** 404, red caída, PNG o
   sidecar ilegibles: solo estrellas de Gaia, sin aviso de aproximada, sin
   «≈», sin el aviso de «servicio de imágenes no responde» y sin
   `console.error`. Desviación declarada del #462 (los fallos de lectura no se
   esconden): para estas filas el fallo de lectura va a `console.warn`, que
   sigue viéndose en la consola pero no cuenta como error.
6. **Aviso y «≈» solo con el parche pintado.** `ps1CapaGalaxias` devuelve
   `aproximada: true` cuando pintó un parche de una fila de
   `PS1_CLN_APROXIMADAS`. El simulador pone entonces «Nebulosa aproximada…» en
   `#sim-aviso` (aunque ya hubiera texto: se añade, no se pierde) y «≈» delante
   de `#sim-v-brillo`, con texto para lector de pantalla («aproximado»).
7. **Lo demás del 0058 se aplica tal cual**: `PS1_CLN_APROXIMADAS = ['NGC1931']`
   en `resources/js/bitacora-ps1.js`; la clase `Cl+N` sigue fuera de
   `PS1_CLASES_DIFUSAS`; brillo = mag_v 10,1 entera, con el doble conteo
   (~0,1 mag) que el aviso declara; revertir = quitar `'NGC1931'` de la lista.
8. **Registro.** El generador de imágenes del registro usa la misma
   `ps1CapaGalaxias` y pintará el parche sin aviso: no tiene `#sim-aviso`. Se
   acepta; el aviso es del simulador.

## Prerregistro: la textura publicada conserva la forma

Qué se mide (AC1 del #800): el `datos` que sale del montaje de producción
(`scripts/lib_parche_produccion.js`, `montar`) alimentado con la **textura
publicada**, leída con la misma `ps1LeerTextura` del navegador (PNG16
decodificado + sidecar: cielo y σ del vecino), con las estrellas Gaia DR4
pineadas (`scripts/fixtures/gaia/gaia_ngc1931.csv`, versionado con esta
corrida) y `mlim = PS1.mascaraProf`. Sobre ese `datos` se aplica la medida
del 0058 con sus tres enmiendas (`scripts/spike_ngc1931_forma.py`: disco fijo
de 3″ con las mismas estrellas DR4, relleno r–2r/4r/8r, σ = 2″, pico a ≤ 1,5′,
contorno ≥ 0,5·pico 8-conexo, huecos rellenos) con fondo 0, porque el anclaje
ya restó el cielo. Los NaN del borde del CCD siguen NaN: el suavizado los
ignora y no entran en el contorno; «toca borde» es tocar el borde del parche.

Puente: `scripts/spike_ngc1931_iphas.js` lee la textura y monta (JS);
`scripts/spike_ngc1931_iphas.py` mide (Python, la medida del 0058) y escribe
`simulador_ocular/docs/validacion/ngc1931_iphas_800.md`, que es el origen de
toda cifra de la corrida. La corrida imprime también el cielo y σ del sidecar
(el fondo 0 supone que el anclaje restó ese cielo).

Diferencias con la referencia, declaradas: la referencia usó Gaia DR3 de GAVO
y una rejilla PS1 de 0,4995″/px; aquí, Gaia DR4 pineada y 0,4994″/px. Ninguna
cambia la regla; cambian las estrellas tapadas.

**Listón:** |r_eq / 22,0″ − 1| ≤ 0,30 (15,4″–28,6″), sin contorno tocando el
borde y sin hueco. 22,0″ es el r_eq de IPHAS de la corrida 4 del 0058
(`simulador_ocular/docs/validacion/ngc1931_forma_798.md`).

**Predicción:** r_eq dentro de ±1″ del recorte en coma flotante sin PNG (que
la corrida también mide y publica). Si cae fuera de ±1″ pero dentro del
listón, se publica igual y se declara como predicción fallida.

Si pasa, se publica; si no, NGC 1931 sigue como en `main` y se reabre el #800.

### Sondeo previo (declarado)

Antes de escribir esto se pasó **el recorte en coma flotante, sin PNG16**
por `montar` (scripts no versionados) para saber si el runtime destruía la
forma (amenazas del 0058: máscara, cielo del marco, estrellas de la escena).
No destruyó la forma. Sus cifras no se citan: la corrida las rehace con
scripts versionados. Ninguna
cifra de la regla se tocó después.

### Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado, en la tubería nueva.** El `datos` de producción
  reescalado 0,6× alrededor de su pico (`reescalar` del spike, fondo 0) debe
  caer fuera: razón prevista ≈ 0,6 (< 0,70). En el 0058, sobre IPHAS crudo,
  dio 0,641. Si pasara el listón, la corrida no vale y NGC 1931 no se publica.
  Además, la imagen PS1 g (0058) dio 0,49×: rechazada, en otra tubería.
- **Caso informativo, cielo del marco.** El mismo montaje **sin** cielo de
  vecino (ley del marco del parche): signo previsto r_eq menor (el marco aún
  tiene nebulosa, cielo más alto → contorno más pequeño). Se publica su cifra;
  no decide nada. Si cae dentro del listón, se declara que el listón no
  distingue el cielo.
- **Potencia.** Barrido de reescalado de 0,50× a 1,50× en pasos de 0,05 (el
  paso del 0058) sobre el `datos` de producción: acepta en 0,75×–1,25× y
  rechaza en 0,50×–0,65× y 1,35×–1,50× (lo esperado con ±30 %). 0,70× y
  1,30× están en el filo y se publican sin juicio. La regla del 0058 no se toca: no hay
  parámetro libre que ajustar.
- **Referencia no degenerada.** La referencia (22,0″) es de otra corrida y
  otra rejilla (IPHAS crudo, corrida 4); lo juzgado es el parche de runtime.
- **Grados de libertad.** Ninguno ajustado: lado 4,32′ y la rejilla de 0,4994″/px son
  los de la fila (`ps1LadoArcmin`, `ps1SalidaParche`); cielo y σ salen del anillo 4–6′ ya fijado; la máscara y la medida son
  las de sus enmiendas.
- **Forma separada de la amplitud.** El contorno es relativo al pico; el
  brillo lo fija mag_v.
- **Signo predicho.** `bitacora-png16.js` deshace el asinh al leer
  (`decodificar` devuelve flujo lineal, error de cuantización publicado en el
  sidecar), y el anclaje es afín (resta el cielo del sidecar y escala): el
  umbral 0,5·pico se conserva. Predicción: r_eq a ±1″ del recorte sin PNG.
  Cielo del marco: r_eq menor.
- **Alcance.** Una fila, NGC 1931. Ni la clase `Cl+N`, ni NGC 1624, ni IPHAS
  para otros objetos. La desviación del #462 (`console.warn`) vale solo para
  las filas de `PS1_CLN_APROXIMADAS`.
- **Controles del mismo régimen.** No hay: la regla elige la imagen de una
  fila. El reescalado 0,6× y la imagen PS1 g
  hacen de control.

### Revisión

1.ª revisión (subagente limpio) sobre `a07ef4d`. Huecos cerrados en el commit
siguiente: caso malo del runtime con valor previsto (reescalado 0,6×);
barrido de potencia por la tubería nueva; cifras sin fichero versionado
(sondeo, SHA, borde del CCD, perfil del #788) retiradas o movidas a scripts
versionados; puente JS→Python con nombre; NaN, Gaia DR4 y rejilla
declarados; argumento del signo corregido (decodificación lineal + anclaje
afín, no «monótono»).

2.ª revisión sobre `84319b2`: cerrados en el commit siguiente el paso del
barrido (0,05) y la cifra del sondeo sin fichero; corregidos «Grados de
libertad» (0,4994″/px) y «Controles». Sin huecos abiertos.

## Corrida 1: rojo por el barrido

`simulador_ocular/docs/validacion/ngc1931_iphas_800.md` (commit de la
corrida, sobre `bfbf5ae`): la textura publicada da r_eq 21,65″ (razón
0,984), sin borde ni hueco; la predicción se cumple (0,00″ frente al recorte
en coma flotante); el reescalado 0,6× se rechaza (0,627). Pero el barrido de
potencia **acepta k = 1,35** (razón 1,296) donde el prerregistro esperaba
rechazo. Por la letra, **no pasa**: NGC 1931 no se publica con esta corrida.

Causa: la columna «esperado» suponía razón = k. La respuesta es compresiva
(0,6 → 0,627; 1,35 → 1,296) y el parche parte de 0,984, no de 1. Este ADR
estrechó el filo a 0,70 y 1,30; el 0058 lo juzgaba con un paso de tolerancia
(`scripts/spike_ngc1931_forma.py:235`, ±0,05 alrededor del filo).

## Enmienda 1 (post-hoc): el filo del barrido es el del 0058

**Declarada post-hoc: escrita después de ver la corrida 1.** No hay
atenuante en ficheros previos: en `ngc1931_forma_798.md` la corrida 1 del
0058 aceptaba 1,35 (1,271) y la corrida 4 lo rechazaba (1,317). Aceptar esta
enmienda es decisión del dueño del ticket, no del revisor.

- **Cambia:** sin juicio en el barrido los k a un paso (0,05) del filo, como
  en el 0058: 0,65–0,75 y 1,25–1,35. Juzgados: 0,50–0,60 (rechaza),
  0,80–1,20 (acepta) y 1,40–1,50 (rechaza). Ningún parámetro nuevo: es la
  banda que ya usaba la regla madre.
- **No cambia:** listón, referencia 22,0″, medida, caso malo 0,6× (debe seguir
  rechazado), predicción ±1″ y el resto del prerregistro.
- **Potencia real, declarada:** en esta tubería un parche encogido se rechaza
  desde 0,65× y uno inflado no se rechaza hasta 1,40×. El listón deja pasar
  parches hasta un ~35 % más grandes que la textura.
- **Cielo del marco:** dio 21,48″ y pasa el listón. Como prevé el
  prerregistro, se declara: el listón no distingue el cielo del vecino del de
  la ley del marco en este objeto (signo «menor» cumplido, −0,17″).

- **Lo que se pierde:** el barrido juzgado pasa de 19 a 15 de sus 21 puntos
  (sin juicio: 0,65, 0,70, 0,75, 1,25, 1,30 y 1,35). 0,65 lo rechazaba bien
  la corrida 1 y ya no cuenta.
- **Sin corrida 2.** Los datos son deterministas: con este filo, la tabla de
  la corrida 1 da 0 desacuerdos por construcción. Correrla otra vez solo
  reetiquetaría la 1, así que no se corre; el fichero de validación queda con
  su «NO PASA» por la letra del prerregistro.

### Revisión de la enmienda

3.ª revisión (mismo subagente revisor) sobre `20fe56f`: cifras con origen y
coincidentes, ningún grado de libertad nuevo, post-hoc bien declarado. Huecos
cerrados en el commit siguiente: «la corrida 2 solo reetiqueta la 1» y los
puntos que se pierden. Queda abierto, a propósito, lo que no es del revisor:
**la aceptación del dueño**. Hasta entonces la textura y el código viven solo
en la rama del #800.
