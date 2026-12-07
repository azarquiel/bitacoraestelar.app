# Prerregistro — el brillo de las regiones HII sin magnitud sale de su continuo de radio

Fecha: 2026-12-07
Estado: prerregistrado, pendiente de revisión. Ticket: #701.
Enmienda a: ADR 0046 (sustituye la μ medida en PS1 de las 9 HII que pasan L3
del ADR 0045).

Comprometido ANTES de cruzar ninguna fila con Paladini+2003 salvo NGC 1491, y
antes de medir nada en PS1 con la apertura de V1. Ningún listón se retoca tras
ver la salida.

## El hecho que lo motiva

Con la μ medida en PS1 del ADR 0046, NGC 1491 pasó de μ_e 20,0 a 22,75, y el
dueño dice que ahora faltan zonas que vio (18", 270× y 480×, SQM 21,2, sin
filtro). Con 20,0 la había visto más débil que la simulación. La investigación
`docs/notas/brillo-visual-hii-sin-magnitud.md` explica las dos cosas:

1. **PS1 resta fondo a escala de ~150–200″** (Waters+2020, §3.7 y §3.10), y en
   una HII extensa se come el borde. Comparado con el radio, PS1 pierde 0,5,
   1,4 y 2,8 mag a 45″, 75″ y 105″ del centro de NGC 1491. Es el mismo síntoma
   que NGC 6888 (Δ ≈ 6) y que el orden invertido IC 4591 / NGC 2359 frente a
   sus clases LBN.
2. **La forma importa tanto como la amplitud.** Con n = 1 y r_e 66″ no hay μ_e
   que cuadre las dos observaciones: o el núcleo sale demasiado brillante
   (20,0) o se pierde el borde (22,75).

**Lo ya visto que no puede validar la regla:** todo lo de NGC 1491 (radio, PS1
por anillos, diámetro visible) y las Δ de PS1 del ADR 0046. Lo único no visto es
el cruce con Paladini del resto de filas y la medida de V1 en ellas.

## Lo que se decide (si pasa)

Se aplica a las **9 HII sin magnitud que pasan L3 del ADR 0045**: NGC 1491,
IC 417, IC 1795, IC 1871, IC 2144, IC 2162, IC 4591, IC 4954 y NGC 2359. El
rango calibrado del ADR 0046 deja de aplicarse, así que IC 1795 e IC 2144
vuelven. Las 6 sin parche siguen con la μ asumida = 20,0.

1. **Vía radio.** Entra por esta vía una fila que cumple las dos condiciones:
   - tiene fuente en Paladini+2003 (VizieR J/A+A/397/213) a menos de
     máx(2′, θ/2) de su centro; si hay varias, cuenta la más cercana;
   - tiene **estrella excitadora** nombrada en la literatura, con tipo espectral
     O–B1 y fotometría B, V, J, K en SIMBAD.

   Su fila pasa a ser:
   - **perfil gaussiano**: Sérsic n = 0,5, con r_e = θ/2 (HWHM) y b/a = 1;
   - **μ_e** según la cadena de `scripts/spike_701_radio_hii.py`: S, θ → EM →
     Hβ + [O III] → extinción → μ en V escotópica. Fijos: T_e = 8000 K,
     [O III] 5007/Hβ = 2,85, caso B.
   - **A_V**: media de dos estimaciones. Una es 3,1·E(B−V); la otra,
     E(J−K)/0,170 (Rieke & Lebofsky 1985). Los colores intrínsecos salen de
     Martins & Plez 2006 para su tipo espectral.
2. **Vía prior.** Las filas sin radio, o las que fallan V1, toman como **μ_e la
   mediana de las filas de la vía radio que pasan V1**, y conservan su
   geometría actual (n = 1, r_e = 0,30·semieje). Es un prior, no una medida, y
   así se declara.
3. **El suelo** `MU_MIN` = 20,0 se mantiene.

## Listones

1. **V1 — el radio cuadra con PS1 donde PS1 es fiable.** En cada fila de la vía
   radio:
   - se mide μ_g AB de PS1 como la mediana dentro de r ≤ 30″, muy por debajo de
     la celda de fondo de 150″; mismo harness, mismo vacío, mismo punto cero;
   - se compara con la μ_g AB que predice el perfil de radio en ese círculo;
   - el listón es |diferencia| ≤ **0,6 mag**.

   La fila que falla pasa a la vía prior.
2. **V2 — forma visible.** Con la fila nueva de NGC 1491, el diámetro visible a
   270× (umbral de Crumey 2014 Ec. 56, t 0,8–0,9, F 1–2) cae dentro de
   **4–9′**. Ese rango sale de LBN 704 (6′×9′), un catálogo independiente.
3. **L4 otra vez:** `test_nebulosas_emision_reflexion.js`,
   `test_golden_difusas.js` y la batería rápida, sin rojos nuevos.

## Caso malo rechazado

Cifras de `python3 scripts/spike_701_radio_hii.py`, en NGC 1491:

| Fila | μ_g(r ≤ 30″) | Diámetro visible a 270× | Rechazada por |
|---|---|---|---|
| ADR 0045 (n 1, μ_e 20,00) | 19,41 | 5,6–6,6′ | V1: unas 2,2 mag más brillante que el radio y que PS1 |
| ADR 0046 (n 1, μ_e 22,75) | 22,16 | **2,3–3,2′** | V2 |
| Radio sin extinción (A_V = 0) | 17,61 | — | V1 (~4,4 mag) |
| Radio con 1 mag de A_V de menos | 20,92 | — | V1 (1,14 mag frente a 0,6) |
| **Radio (A_V 3,9)** | **22,06** | **5,7–7,1′** | — |

Cada fila vieja la rechaza al menos un listón. V1 detecta la amplitud y V2 la
forma: ninguno de los dos basta solo, y por eso van juntos.

## Potencia, referencia, grados de libertad, forma

- **Potencia.** V1 tiene un único listón de 0,6, aproximadamente la mitad del
  efecto de equivocarse en 1 mag de A_V (1,14). El ruido de PS1 en 30″ es de
  centésimas. Lo que más pesa es la estructura: un nudo compacto hace a PS1 más
  brillante que la gaussiana. En NGC 1491 ya se vio: el nudo del núcleo, a
  0–15″, da 21,31 frente a 22,06. Una fila con un nudo así puede fallar V1
  aunque el radio sea correcto; entonces cae en la vía prior, que no es un
  daño.
- **Referencia no degenerada.** El radio y PS1 son instrumentos
  independientes, y ninguno se calibra con el otro.
- **Grados de libertad.** Ninguno se ajusta. T_e, [O III]/Hβ y R_V son fijos.
  La A_V sale de la estrella, no de la nebulosa. Sensibilidad (spike): T_e
  7000–9500 K mueve μ_e −0,08/+0,10; A_V ±0,3 la mueve ±0,34.
- **Forma frente a amplitud.** Se separan: V1 mide la amplitud, en el centro;
  V2 mide la forma, con el diámetro visible.

## Signo predicho

- Vía radio: las filas salen **más brillantes** que con PS1, porque PS1 resta
  el borde. NGC 1491 pasa de 22,75 a ~22,1.
- Vía prior: IC 417, IC 1871 y NGC 2359 (hoy 24,9–25,4) salen mucho más
  brillantes, en torno a 22. IC 4591 e IC 4954 apenas cambian.
- Si V1 sale con signo sistemático (PS1 más débil que el radio en todas), es la
  resta de fondo que llega ya a 30″. Se anota; no cambia ninguna regla.

## Alcance

- Las 9 HII de arriba. Las demás clases no se tocan: HII con magnitud, RfN,
  planetarias, restos de supernova y galaxias.
- La vía prior **no** corrige la forma de las filas sin radio. Su diámetro
  visible será menor que el de una gaussiana del mismo μ_e. Se acepta.
- **Riesgo post hoc declarado.** El método nació de NGC 1491, después de ver
  sus datos. V1 en las otras filas de la vía radio es la única prueba no vista.
  Si NGC 1491 es la única de la vía radio, la regla queda validada solo por su
  propio caso, y así se dirá en el resultado.

## Vía de escape

- Si **ninguna** fila de la vía radio pasa V1, no hay prior medido: se mantiene
  el estado del ADR 0046 (`278dbbd`).
- Si V2 falla, también se mantiene el estado del 0046.
- No se mueve ningún umbral.
