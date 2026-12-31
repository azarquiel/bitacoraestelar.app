Fecha: 2026-12-14
Estado: rechazado (salida 2, k = 1,094 < 1,220; 2026-12-14). Producción sin cambio; ADR 0035 sigue vigente
Ticket #596, AC2 y AC4 (épica #598, padre #590). Tocaría producción: `resources/js/bitacora-cumulos.js`
(`formaTrager`) y `simulador_ocular/resources/js/globulares-datos.js`.

# 0062 · La cola del halo sale del ajuste LIMEPY de de Boer et al. 2019 donde Gaia la mide

## Contexto

AC1 de #596 dio «no campo». En M13, entre 4 y 8 r_h, el catálogo tiene más estrellas que el
modelo: 841 frente a 641,9. El campo solo explica F = 5,2 de ellas (ADR 0039, § «Resultado (#596)»,
`simulador_ocular/docs/validacion/exceso_596.txt`). «No campo» no demuestra que sea el perfil.
AC2 pide una forma nueva con un ancla publicada, y que ≤2 y ≤4 no se muevan más de ±2σ.

**Decisión del dueño (2026-12-14, diálogo en la sesión de /burn).** AC2 y AC4 siguen en #596.
**AC4 se juzga sobre el total del anillo 4-8, sumando las cinco magnitudes.** Lo que pasa en cada
rango se informa, pero no vota. Esta decisión deja atrás la conclusión de ADR 0039 § «AC4 frente a un
arreglo de perfil» («ningún k cumple AC4» y «E − F no sirve de objetivo»), que juzgaba rango por
rango.

**Ancla elegida: de Boer et al. 2019 (MNRAS 485, 4906; VizieR J/MNRAS/485/4906, tabla B1).**
Se descargó del espejo `vizier.cfa.harvard.edu`, porque `vizier.cds.unistra.fr` no respondía el
2026-12-14. El método se tomó del artículo (arXiv 1901.08072v2, §2-3):
- **Fuera de `rtie`** (el radio más interior en el que Gaia es utilizable, en arcmin) la densidad sale
  de recuentos de Gaia DR2. La pertenencia la decide una mezcla en movimiento propio, más cortes de
  paralaje y de CMD, sin prior radial. El fondo es constante y se estima entre 1,5 y 2 radios de Jacobi.
- **Dentro de `rtie`** se usa Miocchi 2013 (HST) o, si no está, Trager 1995, escalados a Gaia en el
  solape.
- **Distancias** de Harris 2010, las mismas que usa este catálogo. `rtLime` y `rhLime` vienen en pc.
- **Modelos** ajustados al perfil combinado: King, Wilson, LIMEPY (W0, g, r_t) y SPES.

Lo que se ha visto de este catálogo antes de escribir esto:
- Solo los metadatos (columnas y unidades) y el texto del artículo, sin ninguna fila. Ni la de M13 ni
  la de ningún otro cúmulo.
- En la tabla de `simulador_ocular/docs/validacion/atribucion_596.txt`, las razones por rango y los
  subanillos 1,35/1,47/1,70/1,48 (ADR 0039).
- Las fracciones dentro de la caja: 374/426 y 930/1011.
- Los puntos crudos de Trager en 406-811″, que van a la altura del ajuste o más débiles.
- E3.2b de hoy (`simulador_ocular/docs/validacion/halo_e3_596.txt`): en M13, los tramos 2-4, 4-8 y
  8-∞ r_h dan −0,07, +0,05 y −0,22 mag frente a Trager.

## Decisión (prerregistro, escrito ANTES de leer la fila de ningún cúmulo)

### Regla de forma, igual para todos los globulares

Aplica a cada globular que tenga a la vez curva de Trager (ADR 0035) y fila en la tabla B1 de de Boer.
No hay ningún parámetro libre: todo sale de la tabla y de la distancia de Harris.

- Si r ≤ r_s, se queda la curva de Trager.
- Si r > r_s, se usa Σ_T(r_s)·L(r)/L(r_s), donde L es la densidad proyectada del LIMEPY de de Boer.
  Se resuelve la ecuación de Poisson con ρ̂(φ) = e^φ·P(g + 3/2, φ) (Gieles y Zocchi 2015) a partir
  de W0 = `WLime` y g = `gLime`, y se escala para que su r_t coincida con `rtLime`. Para pasar a
  segundos de arco: `rtLime`[pc]·206 265/(1000·d_kpc de Harris).
- r_s = `rtie`, con `rtie` ≤ rUlt (Revisión 3). Es la frontera que usa el propio artículo: fuera de ella,
  su perfil es Gaia. El empalme es continuo en Σ, así que no hay escalón (invariante 7 del render).
- A partir de r_t de Harris, cero, como hoy (ADR 0035). Si `rtLime` cae antes, L ya es cero desde ahí.
- **Por qué LIMEPY y no otro modelo.** El artículo concluye que King y Wilson son demasiado simples:
  King se queda corto en extensión y Wilson se pasa. LIMEPY necesita solo (W0, g, r_t), y sus radios
  de truncamiento coinciden con los de Jacobi. SPES añade escapadores potenciales y dos parámetros más
  (η, B), y sus r_t quedan por debajo de los de Jacobi. Se elige por esa conclusión del artículo, no
  por ningún cúmulo.
- Los globulares sin fila en B1 se quedan como están (ADR 0035).

**Comprobación del solucionador.** Va antes de juzgar y no usa M13. En los cúmulos de B1, el cociente
r_h/r_t del modelo (la mitad de la masa en 3D) tiene que reproducir `rhLime`/`rtLime` con un error de
≤ 3 % en al menos el 90 % de ellos, y la mediana por debajo del 1 %. La tabla redondea a 0,01 pc, de
ahí el 3 %. Si no se cumple, el solucionador está mal y no se juzga nada.

### El ancla, ¿es independiente en el anillo?

Si en M13 r_s ≥ 4 r_h (6,76′), en 4-8 el perfil de de Boer es Trager reescalado, y la prueba no es
independiente. En ese caso el veredicto es **sin veredicto** y no hay arreglo. Fuera de `rtie` el ancla
es independiente de Trager (Gaia DR2) y de la pertenencia de VB21 (otra mezcla, sin prior radial).
**No es independiente de la completitud de Gaia**: si a Gaia le faltan o le sobran estrellas que
dependen del radio, el ancla las hereda. Además, el ancla cuenta estrellas hasta G ≈ 20, más hondo que
V ≤ 19, y el simulador usa la misma Σ para la luz y para las estrellas. No se corrige ninguna de las dos
cosas: se declaran.

### Estadístico y listón (AC2 y AC4)

k = M_nuevo/M_hoy, donde M es Σ ∫Σ·num·c en el anillo 4-8 r_h y V ≤ 19,07 (las cinco filas de la tabla
«≤8 r_h» de `node scripts/harness_fusion_blending.js --atribucion`). Hoy M = 641,9 y N = 841.
- **AC4 (total):** pasa si |N − M_nuevo| ≤ 2√N = 58,0. Es decir, si M_nuevo está entre 783 y 899, o k
  entre **1,220 y 1,400** (se juzga sobre M_nuevo: 783-899, Revisión 6). N no cambia con el arreglo.
- **AC2:** pasa si los cuatro puntos siguientes se cumplen.
  1. Se cumple AC4. El ancla sostiene la amplitud del exceso.
  2. En las filas de ≤2 r_h y ≤4 r_h, cada cat/mod se mueve ≤ 2σ, donde σ es la de esa fila en
     `atribucion_596.txt`. Movimiento quiere decir |cat/mod nuevo − cat/mod hoy|.
  3. E3.2b sigue en verde: ningún tramo ≤ −0,3 mag frente a Trager, en los 13 globulares del seed. El
     listón no se mueve.
  4. La batería rápida sigue en verde, salvo `ESPERADOS`. Si un golden cambia, se dice cuál y por qué.

**Veredicto, en este orden:**
1. **Sin veredicto.** Falla la comprobación del solucionador, o r_s ≥ 4 r_h en M13.
2. **El ancla no sostiene el perfil.** k < 1,220. No hay arreglo, AC2 no se cumple y AC4 tampoco. El
   exceso sigue sin atribuir: quedan el prior de VB21 y el punto 5.
3. **El ancla se pasa.** k > 1,400. No hay arreglo, y AC2 y AC4 no se cumplen.
4. **El ancla sostiene el perfil, pero rompe algo.** k está en la ventana y falla el punto 2, el 3 o el 4
   de AC2. No hay arreglo. Se informa de qué se rompe y el dueño decide.
5. **Perfil.** k está en la ventana y pasan los puntos 2-4. El arreglo se adopta en producción para
   todos los cúmulos de la regla, y este ADR enmienda el 0035.

Si no hay arreglo, el código vuelve a `main`, y el spike y su salida se quedan versionados.

### Signo predicho

- **Perfil (la hipótesis de AC2):** L cae más despacio que Trager fuera de r_s, así que k > 1. Para que
  pase, entre 1,22 y 1,40.
- **Prior de VB21 o completitud de Gaia que depende del radio:** de Boer, con su propia pertenencia,
  da k ≈ 1, que cae en la salida 2.
- **Punto 5 (la LF cambia con el radio):** una forma radial no lo arregla. Se quedaría en la tabla por
  rangos, no en el total.

### Caso malo y potencia

- **Caso malo: un ancla que copia la forma de hoy** (k = 1). Saldría con M = 641,9 frente a N = 841, a
  6,9σ (√N = 29,0). Se rechaza.
- **Caso malo: un ancla que copia el catálogo de golpe** (k = N/M = 1,31). Pasa, y debe pasar: es lo
  que AC4 pide. Lo que la separa de un ajuste es que no hay ningún parámetro tocado con M13. Ningún
  número de la regla sale de este catálogo.
- **Potencia:** la ventana mide 0,18 de ancho en k. Con k en los extremos (1,22 o 1,40), lo que se
  espera por rango es lo siguiente. No vota, pero se escribe ahora, a partir de cat/mod hoy / k y su σ:
  - Con k = 1,22: 14-16 da 1,34 (+3,0σ), 16-17 da 1,61 (+4,8σ), 17-18 da 1,06 (+1,0σ) y 18-19
    da 0,98 (−0,4σ).
  - Con k = 1,40: 14-16 da 1,17 (+1,7σ), 16-17 da 1,40 (+3,6σ), 17-18 da 0,93 (−1,4σ) y 18-19
    da 0,86 (−3,8σ).
  - En toda la ventana, 16-17 sigue alto: es el bulto del punto 5, fuera de alcance.
- **Anillos interiores:** 4-8 lleva el 4,2 % de ∫Σ. (Sustituido, ver Revisión 4.) Con k = 1,4 y 8-r_t fijo, ≤2 y ≤4 bajarían un 1,7 % por
  renormalizar, por debajo de 1σ en todas sus filas (la menor es σ = 2,6 % en ≤2, 18-19). Si el empalme
  en r_s < 4 r_h cambia también 2-4, eso se mide con el arnés. La predicción es que se mueve menos que
  4-8.

### Alcance

- Juzga solo M13 en 4-8 r_h y V ≤ 19,07. AC4 se juzga sobre el total, por decisión del dueño.
- El cambio de forma alcanza a todos los globulares de la regla, y sus únicos guardas son E3.2b y la
  batería. **No hay ningún control fuera de muestra con recuentos**: no hay fixture de recuentos de
  otro cúmulo en el halo. Se compensa porque la regla no tiene parámetros ajustados a M13.
- Quedan fuera: el punto cero V_t (ADR 0035), la LF por radio (punto 5), el corte de la consulta
  (#594) y la completitud del núcleo.

### Revisión

Revisor con contexto limpio sobre `6966723`. Sin ver ninguna fila de B1. Los huecos se cierran
aquí, y lo que se escribe aquí manda sobre lo de arriba:

1. **E3.2b recorta la ventana por arriba.** Con un factor k, el tramo 4-8 de M13 pasa a
   +0,05 − 2,5·log k: −0,17 con k = 1,22, −0,24 con 1,31 y −0,32 con 1,40 (−0,30 con la
   renormalización). En 8-∞ ya está en −0,22, y una cola más lenta lo baja más. No se predice una
   cifra: depende de la forma de LIMEPY fuera de 8 r_h, que no se ha visto. Salida 4 por E3.2b
   es un resultado probable. **Se fija ahora:** si E3.2b falla en M13, cuenta como «Gaia y Trager
   no concuerdan en el halo». No hay arreglo y el listón de E3.2b no se mueve. Decidir cuál de los
   dos manda es del dueño, en otra historia.
2. **El signo no separa el perfil de la completitud de Gaia.** El prior de VB21 predice k ≈ 1
   (salida 2). La completitud de Gaia, si depende del radio, la hereda el ancla y predice k > 1,
   igual que el perfil. **La salida 5 no excluye la completitud**, y así se informará.
3. **r_s = `rtie`**, en arcmin. Hace falta además que `rtie` ≤ rUlt, el último nodo de Trager, para
   que Σ_T(r_s) sea Trager y no el empalme King. Si `rtie` > rUlt en un cúmulo, ese cúmulo se queda
   como hoy. Si le pasa a M13, sin veredicto.
4. **Normalización.** La de hoy: `areaNumerica` hasta r_t de Harris (en `poblacion()`), con todo el
   tramo 8 r_h-r_t nuevo dentro. El 1,7 % de arriba solo valía con 8-r_t fijo. Se mide con el arnés
   y lo que vale es el punto 2 de AC2. Si `rtLime` > r_t de Harris, se corta en r_t de Harris (como
   hoy) y se informa del flujo de LIMEPY que queda fuera.
5. **Forma frente a amplitud.** AC4 juzga amplitud, por mandato del ticket. La forma se informa
   sin voto: k_forma = (M48/M24)_nuevo / (M48/M24)_hoy frente a N48/N24 ÷ M48/M24 = 1,31/0,957 =
   1,37. Ese cociente cancela V_t y la N_tot de la LF. Un error de V_t entra entero en k.
6. **Grados de libertad ocultos.**
   - (a) `rhLime` es el radio de media masa en 3D (convención de limepy, Gieles y Zocchi 2015). Si
     la comprobación del solucionador falla, sin veredicto. No se prueba con el radio proyectado.
   - (b) **No hay segundo intento en M13 con el mismo listón.** SPES u otro modelo serían otra
     historia con su propio prerregistro y otro control, no M13.
   - (c) La ventana solo lleva el Poisson del catálogo. Los errores de W0, g y r_t de B1 se ignoran
     y se declaran.
   - (d) Las predicciones por rango suponen el mismo k en todas las magnitudes. En 18-19, c cambia
     con el radio dentro del anillo: es una aproximación.
   - La ventana se escribe sobre M_nuevo: **783 ≤ M_nuevo ≤ 899**. k es solo la forma de leerla.
   - Falta la fila –14,07: 0,83 (−0,6σ) con k = 1,22 y 0,72 (−1,2σ) con 1,40.
7. **Control informativo.** Se publican k_forma y E3.2b en los otros 12 globulares del seed que
   tengan fila en B1, sin voto.
8. **Origen de las cifras.** La salida de E3.2b queda versionada en `halo_e3_596.txt`.

Los huecos 1, 3 y 6 cambian la regla: hay una segunda revisión.

**Segunda revisión** (sobre `e3a77a1`): 1, 2, 3, 5, 7 cerrados. Se cierran aquí:
- **4.** Signo predicho: si el tramo 4 r_h-r_t gana flujo, el modelo interior baja y cat/mod
  **sube** en todas las filas de ≤2 y ≤4. Si 2-4 cambia por el empalme, se mueve menos que 4-8. Un
  movimiento de signo contrario delata un error del solucionador → sin veredicto.
- **6a.** La columna `rhLime` del ReadMe de B1 dice «Half-mass radius from the Limepy model fit»,
  sin decir si es 3D o proyectado. Se toma 3D (convención de limepy). Si la comprobación falla:
  sin veredicto, nunca un pase falso.
- **8.** `halo_e3_596.txt` sale de `node scripts/test_halo_v7_e3.js` sobre `b18351f`.
- **A (nuevo).** Un fallo de E3.2b en **cualquier** cúmulo de la regla lleva a la salida 4. Se
  dice cuál y no se excluye a posteriori. Ya cerca del listón: M2 8-∞ −0,20 (5 puntos) y M55
  4-8 −0,17 (4 puntos).
- **B (nuevo).** Las frases de la Decisión que contradecían esto se corrigen en su sitio.

Ningún hueco de la segunda pasada cambia la regla, el listón ni el estadístico: el prerregistro
queda cerrado.

## Resultado (2026-12-14)

Salida en `simulador_ocular/docs/validacion/limepy_puerta_596.txt`, de
`scripts/spike_596_limepy.js` sobre `simulador_ocular/docs/validacion/deboer2019_b1.tsv` (B1 completa,
81 filas, espejo CfA de VizieR).

- **Puerta del solucionador: falla por la mediana.** ≤3 %: 75/81 (92,6 %, pasa); mediana 1,01 %
  (listón < 1 %, falla). Regla 1 → **sin veredicto**. No se ha calculado M_nuevo ni E3.2b con LIMEPY.
- **La puerta no mide el solucionador.** Comprobaciones hechas después del fallo, sin tocar M13:
  - el `limepy` oficial (Gieles) da lo mismo: 75/81, mediana 1,01 %, 74/81 positivos;
  - JS frente a `limepy` oficial en rh/rt: mediana 0,003 %, máx 0,018 %;
  - el paso de integración no cambia nada (convergido);
  - el redondeo de B1 (W0 y g a 0,01) mueve rh/rt una mediana de 0,79 % (máx 3,9 %), y el artículo
    da los parámetros como resultado de MCMC: rh/rt de (W0, g) no tiene por qué reproducir la tabla.
- Fila de M13 vista (`ngc6205`: W0 4,11, g 2,63, rhLime 4,18 pc, rtLime 138,92 pc, `rtie` 6,12′).
  `rtie` ≤ rUlt (21,3′) y < 4 r_h (6,76′): M13 pasa las dos condiciones de r_s. Su error en la
  puerta: 0,82 %.
- **Lo que queda.** Cambiar la puerta ahora es una enmienda posterior al fallo: la decide el dueño
  del ticket, no quien mide. Propuesta: sustituirla por «JS frente a `limepy` oficial ≤0,1 % en
  rh/rt para todas las filas», que sí mide el solucionador, sin otra cifra nueva. Sin esa decisión,
  #596 AC2 queda no cumplido y AC4 sin cambio (k = 1,310 sobre el total).

### Veredicto tras la enmienda de la puerta (2026-12-14)

El dueño enmendó la puerta antes de medir M_nuevo (commit `d177fb4`: «Puerta del solucionador
enmendada por el dueño antes de medir»). El commit no guarda el texto de la enmienda; la única
propuesta escrita es la de arriba, y con ella el solucionador pasa: JS frente a `limepy` oficial,
máx 0,018 % en rh/rt (listón ≤ 0,1 %). r_s = `rtie` = 6,12′ < 4 r_h: el ancla es
independiente en el anillo. Salidas: `simulador_ocular/docs/validacion/atribucion_limepy_596.txt` y
`halo_e3_limepy_596.txt`, frente a `atribucion_596.txt` y `halo_e3_596.txt`.

- **k = 702,3/641,9 = 1,094 < 1,220 → salida 2: el ancla no sostiene el perfil.** M_nuevo = 702,3
  frente a N = 841: |N − M_nuevo| = 138,7 > 58,0. AC4 no se cumple y AC2 tampoco. No hay arreglo;
  producción no cambia y el ADR 0035 sigue vigente.
- **Signo.** k > 1, como predecía «perfil», pero con un 9 % donde hacían falta entre 22 y 40 %. El
  signo no separa lo demás (caso malo 2): el prior de VB21 predice k ≈ 1 y una completitud de Gaia
  que dependa del radio predice k > 1 sin cifra. El exceso sigue sin atribuir (#596 cerrado como no
  atribuible).
- **Por rango en 4-8 r_h (informativo, no vota).** cat/mod pasa de 1,014 / 1,633 / 1,960 / 1,297 /
  1,197 a 0,927 / 1,493 / 1,792 / 1,185 / 1,094. El bulto de 16-17 sigue ahí (punto 5).
- **Anillos interiores (informativo).** En ≤2 y ≤4 r_h ningún cat/mod se mueve más de 0,008, por
  debajo de 1σ en todas las filas (la menor σ es 0,026). El punto 2 de AC2 se habría cumplido.
- **E3.2b con LIMEPY (informativo; la salida 2 va antes).** Falla en 4 de los 13 del seed, donde hoy
  pasan los 13: M4 −0,67 y M12 −0,57 en 4-8 r_h, M10 −0,31 en 4-8 y M13 −0,52 en 8-∞ (listón: ningún
  tramo ≤ −0,3 mag). Aunque k hubiera caído en la ventana, el punto 3 de AC2 habría llevado a la
  salida 4: la cola LIMEPY de B1 y Trager no concuerdan en el halo de esos cúmulos.
- **Lo que no se probó.** Los perfiles por radio de de Boer (B1 solo trae parámetros) y su ajuste
  SPES. #553, que proponía de Boer como fuente del halo, se cierra con este resultado.

## Alternativas descartadas

- **Un factor por cúmulo ajustado al catálogo.** Sería sintonía: se descarta (ADR 0005).
- **King o Wilson de de Boer.** El propio artículo dice que no reproducen la extensión.
- **SPES.** Añade parámetros (η, B) y deja r_t por debajo de Jacobi. No hay segundo intento en M13
  (Revisión 6b).
- **Arreglo solo para M13.** Se descarta por generalidad: `formaTrager` sirve a 124 globulares.
