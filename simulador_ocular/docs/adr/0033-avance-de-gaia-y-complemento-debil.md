# 0033 — Avance de Gaia y complemento débil

Fecha: 2026-11-08 · Estado: aceptada · Deroga en parte: ADR 0014 · Enmendada por: [ADR 0014, enmienda #691](0014-adquisicion-gaia-por-regimen-de-densidad.md#enmienda-691-2026-12-04) (umbral de la pista: 175 000 / 1,1 = 159 090) · [enmienda #683](#enmienda-683-2026-12-06) (misma release)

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
cadenas (con y sin `desde`). Desaparece cuando la cadena pase a un proveedor DR4.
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
ellos. Si quedan menos de 10 celdas juzgadas, la medida es «no medible» y el umbral no cambia.

**Regla (AC 2).** Sobre las celdas juzgadas: si max(cociente) > 1,1 o min(cociente) < 0,86, se
propone U′ = ⌊175 000 / max(cociente)⌋ (la forma «techo / margen» de hoy, con el margen medido). Si no,
U se queda en 159 090. El lado alto manda porque cuesta más: un falso «denso» lleva a la cadena un
campo que la sonda traía (hasta ~8 min, #517); un falso «no denso» solo gasta una sonda (≤ 41 s) y
la salvaguarda de la cadena impide perder estrellas. Si solo dispara el lado bajo, U′ ≥ 159 090.

**Signo predicho (no compactos).** Campos del plano y extensos: cociente ≈ 1 (dentro de 0,86–1,1).
Cúmulos abiertos a 0,89° y 1° (M11, M7, M6, Pléyades): por debajo de 1 en G < 15 si el cúmulo es
más pequeño que su celda; M13 a 1° por debajo de 1 en 15 ≤ G < 18 (rama gigante y horizontal).

**Casos malos que la regla tiene que rechazar** (el script los calcula sobre las mismas celdas
juzgadas y falla si la regla no dispara):

1. Celdas enteras sin ponderar (lo que #517 descartó, ×1,3–18,7): previsión = suma del tramo de cada
   celda que toca el cono. Esperado: max ≫ 1,1.
2. Pista DR4 frente a real DR3 (el failover a GAVO): mismo cociente con `COUNT(*)` de
   `gaiadr3.gaia_source` en ESA. Esperado ~×1,15 (nota de proveedores §2, un campo): max > 1,1.

**AC 4: cruces solo por release.** Para cada cono, previsión con el Avance DR3 local (`n6/`) y con el
DR4 (`n6_dr4/`), desde 0, a mag 15; 15,5; … ; 20 (`GAIA_MAX_MAG`). Un cono cruza «solo por el cambio de
release» si a alguna de esas mag cumple prev_DR3 ≤ 159 090 < prev_DR4 (o al revés: prev_DR4 ≤ 159 090 <
prev_DR3). Se informan cuántos conos y a qué mag; no hay listón.
