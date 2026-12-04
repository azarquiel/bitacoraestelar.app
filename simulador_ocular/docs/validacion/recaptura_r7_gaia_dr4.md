# Recaptura R7 del golden de difusos: Gaia DR4 (#681)

> Recaptura R7 · los CSV de Gaia del golden pasan de DR3 a DR4 (`gen_fixtures_gaia.js`,
> ESA `gaiadr4.gaia_source`) · 2026-12-04 · `node v24.16.0` · macOS x86_64, la misma
> máquina que fijó R6. Antes del cambio, la batería rápida (que incluye `test_golden_difusas.js`) pasaba en verde salvo los `ESPERADOS`, así que el golden salía bit a bit.

Causa única: el catálogo de estrellas que alimenta la máscara de `parche.datos`. La
consulta (G ≤ `PS1.mascaraProf`, radio 0,75·lado) no cambia. En los cuatro objetos del
golden el radio máximo de las fuentes es el mismo con DR3 y DR4 (M51 13,5′, M101 15,2′,
M104 10,4-10,5′, M81 15,1′), así que solo cambia la release.

Invariante propio: `thetaIntArcmin`, `ancho` y `alto` no cambian (salen del catálogo
de objetos, no de Gaia). La columna max|Δ|/σ va vacía: cambiar de catálogo cambia la
máscara a propósito, no es una equivalencia (nota `recaptura-golden-difusas.md`).
Lo que sí se juzga es el tamaño: |Δsuma/suma| ≤ 4,3·10⁻⁵ en todo, y los NaN de
`parche.datos` suben entre 4 y 18 píxeles de 4 194 304.

| Objeto | Config | sha256 antes → después | Δsuma / suma | NaN antes → después (relativo) | Invariante |
|---|---|---|---|---|---|
| M51 | parche.datos | `7bac823ed25f…` → `c5455abd7737…` | -5,6e-10 | 383316 → 383334 (4,7e-5) | θ_int y tamaño idénticos |
| M51 | 457.2 mm · 190× · SQM 21.2 | `26d8ff2cb2bb…` → `2ac7bbe059ed…` | 7,1e-6 | 0 → 0 | cambia (máscara) |
| M51 | 203 mm · 100× · SQM 20.5 | `8adeb085e889…` → `c9e110cf741d…` | 1,2e-5 | 0 → 0 | cambia (máscara) |
| M101 | parche.datos | `994060d4963a…` → `97caca1c1d77…` | -6,2e-11 | 560048 → 560052 (7,1e-6) | θ_int y tamaño idénticos |
| M101 | 457.2 mm · 190× · SQM 21.2 | `d8381a4c8350…` → `e0c9a0c37ac0…` | 2,3e-7 | 0 → 0 | cambia (máscara) |
| M101 | 203 mm · 100× · SQM 20.5 | `34b7f0715263…` → `7461d09572a2…` | 3,6e-7 | 0 → 0 | cambia (máscara) |
| M104 | parche.datos | `7311f8f80e08…` → `23f171e059cf…` | 3,4e-9 | 89681 → 89697 (1,8e-4) | θ_int y tamaño idénticos |
| M104 | 457.2 mm · 190× · SQM 21.2 | `25803987c235…` → `b563fcf40c6b…` | -3,8e-5 | 0 → 0 | cambia (máscara) |
| M104 | 203 mm · 100× · SQM 20.5 | `3c7461286ab1…` → `17bd313fd42f…` | -4,3e-5 | 0 → 0 | cambia (máscara) |
| M81 | parche.datos | `e84525f51b93…` → `7b0ca37cf5d5…` | -4,3e-10 | 156929 → 156947 (1,1e-4) | θ_int y tamaño idénticos |
| M81 | 457.2 mm · 190× · SQM 21.2 | `b72facc096a5…` → `90ed128c2c2d…` | -5,4e-6 | 0 → 0 | cambia (máscara) |
| M81 | 203 mm · 100× · SQM 20.5 | `0a43a278d039…` → `e65783970902…` | -5,5e-6 | 0 → 0 | cambia (máscara) |

Salida de `node scripts/test_golden_difusas.js` antes de capturar: 12 fallos (los 4
`parche.datos` y los 8 `difuso`); `thetaIntArcmin` en verde en los cuatro objetos.

## Fuentes por CSV (DR3 → DR4)

Los otros nueve CSV no los hashea el golden; sus tests (`test_ps1_nan_ausencia`,
`test_nebulosa_planetaria`, `test_resto_supernova`, `test_nebulosas_emision_reflexion`,
`test_costura_parches`) siguen en verde sin tocar ninguna línea base.

| CSV | DR3 | DR4 | Radio máx. DR3 → DR4 |
|---|---|---|---|
| M51 (NGC 5194) | 337 | 365 | 13,5′ → 13,5′ |
| M101 (NGC 5457) | 458 | 451 | 15,3′ → 15,2′ |
| M104 (NGC 4594) | 293 | 297 | 10,4′ → 10,5′ |
| M81 (NGC 3031) | 609 | 629 | 15,1′ → 15,1′ |
| NGC 205 | 1 652 | 1 651 | 15,1′ → 15,1′ |
| NGC 1952 | 1 216 | 1 219 | 7,9′ → 7,9′ |
| NGC 2068 | 575 | 584 | 16,9′ → 17,0′ |
| NGC 6720 | 72 | 70 | 1,8′ → 1,8′ |
| NGC 7008 | 212 | 211 | 2,0′ → 2,0′ |
| NGC 2023 | 31 | 35 | 6,6′ → 6,7′ |
| Abell 12 | 28 | 30 | 1,1′ → 1,1′ |
| NGC 6888 | 10 087 | 22 156 | **10,1′ → 15,3′** |
| NGC 7635 | 2 175 | 5 317 | **7,8′ → 11,8′** |

NGC 6888 y NGC 7635 no crecen por DR4: sus CSV de DR3 se generaron con un lado de
textura anterior (ADR 0034) y nadie los regeneró. Con `--forzar` salen con el radio
de hoy. Fuera del golden, así que no rompen la regla de una causa por recaptura.
