Fecha: 2026-12-14
Estado: prerregistro (enmienda a ADR 0035 si se adopta)
Ticket #596, AC2 y AC4 (épica #598, padre #590). Tocaría producción: `resources/js/bitacora-cumulos.js`
(`formaTrager`) y `simulador_ocular/resources/js/globulares-datos.js`.

# 0058 · La cola del halo sale del ajuste LIMEPY de de Boer et al. 2019 donde Gaia la mide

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
- E3.2b de hoy (`node scripts/test_halo_v7_e3.js`): en M13, los tramos 2-4, 4-8 y 8-∞ r_h dan
  −0,07, +0,05 y −0,22 mag frente a Trager.

## Decisión (prerregistro, escrito ANTES de leer la fila de ningún cúmulo)

### Regla de forma, igual para todos los globulares

Aplica a cada globular que tenga a la vez curva de Trager (ADR 0035) y fila en la tabla B1 de de Boer.
No hay ningún parámetro libre: todo sale de la tabla y de la distancia de Harris.

- Si r ≤ r_s, se queda la curva de Trager.
- Si r > r_s, se usa Σ_T(r_s)·L(r)/L(r_s), donde L es la densidad proyectada del LIMEPY de de Boer.
  Se resuelve la ecuación de Poisson con ρ̂(φ) = e^φ·P(g + 3/2, φ) (Gieles y Zocchi 2015) a partir
  de W0 = `WLime` y g = `gLime`, y se escala para que su r_t coincida con `rtLime`. Para pasar a
  segundos de arco: `rtLime`[pc]·206 265/(1000·d_kpc de Harris).
- r_s = max(`rtie`, primer nodo de Trager). Es la frontera que usa el propio artículo: fuera de ella,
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
  entre **1,220 y 1,400**. N no cambia con el arreglo.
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
- **Anillos interiores:** 4-8 lleva el 4,2 % de ∫Σ. Con k = 1,4, ≤2 y ≤4 bajan un 1,7 % solo por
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

(pendiente)

## Alternativas descartadas

- **Un factor por cúmulo ajustado al catálogo.** Sería sintonía: se descarta (ADR 0005).
- **King o Wilson de de Boer.** El propio artículo dice que no reproducen la extensión.
- **SPES.** Añade parámetros (η, B) y deja r_t por debajo de Jacobi. Se puede probar más adelante si
  LIMEPY no pasa, pero con su propio prerregistro.
- **Arreglo solo para M13.** Se descarta por generalidad: `formaTrager` sirve a 124 globulares.
