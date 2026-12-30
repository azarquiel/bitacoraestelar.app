# Mapa interactivo de la Vía Láctea

Visor de objetos del catálogo Messier situados sobre la Vía Láctea, con fichas
de observación visual. Se incrusta en una página de WordPress.

Cada objeto observado aparece como un punto de color sobre la galaxia, en su
**posición física real**, calculada a partir de sus coordenadas galácticas.
Al pulsarlo se abre su ficha: las notas de la sesión, aumento por aumento,
con los bocetos de lo que se vio por el ocular.

Al **alejar el zoom** más allá de la galaxia, la vista se funde con un **atlas
del Grupo Local**: la Vía Láctea se encoge hasta ser un punto y aparecen las
galaxias observadas fuera de ella. Y al **acercarlo del todo sobre el Sol**, al
revés: la galaxia se funde en el **vecindario solar**, las estrellas registradas
a menos de 1500 años luz vistas en 3D desde casa.

**Cada escala enseña lo suyo y no repite a la vecina.** El vecindario solar es
**solo de estrellas** (el espacio profundo cercano —Barnard 33 está a 1.500 al—
se queda en la galaxia, y así su leyenda de clases espectrales es cierta), la
vista de la galaxia **no marca las estrellas que ya enseña el vecindario**, y el
atlas del Grupo Local solo se queda con lo extragaláctico. El reparto lo decide
`VLVecindarioCatalogo.enVecindario()`; buscar una estrella cercana lleva
directamente al vecindario, como buscar una galaxia lleva al atlas.

Los **mandos** siguen el mismo reparto: el cambio cenital/canto, los giros y la
**leyenda** son de la escala que manda, y las demás se esconden. Quién manda y
qué es suyo lo decide `VLCapas` (`mapa/js/via-lactea-capas.js`, pura, con test
en `scripts/test_capas_controles.js`); el `display` lo aplica
`aplicarControlesDeCapa()` en `via-lactea-app.js`, en un solo sitio.

---

## Qué hace

- **Dos vistas de la galaxia**: cenital (desde el polo norte galáctico) y de
  canto (el disco de perfil). Son los dos extremos de un único mando, el
  abatimiento: 0° es la cenital y 90° la de canto. El relevo de una foto a otra
  es un fundido corto, y en los dos últimos grados la de perfil ya se ve
  montada sobre el disco casi de canto, así que el cambio no da ningún salto.
- **Zoom y desplazamiento**: rueda del ratón, pellizco táctil, arrastre.
- **Rotación**: se puede girar el mapa para poner el norte donde se quiera.
  Las etiquetas de los objetos permanecen siempre legibles.
- **Tránsito al Grupo Local**: al hacer *zoom out* por debajo de un umbral
  (una décima parte del tamaño original, configurable), la imagen de la galaxia
  funde hacia una capa de atlas dibujada detrás. El relevo es continuo: la
  galaxia, al encogerse, pasa a ser el punto «Vía Láctea» del centro del atlas,
  y siguiendo el zoom out aparecen las galaxias observadas.
- **Tránsito al Vecindario Solar**: el simétrico al anterior, pero al hacer
  *zoom in* **sobre el Sol**. La galaxia funde hacia una escena 3D de las
  estrellas registradas a menos de **1500 años luz**, con el Sol en el origen y
  cada estrella en su color real de Gaia; al pulsar una se abre su ficha, igual
  que en la galaxia. Entrar exige tener el Sol centrado (el botón
  **Volver al Sol** lo centra de un toque); una vez dentro, la escena se queda hasta que se aleja bastante (2500 al), para
  que el vaivén del zoom no mezcle las dos imágenes.
- **Centrar la escena en un objeto** (épica #420): en el Grupo Local, en el
  vecindario solar y en el mapa de la galaxia, el botón **Centrar** de la ficha
  pone una galaxia, una estrella o un objeto en el centro (en la galaxia, sin
  tocar el zoom; la pastilla ofrece **Volver al Sol**), y la cámara gira y se acerca alrededor de ella. Sirve
  para estudiar un conjunto lejos del origen —el grupo de M81, el subgrupo de
  M31, las estrellas que rodean a una dada— sin que el Sol o la Vía Láctea
  manden en el encuadre. Centrar solo mueve la cámara: las distancias siguen
  siendo al origen. Mientras el centro está desplazado, una pastilla arriba a
  la izquierda dice qué está centrado y ofrece **Volver al Sol** o **Volver a
  la Vía Láctea** (también con la tecla `Inicio`). Para no saltar de escala sin
  querer, el zoom se queda dentro de la escena hasta que se vuelve al origen.
- **Buscador** de objetos con autocompletado. Además de los objetos del
  registro, localiza **cualquier objeto** (también fuera de la Vía Láctea)
  resolviéndolo en SIMBAD; centra, amplía o aleja según convenga y lo resalta.
- **Leyenda dependiente de la vista**, interactiva (pulsar un tipo lo oculta o
  lo muestra):
  - En la galaxia, por **tipo de objeto** (cúmulos, nebulosas, resto de
    supernova…).
  - En el Grupo Local, por **clase de Hubble** de cada galaxia (elíptica,
    lenticular, espiral, espiral barrada, irregular).
- **Fichas de observación** en una ventana superpuesta, con pestañas por
  aumento, zoom sobre los bocetos y anexos de detalle.
- **Descubrir observaciones de otros observadores**: con un observador
  seleccionado, los objetos que no ha observado (pero sí otros) se dibujan como
  un anillo hueco; al pulsarlos, la ficha lista las demás observaciones que hay
  de ese objeto, cada una con el viaje en el que se registró. El botón
  **← Descubrir** lleva a esa lista desde cualquier ficha. Es configurable
  (`observacionesAjenas.activo`).
- **Explorado – no confirmado**: los intentos fallidos también se ven. Un objeto
  que alguien intentó y nadie (o el observador seleccionado) ha visto se dibuja
  como un **triángulo hueco**, y el selector de estado reparte el catálogo en
  **Confirmados · No confirmados · Por explorar**. Ver
  [más abajo](#explorado--no-confirmado).
- **Recorrer un viaje interestelar**: una sesión de observación (la salida de un
  observador una noche) se puede ver dibujada. Quedan solo los objetos de esa
  salida, unidos por una **línea dorada** que va de uno a otro en el orden en que
  se observaron, con un punteado que corre hacia el destino. Se elige en el combo
  *Viajes interestelares* —solo tiene contenido con un observador seleccionado,
  porque un viaje es de alguien— o se llega directo con `mapa.html?viaje=<id>`,
  el enlace que reparte *Mis viajes*.

El catálogo de la Vía Láctea contiene, de partida, **30 objetos**:

| Tipo | Color | Nº |
|---|---|---|
| Cúmulo globular | `#d7a4ff` violeta | 13 |
| Cúmulo abierto | `#8aff9e` verde | 8 |
| Nebulosa planetaria | `#5fe0c8` verde azulado | 5 |
| Nebulosa de emisión | `#ff8a80` rojizo | 3 |
| Resto de supernova | `#7ec8ff` azul | 1 |

Los objetos ya no están escritos a mano en un `.js`: los sirve el **plugin
Bitácora Registro** desde la base de datos (ver la carpeta `registro/`).

---

## Los archivos

| Archivo | Qué es | Dónde va |
|---|---|---|
| `mapa.html` | Fragmento HTML para pegar en la página | Editor de WordPress |
| `js/via-lactea-config.js` | **Ajustes**. El único que se edita a menudo | Servidor (`/bitacora-mapa/js/`) |
| `js/via-lactea-app.js` | La lógica del visor de la galaxia | Servidor (`/bitacora-mapa/js/`) |
| `js/grupo-local.js` | La capa del atlas del Grupo Local | Servidor (`/bitacora-mapa/js/`) |
| `js/vecindario-solar.js` | La capa de las estrellas cercanas al Sol (dibujo) | Servidor (`/bitacora-mapa/js/`) |
| `js/via-lactea-duplicados.js` | Una estrella, un marcador: fusiona los nombres duplicados de `OBJECTS` al cargar | Servidor (`/bitacora-mapa/js/`) |
| `js/via-lactea-vecindario-catalogo.js` | Qué estrellas entran en esa escena y cómo funde | Servidor (`/bitacora-mapa/js/`) |
| `js/via-lactea-centro.js` | Centro de la escena: proyección respecto al objeto centrado y vuelo de la cámara (pura) | Servidor (`/bitacora-mapa/js/`) |
| `js/via-lactea-escena3d.js` | Escena 3D compartida por el Grupo Local y el vecindario: cámara, gestos, rejilla, marcadores y bucle | Servidor (`/bitacora-mapa/js/`) |
| `js/via-lactea-viaje.js` | La ruta de un viaje: orden, tramos y trazo dorado | Servidor (`/bitacora-mapa/js/`) |
| `datos-publico.php` | Sirve la parte pública de los datos sin arrancar WordPress ([ADR 0003](docs/adr/0003-los-datos-publicos-son-un-fichero.md)) | Servidor (`/wp-content/uploads/bitacora/`) |
| `images/` | Imágenes del mapa (cenital, de canto y bocetos) | Servidor (`/bitacora-mapa/images/`) |

Los **datos** (objetos y fichas) los escribe el plugin en
`uploads/bitacora/datos-publico.js` cada vez que cambia la base, y los sirve
`datos-publico.php` sin arrancar WordPress. Mismo formato `OBSERVADORES` /
`OBJECTS` / `OBSERVACIONES` / `VIAJES` que el antiguo `via-lactea-datos.js`.
La sesión (`OBSERVADOR_ACTIVO`, `SESION_INICIADA`) va aparte, sin caché, en
`/wp-json/bitacora/v1/sesion.js`. `/wp-json/bitacora/v1/datos.js` sigue
emitiendo las dos partes juntas y de paso rehace el fichero.

**Por qué los `.js` van por FTP y no pegados en el editor.** El editor de
bloques de WordPress escapa el carácter `&` al guardar: convierte cada `&&`
del código en `&#038;&#038;`, lo que rompe el JavaScript con un `SyntaxError`.
Sirviéndolos como archivos `.js`, el servidor los entrega intactos. El
fragmento `mapa.html` que sí se pega **no contiene lógica**.

---

## Instalación en WordPress

### 1. Subir los archivos JavaScript

Por FTP (o el gestor de archivos del hosting), sube a la carpeta que sirva la
ruta `/bitacora-mapa/js/` **todos** los `.js` de `mapa/js/`. La lista exacta y,
sobre todo, **el orden en que se cargan** están al final de `mapa.html`, que es
la fuente de la verdad: hay dependencias entre ellos (`via-lactea-viaje.js` antes
que las capas que lo usan, `bitacora-gaia-color.js` antes que el vecindario…).

Aparte, `datos-publico.php` va a `/wp-content/uploads/bitacora/`: sin él, el
mapa no recibe datos. Y `bitacora-penumbra.js` (de `resources/js/`), a la misma
carpeta: sin él, la ficha de una imagen simulada sale sin el aviso de penumbra.

> WordPress **no permite** subir archivos `.js` desde la biblioteca de medios.
> Hay que hacerlo por FTP.

### 2. Subir las imágenes

En `/bitacora-mapa/images/`:

- `The_best_Milky_Way_map_by_Gaia.webp` — la **vista cenital** de la galaxia.
  Se sirve localmente (no desde un servidor externo) para que cargue rápido.
- `MilkyWay_25J14_40KPC_Edge_10K.webp` — la **vista de canto**.
- Una subcarpeta por cada objeto (`m1/`, `m30/`, `ngc40/`…) con sus bocetos
  en `.webp`. Los nombres siguen el patrón `{objeto}_{aumento}x.webp`
  (por ejemplo `m30_70x.webp`, `m30_216x.webp`) y los anexos añaden un sufijo
  descriptivo (`m30_216x_anillo.webp`).

### 3. Crear la página

En WordPress: **Páginas → Añadir nueva**. Añade un bloque **HTML personalizado**
y pega dentro todo el contenido de `mapa.html`. Publica.

Si tus rutas no coinciden, ajusta las del final del fragmento:

```html
<script src="/bitacora-mapa/js/via-lactea-config.js?v=1"></script>
<script src="/wp-content/uploads/bitacora/datos-publico.php"></script>
<script src="/wp-json/bitacora/v1/sesion.js"></script>
<script src="/bitacora-mapa/js/via-lactea-viaje.js?v=1"></script>
<script src="/bitacora-mapa/js/grupo-local.js?v=1"></script>
<!-- …y el resto, en el orden que trae mapa.html… -->
<script src="/bitacora-mapa/js/via-lactea-app.js?v=1"></script>
```

### 4. La caché: el paso que todos olvidan

El `?v=1` del final de cada ruta es un **número de versión**. Los navegadores
y WordPress guardan copia de los `.js`, y mientras ese número no cambie
seguirán usando la copia antigua.

**Cada vez que subas una versión nueva de un archivo, incrementa su `?v=`**
(de `?v=1` a `?v=2`, etc.). Si usas un plugin de caché, vacíala también. Un
truco cómodo: usar la fecha, `?v=20260715`.

Esto vale para `/bitacora-mapa/js/`, que se cachea 7 días. Los `.js` de
`/wp-content/uploads/bitacora/` van sin `?v=` (`resources/.htaccess`, `no-cache`).

---

## Rendimiento de carga

El mapa prioriza aparecer cuanto antes:

- La **imagen cenital** (la crítica) se sirve **localmente en WebP**, con
  `fetchpriority="high"` y `decoding="async"`.
- La **imagen de canto** pesa ~6 MB y solo hace falta en la vista de perfil.
  No se carga en el arranque: su URL está en `data-src` y `via-lactea-app.js`
  la carga **en segundo plano** cuando el navegador está ocioso (o al llevar el
  abatimiento a 90°). Así deja de competir con el primer pintado.

Si quieres afinar más, una versión de la cenital a menor resolución reduciría
aún más el tiempo de carga sin pérdida visible al zoom inicial.

---

## Ajustes (`via-lactea-config.js`)

Es el único archivo pensado para editarse. Todo está comentado dentro.

```javascript
sol: {
  cenital: { x: 50.00, y: 69.93 },  // posición del Sol, en % de la imagen
  canto:   { x: 30.07, y: 49.98 }
},
nucleo: {
  cenital: { x: 50.00, y: 50.00 },  // centro de giro del mapa
  canto:   { x: 50.00, y: 50.00 }
},
fisica: {
  anchoImagenAl: 130462,            // ancho de la imagen en años luz (40 kpc)
  distanciaSolNucleoAl: 26000
},
giros: {
  giroAzimutalCanto: false,  // 🛰️ girar el punto de vista alrededor de la galaxia
  giroPlanoCanto: false,     // 🌀 girar la imagen de canto "como una foto"
},
busqueda: {
  parpadeoSegundos: 3,       // cuánto parpadea el objeto encontrado
  avisoSegundos: 3,          // duración del aviso "no encontrado"
  zoom: 15,                  // aumento al centrar en un objeto de la galaxia
  resolver: '/wp-json/bitacora/v1/resolver',  // endpoint para buscar objetos NO registrados
  margenExtragalactico: 1.8  // "aire" alrededor del objeto al enfocarlo en el atlas
},
grupoLocal: {
  umbral: 0.1,        // fracción del tamaño original en la que EMPIEZA el fundido al atlas
  umbralFinal: 0.04,  // fracción en la que el fundido está COMPLETO (solo atlas)
  escalaMinima: 0.0015, // zoom out máximo (menor = se llega más lejos en el atlas)
  autoGiro: 0.0004    // giro ambiental lento del atlas
},
vecindario: {
  zoomMaximo: 6500,   // tope de zoom cuando el Sol está centrado (fuera de ahí, 25)
  proximidad: 0.28,   // cuánto debe acercarse el Sol al centro para poder entrar
  fovInicioAl: 4000,  // campo (al) en que EMPIEZA el fundido a la escena
  fovFinalAl: 1500,   // campo (al) en que el fundido está COMPLETO
  fovSalidaAl: 2500,  // ya dentro, campo hasta el que la escena aguanta (histéresis)
  fovMinAl: 8,        // lo más cerca que se puede llegar (radio, al)
  distMaxAl: 1500,    // radio del vecindario: qué estrellas entran
  autoGiro: 0.0006    // giro ambiental lento de la escena
},
observacionesAjenas: {
  activo: true        // descubrir observaciones de otros observadores (ver abajo)
},
zoomFicha: { maximo: 5 },    // zoom sobre los bocetos de las fichas
fundido:   { duracionMs: 600 },
marcadores:{ puntoDiametro: 5, textoTamano: '11px' }
```

Los tres interruptores de `giros` activan o desactivan funcionalidades
completas cambiando una sola palabra.

**El vecindario toma el control al entrar.** En cuanto su fundido pasa de la
mitad viniendo de fuera, la app remata el acercamiento de golpe: Sol al centro y
el zoom de la escena (`fovFinalAl × 0,8`), en vez de dejar la vista a medio
fundido con la galaxia gigante translúcida por detrás. Lo decide
`fundidoVecindario().tomarControl` y lo aplica `updateVecindario()`. Solo al
entrar: al alejar, la escena deja marchar con su histéresis de siempre.

Al tocar el **radio del vecindario** (`distMaxAl`) hay que mover con él los
campos de visión, o la escena se vuelve opaca con las estrellas más lejanas ya
fuera de cuadro: `fovFinalAl` debe ser **≳ 0,84 × `distMaxAl`**, y `fovSalidaAl`,
un valor intermedio entre `fovFinalAl` y `fovInicioAl`.

> El **zoom out máximo** se amplía además de forma automática si hace falta:
> si el objeto más lejano del catálogo (o uno buscado) queda fuera del alcance
> de `escalaMinima`, el visor permite alejar más hasta que sea visible.

### Descubrir observaciones de otros observadores (`observacionesAjenas.activo`)

Cuando hay un observador seleccionado en el filtro, esta opción cambia lo que
ocurre con los objetos que **ese** observador aún no ha observado (pero **sí**
otros):

- `true` (por defecto): esos objetos **no se ocultan**, se marcan como **por
  visitar** en las **tres vistas**: Vía Láctea, atlas del Grupo Local y
  vecindario solar. El cambio es de **símbolo**, no de brillo: en vez del punto
  lleno con halo se dibuja un **anillo hueco** del color del objeto, algo mayor
  (`ANILLO_NO_VISITADO`). Lo único que se apaga —y poco— es el rótulo
  (`grisNoVisitado` / `OPACIDAD_NO_VISITADO`). La regla y las constantes son
  únicas (`VLObservadores.atenuadoPorObservador`, en
  `via-lactea-observadores.js`); cada vista solo las aplica con su técnica
  (CSS en los marcadores de la galaxia, dibujo en los dos lienzos). Al pulsar
  uno, su ficha muestra la
  información básica con el rótulo **NO VISITADO** y la lista de las
  observaciones que sí hay de él.
- `false`: comportamiento clásico. Los objetos que el observador seleccionado no
  ha observado simplemente **se ocultan**.

Ocultar sigue la misma regla única (`VLObservadores.visiblePorObservador`) en las
tres vistas: lo que no ha observado nadie relevante desaparece del mapa, del
atlas del Grupo Local y del vecindario solar por igual.

Un objeto con **más de una observación** no abre ninguna directamente: al pulsarlo
se enseña esa misma lista con el rótulo **OBSERVACIONES** para que el usuario
elija cuál mirar (`VLViaje.hayQueElegir`). Con una sola, la ficha se abre sin
rodeos.

Si el **observador seleccionado** en el cuadro de mando tiene observación del
objeto, en cambio, se abre directamente **la suya** sin pasar por la lista: la del
**viaje** en curso o, sin viaje, la **más reciente** en el tiempo
(`VLViaje.observacionDe`). La lista queda para «Todas las observaciones», donde no
hay un observador al que atribuir la elección.

El botón **← Descubrir** lleva a esa misma lista, y no solo se usa para volver:
aparece en **cualquier** ficha cuyo objeto tenga más observaciones que la que se
está viendo (entonces el rótulo del panel es **OTRAS OBSERVACIONES**). Cada
observación se lista con el observador, **cuándo** se hizo y **con qué**
—«Israel Pérez de Tudela Vázquez / 12 ago 2026 · Nave Excalibur · 18" f/4.5»,
con el mismo rótulo de telescopio que la ficha (`BitacoraEquipo.rotuloNave`; sin
telescopio de la flota, el instrumento escrito a mano)—, de la más reciente
a la más antigua (las que no traen fecha, al final). La fecha es la de la
observación y, si no la tiene, la noche de su viaje. Se identifican por índice,
no por observador: uno mismo puede haber visitado el objeto en dos salidas
distintas, y las dos se pueden abrir.

### Explorado – no confirmado

Cada observación lleva un `resultado`: `visto`, `detectado_no_visto` o
`no_visto` (épica #393; el glosario está en `CONTEXT.md`). Las tres vistas se
preguntan lo mismo, y lo contesta una sola regla,
`VLObservadores.resultadoDe(id)`: **`visto`** si alguna fila lo es,
**`explorado`** si hay filas pero ninguna vista, y **`no_visitado`** si no hay
ninguna. Con observador seleccionado mira solo sus filas; con «Todas las
observaciones», las de cualquiera. Una fila sin `resultado` (caché antigua)
cuenta como vista.

> «Tener ficha» **ya no** quiere decir «visto»: `getFicha(id)` devuelve
> también un intento fallido. Lo que decide el símbolo, el filtro y los
> recuentos es `resultadoDe`. Lo vigila `node scripts/test_observadores.js`.

- **Símbolo** (`VLObservadores.simboloDe`): punto lleno con halo si se vio,
  **triángulo hueco** del color del tipo si se intentó y no se vio, y anillo
  hueco si está por explorar. El triángulo no distingue los dos subtipos de no
  visto. Su tamaño está en `TRIANGULO_NO_CONFIRMADO`, junto al anillo, y su área
  de clic es de 24 px.
- **Selector de estado** (`#mw-estado`): cuatro opciones excluyentes,
  **Todo · Confirmados · No confirmados · Por explorar**, cada una con su
  recuento y con el mismo símbolo que en el mapa, así que el selector hace de
  leyenda. Las tres últimas reparten el catálogo sin solaparse.
- **Resumen sin abrir nada** (`VLObservadores.resumenDe`): al pasar el ratón o
  enfocar un objeto sale una línea como «▲ No confirmado · 3 intentos · último
  12 ago 2026 · Luna», o «● Confirmado por 2 · 1 no confirmado» si unos lo
  vieron y otros no.
- **La pantalla del objeto**: al pulsar un triángulo se abre con el rótulo
  **EXPLORADO – NO CONFIRMADO**. Arriba va el balance («2 lo confirmaron · 1 no
  lo confirmó») o, si nadie lo ha visto, «Nadie lo ha confirmado todavía · N
  intentos». Después va la lista de todos los intentos, de éxito y de fallo.
  Cada fila de fallo lleva ▲ y borde discontinuo, fecha, nave, cielo (Bortle o
  SQM), aumentos, motivo, subtipo y el arranque de la nota de *Exploración*. Las
  filas propias dicen «Tú». Con más de 8 filas la cabecera queda fija.
- Abrir un intento fallido lo abre en su pestaña de **Exploración**, que es
  donde se cuenta qué se probó.
- **Reintentar**: en un intento **propio** no confirmado, la ficha ofrece el
  enlace al formulario con `?derivar=<id>`. Copia objeto, nave y base, pero
  **no** el resultado ni el motivo: el nuevo intento nace «Visto».

> Solo se aprecia cuando hay **varios observadores** con observaciones en la base
> de datos: con uno solo no hay nada "ajeno" que descubrir y el mapa se ve igual.

---

## Cómo se colocan los objetos

Los objetos **no se sitúan a ojo**, y ya **no hay que calcular su posición a
mano**. Al registrar un objeto, el plugin lo resuelve en **SIMBAD** (obtiene
sus coordenadas, su distancia y su tipo morfológico) y calcula automáticamente
dónde pintarlo. El procedimiento —el mismo, lo haga el plugin o se compruebe a
mano— es:

1. Se parte de las coordenadas ecuatoriales reales del objeto (RA, Dec) y su
   distancia al Sol.
2. Se convierten a **coordenadas galácticas** (longitud `l`, latitud `b`) con
   la fórmula estándar (polo norte galáctico en RA 192,85948°, Dec 27,12825°).
3. Se proyectan sobre cada imagen con la escala física real: la imagen abarca
   40 kpc (130 462 años luz), y el núcleo galáctico está anclado en el centro,
   `(50, 50)`. Las dos fotos son cuadradas y comparten esa escala, así que en la
   vista de canto la altura sobre el plano se mide igual que la distancia en el
   plano: `y = 50 − d·sen(b) / 130 462 · 100`, con la misma exageración
   (`inclinacion.alturaObjetos`) que levanta a los objetos al abatir el disco.
   Así, al llegar a 90°, cada objeto se queda a la altura en la que estaba un
   grado antes. Las `y` tabuladas en `OBJECTS.edge` solo se usan si al objeto le
   faltan las coordenadas galácticas: iban por su cuenta (medían unas 0,59 veces
   la altura real) y hacían saltar a todo el halo hacia el plano.

> Detalle: las constantes de esta proyección están **duplicadas** en el visor
> (`via-lactea-config.js`) y en el plugin PHP. Si cambias la imagen del mapa o
> la posición del Sol, actualiza ambos.

El campo `coords` de cada objeto conserva ese dato de forma legible:

```javascript
coords: 'l ≈ 9,9°, b ≈ -7,6° · ~10.400 años luz del Sol'
```

Los objetos **extragalácticos** llevan además `l`, `b`, `dist` (años luz) y
`tipo` (clase de Hubble), que alimentan el atlas del Grupo Local y su leyenda.

---

## El buscador

1. Si el objeto está en el **atlas del Grupo Local** (registrado o de respaldo),
   la escena **se centra en él** y queda marcado con su anillo, igual que con
   el botón «Centrar» de la ficha. Una estrella del vecindario solar se centra
   de la misma forma en esa escena. Si el centro estaba desplazado en otra
   escala, vuelve antes al origen: la búsqueda siempre puede saltar de escala.
2. Si es un objeto **registrado de la Vía Láctea**, se centra en el mapa con
   zoom-in y parpadea unos segundos.
3. Si **no está en el registro**, se resuelve en SIMBAD (endpoint `/resolver`)
   y se lleva la vista hasta él:
   - **galáctico** → zoom-in en el mapa, con un punto de mira temporal;
   - **extragaláctico** → zoom-out al atlas, enmarcándolo y resaltándolo.

Una estrella fusionada (ver «Una estrella, un marcador») también se encuentra por
cualquiera de sus nombres descartados, que viajan en `alias`.

---

## Estructura de los datos

Cuatro bloques que emite el plugin: `OBSERVADORES`, `OBJECTS`, `OBSERVACIONES` y
`VIAJES` (los tres primeros, en el mismo formato que el antiguo
`via-lactea-datos.js`).

### Un objeto

```javascript
{
  id: 'm30', name: 'M30 · Cúmulo globular de Capricornio', label: 'M30',
  color: '#d7a4ff', ficha: 'm30',
  coords: 'l ≈ 27,2°, b ≈ -46,8° · ~27.100 años luz del Sol',
  pdf: 'https://…/m30_inv.pdf',
  top:  { x: 43.5, y: 57.3 },   // posición en la vista cenital (%)
  edge: { x: 42.7, y: 58.9 }    // posición en la vista de canto (%)
  // y, en objetos extragalácticos: l, b, dist, tipo (clase de Hubble)
}
```

### Una estrella, un marcador

Una misma estrella puede estar registrada con varios nombres: cada observador
escribe el suyo (Sheliak, HR 7106) y el registro crea una fila por nombre, todas
con la misma posición. Los marcadores se solapaban y no se podían separar.
`js/via-lactea-duplicados.js` lo arregla **al cargar**, justo después de
`datos-publico.php` y antes de lo que lee `OBJECTS`. No modifica la base de datos.

- **Qué se fusiona:** estrellas (`tipo` estrella o carbono) con la misma `l`, `b`
  y distancia. Objetos de otro tipo en el mismo sitio (IC 1396 y Tr 37) no se tocan.
- **Qué nombre gana** (el más común, por esta prioridad; a igualdad, la fila con
  más observaciones y después el id):
  1. nombre propio (Sheliak)
  2. Bayer o Flamsteed (Bet Lyr, 10 Lyr)
  3. HR
  4. HD
  5. SAO
  6. el resto de catálogos (HIP, BD, TYC…)
- **Qué pasa con las demás:** salen de `OBJECTS`; sus observaciones se añaden **al
  final** de las de la canónica (los índices que ya tenía no cambian); los viajes
  que pasaban por ellas pasan por la canónica; y su nombre queda en
  `alias: ['HR 7106']`, que el buscador usa para encontrarla.
- **Límite:** dos estrellas distintas con coordenadas idénticas se fundirían
  (también se verían como un solo punto). Hasta hoy no ha pasado.
- **De raíz (#435):** el registro ya no crea la fila: si la estrella existe con otro
  nombre, la observación cuelga de la existente (lo escrito queda en su
  `objeto_etiqueta`), y una migración única funde las filas que ya estaban
  duplicadas. Esta fusión de lectura se queda como red de seguridad.

Test: `node scripts/test_duplicados.js`.

### Su ficha

`OBSERVACIONES` es un mapa `id → lista de observaciones`. Cada observación
tiene sus metadatos y una lista de **entradas**, una por aumento, más una
opcional de **Exploración** (síntesis o retos, sin datos de ocular):

```javascript
m30: [{
  observador: 'autor',
  fecha: null,
  lugar: 'SQM-L 21.40 · IR -1.3º · 18º amb.',
  instrumento: 'Stargate 18”',   // texto libre (observaciones escritas a mano)
  nave: { nombre: '', apertura_mm: 457, focal_mm: 2057, f_ratio: 4.5 },
  resultado: 'visto',       // o 'detectado_no_visto' / 'no_visto'
  // motivo: 'luna',        // solo en un no visto con motivo; si no, no viene
  pdf: 'https://…/m30_inv.pdf',
  defaultIndex: 1,          // qué pestaña se abre primero
  entries: [
    { boton: 'Exploración', titulo: 'M30. Exploración',
      img: null, html: '<p>…</p>' },
    { boton: '70x - 1º 10’ - 6.6mm', titulo: 'Nagler 31mm',
      img: 'm30_70x.webp', html: '<p>…</p>',
      anexos: [ { img: 'm30_98x_patas.webp', titulo: '…', pos: 'right' } ] }
  ]
}]
```

La lista permite **varias observaciones del mismo objeto** (distintas noches
o distintos observadores), y se puede filtrar por observador. Cada intento es
una fila propia: un fallo en marzo y un éxito en mayo son dos entradas, y la
forma del objeto la decide el mejor resultado (ver
[Explorado – no confirmado](#explorado--no-confirmado)).

**La nave del viaje.** La ficha abre con una tira monoespaciada: a la izquierda
la **fecha estelar** y a la derecha la **nave**, el telescopio con el que se
observó, porque la observación es tan suya como de la noche. Las **medidas van
siempre** (`18" f/4.5`) y delante el **nombre propio** solo si el tubo lo tiene
(`Excalibur · 18" f/4.5`). El rótulo lo compone `BitacoraEquipo.rotuloNave()`
—fuente única con el simulador y Mi flota— a partir de `nave`, que el plugin
saca de la tabla de telescopios; las observaciones antiguas, sin telescopio de la
flota, se quedan con el texto libre de `instrumento`.

Una entrada puede tener varias vistas de la misma imagen, en pestañas
(por ejemplo, con filtro y sin él):

```javascript
img: [
  { archivo: 'm27_98x.webp',          etiqueta: 'Sin filtro' },
  { archivo: 'm27_98x_optolong.webp', etiqueta: 'Con filtro Optolong L-Enhance' }
],
imgMode: 'tabs',
```

Las imágenes con nombre relativo (`m27_98x.webp`) se resuelven contra
`/bitacora-mapa/images/<objeto>/`; las que son una URL absoluta (subidas desde
el formulario) se usan tal cual.

Cada imagen de la lista y cada anexo llevan además `origen` (`subida` o
`simulada`). Una imagen simulada va siempre en lista, aunque sea la única de la
entrada; si hay alguna, la ficha enseña el aviso de penumbra.

### Los viajes

`VIAJES` es un mapa `id → salida`, y cada observación lleva el `viaje` al que
pertenece. Es lo que alimenta el combo y la ruta dorada:

```javascript
VIAJES = {
  '7': {
    nombre: 'Perseidas desde la sierra',   // vacío si no se le puso ninguno
    noche: '2026-08-05',
    observador: 'israel',
    objetos: ['m13', 'm92', 'm57']         // EN EL ORDEN DEL RECORRIDO
  }
}
```

El **orden lo decide el servidor** (hora ascendente y, sin hora, al final por
`id`), no el visor: así la ruta dibuja siempre la misma forma y *Mis viajes* y el
mapa cuentan el mismo recorrido.

Es un payload **público**, como el resto: lleva lo que hace falta para dibujar la
ruta y nada más. La crónica, la meteorología, el cielo y el lugar de la salida se
quedan en `/viajes/{id}`, detrás de la sesión.

Un objeto visitado que **no esté en `OBJECTS`** (sin marcador en el mapa)
desaparece en silencio de la ruta y del recuento del combo; el viaje sigue
pudiéndose seleccionar.

La ruta se lee de la pantalla: cada vértice es la posición real del punto del
marcador, con su altura sobre el plano ya incluida, y la línea se dibuja sobre
un cristal encarado a la cámara y adelantado por delante del disco. Con el
disco abatido va de objeto a objeto por el aire, en vez de quedarse pegada al
plano y desaparecer bajo la foto.

---

## Controles

El punto de vista tiene un solo mando, el **abatimiento**: 0° mira el disco
desde arriba y 90° lo mira de canto, con su propia foto y sus marcadores. No
hay botón de cambio de vista. En los dos últimos grados la foto de perfil se
va montando encima del disco casi de canto, así que al llegar al tope el
cambio ya está hecho y no se nota.


| Acción | Ratón | Táctil |
|---|---|---|
| Desplazar | Arrastrar | Arrastrar |
| Zoom | Rueda | Pellizco |
| Rotar | `Ctrl` o `Mayús` + arrastrar | Girar dos dedos |
| Abrir ficha | Clic en el punto | Toque |
| Centrar la escena (Grupo Local y vecindario) | Botón «Centrar» de la ficha | Igual |
| Volver al origen | Botón de la pastilla de arriba a la izquierda, o tecla `Inicio` | Botón |

Con el centro desplazado, la rueda y el pellizco acercan hacia el objeto
centrado y se paran antes de cambiar de escala. Para pasar a la escala vecina
hay que volver al origen y seguir con el zoom.

Y en pantalla, de arriba abajo: registrar observación, buscador, deslizadores de
rotación y abatimiento, filtro de **observador**, selector de **estado**
(Todo · Confirmados · No confirmados · Por explorar) y combo de **viajes
interestelares**; a la derecha los botones de zoom, y abajo la leyenda.

Mientras se recorre un viaje el **buscador queda en pausa**: navegar a otro
objeto rompería el recorrido. Por lo mismo, «Centrar» queda desactivado y el
viaje se ve siempre desde el origen. Se sale eligiendo «— Todo el catálogo del
observador —» o cambiando de observador.

---

## Créditos

Observaciones y bocetos: **Israel Pérez de Tudela Vázquez**, telescopio
Stargate 18”. Las fichas completas están en
[theferretofcomets.com](https://theferretofcomets.com).

Imagen cenital de la galaxia: ESA/Gaia. Vista de canto: renderizado de 40 kpc.
