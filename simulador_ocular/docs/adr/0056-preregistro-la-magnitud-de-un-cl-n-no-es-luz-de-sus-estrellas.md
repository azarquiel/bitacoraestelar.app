# 0056 · Prerregistro — un Cl+N entra en la capa PS1 solo si su magnitud no es la luz de sus estrellas

Fecha: 2026-12-14
Estado: medido. Enmendado por 0063 (`0063-preregistro-brillo-de-la-nebulosa-de-un-cl-n-en-ps1.md`)
Prerregistro revisado (18fed4f) y medido el 2026-12-14: **C falla, la clase `Cl+N` sigue cerrada** (AC5).
Ticket: #781
Enmendado por: [0058](0058-ngc-1931-abre-sin-medir-como-nebulosa-aproximada.md) (NGC 1931 sin medir, como decisión de producto; sin efecto en código hasta #800)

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

## Por qué dos f acotan el error del render para cualquier mlim

La región que importa, `A`, es el círculo de radio **1,27·R**. Cubre la
escena (hasta 1,12·R) y el cuadrado del anclaje (esquinas a 1,27·R), así que
toda fuente conservada o pintada que toque el ancla cae dentro. Llamemos `L` a
la luz del ancla, y en `A`:

- `B` = luz Gaia bruta (objeto + campo, sin restar nada);
- `S` = luz neta del objeto = B − campo.

El render pone `L` repartida entre nebulosa y fuentes conservadas, más las
pintadas.

- **Lado H1** (la `mag_v` incluye las estrellas del objeto): sobra a lo sumo
  la luz del objeto que se pinta además, ≤ S. Cota: **f_neta = S / L**.
- **Lado H0** (la `mag_v` es solo nebulosa): toda fuente conservada, del
  objeto o del campo, se come nebulosa en el anclaje. Lo que falta es, a lo
  sumo, B más la luz que Gaia no ve (cola, abajo). Cota: **f_bruta = B / L**.

Así, **|error| ≤ max(f_bruta, f_neta)·L para cualquier mlim**, sin barrerlo.
Como B ≥ S, basta f_bruta, más la cola. Con f_bruta < 0,5, el error total
en la apertura es menor de 0,44 mag (2,5·log 1,5), en cualquier sentido. Es el
orden del σ de 0,45 mag que ya se exigía a las HII (ADR 0046, M1).

f_neta se sigue midiendo: es la cifra que distingue H1 de H0 y la que usa el
control.

## La medida

Para cada fila juzgada:

- `R` = radio de catálogo = `r_e / RE_SOBRE_SEMIEJE` (0,30). Es el radio medio
  geométrico del OpenNGC con el que se generó la fila: 144″ en NGC 1931.
- `A` = círculo de radio `R_A = 1,27·R` (sección anterior).
- `L_in` = Σ 10^(−0,4·V_i) de las fuentes Gaia DR3 con G < 19 dentro de `A`.
  `V_i = G − gMenosV(BP−RP)`, con la misma fórmula del render
  (`bitacora-gaia-render.js`, Riello et al. 2021). Sin color válido,
  `V_i = G`.
- `L_campo` = media de la misma suma en 8 aperturas de radio `R_A`, centradas
  a 3·R_A en los 8 rumbos (N, NE, E…). `s_campo` = su desviación típica (7
  g.l.).
- `L_ancla` = 10^(−0,4·mag_v), con la `mag_v` de la fila.
- **f_bruta = L_in / L_ancla · (1 + cola_ext)**.
- **f_neta = (L_in − L_campo) / L_ancla.**
- **σ_f = s_campo·√(1 + 1/8) / L_ancla**: la dispersión del campo dentro de la
  apertura, más la de la media de 8.
- **cola_ext**: luz más allá de G = 19, extrapolada. Sea `l_18` la luz de las
  fuentes de `A` con 18 ≤ G < 19, y `N_k` las que tienen k ≤ G < k+1.
  Entonces `r = 10^(−0,4)·N_18 / N_17` (por cuentas: una sola estrella no
  lo mueve) y `cola_ext = (l_18 / L_in)·r / (1 − r)` (serie geométrica por
  magnitud). Si r ≥ 1, la serie no converge y la fila no es medible.
- **Completitud**: histograma de G en bins de 0,5 mag entre G = 12 y G = 21
  (esta consulta llega hasta G < 21), suavizado con una suma móvil de 3 bins.
  giro = centro del bin con más cuentas; si hay empate, el más débil. Se mide
  dentro de `A` y en el campo sumado. **Δgiro = giro_campo − giro_dentro.**
  Si Δgiro ≥ 0,5 mag, Gaia pierde estrellas en el objeto antes que en el
  campo. Hace falta `N_dentro(G < 21) ≥ 100`; con menos, el pico es ruido de
  Poisson y la fila no es medible.
- **Margen de color:** el parche es de la banda g, y el anclaje reparte la luz
  según el flujo en g. Las OB de un Cl+N joven tienen g − V ≈ −0,3, así que
  se comen unas 10^(0,12) = 1,32 veces lo que dice B en V. D usa
  **f_juez = 1,32·f_bruta**. Con estrellas rojas o embebidas, el margen
  sobra (lado seguro).

Fuente: TAP de GAVO, tabla `gaia.dr3lite`, sin cuenta. El render usa DR4 por
ESA, y DR3 y DR4 difieren en G − V hasta 0,07 mag (ADR 0048): es un 7 % de f.
Script: `scripts/harness_cln_doble_conteo.js`. Guarda las consultas en
`.tmp/0056-cln-doble-conteo/` (5,6 MB, no versionada). La salida está en
`simulador_ocular/docs/validacion/cln_doble_conteo_781.txt`.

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
cruda en `L_ancla`, el método tiene que dar **f_neta_cruda ≥ 0,5 en al menos 6
de las 8**. Si no, el método no ve la luz estelar donde la hay: el resultado
no habla y la clase sigue cerrada. **C es una prueba de cordura**: solo
detecta un método ciego, y con estrellas de V 3,9 a 8 es fácil de pasar.

**El régimen del control no es el de las 6 filas que se deciden.** Los
controles están dominados por pocas estrellas brillantes (V cruda de 3,9 a
8,0). Las decisivas van de V 6,5 a 11,8, con núcleos embebidos. El modo de
fallo temido es que Gaia esté incompleto en un núcleo denso, que baja f. Eso
no lo cubre C, sino el listón de completitud (Δgiro), que se mide en cada fila
decisiva. Un tope de densidad no serviría: la incompletitud baja la densidad
observada, así que un núcleo incompleto lo pasaría con más facilidad.

## Listones

1. **C (control):** f_cruda ≥ 0,5 en ≥ 6 de 8. Si falla, la clase sigue
   cerrada (AC5).
2. **Medible:** σ_f ≤ 0,25, r < 1, cola_ext ≤ 0,05 y Δgiro < 0,5. Una fila
   no medible no entra.
3. **D (error acotado):** una fila medible entra si **f_juez = 1,32·f_bruta
   < 0,5** (por tanto f_neta < 0,5).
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
  aporta 1,6·10⁻³. La luz que falta más allá la extrapola cola_ext, con la
  pendiente medida (r): no basta con que el último bin sea pequeño, porque
  con r ≈ 0,8 la cola suma unas 4 veces ese bin.
- **Campo:** con σ_f ≤ 0,25, el caso malo (f = 1) queda a 2σ del umbral 0,5.
  Con s de 8 aperturas (7 g.l., t de Student), eso es un 96 % a una cola, no
  el 97,7 % de la normal. f_bruta no resta el campo: el caso malo solo pasaría
  D si f_bruta < 0,5, y f_bruta ≥ f_neta.
- **Incompletitud en el núcleo:** la vigila Δgiro en cada fila. No ve
  parejas cerradas ni una estrella brillante que falte en un núcleo pequeño;
  en las 6 decisivas la más brillante es de V 8 a 10, así que es poco
  probable. Una nube oscura (NGC 1333, NGC 7129) adelanta el pico sin que Gaia
  pierda nada: descarta filas de más, no las deja pasar.

Sin parámetros libres: R, R_A = 1,27·R, el desplazamiento 3·R_A, las 8
aperturas, G < 19 (G < 21 para el giro), el bin de 0,5, el umbral 0,5 y los
topes de σ_f, r, cola_ext y Δgiro quedan fijados aquí, antes de consultar
nada. mlim no hace falta barrerlo: la cota vale para todo mlim (sección «Por
qué dos f acotan»).

## Predicción por escrito

**Lo más probable es cerrar por AC5.** El listón es duro a propósito: B
incluye el campo en todo `A`. NGC 1931 está en b ≈ +0,3°. Un cálculo grosero
da que el campo hasta G < 19 en `A` (unos 29 arcmin²) integra V ≈ 10 a 11,
frente a un ancla de V = 10,1. Solo el campo deja f_bruta en torno a 0,4–0,7,
antes de contar el cúmulo.

La relajación honesta sería medir B solo dentro de la escena (isofota μ = 25),
porque las fuentes de A que quedan fuera se pintan y no se comen el ancla. No
se usa aquí: este ADR fija A para los dos lados. Si cierra por AC5, esa es la
enmienda candidata, con su propio prerregistro.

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
| Campo mal restado | mueve f_neta; f_bruta no resta campo, así que D no depende de eso |
| Incompletitud en el núcleo | baja f: falso nebular, el lado peligroso; lo vigila Δgiro |
| Fuentes conservadas, del objeto o del campo (en H0) | la nebulosa sale más débil, el lado peligroso; lo acota f_bruta |
| Fuentes fuera de Gaia (G > 19 o no detectadas) | igual que las conservadas; lo acotan cola_ext y Δgiro |
| Color de las fuentes (parche en g) | las azules se comen más ancla que su V; lo cubre el margen de 1,32 |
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
  la revisión de `24f6194`): mide solo un lado del error. La f total acota los
  dos lados para cualquier mlim.

## Cierre de la revisión de `24f6194`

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

## Cierre de la revisión de `df97a77`

1. **La cota perdía las fuentes de campo conservadas, el anillo entre R y la
   escena o el cuadrado, y lo que Gaia no ve.** Ahora hay dos f en el círculo
   A de 1,27·R: f_bruta, sin restar campo, para el lado H0, y f_neta para el
   lado H1. D se juzga con f_bruta (más cola_ext).
2. **El tope de ρ era circular.** Fuera. Lo sustituye Δgiro, que se mide en
   cada fila.
3. **La cola no acotaba la suma.** Se usa cola_ext con la pendiente r medida,
   y se exige r < 1.
4. **El 2σ con 4 aperturas.** Se sube a 8 aperturas y se escribe la cobertura
   (96 %).
5. **La niebla bajo mlim (ADR 0022).** Si la capa de estrellas la pinta dentro
   del parche, S_bajo pasa también al lado H1. Sigue acotado: S_bajo ≤ S ≤ B,
   así que f_bruta lo cubre.

## Cierre de la revisión de `b15a21a`

1. **Color.** Se añade el margen de 1,32 (f_juez).
2. **Ruido de Δgiro.** Se pide N ≥ 100, suma móvil de 3 bins y, en empate, el
   bin más débil. La confusión con la extinción queda escrita y va al lado
   seguro.
3. **r con un solo bin de luz.** Ahora r va por cuentas.
4. **D quizá demasiado duro.** La predicción queda escrita: lo más probable
   es AC5. La relajación por la escena es la enmienda candidata.

## Decisión

`Cl+N` sigue fuera de `PS1_CLASES_DIFUSAS`. El control C falla (3 de 8), así
que el método no puede descartar el doble conteo con Gaia (AC5 de #781).
NGC 1931 sigue sin nebulosa PS1. El test
`scripts/test_nebulosas_emision_reflexion.js` lo fija.

## Resultado (2026-12-14)

Salida completa en `simulador_ocular/docs/validacion/cln_doble_conteo_781.txt`. Reglas sin tocar
desde 18fed4f. Los únicos cambios posteriores al script son reintentos ante
errores transitorios de GAVO y la ruta de la caché.

**C falla: 3 de 8** con f_neta_cruda ≥ 0,5 (NGC 2175 0,51; NGC 2264 0,57;
NGC 6823 0,57). Las demás dan entre −0,24 (IC 5146) y 0,43 (NGC 2239). El
método no recupera la luz estelar ni en cúmulos dominados por estrellas
brillantes, así que según el listón 1 su resultado no habla: **la clase sigue
cerrada**.

Además, el listón 4 falla por su cuenta:

- NGC 1931 da f_neta = 0,09, lo que apunta a una `mag_v` de nebulosa, pero
  σ_f = 0,66 (> 0,25) y f_juez = 1,32. El campo del plano galáctico domina la
  apertura, como predijo la revisión.
- Solo NGC 2175 y NGC 2239 son medibles, y las dos dan f_juez > 5. Su `mag_v`
  es el suelo de μ, no una medida.
- Entran 0 filas.

Por qué falla C. Son hipótesis, no medidas, y no son una regla nueva:

- s_campo es del orden de la señal: σ_f de 0,03 a 4,9.
- En NGC 1981 y NGC 6530, la V cruda del OpenNGC incluye estrellas más
  brillantes de lo que Gaia DR3 mide bien, o sobre una apertura mayor que `A`.
- La aritmética de luz Gaia contra una magnitud integrada de catálogo no tiene
  la precisión que este listón pide.

**Defecto del harness que no cambia el veredicto (lo decide C).** Δgiro no
midió nada. En 14 de las 15 regiones, las cuentas suben hasta el corte de la
consulta (G < 21), así que el pico se queda en el último bin, 20,25, dentro y
en el campo. Por eso Δgiro = 0,00 en 13 filas. Una enmienda tiene que
consultar más hondo (G < 22) o rechazar un pico que caiga en el último bin.

Siguiente paso, si se quiere NGC 1931 con nebulosa: no reintentar con la misma
fuente. La vía honesta es una enmienda con un control distinto, por ejemplo una
fotometría de la nebulosa con las estrellas enmascaradas. Su prerregistro
tendría que superar el M1 que la PS1 ya falló con las HII (ADR 0046).
