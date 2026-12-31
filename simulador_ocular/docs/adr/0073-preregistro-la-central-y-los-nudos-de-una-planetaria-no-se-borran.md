Fecha: 2026-12-31
Estado: prerregistro, sin medir
Ticket #898. Toca producción: `resources/js/bitacora-ps1.js`, `resources/js/bitacora-gaia-render.js`,
`simulador_ocular/gaia_proxy.php`.

# 0073 · Prerregistro: la central y los nudos de una planetaria no se borran

## Contexto

`ps1QuitarEstrellas` borra de la imagen de PS1 toda fuente de Gaia más débil que la magnitud límite del equipo,
también dentro del objeto, y rellena el hueco con un valor plano. En las planetarias eso borra la estrella central y
los nudos de gas que Gaia cataloga como estrellas.

Con el código de hoy, 200 mm, SQM 21,0 y transmisión 0,9 (magnitud límite 13,73 a 40×, 14,60 a 100× y 15,02 a 200×;
`docs/validacion/898/papel.txt`), y contra la misma imagen sin borrar nada dentro del objeto
(`docs/validacion/898/jueces_hoy.txt`):

| Objeto | luz de los 2″ centrales | mordida | píxeles sin dato | de ellos, negros | error del relleno |
|---|---|---|---|---|---|
| NGC 7662 (40× / 100×) | 0,04 / 0,96 | 1,00 / 0,49 | 0 | 0 | 0,20 |
| NGC 2392 | 0,72 | 0,13 | 176 | 46 | 0,49 |
| NGC 7009 | 0,21 | 0,55 | 148 | 148 | 0,70 |
| NGC 6720 | 0,91 | 0,04 | 0 | 0 | 0,16 |
| NGC 3242 | 1,00 | 0,43 | 122 | 1 | 0,30 |
| NGC 6210 | 0,02 | 0,41 | 267 | 267 | 0,80 |
| NGC 6826 | 0,47 | 0,36 | 159 | 13 | 0,30 |

Donde hay una sola cifra, es la misma a 40, 100 y 200×. Cada columna se define en «Qué se mide».

## Decisión propuesta

**En una planetaria no se borra nada a 4,00″ o menos del centro, ni las fuentes que Gaia retrata como nudos; lo que se
sigue borrando se rellena del borde hacia dentro.**

Veredicto de una fuente que cae dentro de un objeto, por orden:

1. Sin magnitud límite, o si la fuente no es más débil que ella: se conserva, como hoy.
2. A 4,00″ o menos del centro de una galaxia (ADR `0070-preregistro-el-centro-de-una-galaxia-no-se-borra.md`) o de una
   planetaria (clase `PN`): se conserva.
3. Dentro de una planetaria y nudo: se conserva. **Nudo** es `astrometric_params = 3` (Gaia solo da la posición) y
   `ipd_gof_harmonic_amplitude > 0,1` (su imagen no es redonda).
4. Cualquier otra se borra. Dentro de una planetaria, con el relleno nuevo; en el resto, con el plano de hoy.

- **Un solo veredicto:** una función, que llaman `ps1QuitarEstrellas` y `ps1FuentesEnEscena`. Lo conservado se queda en
  la imagen y la capa de estrellas no lo pinta.
- **Sin indicador no hay nudo.** Pasa con G < 15 (esas filas las sirve el Avance, que no lleva la columna), con un
  servidor que no la da, o con un valor vacío. La fuente se trata como hoy, con el relleno nuevo.
- **Los discos ajenos tampoco entran en los 4,00″.** El disco de una fuente que sí se borra no toca los píxeles a 4,00″ o
  menos del centro de la planetaria. No basta con conservar la central: en NGC 6210, 24 de las 78 fuentes débiles de
  fuera de los 4,00″ tienen un disco que llega a los 2″ centrales (`docs/validacion/898/papel.txt`).
- **Relleno nuevo**, como [maskfill](https://arxiv.org/pdf/2312.03064): en cada pasada, los píxeles por rellenar que tocan
  uno conocido toman la mediana de los conocidos de su ventana de 3×3, todos con los valores del principio de la pasada.
  Al acabar, una media de 3×3 solo sobre lo rellenado. No tiene ningún número que ajustar.
- **Píxeles sin dato:** los que caen en el disco de una fuente conservada, o en la parte protegida del disco de una
  borrada, se rellenan como ya se hace con las conservadas (`ps1RellenoHuecosLocal`).
- **La central conservada no se atenúa** cuando el equipo no la alcanza. Atenuarla exige separar estrella y nebulosa, que
  es lo que falla hoy: en NGC 7662 el disco de la central (13″) es mayor que el objeto (8,4″ de radio). Coste: con 200 mm a
  100× se verá la central de NGC 6720 (G 15,66), que ese equipo no alcanza. Lo decide el dueño al aceptar.

### Alternativas descartadas en el papel

- **Extender la regla de nudos a las nebulosas HII.** En NGC 6888 hay 33,8 fuentes débiles por arcmin² (457,2 mm a
  100×). Con la tasa de falsos del ticket (4 a 6 %) quedarían de 1,35 a 2,03 estrellas falsas por arcmin², contra 1,79
  visibles: otra vez la costura del #210 (`docs/validacion/898/papel.txt`).
- **Conservar todo lo que haya en una planetaria.** Más simple, y en seis de las siete se espera como mucho una estrella
  de campo dentro. Pero el ticket pide seguir borrando las débiles, y en NGC 6720 se esperan 9,11. Se mide como
  información para el dueño (brazo B), sin listón.
- **Cambiar solo el relleno.** El disco de la central tapa NGC 7662 entera (mordida 1,00 a 40×).
- **Proteger solo la fuente central, sin radio.** Obliga a decidir cuál es, y Gaia da varias a menos de 4″.

## Prerregistro

### Qué se mide

Todo sale de `scripts/harness_898_planetarias.js`.

**Indicador** (modo `indicador`): Gaia DR4, G ≤ 20, 300″ alrededor de cada planetaria. El servidor es ESA y, si no
contesta, ARI, por turnos. «Sin respuesta» no es «sin nudos»: se repite. No se decide nada con DR3.

- *Dentro:* a menos del borde del objeto. *Campo:* entre 120 y 300″.
- *Exceso:* fuentes de dentro menos las que tocarían por la densidad del campo. No mira las columnas del indicador.
- *Recuperación:* nudos de dentro (descontados los falsos esperados) entre el exceso.
- *Falsos:* parte de las fuentes de los siete campos, juntas, que el indicador llama nudo.

**Imagen** (modo `jueces`): las siete planetarias, HiPS de producción, 200 mm a 40, 100 y 200×, con las marcas medidas.
La referencia es la misma imagen sin borrar nada dentro del objeto.

- *Luz de los 2″ centrales:* la de la imagen entre la de la referencia, sobre el cielo.
- *Mordida:* parte de los píxeles del objeto que pierden más del 20 % de su luz.
- *Negros:* píxeles que PS1 trae sin dato y quedan por debajo de la mitad de la mediana de lo que los rodea.
- *Error del relleno:* las fuentes débiles se giran 180° sobre el centro, donde no hay fuente que quitar, y se comparan
  relleno e imagen fuera de los 4″ centrales. Mediana de la diferencia relativa.
- *Disco de NGC 6720:* luz de la mitad interior del disco de la estrella de G 15,56 (a 33,92″ del centro) entre la del
  anillo de la nebulosa a su misma distancia, a 100 y 200×.

**Identidad** (modo `identidad`): NGC 6888 y nueve galaxias (NGC 3031, 4594, 5194, 5457, 205, 221, 4374, 4486 y 1068),
código viejo contra nuevo, con todas las fuentes marcadas como nudo.

### Listones

| | Se exige | Hoy |
|---|---|---|
| I1 | falsos ≤ 0,10, con los siete campos juntos | sin medir en DR4 |
| I2 | recuperación ≥ 0,5 en cada planetaria con exceso ≥ 10, y al menos 4 juzgadas | sin medir en DR4 |
| V1 | luz de los 2″ centrales ≥ 0,95 en las siete y a los tres aumentos | falla en seis |
| V2 | mordida ≤ 0,05 en las siete y a los tres aumentos | falla en seis |
| V3 | ningún píxel negro | falla en cinco |
| V4 | el error del relleno no sube en ninguna y baja en al menos cinco | 0,16 a 0,80 |
| V5 | disco de NGC 6720 entre 0,66 y 1,36 a 100 y 200× | 0,53: falla |
| V6 | 0 píxeles distintos, y la misma lista para la capa de estrellas, en los diez objetos | — |

**Regla de parada.** Si falla I1 o I2, la regla 3 (nudos) no va a producción, el corte no se reajusta y el resto se juzga
sin ella. Si falla uno de V1 a V5, tampoco se reajusta nada: las cifras van al dueño, que decide. Si falla V6, el código
está mal y se arregla. El barrido del corte entre 0,05 y 0,3 que escribe `indicador` solo informa.

## Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado:** el código de hoy. V1 lo rechaza en seis planetarias (0,02 a 0,91), V2 en seis (0,13 a 1,00),
  V3 en cinco y V5 en NGC 6720 (0,53). Para el indicador, el caso malo es marcar al azar con la tasa de falsos: con 0,06 y
  un exceso de 10, I2 lo aprueba con probabilidad 0,00 (`docs/validacion/898/papel.txt`).
- **Potencia en todo el rango libre:** I2 aprueba en una planetaria con exceso 10 con probabilidad 0,37 si el indicador
  recupera el 40 %, 0,62 con el 50 %, 0,83 con el 60 % y 0,97 con el 73 % (lo menos visto en DR3). Con exceso 40, 0,13
  con el 40 % y 0,93 con el 60 %. Tabla completa en `docs/validacion/898/papel.txt`.
- **Referencia no degenerada:** el exceso esperado, con las fuentes del repo, es de unos 30 a 143 en seis planetarias.
  NGC 6720 no se juzga en I2: 14 fuentes dentro contra 9,11 de campo. Si juzgan menos de 4, I2 no concluye y cuenta como
  fallo.
- **Grados de libertad:** ninguno ajustado. El 4,00″ es el del ADR 0070; el 0,1, el de `scripts/mezcla_gaia.js`; el
  relleno no tiene parámetros.
- **Forma y amplitud:** V1 y V2 se miden antes de anclar el parche al brillo del catálogo. Después del anclaje, la luz
  borrada se reparte por el objeto y tapa la pérdida.
- **Signo predicho:** el error del relleno baja, la mordida baja, los negros van a 0 y el disco de NGC 6720 se aclara.
- **Predicción:** falsos del 4 al 6 % y recuperación de 0,73 a 0,91, como en DR3. V2 es el listón con más riesgo: en
  NGC 7662, 7009 y 6210 los discos débiles suman unas 3 veces el área del objeto, así que unos pocos nudos sin marcar ya
  tapan mucho.
- **Alcance:** quedan dos leyes de relleno, una para planetarias y otra para el resto. Deuda abierta: #918. Ningún objeto
  que no sea planetaria tiene una dentro de su escena (5461 filas), así que el cambio no puede salir de ellas.
- **Controles del mismo régimen:** el campo de 120 a 300″ está en la misma zona del cielo y llega a la misma magnitud,
  pero no tiene nebulosa detrás. Una estrella débil sobre gas brillante puede salir peor retratada y pasar por nudo, y eso
  los controles no lo ven. Solo NGC 6720 da una pista: si salen bastantes más de 5 nudos de 14 fuentes, son estrellas.
  Se informa, sin listón.
- **Juez que no supone la constante:** el exceso no usa el corte. V1 sí es casi seguro por construcción (la regla protege
  4,00″ y el juez mira 2″): prueba el código, no la regla.
- **Control nulo medido:** V5 compara con el mismo disco girado cada 15° donde no pisa otra fuente: 0,66 a 1,36 en 11
  sitios (`docs/validacion/898/jueces_hoy.txt`). La mitad de fuera del disco da 4,96 con un nulo de 0,35 a 7,08: no
  distingue y no se juzga. V6: el juez ve 134.587 píxeles distintos o más en cada objeto al mover el límite 3
  magnitudes (`docs/validacion/898/identidad_control.txt`).
- **Qué es posterior a los datos:**
  - El radio de 4,00″: ya se sabía que la central más lejana del centro del catálogo está a 2,33″ (NGC 6720).
  - El corte de 0,1 y la pareja de condiciones: el ticket ya los midió en DR3.
  - Los listones V2, V4 y V5: puestos con las cifras de hoy delante. El 0,05 de la mordida queda entre NGC 6720 (0,04, sin
    queja) y NGC 2392 (0,13, que el ticket da por parcheada).

## Qué hace cada servidor de Gaia

`gaiadr4.gaia_source` tiene las dos columnas, `astrometric_params` e `ipd_gof_harmonic_amplitude`
([modelo de datos de DR4](https://gea.esac.esa.int/archive/documentation/GDR4/Gaia_archive/chap_datamodel/sec_dm_main_source_catalogue/ssec_dm_gaia_source.html)).

- **ESA, ARI y AIP** sirven esa tabla: se les piden las dos. Hay que comprobarlo contra cada servidor; el 2026-12-31 a
  las 02:15 ninguno contestaba.
- **GAVO** (`gaia.dr4lite`) solo tiene `astrometric_params`: sus fuentes no son nudo.
- **CDS** (DR3, provisional): no se le pide; sus fuentes no son nudo.

La caché del proxy no caduca, así que su clave tiene que cambiar: si no, los campos ya guardados no tendrían la columna.
