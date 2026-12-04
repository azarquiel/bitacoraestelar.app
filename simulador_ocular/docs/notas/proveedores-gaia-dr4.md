# Proveedores TAP de Gaia DR4: tablas, columnas y latencia (#679)

Fechas: 2026-12-02 (día de la publicación de DR4: tablas, columnas, `source_id`, SIMBAD) y
2026-12-03 (latencias). Medido desde la máquina de desarrollo con `curl` (sin `MAXREC`, ver §2) y
consultas a `TAP_SCHEMA`. Ningún cambio de producción.

Fuente de quién sirve qué: [Gaia Partner Data Centres](https://www.cosmos.esa.int/web/gaia/data-access#PartnerDataCentres).

**Estado: parcial.** ESA, ARI y GAVO tienen todo. Falta CDS (VizieR y SIMBAD caídos el 2 y el 3 de
diciembre: timeout y 404). Repetir solo CDS a partir del **2026-12-16** (ver «Cómo repetir»).

## 1. Quién sirve DR4 y con qué tabla y columnas

| Proveedor | ¿DR4? | Tabla | RA / Dec | G | BP−RP |
|---|---|---|---|---|---|
| ESA (`gea.esac.esa.int/tap-server`) | Sí, completo | `gaiadr4.gaia_source` | `ra`, `dec` | `phot_g_mean_mag` | `bp_rp` (y `phot_bp_mean_mag`, `phot_rp_mean_mag`) |
| ARI (`gaia.ari.uni-heidelberg.de/tap`) | Sí, parcial (gaia_source, dr3_neighbourhood, vari, NSS…) | `gaiadr4.gaia_source` | `ra`, `dec` | `phot_g_mean_mag` | `bp_rp` |
| GAVO (`dc.zah.uni-heidelberg.de/tap`) | **No** (solo `rave.dr4`, que no es Gaia) | — | — | — | — |
| CDS (`tapvizier.cds.unistra.fr`) | Según ESA, parcial y con columnas renombradas; **no comprobado**: TAP y SIMBAD caídos todo el día (timeout / 404) | ? | ? | ? | ? |
| AIP (`gaia.aip.de/tap`, fuera del failover) | Según ESA, espejo completo; **no comprobado**: «max connections reached: 10» el 2 y «down for maintenance» el 3 | ? | ? | ? | ? |

Mismos nombres y unidades en ESA y ARI (comprobado en `TAP_SCHEMA.columns`): pasar de DR3 a DR4
en ESA/ARI es cambiar `gaiadr3` por `gaiadr4`. GAVO usa hoy `gaia.dr3lite`; su equivalente DR4
no existe aún.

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

### Aviso para la migración: ARI se cuelga con `MAXREC` grande

Con la consulta de arriba, ARI responde en 1-2,5 s con `MAXREC` = 10 000, 50 000, 100 000, 150 000
o 175 000, y no responde en 45-90 s con 199 999 o 200 000 (tres intentos con 200 000). Sin `MAXREC`,
1,1-2,3 s. El User-Agent no influye. La sonda del proxy manda `MAXREC=GAIA_TECHO_FILAS` = 200 000
(`simulador_ocular/gaia_proxy.php:68` y `:254`): tal cual, ARI DR4 nunca respondería a la sonda.
Ticket #691: bajar `GAIA_TECHO_FILAS` a 175 000 (el techo entero, no solo el `MAXREC` de ARI,
porque el truncado se detecta con `filas >= GAIA_TECHO_FILAS`). El modo `repetir` de la
sonda ya no lo manda; por eso el 2 de diciembre ARI DR4 salía 0/5.

## 3. ¿Se conservan los `source_id`?

No siempre. DR4 trae la tabla de cruce `gaiadr4.dr3_neighbourhood` (en ESA y ARI), con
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
   tiene mediana de 5 o consta que ese proveedor no sirve esa release (hoy: ARI sin DR3, GAVO sin DR4).
