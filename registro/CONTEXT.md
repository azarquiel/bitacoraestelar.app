# Contexto — Registro

Formularios de registro (`registro/*-wordpress.html`) y su lógica de sesión: observación, viaje, base, cielo, astrometría.

## Observación

**Acto de mirar UN objeto**: qué, quién, cuándo, con qué tubo (`{prefix}bitacora`). Unidad que se registra y se borra; todo lo demás cuelga de ella o la describe.

- **Un objeto, no una noche.** M42 y luego M43 son DOS observaciones. Lo común a la salida (lugar, cielo, crónica) no se repite: vive en el [[viaje interestelar]], apuntado por `viaje_id`.
- **Un campo amplio son VARIAS observaciones del mismo instante.** Tres objetos que caben a la vez en el ocular son TRES filas con la misma hora: lo que no se repite es el tecleo —se **encadena** el siguiente desde el que se está escribiendo, o se **deriva** una hermana de una ya guardada—, no la fila. OAL admite un solo `<target>` por observación y la clave `oal_id` es usuario + noche + objeto, así que fusionarlos rompería a la vez la exportación, la adopción al reimportar y el eje «Explorados / Por explorar» del mapa, que es justo lo que contesta «¿he visto esto?». Lo común a la salida sigue donde estaba, en el [[viaje interestelar]].
- **La descripción de un campo amplio se COPIA a cada objeto, no se comparte.** Al encadenar viaja una copia del texto, y se dice en pantalla. OAL emite una `<description>` por observación y la reimportación rehace las entradas enteras con lo que trae el XML: un texto compartido por referencia no sobreviviría al primer viaje de ida y vuelta, y tres copias idénticas vuelven intactas. Contrapartida aceptada: copiado es copiado, y si luego se matiza el texto de un objeto el del otro no cambia. Nada los resincroniza.
- **Jerarquía observación → entrada → imagen.** Observación guarda identidad de lo mirado; cada **entrada** es lo visto A UN AUMENTO (ocular, campo real, pupila de salida, título, descripción), y cada entrada lleva sus **imágenes** (una principal, resto anexos). Cambiar de ocular añade entrada, no observación. `default_index` dice qué entrada abre la ficha del mapa.
- **Tres nociones de persona, distintas.** `observador` (texto: quién miró, puede ser invitado sin cuenta), `observador_id` (ficha en catálogo de observadores, la que usa el mapa para rotular) y `usuario_id` (cuenta de WordPress DUEÑA del registro, única que puede editar o borrar). Quien mira y quien escribe no tienen por qué coincidir.
- **«Mismo usuario + misma noche + mismo objeto» es LA MISMA observación.** Clave `oal_id`, que reimportar no duplica. Nace al importar OAL, pero vale para todas: una observación del formulario (sin `oal_id`) que case por noche y objeto se **adopta** —se le pone la clave y se actualiza—, así que el ciclo exportar → corregir → reimportar es un círculo y no un tobogán. El formulario sigue sin impedir teclear M42 dos veces la misma noche: la tabla no tiene más clave única que `id`, y la clave se gana al pasar por un XML, no al nacer.
- **La clave cuelga de la NOCHE, no del viaje.** Un objeto visto en dos salidas de la misma noche —dos bases distintas— la comparte, así que no se puede decidir cuál es cuál: se importa una sola vez, y al adoptar se rechaza por ambigua en vez de elegir. Ver [[viaje interestelar]].
- **Borrar no borra:** `borrada_en` marca la fila (papelera restaurable) y todas las consultas del mapa y del registro la filtran. Observación borrada no desaparece del histórico, deja de contar.
- **De dónde vino:** `origen` distingue `formulario` (normal), `oal` (importada) y `legacy` (migrada). No cambia el significado, solo las garantías.
- **Apunta a otras entradas del glosario:** objeto mirado tiene o debería tener su [[objeto del mapa]]; el sitio, su [[base]] (vía el viaje); alturas y azimuts calculados, su [[astrometría de la sesión]]. Campo `tipo` de aquí es TIPO DE LA OBSERVACIÓN (cómo se identificó el objeto: `messier`, `carbono`, `otro`), homónimo peligroso del tipo del objeto del mapa: ver aviso en [[clasificación de objeto del mapa]].

### Qué exige el servidor (#467)

`POST`/`PUT /observaciones` pasa por `bitacora_validar_datos`. Decisión campo a campo frente a lo que exige el formulario:

- **Objeto, observador, RA y Dec: los exige el servidor** (identifican la fila).
- **Fecha: el servidor NO la exige, pero si llega ha de ser `YYYY-MM-DD` real** (400 si no). El formulario sí la pide; el servidor la deja opcional para poder editar filas antiguas sin fecha.
- **Telescopio: el servidor NO lo exige.** El formulario lo obliga a salir de la flota; las filas antiguas y las de OAL traen el texto libre o nada.
- **Viaje: el servidor NO lo exige del cliente**, lo deduce de la noche (`bitacora_viaje_pedido`).
- **Seeing (1–5) y Bortle (1–9): fuera de rango o no entero es 400**, ya no se descartan en silencio.
- **Topes de cada entrada** (aumento ≤ 10000, campo ≤ 10º, pupila ≤ 15 mm): constantes `BITACORA_TOPE_*` en PHP y `TOPES` en `bitacora-formulario.js`; el formulario los avisa antes de enviar. Test: `scripts/test_validacion_servidor.php`.
- **La astrometría se lee en un solo sitio** (`bitacora_validar_astrometria`): la usan `validar_datos` y la siembra de la ficha, con los mismos rangos.
- La importación OAL no pasa por `validar_datos` (su propio INSERT): nada de esto la afecta.

## Resultado de la observación

**Explorado – no confirmado**: estado de un objeto que alguien ha intentado observar y no ha visto (épica #393). Cada observación guarda UN `resultado` (`{prefix}bitacora`): `visto` (defecto, y lo que leen todas las filas previas), `detectado_no_visto` (detectado pero no visto) o `no_visto` (claramente no visto). `motivo_no_visto` (`nubes`, `contaminacion`, `luna`, `bajo`, `seeing`, `apertura`, `no_localizado`, `otro`) es opcional y solo existe en un no visto. **Terminología heredada:** en el código previo, «explorado» a secas significaba «observado», porque toda fila contaba como vista (el eje «Explorados / Por explorar»); la épica lo renombra a «Confirmados».

- **Lo valida el servidor, no el formulario.** `bitacora_validar_resultado()` rechaza con 400 un valor fuera de lista; sin `resultado` se guarda `visto`; pasar un fallo a `visto` pone `motivo_no_visto` a NULL aunque llegue informado; un no visto sin motivo se acepta (registro hecho deprisa).
- **Los totales cuentan solo lo visto; los guardianes cuentan todo (#396).** `num_objetos` (viajes), `n_observaciones` (bases: ranking y medalla) y `num_observaciones` (observador y panel) filtran `resultado = 'visto'`. `num_no_confirmados` va aparte y se pinta «5 confirmados · 2 no confirmados» (la segunda parte solo si M > 0). `num_filas` (viajes) y `n_filas` (bases) cuentan todas las filas vivas: son lo que mira el borrado, porque protege datos, no estadísticas. La ficha `.docx` y el correo escriben «Explorado – no confirmado · detectado · <motivo>» bajo el nombre del objeto.

## Tramo de audio

**El trozo de un reportaje sonoro ajeno en que se habla del objeto de esta observación**: dónde está el audio, dónde empieza y dónde acaba. Cuelga de la [[observación]], no de la entrada: es de lo mirado, no de un ocular.

- **Episodio y tramo son cosas distintas.** El **episodio** es la obra entera de otro autor —su crónica, su podcast—: vive fuera, en sus canales, y el sitio ni la rehospeda ni la transcribe. El **tramo** es el recorte que corresponde a esta observación, y es lo único que se guarda aquí: el episodio se enlaza, el tramo se apunta.
- **Se guardan URLs, no identificadores de nadie.** La URL del MP3 y la URL de la página del episodio. Un identificador de un proveedor concreto metería ese proveedor dentro del modelo, y el segundo autor sonoro puede no tener ninguno; derivarlo del catálogo del autor al registrar es cosa de la captura, no del dato guardado.
- **Como mucho un tramo por observación**, así que vive en columnas de `{prefix}bitacora` y no en tabla hija. Lo rompería un objeto del que hablan dos episodios, pero solo si además es la misma noche y el mismo observador —si no, ya son dos observaciones con un tramo cada una—.
- **Inicio y fin en segundos enteros** desde el comienzo del MP3, que es lo que quiere el media fragment nativo (`#t=inicio,fin`). **Fin ausente = hasta el final del episodio**, que el estándar ya escribe `#t=inicio` sin más. **Fin menor o igual que el inicio es dato inválido** y se rechaza al guardar, en vez de guardarse y sonar al revés. Inicio 0 es legítimo: hay episodios que abren con el objeto.
- **Sin URL del MP3 no hay tramo**, aunque queden números sueltos en las otras columnas.
- **El borrado y la adopción salen gratis:** al ser columnas de la fila, `borrada_en` se las lleva y restaurar las devuelve; y la importación OAL solo escribe las columnas que construye del XML, así que reimportar una observación con tramo no lo pierde.
- **El tramo NO viaja en el XML.** Open Astronomy Log no tiene campo para esto e inventarlo sería ampliar el dialecto: es dato del sitio, no de la observación portable. Ver ADR 0003.
- **Función genérica, no un hueco para un invitado.** Cualquier observación puede llevar tramo; nada del modelo nombra a un autor concreto. Quién miró sigue siendo `observador`/`observador_id` de la [[observación]], y el mapa filtra por ahí.

## Base

**Sitio desde el que se observa**: nombre, latitud, longitud, altitud y huso horario IANA (`{prefix}bitacora_bases`). Convierte una dirección del cielo en algo visto a una altura y hora concretas, así que sin base no hay [[astrometría de la sesión]] —ni altura, ni azimut, ni crepúsculo—.

- **Es del observador, no del sistema:** cada usuario da de alta las suyas. `visibilidad` decide quién más la ve: `privada`, `seleccionada` (compartida con usuarios concretos, y compartir es SOLO LECTURA: elegirla y ver su salud) o `publica`.
- **Base es del [[viaje interestelar]], no de la observación:** se indica una vez por salida. Viaje sin base es legítimo y usa el sentinela `base_id = 0`, no `NULL`, porque con `NULL` la clave única de MySQL admitiría duplicados.
- **No confundir con el lugar de la crónica:** base es geometría (dónde está el observador en la Tierra); lo que se cuenta de la noche vive en el viaje.

## Equipo compartido

**Flota entera de un usuario —telescopios, oculares y auxiliares— que otro usuario puede elegir en sus observaciones** (`{prefix}bitacora_equipo_compartido`: una fila por pareja `propietario_id` + `destinatario_id`, clave única). Épica #492; la razón de cada decisión, en ADR 0032 (`docs/adr/0032-el-equipo-se-comparte-por-flota-entera.md`).

> **Estado:** la validación de propiedad (#493), la tabla y las rutas de compartir (#494), y `GET /equipo` con `de` y la marca de pieza no disponible (#495) ya están; las etiquetas llegan con #496 a #499 (#499: etiqueta y exclusión, hechas). Cada punto cita la historia que lo construye.

- **Flota entera, por destinatario, solo lectura.** El propietario decide con quién la comparte (opt-in); no hay compartir pieza a pieza, así que lo que añada a su flota después también queda compartido. Igual que la [[base]] `seleccionada`, compartir es SOLO LECTURA: el destinatario puede elegir la pieza en una observación y en el simulador, pero editarla o borrarla sigue siendo del dueño (`PUT`/`DELETE /equipo/{tipo}/{id}` dan 403).
- **Se localiza por nombre de usuario exacto**, sin buscador ni autocompletado, con límite de ritmo. «No existe» y «no se puede compartir con esa persona» dan la misma respuesta (`no-encontrado-o-no-permitido`), para no permitir averiguar quién tiene cuenta. Compartir dos veces con la misma persona es `ya-compartido`: un aviso, no un error. Rutas: `GET`/`POST`/`DELETE /equipo/compartir` (#494, tabla en `registro/README.md`).
- **Revocar borra la fila y no reescribe el pasado.** Las observaciones ya guardadas conservan su `telescopio_id` y el texto `telescopio`, que es la instantánea que sobrevive aunque la pieza desaparezca (#495).
- **Quién puede usar una pieza.** Al guardar una observación, cada pieza (telescopio de la observación; ocular y auxiliares de cada entrada) ha de ser del catálogo global (`usuario_id` NULL), propia (su `usuario_id` es el de quien guarda) o compartida con quien guarda (esta rama, #495). Una pieza de otro es 403 `pieza_no_usable` («no es tuyo y ya no está compartido contigo»), y un id que no existe es 400 `pieza_inexistente`; los dos nombran la pieza y se devuelven antes de escribir nada (#493, `bitacora_validar_equipo_usable`). Lo que ya está guardado no se revalida al leerlo, y editar sin cambiar las piezas no las vuelve a juzgar. Al leer una observación (`GET /observaciones/{id}`) sí se informa: `piezas_no_disponibles` lista las que su autor ya no puede elegir, con `existe` para distinguir «Equipo no disponible» (borrada) de «ya no disponible» (dejó de estar compartida) (#495).
- **`GET /equipo` trae lo propio y lo compartido conmigo**, y cada pieza ajena lleva `de` con el nombre visible de su propietario (#495). El catálogo sigue en `GET /equipo/catalogo`. Orden estable: propias, luego compartidas agrupadas por propietario y por nombre, luego catálogo.
- **Cómo se nombra al propietario:** en pantalla, siempre su **nombre visible** (`display_name`). El **nombre de usuario** (`user_login`) solo sirve para localizar a quien se comparte, en la pantalla de compartir. Nunca se muestra un correo. Mismo criterio en el formulario, el simulador, la lista de observaciones y la pantalla de compartir.
- **OAL no cambia.** Una pieza prestada se exporta como cualquier `<scope>`/`<eyepiece>`, y la importación sigue creando piezas del que importa (`registro/spec-exportar-oal.md`, `registro/spec-importar-oal.md`).

### Pieza prestada

**Pieza de una observación cuyo dueño es otro usuario**: su `usuario_id` no es NULL y no coincide con el `usuario_id` de la [[observación]]. Se **deduce al leer**; no hay columna en `{prefix}bitacora` que lo guarde.

- **Se compara con la cuenta, no con quien miró.** De las tres nociones de persona de la [[observación]], solo cuenta `usuario_id`, la cuenta dueña del registro. `observador` y `observador_id` no entran: si un invitado sin cuenta mira por el telescopio de A y A registra la observación, la pieza no es prestada. Si A registra con el telescopio de B, sí lo es, mire quien mire.
- **Una pieza del catálogo nunca es prestada**, y una observación puede mezclar piezas propias y prestadas: telescopio de B con oculares de A, o al revés. Cada pieza se juzga por separado.
- **Prestada no depende de que siga compartida.** Si B revoca, la pieza sigue siendo de B y la observación sigue siendo prestada, con el nombre de B. Lo único que cambia es que A ya no puede elegirla en una observación nueva.
- **Una pieza que ya no existe no se puede atribuir.** La observación se muestra con su texto de `telescopio` y la marca «Equipo no disponible», y editar el resto de la observación no falla por ello (#493, #495).
- **No calibra el equipo del observador.** Las observaciones prestadas, y las de pieza que ya no existe, se excluyen de la calibración del equipo de quien observa. Tampoco cuentan para el dueño. Siguen en el registro, el mapa y las estadísticas generales (#499).
- **Dónde se deduce:** `bitacora_equipo_prestado` (`bitacora-equipo-prestado.php`, pura) y `bitacora_anotar_equipo_prestado` (por lotes) ponen `equipo_prestado`, `equipo_no_disponible` y `calibra` en el listado y en el detalle. Hoy ningún código en vivo calcula la calibración (H2c lee `observaciones.csv` a mano): `calibra` es el contrato que debe respetar quien la calcule. Una observación sin id de pieza (texto libre antiguo) no marca nada.
- **La cifra «N excluidas» vive en el listado de Mi bitácora** (no había recuento de calibración donde ponerla); la frase «no entra en la calibración de tu equipo» solo se dice a su autor.

### Vocabulario de la interfaz

Los textos de pantalla de las historias #493 a #499 usan estas palabras literalmente. «B» es el nombre visible del propietario.

| Término | Qué nombra | Formas derivadas |
|---|---|---|
| **Equipo compartido** | La función: la flota de otro que puedo elegir. Título y texto de ayuda | `#scopeHint` lo menciona solo si hay alguno (#496) |
| **Equipo de B** | Pieza u observación prestada, siga o no compartida | Etiqueta en la lista y el detalle de observaciones (#499) y junto al resultado del simulador (#498). En los selectores, abreviado: grupo «De B» y opción «B · Dobson 12"» (#496, #498) |
| **Equipo no disponible** | Pieza de una observación que ya no existe, así que no se sabe de quién era | Etiqueta en la lista y el detalle (#499) |
| **ya no disponible** | Pieza guardada que ya no se puede elegir (borrada o dejada de compartir) | Sufijo de la opción en el selector al editar: «Dobson 12" (ya no disponible)» (#496) |
| **ya no está compartido contigo** | Motivo de rechazo al guardar una pieza de otro | Mensaje del 403 `pieza_no_usable` (#493); el formulario lo dice como «B ya no comparte "Dobson 12"» (#496) |
| **Compartir mi flota** | La acción del propietario y su pantalla | Listas «Comparto con» y «Comparten conmigo» (#497) |
| **Dejar de compartir** | Revocar | Botón de fila «Dejar de compartir con B» (#497) |

«Mi flota» sigue nombrando lo propio, como hoy.

## Viaje interestelar

**Sesión de observación**: salida de UN observador, UNA noche, desde UNA [[base]]. Todo objeto observado bajo esa terna cuelga del mismo viaje, y ahí viven los datos de la salida y no del objeto (lugar, crónica, meteo, cielo, comienzo y fin, tripulación). Se gestionan en **Mi bitácora** (`registro/mis-viajes-wordpress.html` + `bitacora-viajes.js` + `bitacora-listado.js`).

- **Fuente única de la identidad:** `bitacora-viaje.php` (puro, sin WordPress), `bitacora_viaje_noche(fecha, hora)` y `bitacora_viaje_clave(usuario, base, fecha, hora)`.
- **Convenio de mediodía:** la noche de una observación es la del día anterior si la hora es menor que las 12:00, igual que la fecha juliana cuenta desde el mediodía. Así el objeto de las 22:40 y el de las 02:15 caen en la misma salida. Cuenta va sobre el reloj de PARED de la base, así que el horario de verano no la mueve.
- **Telescopio NO entra en la identidad:** cambiar de tubo a media noche no parte la salida en dos. Convención de Open Astronomy Log, donde `scope` cuelga de la observación y la `session` se define por tiempo y sitio.
- **Lugar es del viaje, no de la observación:** se indica una vez para toda la noche, en la ficha del viaje. Viaje SIN lugar es legítimo (`base_id = 0`, el sentinela: con `NULL` la clave única de MySQL admitiría duplicados), y entonces el registro pregunta la base, único modo de seguir calculando alt/az. Regla en `BitacoraBase.lugarDeObservacion`, test `scripts/test_lugar_observacion.js`.
- **Lugar SUBE al viaje, y no vuelve a bajar:** la base contestada al registrar un objeto se escribe en el viaje, así que se pregunta una vez por salida y no una vez por objeto. En cuanto el viaje tiene lugar manda él: cambiarlo se hace en su ficha, no registrando un objeto —si no, el último objeto de la noche mudaría de sitio la salida entera—. Regla en `bitacora_viaje_base_efectiva` (`bitacora-viaje.php`), test `scripts/test_viaje_noche.php`.
- **Sesión obligatoria, lugar no:** sin viaje no se guarda observación; sin lugar sí, a cambio de quedarse sin altura ni azimut.
- **Cielo NO sube al viaje:** `cielo_sqm`/`cielo_ir`/`cielo_bortle` siguen siendo de cada observación, porque las condiciones cambian mientras se observa y el registro puede rellenarse antes de salir. El viaje las copia como **resumen** de la noche (primer valor no nulo), no como hogar único.
- **Selector de viaje al registrar:** el formulario pregunta al servidor qué viajes tiene esa noche (`avisoViaje` en `bitacora-base.js` + `/viajes/de-la-noche`, que responde una LISTA: una noche puede tener dos salidas desde sitios distintos). Si no tiene ninguno, ofrece darlo de alta sin lugar. Test: `scripts/test_aviso_viaje.js`.
- **La salida no se elige, se deduce:** manda la **ventana** de la salida (`comienzo`–`fin` de su ficha). Si fecha y hora de la observación caen dentro, es esa y **solo** esa —`bitacora_viajes_candidatos`, test `scripts/test_viaje_noche.php`—: nadie observa desde dos sitios a la vez, así que ofrecer además las otras de la noche sería preguntar algo ya sabido. La noche sola no llega: dice a qué salida pertenece un objeto, no cuál de las dos de esa noche estaba abierta a esa hora, y una salida que se alarga pasado el mediodía cae ya en la noche siguiente (por eso la consulta trae también las noches vecinas). Salida ajena que no contenga el instante NO se ofrece.
- **La ventana cruza el día, que es lo normal:** se lee con el convenio de mediodía invertido (`comienzo` < 12:00 = madrugada del día siguiente) y el fin va detrás del comienzo, así que un `fin` que no sea mayor significa que se pasó la medianoche: 22:00–03:00 son **dos días**. Ficha sin las dos horas no tiene ventana y vale solo por su noche, como siempre.
- **Noche partida:** si ninguna ventana contiene el instante, manda la salida que estaba **abierta** a esa hora leyendo su ficha con manga ancha (`bitacora_viaje_abierta`): sin `fin` sigue abierta hasta el mediodía, y una de madrugada puede llevar por noche la fecha del reloj —la única que la clave única deja poner a la segunda salida desde el mismo lugar—. La primera, ya cerrada, solo se queda el objeto si no había otra abierta: pasarse unos minutos del `fin` es corriente y no deja la observación sin sesión.
- **Dos ventanas que se pisan son ERROR, no elección:** el observador no pudo estar en las dos, así que salen las dos y el formulario lo canta en rojo pidiendo corregir sus horas en *Mis viajes*. La observación se queda sin viaje hasta entonces: colgarla de una sería inventarse cuál.
- **NUNCA hay selector:** el formulario no ofrece elegir la salida en ningún caso. Por eso el aviso va pegado a la fecha y la hora, lo único que la decide. En modo edición manda el `viaje_id` guardado, que es un hecho, no una deducción.
- **Se anuncia como lo que resuelve SIMBAD:** misma línea `.status` con su ✓ y su clase (`ok`/`info`/`err`), porque es la misma idea —«esto te lo hemos rellenado nosotros»—. El texto lo decide `BitacoraBase.mensajeViaje(estado,
  etiquetas)`, en texto plano (se pinta con `textContent`, así que el nombre de una salida no inyecta nada). Test: `scripts/test_aviso_viaje.js`.
- **Invariante:** la misma observación da siempre la misma clave, lo que hace relanzable el reparto histórico (backfill) sin duplicar viajes. Test: `scripts/test_viaje_noche.php`.
- **Viaje y observación son dos vistas de la MISMA página, no dos páginas.** «Mi bitácora» tiene tres pestañas —Viajes, Todas, Papelera— sobre una sola lista de observaciones, pedida una vez y repartida en el navegador: agrupar por salida es una FORMA DE VER lo mismo, no otra consulta. Fue al revés durante un tiempo (una página de viajes y otra de observaciones con una pestaña «Por viajes» que duplicaba a la primera), y volver a partirlas devuelve esa duplicación. Los objetos de una salida cuelgan plegados de su ficha; el buscador por nombre de objeto solo existe en la lista plana, y filtra en el navegador. Reparto y filtro son puros: `BitacoraListado.repartirPorViaje` / `.filtrarPorNombre`, test `scripts/test_listado_unificado.js`.
- **El desplegable de objetos va DEBAJO de la ficha del viaje, nunca envolviéndola.** La ficha lleva cinco botones (Ver en el mapa, Exportar, Correo, Editar, Borrar) y todo clic dentro de un `<summary>` pliega el `<details>`: envolver la ficha se los comería, y arreglarlo con `stopPropagation` rompe el teclado en cuanto alguien tabula. Así que el `<details>` es un hermano posterior de la ficha, que se queda exactamente como estaba.
- **El correo de la salida es una ficha por objeto:** botón *Correo* abre una pestaña con el HTML de `PlantillaOAL.textoDe()`, pensado para copiarse entero y pegarse en Gmail: cabecera Observador/Fecha/Lugar/Ventana/cielo/Telescopio, en viñetas, y una ficha por objeto (noche + objeto, como el importador): nombre como título `<h3>`, un subbloque por entrada y la descripción en cursiva. Horas en UT solo si hay huso. Ver ADR 0006 (`registro/docs/adr/0006-el-correo-es-una-ficha-por-objeto.md`).
- **La ruta en el mapa** (recorrido visual de un viaje) es concepto de `mapa/`: ver [[la ruta en el mapa]].

## Astrometría de la sesión

Altura y azimut que se registran de una observación: los del **objeto**, los del **Sol** y los de la **Luna**, calculados para una [[base]] (lat/lon/huso) y un instante de hora local con los algoritmos de Meeus.

- **Fuente única:** `resources/js/bitacora-astro.js`, global `window.BitacoraAstro` (+ `module.exports` para node), URL canónica en `/wp-content/uploads/bitacora/`.
- **Interfaz:** `posiciones({fechaHoraLocal, tz, lat, lon, ra, dec})` → `{utc, objeto:{alt,az}, sol:{alt,az}, luna:{alt,az}}`, o `null` si falta cualquier dato imprescindible (sin base, sin fecha, sin coordenadas): el llamador no valida nada más. `fechaHoraLocal` es hora de PARED en la base; el huso IANA la convierte a UTC sin librerías.
- **Consumidores:** formulario de registro (`bitacora-formulario.js`, que siembra la ficha al registrar) y formulario de datos de ficha (`bitacora-ficha.js`, que la recalcula al editarla).
- **Convención de refracción:** solo el **objeto** lleva refracción (Bennett), porque su altura describe lo que el observador vio. Sol y Luna salen **geométricos**, porque los umbrales de crepúsculo (−6°, −12°, −18°) se definen sobre la altura geométrica del centro del Sol.
- **Invariante:** la altura que guarda el registro y la que recalcula la ficha son el mismo número. Garantizado estructuralmente (fuente única), no por copiar y pegar: antes había dos copias byte a byte que YA habían divergido —el formulario refractaba Sol y Luna y la ficha no—, así que abrir la ficha cambiaba el dato guardado. Test `scripts/test_astro.js` fija el contrato contra invariantes físicos (polo celeste a la altura de la latitud, declinación solar en solsticio y equinoccio, convenio de azimut y husos con y sin horario de verano).

## Cielo de la sesión (SQM e IR)

Las dos medidas del cielo de una observación, con **escalas opuestas**, cada una con su tabla de bandas en `resources/js/bitacora-base.js`:

- **SQM** (mag/arcsec²): positivo y **sube** con la oscuridad. `claseBortlePorSqm`; el `sqm` de cada clase Bortle es el **mínimo** de su rango.
- **IR** (ºC): negativo y **baja** cuanto más transparente está el cielo. `transparenciaPorIr`; el `ir` de cada banda es su extremo **menos negativo**: `ir > −5` Pobre · `−15 < ir ≤ −5` Algo transparente · `−20 < ir ≤ −15` Mayoritariamente transparente · `−30 < ir ≤ −20` Transparente · `ir ≤ −30` Extremadamente transparente.
- **El SQM es DIRECCIONAL, no una propiedad de la noche:** se mide hacia la zona del cielo donde está el objeto, y un objeto bajo cae sobre un horizonte contaminado. Dos objetos de la misma noche tienen legítimamente SQM distintos: la discrepancia dentro de una salida es lo NORMAL, no una errata. Por eso el cielo es de la observación y no del [[viaje interestelar]] —y por eso «hacia dónde apuntaba el fotómetro» no necesita campo propio: es la altura y el azimut de esa observación, que ya calcula la [[astrometría de la sesión]]—.
- **El resumen del viaje es el PRIMER valor, no una media:** con SQM direccional eso es el del primer objeto que se registró, que no representa la noche. Vale como titular, no como dato. Cambiar el criterio es decisión aparte, aún sin tomar.
- **Invariante:** el valor que ofrece cada opción del desplegable tiene que volver a caer en su propia banda, o el `<select>` y el `<input>` se desincronizan solos.
- La comparación es distinta en las dos (`>=` en el SQM, `<=` en el IR) **a propósito**: usar la del SQM en el IR fue el fallo —un cielo de −3 salía «Algo transparente» cuando es Pobre—. Test: `scripts/test_cielo.js`.
