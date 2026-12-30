# Espigas de la araña: ¿es física la cruz más tenue del #808?

**Pregunta.** El #808 dejó más tenue la cruz que la araña del secundario pinta en las
estrellas brillantes. ¿Tiene sentido físico, o hay un error que corregir antes de cerrar
el ticket?

## Veredicto

**Tiene sentido. El #808 no introduce ningún error y, por la física, el ticket se puede
cerrar.** Quedaba un error anterior, el del aumento, que se arregló en #882.

> En toda la nota, «antes» y «ahora» son antes y después del #808. Desde #882 la cruz es otra
> ([ADR 0071](../adr/0071-la-cruz-de-la-arana-es-la-de-la-difraccion.md)).

- La araña solo desvía la luz que tapan sus brazos: del 0,5 al 2,5 % de la estrella en un
  Newton de 200 mm, igual para todas las magnitudes.
- Antes, a 22×, la cruz de una estrella de magnitud 6 u 8 llevaba entre 1,1 y 6,7 veces la
  luz de la estrella entera. Ninguna araña puede hacer eso.
- Ahora, a 22×, lleva del 1,5 al 3,9 %: de 1,2 a 3,1 veces lo real, si los brazos son de 1 mm.

Luz pintada dividida por luz real, a 22× (el ocular de [`cruz_808.png`](../validacion/cruz_808.png))
y con brazos de 1 mm. Lo exacto sería ×1. La cruz entera de ahora se acerca más en las tres
magnitudes; la parte que asoma del disco, en la 2 y en la 6, y en la 8 es un empate:

| Magnitud | Cruz entera, antes | Cruz entera, ahora | Fuera del disco, antes | Fuera del disco, ahora |
| -------- | ------------------ | ------------------ | ---------------------- | ---------------------- |
| 2        | ×15                | ×1,2               | ×210                   | ×22                    |
| 6        | ×280               | ×3,1               | ×26                    | ×10                    |
| 8        | ×190               | ×2,8               | ×1,1                   | ×1,0                   |

«Antes» es la mediana de 16 posiciones de la estrella dentro del píxel. «Fuera del disco» es
la parte de la cruz que asoma del disco pintado de la estrella. En magnitud 8 esa cifra depende
de dónde se ponga el borde: al moverlo de 0,8 a 1,5′, la de antes va de ×2,4 a ×0,6, y la de
ahora, de ×1,8 a ×0,5.

### Por qué baja

1. **La cruz ya no se suma en niveles de gris.** Los niveles son logarítmicos: sumar 50
   multiplica por 8 la luz que hay debajo. Dos luces se suman, no se multiplican. Esto corrige
   un error físico, el que inflaba las magnitudes 6 y 8.
2. **La cruz se centra siempre en un vértice de píxel**, casi la posición más tenue de las de
   antes. Esto es una convención, y a 22× es la que más se acerca a lo real.

### Lo que seguía mal, y se arregla en #882

Esto describe el render de antes de #882. La cruz nueva está en el
[ADR 0071](../adr/0071-la-cruz-de-la-arana-es-la-de-la-difraccion.md).

1. **Error: la cruz no crece con el aumento.** Tiene los mismos píxeles a 22× que a 200×,
   porque `escalaEstrellas` solo mira el campo aparente y el lienzo. El README decía «todo
   escala con el aumento», y no era así. La espiga real ocupa un ángulo fijo en el cielo, así
   que en el ocular se alarga con el aumento. Por eso a 22× sobra luz lejos de la estrella y
   desde 100× falta (apartado 4).
2. **Simplificación: los mínimos de la espiga se mueven con el brillo.** A 22×, el primero se
   pinta a 27′ en magnitud 2 y a 4′ en la 6. El real está siempre en λ/grosor: a 1,9′ con
   brazos de 1 mm. El README da esa fórmula, pero el código no tiene el grosor del brazo:
   `CFG.spikes.grosor` es el ancho pintado, en píxeles.
3. **Dos convenciones sin efecto visible.** La cruz se dibuja hasta magnitud 10 y el ojo la pierde
   antes (apartado 5), pero en la 8 ya solo pone 3 niveles de 255 fuera del disco. Y a la estrella
   no se le resta la luz que va a la cruz: 0,06 mag como mucho.

Fijar la espiga en ángulo de cielo arregla los dos primeros: es el ticket #882. La frase del
README ya está corregida. Subir `intensidad` o `grosor` no es el arreglo: a 22× alejaría la cruz
de lo real.

### El mejor argumento en contra

**Desde 100×, en una estrella muy brillante, la cruz de antes se parecía más a la real.** En
magnitud 2 a 100×, la de antes llevaba 0,81 veces la luz real, y la de ahora, 0,07. Fuera del
disco, 1,9 y 0,20. Ahí la bajada empeora la imagen.

No cambia el veredicto, porque la de antes acertaba por casualidad: la misma estrella, movida
dentro del píxel, iba de 0,2 a 3,8 veces. Y en magnitudes 6 y 8, también a 100×, la cruz
llevaba del 27 al 151 % de la luz de la estrella. Lo que falta ahí es la escala del aumento.

Otro, más débil: a 22×, la estrella de magnitud 2 se pinta con 3,5 veces su luz real. Al lado
de esa estrella pintada, la cruz de ahora es el 0,43 %, menos de lo real. La de antes era el
5,3 %, más de lo real.

---

Las cifras sin cita son **cálculo propio** (fórmulas en el apartado 6). _Brazo_ es la lámina de
metal; _espiga_, cada rayo de la cruz. Equipo: 200 mm, f 1200 mm, secundario de 50 mm (supuesto),
pupila del ojo 7 mm, cielo 21 mag/arcsec², seeing 2″.

## 1. Cuánta luz va a la cruz

La del área que tapan los brazos (Melchior y otros 2018, ec. 7), sin importar su forma
(Everhart y Kantorski 1959, p. 462). Crece en proporción al grosor y al largo. Con cuatro
brazos de grosor `w`, espejo `D` y secundario `d`, la fracción es `8·w / (π·(D + d))`:

| Grosor | Araña comercial                             | 30× o más | 22×    |
| ------ | ------------------------------------------- | --------- | ------ |
| 0,5 mm | Sky-Watcher Quattro 200; TS-Optics para 10″ | 0,51 %    | 0,63 % |
| 1 mm   | TS-Optics para 6″                           | 1,02 %    | 1,26 % |
| 2 mm   | TS-Optics maciza para 8″                    | 2,04 %    | 2,51 % |

Everhart y Kantorski lo calcularon por otro camino y sale lo mismo. Su figura 3 da el contraste
`C = P/(1 − P)`, con `P` la luz del disco central. Sin secundario, `P` vale 0,838, y una cruz con
la fracción `f` la deja en `0,838·(1 − f)`. Con brazos de 0,01, 0,02 y 0,04 veces el espejo, la
fórmula da C = 4,45, 3,89 y 3,04; en la figura se leen, a ojo, 4,5, 3,9 y 3,05.

A 22× la pupila de salida (9,2 mm) no cabe en el ojo: solo trabajan los 153 mm centrales del
espejo, donde los brazos tapan más proporción.

**No depende de la magnitud ni del píxel**, porque la difracción es lineal. Antes, una misma
estrella de magnitud 2 iba del 3,8 al 80 % según dónde cayera en el píxel. Ahora no cambia con
el píxel, aunque todavía varía con la magnitud (1,5 a 3,9 %).

## 2. Forma de la espiga

|                                       | 0,5 mm      | 1 mm      | 2 mm      |
| ------------------------------------- | ----------- | --------- | --------- |
| Primer mínimo a lo largo (λ/grosor)   | 229″        | 114″      | 57″       |
| Ese mínimo en el ocular, a 22× / 30×  | 83′ / 114′  | 42′ / 57′ | 21′ / 29′ |
| Ancho (λ/largo), a 22× / 30×          | 2,2″ / 1,5″ | igual     | igual     |
| Ancho tras el seeing, a 22× / 30×     | 2,8″ / 2,4″ | igual     | igual     |

- El 90 % de la luz cae antes del primer mínimo. Más lejos, la espiga cae como 1/θ² y ya no
  depende del grosor.
- A 22-30× mide cerca de 1′ de ancho en el ocular, y el ojo no lo distingue: solo un 30 % de la luz
  de un punto le cae a menos de 1′ (van den Berg y otros 2013). Cuenta la luz de cada tramo, no el
  ancho.
- La pintada ocupa dos filas de píxeles: 31″ a 22×, once veces más ancha que la real.

## 3. Brillo superficial, con el cielo en 21

Espiga real de una estrella de **magnitud 2** a 22×, en mag/arcsec². Para magnitud 6, 8 y 9,5,
súmese 4, 6 y 7,5. Con brazos de 1 mm y a 60″, la de magnitud 8 iguala al cielo:

| Distancia a la estrella | 0,5 mm | 1 mm | 2 mm |
| ----------------------- | ------ | ---- | ---- |
| 30″                     | 15,4   | 14,1 | 13,4 |
| 60″                     | 15,6   | 14,9 | 17,0 |
| 120″                    | 16,4   | 19,0 | 17,8 |
| 300″                    | 18,9   | 18,8 | 19,2 |

Real (brazos de 0,5 a 2 mm) y pintada, en el tramo justo fuera del disco y a 22×. «Repartida» es lo
que habría que pintar en esas dos filas para llevar la luz real. Entre paréntesis, el nivel de gris v
(0 a 255):

| Magnitud (tramo) | Real, con su ancho | Real, repartida en las dos filas | Antes: mínimo / mediana / máximo      | Ahora       |
| ---------------- | ------------------ | -------------------------------- | ------------------------------------- | ----------- |
| 2 (3,4–6,8′)     | 19,1–19,3          | 21,6–21,9 (v 9–11)               | 18,6 / 15,8 / 13,9 (v 56 / 115 / 158) | 18,6 (v 57) |
| 6 (1,3–2,6′)     | 20,4–21,5          | 22,9–24,0 (v 2–4)                | 20,7 / 19,5 / 18,4 (v 20 / 39 / 60)   | 20,6 (v 22) |
| 8 (1,0–2,1′)     | 22,0–22,5          | 24,5–25,0 (v 1)                  | 25,9 / 24,4 / 23,6 (v 0 / 1 / 2)      | 24,5 (v 1)  |
| 9,5 (0,8–1,6′)   | 22,8–23,8          | 25,4–26,3 (v 0)                  | nada                                  | 27,8 (v 0)  |

Las dos comparaciones no dicen lo mismo, por el ancho. En magnitud 2 y 6, la de ahora clava casi
el brillo superficial, pero le sobra luz. En la 8 es 2 mag más tenue y lleva la luz justa.

## 4. Luz total de la cruz

A 22×, en porcentaje de la luz real de la estrella:

| Magnitud | Real (0,5 a 2 mm) | Antes: mediana (mínimo–máximo) | Ahora |
| -------- | ----------------- | ------------------------------ | ----- |
| 2        | 0,63–2,5 %        | 19 % (3,8–80 %)                | 1,5 % |
| 6        | 0,63–2,5 %        | 345 % (153–665 %)              | 3,9 % |
| 8        | 0,63–2,5 %        | 244 % (112–469 %)              | 3,5 % |
| 9,5      | 0,63–2,5 %        | 35 % (33–40 %)                 | 1,5 % |

Por aumentos, luz pintada dividida por la real con brazos de 1 mm. En cada casilla, **antes y
ahora**:

| Aumentos | Entera, mag 2 | Entera, mag 6 | Entera, mag 8 | Fuera, mag 2 | Fuera, mag 6 | Fuera, mag 8  |
| -------- | ------------- | ------------- | ------------- | ------------ | ------------ | ------------- |
| 22×      | 15 y 1,2      | 280 y 3,1     | 190 y 2,8     | 210 y 22     | 26 y 10      | 1,1 y 1,0     |
| 30×      | 9,8 y 0,78    | 310 y 2,0     | 230 y 1,8     | 85 y 8,8     | 9,5 y 3,8    | 0,42 y 0,39   |
| 48×      | 3,8 y 0,30    | 190 y 0,79    | 140 y 0,71    | 27 y 2,9     | 1,9 y 0,77   | 0,10 y 0,09   |
| 100×     | 0,81 y 0,07   | 82 y 0,18     | 61 y 0,16     | 1,9 y 0,20   | 0,20 y 0,08  | 0,020 y 0,015 |
| 200×     | 0,22 y 0,018  | 38 y 0,045    | 24 y 0,041    | 0,28 y 0,03  | 0,035 y 0,017 | 0,004 y 0,003 |

Con brazos de 0,5 mm, los factores de la cruz entera se doblan; con 2 mm, se quedan en la mitad.
Los de fuera del disco cambian menos del doble. Desde 100× la de ahora se queda corta en todo: es
el error del aumento.

## 5. Hasta qué magnitud se ve la cruz con 200 mm

| Aumentos | 0,5 mm | 1 mm | 2 mm |
| -------- | ------ | ---- | ---- |
| 22×      | 3,5    | 4,5  | 5,3  |
| 30×      | 3,8    | 4,9  | 5,8  |
| 48×      | 4,0    | 5,1  | 6,3  |
| 100×     | 4,5    | 5,7  | 6,9  |
| 200×     | 4,9    | 6,2  | 7,4  |

La cruz se da por vista si la luz de un tramo de espiga supera el umbral de Crumey (2014). El
tramo es lo que el ojo suma de una vez, de 1 a 2° en el ocular. El fondo es el cielo más el velo
que deja la propia estrella en el ojo (CIE 1999) y en el aire (King 1971).

- En magnitud 8 no se ve a ninguno de estos aumentos: que ahora casi no se vea es lo correcto.
- En la 6 solo se ve desde 48× con brazos de 2 mm, o a 200× con los de 1 mm. A 22×, el simulador
  aún la enseña de más.
- En la 2, a 22×, el ojo la seguiría hasta 2 o 3′ de la estrella. La pintada aún tiene v 5 a 20′.

**Es la cifra de la que menos me fío: ±1 magnitud, quizá más.** Crumey trata discos uniformes
sobre fondo uniforme, no una línea fina junto a una estrella que deslumbra. Testimonios con
magnitud, ninguno: Morison habla solo de estrellas «brighter» [web/amateur], y los hilos de foro
que salen al buscar no se dejaron abrir.

## 6. Cómo repetirlo

**Lo real.** `F = 10^(0,4·(21 − m))` es la luz de la estrella, en arcsec² de cielo. Cada espiga
lleva, por arcsec de longitud, `F · (fracción/2) · (w/λ) · sinc²(w·θ/λ)`, con
`sinc(x) = sen(πx)/(πx)` y `w/λ` en arcsec⁻¹. El brillo superficial sale de dividir por
1,064 × ancho. Las tablas promedian λ en una banda de 100 nm centrada en 555 nm.

Ejemplo, magnitud 2, brazos de 1 mm, 22×, a 60″: `F` = 3,98·10⁷; fracción = 1,256 %;
`w/λ` = 0,00874; `sinc²` = 0,367. Salen 801 por arcsec y, con 2,81″ de ancho, 268 veces el cielo:
14,9 mag/arcsec².

Comprobación: la ec. 1 de Schroeder y Golimowski (1996), integrada en dos dimensiones con brazos
de 4 mm, da el 4,04 % de la luz en la cruz. Esos brazos tapan el 4,07 %.

**Lo pintado.** La cruz es la estrella con araña menos la misma sin ella, en luz (`flujoDeValor`).
Esto da las 16 posiciones de magnitud 6 a 22× (153 a 665 % antes, 3,9 % ahora). Se ejecuta con
`node` desde la raíz del repo en el commit 24db396; desde #882 las dos filas dan 1,2 %, porque la
cruz ya no pasa por el lienzo:

```js
const H = require("./scripts/harness_auditoria_estrellas.js");
const g = 6, fe = 55, px = 68*3600/(1200/fe)/720; // arcsec por píxel
const luz = 10**(0.4*(21 - g))/px**2;             // la estrella, en cielos por píxel
for (const rasterArea of [false, true]) console.log(rasterArea ? "ahora" : "antes",
  H.REJILLA4.map(([dx, dy]) => {
    const o = { g, fe, dx, dy, rasterArea, conCapa: true, pantalla: false };
    return 100*H.sumaMapa(H.mapaFlujo(H.medir({ ...o, arana: true }), H.medir({ ...o, arana: false })))/luz;
  }).sort((a, b) => a - b).map(x => x.toFixed(1) + " %").join("  "));
```

**Lo visible.** Umbral en arcsec² de cielo: `2·√2 · R(B) · (206265/M)² · (1 + velo)`, con `R(B)` de
las ec. 23 y 26 de Crumey, `M` los aumentos, factor de campo 2 y un solo ojo. `B` es el cielo en el
ocular por (1 + velo). El velo usa la ec. 8 de van den Berg y otros (40 años, pigmento 0,5) y una
aureola 1/r² con el 5 % de la luz. No se cuenta nada a menos de 5′ aparentes de la estrella.

## Fuentes

**Texto completo**

1. Everhart, E. y Kantorski, J. W. 1959, _Diffraction Patterns Produced by Obstructions in
   Reflecting Telescopes of Modest Size_, AJ 64, 455.
   [10.1086/107973](https://doi.org/10.1086/107973) ·
   [PDF](https://articles.adsabs.harvard.edu/pdf/1959AJ.....64..455E). Aconsejan no
   pasar de 0,005 o 0,01 veces la abertura: 1 o 2 mm en 200 mm.
2. Schroeder, D. J. y Golimowski, D. A. 1996, _Searching for Faint Companions to Nearby Stars
   with the Hubble Space Telescope_, PASP 108, 510.
   [10.1086/133756](https://doi.org/10.1086/133756) ·
   [PDF](https://ntrs.nasa.gov/api/citations/19970009611/downloads/19970009611.pdf)
3. Melchior, P., Spergel, D. y Lanz, A. 2018, _In the crosshair: astrometric exoplanet detection
   with WFIRST's diffraction spikes_, AJ.
   [10.3847/1538-3881/aaa422](https://doi.org/10.3847/1538-3881/aaa422) ·
   [arXiv:1708.00022](https://arxiv.org/abs/1708.00022) (la versión leída)
4. King, I. R. 1971, _The Profile of a Star Image_, PASP 83, 199.
   [PDF](https://articles.adsabs.harvard.edu/pdf/1971PASP...83..199K)
5. van den Berg, T. J. T. P. y otros 2013, _History of ocular straylight measurement: A review_,
   Z. Med. Phys. 23, 6.
   [10.1016/j.zemedi.2012.10.009](https://doi.org/10.1016/j.zemedi.2012.10.009) ·
   [PDF](https://nin.nl/wp-content/uploads/sites/2/2025/08/History-of-ocular-straylight-measurement-A-review-1.pdf).
   De aquí salen las ecuaciones de la CIE de 1999.

**A través de la nota vecina**, que transcribe sus ecuaciones
([`crumey-2014-umbral-de-contraste.md`](crumey-2014-umbral-de-contraste.md))

6. Crumey, A. 2014, _Human Contrast Threshold and Astronomical Visibility_, MNRAS 442, 2600.
   [10.1093/mnras/stu992](https://doi.org/10.1093/mnras/stu992)

**Solo el resumen; ninguna cifra depende de ellos**

7. Harvey, J. E. y Ftaclas, C. 1995, _Diffraction effects of telescope secondary mirror spiders on
   various image-quality criteria_, Appl. Opt. 34, 6337.
   [10.1364/AO.34.006337](https://doi.org/10.1364/AO.34.006337)
8. Richter, J. L. 1984, _Spider diffraction: a comparison of curved and straight legs_, Appl.
   Opt. 23, 1907. [10.1364/AO.23.001907](https://doi.org/10.1364/AO.23.001907)

**Fichas de vendedor, para el grosor de los brazos**

- [Sky-Watcher Quattro 200](https://www.firstlightoptics.com/reflectors/skywatcher-quattro-f4-imaging-newtonian.html): 0,5 mm
- [TS-Optics para 10″](https://www.teleskop-express.de/shop/product_info.php/language/en/info/p10211_TS-Optics-Spider-for-10--Newtonian-Telescopes-with-Collimation-Possibility.html): 0,5 mm
- [TS-Optics para 6″](https://www.teleskop-express.de/en/telescope-accessories-5/telescope-diy-improvement-299/telescope-making-mechanical-parts-64/ts-optics-spider-for-6-newtonians-164-mm-to-180-mm-inner-tube-diameter-11056): 1 mm
- [TS-Optics maciza para 8″](https://www.teleskop-express.de/shop/product_info.php/language/en/info/p9317_TS-Optics-massive-Metal-Spider-for-8--Newtonian-Telescopes-D-223mm.html): 2 mm

**Testimonio** [web/amateur]: Morison, I.,
[_A tale of two scopes_](https://www.ianmorison.com/a-tale-of-two-scopes/).
