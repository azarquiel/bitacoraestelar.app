# Validación

Datos de validación (matrices, líneas base, catálogos de referencia).

Orden cronológico de ejecución:

1. `e0_referencia.txt` (2026-08-17)
2. `trager1995.tsv` (2026-08-17)
3. `matriz_v7.json` (2026-08-17, regenerada 2026-12-08 en #294) — foto de la iteración v7; E5 ya no la lee, mide en vivo. Se regenera al cerrar cada iteración del halo (cabecera de `scripts/matriz_halo_v7.js`)
4. `m13_gaia_dr3.csv` (2026-08-17)
5. `dso_texturas_fase0.md` (2026-09-04) — medidas de la fase 0 del catálogo de texturas DSO
6. `recaptura_r1_wcs.md` (2026-09-06) — deltas de la recaptura R1 del golden difuso (WCS del recorte)
7. `dso_texturas_informe.md` (2026-09-06) — informe del generador de texturas DSO; lo reescribe `node scripts/gen_dso_texturas.js --banco`
8. `dso_texturas_l1_equivalencia.md` (2026-09-07) — L1.1: la textura y el FITS, restados píxel a píxel sobre el banco
9. `recaptura_r2_textura.md` (2026-09-07) — deltas de la recaptura R2 del golden difuso (la fuente pasa a ser la textura)
10. `dso_texturas_vistas_fase1.md` (2026-09-08) — validación visual antes/después de la fase 1 (FITS → textura)
11. `dso_texturas_l1_coste.md` (2026-09-08) — L1.3: tiempo, bytes y memoria en el navegador, sobre los 4 golden
12. `dso_texturas_fase1.md` (2026-09-08) — informe de cierre de la fase 1: veredicto de L1.1 a L1.4 y las tablas de deltas de R1 y R2
13. `emision_banda_o_ley.md` (2026-09-12) — #263: por qué NGC 6888 y NGC 7293 salen recortadas; g, r e i medidas, y la causa es distinta en cada una
14. `suelo_cielo_parche.md` (2026-09-12) — #274: de dónde salen el cielo y la σ de un parche; E1–E4 medidas contra un patrón de cielo lejano y campo vecino
16. `cierre_284_cielo_publicado.md` (2026-09-13) — #308: los cinco criterios de éxito de la épica #284, medidos contra el cielo que publica el sidecar (columna SC) y no contra el patrón
15. `recaptura_r5_cielo_vecino.md` (2026-09-13) — deltas de la recaptura R5 del golden difuso (el cielo del parche sale del campo vecino), con la línea base de la batería y el arnés de #274 re-corrido como testigo
17. `dso_texturas_l2_2_apertura.md` (2026-09-22) — #323 (US-7): L2.2, la apertura en el objeto difuso; 457 vs 914 mm en las cuatro golden sobre texturas de fase 2, el signo de `θ_add` en los seis cuantiles y la causa de que el listón no se cumpla en nativo
18. `trager1995_seed.tsv` (2026-11-13) — #537: perfiles de Trager, King & Djorgovski 1995 de los 13 globulares del seed (VizieR J/AJ/109/218, espejo CfA); mismo formato que `trager1995.tsv`
19. `mclaughlin2005_modelos_seed.tsv` (2026-11-13) — #537: ajustes King 1966, Wilson y ley de potencias de McLaughlin & van der Marel 2005 (VizieR J/ApJS/161/304/models) para los mismos globulares; M15 y M30 no tienen ajuste
20. `campo_vecino_320.md` (2026-11-14) — #320: el campo vecino cae dentro de la extensión de 10 difusas de lado medido; solo NGC 1788 lleva pedestal; V0/V1/V2 medidas y la σ «baja» de NGC 7293 era un sidecar viejo leído por el arnés
21. `control_negativo_6888_567.md` (2026-11-15) — #567: por qué la razón del control negativo de NGC 6888 pasó de 1,85 a 2,36 (σ por píxel del PNG v2, y el lado de v3) y por qué el listón 4 se retira (ADR 0038)
22. `atribucion_590.txt` (2026-11-20) — #590 (spike): catálogo de M13 contra el modelo por anillo × rango de V; el truncado de la consulta (G ≤ 18,5) explica ≤2/≤4, la completitud del núcleo explica R2v dentro de 1 r_h (ADR 0039)
23. `banco_globular_601.tsv` y `banco_globular_601_c.tsv` (2026-11-21) — #601 (spike): filas y bytes de (A) cono y (B) anillo en 30 globulares (+ M13 y M22) a 30/60/90′, y peso en disco de (C) banco ampliado a R_MAX = 1,08° en los 143; la regla da (A), el dueño elige (C) con 1,25 GB (ADR 0041)
24. `exceso_617.txt` (2026-11-23) — #617 (spike): ¿el cat/`num·c` = 2,79 de M13 en 0,5-1 r_h es de `num` o de `c`? R_num 0,93 (dentro), c_emp/c_mod 3,0 (fuera), pero el control contra la Tabla A.1 de Fabricius da 95,6 % frente a 47 %: sin veredicto; bloqueado por #619 (ADR 0039)
25. `exceso_619.txt` (2026-11-23) — #619 (spike): el mismo reparto contando solo filas con astrometría 5/6p y BP−RP; el control vale (44,9 % frente a 47 %), `num` y k valen, falla lo que cuenta `c`: sigue en #621 (ADR 0039)
26. `fusion_blending_621.txt` (2026-11-24) — #621: arnés de #577 con `--atribucion` contando como catálogo solo las filas 5/6p + BP−RP y sin el peso de #611; ≤1 V 17-18 a 1,069 ± 0,046 (listón de AC2, pasa) (ADR 0039)
27. `control_621.txt`, `ngc6752_gaia_dr3_621.csv` y `ngc7099_gaia_dr3_621.csv` (2026-11-24) — #621: el control de #619 en NGC 6752 (38,5 % contra 48 %) y M30 (80,2 % contra 77 %); el criterio vale fuera de M13. Gaia de `scripts/gen_gaia_a1_621.py`; el `.zpt` de MAST no está en el repo (ADR 0039)
28. `auditoria_estrellas_544.txt` y `auditoria_estrellas_544_dil.txt` (2026-11-30) — #544: la auditoría del 12-11 remedida con el render real (`capaEstrellas` + `pintarFot` sobre `scripts/lib_lienzo_software.js`), en marco lineal y en pantalla, más el barrido fino de `factorDilucion`; los reescriben `node scripts/harness_auditoria_estrellas.js tabla` y `… dil`
29. `lienzo_frente_a_chrome_544.txt` (2026-12-01) — #544: el lienzo software frente a Chrome headless con la misma cadena, a ±0,5 % en ΣF; lo reescribe `node scripts/comparar_lienzo_chrome.js` (necesita Chrome, fuera de CI)
30. `recorte_estrellas_546.txt`, `posicion_campo_546.txt` y `fase_chrome_546.txt` (2026-12-01) — #546: lo que se come el recorte de 8 bits en una estrella aislada (g 0-6, con y sin `hdrRescate`, contra el lienzo sin tope), la misma g 10 a r = 0; 0,5; 0,9 y su fase subpíxel, y la comprobación en Chrome; los reescriben `node scripts/harness_auditoria_estrellas.js recorte` (sin las columnas HDR desde #667) y `… posicion`, y `node scripts/comparar_lienzo_chrome.js --g G --fe F --dy DY`
31. `apertura_548.txt`, `fwhm_548.txt`, `aureola_548.txt` y `suelo_pintado_548.txt` (2026-12-01) — #548: I1 a igual M (200 frente a 400 mm), FWHM dibujada frente a la física, prototipo del radio de la aureola de #666 y la guarda `SB_SUELO_PINTADO` frente a componer sobre `Fcielo` (ADR 0043); los reescribe `node scripts/spike_548_medidas.js apertura|fwhm|aureola|suelo`
32. `pupila_549.txt` (2026-12-01) — #549: `mlim` con d > P_eye frente a d = P_eye; en `main` hasta #549 caía 0,21 mag más que 5·log10(d/P_eye) porque `fondoMagLimite` usaba una pupila fija de 7,5 mm y saturaba el fondo en d = 8,39 mm; desde el arreglo (fondo congelado en d = P_eye) el error es 0,000; lo reescribe `node scripts/harness_auditoria_estrellas.js pupila`
33. `modelo_657.txt` y `nucleo_657.txt` (2026-11-30) — #657 (spike): `num` del núcleo de M13 (0-0,5 r_h, V 17-19) contra el catálogo HST/ACS dentro de la huella ACS; R 0,90-1,10 en las cuatro celdas, «`num` cuadra», y el déficit de #636 es del catálogo de Gaia; el dominio del veredicto queda en r ≥ 0,5 r_h (ADR 0039). Los reescriben `node scripts/spike_657_nucleo.js --modelo` y `node scripts/spike_657_nucleo.js ruta/….zpt`; el `.zpt` de MAST no está en el repo
34. `completitud_657_diseno.txt` y `completitud_657.txt` (2026-12-02) — #657: completitud de HST en el núcleo con las estrellas artificiales del ACS GCS; diseño congelado antes de contar, y luego f ponderada ≥ 0,956 en las cuatro celdas: el ancla de V 17-19 queda cumplida y el veredicto sigue en «cuadra» (ADR 0039). Lo reescribe `node scripts/spike_657_nucleo.js ruta/ngc6205.zpt --arts ruta/ARTS [--medir]`, la parte desde «══»; el tar ARTS (unos 190 MB) no está en el repo
35. `esa_dr3_692.txt` (2026-12-04) — #692: ESA `gaiadr3.gaia_source` devuelve filas posicionales y el BP-RP por `source_id` en 3,2-6,6 s; órdenes `curl` exactas dentro
36. `recaptura_r7_gaia_dr4.md` y `dr4_681/astrometric_params_m13.txt` (2026-12-04) — #681: deltas de la recaptura R7 del golden difuso (los CSV de Gaia pasan a DR4: cambian `parche.datos` y los dos `difuso` en menos de 5·10⁻⁵ de la suma) y la marca de astrometría en DR4 (`astrometric_params`, mismos códigos 3/31/95 en M13)
37. `esa_teselas_710.txt` (2026-12-09) — #710 (spike): ¿sirve ESA la cadena DR4 de M7? El histograma de una tesela de 0,1° tarda 4 s o 1200-2100 s según el sitio; 8 jobs en paralelo sin 429; el paso de datos tarda 4489 s en ESA frente a 7-10 s en AIP async. Recomienda AIP (US-8b, #726). Lo reescribe `php scripts/medir_esa_teselas_710.php MODO`; necesita la cuenta de ESA salvo `aip`
38. `pista_dr4_704.txt` y `pista_dr4_704/` (2026-12-11) — #704 (spike): previsión de la pista frente a `COUNT` DR4 en 24 conos; ningún tramo pasa de 1,1, el umbral 159 090 se queda (ADR 0033, enmienda #704). Lo reescribe `php scripts/spike_704_pista.php` sin red desde `pista_dr4_704/`; cómo se sacaron las cuentas, en `pista_dr4_704/metodo.txt`
