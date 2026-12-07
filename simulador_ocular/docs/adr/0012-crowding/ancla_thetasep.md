# ADR 0012 · el ancla de θ_sep: qué criterio de separación visual existe ya

Pregunta: antes de meter `aCrowd` en el render hay que fijar el VALOR de
`θ_sep`, y el paso 2 dejó claro que el fixture de Gaia no lo puede fijar
(`calibracion_thetasep_adr0012.md`). ¿Hay ya un criterio de separación visual en
el simulador que sirva de ancla, en vez de inventar uno para cúmulos?

> **Estado (2026-12-01): REEXPRESADO por #547.** Hoy la constante es
> `CFG.thetaSepHwhm = 1,036` (HWHM de imagen estelar); ver el apartado 8.
>
> **Estado (2026-08-19): APLICADO.** El apartado 7 está implementado. Entonces la
> constante era `CFG.thetaSepRadios = 1,0` (radios de imagen estelar) y el render
> expone `radioImagenAs`; el `fwhmAs` que aparece más abajo ya no existe. Las
> equivalencias: `thetaSepFwhm 0,50` = `thetaSepRadios 1,0`, y `fwhmAs` =
> 2 × `radioImagenAs`.

**Sí, y en su mitad óptica ya es el MISMO código.** Lo que hay que corregir no es
la falta de criterio: es que `thetaSepFwhm` está expresado en una unidad que no
es la que su nombre dice, y por eso `1,0` no significa lo que parece.

---

## 1. El criterio de dobles que ya existe

`resolucionDoble(o)`, `simulador_ocular/resources/js/bitacora-ocular.js:994-1011`.
Dos condiciones independientes, ambas obligatorias:

| eje | condición | dónde |
|---|---|---|
| óptico | `sep ≥ 116/D` (Dawes) | `bitacora-ocular.js:1001` |
| ojo | `aumentos · sep ≥ 480″` cómodo, `≥ 300″` marginal | `bitacora-ocular.js:1006-1008` |

Respaldo: `simulador_ocular/docs/notas/resolucion-dobles.md`, con fuentes primarias para el
eje óptico —Dawes 1867 (MmRAS 35, 137; MNRAS 27, 217) y Rayleigh 1879 (Phil. Mag.
5ª serie, 8, 261)— y §5 para el eje del ojo.

## 2. El eje óptico ya está compartido con los cúmulos

La imagen estelar del render:

- `bitacora-gaia-render.js:1201-1204` — `radioAiry(D) = CFG.airyArcsec / D`, con
  `airyArcsec = 138,4` (`:796`): es `1,22·λ/D` a 550 nm, el radio del primer
  anillo oscuro, o sea **el criterio de Rayleigh**.
- `bitacora-gaia-render.js:1206-1211` — `radioImagenEstelar(D) = √(radioAiry² +
  (seeing/2)²)`, con `seeingArcsec = 2,0` (`:800`).
- **el cúmulo lo llama a él**, en `pintarCumulo`: entonces
  `var fwhmAs = 2 * radioImagenEstelar(o.apertura);`, hoy
  `var radioImagenAs = radioImagenEstelar(o.apertura);`

Es decir: el beam con el que se mide el crowding y el disco con el que se dibujan
las estrellas salen de la misma función, y `test_estrella_fisica.js:57-62` valida
esa función contra los números de libro (114 mm → 1,21″ de Rayleigh, Dawes 1,02″,
un 19 % más apretado). El eje óptico está validado y no hay que traer nada nuevo.

## 3. El problema: `fwhmAs` no es un FWHM

`fwhmAs = 2 · radioImagenEstelar` es **dos veces un radio de Rayleigh** (sumado
en cuadratura con la HWHM del seeing). En régimen de difracción pura eso es el
DIÁMETRO del primer anillo oscuro, no la anchura a media altura del perfil de
Airy —que vale ≈1,03·λ/D, casualmente muy cerca de Dawes—.

Consecuencia directa sobre `CFG.thetaSepFwhm = 1,0`
(`bitacora-cumulos.js:44-50`, comentado como «convención: 1 FWHM»):

> θ_sep = 1,0 · fwhmAs = **2 × Rayleigh ≈ 2,4 × Dawes**

No es la convención que el comentario anuncia, y es entre 2 y 2,4 veces más
exigente que el criterio que el simulador ya aplica a las dobles. MEDIDO, M13 con
D=467 mm: Rayleigh 0,296″, Dawes 0,248″, `fwhmAs` 2,09″ — porque a esa apertura
manda el seeing, 3,4:1 sobre la difracción.

## 4. El ancla, sin criterio nuevo

El enunciado de Rayleigh es «el centro de una cae en el primer anillo oscuro de
la otra», es decir **una separación igual al RADIO de la imagen estelar**. Llevado
a la imagen que el render dibuja de verdad —Airy ⊕ seeing— eso es exactamente
`radioImagenEstelar`, y en las unidades actuales:

```
θ_sep = radioImagenEstelar = fwhmAs / 2   ->   thetaSepRadios = 1,0
```

Cero constantes nuevas, misma función que las dobles, y el seeing entra donde ya
entraba.

Si se prefiriera el criterio empírico de Dawes —el que usa el veredicto de
dobles— en lugar del teórico de Rayleigh, el ancla apenas se mueve en cuanto el
seeing pesa. MEDIDO, sustituyendo `138,4/D` por `116/D` dentro de la cuadratura:

| apertura | ancla con Rayleigh | ancla con Dawes | diferencia |
|---|---|---|---|
| 467 mm | 1,043″ | 1,030″ | 1,2 % |
| 114 mm | 1,573″ | 1,427″ | 9,3 % |

La elección entre los dos criterios de libro es irrelevante frente al seeing en
aperturas grandes, y menor en pequeñas. Lo que sí cambia el resultado por un
factor 2 es la confusión de la unidad del apartado 3.

## 5. Lo que NO se puede tomar prestado: el eje del ojo

El segundo eje del veredicto de dobles —`aumentos · sep ≥ 480″`— no debe entrar
en `θ_sep`, por tres razones:

1. **No tiene fuente primaria.** `notas-resolucion-dobles.md` §5 lo cita de dos
   guías de aficionados (milwaukeeastro, Cloudy Nights), no de literatura. El
   propio documento lo marca como umbral empírico.
2. **Está en contradicción abierta con el render.**
   `simulador_ocular/docs/notas/separacion-dobles-dibujo.md` documenta que el DIBUJO
   necesita entre 5× y 8× más aumento que el que anuncia `resolucionDoble` para
   enseñar un píxel de hueco, y lo llama «fallo de diseño real». El eje del ojo
   del veredicto de dobles no está consolidado; el óptico sí.
3. **Duplicaría el aumento.** El modelo de cúmulos deja el aumento fuera de
   `m_crowd` a propósito —es física de telescopio y atmósfera, ver el comentario
   de `bitacora-gaia-render.js:1596-1605`— y lo mete por `m_lim,sky`. Meterlo
   otra vez en `θ_sep` sería contarlo dos veces, que es justo lo que el punto 3
   del ADR 0012 prohíbe para la banda `δ`.

## 6. Lo que cuesta el ancla, medido

Pasar de `thetaSepFwhm` 1,0 a 0,5 no es cosmético. Del barrido del paso 2, M13,
D=467 mm, 173×, Δmag 0,75:

| thetaSepFwhm (viejo) | thetaSepRadios (hoy) | núcleo (≤0,25 r_h) | cúmulo entero |
|---|---|---|---|
| 1,00 | 2,0 | 77 | 1517 |
| 0,50 | **1,0** (ancla) | **128** | **1713** |

Referencias: el render de hoy con `k = 30` entrega 1575 estrellas, y el ADR 0012
anunciaba «el cúmulo entero baja de 1575 a ~1517» — ese número correspondía a
`thetaSepFwhm = 1,0`. **Con el ancla del apartado 4, la dirección se invierte: el
cúmulo GANA estrellas (1575 → 1713), no las pierde.**

Eso no es motivo para preferir 1,0. El ADR 0004 prohíbe elegir el parámetro por
cómo queda la imagen, y el ADR 0012 ya avisó de que el cambio «no va a hacer que
el render se parezca más a una foto». Pero sí obliga a actualizar la previsión
del ADR antes de implementar: la frase «el núcleo gana estrellas y la corona
pierde más» deja de describir el resultado esperado.

## 7. Recomendación

1. ~~Anclar `θ_sep = radioImagenEstelar`~~ **hecho**: `CFG.thetaSepRadios = 1,0`.
   Es Rayleigh sobre la imagen real, y es el mismo eje óptico que ya juzga las
   dobles.
2. ~~Arreglar el nombre en el mismo cambio~~ **hecho**: se elimina el concepto de
   FWHM donde no era una FWHM. `fwhmAs` pasa a `radioImagenAs` en el render (y en
   los 9 arneses/tests que lo consumían), y `thetaSepFwhm` pasa a
   `thetaSepRadios`, expresado en radios de imagen estelar. Cambio numéricamente
   neutro comprobado: `suite_halo_v7` sigue en 10 superados · 0 fallidos ·
   0 vacuos · 247 asserts.
3. ~~Corregir en el ADR 0012 la previsión de estrellas~~ **hecho**: sección «Lo
   que esta decisión NO arregla».
4. `Δmag = 0,75` se queda sin ancla propia: el barrido del paso 2 no lo
   distingue y `notas-resolucion-dobles.md` §4 solo ofrece una penalización
   heurística por Δm (estilo Lord Contrast Index), marcada allí como no física.
   **Sin fuente primaria**: se deja como está y se declara.

Con esto cerrado, el paso 3 del ADR 0012 —(A) atenuación contra Bernoulli, (B)
esquema del punto fijo— ya puede correr con un `θ_sep` fijado por física y no por
la imagen.

## 8. Reexpresión tras #547: `radioImagenEstelar` pasa a ser una HWHM

Todas las cifras de este apartado están en
`simulador_ocular/docs/validacion/ancla_thetasep_547.txt`, que regeneran
`node scripts/spike_547_ancla.js`, `node scripts/test_estrella_fisica.js` y
`node scripts/harness_halo_estrellas.js --D <D> --mag <M>`, en `main` (antes) y
en la rama (ahora).

`radioImagenEstelar` sumaba en cuadratura el radio de Rayleigh (1,22·λ/D) con
la HWHM del seeing: dos clases distintas. Desde #547 suma la HWHM de Airy
(1,029·λ/D / 2, Born & Wolf §8.5.2) con la HWHM del seeing, y su doble es la
FWHM física: la sección 12 del test la compara con `√((1,03λ/D)² + seeing²)` a
70, 200 y 457 mm con tope ±2 %, y da −0,04 %, −0,01 % y −0,00 %.

El ancla de este documento —Rayleigh literal sobre la imagen vieja— se
conserva en segundos de arco en el caso de referencia, M13 con 457 mm y
seeing 2″: radio viejo 1,0449″ / HWHM 1,0081″ = 1,0364, de ahí
`thetaSepHwhm = 1,036` (antes `thetaSepRadios = 1,0`). Una sola constante no la
reproduce en todas las aperturas, porque el término de Airy cambia de peso:

| apertura | θ_sep viejo | θ_sep nuevo | diferencia |
|---|---|---|---|
| 457 mm | 1,045″ | 1,044″ | −0,04 % |
| 200 mm | 1,216″ | 1,079″ | −11,26 % |
| 114 mm | 1,573″ | 1,164″ | −26,00 % |
| 70 mm | 2,216″ | 1,349″ | −39,12 % |

Reproducir el ancla vieja en todas las aperturas obligaría a rehacer la mezcla
de clases dentro del módulo de cúmulos, que es justo lo que #547 quita.

Recuento de M13 (columna «con halo», sqm 21), antes → ahora: 457 mm a 206×
1033 → 1033; 200 mm a 150× 276 → 276; 114 mm a 100× 77 → 77; 70 mm a 100×
33 → 33. La deriva de θ_sep en aperturas pequeñas no mueve el recuento en
ninguna de las cuatro. La misma función alimenta `omegaRes` y `pasoGrano` de
`pintarCumulo`, que también encogen, y el recuento incluye ese efecto.

**Fuera de los cúmulos.** `ps1ThetaAdd` (`bitacora-ps1.js`) y
`lib_psf_parche.thetaRes` ya leían `2·radioImagenEstelar` como FWHM del
telescopio; ahora lo es. Esa FWHM baja de 4,431″ a 2,604″ con 70 mm, de 3,146″
a 2,247″ con 114 mm, de 2,432″ a 2,083″ con 200 mm y de 2,090″ a 2,016″ con
457 mm: los parches PS1 salen menos borrosos en aperturas pequeñas.
