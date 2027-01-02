# Nudos y relleno en planetarias: ¿qué dicen las fuentes para el #898?

> **Histórico.** Escrito sobre la regla de nudos del ADR 0075, ya retirada. La vigente está en el
> [ADR 0076](../adr/0076-preregistro-una-fuente-debil-que-no-destaca-sobre-la-planetaria-no-se-borra.md).

**Pregunta.** El simulador pinta las planetarias con Pan-STARRS 1 (PS1), banda g. Dentro de la nebulosa tapa con un disco cada
fuente de Gaia DR4 que el telescopio no alcanza y rellena el hueco. Fallan dos criterios del ticket #898 ([ADR
0075](../adr/0075-preregistro-la-central-y-los-nudos-de-una-planetaria-no-se-borran.md)):

- **Criterio 1, «ninguna fuente desaparece».** El disco de una vecina tapa nudos que la regla conserva.
- **Criterio 2, «sin parcheado ni píxeles negros».** La mordida pasa de 0,05 en cuatro objetos y quedan 3 píxeles negros en NGC
  6210.

## 1. Respuesta corta

| Criterio | Opción con más apoyo | Número libre | Qué la haría fallar |
| --- | --- | --- | --- |
| 1 y 2 | Tapar solo donde la estrella pone más de una fracción `f` de la luz **local** | `f` | Nebulosa débil, halo, huecos oscuros del anillo, nudo más brillante en g que en G |
| 2, relleno | Con discos pequeños, el relleno importa poco. Si quedan grandes, la biarmónica pierde menos | Ancho del anillo de apoyo | Ruido, huecos grandes, bordes bruscos |
| 2, negros | No poner discos sobre el centro sin dato ni su borde | Ancho de ese borde | Un hueco mayor que los vistos. No probado con el código de la casa |
| 1, nudo o estrella | Con el umbral local deja de hacer falta. Como refuerzo, sumar la asimetría a `astrometric_params = 3` | El corte de asimetría | Una estrella real sobre gas brillante que salga asimétrica |

- **El disco de hoy mide lo que no toca.** Su radio depende del fondo del cielo (magnitud 22), no de la nebulosa. Sobre las seis
  brillantes, 136 de 145 discos entre 4 y 10″ quitan un bulto de menos del 5 % de la luz local (cálculo propio, apartado 7). A
  cambio borran decenas de píxeles.
- **La idea del umbral está publicada; el umbral local, no.** Leroy y otros (2019) predicen la imagen de todas las estrellas y
  tapan donde pasa de un umbral. El suyo se mide contra el ruido. Cambiarlo por la luz local es una **deducción** mía.
- **La evidencia no elige entre umbral local y resta del perfil.** PS1 resta perfiles; en nebulosas esa resta tiene un fallo
  publicado: deja los filamentos «mordidos» (Meisner y Finkbeiner 2014).
- **Ninguna otra imagen sustituye a PS1 g en los cinco centros sin dato.** Las bandas z e y traen dato, pero miden otra luz.
  Hubble también lo trae, con otros filtros.
- **Gaia DR4 no tiene una columna que diga «nudo de nebulosa».** Tampoco marca esos nudos como espurios.

- **Probado con el código de la casa, después de ver los datos** (apartado 8): con `f` = 0,1 no queda ningún nudo tapado, ni
  mordida, ni píxel negro en las seis pequeñas. Orienta; no valida.

**Lo que no contesta ninguna fuente leída:** qué `f` deja de verse en el ocular (el apartado 8 lo estima con la ley de contraste de
la casa); cuánto yerra un relleno sobre una planetaria brillante.

Las citas en inglés entre «» son literales. **Deducción** marca lo que concluyo yo. **Cálculo propio** remite al apartado 7.
**Casa** marca algo del repo.

## 2. Fuentes

| Fuente | Qué aporta | Dónde |
| --- | --- | --- |
| [van Dokkum y Pasha 2023](https://arxiv.org/abs/2312.03064), maskfill | Relleno, errores y límites | §2.2, §3, §4.3, §5, §6 |
| [Código de maskfill 1.1.1](https://github.com/dokkum/maskfill), commit `ceaae14` | Qué hace con los píxeles sin dato | `maskfill/maskfill.py` |
| [Popowicz y Smolka 2015](https://arxiv.org/abs/1608.02700) y [Popowicz y otros 2013](https://arxiv.org/abs/1309.4224) | Error de varias interpolaciones: fondo rugoso y un solo píxel | «Background estimation comparison», «Results»; «Verification» |
| [Saydjari y Finkbeiner 2022](https://arxiv.org/abs/2201.07246), LPI | Relleno por regresión en nebulosas | §2.3, §3.2, §5.2 |
| [Meisner y Finkbeiner 2014](https://arxiv.org/abs/1312.0947), WISE 12 µm | Restar estrellas sobre filamentos | §3.1, §3.2 |
| [Leroy y otros 2019](https://arxiv.org/abs/1910.13470), z0MGS | Máscara por brillo previsto | §4.4 |
| [Coupon y otros 2018](https://arxiv.org/abs/1705.00622), HSC-SSP | Radio de máscara según magnitud | §4.2 |
| [Jarrett y otros 2019](https://arxiv.org/abs/1910.11793), WISE | Resta y máscara en galaxias grandes | §2.4 |
| [Magnier y otros 2020](https://arxiv.org/abs/1612.05244), PS1 | Perfil de la estrella en PS1 | §4.5.1, §4.6 |
| [Waters y otros 2020](https://arxiv.org/abs/1612.05245), PS1 | Saturación, máscaras y apilado | §3.6.2, §6 |
| [Chambers y otros 2016](https://arxiv.org/abs/1612.05560), PS1 | FWHM y límite brillante por banda | «3π Survey Characteristics» |
| [Columnas del apilado de PS1 DR2](https://catalogs.mast.stsci.edu/api/v0.1/panstarrs/dr2/stack/metadata.json) | FWHM y forma del perfil por fuente | `gpsfMajorFWHM`, `gpsfCore` |
| Gaia DR4: [`gaia_source`](https://gea.esac.esa.int/archive/documentation/GDR4/Gaia_archive/chap_datamodel/sec_dm_main_source_catalogue/ssec_dm_gaia_source.html) y [`all_source_astrometry`](https://gea.esac.esa.int/archive/documentation/GDR4/Gaia_archive/chap_datamodel/sec_dm_all--source_catalogues/ssec_dm_all_source_astrometry.html) | Definición de cada columna | `ipd_*`, `spurious_class`, `sea_*` |
| [Gaia DR4, SEAPipe](https://gea.esac.esa.int/archive/documentation/GDR4/Data_processing/chap_seapipe/sec_sea_summary/) | Prueba de fuente extensa | §7.1 |
| [Lindegren y otros 2021](https://arxiv.org/abs/2012.03380), EDR3 | Valores típicos de cada estadística | «Goodness-of-fit statistics» |
| [Riello y otros 2021](https://arxiv.org/abs/2012.01916), EDR3 | Exceso de BP y RP | «BP and RP flux excess» |
| [Rybizki y otros 2022](https://arxiv.org/abs/2101.11641), EDR3 | Clasificador de astrometría falsa | Resumen, «Training features» |

Se leyó el apartado citado de cada una. **No abiertos, y no se usan para concluir:** Harrison y otros 2023 y 2026 (método de SEAPipe). El texto de Popowicz y Smolka se
leyó en arXiv: la revista contestó 403.

## 3. Quitar una fuente pegada a otra que se queda (A)

| Método | Quién | Qué error deja |
| --- | --- | --- |
| Radio fijo según magnitud | HSC: `r = 694,7·exp(−G/4,04)`″ para G ≥ 9 | Se ajustó con la cuenta de fuentes en el cielo, no sobre un objeto. La versión anterior tapaba cerca del 9 % de las galaxias brillantes |
| Brillo previsto contra un umbral | z0MGS: suma las estrellas con su perfil y tapa lo que pasa de ~10 veces el ruido | Depende poco de acertar la magnitud, porque tapa y no resta |
| Resta del perfil | PS1, WISE. Jarrett: resta en débiles; máscara y relleno en brillantes | Supone fuente puntual y cielo ya restado. Los casos difíciles, a mano |

- **La resta sobre gas tiene un fallo conocido.** En WISE, las fuentes débiles siguen los filamentos. Si se restan todas, los
  filamentos «take on a distinctly “chewed up” appearance» ([§3.1](https://arxiv.org/abs/1312.0947)). Es el mismo defecto que el
  #898.
- **PS1 resuelve los solapes ajustando a la vez**, no con prioridad: «A single linear fit is used to simultaneously measure all
  source fluxes». Pero «this measurement assumes the local sky is zero» ([§4.6.2](https://arxiv.org/abs/1612.05244)). Dentro de
  una planetaria eso no se cumple (**Deducción**).
- **Prioridad entre máscaras: ninguna fuente leída la publica.** Lo más parecido es una zona exenta: z0MGS no tapa a menos de 3″
  del centro, «because these often turned out to be nuclear features». Es como los 4″ de la casa. Un radio protegido alrededor de
  cada nudo no tiene precedente aquí.

### Cuánta luz pone una fuente débil en PS1

Hay perfil publicado: `I = I₀ / (1 + κ r² + r^3,33)`, que PS1 eligió «by experimentation»
([§4.5.1](https://arxiv.org/abs/1612.05244)). La FWHM mediana por exposición es 1,47″ en g, 1,31″ en r, 1,19″ en i, 1,14″ en z y
1,09″ en y ([Chambers](https://arxiv.org/abs/1612.05560)). El catálogo del apilado da además FWHM y κ de cada fuente. Con ellos,
en los siete campos (cálculo propio):

| Distancia | Luz que queda fuera | Brillo superficial de una fuente de magnitud m |
| --- | --- | --- |
| 1″ | 0,37 a 0,43 | m + 2,8 a 3,0 mag/″² |
| 2″ | 0,16 a 0,19 | m + 5,0 a 5,2 |
| 3″ | 0,09 a 0,11 | m + 6,4 a 6,7 |

La FWHM mediana del apilado en g va de 0,99 a 1,29″: el `seeingAs` de 1,1″ de la casa es correcto. Lo que no encaja es
`mascaraMagRef = 22`, que es el cielo (`ps1RadioMascaraAs`, `resources/js/bitacora-ps1.js:488`).

Parte de la luz local que pone una fuente **en su propio centro**, con g ≈ G (cálculo propio):

| Objeto | Nebulosa a 4-9″, mag/″² | G 17 | G 18 | G 19 | G 20 |
| --- | --- | --- | --- | --- | --- |
| NGC 7009, NGC 3242 y NGC 7662 | 14,6, 15,0 y 15,2 | 5, 6 y 7 % | 2, 3 y 3 % | 1 % | 0 % |
| NGC 6826 | 15,6 | 12 % | 5 % | 2 % | 1 % |
| NGC 2392 y NGC 6210 | 16,2 | 25 % | 10 % | 4 % | 2 % |
| NGC 6720 | 18,6 | 169 % | 67 % | 27 % | 11 % |
| *Radio del disco de hoy* | | | *3,8″* | *2,8″* | *2,0″* |

**Deducción.** En las seis brillantes, el disco de una G 18 a 20 quita un bulto del 10 % o menos y puede causar pérdidas mayores
del 20 %. En NGC 6720 sí hace falta: ahí una G 19 pone el 27 %. Un radio que dependa de la luz local distingue los dos casos; uno
que dependa solo de G, no.

Con ese umbral quedarían, de 145 discos entre 4 y 10″: 9 con `f` = 5 %, 2 con 10 % y 1 con 20 %. Si se compara con la zona más
floja del anillo, 19, 6 y 3. Entre 10 y 19″, ya en el halo de algunas, 10, 5 y 4 de 131.

**De dónde sacar `f`.** Ninguna fuente lo da para este caso. **Casa:** hay un contraste mínimo del ojo ([Wyszecki y
Stiles](wyszecki-stiles-1982.md): de 9,7 % a 0,02 cd/m² a 1,5 % a 29 cd/m²). Es para dos mitades de un campo, no para un bulto de
1″, así que solo orienta.

## 4. Rellenar (B)

### 4.1 Qué dice maskfill

- **Máscaras solapadas.** «The filled images are very similar to the original images, even in cases where several masks intersect»
  (§4.3). No da cifra para el solape. En el código la unión es una sola zona: no hay orden entre máscaras.
- **Máscara grande frente a la estructura.** «The reliability of the reconstruction depends on the likelihood of encountering
  features that do not extend beyond the mask boundaries». En las grandes, «the whole point is not to match reality» (§6).
- **Píxel sin vecino conocido.** Espera a la pasada siguiente. Todo píxel sin dato entra en la misma cola, esté o no en la máscara
  (`while np.isnan(output).any()`).
- **Su prueba no cubre este caso.** El error se midió en una zona tranquila de las afueras de M51 (§5), no sobre gas brillante con
  pendiente fuerte.

**La copia de la casa se aparta en dos cosas** (`ps1RellenoHaciaDentro`, `resources/js/bitacora-ps1.js:776`):
1. Los píxeles sin dato del centro protegido no entran en la cola. Se rellenan después, con otra función. Meterlos no bastaría: el
   borde brillante seguiría borrado (**Deducción**).
2. Con un número par de vecinos coge el valor alto. El original promedia los dos del medio.

### 4.2 Alternativas con error medido

| Prueba | Biarmónica | maskfill o mediana | Lineal | Vecino |
| --- | --- | --- | --- | --- |
| maskfill §5, estrella tapada en M51 (RMSE) | 3,28 | **3,08** | 3,44 | 3,82 |
| maskfill §5, máscara grande | 13,7 | 9,97 | **9,47** | 13,2 |
| maskfill §5, máscara grande con ruido | 2,60 | **1,10** | — | — |
| Popowicz y Smolka, fondo rugoso simulado (RMSE medio) | **272** | 403 (mediana 5 × 5) | 276 | 312 |
| Popowicz 2013, un píxel (error relativo) | **0,063** | — | 0,125 | — |

**Las fuentes no coinciden.** La biarmónica gana con huecos chicos y fondo suave. Pierde con huecos grandes o con ruido. La
regresión LPI se probó en una nebulosa real y también se queda corta: entre dos núcleos da «a much lower intensity» que la
verdadera ([§3.2](https://arxiv.org/abs/2201.07246)). Además pide una covarianza grande.

En estas siete nebulosas, con discos puestos al azar entre 4 y 9″ (cálculo propio; el original puede llevar estrellas o nudos
dentro). Cada celda: píxeles tapados que pierden más del 20 %, y error mediano.

| Radio | maskfill | Biarmónica |
| --- | --- | --- |
| 1,1″ | 0,01 y 0,06 | 0,00 y 0,02 |
| 2,0″ | 0,09 y 0,10 | 0,03 y 0,05 |
| 2,8″ | 0,17 y 0,13 | 0,07 y 0,08 |
| 3,8″ | 0,24 y 0,11 | 0,07 y 0,06 |

- **Encoger el disco ayuda más que cambiar de relleno.** maskfill pasa de 0,24 a 0,01 al bajar de 3,8″ a 1,1″.
- **La biarmónica no gana siempre.** En NGC 6720 pierde con discos de 2,8″ o más; en NGC 6210 empatan. Los de 3,8″ no incluyen NGC
  6210: allí no cabía ninguno sin tocar el hueco.
- **Cabe en JavaScript nativo:** un sistema lineal con los píxeles del anillo (fórmula en [Popowicz
  2013](https://arxiv.org/abs/1309.4224)). Con discos solapados el sistema crece (**Deducción**).

## 5. Píxeles sin dato en PS1 (C)

### 5.1 Por qué faltan

**Por saturación.** PS1 enmascara los núcleos saturados ([§3.6.2](https://arxiv.org/abs/1612.05245)). Al apilar, los píxeles
enmascarados quedan «excluded from consideration». Si no hay «valid inputs», se marca el bit BLANK (§6). Los ficheros de máscara y
de número de exposiciones lo confirman en g (cálculo propio): en los cinco centros la mediana de exposiciones útiles es 0 y casi
todo píxel vacío lleva el bit SAT. NGC 3242 es la excepción parcial: SAT en 0,52 y vacío en 0,81.

| Sin dato a ≤ 2″ del centro | g | r | i | z | y |
| --- | --- | --- | --- | --- | --- |
| NGC 2392 | 0,99 | 1,00 | 1,00 | 0 | 0 |
| NGC 7009 | 0,88 | 0 | 0 | 0 | 0 |
| NGC 3242 | 0,81 | 0,41 | 0 | 0 | 0 |
| NGC 6210 | 1,00 | 0,96 | 0,42 | 0 | 0 |
| NGC 6826 | 1,00 | 1,00 | 0,64 | 0 | 0 |
| NGC 7662 y NGC 6720 | 0 | 0 | 0 | 0 | 0 |

### 5.2 Otras imágenes

| Imagen | Escala servida | ¿Trae el centro? | Licencia | Servicio |
| --- | --- | --- | --- | --- |
| PS1 z, y | 0,25″/px | Sí en las siete. En NGC 6826, z tiene una sola exposición | [MAST](https://archive.stsci.edu/publishing/data-use): la mayoría, CC0; no vi una línea propia de PS1 | STScI; HiPS del CDS |
| DSS2 azul y roja | 0,80″/px | Dato en las siete, pero plano en las seis brillantes: placa saturada (**Deducción**) | [CC BY-NC-SA 4.0](https://archive.stsci.edu/publishing/data-use): prohíbe el uso con lucro | HiPS del CDS |
| SDSS g | 0,40″/px | Solo cubre NGC 6210, y es una meseta: saturada (**Deducción**) | [Dominio público](https://www.sdss.org/collaboration/) | HiPS del CDS |
| Legacy Surveys DR10 g | 0,20″/px (original 0,262″) | Cubre cuatro. En tres el centro vale 10,0 exacto: relleno, no luz (**Deducción**) | [CC BY 4.0](https://www.legacysurvey.org/acknowledgment/) | HiPS del CDS |
| Hubble V, [O III], Hα | 0,05″/px | Dato en las siete, sin meseta. No miré su máscara de calidad | [Uso libre](https://www.stsci.edu/copyright), citando NASA y STScI | HiPS del CDS (`CDS/P/HST/V`, `/OIII`, `/Halpha`) |

- **z e y no son g.** La luz de una planetaria en g sale sobre todo de [O III]; z e y miden otras líneas y la central pesa más
  (**Deducción**). Como plantilla, con un hueco fingido de 3″ en NGC 7662 y NGC 6720, z yerra 0,03 y 0,06; maskfill, 0,05 y 0,08.
  Son dos objetos: orienta, no prueba.
- **Hubble es la única con más detalle que PS1**, pero obliga a igualar filtro, resolución y brillo.

### 5.3 Los tres píxeles negros

Si se rellena **solo** el hueco del centro, sin discos encima, maskfill deja 0 píxeles por debajo de la mitad del borde en los
cinco objetos (cálculo propio). La biarmónica deja 5 en NGC 6826. Los negros de NGC 6210 salen de sumar el hueco y los discos: se
borra el anillo brillante que daba el valor (**Deducción**). Los cinco discos son de fuentes de G 18,0 a 19,3. Las de G 18,0 a
18,4 que hay a 5″ ponen el 3 % de la luz local.

## 6. Nudo o estrella en Gaia DR4 (D)

| Columna o método | Qué mide según la fuente | ¿Sirve? |
| --- | --- | --- |
| `astrometric_params = 3` | Solo hay posición | Sí: es lo que separa. En EDR3 pasa en el 1,7 % de las fuentes de G 19 y en el 7,8 % de G 20 (Lindegren) |
| `ipd_gof_harmonic_amplitude` | «non-isotropic spatial structure» | Entre las que ya cumplen `= 3`, poco: 17 % de las de fuera pasa de 0,1. Entre las de 95 parámetros, sí separa (ver abajo) |
| `ipd_frac_high_gof`, nueva | «slightly extended object, or a partially resolved double star» | No añade: solo 6 % de los nudos pasa de 50 |
| `ipd_frac_odd_win` | Ventanas cortadas por otra detección cercana, «which may be just a spurious detection» | Prometedora: mediana 37 contra 0 |
| `astrometric_gof_al` y `visibility_periods_used` | Calidad del ajuste; épocas útiles | Prometedoras: 71 contra 0,14; 7 contra 42 |
| (BP + RP) / G | Exceso de color | Separa mucho (159 contra 1,37), pero falta en el 48 % de los nudos |
| `sea_env_flag`, `ruwe`, `astrometric_excess_noise` | Fuente extensa; ruido del ajuste | No: nulas en los nudos |
| `spurious_class`, `quality_flag` | Detección espuria | No: 0 en los 599, y ninguna categoría habla de emisión extensa |
| Clasificador de Rybizki | Astrometría falsa | No: solo se entrenó con fuentes que tienen paralaje |

Las cifras de la última columna son cálculo propio: 599 fuentes dentro de seis planetarias contra 929 de campo. **Tienen un
sesgo:** «dentro» son las que ya cumplen `astrometric_params = 3`. Dicen que las otras columnas concuerdan con ella, no que
recuperen los nudos que se le escapan.

**Cuántos se escapan** (cálculo propio con un guion temporal, sobre las filas de `scripts/fixtures/gaia/898/`: G > 14,6 dentro del
borde; el campo, de 120 a 300″). En las seis planetarias pequeñas la regla del ADR 0075 borra 97 fuentes a más de
4″ del centro, y por la densidad del campo se esperan unas 4 estrellas. Las 97 tienen `astrometric_params = 95`. Su asimetría
mediana va de 1,0 a 2,4 según el objeto; la del campo, de 0,04 a 0,08. Así que casi todas son nudos (**Deducción**), y la asimetría
los distingue aunque Gaia les dé movimiento. En NGC 6720, las 13 borradas tienen 0,05, como el campo, que espera unas 10: son
estrellas.

- **El color solo no basta.** Riello avisa de que el exceso «on its own it is not sufficient to discriminate», y ya señala las
  planetarias como caso con exceso alto.
- **Curva de crecimiento** ([Meisner y Finkbeiner, §3.1](https://arxiv.org/abs/1312.0947)): compara la luz en varias aberturas con
  la de una estrella y la de un fondo liso. Hay que elegir las aberturas (número libre). En PS1 falla donde no hay dato.
- **Exigir que sea estrella** ([z0MGS, §4.4](https://arxiv.org/abs/1910.13470)): paralaje o movimiento propio con señal/ruido >
  3,5 (número libre). Deja sin borrar las estrellas débiles sin medida clara.

**Deducción.** Con el umbral local, este problema pierde peso: una fuente que pone menos de `f` se queda, sea nudo o estrella, y
no se nota.

## 7. Qué debe llevar el próximo prerregistro, y cálculos propios

1. **`f` no se puede validar con estas siete.** Ya las he mirado para llegar aquí. Se fija antes de abrir las planetarias no
   vistas, y con una razón, no con el recuento del apartado 3.
2. **Un caso malo que pueda fallar:** una nebulosa débil, donde la estrella sí se nota, y el halo.
3. **Definir «luz local»:** mediana de un anillo, o brillo en el propio píxel. Cambia el recuento (9 o 19 de 145).
4. **Una sola variable cada vez:** primero el radio, con el relleno actual. Si no basta, el relleno.
5. **Un juez con todas las fuentes a la vez**, porque el fallo sale del solape.
6. **Galaxias aparte:** cambiar el radio en ellas rompe V6 del ADR 0075.

**Cómo se calculó.** 2026-12-31, guiones temporales que no quedan en el repo.

- *PS1:* apilado, máscara y número de exposiciones de STScI, 40″ de lado, a 0,25″/px; los rellenos, a 0,5″/px.
- *Brillo:* punto cero 25 + 2,5·log₁₀(tiempo de exposición), comprobado con estrellas del catálogo: difiere entre 0,00 y 0,16 mag,
  tras apartar tres con una vecina brillante.
- *Perfil:* FWHM y κ medianas de fuentes con 15 < g < 21 y `gpsfQf` > 0,95 junto a cada objeto.
- *Discos:* fuentes de DR4 con G ≥ 15 que la regla no llama nudo. No se dice cuáles son estrellas de campo. Se toma g ≈ G: una
  estrella roja pone aún menos en g.
- *Otras imágenes:* recortes de 60″ de `hips2fits` (CDS). *Gaia:* archivo de la ESA, 0,07° por objeto, G de 15 a 20,5. Dentro, 4 a
  26″; campo, a más de 120″. NGC 6720 no contestó (503), así que faltan sus cifras de Gaia.

## 8. Prueba con el código de la casa (exploratoria)

2026-12-31, con las siete planetarias ya vistas: **sirve para elegir qué prerregistrar, no para aprobarlo.** 200 mm, 100×. La
regla de producción no cambia. Salidas: [`explora_corte.txt`](../validacion/898/explora_corte.txt),
[`explora_luz.txt`](../validacion/898/explora_luz.txt) y [`explora_ojo.txt`](../validacion/898/explora_ojo.txt), de
`scripts/harness_898_planetarias.js` (`fallos 0.15`, `fallos luz 0.1`, `ojo`).

| Regla | Nudos que pierden > 10 % | Peor mordida en las seis pequeñas | Negros |
| --- | --- | --- | --- |
| ADR 0075 | 148 de 301 | 0,16 | 3 |
| ADR 0075, o asimetría > 0,15 | 0 de 398 | 0 | 0 |
| ADR 0075, o asimetría > 0,2 | 12 de 395 | 0,012 | 0 |
| Umbral local, `f` = 0,05 | 39 de 393 | 0,073 | 5 |
| Umbral local, `f` = 0,1 | 0 de 398 | 0 | 0 |
| Umbral local, `f` = 0,2 | 0 de 398 | 0 | 0 |

- **Qué se probó del umbral local.** Decide por fuente entera: si su pico previsto es menor que `f` veces la mediana del anillo de
  1,5 a 3″, se queda. No encoge el disco, que es lo que propone el apartado 3.
- **No usa ninguna columna de Gaia.** La asimetría sí, y con 0,15 toma por nudo el 8 % de las estrellas de campo.
- **No equivale a conservarlo todo.** Con `f` = 0,1 una fuente se queda desde G 15,9 (NGC 7662) a 17,6 (NGC 2392), en mediana. Entre
  el límite del telescopio, 14,6, y esa magnitud se sigue borrando. Pero en estas seis no hay ninguna fuente así fuera del centro, y por eso el
  resultado coincide con el de conservar todo: **falta un objeto que las distinga**.
- **Una razón para `f` que no sale de estas siete.** La ley de contraste del simulador (H2c, Blackwell) pide que un punto de 1,2″
  destaque entre 0,55 y 45 veces sobre el brillo de estas nebulosas, con 200 y 400 mm de 40 a 400×. 0,1 queda al menos 5 veces por
  debajo. Dos reservas: la ley se validó con fondos más oscuros que los de las nebulosas brillantes, y no dice qué distingue quien
  mira la pantalla.
- **La escala entre G y la imagen es floja.** Sale de 1 a 12 estrellas por recorte y varía ±0,5 mag entre objetos. Por eso `f` = 0,05
  no deja margen.
- **NGC 6720 no cambia** (13 borradas, mordida 0,015), porque su borde pasa de los 26″ de la regla.
