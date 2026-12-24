Fecha: 2026-12-24
Estado: prerregistro, pendiente de revisión. Producción sin cambio
Ticket #856. Tocará producción si se adopta: `resources/js/bitacora-gaia-render.js`, `resources/js/bitacora-ps1.js`.
Enmienda a: `0059-el-difuso-con-mascara-se-pinta-como-luminancia.md` (cómo se pinta el parche de PS1) y sustituye la propuesta no adoptada de `0067-preregistro-parche-conserva-contraste-en-pantalla.md`

# 0068 · Prerregistro: el parche de PS1 conserva el contraste y el realce no le hace sombra

## Lo que decide el dueño

Mergear la PR acepta estos puntos. Si alguno no vale, producción no cambia.

- **Una fila de campo no cumple el listón que el 0067 tenía.** El 0067 pedía cobertura ≥ 0,50 en las
  seis filas vistas o laterales. Esta ley da 0,49 en NGC 891 (200 mm, SQM 21,4, lateral) y cumple las
  otras cinco. La servida hoy no cumple ninguna, y en esa fila da 0,02. El campo pasa aquí a
  informativo porque sus filas ya se han visto con esta ley. El cambio es posterior al dato.
- **Un objeto que no se vio también se enseña más.** NGC 891 a 200 mm y SQM 21,0, anotada «no vista»,
  pasa de 176 a 3112 píxeles enseñados, de 6754 que H2c da por visibles. Que H2c la dé por visible no
  lo decide esta ley.
- **Los listones juzgan a SQM 21.** Con cielo más claro la ley cumple peor: a SQM 19,5, L1 en 6 de 7
  objetos (NGC 6888, r 0,63); a SQM 18, L1 en 5 de 7 (NGC 1952, 0,38; NGC 6888, 0,56; con el juez de 2 DN, 3 de 7) y L3 en 5 de 6
  (NGC 6888, 4,1 %). La de hoy da L1 en 0 de 7 en los dos cielos.
- **A pupila de 5 mm el cambio es pequeño**: el disco sube de un 9 a un 17 %. A 2 mm se multiplica por
  2,4-4,4 y a 1 mm por 6-20.
- **Con cielo claro y pupila grande el parche se pinta más apagado que hoy**, como en el 0067
  («Alcance»).
- **Choca con dos listones del 0059** (L1, disco a 1 mm ≤ 0,30 del de 5 mm; L2, disco a 5 mm ≥ 0,90 del
  de antes de #786) por los motivos que da el 0067, que no cambian.
- **Los umbrales son post-hoc**: se heredan del 0067, que los fijó con la derivación a la vista. El de
  la costura es nuevo y también se fijó después de ver los conjuntos de «Lo ya medido».

## Contexto

El 0067 halló por qué el parche se apaga al cerrar la pupila: la ley servida no cuenta el reflejo de la
pantalla. Su propuesta cumplió L1, L2 y L3 en lo reservado y falló en el borde, por dos motivos:

1. **NGC 6720 a 2 mm, −4,00 DN: una sombra real.** La pone el realce de detalle (`adaptacionLocal`), que
   suma a cada píxel la mitad de su diferencia con el entorno. Junto a algo brillante esa diferencia es
   negativa y el cielo baja del fondo.
2. **Abell 12, +6,00 y +2,00 DN: el listón medía el objeto.** El «salto» es el brillo del 5 % de píxeles
   con menos luz; en un objeto de 9 y 69 píxeles, eso es el propio objeto.

La sombra no tiene explicación física: la luz solo suma, y ningún punto del campo queda más oscuro que el
cielo que hay delante. No he hallado en el repositorio una fuente para ese lado oscuro del realce.

### Ley

Con x = Fp/Fcielo, Fp el flujo del parche y F el resto del difuso con su umbral de siempre:

    L = (Fcielo + F + Fp)·dim·T / blanco + 0,01·x

y en las escenas con parche `adaptacionLocal` solo aclara: donde el píxel es más oscuro que su entorno,
no resta. Todo lo demás del 0067 sigue igual:

- el 0,01 es el reflejo de pantalla que da la propuesta de sRGB
  (<https://www.w3.org/Graphics/Color/sRGB.html>); la norma IEC 61966-2-1 no se ha leído;
- el parche va en un canal propio (`cielo.difusoParche`), sin gamma ni techo;
- la rampa de H2c (`ps1Opacidad`, K = 2,0) no se toca.

Frente a la expresión del 0067 desaparece el `Math.max(Lb, …)`: la luz del parche se suma a la del cielo
del lienzo, no a un mínimo. Quita el escalón de alrededor de 1 DN que el 0067 declaraba a SQM 22.

Son dos cambios en dos etapas (ADR 0007), así que se miden también por separado: `hoyclaro` es la ley de
hoy con el realce nuevo.

El código exacto que se mide es el caso `claro` de `scripts/spike_856_casos.js`, montado sobre 10f50ba8.

## Lo ya medido

Todo lo de esta sección se vio antes de escribir los listones. **No prueba la ley: la eligió.** Se
compararon cuatro (la servida, la del 0067, `piso` y `claro`) sobre estos conjuntos. `piso`, que recorta
en el fondo del cielo, se descartó porque con luz difusa debajo seguía dejando sombra (hasta 362 px a
D 400).

D 200 mm, SQM 21, juez de contraste. Disco = DN medios sobre el fondo entre 1′ y 3′; cobertura = de los
píxeles que H2c da por visibles, los que la pantalla enseña. Cada celda, a 5 / 2 / 1 mm
(`deriv_hoy_0068.txt`, `deriv_claro_0068.txt`):

| Objeto | disco hoy | disco ley | núcleo hoy | núcleo ley | cobertura hoy | cobertura ley |
|---|---|---|---|---|---|---|
| NGC 5194 | 8,51 / 2,38 / 0,46 | 9,82 / 8,73 / 6,46 | 229 / 90 / 35 | 247 / 194 / 168 | 0,71 / 0,41 / 0,14 | 0,72 / 0,71 / 0,71 |
| NGC 3031 | 12,74 / 4,08 / 0,91 | 14,50 / 13,04 / 10,36 | 255 / 127 / 56 | 255 / 255 / 233 | 0,63 / 0,42 / 0,26 | 0,66 / 0,68 / 0,74 |
| NGC 5457 | 5,37 / 1,20 / 0,21 | 6,22 / 4,75 / 3,11 | 184 / 72 / 28 | 200 / 157 / 145 | 0,52 / 0,25 / 0,07 | 0,54 / 0,55 / 0,59 |
| NGC 4594 | 5,50 / 1,59 / 0,36 | 6,31 / 5,44 / 4,16 | 255 / 137 / 63 | 255 / 255 / 254 | 0,72 / 0,51 / 0,29 | 0,75 / 0,76 / 0,78 |
| NGC 1952 | 9,26 / 2,86 / 0,63 | 10,62 / 9,27 / 7,40 | 112 / 37 / 15 | 122 / 90 / 81 | 0,77 / 0,57 / 0,30 | 0,79 / 0,81 / 0,83 |
| NGC 2068 | 2,54 / 0,52 / 0,07 | 2,98 / 2,28 / 1,41 | 65 / 18 / 4 | 71 / 43 / 34 | 0,73 / 0,33 / 0,10 | 0,76 / 0,72 / 0,68 |
| NGC 6888 | 1,41 / 0,52 / 0,22 | 1,54 / 1,39 / 1,29 | 255 / 255 / 255 | 255 / 255 / 255 | 0,50 / 0,24 / 0,09 | 0,53 / 0,47 / 0,42 |
| NGC 7635 | 0,76 / 0,35 / 0,13 | 0,85 / 0,85 / 0,77 | 21 / 4 / 1 | 21 / 4 / 1 | 0,39 / 0,17 / 0,09 | 0,43 / 0,38 / 0,41 |

Qué pone cada etapa. L1, L3, costura y sombra se definen en «Listones»; la última columna cuenta celdas
sin sombra ni falsos:

| Conjunto | Ley | L1 | L3 | Costura ≤ 1 DN (peor) | Sin sombra ni falsos |
|---|---|---|---|---|---|
| Derivación, D 200 | hoy | 0/8 | 7/7 | 16/24 (4,02) | 38/48 |
| | `hoyclaro` | 0/8 | 7/7 | 16/24 (4,00) | 44/48 |
| | **esta ley** | 8/8 | 7/7 | 24/24 (0,03) | 48/48 |
| Reserva del 0067 | hoy | 1/8 | 8/8 | 17/27 (4,00) | 52/54 |
| | `hoyclaro` | 1/8 | 8/8 | 17/27 (4,00) | 54/54 |
| | **esta ley** | 8/8 | 8/8 | 27/27 (0,23) | 54/54 |
| Derivación, D 400 | hoy | 0/8 | 7/7 | 16/24 (3,07) | 31/48 |
| | **esta ley** | 8/8 | 7/7 | 24/24 (0,05) | 48/48 |
| Derivación, SQM 22 | hoy | 0/8 | 7/7 | 16/24 (3,10) | 38/48 |
| | **esta ley** | 8/8 | 7/7 | 24/24 (0,15) | 48/48 |

El realce quita la sombra y la ley arregla el brillo; ninguno de los dos hace lo del otro.

## Predicción

Escrita sin pintar la reserva. Brillo medio dentro de r_e que da la fórmula, en DN, hoy / esta ley, a
D 200 y SQM 21 (`formula_reserva_0068.txt`, de `scripts/spike_856_prediccion.js`); x es el contraste medio
con el cielo:

| Objeto | x | 5 mm | 2 mm | 1 mm | L1 | L3 |
|---|---|---|---|---|---|---|
| NGC 7026 | 47,7 | 218 / 235 | 94 / 193 | 53 / 187 | sin juzgar o cumple | sin juzgar o cumple |
| NGC 6543 | 37,9 | 197 / 213 | 84 / 174 | 47 / 168 | cumple | **en riesgo** |
| NGC 3310 | 14,4 | 128 / 139 | 52 / 112 | 27 / 108 | cumple | cumple |
| NGC 2023 | 4,8 | 78 / 84 | 29 / 66 | 13 / 63 | cumple | cumple |
| NGC 404 | 3,8 | 71 / 77 | 26 / 59 | 11 / 56 | cumple | cumple |
| NGC 4374 | 3,2 | 66 / 71 | 23 / 54 | 9 / 52 | cumple | cumple |
| NGC 6853 | 3,0 | 64 / 69 | 22 / 52 | 9 / 50 | cumple | cumple |
| NGC 3377 | 2,5 | 59 / 63 | 20 / 47 | 7 / 45 | cumple | cumple |
| NGC 4486 | 1,5 | 47 / 51 | 15 / 36 | 5 / 34 | cumple | cumple |
| NGC 4125 | 1,5 | 47 / 51 | 15 / 36 | 5 / 34 | cumple | cumple |
| NGC 3587 | 1,1 | 41 / 44 | 12 / 30 | 4 / 28 | cumple | cumple |
| NGC 4406 | 1,0 | 40 / 43 | 11 / 29 | 4 / 26 | cumple | cumple |
| NGC 205 | 0,9 | 39 / 41 | 11 / 27 | 3 / 24 | cumple | cumple |
| NGC 7293 | 0,6 | 33 / 35 | 8 / 21 | 3 / 18 | cumple | cumple |
| NGC 1360 | 0,5 | 33 / 34 | 8 / 20 | 2 / 17 | cumple | cumple |

- **La fórmula exagera los objetos compactos**, porque la imagen reparte su luz. En dos ya vistos, el
  núcleo pintado a 5 / 2 / 1 mm es 81 / 139 / 145 en NGC 7662 (fórmula 236 / 194 / 187) y 255 / 192 / 170 en
  NGC 6720 (171 / 139 / 134, que es la media, no el máximo). Ninguno pasa del 2 % en una celda que juzgue
  (`compactas_claro_0068.txt`).
- **L3, el objeto en riesgo es NGC 6543.** Un píxel llega a 250 DN con x por encima de unos 55 a 5 mm, 86 a
  2 mm y 92 a 1 mm, y su media dentro de r_e ya es 37,9. Es también donde menos dice el listón: un
  reflejo del 1 % no deja representar contrastes de más de 96, así que quemar su centro es el límite de la
  pantalla. NGC 7026 es más brillante aún, pero no se espera que reúna 500 píxeles libres.
- **L1 puede quedarse sin juzgar en NGC 7026**: NGC 7662, de tamaño parecido, tiene 19 píxeles visibles a
  5 mm y hacen falta 50.
- **Signo frente a hoy.** Sin luz difusa debajo, disco, núcleo y cobertura iguales o mayores en todas las
  celdas. Con ella, a 5 mm, la cobertura puede bajar: la ley de hoy pinta entonces toda la huella del
  parche y da 1,0 por su propia costura.
- **La ley de hoy** suspende L1 en la mayoría y la costura a 5 mm.

## Listones

Se juzgan sobre `reserva68`, 15 objetos sin medir con ninguna ley de este ticket, a D 200 y a D 400, con
pupila de 5, 2 y 1 mm, SQM 21 y T 0,9, sin luz difusa debajo y con ella (0,2 veces el cielo). Cifras sin
redondear.

- **L1 (lo visible se sigue viendo).** r = la menor cobertura a 2 y 1 mm entre la de 5 mm. r ≥ 0,70 en cada
  objeto, en las celdas sin luz debajo. Se juzga con 50 píxeles visibles a 5 mm y en alguna de las otras
  dos, y con 50 enseñados a 5 mm. Si a 5 mm hay 50 visibles y no se enseña ninguno, no cumple.
  - **Juez principal:** el de contraste del 0067 (0,06 con reflejo 0,01), que es anterior a esta ley.
  - **Segundo juez:** un píxel está enseñado si pasa del fondo en 2 DN. Tiene que cumplirse también con él,
    y con 1, 3 y 4 DN. El principal comparte el 0,01 con la ley; este no. Solo puede suspender: no
    rescata nada que falle con el principal.
- **L3 (no quemar el objeto).** ≤ 2 % de los píxeles visibles libres de estrellas a 250 DN o más, en las
  celdas sin luz debajo con 500 libres o más; por objeto cuenta su peor celda. **Se admite NGC 6543, y solo
  él, hasta el 4 %**, por el motivo de «Predicción».
- **Costura (el parche no deja borde).** |salto con luz difusa debajo − salto sin ella| ≤ 1 DN en cada
  pareja. Sustituye al «salto» del 0067: al restar, el brillo del objeto se va y queda lo que pone la ley.
- **Falsos.** 0 píxeles enseñados sin que H2c los dé por visibles, en todas las celdas.
- **Sombra.** 0 píxeles más de 0,5 DN por debajo del fondo, en todas las celdas. **Sale por construcción**:
  no prueba que la ley acierte. Es un control de que el código hace lo que dice.
- **Signo.** Sin luz debajo, disco, núcleo y cobertura no bajan respecto a hoy en ninguna celda, con margen
  de 0,01 DN, 0,5 DN y 0,005.
- **L4 (la expresión, píxel a píxel).** Test que se escribe antes de tocar producción y tiene que salir
  rojo: a pupila 7, 5, 2 y 1 mm y x = 0,3, 3 y 30, con margen de 10⁻³ DN, un píxel de parche solo y otro
  sobre niebla siguen la ley; globular y difuso sin parche no cambian. Otro test fija que el realce solo
  aclara con parche y es el de siempre sin él.

**Mínimo para decidir.** L1 y L3 necesitan 10 objetos juzgados de 15 en cada apertura. Costura, falsos,
sombra y signo, las 45 parejas o las 90 celdas de cada apertura. El arnés acaba con error si una celda de
la reserva no se pinta.

**Veredicto.** Se adopta si se cumplen todos. Si falla uno, producción no cambia y el informe lo dice; un
incumplimiento suspende aunque no se llegue al mínimo. Sin llegar al mínimo y sin fallos, la ley queda sin
decidir y producción tampoco cambia. No se buscan listones nuevos después de medir.

### Caso malo de cada listón

| Listón | Caso malo | Qué da | Fichero |
|---|---|---|---|
| L1 | sin reflejo (ρ = 0) | 0 de 8; r de 0,04 a 0,37 | `deriv_claro_reflejo_0_0068.txt` |
| L1 | la ley de hoy | 0 de 8 | `deriv_hoy_0068.txt` |
| L3 | reflejo del 5 % | 4 de 7; NGC 4594 3,6 %, NGC 3031 2,8 %, NGC 6888 2,2 % | `deriv_claro_reflejo_0.05_0068.txt` |
| Costura | la misma ley sobre toda la huella (`mascara0`) | 0 de 24; peor 7,11 DN | `deriv_mascara0_0068.txt` |
| Falsos | `mascara0`, con luz debajo | falsos en 15 celdas, hasta 148 px | `deriv_mascara0_0068.txt` |
| Sombra | la ley de hoy, D 400 | 7 celdas sin luz debajo, hasta 240 px | `d400_hoy_0068.txt` |
| Signo | reflejo 0 | el disco baja respecto a hoy en las 24 celdas | `deriv_claro_reflejo_0_0068.txt` |

### El reflejo, barrido

ρ no se ajusta: viene de sRGB. El barrido dice cuánto depende el resultado de él. Derivación, D 200:

| ρ | L1 | L3 | Costura (peor, DN) |
|---|---|---|---|
| 0 | 0/8 | 7/7 | 0,00 |
| 0,0025 | 3/8 | 7/7 | 0,00 |
| 0,005 | 7/8 | 7/7 | 0,00 |
| 0,0075 | 8/8 | 7/7 | 0,00 |
| **0,01** | 8/8 | 7/7 | 0,03 |
| 0,015 | 8/8 | 7/7 | 0,27 |
| 0,02 | 8/8 | 7/7 | 0,43 |
| 0,03 | 8/8 | 6/7 (NGC 4594, 2,2 %) | 0,33 |
| 0,05 | 8/8 | 4/7 | 0,36 |

Los listones dejan pasar, por tanto, cualquier ρ entre 0,0075 y 0,02: **no miden ρ**, solo descartan los
extremos. Juzgando con otro reflejo o con otro contraste, esta ley (ρ = 0,01) da:

| Juez | L1 |
|---|---|
| reflejo 0 | 8 de 8 |
| reflejo 0,0025 | 8 de 8 |
| reflejo 0,005 | 8 de 8 |
| reflejo 0,05 | 8 de 8 |
| contraste 0,03 | 8 de 8 |
| contraste 0,12 | 8 de 8 |
| 1, 2, 3 y 4 DN | 8 de 8 en los cuatro |

## Cómo se corre la reserva

Después del commit que cierre la revisión, y no antes. `DIR` lleva las texturas de producción;
`texturas_reserva_0068.txt` da sus URL, sus sha256 y las consultas de Gaia. Se comprueban los sha256 antes.

    node scripts/spike_856_casos.js claro --conjunto reserva68 --texturas DIR --pedestal 0.2
    node scripts/spike_856_casos.js claro --conjunto reserva68 --texturas DIR --pedestal 0.2 --d 400
    node scripts/harness_reflejo_pantalla_856.js --git 10f50ba8 --conjunto reserva68 --texturas DIR --pedestal 0.2
    node scripts/harness_reflejo_pantalla_856.js --git 10f50ba8 --conjunto reserva68 --texturas DIR --pedestal 0.2 --d 400

y las dos primeras otra vez con `--juez-dn` 1, 2, 3 y 4. El arnés imprime L3 contra el 2 %; el 4 % de NGC
6543 y el signo se comprueban aparte sobre sus tablas.

La reserva no contiene ningún objeto visto en #856. NGC 5195 y NGC 3034 quedaron fuera porque en su campo
entran NGC 5194 y NGC 3031. Alguno de los 15 puede haberse pintado en tickets anteriores, con otra ley.

## Alcance

- **El campo se informa y no se juzga**: M101 y NGC 891, `campo_claro_0068.txt` y `campo_hoy_0068.txt`.
  Cobertura mínima por fila con 1 y 2 DN: 6 de 6 cumplen 0,50; con 3 DN, 5; con 4 DN, 3.
- **Cielo claro:** se informa (`sqm19.5_claro_0068.txt`, `sqm18_claro_0068.txt`). La costura llega a 0,93 DN
  a SQM 19,5 (NGC 2068, 5 mm).
- **El realce cambia en todo el lienzo, no solo en el parche.** Medido con las estrellas de Gaia pintadas,
  que es la ruta de tres canales, en NGC 5194, NGC 4594 y NGC 6888 (`estrellas_hoy_0068.txt`,
  `estrellas_hoyclaro_0068.txt`, `estrellas_claro_0068.txt`): con el lado oscuro el mínimo del lienzo baja
  del fondo en dos de nueve celdas; sin él, en ninguna. Fuera del parche, al llegar la imagen cambian
  casi los mismos píxeles con las tres leyes (en NGC 6888 a 1 mm, 1108 con esta y 1100 con la de hoy). Las listas no traen color, así que las estrellas salen blancas.
- **Globular y parche en el mismo campo.** 27 de los 143 globulares tienen a menos de 90′ algún objeto que
  la capa puede pintar (`globulares_0068.txt`); el caso más conocido es M13 con NGC 6207, a 27,9′. En M13
  a 200 mm, apagar el lado oscuro cambia una sola línea de la salida de `scripts/harness_halo_ab_779.js`:
  G de 5,7 a 5,6 DN y su razón de 0,136 a 0,135 (`halo_m13_oscuro_1_0068.txt`, `halo_m13_oscuro_0_0068.txt`).
- **Sin parche no cambia nada**: ni el realce ni la ley. El lado oscuro sigue ahí para globulares, niebla y
  velo. Es deuda, #857, junto con el lado claro, que tampoco tiene fuente.
- Fuera, como en el 0067: M31, M33 e IC 342, que no caben en su parche, y NGC 6946, sin fila en el banco.

### Invariantes, al implementar

- I1. El arnés sobre producción reproduce cifra a cifra los ficheros de esta ley.
- I2. `node scripts/harness_halo_ab_779.js` da la misma salida con y sin el cambio, sin parche en el campo.
- I3. `node scripts/harness_niebla_velo_799.js --ley prod`, igual.
- I4. `scripts/test_placa_ley_contraste_799.js` y `scripts/test_niebla_abiertos.js` en verde.
- I5. `node scripts/bateria.js` en verde salvo `ESPERADOS`.
- I6. Dos renders seguidos con el mismo `cielo` dan los mismos bytes.

## Alternativas descartadas

- **La ley del 0067 tal cual:** deja sombra, hasta 1676 px en su reserva.
- **`piso`:** recortar en el fondo del cielo. Con luz difusa debajo la sombra sigue.
- **Quitar el realce entero:** baja el núcleo de NGC 5194 a 5 mm de 229 DN, hoy, a 182.
- **Cambiar solo el realce (`hoyclaro`):** L1 sigue en 0 de 8.

## Revisión

Pendiente.

## Resultado

Pendiente: la reserva no se ha medido.
