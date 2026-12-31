# 0033 — Avance de Gaia y complemento débil

Fecha: 2026-11-08 · Estado: aceptada · Deroga en parte: ADR 0014 · Enmendada por: [ADR 0014, enmienda #691](0014-adquisicion-gaia-por-regimen-de-densidad.md#enmienda-691-2026-12-04) (umbral de la pista: 175 000 / 1,1 = 159 090) · [enmienda #683](#enmienda-683-2026-12-06) (misma release) · [enmienda #704](#enmienda-704-2026-12-11-el-umbral-de-la-pista-con-histogramas-dr4) (umbral medido con DR4: se queda) · [enmienda #747](#enmienda-747-2026-12-14-cota-por-source_id-sin-muestreo) (cota por `source_id` sin muestreo) · [enmienda #813](#enmienda-813-2026-12-20-umbral-de-la-pista-por-coste-de-la-sonda) (umbral por coste de la sonda: retirada sin correr, decide #526)

## Contexto

Al cerrar #429, el log del 24-10 al 07-11 enseña que la cola de las sondas (13-30 s) ya no
viene de proveedores colgados. Son respuestas 200 de GAVO que tardan en calcular, en campos
**no densos** y de 0,4 a 4,6 MB. El coste lo pone el cono, no las filas, así que ninguna
reordenación de consultas lo baja. En los campos densos, antes del primer 202 se pierden
~41 s (y hasta 150 s si CDS se cuelga) en una sonda y una segura síncronas que, según el
log, fallan 33 de cada 34 veces.

Medido en GAVO (`gaia.dr3lite`, 2026-11-08), Gaia DR3 hasta G < 15 son 36,9 M de filas,
~445 MB a 12 B por fila. Hay 4,5 GB libres en el servidor.

## Decisión

1. **Avance de Gaia.** Un subconjunto local de Gaia DR3 con G < 15, generado *offline* y
   guardado en ficheros estáticos, uno por celda HEALPix nested de nivel 6, fuera de la
   caché LRU. Cada fichero lleva en la cabecera el histograma de profundidad de su celda
   (recuentos por tramos de 0,5 mag hasta G 21) y después las filas.
2. **Pista de densidad.** El proxy suma los histogramas de las celdas que tocan el cono.
   Si las filas previstas del complemento pasan de 130 000 (el techo de 200 000 entre 1,5,
   porque las celdas cubren más área que el cono), va directo a la cadena asíncrona.
   _Revisado en #517: cada celda se pondera por su fracción dentro del cono y el umbral
   es 180 000 (ver Consecuencias)._ Una
   pista equivocada solo cuesta tiempo: si dice «no denso» y la sonda toca techo, el flujo
   del ADR 0014 sigue igual.
3. **Complemento débil.** Con `desde=15`, el proxy solo pide 15 ≤ G ≤ `mag`. El cliente une
   el Avance con el complemento y obtiene el **conjunto completo**, que es lo único que
   entra en `consultar()` y en la física. Sin `desde` vale el contrato de hoy, que sirve
   de respaldo cuando el Avance no carga.
4. **Campos densos.** El `TOP 40000` de la segura y de la cadena asíncrona se aplica al
   complemento: las estrellas individuales son el Avance más esas 40 000. El corte del velo
   lo sigue poniendo el `TOP` y nunca la frontera G = 15, que es un límite computacional.
5. **Pintado progresivo dentro de `vistaGaia`.** Hay un callback opcional
   `alAvance(r)`. La vista provisional es solo de estrellas, sin capa difusa, sin velo y
   sin `magLimite`, y lleva aviso. Es parcial y lo dice (ADR 0004). La promesa sigue
   significando «vista completa».

## Qué cambia del ADR 0014

Sigue en pie el régimen por volumen real: la sonda, el techo y la segura deciden. Lo que
cambia: (a) la posición del campo ya no se ignora, porque funciona como **pista**, nunca
como regla; (b) el proxy deja de traer el conjunto completo cuando el cliente tiene el
Avance.

## Opciones descartadas

- **Latitud galáctica como estimador.** Con la misma *b*, el polvo hace variar la densidad
  un orden de magnitud.
- **Avance que solo se sustituye** (el proxy sigue trayendo G < 15). Es más simple, pero
  el usuario eligió ahorrar tráfico: un 45 % de las filas en consultas a `mag` 16, un 9 %
  a `mag` 18 y un 2 % a `mag` 20.
- **Unir en el proxy.** El navegador seguiría bajando dos veces las estrellas brillantes.
- **Solo velo en los densos (sin `ORDER BY`).** Pondría el corte en G 15, un límite
  computacional usado como físico: en M6 con `mag` 17 convertiría en niebla estrellas que
  se ven resueltas.
- **Avance hasta G < 16 (~935 MB).** Duplica disco, subida y tamaño de celda, y en el
  plano galáctico obligaría a bajar a nivel 7 u 8.
- **Base local completa hasta `mag` 20.** Son más de mil millones de filas: no cabe.

## Consecuencias

- La clave de la caché incluye `desde`. Mientras convivan entradas viejas y nuevas, la
  caché (hoy al 99,4 %) se llenará más rápido.
- El render depende de dos fuentes. La frontera G = 15 tiene que ser la misma con
  `dr3lite` (GAVO) y con `I/355/gaiadr3` (CDS), sin duplicar ni perder estrellas.
- El estudio de celdas del ADR 0030 (dos ejes de Gaia, NO PASA) no se contradice: falló la adquisición
  **en frío y en tiempo de petición**. El Avance no adquiere nada en tiempo de petición,
  y el mismo informe E4 midió las celdas ya en caché en 17-203 ms.
- (#517) Con el Avance ya generado, sumar celdas **enteras** sobreestimaba entre ×1,3 y
  ×18,7 frente al cono real (no ×1,5), y la cadena asíncrona corta en el `TOP 40000`: un
  falso positivo convertía en velo estrellas que la sonda habría traído. Dos cambios:
  - **Salvaguarda en la cadena:** si su histograma queda por debajo del techo de la
    sonda, el paso de datos trae el campo entero (`TOP`/`MAXREC` = techo). La garantía
    «solo cuesta tiempo, nunca estrellas» ya no depende de lo bien que estime la pista.
  - **Previsión ponderada por área:** cada celda cuenta por la fracción de su área
    dentro del cono. Medido sobre G < 15 (18 conos de ≥ 2000 filas): ×0,86-1,04. Con eso
    el umbral del punto 2 pasa de techo / 1,5 (130 000) a techo / 1,1 (**180 000**). Se
    queda corta en cúmulos compactos con conos pequeños (M13 y M42 a 0,2°: ×0,2-0,25),
    lo que solo los manda a la sonda. Los tramos de G ≥ 15 no se pueden validar en local
    (no hay filas); se supone que G < 15 es el caso peor, porque las débiles se reparten
    más uniformes que las brillantes de un cúmulo.

## Enmienda #683 (2026-12-06)

Con el proxy en DR4 (ADR 0044, #681) el complemento débil sale de ESA en DR4 y el Avance seguía en
DR3. La frontera G = 15 solo parte bien una release: en otra, la misma estrella tiene otra posición
(sale dos veces) y otra G (una de G ≈ 15 cruza la frontera y falta).

1. **El Avance sigue a `GAIA_RELEASE`.** `gen_avance_gaia.py` lee `gaiadr4.gaia_source` en ESA, el
   único proveedor del failover con DR4 entero (medido el 2026-12-06: un lote de nivel 4 en 8,1 s y un
   histograma de nivel 2 en 7,9 s; ARI sin respuesta al lote en 13 min; el campo «polo»
   generado de verdad cuadra 386 = 386 con ESA: `../validacion/avance_dr4_683.txt`). `test_avance_gaia.py` falla si su
   release o su tabla no son las del proxy.
2. **El manifiesto dice su release** (`release`) y las celdas van en **otra ruta** (`n6_dr4/`): son
   inmutables un año en el navegador, así que una release nueva no puede reusar `n6/`.
3. **El cliente no junta releases distintas.** Si el `release` del complemento no es el del
   manifiesto (sin él, `dr3`), descarta el Avance y pide sin `desde`, como cuando cae una celda.
   Una respuesta sin `release` vale como hasta ahora.

Consecuencia: el proxy aún cae a DR3 (GAVO, y la cadena asíncrona de los campos densos vive en GAVO).
En esos casos la vista es correcta pero sin el ahorro del Avance, y en un campo denso se lanzan dos
cadenas (con y sin `desde`). Desaparece cuando la cadena pase a un proveedor DR4. _(Desde #870 GAVO sirve DR4: [ADR 0042](0042-ari-tercer-proveedor-de-la-sonda.md).)_
_Desde #703 la cadena va a ESA DR4 con cuenta ([ADR 0014, enmienda #703](0014-adquisicion-gaia-por-regimen-de-densidad.md#enmienda-703-2026-12-07)): queda solo cuando cae al relevo GAVO (M6 y M7 entre los campos de control; el núcleo de M13 sí sale en DR4)._

## Enmienda #704 (2026-12-11): el umbral de la pista con histogramas DR4

### Prerregistro (escrito antes de correr nada)

El margen 1,1 de `GAIA_PISTA_UMBRAL` (159 090 = 175 000 / 1,1) sale de 18 conos DR3 G < 15 de #517
(×0,86–1,04) que no se versionaron: no se pueden repetir. Con #683 los histogramas del Avance son DR4.
Se mide de nuevo, con la regla fijada aquí.

**Qué se mide.** Cociente previsión / real por cono y tramo. Previsión: `gaia_pista_prevision` del
proxy (sin copiarla) sobre las cabeceras DR4 del Avance de producción (`n6_dr4/`). Real: `COUNT(*)`
de `gaiadr4.gaia_source` en ESA, mismo cono, `phot_g_mean_mag` no nulo. Script y salida:
`scripts/spike_704_pista.php`, `../validacion/pista_dr4_704.txt`; las cuentas quedan en
`../validacion/pista_dr4_704/cuentas.json` y el script se repite sin red.

**Conos (24).** Sustituyen a los 18 perdidos de #517; centro (RA, Dec en grados) y radio fijados aquí:

| Cono | RA | Dec | Radios |
|---|---|---|---|
| Cygnus | 305,008 | 40,0 | 0,89° · 1,5° |
| Carina | 161,265 | −59,867 | 0,89° · 1,5° |
| Cas A | 350,85 | 58,815 | 0,6° · 0,89° |
| Doble cúmulo de Perseo | 34,75 | 57,13 | 1,5° |
| M11 | 282,77 | −6,27 | 0,89° · 1,5° |
| LMC | 80,894 | −69,756 | 0,89° |
| M24 | 274,2 | −18,55 | 0,89° |
| Ventana de Baade | 270,89 | −30,03 | 0,89° |
| Anticentro | 86,4 | 28,94 | 1,5° |
| Pléyades | 56,75 | 24,117 | 1,5° |
| M42 | 83,822 | −5,391 | 0,89° |
| Vela | 128,8 | −45,2 | 1,5° |
| Escudo | 279,0 | −8,0 | 0,89° |
| Polo norte galáctico | 192,859 | 27,128 | 1,5° |
| M7 | 268,447 | −34,841 | 0,2° · 1° |
| M6 | 265,083 | −32,253 | 0,2° · 1° |
| M13 | 250,423 | 36,461 | 0,2° · 1° |

**Tramos.** G < 15 y 15 ≤ G < 18. El ticket dice «≤ 18»; la pista cuenta por tramos de 0,5 mag
(`FLOOR(G·2)`, `gen_avance_gaia.py`), así que su borde es G < 18 y el `COUNT` usa el mismo.

**Alcance: compactos fuera del juicio.** Un cono es compacto si su radio es ≤ 0,25° (aquí, M7, M6 y
M13 a 0,2°). Una celda n6 mide ~0,92° de lado: la ponderación por área supone densidad uniforme
dentro de la celda y no ve un cúmulo más pequeño que ella. Se informan, no se juzgan. Signo
predicho: cociente < 1 en M13 y M6 a 0,2° (el cúmulo concentra estrellas en el cono, no en la celda).

**Celda juzgada.** Cono no compacto y `COUNT` real ≥ 2000 en ese tramo. Con menos, el cociente
depende de pocas estrellas en el borde. Las fracciones del cono salen de ~4000 puntos (error ~2 %,
`GAIA_PISTA_PUNTOS`); el histograma y el `COUNT` son del mismo catálogo, sin ruido de muestreo entre
ellos. La regla se aplica **por tramo**, y un tramo con menos de 5 celdas juzgadas es «no medible»
(no entra en la decisión). Si los dos tramos son no medibles, el umbral no cambia.

**Regla (AC 2).** En cada tramo medible:

- Si max(cociente) > 1,1: se propone U′ = ⌊175 000 / max⌋ (la forma «techo / margen» de hoy, con
  el margen medido). Con varios tramos que disparan, manda el max mayor.
- Si solo min(cociente) < 0,86: el umbral **no se mueve**; el ADR nombra los conos que bajan de
  0,86. Un falso «no denso» gasta una sonda y una segura (~41 s, hasta 150 s si CDS se cuelga:
  Contexto de este ADR; ~80 s si cae ARI, ADR 0042) y la salvaguarda de la cadena impide perder estrellas; un falso «denso» manda
  a la cadena, que dura minutos (ADR 0014, «Campos densos por TAP asíncrono»), un campo que la sonda
  traía. Por eso solo el lado alto mueve el umbral, y nunca por encima del techo (U′ ≤ 175 000).
- Si no: U se queda en 159 090.

**Signo predicho (no compactos).** Campos del plano y extensos: cociente ≈ 1 (dentro de 0,86–1,1).
Cúmulos abiertos a 0,89° y 1° (M11, M7, M6, Pléyades): por debajo de 1 en G < 15 si el cúmulo es
más pequeño que su celda; M13 a 1° por debajo de 1 en 15 ≤ G < 18 (rama gigante y horizontal). Así
que el lado bajo puede disparar por los cúmulos; por la regla, eso no mueve el umbral.

**Grados de libertad y forma.** No aplican: no se ajusta ningún parámetro y se mide una amplitud (un
cociente), no una forma.

**Casos malos que la regla tiene que rechazar** (el script los calcula sobre las mismas celdas
juzgadas, por tramo):

1. Lado alto: celdas enteras sin ponderar (lo que #517 descartó). Las celdas que tocan un cono
   cubren ~π(r + 0,65°)², ×3 a 0,89° y ×2 a 1,5°: max ≫ 1,1.
2. Lado bajo: pista que descarta las celdas parciales (solo cuenta las de fracción ≥ 0,99). A 0,89°
   casi todas son parciales: min ≪ 0,86.

Si alguno no dispara en un tramo medible, la regla no tiene potencia ahí: ese tramo se declara no
medible y no decide nada. Se exigen los dos a propósito, aunque el lado bajo no mueva U: una medida
que no ve un fallo grosero en un sentido no se usa para sostener el umbral en el otro. Si G < 15 queda
no medible (pocos conos con ≥ 2000 filas), la decisión descansa solo en 15 ≤ G < 18 y el ADR lo dice.

**Informativo, sin listón: pista DR4 frente a real DR3.** El script da también previsión DR4 /
`COUNT` DR3 por celda (r·f, con f = real DR4 / real DR3 medido, no supuesto). No es un caso malo
de esta regla: el ×1,15 de la nota de proveedores es del núcleo de M13, y en campos extensos f puede
quedar en pocos %, así que r·f puede no pasar de 1,1 (con r = 1,04 hace falta f > 1,058). El efecto
del failover lo cuantifica el AC 4.

**Alcance.** La medida cubre G < 18. La pista decide hasta `mag` 20 (`GAIA_MAX_MAG`), y G 18–20 es
donde DR4 añade más estrellas: la decisión no dice nada del cociente en G 18–20.

**AC 3.** Si se propone U′, va en una enmienda de este ADR, `GAIA_PISTA_UMBRAL` pasa a U′ y
`scripts/test_gaia_proxy.php` fija el valor nuevo. Si no, esta enmienda recoge la medida
(`../validacion/pista_dr4_704.txt`) que sostiene 159 090.

**AC 4: cruces solo por release.** Para cada cono, previsión con el Avance DR3 local (`n6/`, en `.gitignore`: `--bajar` copia
sus cabeceras a `../validacion/pista_dr4_704/avance_dr3/`) y con el DR4 (`n6_dr4/`), desde 0, a mag 15; 15,5; … ; 20 (`GAIA_MAX_MAG`). Un cono cruza «solo por el cambio de
release» si a alguna de esas mag cumple prev_DR3 ≤ 159 090 < prev_DR4 (o al revés: prev_DR4 ≤ 159 090 <
prev_DR3). Se informan cuántos conos y a qué mag; no hay listón. Si una previsión sale null (falta
una celda), el cono se informa «sin previsión» y no cuenta.

**Revisión del prerregistro.** Subagente con contexto limpio sobre `b389370` (10 huecos: caso malo
DR4/DR3 sin potencia, tope de U′ y lado bajo, mínimo por tramo, alcance G 18–20, AC 3, caso malo del
lado bajo, g.l. y forma, cifras de coste, previsión null en AC 4) y otra vez sobre `d8ed498` (AC 4 sin
repetir en otro clon, ~80 s del ADR 0042, exigencia de los dos casos malos). Todos cerrados antes de
correr la medida.

### Resultado (2026-12-11)

Cifras de `../validacion/pista_dr4_704.txt` (`php scripts/spike_704_pista.php`, sin red, desde
`../validacion/pista_dr4_704/`).

**Decisión (AC 2 y 3): el umbral se queda en 159 090.** Ningún tramo dispara:

| Tramo | Celdas juzgadas | max | min | Caso malo «enteras» (max) | Caso malo «parciales» (min) |
|---|---|---|---|---|---|
| G < 15 | 17 | 1,042 (Cygnus 0,89°) | 0,906 (M24) | 3,370, rechazado | 0,000, rechazado |
| 15 ≤ G < 18 | 21 | 1,085 (Escudo) | 0,897 (LMC) | 3,817, rechazado | 0,000, rechazado |

El margen al listón alto es 0,015 (Escudo), del orden del ~2 % de error de las fracciones del cono:
el 1,1 aguanta, pero justo. `scripts/test_gaia_proxy.php` no cambia.

**AC 4: 0 de 24 conos cruzan el umbral solo por la release**, a ninguna mag entre 15 y 20. La previsión
DR4 a mag 20 queda a ×0,998–1,006 de la DR3 en los campos del plano y extensos; donde DR4 añade
estrellas es en los campos con aglomeración: ventana de Baade ×1,388, M13 ×1,176 (1°) y ×1,226 (0,2°),
M42 ×1,101, M7 ×1,089–1,099. Esas cifras son de G 18–20, que esta medida no valida contra `COUNT`. El
×1,15 de la nota de proveedores (núcleo de M13) es de ese régimen, no del campo típico. Informativo
r·f (pista DR4 frente a real DR3): hasta 1,118 (M13 1°, 15 ≤ G < 18), por encima de 1,1; con el
failover a GAVO DR3, un campo así sobreestima más de lo que cubre el margen.

**Signos predichos que fallaron** (no cambian la decisión):

- M11 0,89° y M6 1° en G < 15 salen por encima de 1 (1,011 y 1,010), no por debajo; M13 1° en
  15 ≤ G < 18 da 1,002, no < 1. Las celdas n6 no recogen esos cúmulos como se esperaba.
- **M6 a 0,2°, 15 ≤ G < 18: 1,484.** Compacto, fuera del juicio, pero contradice la frase de #517 de
  que en conos compactos la pista «se queda corta y solo los manda a la sonda»: aquí sobreestima, el
  lado caro. Con 2704 filas reales no se acerca al umbral, pero el supuesto no es general.
- Lado bajo: LMC (0,897–0,913) y M24 (0,906–0,911) quedan por encima de 0,86, como se predijo para
  campos que no son compactos.

**Desviaciones del prerregistro (declaradas después de ver 3 celdas juzgadas).** El `COUNT` cambió de
método, no de definición: el síncrono y el asíncrono anónimo de ESA cortan a 60 s (HTTP 408, job
`ABORTED`), así que pasó al asíncrono con la cuenta de ESA (`esa_gaia.ini`), y se acotó por `source_id`
a las celdas que tocan el cono más 0,2° (sin acotar, Cygnus 1,5° en 15 ≤ G < 18 no acabó en 27 min;
acotado, 17 s). La igualdad con el método anterior se comprobó en un cono (Cygnus 0,89°, G < 15:
4419 = 4419). Si la cota perdiera filas, el `COUNT` bajaría y el cociente subiría, hacia el lado que
dispara; aun así no disparó. Órdenes y salidas de esas cifras: `../validacion/pista_dr4_704/metodo.txt`.
La cota tiene test sin red: `scripts/test_spike_704_pista.php` comprueba que toda celda de los 24 conos
cae dentro de sus rangos de `source_id`.

**Potencia del AC 4.** La pista solo se evalúa a `mag` múltiplo de 0,5 (`GAIA_QUANT_MAG`), así que la
rejilla de 15 a 20 cubre todas las peticiones posibles de esos 24 conos; y sin `desde`, porque con
releases distintas el cliente descarta el Avance (enmienda #683, punto 3). Pero ningún cono se eligió
cerca del umbral. Para otro campo, cruzar solo por la release exige que su previsión DR3 caiga entre
U / (DR4/DR3) y U: en los campos del plano y extensos (×1,002–1,006 a mag 20) es una franja de
0,2–0,6 % bajo 159 090; en los de aglomeración, ancha (M7 ×1,09: 8 %; M13 ×1,18: 15 %; Baade ×1,39:
28 %). El «0 de 24» no dice cuántos campos del cielo caen en esas franjas.

## Enmienda #747 (2026-12-14): cota por `source_id` sin muestreo

La cota por `source_id` de la medida #704 salía del muestreo de fracciones (~4000 puntos) con 0,2°
de margen: una celda que solo rozara el cono podía quedar fuera y el `COUNT` perder filas sin
avisar, sobre todo cerca de los polos o con radios grandes. Desde #747 `p704_rangos` recorre las
49 152 celdas n6 y guarda las de centro a ≤ radio + 0,954° del cono (el `max_pixrad` de HEALPix: una
celda que corta el disco tiene ahí su centro). No cambia ninguna regla ni umbral. La cota nueva
contiene a la de 0,2° en los 24 conos y el `CONTAINS` sigue decidiendo, así que las cuentas de #704
valen sin repetirlas. Cuesta más celdas (Cygnus 1,5°: de 18 a 23); el tiempo en ESA con la cota
nueva no está medido. Test sin red: `scripts/test_spike_704_pista.php` (ida y vuelta de las 49 152
celdas, `max_pixrad` contra ~485 000 puntos, y conos polares, de 5° y en RA 0/360 contra un
muestreo denso).

## Enmienda #813 (2026-12-20): umbral de la pista por coste de la sonda

**Retirada el 2026-12-31 sin correr nada. El umbral se decide en #526, con el log de producción.** La
medida pedía ARI y ESA sanos durante unas 4 horas: ARI no contestó en ninguna comprobación del 20 al 31
de diciembre ([medidas](../validacion/primer_aviso_813.txt), anexos B y C), y ESA contestó 187 de 453
consultas los días 29 y 30
([ADR 0042](0042-ari-tercer-proveedor-de-la-sonda.md)). Además, #870 dejó viejas dos premisas del
prerregistro: GAVO ya sirve DR4, así que ni el proveedor dice la release ni la cadena acaba en DR3; y ARI
deja la sonda durante 6 h cuando agota sus 40 s. Siguen en vigor `GAIA_PISTA_UMBRAL` = 159 090 y su test
guardián (`scripts/test_gaia_regimen.php`, sección 1b: suelo de 24 000 y corte estricto). Lo que sigue
queda como registro: quien recupere esta medida, escribe antes otro prerregistro.

**Por qué.** M6 (pista ~71 000, bajo 159 090) recibe su primer 202 a los 130-146 s en producción, porque
la vía síncrona agota todos los plazos: ARI 40 s, ESA 40 s, GAVO 24-34 s en la sonda y 24-32 s en la
segura (`../validacion/primer_aviso_813.txt` §1-§3). El umbral de hoy mide filas contra el techo
(175 000 / 1,1); lo que decide la espera es si la sonda termina. #526 (abierto) pedía lo mismo con dos
semanas de log; aquí se mide directo, porque el log de producción no se lee desde fuera y solo guarda
la clave del cono (#526 AC 0), y porque el log de hoy está sesgado: ARI lleva caído todo el día.
Esta enmienda es la opción B de #813 y el AC 3-4 de #526 con predictor `prevision` (opción 1).

### Prerregistro (escrito antes de correr nada)

**Qué cambia si pasa.** Una sola constante: `GAIA_PISTA_UMBRAL` pasa de 159 090 a U₂ < 159 090. El
predictor sigue siendo `prevision` (G ≤ `mag`, desde `desde`, histograma del Avance), el de hoy. No se
añade un segundo umbral: con el mismo predictor, el de 159 090 quedaría muerto. `prevision_cono`
(G ≤ 21) queda como informativo: cambiar de predictor es otra regla y no se juzga aquí.

**Métrica.** Por cono se corre solo la sonda, con la función del proxy (`gaia_fetch_urls(..., 'sonda',
true)`): plazos ARI 40 s, ESA 40 s, GAVO 55 s, CDS 55 s; tras un 500 «timed out» de GAVO, CDS no se
pide (`gaia_tras_plazo`); si GAVO da http 0, sí. Se anota el tiempo, el proveedor, la release y las
filas. Un cono es **perjudicable** si la sonda lo sirve sin truncar (filas < 175 000, como
`gaia_truncada` en `gaia_fetch`) y además lo sirve ARI o ESA (DR4) o tarda ≤ 86 s (lo que tarda la
cadena hasta el 200 en M7: 82-86 s, `../validacion/primer_aviso_813.txt` §1; el corte alto es el lado
conservador). Con B, ese
cono pasaría a 202 + cadena, que en un mal día de AIP acaba en DR3 (9 de 9 cadenas,
`../validacion/cadena_aip_726.txt`): es el caso malo de #813. Un cono que la sonda sirve tarde por GAVO
o CDS (DR3, hasta 40 + 40 + 55 + 55 = 190 s) o que no sirve (va a la segura, que puede servir DR3
truncado, o a la cadena) no es perjudicable: con B llega antes a la cadena, que da DR4 o, en el peor
caso, la misma DR3. Ese «antes» no se mide aquí.

**Puerta de salud (al empezar y al terminar).** `SELECT TOP 1 ra FROM gaiadr4.gaia_source` en el TAP
síncrono de ARI y de ESA, cada uno 200 con una fila en ≤ 10 s (elección: el TOP 1 de ESA tardó 4,2 s el
2026-12-20, `../validacion/primer_aviso_813.txt`). Si falla al empezar, no se corre. Si falla al
terminar, la tirada no vale. Hoy (2026-12-20 19:38) ARI no contesta: la tirada no se corre hoy.

**Control positivo intercalado.** Antes del cono 1, cada 10 conos y al final (9 pasadas), un cono en frío
distinto cada vez: los 9 de la rejilla con pista más cercana a 15 000 (fuera de la muestra), en orden de
cercanía, cada uno una sola vez para que la caché del TAP no lo caliente. Tiene que servirlo ARI o ESA.
Si falla una vez, la tirada no vale: la salud se ha caído a mitad, o el TOP 1 no representa una consulta
real.

**Conos.** Elegidos por el script, no a mano: rejilla galáctica l = 0°, 5°, …, 355° × b = −8°, −4°,
−2°, 0°, 2°, 4°, 8°, con rad 0,5°, mag 19,5 y desde 15 (la petición de la línea base). Fuera los que
caen a < 2° de M6, M7 y M13 (ya vistos en #813). Se calcula la pista de cada uno (sin red) y quedan los
de 20 000 ≤ pista < 159 090. Se toman 80: para i = 0…79, el candidato aún no elegido con log(pista) más
cercano a log 20 000 + (log 159 090 − log 20 000)·(i + 0,5)/80. Si hay menos de 80 candidatos, la
tirada no decide. Se miden en orden aleatorio (`mt_srand(813)` y `shuffle`), para que una deriva de
carga a lo largo de la tarde no se confunda con la pista. Script: `scripts/medir_sonda_813.php`.
La salida del script se redirige entera a `sonda_pista_813` (fichero de texto en `docs/validacion/`, se
crea al correr); el script imprime la orden exacta, el commit, la puerta de salud y un solo veredicto
final. Duración: hasta ~4 h en el peor caso (80 × 190 s más controles y frontera); por eso la puerta se
mira también al terminar.

**Rejilla de la regla.** Los candidatos a U₂ son las pistas medidas: paso ln(159 090/20 000)/79 =
2,6 % de pista.

**Regla.**
1. P* = mayor pista de un cono perjudicable de la muestra. Si no hay ninguno, la tirada no vale (con
   M13 servido por ESA en 13 s, cero perjudicables indica salud rota).
2. **Confirmación de la frontera.** El cono P* y los 3 conos medidos inmediatamente por encima se
   miden 2 veces más, al final. Si cualquiera de los 3 sale perjudicable en alguna repetición, pasa a
   ser P* (y se repite este paso con sus 3 siguientes). Si P* no sale perjudicable en ninguna de sus
   2 repeticiones, se anota pero P* no baja (el lado conservador). Una caché caliente en el TAP sesga
   las repeticiones hacia «servido», también hacia el lado conservador.
3. U₂ = max(24 000, 1,1 · P*), redondeado a millar hacia arriba. El 1,1 cubre el hueco de la muestra
   entre P* y el siguiente cono (~4 pasos de la rejilla). El suelo 24 000 = 1,1 × 21 641, la pista de
   M13, el caso malo conocido (ESA lo sirve en DR4 en 13 s).
4. **Potencia.** Hacen falta ≥ 36 conos medidos con U₂ ≤ pista < 159 090 (todos no perjudicables, por
   construcción). #526 AC 3 fija el punto de equilibrio: saltar la sonda compensa si falla en más del
   ~92 % de la franja. Si la tasa real de perjudicables en la franja fuera del 8 %, ver 0 de 36 pasa con
   p = 0,92³⁶ = 0,05. Con 80 conos al 2,6 %, eso exige U₂ ≲ 159 090 · e^(−36 · 0,026) ≈ 62 000, es
   decir P* ≲ 56 000. Rango libre de U₂: de 24 000 a ~62 000.
5. B pasa si se cumplen 1, 2 y 4, y además U₂ < 70 000 (bajo la pista de M6, 70 984; cubre una
   muestra que no salga uniforme en log). Entonces `GAIA_PISTA_UMBRAL = U₂`.
6. B se rechaza si no se cumple 4 o U₂ ≥ 70 000 (P* demasiado alto o perjudicables y no perjudicables
   solapados hasta cerca del umbral de hoy). Entonces se va a la opción C de #813 (tope de tiempo a la vía
   síncrona), con su propia enmienda y prerregistro.

**Tiradas que no valen.** Una tirada que no vale (puerta de salud, control positivo, cero perjudicables
o menos de 80 candidatos) se descarta entera: no se mezclan conos de días distintos. La primera tirada
válida decide; si rechaza B, no se repite para buscar otro resultado.

**Signo predicho.** La fracción de perjudicables baja al subir la pista, y P* cae entre la pista de M13
(21 641, servida por ESA en 13 s) y la de M6 (70 984-71 338, no la sirve nadie el 2026-12-20). Si
P* > 56 000, la regla 4 ya rechaza B. Si hay perjudicables por encima de 100 000 y no servidos por
debajo de 30 000 a la vez, la pista no ordena el coste: B se rechaza aunque la regla dé un U₂.

**#813 AC 5.** Con B aceptado, U₂ < 70 000 < 70 984 (la pista de M6), así que M6 va directo a la cadena
y su primer 202 sale en ~3 s (como M7, `../validacion/primer_aviso_813.txt` §1). Si B se rechaza, el
AC 5 queda para la opción C.

**Grados de libertad.** Uno (U₂), fijado por la regla. El suelo, el margen 1,1, el mínimo de 36, la
rejilla, la semilla y el filtro de conos se fijan aquí, antes de ver datos.

**Forma frente a amplitud.** No aplica: la regla es un corte en una variable, no una curva.

**Control nulo y del mismo régimen.** El control positivo intercalado (salud durante la tirada) y la
confirmación de la frontera (regla 2: la medida se repite donde movería U₂). Cada cambio de servido a
no servido, o al revés, en las repeticiones se anota.

**Alcance.** Solo rad 0,5°, mag 19,5 y desde 15, un solo día con la puerta de salud verde. El umbral se
aplica a todas las peticiones, y con otro radio o magnitud el mismo número de filas previstas puede
costar distinto: deuda en #817 (medir rad 1°, mag 20 y sin desde).

**Contexto, no cifra de la regla.** #526 cuenta 13 de 17 campos del plano con la sonda de GAVO fallida,
con previsiones de 29 000 a 186 000 (texto de #517, sin fichero versionado).

**Informativo, sin listón.** `prevision_cono` de cada cono, el proveedor que sirve, y el tiempo
esperado al primer dato por franja con la fórmula de #526 AC 3.

**Test guardián (#813 AC 6).** En `scripts/test_gaia_regimen.php`: la pista de M13 (21 641) va a la
sonda, U₂ va a la sonda (el corte es `>` estricto, `gaia_pista_densa`)
y U₂ + 1 crea la cadena sin ninguna sonda (ya en el test, secciones 1 y 1b). Al adoptar U₂ se añaden la
pista de M6 (70 984) → cadena y `GAIA_PISTA_UMBRAL < 70 000` (regla 5). La rejilla da 325 candidatos entre 20 000 y 159 090
(`php scripts/medir_sonda_813.php <dir_avance> --solo-conos`, 2026-12-20), así que la muestra de 80 cabe.
