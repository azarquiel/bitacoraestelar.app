# 0014 — Adquisición de Gaia por régimen de densidad

Fecha: 2026-08-19 · Estado: medido · Derogada en parte por: [ADR 0033](0033-avance-de-gaia-y-complemento-debil.md) · Enmendada por: [ADR 0042](0042-ari-tercer-proveedor-de-la-sonda.md) (la sonda prueba ARI y ESA en DR4 antes de GAVO, #697; GAVO sirve DR4 y ya no DR3, #870), por [#691](#enmienda-691-2026-12-04) (techo 175 000), por [#703](#enmienda-703-2026-12-07) (la cadena en ESA DR4, GAVO de relevo) y por [#726](#enmienda-726-2026-12-11-aip-delante-en-la-cadena) (AIP delante; criterio 5 cumplido en #772)

## Contexto

La consulta de producción del proxy (`gaia_proxy.php`) era única para todo el
cielo: `ORDER BY Gmag + TOP 40000`. El estudio preregistrado (ADR 0030 — dos ejes de Gaia —, informes
`0030-dos-ejes-gaia/informe_e{1,2_e3,4}.md`) midió que:

- el coste dominante del TAP es el `ORDER BY`, no el área ni las filas devueltas;
- ~200 000 filas sin `ORDER BY` llegan en ~2-4 s;
- el `TOP 40000` es una **salvaguarda computacional**, no física: el límite
  físico de adquisición ya es el `mag` que manda el cliente (`magConsultaGaia`:
  equipo + aumentos + cielo + cola de glow + margen);
- en campos densos el `TOP 40000` amputa luz físicamente relevante: en M7
  elimina ~1,45 M de estrellas entre G≈15,2 y G≈19,3 con SB media ~21,1
  mag/arcsec², más brillante que un cielo oscuro (~21,9).

## Decisión

1. **`TOP 40000` deja de ser constante física.** Solo sobrevive en la consulta
   segura de campos densos, como truncamiento ordenado (cae lo más débil).
2. **Estrategia por régimen de densidad, autodecisoria** (sin conocimiento
   previo del campo; vale para cualquier posición del firmamento y cualquier
   catálogo de objetos):
   - **Sonda** sin `ORDER BY`, con `TOP = GAIA_TECHO_FILAS` (200 000) y
     `MAXREC` igual al techo. Si la respuesta no toca el techo, es el conjunto
     **completo** hasta el `mag` físico: se sirve tal cual, sin truncamiento y
     sin pagar la ordenación.
   - **Repliegue seguro** solo si la sonda toca techo (campo denso) o es
     ilegible: la consulta histórica `ORDER BY + TOP 40000`. Adquirir sin
     `ORDER BY` un campo que excede el techo del servidor sería un truncamiento
     arbitrario que puede perder estrellas brillantes; por eso el `TOP` no se
     elimina globalmente.
3. **El techo (200 000) es criterio de adquisición, no parámetro físico.** Es la
   referencia de la medición existente, no un valor definitivo; no debe migrar
   al modelo de observación. No hay frontera geográfica («bulbo»): decide el
   volumen real de cada campo.
4. **Tres poblaciones** (modelo conceptual, ver CONTEXT.md): individual
   (filas Gaia, pipeline actual), mezclada/truncada (existe solo en campos
   densos: hoy la sigue cortando el `TOP 40000`), y por debajo de `mag` físico
   (descartada por el `WHERE`). En campos no densos la población truncada es
   **vacía** por construcción: la sonda trae todo.

## Fondo agregado (fase 2 — implementada 2026-08-19)

Para campos densos, la solución no es transportar millones de filas sino los
**momentos** de la banda truncada, con el mismo principio de flujo
agregado/velo ya usado en cúmulos:

- El proxy, tras la consulta segura, pide al TAP los momentos de la banda
  `(corte, mag]` — `COUNT`, `SUM(POWER(10,-0.4*Gmag))` y el segundo momento
  `SUM(POWER(10,-0.8*Gmag))` para SBF — sin `ORDER BY` (medido en M7: 39 s,
  una vez por región, caché inmutable). Si el agregado falla, se sirve sin
  fondo: degradación, nunca bloqueo.
- Contrato: clave `fondo: {corte, n, flujo, m2, rad}` hermana de `data`,
  ausente cuando la población truncada es vacía — el cliente que solo lee
  `data` no se rompe.
- El cliente convierte el flujo en la SB media del velo (`veloSB`, en M7:
  21,0 mag/arcsec², que clava la estimación previa de 21,1) y la incorpora
  como **cielo extra** (`veloSB` en el objeto cielo): `ctxFotometrico` y
  `magLimite` suman su flujo al del sqm y TODO lo derivado (SBe, Cmin, nivel
  de fondo, magnitud límite) lo hereda sin ley nueva. El pipeline de
  estrellas individuales no se toca.
- Aproximaciones asumidas: velo uniforme sobre el campo (estadístico, sin
  estructura espacial) y G ≈ V frente a la escala del sqm.
- La placa del DSS NO lleva velo: la foto ya contiene ese resplandor y sería
  doble conteo.

Lo que este ADR fija es que ninguna solución puede simplemente ignorar la
población truncada (su pérdida es físicamente relevante, ver Contexto).

## Campos densos por TAP asíncrono (#505, 2026-10-24)

Medido del 11-10 al 23-10: en las densas había 1 éxito de 33. GAVO corta a
~20 s con un 500 («Query timed out… use TAP's async mode») y CDS se cuelga
hasta los 55 s. Bajar `mag` no lo arregla.

Medido en vivo el 2026-10-24 sobre M7 (0,89°, mag 19,5):

- La segura (`ORDER BY + TOP 40000`) como job UWS en GAVO **no termina**: ERROR
  a las 7200 s exactas, el `executionDuration` del servidor.
- En síncrono, todo el cono pasa de 20 s, incluso un `COUNT(*)`. M7 a 0,2° y
  el polo a 0,89° responden en 2-3 s, así que lo caro es el cono.
- Un agregado del cono entero en asíncrono sí termina: el histograma de G, en
  280 s (1 735 376 estrellas, corte de 40 000 en G ≈ 15,2).

Decisión:

- **Primero la vía síncrona de siempre**, ahora GAVO primero también en la
  segura: sonda, y si toca techo o falla, segura, fondo y espacial. Con el
  servidor sano es lo más rápido (la única densa que terminó en producción
  tardó 38 s). Si GAVO responde con el 500 de su límite síncrono, no se pasa a
  CDS: el campo es denso y CDS tampoco terminaría. El primer 202 llega a ~45 s
  (sonda + segura); el AC1 original de < 25 s se cambia por eso, a sabiendas.
- **Si la segura tampoco termina, una cadena de tres jobs** en
  `https://dc.zah.uni-heidelberg.de/tap/async`, ninguno con `ORDER BY`:
  1. **histograma** por centésima de G (`FLOOR(G·100)`), con `COUNT`, flujo y
     segundo momento por celda. Da la celda de corte `b` (la más alta tal que lo
     de debajo cabe en 40 000) y los momentos del fondo, exactos.
  2. **espacial**: el velo por celdas del cielo de la banda `FLOOR(G·100) ≥ b`.
     Si falla, se sigue sin él (velo uniforme, como en la vía síncrona).
  3. **datos**: las filas con `FLOOR(G·100) < b`, `TOP` y `MAXREC` 40 000. Tienen
     que ser exactamente las que contó el histograma; si no, es un error, no un
     truncado silencioso.

  Los tres usan la misma celda en el mismo servidor, así que la partición
  filas/fondo es exacta. El JSON final es el de siempre (mismas columnas, mismo
  orden, `fondo` y `fondo.espacial`). La única diferencia: `fondo.corte` cae en
  un borde de centésima (`b/100`), no en la estrella 40 000. Si el campo cabe
  entero en el TOP, se salta el espacial y no hay fondo. Esto autoriza el
  histograma previo en la vía asíncrona, que el ticket dejaba fuera de alcance
  como «COUNT previo»; el ADR 0030 (dos ejes) lo descartó por coste en síncrono, no aquí.
- **Un job por clave.** El estado de la cadena (paso, URL del job —la del
  `Location` del 303—, corte, momentos y celdas) se guarda como JSON en
  `<clave>.job`, junto a la entrada, con tmp + rename. Se lanza y se avanza con
  el `flock` de la entrada tomado. Mientras exista el `.job`, una petición que
  encuentra el lock ocupado responde 202 sin esperar.
  - GAVO ignora `PHASE=RUN` al crear el job, así que el RUN va en un segundo
    POST. Si se pierde, la fase `PENDING` lo reenvía.
- **Contrato 202.** Mientras la cadena no acaba, el proxy responde `202` con
  `{"pendiente": true, "reintentar_en": 15, "paso": N, "pasos": 3}` y repite
  `reintentar_en` en `Retry-After`. La respuesta lleva `Cache-Control: no-store`
  y no lleva ETag.
  - Un fallo de red o un 5xx al preguntar la fase también da 202 y conserva el
    `.job`, para que un tropiezo de GAVO no relance la cadena.
  - Cuando un paso acaba, esa misma petición lanza el siguiente y responde 202.
- **Fin.** Al acabar el paso de datos se monta el JSON, se escribe la entrada y
  se responde 200. El `.job` se borra **después** de escribir la entrada.
- **ERROR, ABORTED, ARCHIVED, 404 o caducado.** Responde 502 y borra el `.job`;
  la siguiente petición puede lanzar otra cadena. Un paso caduca si sigue sin
  acabar pasados 7200 s + 10 min desde que se lanzó. Un paso COMPLETED se
  recoge aunque nadie preguntara en horas: GAVO guarda el resultado ~48 h.
- **Cliente.** `fetchGaia` reconoce el 202 y espera `reintentar_en` con un
  `setTimeout` cancelable. Luego vuelve a preguntar, sin gastar el único
  reintento de los fallos. Lo cancelado no se reintenta. En cada 202 avisa a
  quien espere la entrada (`alPendiente`), también a quien se une tarde. El
  simulador y el formulario pintan `textoPendiente(info)`: el paso, y que hay
  que dejar la página abierta, porque la cadena solo avanza mientras alguien
  vuelve a preguntar (no hay cron en el hosting).
- **Log.** Estado nuevo `pendiente` y etapa nueva `async` (la cadena: jobs,
  fases y resultados). `?stats=1` cuenta los pendientes.
- Abierto: la duración de cada paso está medida solo en M7 y con GAVO
  degradado. Hay que medir M6, M8 y la ventana de Baade antes de afinar
  `reintentar_en`.

## Consecuencias

- Campos no densos (la mayoría del cielo): desaparece el coste del `ORDER BY`
  y desaparece el truncamiento; el cliente recibe la lista completa, sin
  cambios de contrato (mismas columnas; el cliente no asume ni orden ni tamaño,
  verificado).
- Campos densos: sobrecoste de la sonda (~2-4 s medidos) sobre una consulta
  ordenada de ~23-37 s que igualmente había que pagar; comportamiento final
  idéntico al actual.
- Caché del proxy: misma clave y misma inmutabilidad; solo cambia qué JSON se
  cachea la primera vez.
- Equivalencia verificada en vivo (Polo N): sonda y consulta segura devuelven
  el mismo conjunto estrella a estrella cuando no hay truncamiento; rama densa
  verificada en M7 (la sonda toca techo y repliega).

## Enmienda (#691, 2026-12-04)

El techo baja de 200 000 a **175 000** para todos los proveedores: ARI no responde
con `MAXREC` ≥ 199 999 y sí en 1-2,5 s con 175 000 (medido en #679,
`simulador_ocular/docs/notas/proveedores-gaia-dr4.md` §2). Es un solo techo porque `gaia_truncada`
lo compara con las filas recibidas: un `MAXREC` menor solo en ARI recortaría sin
detectarlo. Con él bajan `GAIA_PISTA_UMBRAL` (techo / 1,1 = 159 090, ADR 0033) y
`techoBanco` del cliente (ADR 0041). La caché no se invalida: una sonda cacheada
con menos de 200 000 filas era completa y lo sigue siendo.

Comprobado al ajustar: ninguna fixture de `scripts/fixtures/gaia/` pasa de 27 006
filas. En el banco, 79 de los 143 globulares pasan de 175 000 filas en total y 77
de 200 000. Solo los conos que caen entre 175 000 y 200 000 filas cambian: pasan a
la segura (40 000 más brillantes + fondo), como el proxy.

## Enmienda (#703, 2026-12-07)

La cadena asíncrona pasa a pedir Gaia DR4 a ESA (`gaiadr4.gaia_source`), con GAVO DR3 de relevo. _(Desde #870 GAVO sirve DR4: [ADR 0042](0042-ari-tercer-proveedor-de-la-sonda.md).)_
Medidas en `../validacion/cadena_dr4_703.txt`.

- **Orden.** ESA primero, GAVO después. Si ESA no crea el job (429 «cola llena», 5xx, sin
  respuesta), el primer paso se crea en GAVO. Los tres pasos de una cadena van al mismo
  proveedor: un corte calculado en DR4 no parte DR3.
- **Solo con cuenta.** ESA aborta los jobs anónimos a los 60 s; el histograma de M6 y de M7 no
  termina (abortado a 62 y 63 s). Con cuenta registrada el plazo es 7200 s. El proxy lee
  `usuario=` y `clave=` de `esa_gaia.ini`, fuera de la raíz web (`BITACORA_ESA_INI`, el
  directorio padre de `DOCUMENT_ROOT` o `~/.config/bitacora/`), y guarda la cookie de sesión en
  la caché, que no se sirve por HTTP. **Sin el fichero, la cadena va directa a GAVO**, como antes.
- **Plazo.** Un paso de ESA que sigue sin acabar a los **600 s** desde que se lanzó cae al
  relevo, igual que uno en ERROR, ABORTED o 404: la cadena se rehace en GAVO desde el
  histograma y el job de ESA se borra. Sin error visible para el observador; tarda más.
  Motivo de la cifra: con cuenta, el histograma de M7 tardó 3277 s en ESA, y la cadena entera
  de M7 tarda 480-862 s en GAVO. Esperar más a ESA cuesta más de lo que tarda el relevo.
- **Anotación.** La respuesta lleva `"release":"dr4"` si la cadena acabó en ESA y `"dr3"` si
  acabó en GAVO. La DR3 es definitiva, como antes: a diferencia de la sonda (enmienda #681 del
  ADR 0042) no se cachea como provisional, porque rehacer una cadena de M6 o M7 cuesta 5-20 min
  y en ellas el relevo es lo normal.
- **Un solo plazo por cono.** Al pasar al relevo se deja la marca `<clave sin desde>.relevo` en la
  caché. Durante un día, una cadena nueva de ese cono va directa a GAVO. Así la cadena sin
  `desde`, que el cliente pide al descartar el complemento DR3, no espera otros 600 s a ESA.
- **Sesión.** La de la cuenta dura entre 30 y 60 min (#711, dos repeticiones:
  `../validacion/sesion_esa_711.txt`); se renueva cada 900 s. Un 401 o 403 de ESA renueva la
  sesión una vez y repite la petición; si sigue en 401/403, o el login falla, la cadena pasa al
  relevo sin esperar el plazo. Tras un login fallido no se vuelve a entrar hasta pasados 900 s,
  para no bloquear la cuenta.

Medido con cuenta, 3 repeticiones, de punta a punta (mediana; GAVO solo entre paréntesis):
núcleo de M13 7,5 s en ESA, `dr4`, 21 300 filas (12,2 s, 15 248 filas); M6 916 s y M7 1103 s,
los dos por el relevo, `dr3`, mismas filas que GAVO solo (291 s y 822 s).

Consecuencia: los conos densos pequeños, como el núcleo de M13, salen en DR4 y el cliente pide
una sola cadena, con `desde=15` (ADR 0033, enmienda #683). M6 y M7 no terminan el histograma en
ESA dentro del plazo: salen en DR3 unos 10 min más tarde, y el cliente descarta el Avance DR4 y
pide otra cadena sin `desde`, que ya va directa a GAVO. Para que también salgan en DR4 haría falta un histograma más
barato en ESA (por ejemplo, partido en teselas), no un plazo más largo.

## Enmienda (#726, 2026-12-11): AIP delante en la cadena

La cadena asíncrona pide Gaia DR4 primero a AIP (`gaia.aip.de/tap/async`, `gaiadr4.gaia_source`,
sin cuenta), recomendado por el spike #710 (`../validacion/esa_teselas_710.txt`). Medidas en
`../validacion/cadena_aip_726.txt`.

- **Orden.** AIP, luego ESA (solo con cuenta), luego GAVO DR3 _(Desde #870 GAVO sirve DR4: [ADR 0042](0042-ari-tercer-proveedor-de-la-sonda.md).)_. Si un proveedor no crea el job,
  sigue el de detrás; si no puede seguir a mitad (ERROR, 404, plazo), la cadena se rehace detrás
  desde el histograma: los tres pasos van siempre al mismo proveedor. AIP no entra en la sonda
  ni en la segura (ADR 0042 sin cambios).
- **Formato y plazo del job.** AIP no sirve JSON (400): el job pide CSV y el proxy lo pasa al
  JSON del TAP al bajarlo (`NULL` y vacío son null). `EXECUTIONDURATION` no cambia la duración
  del job (queda en 30 s); la fija la cola: `QUEUE=5m` (300 s).
- **Plazo por paso: 200 s en AIP**, los 600 s del objetivo de #726 entre los tres pasos; en ESA
  siguen 600 s. Pasado el plazo, relevo.
- **Descarga.** Bajar el resultado de AIP tarda ~60 s aunque sea pequeño. El proxy le da 120 s
  y, si llega vacía, cortada o sin respuesta, la reintenta en la siguiente pregunta mientras el
  paso no caduque. El cliente espera 180 s por pregunta (antes 60 s).
- **Creación.** Un http 0 al crear el job se reintenta una vez (no un 429 ni un 5xx).
- **Marca de relevo.** Cualquier relevo (AIP o ESA) deja `<clave sin desde>.relevo` *después*
  de relanzar, así ESA conserva su turno detrás de AIP. Durante un día, una cadena nueva de ese
  cono va directa a GAVO.

Resultado medido (sin cuenta de ESA, 3 repeticiones, mediana): núcleo de M13 392,8 s, M6
560,7 s; M7 sin cifra limpia (el Mac entró en reposo durante sus tres repeticiones). Las 9
acaban en DR3. Solo 3 de 34 descargas de AIP trajeron cuerpo; las demás llegaron vacías a los
~60 s. **El criterio de #726 (M6 y M7 en DR4 por debajo de 600 s de mediana) no se cumple**
ese día. Frente a GAVO solo (#703, otro día: 12,2 s y 291 s), AIP delante suma ~250-400 s al
núcleo de M13 y ~270 s a M6. En producción, con cuenta, el núcleo de M13 seguiría acabando en
DR4 por ESA, pero tras esos cientos de segundos en AIP en vez de 7,5 s (derivado, no medido).
El plazo de 200 s por paso es nominal: se comprueba tras una descarga de hasta 120 s.

Dos cosas que decide el dueño antes de desplegar:

1. Si AIP va delante con este comportamiento de descarga, detrás, o fuera de la cadena hasta
   volver a medir un día en que entregue.
2. La DR3 de la cadena se cachea como definitiva porque, en #703, el relevo era lo normal en
   M6/M7. Con AIP delante esa premisa cambia: si AIP entrega, el relevo es la excepción y una
   DR3 definitiva tapa la DR4 que llegaría al día siguiente.

### Decisión del dueño (grilling 2026-12-12, comentario en #726)

Ese día 0 de 4 jobs de AIP dieron datos: llegan a COMPLETED con `nrows` en el XML, pero
todas las descargas cortan a los ~60 s (200 vacío o 504 con 636 B de HTML), incluso un
histograma de ~20 filas. Aun así:

1. **Prima DR4**: DR3 irá desapareciendo.
2. **Espera máxima de 10 min por campo denso.** El aviso del cliente dice «hasta 10 min» junto
   al «paso N de 3», sea cual sea el proveedor.
3. **AIP delante para todos los conos.** Elegir proveedor por radio queda descartado: la
   lentitud de ESA depende de la zona del cielo, no del tamaño (centro en M7: 0,1° tarda 4,5 s
   y 0,2° tarda 1580 s, `../validacion/esa_teselas_710.txt`). La carrera ESA/AIP queda como
   mejora futura.
4. **Corte general de 6 h.** Si un paso de AIP caduca sin resultado y hay relevo, la cadena se
   salta AIP en todos los conos durante 6 h (marca `cache_gaia/aip.corte`, clave `corte` del
   proveedor, `GAIA_AIP_CORTE`). Una descarga vacía suelta no corta, porque se reintenta dentro
   del paso. Un ERROR de AIP tampoco corta, porque no es «no entrega a tiempo». Pasadas las 6 h,
   el siguiente cono vuelve a probar AIP.
5. **El DR3 de la cadena caduca al día** (`.provisional`, `GAIA_PROVISIONAL_TTL`), como la sonda
   de #681, en vez de quedar definitivo. Coincide con el día en que la marca de relevo manda
   el cono directo a GAVO. Coste: rehacer la cadena DR3 de un campo denso una vez al día
   mientras AIP no entregue.
6. **Se despliega sin esperar a que AIP funcione.** El criterio 5 de #726 (M6 y M7 en DR4 por
   debajo de 600 s de mediana) queda abierto, y se vuelve a medir cuando AIP entregue.
   **Resultado (#772, 2026-12-20):** AIP vuelve a entregar y el criterio se cumple: 6 de 6
   cadenas de M6 y M7 en DR4, medianas 40,6 s (M6) y 48,9 s (M7), sin relevo ni corte de 6 h
   (`../validacion/cadena_aip_772.txt`). Medida de un solo día: no dice cuánto falla AIP.
