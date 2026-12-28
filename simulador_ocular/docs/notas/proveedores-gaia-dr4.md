# Proveedores TAP de Gaia DR4: tablas, columnas y latencia (#679)

Fechas: 2026-12-02 (día de la publicación de DR4: tablas, columnas, `source_id`, SIMBAD) y
2026-12-03 (latencias); 2026-12-08 (resto de centros asociados, §2.1). Medido desde la máquina de
desarrollo con `curl` (sin `MAXREC`, ver §2) y consultas a `TAP_SCHEMA`. Ningún cambio de producción.

Fuente de quién sirve qué: [Gaia Partner Data Centres](https://www.cosmos.esa.int/web/gaia/data-access#PartnerDataCentres).

**Actualización 2026-12-28 (#870).** GAVO ya sirve DR4 en `gaia.dr4lite` (`ra`, `dec`, `phot_g_mean_mag`, `phot_bp_mean_mag`, `phot_rp_mean_mag`; sin la marca de astrometría) y el proxy la usa. Lo que sigue sobre GAVO es lo medido el 2026-12-02.

**Estado: parcial.** ESA, ARI y GAVO tienen todo. Falta CDS (VizieR y SIMBAD caídos el 2 y el 3 de
diciembre: timeout y 404). Repetir solo CDS a partir del **2026-12-16** (ver «Cómo repetir»).

## 1. Quién sirve DR4 y con qué tabla y columnas

| Proveedor | ¿DR4? | Tabla | RA / Dec | G | BP−RP |
|---|---|---|---|---|---|
| ESA (`gea.esac.esa.int/tap-server`) | Sí, completo | `gaiadr4.gaia_source` | `ra`, `dec` | `phot_g_mean_mag` | `bp_rp` (y `phot_bp_mean_mag`, `phot_rp_mean_mag`) |
| ARI (`gaia.ari.uni-heidelberg.de/tap`) | Sí, parcial (gaia_source, dr3_neighbourhood, vari, NSS…) | `gaiadr4.gaia_source` | `ra`, `dec` | `phot_g_mean_mag` | `bp_rp` |
| GAVO (`dc.zah.uni-heidelberg.de/tap`) | **No** (solo `rave.dr4`, que no es Gaia) | — | — | — | — |
| CDS (`tapvizier.cds.unistra.fr`) | Según ESA, parcial y con columnas renombradas; **no comprobado**: TAP y SIMBAD caídos el 2, el 3 y el 8 (timeout / 404). El espejo VizieR de CfA llega a DR3 y FPR, sin DR4 | ? | ? | ? | ? |
| AIP (`gaia.aip.de/tap`, primer proveedor de la cadena desde #726; fuera de la sonda) | Sí, espejo completo. `/tap/sync` solo admite GET (405 a POST) y el 8 seguía devolviendo HTML «down for maintenance»; `/tap/async` sí responde | `gaiadr4.gaia_source` | `ra`, `dec` | `phot_g_mean_mag` | `bp_rp` |
| SSDC (`gaiaportal.ssdc.asi.it`) | Según ESA, espejo completo, pero **sin acceso por programa**: el portal es una aplicación web con sesión y CSRF, y su TAP general (`tools.ssdc.asi.it/TAPSSDC/tap`) no tiene tablas de Gaia | — | — | — | — |
| DZA (`gaia.dzastro.de`) | Sí, todo salvo PVP, **sin ADQL**: solo TAR de parquet por tabla completa o por tesela HEALPix (`xrootd01.desrc.tudastro.de:1095/data-gaia/tiles/GaiaSource/GaiaSource-<tesela>.tar`) | `GaiaSource` | — | — | — |
| Flatiron (`flathub.flatironinstitute.org`) | Según ESA, espejo completo; **no publicado** el 8: la API de FlatHUB solo lista `gaiadr2` y `gaiadr3`. No es TAP: filtros por rango en `/<catálogo>/csv`, sin cono | — | — | — | — |

Mismos nombres y unidades en ESA y ARI (comprobado en `TAP_SCHEMA.columns`): pasar de DR3 a DR4
en ESA/ARI es cambiar `gaiadr3` por `gaiadr4`. GAVO usaba `gaia.dr3lite`; desde #870,
`gaia.dr4lite`.

### Aviso para producción: ARI ya no sirve DR3

`TAP_SCHEMA.tables` de ARI solo lista `gaiadr4.gaia_source` y `gaiadr4.gaia_source_with_rv`; una
consulta a `gaiadr3.gaia_source` devuelve «unresolved identifiers: gaia_source». El tercer
proveedor del proxy (ADR 0042, `gaia_proxy.php`) falla siempre desde hoy. Falla rápido
(VOTABLE de error), así que el failover sigue con los otros, pero el proxy se queda con dos
proveedores DR3 (CDS y GAVO) y CDS está caído hoy. Necesita ticket propio.

## 2. Latencia: cono de 0,5° en M13, G ≤ 18, 5 repeticiones

Campo `m13_05` = (250,4235°, 36,4613°, r = 0,5°, G ≤ 18), `SELECT TOP 200000 ra,dec,G,BP−RP`
como la sonda del proxy. 2026-12-03, 5 repeticiones en serie por proveedor.

| Proveedor | Release | Válidas | Mediana (s) | Tiempos (s) | Filas |
|---|---|---|---|---|---|
| ARI | DR4 | 5/5 | **1,27** | 1,99 · 1,18 · 1,12 · 2,31 · 1,27 | **9 644** |
| ESA | DR4 | 5/5 | **8,22** | 8,22 · 7,29 · 7,22 · 8,85 · 9,09 | **9 644** |
| ESA | DR3 | 5/5 | 8,75 | 8,50 · 11,23 · 7,17 · 8,75 · 10,31 | 8 368 |
| GAVO | DR3 | 5/5 | 1,43 | 4,55 · 1,43 · 0,82 · 1,14 · 1,60 | 8 368 |
| CDS | DR3 | 0/1 | — | timeout a 60 s | — |
| CDS | DR4 | — | — | no comprobado (CDS caído) | — |
| ARI | DR3 | — | — | tabla retirada | — |
| GAVO | DR4 | — | — | no lo sirve | — |

El 2026-12-02 (día del release) ESA devolvía 429 «50 trabajos en cola» en 7 de 10 intentos; el 3 ya
no. En DR4 la consulta tarda lo mismo que en DR3 en ESA (8,2 frente a 8,8 s); ARI DR4 es el
proveedor DR4 más rápido. Fuera de la latencia: en el mismo cono, DR4 trae 9 644 estrellas frente a
8 368 de DR3 (+15 %). Es un único campo y sin control de calidad; la medida de verdad es la de #680: ADR 0044 (`../adr/0044-dr4-frente-a-dr3-en-campos-densos.md`), regla «no migrar», el dueño decide migrar.

### 2.1 Resto de centros asociados (2026-12-08)

Mismo campo `m13_05`, 5 repeticiones en serie. ARI se repite con
`python3 -I scripts/sonda_respaldo_gaia_628.py repetir ari4 m13_05 5`; el resto, con scripts y
`curl` sueltos porque no son TAP síncronos.

| Proveedor | Release | Válidas | Mediana (s) | Tiempos (s) | Qué baja |
|---|---|---|---|---|---|
| ARI (TAP sync) | DR4 | 5/5 | **0,53** | 2,92 · 0,53 · 0,53 · 0,52 · 0,52 | 9 644 filas |
| DZA (tesela `2103`) | DR4 | 5/5 | **2,98** | 2,91 · 3,22 · 3,09 · 2,98 · 2,94 | 135 075 840 B (TAR de parquet, todas las columnas) |
| AIP (TAP async) | DR4 | 5/5 | **6,78** | 7,01 · 6,64 · 6,85 · 6,78 · 6,74 | 9 644 filas |
| Flatiron (FlatHUB) | DR3 | 5/5 | **1,78** | 1,83 · 1,94 · 1,78 · 1,65 · 1,73 | 8 768 filas de la caja, 8 368 en el cono |
| AIP (TAP sync) | DR4 | 0 | — | HTML «down for maintenance» | — |
| CDS | DR4 | 0 | — | timeout a 45-60 s incluso con `TAP_SCHEMA`; VizieR 404 | — |
| SSDC | DR4 | — | — | sin acceso por programa | — |
| Flatiron | DR4 | — | — | no publicado | — |

- **AIP async**: el tiempo va desde el POST con `PHASE=RUN` hasta el final de la descarga de
  `/results/result`, consultando `/phase` cada 0,5 s. Usarlo en el proxy exige el flujo async.
- **DZA**: el cono entero cae en la tesela `2103` (comprobado con los `source_id` de ARI contra
  `healpix-tiles-min-max-source-id.csv`, rango 1324058359166404736-1333065459638785920). Solo se
  mide la descarga (~45 MB/s); falta abrir el TAR, leer el parquet y recortar el cono en local.
  Sin consulta por columnas ni por cono, no sirve para el proxy.
- **Flatiron**: `/gaiadr3/csv?fields=ra,dec,phot_g_mean_mag,bp_rp&phot_g_mean_mag=,18&ra=249.799,251.048&dec=35.9613,36.9613`
  (caja que contiene el cono, recortado en cliente). `limit` ≤ 10 000 se ignora y ≥ 50 000 da 500
  «Something went wrong»; sin `limit` devuelve todo. El Python 3.9 de la máquina de desarrollo falla
  el handshake TLS con FlatHUB; `curl` sí entra.
- ARI pasa de 1,27 s (día 3) a 0,53 s; la primera petición del día 8 tardó 2,92 s.
- **Campos densos (#710, 2026-12-09)**: en M7 (r 0,89°, G 15-19,5) AIP async ejecuta el histograma
  en 6,6-6,9 s y el paso de datos en 7,3-10,4 s; ESA con cuenta, 3277 s y 4489 s. Cifras y
  recomendación en `../validacion/esa_teselas_710.txt`.
- **AIP en la cadena (#726, 2026-12-11)**: el job no admite `FORMAT=json` (400) y se pide en CSV,
  que escribe `NULL` en los vacíos. `EXECUTIONDURATION` no cambia nada: la duración la pone la
  cola, `QUEUE=30s` (por defecto, 30 s), `5m` (300 s) o `2h` (7200 s); `10m` da 400. Bajar
  `/results/result` tarda ~60 s aunque sean 248 B: el servidor no cierra la conexión antes. Ese
  día, varias descargas llegaron vacías (200, 0 B) a los 60 s y una creación se colgó; el proxy
  reintenta la descarga en la siguiente pregunta. Medidas de la cadena en
  `../validacion/cadena_aip_726.txt`. El 2026-12-12, 0 de 4 jobs se bajaron (200 vacío o 504
  con 636 B de HTML), aun con `nrows` en el XML del job. Un paso de AIP que caduca saca a AIP
  de la cadena 6 h (ADR 0014, decisión del dueño). El 2026-12-20 (#772) AIP vuelve a entregar:
  las descargas bajan en ~5 s con cuerpo y M6, M7 y el núcleo de M13 acaban en DR4 en 19-53 s
  (`../validacion/cadena_aip_772.txt`). Desde #773, tras bajar un CSV de AIP el proxy lee el XML
  del job y compara las filas con su `<uws:parameter id="nrows">`: un CSV cortado justo en un fin
  de línea se reintenta como una descarga vacía. Sin XML legible o sin `nrows`, no hay recuento y el CSV pasa
  como antes.
- **Cruce DR3 → DR4 y borde del cono (#843, 2026-12-22 y 23)**: `gaiadr4.dr3_neighbourhood` con
  una lista `dr3_source_id IN (…)` da en AIP HTTP 500 con 500 `source_id` y 504 con 2 545. En ESA,
  por su asíncrono anónimo, 2 545 tardan 32 s y 10 000 tardan 76 s, de reloj y con la cola. En un
  cono, AIP deja pasar estrellas hasta unas 10⁻⁸ grados por fuera del radio y ESA no: el mismo
  `COUNT(*)` puede dar una más en AIP (`../validacion/banco_globular_843_dr4.tsv`, una columna por
  servidor).
- **AIP caído y relevo por ESA (#843, 2026-12-23)**: desde la 01:24, AIP contesta a toda consulta
  TAP con HTTP 503 `no available server`, o corta la respuesta en 0 bytes, mientras
  `/tap/availability` sigue diciendo que está disponible. ESA, por su asíncrono anónimo, sirve de
  relevo con celdas pequeñas: una de nivel 6 en NGC 6540 (1 294 065 filas, 99,7 MB) son 10 s de
  consulta y 43 s de reloj; una de 613 filas, 14 y 33 s. La de nivel 4 con el centro de NGC 6681
  abortó a los 60 s. ARI no dio ninguna celda de nivel 7 con `MAXREC` = 175 000 (`The read operation
  timed out`).

### Aviso para la migración: ARI se cuelga con `MAXREC` grande

Con la consulta de arriba, ARI responde en 1-2,5 s con `MAXREC` = 10 000, 50 000, 100 000, 150 000
o 175 000, y no responde en 45-90 s con 199 999 o 200 000 (tres intentos con 200 000). Sin `MAXREC`,
1,1-2,3 s. El User-Agent no influye. La sonda del proxy manda `MAXREC=GAIA_TECHO_FILAS` = 200 000
(`simulador_ocular/gaia_proxy.php:68` y `:254`): tal cual, ARI DR4 nunca respondería a la sonda.
Ticket #691: bajar `GAIA_TECHO_FILAS` a 175 000 (el techo entero, no solo el `MAXREC` de ARI,
porque el truncado se detecta con `filas >= GAIA_TECHO_FILAS`). El modo `repetir` de la
sonda ya no lo manda; por eso el 2 de diciembre ARI DR4 salía 0/5.

## 3. ¿Se conservan los `source_id`?

No siempre. DR4 trae la tabla de cruce `gaiadr4.dr3_neighbourhood` (en ESA y ARI; en AIP, ver §2.1), con
`source_id` (DR4), `dr3_source_id`, `angular_distance` (mas), `magnitude_difference` (mag),
`proper_motion_propagation` y `probable_match`.

Muestra en el núcleo de M13 (cono de 0,05°, `TOP 2000` filas de la tabla de cruce, ARI):
767 fuentes DR4; 431 tienen `probable_match = 1` con una de DR3, y de esas 313 (73 %) conservan
el mismo `source_id` y 118 lo cambian. Cualquier caché o fixture indexado por `source_id` de DR3
tiene que cruzar por `dr3_neighbourhood`, no suponer el mismo número. La muestra está truncada por
`TOP` y es un núcleo denso: el 73 % no vale como cifra general.

## 4. ¿SIMBAD trae `Gaia DR4 <id>`?

No. En el espejo de Harvard (`simbad.harvard.edu`, el de CDS daba 404),
`SELECT TOP 5 id FROM ident WHERE id LIKE 'Gaia DR4%'` devuelve 0 filas; 61 Cyg A solo tiene
`Gaia DR3` y `Gaia DR2`. La ficha de registro (#682) sigue leyendo `Gaia DR3 <id>` hasta que
SIMBAD los cargue.

## Cómo repetir (a partir del 2026-12-16)

1. ¿Responde CDS? `python3 -I scripts/sonda_respaldo_gaia_628.py repetir cds m13_05 5` (si no
   responde, para tras el primer timeout: 60 s).
2. Si responde: buscar su tabla DR4 en `TAP_SCHEMA.tables` (según ESA, columnas renombradas),
   añadirla a `PROV` en `scripts/sonda_respaldo_gaia_628.py` como `cds4` y repetir el paso 1 con `cds,cds4`.
3. SIMBAD: la consulta de la sección 4, ahora en `simbad.cds.unistra.fr`.
4. Actualizar las tablas de esta nota. #679 está completo cuando cada par proveedor × release
   tiene mediana de 5 o consta que ese proveedor no sirve esa release (hoy: ARI sin DR3; de GAVO falta la mediana de DR4).
