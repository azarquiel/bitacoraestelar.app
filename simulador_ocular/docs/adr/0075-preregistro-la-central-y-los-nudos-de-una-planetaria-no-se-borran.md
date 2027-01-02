Fecha: 2026-12-31
Estado: medido (**fallan V1, V2 y V3**; pasan I1, I2, V4, V5, V6 y V7, pero V7 no ve los nudos que tapa el disco de una vecina); enmendado por `0076-preregistro-una-fuente-debil-que-no-destaca-sobre-la-planetaria-no-se-borra.md`, aceptado el 2026-12-31: siguen la central y el relleno, los nudos no. Sin llegar a producción
Número: nació como 0073 (commits `e54666e` a `7563557`); pasó a 0075 al fusionar `main`, que ya usaba el 0073 para el #915.
Ticket #898. Toca producción: `resources/js/bitacora-ps1.js`. Los cambios de `resources/js/bitacora-gaia-render.js` y
`simulador_ocular/gaia_proxy.php` se retiraron con la regla de nudos (`0076-preregistro-una-fuente-debil-que-no-destaca-sobre-la-planetaria-no-se-borra.md`).

# 0075 · Prerregistro: la central y los nudos de una planetaria no se borran

## Contexto

`ps1QuitarEstrellas` borra de la imagen de PS1 toda fuente de Gaia más débil que la magnitud límite del equipo,
también dentro del objeto, y rellena el hueco con un valor plano. En las planetarias eso borra la estrella central y
los nudos de gas que Gaia cataloga como estrellas.

Con el código de hoy, 200 mm, SQM 21,0 y transmisión 0,9 (magnitud límite 13,73 a 40×, 14,60 a 100× y 15,02 a 200×;
`docs/validacion/898/papel.txt`), y contra la misma imagen sin borrar nada dentro del objeto
(`docs/validacion/898/jueces_hoy.txt`):

| Objeto | luz de los 2″ centrales | mordida | píxeles sin dato | de ellos, negros | error del relleno |
|---|---|---|---|---|---|
| NGC 7662 (40× / 100×) | 0,04 / 0,96 | 1,00 / 0,49 | 0 | 0 | 0,22 |
| NGC 2392 | 0,72 | 0,13 | 176 | 46 | 0,47 |
| NGC 7009 | 0,21 | 0,55 | 148 | 148 | 0,65 |
| NGC 6720 | 0,91 | 0,04 | 0 | 0 | 0,16 |
| NGC 3242 | 1,00 | 0,43 | 122 | 1 | 0,26 |
| NGC 6210 | 0,02 | 0,41 | 267 | 267 | 0,81 |
| NGC 6826 | 0,47 | 0,36 | 159 | 13 | 0,26 |

Donde hay una sola cifra, es la misma a 40, 100 y 200×. Cada columna se define en «Qué se mide».

## Decisión propuesta

**En una planetaria no se borra ninguna fuente a 4,00″ o menos del centro ni, si su borde es de 26″ o menos, las que Gaia
retrata como nudos; lo que se sigue borrando se rellena del borde hacia dentro.**

Veredicto de una fuente que cae dentro de un objeto, por orden:

1. Sin magnitud límite, o si la fuente no es más débil que ella: se conserva, como hoy.
2. A 4,00″ o menos del centro de una galaxia (ADR `0070-preregistro-el-centro-de-una-galaxia-no-se-borra.md`) o de una
   planetaria (clase `PN`), y dentro de su borde: se conserva.
3. Dentro de una planetaria de borde ≤ 26″ y nudo: se conserva. **Nudo** es `astrometric_params = 3` (Gaia solo da la
   posición) y `ipd_gof_harmonic_amplitude > 0,1` (su imagen no es redonda).
4. Cualquier otra se borra. Dentro de una planetaria, con el relleno nuevo; en el resto, con el plano de hoy.

- **Un solo veredicto:** una función, que llaman `ps1QuitarEstrellas` y `ps1FuentesEnEscena`. Lo conservado se queda en
  la imagen y la capa de estrellas no lo pinta.
- **Sin indicador no hay nudo.** Pasa con G < 15 (esas filas las sirve el Avance, que no lleva la columna), con un
  servidor que no la da, o con un valor vacío. La fuente se trata como hoy, con el relleno nuevo.
- **Por qué 26″.** Es el borde de la mayor planetaria que juzga I2 (NGC 2392, 25,8″). Lo que separa a las grandes es
  cuántas estrellas de campo caen dentro, no cuántas hay por arcmin². En NGC 6853 (M27, 201,0″), con 200 mm a 100×, un 4 a
  6 % de falsos deja 1,44 a 2,16 estrellas falsas por arcmin², repartidas por 35 arcmin²: decenas. En las 15 de borde
  ≤ 26″ con estrellas en el repo sale menos de una por objeto, incluso con el 10 % de I1 (0,86 en NGC 6629, la peor). Las
  otras 88 de ese tamaño están sin comprobar. De las 136 planetarias de la capa, 33 pasan de 26″: en ellas, y NGC 6720
  (38,1″) es una, los nudos se siguen borrando, con el relleno nuevo (`docs/validacion/898/papel.txt`).
- **Los 4,00″ acaban en el borde del objeto.** 41 de las 136 tienen un borde menor. Una estrella de fuera la pinta la capa:
  conservarla en la imagen la pintaría dos veces.
- **El disco de otra fuente de dentro tampoco entra en los 4,00″.** No basta con conservar la central: en NGC 6210, 24 de
  las 78 fuentes débiles de fuera de los 4,00″ tienen un disco que llega a los 2″ centrales
  (`docs/validacion/898/papel.txt`). Los discos de las estrellas de fuera de la elipse siguen como hoy, por lo mismo del
  punto anterior.
- **Una planetaria tapada por una estrella brillante de fuera sigue como hoy.** Si los discos anchos cubren 0,6 o más de
  ella, su elipse entera queda sin dato, centro incluido, y la dibuja el modelo de catálogo.
- **Relleno nuevo**, como [maskfill](https://arxiv.org/pdf/2312.03064): en cada pasada, los píxeles por rellenar que tocan
  uno conocido toman la mediana de los conocidos de su ventana de 3×3, todos con los valores del principio de la pasada.
  Al acabar, una media de 3×3 solo sobre lo rellenado. No tiene ningún número que ajustar.
- **Donde se solapan** el disco de una fuente de fuera y el de una de dentro, se rellena antes el de fuera, como hoy; el de
  dentro va encima y toma esos píxeles como conocidos.
- **Píxeles sin dato:** los que caen en el disco de una fuente conservada, o en la parte protegida del disco de una
  borrada, se rellenan como ya se hace con las conservadas (`ps1RellenoHuecosLocal`).
- **La central conservada no se atenúa** cuando el equipo no la alcanza. Atenuarla exige separar estrella y nebulosa, que
  es lo que falla hoy: en NGC 7662 el disco de la central (13,0″) es mayor que el objeto (8,4″ de radio;
  `docs/validacion/898/papel.txt`). Coste: con 200 mm a 100× se verá la central de NGC 6720 (G 15,66), que ese equipo no
  alcanza. Lo decide el dueño al aceptar.

### Relación con el ADR 0013

El 0013 dice que la clase decide qué filas entran, no qué código corre, y que cada divergencia se demuestra. Esta es la segunda,
después del borde: el veredicto y el relleno cambian por ser `PN`. Se justifica con la medida: los nudos con solo posición
aparecen dentro de las planetarias y no en los campos de alrededor (`docs/validacion/898/indicador.txt`).

### Alternativas descartadas en el papel

- **Extender la regla de nudos a las nebulosas HII.** En NGC 6888 hay 33,8 fuentes débiles por arcmin² (457,2 mm a
  100×). Con la tasa de falsos del ticket (4 a 6 %) quedarían de 1,35 a 2,03 estrellas falsas por arcmin², contra 1,79
  visibles: otra vez la costura del #210 (`docs/validacion/898/papel.txt`).
- **Conservar todo lo que haya en una planetaria** (brazo B). Más simple, y en seis de las siete se esperan de 0,19 a 1,07
  estrellas de campo dentro. Pero el ticket pide seguir borrando las débiles: en NGC 6720 se esperan 9,11 de campo, y en
  M27 dejaría todas las débiles (36,0 por arcmin² contra 0,40 visibles). Se mide como información para el dueño, sin
  listón, porque los de imagen no lo distinguen (ver «Caso malo»).
- **Cambiar solo el relleno.** El disco de la central tapa NGC 7662 entera a 40×. A 100×, sin ninguna marca, el relleno
  nuevo deja una mordida de 0,23 a 0,32 en NGC 7662, 7009, 3242 y 6210 (`docs/validacion/898/azar.txt`).
- **Proteger solo la fuente central, sin radio.** Obliga a decidir cuál es, y Gaia da varias a menos de 4″.

## Prerregistro

### Qué se mide

Todo sale de `scripts/harness_898_planetarias.js`.

**Indicador** (modo `indicador`): Gaia DR4, G ≤ 20, 300″ alrededor de cada planetaria. El servidor es ESA y, si no
contesta, ARI, por turnos. «Sin respuesta» no es «sin nudos»: se repite. No se decide nada con DR3.

- *Dentro:* a menos del borde del objeto. *Campo:* entre 120 y 300″. Solo cuentan las de G ≥ 15, que son las
  que llevan la columna en producción.
- *Exceso:* fuentes de dentro menos las que tocarían por la densidad del campo. No mira las columnas del indicador.
- *Recuperación:* nudos de dentro (descontados los falsos esperados) entre el exceso.
- *Falsos:* parte de las fuentes de los siete campos, juntas, que el indicador llama nudo. Si falta un campo, el arnés no
  da el total.

**Imagen** (modo `jueces`): las siete planetarias, HiPS de producción, 200 mm a 40, 100 y 200×, con las marcas medidas.
La referencia es la misma imagen sin borrar nada dentro del objeto.

- *Luz de los 2″ centrales:* la de la imagen entre la de la referencia, sobre el cielo.
- *Mordida:* parte de los píxeles del objeto que pierden más del 20 % de su luz. No ve lo que tapan los discos de las
  fuentes de fuera del objeto: la referencia también las borra.
- *Negros:* píxeles que PS1 trae sin dato y quedan por debajo de la mitad de la mediana de lo que los rodea.
- *Error del relleno:* las fuentes débiles se giran 90, 180 y 270° sobre el centro y se comparan relleno e imagen fuera de
  los 4″ centrales. Mediana de la diferencia relativa; cuenta el giro del medio. Los discos girados también caen sobre gas
  y nudos de verdad: mide cuánto se parece el relleno a lo que había, sea liso o no.
- *Disco de NGC 6720:* luz de la mitad interior del disco de la estrella de G 15,56 (a 33,92″ del centro) entre la del
  anillo de la nebulosa a su misma distancia, a 100 y 200×. Se da aparte el sitio opuesto (180°), porque el anillo es
  elíptico y el ángulo importa: hoy 1,15.
- *Veredictos distintos:* fuentes que la imagen conserva y la capa también pinta, o que faltan en las dos, una a una. Se
  corre sobre una imagen sin huecos, para que un píxel sin dato no parezca una fuente borrada.

El código de hoy se vuelve a correr con la misma descarga de Gaia que el nuevo: si no, un cambio podría venir de la lista.

**Identidad** (modo `identidad`): NGC 6888 y nueve galaxias (NGC 3031, 4594, 5194, 5457, 205, 221, 4374, 4486 y 1068),
código viejo contra nuevo, con todas las fuentes marcadas como nudo.

### Listones

| | Se exige | Hoy |
|---|---|---|
| I1 | falsos ≤ 0,10, con los siete campos juntos | sin medir en DR4 |
| I2 | recuperación ≥ 0,5 en cada planetaria con exceso ≥ 10, y al menos 4 juzgadas | sin medir en DR4 |
| V1 | luz de los 2″ centrales ≥ 0,95 en las siete y a los tres aumentos | falla en seis |
| V2 | mordida, a los tres aumentos, de como mucho la mitad de la de hoy a 100×: 0,245 en NGC 7662, 0,065 en 2392, 0,275 en 7009, 0,215 en 3242, 0,205 en 6210 y 0,180 en 6826; en NGC 6720, 0,040 | falla en seis |
| V3 | ningún píxel negro | falla en cinco |
| V4 | el error del relleno no sube más que su tolerancia en ninguna y baja más que ella en al menos cinco | falla: no baja |
| V5 | disco de NGC 6720 entre 0,66 y 1,36 a 100 y 200× | 0,53: falla |
| V6 | 0 píxeles distintos, y la misma lista para la capa de estrellas, en los diez objetos | — |
| V7 | 0 veredictos distintos entre imagen y capa, en las siete y a los tres aumentos | 0: pasa |

**Tolerancia de V4:** lo que cambia hoy el error entre los tres giros: 0,04 en NGC 7662, 0,02 en 2392, 0,08 en 7009, 0,02
en 6720, 0,06 en 3242, 0,01 en 6210 y 0,05 en 6826 (`docs/validacion/898/jueces_hoy.txt`).

**V2 no es el criterio del ticket.** «No muestran parcheado por dentro» solo se da por cumplido con mordida ≤ 0,05 en las
cinco que nombra. Entre 0,05 y V2, la regla puede ir a producción y ese criterio queda «parcial».

**Regla de parada.**

- Mientras el dueño no decida, sigue en producción el código de hoy.
- Si falla I1 o I2, la regla 3 (nudos) no va a producción y el corte no se reajusta. El resto se juzga sin ella con V1, V3,
  V4, V5, V6 y V7. V2 solo informa: sin marcas falla en cinco (`docs/validacion/898/azar.txt`), y el criterio del parcheado
  queda «no cumplido».
- Si falta alguno de los siete campos tras repetir, I1 no concluye y cuenta como fallo.
- Si falla uno de V1 a V5, tampoco se reajusta nada: las cifras van al dueño, que decide.
- Si falla V6 o V7, el código está mal y se arregla.
- El barrido del corte entre 0,05 y 0,3 que escribe `indicador` solo informa.

**Test que lo fija:** `scripts/test_planetarias_fuente_tenue.js`, con NGC 7662 a 200 mm y 40×.

## Resultado

Medido el 2026-12-31, después del commit del prerregistro y sin cambiar ni regla ni listones. 200 mm; las cifras son
iguales a 40, 100 y 200×.

**El indicador** (`docs/validacion/898/indicador.txt`):

- **I1 pasa:** 0 falsos de 1758 fuentes en los siete campos.
- **I2 pasa:** recuperación de 0,91 en NGC 7662, 0,54 en 2392, 0,79 en 7009, 0,79 en 3242, 0,73 en 6210 y 0,80 en 6826.
  NGC 6720 no se juzga: su exceso es de 3,75 fuentes y no tiene ningún nudo.
- **El corte de 0,1 casi no decide:** entre 0,05 y 0,3 cambian como mucho 4 nudos por objeto. Lo que separa es
  `astrometric_params = 3`.

- **NGC 3242, la duda del ticket:** a 25″ o menos del centro, DR3 tiene 1 fuente y DR4 tiene 514, 67 de ellas con G ≤ 20. El
  ticket contó en DR3. Las 34 a 144 del #857 salen iguales con DR4 y G ≤ 20 (`docs/validacion/898/ngc3242_dr3_dr4.txt`).

**La imagen**, con el código nuevo y, entre paréntesis, con el de hoy a 100× y las mismas estrellas
(`docs/validacion/898/jueces_nuevo.txt` y `jueces_viejo_misma_descarga.txt`). En negrita, lo que falla:

| | centro, 2″ (V1) | mordida (V2) | negros (V3) | error del relleno (V4) |
|---|---|---|---|---|
| NGC 7662 | 1,00 (0,96) | 0,04 (0,54) | 0 (0) | 0,11 (0,32) |
| NGC 2392 | **0,87** (0,73) | **0,07** (0,13) | 0 (41) | 0,29 (0,46) |
| NGC 7009 | 1,02 (0,18) | 0,12 (0,54) | 0 (148) | 0,35 (0,65) |
| NGC 6720 | 1,00 (0,91) | 0,02 (0,03) | 0 (0) | 0,06 (0,16) |
| NGC 3242 | 1,00 (1,00) | 0,12 (0,49) | 0 (1) | 0,15 (0,30) |
| NGC 6210 | **0,948** (0,02) | 0,16 (0,41) | **3** (267) | 0,55 (0,82) |
| NGC 6826 | 1,00 (0,47) | 0,02 (0,33) | 0 (16) | 0,11 (0,24) |

- **V5 pasa:** el disco de NGC 6720 queda en 1,13 a 100 y 200×.
- **V6 pasa:** 0 píxeles distintos y la misma lista de estrellas en NGC 6888 y en las nueve galaxias
  (`docs/validacion/898/identidad_nuevo.txt`).
- **V7 pasa a la letra, pero no ve un fallo:** hay 0 veredictos distintos entre imagen y capa, probando las fuentes una a una.
  Con todas a la vez, el disco de una débil borrada tapa nudos vecinos que el veredicto conserva (abajo).

**Por qué fallan V1, V2 y V3** (`docs/validacion/898/fallos.txt`; análisis posterior a los datos, no cambia nada):

- **V1:** donde PS1 trae dato, el centro se conserva exacto (1,000). En NGC 2392 y NGC 6210 los 2″ centrales vienen enteros
  sin dato: el juez compara ahí dos rellenos, no imagen contra imagen. El listón se juzga con tres decimales: 0,948 en
  NGC 6210, que `jueces_nuevo.txt` redondea a 0,95.
- **V1 dice poco también donde pasa:** en los 2″ centrales faltan 45 de 45 píxeles en NGC 6826, 41 de 45 en 7009 y 36 de 45
  en 3242. Solo NGC 7662 y NGC 6720 comparan imagen con imagen en todo el centro.
- **V2:** el fallo de NGC 2392 es real. Contando solo píxeles con dato sigue por encima del listón: 0,0672 contra 0,065.
- **V3:** los tres píxeles de NGC 6210 están entre 5,59 y 5,85″ del centro, fuera de los 4,00″ protegidos, sin dato en PS1 y
  bajo cuatro o cinco discos de fuentes borradas a la vez.

**Lo que V7 no ve** (`docs/validacion/898/fallos.txt`, segunda tabla; lo encontró la revisión del código). La regla solo
protege del disco de una vecina los 4,00″ centrales. A 100×, de los 301 nudos conservados a más de 4″:

- 246 tienen encima algún disco borrado: 148 pierden más del 10 % de su luz y 35, más de la mitad. NGC 2392 es la peor
  (mediana de 0,58).
- 45 no tienen ninguno y conservan su luz exacta (1,000): es el control nulo.
- 10 no se pueden juzgar, por no tener dato o por estar bajo el disco de una estrella de fuera.

La capa de estrellas tampoco pinta esos nudos, así que el criterio «ninguna fuente desaparece» queda **parcial**. El código
hace lo que dice la regla: el hueco es de la regla y de su juez, y por eso no se corrige aquí.

**Criterio del parcheado del ticket: no cumplido.** De las cinco planetarias que nombra, solo NGC 6826 baja de 0,05; NGC 2392
pasa de V2 y NGC 6210 tiene tres píxeles negros.

**Qué toca, según la regla de parada:** no se reajusta nada y decide el dueño. El código nuevo está en la rama del #898, sin
llegar a producción. Hay tres salidas:

1. Aceptarlo con los tres fallos y los nudos tapados: en las siete, ningún juez sale peor que con el código de hoy. Sería una
   decisión post hoc.
2. Dejar el código de hoy.
3. Otro prerregistro, con planetarias que no se hayan visto aquí, que fije el relleno de los píxeles sin dato, el radio que
   se protege alrededor de cada nudo (solo en planetarias: en galaxias rompería V6) y un juez con todas las fuentes a la vez.

El 2026-12-31 el dueño pidió la tercera. Es el ADR
`0076-preregistro-una-fuente-debil-que-no-destaca-sobre-la-planetaria-no-se-borra.md`, que en vez de proteger un radio borra
menos fuentes. El dueño lo aceptó ese mismo día, como excepción. De este ADR quedan en el código los 4,00″ centrales y el relleno hacia
dentro; la regla de los nudos se ha quitado.

**Código de hoy usado en la comparación:** `.tmp/ps1_viejo.js` sale de
`git show 7cfc2a36:resources/js/bitacora-ps1.js > .tmp/ps1_viejo.js` (sha256
`9692c0ac212b6f6c71176c4c1440314e148ea62e20d795a9d8ce480f4050a350`).

## Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado:** el código de hoy. V1 lo rechaza en seis planetarias (0,02 a 0,91), V2 en seis (0,13 a 1,00),
  V3 en cinco y V5 en NGC 6720 (0,53). V4 lo rechaza por construcción: contra sí mismo no baja. Lo que V1, V2 y V3 no
  rechazan es conservarlo todo (1,00, 0,00 y 0 negros); eso solo lo rechaza I1, con falsos de 1,00. Para el indicador, el caso malo es marcar al azar con la tasa de falsos: con 0,06 y
  un exceso de 10, I2 lo aprueba con probabilidad 0,00 (`docs/validacion/898/papel.txt`).
- **Potencia en todo el rango libre:** I2 aprueba en una planetaria con exceso 10 con probabilidad 0,37 si el indicador
  recupera el 40 %, 0,62 con el 50 %, 0,83 con el 60 % y 0,97 con el 73 % (lo menos visto en DR3). Con exceso 40, 0,13
  con el 40 % y 0,93 con el 60 %. Tabla completa en `docs/validacion/898/papel.txt`.
  V2, con el relleno nuevo y marcas puestas al azar, aprueba en las siete a la vez con probabilidad 0,00 si se reconoce el
  30 % o menos de las fuentes, 0,07 con el 50 %, 0,31 con el 60 %, 0,95 con el 73 % y 1,00 desde el 83 %
  (`docs/validacion/898/azar.txt`). Corregido el 2026-12-31, después de medir: el azar del arnés se repetía, y antes ponía 0,03, 0,39 y
  0,98. Ningún listón cambia. V5 suspende un relleno perfecto con probabilidad 2/12 = 0,17: el listón es el mínimo y
  el máximo de 11 sitios. La potencia de V4 no se conoce: medirla con el relleno nuevo sería ya juzgarlo.
- **Referencia no degenerada:** el exceso esperado, con las fuentes del repo, es de unos 30 a 143 en seis planetarias.
  NGC 6720 no se juzga en I2: 14 fuentes dentro contra 9,11 de campo. Si juzgan menos de 4, I2 no concluye y cuenta como
  fallo.
- **Grados de libertad:** ninguno ajustado a las medidas de DR4. El 4,00″ es el del ADR 0070, que no concluyó: lo aceptó el
  dueño, sin validar con galaxias nuevas. El 0,1 es el de `scripts/mezcla_gaia.js`. El 26″ sale de la muestra. El relleno
  no tiene parámetros. El 0,10 de I1 no es una predicción: es lo más que se acepta. En las seis pequeñas medidas deja 0,11 estrellas
  falsas por planetaria como mucho. No es un tope para las demás: en un borde de 26″ y el campo más denso de los que hay en
  el repo (NGC 6629) dejaría 9,50 (`docs/validacion/898/papel.txt`).
- **Forma y amplitud:** V1 y V2 se miden antes de anclar el parche al brillo del catálogo. Después del anclaje, la luz
  borrada se reparte por el objeto y tapa la pérdida.
- **Signo predicho:** el error del relleno baja, la mordida baja, los negros van a 0 y el disco de NGC 6720 se aclara.
- **Predicción:** falsos del 4 al 6 % y recuperación de 0,73 a 0,91, como en DR3. Con eso, V2 pasa y el criterio del
  parcheado queda «parcial»: en NGC 7662, 7009, 3242 y 6210 los discos débiles suman de 2,81 a 3,43 veces el área del
  objeto, y unos pocos nudos sin marcar ya muerden más de 0,05 (mediana de 0,12 a 0,18 con el 73 %; antes ponía
  0,11 a 0,17, corregido el 2026-12-31 por el azar repetido).
- **Alcance:** quedan dos leyes de relleno, una para planetarias y otra para el resto. El ticket pide decidir si el nuevo
  se extiende a las galaxias: aquí no, porque ninguna puede cambiar un píxel; se decide en el #918, abierto con sus medidas.
  Quedan también 33 planetarias sin regla de nudos. Ningún objeto
  que no sea planetaria tiene una dentro de su escena (5461 filas), así que el cambio no puede salir de ellas.
- **Controles del mismo régimen:** el campo de 120 a 300″ está en la misma zona del cielo y llega a la misma magnitud,
  pero no tiene nebulosa detrás. Una estrella débil sobre gas brillante puede salir peor retratada y pasar por nudo, y eso
  los controles no lo ven. Solo NGC 6720 da una pista: si salen bastantes más de 5 nudos de 14 fuentes, son estrellas.
  Se informa, sin listón. V1 mira 2″ y la central de NGC 6720 está a 2,33″: en ella V1 no comprueba que siga ahí.
- **Juez que no supone la constante:** el exceso no usa el corte. V1 sí es casi seguro por construcción (la regla protege
  4,00″ y el juez mira 2″): prueba el código, no la regla.
- **Control nulo medido:** V5 compara con el mismo disco girado cada 15° donde no pisa otra fuente: 0,66 a 1,36 en 11
  sitios (`docs/validacion/898/jueces_hoy.txt`). La mitad de fuera del disco da 4,96 con un nulo de 0,35 a 7,08: no
  distingue y no se juzga. V7: contra la lista pedida sin límite, el juez ve de 14 a 143 veredictos distintos. V6: el juez ve 134.587 píxeles distintos o más en cada objeto al mover el límite 3
  magnitudes (`docs/validacion/898/identidad_control.txt`).
- **Qué es posterior a los datos:**
  - El radio de 4,00″: ya se sabía que la central más lejana del centro del catálogo está a 2,33″ (NGC 6720).
  - El corte de 0,1 y la pareja de condiciones: el ticket ya los midió en DR3.
  - Los umbrales de I1 (0,10), I2 (0,5) y V1 (0,95), puestos conociendo DR3 y la tabla de hoy.
  - El límite de 26″: se puso después de ver los falsos de M27, en la primera revisión.
  - El «exceso ≥ 10» de I2: ya se sabía que NGC 6720 tiene 4,9.
  - Los listones V2, V4 y V5, puestos con las cifras de hoy delante. V2 era ≤ 0,05 en la primera versión; se cambió, antes
    de medir el indicador, al ver con marcas al azar que suspendía una regla que acertara lo previsto.
  - Mirar solo la mitad de dentro en V5: se eligió después de ver que la de fuera no distingue.

## Qué hace cada servidor de Gaia

**Retirado el 2027-01-01:** el proxy no pide la columna ni cambia su caché (ADR 0076). Lo que sigue describe lo que se escribió para
la regla de nudos.

`gaiadr4.gaia_source` tiene las dos columnas, `astrometric_params` e `ipd_gof_harmonic_amplitude`
([modelo de datos de DR4](https://gea.esac.esa.int/archive/documentation/GDR4/Gaia_archive/chap_datamodel/sec_dm_main_source_catalogue/ssec_dm_gaia_source.html)).

- **ESA, ARI y AIP** sirven esa tabla: se les piden las dos. Lo que contestó cada uno está en
  `docs/validacion/898/servidores.txt`: ESA confirma las dos; ARI y AIP no contestaron en seis intentos cada uno y quedan sin comprobar. Si a uno le
  faltara la columna, su consulta daría error y el proxy pasaría al servidor siguiente, como con cualquier otro fallo.
- **GAVO** (`gaia.dr4lite`) solo tiene `astrometric_params`: sus fuentes no son nudo, y no se le pide ninguna de las dos.
- **CDS** (DR3, provisional): no se le pide; sus fuentes no son nudo.

La caché del proxy no caduca, así que hay dos cambios:

- **Clave nueva:** si no, los campos ya guardados no tendrían nunca la columna.
- **Una respuesta de GAVO a la primera petición se guarda un día**, como ya se hace con las de CDS. También a la segunda, si
  a la primera no contestó nadie y no se sabe que el campo sea denso. Si no, un campo pedido
  con ESA y ARI caídas se quedaría sin nudos para siempre. No se hace con los campos densos, que GAVO sirve por trabajo
  asíncrono: volver a pedir cada día hasta 175.000 filas es demasiada carga, y se quedan sin nudos.

## Revisión del prerregistro

- **Primera versión, `e54666e`:** la revisó un subagente con contexto limpio. Doce huecos. Cuatro cambiaban la regla o los
  listones: la regla de nudos en planetarias grandes, la potencia de V2, las salidas sin decidir de la regla de parada y
  los bordes de los 4,00″. Los demás eran un juez que faltaba (V7), la tolerancia de V4, el azar de V5, el origen de los
  umbrales, el brazo B, lo posterior a los datos, criterios del ticket sin nombrar y cifras.
- **Segunda versión, `a3c641eb`:** los cierra. El mismo subagente la dio por lista para medir, con cinco huecos de texto o
  de fichero y ninguno en la regla. V4 había bajado de cinco planetarias a cuatro sin decirlo.
- **Esta versión** los cierra y devuelve V4 a cinco. La potencia de V2 (`docs/validacion/898/azar.txt`) se midió con el
  código nuevo antes de su commit (sha256 `797ac5bd1ce66c816ed9b09b9121f48469f17253a34761dbe9976f02ff51861e`). Repetida con
  `resources/js/bitacora-ps1.js`, sale lo mismo.
- **Qué se había visto al escribirla:** el indicador no se había consultado en DR4, ni se había mirado V4 ni V5 con el
  código nuevo. De ese código solo se había visto la mordida con marcas al azar. Una corrida de los jueces con el código
  nuevo y toda fuente marcada nudo se borró sin abrir.
