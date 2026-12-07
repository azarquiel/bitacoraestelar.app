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

## ADR 0046: medida prerregistrada (revisada sin huecos en `4008c2a`)

```
node scripts/harness_hii_fotometria.js --json fot_gal.json "NGC 7808" … "NGC 6015"   # las 40 del spike
```

```
NGC 7808   μ_PS1 21.86  μ_modelo 21.02  Δ 0.84  (válidos 100/100%)
NGC 940    μ_PS1 20.64  μ_modelo 20.23  Δ 0.40  (válidos 100/100%)
NGC 2314   μ_PS1 20.98  μ_modelo 21.25  Δ -0.27  (válidos 100/100%)
NGC 3070   μ_PS1 21.26  μ_modelo 21.27  Δ -0.01  (válidos 100/100%)
NGC 3652   μ_PS1 21.26  μ_modelo 20.45  Δ 0.81  (válidos 100/100%)
NGC 4087   μ_PS1 20.91  μ_modelo 20.75  Δ 0.16  (válidos 100/100%)
IC 786     NO MEDIBLE (válidos 100/100%, señal -1.0025156337272694e-11)
NGC 4648   μ_PS1 20.61  μ_modelo 20.24  Δ 0.37  (válidos 100/100%)
NGC 5337   μ_PS1 21.45  μ_modelo 20.95  Δ 0.50  (válidos 100/100%)
A 1717+73  μ_PS1 20.84  μ_modelo 20.08  Δ 0.77  (válidos 100/100%)
A 2359+23A μ_PS1 22.68  μ_modelo 21.48  Δ 1.21  (válidos 100/100%)
NGC 1012   μ_PS1 22.43  μ_modelo 22.01  Δ 0.42  (válidos 100/100%)
IC 2179    μ_PS1 21.83  μ_modelo 21.83  Δ -0.00  (válidos 100/100%)
NGC 2960   μ_PS1 23.17  μ_modelo 22.37  Δ 0.80  (válidos 100/100%)
NGC 3485   μ_PS1 21.97  μ_modelo 21.43  Δ 0.54  (válidos 100/100%)
NGC 4033   μ_PS1 21.63  μ_modelo 21.80  Δ -0.17  (válidos 100/100%)
NGC 4476   μ_PS1 21.94  μ_modelo 21.92  Δ 0.03  (válidos 100/100%)
NGC 5061   μ_PS1 20.73  μ_modelo 20.68  Δ 0.05  (válidos 100/100%)
NGC 5645   μ_PS1 21.74  μ_modelo 21.66  Δ 0.08  (válidos 100/100%)
NGC 6792   μ_PS1 22.05  μ_modelo 21.46  Δ 0.59  (válidos 100/100%)
A 2357+47  μ_PS1 22.82  μ_modelo 22.58  Δ 0.24  (válidos 100/100%)
NGC 799    μ_PS1 23.67  μ_modelo 22.64  Δ 1.03  (válidos 100/100%)
NGC 1569   μ_PS1 21.95  μ_modelo 21.16  Δ 0.79  (válidos 100/100%)
NGC 2713   μ_PS1 22.18  μ_modelo 21.99  Δ 0.19  (válidos 100/100%)
NGC 3294   μ_PS1 21.51  μ_modelo 21.65  Δ -0.14  (válidos 100/100%)
NGC 3898   μ_PS1 22.28  μ_modelo 21.63  Δ 0.65  (válidos 100/100%)
A 1222+70  μ_PS1 26.14  μ_modelo 23.46  Δ 2.68  (válidos 100/100%)
NGC 4691   μ_PS1 22.64  μ_modelo 21.98  Δ 0.66  (válidos 100/100%)
NGC 5375   μ_PS1 23.25  μ_modelo 22.39  Δ 0.86  (válidos 100/100%)
NGC 6166   μ_PS1 23.89  μ_modelo 23.72  Δ 0.17  (válidos 100/100%)
NGC 7814   μ_PS1 23.01  μ_modelo 22.38  Δ 0.63  (válidos 100/100%)
NGC 1090   μ_PS1 23.40  μ_modelo 22.75  Δ 0.65  (válidos 100/100%)
NGC 1638   μ_PS1 24.38  μ_modelo 24.39  Δ -0.00  (válidos 94/94%)
NGC 2742   μ_PS1 22.92  μ_modelo 22.73  Δ 0.19  (válidos 100/100%)
NGC 3351   μ_PS1 22.96  μ_modelo 22.11  Δ 0.84  (válidos 100/100%)
NGC 3930   μ_PS1 23.43  μ_modelo 23.59  Δ -0.17  (válidos 99/100%)
NGC 4314   μ_PS1 23.11  μ_modelo 22.28  Δ 0.83  (válidos 100/100%)
NGC 4694   μ_PS1 24.64  μ_modelo 23.77  Δ 0.87  (válidos 100/100%)
Holmberg V NO MEDIBLE (válidos 100/100%, señal -6.261825364381446e-11)
NGC 6015   μ_PS1 23.01  μ_modelo 22.69  Δ 0.32  (válidos 100/100%)
```

```
node scripts/harness_hii_fotometria.js --json fot_hii.json NGC1491 IC0417 IC1795 IC1871 IC2144 IC2162 IC4591 IC4954 NGC2359 IC0063 NGC1982 NGC6888 NGC7635
```

```
NGC1491    μ_PS1 22.67  μ_modelo 19.46  Δ 3.21  (válidos 100/100%)
IC0417     μ_PS1 24.82  μ_modelo 19.47  Δ 5.36  (válidos 100/100%)
IC1795     μ_PS1 25.04  μ_modelo 19.47  Δ 5.58  (válidos 100/100%)
IC1871     μ_PS1 25.36  μ_modelo 19.47  Δ 5.89  (válidos 98/100%)
IC2144     μ_PS1 20.85  μ_modelo 19.47  Δ 1.38  (válidos 100/100%)
IC2162     μ_PS1 22.65  μ_modelo 19.46  Δ 3.18  (válidos 100/100%)
IC4591     μ_PS1 22.67  μ_modelo 19.47  Δ 3.21  (válidos 100/100%)
IC4954     μ_PS1 22.45  μ_modelo 19.46  Δ 2.98  (válidos 100/100%)
NGC2359    μ_PS1 25.37  μ_modelo 19.47  Δ 5.90  (válidos 100/100%)
IC0063     NO MEDIBLE (válidos 100/100%, señal -3.7015660603841085e-11)
NGC1982    NO MEDIBLE (válidos 15/100%, señal -1.3725426030713434e-11)
NGC6888    μ_PS1 25.77  μ_modelo 19.82  Δ 5.95  (válidos 100/100%)
NGC7635    μ_PS1 24.45  μ_modelo 22.83  Δ 1.62  (válidos 100/100%)
```

```
node scripts/harness_hii_fotometria.js --juicio fot_gal.json fot_hii.json
```

```
galaxias medibles 38/40 · δ_gal 0.46 · σ_gal 0.52 → M1 FALLA
pendiente Δ/log10 r_e 0.30 → M1b PASA · pendiente Δ/μ_modelo 0.029 → M1c PASA
rango calibrado: μ_PS1 20.61–26.14 · r_e 9.16–104.29″
VÍA DE ESCAPE: las 15 HII sin magnitud salen del catálogo
```

Los JSON de las dos medidas están versionados junto a este fichero:
`hii_701_fot_gal.json` y `hii_701_fot_hii.json`.

## Δ de las galaxias de control por tipo (post hoc; motiva la decisión del dueño)

```
node scripts/spike_701_tipo_morfologico.js simulador_ocular/docs/validacion/hii_701_fot_gal.json
```

```
n=4 (E/S0)         N 13  mediana 0.05  σ 0.19
espiral B/T<0.3    N 10  mediana 0.48  σ 0.54
espiral B/T>=0.3   N 15  mediana 0.65  σ 0.23
```

## ADR 0047: brillo y forma desde el radio de NGC 1491 (decisión del dueño)

```
python3 scripts/spike_701_radio_hii.py
```

```
NGC 1491 por radio (T_e 8000 K, [O III]/Hβ 2.85):
  A_V 3.6  μ_e(n=0,5, r_e 123″) 22.12   μ_g AB mediana r ≤ 30″ 22.04
  A_V 3.9  μ_e(n=0,5, r_e 123″) 22.46   μ_g AB mediana r ≤ 30″ 22.39
  A_V 4.2  μ_e(n=0,5, r_e 123″) 22.81   μ_g AB mediana r ≤ 30″ 22.73
  sensibilidad T_e 7000 K (A_V 3,9): μ_e 22.38
  sensibilidad T_e 9500 K (A_V 3,9): μ_e 22.57
Casos malos:
  A_V = 0            μ_e 18.01   μ_g(r ≤ 30″) 17.93
  A_V 1 mag de menos μ_e 21.32   μ_g(r ≤ 30″) 21.25
Umbral de Crumey a 270×, 457 mm, SQM 21,2 (t 0,8–0,9, F 1–2): μ_lim 22.82–23.61
  ADR 0045: n 1, r_e 66″, μ_e 20,00    centro 18.18  diámetro visible 5.6–6.6′
  ADR 0046: n 1, r_e 66″, μ_e 22,75    centro 20.93  diámetro visible 2.3–3.2′
  radio:    n 0,5, r_e 123″, μ_e 22.46 centro 21.72  diámetro visible 5.0–6.5′
  ADR 0045: n 1, r_e 66″, μ_e 20,00    μ_g(r ≤ 30″) 19.41
  ADR 0046: n 1, r_e 66″, μ_e 22,75    μ_g(r ≤ 30″) 22.16
NGC 1491 final: A_V (B−V) 4.18, (J−K) 3.82, media 4.00 → μ_e 22.58, n 0,5, r_e 123.0″
  diámetro visible a 270×: 4.7–6.3′
  r_e / semieje de catálogo en NGC 1491: 0.558
g − V_escot de un espectro de líneas: +0.65
```

