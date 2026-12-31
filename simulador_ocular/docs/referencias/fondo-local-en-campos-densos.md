# Fondo local o radial en campos densos: ¿qué dice la literatura para el #591?

**Pregunta.** Una estrella se ve como punto si es más brillante que `m_res`, el límite del
ojo contra el fondo que tiene debajo. El ticket #591 pide elegir antes de medir:

- **Opción 1.** El arnés pasa a `m_res(x, y)` y la condición del veredicto se reescribe como
  convergencia del fondo local.
- **Opción 2.** La condición se queda («p95 de |m_res(x, y) − m_res(r)| ≤ 0,1 mag en cada
  anillo») y el «sí» exige que baste el fondo radial.

No se ha medido nada sobre M13 ni se ha corrido ningún arnés.

**Decidido después (2026-12-31):** opción 1, en el ADR 0039 §0 quinquies. Lo que sigue es anterior a esa
decisión.

## 1. Respuesta corta

El ticket junta dos preguntas, y la literatura solo contesta la primera.

| Pregunta                                      | Qué dice la literatura                                     | Fuerza |
| --------------------------------------------- | ---------------------------------------------------------- | ------ |
| ¿Qué fondo se usa para juzgar cada estrella?  | El local, alrededor de ella y sin contar su propia luz     | Alta   |
| ¿Qué tiene que comprobar el veredicto?        | No lo decide                                               | —      |

- **La primera mitad de la opción 1 tiene apoyo claro.** Ningún programa de fotometría
  abierto aquí juzga una estrella solo contra un perfil radial, salvo una opción de DoPHOT, que
  la acompaña de una segunda prueba local.
- **La segunda mitad no.** «Ha convergido» prueba que la cuenta ha terminado, no que el fondo
  sea bueno. Y, tal como está planteado el cálculo, casi no puede fallar (apartado 4.3): sería
  una condición sin caso malo.
- **La opción 2 es una pregunta legítima** (¿basta una aproximación más simple?) y tiene un
  precedente visual: Schaefer 1991. Lo que no tiene fuente es su 0,1 mag.
- **La elección del listón decide el resultado, y ya se conoce el resultado.** Las tolerancias
  publicadas van de 0,1 a 0,5 mag; los p95 conocidos, de 0,094 a 0,121 (apartado 7). Con 0,1 el veredicto
  baila; con 0,35 o 0,5 pasa siempre. Quien elija ahora elige sabiéndolo.
- **Hay una tercera vía:** fondo local centrado en la estrella y, como condición, que dos
  arranques distintos den el mismo reparto de estrellas vistas y no vistas (apartado 7). También
  prueba la cuenta, no el ojo.

**Lo que no contesta nadie:** si el punto fijo es único cuando las estrellas entran y salen
enteras, y cuánto cambia el límite del ojo sobre un fondo desigual con luz de bastones.

---

En todo el documento: las citas en inglés entre «» son literales. **Deducción** marca lo que concluyo yo y
**cálculo propio**, las cifras del apartado 8. **Casa** marca una convención del repo.

## 2. Fuentes

Todas las de esta tabla se abrieron y se leyó el apartado citado.

| Fuente                                                                                                    | Qué hace con el fondo o la completitud                               | Dónde                 |
| --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------- |
| [Stetson 1987](https://articles.adsabs.harvard.edu/pdf/1987PASP...99..191S), DAOPHOT                      | Local: corona centrada en la estrella, sin su luz                    | §III.B, §III.D.2      |
| [Manual de DAOPHOT II](https://www.ucolick.org/~bolte/AY257/HMWK3_2015/daophotii.pdf), ALLSTAR            | Local, y recalculado cada tres pasadas                               | § «E. ALLSTAR», p. 58 |
| [Ayuda de ALLSTAR en IRAF](https://astro.uni-bonn.de/~sysstw/lfa_html/iraf/noao.digiphot.daophot.allstar.html) | Igual; da el criterio de parada                                 | Página única          |
| [Schechter y otros 1993](https://articles.adsabs.harvard.edu/pdf/1993PASP..105.1342S), DoPHOT             | Plano, perfil de Hubble o mediana; el umbral se prueba dos veces     | §3, §4.6              |
| [Olsen y otros 1998](https://arxiv.org/abs/astro-ph/9806023), seis globulares de la LMC                   | Prueba el perfil y la mediana local, y se queda con la mediana       | §3.2                  |
| [Smolčić y otros 2007](https://arxiv.org/abs/0708.2661), Leo I                                            | Prueba el plano y el perfil, y se queda con el perfil                | PDF p. 3              |
| Manual de SExtractor 2.24.2: [fondo](https://sextractor.readthedocs.io/en/latest/Background.html) y [fotometría](https://sextractor.readthedocs.io/en/latest/Photom.html) | Malla fija en x, y; corrección local opcional                        | §1.5.1, §1.6.3        |
| [Dolphin 2000](https://arxiv.org/abs/astro-ph/0006217), HSTphot                                           | Local, en cada píxel, con corona cuadrada centrada                   | §2.3, §2.6            |
| [Diolaiti y otros 2000](https://arxiv.org/abs/astro-ph/0009177), StarFinder                               | Local en malla, y rehecho tras restar estrellas                      | §2.2, §2.3, §3.2      |
| [Schlafly y otros 2018](https://arxiv.org/abs/1710.01309), crowdsource                                    | Mediana en cuadros de 20 × 20 px, interpolada                        | §4, §4.1, §4.6        |
| [Anderson y otros 2008](https://arxiv.org/abs/0804.2025), ACS GCS                                         | Fondo local por estrella; completitud resumida por radio             | §5.5, §6.3            |
| [Milone y otros 2012](https://arxiv.org/abs/1111.0552), 59 globulares                                     | Completitud en 5 anillos, interpolada                                | §2.2                  |
| [Andersen y otros 2017](https://arxiv.org/abs/1602.05918), Westerlund 1                                   | Completitud local en 2D, para no suponer simetría                    | §3.3                  |
| [Williams y otros 2014](https://arxiv.org/abs/1409.0899), PHAT                                            | Completitud según la densidad local, no el radio                     | Tabla 9, fig. 10      |
| [Fabricius y otros 2021](https://arxiv.org/abs/2012.06242), Gaia EDR3                                     | Globulares en dos zonas radiales                                     | §2.4, tabla A.1       |
| [Cantat-Gaudin y otros 2023](https://arxiv.org/abs/2208.09335), Gaia                                      | Completitud según un dato medido en cada parche de cielo             | §2.2, §2.3, §3.2      |
| [Noyola y Gebhardt 2006](https://arxiv.org/abs/astro-ph/0604251)                                          | Perfil por anillos con estimador robusto                             | §2.3, §2.4            |
| [Miocchi y otros 2013](https://arxiv.org/abs/1307.6035), 26 globulares                                    | Anillos partidos en cuatro sectores                                  | §2                    |
| [Ji y Bregman 2013](https://arxiv.org/abs/1304.2280)                                                      | Binarias en globulares; el fondo desigual es fuente de error         | §4.3, §8.1            |
| [Olsen, Blum y Rigaut 2003](https://arxiv.org/abs/astro-ph/0304163)                                       | Fórmula del ruido que ponen las estrellas no resueltas               | §2, §3.4.3            |
| [Dole y otros 2003](https://arxiv.org/abs/astro-ph/0211312)                                               | Límite de confusión: otra cuenta que se define a sí misma            | §6.3, §6.4            |
| [Portillo y otros 2017](https://arxiv.org/abs/1703.01303), M2                                             | Muchos catálogos posibles en vez de uno; compara cadenas             | Resumen, §5.4         |
| [Tarski 1955](https://msp.org/pjm/1955/5-2/)                                                              | Teorema: existen un punto fijo mínimo y uno máximo                   | Teorema 1             |
| [Crumey 2014](https://arxiv.org/abs/1405.4209)                                                            | Umbral del ojo sobre fondo uniforme                                  | §1.1, §1.6.3, §2.1    |
| [Schaefer 1990](https://articles.adsabs.harvard.edu/pdf/1990PASP..102..212S)                              | 314 límites con telescopio y su dispersión                           | §3, fig. 3            |
| [Schaefer 1991](https://articles.adsabs.harvard.edu/pdf/1991PASP..103..645S)                              | Fondo que ponen las vecinas, calculado en cada estrella de un cúmulo | §2.1, §3.1, §4.6      |
| [Kyba 2018](https://gfzpublic.gfz.de/rest/items/item_3264892_3/component/file_3285900/content)            | Precisión de un observador a simple vista                            | PDF p. 4-5            |
| [Kyba y otros 2013](https://pmc.ncbi.nlm.nih.gov/articles/PMC3655480/) y [2023](https://doi.org/10.1126/science.abq7781) ([copia del autor](https://yigit.rocks/files/science.abq7781.pdf)) | Dispersión de observaciones de aficionados            | Resumen; tabla 1      |
| [He y MacLeod 2000](https://pages.ucsd.edu/~dmacleod/publications/76HeMacLeod2000.pdf)                    | Los bastones no se adaptan uno a uno                                 | Resumen               |
| [MacLeod y otros 1989](https://pages.ucsd.edu/~dmacleod/publications/47MacLeodChenCrognale1989.pdf)       | Tamaño de la zona que fija la sensibilidad                           | Resumen, p. 972       |
| [Uchida y Ohno 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC11231917/)                                  | Con poca luz manda la luminancia local, más el velo                  | §1, conclusiones      |

**Originales no abiertos**, y por eso sin peso en ninguna conclusión: Bertin y Arnouts 1996 (es un
escaneo sin texto; se cita el manual), Westheimer 1965, Vangorp y otros 2015, Birriel y otros 2014.

## 3. ¿Radial o local, y con qué prueba?

**Para juzgar una estrella, local.** Anderson 2008 es el caso más claro, porque hace las dos
cosas en el mismo trabajo y en globulares:

- El fondo de cada estrella es local (§5.5): «We measured a sky value from an annulus between 3 and
  7 pixels for the fainter stars and between 4 and 8 pixels for the brighter stars (an estimate of
  the star's own contribution is subtracted before the sky is measured)».
- El resumen de completitud es radial (§6.3 y figura 4).

**Las pruebas publicadas a favor de lo local:**

- **Olsen 1998** (§3.2) probó en globulares la mediana local contra las otras opciones de DoPHOT.
  Estas «did not adequately fit the background, becoming weighted too heavily by the bright cluster
  cores and causing stars at the outskirts of the clusters to escape detection». Ojo: lo que falló
  es un perfil con fórmula fija, no un perfil radial libre como el del arnés.
- **Andersen 2017** (§3.3) repite 400 veces la prueba de estrellas artificiales para tener un mapa
  «such that radial symmetry does not have to be assumed», y corrige con las que caen a menos de 40
  píxeles. El motivo es el de aquí: «The very bright saturated stars make it difficult to detect any
  stars in their immediate vicinity». Es un cúmulo joven, no un globular.
- **ALLSTAR en IRAF**: «Recomputing the sky can significantly reduce the scatter in the magnitudes in
  regions where the sky background is varying rapidly».

**Las pruebas en contra, o a favor de lo radial:**

- **SExtractor** (§1.6.3, «Local background»): el ajuste local fino «has not proven as being really
  beneficial to photometric accuracy, and it is generally advised to leave BACKPHOTO_TYPE set to
  GLOBAL». Su `GLOBAL` ya es una malla en x, y; el aviso va contra afinar más, no a favor del radio.
- **Smolčić 2007** (PDF p. 3): el perfil ganó al plano, porque «it increased the detection rate by a
  factor of ∼3». No cuenta haber probado la mediana.
- **Cantat-Gaudin 2023** (§3.2): en el mapa fino de NGC 1261, las zonas intermedias «appear as a ring
  of noise on the residuals map», por el tamaño pequeño de las celdas y el tramo estrecho de
  magnitud. Lo local cuesta ruido.
- **Milone 2012** (§2.2) y **Fabricius 2021** (§2.4) usan anillos o dos zonas en globulares. Ninguno
  de los dos prueba que baste: lo dan por hecho.

**Las gigantes que sesgan el anillo están documentadas.** Noyola y Gebhardt (§2.3) dicen que la media
«can be very biased when the underlying distribution is not Gaussian», y que «the proportional
contribution from the presence of a bright star is much larger near the center than in the
outskirts». Usan un estimador robusto y enmascaran las más brillantes. Se quedan con anillos porque
buscan un perfil, no juzgar estrellas. Miocchi (§2) parte cada anillo en cuatro sectores y toma la
diferencia entre ellos como error: «the uncertainty is estimated from the variance among the
subsectors».

**Deducción.** En la práctica publicada, «radial» es para resumir y «local» para decidir estrella a
estrella. `m_res` decide estrella a estrella.

## 4. Tamaño, forma y parada

### 4.1. Qué fija el tamaño

Un compromiso entre tres escalas (Dolphin 2000, §2.3): el borde interior, lejos de la luz de la
estrella; el exterior, lo bastante cerca para que «the background is either constant or can be fit by
a plane over the region used»; y muchos píxeles, «so as to minimize the noise». SExtractor (§1.5.1)
dice lo mismo de su malla: si es pequeña la estropean los objetos y el ruido; si es grande, «it
cannot reproduce the small scale variations of the background». Y deja la elección al usuario.

**Ninguna de esas cifras se puede copiar**: van en píxeles o en anchos de imagen del detector. En el
simulador el detector es el ojo, y su escala sale del apartado 5.

### 4.2. ¿Rejilla o apertura centrada? ¿Se excluye la propia estrella?

- **Centrada**, en DAOPHOT, ALLSTAR, HSTphot, Anderson 2008 y Schaefer 1991. Stetson da la razón
  (§III.B): la zona «should be symmetrically disposed about the star, so that any gradient» se anule.
  En un globular el gradiente es fuerte.
- **Rejilla**, en SExtractor, StarFinder y crowdsource, pero **interpolada** entre celdas. Ninguno da
  el valor de la celda tal cual, con saltos en el borde.
- **La propia estrella se excluye.** Stetson (§III.B) plantea la pregunta así: «how many data numbers
  would have been detected in the aperture if the particular star in question were not there?».
- **Las vecinas que no se detectan sí cuentan.** Stetson quiere el cielo «allowing for, not corrected
  for, the presence of these contaminants». Eso apoya sumar al fondo la luz no resuelta, como ya se
  hace aquí.

**El arnés de hoy se aparta en dos cosas** (leído en `scripts/harness_fusion_blending.js:478-527`, sin
correrlo): usa rejilla fija con bordes duros, y una estrella débil forma parte de su propio fondo.
Lo segundo pesa poco, pero se nota: una estrella justo en el límite empeora su propio `m_res` entre 0,04 y
0,07 mag contra el cielo solo, y menos de 0,03 si el fondo es dos magnitudes más brillante (cálculo propio).
En el peor caso son siete décimas del listón, y más que lo que separa a los p95 conocidos (de 0,094 a 0,121).

### 4.3. Cómo se declara que ha convergido

| Programa                  | Criterio de parada                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------- |
| ALLSTAR (IRAF)            | Cambio menor que 0,0005 mag o 0,10 σ, lo que sea mayor; mínimo 4 pasadas y tope del usuario         |
| HSTphot, §2.6             | Ninguna estrella marcada para repetir, o tope del usuario                                           |
| crowdsource, §4           | Mínimo 4 pasadas; para con menos de 100 fuentes nuevas, o a las 10                                  |
| StarFinder, §2.2-2.3      | Número fijo o condición; «two or three iterations of the main loop find almost all (∼99%) the stars» |
| DoPHOT                    | Umbral que baja pasada a pasada; no da criterio de convergencia                                     |
| Portillo 2017, §5.4       | Cuatro cadenas independientes que tienen que coincidir                                              |

- Un número fijo de pasadas, como el N = 5 de la casa, es práctica normal. Pero se avisa de lo que no
  llega: en ALLSTAR, esas estrellas «should be viewed with suspicion».
- **En campos muy densos puede no converger.** crowdsource (§4.6): «In extremely dense regions like
  Baade's window, the crowdsource algorithm never completely converges».

**¿Es único el punto fijo con estrellas enteras?** No encontré nada publicado que lo conteste. Lo más
cercano:

- **Stetson 1987** (§III.D.2.c) describe el mal: «Discontinuities in the statement of the problem
  represent a principal cause of this defect». La cuenta puede quedarse saltando «between two
  different states, each of which points to the other». Lo cura con pesos que bajan a cero poco a
  poco y con frenos.
- **Dole 2003** (§6.3) resuelve un límite que depende de lo que queda por debajo, «through an
  iterative procedure». Con q = 3 a 24 µm «does not give a well defined solution». Es el mejor
  precedente de que una cuenta así puede quedar mal definida, y usa recuentos continuos.
- **Portillo 2017** (resumen): en M2, «blending makes even the number of sources ambiguous».

**Deducción, con el teorema de Tarski.** Un `m_res` más débil deja más estrellas resueltas; con eso
baja el fondo, y `m_res` se hace aún más débil. La función es creciente, así que hay un punto fijo
mínimo y otro máximo (teorema 1). El teorema **no** dice que coincidan. De ahí, y esto ya es mío:

1. Desde `m_res = +∞` la cuenta baja siempre hacia el máximo, sin oscilar. Desde −∞, sube hacia el
   mínimo. Si las dos coinciden, el punto fijo es único; si no, todos los demás quedan entre las dos.
2. Si el fondo solo cambia porque estrellas enteras entran o salen, termina en tantas pasadas como
   estrellas más una, como mucho. Por eso «converge» **no puede fallar** con pasadas de sobra. Lo que sí puede fallar es que
   basten 5, o que los dos arranques coincidan.
3. Con la estrella dentro de su propio fondo, dos soluciones son posibles con una sola estrella: si
   se ve, no suma y se ve; si no se ve, suma y no se ve. Excluirla quita ese caso, pero no el de dos
   estrellas vecinas que se tapan una a otra. La banda dudosa es estrecha, de 0,07 mag como mucho para una
   sola estrella, así que serán pocas; varias juntas en una celda la ensanchan.
4. Parar antes de tiempo desde +∞ yerra siempre hacia el mismo lado: estrellas resueltas de más.

Vale si «se ve» es m < `m_res` y el fondo es la suma de lo que no se ve. Si el umbral se juzga sobre la
imagen ya sumada (opción (b) del [ADR 0039](../adr/0039-la-fusion-del-blending-en-globulares.md)), dos
estrellas pueden ayudarse a pasar el corte y hay que rehacer el argumento. La contracción medida en
[`punto_fijo.md`](../adr/0012-crowding/punto_fijo.md) no cubre este caso: allí la función de
luminosidad es continua.

## 5. El ojo: dispersión y escala

### 5.1. Cuánto baila la magnitud límite

| Cifra               | Qué mide de verdad                                                                         | Fuente                               |
| ------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------ |
| 0,09 mag            | Error de ajuste del modelo de Crumey a Bowen, **un** observador. No es dispersión          | Crumey 2014, §3.2                    |
| ≈ 0,1 mag           | Lo que cuadran entre sí las respuestas de un experto a simple vista, en una sesión de 5-20 minutos | Kyba 2018, p. 4                      |
| ≈ 1/3 mag           | Error típico del modelo junto a una fuente brillante                                       | Schaefer 1991, §3.1                  |
| 0,5 mag             | Semianchura entre observadores **más** error del modelo, corregida la experiencia          | Schaefer 1990, fig. 3                |
| ≈ 0,5 mag           | De ver la estrella el 50 % de las veces a verla el 90 %                                    | Schaefer 1990, §3; Crumey 2014, §1.1 |
| 0,16 mag por escalón | Efecto de la experiencia, en una escala de 1 a 9                                          | Schaefer 1990, ec. 20                |
| 0,95 a 1,2 mag      | Aficionados a simple vista, con cartas de magnitud en magnitud y error del cielo           | Kyba 2013, resumen; 2023, tabla 1    |

La línea «del 50 % al 90 %» sale de Blackwell por dos caminos: Schaefer escribe «roughly half a
magnitude», y el factor 1,62 de Crumey son 0,52 mag (cálculo propio).

**El 0,1 mag de la opción 2 no tiene ancla limpia.** Hay dos sitios donde aparece ese número y ninguno
mide lo mismo:

- Kyba 2018 habla de si las respuestas de una misma sesión cuadran entre sí, y avisa de que «most participants do not
  tend to make such precise measurements».
- Olsen, Blum y Rigaut (§3.4.3) dicen que la completitud «drops sharply when photometric errors due to
  crowding exceed ∼0.1 magnitudes». Es error de fotometría con cámara, no del ojo.

**El precedente visual es Schaefer 1991, §4.6.** Suma en la posición de cada estrella la luz que ponen
las demás del cúmulo, y decide si importa comparándolo con la dispersión del ojo. En las Pléyades, junto
a Electra, son «roughly a quarter of a magnitude», y concluye: «Even in this extreme case, the effect of
glare is smaller than the observed uncertainty of half a magnitude». Es la forma de la opción 2, con
listón 0,5 y no 0,1. Ojo con dos cosas:

- Son cúmulos abiertos. Del caso denso dice «Certainly the glare is important in crowded clusters».
- **Deducción.** La dispersión entre observadores no es el listón natural: quien mira usa el mismo ojo
  en toda la imagen, y ese desplazamiento es común a todo el campo. Aquí se comparan dos puntos de un
  mismo campo. Qué fidelidad se pide, la de un observador o la de una población, es decisión de la casa.

### 5.2. A qué escala mira el ojo el fondo

- **El entorno inmediato.** Crumey, tras la ecuación 53: «B is for the area immediately surrounding the
  target». No da tamaño.
- **Una zona, no cada receptor.** He y MacLeod 2000: «No local adaptation was evident in the rod system,
  even at near saturating light levels»; la sensibilidad la fija «a space-integrated signal».
- **Una zona parecida a la de sumación.** MacLeod 1989 (p. 972): su tamaño «appears to be comparable with
  that of the rod excitation pool, but probably a little smaller». Esto apoya la elección de la casa de
  usar la escala de Riccò, θ_R/M, y no la de fusión, `θ_sep`.
- **Esa escala crece cuando baja el fondo.** Crumey, §2.1: «Both the Ricco area and the constant, R,
  become larger as the background luminance B decreases». O sea, una celda del mismo tamaño en el núcleo y
  en el halo es una simplificación.
- **Con poca luz manda lo local, más un velo.** Uchida y Ohno 2014 (§1): la adaptación «depends primarily
  on the local luminance of the task point, but is also slightly affected by the surrounding luminance».
  Es a 0,2 cd/m², miles de veces más luz que en el ocular.

**Un fondo no uniforme queda fuera de los modelos.** Blackwell y Crumey trabajan con fondo uniforme.
Crumey lo dice en §1.6.3: «field stars potentially introduce glare sources, such that a faint target may
be invisible because of a brighter star in the vicinity», pero «specific problems of this type will not
be considered here». Schaefer 1991 (§2.1) sí lo calcula, con un velo que cae con el cuadrado de la
distancia, y suma **todas** las vecinas, también las que se ven. El fondo del ADR 0039 solo suma las que
no se ven. No he encontrado ese velo en los ADR del simulador: queda anotado, fuera del #591.

## 6. A favor y en contra

### Opción 1: fondo local y convergencia

| A favor                                                                                   | En contra                                                                            |
| ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Es lo que hacen los programas para decidir estrella a estrella (apartado 3)               | Lo local mete ruido: SExtractor, Cantat-Gaudin                                       |
| Olsen 1998 y Andersen 2017 lo eligieron por cómo fallaba lo otro                          | «Converge» no puede fallar con pasadas de sobra: no tiene caso malo (deducción, 4.3) |
| El ojo toma el fondo del entorno, no de un anillo entero (Crumey, He y MacLeod)           | Nadie publica que la convergencia pruebe que el fondo es correcto                    |
| No hace falta una tolerancia en magnitudes: vale «ninguna estrella cambia» (HSTphot §2.6) | Con estrellas enteras puede haber dos soluciones, y nadie lo ha estudiado            |

### Opción 2: que baste el radial

| A favor                                                                                 | En contra                                                                                       |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Preguntar si basta lo simple es legítimo, y Schaefer 1991 lo hace en cúmulos            | 0,1 mag no sale de ninguna fuente sobre el ojo                                                  |
| Los anillos son práctica corriente en globulares (Milone, Fabricius, Anderson)          | Esos anillos resumen; no deciden estrella a estrella                                            |
| Un perfil tiene menos ruido que un mapa                                                 | La media de un anillo la sesgan unas pocas gigantes (Noyola y Gebhardt §2.3)                    |
| Tiene caso malo pensable: un anillo con grumos                                          | Con 28 celdas no hay potencia: si el 10 % están mal, suspende solo el 54 % de las veces (cálculo propio) |
| Ya está prerregistrada; dejarla quieta evita tocar un listón después de ver los números | El anillo 0,25-0,5 r_h no se juzga: no tiene celdas                                             |

**El mejor argumento contra cambiar la condición** no es de física: los p95 ya se conocen. Un listón
nuevo más ancho, puesto hoy, parecería elegido para pasar.

### Terceras vías publicadas

1. **Local, centrado y sin la propia estrella** (Stetson, Anderson, HSTphot, Schaefer 1991). Es la opción 1
   con otra geometría: quita los saltos de la rejilla y deja juzgar el anillo 0,25-0,5 r_h.
2. **Dos arranques que tienen que coincidir** (Portillo §5.4 compara cadenas; aquí, +∞ y −∞). Contesta a la
   unicidad, que es lo que falta, y puede fallar.
3. **La dispersión del anillo contra la que daría el azar** (Miocchi §2 la mide entre sectores; Olsen, Blum y
   Rigaut §2, ec. 7, dan la fórmula con estrellas al azar). Cambia «¿difiere mucho?» por «¿difiere más de lo
   que toca?». No necesita tolerancia visual, pero contesta otra cosa: que la diferencia sea azar no
   significa que no se vea.
4. **Dos pruebas a la vez** (DoPHOT §4.6): contra el modelo y contra la media local.

## 7. Qué tendría que llevar el prerregistro nuevo

Son candidatos. Donde no hay fuente, falta la cifra a propósito. Las reglas son las de
[`CODING_STANDARDS.md`](../../../CODING_STANDARDS.md).

**Decidir primero, por escrito:**

- Qué contesta la condición: que la cuenta está bien hecha, o que el radial basta. Son dos y no se
  sustituyen.
- Geometría: centrada o rejilla, y si la estrella cuenta en su propio fondo. La literatura dice centrada y
  sin ella.
- Que los p95 anteriores ya se conocían, con sus valores.

**Lo que hay que saber de la casa antes de elegir** (leído en el repo, sin correr nada):

- **El listón de 0,1 baila con el modelo de completitud.** Las 14 salidas guardadas
  (`simulador_ocular/docs/validacion/fusion_blending_*.txt`) dan, en el anillo 0,5-1 r_h, 11 p95 distintos
  entre 0,094 y 0,121: 7 no pasan y 4 pasan. Los demás anillos con celdas pasan siempre.
- **La razón escrita para lo local ya no se sostiene sola.** El ADR 0039 (respuesta 5) eligió `m_res(x, y)` porque
  el p95 daba 0,111. Con el modelo posterior da 0,094 (`fusion_blending_621.txt`), y la misma regla diría «basta
  el radial». Los papers del apartado 3 dan una razón para lo local que no depende de ese margen.
- **La opción 1 enmienda dos sitios del ADR 0039:** §0 bis, y el punto 5 de «Alcance y regla de parada», que deja
  escrito que el p95 ≤ 0,1 sigue vigente.
- **Solo queda un intento, y hay que decir con qué catálogo se gasta.** El arnés mide la regla anterior al #842, con
  estrellas inventadas (cabecera de `scripts/harness_fusion_blending.js`). La web, con DR4, dibuja toda fila con G
  y no inventa ninguna ([ADR 0066](../adr/0066-preregistro-los-globulares-dr4-dibujan-todas-sus-filas.md)). Un «sí»
  medido con el arnés de hoy valdría para la reserva DR3, no para lo que se ve en la web.

| Candidata                                                                        | Caso malo                                                                                   | Qué daría potencia                                                                              |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **A. Ninguna estrella cambia de estado** entre la última pasada y una más        | Parar en 1 pasada. En el modelo radial ya dejaba 0,281 mag                                  | Comprobar antes, en un campo de juguete, que con 1 pasada suspende                              |
| **B. Los arranques +∞ y −∞ dan el mismo reparto**                                | Dos estrellas vecinas fabricadas para taparse una a otra: tiene que salir «dos soluciones»  | Enseñar antes, en un campo de juguete, con cuántas parejas así suspende; qué fracción se tolera no tiene fuente |
| **C. El radial basta** (opción 2), con ancla                                     | Un campo con el mismo perfil y grumos fabricados que muevan `m_res` más que el listón       | 59 aperturas independientes o más por anillo, o juntar anillos; con 28 no hay                   |
| **D. Dispersión del anillo contra la del azar**                                  | El mismo campo con grumos; y como control nulo, el campo con los ángulos barajados          | Muchas barajadas del control nulo, y el error de la dispersión en cada anillo                   |

- **A sola no basta**: es necesaria, y casi segura si se ponen pasadas de sobra.
- **B puede dar un «no», pero pocas veces**, porque la banda dudosa es estrecha. La casa ya comparó los dos
  arranques con la función continua, y coincidían ([`punto_fijo.md`](../adr/0012-crowding/punto_fijo.md)). Lo nuevo
  sería hacerlo con estrellas enteras.
- **A y B solo prueban que la cuenta está bien definida.** Es el mismo reparo que se le pone a «converge»: ninguna
  dice que el fondo local sea el que ve el ojo.
- **En B hay signo que predecir:** el arranque +∞ da siempre tantas resueltas o más que el −∞. Si sale al
  revés, hay un error en el código.
- **En C, el ancla decide el resultado.** Con 0,1 baila; con 1/3 o 0,5 pasa. Si se elige, la razón tiene que ser
  qué fidelidad se busca, no el valor que sale. En luz, 0,1 mag de `m_res` es un fondo 1,24 veces mayor, y 0,5
  mag, unas 3 veces (cálculo propio).
- **En C, lo que cuenta son aperturas independientes.** Las centradas en estrellas vecinas se solapan: hay más
  números, pero no más información.
- **Alcance:** un cúmulo, un equipo y un cielo. Lo que salga no vale para otros sin repetirlo.

**Mi lectura, que no es de ningún paper:** opción 1 en el cálculo, con A y B como comprobación de la cuenta, y C
fuera del veredicto, como dato informativo con su p95. Si el modelo ya usa el fondo local, saber si bastaba el
radial deja de decidir nada, y no hace falta una tolerancia visual sin fuente. Tiene tres condiciones:

- Enseñar antes, en un campo de juguete, que B suspende cuando debe. Sin eso, A y B son un trámite.
- Decir que la fidelidad la juzgan los otros criterios del veredicto (el 2, el 3 y la conservación), no estos dos.
- Decir en la enmienda que se quita una condición que hoy, con `main`, pasa.

## 8. Cálculos propios

- **Fondo en el ocular.** 21 mag/arcsec², pupila de salida 467/173 = 2,70 mm, pupila del ojo 7 mm
  (supuesta) y transmisión de 0,7 a 1: de 4,5 a 6,4 · 10⁻⁵ cd/m².
- **De fondo a `m_res`.** Ecuación 53 de Crumey, `ΔI = F·(6,505e-4·B^¼ − 8,461e-4·B^½)²`. En ese fondo el
  umbral crece como B^0,44. De ahí, 0,1 mag ↔ ×1,24; 0,35 ↔ ×2,1; 0,5 ↔ ×2,9 a 3,0.
- **La estrella en su propio fondo.** Solo importa para una estrella que esté en el límite, porque las que se ven no
  suman. Con la misma ecuación, 467 mm y F de 1,4 a 2,4, el límite contra el cielo solo sale entre 15,4 y 16,2.
  Una estrella de esa magnitud, repartida en 32,5″ × 32,5″, lo mueve de 0,035 a 0,072 mag. Con un fondo de 20 /
  19 / 18, como mucho 0,042 / 0,024 / 0,012. Es una cota para una sola estrella. No es el `m_res` de producción.
- **Potencia con 28 celdas.** El p95 del arnés es la tercera más alta, así que suspende si hay 3 celdas o más por
  encima del listón. Binomial, celdas independientes: si están mal el 5 / 10 / 15 / 20 % de las celdas,
  suspende el 16 / 54 / 81 / 94 % de las veces. Con 28 celdas ni el máximo acota el p95 con 95 % de confianza
  (0,95²⁸ = 0,24); hacen falta 59 (0,95⁵⁹ < 0,05).
- **De Crumey a magnitudes.** 2,5 · log₁₀(1,62) = 0,52.

## 9. Lo que no encontré, y dónde miré

- **Unicidad del punto fijo con estrellas enteras.** Miré los papers o manuales de DAOPHOT, ALLSTAR, DoPHOT,
  HSTphot, StarFinder, crowdsource y el catálogo probabilístico de Portillo. Nadie lo plantea.
- **Una comparación directa entre un fondo radial libre y uno local en un globular.** Olsen 1998 es lo más
  cercano, y su perfil tiene fórmula fija.
- **Una medida del límite visual en el núcleo de un globular**, o de cuánto lo empeora la luz no resuelta.
  El buscador solo dio foros de observadores.
- **El umbral de un punto sobre un fondo desigual, solo con bastones.** Westheimer 1965 parece la fuente, y no
  pude abrir el texto (ni en PMC ni en la copia de un estudio posterior).
- **El tamaño de la zona del fondo con la luz del ocular.** MacLeod 1989 da unos 10′, tras deslumbrar la
  retina, con rejillas y dos personas. La celda de la casa mide 94′ en el ocular. **No se pueden comparar sin
  más**: otra luz y otra tarea. Lo que se sostiene es «parecida a la de sumación», no la cifra.
- **Sarajedini y otros 2007** ([astro-ph/0612598](https://arxiv.org/abs/astro-ph/0612598)), abierto: no mide la
  completitud. Dice que hace falta «a more complete understanding of the photometric completeness of our data» y lo
  deja para otro trabajo (§4.1). El detalle está en Anderson 2008.
- **Los ficheros de esta carpeta** de los que partí, `crumey-2014-umbral-de-contraste.md` y
  `deteccion_textura_bibliografia.md`: cubren fondo uniforme y texturas, no un punto sobre un fondo desigual.
- **DOLPHOT**, más allá de los parámetros que lista PHAT: no abrí su manual.
