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
