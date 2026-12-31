Fecha: 2026-12-23
Estado: aceptado y medido (PASA: los nueve cocientes entre 0,8 y 1,2; visto bueno del dueño el 2026-12-27, ya en producción); enmendado el 2026-12-31 (#846, #688): el núcleo sigue sin Hubble y sin inventadas
Ticket #842 (épica #590). Toca producción: `resources/js/bitacora-gaia-render.js`.
Enmienda a: `0039-la-fusion-del-blending-en-globulares.md` (qué filas se dibujan) y `0041-banco-del-globular.md` (la cola del glow)
Citados por número: `0049-forma-de-la-completitud-de-gaia-en-el-nucleo.md`, `0050-desvio-del-nucleo-fuera-de-muestra.md`, `0051-k-de-la-completitud-por-regimen.md`, `0053-completitud-c-por-release.md`, `0054-completitud-c-con-m10.md` y `0065-el-banco-del-globular-se-sirve-de-gaia-dr4.md`

# 0066 · Prerregistro: un globular servido de DR4 dibuja todas sus filas con G y no inventa ninguna

## Contexto

Hoy una fila miembro solo se dibuja si trae astrometría 5/6p y BP−RP (`cuentaEnC`). Las demás se
quitan, y `sinteticas()` inventa las que, según la completitud `c(m, r)`, faltan hasta V 18, en
posiciones al azar. El filtro viene del ADR 0039 (#621, #623): `c` está anclada a una tabla de DR3
que cuenta así. Desde el ADR 0065 la web sirve DR4.

La pregunta: las filas de DR4 que tienen G, todas, ¿traen la luz del cúmulo hasta G 18? Si la
traen, inventar estrellas cuenta esa luz dos veces.

Alcance fijado por el dueño en el #842: entra toda fila con G, sin radio de corte; con DR4 no se
inventa ninguna ni se ajusta otra ley; la reserva DR3 queda como hoy; un solo intento.

Los ADR 0051, 0053 y 0054 intentaron recalibrar `c` y ninguno se adoptó. Este no la recalibra: con
DR4 deja de usarla.

## Decisión (prerregistro)

### Qué cambia en la web si pasa

1. Toda fila miembro de DR4 con G es candidata a estrella, con o sin 5/6p o BP−RP, a cualquier
   distancia del centro. Lo demás sigue igual: campo (#575), `m_res`, cola del glow (#570) y sorteo
   con `aCrowd`.
2. En un globular servido de DR4 no se inventa ninguna estrella. La release la dice el banco, no
   las filas de la vista: una vista sin filas tampoco inventa.
3. Una fila sin BP−RP toma la mediana del BP−RP de las filas con color que el banco trae a ≤ 132″ del
   centro y a ±0,25 mag de su G (si no hay ninguna, el de la más cercana en G), y con él pasa de G a
   V. Sale del banco y no de la vista, para que una estrella no cambie de color al mover el ocular.
   Es un color estimado.
4. De dos filas a 0,20″ o menos se dibuja solo la más brillante. Una fila quitada sigue quitando a
   otras, y las de campo también cuentan: lo mismo que `sinRepetidas()` en el guion.
5. DR3 y filas sin release: idéntico a hoy, con filtro e inventadas.

### Qué se mide

    t = Σ 10^(−0,4·G) de las filas DR4 / Σ 10^(−0,4·G) de las estrellas de HST

- **Dónde:** NGC 6388, NGC 6441 y M54 (NGC 6715), en 0-30″, 30-60″ y 60-132″: nueve cocientes.
  G de 12 a 18 en cada catálogo. El 18 es del #842: más allá de V 18 la web no inventa. El 12 no está
  en el ticket, lo pone el guion, y en los 12 vistos hace la regla más dura: sin él 47 Tuc entraría
  en la banda (1,084 en 0-30″, `bordes.txt`).
- **Filas DR4:** todas las que tienen G, sin las repetidas (punto 4) y con alguna estrella de HST a
  ≤ 3″ (la huella del ACS). Las posiciones se leen en float32, como en el banco. No se separa el
  campo de los miembros en ninguno de los dos lados: es el mismo cielo.
- **G de HST:** F606W + cero + 0,135·(V−I) − 0,231·(V−I)², con V−I = F606W − F814W limitado a
  [−0,5, 3]. Los dos coeficientes son comunes a los 15 cúmulos. El cero es de cada cúmulo: la
  mediana de las parejas a ≤ 0,1″ aisladas en DR3 (sin otra fila a ≤ 2″) y en HST (sin otra con
  V < 20 a ≤ 1″), a más de 0,5 r_h, con G 12-18 y V−I entre −0,5 y 3.
- **Huecos de HST:** si DR3 trae dentro de la huella una estrella de G 12-16 con 5/6p y BP−RP, y HST
  tiene a ≤ 0,4″ menos de la mitad de su luz, la que falta entra en la referencia y en la huella. HST
  pierde gigantes saturadas, y sin esto esa luz contaría como sobrante de Gaia. Si a la fila DR3 le
  falta 5/6p o BP−RP, el hueco no se rellena (ver «Sesgos con signo»).
- **σ:** jackknife en 12 sectores.

La orden es `node scripts/spike_842_todas_las_filas.js --reservados`, con la salida en
`simulador_ocular/docs/validacion/dr4_842/`. Sin esa bandera el guion se niega a abrir el DR4 de los
tres.

### Veredicto

- **PASA** si los nueve t están entre 0,8 y 1,2, límites incluidos.
- **NO PASA** si uno se sale o no es un número. La web no cambia y se anota aquí y en el ADR 0039 como
  límite declarado.
- **NO SE PUEDE DECIDIR** si algún anillo tiene menos de 100 estrellas de HST. Se mira antes que la
  banda y cuenta como no pasar.

La regla está en `veredicto()` y la prueba `scripts/test_regla_842.js`. σ, la predicción y el
cociente de número de estrellas se publican y no votan.

Un solo intento, con el guion del SHA revisado. Si se para antes de imprimir un cociente, se arregla
solo lo que impide correr, se anota aquí el SHA nuevo y se repite; con un cociente impreso, esa es la
corrida. Ni la banda, ni los anillos, ni los cortes de G, ni la separación cambian después.

**Lectura de un fallo, escrita antes de medir.** Si solo falla M54 en 0-30″ y por arriba, la corrida
no dirá si falla la propuesta o el corte en G 18 (ver «Signo predicho»). Se anota así, y la web no
cambia igualmente.

### Qué rechaza la regla

Todo esto sale de HST, DR3 y el modelo, sin abrir el DR4 de los tres (`previo.txt`). «HST por ″²»
cuenta las estrellas de HST con G < 20 en la parte del anillo que ve el ACS; «luz inventada» es
Σ(1 − c)·L / ΣL con la `c` de DR4:

| Cúmulo | Anillo | N de HST | HST por ″² | Luz inventada | «Todas + inventadas» se rechaza si t > | DR3 sin inventar |
|---|---|---|---|---|---|---|
| NGC 6388 | 0-30″ | 2483 | 3,80 | 0,62 | 0,58 | 0,55 |
| | 30-60″ | 1253 | 0,59 | 0,37 | 0,83 | 0,94 |
| | 60-132″ | 1225 | 0,13 | 0,01 | 1,19 | 0,99 |
| NGC 6441 | 0-30″ | 2397 | 2,59 | 0,57 | 0,63 | 0,47 |
| | 30-60″ | 1249 | 0,40 | 0,33 | 0,87 | 0,93 |
| | 60-132″ | 1328 | 0,13 | 0,02 | 1,18 | 1,00 |
| M54 | 0-30″ | 1448 | 2,14 | 0,59 | 0,61 | 0,69 |
| | 30-60″ | 495 | 0,23 | 0,09 | 1,11 | 0,97 |
| | 60-132″ | 451 | 0,05 | 0,01 | 1,19 | 1,01 |

- **Caso malo por arriba, contar la luz dos veces** (todas las filas más las inventadas). En 0-30″ se
  rechaza en los tres para cualquier t de la banda: con el t más bajo admitido saldría 1,36 o más.
  Esa cifra ya usa la luz que `sinteticas()` inventa de verdad, en 10 realizaciones (`sesgos.txt`);
  con ella los umbrales de la tabla se mueven 0,04 como mucho. En los 12 cúmulos ya vistos se rechaza
  en 12 de 12, y también en los 11 pasos de la separación, de 0 a 0,50″ cada 0,05″ (`malos.txt`).
- **Caso malo por abajo, que falte luz** como en DR3. En 0-30″ DR3 da 0,55, 0,47 y 0,69: se rechaza
  en los tres. En los 12 vistos se rechaza en 5; en los otros 7 a DR3 le falta un 20 % como mucho en
  ese anillo (`malos.txt`).
- **Anillos sin potencia.** El 30-60″ de NGC 6388 y NGC 6441 rechaza contar la luz dos veces (con
  t > 0,83 y 0,87), pero no que falte como en DR3 (0,94 y 0,93). El 30-60″ de M54 y los tres
  60-132″ no rechazan ninguno de los dos casos malos con el t predicho. La decisión descansa en los
  tres anillos 0-30″; los otros seis guardan sobre todo contra un error grande.

### Signo predicho

La recta de los 12 vistos, t = 1,049 + 0,086·log10(HST por ″²), dispersión 0,035, predice con ±0,04
(`previo.txt`); en los doce anillos de 0-30″ se equivoca más, 0,046 (`mezcla.txt`). En cada celda,
NGC 6388 / NGC 6441 / M54:

| Hipótesis | 0-30″ | 30-60″ | 60-132″ |
|---|---|---|---|
| Las filas traen la luz (la propuesta) | 1,10 / 1,08 / 1,08 | 1,03 / 1,02 / 1,00 | 0,97 / 0,97 / 0,94 |
| Lo mismo, si cada fila recoge la luz de sus vecinas (simulado) | 1,05-1,09 / 1,05-1,09 / 1,15-1,21 | sin simular | sin simular |
| Faltan filas en el núcleo, como en DR3 | por debajo de 0,8 | casi 1 | casi 1 |
| Sobra luz como en 47 Tuc | 1,19 / 1,18 / 1,17 | 1,07 / 1,06 / 1,04 | 0,99 / 0,99 / 0,96 |
| El cero de la G de HST está mal | el mismo factor en los tres anillos | ídem | ídem |

**Un exceso como el de 47 Tuc pasaría.** 47 Tuc queda 0,096, 0,044 y 0,018 por encima de la recta
(`vistos.txt`). Con ese exceso los nueve cocientes caben en la banda, según la recta: un PASA no lo
descarta. Sumado a la M54 simulada daría 1,24-1,31, y no pasaría. Su causa está sin identificar. No
son los bordes de G: en 0-30″ entra por el 18 un 3,9 % de la luz y por el 12 un 1,7 %, y mover el 12
entre 11,6 y 12,4 deja t en 1,200-1,223 (`bordes.txt`). Tampoco basta con que cada fila recoja la luz
de sus vecinas: con el radio que mejor describe a los 12 eso daría 1,03-1,08, y para llegar a 1,22
hace falta uno que en los 12 se equivoca más del doble (`mezcla.txt`).

**M54 y el corte en G 18.** En M54 el corte cae sobre un pico de estrellas: en 0-30″ el 17,7 % de la
luz está entre G 17,5 y 18, y justo detrás, entre 18 y 18,5, hay otro 12,2 %. En los 12 vistos, como
mucho 8,7 y 8,9 % (`bordes.txt`). Una fila que recoge luz de más cruza el corte y suma: en los 12
entra así del 0,7 al 8,2 % y sale el 0,3 % como mucho. La recta solo mira la densidad y no lo ve.

La segunda fila de la tabla sale de simularlo solo con HST (`mezcla.txt`). Su rango es la diferencia
entre variantes. Aparte, la simulación se equivoca en los 12 en 0,048-0,059, y moviendo un paso su
radio M54 va de 1,08 a 1,36. Da una fila a cada estrella de HST: no simula las que faltan en DR4, que
bajarían t. El corte es la causa probable del exceso de M54, no una causa probada. M54 puede dar
NO PASA siendo buena la propuesta; cuánto, en «Lo ya visto».

La hipótesis siguiente es volver a inventar por anillo (#846). Solo tiene sentido donde t < 1: si el
núcleo sale por encima de 1, inventar allí lleva el signo contrario. (Descartada el 2026-12-31: ver la
enmienda del final.)

### Qué se ajustó y con qué datos

La banda es absoluta: no hay χ² ni grados de libertad que restar. Con el DR4 de los tres reservados
no se ajusta nada.

- **Separación, 0,20″:** con el DR4 y el HST de los 12 vistos. Regla: el borde superior del último
  tramo de 0,05″, seguidos desde 0, en el que menos de la mitad de las parejas son dos estrellas
  reales en HST (0,41 en 0,15-0,20″ y 0,53 en 0,20-0,25″, `separacion.txt`). La decide 47 Tuc, que
  pone 1926 de las 3053 parejas de 0,20-0,25″; sin él la regla daría 0,40″ (restando su columna). Una
  separación mayor baja t: con 0,25″ 47 Tuc entraría en la banda (`malos.txt`). Por eso 0,20″ no
  favorece a la propuesta. La medida apenas la juzga: sin quitar repetidas t cambia 0,02 como mucho en
  los 12 (`vistos.txt`), así que un PASA no valida el punto 4.
- **Coeficientes de color de la G de HST:** con HST y DR3 de los 15, los tres reservados incluidos
  (`relacion.txt`: 2027 de 2270 parejas, σ 0,014 mag). Sustituye al ajuste por cúmulo de
  `scripts/flujo_hst.js`, que no rechaza atípicos.
- **Cero:** con HST y DR3 de cada cúmulo.
- **Forma y amplitud.** Cada anillo se juzga en valor absoluto; no hay amplitud libre. La regla no
  mide la forma del perfil: la banda admite un factor 1,5 entre dos anillos.

### Control nulo

Estrellas que Gaia separa sin duda: fila sin otra a ≤ 2″ y pareja de HST a ≤ 0,4″ sin otra a ≤ 1″
(`aisladas.txt`). El cociente tiene que dar 1:

- DR3 entre HST: de 0,927 (NGC 2808) a 1,001 (NGC 362) en los vistos; 0,968, 0,984 y 0,985 en
  NGC 6388, NGC 6441 y M54.
- DR4 entre HST: de 0,911 (NGC 2808) a 1,020 (M2). 47 Tuc no tiene ninguna fila DR4 aislada, y el
  DR4 de los reservados no se abre.

El peor caso, 0,911, se aparta menos de la mitad de lo que admite la banda. Sin sus tres peores
parejas de cada release, NGC 2808 da 0,975 en DR3 y 0,964 en DR4 (`sesgos.txt`).

### Sesgos con signo

Se conocen y no se corrigen. En 0-30″, sobre t, NGC 6388 / NGC 6441 / M54 (`sesgos.txt`):

- **Huecos de HST sin rellenar** (filas DR3 de G 12-16 sin 5/6p o sin BP−RP): +2,0 / +0,2 / +1,6 %.
- **Escala de G:** el cero de HST está en la de DR3, y en las estrellas aisladas de 11 de los 12 la G
  de DR4 es de 0,018 a 0,024 mag más débil (47 Tuc no tiene ninguna). Cerca de −2 % en los tres si
  les pasa lo mismo: su DR4 no se ha abierto.
- **Estrellas con V−I > 2:** su G de HST sale 0,13 y 0,11 mag demasiado brillante en NGC 6388 y
  NGC 6441 (2 y 3 parejas), y ponen el 7,8 y el 9,6 % de la luz. Cerca de −1 % en los dos.

### Lo ya visto

- **Los 12 cúmulos** (`vistos.txt`), con esta misma regla: t de 0,983 a 1,209 en 0-30″, de 0,982 a
  1,131 en 30-60″ y de 0,958 a 1,067 en 60-132″. 35 de 36 anillos dentro.
- **47 Tuc no pasa:** 1,209 ± 0,015 en 0-30″. Aplicada a los 12, la regla diría NO PASA. Si los tres
  reservados pasan, 47 Tuc se dibujará en ese anillo con un 21 % más de luz que HST entre G 12 y 18;
  hoy, con un 2 % más. Contando también las de G < 12, un 8 % más; hoy, un 5 % menos (`bordes.txt`).
- **La banda es posterior a ver los 12.** El dueño la eligió con la tabla exploratoria del #842, en
  la que ningún anillo salía de ella (esa tabla solo está en el ticket). Después se corrigió la
  referencia (color común, cero con parejas aisladas también en HST, huecos), mirando solo HST y DR3, y
  47 Tuc subió.
  La banda no se ha movido. Aceptarla con ese dato es decisión del dueño, y va antes de la corrida.
- **También son posteriores a ver los 12:** los anillos, el corte en G 12, el mínimo de 100 estrellas,
  la regla de la separación y la de los huecos.
- **Otras ventanas de G, exploradas en la revisión** con los 12 (`bordes.txt`): hasta 18, de 12 a 18,5
  y hasta 18,5. En las tres entran los 36 anillos. No votan. Elegir una después de verlo es mover el
  listón: sería otra regla, con otra revisión, y es decisión del dueño.
- **No se sabe si otro corte arregla M54.** «Hasta 18» no lo cambia: M54 no tiene luz con G < 12
  (`bordes.txt`). Entre 18 y 18,5 la simulación no sirve para comparar: en 0-30″ la t medida de los 12
  baja 0,050 de mediana y la simulada cambia entre −0,003 y 0,011 (`mezcla.txt`).
- **Cuánto pesa.** La regla rechaza 1 de los 12. Si NGC 6388 y NGC 6441 son como ellos, pasan los dos
  con probabilidad (11/12)² = 0,84. M54 no lo es. A su t simulada se le suma el error de la simulación
  en cada uno de los 12: queda en la banda con 4 a 10 de esos 12 errores, según la variante. **Aunque
  la propuesta vaya tan bien como en los 12, la regla diría PASA entre el 28 y el 70 % de las veces**
  (`mezcla.txt`). Son 12 errores: la cuenta es gruesa.
- **De los tres reservados** hay publicado su DR4 con el filtro de hoy: completitud del núcleo
  (`dr4_722/medida.txt`, `dr4_737/guarda.txt`), fracción de filas que cuentan en `c` y M10
  (`dr4_735/tabla.txt`), y recuentos de filas (`campo_843.txt`). Ningún cociente entre la luz de DR4
  y la de HST.
- **Por qué no M3.** El ADR 0039, enmendado por el 0050, reserva M3 para quien reajuste `c` en DR4.
  Aquí `c` no se ajusta y M3 está entre los 12 vistos.

### Régimen de los controles

- **Densidad:** los 12 cubren de 0,12 a 5,61 estrellas de HST por ″². Los reservados caen dentro
  salvo M54 en 60-132″ (0,05).
- **Corte en G 18:** M54 queda fuera de lo visto. En 0-30″ tiene junto al corte el 17,7 % de la luz, y
  los 12, el 8,7 % como mucho (`bordes.txt`).
- **Enrojecimiento y metales:** NGC 6388 y NGC 6441 quedan fuera de lo visto: E(B−V) 0,37 y 0,47
  frente a 0,22 como mucho, y [Fe/H] −0,55 y −0,46 frente a −0,72
  (`simulador_ocular/resources/js/globulares-datos.js`). Afecta a la G de HST por el color. En V−I de
  1,5 a 3 el residuo es −0,004 y −0,006 mag (`relacion.txt`), pero ese tramo tapa el de V−I > 2 (ver
  «Sesgos con signo»). En ese catálogo 80 de los 143 globulares pasan de 0,22, y de ellos la medida
  solo juzga estos dos.
- **Dominio del ADR 0039, r ≥ 0,5 r_h:** el anillo 0-30″ entra más adentro (0,5 r_h son 15,6″, 17,1″ y
  24,6″). Ese límite es de `c`, que no interviene en t; solo en la columna de luz inventada, y ahí la
  usa como la web de hoy.
- **Alcance y leyes.** Quedan dos: DR4 sin `c` y DR3 con `c`. El 0049 tenía un solo modelo de `c` para
  las dos releases y el 0053 ya admite un `k` por release (hoy los dos valen 75). Ninguno exige una
  sola ley, así que no abre deuda.

### Límites que se declaran

- **t mide las filas candidatas, no los píxeles.** `m_res` y `aCrowd` actúan después y dependen del
  telescopio. El #842 dice «luz dibujada»: se refiere a esto.
- **t juzga una copia.** `sinRepetidas()` vive en el guion; la web tendrá la suya en
  `estrellasCumulo`. La PR lleva un test que compara las dos listas de filas en un cúmulo ya visto.
- **Cambia más de lo que se juzga.** La web cambia a cualquier distancia y con cualquier G; la medida
  solo mira r ≤ 132″ y G de 12 a 18.
- **t es un saldo.** Una fila que falta y otra con luz mezclada se compensan. Con el t predicho en
  0-30″ (1,08-1,10) puede faltar entre 0,28 y 0,30 sin que la regla lo vea; en M54, con la t simulada,
  hasta 0,41. También se compensan los brillos: en 0-30″ de NGC 2808 sale 0,92 en G 12-14, 1,42 en
  14-16 y 0,59 en 16-18, y en total 1,03; el tramo 14-16 pasa de 1 en los 12 (`sesgos.txt`). Y en los
  vistos la luz cuadra y el número menos: en 0-30″ hay de 0,68 (NGC 6752) a 1,32 (M3) filas por
  estrella de HST.
- **5″ centrales** (`centro.txt`, no vota): falta luz en M2 (0,546 ± 0,129) y M3 (0,734 ± 0,129);
  sobra en 47 Tuc (1,268 ± 0,051) y M5 (1,257 ± 0,093). Cerrado sin cambios en la enmienda del final
  (#846), que no midió M5.
- **Huecos de HST:** en M54, 60-132″, el 16,8 % de la referencia es la propia DR3, y ahí el cociente
  da 1 por construcción. En los otros ocho anillos, 3,9 % como mucho (`aisladas.txt`).
- **Completitud de HST:** solo está medida en M13 (`completitud_657.txt`). Si en el núcleo de los
  reservados fuera menor, t subiría.
- **Color estimado** (`color.txt`): el error en V de una fila sin BP−RP es 0,05 mag de mediana, y
  0,30 en las azules de NGC 2808. Probado a ≤ 132″ y con G 12-18; «la más cercana en G» no se ha
  probado. No entra en t, que usa G. Si el banco falla y responde el proxy con DR4, la referencia sale
  de las filas recibidas (añadido tras la corrida, ver «Revisión de la PR»). Ahí el color sí puede
  cambiar algo al mover la vista, y ese caso tampoco se ha medido aquí.
- **Cola del glow** (#570): las filas más débiles que el límite visual ya se cuentan dos veces. Con
  todas las filas la que más sube es M80 a 457 mm, del 17,09 al 21,91 % de la luz del halo; la más
  alta es M4, del 42,39 al 43,12 % (`cola_dr4.txt`, `cola_todas.txt`).
- **Techo de 175 000 filas por vista** (ADR 0065): fuera de alcance. No medido en los tres.

### Alternativas descartadas

- **Dejar el filtro y no inventar:** en 0-30″ queda entre 0,46 y 0,93 de la luz de HST
  (`vistos.txt`).
- **Dibujar todas las filas y seguir inventando:** 1,28-1,77 en 0-30″. Es el caso malo.
- **Quitar el filtro solo desde un radio:** el prototipo del #842 lo probó. El dueño lo descartó:
  no se quitan estrellas para reponerlas después.
- **Color del modelo para las filas sin BP−RP:** en el conjunto de los 12 acierta algo más (error
  mediano 0,00 mag frente a 0,05), pero va sin enrojecer. En los dos vistos más enrojecidos,
  NGC 2808 y NGC 6397, se desvía −0,06 y −0,08 mag, y la mediana del cúmulo, 0,00 y −0,01
  (`color.txt`). NGC 6388 y NGC 6441 lo están más.
- **«La luz cuadra mejor que hoy»** no se usa como argumento: lo prohíbe el #842, y en 47 Tuc es
  falso.

## Revisión

**Primera pasada** (2026-12-23), un subagente con contexto limpio sobre `50f6889`, sin abrir el DR4 de
los tres. Dos huecos impedían medir. Los dos se cierran aquí con texto, y cada uno deja una decisión
al dueño:

1. **La regla no ve un exceso como el de 47 Tuc.** Van sus nueve cifras en «Signo predicho», y que un
   PASA no lo descarta. Aceptar la banda sabiéndolo es decisión del dueño.
2. **En M54 el corte en G 18 cae sobre un pico de estrellas** y la recta no lo ve. Van su predicción,
   cómo se leerá un fallo y la cuenta del riesgo: entre el 30 y el 72 % de NO PASA aunque la propuesta
   vaya tan bien como en los 12. Correr con ese riesgo, o cambiar la regla y pasar otra revisión, es
   decisión del dueño.

Lo demás eran correcciones de texto: la regla del guion contada tal cual (repetidas, huecos, cero,
N < 100), qué se puede arreglar antes de la corrida, de dónde sale el corte en G 12, los sesgos con
signo, qué cambia sin juzgarse, cuánto de t es compensación y la copia de `sinRepetidas()`.

La regla no se ha tocado: el guion solo gana exportaciones y sus ocho salidas, rehechas, son
idénticas. Las cifras nuevas salen de `node scripts/spike_842_revision.js` (`bordes.txt`,
`mezcla.txt`, `sesgos.txt`), en `27be635`; las del revisor salían de guiones que no están en el repo.

**Segunda pasada** (2026-12-23), el mismo revisor sobre `211ec9e`: ningún hueco impide medir. La regla,
los datos que entran y el candado de los tres son los mismos, y las once salidas, rehechas, idénticas.
Pidió siete correcciones de texto, hechas aquí: la cuenta del riesgo de M54 y el error de su
simulación; que no se sabe si otro corte lo arregla; que el corte es causa probable, no probada; las
tres peores parejas de NGC 2808, que no son la causa; con qué radio da 1,03-1,08 la simulación de
47 Tuc; que «caben en la banda» es según la recta; y lo que la simulación no hace. La cuenta del riesgo
sale de `node scripts/spike_842_revision.js --mezcla`, en `8a700e9`. Si solo cambia esto, el revisor no
ve necesaria otra pasada.

**Revisión de la PR** (2026-12-23), con la corrida ya hecha: dos revisores limpios, uno de normas sobre
`6685b54` y otro contra el ticket sobre `200939f`. Ninguno encuentra fallo en qué filas se dibujan, y ni
la regla ni el resultado cambian. El color estimado sí se desviaba en tres casos: con el banco caído, las
filas sin BP−RP salían blancas y con V = G; en la pareja NGC 6522 y NGC 6528 el color cambiaba al mover la
vista, porque la referencia era la del banco elegido y no la del cúmulo; y también se estimaba en vistas
sin globular, como M8. Ahora el color se pone al pintar el cúmulo, con la referencia centrada en él, y lo
fija `scripts/test_banco_globular.js`. Con eso la regla 3 gana un añadido posterior a la corrida: sin
banco, la referencia sale de las filas recibidas. No entra en t. Lo demás son textos de este ADR y
avisos en tres guiones.

## Resultado

**Decisiones del dueño** (2026-12-23), con la regla ya revisada y antes de abrir el DR4 de los tres:

1. Mantiene la banda 0,8-1,2 sabiendo que 47 Tuc da 1,209 en 0-30″.
2. Deja la regla intacta para M54: su anillo 0-30″ vota y el corte sigue en G 18, sabiendo que un NO
   PASA que venga solo de ahí no dirá si falla la propuesta o el corte.

**Corrida única** (2026-12-23), sobre `bcb6ce2`, con la regla del SHA revisado. Salida en
`simulador_ocular/docs/validacion/dr4_842/reservados.txt`. **PASA**: los nueve cocientes están entre
0,8 y 1,2. Entre paréntesis, lo que predecía la recta de los 12 vistos, con ±0,04:

| Cúmulo | 0-30″ | 30-60″ | 60-132″ |
|---|---|---|---|
| NGC 6388 | 1,029 ± 0,049 (1,10) | 1,012 ± 0,013 (1,03) | 0,973 ± 0,011 (0,97) |
| NGC 6441 | 0,894 ± 0,067 (1,08) | 0,991 ± 0,017 (1,02) | 0,972 ± 0,013 (0,97) |
| M54 | 1,179 ± 0,038 (1,08) | 1,004 ± 0,018 (1,00) | 0,981 ± 0,012 (0,94) |

- **Los dos casos malos quedan rechazados en 0-30″**, NGC 6388 / NGC 6441 / M54: todas las filas más
  las inventadas dan 1,65 / 1,46 / 1,77; DR3 sin inventar, 0,55 / 0,47 / 0,69.
- **En NGC 6441 0-30″ falla la predicción, también en el signo**: se esperaba luz de más y sale de
  menos. Con su σ no se distingue de 1.
- **M54 0-30″ pasa por quitar las repetidas**: sin quitarlas da 1,21 y no pasaría. Sale por encima de la
  recta y dentro de lo simulado con el corte en G 18 (1,15-1,21), pero también es lo que daría un exceso
  como el de 47 Tuc (1,17). La corrida no distingue las dos causas.
- **El PASA no dice que la web mejore.** Lo de hoy, filtro más inventadas, también cabe entero en la
  banda (0,93-1,17). Dice que las filas de DR4 traen la luz sin inventar nada.
- **El número cuadra menos que la luz**: 0,64 / 0,66 / 0,79 filas por estrella de HST en 0-30″.
- **A una hipótesis le faltó el signo.** «Cada fila recoge la luz de sus vecinas» se quedó sin simular en
  30-60″ y 60-132″, seis de las nueve celdas, y `CODING_STANDARDS.md` lo pide en todas. Con la corrida
  hecha ya no se rellena: en esas seis, el resultado no dice nada de ella.

## Enmienda (2026-12-31, #846 y #688): el núcleo se queda con Gaia DR4, sin Hubble y sin inventar

**Decisión del dueño** (2026-12-31): en un globular servido de DR4 no se inventan estrellas en el
núcleo ni se dibujan las de Hubble (ACS GCS). La regla de este ADR no cambia, y la reserva DR3 tampoco.

Es una medida **exploratoria, sin prerregistro**, en siete cúmulos ya vistos: 47 Tuc, NGC 2808, M3, M13,
NGC 6752, M15 y M2. Sale de `scripts/spike_846_hubble_en_el_nucleo.js`. El listón lo puso el dueño antes
de medir: que se note con 400 mm o menos y SQM 21,5.

**Lo que Hubble añade no llega a verse** (`hubble_visibles_846.txt`). Estrellas visibles a ≤ 30″, de media
sobre el sorteo. «Mixta» es Gaia hasta G 16 y Hubble para las más débiles:

| Cúmulo | 400 mm 400×, SQM 21,5: Gaia / mixta / solo Hubble | 1000 mm 500×, SQM 22: Gaia / mixta / solo Hubble |
|---|---|---|
| 47 Tuc | 212,7 / 212,7 / 185,2 | 382,6 / 382,6 / 321,7 |
| NGC 2808 | 73,2 / 73,2 / 70,7 | 218,8 / 218,8 / 192,6 |
| M3 | 67,2 / 67,2 / 63,0 | 208,9 / 209,4 / 189,9 |
| M13 | 86,4 / 86,4 / 81,3 | 195,7 / 184,0 / 183,5 |
| NGC 6752 | 92,5 / 92,5 / 83,4 | 197,4 / 193,6 / 157,2 |
| M15 | 76,1 / 76,1 / 69,1 | 233,7 / 231,2 / 204,2 |
| M2 | 79,4 / 79,4 / 72,3 | 248,7 / 240,8 / 221,5 |

- **Causa:** a ≤ 30″ el render no pinta nada más débil que V 15,24 con 400 mm, ni que V 16,50 con
  1000 mm, porque lo tapa el brillo del cúmulo (`m_res`). «Mixta» solo cambia filas de G > 16.
- **Inventar tampoco se vería** con 400 mm si lo inventado es de G > 16, por el mismo corte. Es un
  razonamiento: no se ha simulado. Con 1000 mm el corte deja pasar hasta V 16,50 y no vale.
- **«Solo Hubble» sí sube en casos sueltos:** a 300 mm y ≤ 30″, 47 Tuc (58,1 frente a 51,5), NGC 2808
  (15,5 frente a 9,7) y M3 (26,0 frente a 25,0); a ≤ 10″, sobre todo M2 a 400 mm (17,6 frente a 11,5) y
  a 1000 mm (43,1 frente a 35,2). Ahí cambian las brillantes, no las que faltan.

**Las brillantes de Hubble en el centro son dudosas** (`hubble_luz_846.txt`). A ≤ 10″ y con G 12-15,
Gaia no confirma 82 de las 314 de Hubble, y 67 de esas 82 están saturadas en su exposición larga. En M2,
M15 y NGC 2808, las no confirmadas salen 0,53, 0,52 y 0,37 mag más azules que las de igual G de fuera.
En los 5″ centrales de M2, la luz frente al perfil de Trager es 2,22 con Hubble, 0,75 sin las saturadas
y 1,17 con Gaia. El 0,546 de M2 apunta entonces a luz de más en Hubble, no a filas que falten en Gaia.
En M3 la diferencia son tres estrellas y no permite decidir.

**Límites.**

- No se midió el equipo de referencia del ADR 0041 (200 mm), ni NGC 6388, NGC 6441 y M54, donde Gaia
  trae menos estrellas que Hubble en 0-30″ (0,64, 0,66 y 0,79).
- Lo que «solo Hubble» suma en 47 Tuc a 300 mm sale casi todo entre 10 y 30″ (a ≤ 10″, 3,9 frente a
  3,8). Ahí no se ha mirado si las brillantes de Hubble son dudosas.
- Todo depende de que `m_res` sea correcto. Si un cambio deja pasar estrellas más débiles en el núcleo,
  hay que repetir la cuenta.
- La referencia de HST de este ADR lleva esas saturadas. No se ha mirado cuánto pesan en NGC 6388,
  NGC 6441 y M54; si dieran luz de más, los cocientes de 0-30″ subirían, y M54 está en 1,179.
- Las estrellas artificiales del ACS GCS solo miden qué fracción recupera Hubble: nunca se dibujan. Se
  decide no medir las de los demás cúmulos. El resto de cúmulos del sondeo sigue sin abrir.
