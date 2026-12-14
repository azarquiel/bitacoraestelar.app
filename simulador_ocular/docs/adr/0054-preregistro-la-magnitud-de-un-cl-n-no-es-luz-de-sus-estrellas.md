# 0054 · Prerregistro — un Cl+N entra en la capa PS1 solo si su magnitud no es la luz de sus estrellas

Fecha: 2026-12-14
Estado: prerregistro
Ticket: #781

## Contexto

NGC 1931 no pinta nebulosa en el simulador: la clase `Cl+N` (cúmulo con
nebulosa) no está en `PS1_CLASES_DIFUSAS` (`resources/js/bitacora-ps1.js`).
El ticket pide abrirla sin contar dos veces la luz de las estrellas (AC4).

La capa difusa no mide el brillo en PS1. Escala el parche a la `mag_v` de la
fila, multiplicada por la fracción de luz de la apertura (anclaje, ADR 0037).
Las fuentes Gaia del objeto se reparten en tres grupos, según el `mlim` del
equipo del usuario:

- **Conservadas:** dentro de la escena (isofota μ = 25) y con G ≤ mlim. Siguen
  en el parche, entran en la suma del anclaje y la capa de estrellas no las
  pinta (`bitacora-ps1.js:574-579`, `ps1FuentesEnEscena`, `bitacora-ps1.js:2168-2182`).
- **Pintadas:** fuera de la escena y con G ≤ mlim. Se quitan del parche y las
  pinta Gaia.
- **Bajo mlim:** se quitan del parche y no se pintan como punto.

`scripts/gen_nebulosas.py` ya lo admite: «La magnitud de los tipos Cl+N mezcla
cúmulo y nebulosa, y esas estrellas ya las pinta Gaia. Se acepta el doble
conteo». Hasta hoy eso solo afectaba al dibujo de respaldo. Con la clase
abierta, el anclaje PS1 lo hereda.

Dos hechos más:

- **Nueve de las 15 filas juzgadas no traen fotometría.** Su `mag_v` está
  recortada al suelo `MU_MIN = 20` (μ_e = 20,0 y fila > cruda + 0,05): NGC
  1980, NGC 1981, NGC 2071, NGC 2175, NGC 2239, NGC 2264, NGC 6530, NGC 6823 e
  IC 5146. Por ejemplo, `mag_desde_mu(20, 54, 1, 1)` = 8,64 y
  `mag_desde_mu(20, 83,7, 1, 1)` = 7,69. La cruda del OpenNGC es la integrada
  del cúmulo o la de su estrella: NGC 1980 V = 2,5, que es ι Ori.
- Un comprobante «la luz integrada del parche devuelve la `mag_v`» no sirve
  aquí: lo impone el anclaje y pasa con cualquier `mag_v` (ADR 0005). Hace
  falta una cifra que el anclaje no fije.

## Por qué f acota el error del render para cualquier mlim

Llamemos `L` a la luz del ancla y `S` a la luz Gaia de las estrellas del
objeto en la apertura. Se cumple S ≥ S_conservadas + S_pintadas para
cualquier mlim. El render pone `L + S_pintadas`.

- Si la `mag_v` incluye las estrellas, lo real es `L`, y el render sobra
  `S_pintadas ≤ S`.
- Si no las incluye, lo real es `L + S`, y el render falta
  `S_conservadas + S_bajo ≤ S`.
- Entre los dos extremos, el error queda entre ambos.

Así, **|error| ≤ f·L con f = S / L, para cualquier mlim**, sin barrerlo: f
acota el doble conteo y también su contrario, la nebulosa que se comen las
estrellas conservadas. Con f < 0,5, el error total en la apertura es menor de
0,44 mag (2,5·log 1,5), en cualquier sentido. Es el orden del σ de 0,45 mag que
ya se exigía a las HII (ADR 0046, M1).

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
- `L_ancla` = 10^(−0,4·mag_v), con la `mag_v` de la fila.
- **f = (L_in − L_campo) / L_ancla.**
- **σ_f = s_campo·√(1 + 1/4) / L_ancla**: la dispersión del campo dentro de la
  apertura, más la de la media de 4.
- **cola** = fracción de `L_in` que aportan las fuentes con 18 ≤ G < 19. Mide
  cuánta luz deja fuera el corte en G = 19.
- **ρ** = fuentes con G < 19 por arcmin² en la apertura del objeto.

Fuente: TAP de GAVO, tabla `gaia.dr3lite`, sin cuenta. El render usa DR4 por
ESA, y DR3 y DR4 difieren en G − V hasta 0,07 mag (ADR 0048): es un 7 % de f.
Script: `scripts/harness_cln_doble_conteo.js`, que guarda las consultas en
`simulador_ocular/docs/adr/0054-cln-doble-conteo/`.

## Conjunto juzgado (alcance)

Las filas `Cl+N` de `nebulosas-datos.js` (41) que la capa PS1 podría pintar:
Dec > −30° (cobertura PS1), sin galaxia anfitriona y con `ps1CabeEnParche`.
Son 15: IC 1848, NGC 1333, NGC 1624, NGC 1931, NGC 1980, NGC 1981, NGC 2071,
NGC 2175, NGC 2239, NGC 2264, NGC 6530, NGC 6823, NGC 6997, NGC 7129, IC 5146.

Las 9 recortadas llevan como `mag_v` el suelo, no una medida, y su V cruda es
de 4 a 5 mag más brillante. Con f_fila = f_cruda·10^(0,4·Δ) y Δ entre 0,34 y
5,2, si pasa C quedan fuera casi seguro. **En la práctica la decisión se juega
en 6 filas:** IC 1848, NGC 1333, NGC 1624, NGC 1931, NGC 6997 y NGC 7129.

Quedan fuera por escrito, porque la historia no las toca:

- las 23 de la Gran Nube y del sur (sin PS1);
- IC 1805, NGC 1976 (M42) y NGC 7380, que no caben en el parche. **M42 no se
  enciende con este ticket**, aunque su AC3 la citaba.
- la clase `Neb` y el clasificador PHP;
- el reparto dentro de la apertura (cuánto error cae en la nebulosa y cuánto en
  los puntos): solo se acota el total.

## Control (mismo objeto y tipo)

Las 9 filas recortadas, menos NGC 1980, son el control. NGC 1980 sale porque
su cruda es ι Ori (V 2,8), y Gaia mide mal por encima de G ≈ 3. Su V cruda
del OpenNGC se supone la integrada del cúmulo. Es una suposición, no una
construcción: IC 5146 tiene V 7,2 y su estrella central, V ≈ 9,3. Con la
cruda en `L_ancla`, el método tiene que dar **f_cruda ≥ 0,5 en al menos 6 de
las 8**. Si no, el método no ve la luz estelar donde la hay: el resultado no
habla y la clase sigue cerrada.

**El régimen del control no es el de las 6 filas que se deciden.** Los
controles están dominados por pocas estrellas brillantes (V cruda de 3,9 a
8,0). Las decisivas van de V 6,5 a 11,8, con núcleos embebidos. El modo de
fallo temido es que Gaia esté incompleto en un núcleo denso, que baja f. Por
eso **una fila decisiva solo es medible si su ρ no pasa de la ρ máxima del
control**, es decir, si cae en una densidad en la que C ya probó que Gaia ve
las estrellas.

## Listones

1. **C (control):** f_cruda ≥ 0,5 en ≥ 6 de 8. Si falla, la clase sigue
   cerrada (AC5).
2. **Medible:** σ_f ≤ 0,25, cola ≤ 0,05 y ρ ≤ ρ_max(control). Una fila no
   medible no entra.
3. **D (error acotado):** una fila medible entra si **f < 0,5**.
4. **Referencia (AC2 y AC3):** NGC 1931 y al menos otra fila pasan 2 y 3. Si
   no, el ticket se cierra por AC5: la clase sigue cerrada y este ADR guarda
   las cifras.

Decisión si pasan C y el listón 4: `Cl+N` entra en `PS1_CLASES_DIFUSAS`. Las
filas juzgadas que fallan 2 o 3 van a una lista de exclusión junto a esa
constante, cada una con su f. Las de fuera de alcance no cambian: o no caben,
o no tienen PS1.

## Caso malo rechazado

El caso malo es «la `mag_v` es la luz del cúmulo», es decir, **f = 1**. Para
que pase D, el método tendría que perder la mitad de la luz: 0,75 mag.

- **G − V:** σ = 0,03 mag por estrella (Riello), menos del 3 % de f.
- **DR3 frente a DR4:** hasta un 7 %.
- **Corte en G = 19:** una estrella de G = 19 frente a un ancla de V = 12
  aporta 1,6·10⁻³. La suma de todas la acota el listón cola ≤ 0,05: si el
  último magnitud entera de G antes del corte aporta menos del 5 %, la cola
  que queda fuera es menor que eso.
- **Campo:** con σ_f ≤ 0,25, el caso malo (f = 1) queda a 2σ del umbral 0,5.
- **Incompletitud en el núcleo:** la vigilan C y el tope de ρ.

Sin parámetros libres: R, el desplazamiento 3·R, G < 19, el umbral 0,5 y los
topes de σ_f, cola y ρ quedan fijados aquí, antes de consultar nada. mlim no
hace falta barrerlo: la cota vale para todo mlim (sección «Por qué f acota»).

## Referencia, grados de libertad, forma

- La referencia (`L_ancla`) es de cada fila, no es una celda juzgada. La clase
  no se abre con una sola fila: el listón 4 exige NGC 1931 y al menos otra.
- No se ajusta nada con los datos: no se restan grados de libertad.
- No es una prueba de forma: no aplica separar forma y amplitud.

## Signo predicho

| Hipótesis | Qué deja en f |
|---|---|
| H1 («la `mag_v` es estelar») | f ≈ 1 (≥ 0,5) |
| H0 («la `mag_v` es de la nebulosa») | f ≪ 0,5 |
| Campo mal restado | sube f: falso estelar, lado conservador |
| Incompletitud en el núcleo | baja f: falso nebular, el lado peligroso; lo vigilan C y ρ |
| Estrellas conservadas (en H0) | la nebulosa sale más débil, ≤ f; lo acota la misma f |
| Extinción, en las 6 decisivas | no mueve f: Gaia y la `mag_v` la ven igual |
| Extinción, en las 9 recortadas | f compara con el suelo, no con una medida, así que la extinción no aplica |

## Alternativas descartadas

- **Abrir la clase sin medir** (la del comentario del generador): rompe AC4 a
  ciegas.
- **Medir el brillo de la nebulosa en PS1** (vía del ADR 0046): su M1 falló con
  HII (σ 0,52 frente a ≤ 0,45), y PS1 resta el fondo extenso.
- **Anclar al residuo `L_ancla − L_estrellas`**: es la resta de dos cifras
  parecidas justo cuando hay doble conteo. Queda como siguiente paso si D deja
  fuera filas que se quieran.
- **Medir f solo con las estrellas pintadas, barriendo mlim** (lo que propuso
  la revisión de `af703e1`): mide solo un lado del error. La f total acota los
  dos lados para cualquier mlim.

## Cierre de la revisión de `af703e1`

1. **Recortadas: 9, no 5. Fuera de PS1: 23, no 20.** Corregido. El control
   pasa a 8 filas, con listón 6 de 8.
2. **Dentro de la escena el parche conserva estrellas, y el signo se invierte.**
   Es cierto (`bitacora-ps1.js:574-579`). Se añade la sección «Por qué f
   acota»: f acota los dos signos para cualquier mlim, así que no hace falta
   barrerlo.
3. **Referencia con una sola celda.** El listón 4 exige NGC 1931 y al menos
   otra.
4. **El control no es del mismo régimen.** Ahora se dice por escrito. Se añade
   el tope de ρ y sale NGC 1980 (ι Ori satura).
5. **G = 19 aporta 1,6·10⁻³, no menos de 10⁻³, y falta acotar la suma.**
   Corregido, con el listón cola.
6. **σ de la resta.** σ_f lleva el factor √(1 + 1/4).
7. **La extinción en las recortadas.** Se separa en la tabla de signos.
