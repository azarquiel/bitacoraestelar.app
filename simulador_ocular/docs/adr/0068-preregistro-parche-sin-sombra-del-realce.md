Fecha: 2026-12-24
Estado: medido: **no se adopta** (NGC 6543 quema más del 2 % en la reserva). Producción sin cambio
Ticket #856. Tocaba producción si se adoptaba: `resources/js/bitacora-gaia-render.js`, `resources/js/bitacora-ps1.js`.
Enmienda a: `0059-el-difuso-con-mascara-se-pinta-como-luminancia.md` (cómo se pinta el parche de PS1) y sustituye la propuesta no adoptada de `0067-preregistro-parche-conserva-contraste-en-pantalla.md`

# 0068 · Prerregistro: el parche de PS1 conserva el contraste y el realce no le hace sombra

## Lo que decide el dueño

La ley no se adoptó (ver «Resultado»), así que no hay nada que aceptar. Queda lo que se habría pedido:

- **A pupila de 5 mm la galaxia no se ve más brillante que hoy, y su núcleo se apaga hasta un 22 %.** En
  NGC 5194 el núcleo baja de 229 a 182 DN y el disco sube de 8,51 a 9,05. En el conjunto de derivación el
  disco cambia entre −9 % (NGC 7635) y +13 % (NGC 2068). **La mejora está al cerrar la pupila**: el disco
  se multiplica por 2,0-4,4 a 2 mm y por 5-20 a 1 mm.
- **Los objetos compactos se apagan enteros a 5 mm, no solo en el núcleo.** El brillo medio de todo lo visible
  baja un 20 % en NGC 6720 (de 95 a 76 DN a 200 mm) y un 18 % en NGC 7662 (de 47 a 38 DN a 400 mm). A 2 y 1 mm
  suben, como los demás.
- **Con cielo claro y pupila grande todo se ve más apagado que hoy.** NGC 5194 a 5 mm, de hoy a esta ley:

  | SQM | núcleo | disco | cobertura |
  |---|---|---|---|
  | 19,5 | 228 → 148 | 3,91 → 2,71 | 0,61 → 0,52 |
  | 18 | 229 → 156 | 0,95 → 0,57 | 0,42 → 0,28 |

  A SQM 18 también baja a 2 mm (núcleo de 93 a 74, cobertura de 0,40 a 0,34). A SQM 19,5 y 2 mm el disco sube
  un 53 %. A 5 mm el disco y la cobertura bajan en los ocho objetos medidos, y el núcleo en seis: con cielo
  claro el fondo del lienzo ya supera el reflejo de la pantalla, y la ley deja de añadir el contraste que hoy
  se exagera.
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
  los de costura y signo, el mínimo de 100 píxeles de L3 y los dos objetos que L3 no juzga se fijaron aquí
  después de ver los conjuntos de «Lo ya medido».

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

## Decisión (prerregistro)

Con x = Fp/Fcielo, Fp el flujo del parche y F el resto del difuso con su umbral de siempre:

    L = (Fcielo + F + Fp)·dim·T / blanco + 0,01·x

y en las vistas con parche `adaptacionLocal`:

- no toca los píxeles con luz del parche (Fp > 0);
- en los demás solo aclara: donde el píxel es más oscuro que su entorno, no resta.

Todo lo demás del 0067 sigue igual:

- el 0,01 es el reflejo de pantalla que da la propuesta de sRGB
  (<https://www.w3.org/Graphics/Color/sRGB.html>); la norma IEC 61966-2-1 no se ha leído;
- el parche va en un canal propio (`cielo.difusoParche`), sin gamma ni techo;
- la rampa de H2c (`ps1Opacidad`, K = 2,0) no se toca.

Frente a la expresión del 0067 desaparece el `Math.max(Lb, …)`: la luz del parche se suma a la del cielo
del lienzo, no a un mínimo. Quita el escalón de alrededor de 1 DN que el 0067 declaraba a SQM 22.

Son dos cambios en dos etapas (`0007-una-sola-capa-fisica-por-investigacion.md`), así que se miden también por separado: `hoyplano` es la ley de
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
| Derivación, D 200 | hoy | 0/8 | 6/6 (0,4 %) | 16/24 (4,02) | 38/48 |
| | `hoyplano` | 0/8 | 6/6 (0,0 %) | 16/24 (4,00) | 44/48 |
| | **esta ley** | 8/8 | 6/6 (0,1 %) | 24/24 (0,03) | 48/48 |
| Derivación, D 400 | hoy | 0/8 | 7/7 (0,3 %) | 16/24 (3,07) | 31/48 |
| | `hoyplano` | 0/8 | 7/7 (0,0 %) | 16/24 (3,00) | 41/48 |
| | **esta ley** | 8/8 | 7/7 (0,1 %) | 24/24 (0,05) | 48/48 |
| Reserva del 0067, D 200 | hoy | 1/8 | 8/9 (3,9 %) | 17/27 (4,00) | 52/54 |
| | `hoyplano` | 1/8 | 9/9 (0,0 %) | 17/27 (4,00) | 54/54 |
| | **esta ley** | 8/8 | 9/9 (0,2 %) | 27/27 (0,23) | 54/54 |
| Reserva del 0067, D 400 | hoy | 1/9 | 9/9 (1,8 %) | 18/27 (5,62) | 38/54 |
| | `hoyplano` | 1/9 | 9/9 (0,3 %) | 18/27 (3,00) | 51/54 |
| | **esta ley** | 9/9 | 9/9 (0,3 %) | 27/27 (0,24) | 54/54 |

El realce quita la sombra y la ley arregla lo que se deja de ver; ninguno de los dos hace lo del otro. La
menor r de L1 con esta ley es 0,74 (NGC 891, D 400). L3 no juzga NGC 6888, y a D 200 tampoco NGC 7635, que no
llega a 100 píxeles libres.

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
| NGC 7026 | 47,7 | 218 / 235 | 94 / 193 | 47 / 186 | 0,92 |
| NGC 6543 | 37,9 | 197 / 213 | 84 / 174 | 41 / 168 | 0,84 |
| NGC 3310 | 14,4 | 128 / 139 | 52 / 112 | 23 / 108 | 0,79 |
| NGC 2023 | 4,8 | 78 / 84 | 29 / 66 | 10 / 63 | 0,84 |
| NGC 404 | 3,8 | 71 / 77 | 26 / 59 | 8 / 56 | 0,86 |
| NGC 4374 | 3,2 | 66 / 71 | 23 / 54 | 7 / 51 | 0,86 |
| NGC 6853 | 3,0 | 64 / 69 | 22 / 52 | 7 / 50 | 0,87 |
| NGC 3377 | 2,5 | 59 / 63 | 20 / 47 | 6 / 44 | 0,88 |
| NGC 4486 | 1,5 | 47 / 51 | 15 / 36 | 4 / 33 | 0,94 |
| NGC 4125 | 1,5 | 47 / 51 | 15 / 36 | 4 / 33 | 0,94 |
| NGC 3587 | 1,1 | 41 / 44 | 12 / 30 | 3 / 27 | 0,98 |
| NGC 205 | 0,9 | 39 / 41 | 11 / 27 | 3 / 24 | 0,98 |
| NGC 7293 | 0,6 | 33 / 35 | 8 / 21 | 2 / 18 | 1,06 |
| NGC 1360 | 0,5 | 33 / 34 | 8 / 20 | 2 / 17 | 1,03 |

- **L1:** cumplen todos los que se juzguen. NGC 7026 puede quedarse sin juzgar a D 200: NGC 7662, de tamaño
  parecido, no llega a los 50 píxeles visibles que hacen falta. A D 400 sí llega y da r 0,93.
- **L3:** cumplen todos los que se juzguen. Un píxel llega a 250 DN con x por encima de 55 a 5 mm, 86 a 2 mm
  y 93 a 1 mm. Los objetos en riesgo son NGC 7026 y NGC 6543, con medias de 47,7 y 37,9. Los dos controles
  del mismo tipo ya vistos, a D 400, dan 0,0 %: NGC 7662 (x 48,0) y NGC 6720 (x 23,1).
- **En los compactos la tabla es una cota alta.** La fórmula no cuenta que la imagen se reparte al ampliarla. En
  NGC 7662 da 236 DN y 0,93 a 5 mm; medido, el máximo es 65 DN a D 200 y 178 a D 400, con cocientes 0,88 y
  0,78. Para NGC 7026 y NGC 6543 se espera lo mismo: menos brillo que en la tabla y un cociente entre 0,76 y
  0,9.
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
  celdas sin luz debajo con 100 libres o más; por objeto cuenta su peor celda. El arnés imprime las celdas que
  no juzga, con su cuenta.
  - Con el mínimo de 500 del 0067 se quedaban fuera en silencio las celdas donde antes se quema, los compactos
    a 5 mm.
  - Los 0,3′ centrales cuentan aunque haya una estrella encima, porque Gaia da los núcleos como fuentes y en
    los compactos la máscara de la central tapa el objeto entero. Con una estrella muy brillante en el centro,
    L3 mediría la estrella: en NGC 6888 (G 7,21 a 0,004′) está bajo ella todo lo quemado. Por eso L3 no juzga
    NGC 6888 ni, en la reserva, NGC 2023 (G 7,78 a 0,001′). La siguiente más brillante de la reserva es de
    G 11,3 (NGC 6543 y NGC 1360) y sí se juzga.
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

**Mínimo para decidir.** En cada apertura, 10 objetos juzgados: de 14 en L1, con el juez principal y con cada
uno de los cuatro en DN por separado, y de 13 en L3. Si un juez no llega, la ley queda sin decidir. Falsos,
sombra y signo, todas las celdas; costura, todas las parejas en las que se pinte algo. El arnés acaba con
error si una celda de la reserva no se pinta.

**Veredicto.** Se adopta si se cumplen todos. Si falla uno, producción no cambia y el informe lo dice; un
incumplimiento suspende aunque no se llegue al mínimo. Sin llegar al mínimo y sin fallos, la ley queda sin
decidir y producción tampoco cambia. No se buscan listones nuevos después de medir.

### Qué puede suspender de verdad

- **Por construcción, o casi.** Son controles de que el código hace lo que dice, y no prueban la ley:
  - sombra: el realce ya no resta con parche;
  - costura y falsos: cada píxel suma solo su propia luz;
  - el signo entero. La ley pinta más que la de hoy sin realce mientras la luminancia del cielo en el lienzo no
    pase de 0,01, y a SQM 21 y 5 mm vale 0,0073. El realce de hoy solo suma a lo que pasa 12 DN de su entorno,
    así que no añade cobertura. Y el 0,76 del núcleo es el mínimo de la fórmula;
  - L1 con el juez principal, que comparte el 0,01.
- **Lo que decide:** L3 en los objetos compactos y L1 con los jueces en DN.
- **L1 mide sobre todo H2c.** Con esta ley, un píxel está enseñado si su contraste con el cielo llega a 0,06,
  a cualquier pupila. La r depende entonces de cuántos de los que H2c da por visibles pasan de ahí, y eso lo
  pone H2c. En 34 casos ya vistos, la r del juez y la calculada solo con x difieren 0,048 de media y 0,087 como
  mucho. Si L1 falla en un objeto débil (x de 0,5 a 0,9), el fallo hablará de H2c más que de esta ley. Suspende
  igual.

### Caso malo de cada listón

| Listón | Caso malo | Qué da | Fichero |
|---|---|---|---|
| L1 | sin reflejo (ρ = 0) | 0 de 8; r de 0,04 a 0,37 | `deriv_plano_reflejo_0_0068.txt` |
| L1, jueces en DN | la ley de hoy | 1 de 8 con 1 DN; 0 de 8 con 2, 3 y 4 | `deriv_hoy_0068.txt` |
| L3 | reflejo del 3 % | NGC 6720 12,3 % a D 200 y 9,0 % a D 400 | `res67_plano_reflejo_0.03_0068.txt`, `res67d400_plano_reflejo_0.03_0068.txt` |
| L3 | la variante `claro` | NGC 6720 11,0 % a D 200 y 4,7 % a D 400 | `res67_claro_0068.txt`, `res67d400_claro_0068.txt` |
| L3 | la ley de hoy, D 200 | NGC 6720 3,9 % | `res67_hoy_0068.txt` |
| Costura | la ley del 0067 sobre toda la huella (`mascara0`) | 0 de 24; peor 7,11 DN | `deriv_mascara0_0068.txt` |
| Falsos | `mascara0` | falsos en 15 celdas, hasta 148 px | `deriv_mascara0_0068.txt` |
| Sombra | la ley de hoy, D 400 | 14 celdas, hasta 240 px | `d400_hoy_0068.txt` |
| Signo, de `hoyplano` a la ley | ρ = 0 | peor razón 0,20 | `deriv_plano_reflejo_0_0068.txt` |
| Signo, cobertura y área | ρ = 0 | bajan en todas las celdas | el mismo |
| Signo, disco y núcleo a 2 y 1 mm | ρ = 0 | bajan 29 de 32 cifras; peor razón 0,43 | el mismo |
| Signo, núcleo a 5 mm | ρ = 0 | 6 de 8 por debajo; peor 0,54 | el mismo |

L3 solo discrimina con objetos compactos y brillantes: en la derivación, sin NGC 6888, no rechaza ni un reflejo
del 5 % (peor, 1,9 %). En la reserva ese papel es de NGC 7026, NGC 6543 y NGC 3310.

### El reflejo, barrido

ρ no se ajusta: viene de sRGB. El barrido dice cuánto depende el resultado de él. L1 en la derivación a D
200; L3, la peor celda de la derivación y de la reserva del 0067, a D 200 y a D 400:

| ρ | L1 | L3, deriv. D 200 | L3, deriv. D 400 | L3, reserva 0067 D 200 | L3, reserva 0067 D 400 |
|---|---|---|---|---|---|
| 0 | 0/8 | 0,0 % | — | — | — |
| 0,0025 | 3/8 | 0,0 % | — | — | — |
| 0,005 | 7/8 | 0,0 % | — | — | — |
| 0,0075 | 8/8 | 0,0 % | — | — | — |
| **0,01** | 8/8 | 0,1 % | 0,1 % | 0,2 % | 0,3 % |
| 0,015 | 8/8 | 0,3 % | — | 0,2 % | 0,6 % |
| 0,02 | 8/8 | 0,4 % | — | 2,6 % | 1,8 % |
| 0,03 | 8/8 | 0,9 % | 0,9 % | 12,3 % | 9,0 % |
| 0,05 | 8/8 | 1,9 % | 1,9 % | 25,8 % | 24,4 % |

«—» es sin medir. Los listones rechazan 0,005 y 0,02 (NGC 6720 a D 200 y 5 mm, 2,6 %) y no distinguen lo que
hay entre 0,0075 y 0,015: **no miden ρ**, solo descartan los extremos.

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

El arnés imprime L1 con los cinco jueces, L3, costura, sombra y falsos. Con `--png CARPETA` guarda además los
lienzos sin luz debajo, para las láminas del informe; no cambia ninguna cifra.

**Cómo se eligieron los objetos.** Son los 18 con imagen que quedaban sin medir al cerrar el 0067, de x 0,5 a
48, menos cuatro: NGC 7662, que ya se ha visto y queda de control; NGC 5195 y NGC 3034, porque en su campo
entran NGC 5194 y NGC 3031, ya medidos; y NGC 4406, a 17,0′ de NGC 4374, porque a 5 mm entrarían las dos y
la celda contaría dos galaxias. NGC 4374 se pinta sin su vecina. Alguno puede haberse pintado en tickets
anteriores, con otra ley.

**Dónde la reserva dice menos:**

- L3 no puede juzgar NGC 7026 a D 200 y 5 mm: su huella deja como mucho 59 píxeles libres. A D 400 deja 231.
  Contado con la geometría y las máscaras, sin pintar; NGC 6543 llega a 153 y 725, y NGC 3310 a 193 y 888.
- NGC 2023 tiene en producción a IC 435 con imagen, a 20,8′. No está en `DIR`: la celda mide solo NGC 2023.
- El borde del parche no cabe en el campo en 11 de las 84 parejas de las dos aperturas, y ahí la costura no
  ve borde: NGC 2023, NGC 6853, NGC 4486, NGC 4125 y NGC 1360 a D 400 y 1 mm; NGC 205 y NGC 7293 a D 200 y
  1 mm y a D 400 y 2 y 1 mm.

## Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado:** uno por listón, medido con el mismo arnés («Caso malo de cada listón»).
- **Potencia:** el barrido de ρ cubre de 0 a 0,05. Los listones no eligen dentro de 0,0075-0,015.
- **Referencia no degenerada:** L1 divide por la cobertura a 5 mm, con 50 píxeles enseñados como mínimo.
- **Grados de libertad:** ninguno ajustado. ρ viene de sRGB; K de H2c no se toca. Sí se eligió entre seis
  leyes mirando los conjuntos vistos, y por eso la reserva es nueva.
- **Forma y amplitud, por separado:** L1 mide si se conserva lo visible al cerrar la pupila; L3 y el signo, la
  amplitud.
- **Signo predicho:** en «Predicción», con la bajada del núcleo a 5 mm incluida.
- **Controles del mismo régimen:** NGC 7662 y NGC 6720, compactos y brillantes, donde falló el 0067.
- **Control nulo:** la misma celda con y sin luz difusa debajo; de ahí sale la costura.
- **Sensibilidad al juez:** cuatro reflejos, dos contrastes y cuatro umbrales en DN.
- **Origen de los umbrales:** 0,70, 2 % y 50 píxeles, del 0067. 100 píxeles hace que un píxel quemado pese un
  1 %, la mitad del tope. 1 DN es el escalón más pequeño del lienzo. 0,76 sale de la fórmula. Todos se fijaron
  con datos a la vista.

## Alcance

- **El campo se informa y no se juzga**: M101 y NGC 891, `campo_plano_0068.txt` y `campo_hoy_0068.txt`.
  Cobertura de 0,49 a 0,60 en las seis filas vistas o laterales; con la ley de hoy, de 0,02 a 0,34.
- **Cielo claro:** se informa y no se juzga (`sqm19.5_plano_0068.txt`, `sqm18_plano_0068.txt`). L1, con el
  juez de contraste y con los de 1, 2, 3 y 4 DN:

  | SQM | contraste | 1 DN | 2 DN | 3 DN | 4 DN | no cumplen con el de contraste |
  |---|---|---|---|---|---|---|
  | 19,5 | 6/7 | 5/8 | 6/7 | 6/7 | 6/7 | NGC 6888 (r 0,63) |
  | 18 | 5/7 | 2/7 | 3/7 | 3/7 | 3/7 | NGC 1952 (0,38) y NGC 6888 (0,56) |

  La de hoy da 0 en los cinco jueces y en los dos cielos. L3 se cumple en 6 de 6 en los dos, sin un solo
  píxel quemado; la costura llega a 0,93 DN a SQM 19,5 (NGC 2068, 5 mm). Con cielo claro y pupila grande el
  parche se pinta más apagado que hoy, como en el 0067.
- **Cielo oscuro:** a SQM 22, L1 en 8 de 8 y costura de 0,15 DN (`sqm22_plano_0068.txt`).
- **Las estrellas que caen sobre la imagen** pierden el realce al llegar el parche. Medido con las de Gaia
  pintadas, en NGC 5194, NGC 4594 y NGC 6888 (`estrellas_hoy_0068.txt`, `estrellas_plano_0068.txt`): el pico
  medio sube en las nueve celdas, porque se le suma la imagen. Sumando las tres pupilas, bajan más de 2 DN 21
  de 388 en NGC 6888 y ninguna en las otras dos; con la ley de hoy, 45 y 1. A 5 mm quedan más apagadas que hoy
  (165 frente a 181 DN en NGC 6888). Calcular el realce sin la imagen y sumarlo después (`ciego`) da los mismos
  picos (`estrellas_ciego_0068.txt`), así que no compensa.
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
- **Segunda ronda, sobre 1f7cd9e1**, ya con esta ley y sin medir la reserva. No estaba listo para medir; la ley
  podía quedarse como está. Tres huecos de regla:
  - L3 saltaba en silencio las celdas con menos de 500 píxeles libres, que son las que antes se queman: el
    mínimo baja a 100 y el arnés imprime las que no juzga;
  - L3 medía la estrella del centro en NGC 6888 y la mediría en NGC 2023: no juzga ninguno de los dos, y su caso
    malo pasa a ser NGC 6720;
  - el mínimo de 10 objetos no decía a qué jueces afectaba: vale para el principal y para cada uno de los cuatro
    en DN.

  Y de texto: lo que se pierde con cielo claro y en los compactos a 5 mm, dicho al dueño con cifras; el signo
  entero, a «Por construcción»; que L1 mide sobre todo H2c; el barrido de L3 a D 200; que la predicción de los
  compactos es una cota alta, con su guion corregido (usaba el fondo pintado en vez del cielo); y el caso malo
  de disco y núcleo a 2 y 1 mm. El revisor no pidió tercera ronda si los tres primeros se cerraban antes de
  medir.

## Resultado

Medido el 2026-12-24 con el prerregistro cerrado en 07f63b5f. **No se adopta: falla L3 en NGC 6543.**
Producción no cambia.

| Listón | D 200 | D 400 | La ley de hoy, en ese orden |
|---|---|---|---|
| L1, contraste | 13 de 13, r 0,81-1,02 | 14 de 14, r 0,77-1,02 | 0 de 13 · 0 de 14 |
| L1 con 1, 2, 3 y 4 DN | 13 de 13 con los cuatro | 14 de 14 con los cuatro | 4, 1, 0 y 0 de 13 · 4, 1, 0 y 0 de 14 |
| **L3** | **12 de 13; NGC 6543, 3,3 %** | **12 de 13; NGC 6543, 7,1 %** | 13 de 13, máximo 1,6 % · 12 de 13; NGC 6543, 20,4 % |
| Costura | 42 de 42, peor 1,00 DN | 42 de 42, peor 0,17 DN | 25 de 42, peor 4,24 · 28 de 42, peor 4,81 |
| Sombra y falsos | 84 de 84 celdas sin ninguno | 84 de 84 | 79 de 84 · 77 de 84 |
| Signo | sin fallos; núcleo a 5 mm, 0,78 | sin fallos; núcleo a 5 mm, 0,80 | — |

Ficheros de `validacion/856/`: `reserva68_d200_plano_0068.txt` y `reserva68_d400_plano_0068.txt`, con esta
ley; `reserva68_d200_hoy_0068.txt` y `reserva68_d400_hoy_0068.txt`, con la servida;
`reserva68_d200_hoyplano_0068.txt` y `reserva68_d400_hoyplano_0068.txt`, el diagnóstico del signo.

Píxeles de NGC 6543 a 250 DN o más, de los libres de estrellas:

| | 5 mm | 2 mm | 1 mm |
|---|---|---|---|
| D 200, hoy | 19 de 58, sin juzgar | 1 de 359, 0,3 % | 0 de 1401 |
| D 200, esta ley | 7 de 58, sin juzgar | **12 de 359, 3,3 %** | **32 de 1401, 2,3 %** |
| D 200, esta ley sin reflejo | 0 de 58 | 0 de 359 | 0 de 1401 |
| D 400, hoy | **69 de 338, 20,4 %** | 0 de 1985 | 0 de 7181 |
| D 400, esta ley | **24 de 338, 7,1 %** | **47 de 1985, 2,4 %** | 134 de 7181, 1,9 % |
| D 400, esta ley sin reflejo | 2 de 338, 0,6 % | 0 de 1985 | 0 de 7181 |

- **Lo causa el término del reflejo**, no el realce, que esta ley quita (`compactos_sinreflejo_d200_0068.txt` y
  `compactos_sinreflejo_d400_0068.txt`). Con 0,01, un píxel llega a 250 DN con x de 55, 86 y 93 a 5, 2 y 1 mm;
  sin él, la misma fórmula pide 130, 820 y 3283. Un objeto con más contraste que ese no cabe en la pantalla.
- **No es la estrella central.** A D 200 y 1 mm el centro del lienzo queda en 180 DN y lo quemado es la cáscara
  de la nebulosa, entre 3″ y 13″ del centro.

Frente a lo predicho:

- L3 no se cumple. NGC 6543 era uno de los dos objetos señalados en riesgo, y los dos controles ya vistos, con
  0,0 %, no lo avisaron.
- En los dos compactos se esperaba un máximo por debajo de la tabla y un cociente con hoy entre 0,76 y 0,9 a
  5 mm. Los dos llegan a 255 DN con las dos leyes.
- L1, el signo y lo que suspende la ley de hoy salen como se escribió. NGC 7026 se queda sin juzgar en L1 a
  D 200 y da r 0,93 a D 400.

Comprimir lo que no cabe en la pantalla es cambiar la ley: pide prerregistro y reserva nuevos.
