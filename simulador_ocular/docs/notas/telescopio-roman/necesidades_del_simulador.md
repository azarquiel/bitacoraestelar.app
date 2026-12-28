# Qué datos externos usa el simulador de ocular y dónde le faltan

> Desfasado en parte: el banco de globulares ya sale de Gaia DR4 (#843), e IC 342 ya se dibuja con su imagen (#868). Prevalece [`correccion_estado_del_simulador.md`](correccion_estado_del_simulador.md).

Notas hechas solo con el repositorio (commit 27f15fb, leído el 2026-12-23). Describen requisitos y huecos. No evalúan ningún telescopio nuevo.

**Qué es el simulador.** Una página web que dibuja lo que vería una persona mirando por un telescopio y un ocular concretos: el campo, y el brillo y el color de las estrellas (`simulador_ocular/CLAUDE.md:7-8`). Imita un ojo adaptado a la oscuridad, no una cámara. Ofrece tres vistas del mismo campo: una foto en color de PanSTARRS, una placa fotográfica DSS y un dibujo propio hecho con el catálogo de Gaia (`simulador_ocular/README.md:48-56`). Casi todo lo que sigue trata del dibujo propio, que aquí se llama «el render».

**Términos.**

- **G, BP−RP:** magnitud y color de Gaia. **V:** magnitud visual, la escala en la que está definido el límite del ojo.
- **mlim:** magnitud V de la estrella más débil que se ve como punto con un equipo y un cielo dados.
- **r_h:** radio que contiene la mitad de la luz de un cúmulo globular.
- **Completitud:** fracción de las estrellas reales, de una magnitud y a un radio dados, que un catálogo trae.
- **Estrellas sintéticas:** las que el simulador añade en un globular para poner la luz que Gaia no trae.
- **Proxy:** programa PHP del servidor propio que pide el dato al origen y lo guarda en disco.
- **Banco, Avance, textura:** ficheros calculados antes y subidos al servidor.
- **ADR:** registro de una decisión. **Prerregistro:** ADR que fija los umbrales antes de medir.
- **Cálculo propio:** cifra que he obtenido ejecutando código del repositorio y que no está escrita en él.

Las rutas son relativas a la raíz del repositorio.

## 1. ¿Qué fuentes usa, para qué, y por qué vía entra cada una?

### Takeaway

Gaia pone las estrellas, Pan-STARRS 1 (PS1) en banda g pone la forma de galaxias y nebulosas, y varios catálogos pequeños ponen brillos y parámetros. HST no se dibuja: solo sirve para validar y para calibrar una constante del modelo de completitud.

### Cited Findings

**Fuentes que llegan en vivo, durante la visita**

| Fuente | Para qué | Vía | Cita |
|---|---|---|---|
| Gaia DR4 (`gaiadr4.gaia_source`) | Posición, G y color de las estrellas | `gaia_proxy.php` | `simulador_ocular/gaia_proxy.php:87`, `:97` |
| Gaia DR3 | Relevo cuando DR4 no contesta; también la consulta ordenada de campos densos y su fondo | `gaia_proxy.php` | `simulador_ocular/CONTEXT.md:234` |
| PS1 3π, imagen apilada, banda g | Forma de galaxias y nebulosas sin textura propia | `ps1-proxy.php` | `simulador_ocular/ps1-proxy.php:7-15`, `:51-54` |
| PanSTARRS DR1 en color (HiPS) | Vista de foto, sin pasar por el servidor propio | hips2fits, del CDS | `simulador_ocular/README.md:49`, `:1375` |
| DSS1 y DSS2 | Vista de placa | `dss-proxy.php`: SkyView y, si falla, ESO | `simulador_ocular/README.md:50-53`, `simulador_ocular/dss-proxy.php:31-32` |
| SIMBAD | Resolver el nombre de un objeto | Consulta en vivo | `simulador_ocular/README.md:14-19` |

**Fuentes que se calculan antes y se suben como ficheros**

| Fuente | Para qué | Cita |
|---|---|---|
| Gaia DR4 con G < 15 («Avance») | Pintar al momento las estrellas brillantes de cualquier campo | `simulador_ocular/CONTEXT.md:230`, `simulador_ocular/docs/adr/0033-avance-de-gaia-y-complemento-debil.md:14-15` |
| Gaia DR3 con G ≤ 20 («banco del globular») | Todas las estrellas de 143 globulares hasta 1,08° del centro | `simulador_ocular/CONTEXT.md:297`, `simulador_ocular/docs/adr/0041-banco-del-globular.md:55` |
| Hipparcos | 108 estrellas muy brillantes que Gaia no trae | `simulador_ocular/CONTEXT.md:26-28` |
| PS1 banda g («texturas») | 69 objetos con el parche ya preparado | `simulador_ocular/docs/validacion/dso_texturas_informe.md:12-17`, `simulador_ocular/README.md:1114-1129` |
| IPHAS Hα | Solo NGC 1931 | `simulador_ocular/docs/adr/0060-ngc-1931-se-pinta-con-una-textura-iphas.md:23-46` |
| Harris 1996 (rev. 2010) | Brillo total, radios y perfil de los globulares | `simulador_ocular/README.md:760-764` |
| Trager, King y Djorgovski 1995 | Perfil de brillo medido de 124 globulares | `simulador_ocular/README.md:769-772` |
| Funciones de luminosidad PARSEC | Cuántas estrellas débiles tiene un globular | `simulador_ocular/CONTEXT.md:291` |
| Vasiliev y Baumgardt 2021 (VB21) | Marcar qué estrellas del banco son de campo | `scripts/gen_banco_globulares.py:22-24` |
| RC3 y OpenNGC | Magnitud total de galaxias y nebulosas | `scripts/gen_galaxias.py:24-38`, `simulador_ocular/README.md:657-662` |
| Jacoby 1989, magnitud en [O III] | Hace de magnitud V en nebulosas planetarias | `scripts/gen_abell_pn.py:26-34` |
| Continuo de radio (Paladini) | Brillo de 9 regiones H II, a partir de una sola | `simulador_ocular/docs/adr/0047-preregistro-brillo-de-radio-para-regiones-hii.md:35-48` |

**Fuentes que solo validan o calibran**

- HST: catálogos del ACS Globular Cluster Survey (Sarajedini et al. 2007), descargados de MAST y guardados fuera del repositorio (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:35-37`, `:72-73`).
- La huella de HST en producción es una constante, `gaiaCrowdingK: 75`. Describe cuántas estrellas pierde Gaia por aglomeración. Se ajustó con la Tabla A.1 de Fabricius et al. 2021, que compara Gaia EDR3 con HST en 26 globulares (`scripts/test_completitud_fabricius.js:4-7`). El ajuste usó 24: M13 se reservó para comprobar y Lynga 7 no está en el catálogo del simulador (`resources/js/bitacora-cumulos.js:78-82`, `scripts/test_completitud_fabricius.js:16-17`, `:59`).

**Cómo se pide Gaia**

- Primero va una consulta rápida sin ordenar, llamada sonda, a ARI, ESA y GAVO (DR4) y luego a CDS (DR3). Si devuelve menos de 175 000 filas, el campo está completo (`simulador_ocular/CONTEXT.md:226`, `simulador_ocular/README.md:1361`).
- Si el campo es más denso, se piden a GAVO (DR4) o CDS (DR3) las 40 000 más brillantes (`simulador_ocular/CONTEXT.md:227`, `:234`). La luz de las demás llega sumada, como un fondo uniforme (`simulador_ocular/CONTEXT.md:233`).
- Si esa consulta no termina, o si ya se prevé que el campo es muy denso, todo el trabajo (filas y fondo) pasa a una cadena lenta de tres pasos: AIP (DR4), ESA con cuenta (DR4) y GAVO (DR4) (`simulador_ocular/gaia_proxy.php:621-629`, `:1083-1109`, `simulador_ocular/CONTEXT.md:236`).
- El dueño del proyecto prefiere DR4: «Prima DR4: DR3 irá desapareciendo» (`simulador_ocular/docs/adr/0014-adquisicion-gaia-por-regimen-de-densidad.md:265`).

### Inferences

- Hay tres vías por las que podría entrar una fuente nueva, y cada una tiene un precedente:
  1. **Textura preparada antes.** Precedente: IPHAS para NGC 1931. El código que dibuja no sabe de dónde vino el parche, siempre que cumpla el mismo contrato (`simulador_ocular/CONTEXT.md:164-166`).
  2. **Catálogo de estrellas aparte.** Precedente: Hipparcos, que solo aporta lo que Gaia no trae (`simulador_ocular/CONTEXT.md:26-28`). Esas filas solo se dibujan. No entran en el cálculo de la luz difusa, porque «meterle estrellas de otro catálogo rompería esa ley» (`simulador_ocular/CONTEXT.md:27`). En un globular habría además que descontar las estrellas nuevas de las sintéticas; si no, su luz se contaría dos veces.
  3. **Verdad para validar.** Precedente: HST.
- Un proxy en vivo es la vía más cara de mantener. Para NGC 1931 se descartó porque no compensa «para un solo objeto que no cambia» (`simulador_ocular/docs/adr/0060-ngc-1931-se-pinta-con-una-textura-iphas.md:23-28`).

### Gaps

- No he encontrado ningún documento que considere **dibujar** estrellas de un catálogo espacial en el núcleo de un globular. Busqué «HST» y «Hubble» en los documentos del simulador: solo aparecen como verdad de contraste.
- El README se contradice con otros ficheros. Habla de 149 globulares (`simulador_ocular/README.md:14-19`) y el fichero de datos trae 143 (cálculo propio). Da un radio máximo de consulta de 1,44° (`simulador_ocular/README.md:148-152`) y el código usa 4,32° (`resources/js/bitacora-gaia-render.js:74-80`). Da ~1,12 GiB para el banco de globulares (`simulador_ocular/README.md:1252-1253`), que es el peso del formato anterior, de 12 B por fila. He seguido el código.

## 2. ¿Qué bandas, profundidad, resolución, formato y tamaño necesita cada fuente, y qué límites pone el alojamiento?

### Takeaway

Las estrellas necesitan posición, G y BP−RP hasta G = 20; las imágenes, flujo lineal en una banda cercana a la visión nocturna, a 0,5″ por píxel, con resolución conocida y sin fondo restado a escala del objeto. El alojamiento solo sirve ficheros estáticos y PHP, y el banco de globulares ya está en su tope de 1,25 GB.

### Cited Findings

**Catálogos de estrellas**

| Requisito | Valor | Cita |
|---|---|---|
| Columnas | RA, Dec, G, BP−RP | `simulador_ocular/README.md:1189-1205` |
| Profundidad máxima | G = 20,0, igual en el render y en el proxy | `resources/js/bitacora-gaia-render.js:71`, `simulador_ocular/gaia_proxy.php:103` |
| Color | BP−RP a color visible con la tabla de Harre y Heller 2021. Sin fotometría, el color queda vacío, nunca inventado | `simulador_ocular/README.md:242-244`, `simulador_ocular/CONTEXT.md:32` |
| Formato del Avance | Binario, 12 B por fila, un fichero por celda HEALPix de nivel 6 | `simulador_ocular/README.md:1189-1205` |
| Formato del banco | Binario, 13 B por fila, ordenado por G; el navegador lee solo el tramo que necesita | `simulador_ocular/docs/adr/0041-banco-del-globular.md:181-183`, `:202-209` |
| Marcas por fila | Estrella de campo o miembro, y calidad de la astrometría (5/6 parámetros o 2) | `simulador_ocular/CONTEXT.md:297` |
| Qué filas cuentan en un globular | Solo las que tienen astrometría de 5 o 6 parámetros y BP−RP. La luz de las demás entra por la parte sintética | `simulador_ocular/docs/adr/0041-banco-del-globular.md:202-203`, `simulador_ocular/CONTEXT.md:283` |
| Una sola edición de Gaia por campo | El navegador no junta ediciones distintas | `simulador_ocular/docs/adr/0033-avance-de-gaia-y-complemento-debil.md:100-102` |

**Imágenes de galaxias y nebulosas**

| Requisito | Valor | Cita |
|---|---|---|
| Banda | g, «la más cercana al pico escotópico (507 nm) y la más profunda del 3π» | `resources/js/bitacora-ps1.js:49` |
| Lado del parche | De 1,5′ a 20′ | `simulador_ocular/ps1-proxy.php:40-41` |
| Paso de píxel servido | 0,5″, con un tope de 2048 px. El nativo de PS1 es 0,25″ | `simulador_ocular/CONTEXT.md:141-148`, `simulador_ocular/ps1-proxy.php:39` |
| Resolución real de PS1 | 1,1″ de FWHM, por la atmósfera. «El píxel nativo de PS1 no es su resolución» | `simulador_ocular/docs/adr/0024-preregistro-catalogo-de-texturas-dso.md:298-306` |
| Formato en vivo | FITS ya cosido, con coordenadas (`wcs=1`) | `simulador_ocular/ps1-proxy.php:7-22` |
| Formato de textura | PNG de 16 bits en escala asinh, más un JSON con coordenadas, cielo, ruido y píxeles ausentes | `simulador_ocular/README.md:1114-1129` |
| Cielo de referencia | Se mide en un campo vecino, porque en 35 de 68 texturas el borde cae dentro del objeto | `simulador_ocular/docs/adr/0028-el-cielo-de-un-parche-se-mide-fuera-del-objeto.md:28-32` |
| Brillo absoluto | Lo fija la magnitud V del catálogo; la imagen solo reparte esa luz | `simulador_ocular/README.md:317-321` |

- La resolución del parche tiene que conocerse, porque el render calcula cuánto emborronar a partir de ella. Si el parche ya viene más borroso que el telescopio simulado, no se corrige: «no se puede desconvolucionar, y fingir que sí es inventar resolución» (`simulador_ocular/README.md:403-419`).
- Ya hay requisitos escritos para añadir otro sondeo de imagen. Hay que medir sobre él su resolución, su ley de máscara de estrellas y su umbral de píxel ausente, y prerregistrar los umbrales: «No es «cambiar una URL»» (`simulador_ocular/docs/especificaciones/catalogo_dso_texturas_objetivo.md:793-798`).
- Si el sondeo nuevo solo rellena huecos de PS1, se reproyecta a la rejilla de PS1, conserva el flujo dentro del 1 %, no deja un escalón mayor que 1σ y no toca píxeles que PS1 sí midió (`simulador_ocular/docs/especificaciones/catalogo_dso_texturas_objetivo.md:643-656`).

**Límites del alojamiento**

| Límite | Valor | Cita |
|---|---|---|
| Dependencias | JS y HTML nativos, sin `npm` ni bibliotecas externas | `AGENTS.md:27` |
| Tareas programadas | «no hay cron en el hosting» | `simulador_ocular/docs/adr/0014-adquisicion-gaia-por-regimen-de-densidad.md:141` |
| Espacio libre | 4,5 GB el 2026-11-08 | `simulador_ocular/docs/adr/0033-avance-de-gaia-y-complemento-debil.md:14-15` |
| Banco de globulares | Tope de 1,25 GB para 100 473 781 filas. Con filas de 12 B salían 1,206 GB (1,123 GiB). Con las de 13 B de ahora salen 1,306 GB (1,216 GiB), cálculo propio | `simulador_ocular/docs/adr/0041-banco-del-globular.md:55`, `:78-80`, `:207-208` |
| Avance | ~445 MB, medido con DR3 | `simulador_ocular/docs/adr/0033-avance-de-gaia-y-complemento-debil.md:14-15` |
| Texturas | Tope de 1,5 GB en total y 16 MB por parche decodificado; hoy 215,1 MB | `simulador_ocular/docs/adr/0024-preregistro-catalogo-de-texturas-dso.md:344`, `simulador_ocular/docs/validacion/dso_texturas_informe.md:38` |
| Caché en disco | Gaia 1,5 GB, PS1 150 MB, DSS 150 MB | `simulador_ocular/CONTEXT.md:242-245` |
| Espera por petición | Gaia 40-55 s, PS1 30 s, DSS 40 s | `simulador_ocular/gaia_proxy.php:64-67`, `simulador_ocular/ps1-proxy.php:36`, `simulador_ocular/dss-proxy.php:26` |
| Subida | A mano, por FTP | `simulador_ocular/docs/especificaciones/catalogo_dso_texturas_objetivo.md:743-746` |

- Una base local completa hasta magnitud 20 se descartó: «Son más de mil millones de filas: no cabe» (`simulador_ocular/docs/adr/0033-avance-de-gaia-y-complemento-debil.md:62`).

### Inferences

- El banco de globulares está en su tope. Con filas de 13 B lo pasa si el tope son gigabytes decimales, y le quedan unos 36 MB si son GiB. El ADR solo dice «+8 % de peso» (`simulador_ocular/docs/adr/0041-banco-del-globular.md:207-208`) y no repite la cuenta. Un catálogo nuevo para el núcleo de unos pocos cúmulos pesa poco (un millón de estrellas a 13 B son 13 MB), pero pide ampliar ese tope o ir en un fichero aparte.
- El trabajo pesado (leer FITS, reproyectar, cruzar catálogos) tiene que hacerse antes, en un generador de Python en local. Así se hizo con IPHAS (`simulador_ocular/docs/adr/0060-ngc-1931-se-pinta-con-una-textura-iphas.md:29-42`).

### Gaps

- El repositorio no da la magnitud límite de PS1. Solo dice que g es la banda más profunda del sondeo.
- El espacio libre del servidor es de hace mes y medio. No he visto una medida posterior.

## 3. ¿Cuál es la estrella más débil que se dibuja con las aperturas mayores, y qué límite brillante importa?

### Takeaway

Con la apertura máxima de la interfaz (1000 mm), la estrella más débil visible como punto ronda V ≈ 18,4 con los ajustes por defecto y no pasa de V ≈ 19 con ninguno; el catálogo se pide hasta G = 20 para cubrir también el resplandor de las que no se ven sueltas. Por el lado brillante el límite es Gaia, que no trae casi nada más brillante que G ≈ 3.

### Cited Findings

- La interfaz admite telescopios de 20 a 1000 mm (`simulador_ocular/ocular-wordpress.html:71`) y cielos de SQM 14 a 22 (`simulador_ocular/ocular-wordpress.html:149`).
- mlim sale de la fórmula de Torres Lapasió, con la apertura, el aumento, la transmisión y el cielo (`simulador_ocular/README.md:109-126`).
- El catálogo se pide unas 2,6 mag más profundo que mlim: 2,3 mag de cola de resplandor y 0,3 de margen, con un tope en G = 20 (`resources/js/bitacora-gaia-render.js:981-995`, `:1087-1092`).

Valores que da el código (cálculo propio, transmisión 0,8 y pupila de 7 mm; funciones `magLimite` y `magConsultaGaia` de `resources/js/bitacora-gaia-render.js:779` y `:1087`):

| Apertura | Aumento | mlim, SQM 21 | mlim, SQM 22 | G pedida |
|---|---|---|---|---|
| 80 mm | 100× | 12,90 | 12,90 | 15,51 |
| 203 mm | 200× | 14,93 | 14,93 | 17,53 |
| 305 mm | 300× | 15,81 | 15,81 | 18,41 |
| 457 mm | 300× | 16,52 | 16,69 | 19,29 |
| 508 mm | 400× | 16,88 | 16,92 | 19,52 |
| 610 mm | 400× | 17,15 | 17,31 | 19,92 |
| 762 mm | 500× | 17,63 | 17,80 | 20,00 (tope) |
| 1000 mm | 500× | 18,01 | 18,35 | 20,00 (tope) |

A partir de cierto aumento el límite deja de mejorar. Con 1000 mm el máximo es 18,39 (transmisión 0,8), 18,52 (refractor, 0,9) o 18,24 (reflector, 0,7), con la pupila por defecto, de 7 mm. La interfaz admite pupilas de 2 a 8 mm (`simulador_ocular/ocular-wordpress.html:83`), y con ellas el máximo va de 18,15 a 18,96 (cálculo propio; transmisiones en `simulador_ocular/resources/js/bitacora-ocular.js:405-408`).

**Resolución que llega al ojo**

- El render supone un seeing de 2,0″. Con apertura grande es eso, y no la óptica, lo que fija el tamaño de la estrella (`resources/js/bitacora-gaia-render.js:1007-1010`).
- En M13, pasar de 200 a 400 mm acerca al centro la zona resuelta, de 1,86 a 0,99 r_h. El núcleo no llega a resolverse, porque ahí manda el seeing (`simulador_ocular/CONTEXT.md:294`).

**Límite brillante**

- Gaia no trae casi ninguna estrella más brillante que G ≈ 3, porque satura (`simulador_ocular/CONTEXT.md:24`). Lo cubre Hipparcos con 108 filas (`simulador_ocular/CONTEXT.md:26-28`).
- La imagen de PS1 satura desde g ≈ 12,5 (`simulador_ocular/README.md:495-496`). Deja huecos en el centro de las estrellas brillantes (`simulador_ocular/README.md:462-464`).
- En los catálogos de HST, las exposiciones largas saturan hacia V ≈ 18 (`simulador_ocular/docs/adr/0039-la-fusion-del-blending-en-globulares.md:3079-3083`). Esas estrellas se miden en las exposiciones cortas (`simulador_ocular/docs/adr/0039-la-fusion-del-blending-en-globulares.md:2778`).

### Inferences

- El tope de G = 20 no quita ninguna estrella visible como punto. Solo recorta la cola de resplandor con 762 mm o más. Por eso, datos más profundos que G ≈ 20 no añadirían estrellas visibles.
- La profundidad no es lo que falta. Lo que Gaia pierde en los núcleos de globulares está entre G 16 y 20 (tabla de la pregunta 4), y ahí lo que cuenta es separar estrellas vecinas.
- Una fuente de estrellas para esos núcleos tiene que medir bien también las brillantes, al menos desde G ≈ 15. Con G 15-18 se alinea y calibra HST (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:68-69`).
- Una resolución mucho mejor que 1″ no se vería en el dibujo: con un seeing de 1″ o más, dos estrellas a menos de 0,4″ se ven como una sola (`simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:224-225`). Serviría para contar bien las estrellas y su luz antes de emborronarlas.

### Gaps

- La interfaz avisa de que las imágenes suponen «seeing perfecto (10/10)» (`simulador_ocular/ocular-wordpress.html:152`), pero el código usa 2,0″. No hay control de seeing en la página.
- Las estrellas sintéticas se generaron pensando en 500 mm y seeing de 1″ (`resources/js/bitacora-cumulos.js:91-95`), aunque la interfaz admite 1000 mm. No he visto medido qué efecto tiene.
- Las aperturas del equipo de catálogo están en la base de datos del servidor, no en el repositorio.

## 4. ¿Qué huecos están abiertos y documentados?

### Takeaway

Hay tres huecos grandes: los núcleos de globulares densos, donde con Gaia DR4 se cuenta luz dos veces (M13 y M5); el brillo de nebulosas y galaxias extensas, que PS1 pierde al restar el fondo; y el cielo al sur de −30°, sin imagen (28 % de los objetos difusos). Los cuatro intentos de arreglar el primero no se adoptaron, y quedó como límite declarado.

### Cited Findings

**Núcleos de globulares**

Fracción de estrellas de HST que Gaia trae en el núcleo (`simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:139-148`):

| G | M13, DR3 | M13, DR4 | NGC 6752, DR3 | NGC 6752, DR4 |
|---|---|---|---|---|
| 16-17 | 0,877 | 0,938 | 0,630 | 0,808 |
| 17-18 | 0,427 | 0,734 | 0,196 | 0,436 |
| 18-19 | 0,040 | 0,177 | 0,013 | 0,075 |
| 19-20 | 0,000 | 0,016 | 0,000 | 0,012 |

La tabla cuenta cualquier fuente de Gaia a 0,4″ o menos y con 0,75 mag de diferencia como mucho (`simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:39-42`). El ADR 0050 cuenta solo las filas que el simulador usa como catálogo en un globular (astrometría de 5 o 6 parámetros y BP−RP) y descuenta las coincidencias por azar. Con esa cuenta, M13 con DR3 da en G 16-17 un 30,6 %, no un 87,7 % (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:64-67`, `:198`).

- **Estrellas fundidas.** Por debajo de 0,4″ Gaia no separa ningún par (`simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:106-107`). DR4 trae muchos más pares entre 0,4″ y 1,0″: en M13 pasa de 588 a 2 103 (`simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:155-167`). Muchas de sus fuentes nuevas en el núcleo son mezclas de varias estrellas (`simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:218-227`). En el dibujo eso «no es un error visual», porque el ojo tampoco las separa; «El riesgo es de flujo» (`simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:224-225`).
- **Estrellas sintéticas.** Son un sorteo: aciertan en número, brillo y reparto con el radio, no en la posición de cada una (`simulador_ocular/CONTEXT.md:283`, `:290`). En nueve de los 13 cúmulos medidos contra HST, como mucho el 0,9 % de las estrellas del núcleo con G 16-17 tiene en Gaia DR3 una fila que el simulador pueda usar (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:321-335`).
- **Doble conteo.** Si el modelo cree que a Gaia le faltan más estrellas de las que le faltan, añade sintéticas para una luz que el catálogo ya trae (`simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:226-227`). La luz del centro (r ≤ 0,25 r_h) pasa del tope con DR4 en M13 y M5. Con DR3 no lo pasa en ninguno de los cuatro cúmulos medidos.

| Cúmulo | Luz dibujada / modelo, DR3 | DR4 | Tope | Cita |
|---|---|---|---|---|
| M13 | 1,106 | 1,218, no pasa | 1,155 | `simulador_ocular/docs/adr/0048-recalibrar-con-dr4-k-g-v-y-catalogo-aparte.md:355-359` |
| M5 | 1,032 | 1,146, no pasa | 1,102 | `simulador_ocular/docs/adr/0052-conservacion-dr4-en-m5-y-ngc-6397.md:227-231` |
| NGC 6752 | 0,923 | 1,034 | 1,172 | `simulador_ocular/docs/adr/0048-recalibrar-con-dr4-k-g-v-y-catalogo-aparte.md:360-362` |
| NGC 6397 | 0,889 | 0,974, pero la prueba no tiene potencia | 1,318 | `simulador_ocular/docs/adr/0052-conservacion-dr4-en-m5-y-ngc-6397.md:233-235`, `:244-246` |

- **Qué se dibuja hoy.** Los 143 globulares salen del banco, que es DR3, y su núcleo «no se pide nunca» a Gaia (`resources/js/bitacora-gaia-render.js:1930-1935`, `scripts/gen_banco_globulares.py:80`). El exceso aparece si un globular se dibuja con DR4, por ejemplo cuando falla el banco. El ADR 0048 lo declara como riesgo en producción (`simulador_ocular/docs/adr/0048-recalibrar-con-dr4-k-g-v-y-catalogo-aparte.md:377-379`).
- **M3** se desvía como M13 en número de estrellas: Gaia DR3 trae el 34,4 % en G 16-17 y el modelo predice el 0,3 % (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:323`). No he visto medido si también le sobra luz; el ADR 0052 lo deja fuera (`simulador_ocular/docs/adr/0052-conservacion-dr4-en-m5-y-ngc-6397.md:191-192`).
- **ω Cen** se desvía al revés: en sus 8 celdas densas, el modelo da de media 21 puntos más de completitud que la medida. Es un dato informativo, sin voto (`simulador_ocular/docs/adr/0051-k-de-la-completitud-por-regimen.md:274-280`).
- **Intentos de arreglo.** Ninguno se adoptó: otra forma de la ley (`simulador_ocular/docs/adr/0049-forma-de-la-completitud-de-gaia-en-el-nucleo.md:310-313`), una constante según la densidad (`simulador_ocular/docs/adr/0051-k-de-la-completitud-por-regimen.md:258-272`), una constante por edición de Gaia (`simulador_ocular/docs/adr/0053-completitud-c-por-release.md:2-4`) y la función de selección de Cantat-Gaudin et al. 2023 (`simulador_ocular/docs/adr/0054-completitud-c-con-m10.md:369-373`). El último declara el límite y deja producción como estaba.
- **Pertenencia.** VB21 usa solo astrometría, y en los 1-2′ centrales de algunos cúmulos casi ninguna estrella pasa sus filtros (`simulador_ocular/docs/notas/pertenencia-vb21.md:9-27`).
- **V de Gaia.** DR4 no publica V sintética en campos densos ni en estrellas muy rojas, con BP−RP > 3 (`simulador_ocular/docs/notas/sesgo-g-contra-v.md:60-91`).

**Brillo de nebulosas y galaxias extensas**

- PS1 resta el fondo a una escala de 150-200″. Sirve para la forma de objetos menores, no para el brillo absoluto de una nebulosa o galaxia extensa (`simulador_ocular/CLAUDE.md:24`).
- En NGC 1491 la pérdida estimada crece hacia fuera: 0,5 mag a 30-60″, 1,4 a 60-90″ y 2,8 a 90-120″ (`simulador_ocular/docs/notas/brillo-visual-hii-sin-magnitud.md:155-160`). La nota avisa de que sus cálculos no son citables en un ADR (`:4-8`).
- El Cangrejo pierde en PS1 0,92 mag frente al catálogo, «hasta ~57 % de su luz en g». Por eso los cúmulos con nebulosa siguen sin dibujar la nebulosa: «Un intento nuevo necesita otra fuente de imagen sin esa resta» (`simulador_ocular/docs/adr/0063-preregistro-brillo-de-la-nebulosa-de-un-cl-n-en-ps1.md:300-330`).
- M31 y M33 no se dibujan con imagen, porque el apilado pierde su disco exterior (`simulador_ocular/README.md:381`).
- Hay 42 regiones H II sin magnitud en OpenNGC (`simulador_ocular/docs/adr/0045-preregistro-mu-asumida-en-regiones-hii.md:25-36`). Nueve usan un brillo deducido de una sola, NGC 1491, medida en radio (`simulador_ocular/docs/adr/0047-preregistro-brillo-de-radio-para-regiones-hii.md:35-48`, `:70-71`).
- IC 417, IC 1871, NGC 2359 e IC 4591 «no tienen medida fiable» (`simulador_ocular/docs/notas/brillo-visual-hii-sin-magnitud.md:197-199`).
- 25 nebulosas de reflexión sin magnitud usan un brillo supuesto de 20,0 mag/″², que «no se interpreta como una medición física» (`simulador_ocular/README.md:665-670`).
- La niebla lleva una ganancia estética de 1,5 sin medida detrás. El propio README la llama «trampa deliberada» (`simulador_ocular/README.md:725-745`).

**Cobertura y defectos de imagen**

- PS1 no cubre por debajo de −30° (`simulador_ocular/README.md:380`). Son 429 de las 1510 filas de objetos difusos (`simulador_ocular/docs/adr/0024-preregistro-catalogo-de-texturas-dso.md:53-55`). La especificación cuenta 422, el 28 %, y propone Legacy Surveys DR10, DES o SkyMapper (`simulador_ocular/docs/especificaciones/catalogo_dso_texturas_objetivo.md:793-798`).
- PS1 no midió la zona de M43, el núcleo de Orión (`simulador_ocular/README.md:384`).
- Siguen sin resolver las estelas de sangrado, los discos de máscara menores de 3″ y los huecos sin relleno plausible (`simulador_ocular/README.md:606-624`).

**Estrellas brillantes**

- Dos de las 108 filas de Hipparcos llevan fotometría supuesta (`simulador_ocular/docs/adr/0018-las-estrellas-que-gaia-dr3-no-trae-son-un-catalogo-aparte.md:152-163`). Los sistemas múltiples siguen pendientes (`:204-207`).

### Inferences

| Hueco | Propiedad del dato que lo cerraría |
|---|---|
| Doble conteo en M13 y M5, y desvío de M3 | No es falta de verdad: HST ya midió los tres. Falta una forma de la ley que valga para todos, o sustituir la ley por estrellas medidas en el núcleo, opción que no he visto evaluada en el repositorio |
| ω Cen | Un catálogo que resuelva estrellas y cubra más allá de 150″ del centro |
| Estrellas fundidas | Resolución bastante mejor que 0,4″ y fotometría fiable en G 16-20 |
| Brillo de objetos extensos | Imagen de más de 200″ sin restar el fondo a escala del objeto, y en una banda ligada a lo que ve el ojo de noche |
| Sur de −30° | Imagen del mismo tipo que PS1 g en ese cielo, con su resolución y su máscara medidas |

- Una imagen más profunda no arregla por sí sola los objetos extensos: el fallo de PS1 está en la resta del fondo, no en la profundidad.

### Gaps

- Las dos cuentas de objetos al sur no coinciden (429 y 422). No he buscado la causa.
- No he consultado los tickets de GitHub, así que alguno de estos huecos puede tener trabajo abierto que aquí no aparece.

## 5. ¿Cómo se usó HST como verdad en el ADR 0050, qué hizo falta de sus datos y qué cúmulos quedaron fuera?

### Takeaway

Se eligieron 24 globulares con el núcleo en el mismo régimen de aglomeración que el de M13, para comparar con el modelo la fracción de estrellas de HST que Gaia trae en el centro; hizo falta un catálogo casi completo, con resolución mejor que 0,4″ y dos bandas convertibles a G. Solo 13 fueron medibles: diez tenían menos de 100 estrellas en la celda y en ω Cen el campo de la cámara no llegaba a la zona con la que se alinea.

### Cited Findings

**Método**

- El ADR solo mide: no cambia la ley de completitud ni toca producción (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:9-12`).
- La muestra son los globulares del ACS Globular Cluster Survey con el núcleo en el mismo régimen de aglomeración que M13 y NGC 6752, sin contar esos dos, que ya se habían usado. La regla usa la magnitud G a partir de la que, según el modelo, Gaia ya no separa las estrellas del centro: tiene que ser 16,1 o menor, y la de M13 es 15,12. Salen 24 (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:35-51`; definición en `resources/js/bitacora-cumulos.js:373-375`).
- Una estrella de HST «está en Gaia» si hay una fuente a 0,4″ o menos y no más de 0,75 mag más débil. De Gaia solo cuentan las filas con astrometría de 5 o 6 parámetros y BP−RP. Las coincidencias por azar se miden desplazando HST 3″ y se descuentan (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:64-67`).
- El desplazamiento y la conversión a G se ajustan una sola vez, con estrellas aisladas del propio cúmulo a más de 0,5 r_h y G 15-18 (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:68-69`).
- Un cúmulo es medible si tiene catálogo HST y cono de DR3 completo, al menos 10 parejas para alinear, al menos 30 estrellas de control y al menos 100 estrellas de HST en el núcleo con G 16-17 (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:77-84`). El núcleo es r ≤ 0,25 r_h.

**Resultado con DR3, núcleo, G 16-17** (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:321-335`)

| Cúmulo | Estrellas HST | Las trae Gaia | Modelo | Diferencia |
|---|---|---|---|---|
| M3 | 209 | 34,4 % | 0,3 % | +34,1 puntos, se desvía |
| NGC 6397 | 376 | 40,4 % | 29,4 % | +11,1 |
| M5 | 163 | 7,1 % | 0,0 % | +7,1 |
| NGC 6541 | 101 | 4,8 % | 0,0 % | +4,8 |

- Los otros nueve cúmulos medibles dan entre 0 y 0,9 %, y el modelo entre 0 y 0,3 %. Solo M3 se desvía según la regla.
- Con DR4 la distancia crece: M3 da 59,6 % frente a 0,3 %, y M5 da 48,5 % frente a 0,0 % (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:348-354`).
- La densidad no explica el desvío: NGC 104, NGC 2808 y M15 son más densos y dan 0 frente a 0 (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:355-356`, `:369-371`).

**Qué se exigió a los datos de HST**

| Propiedad | Detalle | Cita |
|---|---|---|
| Resolución | Mejor que 0,4″, el radio de pareja. El catálogo de M13 es tan denso (unas 3,7 estrellas por segundo de arco cuadrado) que, si no se corta en V < 20, «ninguna pareja a ≤ 1″ es única» | `simulador_ocular/docs/adr/0039-la-fusion-del-blending-en-globulares.md:649-650`, `simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:104-107` |
| Completitud | 96-98 % en V 17-19 en el núcleo de M13, comprobada con 99 999 estrellas artificiales del propio sondeo | `simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:28-33`, `simulador_ocular/docs/validacion/completitud_657.txt:1-14` |
| Dos bandas | F606W y F814W, en sistema VEGA | `simulador_ocular/docs/adr/0039-la-fusion-del-blending-en-globulares.md:654-655` |
| Paso a G | G − V = 0,0034 + 0,0726(V−I) − 0,0955(V−I)² en M13, ajustada con sus propias estrellas | `simulador_ocular/docs/adr/0039-la-fusion-del-blending-en-globulares.md:654-655` |
| Forma del dato | Catálogo de estrellas en texto (`.zpt`), una por fila, de MAST. El de M13 trae 152 392 estrellas y ocupa 26 MB. El código solo lee cuatro columnas: `RA`, `Dec`, `Vvega` e `Ivega` | `simulador_ocular/docs/adr/0039-la-fusion-del-blending-en-globulares.md:637-641`, `scripts/spike_680_dr4.js:65-78` |
| Tipo de fotometría | Separada estrella a estrella. El Hubble Source Catalog se descartó porque «su fotometría de apertura pierde las vecinas débiles del núcleo» | `simulador_ocular/docs/adr/0039-la-fusion-del-blending-en-globulares.md:637-641` |
| Campo | Núcleo y zona de control, a más de 0,5 r_h, en la misma imagen | `simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:64-73` |

- HST deja de contarse como verdad fiable por encima de G 20 (`simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:104-105`).

**Cúmulos sin medida** (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:305-311`)

- Diez no llegan a 100 estrellas en la celda: NGC 1851, 5286, 5986, 6093, 6584, 6624, 6637, 6652, 6681 y 7099. Son los de núcleo más pequeño, con r_h de 62″ o menos.
- ω Cen (NGC 5139) no se pudo alinear: el campo de ACS no llega a 0,5 r_h, que son 150″.
- Además, ω Cen no tiene cono válido de DR4 (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:301-302`).

### Inferences

- Para los diez excluidos por tener pocas estrellas, otro telescopio no cambiaría el resultado con la misma regla: son núcleos pequeños y la celda no llega a 100 estrellas. Es una lectura mía; el repositorio no mide si HST pierde estrellas en ellos. Haría falta otra celda, por ejemplo un intervalo de magnitud más ancho, y eso pide un prerregistro nuevo.
- ω Cen es el único excluido por el tamaño del campo. Un catálogo que resuelva estrellas en un campo mayor lo haría medible.
- La época también cuenta. HST y Gaia se cruzan a 0,4″, así que un catálogo tomado muchos años después necesitaría corregir el movimiento propio o comprobar que es despreciable. Entre DR3 y DR4 son unos 5 mas, y el ADR 0044 los da por despreciables (`simulador_ocular/docs/adr/0044-dr4-frente-a-dr3-en-campos-densos.md:32-33`).

### Gaps

- Los catálogos de HST no están en el repositorio. Sé qué cuatro columnas lee el código, pero no he podido comprobar las demás ni los errores de fotometría.
- El repositorio no da el residuo del ajuste a G en cada uno de los 24 cúmulos. Sí prueba que un error de ±0,1 mag en esa G no cambia el resultado, pero solo en M13 y NGC 6752 (`simulador_ocular/docs/adr/0050-desvio-del-nucleo-fuera-de-muestra.md:193-206`).

## 6. ¿Qué dicen los ADR sobre convertir otras bandas a G o V, y sobre no ajustar a ojo?

### Takeaway

Una banda ajena se convierte con una relación publicada, con su error y su rango de color, o con un ajuste hecho una vez sobre estrellas del mismo campo; en nebulosas hay que justificarla además frente a la visión nocturna, con máximo en 507 nm. Ninguna constante puede elegirse porque la imagen quede mejor.

### Cited Findings

**De G a V y al revés**

- mlim es una magnitud visual, así que comparar con ella la G de Gaia es un error de escala (`simulador_ocular/docs/notas/sesgo-g-contra-v.md:7`). G − V vale −0,214 en BP−RP = 1,0 y −1,540 en BP−RP = 3,0 (`:19-25`).
- La conversión de EDR3 es la publicada por Riello et al. 2021, con σ de 0,03 y un rango de BP−RP de −0,5 a 5 (`simulador_ocular/docs/notas/sesgo-g-contra-v.md:17-25`).
- Para DR4 se compone otra relación, válida de −0,5 a 4,2 (`simulador_ocular/docs/adr/0048-recalibrar-con-dr4-k-g-v-y-catalogo-aparte.md:217-243`). La de EDR3 se aparta hasta 0,070 mag, más del 0,060 permitido (`:327-337`).
- Para Hipparcos, la relación publicada da G con un residuo de +0,007 y σ de 0,023. Usar V como si fuera G desviaba más de 0,2 mag el 46,8 % de las estrellas (`simulador_ocular/docs/adr/0018-las-estrellas-que-gaia-dr3-no-trae-son-un-catalogo-aparte.md:54-58`). Las relaciones van «Citadas, no ajustadas a ojo» (`:86-91`).
- Para HST, la conversión se ajusta por cúmulo, con estrellas del propio campo, para no depender de su metalicidad ni de su extinción (`scripts/flujo_hst.js:84-86`).

**Nebulosas: qué banda ve el ojo**

- PS1 g se eligió porque ahí caen [O III] 5007 y Hβ, «que es lo que ve el ojo sin filtro» (`simulador_ocular/docs/adr/0046-preregistro-brillo-medido-en-ps1-para-regiones-hii.md:31-36`).
- «Hα pesa V′(656) ≈ 4×10⁻⁴: es invisible para el ojo adaptado a la oscuridad» (`simulador_ocular/docs/notas/brillo-visual-hii-sin-magnitud.md:85-86`).
- Los mapas de Hα de todo el cielo se descartaron. Dan Hα, no Hβ ni [O III], y pasar a luz visual exige suponer la extinción (`simulador_ocular/docs/notas/brillo-visual-hii-sin-magnitud.md:61-66`). Un mapa de Hα sin convertir «pone brillo donde el ojo ve poco» (`scripts/gen_nebulosas.py:8-12`).
- La única prueba con bandas más rojas es NGC 6888. La parte de la nebulosa que sobresale del ruido es 31,1 % en g, 30,0 % en r y 26,0 % en i (`simulador_ocular/docs/validacion/emision_banda_o_ley.md:52-64`). Mide si se detecta, no cuánto brilla.

**No ajustar a ojo**

- «No se introduce ningún parámetro cuyo único criterio de ajuste sea el aspecto de la imagen» (`simulador_ocular/docs/adr/0004-nada-de-parametros-esteticos-para-tapar-fotometria.md:16-18`). Toda constante necesita un origen físico y una medida (`:38-43`).
- La capa que decide qué contraste ve el ojo es la excepción, y se calibró con 12 observaciones visuales reales (`simulador_ocular/CONTEXT.md:271`).
- Un umbral nuevo se prerregistra. Las reglas piden calcular antes un caso malo que deba fallar (`CODING_STANDARDS.md:14`), escribir el signo esperado (`CODING_STANDARDS.md:39`), usar controles del mismo tipo que el caso real (`CODING_STANDARDS.md:52-57`) y sacar cada cifra de un fichero versionado (`CODING_STANDARDS.md:73`).
- Hay un antecedente de control mal elegido. PS1 se calibró con 40 galaxias de hasta 104″ y se aplicó a regiones H II mayores: NGC 2359 salió 5,9 mag más débil (`CODING_STANDARDS.md:52-57`).

### Inferences

- Una fuente en rojo o infrarrojo cercano puede servir para **estrellas**, con dos bandas y un ajuste a G sobre estrellas del mismo campo, como se hizo con F606W y F814W. Eso basta para validar. Para dibujarlas en un globular harían falta también un color en la escala BP−RP y decidir qué hacer con la marca de astrometría que hoy se exige (pregunta 2). Cuanto más se aleje la banda de G, más pesan el color y la extinción, y el error habría que medirlo.
- Para **nebulosas**, una banda roja no da el brillo visual sin una suposición sobre las líneas de emisión. El repositorio ya rechazó ese camino con Hα.
- Para **galaxias**, la imagen solo reparte la luz de la magnitud V del catálogo (pregunta 2). Una banda roja cambiaría ese reparto si el color varía del centro al borde, y ningún documento del repositorio lo ha medido.
- Mis cifras de la pregunta 3 no valen tal cual para un ADR: habría que guardarlas con el script que las produce.

### Gaps

- No hay en el repositorio ninguna conversión desde bandas de infrarrojo cercano (Y, J, H o K) a G o V.
- No hay criterio escrito sobre cuánto error de conversión se admite en una banda que no sea la de Gaia. El único umbral es el de DR4: 0,030 mag de error típico y 0,060 de máximo.
