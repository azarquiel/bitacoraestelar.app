Fecha: 2026-11-25
Estado: aceptado; enmendado el 2026-12-04 (#692): ESA sustituye a ARI; y (#681): ESA con DR4, primero en la sonda; y (#697): ARI vuelve con DR4, delante de ESA; y (#843): el banco de globulares pasa a DR4 (`0065-el-banco-del-globular-se-sirve-de-gaia-dr4.md`); y (#870): un ARI que agota su plazo sale 6 h de la sonda, y GAVO pasa a DR4
Enmienda a: 0014 (tras el 500 de plazo de GAVO, la sonda ya no se corta en seco)

# ARI, tercer proveedor de la sonda

Issue #629 (sale del spike #628). Hoy la sonda prueba GAVO y después CDS. Si GAVO da el 500 de su límite síncrono, se corta y se pasa a la segura y a la cadena (ADR 0014). CDS se cuelga de forma errática (#429), y el 2026-11-25 no respondió en ninguno de los 6 campos probados. El Gaia Archive de la ESA está fuera de servicio hasta DR4.

## Medida (2026-11-25)

Script: `scripts/sonda_respaldo_gaia_628.py`. La consulta es la de la sonda (TOP 200 000, sin `ORDER BY`), con 10 campos lanzados a GAVO y a ARI (`gaia.ari.uni-heidelberg.de`, `gaiadr3.gaia_source`) en la misma tirada:

| | GAVO | ARI |
|---|---|---|
| Dispersos (polo, Virgo, M13, Cas, Cygnus) | 5/5 · mediana 4,5 s · p90 12,8 s | 5/5 · mediana 3,9 s · p90 25,6 s |
| Densos (Carina, M11, M6, M7 a 0,36°, M7 a 0,89°) | 1/5 (3 dan 500 de plazo, 1 corta la conexión) | 3/5 · mediana 20,7 s · p90 32,6 s (M6 y M7 a 0,89° no terminan en 60 s) |

En polo, M13 y Cygnus, ARI devuelve las mismas estrellas que GAVO, con posición y G idénticas (diferencia 0).

## Decisión

1. **La sonda va GAVO → ARI → CDS.** GAVO sigue primero porque es más rápido en los dispersos (p90 de 12,8 s frente a 25,6 s). ARI va antes que CDS porque CDS no respondió en ningún campo.
2. **Tras el 500 de plazo de GAVO, solo se prueba ARI** (`gaia_tras_plazo`). CDS sigue sin probarse en ese caso, como hasta ahora (#505). ARI terminó 3 de los 4 densos en los que GAVO dio plazo o cortó.
3. **ARI tiene su propio plazo de 40 s** (`GAIA_ARI_TIMEOUT`). ARI no devuelve un 500 de plazo: se cuelga. El denso más lento que terminó tardó 32,6 s.
4. **Solo en la sonda.** La segura lleva `ORDER BY`, y eso no se ha medido en ARI. El fondo, el espacial y la cadena siguen en GAVO.
5. **ARI devuelve las filas como objetos**, y el proxy las convierte a posicionales antes de cachearlas (`gaia_filas_posicionales`). Una respuesta 200 que no es TAP cuenta como fallo.

## Consecuencias

- Un campo denso donde GAVO da plazo y ARI termina se sirve desde la sonda, sin pasar por la cadena asíncrona (Carina: 20,7 s + 9 s, en vez de 202 y minutos de cadena).
- Un campo donde nadie termina (M6, M7 a 0,89°) recibe el 202 hasta 40 s más tarde: ~20 s de sonda en GAVO, 40 s de ARI y ~20 s de segura, unos 80 s en lugar de ~41 s. La pista de densidad (#517, ADR 0033) manda los más densos directos a la cadena, así que este coste lo pagan solo los campos por debajo de su umbral.
- Si GAVO cae sin el 500 de plazo (conexión cortada o colgado), la sonda prueba ARI y después CDS: en el peor caso, 55 + 40 + 55 s antes de la segura. Antes eran 55 + 55 s.
- La traza del log anota `ari` como proveedor. Con dos semanas de log se puede revisar el plazo de 40 s y el orden GAVO/ARI.
- Una tirada, un día. Si el log muestra que ARI se cuelga más de lo medido, se baja el plazo o se quita, y basta con volver a subir el proxy anterior.

## Enmienda (2026-12-04, #692): ESA sustituye a ARI

ARI retiró `gaiadr3.gaia_source` el 2026-12-02 (solo sirve `gaiadr4.*`), así que el tercer proveedor fallaba siempre. CDS sigue caído por un incidente de ciberseguridad, sin fecha de vuelta. Sin cambio, la sonda dependía solo de GAVO.

**Cambio:** el tercer proveedor pasa a ser el TAP síncrono de ESA (`https://gea.esac.esa.int/tap-server/tap/sync`), con la misma consulta sobre `gaiadr3.gaia_source`. Todo lo demás de la decisión sigue igual, con ESA donde decía ARI: orden GAVO → ESA → CDS, solo ESA tras el 500 de plazo de GAVO, plazo propio de 40 s (`GAIA_ESA_TIMEOUT`), solo en la sonda.

**Medida** (latencia: nota `simulador_ocular/docs/notas/proveedores-gaia-dr4.md`, §2; formato y BP-RP: `simulador_ocular/docs/validacion/esa_dr3_692.txt`): consulta exacta de la sonda (M13, 0,5°, G ≤ 18, `MAXREC=200000`), 5 de 5 válidas el 2026-12-03, mediana 8,75 s (7,17–11,23 s), 8 368 filas. Es más lenta que ARI en los dispersos (3,9 s). **No se ha medido en los densos**: el plazo de 40 s es el de ARI, sin medir para ESA. Revisar con la traza del log (`esa`).

**Formato:** ESA devuelve `data` como filas posicionales (`esa_dr3_692.txt` §1), que es lo que lee el proxy. `gaia_filas_posicionales` las deja pasar tal cual y sigue filtrando un 200 que no es TAP.

**Riesgo nuevo — límite de 50 trabajos anónimos en cola.** ESA respondió 429 «50 trabajos en cola» en 7 de 10 intentos el 2026-12-02 (día del release de DR4); el 3 ya no (nota, §2). En un día de carga, ESA falla y la sonda sigue a CDS, igual que con un proveedor caído. No empeora nada respecto a antes de la enmienda, cuando ese hueco fallaba siempre.

**La ficha también usa ESA:** `bitacora_gaia_bprp` (plugin) pregunta GAVO → ESA → CDS con 8 s de plazo cada uno; ESA contestó el BP-RP en 3,2-6,6 s (`esa_dr3_692.txt` §2), cerca del plazo. Antes era CDS → GAVO con 20 s, y un CDS colgado hacía esperar 20 s a cada ficha sin caché. Desde #682 ese orden es solo el respaldo DR3: la ficha pide antes el BP−RP de DR4 a ARI → ESA por `gaiadr4.dr3_neighbourhood` (ver «Color» en `mapa/CONTEXT.md`).

Para deshacerlo: volver a subir el `gaia_proxy.php` anterior (y el plugin anterior para la ficha).

## Enmienda (2026-12-04, #681): ESA con DR4, primero en la sonda

#680 (ADR 0044) decidió migrar a Gaia DR4. Hoy solo ESA sirve DR4 entre los proveedores del proxy: GAVO no lo tiene y CDS sigue caído sin comprobar (#679). ARI también lo sirve y vuelve en #697.

**Cambio:**

- ESA pide `gaiadr4.gaia_source`. La marca de astrometría se llama `astrometric_params` en DR4, con los mismos códigos 3/31/95 (M13, 0,05°, 2026-12-04: 3 509 / 2 181 / 21 315 filas, `simulador_ocular/docs/validacion/dr4_681/astrometric_params_m13.txt`); la consulta la renombra a `astrometric_params_solved` y el cliente no cambia.
- **La sonda va ESA → GAVO → CDS.** Con GAVO primero, casi todo seguiría saliendo en DR3 y la migración no se vería. Un 429 de ESA falla al instante y cae a GAVO. Esa respuesta DR3 queda marcada como provisional (`<clave>.provisional`) y, pasado `GAIA_PROVISIONAL_TTL` (1 día), se vuelve a pedir; las de la segura y la cadena, donde solo hay DR3, no caducan.
- La segura, el fondo, el espacial y la cadena asíncrona siguen en GAVO y CDS, con DR3.
- Cada respuesta lleva `"release": "dr3"` o `"dr4"`, según el proveedor que contestó (`gaia_anotar_release`). La tabla y la release de cada proveedor están en `GAIA_TABLAS`, el único sitio con nombres de tabla (desde #744, `GAIA_PROVEEDORES`, que reúne todo lo de cada proveedor; la decisión no cambia).
- La clave de caché lleva `GAIA_RELEASE` (`_rdr4`): las regiones cacheadas con DR3 dejan de servirse y el LRU las expulsa.

**Coste:** en un fallo de caché de un campo disperso, la sonda pasa de ~1,4 s (GAVO) a ~8 s (ESA), medianas del 2026-12-03 en `simulador_ocular/docs/notas/proveedores-gaia-dr4.md`. En un campo que ESA no termina, se pierden hasta 40 s (`GAIA_ESA_TIMEOUT`, sin medir en densos, #693) antes de GAVO. La pista de densidad (ADR 0033) sigue mandando los más densos directos a la cadena de GAVO, que es DR3. Además, al cambiar la clave, la caché entera se vacía de golpe y cada región se vuelve a pedir una vez.

**Mezcla de releases:** si la sonda de ESA toca el techo, la segura (GAVO) sirve DR3 para ese campo. Un campo puede salir en DR4 y su vecino en DR3; el campo `release` lo dice. El Avance (G < 15) y el banco de globulares siguen en DR3.

Para deshacerlo: volver a subir el `gaia_proxy.php` anterior. La caché vieja ya no existirá (el LRU la habrá expulsado), así que la vuelta también la vacía.

## Enmienda (2026-12-08, #697): ARI vuelve, delante de ESA

ARI sirve `gaiadr4.gaia_source` y responde a la sonda unas 9 veces más rápido que ESA en los dispersos: en M13 (0,5°, G ≤ 18), mediana 0,87 s con la URL del proxy (2026-12-07, `simulador_ocular/docs/validacion/sonda_ari_697.txt`) frente a 8,22 s de ESA DR4 (2026-12-03, `simulador_ocular/docs/notas/proveedores-gaia-dr4.md` §2, donde ARI DR4 dio 1,27 s). Las dos dan las mismas filas en M13 (9 644).

**Decisión: ARI se suma a ESA, no la sustituye.** La sonda va **ARI → ESA → GAVO → CDS**. ARI y ESA sirven DR4; GAVO y CDS quedan como respaldo DR3. Se mantiene ESA porque es el único otro proveedor DR4 y porque ARI ya cayó una vez sin aviso (retiró DR3 el día del release de DR4).

**Cambio:**

- `GAIA_TABLAS['ari']` = la misma entrada que ESA (`GAIA_DR4`): tabla `gaiadr4.gaia_source`, release `dr4`, marca `astrometric_params AS astrometric_params_solved`. Con eso desaparece el 400 «Unknown column» de #691 y se conserva la marca 5/6p de #623 (comprobado el 2026-12-07 en M13: ARI devuelve `astrometric_params_solved` = 95 con el alias; `sonda_ari_697.txt`, sección AC1).
- ARI devuelve filas objeto; `gaia_filas_posicionales` las pasa a posicionales, como hacía en la decisión original.
- Plazo propio de 40 s (`GAIA_ARI_TIMEOUT`). Un 500, un cuelgue o un 200 que no es TAP en ARI caen a ESA: solo el 500 de plazo de GAVO corta el failover.
- La respuesta de ARI se anota `"release": "dr4"` y no queda provisional.
- Solo en la sonda: la segura, el fondo, el espacial y la cadena no cambian.

**Medida** (`simulador_ocular/docs/validacion/sonda_ari_697.txt`, URL tal cual de `gaia_proveedores_en_orden`, `MAXREC=175000`, 2026-12-07 23:44 UTC):

| Campo | Frío | Caliente | Filas |
|---|---|---|---|
| M13, 0,5°, G ≤ 18 (5 intentos) | 2,48 s | 0,74–1,02 s | 9 644 |
| Carina | 7,67 s | 1,11 s | 57 696 |
| M11 | 18,66 s | 1,53 s | 96 503 |
| M6 | 28,56 s | 1,80 s | 62 718 |
| M7 a 0,36° | 25,66 s | 1,77 s | 80 007 |
| M7 a 0,89° | sin respuesta a 60 s | 19,55 s | 88 938 |

- **Dispersos (AC2 de #691 y #697):** 5 de 5 con 200 en menos de 5 s.
- **Densos:** en frío, 4 de 5 terminan; el más lento, 28,56 s. Por eso el plazo queda en 40 s. M7 a 0,89° no termina en frío y pierde 40 s antes de ESA; en caliente termina en 19,55 s. Una sola tirada: el «caliente» es la caché del servidor de ARI, no la del proxy.

**Coste:** si ARI se cuelga, la sonda pierde hasta 40 s antes de ESA, que a su vez puede perder otros 40 s antes de GAVO. Peor caso de la sonda: 40 + 40 + 55 + 55 s. La pista de densidad (ADR 0033) sigue mandando los campos más densos directos a la cadena.

Para deshacerlo: volver a subir el `gaia_proxy.php` anterior. La clave de caché no cambia: lo cacheado de ARI es DR4, igual que lo de ESA.

## Enmienda (2026-12-28, #870): corte de ARI y GAVO en DR4

Escrita antes de tocar el proxy y antes de medir el criterio 5. El ticket dejaba al dueño elegir entre este plan y poner GAVO primero; se sigue el que el ticket recomienda, y el dueño lo acepta o no al probarlo.

**Problema.** Con ARI colgado, cada campo nuevo de la sonda pierde los 40 s de `GAIA_ARI_TIMEOUT` antes de llegar a ESA (43,3 y 50,3 s en producción en dos campos dispersos, 2026-12-28; cifras del ticket #870, copiadas en `simulador_ocular/docs/validacion/corte_ari_870.txt`).

**Regla del corte.**

- Si ARI **agota su plazo de petición** (`GAIA_ARI_TIMEOUT`, 40 s) en la sonda, el proxy no le pregunta durante 6 h (`GAIA_ARI_CORTE`), para ningún campo. La marca es el fichero `ari.corte` de la caché, igual que `aip.corte` (#726). Pasadas las 6 h, ARI vuelve a ser el primero.
- «Agotar el plazo» es: curl termina por tiempo (errno 28) con la petición ya enviada (`CURLINFO_REQUEST_SIZE` > 0). El código HTTP no sirve, porque un cuerpo que se corta a medias da 200.
- **No cortan:** un 5xx u otro error que no sea agotar el plazo, tarde lo que tarde, un 200 que no es TAP, ni un fallo al conectar (a los 8 s de `CACHE_LRU_CONNECT_TIMEOUT` como mucho).
- El orden no cambia: ARI → ESA → GAVO → CDS. Un ARI que contesta sirve el campo y no se pregunta a nadie más. Solo ARI lleva este corte. ESA no, porque agota su plazo en campos densos aunque esté sana.

**GAVO en DR4.** GAVO pide `gaia.dr4lite` en todas sus vías (sonda, segura, fondo, espacial y cadena) y su respuesta se anota `"release": "dr4"`, sin marca de provisional. La tabla no trae la marca de astrometría 5/6p, así que las filas de GAVO llegan con 4 columnas; con DR4 el cliente dibuja todas las filas ([ADR 0066](0066-preregistro-los-globulares-dr4-dibujan-todas-sus-filas.md)). CDS queda como único respaldo DR3.

**Caso malo.**

- **Del corte:** un ARI sano que agota los 40 s en un campo denso y queda fuera 6 h. Es real: M7 a 0,89° no termina en frío ni a 60 s (`simulador_ocular/docs/validacion/sonda_ari_697.txt`). La regla no lo distingue de un ARI caído y se acepta: durante esas 6 h los campos salen de ESA o GAVO, también en DR4, más lentos. La pista de densidad ([ADR 0033](0033-avance-de-gaia-y-complemento-debil.md)) manda los más densos directos a la cadena, sin pasar por ARI.
- **Del listón:** el corte no actúa. Con ARI colgado el campo tarda ≥ 40 s y el listón de 15 s lo rechaza. Con ARI sano contestaría él en segundos y pasaría el listón; por eso se exige además la traza sin ningún intento a ARI.

**Listón (criterio 5).** Tres campos normales sin caché, pedidos con ARI cortado, llegan cada uno en DR4 en ≤ 15 s, y su traza empieza en ESA, sin ningún intento a ARI. Se mide en local, con caché vacía: el código no está en producción, y allí dos de los campos ya están guardados. Un campo previo provoca el corte si ARI sigue colgado; si ARI contesta, la marca se pone a mano. Los tres campos quedan fijados aquí, con `rad=0.5&mag=19.5&desde=15`: 152,137 +41,283; 201,419 +58,731; y M13 (250,422 +36,461). El 15 sale del ticket: 43,3 y 50,3 s menos los 40 de ARI dejan 3-10 s para ESA. Cada campo se juzga por separado, sin medianas. La medida no vale si ESA agota su plazo de 40 s, o si ESA y GAVO fallan los dos por plazo, conexión, 5xx o 429 (cola llena): entonces mide a otro servidor caído, no el corte. Cualquier otro 4xx es un suspenso (consulta mal formada), y también más de 15 s con ESA o GAVO contestando. Decide la primera tanda válida; solo se repite una anulada, con un máximo de tres tandas en esta entrega, y se guardan todas. Si ninguna vale, el criterio queda sin cumplir y otra serie, otro día, sigue estas mismas reglas. El ticket pide medir en producción si ARI sigue caído: medir en local es una desviación que el dueño acepta o no.

Con ESA sana el listón no toca GAVO. Se pide aparte a GAVO una consulta de cada vía en DR4; no puntúa en el listón, pero un 4xx es un fallo que se arregla.

**Alcance.** Solo campos normales, que pasan por la sonda. Los densos (M6, M7) siguen en #526, que recoge lo pendiente de #813.

**Límites.**

- El primer campo de cada 6 h sigue esperando los 40 s, y también los que se pidan a la vez que él.
- Si ARI falla al conectar, cada campo pierde hasta 8 s y no hay corte.
- Si la segura sale de GAVO y el fondo o el espacial caen a CDS, la respuesta se anota DR4 con el resumen de las débiles en DR3. Al revés (segura de CDS, fondo de GAVO) se anota DR3 con débiles DR4.
- Las respuestas DR3 de la segura ya guardadas no caducan.

**Revisión del prerregistro.** Un subagente limpio revisó `b1e9178` antes de medir. Huecos cerrados: el caso malo con ARI sano (se exige la traza), los campos ya guardados en producción (medida local), el 4xx que pasaba por servidor caído, el tope de tandas y la comprobación real de GAVO. En una segunda pasada, sobre `0821930`: el 429 de ESA y qué tanda decide. El 15 sale de cifras copiadas del ticket, no medidas de nuevo.

**Resultado (2026-12-28).** Tres tandas, las tres anuladas por la regla: en cada una, algún campo encontró a ESA y a GAVO caídos a la vez. El criterio 5 queda **sin cumplir**. Más tarde GAVO volvió y contestó 200 a las siete consultas DR4 (2,2-7,5 s); las de la cadena, en síncrono, no por su cola. Datos en `simulador_ocular/docs/validacion/corte_ari_870.txt`.

**Resultado (2026-12-30, #878).** El criterio 5 queda **cumplido**. Una segunda serie, con estas mismas reglas, tuvo la tanda 1 anulada (en M13, ESA dio 503 y GAVO 500) y la tanda 2 válida. Las reglas no dicen cuándo lanzar una tanda, y esa condición cambió durante la serie: cuatro 200 seguidos de ESA en la tanda 1, diez para la 2 y, al no llegar, el primer 200, por decisión del dueño escrita antes de lanzarla. Una espera más corta hace más fácil que la tanda se anule, no que apruebe. Con ARI cortado por el propio proxy, los tres campos llegaron en DR4 en 1,9, 3,5 y 4,9 s, todos desde ESA y sin ningún intento a ARI.

**Lo que este resultado no dice.** Vale para cuando ESA contesta. Entre el 2026-12-29 y el 2026-12-30, ESA contestó 200 a 187 de 453 consultas de prueba; el resto fueron 503. La proporción real es menor: se preguntaba cada 30 s tras un acierto y cada 5 min tras un fallo. Si ESA falla, el campo depende sobre todo de GAVO: en las tandas anuladas, los campos de la lista que se quedaron sin los dos gastaron 51-143 s y acabaron sin estrellas en esa petición, con el trabajo pasado a la cadena asíncrona. Datos en `simulador_ocular/docs/validacion/corte_ari_870.txt`.

Para deshacerlo: volver a subir el `gaia_proxy.php` anterior.
