# Recaptura R6 del golden de difusos: PSF en HWHM (#547)

> Recaptura R6 · `radioImagenEstelar` pasa a HWHM de Airy ⊕ HWHM del seeing (#547) ·
> 2026-12-01 · `node v24.16.0` · macOS x86_64. La línea base anterior se fijó con
> node v26.9.0, pero `main` (bf54427) la pasaba bit a bit en esta máquina en la
> batería del mismo día, así que la comparación vale.

Causa única: `ps1ThetaAdd` lee `2·radioImagenEstelar` como FWHM del telescopio, y
esa FWHM baja (2,090″ → 2,016″ a 457 mm; 2,432″ → 2,083″ a 200 mm; el golden usa 457,2 y 203 mm, ver
`ancla_thetasep_547.txt`). Menos borrón añadido al parche PS1 y nada más.

Invariante propio: `parche.datos` (la textura, antes de la PSF) y `thetaIntArcmin`
no cambian, y los NaN tampoco. La columna max|Δ|/σ va vacía: el cambio de la PSF
es a propósito y no es una equivalencia (nota `recaptura-golden-difusas.md`).

| Objeto | Config | sha256 antes → después | Δsuma / suma | NaN antes → después | Invariante |
|---|---|---|---|---|---|
| M51 | parche.datos | `7bac823ed25f…` → `7bac823ed25f…` | 0.00 % | 383316 → 383316 | idéntico |
| M51 | 457.2 mm · 190× · SQM 21.2 | `837b21d25d06…` → `26d8ff2cb2bb…` | 0.03 % | 0 → 0 | cambia (PSF) |
| M51 | 203 mm · 100× · SQM 20.5 | `8e24216228e7…` → `8adeb085e889…` | 0.64 % | 0 → 0 | cambia (PSF) |
| M101 | parche.datos | `994060d4963a…` → `994060d4963a…` | 0.00 % | 560048 → 560048 | idéntico |
| M101 | 457.2 mm · 190× · SQM 21.2 | `a1e50ee3dfb8…` → `d8381a4c8350…` | 0.15 % | 0 → 0 | cambia (PSF) |
| M101 | 203 mm · 100× · SQM 20.5 | `5e6bddc0b721…` → `34b7f0715263…` | 0.53 % | 0 → 0 | cambia (PSF) |
| M104 | parche.datos | `7311f8f80e08…` → `7311f8f80e08…` | 0.00 % | 89681 → 89681 | idéntico |
| M104 | 457.2 mm · 190× · SQM 21.2 | `59812c6f1bb5…` → `25803987c235…` | 0.01 % | 0 → 0 | cambia (PSF) |
| M104 | 203 mm · 100× · SQM 20.5 | `4aaab1d2cfc4…` → `3c7461286ab1…` | -0.58 % | 0 → 0 | cambia (PSF) |
| M81 | parche.datos | `e84525f51b93…` → `e84525f51b93…` | 0.00 % | 156929 → 156929 | idéntico |
| M81 | 457.2 mm · 190× · SQM 21.2 | `f96b3c1d7b1a…` → `b72facc096a5…` | 0.03 % | 0 → 0 | cambia (PSF) |
| M81 | 203 mm · 100× · SQM 20.5 | `b3ffd2d33a6c…` → `0a43a278d039…` | 0.32 % | 0 → 0 | cambia (PSF) |

Salida de `node scripts/test_golden_difusas.js` antes de capturar: 8 fallos, todos
en `difuso`; `parche.datos` y `thetaIntArcmin` en verde en los cuatro objetos.
