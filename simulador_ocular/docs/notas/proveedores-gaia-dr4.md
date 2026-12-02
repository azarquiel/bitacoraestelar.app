# Proveedores TAP de Gaia DR4: tablas, columnas y latencia (#679)

Fecha: 2026-12-02, día de la publicación de DR4. Medido desde la máquina de desarrollo con
`python3 -I scripts/sonda_respaldo_gaia_628.py repetir gavo,ari,ari4,esa,esa4,cds m13_05 5`
(misma consulta que la sonda del proxy, plazo de 60 s como el proxy) y consultas a `TAP_SCHEMA`.
Ningún cambio de producción.

Fuente de quién sirve qué: [Gaia Partner Data Centres](https://www.cosmos.esa.int/web/gaia/data-access#PartnerDataCentres).

**Estado: parcial.** Las latencias del día del release no valen para decidir: ESA rechaza por cola
llena (429), ARI agota el plazo y CDS no responde. Repetir el criterio 2 a partir del **2026-12-16**
con el mismo comando (ver «Cómo repetir»).

## 1. Quién sirve DR4 y con qué tabla y columnas

| Proveedor | ¿DR4? | Tabla | RA / Dec | G | BP−RP |
|---|---|---|---|---|---|
| ESA (`gea.esac.esa.int/tap-server`) | Sí, completo | `gaiadr4.gaia_source` | `ra`, `dec` | `phot_g_mean_mag` | `bp_rp` (y `phot_bp_mean_mag`, `phot_rp_mean_mag`) |
| ARI (`gaia.ari.uni-heidelberg.de/tap`) | Sí, parcial (gaia_source, dr3_neighbourhood, vari, NSS…) | `gaiadr4.gaia_source` | `ra`, `dec` | `phot_g_mean_mag` | `bp_rp` |
| GAVO (`dc.zah.uni-heidelberg.de/tap`) | **No** (solo `rave.dr4`, que no es Gaia) | — | — | — | — |
| CDS (`tapvizier.cds.unistra.fr`) | Según ESA, parcial y con columnas renombradas; **no comprobado**: TAP y SIMBAD caídos todo el día (timeout / 404) | ? | ? | ? | ? |
| AIP (`gaia.aip.de/tap`, fuera del failover) | Según ESA, espejo completo; **no comprobado**: «max connections reached: 10» | ? | ? | ? | ? |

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

Campo `m13_05` = (250,4235°, 36,4613°, r = 0,5°, G ≤ 18). Mediana sobre las respuestas válidas.

| Proveedor | Release | Válidas | Mediana (s) | Filas | Fallos |
|---|---|---|---|---|---|
| GAVO | DR3 | 5/5 | 2,63 | 8 368 | — |
| ESA | DR3 | 2/5 | — (20,1 y 33,0) | 8 368 | 3 × 429 cola llena |
| ESA | DR4 | 1/5 | — (12,1) | **9 644** | 4 × 429 cola llena |
| ARI | DR3 | 0/5 | — | — | tabla retirada |
| ARI | DR4 | 0/5 | — | — | 5 × timeout a 60 s |
| CDS | DR3 | 0/5 | — | — | 5 × timeout a 60 s |
| CDS | DR4 | — | — | — | no comprobado |
| GAVO | DR4 | — | — | — | no lo sirve |

Lectura: solo GAVO DR3 tiene mediana. Con menos de 3 respuestas válidas no se da mediana, solo los
tiempos sueltos (ESA, con la cola saturada). Fuera de la latencia: en el mismo cono, DR4 trae 9 644 estrellas frente a 8 368 de DR3
(+15 %). Es un único campo y sin control de calidad; la medida de verdad es la de #680.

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

1. `python3 -I scripts/sonda_respaldo_gaia_628.py repetir gavo,ari4,esa,esa4,cds m13_05 5`
2. Si CDS o GAVO publican DR4: buscar la tabla en su `TAP_SCHEMA.tables`, añadirla a `PROV` en
   `scripts/sonda_respaldo_gaia_628.py` (como `ari4`/`esa4`) y repetir el paso 1.
3. SIMBAD: la consulta de la sección 4.
4. Actualizar las tablas de esta nota. #679 está completo cuando cada par proveedor × release
   tiene mediana de 5 o consta que ese proveedor no sirve esa release (hoy: ARI sin DR3, GAVO sin DR4).
