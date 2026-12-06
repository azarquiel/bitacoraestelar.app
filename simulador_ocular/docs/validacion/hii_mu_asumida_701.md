# μ asumida en regiones HII: medidas (#701, ADR 0045)

2026-12-06. Salidas literales de las que salen las cifras del ADR 0045.

## Cifras de catálogo

```
python3 scripts/spike_701_hii_censo.py
```

```
HII sin magnitud: 42
  sin MajAx (fuera de alcance): 15
  con tamaño: 27; nudos de otra galaxia (< 3 r_e): 8 -> IC0135, NGC0595, NGC0604, NGC1737, NGC1760, NGC1899, NGC1935, NGC2032
  no nudos: 19; Dec > -30: 16; al sur: 3
  (cuáles de las del norte caben en el parche lo dice ps1CabeEnParche: 3 no caben)
HII con magnitud y tamaño: 40; μ_e cruda 15.95 a 27.71; mediana 20.62; cuartiles 19.65 y 22.01; bajo MU_MIN 11
IC 1283 – NGC 6590: 410″; r_e IC 1283 135″; luz de NGC 6590 hasta 3,7·r_e = 115″; hueco 294″
```

Las 16 del norte no nudo menos las 3 que `ps1CabeEnParche` deja fuera (NGC 281,
NGC 1432, IC 5068) son las 13 juzgadas. Cuartiles con `statistics.quantiles`
(método exclusivo).

## Caso malo: controles (harness de `f173799`)

```
node scripts/harness_hii_mu_asumida.js NGC7635 NGC6888 NGC2068
```

```
NGC7635    HII   mag 10.70  lado 9.9′  | L1 PASA (mordida false, NaN-lienzo 0, px 3626)  | L2 PASA (Δ -0.00)  | L3 PASA (Z 235.6 frente a listón 46.4; Zvac 23.2, Znulo -5.2, vacíos a ±3 lados, interior 100%, 9 aperturas)
NGC6888    HII   mag 7.14  lado 12.7′  | L1 PASA (mordida false, NaN-lienzo 0, px 66232)  | L2 PASA (Δ 0.00)  | L3 FALLA (Z 2.9 frente a listón 10.0; Zvac 0.9, Znulo 2.1, vacíos a ±3 lados, interior 100%, 9 aperturas)
NGC2068    RfN   mag 9.27  lado 4.0′  | L1 PASA (mordida false, NaN-lienzo 0, px 7348)  | L2 PASA (Δ 0.00)  | L3 PASA (Z 381.7 frente a listón 10.0; Zvac 1.8, Znulo 0.8, vacíos a ±3 lados, interior 100%, 9 aperturas)
```

## L1-L3 sobre las 13 juzgadas (harness de `6e5e18e`)

```
node scripts/harness_hii_mu_asumida.js NGC1491 IC0417 IC0448 IC1274 IC1283 IC1795 IC1871 IC2144 IC2162 IC4591 IC4954 NGC2359 NGC7822
```

```
NGC1491    HII   mag 8.20  lado 6.6′  | L1 PASA (mordida false, NaN-lienzo 0, px 15781)  | L2 PASA (Δ -0.00)  | L3 PASA (Z 412.2 frente a listón 10.0; Zvac 3.9, Znulo 1.9, vacíos a ±3 lados, interior 100%, 9 aperturas)
IC0417     HII   mag 7.25  lado 10.3′  | L1 PASA (mordida false, NaN-lienzo 0, px 35574)  | L2 PASA (Δ 0.00)  | L3 PASA (Z 18.5 frente a listón 10.0; Zvac 4.5, Znulo -1.2, vacíos a ±3 lados, interior 100%, 9 aperturas)
IC0448     HII   mag 7.09  lado 11.0′  | L1 PASA (mordida false, NaN-lienzo 0, px 27254)  | L2 PASA (Δ 0.00)  | L3 FALLA (Z 12.6 frente a listón 24.4; Zvac 1.6, Znulo 12.2, vacíos a ±3 lados, interior 100%, 9 aperturas)
IC1274     HII   mag 7.54  lado 9.0′  | L1 PASA (mordida false, NaN-lienzo 0, px 25670)  | L2 PASA (Δ 0.00)  | L3 FALLA (Z 60.5 frente a listón 313.5; Zvac 1.0, Znulo 156.8, vacíos a ±3 lados, interior 100%, 9 aperturas)
IC1283     HII   mag 6.65  lado 13.5′  | L1 PASA (mordida false, NaN-lienzo 0, px 54434)  | L2 PASA (Δ -0.00)  | L3 FALLA (Z 4.3 frente a listón 10.0; Zvac 1.2, Znulo 1.6, vacíos a ±3 lados, interior 100%, 9 aperturas)
IC1795     HII   mag 7.14  lado 10.8′  | L1 PASA (mordida false, NaN-lienzo 0, px 33380)  | L2 PASA (Δ 0.00)  | L3 PASA (Z 101.9 frente a listón 26.5; Zvac 13.2, Znulo 6.5, vacíos a ±3 lados, interior 100%, 9 aperturas)
IC1871     HII   mag 9.52  lado 3.6′  | L1 PASA (mordida false, NaN-lienzo 0, px 2837)  | L2 PASA (Δ 0.00)  | L3 PASA (Z 18.8 frente a listón 10.0; Zvac 3.0, Znulo -2.4, vacíos a ±3 lados, interior 98%, 9 aperturas)
IC2144     HII   mag 12.54  lado 1.5′  | L1 PASA (mordida false, NaN-lienzo 0, px 466)  | L2 PASA (Δ 0.00)  | L3 PASA (Z 1160.2 frente a listón 19.1; Zvac 1.5, Znulo 9.5, vacíos a ±3 lados, interior 100%, 9 aperturas)
IC2162     HII   mag 9.52  lado 3.6′  | L1 PASA (mordida false, NaN-lienzo 0, px 4738)  | L2 PASA (Δ 0.00)  | L3 PASA (Z 251.3 frente a listón 10.0; Zvac 1.4, Znulo 0.1, vacíos a ±3 lados, interior 100%, 9 aperturas)
IC4591     HII   mag 7.34  lado 9.9′  | L1 PASA (mordida false, NaN-lienzo 0, px 20553)  | L2 PASA (Δ -0.00)  | L3 PASA (Z 856.1 frente a listón 375.9; Zvac 4.9, Znulo 187.9, vacíos a ±3 lados, interior 100%, 9 aperturas)
IC4954     HII   mag 11.34  lado 1.6′  | L1 PASA (mordida false, NaN-lienzo 0, px 941)  | L2 PASA (Δ -0.00)  | L3 PASA (Z 185.9 frente a listón 10.0; Zvac 1.4, Znulo -2.7, vacíos a ±3 lados, interior 100%, 9 aperturas)
NGC2359    HII   mag 8.29  lado 6.4′  | L1 PASA (mordida false, NaN-lienzo 0, px 20243)  | L2 PASA (Δ -0.00)  | L3 PASA (Z 29.9 frente a listón 14.2; Zvac 1.3, Znulo -7.1, vacíos a ±3 lados, interior 100%, 9 aperturas)
NGC7822    HII   mag 7.78  lado 8.1′  | L1 PASA (mordida false, NaN-lienzo 0, px 15368)  | L2 PASA (Δ 0.00)  | L3 FALLA (Z -9.8 frente a listón 12.9; Zvac 2.2, Znulo -6.5, vacíos a ±3 lados, interior 100%, 9 aperturas)
```

Las 13 se juzgaron con k = 3: ninguna llegó a usar k = 4…6.

## L4 — no se degrada lo que estaba (catálogo final, `361778d`)

`node scripts/test_nebulosas_emision_reflexion.js`: sale con 0, 38 comprobaciones
`ok`, M78, NGC 2023, NGC 7635 y NGC 6888 con sus cinco veredictos. Líneas que
no son `ok`:

```
Las clases de emisión y reflexión entran por la puerta del catálogo:
μ asumida: la fila derivada cae exactamente en el suelo de la tubería:
Sin borde real: emisión/reflexión siguen la isofota, como las galaxias:
Puerta de tamaño: si el recorte máximo no contiene el objeto, no se finge:
Reflexión (NGC2068, parche real):
Reflexión con μ asumida (NGC2023, parche real):
Emisión (NGC7635, parche real):
Emisión filamentosa (NGC6888, parche real):
todo en orden.
```

`node scripts/test_golden_difusas.js`: `GOLDEN: todo bit a bit.`

`node scripts/bateria.js --rapida`, tras regenerar el informe de texturas (el
único rojo nuevo, `test_dso_texturas.js`, era el informe sin regenerar; corrido
suelto después, «todo en orden»):

```
150 tests en 5 min 28 s

3 fallo(s) ESPERADO(S), con ticket:
  test_halo_v7_e5.js  #294 · E5.4 sobre matriz_v7.json, archivada el 2026-08-17
  test_psf_produccion.js  #672 · §8, 457 frente a 914 mm con la PSF de libro de #547
  test_resolucion_ps1.js  #672 · §10, 457 frente a 914 mm con la PSF de libro de #547
```

## Exploratorio: brillo de NGC 1491 frente a PS1 (motiva el ADR 0046, no lo valida)

Tras la observación del dueño (18", 270× y 480×, SQM 21,2, sin filtro: más débil
que la simulación). Sin prerregistro.

```
node scripts/spike_701_exploratorio_ngc1491.js NGC7635 NGC1491 NGC2068
```

```
NGC7635 (mag fila 10.7, r_e 98.59″) zpt 32.534 asinh false exptime 1032
  r 0–15″   μ_g PS1 24.18   μ simulador 27.37   Δ(sim − PS1) 3.19
  r 15–30″   μ_g PS1 23.48   μ simulador 25.58   Δ(sim − PS1) 2.10
  r 30–60″   μ_g PS1 22.95   μ simulador 24.77   Δ(sim − PS1) 1.82
  r 60–90″   μ_g PS1 23.29   μ simulador 25.28   Δ(sim − PS1) 1.99
  r 90–120″   μ_g PS1 24.64   μ simulador —   Δ(sim − PS1) NaN
NGC1491 (mag fila 8.2, r_e 66.14″) zpt 32.336 asinh false exptime 860
  r 0–15″   μ_g PS1 21.31   μ simulador 18.83   Δ(sim − PS1) -2.49
  r 15–30″   μ_g PS1 21.74   μ simulador 19.30   Δ(sim − PS1) -2.44
  r 30–60″   μ_g PS1 22.68   μ simulador 20.47   Δ(sim − PS1) -2.21
  r 60–90″   μ_g PS1 23.80   μ simulador 22.94   Δ(sim − PS1) -0.86
  r 90–120″   μ_g PS1 25.41   μ simulador —   Δ(sim − PS1) NaN
NGC2068 (mag fila 9.27, r_e 40.5″) zpt 32.094 asinh false exptime 688
  r 0–15″   μ_g PS1 20.57   μ simulador 20.38   Δ(sim − PS1) -0.19
  r 15–30″   μ_g PS1 20.42   μ simulador 20.19   Δ(sim − PS1) -0.23
  r 30–60″   μ_g PS1 20.56   μ simulador 20.37   Δ(sim − PS1) -0.19
  r 60–90″   μ_g PS1 21.61   μ simulador 22.20   Δ(sim − PS1) 0.60
  r 90–120″   μ_g PS1 22.60   μ simulador —   Δ(sim − PS1) NaN
```

