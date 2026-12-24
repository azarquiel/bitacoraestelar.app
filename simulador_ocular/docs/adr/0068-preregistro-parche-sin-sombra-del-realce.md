Fecha: 2026-12-24
Estado: prerregistro, pendiente de la segunda revisión. Producción sin cambio
Ticket #856. Tocará producción si se adopta: `resources/js/bitacora-gaia-render.js`, `resources/js/bitacora-ps1.js`.
Enmienda a: `0059-el-difuso-con-mascara-se-pinta-como-luminancia.md` (cómo se pinta el parche de PS1) y sustituye la propuesta no adoptada de `0067-preregistro-parche-conserva-contraste-en-pantalla.md`

# 0068 · Prerregistro: el parche de PS1 conserva el contraste y el realce no le hace sombra

## Lo que decide el dueño

Mergear la PR acepta estos puntos. Si alguno no vale, producción no cambia.

- **A pupila de 5 mm la galaxia no se ve más brillante que hoy, y su núcleo se apaga hasta un 22 %.** En
  NGC 5194 el núcleo baja de 229 a 182 DN y el disco sube de 8,51 a 9,05. En el conjunto de derivación el
  disco cambia entre −9 % (NGC 7635) y +13 % (NGC 2068). **La mejora está al cerrar la pupila**: el disco
  se multiplica por 2,0-4,4 a 2 mm y por 5-20 a 1 mm.
- **Hay una variante más brillante a 5 mm, `claro`, y no se propone.** Mantiene el realce de detalle sobre
  la galaxia. No cumple el listón de quemado: en NGC 6720, a 400 mm y 5 mm, deja a 250 DN o más el 4,7 % de
  los píxeles, y el tope es el 2 %. Ese quemado lo pone el realce, que no tiene fuente. Las cifras de las
  dos, en la celda con la que arranca el simulador, están en «La celda de arranque».
- **Una fila de campo no cumple el listón que el 0067 tenía.** El 0067 pedía cobertura ≥ 0,50 en las seis
  filas vistas o laterales. Esta ley da 0,49 en NGC 891 (200 mm, SQM 21,4, lateral) y cumple las otras
  cinco. La servida hoy no cumple ninguna, y en esa fila da 0,02. El campo pasa aquí a informativo, porque
  sus filas ya se han visto con esta ley. El cambio es posterior al dato.
- **Un objeto que no se vio también se enseña más.** NGC 891 a 200 mm y SQM 21,0, anotada «no vista», pasa
  de 176 a 3112 píxeles enseñados, de 6754 que H2c da por visibles. Que H2c la dé por visible no lo decide
  esta ley.
- **Los listones juzgan a SQM 21.** Con cielo más claro la ley cumple peor («Alcance»).
- **Choca con dos listones del 0059** (L1, disco a 1 mm ≤ 0,30 del de 5 mm; L2, disco a 5 mm ≥ 0,90 del de
  antes de #786) por los motivos que da el 0067, que no cambian.
- **Los umbrales son post-hoc.** Los de L1 y L3 vienen del 0067, que los fijó con la derivación a la vista;
  los de costura y signo se fijaron aquí después de ver los conjuntos de «Lo ya medido».

## Contexto

El 0067 halló por qué el parche se apaga al cerrar la pupila: la ley servida no cuenta el reflejo de la
pantalla. Su propuesta cumplió L1, L2 y L3 en lo reservado y falló en el borde, por dos motivos:

1. **NGC 6720 a 2 mm, −4,00 DN: una sombra real.** La pone el realce de detalle (`adaptacionLocal`), que
   suma a cada píxel la mitad de su diferencia con el entorno. Junto a algo brillante esa diferencia es
   negativa y el cielo baja del fondo.
2. **Abell 12, +6,00 y +2,00 DN: el listón medía el objeto.** El «salto» es el brillo del 5 % de píxeles
   con menos luz; en un objeto de 9 y 69 píxeles, eso es el propio objeto.

La sombra no tiene explicación física: la luz solo suma, y ningún punto del campo queda más oscuro que el
cielo que hay delante. El lado claro del realce tampoco tiene fuente en el repositorio, y sobre la imagen
añade un contraste que la fotografía no trae.

### Ley

Con x = Fp/Fcielo, Fp el flujo del parche y F el resto del difuso con su umbral de siempre:

    L = (Fcielo + F + Fp)·dim·T / blanco + 0,01·x

y en las escenas con parche `adaptacionLocal`:

- no toca los píxeles con luz del parche (Fp > 0);
- en los demás solo aclara: donde el píxel es más oscuro que su entorno, no resta.

Todo lo demás del 0067 sigue igual:

- el 0,01 es el reflejo de pantalla que da la propuesta de sRGB
  (<https://www.w3.org/Graphics/Color/sRGB.html>); la norma IEC 61966-2-1 no se ha leído;
- el parche va en un canal propio (`cielo.difusoParche`), sin gamma ni techo;
- la rampa de H2c (`ps1Opacidad`, K = 2,0) no se toca.

Frente a la expresión del 0067 desaparece el `Math.max(Lb, …)`: la luz del parche se suma a la del cielo
del lienzo, no a un mínimo. Quita el escalón de alrededor de 1 DN que el 0067 declaraba a SQM 22.

Son dos cambios en dos etapas (ADR 0007), así que se miden también por separado: `hoyplano` es la ley de
hoy con el realce nuevo.

El código exacto que se mide es el caso `plano` de `scripts/spike_856_casos.js`, montado sobre 10f50ba8.

## Lo ya medido

Todo lo de esta sección se vio antes de escribir los listones. **No prueba la ley: la eligió.** Se
compararon seis (la servida, la del 0067, `piso`, `claro`, `ciego` y `plano`) sobre estos conjuntos. La
orden de cada fichero está en `ordenes_0068.txt`.

D 200 mm, SQM 21, juez de contraste. Disco = DN medios sobre el fondo entre 1′ y 3′; cobertura = de los
píxeles que H2c da por visibles, los que la pantalla enseña. Cada celda, a 5 / 2 / 1 mm
(`deriv_hoy_0068.txt`, `deriv_plano_0068.txt`):

| Objeto | disco hoy | disco ley | núcleo hoy | núcleo ley | cobertura hoy | cobertura ley |
|---|---|---|---|---|---|---|
| NGC 5194 | 8,51 / 2,38 / 0,46 | 9,05 / 8,16 / 6,14 | 229 / 90 / 35 | 182 / 148 / 143 | 0,71 / 0,41 / 0,14 | 0,72 / 0,71 / 0,71 |
| NGC 3031 | 12,74 / 4,08 / 0,91 | 14,17 / 13,01 / 10,34 | 255 / 127 / 56 | 246 / 211 / 204 | 0,63 / 0,42 / 0,26 | 0,66 / 0,68 / 0,74 |
| NGC 5457 | 5,37 / 1,20 / 0,21 | 5,83 / 4,45 / 2,94 | 184 / 72 / 28 | 149 / 121 / 119 | 0,52 / 0,25 / 0,07 | 0,54 / 0,55 / 0,59 |
| NGC 4594 | 5,50 / 1,59 / 0,36 | 5,77 / 5,18 / 4,07 | 255 / 137 / 63 | 254 / 216 / 208 | 0,72 / 0,51 / 0,29 | 0,75 / 0,76 / 0,78 |
| NGC 1952 | 9,26 / 2,86 / 0,63 | 9,98 / 9,12 / 7,31 | 112 / 37 / 15 | 101 / 82 / 79 | 0,77 / 0,57 / 0,30 | 0,79 / 0,81 / 0,83 |
| NGC 2068 | 2,54 / 0,52 / 0,07 | 2,87 / 2,27 / 1,40 | 65 / 18 / 4 | 62 / 43 / 34 | 0,73 / 0,33 / 0,10 | 0,76 / 0,72 / 0,68 |
| NGC 6888 | 1,41 / 0,52 / 0,22 | 1,44 / 1,18 / 1,08 | 255 / 255 / 255 | 255 / 255 / 255 | 0,50 / 0,24 / 0,09 | 0,53 / 0,47 / 0,42 |
| NGC 7635 | 0,76 / 0,35 / 0,13 | 0,69 / 0,71 / 0,65 | 21 / 4 / 1 | 21 / 4 / 1 | 0,39 / 0,17 / 0,09 | 0,43 / 0,38 / 0,41 |

L1, L3, costura y sombra se definen en «Listones». La última columna cuenta celdas sin sombra ni falsos:

| Conjunto | Ley | L1 | L3 (peor) | Costura ≤ 1 DN (peor) | Sin sombra ni falsos |
|---|---|---|---|---|---|
| Derivación, D 200 | hoy | 0/8 | 7/7 (0,8 %) | 16/24 (4,02) | 38/48 |
| | `hoyplano` | 0/8 | 7/7 (0,5 %) | 16/24 (4,00) | 44/48 |
| | **esta ley** | 8/8 | 7/7 (0,8 %) | 24/24 (0,03) | 48/48 |
| Derivación, D 400 | hoy | 0/8 | 7/7 (0,4 %) | 16/24 (3,07) | 31/48 |
| | `hoyplano` | 0/8 | 7/7 (0,3 %) | 16/24 (3,00) | 41/48 |
| | **esta ley** | 8/8 | 7/7 (1,6 %) | 24/24 (0,05) | 48/48 |
| Reserva del 0067, D 200 | hoy | 1/8 | 8/8 (0,0 %) | 17/27 (4,00) | 52/54 |
| | `hoyplano` | 1/8 | 8/8 (0,0 %) | 17/27 (4,00) | 54/54 |
| | **esta ley** | 8/8 | 8/8 (0,1 %) | 27/27 (0,23) | 54/54 |
| Reserva del 0067, D 400 | hoy | 1/9 | 9/9 (1,8 %) | 18/27 (5,62) | 38/54 |
| | `hoyplano` | 1/9 | 9/9 (0,0 %) | 18/27 (3,00) | 51/54 |
| | **esta ley** | 9/9 | 9/9 (0,1 %) | 27/27 (0,24) | 54/54 |

El realce quita la sombra y la ley arregla lo que se deja de ver; ninguno de los dos hace lo del otro. La
menor r de L1 con esta ley es 0,74 (NGC 891, D 400).

### La celda de arranque

Newton 200/1200, 39×, pupila 5,17 mm, T 0,7 y SQM 21 (`arranque_hoy_0068.txt`, `arranque_plano_0068.txt`,
`arranque_claro_0068.txt`). DN:

| Objeto | disco hoy | esta ley | `claro` | núcleo hoy | esta ley | `claro` |
|---|---|---|---|---|---|---|
| NGC 5194 | 8,14 | 9,44 | 10,20 | 206 | 173 | 236 |
| NGC 3031 | 12,06 | 14,49 | 14,85 | 255 | 236 | 255 |
| NGC 5457 | 5,25 | 6,17 | 6,61 | 169 | 144 | 194 |
| NGC 4594 | 5,16 | 5,88 | 6,42 | 255 | 247 | 255 |
| NGC 1952 | 8,77 | 10,20 | 10,90 | 103 | 97 | 118 |
| NGC 2068 | 2,42 | 2,98 | 3,08 | 59 | 59 | 69 |
| NGC 6888 | 1,29 | 1,37 | 1,55 | 255 | 255 | 255 |
| NGC 7635 | 0,84 | 0,82 | 0,98 | 18 | 18 | 18 |

## Predicción

Escrita sin pintar la reserva. Brillo medio dentro de r_e que da la fórmula, en DN, hoy sin realce / esta
ley, a D 200 y SQM 21 (`formula_reserva_0068.txt`, de `scripts/spike_856_prediccion.js`); x es el contraste
medio con el cielo. La última columna es lo que quedaría del brillo de hoy a 5 mm en un punto con esa x, si
hoy el realce le sumara el máximo:

| Objeto | x | 5 mm | 2 mm | 1 mm | esta ley / hoy, 5 mm |
|---|---|---|---|---|---|
| NGC 7026 | 47,7 | 218 / 235 | 94 / 193 | 53 / 187 | 0,92 |
| NGC 6543 | 37,9 | 197 / 213 | 84 / 174 | 47 / 168 | 0,84 |
| NGC 3310 | 14,4 | 128 / 139 | 52 / 112 | 27 / 108 | 0,79 |
| NGC 2023 | 4,8 | 78 / 84 | 29 / 66 | 13 / 63 | 0,84 |
| NGC 404 | 3,8 | 71 / 77 | 26 / 59 | 11 / 56 | 0,86 |
| NGC 4374 | 3,2 | 66 / 71 | 23 / 54 | 9 / 52 | 0,86 |
| NGC 6853 | 3,0 | 64 / 69 | 22 / 52 | 9 / 50 | 0,87 |
| NGC 3377 | 2,5 | 59 / 63 | 20 / 47 | 7 / 45 | 0,88 |
| NGC 4486 | 1,5 | 47 / 51 | 15 / 36 | 5 / 34 | 0,94 |
| NGC 4125 | 1,5 | 47 / 51 | 15 / 36 | 5 / 34 | 0,94 |
| NGC 3587 | 1,1 | 41 / 44 | 12 / 30 | 4 / 28 | 0,98 |
| NGC 205 | 0,9 | 39 / 41 | 11 / 27 | 3 / 24 | 0,98 |
| NGC 7293 | 0,6 | 33 / 35 | 8 / 21 | 3 / 18 | 1,06 |
| NGC 1360 | 0,5 | 33 / 34 | 8 / 20 | 2 / 17 | 1,03 |

- **L1:** cumplen todos los que se juzguen. NGC 7026 puede quedarse sin juzgar a D 200: NGC 7662, de tamaño
  parecido, no llega a los 50 píxeles visibles que hacen falta. A D 400 sí llega y da r 0,93.
- **L3:** cumplen todos los que se juzguen. Un píxel llega a 250 DN con x por encima de 55 a 5 mm, 86 a 2 mm
  y 92 a 1 mm. Los objetos en riesgo son NGC 7026 y NGC 6543, con medias de 47,7 y 37,9. Los dos controles
  del mismo tipo ya vistos, a D 400, dan 0,0 %: NGC 7662 (x 48,0) y NGC 6720 (x 23,1).
- **Signo:** a 5 mm el núcleo baja respecto a hoy en la mayoría y no queda por debajo de 0,76 veces, que es el mínimo de
  la fórmula para cualquier x. A 2 y 1 mm todo sube.
- **La ley de hoy** suspende L1 en la mayoría y la costura a 5 mm.

## Listones

Se juzgan sobre `reserva68`, 14 objetos sin medir con ninguna ley de este ticket, a D 200 y a D 400, con
pupila de 5, 2 y 1 mm, SQM 21 y T 0,9, sin luz difusa debajo y con ella (0,2 veces el cielo). Son 84 celdas
por apertura contando las dos variantes, y 42 parejas.

- **L1 (lo visible se sigue viendo).** r = la menor cobertura a 2 y 1 mm entre la de 5 mm. r ≥ 0,70 en cada
  objeto, en las celdas sin luz debajo. Se juzga con 50 píxeles visibles a 5 mm y en alguna de las otras
  dos, y con 50 enseñados a 5 mm. Si a 5 mm hay 50 visibles y no se enseña ninguno, no cumple.
  - **Juez principal:** el de contraste del 0067 (0,06 con reflejo 0,01), anterior a esta ley.
  - **Segundo juez:** un píxel está enseñado si pasa del fondo en 1, 2, 3 o 4 DN. Tiene que cumplirse con los
    cuatro. El principal comparte el 0,01 con la ley; este no. Solo puede suspender.
- **L3 (no quemar el objeto).** ≤ 2 % de los píxeles visibles libres de estrellas a 250 DN o más, en las
  celdas sin luz debajo con 500 libres o más; por objeto cuenta su peor celda. Sin excepciones.
- **Costura (el parche no deja borde).** |salto con luz difusa debajo − salto sin ella| ≤ 1 DN en cada
  pareja. Sustituye al «salto» del 0067: al restar, el brillo del objeto se va y queda lo que pone la ley.
- **Falsos.** 0 píxeles enseñados sin que H2c los dé por visibles, en todas las celdas.
- **Sombra.** 0 píxeles más de 0,5 DN por debajo del fondo, en todas las celdas.
- **Signo.** Sobre las cifras impresas de las celdas sin luz debajo, con `scripts/spike_856_signo.js` y su
  margen de redondeo (0,01 DN en disco, 0,5 en núcleo, 0,005 en cobertura, 0 en área):
  - de `hoyplano` a esta ley no baja nada: disco, núcleo, cobertura ni área;
  - de hoy a esta ley no bajan ni cobertura ni área, a ninguna pupila;
  - de hoy a esta ley no bajan disco ni núcleo a 2 y 1 mm;
  - de hoy a esta ley el núcleo a 5 mm no queda por debajo de 0,76 veces.
- **L4 (la expresión, píxel a píxel).** Test que se escribe antes de tocar producción y tiene que salir
  rojo: a pupila 7, 5, 2 y 1 mm y x = 0,3, 3 y 30, con margen de 10⁻³ DN, un píxel de parche solo y otro
  sobre niebla siguen la ley; globular y difuso sin parche no cambian. Otro test fija el realce: con parche
  no toca su luz y en el resto solo aclara; sin parche es el de siempre.

**Mínimo para decidir.** L1 y L3 necesitan 10 objetos juzgados de 14 en cada apertura. Falsos, sombra y
signo, todas las celdas; costura, todas las parejas en las que se pinte algo. El arnés acaba con error si
una celda de la reserva no se pinta.

**Veredicto.** Se adopta si se cumplen todos. Si falla uno, producción no cambia y el informe lo dice; un
incumplimiento suspende aunque no se llegue al mínimo. Sin llegar al mínimo y sin fallos, la ley queda sin
decidir y producción tampoco cambia. No se buscan listones nuevos después de medir.

### Qué puede suspender de verdad

- **Por construcción, o casi:** sombra (el realce ya no resta con parche); costura y falsos (cada píxel suma
  solo su propia luz); la primera parte del signo (la ley pinta más que hoy mientras la luminancia del cielo
  en el lienzo no pase de 0,01, y a SQM 21 y 5 mm vale unos 0,0075); y L1 con el juez principal, que comparte
  el 0,01. Son controles de que el código hace lo que dice.
- **Lo que decide:** L3 en los objetos compactos, L1 con los jueces en DN, el núcleo a 5 mm y cobertura y
  área frente a hoy.

### Caso malo de cada listón

| Listón | Caso malo | Qué da | Fichero |
|---|---|---|---|
| L1 | sin reflejo (ρ = 0) | 0 de 8; r de 0,04 a 0,37 | `deriv_plano_reflejo_0_0068.txt` |
| L1, jueces en DN | la ley de hoy | 1 de 8 con 1 DN; 0 de 8 con 2, 3 y 4 | `deriv_hoy_0068.txt` |
| L3 | reflejo del 3 %, D 400 | NGC 6720 9,0 %, NGC 6888 2,8 % | `res67d400_plano_reflejo_0.03_0068.txt`, `d400_plano_reflejo_0.03_0068.txt` |
| L3 | la variante `claro`, D 400 | NGC 6720 4,7 % | `res67d400_claro_0068.txt` |
| Costura | la ley del 0067 sobre toda la huella (`mascara0`) | 0 de 24; peor 7,11 DN | `deriv_mascara0_0068.txt` |
| Falsos | `mascara0` | falsos en 15 celdas, hasta 148 px | `deriv_mascara0_0068.txt` |
| Sombra | la ley de hoy, D 400 | 14 celdas, hasta 240 px | `d400_hoy_0068.txt` |
| Signo, de `hoyplano` a la ley | ρ = 0 | peor razón 0,20 | `deriv_plano_reflejo_0_0068.txt` |
| Signo, cobertura y área | ρ = 0 | bajan en todas las celdas | el mismo |
| Signo, núcleo a 5 mm | ρ = 0 | 6 de 8 por debajo; peor 0,54 | el mismo |

A D 200, L3 no rechaza ni un reflejo del 5 % (peor, 1,9 %): **L3 solo discrimina a D 400.**

### El reflejo, barrido

ρ no se ajusta: viene de sRGB. El barrido dice cuánto depende el resultado de él. L1 en la derivación a D
200; L3, la peor celda de la derivación a D 200, de la derivación a D 400 y de la reserva del 0067 a D 400:

| ρ | L1 | L3, deriv. D 200 | L3, deriv. D 400 | L3, reserva 0067 D 400 |
|---|---|---|---|---|
| 0 | 0/8 | 0,4 % | — | — |
| 0,0025 | 3/8 | 0,5 % | — | — |
| 0,005 | 7/8 | 0,6 % | — | — |
| 0,0075 | 8/8 | 0,7 % | — | — |
| **0,01** | 8/8 | 0,8 % | 1,6 % | 0,1 % |
| 0,015 | 8/8 | 0,9 % | — | 0,6 % |
| 0,02 | 8/8 | 1,1 % | — | 1,8 % |
| 0,03 | 8/8 | 1,4 % | 2,8 % | 9,0 % |
| 0,05 | 8/8 | 1,9 % | 3,7 % | 24,4 % |

«—» es sin medir. Los listones rechazan 0,005 y 0,03 y no distinguen lo que hay entre 0,0075 y 0,02: **no
miden ρ**, solo descartan los extremos.

Juzgando con otro reflejo (0, 0,0025, 0,005 y 0,05) o con otro contraste (0,03 y 0,12), esta ley da L1 en 8
de 8 en los seis casos; la menor r es 0,72 (NGC 6888, reflejo 0,05).

## Cómo se corre la reserva

Después del commit que cierre la revisión, y no antes. `DIR` lleva las texturas de producción de los 14
objetos y ninguna más; `texturas_reserva_0068.txt` da sus URL, sus sha256 y las consultas de Gaia. Se
comprueban los sha256 antes. Para D en 200 y 400:

    node scripts/harness_reflejo_pantalla_856.js --git 10f50ba8 --conjunto reserva68 --texturas DIR --pedestal 0.2 --d D --salida HOY
    node scripts/spike_856_casos.js hoyplano --conjunto reserva68 --texturas DIR --pedestal 0.2 --d D --salida HOYPLANO
    node scripts/spike_856_casos.js plano --conjunto reserva68 --texturas DIR --pedestal 0.2 --d D --salida LEY
    node scripts/spike_856_signo.js HOYPLANO LEY
    node scripts/spike_856_signo.js HOY LEY --col "cobertura,área px"
    node scripts/spike_856_signo.js HOY LEY --col "disco,núcleo" --k 2,1
    node scripts/spike_856_signo.js HOY LEY --col núcleo --k 5 --min 0.76

El arnés imprime L1 con los cinco jueces, L3, costura, sombra y falsos.

**Cómo se eligieron los objetos.** Son los 18 con imagen que quedaban sin medir al cerrar el 0067, de x 0,5 a
48, menos cuatro: NGC 7662, que ya se ha visto y queda de control; NGC 5195 y NGC 3034, porque en su campo
entran NGC 5194 y NGC 3031, ya medidos; y NGC 4406, a 17,0′ de NGC 4374, porque a 5 mm entrarían las dos y
la celda contaría dos galaxias. NGC 4374 se pinta sin su vecina. Alguno puede haberse pintado en tickets
anteriores, con otra ley.

**Dónde la reserva dice menos:**

- NGC 2023 tiene en producción a IC 435 con imagen, a 20,8′. No está en `DIR`: la celda mide solo NGC 2023.
- El borde del parche no cabe en el campo en 11 de las 84 parejas de las dos aperturas, y ahí la costura no
  ve borde: NGC 2023, NGC 6853, NGC 4486, NGC 4125 y NGC 1360 a D 400 y 1 mm; NGC 205 y NGC 7293 a D 200 y
  1 mm y a D 400 y 2 y 1 mm.

## Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado:** uno por listón, medido con el mismo arnés («Caso malo de cada listón»).
- **Potencia:** el barrido de ρ cubre de 0 a 0,05. Los listones no eligen dentro de 0,0075-0,02.
- **Referencia no degenerada:** L1 divide por la cobertura a 5 mm, con 50 píxeles enseñados como mínimo.
- **Grados de libertad:** ninguno ajustado. ρ viene de sRGB; K de H2c no se toca. Sí se eligió entre seis
  leyes mirando los conjuntos vistos, y por eso la reserva es nueva.
- **Forma y amplitud, por separado:** L1 mide si se conserva lo visible al cerrar la pupila; L3 y el signo, la
  amplitud.
- **Signo predicho:** en «Predicción», con la bajada del núcleo a 5 mm incluida.
- **Controles del mismo régimen:** NGC 7662 y NGC 6720, compactos y brillantes, donde falló el 0067.
- **Control nulo:** la misma celda con y sin luz difusa debajo; de ahí sale la costura.
- **Sensibilidad al juez:** cuatro reflejos, dos contrastes y cuatro umbrales en DN.
- **Origen de los umbrales:** 0,70, 2 %, 50 y 500 píxeles, del 0067. 1 DN es el escalón más pequeño del
  lienzo. 0,76 sale de la fórmula. Todos se fijaron con datos a la vista.

## Alcance

- **El campo se informa y no se juzga**: M101 y NGC 891, `campo_plano_0068.txt` y `campo_hoy_0068.txt`.
  Cobertura de 0,49 a 0,60 en las seis filas vistas o laterales; con la ley de hoy, de 0,02 a 0,34.
- **Cielo claro:** se informa (`sqm19.5_plano_0068.txt`, `sqm18_plano_0068.txt`). A SQM 19,5, L1 en 6 de 7
  (NGC 6888, r 0,63). A SQM 18, L1 en 5 de 7 (NGC 1952, 0,38; NGC 6888, 0,56), en 3 de 7 con 2 DN, y L3 en 5
  de 6 (NGC 6888, 2,1 %; hoy, 2,9 %). La de hoy da L1 en 0 de 7 en los dos cielos. La costura llega a 0,93 DN
  a SQM 19,5 (NGC 2068, 5 mm). Con cielo claro y pupila grande el parche se pinta más apagado que hoy, como
  en el 0067.
- **Cielo oscuro:** a SQM 22, L1 en 8 de 8 y costura de 0,15 DN (`sqm22_plano_0068.txt`).
- **Las estrellas que caen sobre la imagen** pierden el realce al llegar el parche. Medido con las de Gaia
  pintadas, en NGC 5194, NGC 4594 y NGC 6888 (`estrellas_hoy_0068.txt`, `estrellas_plano_0068.txt`): el pico
  medio sube en las nueve celdas, porque se le suma la imagen. Sumando las tres pupilas, bajan más de 2 DN 21 de 388
  en NGC 6888 y ninguna en las otras dos; con la ley de hoy, 45 y 1. A 5 mm quedan más apagadas que hoy (165 frente a 181 DN en NGC
  6888). Calcular el realce sin la imagen y sumarlo después (`ciego`) da los mismos picos
  (`estrellas_ciego_0068.txt`), así que no compensa.
- **Fuera de la imagen**, al llegar el parche cambian casi los mismos píxeles que hoy (1108 y 1100 en NGC 6888
  a 1 mm). El mínimo del lienzo baja del fondo en dos de nueve celdas con la ley de hoy, y en ninguna con esta.
- **Globular y parche en el mismo campo.** 27 de los 143 globulares tienen a menos de 90′ algún objeto que
  la capa puede pintar (`globulares_0068.txt`); el caso más conocido es M13 con NGC 6207, a 27,9′. En M13
  a 200 mm, apagar el lado oscuro cambia una sola línea de la salida de `scripts/harness_halo_ab_779.js`:
  G de 5,7 a 5,6 DN y su razón de 0,136 a 0,135 (`halo_m13_oscuro_1_0068.txt`, `halo_m13_oscuro_0_0068.txt`).
- **Sin parche no cambia nada**: ni el realce ni la ley. Es deuda, #857: el realce sigue ahí para globulares,
  niebla y velo, y ninguno de sus dos lados tiene fuente.
- Fuera, como en el 0067: M31, M33 e IC 342, que no caben en su parche, y NGC 6946, sin fila en el banco.

### Invariantes, al implementar

- I1. El arnés sobre producción reproduce cifra a cifra los ficheros de esta ley.
- I2. `node scripts/harness_halo_ab_779.js` da la misma salida con y sin el cambio, sin parche en el campo.
- I3. `node scripts/harness_niebla_velo_799.js --ley prod`, igual.
- I4. `scripts/test_placa_ley_contraste_799.js` y `scripts/test_niebla_abiertos.js` en verde.
- I5. `node scripts/bateria.js` en verde salvo `ESPERADOS`.
- I6. Dos renders seguidos con el mismo `cielo` dan los mismos bytes.

## Alternativas descartadas

- **La ley del 0067 tal cual:** deja sombra, hasta 1676 px en su reserva (`res67_ley0067_0068.txt`).
- **`piso`:** recortar en el fondo del cielo. Con luz difusa debajo la sombra sigue, hasta 362 px a D 400
  (`d400_piso_0068.txt`).
- **`claro`:** el realce aclara también la imagen. Quema el 4,7 % de NGC 6720 a D 400
  (`res67d400_claro_0068.txt`). Era la propuesta de la primera versión de este ADR, con una excepción del 4 %
  para un objeto; se cambia en vez de subir el tope.
- **`ciego`:** el realce se calcula sin la imagen y se suma después. Más código, y las mismas estrellas.
- **Cambiar solo el realce (`hoyplano`):** L1 sigue en 0 de 8.
- **Quitar el realce en todo el lienzo:** cambia globulares, niebla, velo y estrellas, que no son de este
  ticket.

## Revisión

- **Primera ronda, sobre b2fb9239**, con la ley `claro` y antes de medir la reserva. No estaba listo. Huecos y
  dónde se cierran:
  - L3 ya fallaba a D 400 en un objeto visto (NGC 6720, 4,7 %) y la excepción del 4 % no tenía caso malo: se
    cambia la ley y se quita la excepción («Alternativas descartadas», «Listones»);
  - NGC 4374 y NGC 4406 contaban dos veces: sale NGC 4406 («Cómo se corre la reserva»);
  - el signo pedía cifras sin redondear y se leían impresas, sin guion ni órdenes («Listones», «Cómo se corre
    la reserva»);
  - el arnés omitía en silencio una pareja sin salto: ahora la cuenta, y si falta en una sola celda, no cumple;
  - no se decía qué sale por construcción («Qué puede suspender de verdad») ni el caso malo de los jueces en DN;
  - faltaban los puntos de `CODING_STANDARDS.md`, el origen de los datos de NGC 7662 y la vecina de NGC 2023;
  - una cifra sin fichero que la respaldara, quitada.
- **Segunda ronda:** pendiente.

## Resultado

Pendiente: la reserva no se ha medido.
