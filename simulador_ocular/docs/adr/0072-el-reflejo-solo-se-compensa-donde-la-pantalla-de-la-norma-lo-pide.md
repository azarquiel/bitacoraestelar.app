Fecha: 2026-12-30
Estado: aceptado por el dueño el 2026-12-30, con el criterio elegido **post hoc**
Corregido el 2026-12-30, al cerrar el #857: la tabla del globular separa reflejo y compresión. La decisión no cambia.
Ticket #857 (nace de #856, épica #590). No cambia ningún píxel de producción.
Aclara: `0007-una-sola-capa-fisica-por-investigacion.md`, y cómo lo citan los ADR 0057, 0059, 0064 y 0071.

# 0072 · El reflejo de la pantalla solo se compensa donde hace falta incluso con la pantalla de la norma

## Contexto

La luz difusa con flujo calibrado se pinta como luminancia sumada a la del cielo (ADR 0057, 0059 y 0064). Desde el ADR
0069, la imagen de PS1 lleva además una compensación del reflejo de la pantalla (`FOT.REFLEJO_PANTALLA`, 0,01). El
globular, la niebla y el velo no la llevan. El #857 pide decidir si pasan a llevarla o escribir por qué no.

La diferencia no puede apoyarse en la historia de cada ticket ni en el tipo de objeto. Hace falta un criterio que se
pueda medir.

## Decisión

**Toda la luz difusa con flujo calibrado se pinta como luminancia. El reflejo de la pantalla se compensa en una capa solo
si, sin compensarlo y con la pantalla de referencia de IEC 61966-2-1 (0,25 % del blanco), algún objeto de la capa enseña
a 2 mm o a 1 mm de pupila de salida menos del 70 % de lo que enseña a 5 mm.**

- **«Enseña»** es la parte de los píxeles visibles para el modelo del ojo cuyo contraste en pantalla, con el reflejo
  sumado, llega a 0,06. Es el juez del ADR 0069 (L1).
- **La unidad es la capa.** Un objeto que falla basta para compensarla entera.
- **Resultado:** la imagen de PS1 se compensa; el globular, la niebla y el velo, no. Es lo que ya hace producción.

| Capa | Pantalla 0,25 % (decide) | Pantalla 1 % (informativa) | Se compensa |
|---|---|---|---|
| Imagen de PS1, 8 objetos | cumplen 3 de 8, a 200 y a 400 mm | 0 de 8, a 200 y a 400 mm | sí |
| Globular, M13 y M5 a 200 y 400 mm | cumplen 4 de 4 | 0 de 4 | no |
| Niebla, M11 y NGC 7789 a 200 y 400 mm | cumple donde hay algo visible | cumple donde hay algo visible | no |
| Velo, M7 y M24 | cumple | falla a 1 mm, con menos del 1 % de los píxeles visibles | no |

### Lo que se acepta

- **El globular cumple con 0,25 % y falla con 1 %.** Parte de lo visible que enseña, con la pantalla al 0,25 / 1 / 5 / 7 %:

  | Objeto | 5 mm | 2 mm | 1 mm |
  |---|---|---|---|
  | M13, 200 mm | 100 / 100 / 81 / 73 | 100 / 79 / 41 / 32 | 95 / 48 / 16 / 10 |
  | M13, 400 mm | 100 / 100 / 73 / 65 | 100 / 70 / 33 / 25 | 88 / 40 / 11 / 6 |
  | M5, 200 mm | 100 / 100 / 80 / 69 | 100 / 76 / 35 / 26 | 93 / 41 / 11 / 7 |
  | M5, 400 mm | 100 / 100 / 70 / 60 | 100 / 65 / 27 / 20 | 85 / 33 / 8 / 5 |

  Se acepta porque compensarlo rompe el tope de 0,5 del #780 (L2 del ADR 0057), que pide que el glow se apague al subir
  los aumentos. Razón del glow solo entre 1 mm y 5 mm:

  | Ley | M13, 200 mm | M13, 400 mm | M5, 200 mm | M5, 400 mm |
  |---|---|---|---|---|
  | La servida, sin compensar | 0,158 | 0,144 | 0,180 | 0,168 |
  | Ley del 0069 con 0,0025 | 0,547 | 0,530 | 0,593 | 0,586 |
  | Ley del 0069 con 0,01 | 0,767 | 0,765 | 0,807 | 0,816 |
  | Solo el reflejo de 0,0025, sin comprimir | 0,461 | 0,446 | 0,548 | 0,500 |
  | Solo el reflejo de 0,01, sin comprimir | 0,725 | 0,631 | 0,935 | 0,841 |

  La ley del ADR 0069 lleva dos cosas: el reflejo y la compresión de lo que no cabe hasta el blanco. La compresión sube
  la razón, porque baja más el glow de 5 mm. Con 0,0025 y sin comprimir, el tope lo pasa solo M5 a 200 mm, pero el
  listón del ADR 0057 sigue sin cumplirse: pasan 2 de 4 parejas y pide 3 (en M13 a 400 mm y M5 a 200 mm falla la forma
  del brillo con estrellas, L1). Con 0,01, el valor de producción, no pasa ninguna.

  La compresión solo hace falta donde se suma el reflejo: es lo que evita que un objeto compacto se queme al subirlo
  (ADR 0069). Una capa sin compensar no la necesita, así que las dos van juntas y las decide el mismo criterio.

- **El velo pierde a 1 mm con la pantalla al 1 %** lo poco que tiene visible: el 0,8 % de los píxeles en M24 y menos del
  0,05 % en M7, a 40×.
- **La niebla no pierde nada con la pantalla al 1 %.** Falla con el 5 %: M11 a 200 mm y 2 mm pasa de 100 a 0. A 1 mm no
  tiene ningún píxel visible, y NGC 7789 no lo tiene en ninguna celda: ahí no hay nada que juzgar. Compensarla pintaría
  12,37 DN donde el modelo del ojo no ve nada (M11, 200 mm, 1 mm), en lugar de 0,71.

No hay evidencia de defecto en la niebla ni en el velo con lo medido: solo M11 a 200 mm, M7 y M24 tienen algo visible a 5 mm
y también a 2 o 1 mm. Eso no demuestra que no lo haya.

### Por qué hay dos reflejos

- **0,25 % decide quién necesita la compensación.** Es la pantalla de referencia de la norma y la más favorable de las
  medidas. El criterio es permisivo a propósito: compensa solo lo que falla incluso en el mejor caso.
- **0,01 calcula la compensación.** Es una constante elegida entre los dos casos de la norma, 0,0025 y 0,07; de dónde
  sale y qué cuesta está en la enmienda del ADR 0069. No representa una sala a oscuras: con un blanco de 80 cd/m² y una
  pantalla que refleja el 1 % de la luz son unos 250 lux (0,8 · π / 0,01); si refleja el 5 %, unos 50.

### Por qué se compensa entera la imagen de PS1

Con 0,25 % cumplen 3 de 8 (NGC 3031, NGC 4594 y NGC 1952). Aun así se compensa en todos los objetos:

- Compensar por objeto pondría dos leyes en la misma vista cuando hay dos galaxias, y un salto entre objetos parecidos
  por unas centésimas: NGC 7635 suspende a 200 mm con un 0,70 que lo es solo por redondeo (a 400 mm, 0,69).
- La ley del ADR 0069 se midió y se aceptó entera, con sus 20 objetos reservados.
- Al globular no se le aplica otra vara: pasa porque cumplen sus cuatro parejas, no la mayoría.

Con la compensación y la pantalla al 7 % cumplen 6 de 8 a 200 mm; fallan NGC 5457 y NGC 7635. La ley no cubre la oficina
de la norma.

### El ADR 0007 no pide una sola ley

El ADR 0007 dice que al investigar una discrepancia se cambia una capa cada vez. Habla del método, no de cuántas leyes
puede haber. Los ADR 0057, 0059, 0064 y 0071 lo citan como si prohibiera dos leyes para la luz difusa: esa lectura no
vale. Lo que justifica o no una segunda ley es el criterio de este ADR. Sus textos quedan como se escribieron, con una nota que enlaza
aquí. Sus deudas siguen vivas por motivo propio: las placas DSS (#822) porque no tienen flujo absoluto, y la suma de luz
y estrella (#892) porque más luz da menos nivel.

## Alternativas descartadas

- **Compensar todas las capas.** Con la ley del ADR 0069 rompe el tope del #780 en las cuatro parejas, con 0,0025 y con
  0,01. Sin comprimir y con 0,0025 lo rompe una, y el listón del ADR 0057 queda en 2 de 4.
- **Quitar la compensación a la imagen de PS1.** Vuelve el defecto del #856: 0 de 8 con la pantalla al 1 %.
- **Juzgar con el 1 %.** El globular pediría una compensación que su propio listón prohíbe. Los dos no caben a la vez.
- **Justificarlo por tipo de objeto.** No dice qué hacer con una capa nueva.

## Límites

- **Post hoc.** El 0,25 % se eligió viendo ya que separa las capas. A su favor: sale de la norma, no de estos datos. El
  70 % no se ajustó aquí: es el R_MIN de los ADR 0067 y 0069. En el 0067 nació post hoc; en el 0069 quedó fijado antes de
  medir sus objetos reservados. El dueño acepta los dos.
- **Prerregistrado desde hoy.** Para cualquier capa u objeto que se mida después, 70 %, 0,25 %, 0,06 y las pupilas 5, 2 y
  1 mm quedan fijados. Moverlos pide una enmienda antes de medir.
- **Dos definiciones de «visible».** En la imagen de PS1 y el globular se exige un contraste real de 0,09; en la niebla
  y el velo, el umbral del modelo del ojo (Cmin). Son las de sus propios arneses.
- **Alcance.** SQM 21, transmisión 0,9, luz difusa sin estrellas. Dos globulares, dos nieblas y dos campos de velo (M7 a
  40× y 80×, M24 a 40×). La imagen de PS1 sin compensar es la servida antes del ADR 0069 (10f50ba8). Las placas DSS
  quedan fuera.
- **Norma.** Se cita por la lectura que recoge la enmienda del ADR 0069.
- **Revisar si** cambia el tope del #780, se conoce el reflejo real de las pantallas de los usuarios o se añade una capa
  difusa.

Medidas en `simulador_ocular/docs/validacion/857/`, con sus órdenes en `ordenes.txt`; las de la imagen de PS1 a 200 mm y
1 %, en `simulador_ocular/docs/validacion/856/deriv_d200_hoy_0069.txt`.
