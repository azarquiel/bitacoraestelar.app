Fecha: 2026-11-25
Estado: aceptado; enmendado el 2026-12-04 (#692): ESA sustituye a ARI; y (#681): ESA con DR4, primero en la sonda; y (#697): ARI vuelve con DR4, delante de ESA; y (#843): el banco de globulares pasa a DR4 (`0065-el-banco-del-globular-se-sirve-de-gaia-dr4.md`)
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
