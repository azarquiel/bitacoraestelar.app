# 0054 · Prerregistro — un Cl+N entra en la capa PS1 solo si su magnitud no es la luz de sus estrellas

Fecha: 2026-12-14
Estado: prerregistro
Ticket: #781

## Contexto

NGC 1931 no pinta nebulosa en el simulador: la clase `Cl+N` (cúmulo con
nebulosa) no está en `PS1_CLASES_DIFUSAS` (`resources/js/bitacora-ps1.js`).
El ticket pide abrirla sin contar dos veces la luz de las estrellas (AC4).

La capa difusa no mide el brillo en PS1: escala el parche, ya sin estrellas
(`ps1QuitarEstrellas`), a la `mag_v` de la fila (anclaje, ADR 0037). Las
estrellas del cúmulo las pinta además Gaia. Si la `mag_v` de la fila es luz de
esas estrellas, abrir la clase la pinta dos veces: una como puntos Gaia y otra
repartida en la nebulosa.

`scripts/gen_nebulosas.py` ya lo admite: «La magnitud de los tipos Cl+N mezcla
cúmulo y nebulosa, y esas estrellas ya las pinta Gaia. Se acepta el doble
conteo». Hasta hoy eso solo afectaba al dibujo de respaldo. Con la clase
abierta, el anclaje PS1 lo hereda.

Dos hechos más:

- Cinco filas no traen fotometría, porque su magnitud está recortada al suelo
  `MU_MIN = 20`: NGC 6530 y NGC 6823 dan 8,64, NGC 1980 y NGC 2239 dan 7,69.
  Es la cifra exacta de `mag_desde_mu(20, r_e, 1, 1)`. La cruda del OpenNGC es
  la del cúmulo: NGC 1980 V = 2,5, que es ι Ori; NGC 1981 4,2; NGC 6530 4,6;
  NGC 2239 4,8; NGC 6823 7,1.
- Un comprobante «la luz integrada del parche devuelve la `mag_v`» no sirve
  aquí: lo impone el anclaje y pasa con cualquier `mag_v` (ADR 0005). Hace
  falta una cifra que el anclaje no fije.

## La medida

Para cada fila juzgada:

- `R` = radio de catálogo = `r_e / RE_SOBRE_SEMIEJE` (0,30). Es el radio medio
  geométrico del OpenNGC con el que se generó la fila: 144″ en NGC 1931.
- `L_in` = Σ 10^(−0,4·V_i) de las fuentes Gaia DR3 con G < 19 a menos de `R`
  del centro de la fila. `V_i = G − gMenosV(BP−RP)`, con la misma fórmula del
  render (`bitacora-gaia-render.js`, Riello et al. 2021). Sin color válido,
  `V_i = G`.
- `L_campo` = media de la misma suma en 4 aperturas de radio `R`, centradas a
  3·R al N, S, E y O. `s_campo` = su desviación típica.
- `L_ancla` = 10^(−0,4·mag_v), con la `mag_v` de la fila, la que ancla el
  parche.
- **f = (L_in − L_campo) / L_ancla**: la fracción del ancla que ya son estrellas
  del objeto pintadas por Gaia.

Fuente: TAP de GAVO, tabla `gaia.dr3lite`, sin cuenta. El render usa DR4 por
ESA, y DR3 y DR4 difieren en G − V hasta 0,07 mag (ADR 0048): es un 7 % de f,
por debajo del margen de los listones. Script:
`scripts/harness_cln_doble_conteo.js`, que guarda las consultas en
`simulador_ocular/docs/adr/0054-cln-doble-conteo/`.

## Conjunto juzgado (alcance)

Las filas `Cl+N` de `nebulosas-datos.js` que la capa PS1 podría pintar: Dec >
−30° (cobertura PS1), sin galaxia anfitriona y con `ps1CabeEnParche`. Son 15:
IC 1848, NGC 1333, NGC 1624, NGC 1931, NGC 1980, NGC 1981, NGC 2071, NGC 2175,
NGC 2239, NGC 2264, NGC 6530, NGC 6823, NGC 6997, NGC 7129, IC 5146.

Quedan fuera por escrito, porque la historia no las toca:

- las 20 de la Gran Nube y del sur (sin PS1);
- IC 1805, NGC 1976 (M42) y NGC 7380, que no caben en el parche. **M42 no se
  enciende con este ticket**, aunque su AC3 la citaba.
- La clase `Neb` y el clasificador PHP.

## Control (mismo régimen)

Las 5 filas juzgadas con la `mag_v` recortada al suelo (fila > cruda + 0,05)
traen, en crudo, la magnitud del cúmulo o de su estrella. Son `Cl+N`, del mismo
tamaño y entorno, y su magnitud cruda es luz estelar por construcción. Con la
cruda en `L_ancla`, el método tiene que dar **f_cruda ≥ 0,5 en al menos 4 de
las 5**. Si no, el método no ve la luz estelar donde la hay: el resultado no
habla y la clase sigue cerrada.

## Listones

1. **C (control):** f_cruda ≥ 0,5 en ≥ 4 de las 5 filas de control. Si falla,
   la clase sigue cerrada (AC5).
2. **Medible:** una fila es medible si `s_campo / L_ancla ≤ 0,25`. Una fila no
   medible no entra.
3. **D (sin doble conteo):** una fila medible entra si **f < 0,5**. Si
   f ≥ 0,5, más de la mitad de su ancla son estrellas que Gaia ya pinta, y la
   fila no entra.
4. **NGC 1931 (AC2):** pasa 2 y 3. Si no, el ticket se cierra por AC5: la
   clase sigue cerrada y este ADR guarda la cifra.

Decisión si pasan C y NGC 1931: `Cl+N` entra en `PS1_CLASES_DIFUSAS`. Las
filas juzgadas que fallan 2 o 3 van a una lista de exclusión junto a esa
constante, cada una con su f. Las de fuera de alcance no cambian: o no caben,
o no tienen PS1.

## Caso malo rechazado

El caso malo es «la `mag_v` es la luz del cúmulo», es decir, **f = 1**. Para
que pase D, el método tendría que perder la mitad de la luz: 0,75 mag. Errores
conocidos:

- G − V, σ = 0,03 mag por estrella (Riello): < 3 % de f.
- DR3 frente a DR4: ≤ 7 %.
- Estrellas con G ≥ 19: frente a un ancla de V ≤ 12, cada una aporta < 10⁻³.
- Campo: lo acota el listón 2. Con s_campo ≤ 0,25·L_ancla, el caso malo queda
  a 2σ del umbral.
- Incompletitud de Gaia en núcleos densos: baja f, que es el lado que deja
  pasar el caso malo. La mide el control C, que juzga ese mismo efecto en
  filas del mismo tipo.

Sin parámetros libres: R, el desplazamiento 3·R, G < 19 y el umbral 0,5 quedan
fijados aquí, antes de consultar nada. No hay rango que barrer.

## Referencia, grados de libertad, forma

- La referencia (`L_ancla`) es de cada fila, no es una celda juzgada: no hay
  referencia degenerada.
- No se ajusta nada con los datos: no se restan grados de libertad.
- No es una prueba de forma: no aplica separar forma y amplitud.

## Signo predicho

- H1 («la `mag_v` es estelar»): f ≈ 1 en la fila (≥ 0,5).
- H0 («la `mag_v` es de la nebulosa»): f ≪ 0,5.
- Campo mal restado: sube f (falso estelar, conservador).
- Incompletitud en el núcleo: baja f (falso nebular, el peligroso); lo vigila C.
- Extinción: no mueve f, porque Gaia y la `mag_v` la ven igual.

## Alternativas descartadas

- **Abrir la clase sin medir** (la del comentario del generador): rompe AC4 a
  ciegas.
- **Medir el brillo de la nebulosa en PS1** (vía del ADR 0046): su M1 falló con
  HII (σ 0,52 frente a ≤ 0,45), y PS1 resta el fondo extenso.
- **Anclar al residuo `L_ancla − L_estrellas`**: es la resta de dos cifras
  parecidas justo cuando hay doble conteo. Queda como siguiente paso si D deja
  fuera filas que se quieran.
