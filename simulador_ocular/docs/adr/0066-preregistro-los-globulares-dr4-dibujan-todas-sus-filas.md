Fecha: 2026-12-23
Estado: prerregistro, en revisión; nada medido en los tres cúmulos que juzgan
Ticket #842 (épica #590). Toca producción, solo si pasa: `resources/js/bitacora-gaia-render.js`.
Si pasa, enmienda a: `0039-la-fusion-del-blending-en-globulares.md` (qué filas se dibujan) y `0041-banco-del-globular.md` (la cola del glow). La marca inversa se pone con el veredicto.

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
3. Una fila sin BP−RP toma la mediana del BP−RP de las filas del cúmulo a ±0,25 mag de su G (si no
   hay ninguna, el de la más cercana en G) y con él pasa de G a V. Es un color estimado.
4. De dos filas a menos de 0,20″ se dibuja solo la más brillante.
5. DR3 y filas sin release: idéntico a hoy, con filtro e inventadas.

### Qué se mide

    t = Σ 10^(−0,4·G) de las filas DR4 / Σ 10^(−0,4·G) de las estrellas de HST

- **Dónde:** NGC 6388, NGC 6441 y M54 (NGC 6715), en 0-30″, 30-60″ y 60-132″: nueve cocientes.
  G de 12 a 18 en cada catálogo. Más allá de V 18 la web no inventa.
- **Filas DR4:** todas las que tienen G, sin las repetidas (punto 4) y con alguna estrella de HST a
  ≤ 3″ (la huella del ACS). Las posiciones se leen en float32, como en el banco. No se separa el
  campo de los miembros en ninguno de los dos lados: es el mismo cielo.
- **G de HST:** F606W + cero + 0,135·(V−I) − 0,231·(V−I)², con V−I = F606W − F814W limitado a
  [−0,5, 3]. Los dos coeficientes son comunes a los 15 cúmulos. El cero es de cada cúmulo: la
  mediana de las parejas aisladas en DR3 (sin otra fila a ≤ 2″) y en HST (sin otra con V < 20 a
  ≤ 1″), a más de 0,5 r_h.
- **Huecos de HST:** si DR3 trae una estrella de G ≤ 16 con 5/6p y BP−RP, y HST tiene a ≤ 0,4″ menos
  de la mitad de su luz, la que falta entra en la referencia. HST pierde gigantes saturadas, y sin
  esto esa luz contaría como sobrante de Gaia.
- **σ:** jackknife en 12 sectores.

La orden es `node scripts/spike_842_todas_las_filas.js --reservados`, con la salida en
`simulador_ocular/docs/validacion/dr4_842/`. Sin esa bandera el guion se niega a abrir el DR4 de los
tres.

### Veredicto

- **PASA** si los nueve t están entre 0,8 y 1,2, límites incluidos.
- **NO PASA** si sale uno. La web no cambia y se anota aquí y en el ADR 0039 como límite declarado.
- **NO SE PUEDE DECIDIR** si algún anillo tiene menos de 100 estrellas de HST. Cuenta como no pasar.

La regla está en `veredicto()` y la prueba `scripts/test_regla_842.js`. σ, la predicción y el
cociente de número de estrellas se publican y no votan.

Un solo intento, con el guion del SHA revisado. Si se para antes de imprimir un cociente, se arregla
y se repite; con un cociente impreso, esa es la corrida. Ni la banda, ni los anillos, ni la
separación cambian después.

### Qué rechaza la regla

Todo esto sale de HST, DR3 y el modelo, sin abrir el DR4 de los tres (`previo.txt`):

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
  rechaza en los tres para cualquier t de la banda: con el t más bajo admitido saldría 1,37 o más.
  En los 12 cúmulos ya vistos se rechaza en 12 de 12, y también en los 11 pasos de la separación, de
  0 a 0,50″ cada 0,05″ (`malos.txt`).
- **Caso malo por abajo, que falte luz** como en DR3. En 0-30″ DR3 da 0,55, 0,47 y 0,69: se rechaza
  en los tres. En los 12 vistos se rechaza en 5; en los otros 7 a DR3 le falta un 20 % como mucho en
  ese anillo (`malos.txt`).
- **Anillos sin potencia.** El 30-60″ de NGC 6388 y NGC 6441 rechaza contar la luz dos veces (con
  t > 0,83 y 0,87), pero no que falte como en DR3 (0,94 y 0,93). El 30-60″ de M54 y los tres
  60-132″ no rechazan ninguno de los dos casos malos con el t predicho. La decisión descansa en los
  tres anillos 0-30″; los otros seis guardan sobre todo contra un error grande.

### Signo predicho

La recta de los 12 vistos, t = 1,049 + 0,086·log10(HST por ″²), dispersión 0,035, predice con ±0,04
(`previo.txt`). En cada celda, NGC 6388 / NGC 6441 / M54:

| Hipótesis | 0-30″ | 30-60″ | 60-132″ |
|---|---|---|---|
| Las filas traen la luz (la propuesta) | 1,10 / 1,08 / 1,08 | 1,03 / 1,02 / 1,00 | 0,97 / 0,97 / 0,94 |
| Faltan filas en el núcleo, como en DR3 | por debajo de 0,8 | casi 1 | casi 1 |
| Sobra luz por filas mezcladas, como en 47 Tuc | por encima de 1,2 | entre 1 y 1,2 | casi 1 |
| El cero de la G de HST está mal | el mismo factor en los tres anillos | ídem | ídem |

La hipótesis siguiente es volver a inventar por anillo (#846). Solo tiene sentido donde t < 1: si el
núcleo sale por encima de 1, inventar allí lleva el signo contrario.

### Qué se ajustó y con qué datos

La banda es absoluta: no hay χ² ni grados de libertad que restar. Con el DR4 de los tres reservados
no se ajusta nada.

- **Separación, 0,20″:** con el DR4 y el HST de los 12 vistos. Regla: el borde superior del último
  tramo de 0,05″, seguidos desde 0, en el que menos de la mitad de las parejas son dos estrellas
  reales en HST (0,41 en 0,15-0,20″ y 0,53 en 0,20-0,25″, `separacion.txt`). La decide 47 Tuc, que
  pone 1926 de las 3053 parejas de 0,20-0,25″; sin él la regla daría 0,40″. Una separación mayor baja
  t: con 0,25″ 47 Tuc entraría en la banda (`malos.txt`). Por eso 0,20″ no favorece a la propuesta.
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

El peor caso, 0,911, se aparta menos de la mitad de lo que admite la banda.

### Lo ya visto

- **Los 12 cúmulos** (`vistos.txt`), con esta misma regla: t de 0,983 a 1,209 en 0-30″, de 0,982 a
  1,131 en 30-60″ y de 0,958 a 1,067 en 60-132″. 35 de 36 anillos dentro.
- **47 Tuc no pasa:** 1,209 ± 0,015 en 0-30″. Aplicada a los 12, la regla diría NO PASA. Si los tres
  reservados pasan, 47 Tuc se dibujará con un 21 % más de luz que HST en ese anillo; hoy da 1,02.
- **La banda es posterior a ver los 12.** El dueño la eligió con la tabla exploratoria del #842, en
  la que ningún anillo salía de ella (0,99-1,17 en 0-30″). Después se corrigió la referencia (color
  común, cero con parejas aisladas también en HST, huecos), mirando solo HST y DR3, y 47 Tuc subió.
  La banda no se ha movido. Aceptarla con ese dato es decisión del dueño, y va antes de la corrida.
- **También son posteriores a ver los 12:** los anillos, el mínimo de 100 estrellas, la regla de la
  separación y la de los huecos.
- **Cuánto pesa.** La regla rechaza 1 de los 12. Si los reservados fueran como ellos, pasarían los
  tres con probabilidad (11/12)³ = 0,77.
- **De los tres reservados** hay publicado su DR4 con el filtro de hoy: completitud del núcleo
  (`dr4_722/medida.txt`, `dr4_737/guarda.txt`), fracción de filas que cuentan en `c` y M10
  (`dr4_735/tabla.txt`), y recuentos de filas (`campo_843.txt`). Ningún cociente entre la luz de DR4
  y la de HST.
- **Por qué no M3.** El ADR 0039, enmendado por el 0050, reserva M3 para quien reajuste `c` en DR4.
  Aquí `c` no se ajusta y M3 está entre los 12 vistos.

### Régimen de los controles

- **Densidad:** los 12 cubren de 0,12 a 5,61 estrellas de HST por ″². Los reservados caen dentro
  salvo M54 en 60-132″ (0,05).
- **Enrojecimiento y metales:** NGC 6388 y NGC 6441 quedan fuera de lo visto: E(B−V) 0,37 y 0,47
  frente a 0,22 como mucho, y [Fe/H] −0,55 y −0,46 frente a −0,72
  (`simulador_ocular/resources/js/globulares-datos.js`). Afecta a la G de HST por el color: en las
  estrellas más rojas, V−I de 1,5 a 3, el residuo es −0,004 y −0,006 mag (`relacion.txt`).
- **Dominio del ADR 0039, r ≥ 0,5 r_h:** el anillo 0-30″ entra más adentro (0,5 r_h son 15,5″, 17″ y
  24,5″). Ese límite es de `c`, que no interviene en t; solo en la columna de luz inventada, y ahí la
  usa como la web de hoy.
- **Alcance y leyes.** Quedan dos: DR4 sin `c` y DR3 con `c`. Ningún ADR pide una sola para las dos
  releases (el 0053 ya las separó), así que no abre deuda.

### Límites que se declaran

- **t mide las filas candidatas, no los píxeles.** `m_res` y `aCrowd` actúan después y dependen del
  telescopio. El #842 dice «luz dibujada»: se refiere a esto.
- **t es un saldo.** Una fila que falta y otra con luz mezclada se compensan. Con el t predicho en
  0-30″ (1,08-1,10) puede faltar entre 0,28 y 0,30 sin que la regla lo vea. En los vistos la luz
  cuadra y el número menos: en 0-30″ hay de 0,68 (NGC 6752) a 1,32 (M3) filas por estrella de HST.
- **5″ centrales** (`centro.txt`, no vota): falta luz en M2 (0,546 ± 0,129) y M3 (0,734 ± 0,129);
  sobra en 47 Tuc (1,268 ± 0,051) y M5 (1,257 ± 0,093). Va al #846.
- **Huecos de HST:** en M54, 60-132″, el 16,8 % de la referencia es la propia DR3, y ahí el cociente
  da 1 por construcción. En los otros ocho anillos, 3,9 % como mucho (`aisladas.txt`).
- **Completitud de HST:** solo está medida en M13 (`completitud_657.txt`). Si en el núcleo de los
  reservados fuera menor, t subiría.
- **Color estimado** (`color.txt`): el error en V de una fila sin BP−RP es 0,05 mag de mediana, y
  0,30 en las azules de NGC 2808. No entra en t, que usa G.
- **Cola del glow** (#570): las filas más débiles que el límite visual ya se cuentan dos veces. Con
  todas las filas el peor caso, M80 a 457 mm, pasa del 17,09 al 21,91 % de la luz del halo
  (`cola_dr4.txt`, `cola_todas.txt`).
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

Pendiente.

## Resultado

Pendiente. No se corre hasta que la revisión no deje huecos, el dueño acepte la banda sabiendo lo de
47 Tuc y el ADR 0065 (#843) esté en `main`.
