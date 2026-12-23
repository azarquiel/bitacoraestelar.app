Fecha: 2026-12-23
Estado: aceptado

Ticket #843 (hijo de #598). Toca producción: `resources/js/bitacora-gaia-render.js` y los datos
de `banco_globular/` (carpeta `r1v2_dr4/` y `manifiesto.json`).

Enmienda a: `0041-banco-del-globular.md` (release, cruce del campo y presupuesto de disco) y
`0042-ari-tercer-proveedor-de-la-sonda.md` (el banco ya no es DR3). Del 0041 no cambian el radio
(1,08°), el corte (G ≤ 20), el formato ni la elección de (C).

# 0065 · El banco del globular se sirve de Gaia DR4

## Contexto

El banco del globular salía de Gaia DR3 en los 143 globulares. #681 llevó a DR4 el proxy; #683, el
Avance, y dejó el banco en DR3 a propósito.

DR4 separa más estrellas en los núcleos densos. En M13, entre G 17 y 18, la completitud frente a
HST pasa de 0,427 a 0,734 (417 estrellas; tabla de
`0044-dr4-frente-a-dr3-en-campos-densos.md`).

Cambiar solo el nombre de la tabla no bastaba:

- La marca de estrella de campo sale de VB21, que da `source_id` de DR3. DR4 cambia algunos: sin
  traducirlos, esas estrellas de campo pasarían por miembros del cúmulo sin ningún aviso.
- El cliente trataba toda fila del banco como DR3 al pasar de G a V.
- DR4 trae más filas y el presupuesto del ADR 0041 era de 1,25 GB.

## Decisión

1. **Release.** Los 143 salen de `gaiadr4.gaia_source`. La release del generador es la del proxy
   (`GAIA_RELEASE` en `simulador_ocular/gaia_proxy.php`) y `scripts/test_banco_globulares.py`
   falla si se separan.
2. **Carpeta nueva.** Los ficheros van en `r1v2_dr4/`. Un `.bin` publicado no se reescribe nunca,
   así que una caché no puede mezclar releases. La carpeta DR3 (`r1v2/`) se queda en el servidor
   hasta verificar producción: volver atrás es subir el manifiesto anterior.
3. **Completitud.** Las filas de cada cúmulo igualan el `COUNT(*)` DR4 del servidor del que se
   bajan, o el generador falla y no escribe. 71 cúmulos se bajan de AIP y 72 de ESA: lo dice la
   columna `proveedor` de `docs/validacion/banco_globular_843_dr4.tsv`, que lleva el recuento de los
   dos. Sirven la misma tabla y solo difieren en 12 cúmulos, en una estrella cada uno: en el borde
   del cono, AIP cuenta alguna que ESA deja fuera. En los `.bin` son dos filas, a menos de 5·10⁻⁸°
   del borde (`docs/validacion/campo_843.txt`, columna `fuera`). Las celdas de un servidor no se
   mezclan con las del otro.
4. **Cruce del campo.** Los `source_id` de VB21 se traducen con `gaiadr4.dr3_neighbourhood`, solo
   con la pareja probable (`probable_match = 'true'`). El `COUNT(*)` no ve la marca y dejaría pasar
   un banco sin campo. Por eso el generador dice cuántas se quedan sin pareja en cada cúmulo y falla
   si en un lote del cruce faltan más de 10 (`MAX_SIN_PAREJA`): sería un CSV cortado, y ESA no dice
   cuántas filas tenía que traer. De las 594 109 de VB21, 1 754 cambian de `source_id` y 38 no
   tienen pareja, 3 como mucho en un cúmulo. Sin traducir, 1 515 filas de campo pasarían por
   miembros; 281 son de M12, que tiene 2 087 (`docs/validacion/campo_843.txt`).
5. **Cliente.** El manifiesto lleva `release`. El cliente marca con ella las filas del banco; sin
   esa clave son DR3. Cada fila conserva la suya, también si la franja exterior llega en otra.
6. **Presupuesto.** El dueño lo amplía de 1,25 a **1,75 GB**. El banco ocupa 1,400 GB: 107 713 764
   filas, ×1,072 sobre DR3 (`docs/validacion/banco_globular_843_dr4.tsv` y
   `docs/validacion/banco_globular_601_c.tsv`). No crecen todos: por cúmulo va de ×0,979 (NGC 6325)
   a ×1,866 (ω Cen), y 54 de los 143 tienen menos filas que en DR3
   (`docs/validacion/campo_843.txt`).

### Descartado

- **Un solo servidor para los 143.** El banco empezó en AIP, que sirve el espejo completo y admite
  celdas más grandes. Dejó de contestar la noche de la descarga, con 72 cúmulos por bajar. Esos
  salen de ESA, que corta el job anónimo a los 60 s: sus celdas son más pequeñas (`NIVELES` en
  `scripts/gen_banco_globulares.py`; `docs/notas/proveedores-gaia-dr4.md` §2.1).
- **Bajar las filas de ARI o GAVO.** ARI no contesta con `MAXREC` a partir de 199 999
  (`0014-adquisicion-gaia-por-regimen-de-densidad.md`) y GAVO no tiene DR4
  (`docs/notas/proveedores-gaia-dr4.md`).
- **Hacer el cruce en AIP.** No admite las listas largas de `source_id` y ESA sí
  (`docs/notas/proveedores-gaia-dr4.md` §2.1).
- **Escribir la release en cada `.bin`.** Obliga a un formato 3 y a tocar el lector, para un dato
  que es el mismo en los 143. El cliente ya lee el manifiesto antes que cualquier `.bin`.

## Límite que se hereda

No se recalibra `k`: vale 75 en las dos releases y su exceso en el núcleo con DR4 está declarado y
aceptado por el dueño (`0054-completitud-c-con-m10.md`). El anillo interior conserva 1,218 veces el
flujo del modelo en M13 (tope 1,155) y 1,146 en M5 (tope 1,102).

Medido desde los `.bin` del banco nuevo salen las mismas dos cifras
(`docs/validacion/nucleo_843.txt`). El banco no añade error a ese límite.

### 47 Tuc y ω Cen

`0050-desvio-del-nucleo-fuera-de-muestra.md` los dejó anotados con DR4: el primero traía muchas más
filas que en DR3 y el segundo no cuadraba con su recuento.

- **Filas.** Las de los dos igualan ahora su `COUNT(*)`, en AIP y en ESA. El cono de 47 Tuc de aquel
  ADR no cortaba en G y llegaba a 22,5 (`docs/validacion/dr4_722/ngc0104_dr4.csv`).
- **Repetidas.** DR4 trae parejas de filas a menos de 0,05″, cada una con su `source_id`: 2 152 en
  ω Cen y 661 en 47 Tuc. Pasa en 9 de los 143; donde más, en NGC 6522 y NGC 6528, que comparten
  campo: 11 754 (`docs/validacion/campo_843.txt`). No se quitan, porque qué filas se dibujan queda
  fuera de este ADR.
- **Núcleo.** El anillo interior conserva 1,202 veces el flujo del modelo en 47 Tuc y 1,196 en
  ω Cen; con DR3 eran 0,940 y 0,787 (`docs/validacion/nucleo_843.txt`). El exceso es del tamaño del
  de M13, pero ningún ADR les ha puesto tope.
- **Techo.** Si el cono de la vista trae más de 175 000 filas, el cliente dibuja las 40 000 más
  brillantes y reparte la luz del resto como cielo uniforme (`0041-banco-del-globular.md`). 47 Tuc
  no lo pasaba con DR3 y lo pasa con DR4 en las 11 vistas medidas: el cielo se aclara hasta 0,61 mag
  y la magnitud límite baja hasta 0,17. ω Cen ya lo pasaba en 9 de las 11; con DR4 lo pasa en todas,
  y son hasta 1,09 y 0,33. En ninguna se pierde una estrella visible: el corte queda más débil que
  la magnitud límite (`docs/validacion/techo_843.txt`). El núcleo apenas se mueve: 1,202 y 1,189
  (`docs/validacion/nucleo_843.txt`). Subir el techo es otra decisión, porque qué filas se dibujan
  queda fuera de este ADR.

## Consecuencias

- **Orden de publicación.** Primero el JS, después los `.bin` y el manifiesto el último. Un cliente
  viejo ignora la clave `release` y pasaría las filas DR4 a V con los coeficientes de DR3: hasta
  0,07 mag en el extremo azul (`0048-recalibrar-con-dr4-k-g-v-y-catalogo-aparte.md`).
- **Antes de subir el manifiesto**, `python3 scripts/gen_banco_globulares.py --servidor` mira la
  firma y el tamaño de los 143 `.bin` ya subidos. El código HTTP no basta.
