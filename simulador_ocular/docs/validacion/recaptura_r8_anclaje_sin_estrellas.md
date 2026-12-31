# Recaptura R8 del golden de difusos: el anclaje no cuenta las estrellas (#915)

> Recaptura R8 · `ps1AnclarACatalogo` y `ps1EscalaMezcla` miden la luz de la galaxia sin las
> estrellas que se quedan en la foto (ADR 0073) · 2026-12-31 · `node v24.16.0` · macOS x86_64, la
> misma máquina que fijó R7. Antes del cambio `test_golden_difusas.js` salía bit a bit.

Causa única: la suma con la que se reparte la magnitud V del catálogo. La foto, las estrellas, la
máscara, el relleno, el cielo y σ no cambian.

Invariante propio: `thetaIntArcmin`, `ancho`, `alto` y los NaN de `parche.datos` no cambian, y
`parche.datos` cambia en un solo factor por galaxia (`test_anclaje_estrellas.js`, parte C). La
columna max|Δ|/σ va vacía: la ley cambia a propósito, no es una equivalencia (nota
`recaptura-golden-difusas.md`). En su lugar va la razón de sumas, después / antes.

`difuso` sube algo más que `parche.datos` porque la escala de la mezcla con el perfil también
contaba las estrellas, y estas caen donde manda la foto.

El golden se monta sin `mlim`: toda fuente de Gaia dentro de la isofota de 25 cuenta como estrella
que se queda, hasta G 20. Es el caso peor. Lo que ve cada equipo está en
`anclaje_sin_estrellas_915.txt`. En M81 una de esas «estrellas» es su núcleo (G 15,19, a 5,2″ del
centro del catálogo): parte de su subida es luz de más, sin medir aquí. Se corrige en el #924.

| Objeto | Config | sha256 antes → después | Suma después / antes | NaN antes → después | Invariante |
|---|---|---|---|---|---|
| M51 | parche.datos | `c5455abd7737…` → `291eed1ae9a5…` | ×1,187 | 383334 → 383334 | θ_int idéntico, tamaño idéntico |
| M51 | 457.2 mm · 190× · SQM 21.2 | `2ac7bbe059ed…` → `c777416b6342…` | ×1,227 | 0 → 0 | cambia (escala) |
| M51 | 203 mm · 100× · SQM 20.5 | `c9e110cf741d…` → `d4cb780100d4…` | ×1,245 | 0 → 0 | cambia (escala) |
| M101 | parche.datos | `97caca1c1d77…` → `2845d5b34a66…` | ×1,605 | 560052 → 560052 | θ_int idéntico, tamaño idéntico |
| M101 | 457.2 mm · 190× · SQM 21.2 | `e0c9a0c37ac0…` → `2dfe3f2e55db…` | ×1,764 | 0 → 0 | cambia (escala) |
| M101 | 203 mm · 100× · SQM 20.5 | `7461d09572a2…` → `f0fa7dddeb74…` | ×1,816 | 0 → 0 | cambia (escala) |
| M104 | parche.datos | `23f171e059cf…` → `dfe9c1d42d45…` | ×1,170 | 89697 → 89697 | θ_int idéntico, tamaño idéntico |
| M104 | 457.2 mm · 190× · SQM 21.2 | `b563fcf40c6b…` → `95a5f6e50092…` | ×1,185 | 0 → 0 | cambia (escala) |
| M104 | 203 mm · 100× · SQM 20.5 | `17bd313fd42f…` → `04901bcde0c4…` | ×1,195 | 0 → 0 | cambia (escala) |
| M81 | parche.datos | `7b0ca37cf5d5…` → `0ded399f2587…` | ×1,453 | 156947 → 156947 | θ_int idéntico, tamaño idéntico |
| M81 | 457.2 mm · 190× · SQM 21.2 | `90ed128c2c2d…` → `36e29e573e4a…` | ×1,492 | 0 → 0 | cambia (escala) |
| M81 | 203 mm · 100× · SQM 20.5 | `e65783970902…` → `c23f142a358a…` | ×1,506 | 0 → 0 | cambia (escala) |

Salida de `node scripts/test_golden_difusas.js` antes de capturar: 12 fallos (los 4
`parche.datos` y los 8 `difuso`); `thetaIntArcmin` en verde en los cuatro objetos.
