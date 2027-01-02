# Dónde está el núcleo de cinco galaxias: posiciones publicadas (#924)

Fecha: 2026-12-31. Ámbito: UGC 6132, NGC 1275, NGC 3031, NGC 1068 y NGC 2470, las que el
[ADR 0074](../adr/0074-preregistro-el-centro-de-una-galaxia-va-en-su-nucleo.md) dejó sin mover.

> **Esta búsqueda se hizo después de ver los datos.** No es una prueba del prerregistro. Usar cualquiera de estas
> posiciones exige enmendar la regla 1 del ADR 0074, y eso lo decide el dueño. Lo aceptó:
> [ADR 0077](../adr/0077-preregistro-el-centro-de-una-galaxia-tambien-puede-venir-de-icrf2.md).

**F** es la fuente de Gaia DR4 que el ticket tomó por núcleo. Todas las distancias a F son cálculo propio (con cos δ):
«sin red.» usa la posición tal como está publicada; «red.», redondeada a 0,1 s y 1″, como pide la regla 1.

## 1. Respuesta corta

| Galaxia  | ¿Está resuelto dónde está el núcleo?                    | Fuente anterior a Gaia que lo dice                                 | ¿La admite la regla 1 tal como está?                        |
| -------- | ------------------------------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------- |
| UGC 6132 | Sí: en F, a 0,00″                                       | VLBI: ICRF1 (1998), ICRF2 (2009). Placas: Clements (1983)          | No: HyperLEDA cae a 2,42″ y la referencia de NED es de 2016 |
| NGC 1275 | Sí: en F, a 0,00″                                       | VLBI: ICRF1 (1998), VCS1 (2002), ICRF2. Placas: Clements (1981)    | No: HyperLEDA cae a 3,42″ y la referencia de NED es de 2019 |
| NGC 3031 | Sí: en F, a 0,00″                                       | VLBI: ICRF1 (1998), ICRF2 (2009). Placas: Argyle y Eldridge (1990) | No: HyperLEDA cae a 6,34″ y la referencia de NED es de 2017 |
| NGC 1068 | Sí, a 0,1″: el núcleo activo (S1) está a 0,08″ de F     | Radio: Muxlow+ (1996), Gallimore+ (2004). Placas: Clements (1981)  | Sí, ya la admitía por HyperLEDA (1,37″); la frena su ficha  |
| NGC 2470 | Sí, y **no es F**: el centro está a 9-10″ de F, al este | 2MASS, SDSS DR9 (CCD de 2003), UZC (1999)                          | No aplica: F parece una estrella de la Vía Láctea           |

- En las tres primeras, el VLBI da el núcleo con error de milésimas de segundo de arco o menos, sin depender de Gaia.
- El redondeo manda en la columna «red.»: con F tan cerca, los 0,15-0,46″ son casi solo redondeo.
- La distancia de 2,0″ no distingue entre las fuentes buenas: todas la cumplen. Lo que las separa es de dónde salen.

## 2. UGC 6132 (Mrk 421, 1101+384)

F: 166,1138080 +38,2088331.

| Fuente                                   | Año  | Método                       | Posición J2000 publicada             | Error                  | Sin red. | Red. | ≤ 2,0″ |
| ---------------------------------------- | ---- | ---------------------------- | ------------------------------------ | ---------------------- | -------- | ---- | ------ |
| [ICRF1][i251]                            | 1998 | VLBI                         | 11 04 27.313906 +38 12 31.79908      | 0,000039 s; 0,52 mas   | 0,00     | 0,26 | sí     |
| [ICRF2][i323], fuente de definición      | 2009 | VLBI, 528 sesiones           | 11 04 27.31394136 +38 12 31.7990644  | 0,0000036 s; 0,044 mas | 0,00     | 0,26 | sí     |
| [Le Bail+][lebail], la referencia de NED | 2016 | VLBI, 613 sesiones           | 11 04 27.3139430 +38 12 31.7990382   | 8 y 9 µas (a)          | 0,00     | 0,26 | sí     |
| [ICRF3][icrf3], fuente de definición     | 2020 | VLBI                         | 11 04 27.31394613 +38 12 31.7989931  | 0,0000027 s; 0,033 mas | 0,00     | 0,26 | sí     |
| [Clements II][c83], p. 813               | 1983 | Placas del RGO, época 1977,2 | B1950: 11 01 40.598 +38 28 42.74 (b) | 0,008 s; 0,09″         | 0,42     | 0,26 | sí     |
| [SDSS DR9][sdss9]                        | 2012 | CCD, 2003,3                  | 166.113814 +38.208825                | 0,05″                  | 0,03     | 0,26 | sí     |
| [2MASS PSC][psc]                         | 2003 | Infrarrojo                   | 166.113771 +38.208855                | 0,08″ × 0,06″          | 0,13     | 0,26 | sí     |
| [FIRST][first]                           | 2015 | VLA, 1,4 GHz                 | 11 04 27.324 +38 12 31.60            | —                      | 0,23     | 0,26 | sí     |
| [HyperLEDA][leda], PGC 33452             | 2003 | Recopilación                 | 11 04 27.4 +38 12 34                 | —                      | 2,42     | 2,42 | **no** |
| [Cotton+][cotton]                        | 1999 | Óptico                       | 11 04 27.48 +38 12 30.3              | 0,11 s; 1,3″           | 2,47     | 2,84 | **no** |

(a) Según la nota de su tabla 1, vienen de la solución 2015a del Goddard y son «probablemente demasiado optimistas»; el
paper sugiere ×1,5 y sumar 40 µas en cuadratura. Leído a través de un extracto automático de la página de IOP.
(b) La conversión a J2000 es propia: véase §7.

- **Lo que dice la fuente.** La posición de Le Bail+ es una medida de VLBI del Goddard, no una copia. El artículo salió en
  línea el 25 de febrero de 2016 (Crossref), antes de Gaia DR1. ICRF2 usa observaciones de 1994 a 2008.
- **Inferencia.** La posición de NED no puede venir de Gaia. El corte «anterior a 2016» la excluye por el año, no por
  dependencia. ICRF1 e ICRF2 dan lo mismo y son anteriores a 2016 sin discusión.
- HyperLEDA tiene al lado PGC 33453, a 11,7″ de F: es otra galaxia, no la fila buena.

## 3. NGC 1275 (3C 84, 0316+413)

F: 49,9506673 +41,5116961.

| Fuente                               | Año  | Método                       | Posición J2000 publicada             | Error                  | Sin red. | Red. | ≤ 2,0″ |
| ------------------------------------ | ---- | ---------------------------- | ------------------------------------ | ---------------------- | -------- | ---- | ------ |
| [ICRF1][i251]                        | 1998 | VLBI                         | 03 19 48.160106 +41 30 42.10328      | 0,00018 s; 3,8 mas     | 0,00     | 0,46 | sí     |
| [VCS1][vcs1]                         | 2002 | VLBA                         | 03 19 48.160129 +41 30 42.10696      | 0,08 y 0,12 mas        | 0,00     | 0,46 | sí     |
| [ICRF2][i323]                        | 2009 | VLBI, 172 sesiones           | 03 19 48.16009577 +41 30 42.1037450  | 0,00011 s; 3,7 mas     | 0,00     | 0,46 | sí     |
| [ICRF3][icrf3]                       | 2020 | VLBI, 264 sesiones           | 03 19 48.16011196 +41 30 42.1036355  | 0,0000056 s; 0,082 mas | 0,00     | 0,46 | sí     |
| NED, preferida (cita a Xu+ 2019) (c) | 2019 | VLBI                         | 49.95066713 +41.51169545             | —                      | 0,00     | 0,46 | sí     |
| [Clements I][c81], p. 830            | 1981 | Placas del RGO, época 1976,0 | B1950: 03 16 29.568 +41 19 52.12 (b) | 0,007 s; 0,08″         | 0,21     | 0,46 | sí     |
| [Argyle y Eldridge][a90], p. 505     | 1990 | Placas del RGO, época 1984,0 | B1950: 03 16 29.546 +41 19 52.26 (b) | 0,011 s; 0,13″         | 0,41     | 0,68 | sí     |
| [2MASS PSC][psc]                     | 2003 | Infrarrojo                   | 49.950635 +41.511707                 | 0,06″                  | 0,10     | 0,46 | sí     |
| [2MASS XSC][xsc]                     | 2003 | Infrarrojo                   | 49.950981 +41.511681                 | —                      | 0,85     | 0,46 | sí     |
| [HyperLEDA][leda], PGC 12429         | 2003 | Recopilación                 | 03 19 48.4 +41 30 40                 | —                      | 3,42     | 3,42 | **no** |
| [Cotton+][cotton]                    | 1999 | Óptico                       | 03 19 48.38 +41 30 39.7              | 0,22 s; 2,4″           | 3,45     | 3,42 | **no** |

(c) **El paper que cita NED no publica coordenadas.** La tabla 2 de [Xu+ 2019][xu] lista índices de estructura de 3417
fuentes de ICRF3, sin posición. Cálculo propio: la de ICRF3, pasada a grados, da 49.95066713 +41.51169545, las mismas cifras
que NED. Inferencia: NED enseña la posición de ICRF3, que es VLBI y no viene de Gaia.

## 4. NGC 3031 (M 81, 0951+693)

F: 148,8882229 +69,0652948.

| Fuente                                                  | Año  | Método                       | Posición J2000 publicada             | Error                 | Sin red. | Red. | ≤ 2,0″ |
| ------------------------------------------------------- | ---- | ---------------------------- | ------------------------------------ | --------------------- | -------- | ---- | ------ |
| [ICRF1][i251]                                           | 1998 | VLBI                         | 09 55 33.173011 +69 03 55.06104      | 0,00022 s; 0,89 mas   | 0,00     | 0,15 | sí     |
| Bietenholz+ 2001, citado en [Bietenholz+ 2004][b04] (d) | 2001 | VLBI, referida a SN 1993J    | 09 55 33.173063 +69 03 55.061464     | 40 µas                | 0,00     | 0,15 | sí     |
| [ICRF2][i323]                                           | 2009 | VLBI, 75 sesiones            | 09 55 33.17306143 +69 03 55.0609270  | 0,000013 s; 0,064 mas | 0,00     | 0,15 | sí     |
| [Truebenbach y Darling][tru], la referencia de NED      | 2017 | VLBI                         | 09 55 33.173052 +69 03 55.060599     | 0,037 ms; 0,14 mas    | 0,00     | 0,15 | sí     |
| [ICRF3][icrf3]                                          | 2020 | VLBI, 78 sesiones            | 09 55 33.17307606 +69 03 55.0609057  | 0,000012 s; 0,053 mas | 0,00     | 0,15 | sí     |
| [Argyle y Eldridge][a90], p. 505                        | 1990 | Placas del RGO, época 1983,2 | B1950: 09 51 27.280 +69 18 08.06 (b) | 0,023 s; 0,12″        | 0,18     | 0,40 | sí     |
| [2MASS PSC][psc]                                        | 2003 | Infrarrojo                   | 148.888159 +69.065292                | 0,08″ × 0,07″         | 0,08     | 0,15 | sí     |
| [HyperLEDA][leda], PGC 28630                            | 2003 | Recopilación                 | 09 55 34.1 +69 03 59                 | —                     | 6,34     | 6,34 | **no** |
| [Cotton+][cotton]                                       | 1999 | Óptico                       | 09 55 34.04 +69 03 59.4              | 0,71 s; 3,8″          | 6,36     | 5,93 | **no** |

(d) Cita secundaria: el PDF de 2001 dio 403 y solo se ha leído el de 2004, que la reproduce.

- **Lo que dice la fuente.** Truebenbach y Darling usan sesiones de VLBI de 1979 a marzo de 2017, atadas a las fuentes de
  definición de ICRF2. Nombran Gaia solo como trabajo futuro.
- **Inferencia.** La posición de NED es de 2017, pero no sale de Gaia. ICRF2 da la misma con datos de 1993 a 2008.

## 5. NGC 1068 (M 77)

F: 40,6696223 −0,0132949. Aquí «el núcleo» no es el punto más brillante: el motor está oculto por polvo y la literatura lo
pone en la componente de radio **S1**. No está en ICRF1, ICRF2 ni ICRF3 (cono de 10″ vacío).

| Fuente                                        | Año  | Qué mide                                   | Posición J2000 publicada             | Error                 | Sin red. | Red. | ≤ 2,0″ |
| --------------------------------------------- | ---- | ------------------------------------------ | ------------------------------------ | --------------------- | -------- | ---- | ------ |
| [Muxlow+][mux], §3.2                          | 1996 | Núcleo activo, radio (MERLIN)              | 02 42 40.7098 −00 00 47.938          | 20 mas                | 0,08     | 0,20 | sí     |
| [Gallimore+ 2004][g04]                        | 2004 | S1, VLBA, 5 GHz                            | 02 42 40.70907 −00 00 47.9445        | ~1 mas                | 0,08     | 0,20 | sí     |
| [Gallimore+ 2023][g23]                        | 2023 | S1, continuo a 22 GHz                      | 02 42 40.70901 −00 00 47.9448        | —                     | 0,08     | 0,20 | sí     |
| [Kishimoto][kis], tabla 2                     | 1999 | Núcleo oculto, por polarización (HST)      | 02 42 40.713 −00 00 47.93            | 0,006 s; −0,11/+0,14″ | 0,09     | 0,20 | sí     |
| Capetti+ 1997, citado en [Kishimoto][kis] (e) | 1997 | Pico **óptico** (HST), no el núcleo        | 02 42 40.711 −00 00 47.81            | 0,005 s; 0,08″        | 0,06     | 0,20 | sí     |
| [Galliano+][gal]                              | 2003 | Pico en banda K                            | 02 42 40.702 −00 00 48.04            | 0,012 s; 0,18″        | 0,21     | 0,20 | sí     |
| [Clements I][c81], p. 830                     | 1981 | Placas del RGO, época 1976,0               | B1950: 02 40 07.076 −00 13 31.48 (b) | 0,006 s; 0,09″        | 0,48     | 0,20 | sí     |
| [RFC 2026d][rfc]                              | 2026 | VLBI, 20 observaciones, época media 2018,5 | 02 42 40.721446 −00 00 47.52748      | 8 y 9 mas             | 0,38     | 0,20 | sí     |
| [AllWISE][wise], la preferida de NED          | 2013 | Infrarrojo medio                           | 40.6696000 −0.0132865                | 0,003″                | 0,09     | 0,20 | sí     |
| [2MASS PSC][psc]                              | 2003 | Infrarrojo                                 | 40.669613 −0.013339                  | 0,07″                 | 0,16     | 0,20 | sí     |
| [FIRST][first]                                | 2015 | VLA, 1,4 GHz                               | 02 42 40.754 −00 00 46.66            | —                     | 1,38     | 1,61 | sí     |
| [HyperLEDA][leda], PGC 10266                  | 2003 | Recopilación                               | 02 42 40.8 −00 00 48                 | —                     | 1,37     | 1,37 | sí     |
| [Cotton+][cotton]                             | 1999 | Óptico                                     | 02 42 40.83 −00 00 48.4              | 0,18 s; 2,7″          | 1,89     | 1,37 | sí     |

(e) Cita secundaria: el PDF de Capetti+ dio 403. Lo reproducen Kishimoto y Galliano+.

- **Lo que dicen las fuentes.** Muxlow+ propone S1 como núcleo activo. Galliano+ (p. 2), citando a Capetti+, pone el pico
  óptico 0,13″ ± 0,1″ al norte de S1, en una nube de gas (la «nube B»).
- **Cálculo propio: distancia a S1.** F, 0,08″; pico óptico del HST, 0,14″; pico en banda K, 0,14″; 2MASS, 0,08″; placa de
  Clements, 0,52″; RFC, 0,46″.
- **Inferencia.** RFC se aparta de S1 porque puede haber medido otra parte del chorro; no se ha comprobado.
- La diferencia entre núcleo oculto y pico óptico es menor que el redondeo de la regla: para el simulador no cambia nada.

## 6. NGC 2470: F no es el núcleo

F: 118,5837280 +4,4594271. Centro del RC3 (`galaxias-datos.js`): 118,58542 +4,45944, a 6,07″ de F.

| Fuente                                    | Año  | Qué mide                            | Posición J2000 publicada   | Error         | ″ a F, sin red. | ″ a F, red. | ≤ 2,0″ | ″ al RC3, sin red. |
| ----------------------------------------- | ---- | ----------------------------------- | -------------------------- | ------------- | --------------- | ----------- | ------ | ------------------ |
| [SDSS DR9][sdss9], clase 3 (galaxia)      | 2012 | Centro de la galaxia, CCD de 2003,1 | 118.586430 +4.459708       | 0,05″ × 0,04″ | 9,75            | 9,11        | **no** | 3,75               |
| [2MASS XSC][xsc]                          | 2003 | Centro de la galaxia, infrarrojo    | 118.586555 +4.459647       | —             | 10,18           | 10,60       | **no** | 4,14               |
| [2MASS PSC][psc]                          | 2003 | Pico de la galaxia, infrarrojo      | 118.586504 +4.459689       | 0,07″         | 10,01           | 10,60       | **no** | 3,99               |
| [AllWISE][wise], la preferida de NED      | 2013 | Infrarrojo medio                    | 118.5865182 +4.4597709     | 0,03″         | 10,09           | 10,60       | **no** | 4,12               |
| [NASA-Sloan Atlas][nsa]                   | 2011 | Centro de la galaxia                | 118.586465579 +4.459672748 | —             | 9,87            | 10,60       | **no** | 3,85               |
| [UZC][uzc]                                | 1999 | Centro óptico                       | 07 54 20.7 +04 27 35       | —             | 9,11            | 9,11        | **no** | 3,15               |
| Pan-STARRS DR2, stack (f)                 | 2020 | Centro de la galaxia                | 118.58639943 +4.45968306   | —             | 9,63            | 9,11        | **no** | 3,62               |
| [HyperLEDA][leda], PGC 22137              | 2003 | Recopilación                        | 07 54 20.6 +04 27 36       | —             | 7,83            | 7,83        | **no** | 2,50               |
| [Cotton+][cotton]                         | 1999 | Óptico                              | 07 54 20.60 +04 27 35.8    | 0,12 s; 1,8″  | 7,78            | 7,83        | **no** | 2,34               |
| [ALFALFA][alfa], contrapartida óptica     | 2018 | Óptico                              | 07 54 20.5 +04 27 35       | —             | 6,15            | 6,15        | **no** | 1,02               |
| [SDSS DR9][sdss9], clase 6 (**estrella**) | 2012 | El objeto que está en F             | 118.583750 +4.459433       | 0,001″        | 0,08            | 0,10        | es F   | 5,99               |
| [2MASS PSC][psc]                          | 2003 | El objeto que está en F             | 118.583801 +4.459491       | 0,10″         | 0,35            | 0,10        | es F   | 5,81               |

(f) No es independiente de Gaia (§7). Leído en `catalogs.mast.stsci.edu`. El NASA-Sloan Atlas se leyó en SkyServer, y el
enlace lleva a su artículo.

El centroide de HI de ALFALFA (07 54 20.6 +04 27 18) queda a 17,6″ de F: es de una antena única y no sirve para esto.

**F en Gaia DR3** ([I/355][gaia], y repetido en GAVO), fuente 3095402553936717440:

| Dato                                | Valor                  |
| ----------------------------------- | ---------------------- |
| Paralaje                            | 0,7905 ± 0,0473 mas    |
| Movimiento propio en AR (con cos δ) | −6,795 ± 0,050 mas/año |
| Movimiento propio en Dec            | −5,437 ± 0,035 mas/año |
| RUWE                                | 0,971                  |
| Probabilidad de estrella (`PSS`)    | 0,99996                |
| G                                   | 16,107                 |

- **Lo que dicen las fuentes.** SDSS ve dos objetos: una estrella en F y una galaxia 9,75″ al este. Gaia tiene otra fuente
  en el centro de la galaxia, 3095402553934603648, G 19,35, sin paralaje ni movimiento propio.
- **Inferencia: F es una estrella de la Vía Láctea.** La paralaje vale 16,7 veces su error. Y 8,70 mas/año a los 60,1 Mpc
  que da ALFALFA serían unas 8 veces la velocidad de la luz: F no puede estar en NGC 2470.
- **Inferencia: el RC3 está entre las dos.** El núcleo queda 3,1-4,1″ al este del centro del RC3 y F, 6″ al oeste. Mover el
  centro a F lo alejaría del núcleo.
- **Cálculo propio: hoy el simulador ya respeta el núcleo.** Esa fuente de G 19,35 (118,5864492 +4,4597257) está a 0,09″
  del centro de SDSS y a 3,83″ del centro del RC3, dentro de las 4″ de `centroGalaxiaAs`. El margen es de 0,17″.
- **UGC y CGCG no ayudan.** Los dos dan 07 51.7 +04 35 (B1950), con precisión de minutos, y ninguna nota sobre una estrella
  ([VII/26D][ugc], [VII/190][cgcg]). Las velocidades vistas son de la
  galaxia, no de F: 4126 ± 51 km/s en UZC y 4013 km/s en ALFALFA.
- Ninguna publicación encontrada comenta la estrella; la búsqueda fue solo por web.

## 7. Cómo se ha hecho

- **Marco.** Las posiciones de VLBI están en el sistema ICRS; las de ICRF3, a la época 2015,0.
- **Placas del RGO (b).** Los tres artículos dan B1950. Las distancias de las tablas usan una conversión propia (FK4 a FK5, sin
  movimiento propio, a la época de la placa). Control: 3C 120 cae a 0,20″ de su posición de VLBI. La
  [calculadora de NED][nedcalc] da casi lo mismo, y ningún veredicto cambia:

| Fuente                      | J2000, conversión propia  | ″ a F, sin red. y red. | J2000, NED                    | ″ a F, sin red. y red. |
| --------------------------- | ------------------------- | ---------------------- | ----------------------------- | ---------------------- |
| UGC 6132, Clements II       | 11 04 27.344 +38 12 31.58 | 0,42 y 0,26            | 11 04 27.34599 +38 12 31.6059 | 0,42 y 0,26            |
| NGC 1275, Clements I        | 03 19 48.161 +41 30 42.32 | 0,21 y 0,46            | 03 19 48.16045 +41 30 42.3062 | 0,20 y 0,46            |
| NGC 1275, Argyle y Eldridge | 03 19 48.139 +41 30 42.44 | 0,41 y 0,68            | 03 19 48.13840 +41 30 42.4239 | 0,40 y 0,68            |
| NGC 3031, Argyle y Eldridge | 09 55 33.142 +69 03 54.99 | 0,18 y 0,40            | 09 55 33.15525 +69 03 54.9520 | 0,15 y 0,15            |
| NGC 1068, Clements I        | 02 42 40.740 −00 00 47.70 | 0,48 y 0,20            | 02 42 40.74382 −00 00 47.7576 | 0,53 y 0,20            |

- **Independencia de Gaia.** ICRF3 es VLBI; un prototipo suyo sirvió para orientar Gaia DR2 ([Charlot+ 2020][icrf3p]), o sea
  que la dependencia va al revés. Pan-STARRS DR2 **no** es independiente: su astrometría está atada a Gaia DR1
  ([Magnier+ 2020][magnier]). En NGC 2470 solo acompaña.
- **HyperLEDA y Cotton+.** En cuatro de las cinco casi coinciden (en UGC 6132, no). Parece que HyperLEDA tomó de ahí la
  posición; es inferencia. Cotton+ declara errores de 1 a 4″.

## 8. El FITS de Pan-STARRS para NGC 1068

NGC 1068 cumple la regla, pero su ficha no se pudo regenerar porque `fitscut.cgi` no da recortes FITS. Probado el 2026-12-31:

| Vía                                                       | ¿Documentada?              | ¿Los mismos píxeles del stack?                  | Prueba                       |
| --------------------------------------------------------- | -------------------------- | ----------------------------------------------- | ---------------------------- |
| `fitscut.cgi`, `format=fits`                              | [Sí, MAST][ps1cut]         | Sí, en flujo lineal                             | HTTP 400 (`format=jpg`: 200) |
| Fichero del cuadro entero en `ps1images.stsci.edu`        | [Sí, MAST][ps1cut]         | Sí, comprimido y en escala asinh                | HTTP 206 (trozo)             |
| Copia en AWS, `s3://stpubdata/panstarrs/ps1/`, sin cuenta | [Sí, registro de AWS][aws] | Sí: mismo tamaño y mismos bytes en lo comparado | HTTP 206 (trozo)             |
| HiPS del CDS, con `hips2fits`                             | Sí, en su [ficha][hips]    | **No**: DR1 remuestreado (bilineal)             | HTTP 200, FITS de 40 × 40    |

- Cuadro: `rings.v3.skycell/1242/093/rings.v3.skycell.1242.093.stk.g.unconv.fits`, 65 MB. No se bajó entero: solo se
  compararon el principio y 64 kB del medio.
- **Cuidado con la escala.** El cuadro entero va en asinh: hay que deshacerla con `BSOFTEN` y `BOFFSET` de la cabecera antes de
  medir flujo ([MAST][ps1cav], leído por extracto automático).
- **Inferencia.** La vía más fiel es el cuadro entero (MAST o AWS) recortado en local. No se ha probado con el arnés.

## 9. Lo que no se pudo comprobar

- **Tablas de NED con todas las referencias de cada objeto:** 503 y 404. Solo se vio la posición preferida.
- **PDF de Capetti+ 1997, Bietenholz+ 2001 y Cotton+ 1999:** 403. Los dos primeros se citan de segunda mano; Cotton+ se leyó
  en su catálogo de VizieR.
- **Fila de Mrk 421 en el artículo de Le Bail+:** leída en VizieR, no en la página de IOP, que solo enseña diez filas.
- **Fichas «ReadMe» de los catálogos:** el espejo de VizieR las manda al CDS, que no se alcanzó.
- **Errores marcados «—»:** no se han visto en la fuente leída; no quiere decir que no existan.
- **NGC 2470 en DESI Legacy Surveys y en el Siena Galaxy Atlas:** el visor no dio datos y el cono no devolvió filas.
- **NGC 2470 en UKIDSS DR9 (LAS y GCS):** sin filas a 20″; no parece cubierta.
- **DOI de Argyle y Eldridge (1990):** no aparece en Crossref.

## 10. Bibcode y DOI

Los bibcodes se han compuesto con revista, volumen y página; los DOI salen de Crossref.

| Fuente                | Autoría o año                   | Bibcode               | DOI                                                                        | Dónde se leyó                   |
| --------------------- | ------------------------------- | --------------------- | -------------------------------------------------------------------------- | ------------------------------- |
| ICRF1                 | Ma+ 1998                        | `1998AJ....116..516M` | [10.1086/300408](https://doi.org/10.1086/300408)                           | VizieR I/251                    |
| ICRF2                 | Ma+ 2009, IERS TN 35; Fey+ 2015 | `2015AJ....150...58F` | [10.1088/0004-6256/150/2/58](https://doi.org/10.1088/0004-6256/150/2/58)   | VizieR I/323                    |
| ICRF3                 | Charlot+ 2020                   | `2020A&A...644A.159C` | [10.1051/0004-6361/202038368](https://doi.org/10.1051/0004-6361/202038368) | VizieR J/A+A/644/A159, tabla 10 |
| VCS1                  | Beasley+ 2002                   | `2002ApJS..141...13B` | [10.1086/339806](https://doi.org/10.1086/339806)                           | VizieR J/ApJS/141/13            |
| RFC                   | Petrov y Kovalev 2025           | `2025ApJS..276...38P` | [10.3847/1538-4365/ad8c36](https://doi.org/10.3847/1538-4365/ad8c36)       | Catálogo RFC 2026d              |
| Le Bail+              | 2016                            | `2016AJ....151...79L` | [10.3847/0004-6256/151/3/79](https://doi.org/10.3847/0004-6256/151/3/79)   | Tabla 1, en VizieR J/AJ/151/79  |
| Xu+                   | 2019                            | `2019ApJS..242....5X` | [10.3847/1538-4365/ab16ea](https://doi.org/10.3847/1538-4365/ab16ea)       | Tabla 2, en el PDF              |
| Truebenbach y Darling | 2017                            | `2017ApJS..233....3T` | [10.3847/1538-4365/aa9026](https://doi.org/10.3847/1538-4365/aa9026)       | VizieR J/ApJS/233/3             |
| Bietenholz+           | 2001                            | `2001ApJ...557..770B` | [10.1086/321647](https://doi.org/10.1086/321647)                           | No leído                        |
| Bietenholz+           | 2004                            | `2004ApJ...615..173B` | [10.1086/423799](https://doi.org/10.1086/423799)                           | Texto, arXiv                    |
| Clements I            | 1981                            | `1981MNRAS.197..829C` | [10.1093/mnras/197.4.829](https://doi.org/10.1093/mnras/197.4.829)         | Tabla 1, p. 830                 |
| Clements II           | 1983                            | `1983MNRAS.204..811C` | [10.1093/mnras/204.3.811](https://doi.org/10.1093/mnras/204.3.811)         | Tabla 1, p. 813                 |
| Argyle y Eldridge     | 1990                            | `1990MNRAS.243..504A` | —                                                                          | Tabla 1, p. 505                 |
| Muxlow+               | 1996                            | `1996MNRAS.278..854M` | [10.1093/mnras/278.3.854](https://doi.org/10.1093/mnras/278.3.854)         | §3.2                            |
| Capetti+              | 1997                            | `1997ApJ...476L..67C` | [10.1086/310498](https://doi.org/10.1086/310498)                           | No leído                        |
| Kishimoto             | 1999                            | `1999ApJ...518..676K` | [10.1086/307290](https://doi.org/10.1086/307290)                           | Tabla 2, arXiv                  |
| Galliano+             | 2003                            | `2003A&A...412..615G` | [10.1051/0004-6361:20031492](https://doi.org/10.1051/0004-6361:20031492)   | Texto, arXiv                    |
| Gallimore+            | 2004                            | `2004ApJ...613..794G` | [10.1086/423167](https://doi.org/10.1086/423167)                           | Tabla de componentes, arXiv     |
| Gallimore+            | 2023                            | `2023ApJ...951..109G` | [10.3847/1538-4357/acd846](https://doi.org/10.3847/1538-4357/acd846)       | Texto, arXiv                    |
| Cotton+               | 1999                            | `1999ApJS..125..409C` | [10.1086/313286](https://doi.org/10.1086/313286)                           | VizieR J/ApJS/125/409           |
| HyperLEDA             | Paturel+ 2003                   | `2003A&A...412...45P` | [10.1051/0004-6361:20031411](https://doi.org/10.1051/0004-6361:20031411)   | VizieR VII/237                  |
| 2MASS                 | Skrutskie+ 2006                 | `2006AJ....131.1163S` | [10.1086/498708](https://doi.org/10.1086/498708)                           | VizieR II/246 y VII/233         |
| UZC                   | Falco+ 1999                     | `1999PASP..111..438F` | [10.1086/316343](https://doi.org/10.1086/316343)                           | VizieR J/PASP/111/438           |
| ALFALFA               | Haynes+ 2018                    | `2018ApJ...861...49H` | [10.3847/1538-4357/aac956](https://doi.org/10.3847/1538-4357/aac956)       | VizieR J/ApJ/861/49             |

[i251]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=I/251
[i323]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=I/323
[icrf3]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=J/A%2BA/644/A159
[icrf3p]: https://arxiv.org/abs/2010.13625
[lebail]: https://doi.org/10.3847/0004-6256/151/3/79
[vcs1]: https://doi.org/10.1086/339806
[xu]: https://doi.org/10.3847/1538-4365/ab16ea
[tru]: https://doi.org/10.3847/1538-4365/aa9026
[b04]: https://arxiv.org/abs/astro-ph/0407619
[rfc]: https://doi.org/10.3847/1538-4365/ad8c36
[c81]: https://articles.adsabs.harvard.edu/pdf/1981MNRAS.197..829C
[c83]: https://articles.adsabs.harvard.edu/pdf/1983MNRAS.204..811C
[a90]: https://articles.adsabs.harvard.edu/pdf/1990MNRAS.243..504A
[mux]: https://articles.adsabs.harvard.edu/pdf/1996MNRAS.278..854M
[g04]: https://arxiv.org/abs/astro-ph/0406062
[g23]: https://arxiv.org/abs/2305.13097
[kis]: https://arxiv.org/abs/astro-ph/9902346
[gal]: https://arxiv.org/abs/astro-ph/0304293
[sdss9]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=V/139
[psc]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=II/246
[xsc]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=VII/233
[wise]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=II/328
[first]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=VIII/92
[leda]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=VII/237
[cotton]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=J/ApJS/125/409
[uzc]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=J/PASP/111/438
[alfa]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=J/ApJ/861/49
[nsa]: https://doi.org/10.1088/0004-6256/142/1/31
[gaia]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=I/355
[magnier]: https://arxiv.org/abs/1612.05242
[nedcalc]: https://ned.ipac.caltech.edu/cgi-bin/calc
[aws]: https://registry.opendata.aws/mast-panstarrs/
[ps1cav]: https://outerspace.stsci.edu/display/PANSTARRS/PS1+DR1+caveats
[ps1cut]: https://outerspace.stsci.edu/display/PANSTARRS/PS1+Image+Cutout+Service
[hips]: https://alasky.cds.unistra.fr/Pan-STARRS/DR1/g/properties
[ugc]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=VII/26D
[cgcg]: https://vizier.idia.ac.za/viz-bin/VizieR?-source=VII/190
