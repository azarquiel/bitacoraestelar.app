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

- Brillo medio encerrado en V: `µ̄ = m(r) − 0,55 + 2,5·log10(3600·A)`.
- Interpolación: cúbica monótona (PCHIP) de µ̄ frente a log10 A. La lineal no
  se juzga: su tangencia cae siempre en un nodo de la tabla (19,14′ es el nodo
  A = 1151 arcmin²). Se imprime como dato informativo.
- La tabla se envuelve en un objeto con la misma interfaz que `perfil()`, de
  modo que `tangencia` y `cruceCrumey` son las mismas rutinas que miden el
  banco. Fuera del rango de áreas de la tabla el perfil no existe.
- Radio = circular equivalente, `√(A/π)`.

## Listones

Todos abortan el arnés si no pasan (salvo con `--sin-ancla`).

| # | Qué | Referencia | Tolerancia |
|---|---|---:|---:|
| L1 | Coherencia interna de la tabla: m(r) de cada fila reconstruida desde la anterior | la propia fila | 0,05 mag |
| L2 | Radio de tangencia de M33, cielo 21,83 | 18,7′ | 2′ |
| L3 | Brillo medio en el borde | 22,43 | 0,15 mag |
| L4 | Recorrido del radio al barrer el cielo 21→22 | 18,5–18,75′ | ≤ 0,5′ |
| L5 | Herschel, asíntota µ∞ a 157× | 23,18 | 0,01 mag |
| L6 | Herschel, coeficiente de la Ec. 89 | 0,468 | 0,002 |

- **L1.** Reconstrucción: al flujo de la fila anterior se le suma el del
  anillo, área del anillo por el brillo medio de sus dos isofotas (media de
  las magnitudes). La primera fila no se juzga. 16 filas juzgadas.
- **L2 y L3.** Son los del arnés actual, sin tocar. Además se imprime, sin
  listón, F de tangencia (Crumey 1,378) y el cruce con F = 1,378.
- **L4.** El del arnés actual, sin tocar.
- **L5 y L6.** `telescopio(475, 157, 2,36, 5,08, 1/1,6)` con cielo 21,83
  (Crumey §3.3, parámetros recibidos del tercero). µ∞ es `muLimite` con área
  infinita. El coeficiente es `(R_a/(M²·C_a))^q` con el área en arcmin², y se
  saca de `muLimite` en dos áreas, no de una fórmula aparte.

## Caso malo que cada listón rechaza

- **L1.** Un dígito de OCR mal leído. La fila sin corregir (7,755) falla por
  1,0 mag; un error de 0,1 en una magnitud falla por 0,1. Un error de 0,01 no
  se detecta: queda fuera del alcance.
- **L2 y L3.** El perfil del catálogo, que es el fallo conocido: 20,93′
  (desvío 2,23′) y 22,80 (desvío 0,37). Los dos listones lo rechazan. Olvidar
  el paso de B a V desplaza µ̄ 0,55 mag: L3 lo rechaza.
- **L4.** El recorrido de 1,25′ del catálogo. Lo rechaza.
- **L5.** Omitir el √2 monocular mueve µ∞ 0,38 mag; usar F = 2 en vez de
  2,36, 0,18 mag. Los dos se rechazan.
- **L6.** Omitir M² cambia el coeficiente por un factor 157^1,2 ≈ 430.
  Rechazado. L6 no depende de φ; L5 sí. Por eso van los dos.

## Predicción, con signo

- **L1:** pasa. **L2 y L3:** pasan (se esperan cerca de 18,9′ y 22,40).
- **L4: NO pasa.** Se espera un recorrido de 0,7′ a 1,0′. Es la predicción de
  la cuenta analítica, y si se cumple el arnés seguirá abortando.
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
  interpolación es fija (PCHIP); la lineal se imprime y no se juzga.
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
- **Control nulo medido:** el disco uniforme de 600″ que ya corre en el
  autotest (tangencia en el borde con cielo 21 y 22).
