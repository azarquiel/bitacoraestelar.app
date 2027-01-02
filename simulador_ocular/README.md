# Bitácora Messier — simulador de ocular

Muestra **cómo se vería un objeto del cielo a través de tu equipo concreto**:
eliges telescopio y ocular, ajustas el cielo de tu observatorio y el simulador
reproduce el campo, el brillo y —en la vista de Gaia— hasta el color de las
estrellas, tal como los verías por el ocular.

Funciona en el navegador (móvil u ordenador), **sin instalar nada y sin necesidad
de iniciar sesión** (con sesión se desbloquea un extra: ver
[*Qué cambia al iniciar sesión*](#qué-cambia-al-iniciar-sesión)). Vive en la web
WordPress del proyecto ([bitacoraestelar.app](https://bitacoraestelar.app)) como
un bloque HTML.

> El **objeto** lo elige el usuario en un selector de dos pestañas: **estrellas
> de carbono** (las ~100 del programa de la Astronomical League) o **cualquier
> objeto** (cúmulos abiertos y globulares, estrellas dobles, galaxias y nebulosas
> del catálogo local con sugerencias, o cualquier otro nombre/RA/Dec vía SIMBAD).
> El equipo y el cielo también los elige el usuario.

---

## Qué hace

- **Elige el objeto**: en el selector de pestañas, una **estrella de carbono** de
  la Astronomical League o **cualquier objeto** (cúmulos abiertos y globulares,
  estrellas dobles, galaxias y nebulosas con sugerencias del catálogo local, o
  cualquier otro nombre/coordenadas vía SIMBAD). La página abre con Y CVn: está
  lejos de la Vía Láctea y su campo de Gaia llega sin pasar por la cadena de los
  campos densos (#865). Al elegir un globular, la ficha da su brillo central y su
  radio de marea, y la vista de Gaia pinta su **halo no
  resuelto** (perfil de King) además de las estrellas individuales del catálogo. Al
  elegir una estrella de carbono, la ficha resalta su magnitud, tipo y su característico
  **color rojo-anaranjado** (mejor visible en la vista de Gaia). Al elegir una doble, la
  ficha muestra las magnitudes de las dos componentes, su separación, en qué catálogos
  aparece y un **veredicto de si tu equipo la resuelve** (ver más abajo).
- **Elige tu equipo**: telescopio y ocular de un catálogo de cientos de modelos,
  o **introdúcelos a mano** (apertura, focal y tipo óptico) si no están en la lista.
  Con **sesión iniciada**, los telescopios de **Mi flota** salen los primeros de la
  lista (con su nombre propio delante y sus características detrás). Se pueden
  poner **dos auxiliares** (Barlow, Powermate, reductor, Paracorr): se encadenan
  en orden, el primero es el que va montado más cerca del tubo.
- **Pantalla completa y descarga**: dos botones discretos bajo el círculo del ocular
  (para todos, con o sin sesión) amplían la vista a toda la pantalla o guardan la
  imagen tal y como se ve, con el mismo recorte circular.
- **Ajusta el cielo** del observador (brillo de fondo en mag/arcsec², de rural
  oscuro a urbano) y observa cómo se lava lo tenue.
- **Lecturas al instante**: aumentos, campo real, campo aparente, pupila de salida,
  brillo superficial, fondo de cielo en el ocular y **magnitud límite** del conjunto.
- **Tres vistas del mismo campo**:
  - **PanSTARRS DR1 (HiPS)** — foto real en color, sin dependencias de servidor propio.
  - **DSS (placas fotográficas)** — servidas por un proxy propio con caché LRU en disco
    (anti-estampida, ETag/304). Las sirve **SkyView** (NASA/GSFC), que las reproyecta
    con el **norte arriba**, la misma orientación que el render de Gaia; si SkyView no
    responde se cae al **archivo del ESO** (ver *Orientación del campo*).
  - **Estrellas de Gaia (Canvas 2D)** — la vista con la que se abre: posiciones y
    colores reales de las estrellas, con brillo, tamaño y color según cada
    estrella, glow de las no resueltas y **cruz de difracción** de la araña en los
    reflectores. Si Gaia no responde se muestra la placa del DSS, y un aviso bajo
    la imagen lo dice.

---

## Las piezas

| Archivo | Qué es | Dónde va |
|---|---|---|
| `ocular-wordpress.html` | Fragmento HTML del simulador (sin código) | Editor de WordPress (bloque HTML) |
| `resources/js/bitacora-ocular.js` | La lógica del simulador (óptica, fotometría, UI) | Servidor, por FTP a `…/uploads/bitacora/` |
| `../resources/js/bitacora-gaia-render.js` (compartido) | **Motor de render de estrellas de Gaia** (consulta + dibujo, `window.BitacoraGaiaRender`), extraído para reutilizarlo también desde el formulario de registro | Servidor, por FTP a `…/uploads/bitacora/` |
| `../resources/js/bitacora-penumbra.js` (compartido) | El aviso plegado «Mejor en penumbra · comprueba tu pantalla» y su prueba de tres cuadrados (`window.BitacoraPenumbra`, #908). Fuente única para el simulador, la ventana «Generar con el simulador» y la ficha del mapa: los textos y los grises solo se cambian aquí | Servidor, por FTP a `…/uploads/bitacora/` |
| ~~`resources/js/bitacora-ocular_main.js`~~ | **Código muerto**: copia antigua y duplicada del render de Gaia (su propio `spriteGaia()`, `magColor` fijo…), previa a la extracción a `bitacora-gaia-render.js`. Verificado (grep) que ningún `.html`/`.php` desplegado lo referencia. No se ha borrado a la espera de confirmación. | No desplegar |
| `resources/js/globulares-datos.js` | Catálogo de cúmulos globulares (`window.BITACORA_GLOBULARES`), generado del catálogo de Harris | Servidor, por FTP a `…/uploads/bitacora/` |
| `resources/js/estrellas-carbono-datos.js` | Catálogo de estrellas de carbono (`window.BITACORA_CARBONO`), generado del CSV | Servidor, por FTP a `…/uploads/bitacora/` |
| `resources/js/estrellas-brillantes-datos.js` | **Las estrellas que Gaia DR3 no trae** (`window.BITACORA_ESTRELLAS_BRILLANTES`): catálogo hermano de Gaia con las 108 estrellas que su detector satura, generado por `scripts/gen_hipparcos.py`. Lo cargan **el simulador y el formulario de registro**: si se sube a uno, hay que subirlo al otro | Servidor, por FTP a `…/uploads/bitacora/` |
| `resources/js/estrellas-dobles-datos.js` | Catálogo unificado de estrellas dobles (`window.BITACORA_DOBLES`), generado de los CSV | Servidor, por FTP a `…/uploads/bitacora/` |
| `resources/js/galaxias-datos.js` | Catálogo de galaxias (`window.BITACORA_GALAXIAS`), con r_e, b/a, PA, n y mag V: es el presupuesto de luz al que se ancla el parche de PS1. Generado por `scripts/gen_galaxias.py` desde el RC3 (`mapa/datos/rc3_*.tsv`), S4G para n (`sersic_s4g.tsv`) y HyperLEDA, NED y el Siena Galaxy Atlas para el ángulo que les falta a algunas alargadas (`pa_hyperleda.tsv` y `pa_ned.tsv`; sin ángulo fiable en ninguna, las de B 13,5 o más no entran, salvo A 1300-17 y A 0327-04, que llevan el de HyperLEDA con más de 20° de error). Las demás sin ángulo van a 0°. Las posiciones que el RC3 da redondeadas a 0,1 min de AR y 1′, dos mal sin estar redondeadas (#867) y diez con el centro fuera del núcleo (#924, ADR 0074 y 0077) salen de `posiciones_hyperleda.tsv`, de HyperLEDA, NED o ICRF2. Además del corte general (B < 14) entran las compañeras débiles, que el corte no coge: B de hasta 15,5, a 10′ o menos de una galaxia del corte y al norte de −30° (#418). No editar a mano | Servidor, por FTP a `…/uploads/bitacora/` |
| `resources/css/bitacora-ocular.css` | Estilos del módulo | Servidor, por FTP a `…/uploads/bitacora/` |
| `dss-proxy.php` | Proxy de placas del DSS con caché en disco acotada, de dos fuentes (`fuente=eso` y `fuente=skyview`) | Servidor, junto al JS/CSS |
| `ps1-proxy.php` | Proxy de `ps1cutouts` (STScI) con caché en disco: entrega el parche de una galaxia ya cosido de sus skycells (capa de galaxias desde imagen real) | Servidor, junto al JS/CSS |

Depende además de dos piezas **compartidas** con el resto de la web:

- `../resources/{js,css}/bitacora-base.*` — buscador de catálogo común y estilos base.
- El plugin `mapa/plugins/bitacora-registro/bitacora-registro.php` — expone el
  **endpoint público del catálogo de equipo** (ver *Acceso público*).

**Por qué el `.js`/`.css` van por FTP y no pegados en el editor.** El editor de
bloques de WordPress escapa el carácter `&` al guardar (convierte `&&` en
`&#038;&#038;`), lo que rompe el JavaScript. Servidos como archivos, llegan intactos.
El fragmento HTML que sí se pega **no contiene ni una línea de código**.

---

## Cómo funciona (el detalle técnico)

### Óptica

A partir del telescopio (focal `F`, apertura `D`) y el ocular (focal `f`, campo
aparente `AFOV`):

```
aumentos      = F / f
campo real    = AFOV / aumentos
pupila salida = D / aumentos
```

Con auxiliares puestos, `F` es la **focal efectiva**: cada uno aplica
`F × factor + extension_mm` sobre la que trae el de antes. Se admiten **dos**,
porque apilar Paracorr y Barlow es corriente, y se encadenan en orden: el
primero es el que va montado más cerca del tubo. La cuenta es una sola función,
`BitacoraEquipo.focalConAuxiliares()`, compartida con el formulario de registro.

### Magnitud límite (método del umbral de Torres Lapasió)

No es la típica regla que solo depende de la apertura. Sigue el *método del umbral*
de **J. R. Torres Lapasió** (`visib.pdf`), que tiene en cuenta el **aumento** (que
oscurece el fondo del cielo), la **transmisión** del tubo y el **brillo del cielo**:

1. Fondo del cielo visto por el ocular, oscurecido por el aumento:

   `SB0T = SQM + 5·log10(7,5·MAG / (D·√t))`, acotado a `[SQM, 27]`; con pupila de salida por debajo del d0 de Crumey (Ec. 70) se congela en su valor en d0 (ADR-0030, #342)

2. Estrella más débil visible sobre ese fondo:

   `TLM = −22,81 + 1,792·SB0T − 0,02949·SB0T² + 2,5·log10(D²·t)`

La transmisión `t` sale del **tipo óptico** del catálogo (columna *Optics*):
refractor 0,9 · reflector 0,7 · catadióptrico 0,65–0,68 · 0,8 por defecto. El valor
se muestra como un **rango típico–óptimo** (`MARGEN_MAGLIM`), porque el método es
optimista y no es un número exacto.

### Simulación fotométrica (vistas de imagen)

El brillo no se ajusta "a ojo": hay una **simulación píxel a píxel**. El fondo de
cielo y el objeto se combinan según su **brillo superficial** real, con:

- **Fusión HDR** de dos placas (DSS1 + DSS2) para recuperar los núcleos quemados.
- **Atenuación por pupila de salida** (a más aumento, fondo más oscuro).
- **Adaptación local del ojo**, siempre activa. Con imagen de PS1 en el campo solo aclara, y
  sobre la imagen comprime lo que añade para no quemarla (ADR 0069, #856).

Así, un cielo urbano **lava** los objetos tenues igual que en el ocular real.

### Estrellas de Gaia (Canvas 2D)

> **Módulo compartido.** Toda la consulta y el dibujo de esta vista viven ahora en
> `../resources/js/bitacora-gaia-render.js` (`window.BitacoraGaiaRender`), un módulo
> DOM-agnóstico que recibe `{ra, dec, arcmin, apertura, aumentos, óptica, sqm…}` y un
> `<canvas>`. El simulador es solo un consumidor (le pasa su equipo/cielo); el
> **formulario de registro** lo reutiliza para *Generar con el simulador*. Sus ajustes
> (`GAIA_CFG`) son `BitacoraGaiaRender.config`. El color sigue en `BitacoraGaiaColor`.

- **Consulta** a Gaia por TAP (DR4 en ARI, ESA o GAVO; DR3 en CDS si las tres fallan; ver ADR 0042 y sus enmiendas), una vez por objeto, al radio máximo
  (`GAIA_RADIO_MAX ≈ 1,44°`) y hasta `magConsultaGaia(apertura, transmision)` —
  la profundidad depende del EQUIPO, no es una magnitud fija: un 8" y un 20" ya
  no piden ni "ven" el mismo catálogo. `GAIA_MAG_TOPE` (20,0, = `GAIA_MAX_MAG`
  en `gaia_proxy.php`) acota el máximo por seguridad. La adquisición en el
  proxy es **por régimen de densidad** (ADR 0014): primero una **sonda** sin
  `ORDER BY` (el coste dominante medido del TAP es la ordenación) con techo
  computacional de 175 000 filas; si no lo toca, el campo recibe **todas** sus
  estrellas hasta la profundidad física, sin truncamiento. Solo si lo toca
  (campo denso) se repliega a la consulta histórica `ORDER BY Gmag + TOP 40000`,
  donde el `ORDER BY` va **antes** del `TOP` (verificado en TAPVizieR): si hay
  truncamiento, se quedan fuera las **menos brillantes** — pero su luz NO se
  pierde: el proxy agrega los momentos de la banda truncada (clave `fondo`) y
  el render los pinta como **velo de fondo** (cielo extra), que en M7 vale
  21,0 mag/arcsec², más brillante que un cielo oscuro. La placa del DSS no
  lleva velo: la foto ya lo contiene. La **primera** carga de un campo denso
  paga sonda + consulta ordenada + agregado, o va directa a la cadena si lo
  dice la pista (M7: 82-86 s, #813); el
  indicador cuenta los segundos y lo explica a partir de los 8. Si el campo se
  pide por partes, la explicación sale en el aviso bajo la imagen (`#sim-aviso`):
  en el círculo no cabe con un ocular de campo estrecho o en el móvil. Después queda
  en la caché del proxy (inmutable dentro de una release: la clave la lleva; una sonda servida en DR3 porque solo contestó CDS caduca a 1 día) y esa
  región es instantánea para todos.
  **Pista de densidad** (#517, ADR 0033): antes de la sonda, el proxy suma el
  histograma de profundidad (solo la cabecera de 188 B) de las celdas del
  Avance que tocan el cono, cada una **ponderada por la fracción de su área que
  cae dentro** (~4000 puntos de muestreo: ~5 ms el muestreo; la previsión
  entera, con la lectura de cabeceras, ~5-10 ms y ~60 ms a 4,5°, 98 celdas). Medido con el
  Avance DR4 (#704, G < 18, conos de ≥ 2000 filas), la previsión da ×0,90-1,09
  de las filas reales del cono (las celdas enteras daban ×1,3-18,7). En cúmulos
  compactos con conos pequeños falla en los dos sentidos (M6 a 0,2°: ×1,48). Si pasa de `GAIA_PISTA_UMBRAL`
  (159 090 = techo / 1,1), va directo a la cadena asíncrona y el 202 sale en un
  segundo, sin sonda ni segura. Sin manifiesto, con una celda ausente o con una
  cabecera ilegible no hay pista y el flujo es el de siempre.
  La cadena lleva además una **salvaguarda**: si su histograma cuenta menos
  filas que el techo de la sonda (175 000), el paso de datos trae el campo
  entero, sin corte ni velo, igual que la sonda. Una pista errónea solo cuesta
  tiempo, nunca estrellas. El log
  apunta `prevision`, `pista` y `prevision_cono` (el cono entero, G ≤ 21: lo que
  GAVO recorre, dato para recalibrar en #526) en cada línea; `?stats=1` cuenta en `pista` las
  peticiones que la usaron, y `pista_fallida` marca las que la pista mandó a la cadena pero no se pudo lanzar (siguieron por la sonda).
- **Tamaño** = imagen estelar física (disco de Airy + seeing, ver más abajo), en
  cuadratura con un **suelo de visibilidad** en píxeles (`radioSuelo`, con un
  término extra `radioSueloMag · flujoRelativo^radioSueloExp` y `radioSueloMax`
  como tope de seguridad). El término extra depende del **flujo ABSOLUTO** de
  la estrella (`(apertura/aureolaAperturaRef)² · 10^-0,4g`, la misma fórmula que
  `alfaAureola`/`blurEstrella` más abajo), no de lo lejos que esté del límite
  del equipo (`mlim`): probado y descartado un suelo relativo a `mlim` porque
  con un equipo somero casi todo el campo queda a pocas magnitudes de SU propio
  límite y "engorda" en bloque, no solo las pocas estrellas realmente
  brillantes. Con flujo absoluto, una estrella dada mantiene su tamaño pase lo
  que pase con `mlim`, pero SÍ crece con la apertura (más D² = más fotones). Un
  **suelo de alfa** (`alfaMin`) evita que las del borde del límite se apaguen
  del todo por transparencia — ver más abajo la salvedad sobre campos muy ricos.
- **Escala con el aumento**: a más aumento (menos campo) las estrellas se agrandan
  (su tamaño angular en el ocular), `factor = √(escalaMagAfov / campo_arcmin)`
  acotado a `[1, escalaMagMax]`. Así un cúmulo lejano a mucho aumento (NGC 7789 con
  un 18") se ve rico y uno cercano a poco aumento (M35) fino, con la misma regla.
- **Brillo (alpha) relativo al equipo**: `alfaMin` y `magBlanco` (mag por debajo
  del límite que satura la opacidad a 1; nace valiendo `rangoBrillo`, el rango de
  la cadena fotométrica, pero es un número distinto — ADR 0019) son deliberadamente **fijos, no escalan
  con la apertura** — y eso es correcto, no un descuido. La detectabilidad de una
  estrella depende de su contraste sobre el fondo (ley de Weber-Fechner), y ese
  contraste ya está expresado en `(mlim − g)`: una estrella "3 mag por debajo del
  límite" tiene el mismo contraste perceptual en un 60 mm que en un 400 mm, porque
  `mlim` en sí YA integra la apertura (Torres Lapasió, más arriba). Lo que SÍ varía
  con la apertura por su cuenta, sin que `magBlanco` tenga que hacerlo, es el
  **halo** y el **color** — ver el punto siguiente —, porque esos dependen del
  flujo de fotones absoluto (∝ D²), no de lo cerca que esté la estrella del límite
  de detección de ese equipo concreto.
- **Forma de la rampa del disco (Fechner vs Stevens)**: el alpha sube como
  `(mlim − g)/magBlanco`, una recta en magnitud = brillo **logarítmico** (Fechner).
  El ojo, sin embargo, sigue una **ley de potencia** (Stevens): brillo percibido
  ∝ I^β, con β ≈ 0,33 para fuentes extensas y **β ≈ 0,5 para fuentes puntuales**.
  En margen `x = mlim − g` eso es exponencial, no recta, y **hunde el extremo
  tenue** respecto a las brillantes — más contraste, que es la contraparte de la
  sensación de campo "apagado" del ADR 0018. Implementado en `CFG.alfaBeta`
  (ver *Referencias* y ADR 0019): la rampa es
  `(10^(0,4·β·x) − 1)/(10^(0,4·β·magBlanco) − 1)`, con β=0 = producción actual
  (bit a bit) y β≈0,5 = objetivo físico. El valor de producción se decide con el
  A/B `node scripts/harness_alfa_estrellas.js <objeto> ... --beta` contra las
  notas, igual que `magBlanco`.
- **Halo del sprite (blur) por brillo ABSOLUTO**: cada estrella se dibuja con un
  borde más o menos difuso según `blurEstrella(g, apertura)`, que reutiliza la
  misma escala de flujo que la aureola (`alfaAureola`, ver abajo): al límite de
  detección sale con `blurMin` (borde duro, cabeza de alfiler); una estrella muy
  brillante, con `blur` (borde suave). Antes había un único `blur` fijo para toda
  estrella resuelta, así que hasta la más tenue del límite salía con el mismo
  halo que Sirio — se notaba especialmente mal en campos ricos y poco profundos.
- **Color relativo al equipo, no una magnitud fija**: el umbral de color
  (`magColorEfectivo = mlim − margenColorMag`) se mide desde el límite de
  detección de ESE equipo/cielo, no desde una magnitud absoluta fija. Antes, un
  umbral fijo (p. ej. mag 9) hacía que un 24" mostrara color exactamente hasta la
  misma magnitud catalogada que un 4" bajo el mismo cielo — cuando en realidad un
  equipo más profundo debería mostrar color más abajo en la escala, porque llega
  a estrellas objetivamente más brillantes en términos absolutos de lo que su
  propio límite permite ver con nitidez.
- **Color** a partir del índice **BP–RP** de Gaia mediante una tabla interpolada
  cuyos nodos son los **códigos de color físicos** de Harre &amp; Heller (2021),
  *«Digital color codes of stars»* ([arXiv:2101.06254](https://arxiv.org/abs/2101.06254),
  código [spec2col](https://github.com/janvincentharre/spec2col)): espectro real →
  funciones CIE del ojo → XYZ → sRGB. El tramo frío/rojo (BP–RP ≳ 2,7) se ancla a un
  espectro de **estrella de carbono** (cuerpo negro × bandas de absorción C₂ *Swan* +
  CN), que la hacen **más roja que un cuerpo negro** de su temperatura. Así las
  estrellas de carbono se **diferencian** y alcanzan el rojo ember, en vez de
  saturarse todas en el mismo naranja.
- **Saturación relativa al brillo ABSOLUTO de cada estrella, no constante**
  (`colorEstrella(bprp, carbono, g, apertura)`): reusa la misma fracción de
  flujo `f = min(1, alfaAureola(g,apertura)/aureolaAlfaMax)` que ya calibra
  `blurEstrella` — al techo de la aureola (estrella realmente brillante) sale
  con `GAIA_CFG.saturacion` completa; al límite de detección, `f≈0` y el color
  cae a neutro (`saturacion=1`, sin empuje). Modela el **efecto Purkinje**: la
  visión de color depende de los conos de la retina, que necesitan un mínimo de
  señal luminosa para activarse — por debajo de ese umbral el ojo ve en
  monocromo (bastones), así que una estrella tenue casi al límite se percibe
  deslavada hacia blanco/gris aunque su índice BP–RP diga que es azul o roja.
  Antes la saturación era la misma constante para toda estrella visible, así
  que un 18" no mostraba las estrellas de un cúmulo más "de color" que un
  telescopio pequeño, solo más grandes.
- **Corrección gamma sRGB** (`GAIA_CFG.gamma`): los códigos del paper son RGB
  *lineal*; mostrarlos crudos sobre-satura (las estrellas calientes salen demasiado
  azules). Por defecto se aplica gamma **del azul al blanco** (las O·B·A·F·G quedan
  azul-**blanco** natural) dejando **crudo el extremo rojo**, para conservar el rojo
  ember del carbono. Con `gamma.global = true` se corrige toda la tabla (coherente,
  pero los rojos de carbono se suavizan a naranja).
- **Realce de carbono (objeto-objetivo)**: la fotometría BP/RP de Gaia *satura* en las
  estrellas de carbono (muy rojas y brillantes) e infravalora su enrojecimiento. Como
  el catálogo ya sabe que el objeto es de carbono, a la estrella central (la más
  cercana al centro del campo) se le desplaza el índice hacia el rojo profundo
  (`GAIA_CFG.carbono`), devolviéndole el rubí que la hace famosa (p. ej. *La Superba*).
- **Glow de estrellas no resueltas**: las más débiles que la magnitud límite no se
  dibujan como puntos, sino como una mota tenue **aditiva ponderada por su flujo**.
  Donde se agolpan (cúmulos lejanos, núcleos de galaxias) su suma forma una **mancha
  nebulosa** —p. ej. **NGC 2158** junto a M35—, y el resplandor **escala con la
  apertura**, así un tubo mayor luce más.
  > **Techo conocido**: las estrellas se suman en flujo, también las del glow, y
  > `alfaMin` pone un suelo de opacidad por estrella SIN conciencia de
  > densidad de campo. En un campo disperso eso evita que la más débil se apague
  > del todo; pero en un campo MUY rico y profundo (miles de estrellas al límite,
  > como NGC 2158), la suma aditiva de ese suelo × recuento puede superar el
  > brillo de un cúmulo cercano con pocas estrellas brillantes (como M35),
  > invirtiendo su brillo relativo real. Se mitigó bajando `alfaMin` a `0.05`
  > (antes más alto), pero no está resuelto de raíz: la mejora real sería ponderar
  > ese suelo por densidad local de estrellas, o retirarlo del todo y fiar la
  > visibilidad únicamente al tamaño (que ya tiene su propio suelo, `radioSuelo`).
  > No implementado porque añade una complejidad (censo de densidad local) que no
  > se ha pedido todavía — ver el comentario `ponytail:` junto a `CFG.alfaMin` en
  > `bitacora-gaia-render.js`.

### Galaxias desde imagen real (parche de PanSTARRS)

Una galaxia no se pinta con un elipsoide analítico y ya está: se pinta con el
**parche real del stack 3π de PS1** (banda g), que trae los brazos, el polvo y
las regiones HII que ningún perfil de Sérsic sabe inventar. El parche llega por
`ps1-proxy.php` (ver *Caché de los parches de PanSTARRS*) y toda la cadena vive
en `bitacora-ps1.js`, en las funciones `ps1*`.

La cadena, en orden:

1. **`ps1AfinParche` / `ps1CieloAPixel`** — la WCS. El recorte **no viene con el
   norte arriba**: llega en la rejilla de su skycell, girada respecto al norte
   (−3,607° en M81). Las estrellas se proyectan con la TAN completa
   (`CRVAL`/`CRPIX`/`CDELT`·`PC`), no con una fórmula lineal: con la lineal, las
   máscaras de M81 caían **12 px** fuera de su estrella.
2. **`ps1QuitarEstrellas`** — quita las estrellas de Gaia del parche. Son
   estrellas de nuestra galaxia delante de la imagen: si se dejan, el simulador
   las pinta dos veces (una del catálogo, otra de la foto). Dos excepciones, y
   en las dos la fuente se queda en la imagen y la capa de estrellas no la
   repinta: la que cae dentro de la elipse de un objeto de la escena y el
   equipo alcanza a ver (G ≤ `mlim`), y la que está a `centroGalaxiaAs` ″ o
   menos del centro de una galaxia, por débil que sea — Gaia trae los núcleos
   como estrellas, y quitarlos dejaba M104 sin centro (#869, ADR 0070).
3. **`ps1AnclarACatalogo`** — apaga lo que no llega a cielo + `kRuido`·σ y
   reparte el presupuesto de luz que dicta la mag V del catálogo. Tres casos,
   no dos: lo que cae **por debajo de cielo − `kAusencia`·σ** no es cielo, es
   **sobresustracción del stack** (píxeles negativos dentro del cuerpo), y se
   marca NaN = *ausencia de medida* (ver *Las depresiones oscuras* más abajo).
   En una galaxia, la luz que se reparte **no cuenta las estrellas que se quedan
   en la foto**: se mide en una copia sin ellas (`ps1FotoSinEstrellas`), y la
   misma escala se aplica a la foto entera (#915, ADR 0073).
4. **`ps1PsfParche`** — el borrón del telescopio, lo que separa lo que ve un
   80 mm de lo que ve un 400 mm (ver *La resolución del recorte* más abajo).
5. **La mezcla E** — `campo = w·s·imagen + (1-w)·perfil`, con `w`
   (`ps1PesoImagen`) la fracción de píxeles con señal en una caja de
   `mezclaCajaAs`, y `s` (`ps1EscalaMezcla`) el factor que **cierra la
   fotometría exactamente**. Donde la imagen midió, manda la imagen; donde no
   hay información, manda el perfil del catálogo.
6. **`ps1PintarParche`** — el paso al lienzo va por interpolación **bilineal**
   (mezcla por vecino): reconstrucción/remuestreo, no una fuente de resolución
   (`scripts/test_bilineal_parche.js`).

#### El umbral de contraste depende del tamaño aparente (ley H2c)

Al pintar, el parche entra en la cadena fotométrica (`ctxFotometrico`) con el
**tamaño intrínseco** de la galaxia (`ps1ThetaIntArcmin`: la isofota μ=25
circularizada, los mismos ejes que deciden el halo). El umbral de contraste ya
no depende de los aumentos a secas, sino del **tamaño aparente real** del
objeto en el ocular:

    Cmin *= (1 + θR(SBe) / (θeff·aumentos))²
    θeff = √(θint² + seeing²),  log10 θR = 0.094 + 0.081·SBe

con θR(fondo) medido sobre los datos de Blackwell (1946). Un objeto grande está
en el *plateau* (factor ≈ 1: no se le regala nada); uno pequeño paga la
pendiente de Ricco; el seeing pone el suelo de θeff. El nivel absoluto
(K = 2.0 = conservar `C_MIN`) quedó **validado en campo** con 12 observaciones
reales (10/12 acordes, y los márgenes ordenan visto / lateral / no visto):
`scripts/campo_h2c.js` + `simulador_ocular/docs/experimentos/ricco/campo/observaciones.csv`.

La ley vive tras `FOT.H2C`, **activa por defecto**; `FOT.H2C = null` recupera
la vía histórica C_MAG bit a bit, solo como regresión
(`scripts/test_h2c_invariancias.js`, invariancias A–F). Con H2c activa, la vía
C_MAG solo corre donde no llega θint: las placas y los fondos sin niebla (#896).

#### Dónde se enciende, y qué se dice cuando no hay imagen

La capa va **encendida** y se apaga con la casilla *Galaxias con imagen real*,
junto al selector de origen. La casilla no gobierna una variable del simulador
sino la **opción del módulo compartido** (`BitacoraGaiaRender.galaxiasImagen`),
que es lo que hace que el generador de imagen del formulario de registro pinte
lo mismo sin casilla propia: `ps1CapaGalaxias` es el único sitio donde la capa
se monta, y lo llaman los dos.

Solo se pinta en la vista **Canvas 2D de Gaia**: en las placas del DSS o de
PanSTARRS la galaxia ya viene en la propia imagen, y ahí la casilla se apaga en
gris. Con la capa encendida la consulta de Gaia de esa vista baja hasta el tope
del proxy (`ps1MagConsulta`), porque la máscara necesita todas las estrellas que
PS1 registra; el realce sobre las placas no paga esa profundidad.

Cuando el objeto **apuntado** es una galaxia del RC3 y se queda sin capa, se
avisa **con la causa**, porque cada una deja al observador en un sitio distinto:

La causa la trae hecha el **manifiesto de texturas** (la columna `motivo` de su
fila), así que no hace falta que una petición falle para saberla: los cinco
primeros no emiten ninguna.

| Causa (`motivo`) | Qué se dice | Qué puede hacer |
|---|---|---|
| `sur` (δ < −30°) | PanSTARRS no cubre por debajo de −30° de declinación | nada: ahí no hay cartografiado |
| `no-cabe` (`fracMin`) | la galaxia es mayor que el recorte que sirve PanSTARRS, y el stack pierde su disco exterior al restar el fondo | nada: son M31 y M33, y con el parche saldría un bulbo suelto |
| `sin-cobertura` | el cartografiado no cubre este campo | nada: hay hueco en PS1 |
| `pisada` | la imagen está tapada por una estrella brillante; se muestra el modelo del catálogo | nada: el parche no serviría |
| `ausencia-excesiva` | el cartografiado no tiene imagen donde está este objeto; se muestra el modelo del catálogo | nada: el stack 3π no midió esa zona (M43, el núcleo de Orión) |
| `sin-textura` | todavía no tiene imagen publicada | esperar a la siguiente generación |
| textura ilegible (`sidecar` y los de `BitacoraPNG16`) | la imagen no se pudo leer | recargar; si es `sin-descompresor`, es el navegador |
| el proxy no responde | el servicio de imágenes no responde | volver a intentarlo |

Solo la última línea habla de servicios, y solo la da el **respaldo al proxy**:
un objeto que el manifiesto declara sin imagen nunca acusa al servicio de algo
que el servicio no ha hecho.

Una **nebulosa aproximada** (NGC 1931, ADR 0060) se sale de esta tabla: con su
textura IPHAS avisa de que su brillo no se pudo medir aparte del de las estrellas
y pone «≈» delante del brillo; sin textura no avisa de nada y no va al proxy.

De las **compañeras** del campo no se dice nada (en Virgo saldrían cinco líneas
sobre galaxias que nadie buscaba), y de un objeto que no está en el RC3 tampoco:
no había nada prometido.

#### La resolución del recorte, y por qué la apertura no se notaba

El parche **no es la galaxia**: es la galaxia ya emborronada dos veces, por el
seeing del stack de PS1 (`PS1.seeingAs` = 1,1″ de FWHM) y por el **propio píxel
del recorte**, que es una caja de `escalaAs` de lado. Lo que falta para que sea
lo que se ve por un ocular es la **diferencia en cuadratura** con el borrón del
telescopio:

```
θ_res(D) = 2 · radioImagenEstelar(D)                    ← FWHM: HWHM de Airy ⊕ HWHM del seeing (#547)
θ_parche = √(PS1.seeingAs² + (0,6796·escalaAs)²)
θ_add    = √(max(0, θ_res² − θ_parche²))                 ← lo que ps1PsfParche añade
```

Cero constantes físicas nuevas: `airyArcsec`, `seeingArcsec` y `PS1.seeingAs` ya
estaban, y `radioImagenEstelar` ya las combinaba para las estrellas. El 2,3548
(FWHM→σ) y el 0,6796 (caja→gaussiana, `2,3548/√12`) son definición y geometría.
Si el parche ya viene más borroso que el telescopio, `θ_add` sale **0** y no se
toca nada: no se puede desconvolucionar, y fingir que sí es inventar resolución.

**Lo que costó descubrir esto.** `PS1.salida` estuvo mucho tiempo en 512 px, así
que `escalaAs = ladoArcmin·60/512` — 2,35″/px en una galaxia de 20′, nunca la
nativa de 0,25″ de PanSTARRS. A esa escala la PSF de una apertura grande no es
que sea pequeña: **es la identidad en float32**. Con σ = 0,14 px el kernel
gaussiano sale `[8e-12, 1, 8e-12]`, de modo que un 457 y un 914 mm daban la
**misma imagen bit a bit**. Cualquier intento de que la apertura se notara en la
estructura de una galaxia chocaba antes con el muestreo que con la física.

**El tamaño del recorte lo decide el objeto desde la fase 2 del ADR 0024**
(regla C, `ps1SalidaParche`): `clamp(ceil(lado·60/0,5), 128, 2048)` px, con el
tope del proxy subido a 2048. Los 0,5″/px son el Nyquist del seeing de 1,1″ del
stack, no su píxel nativo de 0,25″: a 0,25 se copiaría el sobremuestreo que
PanSTARRS ya trae, por 4× los bytes. A 20′ la escala pasa de 1,17 a 0,586″/px y
la PSF del 914 mm, de σ = 0,54 px a **1,20**: representable en las cuatro
aperturas y en los 69 objetos del banco (bandas de diagnóstico: <0,5 subpíxel ·
0,5–1 marginal · ≥1 representable). Lo mide `node scripts/test_resolucion_ps1.js`,
§11 y §12. El extremo pequeño se arregla en el mismo movimiento y en sentido
contrario: un objeto de 1,5′ pedía 1024 px a 0,088″/px —tres veces por debajo de
la nativa de PS1, píxeles interpolados que solo pesan— y ahora pide 180. El
respaldo por proxy pide el mismo tamaño que la textura: una sola ley (ADR 0008).

Con la PSF de antes de #547, a `salida = 1024` (1,17″/px en 20′) esos dos se separaban entre **1,0 y 3,3 σ del
ruido de cielo** en M51/M81/M101/NGC 205, unas **213 veces el suelo de
sensibilidad** del método —medido comparando 914 contra 920 mm, dos aperturas
indistinguibles en la práctica— y con el signo correcto: más apertura, menos
borrón añadido (`θ_add` = 3,76″ a 80 mm, 2,00″ a 203, 1,59″ a 457, 1,50″ a 914). Desde la FWHM de libro (#547), con seeing 2″ 457 y 914 los iguala el seeing (0,20–0,65 σ); la apertura se ve en 80 frente a 914, a 5–18 σ (ADR 0024, enmienda de #672).

> **Dónde se aplica importa tanto como cuánto.** Va en los píxeles del **parche**,
> una sola vez por parche y apertura (cacheada en `parche.psfDatos`/`psfD`), y
> **antes** de la mezcla. Consecuencias que hay que preservar si se toca esto:
> el lienzo, el campo aparente y los aumentos **no entran** en el cálculo; la
> borrosidad es angular y fija (″), así que al subir aumentos crece en pantalla
> lo mismo que crece la galaxia —**aumentar no resuelve**, que es lo que hace la
> naturaleza—; y sin la caché cada repintado convolucionaría sobre el resultado
> anterior y el borrón se **acumularía**. `parche.datos` no se muta nunca.

`desenfocar()`, el que ya había, **no sirve aquí** y su propio comentario lo dice:
pasa por un canvas de 8 bits y recorta a 0–255. El parche son flujos, no grises.

#### La máscara de no finitos se restaura después de convolucionar

No es cosmética. Los píxeles no finitos del parche **no están repartidos al azar:
están en el centro de las estrellas saturadas del stack**. En NGC 205 la mediana
del entorno de sus 75 huecos vale 12473, contra −1,06 de mediana de cielo.

La convolución es NaN-aware —salta los no finitos y renormaliza por el peso que
sí usó, o cada hueco se comería un disco de 3σ—, pero eso **los rellena con su
propio entorno saturado**, que es lo más brillante de la imagen: el flujo total
subía un **4,44 % en M81 y un 5,18 % en NGC 205**, y aparecían puntos brillantes
que no están en el cielo. Restaurando la máscara original al final, el Δ de flujo
baja de 0,3 % en los cuatro objetos de prueba.

> **En M51 y M101 el efecto no se ve** (0,01 %), porque sus huecos no caen en
> estrellas. Si solo se prueba con M51, este fallo pasa desapercibido — y no lo
> detecta la métrica obvia (RMS global), solo la suma de flujo.

Es el mismo criterio que ya seguía el bucle de pintado con su `if (!(f > 0))
continue;`: una ausencia de dato no debe convertirse en dato.

#### El radio de máscara de cada estrella

`ps1RadioMascaraAs(g)` crece **geométricamente**, ×10^(0,4/3) ≈ 1,359 por
magnitud, acotado entre el seeing del stack y `mascaraMaxAs`. No es un número
elegido a ojo: apilando **19 031 estrellas de Gaia sobre 33 parches de PS1**, y
restando a cada una un testigo del mismo radio galactocéntrico para que la
galaxia se vaya en la resta, el radio de contaminación medido crece **×1,362 por
magnitud** (α = 2,98 contra el α = 3 que supone la ley: un ala de PSF r^-3).

Lo que sí estuvo mal mucho tiempo fue el **tope**, no la forma. Con
`mascaraMaxAs = 25″` la ley se cortaba en g ≈ 11,6, y de ahí para arriba las
medidas piden 35–37″ (g 10–12) y 48″ para la estrella de g=8,5 del muestreo.
Está en **60″**, que cubre todo el rango medido; más allá ya sería
extrapolación, y por eso se corta.

> **Si tocas este número, mide antes.** La saturación del stack es real y está
> cuantificada (empieza en g ≈ 12,5 y se hunde 1 dex por debajo de g=11), pero
> **no** justifica una ley aparte para las saturadas: sus radios siguen la misma.
> Y subir el tope a 90″ no cambió nada medible ni siquiera en el parche que
> tiene la estrella más brillante de las 33.

#### Cómo se rellena la máscara, y por qué depende del tamaño

Al tapar una estrella queda un agujero que hay que rellenar con algo. Hasta
`rellenoPlanoMaxAs` (40″) se usa la **mediana de la banda de isofota elíptica**
del píxel (b/a y PA del catálogo): el fondo galáctico local a ese radio. El
relleno plano de antes (mediana de un anillo circular, `ps1FondoAlrededor`)
hundía el bulbo al nivel del anillo exterior y queda solo para llamadas sin
geometría de galaxia.

Por encima, **no**: el disco se deja al nivel del cielo, el anclaje lo apaga,
`w` cae a 0 dentro y lo rellena `(1-w)·perfil`.

La razón es que el relleno plano solo vale mientras la galaxia apenas cambie de
brillo entre `r` y `1,6r`. En una máscara ancha el anillo cae ya en la periferia
y trae decenas de veces menos luz de la que había dentro. Y el fallo se
realimenta: esa meseta pasa el umbral de anclaje, así que **`w` la cuenta como
señal**, se queda en 1 dentro del disco y el perfil no puede corregir nada. En
NGC 5055, `campo/perfil` dentro del disco de la estrella de g=9,2 daba **0,025**:
un disco negro en mitad de la galaxia. Con el relleno hueco sube a 1,000.

El umbral tampoco se puede bajar sin más: el hueco tiene su propio precio en el
**borde** (mientras `w` recorre la rampa hay datos a cero, y el anillo queda a
`(1-w)·perfil`). Con el umbral puesto en la caja de la mezcla (25″), los discos
de ~30″ de M81 salían dibujados como dos aros oscuros. 40″ es donde las medidas
sitúan el cruce: el relleno plano da 0,999 de 25 a 40″ y 0,025 a 56″.

> **La regla general, que vale más que los números concretos:** un relleno que
> ha dejado de representar el fondo local **no es imagen válida**, y no debe
> conservarse como si lo fuera. Esa región es *ausencia de información*, y le
> toca a la mezcla E reconstruirla con `(1-w)·perfil`. Es el mismo error, un
> paso más adelante, que creer que una ausencia de señal tras el corte de 1,5σ
> demuestra que allí no hay galaxia: no lo demuestra, solo dice que no se midió.

#### Las depresiones oscuras (M51/M81) y la semántica de ausencia

M51 salía con un **foso negro** alrededor del cuerpo y M81 con la envolvente
apagada. El diagnóstico (dos experimentos con réplica bit a bit del pintado)
exoneró a H2c, a `ps1QuitarEstrellas` y a la máscara de escena: el problema
eran dos, y se corrigen por separado.

- **M51: sobresustracción del stack.** El 27,6 % de los píxeles del anillo
  venía por debajo del suelo del anclaje, muchos **negativos** — el mismo
  mecanismo que deja a M31 sin disco exterior, a escala menor. Anclarlos a 0
  los convertía en una *medida falsa de oscuridad* que `w` contaba como señal
  (w≈1 dentro del cuerpo), así que el perfil no podía rellenar nada. La regla:
  `v < cielo − kAusencia·σ` (k = 2, meseta medida en k = 1–3) pasa a **NaN**, y
  el NaN se trata en el pintado **igual que el vecino de fuera del parche**
  (flujo 0, peso 0, cuenta en cobertura): lo rellena `(1-w)·perfil`. La
  variante «hueco» (saltar y renormalizar) está medida y **no funciona**,
  porque `ps1PesoImagen` no distingue NaN de 0. Es la regla general del relleno
  de máscara aplicada un paso antes: una ausencia de señal no demuestra que
  allí no haya galaxia, solo que no se midió.
- **M81: la rampa de opacidad amplificaba el contraste.** `ps1Opacidad` eleva
  el margen sobre el umbral a `deltaExp`; la amplificación entre dos zonas es
  `(Δ1/Δ2)^deltaExp` — con 1,8, un contraste ×5 de imagen salía **×37 en
  pantalla** (interbrazo real pintado de negro). Con `deltaExp = 1.0` queda en
  ×11,8 (imagen ×5,3 más el realce perceptual). Subir `deltaPlena` en su lugar
  **apaga los brazos**: no es el mando correcto y se queda en 2,5.

Bajar `deltaExp` alivió el síntoma, pero no la causa: **la rampa es la ley de
DETECCIÓN**, y dentro de un objeto que el observador ya ha detectado volvía a
decidir píxel a píxel, esculpiendo estructura interna que no está en los datos
(el anillo negro alrededor del bulbo de M81, el negro entre los brazos de M51,
que se lleva del 60 al 82 % del contraste que la zona tenía sobre el cielo).
El intento de separarlo con la escena —**dentro de la escena difusa la opacidad
es 1; fuera, la rampa de siempre** (`PS1.opacidadInternaEscena`), con «dentro» =
la misma `ps1EscenaEnParche` que decide qué estrellas conserva el parche— está
probado y **apagado**. Recupera los brazos de M81 y el puente hacia NGC 5195,
sí, pero hace algo que no es protección: dentro de la elipse μ=25 **resucita el
fondo sub-umbral y lo pinta**. En M101 a 190× son 380 160 px del lienzo que
estaban a nivel de cielo (M81 257 456, M51 97 957, M104 17 835): la elipse
entera, vista como una gran envolvente circular de fondo alrededor de la
galaxia. Una condición **geométrica** uniforme sobre la elipse no distingue
«protección contra un oscurecimiento artificial» de «fuente de luminancia», y
no se arregla suavizando el borde; la variante que solo sube la opacidad
*parcial* y nunca resucita nada quita el 97,7 % de la envolvente pero aplana el
cuerpo en mesetas de contorno duro (M81 posterizada). Juzgar la opacidad con el
**perfil del catálogo** también está probado y **descartado**: el modelo solo
representa la galaxia apuntada, así que borraba todo lo demás (NGC 5195 casi
desaparecía). La protección que falta tendrá que mirar el entorno del píxel, no
la elipse. Guardián: `scripts/test_opacidad_escena.js` (la regla, con la
bandera puesta a mano).

Esa protección es la **opacidad por soporte local** (`ps1SoporteLocal`): la
rampa se evalúa con `max(flujo del píxel, media de la caja de mezcla)` —la caja
de `PS1.mezclaCajaAs` = 25″ que el pipeline ya usa para `ps1PesoImagen`, sin
escala nueva ni parámetro nuevo—, así que **decide** con el brillo de la
vecindad pero **pinta** el flujo real del píxel y la mezcla de siempre. Un
píxel tenue rodeado de estructura deja de ser juzgado como si estuviera solo;
uno tenue rodeado de fondo sigue sin protección (no vuelve la envolvente).
Medido a 190×/21,2: ningún píxel baja, los brazos salen **bit a bit iguales**,
y la amplificación de la rampa (contraste de imagen → contraste pintado) cae de
×1,6-×178 a ×1,00-×2,03; el salto brazo−zona oscura baja un 8-21 % y el flujo
total sube del 1,6 % (M104) al 13 % (M101). Los barridos posteriores del
soporte, con sus veredictos: `docs/experimentos/ricco/soporte/` y
`scripts/harness_soporte_rampa.js`.

Con el cambio, la semántica de NaN queda **unificada en toda la cadena**
(antes el anclaje lo convertía en 0 y la rama de «hueco» del pintado era
código muerto): los huecos de estrellas saturadas también reciben ahora el
perfil en la mezcla con halo — la protección que importa (no rellenarlos con
su entorno saturado, sección anterior) sigue intacta, porque el relleno es el
modelo, no el entorno. El guardián de todo esto es
`scripts/test_ps1_nan_ausencia.js`.

#### Lo que sigue sin estar resuelto

- **Estelas de sangrado** de las estrellas saturadas: barras largas que cruzan
  el parche. Una máscara **circular** no las cubre sin tragarse media galaxia;
  haría falta otra *forma* de máscara, no más radio.
- **Discos de máscara muy pequeños (< 3″) en zona brillante**: `campo/perfil`
  baja a 0,774 en M81. Es el peor caso medido y ningún cambio reciente lo toca.
- **Un detector de estrellas residuales queda descartado**: se probó y empeoraba
  el resultado. Lo que fallaba era la WCS, no la falta de un segundo detector.
- **Estelas de sangrado y huecos**: la máscara conservada deja los huecos como
  huecos, que es lo correcto, pero no los *rellena* con nada plausible. Ahí la
  mezcla E pone `(1-w)·perfil`.
- **La PSF renormaliza en los bordes de hueco**: `ps1PsfParche` salta los NaN y
  reparte el kernel entre lo que queda, así que los píxeles pegados al hueco
  suben (~+7 niveles en los brazos de M51) sin información nueva — flujo no
  conservativo localizado. Medir antes de tocar, en un experimento propio.
- **NaN aislados dentro del cuerpo con w≈1 dejan punteado fino**: el vecino
  único ausente deja `(1-w)·perfil ≈ 0` en su píxel de lienzo. Candidatos
  (cierre morfológico de la máscara de ausencia, o dejarlo estar) por medir.
- **Núcleos a más de 4″ del centro del catálogo**: se toman por estrellas. Si el
  equipo alcanza el núcleo, la galaxia sale con luz de más (NGC 1275, ×1,76 con
  300 mm); si no, el núcleo se borra de la foto. Quedan NGC 1275, NGC 1068 y
  NGC 3031 (#940 y #941, ADR 0074 y 0077); otras diez ya tienen el centro corregido en
  los datos. En NGC 1275 no basta con eso: la máscara de una estrella vecina
  tapa el núcleo.

Los tests de todo esto están en `scripts/test_difuso.js` (`node
scripts/test_difuso.js`), incluidos los que fijan la monotonía y la continuidad
de `R(g)`, el máximo absoluto, y los dos regímenes de relleno.

Los de la resolución y la PSF van aparte, porque necesitan parches de verdad:

| Script | Qué fija | Red |
|---|---|---|
| `test_resolucion_ps1.js` | Que `escalaAs` es de **adquisición** y no de render (ni el lienzo ni los aumentos la mueven), que remuestrear conserva el brillo superficial y que el pico deja de subir al llegar a nativo | no: los números medidos están clavados |
| `test_psf_parche.js` | La física de `θ_add` sola, contra la MTF analítica | no |
| `test_psf_produccion.js` | El camino de producción contra el harness ya validado, sobre M51/M81/M101/NGC 205: convolución idéntica **bit a bit**, máscara conservada, flujo, PSF aplicada **una sola vez**, 80 ≠ 914 (ADR 0024, enmienda de #672), y el pintado entero de `ps1PintarParche` | no: texturas de `scripts/fixtures/dso/` |
| `harness_decision_psf_resolucion.js` | El experimento que decidió el 1024: cuatro configuraciones × cuatro objetos × cuatro aperturas × cinco seeings | sí |
| `test_bilineal_parche.js` | El paso al lienzo por bilineal: conserva flujo, no inventa resolución, no crece frente al vecino | no |
| `test_ps1_nan_ausencia.js` | La semántica de ausencia: sobresustraído y NaN del stack se rellenan con el perfil exacto, el píxel válido ancla bit a bit igual, el peso no cambia, y M51/NGC 205 de verdad, a 1024 px (foso fuera, sin halo artificial, sin puntos nuevos) | no: texturas de `scripts/fixtures/dso/` |
| `test_h2c_invariancias.js` | La ley H2c: activa por defecto, invariancias A–F (plateau, mismo θapp mismo factor, pendiente de Ricco, suelo de seeing, sin PSF) y la vía C_MAG intacta con `FOT.H2C = null` | no |
| `campo_h2c.js` | No es test: contrasta el umbral contra observaciones reales (`simulador_ocular/docs/experimentos/ricco/campo/observaciones.csv`); con él se validó K = 2.0 | no |

> **Si mides estructura, no normalices por la σ de cada imagen.** Convolucionar
> baja el ruido de fondo, así que el denominador encoge justo cuando la
> estructura cae y la métrica **sube al revés**. Hay que usar una σ de
> referencia fija por objeto. Y un «suelo de ruido» que compare un cálculo
> consigo mismo da cero y no dice nada: el suelo se mide con dos aperturas
> prácticamente iguales (914 contra 920 mm).
>
> **Y la rejilla de medida ha de ser al menos tan fina como el parche más fino
> que se compare.** Medir un parche de 1024 px sobre un lienzo de 512 tira tres
> de cada cuatro píxeles y produce un aliasing que se confunde con física.

#### Las nebulosas de reflexión no traen fotometría propia

La misma cadena pinta las nebulosas cuya clase está abierta en
`PS1_CLASES_DIFUSAS` (`PN`, `HII`, `EmN`, `RfN`, `SNR`). En la clase `RfN` hay una
salvedad que conviene saber antes de leer un render suyo: **la magnitud del
OpenNGC no es fotometría de la nebulosa**. Muchas filas traen la magnitud de la
estrella que la ilumina —NGC 1788 da μ_e = 14,47 crudo— y por eso existe el suelo
`MU_MIN` de `gen_nebulosas.py`. De las 13 filas `RfN` con magnitud, **12 caen bajo
ese suelo y acaban a μ_e = 20,0 exactos**, M78 incluida, que es la que validó la
clase en el ADR 0013.

Otras 25 filas `RfN` no traen magnitud ninguna, y 16 de ellas sí tienen imagen de
Pan-STARRS disponible (NGC 2023 entre ellas). Para esas:

> En ausencia de fotometría nebular utilizable, la implementación actual
> representa las RfN con μ asumida = 20,0, coincidente con el suelo actual de la
> tubería. Este valor no se interpreta como una medición física.

Prerregistro y listones en el ADR 0024. Lo que la μ asumida decide **no** es la
forma de la mancha —eso lo trae el parche real— sino a qué brillo total se ancla
esa imagen; medido sobre NGC 2023, la extensión visible va de 19.439 px con
μ_e = 20 a 4.806 px con μ_e = 23.

Riesgo propio de la clase, ya descartado con medida: una nebulosa de reflexión
tiene por definición una estrella brillante dentro. En NGC 2023 es HD 37903
(G = 7,76), cuya máscara toca el tope de 60″; aun así `ps1CoberturaMordida` da
0,0 % porque la iluminadora cae dentro de la escena μ25 y la ampara
`ps1FuentesEnEscena`. No es el caso de NGC 7008 (ADR 0021), donde la compacta no
tenía escena que amparase a μ Orionis.

### Niebla sub-límite de los cúmulos abiertos

Un cúmulo abierto rico y lejano —M11, NGC 7789— se ve con un **fondo nebuloso**:
las estrellas que el equipo no separa una a una, pero cuya luz sumada sí llega al
ojo. Hasta ahora esa luz **se perdía**. El render descartaba entera la banda por
debajo de `mlim + cola de glow` (`aGlow < glowCorte` en `dibujar()`), así que su
flujo no iba a ningún sitio.

No es una capa nueva, es el **tercer caso del mismo invariante de conservación**:
en un globular la población sub-`m_res` ya entra como ⟨I⟩(r)=Σ·S1campo (ADR 0012)
y en un campo denso la banda truncada entra como `veloSB` (ADR 0014). Faltaba el
campo ordinario, y es donde caen los abiertos (`o.cumulo` solo se rellena con
globulares).

`nieblaCampo()` acumula esa banda en el campo difuso repartiendo cada estrella con
un **núcleo tienda separable a la escala de Riccò en cielo** (θ_R/aumentos). Nada
de rejilla de celdas: una rejilla pinta cuadrados de borde duro y fase arbitraria,
y ese escalón sí es estructura visible que el modelo no predice. Los pesos se
normalizan a 1 por eje, así que el flujo se conserva exacto. Después `pintarFot`
la juzga con la ley H2c: la niebla no lleva umbral propio y **se apaga sola**
donde no da. Se pinta como luminancia sumada al cielo, así que cae con la pupila de
salida (ADR 0064, #799).

La escala a la que se la juzga no es la misma a la que se la suaviza
(ADR 0023): `θ_eff = max(θ_R/M, R50)`, donde `R50` es el radio que engloba la
mitad del flujo de la niebla, estimado del momento de segundo orden en la misma
pasada que la deposita. El suelo `θ_R/M` impide juzgarla a una escala menor que
aquella a la que se suavizó, y `R50` sale de la fotometría del propio campo, sin
etiquetar nada como cúmulo ni recorrer cajas. Hasta el ADR 0023 esto estaba
**roto**: `pintarFot` llamaba a `ctxFotometrico` sin el segundo argumento, la
guarda de H2c no se cumplía nunca y la niebla caía en la ley heredada C_MAG,
entre 2,4× y 8,9× más permisiva. Con cúmulo globular no se ejecuta:
`S1campo` ya lleva su sub-umbral y sumar el catálogo encima sería doble conteo.

Medida y prerregistro en `docs/adr/0022-preregistro-niebla-sub-mlim-en-cumulos-abiertos.md`
(harness `scripts/harness_niebla_abiertos.js`, conservación en
`scripts/test_niebla_abiertos.js`). La primera medida —toda la luz sub-`mlim`
contra el cielo— **falsó el control**: lo que encendía a NGC 1664 y NGC 2266 no
era el cúmulo sino el campo galáctico, casi plano en radio. La medida buena es el
**exceso local sobre el campo**, y con ella pasan los cuatro listones.

#### El parche estético (`FOT.NIEBLA_GANANCIA_ESTETICA`)

**Esto es una trampa deliberada y conviene saberlo antes de fiarse del render.**

La cadena limpia deja la niebla en unos **+24 DN sobre el fondo** (de 255) en el
caso nominal: M11 nuclear, 200 mm/61×, sqm 21,5 (medido antes de ADR 0064, que la baja). Es fotometría correcta y se
percibe flojo. `FOT.NIEBLA_GANANCIA_ESTETICA` multiplica el flujo que la niebla
deposita **antes** de que la cadena lo juzgue. Por defecto **1,5**. No hay ninguna
medida detrás de ese número: es un mando de gusto, y contradice de frente el
ADR 0004 (*nada de parámetros estéticos para tapar fotometría*).

Dos consecuencias que no son negociables ni se pueden documentar como detalle
menor:

- **No es solo brillo.** El factor entra antes de `visibilidadDifusa`, así que
  también baja el umbral efectivo de detección. Sube el riesgo de pintar niebla
  en cúmulos pobres donde nadie la reporta — el listón P3 ya salía marginal a
  sqm 22 **sin** el parche.
- **Rompe la conservación** del ADR 0003 en lo pintado. `nieblaCampo()` sigue
  devolviendo el flujo real sin multiplicar, para que el desvío quede acotado a
  lo que se dibuja y siga siendo medible.

Se ajusta en caliente desde la consola del navegador, sin recompilar:

```js
BitacoraGaiaRender.fot.NIEBLA_GANANCIA_ESTETICA = 2.0;  // más niebla
BitacoraGaiaRender.fot.NIEBLA_GANANCIA_ESTETICA = 1.0;  // fotometría limpia
```

y volver a renderizar. Con **1** la cadena es exactamente la de antes del parche
y la conservación vuelve a ser exacta (lo comprueba T1b de
`test_niebla_abiertos.js`).

### Halo de los cúmulos globulares (perfil de King)

Los 149 cúmulos del catálogo de **Harris** (1996, rev. 2010) pintan, además de sus
estrellas individuales de Gaia, un **halo no resuelto** con el perfil de brillo
superficial de **King (1962)**, anclado a los parámetros medidos del cúmulo (radio
de core `r_c`, concentración `c = log(r_t/r_c)` y brillo superficial central `mu_V0`),
no a un ajuste visual:

- **`perfilKing`/`areaKing`**: forma cerrada del perfil (1 en el centro, 0 en el radio
  de marea `r_t`) y de su integral de área efectiva, sin discretizar en anillos (evita
  artefactos de anillos visibles en renders anteriores basados en esa técnica).
- **Forma medida (ADR 0035):** los 124 globulares con perfil de **Trager, King &
  Djorgovski (1995)** usan esa curva `muVf` como forma radial, empalmada con la caída
  de King más allá del último radio medido y siempre normalizada a `V_t`. King 1962
  queda para los que Trager no cubre. Fuente: `mapa/datos/trager1995.tsv`.
- **Resta de luz ya resuelta (evita contar dos veces)**: el flujo total catalogado
  (`mu_V0`) incluye la luz de las estrellas que Gaia también dibuja como puntos: se
  resta su flujo sumado antes de pintar el halo. Esa resta usa una consulta **aparte**,
  a **profundidad y radio fijos** (`CFG.globular.magResta`), independiente del telescopio
  del visor — si usara la misma consulta que alimenta el dibujo de estrellas (que sí
  varía con la apertura), cambiar de equipo cambiaba cuánta luz se restaba y el halo
  podía **apagarse de golpe** al pasar a un telescopio más grande. Con tope
  `restaMaxFrac` (85 % del flujo total) para que esa resta nunca lo apague del todo.
- **Amortiguación cerca de estrellas resueltas ("gotas de rocío sobre una perla")**:
  el borde (blur) de cada estrella dibujada se afina hacia cabeza de alfiler cuando el
  halo de fondo en su posición es tenue frente a su propio brillo (comparación en
  magnitudes, `mu(r)` del halo vs. magnitud de la estrella), para que las estrellas del
  cúmulo se vean nítidas sobre el resplandor en vez de difuminadas por él.
- **Se pinta como luminancia (ADR 0057, #780)**: el glow del cúmulo (máscara 1) se suma
  a la luminancia del cielo con la misma codificación que el fondo, así que se apaga al
  bajar la pupila de salida igual que el cielo. Desde ADR 0064 (#799) también la niebla y el
  exceso del velo; las placas siguen la ley de contraste (#822). Tests:
  `scripts/test_glow_luminancia_780.js`, `scripts/test_placa_ley_contraste_799.js`; arneses:
  `scripts/harness_ley_difusa_786.js`, `scripts/harness_niebla_velo_799.js`.
- **La imagen de PS1 conserva su contraste (ADR 0069, #856)**: se suma como luminancia, igual
  que el glow, más el 1 % de luz que refleja la pantalla (`FOT.REFLEJO_PANTALLA`) por su
  contraste con el cielo. Ese 1 % es de la propuesta de sRGB de 1996; la norma IEC 61966-2-1 da
  el 0,25 % (enmienda del ADR 0069). Sin ese término, al cerrar la pupila de salida el objeto se
  perdía en el negro de la pantalla. Lo que se suma se comprime en el hueco que queda hasta el blanco
  (`enHueco`, Reinhard et al. 2002), para que un objeto compacto no se queme. No pasa por el
  realce perceptual. Test: `scripts/test_parche_contraste_856.js`; arnés:
  `scripts/harness_reflejo_pantalla_856.js`.
- Todo verificado sin navegador en `scripts/test_globulares.js` (forma del perfil,
  conservación de flujo, tope de la resta, monotonía radial sin anillos, continuidad de
  la amortiguación). Catálogo regenerable con `python3 scripts/gen_globulares.py`
  (fuente: `mapa/datos/harris_mwgc.dat`; no editar `globulares-datos.js` a mano).
- **Casilla *Halo de los globulares*** (`sim-capa-campo`, encendida por defecto, solo
  en la vista de Gaia): gobierna `BitacoraGaiaRender.campoEstadistico`, opción del
  módulo compartido como `galaxiasImagen`. Apagada, quita el campo estadístico y su
  máscara difusa; las estrellas dibujadas no cambian. Es un interruptor de vista, no un
  mando de la fotometría (ADR 0004). Test: `scripts/test_campo_estadistico_apagado.js` (#660).

### Diffraction spikes (cruz de difracción de la araña)

Las estrellas **brillantes** lucen el destello en cruz que produce la **araña** del
secundario en los reflectores (Newton, etc.). Solo se dibuja en telescopios **con
araña** (`OPTICA_ARANA`: Newtonian, Cassegrain, RC…); refractores y SC/Mak, que no
tienen brazos, no lo muestran.

La cruz ocupa un **ángulo fijo en el cielo**, así que en el ocular se alarga y se aviva con el
aumento, como en el telescopio. Cada espiga lleva la luz de una rendija de 1 mm (`w`), el patrón
de la lámina que la produce:

$$ F \cdot \frac{f}{2} \cdot \frac{w}{\lambda} \cdot \mathrm{sinc}^2\!\left(\frac{w\,\theta}{\lambda}\right), \qquad f = \frac{8\,w}{\pi\,(D + d)} $$

`F` es la luz de la estrella; `θ`, la distancia a ella en el cielo; `λ`, 555 nm, con el patrón
promediado en 100 nm; `f`, la parte de la luz que va a la cruz entera; `d`, el secundario, 0,25 `D`.
Si la pupila de salida no cabe en el ojo, `D` es la parte del espejo que el ojo aprovecha. El primer
mínimo cae siempre a 114″: 16 px del centro a 48× y 67 a 200×, con 68° de campo aparente y un lienzo de 720 px. Una estrella más
brillante no tiene una cruz de otra forma, sino más luz en la misma, y por eso se ve hasta más lejos. No
hay magnitud a partir de la cual deje de haber cruz: se pinta mientras aporte `CFG.spikes.corte`.

En la capa de estrellas la cruz va aparte, en `capa.cruz`, en luz. Es **luz extensa**: `pintarFot` la
suma a la luz ya pintada, estrella incluida, y pierde brillo con la pupila de salida, como una nebulosa, cosa que las estrellas no
hacen (ADR 0043, P4). Con 200 mm y un cielo de SQM 21, la de una estrella de magnitud 2 se ve de 22 a 200× y
la de una de magnitud 8 a ninguno de esos aumentos. La cruz se centra en el vértice de píxel más cercano, para que no cambie con la
posición de la estrella dentro del píxel (ADR 0061), y tiene un ancho de dos píxeles en un lienzo de 720.
Solo se dibuja en la vista sin placa: en las placas DSS/PanSTARRS ya viene en la propia foto.

La cruz se **tiñe con el color de la estrella** (la difracción es de su propia luz), no en blanco: en un
reflector, la cruz de una estrella de carbono es **roja**.

Decisión, listones y medidas: [ADR 0071](docs/adr/0071-la-cruz-de-la-arana-es-la-de-la-difraccion.md).
Cuánta luz lleva en la realidad: [`espigas-de-la-arana.md`](docs/referencias/espigas-de-la-arana.md).
Tests: `scripts/test_cruz_882.js` y `scripts/test_dobles_spikes.js`.

### Estrellas dobles

La categoría **dobles** reutiliza toda la maquinaria (selector, ficha, óptica, render de
Gaia). Sus datos salen de un **catálogo unificado** que fusiona tres programas de
observación (ver *Pipeline de dobles* más abajo).

- **Render por Gaia, sin síntesis**: el par se dibuja con las **posiciones y colores
  reales** de las componentes que trae Gaia, así que la **separación y el ángulo de
  posición son verdaderos** (las fuentes traen la separación, pero no el PA). El catálogo
  de la doble solo se usa para la **ficha** y el **veredicto de resolución**, no para
  colocar estrellas. En dobles muy brillantes o muy cerradas (mag 0–3, sep <1″) Gaia puede
  saturar o no traer las dos entradas: es una limitación asumida del enfoque.
- **Ficha**: magnitudes de las componentes A y B, separación (″), tipo (doble/triple/
  múltiple), **insignias** de los catálogos en que aparece y el veredicto de resolución.
- **Veredicto «¿se resuelve con tu equipo?»**: dos condiciones independientes.
  1. **Apertura** — límite de **Dawes** `116 / D(mm)` ″ (resolución por difracción). Si la
     separación es menor, el par es inseparable con esa apertura.
  2. **Aumento** — aunque la apertura resuelva, hace falta ampliación para *percibir* el
     hueco: se usa `aumentos · sep ≳ 480″` (hueco cómodo, ~8′ de campo aparente) y `≳ 300″`
     para empezar a partirlo. El veredicto propone el aumento cómodo (`≈ 480 / sep`).

  Se apoya en las fórmulas de Dawes/Rayleigh documentadas en
  [`docs/notas/resolucion-dobles.md`](docs/notas/resolucion-dobles.md). **Pendiente para v2**: un
  penalti por diferencia de magnitud (pares desiguales tipo Sirio/Antares son más difíciles;
  no hay fórmula limpia aceptada) y un filtro «resoluble con mi equipo ahora» en el buscador.

### Pipeline de dobles

El catálogo unificado se genera con `python3 scripts/gen_dobles.py`, que fusiona tres
CSV fuente (en `mapa/datos/`) en uno solo:

- **Match por alias normalizado**: claves fuertes y únicas (`HD`, `SAO`, `HR`, Flamsteed,
  `STF`/`Struve`) unen la misma doble catalogada bajo designaciones distintas; el **Bayer**
  griego es clave *débil* (solo une si no colisiona: θ¹/θ² Ori comparten «θ Ori» pero son
  estrellas distintas). Los **nombres propios** son solo para buscar/mostrar, nunca clave.
- **Pasada final por coordenadas acotada** (≤ 50″, ΔMag ≤ 0,6) solo para dobles que no
  comparten ningún alias (p. ej. `HR8281` = `STF 2816`). El match por alias sigue mandando.
- **Desempate** campo a campo, primer no-vacío, prioridad `AL > RASC > Cambridge`.
- **Salidas**: `mapa/datos/estrellas_dobles.csv` (unificado), `mapa/datos/catalogos_dobles.csv`
  (código → nombre largo, para el futuro seguimiento de progreso por catálogo) y el módulo
  `estrellas-dobles-datos.js`. Prueba sin framework: `python3 scripts/test_dobles.py`.

Añadir un catálogo futuro = soltar su CSV en `mapa/datos/` y añadir una entrada a la lista
`FUENTES` de `gen_dobles.py` (con el mapeo de sus columnas). No editar el `.js` a mano.

### Orientación del campo

Al comparar la vista de Gaia con la del DSS **el campo parece levemente girado**. Medido:
**el render de Gaia es el correcto** y **la placa del DSS es la que llega girada**.

- **Gaia** proyecta `x = SIZE/2 − Δα·cos(δ₀)·escala`, `y = SIZE/2 − (δ − δ₀)·escala`: norte
  arriba y este a la izquierda **exactos**, sin giro ni cizalla (comprobado a 0,000 px).
  Es la misma convención que sirve hips2fits para PanSTARRS (`projection=TAN`).
- **El DSS del ESO** (`archive.eso.org/dss/dss/image`) no reproyecta: recorta un trozo de
  la **placa Schmidt original** (6,5° de lado) y lo devuelve **en el sistema de esa placa**,
  cuyos ejes se alinearon con el norte en el **centro de la placa**, no en el del recorte.
  Entre esos dos puntos los meridianos convergen, así que el norte del recorte queda girado
  **≈ −Δα·sen(δ)**. El propio FITS lo declara en `CROTA2` (y avisa de que es *inaccurate due
  to considerable skew*):

  | Campo | Placa | `CROTA2` del FITS | `−Δα·sen(δ)` |
  |---|---|---|---|
  | M39 | E589  | +1,373° | +1,024° |
  | M35 | E1278 | +0,228° | +0,408° |
  | M13 | E1069 | +1,910° | +1,711° |
  | M42 | J8979 | −0,161° | −0,169° |

  El modelo acierta siempre el signo y queda a <0,35°; el resto es la inclinación con que se
  expuso cada placa. Prueba: `node scripts/test_orientacion_campo.js`.

El giro **cambia de campo en campo y hasta de signo** (0,2°–1,9° en la muestra), así que no
hay constante que descontar. **Consecuencia práctica**: `superponerGaia()` pinta estrellas
de Gaia (norte arriba) sobre la placa del DSS (girada), así que la superposición **casa en
el centro y deriva hacia los bordes**, unos 20″–60″ según el tamaño del campo y el giro de
esa placa.

#### La salida: SkyView sirve el DSS, el ESO queda de respaldo

El origen **DSS** sirve las **mismas placas**, reproyectadas por
[SkyView](https://skyview.gsfc.nasa.gov) sobre la rejilla que se le pide. Pedidas con los
parámetros que arma `dss_url(..., 'skyview')`, sus cabeceras traen `RA---TAN`/`DEC--TAN`,
`CDELT1` negativo, `CDELT2` positivo y **ninguna** `CROTA` ni matriz `CD`: norte arriba y
este a la izquierda exactos. La tercera parte de `scripts/test_orientacion_campo.js` cruza
esa rejilla con la proyección del render de Gaia y comprueba que colocan la misma estrella
en el mismo punto del campo (a 10⁻⁶ del lado).

SkyView es además **el que compone bien la fusión HDR**. Del ESO, DSS1 y DSS2-red llegan
como dos placas distintas —1059×1059 con `CROTA2` +1,910° una, 1782×1786 con otro giro la
otra—, así que `fusionarPlacas()` regresiona píxeles que no son del mismo trozo de cielo.
Remuestreadas por SkyView las dos caen en la **misma rejilla** y la fusión compara lo mismo.

Por eso el origen **DSS** del simulador es SkyView, y **el ESO se queda solo como respaldo
automático**: si SkyView no responde, `renderDSS()` reintenta una vez con `fuente=eso` y
avisa de que el campo llega girado. No se ofrece a elegir —dos entradas de DSS en el combo
confundían—, pero sigue ahí como segundo proveedor: SkyView es un servicio único y con
paradas de mantenimiento.

Lo que se pierde con el remuestreo: **grano**. SkyView suaviza la textura de la placa
original y aplica su propio estirado a 8 bits, algo más apagado que el del ESO (mismo campo
de M13 en DSS2-red: mediana 40→32, p90 73→60). Como `flujoDePlaca()` lee el nivel de gris
como brillo superficial, la vista sale un punto más oscura que con el ESO.

Descartadas, probadas: leer el `CROTA2` de cada placa y desgirar en el cliente —el archivo
del ESO **no admite peticiones `Range`** (devuelve `200` con los 2,26 MB del FITS entero),
así que costaría bajar el FITS completo por campo solo para un keyword—; y el **HiPS de
DSS2 vía hips2fits**, que agotó el tiempo de espera a los 75 s.


---

## Configuración

Casi todo se afina desde constantes al principio de `bitacora-ocular.js`, sin tocar
la lógica:

| Bloque | Controla |
|---|---|
| `GAIA_CFG` (= `BitacoraGaiaRender.config`) | Render de Gaia: **halo de estrella** (`blur` = tope para estrellas brillantes, `blurMin` = suelo al límite de detección — ver `blurEstrella(g, apertura)`); **halo de cúmulo globular** (`globular.rangoMag` = margen de la amortiguación cerca de estrellas resueltas, `globular.magResta`/`globular.restaMaxFrac` = profundidad fija y tope de la resta de luz ya resuelta — ver *Halo de los cúmulos globulares* más arriba); **color** (`margenColorMag` = margen bajo `mlim` al que aparece el color — ver `magColorEfectivo`; `tinteNucleo`; `carbono` con `bprpOffset`/`bprpMin` del realce rojo del objeto de carbono; `gamma` con `global` on/off y `hasta`/`desvanece`, la banda donde la gamma se desvanece hacia el rojo); **tamaño** (`radioSuelo`/`radioSueloMag`/`radioSueloExp`/`radioSueloMax`, más `margenSuelo`/`radioSueloMin` para el recorte del suelo en dobles — ver `radioEstrella()`); **brillo/alpha, relativo al equipo** (`brillo`, `alfaMin` — ver el techo conocido en *Glow de estrellas no resueltas* —, `rangoBrillo` = rango de la cadena, `magBlanco` = pendiente del pintado, ADR 0019); **escala con el aumento** (`escalaMagAfov`, `escalaMagMax`); **aureola** (`aureolaRadio`, `aureolaAlfaK`, `aureolaAlfaMax`, `aureolaAperturaRef`, `aureolaUmbral` — ver `alfaAureola()` y `radioAureola()`, que hace crecer el radio pasado el tope de alfa, #666); y el **glow** de no resueltas (`glowIntensidad`, `glowRadio`). Todo probado sin navegador en `scripts/test_estrella_fisica.js` y `scripts/test_blur_color_absoluto.js`. |
| `PS1` (= `BitacoraGaiaRender.ps1`) | Capa de galaxias desde imagen: **adquisición** (`escalaObjetivoAs` = 0,5″/px, `salidaMin`/`salidaMax` = 128/2048 px: los parámetros de `ps1SalidaParche(lado)`, que decide el tamaño del recorte objeto a objeto — leer antes *La resolución del recorte*; `salida` = los 1024 px fijos de la fase 1, que ya no mandan en producción y solo pinan los arneses y los cinco tests que miden otras leyes sobre un FITS ya descargado; `banda`, `seeingAs` = 1,1″ del stack, `ladoFactor`/`ladoMin`/`ladoMax` = campo del parche, `fracMin` = puerta de cobertura); **máscara de estrellas** (`mascaraMaxAs` = 60″, `rellenoPlanoMaxAs` = 40″ — **si tocas estos, mide antes**); **mezcla E** (`mezclaCajaAs`, `mezclaW0`); **halo** (`haloMenorMin`, `haloMuFijo`, `muHalo`, `deltaPlena`, `realceMax`). |
| `GAIA_COLOR` | Tabla `[BP–RP, R, G, B]` que fija el color por índice. Nodos anclados a los códigos físicos de Harre &amp; Heller (spec2col); el extremo rojo, a un espectro de estrella de carbono. |
| `GAIA_CFG.spikes` | Cruz de difracción de la araña: `brazo` (grosor de la lámina, 1 mm), `secundario` (0,25 del espejo), `lambda` (555 nm) y `corte` (0,02 cielos de SQM 21 por píxel: hasta dónde se pinta). |
| `OPTICA_ARANA` | Qué tipos ópticos tienen araña (→ muestran spikes). El telescopio manual lo hereda de la opción "Reflector / Newton" (`data-arana` en el HTML). |
| `FOT` | Curvas de la fotometría: brillo del objeto y del fondo de cielo. Incluye `H2C` (ley del umbral por tamaño aparente, activa por defecto; `null` = vía histórica C_MAG, solo regresión), `H2C_DEFECTO` (`THETA_R_A/B` de Blackwell, `SEEING_AS` = 2″ fijo) y `NIEBLA_GANANCIA_ESTETICA` (**parche estético** de la niebla de los abiertos, 1,5 por defecto; 1 = fotometría limpia — ver *Niebla sub-límite de los cúmulos abiertos*). |
| `TRANSMISION_TELE` / `TRANSMISION_OPTICA` | Transmisión por defecto y por tipo óptico. |
| `MARGEN_MAGLIM` | Margen entre el límite típico y el óptimo. |
| `GAIA_MAG_MAX` / `TOP` | Profundidad y tope de la consulta a Gaia (afecta al rendimiento). |
| `DSS_CACHE_MAX_BYTES` (en `dss-proxy.php`) | Tope de disco de la caché de placas DSS (150 MB por defecto). Otras constantes `DSS_*` afinan timeouts y limpieza. |

---

## Acceso público (compartir sin login)

El simulador funciona **sin iniciar sesión**. Para ello:

1. El endpoint del catálogo de equipo `bitacora/v1/equipo/catalogo` es **público**
   (`permission_callback => '__return_true'`): devuelve solo el catálogo **global**
   (`usuario_id IS NULL`), sin datos personales.
2. El plugin inyecta `window.BITACORA_PUBLICO` con la URL del catálogo; además, el
   JS **deriva la URL del propio dominio** (`…/wp-json/bitacora/v1/equipo/catalogo`)
   como último recurso, para no depender de la inyección.
3. Con sesión iniciada se usa `window.BITACORA_WP` (con *nonce*); sin ella, un GET
   público basta. El registro de observaciones y "Mi flota" siguen cerrados con login.

La **página** que contiene el bloque debe estar **publicada y pública** (no privada
ni protegida por contraseña). Si un plugin de seguridad bloquea la REST API a
usuarios no autenticados, hay que permitir esa ruta.

### Qué cambia al iniciar sesión

`window.BITACORA_WP` solo lo inyecta el plugin para usuarios logueados
(`bitacora_inyectar_datos`), así que su *nonce* es la señal de sesión de la página
(`haySesion()` en `bitacora-ocular.js`). Con sesión se añade una cosa:

| Opción | Sin sesión | Con sesión |
|---|---|---|
| Telescopios de **Mi flota** | No se piden | Los **primeros** del buscador, marcados `Mi flota`, y la lista se despliega al enfocar |

No es un control de acceso: el equipo personal (`GET bitacora/v1/equipo`) ya
exige login **en el servidor**; en el cliente solo se decide qué se **ofrece**,
no a qué se puede llegar. La pestaña "Cualquier objeto" (cúmulos abiertos y
globulares, dobles, galaxias y nebulosas del catálogo local, o cualquier
nombre/RA/Dec vía SIMBAD) es pública igual que el resto; consulta solo servicios
públicos (Sesame/SIMBAD) y se puede apagar con
`window.BITACORA_OCULAR_LIBRE = false`. Apagada, quedan solo las estrellas de
carbono y la fila de pestañas se esconde.

El orden "flota primero" lo fija el helper puro compartido
`BitacoraEquipo.flotaPrimero(flota, catalogo)` (`../resources/js/bitacora-equipo.js`),
que copia las piezas propias marcándolas `esFlota:true` sin tocar la respuesta de
la API. Test: `node scripts/test_equipo.js`.

### Ver a pantalla completa y descargar la imagen

Dos botones discretos (solo icono, con su rótulo en el `title`) bajo el círculo,
disponibles **para todos**:

- **Ver a pantalla completa** — la Fullscreen API se pide sobre la *zona*
  (`#sim-zona` = círculo + botones), no sobre el círculo, para no perder los
  botones al entrar. El tamaño lo pone la clase `.es-completa` que el JS
  conmuta en `fullscreenchange`; se hace con una clase y no con `:fullscreen`
  para no duplicar cada regla con el prefijo `-webkit-` de Safari. El
  `!important` del ancho/alto es necesario porque `actualizar()` fija el
  diámetro **en línea** en cada render. Sin API de pantalla completa (iPhone),
  el botón se oculta. Al entrar y al salir se **vuelve a dibujar al tamaño
  nuevo** (ver *Resolución del lienzo*), que si no la imagen saldría ampliada.
- **Descargar la imagen** — exporta el lienzo con el **mismo recorte circular**
  que el CSS aplica a la vista (lo que se descarga es lo que se ve), en PNG y con
  el nombre `ocular-<objeto>-<aumentos>x-<origen>.png`. Si el lienzo quedó
  contaminado por una placa servida sin CORS, `toBlob` lanza `SecurityError` y se
  cae a abrir la placa suelta en otra pestaña.

### Resolución del lienzo

El lienzo se dibujaba siempre a 720 px de lado. A pantalla completa el círculo mide
`min(94vw, 88vh)`, así que en un portátil Retina son 792 px CSS × 2 de densidad =
**1584 px de dispositivo enseñando 720**: el navegador ampliaba x2,2 y la imagen salía
borrosa.

Ahora el lado sale de `BitacoraGaiaRender.tamLienzo(anchoCss, dpr, techo)` (test:
`node scripts/test_tam_lienzo.js`) y `actualizar()` lo recalcula en cada render: **ancho
real del hueco × densidad de pantalla**, con suelo de 720 —el tamaño con el que se ajustó
todo el render, por debajo no se baja— y un techo por origen:

| Origen | Techo | Por qué |
| --- | --- | --- |
| Gaia (Canvas 2D) | 1440 px | Solo cuesta CPU: el catálogo ya está en `cacheGaia`, así que **redibujar más grande no baja un solo byte**. |
| PanSTARRS (HiPS) | 1200 px | `urlHips` pide `width`/`height` al servidor: los bytes van con el **área**. |
| DSS | 1200 px | `dss_pixels()` sirve ~1,7″/px (1059 px en un campo de 30′, tope 1200): a 720 se tiraba detalle **ya descargado**. |

El coste de dibujar va con el **cuadrado del lado** (720→1080 es 2,25×; 720→1440, 4×), y
se lo llevan los bucles por píxel: los `Float32Array(lado²)`, `adaptacionLocal` →
`desenfocar` (dos lienzos, `putImageData` + `getImageData` por pasada), `repararNucleos` y
el `createImageData` de `pintarFot`. Las estrellas son las mismas: solo crece el área que
ocupan.

Que se pueda subir sin retocar nada es porque **el render es invariante de escala**: todo
sale de `ctx.canvas.width` —la escala `escv`, el `pxPorAs`, el radio de desenfoque
`SIZE/60`, el tamaño de cada estrella—, no hay constantes en píxeles absolutos.

### Caché del DSS

`dss-proxy.php` guarda cada placa en `cache-dss/`. Comparte el diseño de caché del
proxy de Gaia (`gaia_proxy.php`):

- **Caché LRU en disco**: las placas del DSS son inmutables, así que no caducan;
  cada acierto renueva su antigüedad (`touch`) y las populares sobreviven. Al superar
  `DSS_CACHE_MAX_BYTES`, borra las **más antiguas** hasta bajar al 80 % del tope.
- **Limpieza incremental**: no se escanea el directorio en cada petición (throttle
  con un *stamp*), y cada pasada borra como mucho `CACHE_LRU_MAX_DEL` entradas.
  También barre `.lock`/`.tmp` huérfanos. Sin cron ni tareas externas.
- **Anti-estampida**: la descarga se hace bajo `flock`, con escritura atómica
  (temp + `rename`), así varias peticiones simultáneas de la misma placa no la
  descargan a la vez ni dejan ficheros a medias.
- **Revalidación barata**: envía `ETag` + `Cache-Control` y responde `304` ante
  `If-None-Match`.
- **Timeouts separados** de conexión y de petición al archivo del ESO.

Se omiten a propósito tres piezas del proxy de Gaia que no aplican al DSS: el gzip
en disco (los GIF ya son binarios), la cuantización de parámetros (las coordenadas
son sexagesimales y el resultado es una imagen) y el *failover* de proveedores (el
DSS tiene un único origen).

Las funciones puras del proxy tienen su propio test sin framework:
`php scripts/test_dss_proxy.php` (espejo de `scripts/test_gaia_proxy.php`).

### Caché de los parches de PanSTARRS

`ps1-proxy.php` guarda en `cache-ps1/` el parche de cada galaxia, con la misma
política LRU (el módulo compartido `bitacora-cache-lru.php`) y el mismo
anti-estampida y `ETag` que el DSS. Lo que hace de más:

- **Una petición por galaxia, no ocho.** Resuelve en el servidor qué skycells
  toca el parche (las cuatro esquinas contra `ps1filenames.py`), pide el MISMO
  recorte a cada una y las **cose por los NaN** —fuera de su skycell, `fitscut`
  devuelve NaN—, quedándose con el primer píxel válido. El navegador recibe un
  solo FITS.
- **`wcs=1` siempre**, y el nombre de skycell lo resuelve el servidor: si se
  aceptara del cliente, esto sería un proxy abierto hacia STScI. Sin `wcs=1`,
  `x`/`y` se leen como píxeles y el servicio responde 200 OK con un recorte de
  otro sitio, sin error y sin aviso.
- **La clave no lleva ni ocular ni aumento** (`ra|dec|lado|salida|banda`): el
  parche no depende del equipo, así que se cachea para siempre.
- **Respaldo a HiPS.** Si STScI no entrega el recorte, pide el mismo parche a
  `hips2fits` (CDS), que sirve los mismos stacks de PS1. Un FITS todo NaN (fuera
  de cobertura) se rechaza. El parche de HiPS también se cachea para siempre.

> **Al subir `PS1.salida`, la caché queda fría y el disco pesa cuatro veces
> más.** `salida` forma parte de la clave, así que 1024 no reaprovecha ni un
> parche de los guardados a 512: las primeras visitas de cada galaxia vuelven a
> ir a STScI. Y los bytes van con el **área**: 512→1024 es ×4 por parche. Los
> viejos no estorban —la LRU los va desalojando por antigüedad—, pero conviene
> revisar el tope de disco antes de desplegar.

Test de las funciones puras: `php scripts/test_ps1_proxy.php`.

---

### Texturas de cielo profundo (`dso/`)

La imagen de un objeto difuso no tiene por qué venir de STScI en caliente:
puede ser **un dato del proyecto**, generado una vez y servido desde el propio
dominio. Cada objeto con textura tiene dos ficheros en
`/wp-content/uploads/bitacora/dso/`:

- `NGC_5194.<v>.png` — el parche en **PNG de 16 bits en gris**, con la
  codificación `asinh16` (`resources/js/bitacora-png16.js`, la misma para el
  generador y el navegador). No es una curva de tono: se deshace entera antes de
  que ningún píxel entre en `ps1Cielo`. El 0 es el único valor con significado
  propio: ausencia (los NaN que ya traía el stack).
- `NGC_5194.<v>.json` — el sidecar: WCS, escala, procedencia y auditoría (cielo,
  σ, fracción de ausencia, error de cuantización medido sobre lo escrito).

`<v>` es un hash de lo que determina los píxeles, así que la URL es inmutable y
se puede cachear para siempre. Qué objetos tienen textura lo declara el
manifiesto `dso-texturas-datos.js` (`window.BITACORA_DSO_TEXTURAS`), generado.

En el navegador, `ps1FuenteParche` elige: fila con `imagen` → la textura;
fila con `fila` → el modelo del catálogo, sin una sola petición; **sin fila** →
el proxy de siempre, y solo mientras `BitacoraPS1.cfg.proxyRespaldo` siga
encendido. Lo que `ps1LeerTextura` devuelve es el mismo objeto que `parseFITS`,
así que nada aguas abajo sabe de dónde vino el parche.

Regenerar una textura (sin red si el parche ya está en `$PS1_HARNESS_DIR`):

```
node scripts/gen_dso_texturas.js --solo "NGC 5194"                        # → simulador_ocular/dso/
node scripts/gen_dso_texturas.js --solo "NGC 5194" --dir scripts/fixtures/dso
```

Las texturas del banco golden, y las de NGC 205 y NGC 2023 (`DE_TEST` en
`scripts/lib_banco_dso.js`), van en `scripts/fixtures/dso/` (en git) porque son
la entrada de los tests; el resto queda en `simulador_ocular/dso/`, donde git
solo ignora los PNG. El generador no borra la otra versión de un objeto
(ni con `--solo` ni con `--banco`): antes de commitear, y antes de la siguiente
corrida, en cada uno de los dos directorios se borra a mano el `.json` que sobra
—y su PNG en las fixtures—, o `test_dso_texturas.js` sale rojo (#532). Entre dos
texturas sobra la que no declara el manifiesto recién escrito, que puede ser la
de fecha más nueva: si los parámetros vuelven a una versión que seguía en disco,
vale esa, y solo lo sabe la corrida que la resuelve (#921). En el servidor es al
revés: las viejas se quedan hasta verificar en producción (paso 2 del despliegue).
Tests: `node scripts/test_fuente_parche.js`, `node scripts/test_dso_texturas.js`
y `node scripts/test_png16.js`. El listón L1.2 del ADR 0024 —con el manifiesto
completo y `proxyRespaldo` apagado, el campo de M51 y el de NGC 7008 no emiten
ninguna petición fuera de `dso/`— lo mide `node scripts/test_sin_red_dso.js`,
que sirve las texturas de `scripts/fixtures/dso/` y, si el banco está generado,
también las de `simulador_ocular/dso/`.

Las dos páginas (`ocular-wordpress.html` y `registro/registrar-observacion-wordpress.html`)
cargan `bitacora-png16.js` y `dso-texturas-datos.js` **antes** de `bitacora-ps1.js`:
el orden importa (ADR 0020) y lo fija `node scripts/test_consumidores_dso.js`, que
también arranca `scripts/dev_servidor_ocular.php` y comprueba que sirve
`dso/*.png` y `dso/*.json` con su tipo. En producción, hasta que el T12 (#209)
suba las texturas por FTP, el manifiesto declara filas y el proxy sigue en pie.

**Publicarlas son DOS publicaciones, no una, y en este orden: primero los PNG
por FTP, y solo después el manifiesto a `main`.** El manifiesto es lo que le dice
al navegador que un objeto tiene textura; si entra antes que su PNG, el objeto se
queda sin parche —y con `proxyRespaldo` apagado, sin imagen ninguna— durante todo
el hueco entre las dos. Al revés no pasa nada: un PNG que nadie declara solo ocupa
disco. Vale para cada republicación del banco (#258, #288 y la de la fase 2, que
renombra las texturas enteras porque `salida` entra en `version()`).

En detalle, es copiar los dos ficheros de cada objeto a
`/wp-content/uploads/bitacora/dso/` y subir el manifiesto regenerado con ellos:
el nombre lleva el hash, así que no hay `?v=` que tocar y una textura vieja
puede convivir con la nueva. El manifiesto es un `.js` normal, que se sirve con
`no-cache` (paso 1 del despliegue). Los dos van juntos: un manifiesto que declara
`imagen` sin su PNG delante deja el objeto sin parche —y con `proxyRespaldo`
apagado, sin imagen ninguna—.

Objetivo y listones: `docs/especificaciones/catalogo_dso_texturas_objetivo.md`
y ADR 0024. Veredicto de la fase 1 (los cuatro listones y las dos recapturas
del golden): `docs/validacion/dso_texturas_fase1.md`.

---

### Avance de Gaia (`avance/`)

Gaia DR4 con G < 15, de la misma release que el complemento débil del proxy
(`GAIA_RELEASE`, #683; en DR3 eran ~36,9 M de estrellas y ~445 MB), generado
*offline* desde ESA y servido como ficheros estáticos, un fichero por celda HEALPix nested de nivel 6
(ADR 0033, #516). Lo usan el proxy (pista de densidad, #517: lee solo las
cabeceras, siguiendo la `ruta` del manifiesto) y el cliente (vista provisional
+ mitad brillante del conjunto completo, #519).

En `/wp-content/uploads/bitacora/avance/`:

- `n6_dr4/<ipix>.bin` — las **49 152** celdas, también las vacías (0 filas): un 404
  significa siempre «Avance no disponible», nunca «celda vacía». Cabecera de
  188 B (firma `BAVG`, versión, nivel, ipix, nº de filas y el histograma de
  profundidad de **toda** la celda: 42 tramos de 0,5 mag, G 0-21) y filas de
  12 B little-endian ordenadas por G: ra y dec en `float32`, G en `uint16`
  (`floor(G·1000)`) y BP−RP en `int16` (×1000, −32768 = nulo). Cada estrella
  va en la celda de su posición, no de su `source_id`. El formato exacto está en
  la cabecera de `scripts/gen_avance_gaia.py`.
- `manifiesto.json` — versión, catálogo, **release** (`dr4`), nivel, frontera (15),
  ruta de las celdas, total de filas y fecha. El cliente no junta el Avance con un
  complemento de otra release: lo pide entero sin `desde` (#683). Es lo que proxy y cliente consultan para saber que el Avance existe.
- `.htaccess` — los `.bin` con `Cache-Control: public, max-age=31536000,
  immutable` y `application/octet-stream`; el manifiesto con `no-cache`.

Vive **fuera** de `cache_gaia/` y no casa con `*.json.gz`: la caché LRU del
proxy nunca lo ve (`php scripts/test_cache_lru.php` lo fija).

Generar (reanudable: si se corta, se relanza igual y sigue donde iba; nunca más
de 2 jobs a la vez contra ESA). El trabajo intermedio va a `.scratch/avance_gaia/`:

```
python3 scripts/gen_avance_gaia.py --medir 7          # 7 lotes (112 celdas), M7 y M6 incluidos
python3 scripts/gen_avance_gaia.py                    # todo → simulador_ocular/avance/
python3 scripts/gen_avance_gaia.py --verificar        # AC 1 y 3: 49 152 celdas, filas = GROUP BY
python3 scripts/gen_avance_gaia.py --verificar-campos m7,m13,polo   # AC 4 contra ESA
```

Test sin red: `python3 scripts/test_avance_gaia.py`.

**Publicarlo: primero `n6_dr4/` entero por FTP, después el `.htaccess`, y el
manifiesto el ÚLTIMO.** El manifiesto es lo que anuncia el Avance; si llega
antes que las celdas, los clientes piden ficheros que aún no están.
Comprobar las cabeceras tras subir:
`curl -sI https://bitacoraestelar.app/wp-content/uploads/bitacora/avance/n6_dr4/0.bin`
→ `Cache-Control: public, max-age=31536000, immutable` y
`Content-Type: application/octet-stream`.

**Las celdas son inmutables durante un año.** Regenerar con otro contenido en
las mismas rutas no llega a quien ya las tiene en caché: una versión nueva del
Avance tiene que cambiar de ruta (p. ej. `n6v2/`) y anunciarse en el manifiesto.
Por eso DR4 va en `n6_dr4/`. Paso de DR3 a DR4 (#683), en este orden:

1. Juntos: `bitacora-gaia-render.js`, las dos páginas que lo cargan y
   `gaia_proxy.php`. Con el manifiesto viejo (sin `release`, DR3) y el proxy en
   DR4, el cliente ya no junta releases y pide sin `desde`. Correcto, pero sin
   el ahorro del Avance.
2. `avance/n6_dr4/` entero.
3. `avance/manifiesto.json` (el de DR4), el último: desde aquí vuelve el ahorro.
4. Al día siguiente (una pestaña abierta guarda el manifiesto viejo en memoria hasta recargar), borrar `avance/n6/` (~445 MB).

---

### Banco del globular (`banco_globular/`)

Gaia DR4 con G ≤ 20 hasta **R_MAX = 1,08°** de cada uno de los 143 globulares
de `globulares-datos.js` (107,7 M de filas, 1,40 GB), con la marca de estrella
de campo de Vasiliev & Baumgardt 2021 (#583 y #843;
`docs/adr/0041-banco-del-globular.md`,
`docs/adr/0065-el-banco-del-globular-se-sirve-de-gaia-dr4.md`,
`docs/notas/pertenencia-vb21.md`). Si el cono del ocular cae dentro del círculo
de un banco, el cliente no pide nada a Gaia; si se sale, pide al proxy solo la
franja de fuera (`excl=ra,dec,r`). Sin manifiesto o sin fichero, el camino de
siempre.

En `/wp-content/uploads/bitacora/banco_globular/`:

- `r1v2_dr4/<id>.bin` — un fichero por globular (`NGC_6205.bin`). Cabecera de
  212 B (firma `BGLO`, versión, regla, centro, R_MAX, radio de VB21, filas,
  filas de campo e histograma de 42 tramos de 0,5 mag) y filas de 13 B
  **ordenadas por G**: las 12 del Avance, con la marca de campo en el bit alto
  de G, y 1 B de astrometría (1 = 5/6p, 0 = 2p; #623). El cliente pide por
  `Range` la cabecera y luego solo las filas hasta su magnitud (con DR4,
  0,5 mag más, para el color estimado de las que no traen BP−RP). `r1v2_dr4` =
  regla de pertenencia 1, formato 2, Gaia DR4: otra regla (#596), otro formato
  u otra release cambia de carpeta, y el manifiesto la anuncia en `ruta`. El
  cliente sigue leyendo la carpeta de DR3 (`r1v2/`) y el formato 1 (`r1/`,
  12 B): las filas del formato 1 llegan sin marca de astrometría y no se
  filtran.
- `manifiesto.json` — versión, regla, release, tabla, R_MAX y la lista de
  globulares (id, centro, fichero, filas, estrellas de campo y `sin_pareja`:
  cuántas de VB21 no tienen pareja en DR4). Lo pide el cliente al cargar. Con
  `release: "dr4"` toma el banco por DR4: conversión a V de DR4, todas las
  filas con G y ninguna estrella inventada
  (`docs/adr/0066-preregistro-los-globulares-dr4-dibujan-todas-sus-filas.md`).
  Sin esa clave lo toma por DR3: solo las filas 5/6p con color, más las
  inventadas que falten.
- `.htaccess` — como el del Avance: `.bin` inmutables un año, manifiesto
  `no-cache`.

Generar (reanudable; ≤ 2 consultas a la vez; trabajo en
`.scratch/banco_globular/<proveedor>/dr4/`; necesita `clusters.zip` de Zenodo
4891252). Las filas salen por **celdas HEALPix de `source_id`**, partiendo la
que no cabe, de la cola asíncrona de AIP o de la de ESA: cuál, lo dice por
cúmulo la columna `proveedor` de `docs/validacion/banco_globular_843_dr4.tsv`.
Si un servidor cae, se cambia ahí y se relanza. La noche del 2026-12-22,
71 cúmulos (22,6 M de filas) bajaron de AIP en 1 h 40 min y 72 (85,1 M) de ESA
en 4 h 16 min.

VB21 identifica las estrellas por el `source_id` de DR3: se pasan a DR4 con
`gaiadr4.dr3_neighbourhood` (`probable_match`), siempre en ESA, porque AIP no
admite listas largas.

```
python3 scripts/gen_banco_globulares.py --zip clusters.zip --solo 'NGC 6205'   # uno, sin manifiesto
python3 scripts/gen_banco_globulares.py --zip clusters.zip                     # los 143 + manifiesto
python3 scripts/gen_banco_globulares.py --validar                              # criterio 6, antes del FTP
python3 scripts/gen_banco_globulares.py --servidor                             # tras subir los .bin, antes del manifiesto
```

`--validar` exige por globular: filas = COUNT de Gaia DR4 en el servidor del que
se bajó (`docs/validacion/banco_globular_843_dr4.tsv`), histograma = filas,
radio de VB21 escrito y densidad de campo plana (0-2 r_h ≤ 2 × 4-8 r_h, con
margen de Poisson; si VB21 recorta 4-8 r_h a menos de la mitad, la referencia es
2-4 r_h). `--validar` y `--servidor` fallan si `manifiesto.json` apunta a otra
carpeta: sería el de la release anterior. Test sin red: `python3 scripts/test_banco_globulares.py`.

**Publicar, en este orden y solo con `--validar` limpio:**

1. `resources/js/bitacora-gaia-render.js` y las dos páginas que lo cargan: un
   cliente viejo leería las filas de DR4 como si fueran de DR3. El proxy también
   tiene que estar subido: uno viejo ignora `excl` y devolvería el cono entero
   (filas repetidas).
2. Guardar, fuera de `banco_globular/`, una copia del `manifiesto.json` que haya
   en producción: es la vuelta atrás.
3. `r1v2_dr4/` entero y `.htaccess`.
4. `--servidor`: firma `BGLO` y tamaño de los 143 en producción. El código HTTP
   no basta: una subida cortada también contesta 200.
5. `manifiesto.json`, el ÚLTIMO.

La carpeta de DR3 (`r1v2/`) se queda en el servidor hasta verificar producción:
para volver atrás basta subir el manifiesto guardado. Pasar de formato o de
release es regenerar los 143 desde cero.

---

## Despliegue

1. **JS y CSS** → por FTP a `/wp-content/uploads/bitacora/`.
   Van sin `?v=`: `resources/.htaccess`, en esa misma carpeta, los sirve con
   `no-cache` y el navegador comprueba siempre si han cambiado.
   Un `.js` nuevo es un paso manual nuevo (ADR 0020): desde T7 las dos páginas piden
   `bitacora-png16.js` y `dso-texturas-datos.js`. Sin el manifiesto, todo va al
   proxy como antes; sin el códec, `bitacora-ps1.js` lanza al pedir una textura
   (el guardián suena a propósito, ADR 0020).
2. **Texturas DSO** → **antes que el paso 1**, y son su propia publicación:
   los `dso/*.png` y `dso/*.json` a
   `/wp-content/uploads/bitacora/dso/`. Están en **dos** directorios y hay que
   subir los dos: `simulador_ocular/dso/` (de ahí solo se ignoran los PNG; los
   sidecars van en git desde #258) y `scripts/fixtures/dso/` (las 11 del banco
   golden, versionadas porque son la entrada de los tests). El manifiesto los
   cuenta a los dos, así que subir solo uno deja filas `imagen` sin su PNG
   delante. El manifiesto de esa misma tirada (`dso-texturas-datos.js`) va donde
   el resto del JS, por el paso 1: es lo único que hay que
   sincronizar con esta carpeta. La URL de una textura es inmutable (el hash va
   en el nombre), así que subir una nueva no invalida nada; borrar del servidor las viejas es
   opcional y solo se hace cuando ningún manifiesto desplegado las nombra.

   **Desde que `dso/` se sirve con `Cache-Control: immutable` (#264), corregir
   una textura exige cambiarle el nombre.** El `<v>` sale de los parámetros y no
   de los píxeles (ADR 0026), así que sobrescribir el fichero conservando su
   nombre no llega al navegador que ya se guardó el anterior: lo tiene cacheado
   un año. La vía es subir `GENERADOR` en `scripts/gen_dso_texturas.js`, que
   renombra el banco entero, y volver a publicar. El manifiesto vive
   fuera de `dso/` para no llevar esa cabecera.
3. **`dss-proxy.php`** y **`ps1-proxy.php`** → a esa misma carpeta, junto a
   `bitacora-cache-lru.php` (crean `cache-dss/` y `cache-ps1/` solos).
4. **`ocular-wordpress.html`** → pégalo en un bloque "HTML personalizado" de la página.
5. **El plugin** (`bitacora-registro.php`) → a `wp-content/plugins/bitacora-registro/`
   (necesario para que el catálogo sea público). No hay que reactivarlo.

**Verificar el acceso público** (en incógnito, sin sesión):
`https://bitacoraestelar.app/wp-json/bitacora/v1/equipo/catalogo`
→ debe devolver JSON con `telescopios`/`oculares`. Si da `401`, el plugin no está
desplegado con el permiso público.

---

## Dependencias y fuentes de datos

- **WordPress** + el plugin `bitacora-registro` (catálogo de equipo).
- **Cúmulos globulares**: W. E. Harris, *«A Catalog of Parameters for Milky Way
  Globular Clusters»* (1996, revisión de diciembre de 2010), McMaster University
  ([physics.mcmaster.ca/~harris/mwgc.dat](https://physics.mcmaster.ca/~harris/mwgc.dat)),
  de libre distribución citando la fuente. Regenerado con `python3 scripts/gen_globulares.py`.
- **Estrellas de carbono**: programa de observación de la **Astronomical League**.
  La fuente de verdad es `mapa/datos/AL_Carbon_Stars.csv`; el módulo
  `estrellas-carbono-datos.js` se **regenera** desde el CSV con
  `python3 scripts/gen_carbono.py` (no editar el `.js` a mano).
- **Estrellas dobles**: fusión de tres programas de observación —
  **Double Star Club** (Astronomical League), **Cambridge Double Star Atlas** y
  **RASC Double Star Program**—. Las fuentes (`mapa/datos/{AL_DoubleStarClub,
  cambridge_double_star_atlas,RASC_Double_Star_Program}.csv`) se fusionan en
  `mapa/datos/estrellas_dobles.csv` con `python3 scripts/gen_dobles.py` (no editar el
  `.js` a mano). Física de resolución: ver [`docs/notas/resolucion-dobles.md`](docs/notas/resolucion-dobles.md).
- **Hipparcos** (`public.hipparcos`, Hp<9) vía el [TAP de Gaia](https://gea.esac.esa.int/tap-server/tap), cruzado en local contra `gaiadr3.gaia_source` para quedarse **solo con lo que Gaia no trae**: `resources/js/estrellas-brillantes-datos.js` se **regenera** con `python3 scripts/gen_hipparcos.py` (no editar el `.js` a mano). Comprobación: `python3 scripts/test_hipparcos.py`. Por qué es un catálogo aparte y no un parche del dibujo: [`docs/adr/0018-las-estrellas-que-gaia-dr3-no-trae-son-un-catalogo-aparte.md`](docs/adr/0018-las-estrellas-que-gaia-dr3-no-trae-son-un-catalogo-aparte.md).
- **Gaia** vía TAP (lo de cada proveedor —host, URL, tabla, plazo— en `GAIA_PROVEEDORES` de `gaia_proxy.php`, #744): en la sonda, ARI (`gaia.ari.uni-heidelberg.de`) y ESA (`gea.esac.esa.int`), los dos con `gaiadr4.gaia_source` (DR4), primero, luego GAVO (`gaia.dr4lite`, DR4 desde #870) y al final [VizieR TAP](https://tapvizier.cds.unistra.fr/) (CDS, `I/355`), con DR3. Si ARI agota sus 40 s, la sonda no le pregunta en 6 h (marca `ari.corte`, ADR 0042, enmienda #870). La segura y el fondo van solo a GAVO y CDS (ADR 0014 y ADR 0042 con sus enmiendas #681 y #697). La cadena asíncrona va primero a AIP (`gaia.aip.de`, DR4, sin cuenta; 200 s por paso, #726) y luego a ESA (DR4) si existe `esa_gaia.ini` con `usuario=` y `clave=` de una cuenta registrada, fuera de la raíz web (`BITACORA_ESA_INI`, el directorio padre de `DOCUMENT_ROOT` o `~/.config/bitacora/`); a los 600 s por paso cae al relevo de GAVO (DR4). Sin el fichero, de AIP va a GAVO. Un paso de AIP caducado deja AIP fuera de la cadena 6 h para todos los conos (ADR 0014, enmiendas #703 y #726).
- **Colores estelares**: J.-V. Harre &amp; R. Heller (2021), *«Digital color codes of
  stars»*, Astron. Nachr. ([arXiv:2101.06254](https://arxiv.org/abs/2101.06254);
  código [spec2col](https://github.com/janvincentharre/spec2col)).
- **Percepción del brillo estelar** (forma de la rampa del disco, ADR 0019):
  S. S. Stevens (1957), *«On the psychophysical law»*, Psychological Review 64(3),
  153–181; S. S. Stevens (1961), *«To honor Fechner and repeal his law»*, Science
  133, 80–86 ([PubMed 17769332](https://pubmed.ncbi.nlm.nih.gov/17769332/));
  K. I. Naka &amp; W. A. H. Rushton (1966), *«S-potentials from colour units in the
  retina of fish (Cyprinidae)»*, J. Physiol. 185, 536–555
  ([PubMed 5918058](https://pubmed.ncbi.nlm.nih.gov/5918058/));
  A. Crumey (2014), *«Human contrast threshold and astronomical visibility»*,
  MNRAS 442(3), 2600–2619
  ([ADS 2014MNRAS.442.2600C](https://ui.adsabs.harvard.edu/abs/2014MNRAS.442.2600C/abstract)).
- **PanSTARRS DR1** vía [hips2fits](https://alasky.cds.unistra.fr/) (CDS/alasky).
- **DSS** (Digitized Sky Survey) desde el [archivo de ESO](https://archive.eso.org/),
  servido por `dss-proxy.php`.
- Todo el render es **HTML5 Canvas** puro; sin frameworks ni librerías externas.

---

## Créditos

Los cálculos de **magnitud límite** y visibilidad se basan en las fórmulas del
profesor **José Ramón Torres Lapasió** ([www.uv.es/jrtorres](https://www.uv.es/jrtorres/index.html)),
de su artículo *«On the Prediction of Visibility for Deep-Sky Objects»*
([visib.pdf](https://www.uv.es/jrtorres/visib.pdf)).
