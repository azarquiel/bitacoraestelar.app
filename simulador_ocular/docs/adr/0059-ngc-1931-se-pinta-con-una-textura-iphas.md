# 0059 · NGC 1931 se pinta con una textura IPHAS Hα generada fuera de línea

Fecha: 2026-12-14
Estado: prerregistro, sin corrida
Ticket: #800
Enmienda a: [0058](0058-ngc-1931-abre-sin-medir-como-nebulosa-aproximada.md) (aplica su «Decisión» con imagen IPHAS)

## Contexto

El ADR 0058 decidió abrir NGC 1931 como nebulosa aproximada, pero su regla de
forma rechazó PS1 g (r_eq 0,49× el de IPHAS) y no había camino para entregar
IPHAS. El #788 intentó leer el FITS de IPHAS a mano y su decodificador RICE
falló en 2 de 4 ficheros. Además, IPHAS solo sirve por http sin TLS
(`http://www.igapsimages.org/…` redirige a `http://www.star.ucl.ac.uk/IGAPS/…`).

Imagen: CCD r598669-1, Hα, 0,333″/px, seeing 0,97″,
SHA-256 `d17545bfc9e8b5032175d044cc9a4579b60090530b0200f5488fa968b781cf5c`
(5 604 480 bytes, descargado el 2026-12-14). NGC 1931 cae a 1,7′ del borde
del CCD por un lado.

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
   descomprime el CCD, lo reproyecta (bilineal) a una rejilla TAN de 0,5″/px
   centrada en la fila del catálogo, con el lado de la fila
   (`ps1LadoArcmin(r_e)` = 4,32′, 519 px), y mide en el CCD el cielo (mediana)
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
publicada** (PNG16 decodificado con `bitacora-png16.js` + sidecar: cielo y σ
del vecino), con las estrellas Gaia DR4 pineadas
(`scripts/fixtures/gaia/gaia_ngc1931.csv`) y `mlim = PS1.mascaraProf`. Sobre
ese `datos` se aplica la medida del 0058 con sus tres enmiendas
(`scripts/spike_ngc1931_forma.py`: disco fijo de 3″, relleno r–2r/4r/8r,
σ = 2″, pico a ≤ 1,5′, contorno ≥ 0,5·pico 8-conexo, huecos rellenos) con
fondo 0, porque el anclaje ya restó el cielo.

**Listón:** |r_eq / 22,0″ − 1| ≤ 0,30 (15,4″–28,6″), sin contorno tocando el
borde y sin hueco. 22,0″ es el r_eq de IPHAS de la corrida 4 del 0058
(`simulador_ocular/docs/validacion/ngc1931_forma_798.md`).

Si pasa, se publica; si no, NGC 1931 sigue como en `main` y se reabre el #800.

### Sondeo previo (declarado)

Antes de escribir esto se pasó **el recorte en coma flotante, sin PNG16**
por `montar` para saber si el runtime destruía la forma (amenazas del 0058:
máscara, cielo del marco, estrellas de la escena). Dio r_eq 21,66″; el mismo
recorte sin montar, 21,75″. Ninguna cifra de la regla se tocó después. La
corrida prerregistrada es la de la textura publicada, que añade la
cuantización asinh16 y el sidecar.

### Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado.** (a) La imagen PS1 g del 0058 da 0,49× → fuera.
  (b) Un parche cuyo cielo se lea mal hacia arriba (el marco a 2,16′ aún tiene
  nebulosa: 51 cuentas a 2–3′ frente a 42,0 de cielo, #788) recorta el
  contorno; el caso malo concreto se corre: el mismo montaje **sin** cielo de
  vecino (ley del marco) debe dar r_eq distinto del de la textura, y se
  publica su cifra. Si el caso (b) pasara también el listón, el listón no
  distingue el cielo y se declara así, sin cambiarlo.
- **Potencia.** La regla es la del 0058 sin cambios; su barrido de
  reescalado 0,50×–1,50× y de huecos ya está publicado allí. No se ajusta
  ningún parámetro aquí: no hay rango libre que barrer.
- **Referencia no degenerada.** La referencia (22,0″) es de otra corrida y
  otra rejilla (IPHAS crudo, corrida 4); lo juzgado es el parche de runtime.
- **Grados de libertad.** Ninguno ajustado: lado 4,32′ y 0,5″/px son los del
  0058; cielo y σ salen del anillo 4–6′ ya fijado; la máscara y la medida son
  las de sus enmiendas.
- **Forma separada de la amplitud.** El contorno es relativo al pico; el
  brillo lo fija mag_v.
- **Signo predicho.** La cuantización asinh16 y el anclaje (resta del cielo y
  factor) son monótonos por píxel: r_eq igual a ±1 px (0,5″) que el sondeo.
  El caso (b): r_eq menor que con vecino (cielo más alto → contorno más
  pequeño).
- **Alcance.** Una fila, NGC 1931. Ni la clase `Cl+N`, ni NGC 1624, ni IPHAS
  para otros objetos.
- **Controles del mismo régimen.** No hay: la regla elige la imagen de una
  fila. Los casos (a) y (b) hacen de control.

### Revisión

Pendiente.
