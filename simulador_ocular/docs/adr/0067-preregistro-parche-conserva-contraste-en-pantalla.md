Fecha: 2026-12-24
Estado: medido: **no se adopta** (falla el borde en la reserva). Producción sin cambio
Ticket #856. Toca producción: `resources/js/bitacora-gaia-render.js`, `resources/js/bitacora-ps1.js`.
Enmienda a: `0059-el-difuso-con-mascara-se-pinta-como-luminancia.md` (la ley con la que se pinta el parche de PS1, máscara 0; el glow del globular sigue igual)

# 0067 · Prerregistro: el parche de PS1 conserva en pantalla el contraste del ocular

## Lo que decide el dueño

La ley nueva choca con dos listones del ADR 0059. Con ellos se cerró #786 y se subió a producción el
2026-12-14 (<https://github.com/azarquiel/bitacoraestelar.app/issues/786#issuecomment-7716952459>),
aunque el 0059 sigue «pendiente del juicio del dueño»:

- **Su L1 pedía que el disco a pupila 1 mm quedara en 0,30 o menos del de 5 mm.** Con esta ley queda
  en 0,50-0,92. Lo servido hoy da 0,03-0,17, así que hoy el objeto desaparece al cerrar la pupila.
- **Su L2 pedía a 5 mm al menos 0,90 de lo que había antes de #786.** Con esta ley tres objetos
  quedan por debajo: NGC 5194 0,87, NGC 5457 0,84 y NGC 2068 0,80. Lo servido hoy está más abajo.

Además:

- a pupila 5 mm la mejora es pequeña (de un 9 a un 17 % más que hoy); la grande está a 2 y 1 mm;
- **con cielo claro y pupila grande el objeto sale más apagado que hoy**, hasta la mitad (tabla de
  «Alcance»). Es lo que da conservar el contraste. La alternativa `suelo` lo evita, pero
  suspende L1 con cielo claro («Alternativas»);
- **las estrellas que el parche conserva en su imagen salen más blancas**, porque son parte de ella: a
  1 mm, los píxeles a 250 DN o más pasan de 33 a 888 en NGC 6888 y de 0 a 87 en NGC 5457;
- **con la sala a oscuras y una pantalla de negro real no hay reflejo que compensar**, y esta ley
  exagera el contraste (Lb + 0,01)/Lb veces: 2,4 a pupila 5 mm, 9,6 a 2 mm y 28 a 1 mm (36 contra
  el fondo del lienzo, que a 1 mm es más oscuro que Lb). La de hoy lo exagera 2 veces siempre;
- **con cielo muy oscuro y pupila de 1 mm el parche se despega del fondo como 1 DN**: a SQM 22 pasa en
  los ocho objetos («Alcance»);
- no vuelve a la ley anterior a #786: es la luminancia del 0059 más el reflejo de la pantalla.

## Contexto

ADR 0059 (#786) pinta el difuso con máscara sumando su luminancia a la del cielo:

    L = Lb + 2·x·Lb        x = F/Fcielo, Lb = luminancia pintada del cielo, 0 a 1

El 2 es `PS1.realceMax`, el techo de `realzarPerceptual` para las capas con imagen. Actúa siempre:
sin él, el realce multiplicaría F por más de 14 con cualquier x entre 0,01 y 100.

Al cerrar la pupila el cielo del ocular se oscurece y Lb baja con él: a SQM 21, el fondo pintado pasa
de 21 DN a 5 mm a 4 DN a 2 mm y 1 DN a 1 mm (columna «fondo» de `hoy.txt`). El objeto baja en la misma
proporción, como en la retina. Pero la pantalla no es negra: la luz de la sala que refleja se suma a
fondo y objeto. Con reflejo ρ, el contraste que llega al ojo es

    (L − Lb) / (Lb + ρ) = 2·x·Lb / (Lb + ρ)

y se va a 0 con Lb. H2c da el objeto por visible y la pantalla no lo enseña. Es el caso malo «doble
atenuación» que el propio 0059 quería evitar.

El 0059 no lo vio porque su arnés (`scripts/harness_ley_difusa_786.js`) monta el parche a mano y no
pasa el techo: predijo para NGC 5457 23,08 → 7,66 → 1,89 DN (`validacion/786/resumen.txt`) y
producción sirve 5,37 → 1,20 → 0,21 (`validacion/856/hoy.txt`). Los «unos 2 DN» a 1 mm con los que se
cerró #786 no se han servido nunca.

### Arnés y línea base

`node scripts/harness_reflejo_pantalla_856.js` entra por `ps1CapaGalaxias`, como el simulador: con el
techo y quitando las estrellas de Gaia. D 200 mm, SQM 21, T 0,9, ojo de 7 mm, AFOV 52°, lienzo de
720 px, pupila 5, 2 y 1 mm. Las leyes que se comparan las monta `scripts/spike_856_casos.js` sobre el
código de 10f50ba8. Todo está en `simulador_ocular/docs/validacion/856/`.

Disco = DN medios sobre el fondo en el anillo de 1′ a 3′. En cada casilla: antes de #786
(`antes.txt`) / hoy (`hoy.txt`) / esta ley (`prediccion.txt`):

| Objeto | 5 mm | 2 mm | 1 mm | D/1 ÷ D/5 |
|---|---|---|---|---|
| NGC 5194 | 11,25 / 8,51 / 9,81 | 9,06 / 2,38 / 8,71 | 5,77 / 0,46 / 6,62 | 0,51 / 0,05 / 0,67 |
| NGC 3031 | 15,89 / 12,74 / 14,46 | 13,29 / 4,08 / 13,03 | 9,22 / 0,91 / 10,54 | 0,58 / 0,07 / 0,73 |
| NGC 5457 | 7,42 / 5,37 / 6,22 | 5,03 / 1,20 / 4,75 | 2,81 / 0,21 / 3,22 | 0,38 / 0,04 / 0,52 |
| NGC 4594 | 7,00 / 5,50 / 6,31 | 5,52 / 1,59 / 5,41 | 3,65 / 0,36 / 4,22 | 0,52 / 0,07 / 0,67 |
| NGC 1952 | 11,67 / 9,26 / 10,61 | 9,42 / 2,86 / 9,27 | 6,57 / 0,63 / 7,53 | 0,56 / 0,07 / 0,71 |
| NGC 2068 | 3,71 / 2,54 / 2,98 | 2,50 / 0,52 / 2,28 | 1,32 / 0,07 / 1,49 | 0,36 / 0,03 / 0,50 |
| NGC 6888 | 1,63 / 1,41 / 1,54 | 1,28 / 0,52 / 1,39 | 1,02 / 0,22 / 1,32 | 0,63 / 0,16 / 0,86 |
| NGC 7635 | 0,82 / 0,76 / 0,85 | 0,73 / 0,35 / 0,85 | 0,58 / 0,13 / 0,78 | 0,71 / 0,17 / 0,92 |

## Decisión (prerregistro)

### Ley

    L = L_resto + (Fp/Fcielo)·(Lb + ρ)        ρ = 0,01

- `Fp` es el flujo del parche después de su rampa de opacidad (`ps1Opacidad`, umbral H2c), que no
  cambia. `L_resto` es lo que da la ley de hoy (`0064-preregistro-niebla-y-velo-como-luminancia.md`) para el resto del difuso del píxel —niebla,
  velo—, y vale Lb si no hay nada. Lb lleva el suelo de siempre (`SB_SUELO_PINTADO`, 25,08) y el fondo
  del lienzo no: con cielo oscuro y pupila cerrada el parche arranca algo por encima del fondo
  («Alcance»).
- Con ella (L − Lb)/(Lb + ρ) = Fp/Fcielo: el contraste en pantalla es el del ocular a cualquier pupila
  y con cualquier cielo. El parche deja de usar gamma y techo; el techo se queda para la niebla y el
  velo que se repintan con él.
- El flujo del parche va aparte (`cielo.difusoParche`) y no por máscara 0. Con máscara, la ley cubriría
  la huella entera, y la niebla y el velo cambiarían de ley en su borde (caso `mascara0`).
- ρ = 0,01 sale de la definición de sRGB, no de estos datos: «Encoding viewing flare is specified to be 1.0% of the
  maximum white-luminance level» (W3C, *A Standard Default Color Space for the Internet – sRGB*, 1.10,
  5-11-1996, tabla 0.1, <https://www.w3.org/Graphics/Color/sRGB.html>). El mismo texto da un 5 % para
  una sala típica y recomienda usar el de codificación «for most situations». Es la propuesta de
  1996, que la norma IEC 61966-2-1 sustituyó; la norma es de pago y no se ha leído, y una tabla
  comparativa de IS&T Reporter 16-5 (octubre de 2001, p. 7) le atribuye el mismo 1 %.

No se tocan: K de H2c (`0001-h2c-es-la-capa-perceptual-del-modelo-de-cumulos.md`), glow del globular
(`0057-el-glow-del-globular-se-pinta-como-luminancia.md`), niebla y velo fuera del parche (ADR 0064),
placas (#822) ni las estrellas que se dibujan del catálogo. Las que el parche conserva en su imagen son
parche y sí cambian.

### Qué decide la corrida y qué no

El render es determinista y las 24 celdas de arriba ya se han visto: **en la derivación los listones
son post-hoc**. Lo que queda por decidir es:

- **la reserva**: nueve objetos, y la derivación a D 400. Con esta ley y este arnés no se ha medido
  ninguno. Con las leyes y el arnés del 0059 sí: NGC 6720 y la derivación a D 400 (`validacion/786/`);
- **las filas de campo**: observaciones reales de M101 y NGC 891, sin medir;
- **la implementación**: producción tiene que reproducir `prediccion.txt` cifra a cifra;
- **el juicio del dueño** en producción, que es la puerta final.

L1 es casi una tautología para esta ley: juzga con el mismo modelo de reflejo con el que se pinta.
Sirve para rechazar leyes, no para probar que ρ sea correcto. Que la ley de hoy falle no depende de
ese modelo: sin suponer reflejo alguno cumple L1 en 1 objeto de 8 (tabla de sensibilidad), porque a
1 mm el fondo pintado es 1 DN y lo que se le suma se pierde al redondear a enteros.

Las filas de campo añaden un hecho de fuera del modelo, que el objeto se vio, pero se juzgan con el
mismo umbral de pantalla. Independiente del todo solo es el ojo del dueño.

### Predicción

Cobertura = de los píxeles que H2c da por visibles, los que la pantalla enseña (contraste ≥ 0,06 con
el reflejo sumado). r = la menor cobertura a 2 y 1 mm entre la de 5 mm. La cuota de ≥ 250 DN va sin
estrellas y con ellas (ver L3).

| Objeto | visibles px | cobertura hoy | r hoy | cobertura esta ley | r esta ley | ≥ 250 sin estrellas, %, hoy / esta ley | con ellas, hoy / esta ley |
|---|---|---|---|---|---|---|---|
| NGC 5194 | 2896 · 15166 · 50105 | 0,71 · 0,41 · 0,14 | 0,20 | 0,72 · 0,71 · 0,73 | 0,98 | 0,0 / 0,0 | 0,0 / 0,0 |
| NGC 3031 | 3737 · 17652 · 51441 | 0,63 · 0,42 · 0,26 | 0,41 | 0,66 · 0,68 · 0,75 | 1,04 | 0,4 / 0,5 | 0,7 / 0,7 |
| NGC 5457 | 5372 · 22664 · 58164 | 0,52 · 0,25 · 0,07 | 0,14 | 0,54 · 0,55 · 0,61 | 1,02 | 0,0 / 0,0 | 0,1 / 0,1 |
| NGC 4594 | 1444 · 7428 · 24906 | 0,72 · 0,51 · 0,29 | 0,39 | 0,75 · 0,75 · 0,78 | 1,00 | 0,4 / 0,8 | 0,5 / 0,9 |
| NGC 1952 | 1799 · 9692 · 33670 | 0,77 · 0,57 · 0,30 | 0,39 | 0,79 · 0,81 · 0,84 | 1,02 | 0,0 / 0,0 | 0,0 / 0,1 |
| NGC 2068 | 1274 · 6444 · 20340 | 0,73 · 0,33 · 0,10 | 0,13 | 0,76 · 0,72 · 0,70 | 0,92 | 0,0 / 0,0 | 0,2 / 0,2 |
| NGC 6888 | 2979 · 17272 · 62581 | 0,50 · 0,24 · 0,09 | 0,19 | 0,53 · 0,47 · 0,43 | 0,83 | 0,8 / 1,0 | 1,4 / 1,6 |
| NGC 7635 | 228 · 1258 · 3291 | 0,39 · 0,17 · 0,09 | 0,24 | 0,43 · 0,38 · 0,42 | 0,88 | — / — | 0,0 / 1,3 |

**Signo por celda:** esta ley pinta más que hoy si Lb < 0,01, es decir, con el fondo pintado por
debajo de 25 DN, y menos si Lb > 0,01. A SQM 21 y T 0,9 el cruce está en 5,9 mm de pupila; a SQM 20,
en 3,7; a SQM 19, en 2,3; a SQM 18, en 1,5 (7·√(0,01·F_blanco/(Fcielo·T))). Por tanto sube en las 24
celdas de derivación, en toda la reserva y en todas las filas de campo (158×, pupila de 1,3 a 2,8
mm).

**En la reserva:** L1 se cumple en todos los objetos juzgados y la ley de hoy no lo cumple en
ninguno. Abell 12 es pequeña y puede quedar sin juzgar. Riesgo previsto en L3: el núcleo de NGC 1068.
La fórmula satura con x ≥ 57 a 5 mm (μ ≈ 16,6) y con x ≥ 96 a 1 mm (μ ≈ 16,0); en el lienzo los picos
compactos llegan antes, porque `adaptacionLocal` les suma realce después.

**En el campo**, a 158×:

| Fila | Estado | Margen H2c, dex | Cobertura hoy | Cobertura esta ley |
|---|---|---|---|---|
| M101, 450 mm, SQM 21,3 | visto | −0,01 | < 0,50 | 0,55-0,65 |
| M101, 300 mm, SQM 21,2 | lateral | −0,16 | < 0,50 | 0,55-0,65 |
| M101, 200 mm, SQM 21,4 | lateral | −0,24 | < 0,50 | 0,55-0,65 |
| NGC 891, 450 mm, SQM 21,2 | visto | +0,03 | < 0,50 | 0,5-0,8 |
| NGC 891, 300 mm, SQM 21,4 | lateral | −0,06 | < 0,50 | 0,5-0,8 |
| NGC 891, 200 mm, SQM 21,4 | lateral | −0,20 | < 0,50 | 0,5-0,8 |
| NGC 891, 200 mm, SQM 21,0 | no visto | −0,29 | no se juzga | no se juzga |

El margen es el del brillo medio del objeto (`experimentos/prerregistro_corte_crumey.md`), y la
rampa de H2c juzga píxel a píxel: aunque la media quede por debajo del umbral, el centro puede
pasar. En la fila no vista eso significa que esta ley puede enseñar el centro de NGC 891 donde la de
hoy lo esconde. Se informa y no se juzga: si ese centro se ve o no lo decide H2c, que aquí no
cambia.

### Casos malos (calculados antes de fijar los listones)

| Caso | Qué es | Cifra | Lo rechaza |
|---|---|---|---|
| `hoy.txt` | la ley servida | r 0,13-0,41 | L1, 0 de 8 |
| `reflejo_0.txt` | luminancia sin reflejo ni realce | r 0,09-0,42 | L1, 0 de 8 |
| `reflejo_0.0025.txt` | reflejo corto | r 0,60-0,88 | L1, 5 de 8 |
| `hoy.txt` y `reflejo_0.0025.txt`, NGC 5457 a 2 y 1 mm | las filas de campo van con esa pupila | cobertura 0,25 · 0,07 y 0,34 · 0,33 | L2 |
| `reflejo_0.05.txt` | el 5 % que la misma norma da para una sala típica | cuota hasta 3,6 % | L3, 4 de 7 |
| `pedestal_mascara0.txt` | la ley en toda la huella, con luz difusa debajo | salto 5,0 · 7,0 · 7,0 DN a 5 · 2 · 1 mm y 245 falsos, hasta 148 en una celda | borde y falsos |
| `antes.txt` | contraste con gamma y techo, anterior a #786 | r 0,75-1,02 | solo L4 |
| `cielo_21_suelo.txt` | ganancia que no baja de la de hoy | igual que esta ley hasta 5,9 mm | solo L4, a 7 mm |

### Listones

Qué juzga cada uno, siempre sobre cifras sin redondear: L1 y L3, la derivación, la reserva y D 400, en
las celdas sin pedestal; L2, solo el campo; falsos y borde, todas las celdas, con pedestal y sin él,
incluida la fila no vista. Lo demás que imprime el arnés se informa y no se juzga:

- **L1 (lo visible se sigue viendo):** r ≥ 0,70 en cada objeto. Se juzga con 50 píxeles visibles o
  más a 5 mm y en alguna de las otras dos pupilas, y con 50 enseñados a 5 mm, que son el divisor de
  r. Si a 5 mm hay 50 visibles y la pantalla no enseña ninguno, el objeto no cumple.
- **L2 (lo que se vio, se ve):** en cada una de las seis filas vistas o laterales de la tabla de
  campo, cobertura ≥ 0,50: la pantalla enseña al menos la mitad de lo que H2c da por visible. Se
  juzga con 50 píxeles visibles o más. Esas observaciones son parte de las 12 que calibraron H2c (ADR
  0001): no prueban el umbral, prueban la pantalla.
- **L3 (no quemar el objeto):** ≤ 2 % de los píxeles visibles libres de estrellas a 250 DN o más, en
  las celdas con 500 libres o más; por objeto cuenta su peor celda. Libre = fuera de la máscara de
  toda estrella de Gaia (`ps1RadioMascaraAs`), salvo los 0,3′ centrales, que cuentan siempre porque
  Gaia da los núcleos de las galaxias como fuentes. Con las estrellas dentro el listón medía otra
  cosa: en NGC 6888 a 1 mm, los 888 píxeles saturados son residuos de estrella y la central, WR 136.
  La cuota con estrellas se informa al lado. Un objeto sin lista
  de Gaia no se juzga.
- **L3 admite un objeto fuera** entre los nueve de la reserva y otro en la derivación a D 400, con
  tope del 4 %; se nombran. Motivo: una pantalla con un 1 % de reflejo no representa contrastes de más
  de 96.
- **L4 (la expresión, píxel a píxel):** `scripts/test_glow_luminancia_780.js` a pupila 7, 5, 2 y 1
  mm y x = 0,3, 3 y 30, con margen de 10⁻³ DN: un píxel de parche solo y otro de parche sobre niebla
  siguen la ley; globular y difuso sin parche, con `perceptual` y sin él, no cambian. Se escribe
  antes de tocar producción y tiene que salir rojo.
- **Falsos y borde:** 0 píxeles enseñados sin que H2c los dé, |salto| ≤ 1 DN. Que los píxeles
  visibles sean los mismos que con la ley de hoy es un control, no un listón: se comparan los recuentos
  a mano y no puede fallar si no se toca el flujo. Salto = DN sobre el fondo en el 5 % de píxeles
  pintados con menos luz del parche. Se juzga a SQM 21 en la derivación, la reserva y D 400, con luz
  difusa debajo (pedestal de 0,2 veces el cielo) y sin ella, y en las filas de campo. Sin pedestal
  los falsos salen 0 casi por construcción. El salto no del todo: con ρ de 0,03 y 0,05 baja de −1 DN en
  NGC 5194 (`reflejo_0.03.txt`, `reflejo_0.05.txt`), sin costura que lo explique; la causa no está
  aislada. Con ρ = 0,01 no pasa en la derivación, pero podría en un objeto compacto y brillante de la
  reserva (NGC 6720, NGC 1068). Si pasa, suspende igual. A otro
  SQM se informa y no se juzga: en NGC 1952 a SQM 19,5 y 5 mm el salto es 0,9 DN con esta ley y con la
  de hoy, por el redondeo a enteros.

**Veredicto:** se adopta si se cumplen todos. Si falla uno, producción no cambia y el informe lo
dice. Un incumplimiento suspende aunque no se llegue al mínimo de juzgados: «sin decidir» es solo no
llegar a ese mínimo sin ningún incumplimiento. En L3, incumplir es pasar del objeto o del 4 % admitidos. No se buscan listones nuevos ni hay excepciones para fallos que la ley de hoy comparta. Si se
cumplen todos y el dueño dice que no, la PR no se mergea y producción tampoco cambia. Una celda que no
se pinta sin motivo declarado (sin textura, sin fila en el banco) anula la corrida: el arnés acaba con
error. En la reserva y en el campo, «sin textura» obliga a repetir la corrida, y los sha256 se comprueban
antes. El arnés imprime L3 contra el 2 %; el objeto admitido y su 4 % se miran a mano, con «≥ 250
libres» entre «libres px». Cuándo hay bastante para decidir, fijado ahora:

- la reserva decide L1 y L3 con 6 objetos juzgados de 9, y la derivación a D 400 con 6 de 8; el
  campo decide L2 con 4 filas de 6;
- si L1 se queda sin decidir en la reserva o a D 400, producción no cambia;
- si son L2 o L3 los que se quedan sin decidir, no suspenden a la ley y el informe dice que esa
  pregunta sigue abierta.

Los umbrales (0,06, 0,70, 0,50, 2 % y 4 %, 50 y 500 píxeles, 0,3′, 1 DN) son post-hoc: se fijaron con
la derivación a la vista. Aceptarlos es decisión del dueño, y la toma al mergear. Margen: L1, 0,83
frente a 0,70 (×1,2) y 0,41 del caso `hoy` (×1,7); L3, 1,0 % frente a 2 % (×2) y 3,6 % del reflejo 0,05 (×1,8); borde, 0,3
DN frente a 1 y a los 5 de `mascara0`. L2 es el más justo: en la derivación NGC 5457 (M101) da 0,55
a 2 mm y 0,61 a 1 mm con esta ley, y 0,25 y 0,07 con la de hoy. El 0,06 son a 5 mm los 2 DN del
L0 del 0059 (0,061). A 2 y 1 mm, 2 DN se quedan en 0,054 y 0,059, así que ahí el juez pide 3.

### Cómo se corren la reserva y el campo

    node scripts/spike_856_casos.js f --conjunto reserva --texturas DIR --pedestal 0.2
    node scripts/spike_856_casos.js f --conjunto derivacion --d 400 --pedestal 0.2
    node scripts/spike_856_casos.js f --conjunto campo --texturas DIR

Y las tres otra vez con la ley de hoy, para comparar los píxeles visibles y saber qué falla ya:
`node scripts/harness_reflejo_pantalla_856.js --git 10f50ba8` con las mismas opciones. DIR lleva las
texturas de seis galaxias que sirve producción: pesan 32 MB y no van al repo; sus URL, sus sha256 y
las consultas de las listas de Gaia (`scripts/fixtures/gaia/`) están en `texturas_reserva.txt`.

### Alternativas descartadas

- **`suelo`**, L = Lb + x·max(2·Lb, Lb + 0,01): nunca pinta menos que hoy. Su 2 es `realceMax`, un techo
  puesto a mano sin fuente (`0004-nada-de-parametros-esteticos-para-tapar-fotometria.md`), y con cielo
  claro enseña hasta el doble del contraste del ocular.
  Suspende L1 con cielo claro, porque a 5 mm enseña más y a 1 mm lo mismo que esta ley: r 0,69 en NGC
  5457 a SQM 19,5, y 0,49, 0,28 y 0,51 en NGC 5457, NGC 1952 y NGC 2068 a SQM 18 (`cielo_19.5_suelo.txt`,
  `cielo_18_suelo.txt`). Es la opción si el dueño no acepta la pérdida con cielo claro: cambia una
  línea.
- **Quitar el techo:** a 5 mm da 37,17 DN en NGC 5194 (`validacion/786/resumen.txt`), más del triple de
  los 11,25 de antes de #786, y sigue sin contar el reflejo.
- **Reflejo del 5 %** (sala típica): lo rechaza L3.
- **Aclarar la vista entera** (`SB_CIELO_BLANCO`): mueve cielo, estrellas y globulares.
- **Recalibrar K de H2c:** lo prohíbe el ADR 0001, y no es la causa: H2c ya da estos objetos por visibles.

### Puntos de CODING_STANDARDS § Prerregistros

- **Caso malo rechazado:** los ocho de la tabla. L1 y L3 no separan esta ley ni de `antes` ni de
  `suelo`, y L2, que solo pide un mínimo de cobertura, tampoco; L4 sí.
- **Potencia en todo el rango libre:** ρ no se ajusta, pero se barre de 0 a 0,05. Los listones dejan
  pasar de 0,005 a 0,025: acotan ρ, no lo eligen. Con el objeto que L3 admite fuera de la derivación
  pasaría también 0,03 (6 de 7, 2,2 %), pero ahí lo para el borde (22 de 24 celdas). 0,0125, que suma el velo propio del monitor (0,2 de 80
  cd/m² en la tabla de IS&T), pasa igual. Entre dos valores del barrido no hay sorpresas en L3: L
  crece con ρ en cada píxel, así que su cuota no puede bajar.

| Reflejo | r, mínimo–máximo | L1 | ≥ 250 sin estrellas, máximo | L3 | con estrellas, máximo |
|---|---|---|---|---|---|
| 0 | 0,09–0,42 | 0 de 8 | 0,5 % (NGC 6888) | 7 de 7 | 0,9 % |
| 0,0025 | 0,60–0,88 | 5 de 8 | 0,6 % (NGC 6888) | 7 de 7 | 1,0 % |
| 0,005 | 0,73–0,98 | 8 de 8 | 0,7 % (NGC 6888) | 7 de 7 | 1,2 % |
| 0,0075 | 0,80–1,02 | 8 de 8 | 0,9 % (NGC 6888) | 7 de 7 | 1,4 % |
| **0,01** | 0,83–1,04 | 8 de 8 | 1,0 % (NGC 6888) | 7 de 7 | 1,6 % |
| 0,0125 | 0,85–1,05 | 8 de 8 | 1,1 % (NGC 6888) | 7 de 7 | 1,7 % |
| 0,015 | 0,86–1,07 | 8 de 8 | 1,2 % (NGC 6888) | 7 de 7 | 1,8 % |
| 0,0175 | 0,86–1,08 | 8 de 8 | 1,4 % (NGC 6888) | 7 de 7 | 2,1 % |
| 0,02 | 0,86–1,08 | 8 de 8 | 1,4 % (NGC 4594) | 7 de 7 | 2,2 % |
| 0,025 | 0,87–1,09 | 8 de 8 | 1,9 % (NGC 4594) | 7 de 7 | 2,5 % |
| 0,03 | 0,86–1,09 | 8 de 8 | 2,2 % (NGC 4594) | 6 de 7 | 2,7 % |
| 0,04 | 0,87–1,09 | 8 de 8 | 3,1 % (NGC 4594) | 5 de 7 | 3,2 % |
| 0,05 | 0,86–1,10 | 8 de 8 | 3,6 % (NGC 4594) | 4 de 7 | 3,6 % |

- **Referencia no degenerada:** r divide por la cobertura a 5 mm del mismo objeto; la menor es 0,43
  (NGC 7635, 97 píxeles enseñados de 228 visibles). Los mínimos de objetos y filas están en «Veredicto».
- **Grados de libertad:** ninguno ajustado. ρ sale de la norma.
- **Forma separada de la amplitud:** L1 es una razón (forma con la pupila); L3 pone techo a la
  amplitud; L4 fija la expresión. Ningún listón juzga la amplitud a 5 mm: se declara arriba y la
  acepta el dueño.
- **Signo predicho:** por celda, en «Predicción».
- **Controles del mismo régimen:** la reserva son galaxias y nebulosas con parche de PS1 por la
  misma ruta y el mismo arnés: NGC 6720, NGC 7008, Abell 12, NGC 891, NGC 7331, NGC 4565, NGC 253, NGC
  4826 y NGC 1068. NGC 1931 no entra: su textura es de IPHAS (`0060-ngc-1931-se-pinta-con-una-textura-iphas.md`) y no está en el banco del
  arnés.
- **Control nulo medido:** la misma celda con luz difusa debajo (0,2 veces el cielo) y sin ella, en las
  24 celdas de la derivación. El parche es el mismo, así que nada debería cambiar. Con esta ley
  (`pedestal_prediccion.txt`) la cobertura se mueve 0,03 como mucho, r 0,04, el disco 0,24 DN, y el
  salto queda entre −0,10 y 0,27 DN sin falsos. Con la de hoy (`pedestal_hoy.txt`) la cobertura se
  mueve hasta 0,61, el disco hasta 2,26 DN, el salto es de 4,0 DN a 5 mm y hay 7 falsos.
- **Sensibilidad al juez:** el veredicto de L1 no depende del reflejo ni del umbral con que se juzga
  (ficheros `juicio_*` de `validacion/856/`).

| Juez | r hoy | L1 hoy | r esta ley | L1 esta ley |
|---|---|---|---|---|
| sin reflejo | 0,41–0,72 | 1 de 8 | 0,97–1,17 | 8 de 8 |
| reflejo 0,0025 | 0,49–0,80 | 3 de 8 | 1,16–1,42 | 8 de 8 |
| reflejo 0,005 | 0,24–0,52 | 0 de 8 | 0,96–1,18 | 8 de 8 |
| **reflejo 0,01, umbral 0,06** | 0,13–0,41 | 0 de 8 | 0,83–1,04 | 8 de 8 |
| reflejo 0,05 | 0,02–0,25 | 0 de 7 | 0,73–0,99 | 8 de 8 |
| umbral 0,03 | 0,24–0,52 | 0 de 8 | 0,96–1,18 | 8 de 8 |
| umbral 0,12 | 0,05–0,39 | 0 de 8 | 0,85–1,09 | 8 de 8 |

  El reflejo 0,005 y el umbral 0,03 dan las mismas cifras porque el lienzo va en DN enteros: los dos
  piden 2 DN sobre el fondo a 5, 2 y 1 mm.

- **Alcance:** abajo.

### Alcance

L1 se juzga a SQM 21. Con cielo más claro (disco en DN, hoy / esta ley / `suelo`; ficheros `cielo_*`):

| SQM | Objeto | 7 mm | 5 mm | 2 mm | 1 mm |
|---|---|---|---|---|---|
| 19,5 | NGC 5194 | 5,89 / 3,65 / 5,89 | 3,91 / 2,78 / 3,91 | 0,89 / 1,39 / 1,39 | 0,18 / 0,95 / 0,95 |
| 19,5 | NGC 5457 | 4,15 / 2,56 / 4,15 | 2,71 / 1,98 / 2,71 | 0,45 / 0,69 / 0,69 | 0,10 / 0,43 / 0,43 |
| 19,5 | NGC 1952 | 6,39 / 3,95 / 6,39 | 4,31 / 3,05 / 4,31 | 1,12 / 1,72 / 1,72 | 0,29 / 1,35 / 1,35 |
| 19,5 | NGC 2068 | 1,09 / 0,70 / 1,09 | 0,85 / 0,64 / 0,85 | 0,13 / 0,20 / 0,20 | 0,02 / 0,11 / 0,11 |
| 18,0 | NGC 5194 | 1,40 / 0,68 / 1,40 | 0,95 / 0,58 / 0,95 | 0,15 / 0,12 / 0,15 | 0,04 / 0,06 / 0,06 |
| 18,0 | NGC 5457 | 0,87 / 0,41 / 0,87 | 0,63 / 0,38 / 0,63 | 0,15 / 0,12 / 0,15 | 0,05 / 0,07 / 0,07 |
| 18,0 | NGC 1952 | 1,56 / 0,79 / 1,56 | 1,13 / 0,67 / 1,13 | 0,21 / 0,16 / 0,21 | 0,03 / 0,06 / 0,06 |
| 18,0 | NGC 2068 | 0,18 / 0,09 / 0,18 | 0,09 / 0,06 / 0,09 | 0,02 / 0,01 / 0,02 | 0,01 / 0,01 / 0,01 |

A SQM 18 y 1 mm el disco se queda por debajo de 0,1 DN con las tres leyes, y NGC 1952 no cumpliría L1
(r 0,38; hoy 0,06).

Con cielo más oscuro, SQM 22 (`cielo_22_prediccion.txt`, `cielo_22_hoy.txt`; se informa y no se juzga),
esta ley cumple L1 en 8 de 8, con r de 0,89 a 1,05, y la de hoy en 0 de 8. A 5 mm el disco sube de 1,6
a 1,8 veces. A 1 mm aparece un escalón: el fondo del lienzo es 0,38 DN, que se redondea a 0, y el
parche arranca en Lb, 1,22 DN por el suelo de 25,08. Sin luz difusa debajo el salto va de 0,92 a 1,60
DN, y la cobertura, de 0,71 a 0,98, sale inflada por él; con ella el salto no pasa de 0,59. A 5 mm hay
otro salto, de −1,21 DN en NGC 5194, sin causa aislada. No se corrige aquí: arrancar la ley en el fondo
del lienzo sería otra ley.

- **Fuera:** M31, M33 e IC 342 no caben en su parche y siguen sin capa de imagen. NGC 6946 no está en el
  banco del arnés: sus tres filas de campo no se miden.
- **Bajo el parche:** `ps1CapaGalaxias` repinta el difuso entero sin la θ de la niebla (bug previo que
  declaran el ADR 0064 y `0023-la-niebla-se-juzga-con-h2c-a-la-escala-de-ricco.md`). No se toca.
  Lo que cambia es que niebla y velo dejan de llevar allí la
  máscara 0 y recuperan su umbral, que en esa llamada es el de `C_MAG` (ADR 0064), y un globular bajo
  el parche recupera su máscara 1. Lo único que mide luz difusa bajo un parche es
  `pedestal_prediccion.txt`.
- **Formulario de registro:** su imagen sale de la misma ruta, así que cambia igual.
- **Arneses con la ley de pantalla anterior:** `scripts/harness_m104_nucleo.js`,
  `scripts/harness_m104_experimento_400x.js`, `scripts/harness_interbrazos.js`,
  `scripts/harness_deficit_mezcla.js`, `scripts/harness_regresion_nan.js` y
  `scripts/harness_soporte_rampa.js` pintan el parche con gamma y techo. Lo que concluyen del flujo
  vale; sus DN ya no son los de producción.
- **Listas de Gaia nuevas:** las lee también `scripts/harness_l1_equivalencia.js`, con la misma lista en
  los dos caminos que compara. Pueden mover sus cifras, no su pregunta.
- **Deuda:** quedan dos leyes de luminancia, la del parche y la de globular, niebla y velo: #857.

### Invariantes (se comprueban al implementar)

- I1. `node scripts/harness_reflejo_pantalla_856.js` sobre producción reproduce `prediccion.txt`,
  `cielo_21_prediccion.txt`, `cielo_19.5_prediccion.txt`, `cielo_18_prediccion.txt` y
  `pedestal_prediccion.txt` cifra a cifra.
- I2. `node scripts/harness_halo_ab_779.js` da la misma salida con y sin el cambio (globular).
- I3. `node scripts/harness_niebla_velo_799.js --ley prod` da la misma salida con y sin el cambio.
- I4. `scripts/test_placa_ley_contraste_799.js` y `scripts/test_niebla_abiertos.js` en verde.
- I5. `node scripts/bateria.js` en verde salvo `ESPERADOS`.
- I6. Dos renders seguidos con el mismo `cielo` dan los mismos bytes. El flujo del parche se
  acumula, y un búfer sin limpiar lo doblaría en el segundo.

### Revisión

- **Primera ronda, sobre 5a56ace9**, antes de medir nada reservado. Huecos y dónde se cierran:
  - L3 contaba residuos de estrella, no el objeto: ahora cuenta solo píxeles libres («Listones»);
  - L2 pedía un orden que pone H2c y no la ley de pintado: ahora pide cobertura («Listones»);
  - los fallos compartidos con la ley de hoy quedaban exentos, también cuando esta los agravaba: sin
    excepciones («Veredicto»);
  - el juez solo se había barrido hacia arriba: ahora también 0, 0,0025 y 0,005 («Puntos»);
  - no se decía qué pasa con la sala a oscuras («Lo que decide el dueño») ni con dos renders
    seguidos (I6);
  - L2 no tenía caso malo, ni se decía que sus observaciones calibraron H2c («Casos malos», L2);
  - la reserva no se podía correr: NGC 1931 fuera del banco, y sin órdenes ni origen de texturas y
    listas («Cómo se corren la reserva y el campo»);
  - no se decía qué pasa si un conjunto no decide, si el dueño dice que no o si una celda no se pinta
    («Veredicto»), ni qué celdas juzga el borde, que el arnés imprimía redondeado y no juzgaba;
  - el divisor de r podía ser un solo píxel (L1) y el objeto fuera de L3 no tenía tope;
  - los falsos salían 0 por construcción: se juzgan con luz difusa debajo y se comparan los píxeles
    visibles con los de hoy («Falsos y borde»);
  - faltaba declarar que las estrellas de la imagen del parche cambian, que `suelo` suspende L1 con
    cielo claro y que NGC 6720 y la derivación a D 400 ya se midieron en #786.
- **Segunda ronda, sobre ef0df736**, antes de medir nada reservado. Huecos y dónde se cierran:
  - no se decía qué pasa si un listón falla con pocos juzgados: suspende («Veredicto»);
  - no se decía qué celdas juzga cada listón («Listones»). Es lo que el arnés ya hacía;
  - la orden de campo juzgaba la fila no vista, porque el CSV termina las líneas en CRLF: corregido en
    `scripts/harness_reflejo_pantalla_856.js`;
  - faltaba el escalón con cielo oscuro («Alcance»), el salto negativo junto a núcleos brillantes
    («Falsos y borde») y que L3 con su objeto admitido deja pasar ρ = 0,03 («Puntos»);
  - tres cifras corregidas y una sin fichero que la respaldara, quitada.
  Los listones, sus umbrales y la ley no cambian.

## Resultado

Medido el 2026-12-24 con el prerregistro cerrado en 2f2f24f9. **No se adopta: falla el borde en la
reserva.** Producción no cambia.

| Listón | Reserva | D 400 | Campo | La ley de hoy, en ese orden |
|---|---|---|---|---|
| L1 | 8 de 8, r 0,77-1,01 | 8 de 8, r 0,83-1,08 | — | 1 de 8 · 0 de 8 |
| L2 | — | — | 6 de 6, cobertura 0,52-0,63 | 0 de 6, 0,02-0,34 |
| L3 | 8 de 8, máximo 0,3 % | 7 de 7, máximo 1,8 % | — | 8 de 8 · 7 de 7 |
| Falsos | 0 | 0 | 0 | 0 · 92 · 0 |
| **Borde** | **48 de 54 celdas** | 48 de 48 | 7 de 7 | 43 de 54 · 40 de 48 · 7 de 7 |

Ficheros de `validacion/856/`: `reserva_prediccion.txt`, `d400_prediccion.txt` y `campo_prediccion.txt`,
con esta ley; `reserva_hoy.txt`, `d400_hoy.txt` y `campo_hoy.txt`, con la servida.

Fallan tres celdas, igual con luz difusa debajo que sin ella, y por dos motivos distintos:

- **NGC 6720 a 2 mm, salto −4,00 DN: la ley deja una sombra.** El realce de detalle
  (`adaptacionLocal`, `resources/js/bitacora-gaia-render.js`) resta brillo junto a lo que destaca mucho
  de su entorno. Con esta ley la nebulosa destaca lo bastante y el cielo de alrededor baja de 4 DN a 0;
  con la de hoy, no. Sin el realce la misma celda da 0,00 (`reserva_sinrealce.txt`). Es también la
  causa de los −1 DN de NGC 5194 con ρ = 0,05 que «Falsos y borde» dejó sin aislar
  (`reflejo_0.05_sinrealce.txt`).
- **Abell 12 a 5 y 2 mm, saltos de 6,00 y 2,00 DN: el listón no mide ahí un borde.** El objeto tiene 9 y
  69 píxeles visibles, y el 5 % con menos luz son 1 y 3. El salto es el brillo del propio objeto. La ley
  de hoy da 5,00 a 5 mm y tampoco pasa, y sin el realce sigue en 6,00 y 2,00. Medida añadida después,
  que no juzga: el salto con luz difusa debajo menos el salto sin ella, que sí es la costura, no pasa de
  0,23 DN en la reserva con esta ley y llega a 4,00 con la de hoy.

Frente a lo predicho:

- En las cifras impresas, disco, núcleo y cobertura no bajan en ninguna de las 58 celdas sin pedestal, y
  en todas sube el disco o el núcleo.
- La cobertura de las seis filas de campo cae en la banda predicha.
- La fila no vista (NGC 891, 200 mm, SQM 21,0) pasa de 176 a 3121 píxeles enseñados, de 6754 visibles.
- Dos predicciones no se cumplen: la ley de hoy sí pasa L1 en un objeto de la reserva (NGC 6720, r
  0,75), y el núcleo de NGC 1068 no satura (0,0 %).

Corregir la sombra es cambiar la ley: pide prerregistro y reserva nuevos.
