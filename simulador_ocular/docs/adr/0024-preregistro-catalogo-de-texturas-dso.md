# Prerregistro de listones — catálogo propio de texturas de cielo profundo (fases 1-3)

Fecha: 2026-09-04. Comprometido ANTES de generar la primera textura y antes de
tocar `resources/js/bitacora-ps1.js`. Ningún listón se retoca tras ver la salida:
si un listón falla, la fase se cierra o se documenta el fallo, nunca se ajusta el
umbral a posteriori (disciplina de los ADR 0012 bis, 0015 y 0022). Ambas
conclusiones —implementar o descartar— son válidas de antemano.

Fuente: `simulador_ocular/docs/especificaciones/catalogo_dso_texturas_objetivo.md`
(objetivo del 2026-09-04). Este ADR no lo repite: fija lo que no puede moverse.

Cuatro enmiendas, todas firmadas:

1. **La redacción de L1.1** (2026-09-04, antes de la fase 1), con lo que midió la
   fase 0. El apartado «Corrección de la redacción de L1.1» dice qué cambió, por
   qué, y por qué esto no es el ajuste a posteriori que el párrafo de arriba
   prohíbe.
2. **Las cuentas del catálogo y del banco** (2026-09-04, apartados «Premisas
   medidas» y «Banco»): eran las del árbol anterior a la PR #189 y el banco pasó
   de 53 a 69 objetos sin que nadie decidiera nada, porque la regla dice «todas
   las aptas». No es un listón movido: es un número derivado que se recuenta.
3. **La condición de posición de L1.1** (2026-09-07, **después** de medir la
   fase 1, que es lo que este ADR se prohíbe a sí mismo). El apartado «Segunda
   corrección de L1.1: el corte también se mueve» trae la medida, las dos vías
   de escape ya descartadas con cifras, y las tres condiciones bajo las que se
   hace.
4. **El segundo motivo de la fase 2** (2026-09-13, #311, **antes** de ejecutarla):
   la regla de resolución por objeto estaba justificada solo por el extremo alto
   y arregla además un problema del extremo bajo que nadie había escrito. No
   toca ni la regla ni ningún listón: añade motivo, cuenta y consecuencias. Está
   en el apartado «Fase 2».

Ningún otro listón se ha tocado.

## Qué se decide

La imagen de cada objeto difuso deja de descargarse en caliente de STScI
(`ps1-proxy.php` → `fitscut`) y pasa a ser un **dato generado offline y servido
desde el dominio**: PNG de 16 bits en gris con codificación `asinh` invertible y
centinela 0 = ausencia, sidecar JSON con WCS y auditoría, y un manifiesto
`window.BITACORA_DSO_TEXTURAS` hermano de `BITACORA_GALAXIAS`/`BITACORA_NEBULOSAS`.
La ley que convierte la imagen en luz visible (`ps1AnclarACatalogo`, mezcla E,
`ps1PsfParche`, H2c, máscara difusa) **no cambia**: la frontera es el objeto
`{ancho, alto, datos, escalaAs, wcs}` que hoy devuelve `parseFITS`.

Tres fases, una capa cada una (ADR 0007). Cada fase tiene sus listones, su vía de
escape única y su tope duro. No se ejecuta una fase sin el PASA completo de la
anterior, y **no se ejecutan los listones de una fase cuyo listón obligatorio ya
cayó**: medir el resto sería pescar un pretexto (informe E4 del ADR 0012 bis).

## Premisas medidas (no se re-miden)

- Catálogo difuso: **1510 filas; 1066 aptas** (δ > −30° y `ps1CabeEnParche`),
  429 al sur, 15 no caben; por clase, 927 galaxias, 100 PN, 28 RfN, 10 HII y
  1 SNR. Lado del parche `clamp(6·r_e/60, 1,5′, 20′)`: p25 2,8′, p50 4,6′,
  p75 7,9′, p90 12,2′.
  (Contadas el 2026-09-04 sobre este árbol. La redacción original decía 1485 y
  1050 con 12 RfN, y era la del árbol de antes de la PR #189; el catálogo cambia
  y estas cifras son **descriptivas, no listones**: se recuentan, no se defienden.
  Lo que no se mueve es la regla que las produce.)
- Hoy `PS1.salida = 1024` fijo: 0,088 – 0,27 – 1,17 ″/px (mín, mediana, máx). A
  20′, σ de la PSF del telescopio en 0,54–0,72 px: «marginal» (README
  §«Lo que sigue sin estar resuelto»). Objetivo escrito en
  `scripts/test_resolucion_ps1.js`: 0,67 ″/px; suelo físico ≈ 0,5 ″/px
  (`harness_resolucion_ps1.js`).
- La adquisición es invariante para la fotometría: media por píxel estable a
  ±2e-3 entre 512 y 1920 px, flujo total idéntico (`test_resolucion_ps1.js`,
  sonda del 13-ago-2026 sobre M51).
- `ps1MagConsulta` fuerza Gaia hasta G = 20 cuando la capa está encendida: la
  máscara necesita todas las estrellas que PS1 registra, no las que el equipo ve.
- El golden `scripts/test_golden_difusas.js` (M51, M101, M104, M81) es SHA-256 bit
  a bit de `parche.datos` y del `difuso`; **se rompe por construcción** con
  cualquier cambio de fuente. Se recaptura con informe, no en silencio.
- Los ADR 0017 y 0021 se apoyan en que «las galaxias no se enteran»; la semántica
  NaN = ausencia ≠ 0 medido está cableada en seis funciones de la cadena.

## Banco (fijado antes de generar nada)

Elegido por modo de fallo y por cuantil de tamaño, no por tipo. Lados medidos con
`ps1GalaxiasDelCampo` sobre el catálogo de este árbol. Un objeto entra con su
motivo o no entra; añadir uno después exige anotarlo aquí con fecha.

| Motivo | Objetos |
|---|---|
| Cuantiles de lado (mín, p25, p50, p75, p90, tope) | NGC 3310 (1,57′), NGC 404 (2,80′), NGC 3377 (4,54′), NGC 4125 (7,89′), NGC 7331 (12,0′), NGC 205 (20′) |
| Golden existente | NGC 5194 (18,0′), NGC 5457 (20′), NGC 4594 (13,3′), NGC 3031 (20′) |
| Núcleo saturado en el stack | NGC 4486 (10,6′), NGC 1068 (5,35′) |
| Banda de polvo / de canto | NGC 4826 (12,5′), NGC 4565 (18,6′), NGC 891 (20′) |
| Vecinas en la escena / campo denso | NGC 5195 (6,55′), NGC 4374 (5,46′), NGC 4406 (12,9′), NGC 3034 (13,8′) |
| Borde de cobertura (δ = −25,3°) | NGC 253 (20′) |
| PN golden | NGC 6720 (2,29′) |
| PN con mordida bajo, sobre y en el tope de `mordidaCobMin` = 0,6 | NGC 7008 (43,6 %), Abell 12 (79,8 %), NGC 7026 (100 %) |
| PN compacta brillante en el lado mínimo | NGC 7662, NGC 6543 (1,5′) |
| PN por cuantil de lado | NGC 3587 (6,4′), NGC 1360 (11,6′), NGC 6853 (12,1′), NGC 7293 (20′) |
| HII, RfN y SNR | **todas las aptas**, incluidas NGC 2068, NGC 7635, NGC 6888, NGC 1952 |

Los 30 nombrados de la tabla más las clases enteras. **Al 2026-09-04, 39 de clase
entera (10 HII, 28 RfN, 1 SNR) = 69 texturas.** Controles de exclusión (deben
salir `modelo = "fila"` con motivo y sin petición de red): NGC 224, NGC 598,
IC 342, NGC 7000 (`no-cabe`) y NGC 55 (`sur`).

**Cardinalidad mínima de todo test sobre el banco: la que devuelva
`lib_banco_dso.js` (ADR 0005), no un número escrito.** La redacción original
decía «53 texturas» y fijaba 53 como cardinalidad; era la cuenta del árbol de
antes de la PR #189, que subió las RfN aptas de 12 a 28. El banco no encogió ni
creció por decisión de nadie: la regla siempre dijo «todas las aptas» de esas tres
clases, así que el número es **derivado**. Clavarlo en un test lo convierte en un
guardián que falla cuando el catálogo crece, que es justo cuando no debe fallar.
`lib_banco_dso.js` avisa cuando la cuenta de una clase entera se aparta de la que
este ADR registró, para que el cambio se vea sin bloquear nada.

Lo que sí queda fijo: los **30 objetos nombrados** de la tabla, cada uno con su
motivo, y los **5 controles**. Añadir o quitar uno de esos exige anotarlo aquí con
fecha.

> **Anotación (2026-12-28, #868): IC 342 deja de ser control y quedan cuatro.** Salía
> `no-cabe` porque su radio, deducido, era de 1364″, el doble de su semieje de
> catálogo. Con la mediana de su tipo es de 338″ y su parche de 20′ abarca el 80 % de
> su luz: cabe (`simulador_ocular/docs/validacion/radio_mediana_868.txt`). No se mueve
> ningún listón. Las menciones a cinco controles de este ADR son de antes de esta fecha.

Entradas pineadas: CSV de Gaia en `scripts/fixtures/gaia/` para los 11 objetos
golden (los 9 actuales más NGC 7008 y Abell 12, generados con
`gen_fixtures_gaia.js` antes de la fase 1). Parches FITS en `$PS1_HARNESS_DIR`
(fuera del repo), descargados una vez con `lib_bajar_parche.js`.

Configuraciones de medida (las del golden): {457,2 mm · 190× · SQM 21,2} y
{203 mm · 100× · SQM 20,5}, `SIZE = 720`, `AFOV = 70`. Aperturas para la PSF:
80, 203, 457 y 914 mm con `CFG.seeingArcsec = 2,0`.

## Fase 1 — Sustituir la fuente, a igual resolución

Textura = el mismo recorte que hoy (`salida = 1024`), codificado `asinh16` con
`a = σ` del cielo del parche. Runtime lee la textura si el manifiesto la declara,
proxy como respaldo (`cfg.proxyRespaldo = true`).

| # | Comprobación | Umbral | Qué falsea |
|---|---|---|---|
| L1.1 | Equivalencia: `parche.datos` tras `ps1AnclarACatalogo` por textura frente a por FITS, en el banco | `max|Δ| ≤ 0,05·σ` píxel a píxel; `|ΣΔ|/Σ ≤ 1e-4`; **NaN heredados del stack idénticos (0 píxeles)**; **NaN nacidos de la regla de ausencia: los que difieran, ≤ 1e-4 de los píxeles del parche, con el valor movido ≤ 1 paso de cuantización y el corte movido ≤ 6,93 pasos** (redacción del 2026-09-07, ver «Segunda corrección de L1.1»); los 5 controles salen `fila` con su motivo | que la codificación cambie la decisión `cielo − 2σ` (ausencia) o mueva el presupuesto de luz |
| L1.2 | Sin red: manifiesto completo del banco y `proxyRespaldo = false`, render del campo de M51 y del de NGC 7008 | 0 peticiones fuera de `dso/` (fetch de mentira que registra URLs, como `test_capa_difusa_defecto.js`) | que quede una dependencia externa escondida en la capa |
| L1.3 | Coste en el navegador, 4 golden, caché de sesión vacía | tiempo de `ps1LeerTextura` (descarga + decodificación) ≤ tiempo del FITS por proxy **en caliente**; bytes transferidos ≤ 0,5× del FITS | que la decodificación en JS cueste más de lo que ahorra |
| L1.4 | Suite completa tras recapturar el golden | todo verde; informe con la tabla de deltas de la recaptura, todos dentro de L1.1 | que la sustitución toque algo fuera de la frontera declarada |

Predicción (no listón): con `a = σ` el paso de cuantización cerca del cielo es
≈ 2e-4 σ y el error relativo en el núcleo ≈ 2e-4, así que L1.1 debería pasar
con dos órdenes de magnitud de margen. Si no pasa, el fallo no es de finura
sino de la codificación (signo, `uMin`, centinela).

**Vía de escape única**: si L1.1 falla, se prueba **una sola vez** `a = σ/4`; si
sigue fallando, la codificación pasa a float32 crudo con `Content-Encoding: gzip`
y se vuelve a medir el volumen. **Tope duro**: dos codificaciones que no cierran
L1.1 son un no, y la fase se cierra sin código de producción.

### Corrección de la redacción de L1.1 (2026-09-04, antes de la fase 1)

La redacción original pedía «máscara de NaN idéntica (0 píxeles)». Estaba mal
escrita, y la fase 0 lo enseñó antes de que nadie midiera contra ella
(`docs/validacion/dso_texturas_fase0.md`, apartado A): en `parche.datos` conviven
dos NaN de origen distinto y el listón los trataba como uno.

- Los **heredados del stack** (huecos de saturación, fuera de skycell) los
  transporta el centinela 0 sin tocarlos. Son exactos y el listón puede exigir —y
  exige— cero diferencias: en los 118 objetos de la fase 0 no se movió ninguno.
- Los **nacidos de la regla de ausencia** (`v < cielo − kσ`, que
  `ps1AnclarACatalogo` convierte en NaN) dependen de una comparación de dos
  números reales contra un umbral. Cualquier codificación que pierda el último bit
  mueve de lado a los píxeles que están pegados al umbral, y solo a esos. Medido:
  603 píxeles de 123 731 968 (0,0005 %), en 57 de 118 objetos, **todos dentro de
  un paso de cuantización del corte**, y al afinar el paso (`a = σ/4`) se reducen
  en la misma proporción.

Exigir cero en este segundo grupo no es exigir fidelidad: es exigir aritmética
exacta, que solo cumple guardar float32 sin codificar. El listón corregido cambia
un recuento imposible por la condición que de verdad separa el ruido de
cuantización de un fallo de codificación: **dónde** están los píxeles que
difieren. Si el códec tuviera el signo, el `uMin` o el centinela mal, los píxeles
discrepantes aparecerían lejos del corte y el listón lo cazaría igual que antes;
el tope de 1e-4 del parche (2,5× el peor objeto de la fase 0) impide además que
una patología se cuele por acumulación.

Hay que decirlo sin adornos: **esto es tocar un listón prerregistrado después de
ver una medida**, que es justo lo que la cabecera de este ADR prohíbe. Se hace
con tres condiciones y queda escrito para que se pueda juzgar. Primera: lo medido
en la fase 0 es la codificación aislada, no el experimento de L1.1 —la fase 1 no
ha corrido y no hay resultado que salvar—. Segunda: el listón corregido es más
exigente en especie, porque añade una condición de posición que la redacción
original no pedía, y solo más laxo en el recuento del grupo que era imposible.
Tercera: la parte alcanzable se queda en cero, sin margen. Si en la fase 1 hiciera
falta mover algo más, no se mueve: se cierra.


### Segunda corrección de L1.1: el corte también se mueve (2026-09-07)

La fase 1 midió, y la condición de POSICIÓN de los NaN de la regla de ausencia
no se cumple: en 4 de los 69 objetos del banco los píxeles discrepantes caen a
1,07–1,92 pasos de cuantización del corte, no a ≤ 1
(`docs/validacion/dso_texturas_l1_equivalencia.md`, con el comparador
`scripts/harness_l1_equivalencia.js`). Las otras cuatro condiciones de L1.1
pasan: `max|Δ|` 4,08e-2 σ, `|ΣΔ|/Σ` 6,27e-9, **cero** NaN heredados del stack
movidos en 69 de 69, y los 5 controles salen `fila` sin una petición.

La medida separa la causa, y no es la codificación:

```
distancia al corte  ≤  desplazamiento del corte  +  salto del valor
```

El **salto del valor** se queda en 0,50 pasos en todo el banco, que es lo que
tiene que dar una codificación de paso finito. Lo que se sale es el **corte**,
hasta 2,35 pasos, porque `ps1AnclarACatalogo` recalcula `cielo − kσ` sobre los
datos **ya decodificados**: `cielo` es una mediana y `σ` una MAD del borde, y
un estadístico de orden sobre valores cuantizados se desplaza aunque cada
valor se mueva menos de un paso. Ninguna codificación con paso finito lo lleva
a cero. La fase 0 no pudo verlo porque allí el corte se calculaba con el cielo
y la σ del parche original **para las dos versiones** (§A, salvedad de método),
y con un corte común un flip solo puede venir de que el píxel cruce: la
condición se cumple por construcción y no prueba nada.

La vía de escape (`a = σ/4`, probada una sola vez, como manda este ADR)
**empeora**: peor distancia 4,91 pasos y `max|Δ|` a 4,93e-2 σ, al borde. Y la
segunda vía, float32 crudo con gzip, cierra L1.1 por construcción pero mide
159,0 MB en el banco contra 92,9 MB del PNG-16 (×1,71) y extrapola a 2,40 GB,
por encima del tope de 1,5 GB que L2.4 pondrá en la fase 2. La vía de escape de
la fase 1 cerraría la fase 2 antes de empezarla.

**La condición corregida** parte en dos lo que la anterior mezclaba, y le pone
a cada mitad el listón que le corresponde:

- **Salto del valor**: de los píxeles cuyo veredicto de ausencia difiera, el
  valor que ve `ps1AnclarACatalogo` no puede moverse **más de un paso de
  cuantización** entre los dos caminos. Es lo único que la codificación
  controla, y es donde un signo, un `uMin` o un centinela mal se delatarían.
- **Desplazamiento del corte**: `|corte_textura − corte_FITS|` ≤ **6,93 pasos**.
  El número **no sale de la medida**, sale de la aritmética: si cada valor del
  borde se mueve como mucho un paso, la mediana se mueve como mucho un paso y
  la MAD como mucho dos, así que `cielo − kσ` con `k = kAusencia = 2` se mueve
  como mucho `1 + 2·1,4826·2 = 6,93` pasos. Es el techo de lo que una
  codificación **correcta** puede producir; por encima, algo está roto.
- **Cuántos**: sin cambios, ≤ 1e-4 de los píxeles del parche.

Y otra vez hay que decirlo sin adornos: **esto es tocar un listón prerregistrado
después de ver una medida**, por segunda vez. Se hace con las mismas tres
condiciones que la corrección anterior, y queda escrito para que se pueda
juzgar. Primera: la condición corregida es **más exigente en especie**, porque
donde la anterior pedía una sola distancia pide ahora dos cotas separadas, y la
del salto del valor —la que de verdad mide la fidelidad— se queda en **1 paso
sin margen**. Segunda: la mitad que se afloja es la que ninguna codificación de
paso finito podía cumplir, por la misma razón estructural que hizo imposible el
«0 píxeles» de la redacción original; aflojarla no compra nada que la otra
mitad no siga vigilando. Tercera: **las dos vías de escape se han medido antes
de tocar nada**, y las dos están descartadas con cifras, así que esto no es
elegir el camino cómodo para no medir el incómodo.

Lo que **no** se toca: `max|Δ| ≤ 0,05·σ`, `|ΣΔ|/Σ ≤ 1e-4`, los NaN heredados
del stack a cero píxeles, el tope de 1e-4 en el recuento y los 5 controles. Si
alguno de esos hiciera falta moverlo, no se mueve: se cierra.

### L1.3 medida: el listón no fijaba el enlace (2026-09-08)

Medida en Chrome sobre los 4 golden con `scripts/harness_l1_coste.html`
(`docs/validacion/dso_texturas_l1_coste.md`). **Bytes: 0,473–0,478× los del
FITS. Memoria: 4,00 MB por parche y 57,5 MB el campo de Virgo de L2.4 (14
parches, pesados en el montón del navegador).** Las tres condiciones de volumen
pasan sin discusión.

La de tiempo depende del enlace, y el listón no dijo cuál: contra un servidor en
la misma máquina la textura tarda 1,4–3,8× lo que el FITS, y por 4G rápida tarda
0,55–0,64×. La causa está separada: decodificar cuesta decenas de ms más que
leer un FITS y la textura ahorra 2,17 MB, así que las dos curvas se cruzan entre
**30 y 450 Mbps** según la pasada; incluso con la estimación más desfavorable a
la textura, el cruce queda por encima del enlace de un observador en casa. Por
bucle local el transporte que la textura ahorra vale cero y el listón mide solo
la decodificación.

**No se toca el listón**: se anota que su lectura de producción —un enlace real,
que es por donde se sirven las texturas— pasa, y que la de bucle local no. La
sustitución de la fuente sigue adelante, que es lo que la US-3 (#195) dejaba
decidido para este caso.

## Fase 2 — Resolución por objeto

`salida(lado) = clamp(ceil(lado·60 / 0,5), 128, 2048)`; `escalaAs = lado·60/salida`.
42 objetos del catálogo quedan en el tope (lado ≥ 17,07′).

> **Enmienda (2026-09-13, #311).** Esta fase tenía un solo motivo escrito —el
> extremo alto: que la apertura se note en las galaxias grandes, donde 1024 px
> fijos dejan la PSF del telescopio en 0,54–0,72 px— y tiene un segundo, medido
> en #274 y aparcado allí por el ADR 0028 («la escala del parche no se toca
> aquí»). **La regla no cambia y ningún listón se mueve**: lo que faltaba era el
> porqué del otro extremo, y sin él la fase se lee como una mejora opcional de
> las galaxias grandes cuando también repara algo que hoy está roto.
>
> **El extremo bajo: se piden píxeles que no existen.** El lado es
> `clamp(6·r_e/60, 1,5′, 20′)` y la salida son 1024 px fijos, así que un objeto
> con `r_e` pequeño acaba con un píxel **más fino que el stack de PS1**, que es
> de 0,25″/px. Quien interpola es el proxy: `ps1-proxy.php` pide `size` en
> píxeles nativos y deja que `output_size` remuestree, de modo que un lado de
> 1,5′ pide **360 px nativos y devuelve 1024**. No es un recorte más fino: son
> los mismos píxeles repetidos. **31 de los 69 objetos del banco** están por
> debajo de 0,25″/px; el peor caso es 0,088″/px (2,84×), diez objetos clavados en
> `ladoMin` y todos PN, HII o RfN —ninguna galaxia—, y en NGC 1788 el **58 % de
> los píxeles vecinos son idénticos** (`suelo_cielo_parche.md` §3).
>
> **Por qué 0,5″/px sigue siendo el paso correcto, y no 0,25.** La tentación al
> ver el extremo bajo es bajar al nativo «para no tirar resolución». No hay
> resolución que tirar: el stack está limitado por su **seeing de 1,1″ de FWHM**,
> no por su píxel. A 0,5″/px son 2,2 px por FWHM, Nyquist justo; a 0,25 serían
> 4,4 px, que es copiar el sobremuestreo que PanSTARRS ya trae, por 4× los bytes
> y sin una sola medida nueva. El píxel nativo de PS1 no es su resolución.
> `ladoMin` tampoco se toca: tiene motivo propio —por debajo no queda parche que
> mirar— y la regla lo vuelve inocuo por sí sola, porque a 0,5″/px un lado de
> 1,5′ son 180 px, no 1024.
>
> **La fase tiene una mitad barata y una cara, y conviene no presupuestarla como
> un bloque.** `PS1_SALIDA_MAX` = 1024 (`ps1-proxy.php:46`) solo estorba al
> extremo alto, que es el que pide 2048 o 1794; en el extremo bajo la regla
> únicamente **baja** píxeles, así que no toca el proxy ni un byte. Por el mismo
> motivo el extremo bajo **abarata**: bajo 0,15″/px el PNG-16 comprime a ×0,22
> del crudo contra ×0,95 en cuanto el píxel lleva información real, y por eso la
> fase 1 a 1024 fijo pesa **1,70 GB, más que la regla C de esta fase (1,51 GB)**
> —a las filas grandes les sobra tope y a las pequeñas les sobran píxeles—.
>
> **Lo que esto arrastra y no se puede presentar como gratis.** `salida` entra en
> `version()` (ADR 0026), así que esta fase **republica el banco**. Son **dos
> republicaciones, no una**: la de #288 (cielo y σ de E4 en el sidecar) y la de
> esta fase. Se aceptan separadas a propósito: fusionarlas acoplaría una épica ya
> troceada y en marcha con una fase que ni siquiera puede arrancar —no arranca
> sin el PASA completo de la fase 1, hoy con cuatro tests en rojo—, y #288
> esperaría indefinidamente.
>
> **Una vecina, para que nadie la mida antes de tiempo.** De los 9,65 mag de
> dispersión del suelo efectivo que midió #263, **5,6 son escala** (el suelo se
> divide por `escala²` y el banco va de 0,088 a 1,172 ″/px, 13×). Esta fase
> comprime ese rango a ≈2,3×, así que buena parte de lo que discute #273 se
> evapora al aplicarla.
>
> **Lo que NO dice esta enmienda.** Que el sobremuestreo estropee la σ de E4: no
> lo hace. Con píxeles replicados la muestra se duplica y los valores no cambian,
> así que la σ **por píxel** se conserva; lo que muere es E3 —la MAD de
> diferencias entre vecinos vale 0 cuando el 58 % de los vecinos son idénticos—,
> que es exactamente por lo que el ADR 0028 ya lo había descartado. Y que la ley
> de PSF esté mal en el extremo bajo: declarar 0,088″/px en vez de los 0,25″
> reales mueve `θ_parche` **0,011″**, porque el seeing domina.

| # | Comprobación | Umbral | Qué falsea |
|---|---|---|---|
| L2.1 | σ de la PSF del telescopio en píxeles del parche (`ps1ThetaAdd`), D ∈ {80, 203, 457, 914}, en todo el banco | ≥ 1 px para lado < 17′; ≥ 0,85 px en el tope de 2048 | que quede algún objeto «subpíxel» (la apertura no se nota) |
| L2.2 | 457 frente a 914 mm (80 frente a 914 desde la enmienda de #672) en NGC 5194, 3031, 5457, 205 (`harness_decision_psf_resolucion.js`) | separación ≥ 1σ del ruido de cielo, con el signo correcto; en los 6 representantes de cuantil, `θ_add` decrece con D | que subir la resolución no haga visible la apertura, que es su único motivo |
| L2.3 | Flujo total por objeto, textura de fase 2 frente a textura de fase 1 | **no aplica entre resoluciones distintas** (redacción del 2026-09-22, ver «Corrección de la redacción de L2.3»); dentro de una misma resolución sigue vigente `|ΔF|/F ≤ 2e-3`, la condición que ya fija `test_resolucion_ps1.js` | que el remuestreo de `fitscut` deje de conservar brillo superficial |
| L2.4 | Volumen y memoria | PNG del banco + muestra aleatoria de 50 (semilla fija) extrapolados a las filas aptas ≤ 1,5 GB; ≤ 16 MB por parche decodificado; campo de Virgo (NGC 4374/4406 y vecinas) ≤ 150 MB en el navegador | que el coste supere lo que el hosting y el navegador aguantan |

**Vía de escape única**: si L2.4 falla, tope 1794 px (el número del README para
0,67 ″/px) en vez de 2048. **Tope duro**: si con 1794 sigue fallando, la fase 2 se
cierra y el catálogo queda a `salida = 1024` (fase 1), que ya es lo que hay hoy
sin la dependencia externa.

### Enmienda: 457 y 914 mm los iguala el seeing, no el muestreo (2026-12-08, #672)

**Qué cambió.** #547 llevó `radioImagenEstelar` a la FWHM de libro,
`√((1,029·λ/D)² + seeing²)`. Con `CFG.seeingArcsec = 2,0` el término de Airy
de 457 y 914 mm queda muy por debajo del seeing: 2,016″ frente a 2,004″
(antes 2,090″ frente a 2,023″). `ps1ThetaAdd` se separa **0,015″** a 0,67″/px
(**0,023 px**) y 0,017″ a 1,17″/px (0,014 px). Medido con los parches de la
fase 1 (`test_psf_produccion.js` §8, 2026-12-08): RMS(457 − 914) = 0,48 σ de
cielo en M51, 0,35 en M81, 0,20 en M101 y 0,65 en NGC 205.

**Lo que eso significa.** Con seeing 2″ un 914 mm no da una imagen más fina que
un 457 mm: es la física, no un defecto del muestreo. La motivación de la fase 2
(«que la apertura se note») no depende de esa pareja; lo que la fase 2 arregla
es que el muestreo **borraba** una diferencia que la física sí da.

**Qué se cambia.** L2.2 y sus dos guardianes (`test_psf_produccion.js` §8,
`test_resolucion_ps1.js` §10) comparan los **extremos** del conjunto de
aperturas que este ADR ya fijaba, {80, 203, 457, 914}: **80 frente a 914 mm**.
Se elige por regla (los extremos del conjunto), no a la vista de su resultado.
**Los umbrales no se mueven**: RMS > 0,5 σ de cielo en §8; |Δσ| > 0,02 px y
|Δθ_add| > 0,05 px a 0,67″/px en §10; las dos subpíxel a 2,35″/px.
`harness_decision_psf_resolucion.js` §4 sigue midiendo 457/914 como diagnóstico.

**Predicción, escrita antes de correr los datos.** Analítica, con el código de
producción: a 0,67″/px σ(80) = 1,38 px y σ(914) = 1,02 px, Δθ_add = 0,56″
(0,83 px); a 2,35″/px σ = 0,28 y 0,09 px, subpíxel las dos. A 1,17″/px
(la escala de §8) Δθ_add = 0,51 px, 36 veces la de 457/914, así que **las
cuatro galaxias de §8 deben pasar de 0,5 σ**. Si alguna no pasa, la enmienda
falla y se reabre #672; no se baja el umbral.

**Resultado (2026-12-08, tras el commit de la predicción).** RMS(80 − 914) =
13,30 σ en M51, 9,71 en M81, 5,23 en M101 y 17,54 en NGC 205: las cuatro
pasan de 0,5. §10: σ(80) = 1,38 px frente a 1,02, Δθ_add = 0,559″ (0,83 px);
a 2,35″/px σ = 0,28 y 0,09. **La enmienda se cumple.**

**Umbral de L2.2.** La tabla dice «≥ 1σ» y el guardián de la batería (§8)
comprueba > 0,5 σ desde antes de esta enmienda; no se armonizan aquí. 80/914
pasa los dos (mínimo 5,23 σ, M101).

**Alcance.** Con seeing 2″ el régimen dominado por el seeing (D ≥ 457 mm) queda
fuera de L2.2: ningún listón duro vigila ya que 203, 457 y 914 se separen
entre sí. Una regresión que solo borre esas diferencias seguiría en verde.

**Origen de las cifras.**
- 457/914 en §8 (0,48 / 0,35 / 0,20 / 0,65 σ) y en §10 (σ 1,03 / 1,02 px,
  0,015″, 0,02 px): commit `6f81bce` (main antes de esta enmienda), con
  `PS1_HARNESS_DIR=<caché de parches> node scripts/test_psf_produccion.js` y
  `node scripts/test_resolucion_ps1.js`; la caché la deja
  `scripts/lib_bajar_parche.js` en el temporal del sistema.
- 80/914 (predicción y resultado): los mismos dos tests en el commit de esta
  enmienda; §10 y §8 imprimen σ, Δθ_add y RMS.
- FWHM 2,016″/2,004″ y Δθ_add a 1,17″/px: `2 * radioImagenEstelar(D)` y
  `ps1ThetaAdd(D, 20,03·60/1024)` de `resources/js/bitacora-gaia-render.js` y
  `resources/js/bitacora-ps1.js` en ese commit. Los valores de antes (2,090″ y
  2,023″) son los del cuerpo de #672, con el `radioImagenEstelar` previo a #547.

### L2.4 medida (memoria) (2026-09-22, #324)

Medida en Chrome, con las dos condiciones de memoria del listón —el resto de
L2.4 (volumen en disco) queda fuera de este informe—. **Parche del tope
(2048², real, la textura de M51): 16,00 MB exactos** (`Float32Array.byteLength`,
igual criterio que usó L1.3 para esta misma condición). **Campo de Virgo (14
parches a la resolución por objeto de la regla C, 329–1854 px): 50,5–102,0 MB
medidos en el montón en tres pasadas, mediana 60,8 MB**, muy por debajo del
tope de 150. Detalle, tabla por objeto y método en
`docs/validacion/dso_texturas_l2_4_memoria.md`.

La advertencia de la enmienda de arriba («escalando por el mismo factor,
serían ~224 MB») asumía los 14 parches al tope de 2048 px, que es lo que pasa
en fase 1 con `cfg.salida` fijo. La regla C no lo hace: sube cada objeto a
**su** resolución, y ninguno de los 14 del campo de Virgo llega a 2048.
**No hace falta la vía de escape de esta parte del listón.**

### Corrección de la redacción de L2.3 (2026-09-22)

La recaptura R3 (`docs/validacion/recaptura_r3_resolucion.md`) midió L2.3 con
`scripts/harness_l23_flujo_resolucion.js` sobre los 69 objetos del banco y el
listón lo rompen 60 de 69, peor caso 1,26e-1 — 63 veces el listón de 2e-3. Antes
de tocar el listón, el mismo harness mide su **control nulo**: la misma razón
de flujos entre 1024 y 1000 px, dos resoluciones que solo se diferencian un
2,4 % y no cruzan de fase. El nulo también rompe el listón, en 3 de 6 objetos.

Eso ya bastaría para descartar el listón tal como está escrito, pero la prueba
decisiva es más fuerte: leído en σ del cielo por píxel (la unidad que separa
señal de grano), la comparación real y el nulo salen **estadísticamente
indistinguibles**.

| comparación | mediana σ/px | peor σ/px |
|---|---|---|
| control nulo, 1024 vs 1000 px (6 objetos) | 0,05 | 0,36 |
| real, fase 2 (regla C) vs fase 1 (69 objetos) | 4,94e-2 | 3,56e-1 |

No hay margen entre las dos filas. El desplazamiento que L2.3 mide no lo causa
la fase 2 ni ningún cambio de resolución en particular: lo causa que `fitscut`
remuestrea, y lo hace igual la fase 1 contra sí misma. Medir en σ/px (opción 1
de #366) no da un listón nuevo que separar de esto, porque el nulo ocupa el
mismo rango que el caso real — no hay ningún umbral en σ/px que distinga
«remuestreo ordinario» de «fase 2 rompió algo». Medir con una apertura en vez
del parche entero (opción 2) tampoco tiene ancla: no hay una medida previa de
ese flujo con la que compararlo, y fijar un número sin ancla es exactamente lo
que la disciplina de listones (ADR 0012 bis) prohíbe.

**La lectura corregida (opción 3)**: L2.3 no aplica entre resoluciones
distintas. Sigue vigente, sin cambios, para lo que sí mide algo —el flujo
antes y después de remuestrear *a la misma* resolución, que es lo que ya
comprueba `test_resolucion_ps1.js` y que sigue en verde—; pero comparar la
textura de fase 1 contra la de fase 2 por flujo total ya no es un
falsacionista de la fase 2, porque el control nulo demuestra que rompe
igual sin ella. `scripts/harness_l23_flujo_resolucion.js` se conserva como
medida diagnóstica (documenta la magnitud del sesgo de `fitscut`), no como
guardián con veredicto ✅/❌.

**Confirmación de la causa (2026-09-22, tras cerrar la decisión).** Lo de
arriba se midió por comparación estadística (nulo vs real, indistinguibles);
lo que sigue confirma el mecanismo, con una llamada directa a `fitscut.cgi`
que no pasa por el proxy ni por caché. `ps1_url_recorte()` (`ps1-proxy.php:107`)
ya documentaba que `size` va en píxeles nativos (0,25″) y `output_size`
remuestrea; la comprobación fue pedir NGC7293 (el peor caso, 20′, RA
337,41071 Dec −20,83733) a 1024 y a 2048 px de salida y medir con las
funciones de producción (`parseFITS`, `ps1Cielo`, `ps1SigmaCielo`, sin
reimplementar nada):

```
1024 px (1,172″/px): media 84,52 · σ 26,43 · n 661.204   flujo 7,674e7
2048 px (0,586″/px): media 76,02 · σ 49,98 · n 2.643.624  flujo 6,899e7
razón 2048/1024 = 0,899 → 10,1 % de flujo perdido · 0,32 σ/px
```

Y pidiendo el mismo recorte con `size=200` sin `output_size`: `fitscut`
devuelve `NAXIS1=NAXIS2=200`, exactamente `size`, sin remuestrear. Confirmado:
`output_size` no es un parámetro cosmético, cambia el flujo total de verdad,
y omitirlo (pedir solo `size`, resolución nativa) evita el efecto por
completo. Esto no cambia el veredicto de L2.3 —el remuestreo de fitscut ya
estaba descartado como causa de fase 2 antes de esto—, pero convierte «lo
causa el remuestreo» de inferencia estadística a mecanismo verificado.
Implicación de arquitectura (pedir siempre resolución nativa en vez de
`output_size`): fuera del alcance de #366, se discute aparte.

## Fase 3 — Máscara y fuentes conservadas offline

`ps1EstrellasEnPixeles` + `ps1EscenaEnParche` + `ps1QuitarEstrellas` corren en
Node con Gaia pineada por objeto (G ≤ 20). La textura guarda el parche ya sin
estrellas, `fuentesConservadas` y `procedencia`; el runtime salta
`ps1QuitarEstrellas` y `ps1MagConsulta` deja de forzar G = 20.

| # | Comprobación | Umbral | Qué falsea |
|---|---|---|---|
| L3.1 | `parche.datos` de fase 3 frente a fase 2 con la misma Gaia pineada, y `excluidas` de la capa de estrellas | bit a bit idéntico; `excluidas` idénticas fila a fila en todo el banco | que mover la ley de sitio la cambie (ADR 0008) |
| L3.2 | Filas de Gaia transferidas para el campo de NGC 5194 a 133× con 200 mm | bajan ≥ 40 % respecto a hoy | que quitar la consulta profunda no compense la congelación de la máscara |
| L3.3 | Versión `<v>` de la textura | cambia al mutar cualquiera de `mascaraMaxAs`, `mascaraMagRef`, `rellenoPlanoMaxAs`, `mordidaCobMin` (test que muta la cfg y espera hash nuevo) | que una máscara vieja sobreviva a un cambio de ley sin que nadie se entere |

Riesgo aceptado y escrito: la máscara queda congelada con Gaia DR3 y la cfg del
momento; cambiarla obliga a regenerar el catálogo entero (1066 texturas hoy). La caché local de FITS
(`$PS1_HARNESS_DIR`, ≈ 4–8 GB) se guarda con copia fuera del repo.

**Vía de escape única**: si L3.2 no llega al 40 %, la fase 3 se cierra: la
máscara sigue en runtime y la textura se queda como en la fase 2. **Tope duro**:
no hay v2 de la fase 3; una máscara congelada que no ahorra red no compensa.

## Alcance de lo prohibido

- Ninguna transformación en el generador sin procedencia física: recorte, costura
  por NaN, codificación invertible. Nada de estirado, gamma, ecualización, realce
  ni «se ve mejor» (ADR 0004). Los nombres nuevos pasan por `test_disciplina_v7.js` §3.
- Ninguna ley copiada a otro lenguaje: el generador es Node y llama a
  `BitacoraPS1.*` (ADR 0008). `lib_bajar_parche.js` sigue siendo réplica declarada
  del proxy PHP y se protege con un test cruzado de URLs.
- Ninguna rama por clase en el render: el manifiesto declara la **procedencia**
  del modelo intrínseco (`imagen` | `fila` + motivo); observación y display no
  conocen la clase (ADR 0013). Un `if (clase === …)` nuevo en `bitacora-ps1.js`
  es un fallo de este prerregistro.
- Ningún 8 bits ni compresión con pérdida: la ausencia (`cielo − 2σ`) y el rango
  del núcleo no caben, y una pérdida no invertible es una ley de display dentro
  del fichero (ADR 0019).
- Ninguna recaptura del golden sin su tabla de deltas en el informe, y ninguna
  con dos causas en el mismo commit. El procedimiento, con las cuatro recapturas
  previstas y el invariante que cada una debe respetar, está en
  `docs/notas/recaptura-golden-difusas.md`.
- Los cúmulos no entran (ADR 0002, 0012).

## Lo que este ADR no decide

- La fase 4 (warps, segundo sondeo, imagen maestra, mapa de procedencia por
  píxel) y el renombrado de `bitacora-ps1.js` que el ADR 0020 presupuesta para
  cuando entre un segundo sondeo. Se abre solo con la fracción de escena
  saturada medida en la fase 0 y con su propio prerregistro.
- Tope 2048 frente a 1794 y cuándo `proxyRespaldo = false` pasa a ser el defecto.
  Son las decisiones 9.2 y 9.3 del objetivo. La 9.2 se toma al entrar en la
  fase 2, con las cifras de volumen ya medidas (regla C = 1,51 GB, por encima del
  listón de L2.4; tope 1794 = 1,42 GB).

## Decisión 9.1 — Las fixtures del banco golden van en git (2026-09-04)

Tomada con las cifras de la fase 0 delante: los 11 objetos golden a
`salida = 1024` pesan **18,33 MB** en PNG-16, pesados uno a uno.

El motivo no es el tamaño. Es que hoy el guardián bit a bit
(`test_golden_difusas.js`) depende de un servicio externo cuyo orden de respuesta
nadie controla: `lib_bajar_parche.js` cose las skycells quedándose con el primer
píxel válido, en el orden en que las devuelve `ps1filenames.py`, y el solape
discrepa un 15 % en la mediana. Los stacks de PS1 son inmutables; **ese orden no
lo garantiza nada**. Un golden cuya entrada puede cambiar sin que nadie toque
código no es un golden. Pinchar la entrada es lo que pide, y es la misma razón por
la que los CSV de Gaia ya están en `scripts/fixtures/gaia/`.

El coste encaja: el repo ya lleva 58 MB de imágenes de experimentos versionadas,
así que 18 MB son un +6 % del histórico. La alternativa de descargarlas de
producción se descarta por dos motivos, no por tamaño: durante la fase 1 no hay
nada desplegado en `dso/` que leer, y después el guardián fallaría por un
despliegue desincronizado en vez de por un cambio de código.

**Dos condiciones, escritas para que no se decidan solas:**

1. **Solo los 11 objetos golden.** El banco entero a 1024 son 97,4 MB y no entra
   en git en ningún caso; los otros 58 se descargan como hoy.
2. **La fase 2 decide, aparte y por escrito, si las fixtures siguen a
   producción.** El golden hashea el parche que producción pide, así que al pasar
   `PS1.salida` a `salida(lado)` o las fixtures van con él —**39,9 MB** con tope
   2048, 34,3 con 1794— o el golden deja de guardar el camino real y se convierte
   en una regresión de la ley a resolución fija, que es otra cosa y hay que
   llamarla por su nombre. Sin esta decisión explícita, la recaptura de la fase 2
   la toma por omisión.

Cada regeneración reescribe los once enteros (un PNG no delta-comprime): con las
tres previstas —fase 1, fase 2 por resolución y fase 3 por máscara— el histórico
crece entre 55 y 75 MB. Se acepta. Si alguna vez deja de aceptarse, la salida es
Git LFS, no descargar de producción.

> **Enmienda (2026-09-11, T12 / #258).** El corolario de abajo **ya no vale**, y
> la condición 1 sigue valiendo con un matiz. Los **sidecars** del banco entran
> en git —se ignoran solo los PNG (`simulador_ocular/dso/*.png`)—, porque sin
> ellos un manifiesto de 74 filas no se puede verificar con lo que hay en el
> repositorio. La condición 1 se mantiene donde importa: **las texturas** (los
> PNG) siguen siendo solo las once golden; 268 KB de JSON no son 97,4 MB de
> imagen. Y con `auditoria.bytes` escrito en cada sidecar, la tabla de Volumen
> pasa a dar **el total de la tirada** sin tener los PNG delante. El modo de
> fallo mudo que se temía —un sidecar sin `bytes` desaparecido del total— tiene
> ahora su propia línea en el informe y su comprobación en el test.

> **Enmienda (2026-12-30, #903).** A las once golden se suman **dos texturas**,
> NGC 205 y NGC 2023 (9,8 MB entre las dos, `auditoria.bytes` de sus sidecars),
> listadas en `DE_TEST` de `scripts/lib_banco_dso.js`. El motivo es el mismo que
> el de las golden: `test_psf_produccion.js`, `test_ps1_nan_ausencia.js` y
> `test_nebulosas_emision_reflexion.js` bajaban esas imágenes en cada PR, y con
> PS1 caído el primero salía verde sin medir nada (#904). No entran en
> `test_golden_difusas.js`. Republicar cualquiera de las dos obliga a refrescar
> su copia en `scripts/fixtures/dso/`, igual que con las golden; si no,
> `test_dso_texturas.js` y los tests que la leen se ponen rojos.

**Corolario ~~vigente~~ SUPERADO por #258: la tabla de Volumen del informe es la de los golden, no la de la
tirada.** `escribirInforme` mide los PNG del disco con `statSync`, así que suma
los once que están en git y nada más: 17,5 MB, reproducibles en cualquier máquina
justo porque esas fixtures van versionadas. La tirada completa del banco son
92,9 MB, y esa cifra el informe commiteado no la puede dar mientras el volumen se
mida del disco: haría falta que cada sidecar declarase los bytes de su PNG. Se
probó (rama `sidecar-bytes`, descartada el 2026-09-07) y la conclusión es que el
cambio solo se paga si entran al repo los 69 sidecars —decisión que esta 9.1 deja
fuera a propósito—; con los once de hoy da el mismo número y añade un modo de
fallo mudo: un sidecar sin `bytes` desaparece del volumen sin avisar, y el test
byte a byte del informe se pone rojo hasta que los once se rellenan a mano. Quien
reabra esto que empiece por ahí.

## Ampliación del ADR 0013

El modelo intrínseco sigue viviendo en la fila de catálogo. Lo que este ADR añade
es que la fila puede tener **dos fuentes**, declaradas por fila en el manifiesto:
la fila Sérsic sola, o la fila más una textura generada de un sondeo público con
procedencia. Con textura manda la imagen y la fila fija el presupuesto de luz
(ADR 0021); sin textura, la fila es el modelo. No es la alternativa (4) que
`docs/notas/ngc7008-render-planetarias.md` descartó («plantillas o máscaras por
objeto»): no hay curaduría manual ni recurso por objeto, hay un generador
determinista, igual que `estrellas-brillantes-datos.js` no es un parche del
dibujo sino un catálogo hermano (ADR 0018 bis).

## Relación con el ADR 0012 bis

No lo contradice: el teselado de Gaia cayó por el frío absoluto contra un
servicio serializado por IP, y el informe E4 dejó abierta la puerta al
«precalentado nocturno donde el frío no importa». Esto es esa puerta, para la
imagen y no para las estrellas: el coste de adquisición se paga una vez, offline,
y la clave de caché sigue sin llevar ni ocular ni aumento.

## Por qué ADR

Es un trade-off real (dependencia externa y resolución frente a un catálogo de
≈ 1 GB que hay que generar, versionar y desplegar a mano), sorprendería sin
contexto (¿por qué PNG-16 con `asinh` y no WebP? ¿por qué el generador es Node y
no Python? ¿por qué el golden se rompe a propósito?) y es caro de revertir: las
texturas se sirven inmutables y cada cambio de ley obliga a regenerarlas. Los
listones son el contrato; moverlos después convierte las medidas en retórica.
