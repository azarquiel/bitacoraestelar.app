Fecha: 2026-12-24
Estado: prerregistro (reserva y filas de campo sin medir)
Ticket #856. Toca producción: `resources/js/bitacora-gaia-render.js`, `resources/js/bitacora-ps1.js`.
Enmienda a: `0059-el-difuso-con-mascara-se-pinta-como-luminancia.md` (la ley con la que se pinta el parche de PS1, máscara 0; el glow del globular sigue igual)

# 0067 · Prerregistro: el parche de PS1 conserva en pantalla el contraste del ocular

## Lo que decide el dueño

La ley nueva choca con dos listones del ADR 0059 que el dueño aceptó el 2026-12-14:

- **Su L1 pedía que el disco a pupila 1 mm quedara en 0,30 o menos del de 5 mm.** Con esta ley queda
  en 0,50-0,92. Lo servido hoy da 0,03-0,17, así que hoy el objeto desaparece al cerrar la pupila.
- **Su L2 pedía a 5 mm al menos 0,90 de lo que había antes de #786.** Con esta ley tres objetos
  quedan por debajo: NGC 5194 0,87, NGC 5457 0,84 y NGC 2068 0,80. Lo servido hoy está más abajo.

Además:

- a pupila 5 mm la mejora es pequeña (de un 9 a un 17 % más que hoy); la grande está a 2 y 1 mm;
- **con cielo claro y pupila grande el objeto sale más apagado que hoy**, hasta la mitad (tabla de
  «Alcance»). Es lo que da conservar el contraste. La alternativa `suelo` lo evita, medida abajo;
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
producción sirve 5,37 → 1,20 → 0,21 (`validacion/856/hoy.txt`). Los «unos 2 DN» a 1 mm que aceptó el
dueño no se han servido nunca.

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
  cambia. `L_resto` es lo que da la ley de hoy (ADR 0064) para el resto del difuso del píxel —niebla,
  velo—, y vale Lb si no hay nada.
- Con ella (L − Lb)/(Lb + ρ) = Fp/Fcielo: el contraste en pantalla es el del ocular a cualquier pupila
  y con cualquier cielo. El parche deja de usar gamma y techo.
- El flujo del parche va aparte (`cielo.difusoParche`) y no por máscara 0. Con máscara, la ley cubriría
  la huella entera, y la niebla y el velo cambiarían de ley en su borde (caso `mascara0`).
- ρ = 0,01 lo fija la norma, no estos datos: «Encoding viewing flare is specified to be 1.0% of the
  maximum white-luminance level» (W3C, *A Standard Default Color Space for the Internet – sRGB*, 1.10,
  5-11-1996, tabla 0.1, <https://www.w3.org/Graphics/Color/sRGB.html>). El mismo texto da un 5 % para
  una sala típica y recomienda usar el de codificación «for most situations». La IEC 61966-2-1 es de
  pago y no se ha leído; una tabla comparativa de IS&T Reporter 16-5 (octubre de 2001, p. 7) le
  atribuye el mismo 1 %.

No se tocan: K de H2c (ADR 0001), glow del globular (ADR 0057), niebla y velo fuera del parche (ADR
0064), placas (#822) ni estrellas.

### Qué decide la corrida y qué no

El render es determinista y las 24 celdas de arriba ya se han visto: **en la derivación los listones
son post-hoc**. Lo que queda por decidir es:

- **la reserva**: diez objetos que no se han medido con ninguna ley, y la derivación a D 400;
- **las filas de campo**: observaciones reales de M101 y NGC 891, sin medir;
- **la implementación**: producción tiene que reproducir `prediccion.txt` cifra a cifra;
- **el juicio del dueño** en producción, que es la puerta final.

L1 es casi una tautología para esta ley: juzga con el mismo modelo de reflejo con el que se pinta. Sirve
para rechazar leyes, no para probar que ρ sea correcto. Lo independiente son las filas de campo, el
juicio con otros umbrales (abajo) y el ojo del dueño.

### Predicción

Cobertura = de los píxeles que H2c da por visibles, los que la pantalla enseña (contraste ≥ 0,06 con el
reflejo sumado). r = la menor cobertura a 2 y 1 mm entre la de 5 mm.

| Objeto | visibles px | cobertura hoy | r hoy | cobertura esta ley | r esta ley | cuota ≥ 250 hoy / esta ley |
|---|---|---|---|---|---|---|
| NGC 5194 | 2896 · 15166 · 50105 | 0,71 · 0,41 · 0,14 | 0,20 | 0,72 · 0,71 · 0,73 | 0,98 | 0,0 / 0,0 |
| NGC 3031 | 3737 · 17652 · 51441 | 0,63 · 0,42 · 0,26 | 0,41 | 0,66 · 0,68 · 0,75 | 1,04 | 0,7 / 0,7 |
| NGC 5457 | 5372 · 22664 · 58164 | 0,52 · 0,25 · 0,07 | 0,14 | 0,54 · 0,55 · 0,61 | 1,02 | 0,1 / 0,1 |
| NGC 4594 | 1444 · 7428 · 24906 | 0,72 · 0,51 · 0,29 | 0,39 | 0,75 · 0,75 · 0,78 | 1,00 | 0,5 / 0,9 |
| NGC 1952 | 1799 · 9692 · 33670 | 0,77 · 0,57 · 0,30 | 0,39 | 0,79 · 0,81 · 0,84 | 1,02 | 0,0 / 0,1 |
| NGC 2068 | 1274 · 6444 · 20340 | 0,73 · 0,33 · 0,10 | 0,13 | 0,76 · 0,72 · 0,70 | 0,92 | 0,2 / 0,2 |
| NGC 6888 | 2979 · 17272 · 62581 | 0,50 · 0,24 · 0,09 | 0,19 | 0,53 · 0,47 · 0,43 | 0,83 | 1,4 / 1,6 |
| NGC 7635 | 228 · 1258 · 3291 | 0,39 · 0,17 · 0,09 | 0,24 | 0,43 · 0,38 · 0,42 | 0,88 | 0,0 / 1,3 |

**Signo por celda:** esta ley pinta más que hoy si Lb < 0,01, es decir, con el fondo pintado por debajo
de 25 DN, y menos si Lb > 0,01. A SQM 21 y T 0,9 el cruce está en 5,9 mm de pupila; a SQM 20, en 3,7; a
SQM 19, en 2,3; a SQM 18, en 1,5 (7·√(0,01·F_blanco/(Fcielo·T))). Por tanto sube en las 24 celdas de
derivación, en toda la reserva y en todas las filas de campo (158×, pupila de 1,3 a 2,8 mm).

**En la reserva:** L1 se cumple en todos los objetos juzgados y la ley de hoy no lo cumple en ninguno.
Riesgo previsto en L3: el núcleo de NGC 1068. La ley satura con x ≥ 57 a 5 mm (μ ≈ 16,6) y con x ≥ 96 a
1 mm (μ ≈ 16,0).

**En el campo:** área enseñada visto > lateral > no_visto dentro de cada objeto.

### Casos malos (calculados antes de fijar los listones)

| Caso | Qué es | Cifra | Lo rechaza |
|---|---|---|---|
| `hoy.txt` | la ley servida | r 0,13-0,41 | L1, 0 de 8 |
| `reflejo_0.txt` | luminancia sin reflejo ni realce | r 0,09-0,42 | L1, 0 de 8 |
| `reflejo_0.0025.txt` | reflejo corto | r 0,60-0,88 | L1, 5 de 8 |
| `reflejo_0.0175.txt`, `reflejo_0.02.txt`, `reflejo_0.05.txt` | reflejo largo | cuota hasta 2,1, 2,2 y 3,6 % | L3, 7, 6 y 4 de 8 |
| `pedestal_mascara0.txt` | la ley en toda la huella, con luz difusa debajo | salto 5-7 DN, hasta 148 falsos | borde y falsos |
| `antes.txt` | contraste con gamma y techo, anterior a #786 | r 0,75-1,02 | solo L4 |
| `cielo_21_suelo.txt` | ganancia que no baja de la de hoy | igual que esta ley hasta 5,9 mm | solo L4, a 7 mm |

### Listones

En la derivación y en la reserva, sobre cifras sin redondear:

- **L1 (lo visible se sigue viendo):** r ≥ 0,70 en cada objeto. Se juzga con 50 píxeles visibles o más.
- **L2 (orden de campo):** en las 7 parejas de `ricco/campo/observaciones.csv` con parche (2 de M101 y 5
  de NGC 891), el área enseñada sigue el orden visto > lateral > no_visto, y ninguna fila vista o
  lateral queda a 0.
- **L3 (no quemar):** ≤ 2 % de los píxeles visibles a 250 DN o más, en las celdas con 500 visibles o más.
  En la reserva, los diez objetos admiten uno fuera y la derivación a D 400 otro; se nombran.
  Motivo: una pantalla con un 1 % de reflejo no representa contrastes de más de 96. Con esa holgura
  L3 sigue rechazando los reflejos 0,02 y 0,05, pero no 0,0175.
- **L4 (la expresión, píxel a píxel):** `scripts/test_glow_luminancia_780.js` a pupila 7, 5, 2 y 1 mm y
  x = 0,3, 3 y 30, con margen de 10⁻³ DN: un píxel de parche solo y otro de parche sobre niebla siguen
  la ley; globular y difuso sin parche, con `perceptual` y sin él, no cambian. Se escribe antes de tocar
  producción y tiene que salir rojo.
- **Falsos y borde:** 0 píxeles enseñados sin que H2c los dé, y |salto| ≤ 1 DN, en todas las celdas.
  Salto = DN sobre el fondo en el 5 % de píxeles pintados con menos luz del parche.

**Veredicto:** se adopta si se cumplen todos. Si falla uno, producción no cambia y el informe lo dice.
No se buscan listones nuevos. Dos salvedades, fijadas ahora:

- un fallo de L2 o de L3 que la ley de hoy también tiene en la misma pareja, fila u objeto no cuenta contra
  esta ley: no lo causa ella;
- la reserva decide con 6 objetos juzgados de 10 en L1, y el campo con 4 parejas de 7. Con menos, ese
  conjunto no decide y el informe lo dice.

Los umbrales (0,06, 0,70, 2 %, 50 y 500 píxeles, 1 DN) son post-hoc: se fijaron con la derivación a la
vista. Aceptarlos es decisión del dueño. Margen: L1, 0,83 frente a 0,70 (×1,2) y 0,41 del caso `hoy`
(×1,7); L3, 1,6 % frente a 2 % (×1,3) y 2,1 % del reflejo 0,0175 (×1,05); borde, 0,3 DN frente a 1 y a
los 5 de `mascara0`. El 0,06 equivale a los 2 DN del L0 del 0059: 2 DN sobre el fondo son 0,061, 0,054
y 0,059 a 5, 2 y 1 mm.

### Alternativas descartadas

- **`suelo`**, L = Lb + x·max(2·Lb, Lb + 0,01): nunca pinta menos que hoy. Su 2 es `realceMax`, un techo
  puesto a mano sin fuente (ADR 0004), y con cielo claro enseña hasta el doble del contraste del ocular.
  Es la opción si el dueño no acepta la pérdida con cielo claro: cambia una línea.
- **Quitar el techo:** a 5 mm da 37,17 DN en NGC 5194 (`validacion/786/resumen.txt`), más del triple de
  los 11,25 de antes de #786, y sigue sin contar el reflejo.
- **Reflejo del 5 %** (sala típica): lo rechaza L3.
- **Aclarar la escena entera** (`SB_CIELO_BLANCO`): mueve cielo, estrellas y globulares.
- **Recalibrar K de H2c:** lo prohíbe el ADR 0001, y no es la causa: H2c ya da estos objetos por visibles.

### Puntos de CODING_STANDARDS § Prerregistros

- **Caso malo rechazado:** los siete de la tabla. L1-L3 no separan esta ley ni de `antes` ni de `suelo`;
  L4 sí.
- **Potencia en todo el rango libre:** ρ no se ajusta, pero se barre de 0 a 0,05. Los listones dejan
  pasar de 0,005 a 0,015: acotan ρ, no lo eligen. 0,0125, que suma el velo propio del monitor (0,2 de 80
  cd/m² en la tabla de IS&T), pasa igual. Entre dos valores del barrido no hay sorpresas: L crece con ρ
  en cada píxel, así que la cuota de L3 no puede bajar.

| Reflejo | r, mínimo–máximo | L1 | cuota máxima | L3 |
|---|---|---|---|---|
| 0 | 0,09–0,42 | 0 de 8 | 0,9 % (NGC 6888) | 8 de 8 |
| 0,0025 | 0,60–0,88 | 5 de 8 | 1,0 % (NGC 6888) | 8 de 8 |
| 0,005 | 0,73–0,98 | 8 de 8 | 1,2 % (NGC 6888) | 8 de 8 |
| 0,0075 | 0,80–1,02 | 8 de 8 | 1,4 % (NGC 6888) | 8 de 8 |
| **0,01** | 0,83–1,04 | 8 de 8 | 1,6 % (NGC 6888) | 8 de 8 |
| 0,0125 | 0,85–1,05 | 8 de 8 | 1,7 % (NGC 6888) | 8 de 8 |
| 0,015 | 0,86–1,07 | 8 de 8 | 1,8 % (NGC 6888) | 8 de 8 |
| 0,0175 | 0,86–1,08 | 8 de 8 | 2,1 % (NGC 6888) | 7 de 8 |
| 0,02 | 0,86–1,08 | 8 de 8 | 2,2 % (NGC 6888) | 6 de 8 |
| 0,05 | 0,86–1,10 | 8 de 8 | 3,6 % (NGC 4594) | 4 de 8 |

- **Referencia no degenerada:** r divide por la cobertura a 5 mm del mismo objeto; la menor es 0,43
  (NGC 7635, 228 píxeles). Mínimos de objetos y parejas, en «Veredicto».
- **Grados de libertad:** ninguno ajustado. ρ sale de la norma.
- **Forma separada de la amplitud:** L1 es una razón (forma con la pupila); L3 pone techo a la amplitud;
  L4 fija la expresión. Ningún listón juzga la amplitud a 5 mm: se declara arriba y la acepta el dueño.
- **Signo predicho:** por celda, en «Predicción».
- **Controles del mismo régimen:** la reserva son galaxias y nebulosas con parche de PS1 por la misma
  ruta y el mismo arnés: NGC 6720, NGC 7008, NGC 1931, Abell 12, NGC 891, NGC 7331, NGC 4565, NGC 253,
  NGC 4826 y NGC 1068.
- **Control nulo medido:** 0 falsos en las 24 celdas con las tres leyes, y las 12 celdas que
  `prediccion.txt` y `cielo_21_prediccion.txt` tienen en común salen idénticas.
- **Sensibilidad al juez:** con umbral 0,03, 0,12 o reflejo de juicio 0,05, L1 pasa en 8 de 8 con esta
  ley (r ≥ 0,73) y en 0 de 8 con la de hoy (r ≤ 0,52): ficheros `juicio_*` de `validacion/856/`.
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

- **Fuera:** M31, M33 e IC 342 no caben en su parche y siguen sin capa de imagen. NGC 6946 no está en el
  banco del arnés: sus tres filas de campo no se miden.
- **Bajo el parche:** `ps1CapaGalaxias` repinta el difuso entero sin la θ de la niebla (bug previo que
  declaran los ADR 0023 y 0064). No se toca. Lo que cambia es que niebla y velo dejan de llevar allí la
  máscara 0 y recuperan su umbral.
- **Formulario de registro:** su imagen sale de la misma ruta, así que cambia igual.
- **Deuda:** quedan dos leyes de luminancia, la del parche y la de globular, niebla y velo: #857.

### Invariantes (se comprueban al implementar)

- I1. `node scripts/harness_reflejo_pantalla_856.js` sobre producción reproduce `prediccion.txt`,
  `cielo_21_prediccion.txt`, `cielo_19.5_prediccion.txt`, `cielo_18_prediccion.txt` y
  `pedestal_prediccion.txt` cifra a cifra.
- I2. `node scripts/harness_halo_ab_779.js` da la misma salida con y sin el cambio (globular).
- I3. `node scripts/harness_niebla_velo_799.js --ley prod` da la misma salida con y sin el cambio.
- I4. `scripts/test_placa_ley_contraste_799.js` y `scripts/test_niebla_abiertos.js` en verde.
- I5. `node scripts/bateria.js` en verde salvo `ESPERADOS`.

### Revisión

Pendiente: revisión limpia de este commit antes de medir la reserva.

## Resultado

Pendiente.
