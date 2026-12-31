Fecha: 2026-12-31
Estado: medido, NO CUMPLE en todo (nueve de las catorce corregidas); enmendado por [ADR 0077](0077-preregistro-el-centro-de-una-galaxia-tambien-puede-venir-de-icrf2.md) (#924): ICRF2 entra en la regla 1, cambian las filas de la regla 4, una galaxia con ficha no se mueve sin ella y NGC 2470 sale de la lista
Enmienda a: [ADR 0073](0073-la-luz-de-la-galaxia-se-ancla-sin-sus-estrellas.md) (el límite «un núcleo a más de 4″ del centro del catálogo se toma por estrella»)
Ticket #924. Toca datos: `mapa/datos/posiciones_hyperleda.tsv` y lo que sale de él.

# 0074 · El centro de una galaxia va en su núcleo, y qué fuente lo dice

## Contexto

El simulador tiene por núcleo la fuente de Gaia a 4″ o menos del centro del catálogo (`PS1.centroGalaxiaAs`,
[0070](0070-preregistro-el-centro-de-una-galaxia-no-se-borra.md)). En catorce galaxias el centro del RC3 está a entre
4,6 y 8,5″ del núcleo: se toma por estrella, y la galaxia gana luz de más con 300 mm o pierde el núcleo con 80 mm.

Este prerregistro fija cómo se acepta un centro nuevo **antes** de consultar HyperLEDA, NED o Gaia para estas galaxias.

**Lo que ya se ha visto** (no cuenta como prueba):

- La distancia de cada fuente al centro del RC3 y su G: tabla del #924 y `anclaje_sin_estrellas_915.txt`.
- La posición de SIMBAD cae a 0,0″ de la fuente de Gaia en once de doce y a 1,0″ en IC 342 (mismo fichero).
- En NGC 4026 y NGC 2470 la fuente está a 0,3″ del pico de la foto o en él (`posthoc.txt`), y pierden el 25,3 y el
  36,2 % de sus 2″ centrales con 300 mm 300x (`muestra.txt`, medido alrededor del centro del RC3).
- NGC 3313 tiene su fuente a 4,5″ del RC3 y a 6,0″ de SIMBAD (#924).
- El pico de NGC 5548 queda en el 2 % y el de NGC 4151 en el 13 % con 80 mm. Solo lo dice el #924; no hay fichero.

## Decisión

**F** es la fuente de Gaia DR4 (`gaiadr4.gaia_source`) cuya G y cuya distancia al centro del RC3 son las de la tabla del
#924, o las de `posthoc.txt` en NGC 4026 y NGC 2470: a 0,1 mag y 0,15″ o menos. Tiene que haber una y solo una.

### Regla 1. Qué posición se escribe

1. **HyperLEDA**, Paturel+ (2003), VizieR VII/237, por el PGC del RC3: la misma fuente que el resto del fichero. Se
   redondea a 0,1 s y 1″, como va en la tabla, y **ya redondeada** se mide su distancia a F. Si es de **2,0″ o menos**,
   se escribe.
2. Si no, **NED** (ObjectLookup por PGC, `Preferred.Position`), con el mismo redondeo y el mismo 2,0″, y solo si el año de
   su `RefCode` es anterior a 2016. Sin `RefCode`, no cumple.
3. Si ninguna de las dos cumple, el centro no se mueve.
4. Aunque cumplan, no se mueve si la regla 2 dice que F es una estrella.

Se consultan y se apuntan las dos para las quince. Si una cumple y la otra no, se escribe la que cumple y la PR explica la
diferencia. Nunca se escribe la posición de Gaia ni la de SIMBAD: compararlas con F sería compararla consigo misma.

**Independencia.** VII/237 es de 2003 y la primera entrega de Gaia, de septiembre de 2016: HyperLEDA no puede haber
copiado a Gaia. En NED lo garantiza el año de la referencia.

**Por qué 2,0″.** El caso malo es una fuente externa que siga en el centro del RC3. El más cercano está a 4,6″ de F
(UGC 6132 y NGC 4569). El redondeo mueve la posición 0,9″ como mucho (0,05 s = 0,75″ en AR y 0,5″ en Dec), así que el
caso malo da 3,7″ o más en las catorce: rechazado con 1,7″ de margen. El centro escrito queda a 2,0″ de F como mucho, la
mitad del radio de 4″.

**Aviso.** HyperLEDA y NED difieren 1,6″ de mediana y 5,6″ en el p90 en las 91 de `posiciones_867.txt`. Son otras galaxias,
pero que alguna de las catorce no cumpla no sería raro.

### Regla 2. ¿Es F una estrella?

Con Gaia DR3 (`gaiadr3.gaia_source`), que es donde está calibrado el umbral de RUWE. Se toma la fuente de DR3 más cercana
a F, a 0,5″ o menos y con 0,5 mag o menos de diferencia en G; si no hay, «sin dato».

- **Estrella:** solución de 5 o 6 parámetros, RUWE < 1,4, y `parallax_over_error` ≥ 5 o S ≥ 5. S es la significación del
  movimiento propio entero, con sus errores y su correlación: S² = μᵀ C⁻¹ μ. Un paralaje negativo no cuenta.
- **Quieta:** solución de 5 o 6 parámetros, RUWE < 1,4 y ninguna de las dos. Es lo que se espera de un núcleo.
- **Sin dato:** todo lo demás.

«Quieta» y «sin dato» no prueban que sea un núcleo; no estorban a la regla 1. La regla solo se ha podido contrastar con
núcleos activos: en uno extenso Gaia puede ver un movimiento falso. Si eso veta a una de las catorce, no se mueve.

El azar no entra en el juicio: estas galaxias se eligieron por tener una fuente cerca, y una probabilidad por azar
calculada como si no fuera así no valdría.

**Controles**, en los mismos campos y con el mismo G:

- **Positivo:** de las estrellas de G 13 a 16,5 a entre 60 y 600″ de las quince galaxias, con RUWE < 1,4, el 90 % o más
  salen «estrella». Tiene que haber 100 o más. Se apunta qué fracción tiene RUWE ≥ 1,4.
- **Negativo:** de NGC 4151, NGC 5548, NGC 1275 y UGC 6132, núcleos activos conocidos, ninguna sale «estrella» y dos o más
  salen «quieta».

Si un control falla, la regla 2 no juzga: el punto 4 de la regla 1 no se aplica, la PR lo dice, y NGC 3313 va al caso 4.

### Regla 3. NGC 3313

**El centro según la foto, C.** El punto alrededor del cual la galaxia es más simétrica al girarla 180°: el que hace mínima
Σ|I(c+d) − I(c−d)| / Σ(I(c+d) + I(c−d)), con d de 5 a 20″, sobre la foto de PS1 de producción (`PS1.banda`) con el cielo
restado, y c en una rejilla de 0,25″ a 8″ o menos del centro del RC3. No entran los píxeles sin dato, los que están a 5″ o
menos de F ni los que están a 3″ o menos de otra fuente de G ≤ 20, ni sus opuestos. C no mira ni el pico de F ni ningún
catálogo de galaxias.

**Externa válida:** HyperLEDA, o NED si cumple lo del año, ya redondeada.

1. F es **estrella** por la regla 2, y C está a más de 2,0″ de F: es una **estrella**. El centro no se mueve.
2. F no es estrella, C está a 2,0″ o menos de F, y una externa válida también: es el **núcleo**. Se mueve por la regla 1.
3. F no es estrella, C está a más de 2,0″ de F, y una externa válida está a 2,0″ o menos de C: **no es el núcleo**. El
   centro no se mueve.
4. Cualquier otro caso: **sin decidir**, y el centro no se mueve aunque la regla 1 lo permita.

El caso malo del 3 es que F sea el núcleo y las dos externas sigan en el centro del RC3. Lo rechaza C, que caería en F.

**Controles de C**, antes de mirar NGC 3313:

- **F es el núcleo:** en NGC 4026 y NGC 2470, cuyo pico ya se conoce, C cae a 2,0″ o menos de F; y en 12 o más de las
  catorce.
- **F no es el núcleo:** en las catorce se suma a la foto una estrella de G 13,72, la de NGC 3313, a 4,5″ del núcleo (cuatro
  veces: N, S, E y O), y se tapan 5″ alrededor de ella en vez de alrededor de F, que se tapa a 3″ como cualquier otra
  fuente de G ≤ 20. C sigue a 2,0″ o menos del núcleo en el
  85 % o más de las 56 pruebas. La estrella es A·(1 + r²/s²)^(−3/2), con s = 0,72″ (1,1″ de anchura a media altura,
  `PS1.seeingAs`) y alas r⁻³, la ley de `ps1RadioMascaraAs`. A = 10^(−0,4·13,72) / (2π s² k), donde k es la escala de cuentas
  a flujo que pone `ps1AnclarACatalogo` en esa galaxia con el catálogo de antes, sin límite de magnitud y sin F en la lista
  de estrellas: con ella k saldría hasta ×5 y la estrella de prueba, demasiado débil.

Si falla uno, C no juzga y NGC 3313 va al caso 4.

### Regla 4. «Ninguna pierde el núcleo»

Se monta el parche de producción con el catálogo de antes y con el nuevo: las catorce con 80 mm 30x, y NGC 4026 y
NGC 2470 también con 300 mm 300x, SQM 21,5. Se mide **alrededor de F**, no del centro del catálogo, que cambia, y en la
foto ya sin las estrellas quitadas pero **antes de anclarla** (`limpio` en `scripts/lib_parche_produccion.js`), con el
cielo restado. El anclaje multiplica la foto entera por un factor y taparía parte de la pérdida; ahí aún no ha entrado.

- **P** = 1 − (luz en los 2″ centrales) / (la misma, montada sin límite de magnitud, que no quita ninguna estrella de la
  galaxia). Los píxeles sin dato en la segunda se saltan en las dos; los que falten solo en la primera cuentan cero, porque
  son luz quitada.
- **Pico** = máximo en esos 2″ / el mismo máximo sin límite. Se apunta; no juzga.

**Listón: P < 5 % en las 16 filas**, el del 0070.

- **Control positivo:** con el catálogo de antes, NGC 5548 y NGC 4151 con 80 mm, y NGC 4026 y NGC 2470 con 300 mm, dan
  P ≥ 5 %. Si alguna no, la medida no ve el fallo y no vale.
- **Control nulo:** las 16 filas otra vez, sin las fuentes cuya máscara llega a los 2″ de F, quitadas en las dos fotos.
  |P| ≤ 1 % en todas. La fila que no lo cumpla no juzga hasta saber por qué. Se guarda con el resto en `docs/validacion/`.

Si una falla por **otra** fuente (a más de 4″ del centro nuevo y con la máscara dentro de los 2″), se dice cuál. No se
cambia ni el centro ni el radio para que pase.

### Regla 5. La luz con 300 mm 120x

El listón es el del ticket: el factor de cada una de las doce, a un 5 % o menos de la columna «Debería»; la que se aparte
más se explica una a una. No hay grado de libertad: el centro ya lo ha fijado la regla 1. El caso malo es no mover el
centro. Lo rechaza en once de las doce, de NGC 4569 (un 9,8 % de más) a UGC 6132 (un 410 %); en NGC 3031, por poco: ×1,34
frente a ×1,27, un 5,5 %, y las cifras del ticket van redondeadas. **En IC 342 no distingue** (×11,74 frente a ×11,51, un
2,0 %). A esas dos las juzgan las reglas 1 y 4.

### Regla 6. Las dos fichas del banco DSO

NGC 1068 y NGC 3031, con el arnés de #560 (`scripts/harness_nucleo_republicacion.js`, media de 30″). Su cuadrado va en el
centro de la imagen, que se mueve 7,6 y 5,2″, así que se le añade medir **alrededor de F** en las dos fichas. Ahí el listón
es el suyo, **0,05 mag/″²**; si no lo cumple, la ficha no se sube. La medida en el centro se apunta y no juzga. La PR dice
cuántas fichas se han generado; publicarlas es del dueño, y el ticket lo recoge cuando estén subidas.

### Regla 7. Qué cambia en el catálogo, y qué lo vigila

- **Por nombre, antes y después:** solo cambian las filas movidas, y en ellas solo la posición. El cruce con S4G va a 20″ y
  las compañeras a 10′, y el traslado no pasa de 10,5″ (8,5 + 2,0). Si cambia algo más, se dice la causa.
- **Test:** `scripts/test_galaxias_sin_bt.js` compara el centro del catálogo con la posición de F, guardada en
  `scripts/fixtures/gaia/`: a 4″ o menos en las catorce. No la compara con la tabla de donde sale el centro.

### Si algo no cumple

Si una de las catorce no se mueve, si una fila de la regla 4 no pasa **o no llega a juzgarse** (falla su control nulo o el
positivo), si una ficha de la regla 6 no cumple o si NGC 3313 queda sin decidir, el criterio del ticket queda **sin
cumplir**: consta en el informe, el #924 no se cierra y decide el dueño.

Si una ficha no cumple, la fila de esa galaxia tampoco se mueve en el catálogo: ficha y centro van juntos.

Si NGC 3313 se mueve, entra en la regla 4 con 80 mm y en la regla 5 con ×1,60 de «Debería», que es lo que da el #924 sin
contar esa fuente.

## Resultado (2026-12-31)

Las reglas de arriba no se han tocado después de medir. Salidas completas: `simulador_ocular/docs/validacion/centros_924.txt`.

**Regla 1. Cumplen diez de catorce, y se mueven nueve.** HyperLEDA: A 0738+49 y NGC 931. NED: NGC 5548, NGC 4151, NGC 2681,
NGC 4569, NGC 3521, IC 342 y NGC 4026. Quedan a entre 0,09 y 0,81″ de F. No se mueven:

- **NGC 1068.** Cumple (HyperLEDA a 1,37″), pero su ficha del banco no se pudo regenerar: PS1 contestaba HTTP 400 a todo
  recorte FITS. La regla solo prevé una ficha que no cumple, no una que no se puede hacer. Dejar el centro quieto hasta
  tenerla es una decisión tomada después de ver los datos, por la misma razón: que ficha y centro vayan juntos.
- **UGC 6132, NGC 1275 y NGC 3031.** NED las pone a 0,26, 0,46 y 0,15″ de F, pero su referencia es de 2016, 2019 y 2017. El
  corte de 2016 no se afloja después de ver los datos: lo decide el dueño. La de UGC 6132 (AJ 151, 79) salió el 25 de febrero
  de 2016, antes de la primera entrega de Gaia: no puede venir de ella, aunque la letra de la regla la excluya.
- **NGC 2470.** HyperLEDA y NED caen a 7,83 y 10,60″ de F. Lo que hay en F parece una estrella: véase la regla 2.

**Regla 2. No juzga.** El control positivo pasa (1042 de 1042 estrellas de campo) y el negativo falla: el núcleo activo de
UGC 6132 sale «estrella» con S = 6,8, y ninguno de los cuatro sale «quieta». NGC 931 también sale «estrella» (S = 6,1); como la
regla no juzga, no la frena, y HyperLEDA pone su centro a 0,62″ de F. Un listón de 5 es poco para núcleos.

**Regla 3. No juzga.** C cae a 2,0″ o menos de F en 9 de 14 (listón, 12) y acierta 38 de 56 estrellas falsas (68 %; listón,
85 %). **NGC 3313 va al caso 4: sin decidir, y no se mueve.**

Visto después de la regla, y por eso no cuenta como veredicto: la fuente de NGC 3313 tiene paralaje/error 79,0 y S = 724,7, y
la de NGC 2470, 16,7 y 212,5. El núcleo que más se le acerca llega a S = 6,8. Las dos parecen estrellas de la Vía Láctea. Si lo
son, dejar esos centros donde están es lo correcto, y en NGC 2470 el ticket se equivocó al darla por núcleo;
su línea del test seguirá en rojo hasta que el dueño decida si sale de las catorce.

**Regla 4. Pasan nueve de dieciséis filas en la rama.** Los controles cumplen: con el catálogo de antes las dieciséis pierden del
82,7 al 99,9 %, y la nula da 0,00 % en todas. No pasan UGC 6132, NGC 1275, NGC 3031, NGC 1068 y las dos filas de NGC 2470,
que no se mueven, e IC 342: baja de 97,8 a 15,6 % y su pico sube del 1 al 100 %. El núcleo ya se ve; lo que le falta sale de
las dos fuentes de Gaia que tocan sus 2″ y quedan a más de 4″ del centro: G 18,0 a 4,3″ y G 19,4 a 4,4″. NGC 1068, con el centro nuevo y la ficha de hoy, pasa (2,1 %).

**Regla 5. Cumplen siete de doce** (×1,000 en NGC 5548, NGC 4151, A 0738+49 y NGC 931; NGC 2681 ×1,265, NGC 4569 ×1,315 y
NGC 3521 ×1,011). Cuatro no se mueven y siguen como estaban. IC 342 da ×9,93 y no ×11,51: el «Debería» del ticket solo
descuenta el núcleo, y el centro nuevo protege además otras 19 fuentes a menos de 4″. Quitarlas con el centro viejo da ×9,83.

**Regla 6. Sin medir:** ninguna ficha generada. La de NGC 3031 no toca, porque su centro no se mueve.

**Regla 7. Cumple en lo que cambia:** 5187 galaxias antes y después, en el mismo orden; cambian las nueve movidas, y solo su
posición. El test sale rojo por las cinco que no se mueven y está en `ESPERADOS` con el #924.

## Lo que pide `CODING_STANDARDS.md`

- **Caso malo rechazado:** reglas 1 (3,7″ frente a 2,0″), 3 (lo rechaza C), 4 (25,3 % frente a 5 %) y 5 (salvo IC 342).
  En la 6 es una ficha que se apaga: las de #560 cambiaron de 0,5 a 3,3 mag/″², diez veces el listón o más.
- **Potencia en todo el rango libre:** no aplica, ningún parámetro se ajusta. El caso malo de la regla 1 se ha mirado en las
  catorce distancias, de 4,6 a 8,5″.
- **Referencia no degenerada:** la referencia de la regla 4 es la misma foto sin quitar estrellas, no una fila juzgada.
- **Grados de libertad y forma frente a amplitud:** no aplica, no hay ajuste. La regla 4 mide antes del anclaje.
- **Signo predicho:** en las que se muevan, P baja en la regla 4 y el factor baja en la regla 5.
- **Alcance:** las catorce y NGC 3313. NGC 147, NGC 918, NGC 2935, UGC 12234, NGC 4856 y NGC 536, y cualquier fuente de
  G > 15,4 fuera de NGC 4026 y NGC 2470, quedan fuera y sin medir.
- **Controles del mismo régimen y control nulo medido:** regla 2 (mismo G y campos, solo núcleos activos), regla 3 (las
  catorce) y regla 4 (el catálogo de antes, y una nula corrida).
- **Juez que no supone la constante:** el radio de 4″ no se barre. La regla 4 mide alrededor de F, sin usarlo.

### Alternativas descartadas

- **Escribir la posición de Gaia.** Dejaría el centro a 0,0″, pero si F fuera una estrella nada lo delataría.
- **Subir el radio de 4″.** A esa distancia también hay estrellas de verdad; el ticket lo deja fuera.
- **Tolerancia de 4″.** Deja pasar el caso malo: una fuente externa en el centro del RC3 puede dar 3,7″.
- **Buscar un segundo pico en la foto de NGC 3313.** El ruido da varios máximos en un círculo de 2″: saldría siempre.

## Revisión del prerregistro

Un subagente con contexto limpio revisó 1e4ffb5, antes de consultar nada, y dio diez huecos. Cerrados aquí:

1. Regla 4: dividir P por la escala dejaba pasar una pérdida del 20 %. Se mide antes del anclaje.
2. Regla 3: con las externas en el centro del RC3 decía «no es el núcleo». Ahora decide C, con sus controles.
3. Faltaba la consecuencia de no cumplir: «Si algo no cumple».
4. Quedaban elecciones abiertas: quién es F, el cruce con DR3, cuándo se redondea, el `RefCode` de NED, S y qué pasa si la
   regla 2 no juzga.
5. Los controles de la regla 2 podían pasar sin probar nada: mínimos de 100 estrellas y dos «quietas».
6. La nula de la regla 4 no estaba corrida: se corre.
7. La regla 6 no decía qué listón rige alrededor de F ni qué pasa si falla.
8. Los criterios 1 y 6 no tenían regla: regla 7.
9. NGC 3313, si se mueve, no estaba en las reglas 4 y 5.
10. Origen de las cifras: el 25,3 y el 36,2 % son de `muestra.txt`; el 2 y el 13 % solo están en el ticket; fuera las
    3.000 estrellas por grado cuadrado, que no tenían origen.

El mismo subagente revisó c4234c7, también sin consultar nada. Dio por cerrados los diez y encontró cuatro más:

1. El segundo control de C tapaba un círculo sin poner ninguna estrella, y lo que se teme son sus alas: con un bulbo débil, C
   se va hacia ella y el control seguía en verde. Ahora se suma la estrella.
2. El caso 4 de la regla 3 no decía que el centro no se mueve.
3. «Si algo no cumple» no cubría las filas sin juzgar ni una ficha rechazada.
4. La regla no estaba en el ticket. Se publica en el #924, con el SHA de este texto, antes de la primera consulta.

En la tercera revisión (716b5a9 y c88a34e, con el arnés) encontró tres. Se cierran con el cambio que propuso él mismo, sin una
cuarta:

1. La k de la estrella de prueba contaba F como estrella, y la dejaba hasta 1,8 mag más débil: el control salía verde de más.
2. En el arnés, un servicio que no contesta contaba como «no cumple» y pasaba a la otra fuente. Ahora la fila se repite; solo
   es «no cumple» que el servicio conteste que no tiene ese PGC.
3. En el arnés, una fila de la regla 4 con la nula fallida salía como «pasa». Ahora sale «no juzga» y cuenta como no cumplida.
