Fecha: 2026-12-24
Estado: medido (cumple todos los listones en los 20 objetos de la reserva), pendiente del juicio del dueño en producción; enmienda post hoc del 30-12-2026 sobre la procedencia del 0,01, sin cambiar la ley
Ticket #856. Toca producción: `resources/js/bitacora-gaia-render.js`, `resources/js/bitacora-ps1.js`.
Enmienda a: `0059-el-difuso-con-mascara-se-pinta-como-luminancia.md` (cómo se pinta el parche de PS1) y sustituye las propuestas no adoptadas de `0067-preregistro-parche-conserva-contraste-en-pantalla.md` y `0068-preregistro-parche-sin-sombra-del-realce.md`
Nota (2026-12-30): la deuda #857 que cita este ADR está cerrada. Las dos leyes se quedan, con el criterio de `0072-el-reflejo-solo-se-compensa-donde-la-pantalla-de-la-norma-lo-pide.md`; el realce sigue en #899 y el borrado de estrellas y nudos en nebulosas, en #898.

# 0069 · Prerregistro: el parche de PS1 conserva el contraste, y lo que no cabe en la pantalla se comprime

El parche es la imagen de Pan-STARRS con la que el simulador pinta una galaxia o una nebulosa. Salvo que se
diga otra cosa, las cifras son a SQM 21 y T 0,9, y «D» es la apertura en milímetros. Los ficheros acabados en
`_0069` están en `simulador_ocular/docs/validacion/856/`, y `ordenes_0069.txt` da la orden de cada uno.

## Lo que decide el dueño

Si la ley cumple en la reserva, adoptarla es aceptar esto:

- **La mejora está al cerrar la pupila, no a 5 mm.** En los 31 objetos ya vistos, a D 200 y D 400 y sin luz difusa
  debajo, el disco (brillo medio entre 1′ y 3′ del centro, que los más compactos no tienen) se multiplica por 3,3 de
  mediana a 2 mm y por 11 a 1 mm. A 5 mm sube un 12 % de mediana y no baja en ninguno.
- **A 5 mm el núcleo se apaga** en 44 de 62 celdas: un 5 % de mediana y un 22 % la peor (NGC 4486 a D 400). En
  NGC 5194 pasa de 229 a 188 DN. Es el precio de no quemar los objetos compactos, que es donde falló el 0068.
- **Algunos compactos se apagan enteros a 5 mm.** El brillo medio de lo visible baja en 8 de 62 celdas, un 11 %
  la peor (NGC 6720 a D 200, de 95 a 85 DN). A 2 y 1 mm no baja en ninguna.
- **Con niebla o velo debajo, a 5 mm todo se ve más apagado que hoy.** Con luz difusa de 0,2 veces el cielo, el disco
  baja en 47 de 62 celdas (mediana de las 49 que lo tienen, 0,78) y el brillo medio en 61 (mediana, 0,91). A 2 y
  1 mm no baja en ninguna. Parte de lo que se pierde no era del objeto: hoy el parche realza también la luz que tiene
  debajo, solo dentro de su huella, y de ahí sale su borde de 4 DN. En NGC 5194 a D 200 el disco pasa de 10,72 a
  9,39 DN con luz debajo, y de 8,51 a 9,59 sin ella. También se enseña menos objeto: cobertura y área bajan en 58 de
  62 celdas (mediana, 0,75 en las dos); la peor es NGC 7635 a D 200, de 225 a 98 píxeles. El listón de signo no mira las
  celdas con luz debajo.
- **Con cielo claro y pupila grande todo se ve más apagado que hoy.** NGC 5194 a D 200, de hoy a esta ley:

  | SQM | Pupila | disco | núcleo | cobertura | medio |
  |---|---|---|---|---|---|
  | 19,5 | 5 mm | 3,91 → 2,74 | 228 → 161 | 0,61 → 0,51 | 10,38 → 7,15 |
  | 19,5 | 2 mm | 0,89 → 1,38 | 90 → 105 | 0,33 → 0,43 | 4,15 → 5,97 |
  | 19,5 | 1 mm | 0,18 → 0,94 | 36 → 86 | 0,17 → 0,46 | 1,90 → 7,02 |
  | 18 | 5 mm | 0,95 → 0,57 | 229 → 162 | 0,42 → 0,28 | 7,03 → 3,80 |
  | 18 | 2 mm | 0,15 → 0,12 | 93 → 81 | 0,40 → 0,34 | 3,75 → 2,88 |
  | 18 | 1 mm | 0,04 → 0,06 | 40 → 51 | 0,22 → 0,30 | 2,43 → 3,65 |

  Hoy el contraste de la imagen se multiplica por 2 a cualquier pupila (`realceMax`). Esta ley solo repone lo
  que se come el reflejo de la pantalla, y con cielo claro el reflejo se come poco. La ley pinta la luz débil por
  debajo de hoy desde 5,9 mm de pupila a SQM 21, 3,7 a SQM 20, 2,9 a SQM 19,5 y 1,5 a SQM 18
  (`formula_reserva_0069.txt`).
- **En una sala a oscuras la ley exagera el contraste**: 2,4 veces a 5 mm, 9,6 a 2 mm y 35 a 1 mm, contando una
  pantalla sin ningún reflejo. La de hoy lo exagera 2 veces a cualquier pupila. La ley supone el reflejo del 1 %
  con el que se define sRGB.
- **Un objeto que no se vio también se enseña más.** NGC 891 a D 200 y SQM 21,0, anotada «no vista», pasa de 176
  a 3111 píxeles enseñados, de 6722 que H2c da por visibles. Que H2c la dé por visible no lo decide esta ley.
- **Las estrellas que caen sobre la imagen salen más blancas al cerrar la pupila.** Las que el telescopio
  alcanza dentro del objeto las pinta la propia imagen, y las demás la tienen debajo.
  En NGC 6888 el pico medio pasa de 160 a 197 DN a 2 mm y de 92 a 199 a 1 mm (`estrellas_ley_0069.txt`).
- **Los huecos que deja quitar una estrella se notan más.** El simulador borra de la imagen las estrellas que el
  telescopio no alcanza y rellena su disco con un valor plano. En NGC 6720 a D 200, la de G 15,56 de
  `scripts/fixtures/gaia/gaia_ngc6720.csv` cae en el borde del anillo y deja un disco más oscuro que lo que lo rodea.
  Hoy está en los mismos píxeles: a 2 mm ya se ve, y a 1 mm pasa casi inadvertido porque el anillo sale muy apagado.
  Con esta ley se ve a 2 y a 1 mm. Ningún listón de los de abajo lo mide.
  En cinco planetarias de la reserva pasa por dentro del objeto («Resultado»).
- **Con una imagen en la vista, el realce de detalle deja de oscurecer en toda la vista**, no solo junto a la imagen.
  El ticket pide que globulares, niebla, velo y placas no cambien, y el código solo lo garantiza cuando no hay ninguna
  imagen en la vista. En M13, lo medido no pasa de 0,1 DN («Alcance»).
- **Lo flojo de dentro de un objeto se nota más.** El umbral no se juzga píxel a píxel: vale el brillo del píxel o el
  medio de los 25″ que lo rodean, el que sea mayor (`ps1SoporteLocal`). Eso no cambia. Pero un píxel que por sí solo no
  llegaría al umbral apenas se distinguía a 1 mm, y ahora sí. El listón de falsos no lo mira: da por visible todo lo
  que esa regla deja pintar.
- **El listón de «lo visible se sigue viendo» (L1) mira menos que el del 0067 y el 0068.** Aquellos contaban todo lo que
  H2c da por visible. Este cuenta solo los píxeles con contraste suficiente para que la pantalla los pueda enseñar: a
  5 mm, el 69 % de los visibles de mediana (del 36 al 100 %). Con la regla de antes esta ley no cumpliría en NGC 1360
  por el camino por el que entra la reserva: da 0,66 a D 200 y 0,68 a D 400, y se pedía 0,70.
- **Choca con dos listones del 0059**, que él dio por cumplidos en 16 de 16 parejas. A D 200, de hoy a esta ley:

  | Objeto | L1: disco a 1 mm entre disco a 5 mm (pide ≤ 0,30) | L2: disco a 5 mm entre el de antes de #786 (pide ≥ 0,90) |
  |---|---|---|
  | NGC 5194 | 0,05 → 0,67 | 0,76 → 0,85 |
  | NGC 3031 | 0,07 → 0,72 | 0,80 → 0,89 |
  | NGC 5457 | 0,04 → 0,50 | 0,72 → 0,82 |
  | NGC 4594 | 0,07 → 0,67 | 0,79 → 0,88 |
  | NGC 1952 | 0,07 → 0,70 | 0,79 → 0,89 |
  | NGC 2068 | 0,03 → 0,48 | 0,68 → 0,79 |
  | NGC 6888 | 0,16 → 0,81 | 0,87 → 0,90 |
  | NGC 7635 | 0,17 → 0,90 | 0,93 → 0,95 |

  El de antes de #786 está en `antes.txt`; los otros dos, en `deriv_d200_hoy_0069.txt` y `deriv_d200_ley_0069.txt`.
  Su L1 pedía justo lo que aquí se corrige: que la galaxia se hunda en pantalla al cerrar la pupila. Su L2 tampoco
  se cumple hoy: el 0059 lo midió con un arnés que pintaba el parche sin su techo de contraste.
- **Se eligió con los datos a la vista.** Son dieciséis leyes comparadas entre los tres ADR, y todos los umbrales
  de abajo se fijaron con objetos ya pintados. También es posterior al dato la forma de contar L1 (ver
  «Listones»). Por eso la reserva es nueva. Aceptar umbrales post-hoc es decisión del dueño.

## Contexto

En el ocular, el contraste de un objeto extenso con el cielo no depende de la pupila de salida: al cerrarla se
oscurecen los dos por igual. En la pantalla sí depende, porque el reflejo se suma a todo. Con la ley de hoy, la
fracción del contraste real x que llega al ojo es

    2 · Lb / (Lb + 0,01)          Lb = luz del cielo en el lienzo, con el blanco en 1

y vale 0,84 a 5 mm (Lb 0,0073), 0,21 a 2 mm (0,0012) y 0,06 a 1 mm (0,0003). Por eso la galaxia se apaga.

- El **0067** sumó el reflejo. Cumplió en lo que medía el contraste y dejó una sombra junto a NGC 6720: la ponía
  el realce de detalle (`adaptacionLocal`), que resta luz al lado de algo brillante.
- El **0068** quitó el realce de la imagen y, en el resto de la vista, su lado oscuro. Cumplió todo en 14 objetos
  menos el quemado de NGC 6543: 3,3 % de los píxeles a D 200 y 7,1 % a D 400, con el tope en el 2 %. La causa es
  el término del reflejo, 0,01·x, que crece sin límite: con x = 55 ya está en 250 DN a 5 mm.
- El 0068 termina diciendo que comprimir ese exceso es cambiar la ley, y que pide prerregistro y reserva nuevos.
  Este es ese prerregistro.

## Decisión (prerregistro)

Con Fp el flujo del parche, F el resto del difuso y `blanco` el blanco del lienzo:

    x    = Fp / Fcielo
    base = (Fcielo + F) · dim · T / blanco
    L    = base + enHueco(x · (Lb + 0,01), 1 − base)

    enHueco(luz, hueco) = luz · hueco / (hueco + luz)

- **Con poca luz**, `enHueco` deja la luz como está y al ojo llega el contraste real, a cualquier pupila.
- **Con mucha**, se acerca al blanco sin llegar. Es la ecuación 3 de Reinhard et al. 2002 (Photographic Tone
  Reproduction for Digital Images, DOI 10.1145/566654.566575), L/(1 + L), tomando como unidad el hueco que queda
  hasta el blanco. Con ella, y con el realce máximo encima, 250 DN piden x = 218 a 5 mm, 328 a 2 mm y 354 a 1 mm;
  la del 0068, que no realzaba la imagen, llegaba con 55, 86 y 93.
- **0,01** es el «Encoding Viewing Flare» de sRGB, 1,0 % (https://www.w3.org/Graphics/Color/sRGB.html). La norma
  IEC 61966-2-1 no se ha leído.
- **El realce de detalle**, en una vista con parche, solo aclara. Lo que añade sobre el parche pasa por la misma
  compresión, en el hueco que queda hasta 255 DN. Sin parche en la vista es el de siempre.
- **Canal propio.** La luz del parche va en `cielo.difusoParche`, aparte del resto del difuso. Globular, niebla y
  velo siguen con sus leyes. H2c (`ps1Opacidad`, K = 2,0) y el anclaje al catálogo no se tocan.

Son dos cambios, la expresión y el realce, y se miden también por separado (ADR 0007,
`0007-una-sola-capa-fisica-por-investigacion.md`). «Solo el realce» es la ley de hoy con el realce nuevo: deja L1
y la costura como están y quema NGC 6543 a D 400 (7,4 %). Hacen falta los dos.

### Por qué esta curva

Diez maneras de comprimir, a SQM 22, donde más se quema. Las medianas son de diez objetos ya vistos
(NGC 5194, NGC 3031, NGC 4594, NGC 6720, NGC 7008, NGC 7026, NGC 6543, NGC 3310, NGC 4374 y NGC 4486) a D 200 y
D 400 y 5 mm de pupila, y se comparan con la ley de hoy:

| Ley | núcleo a 5 mm, mediana / mínimo | brillo medio a 5 mm, mediana / mínimo | baja el medio | L3, D 200 (peor) | L3, D 400 (peor) |
|---|---|---|---|---|---|
| `simple` | 0,83 / 0,74 | 1,25 / 0,89 | 5 de 20 | 10/10 (0,0 %) | 10/10 (0,0 %) |
| `expo` | 0,93 / 0,83 | 1,29 / 0,96 | 1 de 20 | 10/10 (1,4 %) | 10/10 (1,3 %) |
| `cuadr` | 0,95 / 0,87 | 1,32 / 1,01 | 0 de 20 | 10/10 (1,1 %) | 10/10 (1,3 %) |
| `refl` | 0,93 / 0,81 | 1,28 / 0,95 | 3 de 20 | 10/10 (0,0 %) | 10/10 (1,8 %) |
| `cabe` | 1,00 / 0,83 | 1,28 / 0,95 | 3 de 20 | 10/10 (1,2 %) | 10/10 (0,4 %) |
| `p3` | 0,99 / 0,91 | 1,33 / 1,04 | 0 de 20 | 8/10 (4,8 %) | 9/10 (5,3 %) |
| `tanh` | 0,99 / 0,90 | 1,32 / 1,03 | 0 de 20 | 8/10 (4,8 %) | 9/10 (5,3 %) |
| `expo+` | 1,00 / 0,97 | 1,52 / 1,20 | 0 de 20 | 7/10 (15,5 %) | 8/10 (17,0 %) |
| `cuadr+` | 1,00 / 0,99 | 1,57 / 1,24 | 0 de 20 | 6/10 (24,4 %) | 7/10 (18,5 %) |
| `plano` | 1,00 / 1,00 | 1,34 / 1,06 | 0 de 20 | 7/10 (23,7 %) | 7/10 (18,5 %) |
| `simple+` | 0,94 / 0,88 | 1,47 / 1,10 | 0 de 20 | 10/10 (0,7 %) | 10/10 (0,8 %) |
| `hoy` | 1,00 / 1,00 | 1,00 / 1,00 | 0 de 20 | 9/10 (4,9 %) | 9/10 (17,7 %) |

- `p3`, `tanh`, `expo+`, `cuadr+` y la del 0068 (`plano`) queman más del 2 % de algún objeto.
- De las que cumplen, `simple+` es la que da más brillo medio. Solo ella y `cuadr` no lo bajan de hoy en ninguna
  celda, y `cuadr` quema más: 1,1 y 1,3 % a D 200 y D 400, frente a 0,7 y 0,8 %.
- El «+» dice que el realce sigue aclarando la imagen, comprimido por la misma curva. Las fórmulas de las diez
  están en la cabecera de `scripts/spike_856_casos.js`.

## Lo ya medido

Nada de esto prueba la ley: la eligió. «Celdas limpias» son las que no tienen ni sombra ni falsos.

| Conjunto | D | Ley | L1, contraste | L1, 1 / 2 / 3 / 4 DN | L3 (peor) | Costura (peor) | Celdas limpias |
|---|---|---|---|---|---|---|---|
| Derivación (8) | 200 | hoy | 0/8 | 2/8 · 0/8 · 0/8 · 0/8 | 7/7 (0,8 % NGC 6888) | 16/24 (4,02 DN, NGC 3031 a 5 mm) | 37/48 |
| Derivación (8) | 200 | solo el realce | 0/8 | 2/8 · 0/8 · 0/8 · 0/8 | 7/7 (0,5 % NGC 6888) | 16/24 (4,00 DN, NGC 5194 a 5 mm) | 42/48 |
| Derivación (8) | 200 | **esta ley** | 8/8 | 8/8 · 8/8 · 8/8 · 8/8 | 7/7 (0,4 % NGC 6888) | 24/24 (0,06 DN, NGC 1952 a 1 mm) | 48/48 |
| Derivación (8) | 400 | hoy | 0/8 | 2/8 · 0/8 · 0/8 · 0/8 | 7/7 (0,5 % NGC 6888) | 16/24 (3,08 DN, NGC 5194 a 5 mm) | 31/48 |
| Derivación (8) | 400 | solo el realce | 0/8 | 2/8 · 0/8 · 0/8 · 0/8 | 7/7 (0,4 % NGC 6888) | 16/24 (3,00 DN, NGC 5194 a 5 mm) | 40/48 |
| Derivación (8) | 400 | **esta ley** | 8/8 | 8/8 · 8/8 · 8/8 · 8/8 | 7/7 (0,7 % NGC 6888) | 24/24 (0,08 DN, NGC 1952 a 1 mm) | 48/48 |
| Reserva del 0067 (9) | 200 | hoy | 1/8 | 4/8 · 1/8 · 1/8 · 1/8 | 8/9 (3,9 % NGC 6720) | 17/26 (4,00 DN, NGC 6720 a 5 mm) | 51/54 |
| Reserva del 0067 (9) | 200 | solo el realce | 1/8 | 4/8 · 1/8 · 1/8 · 1/8 | 9/9 (0,0 % NGC 6720) | 17/26 (4,00 DN, NGC 6720 a 5 mm) | 52/54 |
| Reserva del 0067 (9) | 200 | **esta ley** | 8/8 | 8/8 · 8/8 · 8/8 · 8/8 | 9/9 (0,0 % NGC 6720) | 25/25 (0,23 DN, NGC 7008 a 2 mm) | 54/54 |
| Reserva del 0067 (9) | 400 | hoy | 1/9 | 4/9 · 1/9 · 1/9 · 1/9 | 9/9 (1,8 % NGC 6720) | 18/27 (5,62 DN, NGC 6720 a 5 mm) | 37/54 |
| Reserva del 0067 (9) | 400 | solo el realce | 1/9 | 4/9 · 1/9 · 1/9 · 1/9 | 9/9 (0,3 % NGC 7008) | 18/27 (3,00 DN, NGC 6720 a 5 mm) | 49/54 |
| Reserva del 0067 (9) | 400 | **esta ley** | 9/9 | 9/9 · 9/9 · 9/9 · 9/9 | 9/9 (0,0 % NGC 6720) | 27/27 (0,24 DN, Abell 12 a 1 mm) | 54/54 |
| Reserva del 0068 (14) | 200 | hoy | 0/13 | 4/13 · 1/13 · 0/13 · 0/13 | 14/14 (1,6 % NGC 3310) | 25/41 (4,24 DN, NGC 6853 a 5 mm) | 79/84 |
| Reserva del 0068 (14) | 200 | solo el realce | 0/13 | 4/13 · 1/13 · 0/13 · 0/13 | 14/14 (0,2 % NGC 4374) | 25/41 (4,00 DN, NGC 6543 a 5 mm) | 82/84 |
| Reserva del 0068 (14) | 200 | **esta ley** | 13/13 | 13/13 · 13/13 · 13/13 · 13/13 | 14/14 (0,1 % NGC 1360) | 41/41 (0,45 DN, NGC 3587 a 2 mm) | 84/84 |
| Reserva del 0068 (14) | 400 | hoy | 0/14 | 6/14 · 2/14 · 0/14 · 0/14 | 13/14 (20,4 % NGC 6543) | 28/41 (4,81 DN, NGC 6543 a 5 mm) | 76/84 |
| Reserva del 0068 (14) | 400 | solo el realce | 0/14 | 6/14 · 2/14 · 0/14 · 0/14 | 13/14 (7,4 % NGC 6543) | 28/41 (3,00 DN, NGC 6543 a 5 mm) | 80/84 |
| Reserva del 0068 (14) | 400 | **esta ley** | 14/14 | 14/14 · 14/14 · 14/14 · 14/14 | 14/14 (0,1 % NGC 1360) | 40/40 (0,17 DN, NGC 6543 a 1 mm) | 84/84 |

El conjunto de derivación, objeto a objeto, a D 200. Cada casilla es 5 / 2 / 1 mm:

| Objeto | disco hoy | disco ley | núcleo hoy | núcleo ley | cobertura hoy | cobertura ley |
|---|---|---|---|---|---|---|
| NGC 5194 | 8,51 / 2,38 / 0,46 | 9,59 / 8,61 / 6,38 | 229 / 90 / 35 | 188 / 161 / 145 | 0,71 / 0,41 / 0,14 | 0,73 / 0,71 / 0,71 |
| NGC 3031 | 12,74 / 4,08 / 0,91 | 14,19 / 12,88 / 10,24 | 255 / 127 / 56 | 216 / 193 / 179 | 0,63 / 0,42 / 0,26 | 0,66 / 0,68 / 0,74 |
| NGC 5457 | 5,37 / 1,20 / 0,21 | 6,12 / 4,68 / 3,07 | 184 / 72 / 28 | 165 / 138 / 129 | 0,52 / 0,25 / 0,07 | 0,54 / 0,55 / 0,59 |
| NGC 4594 | 5,50 / 1,59 / 0,36 | 6,13 / 5,35 / 4,10 | 255 / 137 / 63 | 221 / 201 / 190 | 0,72 / 0,51 / 0,29 | 0,75 / 0,76 / 0,78 |
| NGC 1952 | 9,26 / 2,86 / 0,63 | 10,35 / 9,12 / 7,29 | 112 / 37 / 15 | 112 / 85 / 77 | 0,78 / 0,57 / 0,30 | 0,79 / 0,81 / 0,83 |
| NGC 2068 | 2,54 / 0,52 / 0,07 | 2,92 / 2,27 / 1,40 | 65 / 18 / 4 | 69 / 43 / 34 | 0,73 / 0,33 / 0,10 | 0,76 / 0,72 / 0,68 |
| NGC 6888 | 1,41 / 0,52 / 0,22 | 1,47 / 1,29 / 1,19 | 255 / 255 / 255 | 255 / 254 / 254 | 0,51 / 0,24 / 0,10 | 0,53 / 0,48 / 0,44 |
| NGC 7635 | 0,76 / 0,35 / 0,13 | 0,78 / 0,77 / 0,70 | 21 / 4 / 1 | 21 / 4 / 1 | 0,40 / 0,17 / 0,10 | 0,43 / 0,38 / 0,41 |

- **Compactos** (NGC 7026, NGC 6543, NGC 6720, Abell 12, NGC 7008 y NGC 3310), a D 100, 150, 200, 250, 300 y 400 y
  pupilas de 6 a 1 mm (de `compactos_d100_ley_0069.txt` a `compactos_d400_ley_0069.txt`): se cumple todo; L3 llega al
  0,4 % (NGC 6543 a D 400) y la costura a 1,00 DN.
- **Cielo oscuro**, SQM 22 (`sqm22_d200_ley_0069.txt`, `sqm22_d400_ley_0069.txt`): se cumple todo; L3 llega al 0,8 %.
  La de hoy quema el 17,7 % de NGC 6543.
- **La r de todo lo que H2c da por visible**, que es la que juzgaban el 0067 y el 0068, se imprime y no se juzga. Con
  esta ley la menor es 0,74 (NGC 891 a D 400); con la de hoy va de 0,13 a 0,47 en la derivación. **Con aquella regla
  esta ley no cumpliría siempre**: por el respaldo HiPS, NGC 1360 da 0,66 a D 200 y 0,68 a D 400; a SQM 19,5,
  NGC 6888 da 0,65; a SQM 18, NGC 1952 da 0,38 y NGC 6888 0,60.

### La celda de arranque

El simulador arranca con un Newton de 200 mm y f 1200 a 39×, 5,17 mm de pupila y T 0,7:

| Objeto | disco: hoy / solo realce / ley | núcleo | medio | cobertura |
|---|---|---|---|---|
| NGC 5194 | 8,14 / 8,12 / 10,00 | 206 / 188 / 183 | 13,27 / 13,09 / 15,61 | 0,65 / 0,65 / 0,70 |
| NGC 3031 | 12,06 / 12,06 / 14,56 | 255 / 237 / 213 | 16,02 / 15,72 / 17,92 | 0,58 / 0,58 / 0,62 |
| NGC 5457 | 5,25 / 5,22 / 6,48 | 169 / 159 / 161 | 7,23 / 7,16 / 8,79 | 0,47 / 0,47 / 0,51 |
| NGC 4594 | 5,16 / 5,14 / 6,26 | 255 / 244 / 219 | 20,46 / 19,99 / 22,81 | 0,67 / 0,67 / 0,71 |
| NGC 1952 | 8,77 / 8,76 / 10,65 | 103 / 101 / 110 | 19,16 / 19,07 / 22,67 | 0,74 / 0,74 / 0,76 |
| NGC 2068 | 2,42 / 2,42 / 3,05 | 59 / 59 / 67 | 9,73 / 9,69 / 11,91 | 0,66 / 0,66 / 0,71 |
| NGC 6888 | 1,29 / 1,27 / 1,47 | 255 / 255 / 255 | 11,47 / 11,17 / 12,70 | 0,47 / 0,47 / 0,51 |
| NGC 7635 | 0,84 / 0,81 / 0,88 | 18 / 18 / 18 | 9,06 / 8,71 / 9,66 | 0,35 / 0,35 / 0,40 |

### Los que tienen estrella central

En la reserva hay planetarias compactas cuya estrella central da buena parte de la luz. Con la que les pone el catálogo
del simulador, 0,83 veces la del objeto en
NGC 6826 y 0,36 en NGC 2392 (`formula_reserva_0069.txt`). Los conjuntos ya vistos no cubrían ese caso. NGC 6888 y
NGC 2023 tienen una estrella así (0,94 y 1,00 veces), pero son extensos; de los compactos, el que más llega a 0,12
(NGC 6543). Por eso se pintaron seis más, `central69`, que no son reserva: planetarias de V ≤ 12 y r_e ≤ 16″, solas en
su campo, con una estrella a menos de 0,1′ del centro que da entre 0,1 y 1 veces la luz del objeto.

| Conjunto | D | Ley | L1, contraste | L1, 1 / 2 / 3 / 4 DN | L3 (peor) | Costura (peor) | Celdas limpias |
|---|---|---|---|---|---|---|---|
| Estrella central (6) | 200 | hoy | 0/0 | 0/0 · 0/0 · 0/0 · 0/0 | 6/6 (1,0 % M 1-77) | 12/16 (5,00 DN, IC 4593 a 5 mm) | 36/36 |
| Estrella central (6) | 200 | `plano` (0068) | 0/0 | 0/0 · 0/0 · 0/0 · 0/0 | 4/6 (6,3 % IC 4593) | 16/16 (0,38 DN, IC 3568 a 2 mm) | 36/36 |
| Estrella central (6) | 200 | **esta ley** | 0/0 | 0/0 · 0/0 · 0/0 · 0/0 | 6/6 (0,0 % M 1-77) | 16/16 (0,38 DN, IC 3568 a 2 mm) | 36/36 |
| Estrella central (6) | 400 | hoy | 0/4 | 3/4 · 0/4 · 0/4 · 0/4 | 5/6 (8,9 % IC 3568) | 12/18 (3,00 DN, M 1-77 a 5 mm) | 35/36 |
| Estrella central (6) | 400 | `plano` (0068) | 4/4 | 4/4 · 4/4 · 4/4 · 4/4 | 4/6 (8,9 % IC 3568) | 18/18 (0,12 DN, NGC 6629 a 2 mm) | 36/36 |
| Estrella central (6) | 400 | **esta ley** | 4/4 | 4/4 · 4/4 · 4/4 · 4/4 | 6/6 (0,0 % M 1-77) | 18/18 (0,12 DN, NGC 6629 a 2 mm) | 36/36 |

### El camino por el que entra la reserva

Los objetos ya vistos tienen textura publicada. Los de la reserva no, y el simulador los pide a
`simulador_ocular/ps1-proxy.php`. El 2026-12-24 STScI contestaba 400 a todo, y los 20 parches llegaron por el
respaldo del propio proxy, HiPS2FITS del CDS. Los 31 objetos ya vistos se han pintado también por ese respaldo (de
`proxy_deriv_d200_ley_0069.txt` a `proxy_res68_d400_ley_0069.txt`; los parches, en `texturas_vistos_hips_0069.txt`): se cumple todo, y de un camino al otro la mediana
de disco, núcleo, cobertura y brillo medio se mueve un 5 % o menos. Donde más cambia es en NGC 2068 (el disco queda
entre 0,49 y 0,64 veces el de la textura, y el brillo medio entre 1,76 y 1,95) y en NGC 4374 a 5 mm (el brillo medio,
en 0,71 y 0,76).

## Predicción

La fórmula, con el brillo medio de cada objeto dentro de su radio efectivo r_e, sin pintar nada
(`scripts/spike_856_prediccion.js --0069`, `formula_reserva_0069.txt`). Son DN, sin contar el realce en ninguna de
las dos leyes; la última columna las compara con el realce máximo puesto en las dos:

| Objeto | x | 5 mm, hoy / ley | 2 mm | 1 mm | px en r_e a 5 / 2 / 1 mm | ley / hoy a 5 mm |
|---|---|---|---|---|---|---|
| NGC 3242 | 48 | 219 / 180 | 94 / 160 | 47 / 156 | 4 / 27 / 106 | 0,85 |
| NGC 6826 | 48 | 219 / 180 | 94 / 160 | 47 / 156 | 4 / 27 / 106 | 0,85 |
| NGC 7009 | 48 | 218 / 180 | 94 / 159 | 47 / 155 | 9 / 55 / 219 | 0,85 |
| NGC 6210 | 48 | 218 / 180 | 94 / 159 | 47 / 155 | 6 / 38 / 151 | 0,85 |
| NGC 1535 | 25 | 163 / 150 | 68 / 128 | 32 / 124 | 17 / 109 / 435 | 0,82 |
| NGC 2392 | 24 | 161 / 149 | 67 / 127 | 32 / 123 | 18 / 111 / 445 | 0,83 |
| NGC 221 | 17 | 139 / 133 | 57 / 112 | 26 / 108 | 97 / 604 / 2417 | 0,88 |
| NGC 650 | 8,97 | 104 / 105 | 41 / 86 | 17 / 82 | 30 / 189 / 756 | 0,96 |
| NGC 4736 | 7,57 | 96 / 98 | 37 / 79 | 15 / 76 | 199 / 1241 / 4964 | 0,98 |
| NGC 3521 | 2,77 | 62 / 65 | 21 / 49 | 6 / 47 | 250 / 1565 / 6260 | 1,05 |
| NGC 5236 | 2,52 | 59 / 63 | 20 / 47 | 6 / 44 | 1028 / 6427 / 25706 | 1,06 |
| NGC 1514 | 2,14 | 55 / 58 | 18 / 43 | 5 / 41 | 117 / 729 / 2915 | 1,06 |
| NGC 5055 | 1,11 | 42 / 45 | 12 / 31 | 3 / 28 | 1007 / 6293 / 25172 | 1,09 |
| NGC 2403 | 0,78 | 37 / 39 | 10 / 25 | 2 / 22 | 1702 / 10638 / 42553 | 1,09 |
| NGC 185 | 0,64 | 35 / 37 | 9 / 22 | 2 / 20 | 967 / 6045 / 24179 | 1,07 |
| NGC 1491 | 0,34 | 29 / 30 | 6 / 15 | 2 / 12 | 1125 / 7031 / 28124 | 1,04 |
| IC 4591 | 0,34 | 29 / 30 | 6 / 15 | 2 / 12 | 2501 / 15628 / 62513 | 1,04 |
| NGC 6946 | 0,26 | 27 / 28 | 6 / 13 | 1 / 10 | 2748 / 17176 / 68705 | 1,04 |
| NGC 247 | 0,22 | 26 / 27 | 6 / 12 | 1 / 8 | 3034 / 18961 / 75844 | 1,04 |
| IC 1613 | 0,05 | 22 / 22 | 4 / 6 | 1 / 3 | 11590 / 72439 / 289757 | 1,01 |

- **L1:** r = 1,00 en todos los juzgados, y la de hoy no cumple en casi ninguno.
- **L3:** 0 % en casi todos. El que más riesgo tiene es NGC 6826: su estrella central (G 10,61) da 0,83 veces la
  luz que el catálogo del simulador le pone al objeto. Esa luz está recortada: la V es 10,41 porque
  `scripts/gen_nebulosas.py` le quita 1,6 mag (`MU_MIN_COMPACTA`); con la publicada serían cerca de 0,19 veces. Le sigue
  NGC 2392 (G 10,71, 0,36 veces). A D 200 y 5 mm ninguna de las dos llegará a los 100 píxeles libres, y ahí se juzgan
  con las celdas sueltas.
- **Disco, cobertura y área:** suben a 2 y 1 mm en todos. A 5 mm suben o se quedan igual.
- **Brillo medio a 5 mm:** baja en las seis compactas (x ≥ 24) y en NGC 221, hasta 0,82 veces el de hoy, y queda
  entre 0,96 y 1,09 en el resto. A 2 y 1 mm sube en todos. En las compactas la fórmula no acierta siempre: de las diez
  ya vistas, a D 200 baja en seis y sube en M 1-77, NGC 6629, NGC 6751 y NGC 7662; a D 400 baja en nueve y sube en
  NGC 6751.
- **Núcleo a 5 mm:** baja en la mayoría, también en galaxias de x baja, porque su centro brilla mucho más que la
  media de la tabla. En lo ya visto baja en 44 de 62 celdas, con mediana 0,95 y mínimo 0,78. La tabla no predice sus
  DN: los pasa donde el objeto es grande en el lienzo (248 frente a 170 en NGC 6543 a D 400) y no llega donde ocupa
  pocos píxeles (78 frente a 180 en NGC 7662 a D 200).
- **Sombra, falsos y costura:** nada con esta ley. La de hoy deja sombra en alguna celda y costura en un tercio de
  las parejas.
- **Si la causa no fuera el reflejo**, sino que H2c apaga el parche al cerrar la pupila, la r de todo lo visible no
  cambiaría de hoy a esta ley, porque las dos usan la misma H2c. En la derivación pasa de 0,13-0,47 a 0,82-1,08.

## Listones

Se juzgan sobre `reserva69`: 20 objetos que no se han pintado con ninguna ley de este ticket, a D 200 y a D 400,
con pupila de 5, 2 y 1 mm, SQM 21 y T 0,9, sin luz difusa debajo y con ella (0,2 veces el cielo). Son 120 celdas y
60 parejas por apertura.

- **L1 (lo visible se sigue viendo).** r = la menor cobertura a 2 y 1 mm entre la de 5 mm, en las celdas sin luz
  debajo. r ≥ 0,70 en cada objeto.
  - **Qué se cuenta:** de los píxeles que H2c da por visibles, los **exigibles**: aquellos cuyo contraste real pasa
    del que pide el juez en 0,03 o más. 0,03 es lo que vale un escalón del lienzo. Sin ese margen, L1 contaba
    píxeles que el juez no puede enseñar ni con una pantalla perfecta, y la r medía cuántos de esos da H2c.
  - **Juez principal:** un píxel está enseñado si su contraste en pantalla, con reflejo 0,01, llega a 0,06. Es el
    del 0067, anterior a esta ley. Exigible, desde x = 0,09.
  - **Segundo juez:** está enseñado si pasa del fondo en 1, 2, 3 o 4 DN. Exigible, desde x = 0,06, 0,09, 0,12 y
    0,15. Tiene que cumplirse con los cuatro. El principal comparte con la ley el
    reflejo de 0,01; este solo lo usa para elegir los exigibles.
  - **Se juzga** con 50 exigibles a 5 mm y en alguna de las otras dos. Con 50 exigibles a 5 mm y menos de 50
    enseñados, no cumple.
- **L3 (no quemar el objeto).** ≤ 2 % de los píxeles visibles libres de estrellas a 250 DN o más, en las celdas sin
  luz debajo con 100 libres o más; por objeto cuenta su peor celda.
  - **Celdas sueltas.** Con menos de 100 libres un solo píxel decide la celda, así que las de cada apertura se juzgan
    juntas: ≤ 2 % de la suma de sus libres. Si entre todas no llegan a 100, sin ninguno quemado cumplen y con alguno la
    ley queda sin decidir. Además, ninguna puede tener más de 2 píxeles quemados, que es el 2 % de 100: la suma sola
    diluye un compacto quemado entre los que no lo están. Lo que se deja pasar: una celda con 2 quemados de 9 cumple
    si la suma cumple.
  - Los 0,3′ centrales cuentan aunque haya una estrella encima, porque Gaia da los núcleos como fuentes. La única
    excepción es una regla y no una lista: si a menos de 0,3′ del centro hay una estrella que da más luz que el
    objeto entero (G < V), su máscara vale como la de cualquier otra. En la reserva les pasa a NGC 1514 e IC 4591.
    Esta excepción no tiene caso malo. En NGC 1514 la máscara (54″) tapa todo el disco de r_e (39,6″), así que L3 no
    dice nada de su centro.
- **Costura (el parche no deja borde).** El salto es el brillo sobre el fondo del 5 % de píxeles del parche con
  menos luz. |salto con luz difusa debajo − salto sin ella| ≤ 1 DN en cada pareja. Si el salto se puede medir
  en una sola celda de la pareja, no cumple.
  - Cuando el salto sin luz ya pasa de 1 DN, ese 5 % es el objeto y no su borde, y se pide que con luz
    debajo no suba más de 1 DN. En las 67 parejas así ya pintadas con esta ley baja en 16, queda igual en 42 y sube en
    9; tres llegan justo al tope (Abell 12 a D 100 y 4 mm y a D 300 y 5 mm, y NGC 7026 a D 150 y 4 mm).
  - Límite: un escalón que ya esté sin luz debajo no lo caza ninguna de las dos reglas.
- **Falsos.** 0 píxeles enseñados sin que H2c los dé por visibles, en todas las celdas.
- **Sombra.** 0 píxeles más de 0,5 DN por debajo del fondo, en todas las celdas.
- **Signo.** De hoy a esta ley, sobre las cifras impresas de las celdas sin luz debajo, con
  `scripts/spike_856_signo.js` y su margen de redondeo (0,01 DN en disco, 0,5 en núcleo, 0,005 en cobertura, 0 en
  área):
  - disco, cobertura y área no bajan a ninguna pupila;
  - el núcleo no queda por debajo de 0,728 veces a 5 mm, 0,905 a 2 mm y 0,967 a 1 mm, los mínimos de la fórmula.
- **L4 (la expresión, píxel a píxel).** Test escrito antes de tocar producción, que tiene que salir rojo: a pupila
  7, 5, 2 y 1 mm y x = 0,3, 3 y 30, con margen de 10⁻³ DN, un píxel de parche solo y otro sobre niebla siguen la
  ley; globular y difuso sin parche no cambian. Otro fija el realce: con parche no resta en ningún sitio y sobre él
  se comprime; sin parche es el de siempre. L4 y los invariantes no deciden si la ley se adopta: condicionan el merge. Si
  fallan, se corrige el código y no la ley.

**Mínimo para decidir.** En cada apertura, 10 objetos juzgados de 20 en L1, con el juez principal y con cada uno de
los cuatro en DN por separado, 10 en L3 y 10 en la costura. Falsos, sombra y signo, todas las celdas.

**Corrida que no vale.** Si el sha256 de un parche no coincide, no se corre. Si una celda se queda sin pintar, se anula la
corrida entera: se guarda, se arregla la causa y se repite con los mismos parches y la misma ley. No cumplir un listón
no anula nada. Tampoco vale una corrida a la que le falte o le sobre una celda, o que mezcle aperturas. Una celda pintada
en la que H2c no da nada por visible no es una celda sin pintar; si les pasa a las dos de una pareja, la costura no la
juzga.

**Veredicto.** Lo da `scripts/spike_856_veredicto.js` en cada apertura. Se adopta si en las dos se cumplen L1, L3,
costura, falsos, sombra y signo. Si falla uno, producción no cambia y el informe lo dice; un
incumplimiento suspende aunque no se llegue al mínimo. Sin llegar al mínimo y sin fallos, la ley queda sin decidir y
producción tampoco cambia. No se buscan listones nuevos después de medir.

### Qué puede suspender de verdad

- **Lo que decide es L3**, en los objetos compactos y en los de estrella central. Con el realce al
  máximo, un píxel llega a 250 DN con x = 218 a 5 mm, 328 a 2 mm y 354 a 1 mm (`formula_reserva_0069.txt`), y el centro
  de un compacto brilla mucho más que su media. El de NGC 6543 se ha quedado en 248 DN (D 400 y 5 mm).
- **Por construcción, o casi.** Son controles de que el código hace lo que dice, y no prueban la ley:
  - L1, con los cinco jueces. Un píxel exigible tiene el contraste que pide el juez más un escalón, y con poca luz la
    ley pone en pantalla ese contraste. Discrimina entre leyes: la de hoy no cumple en ningún conjunto;
  - sombra: con parche el realce ya no resta;
  - costura y falsos: cada píxel suma solo su propia luz;
  - signo: a SQM 21 y 5 mm el cielo del lienzo (0,0073) no llega al reflejo (0,01), así que lo débil sube; los mínimos
    del núcleo son los de la fórmula.
- **Potencia de L3.** Una ley que queme como la del 0068 se detecta: en las celdas de 100 libres o más suspende en 3 de
  los 10 compactos brillantes ya vistos (NGC 6543, IC 4593 e IC 3568; pasan NGC 7026, NGC 6720, NGC 7662, M 1-77,
  NGC 6891, NGC 6629 y NGC 6751), y con esa tasa las seis compactas de la reserva cumplirían todas 12 veces de cada
  100. El tope de las celdas sueltas suspende también a NGC 6891. Un fallo raro no se detecta: con esta
  ley no ha fallado ninguno de los 37 objetos ya vistos que dan píxeles para juzgarlo, y si fallara el 3 %, los 20 de
  la reserva cumplirían todos 54 veces de cada 100.

### Caso malo de cada listón

| Listón | Caso malo | Qué da | Fichero |
|---|---|---|---|
| L1 | sin reflejo (ρ = 0) | 0 de 8; r de 0,04 a 0,30 | `deriv_d200_ley_reflejo_0_0069.txt` |
| L1 | la ley de hoy | 0 de 8; r de 0,13 a 0,38 | `deriv_d200_hoy_0069.txt` |
| L1, jueces en DN | sin reflejo | 0 de 8 con los cuatro | `deriv_d200_ley_reflejo_0_0069.txt` |
| L1, jueces en DN | la ley de hoy | 2, 0, 0 y 0 de 8 | `deriv_d200_hoy_0069.txt` |
| L3 | la ley del 0068 | NGC 6543: 3,3 % a D 200 y 7,1 % a D 400 | `res68_d200_plano_0069.txt`, `res68_d400_plano_0069.txt` |
| L3, estrella central | la ley del 0068 | IC 4593: 6,3 % a D 200; IC 3568: 8,9 % a D 400 | `central69_d200_plano_0069.txt`, `central69_d400_plano_0069.txt` |
| L3 | reflejo del 5 % | NGC 6543: 4,7 % a D 200 y 4,1 % a D 400 | `res68_d200_ley_reflejo_0.05_0069.txt`, `res68_d400_ley_reflejo_0.05_0069.txt` |
| L3, suma de las sueltas | la ley del 0068, en 38 objetos ya vistos | 14 de 672 px a D 200 (2,1 %); a D 400, 13 de 764 (1,7 %), que la suma sola deja pasar | `veredicto_d200_plano_0069.txt`, `veredicto_d400_plano_0069.txt` |
| L3, ninguna suelta con más de 2 | la ley del 0068, en los mismos 38 | a 5 mm, NGC 6543 con 7 de 58 px (D 200), IC 4593 con 8 de 94 y NGC 6891 con 3 de 75 (D 400) | `res68_d200_plano_0069.txt`, `central69_d400_plano_0069.txt` |
| L3, suma de las sueltas | la ley de hoy, en los mismos 38 | 25 de 672 px a D 200 (3,7 %) y 32 de 764 a D 400 (4,2 %) | `veredicto_d200_hoy_0069.txt`, `veredicto_d400_hoy_0069.txt` |
| Costura, borde en el objeto | la ley de hoy, en los mismos 38 | suben más de 1 DN 4 de 4 parejas a D 200 y 1 de 1 a D 400 | los mismos |
| Costura | la ley del 0067 sobre toda la huella (`mascara0`) | 0 de 24; peor, 7,11 DN | `deriv_d200_mascara0_0069.txt` |
| Falsos | `mascara0` | en 20 celdas, hasta 1700 px | el mismo |
| Sombra | `mascara0` | en 25 celdas, hasta 322 px | el mismo |
| Sombra | la ley de hoy, D 400 | en 14 celdas, hasta 240 px | `deriv_d400_hoy_0069.txt` |
| Signo: disco, cobertura y área | ρ = 0 | bajan en las 24 celdas; peor, 0,43, 0,20 y 0,22 | `deriv_d200_ley_reflejo_0_0069.txt` |
| Signo: núcleo a 5, 2 y 1 mm | ρ = 0 | por debajo del mínimo 6, 6 y 7 de 8 | el mismo |
| Signo: disco a 5 mm | la ley del 0068 | baja en NGC 7635 (de 0,76 a 0,69 a D 200 y de 0,88 a 0,81 a D 400) y en NGC 6888 (de 1,72 a 1,62 a D 400) | `deriv_d200_plano_0069.txt`, `deriv_d400_plano_0069.txt` |

En la derivación L3 no rechaza nada: ni la ley de hoy ni un reflejo del 5 %. Solo discrimina con compactos brillantes.
En la reserva ese papel es de seis planetarias compactas (NGC 1535, NGC 2392, NGC 7009, NGC 6210, NGC 3242 y NGC 6826) y
de NGC 221. En las celdas sueltas, la suma sola no rechaza la ley del 0068 a D 400. El tope de 2 píxeles por celda la
rechaza en las dos aperturas.

### El reflejo, barrido

ρ no se ajusta: viene de sRGB. El barrido dice cuánto depende de él el resultado.

| ρ | L1, contraste (r mínima) | L1, 1 / 2 / 3 / 4 DN | L3, derivación D 200 | L3, reserva 0068 D 200 | L3, reserva 0068 D 400 |
|---|---|---|---|---|---|
| 0 | 0/8 (0,04 NGC 2068) | 0/8 · 0/8 · 0/8 · 0/8 | 7/7 (0,1 % NGC 6888) | — | — |
| 0,0025 | 3/8 (0,58 NGC 5457) | 8/8 · 8/8 · 8/8 · 7/8 | 7/7 (0,1 % NGC 6888) | — | — |
| 0,005 | 8/8 (0,81 NGC 5457) | 8/8 · 8/8 · 8/8 · 8/8 | 7/7 (0,3 % NGC 6888) | — | — |
| 0,0075 | 8/8 (0,96 NGC 5457) | 8/8 · 8/8 · 8/8 · 8/8 | 7/7 (0,3 % NGC 6888) | — | — |
| **0,01** | 8/8 (1,00 NGC 5194) | 8/8 · 8/8 · 8/8 · 8/8 | 7/7 (0,4 % NGC 6888) | 14/14 (0,1 % NGC 1360) | 14/14 (0,1 % NGC 1360) |
| 0,015 | 8/8 (1,00 NGC 5194) | 8/8 · 8/8 · 8/8 · 8/8 | 7/7 (0,5 % NGC 6888) | — | — |
| 0,02 | 8/8 (1,00 NGC 5194) | 8/8 · 8/8 · 8/8 · 8/8 | 7/7 (0,6 % NGC 6888) | 14/14 (0,3 % NGC 6543) | 14/14 (0,6 % NGC 6543) |
| 0,03 | 8/8 (1,00 NGC 5194) | 8/8 · 8/8 · 8/8 · 8/8 | 7/7 (0,6 % NGC 6888) | 14/14 (0,8 % NGC 6543) | 14/14 (1,2 % NGC 6543) |
| 0,05 | 8/8 (1,00 NGC 5194) | 8/8 · 8/8 · 8/8 · 8/8 | 7/7 (0,8 % NGC 6888) | 12/14 (4,7 % NGC 6543) | 13/14 (4,1 % NGC 6543) |

«—» es sin medir. Los listones rechazan ρ ≤ 0,0025 y ρ = 0,05 y no distinguen lo que hay entre 0,005 y 0,03: **no
miden ρ**, solo descartan los extremos. 0,05 es el «Typical Viewing Flare» de sRGB, el de una sala iluminada.

Juzgando L1 con otro reflejo (0, 0,0025, 0,005 y 0,05) o con otro contraste (0,03 y 0,12), la ley cumple en 8 de 8 en
los seis casos; la menor r es 0,75 (NGC 5457, reflejo 0,05).

## Cómo se corre la reserva

Después del commit que cierre la revisión, y no antes, desde la raíz del repositorio. `DIR` lleva los 20 parches y
ninguno más; `texturas_reserva_0069.txt` da sus URL, sus sha256 y las consultas de Gaia. Primero, los sha256; tienen que
salir 20 «OK»:

    sed '/central69/,$d' simulador_ocular/docs/validacion/856/texturas_reserva_0069.txt | grep -oE '[0-9a-f]{64} +[0-9a-f]{32}\.fits' | (cd DIR && shasum -a 256 -c)

Después, para D en 200 y 400:

    node scripts/harness_reflejo_pantalla_856.js --git 10f50ba8 --conjunto reserva69 --texturas DIR --pedestal 0.2 --d D --salida HOY
    node scripts/spike_856_casos.js simple+ --conjunto reserva69 --texturas DIR --pedestal 0.2 --d D --salida LEY
    node scripts/spike_856_veredicto.js HOY LEY 20

El arnés imprime L1 con los cinco jueces, L3, costura, sombra y falsos. El veredicto los junta, corre los listones de
signo con `scripts/spike_856_signo.js`, añade las celdas sueltas y las costuras con el borde en el objeto, y comprueba los
mínimos y que la corrida esté entera, con sus 20 objetos. Con `--png CARPETA` el arnés guarda además los lienzos sin luz
debajo, para las láminas del informe; no cambia ninguna cifra.

**Cómo se eligieron los objetos.** Los da `node scripts/reserva_856_0069.js`, solo con el catálogo: sin fila
en el manifiesto de texturas, dentro del cielo de Pan-STARRS, que quepan en un parche y solas en 78′, el campo a D 200
y 5 mm. De esas, las más brillantes en V: 10 galaxias, 8 planetarias y 2 regiones HII. El manifiesto también tiene
filas sin imagen, y por una de ellas no entra NGC 1982 (`ausencia-excesiva`), que por brillo sería la segunda HII en
lugar de NGC 1491: el simulador tampoco pinta su imagen. Alguna de las elegidas puede haberse pintado en tickets
anteriores, con otra ley.

**Dónde la reserva dice menos** (contado con la geometría y las máscaras, sin pintar: `seco_reserva_d200_0069.txt` y
`seco_reserva_d400_0069.txt`):

- Los píxeles libres contados sin pintar son una cota, porque H2c solo puede quitar. En las diez planetarias compactas
  ya vistas, los reales a 5 mm van del 7 al 47 % de esa cota (`seco_compactos_d200_0069.txt` y
  `seco_compactos_d400_0069.txt`, frente a los libres con esta ley). Con esas razones, a D 200 y 5 mm L3 no llegará a
  juzgar una a una NGC 1535, NGC 2392, NGC 7009, NGC 6210, NGC 3242 ni NGC 6826, y NGC 650 y NGC 1514
  están en duda; a D 400 y 5 mm están en duda las seis y NGC 650. Esas celdas se juzgan con las sueltas, y es donde
  esta ley puede fallar: un centro con x entre 218 y 328 se quema a 5 mm y no a 2 ni a 1 mm.
- **L1 puede quedar sin decidir a D 200.** Pide 50 píxeles exigibles a 5 mm. Es probable que las seis compactas no los
  tengan, y dudoso en IC 1613, NGC 650 y NGC 1514. Quedan once objetos para un mínimo de diez. Si no se llega, la
  reserva queda gastada y producción no cambia. A D 400 no se ve ese riesgo.
- El lado del parche no cabe en el campo en 20 de las 120 parejas, y ahí la costura no ve borde. A D 200 y 1 mm:
  NGC 2403, NGC 6946, NGC 247, IC 1613 e IC 4591. A D 400, esas cinco a 2 y 1 mm, y a 1 mm también NGC 5236, NGC 5055,
  NGC 3521, NGC 185 y NGC 1491.
- NGC 1491 e IC 4591 tienen brillo asumido en el catálogo, no medido (ADR 0047,
  `0047-preregistro-brillo-de-radio-para-regiones-hii.md`): dicen si la ley se comporta, no si su brillo es ese.
- NGC 221 se pinta sin M31, como en el simulador: M31 no cabe en un parche.
- x = 48 en cuatro planetarias es el tope que pone `scripts/gen_nebulosas.py`, no una medida.
- Los parches traen píxeles sin dato: un 1,55 % en NGC 5236 y de 30 a 305 en cada una de las seis planetarias compactas,
  todos en el cuarto central menos en NGC 2392, con 201 de 305 (`sindato_0069.txt`). Es lo que recibe el simulador, y
  ahí L3 juzga su relleno y no la imagen. A tres de las compactas ya vistas les pasa lo mismo (NGC 6891, IC 4593 y
  M 1-77).

## Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado:** uno por listón, medido con el mismo arnés («Caso malo de cada listón»).
- **Potencia:** no hay ningún parámetro que ajustar. El barrido de ρ va de 0 a 0,05 y dice dónde los listones no
  distinguen. La de L3 está en «Qué puede suspender de verdad».
- **Referencia no degenerada:** L1 divide por la cobertura a 5 mm, con 50 píxeles enseñados como mínimo; 10 objetos
  por apertura y por juez, y sin ellos no se decide.
- **Grados de libertad:** ninguno ajustado. ρ viene de sRGB; K de H2c no se toca. Sí se eligió entre dieciséis leyes
  mirando los conjuntos vistos: `f` y `suelo` (0067), `piso`, `claro`, `plano` y `ciego` (0068) y las diez curvas de
  aquí. Por eso la reserva es nueva.
- **Forma y amplitud, por separado:** L1 mide si se conserva lo visible al cerrar la pupila; L3 y el signo, la
  amplitud.
- **Signo predicho:** en «Predicción», también el que dejaría la otra hipótesis.
- **Alcance:** el parche, a SQM 21. La ley de la niebla, el velo y el globular no lleva el reflejo, así que quedan dos
  leyes para la misma clase de luz: es la deuda #857, abierta.
- **Controles del mismo régimen:** NGC 6543, NGC 7026 y NGC 6720, compactos y brillantes, donde fallaron el 0067 y el
  0068; `central69`, con estrella central; y los 31 objetos vistos, por el mismo camino que la reserva.
- **Control nulo:** donde el borde del parche no cabe en el campo no puede haber costura. En las 11 parejas así de
  los objetos del 0068, el salto cambia 0,12 DN como mucho con esta ley y nada con la de hoy
  (`res68_d200_ley_0069.txt`, `res68_d400_ley_0069.txt`, `res68_d200_hoy_0069.txt`, `res68_d400_hoy_0069.txt`). El
  tope de 1 DN es el redondeo a 8 bits, que en los compactos llega a moverlo justo eso
  (`compactos_d200_ley_0069.txt`). Repetir una corrida da los mismos bytes.
- **Sensibilidad al juez:** cuatro reflejos, dos contrastes y cuatro umbrales en DN.
- **Origen de los umbrales:** 0,70, 0,06, 2 %, 50 píxeles, 0,3′ y 1 DN, del 0067; 100 píxeles, del 0068; 0,03 es el
  escalón del lienzo, que a 5, 2 y 1 mm vale 0,030, 0,027 y 0,029 en contraste (`formula_reserva_0069.txt`); los
  mínimos del núcleo salen de la fórmula. Las celdas sueltas, con su tope de 2 píxeles (el 2 % de 100), y la costura con el
  borde en el objeto, con sus 10 objetos, repiten los umbrales de L3 y de la costura. Todos se fijaron con datos a la vista.

## Alcance

- **El campo se informa y no se juzga** (`campo_ley_0069.txt`, `campo_hoy_0069.txt`). Son filas ya vistas; «lateral» es
  visto solo con visión lateral. El 0067 pedía cobertura ≥ 0,50 en las vistas y laterales: la ley lo cumple en 5 de
  6 (NGC 891 a D 200 y SQM 21,4 se queda en 0,495, que se imprime 0,50) y la de hoy en ninguna. Las filas de NGC 6946
  no se han pintado, porque es de la reserva.

  | Objeto | D | pupila | SQM | anotado | cobertura | disco | núcleo |
  |---|---|---|---|---|---|---|---|
  | NGC 5457 | 450 | 2,8 mm | 21,30 | visto | 0,34 → 0,56 | 2,56 → 6,81 | 93 → 150 |
  | NGC 5457 | 300 | 1,9 mm | 21,20 | lateral | 0,20 → 0,58 | 1,02 → 5,46 | 58 → 143 |
  | NGC 5457 | 200 | 1,3 mm | 21,40 | lateral | 0,09 → 0,60 | 0,32 → 5,41 | 35 → 152 |
  | NGC 891 | 450 | 2,8 mm | 21,20 | visto | 0,23 → 0,53 | 0,40 → 0,93 | 25 → 54 |
  | NGC 891 | 300 | 1,9 mm | 21,40 | lateral | 0,08 → 0,53 | 0,19 → 0,89 | 12 → 57 |
  | NGC 891 | 200 | 1,3 mm | 21,00 | no visto | 0,03 → 0,46 | 0,11 → 0,54 | 5 → 39 |
  | NGC 891 | 200 | 1,3 mm | 21,40 | lateral | 0,02 → 0,50 | 0,10 → 0,73 | 5 → 52 |

- **Cielo claro:** se informa y no se juzga (`sqm19.5_ley_0069.txt`, `sqm18_ley_0069.txt`). La ley cumple L1
  con los cinco jueces, L3 (0,4 y 0,7 %) y la costura en los dos cielos. La de hoy cumple L1 en 0 de 7 objetos a SQM
  19,5 y en 4 de 6 a SQM 18. Lo que se pierde está en «Lo que decide el dueño».
- **Las estrellas sobre la imagen**, medidas con las de Gaia pintadas en NGC 5194, NGC 4594 y NGC 6888
  (`estrellas_ley_0069.txt`, `estrellas_hoy_0069.txt`). Bajan más de 2 DN al llegar el parche 22 de 388 en NGC 6888 y
  ninguna en las otras dos; con la ley de hoy, 45 y 1. A 5 mm su pico medio queda por debajo del de hoy (167 frente a
  181 DN en NGC 6888).
- **Fuera de la imagen** cambian casi los mismos píxeles que hoy al llegar el parche (1111 y 1103 en NGC 6888 a 1 mm).
  El mínimo del lienzo baja del fondo en dos de nueve celdas con la ley de hoy, y en ninguna con esta.
- **Globular y parche en el mismo campo.** Lo que el parche le cambia a un globular es el lado oscuro del realce, como
  en el 0068: en M13 a D 200, G pasa de 5,7 a 5,6 DN. 27 de los 143 globulares tienen a menos de 90′ algún objeto que
  la capa puede pintar (`globulares_0068.txt`).
- **Sin parche no cambia nada**, ni el realce ni la ley. Es deuda, #857: ninguno de los dos lados del realce tiene
  fuente en el repo.
- **Arneses con la ley de pantalla anterior:** `scripts/harness_m104_nucleo.js`,
  `scripts/harness_m104_experimento_400x.js`, `scripts/harness_interbrazos.js`, `scripts/harness_deficit_mezcla.js`,
  `scripts/harness_regresion_nan.js` y `scripts/harness_soporte_rampa.js` pintan el parche con gamma y techo. Lo que
  concluyen del flujo vale; sus DN ya no son los de producción. `scripts/matriz_apertura_galaxias.js` cuenta los píxeles
  que el parche marca en `difusoMask`; como con esta ley deja de marcarlos, al implementarla cuenta los de `difusoParche`.
- Fuera: M31, M33 e IC 342, que no caben en su parche.

### Invariantes, al implementar

- I1. El arnés sobre producción reproduce cifra a cifra los ficheros de esta ley.
- I2. `node scripts/harness_halo_ab_779.js` da la misma salida con y sin el cambio, sin parche en el campo.
- I3. `node scripts/harness_niebla_velo_799.js --ley prod`, igual.
- I4. `scripts/test_placa_ley_contraste_799.js` y `scripts/test_niebla_abiertos.js` en verde.
- I5. `node scripts/bateria.js` en verde salvo `ESPERADOS`.
- I6. Dos renders seguidos con el mismo `cielo` dan los mismos bytes.

## Alternativas descartadas

- **La ley del 0068 con una excepción para NGC 6543:** el quemado lo pone el término del reflejo, y pasaría en
  cualquier objeto con x por encima de 55 a 5 mm.
- **Subir el tope del 2 %:** se cambia la ley en vez del listón que la suspendió.
- **Las otras curvas:** en «Por qué esta curva».
- **Quitar el realce de la imagen (`simple`):** a SQM 22 y 5 mm da un 25 % más de brillo medio que hoy, frente al 47 %
  de `simple+`, y en 5 de 20 celdas da menos.
- **Cambiar solo el realce:** L1 sigue en 0 de 8.
- **Ajustar ρ:** los listones no lo miden.
- **Cambiar la ley también en niebla, velo y globular:** es la deuda #857, no este ticket.

## Revisión

- **Primera ronda, sobre 43d928c8**, con dos revisores independientes y sin pintar la reserva.
- **Revisor del arnés, las cifras y la regla de la reserva.** Repitió 20 órdenes con los mismos bytes, los sha256 de
  los 26 parches y 60 lienzos sin parche. Nada de lo medido cambia. Lo que faltaba y dónde se cierra:
  - los píxeles libres contados sin pintar se leían como reales y son una cota («Predicción», «Dónde la reserva dice
    menos»);
  - los mínimos del núcleo salían de una rejilla: pasan de 0,739, 0,906 y 0,968 a 0,728, 0,905 y 0,967, que son los de
    la fórmula redondeados hacia abajo («Listones»);
  - un objeto con exigibles a 5 mm y ninguno enseñado podía salir sin juzgar, contra lo que dice L1: ahora no cumple;
  - una r igual a 0,70 podía suspender por el redondeo del ordenador: margen de 10⁻⁹;
  - el borde del parche se contaba con el lado en un sitio y con la diagonal en otro: ahora siempre con el lado, y las
    parejas sin borde pasan de 29 a 20;
  - la orden en seco fallaba; el guion de las leyes daba por buena una corrida cortada, y el del signo, una casilla
    vacía;
  - la regla de la reserva no decía que también excluye las filas del manifiesto sin imagen (NGC 1982), y afirmaba sin
    prueba que todas las texturas publicadas ya se habían pintado («Cómo se eligieron los objetos»);
  - tres cifras sin fichero y una mediana mal copiada (0,90 por 0,91).
- **Cambiado además, fuera de esos huecos:** el disco plano de las estrellas quitadas («Lo que decide el dueño») y la
  lista de arneses con la ley de pantalla anterior («Alcance»).
- **Revisor de las reglas** (`CODING_STANDARDS.md` § Prerregistros). Dijo que no se midiera todavía. Cuatro huecos de
  regla y uno leve, cerrados en «Listones»:
  - L3 no juzgaba las celdas con menos de 100 píxeles libres, justo donde esta ley puede quemar: ahora se juzgan juntas;
  - la costura dejaba fuera las parejas cuyo salto ya pasa de 1 DN sin luz, y ahí cabía el fallo que busca: ahora se les
    pide que no suba, y hacen falta 10 objetos;
  - no se decía qué anula una corrida ni con qué orden se comprueban los sha256;
  - no se decía si L4 y los invariantes suspenden la ley o solo paran el merge;
  - en L1, entre 1 y 49 píxeles enseñados a 5 mm dejaban el objeto sin juzgar: ahora no cumple.
- **Las reglas nuevas son post-hoc**, como las demás: se escribieron con los objetos ya vistos delante. Con ellas esta ley
  cumple en los 38 (`veredicto_d200_ley_0069.txt`, `veredicto_d400_ley_0069.txt`), y la del 0068 y la de hoy no.
- **Texto que corrigió:** lo que callaba «Lo que decide el dueño» (con luz debajo se enseña menos objeto, L1 mira menos que
  antes y cuatro objetos en la tabla del 0059), para qué usa el segundo juez el 0,01, la x que hace falta para quemar, las
  planetarias que discriminan (seis y no ocho), el brillo medio de las compactas, la luz recortada de NGC 6826 y el origen
  de los parches HiPS de los objetos ya vistos.
- **Guion nuevo:** `scripts/spike_856_veredicto.js`. El arnés no daba veredicto ni comprobaba los mínimos.
- **Segunda ronda, sobre a1e018ac: revisor de las reglas.** Dijo que todavía no se midiera. Dos huecos, cerrados en
  «Listones» y en el guion, sin cambiar la ley ni los objetos:
  - la suma de las celdas sueltas dejaba pasar un compacto quemado. Su caso malo salía de 21 objetos, y a esta ley la
    juzgan 38: con los 38, la ley del 0068 cumplía a D 400. Ahora ninguna celda puede tener más de 2 píxeles quemados, y la
    del 0068 está pintada en los 38. También es post-hoc;
  - el veredicto daba por buena una corrida incompleta o con dos aperturas mezcladas: ahora dice que no vale.
- **Segunda ronda, sobre 6b8713f9: los dos revisores.** Cada uno por su lado dijo que ya se puede pintar la reserva y no
  dejó ningún hueco. El del arnés repitió con los mismos bytes `res67_d200_plano_0069.txt`, `res67_d400_plano_0069.txt`
  y `deriv_d200_plano_0069.txt`, y comprobó los sha256 de los 20 parches.
- **Cambiado después de 6b8713f9**, sin tocar la ley, los objetos ni los umbrales:
  - lo que pidieron ellos: el salto con luz debajo no siempre baja («Listones»), el hueco de NGC 6720 ya se ve hoy a
    2 mm, NGC 1514 también está en duda para L3, el riesgo de que L1 quede sin decidir a D 200, el caso malo del signo
    con la ley del 0068, `scripts/matriz_apertura_galaxias.js` («Alcance»), los píxeles sin dato (`sindato_0069.txt`) y
    lo que deja pasar el tope por celda suelta;
  - en `scripts/spike_856_veredicto.js`, que con N la corrida no vale si HOY y LEY son la misma salida. Los seis
    veredictos guardados salen con los mismos bytes;
  - de la revisión del código, que no es la de las reglas: el realce en toda la vista y la regla de los 25″ («Lo que
    decide el dueño»).

## Resultado

Medido el 2026-12-27, una sola vez, con la revisión cerrada en dd78ae2b. **Cumple todos los listones a D 200 y a
D 400.**

| Listón | D 200 | D 400 | La ley de hoy, en ese orden |
|---|---|---|---|
| L1, contraste | 17 de 17 | 20 de 20 | 1 de 17 · 1 de 20 |
| L1 con 1, 2 y 3 DN | 17 de 17 con los tres | 20 de 20 con los tres | 6, 3, 2 de 17 · 9, 2, 2 de 20 |
| L1 con 4 DN | 16 de 16 | 20 de 20 | 2 de 16 · 1 de 20 |
| L3, quemado | 20 de 20 | 20 de 20 | 19 de 20 · 16 de 20 |
| L3, celdas sueltas | 1 de 229 px | 0 de 96 px | 36 de 229 · 25 de 96 |
| Costura | 60 de 60, peor 0,52 DN | 60 de 60, peor 0,24 DN | 36 de 60 · 40 de 60 |
| Sombra y falsos | 120 de 120 celdas sin ninguno | 120 de 120 | 108 de 120 · 99 de 120 |
| Signo | sin fallos | sin fallos | — |

Salidas: `reserva69_d200_ley_0069.txt`, `reserva69_d400_ley_0069.txt`, `reserva69_d200_hoy_0069.txt` y
`reserva69_d400_hoy_0069.txt`. Veredictos: `veredicto_d200_reserva69_0069.txt`, `veredicto_d400_reserva69_0069.txt`,
`veredicto_d200_reserva69_hoy_0069.txt` y `veredicto_d400_reserva69_hoy_0069.txt`. Las láminas `lamina_*_d200.png`
enseñan los objetos con las dos leyes.

A D 200, L1 no juzga NGC 6210, NGC 3242 ni NGC 6826: tienen menos de 50 píxeles exigibles a 5 mm.

Esta ley entre la de hoy, medianas de las dos aperturas (calculadas de las cuatro salidas):

| Pupila | disco | núcleo | cobertura | brillo medio |
|---|---|---|---|---|
| 5 mm | 1,14 | 0,95 | 1,03 | 1,03 |
| 2 mm | 3,97 | 1,59 | 1,61 | 2,60 |
| 1 mm | 12,14 | 3,26 | 2,96 | 7,10 |
| 5 mm, con luz de 0,2 cielos debajo | 0,70 | 0,95 | 0,75 | 0,89 |
| 2 mm, con esa luz | 2,40 | 1,61 | 1,28 | 2,24 |
| 1 mm, con esa luz | 7,71 | 3,23 | 2,76 | 6,20 |

- **Lo que baja, sin luz debajo:** a 5 mm, el núcleo en 30 de 40 celdas (la peor, NGC 5236 a D 200, 0,78) y el brillo
  medio en 13 (la peor, NGC 6826 a D 200, 0,86). A 2 mm, el núcleo en 5, como mucho a 0,95. A 1 mm, nada.
- **Lo que baja con luz debajo:** a 5 mm, la cobertura y el brillo medio en las 40 celdas y el disco en 27 de 28.
  Las peores: cobertura 0,37 (IC 1613 a D 400), brillo medio 0,59 (NGC 247 a D 200) y disco 0,27 (IC 4591 a D 200,
  de 0,51 a 0,14 DN). El disco de NGC 650, de 0,01 DN con la ley de hoy, no se ve con ninguna de las dos.
- **IC 1613, NGC 247 y NGC 6946 siguen casi sin verse** también con esta ley.

Frente a lo predicho:

- r = 1,00 en todos los juzgados en L1, y disco, cobertura y área con el signo escrito.
- **Falla «ningún píxel libre a 250 DN o más»:** los hay en 7 de 120 celdas, cinco de NGC 221 y dos de NGC 1535, con
  5 píxeles como mucho. NGC 6826 y NGC 2392, los señalados en riesgo, no queman ninguno.
- **El brillo medio a 5 mm** sale con otro sentido que la fórmula en NGC 221, NGC 650 y NGC 4736: la fórmula daba que
  bajaba en los tres. NGC 650 y NGC 4736 suben, y NGC 221 da 0,97 a D 200 y 1,00 a D 400.

Visto al mirar los lienzos, y no predicho: **manchas oscuras dentro de NGC 2392, NGC 7009, NGC 6210, NGC 3242 y
NGC 6826**. Con la ley de hoy están en los mismos píxeles, pero apenas se ven a 1 mm. Las deja `ps1QuitarEstrellas`:
borra las fuentes de Gaia que el telescopio no alcanza, y en esas nebulosas hay decenas de fuentes débiles, que
probablemente son nudos de la nebulosa. No lo arregla este ADR: es deuda, #857. L3 se cumple también sin borrar ninguna.

**El límite con el que se borran estrellas no es el de un telescopio concreto.** El simulador borra del parche las
estrellas que el telescopio no alcanza. Las tablas de este ADR usan el límite con transmisión 0,8, la que
`ps1CapaGalaxias` toma si no le dan otra. La página le pasa la de la óptica: con un refractor (0,9) el límite sube hasta
0,13 mag y con un Newton (0,7) baja hasta 0,14. Los 38 objetos ya vistos, repetidos con 0,9 (ficheros `limite09_…`),
cumplen los mismos listones (`veredicto_d200_limite09_0069.txt`, `veredicto_d400_limite09_0069.txt`). De disco,
núcleo, cobertura y brillo medio, solo en dos objetos cambia algo más de un 10 % y de 1 DN (0,05 en la cobertura), y los
dos a D 200: el núcleo de NGC 1068 a 1 mm (de 52 a 66 DN hoy, de 173 a 195 con esta ley) y NGC 6751 a 5 mm, que conserva
su estrella central (núcleo de 32 a 182 DN hoy, de 34 a 163 con esta ley). La reserva no se ha vuelto a pintar.

Después de pintar la reserva solo han cambiado de este ADR el estado, esta sección y dos puntos de «Lo que decide el
dueño» (las estrellas y los huecos). La ley y los umbrales, no.

## Enmienda (30-12-2026, post hoc): de dónde sale el 0,01

- **Qué cambia.** La procedencia de ρ y lo que se puede concluir de su barrido. No cambian la ley, ρ, ningún listón ni
  ningún resultado. El texto de arriba se queda como se escribió; donde diga «sRGB» a secas o que la norma no se ha
  leído, vale esta sección. Vale también para la misma frase de
  `simulador_ocular/docs/adr/0067-preregistro-parche-conserva-contraste-en-pantalla.md` y
  `simulador_ocular/docs/adr/0068-preregistro-parche-sin-sombra-del-realce.md`.
- **La norma ya se ha leído**, en su edición BS EN 61966-2-1:2000, que se declara idéntica a IEC 61966-2-1:1999 con la
  enmienda de 2003. La corrección de 2014 (COR1) no se ha leído. Sus cifras y fórmulas están resumidas en
  `simulador_ocular/docs/notas/norma-srgb-iec-61966-2-1.md`.

  | Fuente | Reflejo | Fracción del blanco (80 cd/m²) |
  |---|---|---|
  | Propuesta de 1996, «Encoding Viewing Flare» | 1,0 % del blanco máximo | 0,01 |
  | Norma, 4.2 f, «Reference veiling glare» | 0,2 cd/m² | 0,0025 |
  | Norma, anexo D (informativo), oficina típica | 5,57 cd/m² | 0,07 |

- **0,01 es de la propuesta de 1996, no de la norma.** El anexo D también habla de un reflejo de referencia del 1 %, pero
  sus cifras solo cuadran si es la reflectancia de la pantalla: 64 lx · 1 % / π = 0,20 cd/m², y 350 lx · 5 % / π =
  5,57 cd/m². Esa lectura es una deducción; la norma no la escribe.
- **El barrido no rechaza 0,0025 por sí solo.** «Los listones rechazan ρ ≤ 0,0025» vale con un juez que supone una
  pantalla de 0,01. Si la ley y el juez suponen la misma pantalla, los dos valores cumplen L1. Objetos de la derivación,
  D 200:

  | ρ de la ley | Juez con 0,01 | Juez con 0,0025 |
  |---|---|---|
  | 0,01 | 8/8 | 8/8 (`deriv_d200_ley_juicio_0.0025_0069.txt`) |
  | 0,0025 | 3/8 (`deriv_d200_ley_reflejo_0.0025_0069.txt`) | 8/8 (`deriv_d200_ley_reflejo_0.0025_juicio_0.0025_0069.txt`) |

  Con ρ = 0,0025 y el juez de 4 DN falla un objeto de 8 (NGC 5457, 0,65), igual que en el barrido: ese juez no supone
  ningún reflejo. No se ha medido a D 400 ni en la reserva.
- **Lo que cuesta 0,01 si la pantalla es otra.** El contraste de la luz débil que llega al ojo, entre el real, es
  (Lb + 0,01) / (Lb + ρ de la pantalla), sin contar el realce (`factor_reflejo_0069.txt`):

  | Pantalla | 5 mm | 2 mm | 1 mm |
  |---|---|---|---|
  | La de la norma, 0,0025 | 1,77 | 3,05 | 3,69 |
  | Oficina típica del anexo D, 0,07 | 0,22 | 0,16 | 0,15 |

- **Por qué se queda en 0,01.** Está entre los dos casos de la norma y es el valor con el que se midió la reserva. Es una
  elección, no una medida ni una cifra de la norma. Bajarlo a 0,0025 apaga los objetos débiles: el disco de NGC 5457 a
  1 mm pasa de 3,07 a 0,99 DN (`deriv_d200_ley_0069.txt`, `deriv_d200_ley_reflejo_0.0025_0069.txt`). Cambiar la ley pide
  otro prerregistro y otros objetos, porque esta reserva ya está gastada.
- **Aviso de la norma.** Su anexo E (informativo) suma el reflejo igual que aquí, pero avisa de que compensar solo el
  reflejo, sin un modelo de apariencia del color, no da la apariencia. Esta ley solo dice conservar el contraste.
