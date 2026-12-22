# Prerregistro — el ancla de M33 sobre las isofotas de de Vaucouleurs y el ancla de Herschel (#346)

Fecha: 2026-12-21. Enmienda del ancla de `scripts/harness_cruce_crumey.js`.
Este commit lleva solo esta declaración y la tabla de datos; la medida va en
un commit posterior, y el historial de git lo verifica. Ningún listón se
retoca tras ver la salida: uno que parezca mal formulado se registra como NO
PASA y la decisión queda para el dueño del ticket.

## Qué cambia y por qué

El ancla de M33 de `cruce_crumey_banco.md` no pasó: con el Sérsic del catálogo
la tangencia cae en 20,93′ y 22,80, y el barrido de cielo recorre 1,25′. No se
pudo decir si fallaba el perfil o la implementación, porque faltaban las
isofotas que usó Crumey (§3.1, Fig. 12).

Ahora hay una transcripción de esa fuente: de Vaucouleurs 1959, ApJ 130, 728,
Tabla 2, en `isofotas_m33_devaucouleurs1959.csv`. El ancla pasa a medirse
sobre esa tabla, que es la que separa las dos causas. La rama con telescopio,
que no tenía ancla, gana una con la Ec. 89 de Herschel.

## Lo ya visto antes de declarar

Esta declaración no es ciega, y se dice aquí para que se lea con ese
descuento:

- La tabla la transcribió un tercero (otra IA) desde el OCR del escaneo de
  ADS, con una corrección suya (fila 23,30: 7,755 → 6,755). No está cotejada
  con el escaneo.
- Ese tercero ya publicó sus resultados con su propio código (Python, PCHIP
  en log A): F de tangencia 1,432, radio 18,93′, borde 22,40, barrido
  18,23′–19,04′ (recorrido 0,81′). Con interpolación lineal le sale 19,14′.
- También dio una cuenta analítica: un disco exponencial liso recorre unos
  0,9′ en ese barrido y no puede bajar a 0,25′.
- Sus scripts no se han ejecutado aquí. El arnés de Node es la implementación
  independiente.

Por lo anterior, los listones **no cambian** respecto a los ya escritos en el
arnés. No se ajusta ninguno a esas cifras.

## Cómo se mide

- Brillo medio encerrado en V: `µ̄ = m(r) − 0,55 + 2,5·log10(3600·A)`, con A
  en arcmin².
- La tabla se envuelve en un objeto con la misma interfaz que `perfil()`, de
  modo que `tangencia` y `cruceCrumey` son las mismas rutinas que miden el
  banco. El envoltorio recibe filas (A, µ̄, µ local) y no sabe de dónde
  vienen: el control C1 pasa por él igual que M33.
- Fuera del rango de áreas de la tabla (de 10,3 a 2016 arcmin², radios de
  1,8′ a 25,3′) el perfil vale NaN y no cuenta: ni lanza ni cruza.
- Radio = circular equivalente, `√(A/π)`.
- Interpolación: PCHIP de µ̄ frente a log10 A. Variante de Fritsch–Carlson:
  en cada nodo interior la derivada es la media armónica ponderada de las dos
  secantes vecinas, `(w1+w2)/(w1/d1 + w2/d2)` con `w1 = 2h2+h1`,
  `w2 = h2+2h1`, y cero si las secantes cambian de signo. El subíndice 1 es
  el intervalo de la izquierda del nodo (hacia áreas menores) y el 2 el de la
  derecha; h es el ancho en log10 A y d la secante. En los dos extremos,
  la secante del intervalo. La lineal no se juzga: su tangencia cae siempre en
  un nodo (19,14′ es el nodo A = 1151 arcmin²). Se imprime como dato.
- El µ local de la tabla (sin listón) se interpola igual, PCHIP en log10 A.
- Si el máximo de F cae en el primer o el último punto de la tabla, no hay
  tangencia. Vale para toda tangencia que se juzgue: en la de cielo 21,83, L2
  y L3 se registran como NO PASA; en cualquiera de las cinco del barrido de
  M33, L4 NO PASA; en cualquiera de las del control, C1 NO PASA.
- El arnés evalúa e imprime **todos** los listones y solo después aborta.
- La salida de la corrida se guarda en
  `simulador_ocular/docs/validacion/cruce_crumey_346.txt`.

## Listones

Cualquiera que no pase hace abortar el arnés (salvo con `--sin-ancla`).

| # | Qué | Referencia | Tolerancia |
|---|---|---:|---:|
| L1 | Coherencia interna de la columna `m_r_B` | la fila anterior | 0,05 mag |
| C1 | Control del interpolador: barrido de un exponencial muestreado en las 17 áreas frente al mismo exponencial sin muestrear | su propio barrido analítico | 0,25′, radio a radio y en recorrido |
| L2 | Radio de tangencia de M33, cielo 21,83 | 18,7′ | 2′ |
| L3 | Brillo medio en el borde | 22,43 | 0,15 mag |
| L4 | Recorrido del radio al barrer el cielo 21→22 | 18,5–18,75′ | ≤ 0,5′ |
| L5 | Herschel, asíntota µ∞ a 157× | 23,18 | 0,01 mag |
| L6 | Herschel, coeficiente de la Ec. 89 | 0,468 | 0,002 |

- **L1.** Para cada fila i ≥ 2, con flujos en unidades de `10^(−0,4·m)`:
  `flujo_i = 10^(−0,4·m_{i−1}) + (A_i − A_{i−1})·3600·10^(−0,4·(µ_i + µ_{i−1})/2)`,
  donde `m_{i−1}` es el valor **tabulado** de la fila anterior (no el
  reconstruido en cadena) y µ son las isofotas en B. Se juzga
  `|−2,5·log10(flujo_i) − m_i|`. 16 filas, incluidas las dos últimas, de paso
  0,5 mag.
- **C1.** Disco exponencial circular con h = 6,06′ (la escala equivalente de
  M33 que da el tercero) y brillo central 21,0 en V. Se calcula su recorrido
  de tangencia dos veces: con µ̄ analítico y con µ̄ muestreado en las 17 áreas
  del CSV y pasado por el envoltorio. El brazo analítico se busca en el mismo rango de radios que la tabla
  (1,8′ a 25,3′). Se juzgan dos cosas, las dos con 0,25′: el mayor
  `|r muestreado − r analítico|` de los cinco cielos, y la diferencia de
  recorridos. La primera es la que rechaza un interpolador enganchado a un
  nodo o desplazado. Si
  C1 no pasa, el interpolador no resuelve el barrido con esta rejilla y L4 se
  registra como **NO JUZGABLE**, no como pasa ni como falla.
- **L2 y L3.** Son los del arnés actual, sin tocar. Además se imprime, sin
  listón, F de tangencia (Crumey 1,378) y el cruce con F = 1,378.
- **L4.** El del arnés actual, sin tocar: tangencias a cielo 21, 21,25, 21,5,
  21,75 y 22, máximo menos mínimo del radio. El control solo resuelve 0,25′,
  media barra de este listón: un recorrido de M33 entre 0,25′ y 0,75′ se
  registra como **NO JUZGABLE**. PASA por debajo de 0,25′; NO PASA por encima
  de 0,75′.
- **L5 y L6.** `telescopio(475, 157, 2,36, 5,08, 1/1,6)` con cielo 21,83. µ∞
  es `muLimite` con área 1e12 arcmin². El coeficiente sale de `muLimite` en
  A = 1 arcmin²: `10^(0,4·q·(µ∞ − µ(1))) − 1`, que es `(R_a/(M²·C_a))^q` con
  el área en arcmin².

## Caso malo que cada listón rechaza

- **L1.** Un dígito de OCR mal leído en `m_r_B`. La fila sin corregir (7,755)
  falla por 1,0 mag; un error de 0,1 falla por 0,1. **No cubre las columnas de
  área ni de isofota:** en las filas exteriores el anillo entero aporta
  0,02–0,06 mag, así que un dígito mal leído en el área pasa. El área fija el
  radio, y queda sin cotejar: es el límite principal de esta ancla.
- **C1.** Un interpolador que se engancha a los nodos. Con la lineal el
  recorrido es 0 o un salto de nodo (unos 1,6′ entre A = 969 y 1151), frente a
  unos 0,9′ analíticos: diferencia de 0,7′ o más, rechazada.
  La cifra de 1,6′ supone que la tangencia del control cae en ese intervalo;
  no se ha calculado dónde cae. Por eso C1 juzga también radio a radio: un
  salto a un nodo vecino desplaza al menos un radio más de 0,25′ aunque el
  recorrido se parezca.
  **C1 no ve un error en cómo la curva umbral depende del cielo:** sus dos
  brazos usan la misma curva. Esa dependencia solo la anclan los tres puntos
  del autotest (cielo 21,83) y L5–L6. El criterio 5 del ticket, el barrido
  como test de implementación, sigue sin quedar cubierto.
- **L2.** Usar el semieje mayor en vez del radio equivalente: 18,9′/√0,589 ≈
  24,6′, rechazado. **L2 no distingue nodos vecinos:** una tangencia en el
  nodo siguiente (A = 1296, 20,3′) pasaría. El perfil del catálogo (20,93′)
  ya no se juzga aquí; se rechaza por solo 0,23′.
- **L3.** Olvidar el paso de B a V desplaza µ̄ 0,55 mag. Rechazado. El perfil
  del catálogo daba 22,80 (desvío 0,37).
- **L4.** El recorrido de 1,25′ del catálogo. Lo rechaza.
- **L5.** Omitir el √2 monocular mueve µ∞ 0,38 mag; usar F = 2 en vez de
  2,36, 0,18 mag; T = 1 en vez de 1/1,6, 0,14 mag. Los tres se rechazan.
- **L6.** Omitir M² cambia el coeficiente por un factor 157^1,2 ≈ 430; T = 1
  lo deja en 0,43. Rechazados. L6 no depende de φ; L5 sí. Por eso van los dos.

## Origen de las cifras

- 18,7′, 22,43, 18,5–18,75′, 23,18 y 0,468: nota
  `simulador_ocular/docs/referencias/crumey-2014-halo-dso.md` (§2.2–2.4 y
  Ec. 89).
- Parámetros de Herschel (D = 475 mm, p = 5,08 mm, F_t = 1,6, B = 2e-4 cd/m²,
  F = 2,36): Crumey §3.3 **según el tercero**. No están en la nota del repo ni
  se han leído aquí en el paper. Son cinco parámetros contra dos cifras
  publicadas: que L5 y L6 pasen los hace verosímiles, no los prueba.
- h = 6,06′ de C1: cifra del tercero. Solo fija dónde cae la tangencia del
  control; C1 compara el control consigo mismo.
- Tabla de isofotas: transcripción del tercero, no cotejada.

## Predicción, con signo

- **L1:** pasa. **L2 y L3:** pasan (se esperan cerca de 18,9′ y 22,40).
- **C1:** pasa.
- **L4: NO pasa.** Se espera un recorrido de 0,7′ a 1,0′. Es la predicción de
  la cuenta analítica, y si se cumple el arnés seguirá abortando.
  L4 **no separa** «perfil» de «implementación»: las dos lecturas predicen que
  no pasa. Lo que separa es C1 junto a L2 y L3. Si L4 pasara con C1 en verde,
  las isofotas medidas reproducirían la insensibilidad del paper y el fallo
  anterior era solo del perfil del catálogo.
- **L5 y L6:** pasan.
- F de tangencia: entre 1,38 y 1,48. Con F = 1,378 habrá cruce.

Falsaría la lectura «el fallo era el perfil»: que L2 o L3 no pasen con la
tabla, o que el radio salga *mayor* que con el catálogo.

## Qué no decide este prerregistro

- **Precisión del paper.** El criterio 2 del ticket pide «la precisión del
  paper». Los listones L2 y L3 son más anchos. Pasar L2 y L3 es reproducir a
  la tolerancia declarada, no a la del paper; el informe lo dirá así.
- **El 0,25′ del barrido.** Si L4 no pasa con tres perfiles lisos distintos
  (catálogo, tabla, exponencial analítico), relajar o retirar ese criterio es
  decisión del dueño del ticket. Aquí no se toca.
- **El banco.** La tabla del banco sigue usando el Sérsic de producción. Pasar
  el ancla valida la curva umbral y las rutinas de cruce, no los perfiles del
  catálogo. Para M33 se imprimen las filas del banco también con la tabla, sin
  listón, para cotejar con las cifras del tercero (local 16,4′ y 12,5′ a 60×
  y 158×; media 23,0′ a 158×).
- **Producción.** Nada cambia. Si el Sérsic de M33 resulta más débil que las
  isofotas medidas, es un hallazgo para otro ticket.

## Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado:** sección anterior, con la cifra de cada listón.
- **Potencia en todo el rango libre:** no hay parámetro ajustado. La
  interpolación es fija (PCHIP) y C1 comprueba que resuelve el barrido con la
  rejilla real, de 1,6′ entre nodos en la zona de tangencia.
- **Referencia no degenerada:** L1 juzga 16 filas contra la anterior, no
  contra sí mismas. L2–L6 comparan con cifras publicadas.
- **Grados de libertad ajustados:** no aplica, no hay ajuste estadístico.
- **Forma separada de la amplitud:** F de tangencia absorbe la amplitud; L2 y
  L4 miden posición (forma) y L3 mide nivel. Por eso F va sin listón.
- **Signo predicho:** sección «Predicción, con signo».
- **Alcance:** ojo desnudo para L2–L4; 157× para L5–L6. Ningún listón cubre
  el tamaño visible con telescopio: no hay cifra publicada.
- **Controles del mismo régimen:** L5–L6 anclan un umbral con telescopio a
  área infinita y la pendiente con el área; no anclan un cruce con telescopio.
- **Controles del mismo régimen (L2–L4):** C1 pasa por el mismo envoltorio,
  la misma rejilla de 17 áreas y el mismo barrido de cielo que M33.
- **Control nulo medido:** C1, con su salida en
  `simulador_ocular/docs/validacion/cruce_crumey_346.txt`. El disco uniforme
  del autotest solo prueba la rutina de búsqueda: no pasa por la tabla ni
  depende del cielo.

## Revisión

Revisado por un subagente con contexto limpio sobre el commit `7e01647`.
Huecos cerrados en el commit siguiente, antes de correr nada:

1. L4 medía el interpolador: añadido el control C1 y la salida NO JUZGABLE.
2. Control nulo y del mismo régimen para L2–L4: C1.
3. L2 sin caso malo de la ruta nueva: semieje mayor; declarado que no
   distingue nodos vecinos.
4. L1: fórmula escrita; áreas e isofotas fuera de su alcance, por escrito.
5. Origen de las cifras de Herschel: declarado de segunda mano.
6. Implementación: variante de PCHIP, fuera de rango, máximo en el borde,
   orden de evaluación y áreas de L6.
- Segunda pasada sobre `62df18f`: seis precisiones cerradas en este commit.
  C1 juzga radio a radio; banda NO JUZGABLE de L4 (0,25′–0,75′); orden de
  intervalos de PCHIP; la regla del extremo vale para L3, L4 y C1; C1 no ve
  la dependencia con el cielo; interpolación del µ local. El arnés estaba
  escrito y sin ejecutar cuando se cerraron. Este tercer commit (`36ef3db`)
  no pasó una tercera revisión antes de medir, aunque cambia la regla; la
  banda de L4 se fijó conociendo ya el 0,81′ del tercero. Anotado después de
  la medida.

---

# Enmienda del 2026-12-22 — color por región, criterio 5 retirado, listón L7

Este commit lleva solo la declaración, la nota de investigación que la motiva
y correcciones de texto. La medida va en un commit posterior, y esta vez la
revisión se pasa **antes** de correr.

## Qué cambia y por qué

- **Fuente.** `simulador_ocular/docs/referencias/crumey-2014-barrido-cielo-m33.md`
  (investigación de un subagente contra el TeX de arXiv:1405.4209, su Fig. 12
  y el escaneo de de Vaucouleurs 1959).
- **Color por región.** El paso de B a V deja de ser 0,55 fijo. Pasa a ser el
  ⟨B−V⟩ de la Tabla 4 de de Vaucouleurs según la isofota B de la fila:
  0,59 si B < 22,4; 0,57 si 22,4 ≤ B ≤ 23,4; 0,50 si B > 23,4. Se aplica a
  `m(r)` (brillo medio encerrado) y a la isofota (µ local). Con las 17 filas:
  5 filas con 0,59, 4 con 0,57 y 8 con 0,50.
  **Es una regla deducida, no declarada por Crumey:** sale de comparar los 16
  marcadores de su Fig. 12 con la Tabla 2 (residuos ≤ 0,016 mag) y de que su
  texto dice «isophote 25.3» y «total magnitude 5.8», que son 25,80 − 0,50 y
  6,30 − 0,50. Aplicar el color de un anillo a una magnitud encerrada no es
  físicamente limpio; se adopta porque es lo que hizo la fuente que se ancla.
- **Criterio 5 retirado** por el dueño del ticket el 2026-12-22. L4 deja de
  ser listón: el recorrido se imprime como dato, sin veredicto y sin abortar.
  Motivo (nota, §4): 0,01 mag en una fila lo lleva de 0,79′ a 0,2′ o a 2,5′.
- **Listón nuevo L7**, que sustituye a L4 como comprobación de la dependencia
  con el cielo.
- **La fila 23,30 se queda.** Crumey no la dibuja, pero el valor corregido
  (6,755) está verificado (k = 0,640, nota §3). La tangencia sin esa fila se
  imprime como dato, sin listón.
- **Los 16 puntos leídos de la Fig. 12 no entran en el arnés.** Su calibración
  de ejes se apoya en la curva umbral del propio arnés: como ancla serían una
  referencia degenerada.
- L1, C1, L2, L3, L5 y L6 no cambian, ni sus tolerancias.

## Lo ya visto antes de declarar

No es ciega:

- El subagente ya corrió este caso con el arnés como biblioteca: color por
  región sin la fila 23,30, PCHIP: F 1,368, radio 18,93′, borde 22,45, V 5,93,
  recorrido 0,81′, radios 18,24 / 18,49 / 18,68 / 18,88 / 19,03′.
- Con 0,55 fijo el arnés midió F de tangencia 0,979 / 1,097 / 1,230 / 1,380 /
  1,550 a cielo 21 / 21,25 / 21,5 / 21,75 / 22
  (`simulador_ocular/docs/validacion/cruce_crumey_346.txt`).
- La zona de tangencia cae entera en la región de 0,50. El cambio es allí un
  desplazamiento constante de 0,05 mag: F se divide por 10^0,02 = 1,047 y el
  radio no se mueve.

## Listón L7

| # | Qué | Referencia | Tolerancia |
|---|---|---:|---:|
| L7 | F de tangencia de M33 en los cinco cielos del barrido | `0,5482·µsky − 10,585` (Crumey, «maximum error 0.02») | 0,04 en el peor de los cinco |

- Se juzga `max |F_tang(µsky) − (0,5482·µsky − 10,585)|` sobre los cielos 21,
  21,25, 21,5, 21,75 y 22. Si alguna tangencia cae en un extremo de la tabla,
  NO PASA.
- **La tolerancia se fija conociendo el resultado esperado.** Estimación por
  aritmética (los F medidos con 0,55, divididos por 1,047): 0,935 / 1,048 /
  1,175 / 1,318 / 1,480 frente a la recta 0,927 / 1,064 / 1,201 / 1,338 /
  1,475. Desvíos +0,008 / −0,016 / −0,026 / −0,020 / +0,005; peor 0,026.
  0,04 son el error que el paper da a su recta (0,02) más otro tanto.
- **Caso malo que rechaza.** El color fijo de 0,55, que ya está medido:
  desvíos 0,052 / 0,033 / 0,029 / 0,042 / 0,075; peor 0,075, rechazado. Vale
  igual para cualquier error de amplitud del umbral de 5 % o más (olvidar el
  color de la zona, 0,05 mag).
- **Qué no ve.** F absorbe la amplitud, así que L7 es un listón de amplitud y
  de pendiente a la vez, no de forma. Con el residuo esperado (hasta 0,026),
  un error en la pendiente `dF/dµsky` solo se rechaza con seguridad si pasa
  de una cuarta parte (0,13 de 0,548 por magnitud). Errores menores pasan.
  No se ha calculado ningún caso malo concreto de la dependencia con el cielo
  (un término omitido de la curva umbral); queda dicho como límite.
- **Alcance.** Ojo desnudo, cielo 21 a 22, M33. Nada sobre telescopio.

## Predicción, con signo

- **L1, C1, L5, L6:** sin cambio (no dependen del color).
- **L2:** pasa, 18,9′ (no se mueve). **L3:** pasa, cerca de 22,45 (sube 0,05).
- **L7:** pasa, peor desvío entre 0,02 y 0,03.
- F de tangencia a 21,83: entre 1,36 y 1,38 (Crumey 1,378). V dentro del
  borde: 5,93 (antes 5,88).
- Recorrido (sin listón): 0,8′, igual que antes.
- Tangencia sin la fila 23,30: igual a la de 17 filas a 0,05′ o menos.
- `µ̄ catálogo − isofotas`: baja unas 0,05 mag (de 0,29 / 0,27 / 0,24 a
  cerca de 0,24 / 0,22 / 0,19).
- M33 del banco sobre la tabla: los radios de brillo local dejan de coincidir
  con los del tercero (que usó 0,55). Esperado.
- **El arnés deja de abortar** sin `--sin-ancla` (código de salida 0).

Falsaría la regla de color: que L3 no pase, o que L7 no pase con desvíos del
mismo signo en los cinco cielos (amplitud aún descentrada).

## Qué no decide

- **Precisión del paper (criterio 2).** El radio sigue a 0,23′ de 18,7′. El
  color acerca F, la magnitud y el límite estelar; no el radio. Criterio 2
  seguirá «parcial».
- **Por qué Crumey da 18,7′ y un recorrido de 0,25′.** No explicado (nota §4).
- **Columnas de área e isofota:** la nota las da por cotejadas con el escaneo
  en 16 filas; ese cotejo lo hizo un subagente leyendo imágenes y no se ha
  repetido.

## Puntos de `CODING_STANDARDS.md` § Prerregistros (solo lo que cambia)

- **Caso malo rechazado:** L7, color fijo 0,55 (0,075 frente a 0,04).
- **Potencia:** sin parámetro ajustado. La regla de color tiene tres valores
  tomados de la Tabla 4, no ajustados aquí.
- **Referencia no degenerada:** la recta es una cifra publicada. Los puntos
  de la Fig. 12 se excluyen por degenerados.
- **Forma frente a amplitud:** L7 mezcla las dos, dicho arriba. L2 sigue
  midiendo forma y L3 nivel.
- **Signo predicho:** sección anterior.
- **Alcance:** dicho en L7.
- **Controles del mismo régimen y control nulo:** C1, sin cambio. C1 no cubre
  L7 (no depende del color ni compara con la recta).

## Revisión de la enmienda (sobre `f157cd3`) y huecos cerrados

Revisor con contexto limpio, antes de medir. Rehízo la aritmética con su
propio umbral y su propio PCHIP, sin ejecutar el arnés. Confirmó la recta, los
desvíos del caso malo, el reparto 5/4/8 y que ninguna fila cae en 22,4 ni en
23,4. Corrigió el peor desvío esperado: 0,027, no 0,026. Seis huecos:

1. **Bloqueante: lóbulo secundario en 13,1′.** El escalón 0,57 → 0,50 junto a
   la fila 23,30 crea un segundo máximo de F: 0,928 frente a 0,935 a cielo 21
   (según el revisor se invierten en cielo 20,68). Margen de 0,007 en F. Si el
   color se aplicara después de interpolar, la tangencia saltaría a 13,57′ en
   cielo 21 y 21,25 y L7 pasaría igual. Cierre, **cambia la regla**:
   - El color se aplica **por fila, antes de interpolar** (así está escrito
     el arnés: `filasM33`).
   - L7 exige además que las cinco tangencias caigan con
     **836 < A < 1296 arcmin²** (16,31′ < r < 20,31′). Si alguna no, NO PASA.
     Esto devuelve el control del radio fuera de 21,83 que se perdía con L4.
2. **Caso malo de la dependencia con el cielo, ahora calculado** (por el
   revisor, no por mí): con `R_a` y `C_a` congelados al cielo 21,83 el peor
   desvío es 0,290; congelando solo `R_a`, 0,248; solo `C_a`, 0,067. Los tres
   rechazados por 0,04. Sustituye a «no se ha calculado ningún caso malo».
3. **La amplitud no es independiente.** La regla de color se adoptó porque
   lleva F a ≈ 1,378. Lo independiente en L7 es la pendiente: F(22)/F(21)
   esperado 1,583 frente a 1,591 de la recta. No es circular (la recta no
   entra en el cálculo), pero el acuerdo de nivel no prueba el color.
4. **«Que L3 no pase» no falsa nada:** ya pasaba con 0,55. Ningún listón
   juzga los valores 0,59 y 0,57 ni las fronteras; solo 0,50 pesa en la
   tangencia. El revisor calcula que L7 acepta un color de zona entre 0,49 y
   0,52 y rechaza 0,48 y 0,53. Falsaría la regla: L7 fuera de tolerancia.
5. **Predicción que faltaba:** con F de tangencia ≈ 1,368 ya **no hay cruce
   con F = 1,378** (antes: 23,16′).
6. **L7 sin control propio.** El 0,04 es estimado. Ajuste propio del revisor a
   sus cinco F: pendiente 0,5435, error máximo 0,022, coherente con el 0,02
   del paper. Dato extra sin listón que el arnés imprimirá: el cielo en que
   F de tangencia = 2 (Crumey: 22,63; el revisor espera F(22,63) = 1,988,
   y 2,081 con 0,55). Queda fuera del rango 21–22 de la recta.

Grados de libertad: no aplica (no se ajusta ningún parámetro).

No comprobado por el revisor: el paper y el escaneo (se fía de la nota); la
rejilla de búsqueda del arnés frente al margen de 0,007 en F del punto 1.

**Segunda pasada (sobre `1d13ce2`), antes de medir.** Los seis huecos,
cerrados. La cláusula 836 < A < 1296 está implementada como se declara. La
rejilla de `tangencia` (paso de 0,017′ en 18,2′) no puede saltar de lóbulo: la
pérdida de F por muestreo es ≤ 1e-7 frente al margen de 0,0071. Ningún hueco
nuevo bloqueante. Menor, sin corregir: el texto original de la enmienda
conserva «0,026» y «no se ha calculado»; lo corrige esta sección.

**Medida:** 2026-12-22, después de esa segunda pasada. Resultado en
`cruce_crumey_banco.md`.

---

# Segunda enmienda del 2026-12-22 — criterio 2 reescrito y borde del parche pintado (criterio 3)

Este commit lleva solo la declaración. La medida va en un commit posterior y
la revisión se pasa antes de correr.

## Qué cambia y por qué

- **Criterio 2 reescrito en el ticket** (2026-12-22): F de tangencia 1,378 a
  0,02; SB de borde 22,43 a 0,05 mag; magnitud visible 5,93 a 0,05 mag; radio
  18,7′ a 0,5′; o el harness aborta. El dueño aprobó «F, borde y magnitud a
  la precisión del paper, y el radio dentro de 0,5′». **Las cifras 0,02 / 0,05
  / 0,05 las concreté yo** y el dueño las confirmó el 2026-12-22, después de la medida.
- **Criterio 3.** La columna «hoy» de la tabla del banco sale del Sérsic liso
  del catálogo. El criterio pide «el borde que pinta hoy el render». Se añade
  la medida sobre el parche PS1 pintado por el camino de producción.

## Lo ya visto antes de declarar

- Criterio 2: **todo**. Medido en `04f0243`: F 1,368; borde 22,45; magnitud
  5,93; radio 18,93′. Los cuatro listones se fijan sabiendo que pasan
  (desvíos 0,010 / 0,02 / 0,00 / 0,23′). No son una predicción: son la
  regresión que hace abortar el arnés si el código deja de dar esas cifras.
- Criterio 3: **nada**. No se ha pintado ningún parche en esta rama ni se ha
  mirado el radio pintado de ninguna galaxia.

## Listones del criterio 2

Sustituyen las tolerancias de L2 y L3 y añaden L8 y L9. Mismo perfil (17
filas, color por región, PCHIP en log A), cielo 21,83, ojo desnudo.

| Listón | Cantidad | Referencia | Tolerancia | Antes |
|---|---|---|---|---|
| L2 | radio de tangencia | 18,7′ | 0,5′ | 2′ |
| L3 | µ̄ en el radio de tangencia | 22,43 | 0,05 | 0,15 |
| L8 | F de tangencia | 1,378 | 0,02 | sin listón |
| L9 | V dentro del radio de tangencia | 5,93 | 0,05 | sin listón |

Caso malo que cada uno rechaza (cifras ya medidas en commits anteriores):

- **L2:** el nodo vecino A = 1296 (20,31′, desvío 1,6′), que con 2′ pasaba;
  el Sérsic del catálogo (20,93′); el semieje mayor en vez del radio
  equivalente (≈ 24,6′).
- **L3:** el Sérsic del catálogo (22,80). **No** rechaza el color fijo 0,55
  (22,40, desvío 0,03).
- **L8:** el color fijo 0,55 (1,432, desvío 0,054); el Sérsic (1,134).
- **L9:** una confusión de banda B con V (≈ 0,5 mag). **No** rechaza el
  color fijo 0,55 (5,88, desvío 0,05, en el límite). Es el listón más flojo.

Alcance: L8 y L9 comparten con L7 que la regla de color se adoptó porque
lleva F y la magnitud a las cifras del paper. No prueban el color. Prueban
que el código reproduce el paper dada esa regla.

Precisiones tras la revisión (no cambian ningún listón):

- **L3:** el apriete de 0,15 a 0,05 no rechaza ningún caso malo nuevo de los
  citados. Es regresión.
- **L9:** no es independiente. `V = µ̄ − 2,5·log10(3600·A)` sale de las
  cantidades de L2 y L3. Solo añade la comprobación de esa fórmula.
- La comparación es `<=` sobre el valor sin redondear.
- Origen de 20,31′ y 24,6′: `√(1296/π)` y `18,93′/√(b/a)`.
- Si el dueño cambia 0,02 / 0,05 / 0,05, va en una enmienda nueva antes de
  tocar el arnés.

## Borde del parche pintado (criterio 3)

**Hecho de producción que fija todo lo demás.** Producción no rellena con el
perfil del catálogo: `PS1.haloExtrapolado = false`
(`resources/js/bitacora-ps1.js:191`), y `ps1HaloActivo` da falso para las
cuatro galaxias. Lo que se pinta es **solo la imagen, dentro del cuadrado del
parche**. «Hoy-Sérsic» se conserva como columna de referencia, no como lo que
pinta el render.

**Camino.** El de producción, como `scripts/test_golden_difusas.js`:
`ps1LeerTextura` sobre un `fetch` que sirve `scripts/fixtures/dso/`,
`scripts/lib_parche_produccion.js` `montar(F, gal, estrellas, CAT, mlim)` con
las estrellas de `scripts/fixtures/gaia/` y
`mlim = R.magLimite({ apertura: 300, aumentos: M, sqm: 21.5, pupilaOjo: 7 })`
(como `ps1CapaGalaxias`), y `ps1PintarParche`. Ninguna ley reimplementada
(`simulador_ocular/docs/adr/0008-el-arnes-no-reimplementa-la-ley-que-mide.md`).

**Llamada.** `o = { ra0: gal.ra, dec0: gal.dec, arcmin: lado, size: 1024,
cielo: cieloDe(M), apertura: 300 }`, con `cielo.veloSB` sin definir. Banderas
de `PS1.cfg` por defecto; el arnés aborta si `haloExtrapolado`,
`confianzaLocalNaN` u `opacidadInternaEscena` están encendidas.

**Objetos.** Las cuatro galaxias con textura versionada: NGC 5457, NGC 3031,
NGC 5194, NGC 4594. NGC 598 (M33) **sale de esta tabla**: producción no le
pinta capa PS1 (`ps1CabeEnParche`), así que no tiene borde pintado. Su fila
sobre Sérsic se conserva como dato, etiquetada.

**Equipo.** El del banco: D 300 mm, cielo 21,5, T 0,8, pupila 7, a 60× y
158×. Ocho filas.

**Lienzo.** 1024 px. Lado = el mayor de 2,6 × el semieje mayor de `bordeHoy`
y 1,1 × el lado del parche.

**Píxel pintado:** `difuso > 0` tras `ps1PintarParche`.

**Geometría de los anillos.** Centro (cx, cy) = (512, 512). Para el píxel
(x, y): norte = −(y − cy), este = −(x − cx); eje = norte·cos PA + este·sin PA;
tra = −norte·sin PA + este·cos PA; semieje = √(eje² + (tra/q)²), con q y PA
del catálogo. Es la convención de `ps1RadioEje`. Anillos de 2 px de ancho en
semieje.

**Borde.** Fracción pintada de cada anillo. **Borde pintado = límite exterior
del anillo más externo con fracción ≥ 0,5.** Se imprime en radio circular
equivalente (′), como el resto de la tabla. También el mismo borde a
fracción 0,25 y 0,75, y el primer anillo, saliendo del centro, con
fracción < 0,5.

**Referencia analítica de los controles.** Sobre el mismo lienzo, píxel
pintado = `ps1FlujoModelo(comps, pa, norte, este)` más brillante que el
umbral de producción de la fila; mismos anillos, misma fracción. No pasa por
`ps1PintarParche`. La diferencia de esa referencia con `bordeHoy` se imprime
(esperada: M104 ≈ +2 %, M81 ≈ +0,5 %, por el bulbo con q = max(q; 0,6)).

**Control del medidor (aborta).** Es un instrumento, no producción: copia
nueva del parche (sin `psfDatos`, `psfD`, `repuesto`, `repD`), `datos` todo
NaN y `halo` con `mordida: true`, único camino que hoy activa el perfil
(`ps1HaloActivo`, como `scripts/test_bilineal_parche.js`). Su borde tiene
que coincidir con la referencia analítica dentro de **4 px + 1 %**. Valida la
geometría del medidor (escala, PA, signo del este). Puntos ciegos, por
simetría: no ve el signo del este en M101 ni en M104, ni el PA en M101. No
habla del régimen de la imagen.

**Control del mismo régimen (aborta).** Copia nueva del parche con
`datos = ps1PerfilEnParche(comps, pa, ancho, alto, afin)`, sin conversión
(`Ie` y `parche.datos` son los dos flujo por arcsec², `bitacora-ps1.js:867`
y `:1228`; con el halo apagado no entran `peso` ni `escalaMezcla`), y halo
apagado: el perfil liso pasa por el camino de
imagen de producción (PSF, soporte local, recorte al parche). Borde esperado:
la referencia analítica recortada al cuadrado del parche, dentro de
**4 px + 3 %** (el 3 % cubre la PSF y la caja de 25″ del soporte local). La
referencia se calcula siempre con la máscara del cuadrado del parche
aplicada, y el control pasa por la tolerancia sobre el borde; el estado
RECORTADA del control se imprime, no decide.

**Orden.** Los dos controles se corren primero, solos, para las ocho filas,
y su salida va a `simulador_ocular/docs/validacion/cruce_crumey_346.txt`
antes de pintar ninguna imagen. Los controles no ven la imagen. Si un
control falla, no se pinta ninguna imagen: se arregla el montaje (no la
tolerancia) y se dice.

**Mismo umbral (aborta).** `parche.thetaIntArcmin` tiene que ser igual al
`thetaInt` del perfil de la tabla (1e-9). `ps1PintarParche` solo lee de
`o.cielo` lo que usa `ctxFotometrico`, así que con el mismo `cielo` el
umbral de las dos columnas es el mismo número.

**Recortada por el parche.** Sea s el mayor semieje cuya elipse de catálogo
cabe entera en el cuadrado del parche. Si el borde (a 0,5, 0,25 o 0,75) cae
a menos de 4 px de s, o más allá, la fila es RECORTADA POR EL PARCHE: el
borde lo pone el canto del parche, no el umbral. Es lo que el render pinta y
se da la cifra, pero no es un borde de umbral. En una fila recortada el
borde es una cota inferior: se imprime «≥» y la diferencia con Crumey va con
ese signo; no entra en ninguna media ni resumen. Si las dos filas de una
misma galaxia salen recortadas, esa galaxia no tiene borde de umbral y el
criterio queda en parcial.

**Fuera del lienzo.** Borde a menos de 4 px del límite del lienzo: NO
JUZGABLE.

**Qué columnas se comparan.** El cruce de Crumey (local y media encerrada)
sigue saliendo del perfil del catálogo: el fondo que PS1 resta a 150–200″
impide tomar brillo absoluto de la imagen (#701). La tabla nueva da
hoy-pintado, hoy-Sérsic y las diferencias con Crumey, en ′ y en %.

## Predicción, con signo

- No predigo el signo de pintado − Sérsic: PS1 resta fondo a 150–200″ (#701)
  y la imagen puede quedarse corta.
- M81 a 60× sale RECORTADA POR EL PARCHE (medio lado del parche = 0,95 ×
  semieje de `bordeHoy`, cifra del revisor).
- En M51 el borde a 0,25 queda más lejos que en las otras, en proporción (la
  compañera NGC 5195 cae dentro de los anillos).
- Con fracción 0,25 y 0,75 el borde se mueve menos del 20 % en M81 y M104.

Falsaría el montaje: que cualquiera de los dos controles no pase. Una
predicción fallada no cambia el estado del criterio: se anota.

## Cuándo el criterio 3 cuenta como cumplido

El criterio pide «el radio del borde que pinta hoy el render y el radio del
cruce de Crumey, la diferencia en arcmin y en porcentaje». Cuenta como
cumplido si las ocho filas tienen, cada una:

- los dos controles pasados y el mismo umbral;
- dentro del lienzo;
- un estado declarado: **borde de umbral** (fracción 0,5 mayor que 0, no
  recortada, |borde(0,25) − borde(0,5)| y |borde(0,75) − borde(0,5)| menores
  que el 20 % de borde(0,5) en semieje, y sin hueco: el primer anillo con
  fracción < 0,5 coincide con el borde dentro de 4 px), **recortada por el
  parche**, o **no se pinta** (ningún anillo ≥ 0,5);
- la diferencia con Crumey en ′ y en %, cuando hay borde.

Dejan el criterio en **parcial**: una fila NO JUZGABLE; una fila con borde
no conexo (hay hueco: se dan los dos radios) o mal definido (se mueve más
del 20 %); o que **más de la mitad de las filas** salgan recortadas por el
parche (la comparación con Crumey sería entonces sobre el canto del parche,
no sobre el umbral). Este último umbral de «la mitad» es elección mía.

## Qué no decide

- No valida la tabla del banco contra observaciones.
- No dice qué cantidad de Crumey (local o media) corresponde al borde.
- La fracción 0,5, el ancho de 2 px y «la mitad de las filas» son elecciones
  mías, sin fuente.
- No mide el brillo absoluto de la imagen (#701).

## Puntos de `CODING_STANDARDS.md` § Prerregistros (solo lo que cambia)

- **Caso malo rechazado:** L2 y L8 tienen caso propio; L3 y L9 no (dicho
  arriba). Control del medidor: rechaza este invertido en M81 (−17 %) y M51
  (−7 %), y PA + 90° en M81, M51 y M104 (−18 a −39 %); cifras del revisor,
  simulación analítica. No rechaza un error de escala del 3 % con la banda
  anterior; con 4 px + 1 % sí.
- **Potencia / grados de libertad:** ningún parámetro ajustado. `mlim`
  declarado.
- **Referencia no degenerada:** la referencia analítica usa `ps1FlujoModelo`
  pero no el pintor: comprueba el pintor y el medidor, no el perfil.
- **Forma frente a amplitud:** L2 forma, L3 y L9 nivel, L8 mezcla.
- **Signo predicho:** sección anterior.
- **Controles del mismo régimen:** perfil liso por el camino de imagen, con
  recorte al parche.
- **Control nulo medido:** los dos controles, corridos antes de la imagen y
  guardados en `simulador_ocular/docs/validacion/cruce_crumey_346.txt`.

## Revisión de la segunda enmienda (sobre `761ef4c`) y huecos cerrados

Revisor con contexto limpio, sin ejecutar el arnés. Veredicto: no apta para
medir. Huecos, todos cerrados en este commit:

1. Halo apagado en producción: el control con NaN pintaba vacío y «relleno»
   no existía. Control rehecho con `mordida`; sección «Imagen o relleno»
   retirada; predicción primera retirada.
2. Caché de PSF en el objeto parche: copias nuevas.
3. Borde en el canto del parche contaba como cumplido: estado RECORTADA.
4. «Cumplido» ambiguo: reescrito, con hueco, sin anillo y predicción fallada.
5. `mlim`, `o` y banderas sin declarar: declarados.
6. Tolerancia floja: 4 px + 1 % contra referencia analítica; puntos ciegos
   dichos.
7. Control nulo estimado: se corre antes y se guarda.
8. Convención de PA y este: escrita.
9. L3 y L9 sin caso malo propio: dicho.

Decisión mía que el revisor no propuso: una fila recortada no deja sola el
criterio en parcial (él proponía que sí); lo deja más de la mitad. Motivo:
el criterio pide el borde que pinta el render, y el canto del parche lo es.
Va a segunda pasada.

**Segunda pasada (sobre `3d336d3`), antes de medir.** Los nueve huecos,
cerrados; veredicto «se puede medir». Cuatro retoques no bloqueantes,
aplicados en este commit antes de correr ningún control: una fila recortada
es cota inferior («≥») y una galaxia con sus dos filas recortadas deja el
criterio en parcial; el control del mismo régimen no convierte unidades; su
referencia lleva siempre la máscara del parche y la etiqueta RECORTADA no
decide (M81 a 60× queda a unos 2 px del recorte); la banda de 4 px + 1 %
rechaza el error de escala del 3 % también en M104. Aviso del revisor que no
cambio: 4 px + 3 % en el control del mismo régimen deja pasar un error de
flujo de 0,13 a 0,16 mag. No comprobado por él: la afín real de las
texturas, `PS1.seeingAs`, si `mordida` sale `true` al montar.

## Tercera enmienda (2026-12-22): el criterio 3 pasa a intervalo, después de medir

No es un prerregistro: la medida ya está hecha (`ed0e0e0`, `a5f652b`) y no
se vuelve a correr nada. Se anota para que el cambio de listón conste.

- **Qué cambia.** El dueño del ticket reescribe el criterio 3 de #346: el
  borde pintado se da como intervalo entre las fracciones 0,25 y 0,75, con
  la de 0,5 como valor central, y el informe dice qué filas no son nítidas
  (no conexas o mal definidas). Una fila no nítida deja de poner el
  criterio en parcial.
- **Qué no cambia.** Los controles, el camino de producción, las
  fracciones, el corte del 20 % que etiqueta una fila como mal definida, y
  las cifras. NO JUZGABLE y «más de la mitad recortadas» siguen dejando el
  criterio en parcial; no se dio ninguno de los dos casos.
- **Conociendo el resultado.** Con la regla de «Cuándo el criterio 3 cuenta
  como cumplido» el resultado fue parcial: dos filas nítidas (M81 158×,
  M104 158×), dos no conexas (M101) y cuatro mal definidas. El listón nuevo
  se eligió sabiéndolo; el cumplido vale como «la cifra pedida está dada
  con su incertidumbre», no como «el borde es nítido».
- **Motivo.** La falta de nitidez es un resultado, no un defecto del
  medidor: los dos controles pasan sobre perfiles lisos. Mismo caso que el
  criterio 5: la cantidad pedida (un radio único) no es robusta.
- **Sin revisor.** No hay medida nueva que proteger; la decisión es del
  dueño. Por qué la imagen se apaga antes que el perfil: #840.
