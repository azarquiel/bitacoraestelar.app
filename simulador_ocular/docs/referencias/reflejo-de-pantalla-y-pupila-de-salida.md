# El reflejo de la pantalla y la pupila de salida: qué resuelve la literatura

Fecha: 2027-01-02. Estado: investigación, no decide nada. Relacionado con #856 y #786.

## Respuesta en cinco líneas

1. Sí se puede compensar el reflejo y respetar la pupila, pero en **visibilidad y contraste percibido**, no en luz emitida.
2. La literatura tiene las piezas: reproducción de tonos con dos observadores (1993-2014) y suma del reflejo al fondo de la pantalla (1993, 2008). No he encontrado ningún trabajo que las una y las valide para un ocular.
3. Con el cielo pintado como hoy, no caben a la vez la proporción de luz ×25 y la visibilidad: a 1 mm, un objeto en el umbral del ojo daría 0,4 niveles de gris y un contraste de 0,011.
4. El término `x·0,01` de la ley B no es el fallo. El fallo es que pide el mismo contraste `x` a toda pupila y olvida que el umbral del ojo sube. La primera candidata (ley K) mete ese umbral, pero se queda corta frente a los datos de Hess 1990: ver «Los datos de Hess».
5. El objetivo ×25 no es el correcto para la pantalla. Con la ley K, M27 a 64x daría ×3,9 de luz entre 450 y 90 mm (25 y 19 niveles), no ×25. La diferencia se vería más que hoy, pero seguiría siendo moderada.

## Qué significa «respetar la física»

Hay tres cosas distintas que conservar. No se pueden conservar todas.

| Qué se conserva | Qué pide en pantalla | ¿Compatible con ver el objeto pese al reflejo? |
|---|---|---|
| Proporción de luminancia | `ΔL ∝ dim` (ley A) | No con el cielo de hoy. Sí si se aclara toda la vista |
| Contraste físico `x` | `ΔL/(Lb+ρ) = x` (ley B) | Sí, pero borra el efecto de la pupila en el ojo |
| Visibilidad y contraste percibido | el contraste de pantalla depende de `x` y de `Cmin` | Sí |

La física del ocular no está en duda. Clark lo dice para M51: al subir aumentos baja el brillo superficial, pero el contraste no cambia (Clark 1990, cap. 6, p. 59, ec. 6.1-6.2). Lo que cambia es el umbral del ojo y el tamaño aparente.

La luminancia absoluta tampoco se respeta hoy, con ninguna ley. El código pinta como blanco un cielo de 16,5 mag/arcsec². Eso son unos 0,027 cd/m² en el ojo (con la conversión de `../notas/nucleo-quemado-globulares-rango-dinamico.md`), y la norma sRGB pone el blanco en 80 cd/m². La pantalla ya multiplica la luz por unas 3000 veces. El código llama a ese anclaje «perilla artística» (`resources/js/bitacora-gaia-render.js`, comentario de `SB_CIELO_BLANCO`). Solo puede conservarse la proporción, no el valor.

## La imposibilidad, con números

Cálculo propio. SQM 21, transmisión 0,9, objeto de 6′, apertura 200 mm, pupila del ojo 7 mm. `ρ` es el reflejo en fracción del blanco.

Ley A, objeto justo en el umbral del ojo (`x = Cmin`):

| Pupila (mm) | `Cmin` | Aumento en niveles de gris | Contraste con ρ = 0,01 | Contraste con ρ = 0,0025 |
|---|---|---|---|---|
| 1 | 0,39 | 0,37 | 0,011 | 0,041 |
| 1,4 | 0,32 | 0,61 | 0,017 | 0,060 |
| 2 | 0,27 | 1,02 | 0,028 | 0,085 |

- Un nivel de gris en la zona oscura vale 3,0·10⁻⁴ del blanco. El objeto a 1 mm no llega a medio nivel. **Esto falla aunque la sala esté a oscuras.**
- A 0,84 cd/m² el ojo distingue un 2,6 % (`wyszecki-stiles-1982.md`). Con ρ = 0,01 la ley A queda por debajo a 1 y 1,4 mm.

**Pero no es una imposibilidad absoluta.** Si se multiplica todo, cielo y objeto, por una misma ganancia `g`, se conserva el ×25 y se supera el reflejo. Es el remedio de los monitores médicos: subir el negro de la pantalla (AAPM TG-270). Para que el umbral del ojo caiga en contraste 0,06:

`g = ρ·Ct / ((Cmin − Ct)·Lb)`, evaluada en la pupila menor que se quiera cubrir.

| Cubrir hasta (mm) | `g` con ρ = 0,01 | Cielo a 7 mm (hoy, nivel 32) | El objeto llega a blanco en `x` = |
|---|---|---|---|
| 1 | 6,3 | nivel 84, gris | 10 |
| 1,4 | 4,0 | nivel 68 | 16 |
| 2 | 2,5 | nivel 53 | 27 |

Con ρ = 0,0025 salen 1,6, 1,0 y 0,6. El precio es un cielo gris, menos margen para los núcleos y mover estrellas y globulares. El ADR 0067 ya descartó aclarar la vista entera por esto último.

## Qué dice cada fuente

Marca: **[O]** leído en el original; **[L]** leído en un libro que lo cuenta; **[R]** solo resumen o ficha; **[N]** no conseguido.

### Dos observadores: el de la escena y el de la pantalla

| Fuente | Ecuación | Conserva | ¿Reflejo? | Validez a 10⁻⁴-10⁻² cd/m² |
|---|---|---|---|---|
| Tumblin y Rushmeier 1993 [O], ec. 9-12 | `log B = α·log L + β`, igualada en escena y pantalla | Brillo percibido | **Sí**: resta la luz ambiente reflejada (`BG`) | Avisan de que falla en imágenes muy oscuras (p. 48), por debajo de ~1,6·10⁻⁴ (conversión propia) |
| Ward 1994 [N]; ecuación en [L] Reinhard et al. 2010, p. 256, ec. 7.3, y Ferwerda 1996, ec. 1-3 | `k = (L − Lfondo)/ΔLescena`; `Lpant = k·ΔLpant + Lfondo,pant` | Número de umbrales sobre el fondo | No lo nombra, pero el fondo de pantalla entra aparte | La de la curva de umbral que se use |
| Ferwerda et al. 1996 [O], §4, ec. 1-5 | `m = t(Lpant)/t(Lescena)`, bastones en la escena y conos en la pantalla | Visibilidad en el umbral | No | Sí, tiene curva de bastones. Avisan de que puede fallar por encima del umbral |
| Larson, Rushmeier y Piatko 1997 [O], ec. 7a y tabla 1 | `dLd/dLw ≤ ΔLt(Ld)/ΔLt(Lw)` | Es un **techo**: la pantalla no enseña más que la escena | No | Sí, la tabla baja de 10⁻³·⁹⁴ |
| Pattanaik et al. 1998 [O], §3.9 | Ganancias de conos y bastones, e inversa en pantalla | Apariencia en umbral y por encima | No | Ejemplos de 0,1 a 10 000 cd/m² |
| Pattanaik et al. 2000 [N] | — | — | — | Hay copia abierta en ACM, sin leer |
| Wanat y Mantiuk 2014 [O], §4.1, ec. 4-6 | `G − Gt = G' − G't`, con `G = ½·log10(Lmax/Lmin)` | Contraste percibido | Sí, a través del negro de la pantalla (§4) | Comparan con datos hasta 2·10⁻⁵ (fig. 6c). Validaron con 2 y 200 cd/m² |
| Kirk y O'Brien 2011 [O], §3 | Modelo mesópico y una γ elegida a mano | Aspecto nocturno | No | No sirve aquí: la γ es estética (ADR 0004) |

Detalles que pesan:

- En la ecuación 7.3 el fondo de la pantalla **no** se escala. Solo se escala el incremento. Es la misma forma que `ΔL = C·(Lb + ρ)`. El término con `ρ` tiene, pues, apoyo.
- Wanat y Mantiuk desaconsejan para esto los modelos de respuesta de Pattanaik 1998 y Mantiuk 2008: predicen una subida de contraste demasiado grande (§4.1).

### Luz de la sala en la pantalla

| Fuente | Qué dice | Qué hace con el fondo |
|---|---|---|
| Mantiuk, Daly y Kerofsky 2008 [O], §3.3, ec. 2-3 | `Ld = L'^γ·(Lmax − Lnegro) + Lnegro + Lrefl`; `Lrefl = (k/π)·Eamb`, `k` ≈ 1 % en LCD | Cambia la curva de tono entera: con más luz de sala, la imagen huye de los tonos oscuros (fig. 8). Probado a 20 y 1600 lux. Según Wanat (§6), no vale para escenas nocturnas |
| DICOM PS3.14 [O], §7 | Cada paso de señal se ve igual de bien. **Incluye** la luz ambiente reflejada. De 0,05 a 4000 cd/m² | Redistribuye los niveles desde el negro real, reflejo incluido |
| AAPM TG-18, §4.2 y 4.3.4.2, y TG-270, §2.3.1 [O] | `L' = L + Lamb`; `Lamb = E·Rd`, `Rd` típico 0,005; `Lamb/Lmin ≤ 1/4` conserva al menos el 80 % del contraste | **Sube el negro** a cuatro veces el reflejo. No toca solo la señal |
| BT.1886 [O] | `L = a·(V+b)^2,4` con `b` según el negro | No tiene término de luz ambiente |
| BT.2100-3 [O] | Entorno de 5 cd/m²; evitar que caiga luz en la pantalla; negro ajustado con señal PLUGE | Ajuste a ojo del usuario |
| BT.2390-11 [O], §6.3 | `γ = γref − 0,076·log10(Lamb/5)`; negro al mínimo que se ve en la sala | Eleva el negro |
| Fairchild 2013 [O, libro], §6.9, pp. 131-132 | El reflejo en el monitor reduce el contraste físico, y eso pesa aparte del efecto del entorno oscuro | — |

Todas estas fuentes cuidan la pantalla. Ninguna tiene un «observador del ocular».

### Noche y astronomía

- **Jensen et al. 2001** [O], p. 6: usan el ajuste de histograma de Larson et al. y un giro al azul. No mencionan el reflejo. Jensen et al. 2000 («Night Rendering», UUCS-00-016) [N].
- **Stellarium** [O, código, rama `master`]: `StelToneReproducer.cpp` aplica Tumblin-Rushmeier con dos observadores (pantalla de 50 cd/m² por defecto). No tiene término de reflejo. El plugin Oculars solo escribe la pupila de salida como texto; no he visto que oscurezca con ella los objetos extensos.
- **campagnola/telescope-sim** [O, código]: es lo más parecido que hay. Hace que lo que está en el umbral del ocular quede en el umbral de la pantalla, con Crumey 2014 en los dos lados, y suma el reflejo al negro. Es la ley W de abajo. No es una publicación revisada: su autor avisa de que no está comprobado con telescopios reales. Supone blanco 200 y negro 0,2 cd/m².
- **Clark 1990** [O, tablas 6.1 y 6.2 comprobadas en la imagen]: brazo de M51 con contraste 1,33. Con 8 pulgadas no se ve a 27×, es claro a 120× y algo menos evidente a 200× (pp. 59-60). En la ficha de M51 (pp. 176-177) los brazos se ven con 8 pulgadas a todos los aumentos, con detalle a 188× y 334×. Son pupilas de 1,1 y 0,6 mm. **Apoya el #856: M51 no debe desaparecer a 1 mm.**
- **Clark sobre M27** (pp. 210-211, texto OCR): brillo medio 20,8 mag/arcsec²; con 8 pulgadas, la mejor vista fue a 187×. No compara aperturas. Con SQM 21 da `x` ≈ 1,2 (cálculo propio).
- **Crumey 2014**: ya leído en `crumey-2014-umbral-de-contraste.md`. Da un umbral con fuente para el lado del ocular, pero no llega a la luminancia de la pantalla (máximo 0,034 cd/m²).
- **Blackwell 1946** y **Schaefer 1990** [N]: no los he abierto para este trabajo.

### Qué se percibe por encima del umbral

Brillo percibido:

- La ley es `ψ = k·(L − L0)^β`. Osaka 1980 [O] mide `β` ≈ 0,33 a oscuras, algo mayor fuera de la fóvea. Su rango es de 0,028 a 280 cd/m². Son destellos aislados, no un objeto sobre cielo.
- Con `β` = 0,33, una luz ×24,8 se percibe como ×2,9. Es cálculo propio y **extrapola**: nadie de lo leído mide ese exponente a 10⁻⁴ cd/m².
- Esto no salva a la ley B. El exponente también se aplica al que mira la pantalla. Para que él perciba ×2,9 haría falta casi la misma proporción de luz total, reflejo incluido. Con ρ = 0,01, `x` = 1,2 y el cielo de hoy, la luz total sube ×2,3 con la ley B y solo ×3,7 con la ley A. **El brillo percibido no se puede reproducir con ese reflejo.**

Contraste percibido:

- Ashraf y Mantiuk 2024 [O] comparan la forma aditiva (Kulikowski) y la multiplicativa (la de Ward). La aditiva se queda corta a baja luminancia. La multiplicativa acierta con contrastes bajos y se pasa con los medios y altos. Error: 4,4 y 6,9 dB en jóvenes. Sus datos bajan solo a 0,02 cd/m².
- El póster de Ashraf et al. 2019 [O] confirma que la aditiva falla por debajo de unos 2 cd/m².
- Wanat y Mantiuk 2014, fig. 6c, reproducen datos de Hess et al. a 0,0002 y 0,00002 cd/m², **la luminancia del ocular**. A 0,0002 la curva se acerca a la igualdad de contraste cuando este es alto, y se separa cerca del umbral. El original, leído después, es la fig. 1.20 de Hess 1990.

**Conclusión:** la relación 450/90 que «debería verse» depende de la magnitud. En brillo, unas ×2,9. En contraste, mucho menos para un objeto como M27, que está muy por encima del umbral con las tres aperturas. Cerca del umbral, la diferencia es entre verse y no verse.

## Leyes candidatas

`C` es el contraste que debe verse en la pantalla, reflejo incluido. Las dos usan:

`L = Lb + enHueco(C·(Lb + ρ), 1 − Lb)`

| Término | Fuente |
|---|---|
| `Lb`, `x`, `dim` | Ya en el código (`ctxFotometrico`) |
| `Cmin` | Umbral H2c, congelado (ADR 0001) |
| `ρ` | Reflejo: `E·R/(π·Lblanco)` (Mantiuk 2008, ec. 3; TG-270) |
| `Ct` | Umbral de contraste en la pantalla. Aquí 0,06, el del juez del ADR 0069 |
| `enHueco` | Reinhard 2002, ya en el código |

**Ley W (Ward 1994):** `C = x·Ct/Cmin`. Iguala el número de umbrales.

**Ley K (Wanat y Mantiuk 2014, ec. 6):**

- si `x ≥ Cmin`: `C = (1 + x)·(1 + Ct)/(1 + Cmin) − 1`
- si `x < Cmin`: la ley W

La forma de K sale de restar umbrales en escala logarítmica. Pasar su `G`, definido para rejillas, a un objeto sobre fondo es adaptación mía. El tramo inferior también. Las dos ramas coinciden en `x = Cmin`, donde `C = Ct`.

**Preferencia inicial: K, retirada al leer a Hess 1990** (ver «Los datos de Hess»). W solo acierta cerca del umbral.

### Incremento en niveles de gris / contraste en pantalla

Cálculo propio, no dato de la literatura. SQM 21, T 0,9, objeto de 6′, D 200 mm, ρ = 0,01, `Ct` = 0,06.

| x | Pupila (mm) | Lb | Cmin | Ley A | Ley B (hoy) | Ley W | Ley K |
|---|---|---|---|---|---|---|---|
| 0,3 | 1,0 | 0,00029 | 0,39 | 0,3 / 0,008 | 10,1 / 0,299 | 1,6 / 0,046 | 1,6 / 0,046 |
| 0,3 | 1,4 | 0,00057 | 0,32 | 0,6 / 0,016 | 10,3 / 0,299 | 1,9 / 0,056 | 1,9 / 0,056 |
| 0,3 | 2,0 | 0,00116 | 0,27 | 1,2 / 0,031 | 10,5 / 0,299 | 2,5 / 0,068 | 3,2 / 0,088 |
| 0,3 | 3,1 | 0,00280 | 0,21 | 2,7 / 0,066 | 10,0 / 0,299 | 3,4 / 0,084 | 5,1 / 0,135 |
| 0,3 | 5,0 | 0,00728 | 0,17 | 4,0 / 0,126 | 8,6 / 0,298 | 3,3 / 0,104 | 5,4 / 0,175 |
| 0,3 | 7,0 | 0,01426 | 0,15 | 5,3 / 0,176 | 8,5 / 0,298 | 3,7 / 0,119 | 5,9 / 0,197 |
| 1,0 | 1,0 | 0,00029 | 0,39 | 1,0 / 0,028 | 25,3 / 0,990 | 5,2 / 0,154 | 16,2 / 0,523 |
| 1,0 | 1,4 | 0,00057 | 0,32 | 1,9 / 0,054 | 25,2 / 0,990 | 6,5 / 0,186 | 17,9 / 0,599 |
| 1,0 | 2,0 | 0,00116 | 0,27 | 3,8 / 0,104 | 25,0 / 0,989 | 8,2 / 0,225 | 19,3 / 0,669 |
| 1,0 | 3,1 | 0,00280 | 0,21 | 7,8 / 0,219 | 24,1 / 0,987 | 9,5 / 0,280 | 19,7 / 0,740 |
| 1,0 | 5,0 | 0,00728 | 0,17 | 11,6 / 0,421 | 22,5 / 0,983 | 9,8 / 0,346 | 19,3 / 0,797 |
| 1,0 | 7,0 | 0,01426 | 0,15 | 15,3 / 0,588 | 23,0 / 0,976 | 10,9 / 0,395 | 20,2 / 0,826 |
| 3,0 | 1,0 | 0,00029 | 0,39 | 2,9 / 0,085 | 47,6 / 2,910 | 14,7 / 0,460 | 38,8 / 2,009 |
| 3,0 | 1,4 | 0,00057 | 0,32 | 5,6 / 0,162 | 47,6 / 2,908 | 17,0 / 0,555 | 40,3 / 2,156 |
| 3,0 | 2,0 | 0,00116 | 0,27 | 10,9 / 0,313 | 47,5 / 2,903 | 19,3 / 0,671 | 41,6 / 2,289 |
| 3,0 | 3,1 | 0,00280 | 0,21 | 18,1 / 0,656 | 46,9 / 2,889 | 21,5 / 0,833 | 42,3 / 2,416 |
| 3,0 | 5,0 | 0,00728 | 0,17 | 27,0 / 1,264 | 46,7 / 2,851 | 23,3 / 1,026 | 43,0 / 2,503 |
| 3,0 | 7,0 | 0,01426 | 0,15 | 35,8 / 1,764 | 49,1 / 2,794 | 26,3 / 1,162 | 45,8 / 2,519 |

La ley A de la tabla es la original, sin el realce ×2 que llevaba lo servido.

### Cociente 450 mm / 90 mm a 64x

Cálculo propio. Cada celda: cociente de luz emitida del objeto y, entre paréntesis, niveles de gris a 450, 200 y 90 mm. El objeto es de 6′. `Cmin` vale 0,11, 0,21 y 0,43. M27 está cerca de `x` = 1,2.

| ρ | Ct | x | Ley A | Ley B (hoy) | Ley W | Ley K |
|---|---|---|---|---|---|---|
| 0,0100 | 0,060 | 0,3 | ×24,8 (5,3; 2,7; 0,6) | ×2,3 (8,5; 10,0; 10,3) | ×9,0 (5,0; 3,4; 1,5) | ×13,2 (7,1; 5,2; 1,5) |
| 0,0100 | 0,060 | 1,0 | ×24,8 (15,3; 7,8; 1,9) | ×2,3 (23,0; 24,0; 25,2) | ×8,9 (14,4; 9,5; 4,9) | ×4,2 (21,5; 19,7; 15,3) |
| 0,0100 | 0,060 | 1,2 | ×24,8 (17,8; 9,1; 2,3) | ×2,3 (26,4; 27,1; 28,3) | ×8,9 (16,7; 11,0; 5,9) | ×3,9 (24,8; 22,8; 18,6) |
| 0,0100 | 0,060 | 3,0 | ×24,8 (35,8; 18,3; 5,7) | ×2,2 (49,1; 46,9; 47,6) | ×8,7 (33,2; 21,5; 13,7) | ×3,1 (47,3; 42,3; 37,9) |
| 0,0100 | 0,026 | 0,3 | ×24,8 (5,3; 2,7; 0,6) | ×2,3 (8,5; 10,0; 10,3) | ×9,0 (2,2; 1,5; 0,6) | ×25,4 (6,0; 3,9; 0,6) |
| 0,0100 | 0,026 | 1,0 | ×24,8 (15,3; 7,8; 1,9) | ×2,3 (23,0; 24,0; 25,2) | ×9,0 (7,0; 4,7; 2,1) | ×4,4 (20,4; 18,7; 14,1) |
| 0,0100 | 0,026 | 1,2 | ×24,8 (17,8; 9,1; 2,3) | ×2,3 (26,4; 27,1; 28,3) | ×9,0 (8,2; 5,5; 2,5) | ×4,0 (23,7; 21,7; 17,5) |
| 0,0100 | 0,026 | 3,0 | ×24,8 (35,8; 18,3; 5,7) | ×2,2 (49,1; 46,9; 47,6) | ×8,9 (17,8; 11,7; 6,3) | ×3,2 (46,0; 41,2; 36,8) |
| 0,0025 | 0,060 | 0,3 | ×24,8 (5,3; 2,7; 0,6) | ×5,4 (6,1; 4,8; 3,0) | ×21,4 (3,5; 1,5; 0,4) | ×31,3 (5,0; 2,3; 0,4) |
| 0,0025 | 0,060 | 1,0 | ×24,8 (15,3; 7,8; 1,9) | ×5,4 (17,3; 12,9; 10,0) | ×21,2 (10,5; 4,5; 1,4) | ×10,1 (16,0; 10,3; 4,9) |
| 0,0025 | 0,060 | 1,2 | ×24,8 (17,8; 9,1; 2,3) | ×5,4 (19,9; 14,8; 11,7) | ×21,2 (12,3; 5,3; 1,7) | ×9,3 (18,7; 12,1; 6,4) |
| 0,0025 | 0,060 | 3,0 | ×24,8 (35,8; 18,3; 5,7) | ×5,2 (38,7; 27,8; 23,1) | ×20,9 (25,5; 11,3; 4,3) | ×7,5 (37,2; 24,6; 17,3) |

Lectura de la tabla:

- **Con la ley B, M27 suma algo más de niveles a 90 mm que a 450 mm** (28 frente a 26). La codificación sRGB da más niveles a la misma luz cuando el fondo es más negro. Esto explica que el usuario las vea iguales.
- Con la ley K el orden vuelve a ser el correcto: 25, 23 y 19 niveles.
- Con ρ = 0,0025 la ley K da ×9,3 y 19, 12 y 6 niveles. El valor de ρ pesa casi tanto como la ley.

Orden para repetirlo, desde la raíz del repo:

```bash
node -e '
global.window = global; require("./resources/js/bitacora-gaia-render.js");
const R = BitacoraGaiaRender, F = R.fot, blanco = 10 ** (-0.4 * F.SB_CIELO_BLANCO);
const cod = L => 255 * (L <= 0.0031308 ? 12.92 * L : 1.055 * L ** (1 / 2.4) - 0.055);
const hueco = (l, h) => l * h / (h + l), n = (v, d) => v.toFixed(d).replace(".", ",");
function leyes(D, M, x, rho, Ct) {
  const c = R.ctxFotometrico({ sqm: 21, pupilaSalida: D / M, pupilaOjo: 7, transmision: 0.9, aumentos: M }, 6);
  const C = c.Cmin, Lb = c.Fcielo * c.dim * c.T / blanco, W = x * Ct / C;
  const K = x < C ? W : (1 + x) * (1 + Ct) / (1 + C) - 1;
  return { C, Lb, r: [x * Lb, hueco(x * (Lb + rho), 1 - Lb), hueco(W * (Lb + rho), 1 - Lb), hueco(K * (Lb + rho), 1 - Lb)]
    .map(d => ({ d, dn: cod(Lb + d) - cod(Lb), c: d / (Lb + rho) })) };
}
for (const x of [0.3, 1, 3]) for (const p of [1, 1.4, 2, 3.1, 5, 7]) {
  const q = leyes(200, 200 / p, x, 0.01, 0.06);
  console.log("| " + [n(x, 1), n(p, 1), n(q.Lb, 5), n(q.C, 2), ...q.r.map(e => n(e.dn, 1) + " / " + n(e.c, 3))].join(" | ") + " |");
}
for (const [rho, Ct] of [[0.01, 0.06], [0.01, 0.026], [0.0025, 0.06]]) for (const x of [0.3, 1, 1.2, 3]) {
  const [a, m, b] = [450, 200, 90].map(D => leyes(D, 64, x, rho, Ct).r);
  console.log("| " + [n(rho, 4), n(Ct, 3), n(x, 1), ...a.map((e, i) => "×" + n(e.d / b[i].d, 1) + " (" + [e, m[i], b[i]].map(z => n(z.dn, 1)).join("; ") + ")")].join(" | ") + " |");
}
'
```

## Revisión crítica del encargo

- **El ×25 no es el objetivo correcto.** Es la proporción de luz en la retina del observador del ocular. Quien mira la pantalla está adaptado a ~1 cd/m², no a 10⁻⁴. Lo que debe coincidir es lo que perciben los dos.
- **El ×33,8 y el ×2,7 son medidas en imagen, no salen de la fórmula sola.** Con `x` constante, la pupila da ×24,8 con la ley A y ×2,3 con la B. El exceso puede venir de la máscara por umbral (`ps1Opacidad`), que recorta más a 90 mm. Sin comprobar.
- **El juez L1 mezcla dos criterios.** Exige a todo `x ≥ 0,09` llegar a 0,06 y conservar el 70 % de la cobertura al bajar la pupila. Pero con un objeto de 6′ el propio `Cmin` es 0,17 a 5 mm y 0,39 a 1 mm. Una pérdida de cobertura puede ser del ojo y no un fallo de la pantalla. Habría que exigir solo los píxeles con `x ≥ Cmin`.
- **«Con 90, 200 y 450 mm se ve casi igual» no es del todo falso en contraste.** Sí lo es en umbral, detalle y partes débiles.

## De qué depende y en qué puede fallar

- **`Ct` es el dato más flojo.** El 0,06 es un listón del proyecto, no una medida. Con 0,026 (Wyszecki y Stiles) la ley W cae a la mitad. La K apenas cambia para `x ≥ 1`.
- **`ρ` depende de cada sala.** Con ρ = 0,0025 o 0,01 la imagen cambia mucho. Lo que hacen BT.2100 y BT.2390 es un ajuste a ojo: el usuario mueve un control hasta que un parche apenas se ve. Eso mediría a la vez `ρ` y `Ct`.
- **Posible doble cuenta.** `ps1Opacidad` ya usa el umbral para decidir qué se ve. La ley K lo usa otra vez para decidir cuánto. Hay que comprobarlo antes de adoptar nada.
- **`Cmin` es de un objeto, no de un píxel.** Un brazo o un nudo tiene otro tamaño y otro umbral. K con un solo `Cmin` es una aproximación.
- **Cielos brillantes.** Si `Cmin < Ct`, W y K dan más contraste que el real. Larson et al. 1997 lo prohíben: haría falta el tope `C ≤ x`.
- **El fondo sigue sin notarse.** Con ρ = 0,01 el cielo oscurece en el ojo ×25 y en la pantalla, con reflejo, solo ×2,3. Ninguna ley sobre el objeto lo arregla.
- **Globulares.** El ADR 0072 mide que compensarlos rompe el tope del #780. Esto vale solo para el parche difuso.
- **Falta la prueba con observadores.** La ley K solo se ha medido en dos objetos ya gastados (sección siguiente). Cambiar la ley pide otro prerregistro y otros objetos (ADR 0069).

## Primera prueba en imagen (2 de enero de 2027)

Exploratoria: copias desechables del pintor, sin prerregistro y con objetos ya usados. No vale para adoptar la ley. SQM 21, `Ct` 0,06, `C` con tope en `x`, `θ` de 6′ en M27 y 8′ en M51. Cada celda: incremento medio en niveles de gris en 3′ de radio / área visible en minutos de arco cuadrados.

| Ley | M27 64x, 90 mm | M27 64x, 200 mm | M27 64x, 450 mm | Luz 450/90 | M51 200 mm, 40x | M51 200 mm, 100x | M51 200 mm, 200x |
|---|---|---|---|---|---|---|---|
| A | 4,9 / 14,9 | 17,8 / 30,7 | 37,3 / 37,0 | ×33,8 | 10,8 / 20,6 | 3,2 / 10,7 | 0,8 / 3,3 |
| B, `ρ` 0,01 (hoy) | 24,6 / 27,7 | 29,4 / 34,9 | 31,7 / 36,4 | ×2,7 | 11,7 / 21,7 | 10,3 / 19,3 | 7,9 / 15,2 |
| B, `ρ` 0,0025 | 10,8 / 21,2 | 16,8 / 30,4 | 24,5 / 34,2 | ×6,7 | 7,5 / 18,7 | 4,6 / 13,4 | 3,1 / 9,3 |
| K, `ρ` 0,01 | 16,8 / 17,5 | 25,1 / 28,3 | 30,1 / 33,5 | ×4,0 | 9,9 / 18,0 | 7,5 / 12,4 | 4,8 / 7,6 |
| K, `ρ` 0,0025 | 7,0 / 14,8 | 14,3 / 25,0 | 23,2 / 32,0 | ×10,2 | 6,4 / 15,7 | 3,3 / 9,4 | 1,9 / 5,4 |

- **No hay ganadora.** En M27, B con `ρ` 0,0025 separa más las aperturas que K con 0,01 (×6,7 frente a ×4,0), y solo cambia una constante. En M51 a 200x, K da más nivel (4,8 frente a 3,1) y menos área (7,6 frente a 9,3).
- A simple vista, M27 con K y `ρ` 0,01 se parece mucho a la de hoy: a 90 mm sale algo más apagada y pequeña.
- El ×4,0 medido cae cerca del ×3,9 calculado, pero eso no valida el cálculo: en A y en B la medida y la fórmula no coinciden (×33,8 y ×24,8; ×2,7 y ×2,3), sin explicación comprobada.
- A 200x, M51 pierde la mitad del área visible frente a hoy (7,6 frente a 15,2). Es compatible con la doble cuenta del umbral, pero no la demuestra.

El arnés no está en el repo. El cambio probado sustituye la línea `var dn = …` de `pintarFot` (`resources/js/bitacora-gaia-render.js`, commit `e30ff6d`; desde el #929 la línea está en `nivelSobreCielo`), con `θ` puesto a mano en `global.THETA`:

```js
var x = Fp / c.Fcielo, Cm = ctxFotometrico(o, global.THETA).Cmin, Ct = 0.06;
var K = x < Cm ? x * Ct / Cm : (1 + x) * (1 + Ct) / (1 + Cm) - 1;
var dn = codigoSRGB(base + enHueco(Math.min(K, x) * (c.Fcielo * c.dim * c.T / blanco + FOT.REFLEJO_PANTALLA), 1 - base));
```

## Los datos de Hess (1990): K se queda corta

Hess, «Rod-mediated vision: role of post-receptoral filters», en Hess, Sharpe y Nordby (eds.), *Night Vision*, 1990, pp. 37-48. Libro del usuario, leído en el original.

Un ojo mira un patrón a oscuras y el otro ajusta el contraste de uno igual a 200 cd/m², hasta verlos iguales (fig. 1.20, pp. 40-41; Hess y Lillywhite, sin publicar). Es la pregunta de la pantalla. El panel (a), de 0,25 ciclos/grado, mide con filtros de 3,8, 6 y 7 ND. El cielo del ocular a 64x y SQM 21 equivale a 7,1 ND con 90 mm, 6,4 con 200 y 5,7 con 450 (cálculo propio): **los datos cubren nuestro caso**.

- Cuanto más contraste tiene el objeto, menos pierde a oscuras (p. 39). Apoya no usar la ley A tal cual.
- La forma es una ley de potencia cuyo exponente sube al bajar la luz (pp. 39-41). No es una resta de umbrales, como K.

Ajuste propio a los puntos del panel (a), leídos a mano sobre la imagen de la página. Contraste de Michelson `m = x/(x+2)`; error en unidades logarítmicas:

| Filtro | Exponente | Error, potencia | Error, K | Error, ley B (`m` sin cambio) | `m` = 0,375 (M27) se ve como: potencia / K |
|---|---|---|---|---|---|
| 3,8 ND | 1,33 | 0,04 | 0,06 | 0,21 | 0,28 / 0,33 |
| 6 ND | 1,69 | 0,02 | 0,15 | 0,39 | 0,15 / 0,24 |
| 7 ND | 2,38 | 0,08 | 0,30 | 0,70 | 0,054 / 0,13 |

K lleva aquí su constante ajustada a los mismos puntos, así que sale favorecida, y aun así pierde. **Ley P:** `m' = m₀·(m/0,375)ⁿ`, con `n` y `m₀` (última columna) interpolados por la luz del cielo, y `C = 2m'/(1−m')`. Prueba en imagen con las mismas condiciones que la sección anterior:

| Ley | M27 64x, 90 mm | M27 64x, 200 mm | M27 64x, 450 mm | Luz 450/90 | M51 200 mm, 40x | M51 200 mm, 100x | M51 200 mm, 200x |
|---|---|---|---|---|---|---|---|
| P, `ρ` 0,01 | 4,6 / 12,3 | 9,8 / 21,6 | 14,0 / 26,4 | ×9,4 | 4,0 / 11,7 | 1,8 / 6,1 | 0,9 / 3,5 |
| P, `ρ` 0,0025 | 1,5 / 7,2 | 5,2 / 17,5 | 10,4 / 24,2 | ×23,0 | 2,4 / 8,9 | 0,6 / 3,6 | 0,3 / 1,8 |

- M27 cambia a simple vista con la apertura. **M51 a 200x vuelve casi al nivel de la ley A** (0,9 frente a 0,8), el defecto del #856.
- Eso choca con Clark, que ve los brazos de M51 con 8 pulgadas a todos los aumentos (pp. 176-177). No está resuelto.

Límites: datos sin publicar, rejillas a 1 Hz y no objetos quietos; el panel (b) lleva las iniciales de un solo observador; puntos leídos a ojo; M51 a 200x queda fuera del rango medido (más de 7 ND); la pantalla no da 200 cd/m²; `ps1Opacidad` ya recorta por umbral antes de aplicar P. En el mismo libro, van Meeteren (p. 459) avisa de que las rejillas predicen peor que un disco el reconocimiento de objetos reales.

## Fuentes que faltan

De pago, por orden de utilidad. Ninguna es imprescindible: Hess ya da los datos a la luz del ocular. Para las cuatro con DOI, OpenAlex no lista copia abierta (2027-01-02).

1. **Kulikowski, J. J. (1976)**, «Effective contrast constancy and linearity of contrast sensation», *Vision Research* 16(12), 1419-1431. DOI 10.1016/0042-6989(76)90161-9. Hace falta: la ecuación de igualdad, la definición de contraste y la luminancia mínima. Resuelve: si restar umbrales vale con objetos sobre fondo. De ella depende la forma de K. [R]
2. **Peli, E. et al. (1991)**, «Effect of luminance on suprathreshold contrast perception», *JOSA A* 8(8), 1352-1359. DOI 10.1364/JOSAA.8.001352. Hace falta: las curvas a la luminancia más baja. Resuelve: cuánto se aparta el ojo de K. [R]
3. **Stevens, J. C. y Stevens, S. S. (1963)**, «Brightness function: effects of adaptation», *JOSA* 53(3), 375-385. DOI 10.1364/JOSA.53.000375. Hace falta: la tabla de `k`, `β` y `L0` por adaptación. Resuelve: el ×2,9 de brillo. No afecta a K ni a W. [R]
4. **Blackwell, H. R. (1946)**, «Contrast thresholds of the human eye», *JOSA* 36(11), 624-643. DOI 10.1364/JOSA.36.000624. Hace falta: las tablas de umbral cerca de 1 cd/m² para objetos grandes. Resuelve: un `Ct` con fuente en lugar de 0,06. De ella depende la ley W. [N]
5. **Ward, G. (1994)**, «A contrast-based scalefactor for luminance display», en Heckbert (ed.), *Graphics Gems IV*, Academic Press, pp. 415-421. ISBN 0-12-336155-9. Poco urgente: la ecuación ya está en otras dos fuentes leídas. [N]

Abiertas, encontradas y sin leer:

- Georgeson y Sullivan 1975, *J. Physiol.* 252(3), 627-656, DOI 10.1113/jphysiol.1975.sp011162 (PMC1348487). La descarga automática falló.
- Ashraf et al. 2022, CIC 30, 219-224, DOI 10.2352/CIC.2022.30.1.38: el experimento del artículo de 2024.
- «Supra-threshold Contrast Perception in Augmented Reality», 2025, DOI 10.1145/3757377.3763824. Según el buscador, ahí gana por poco la forma aditiva.
- Pattanaik et al. 2000, DOI 10.1145/344779.344810, y Schaefer 1990, DOI 10.1086/132629.

## Referencias leídas

- Tumblin y Rushmeier 1993, *IEEE CG&A* 13(6), 42-48, DOI 10.1109/38.252554 (texto OCR).
- Ferwerda et al. 1996, SIGGRAPH, DOI 10.1145/237170.237262.
- Larson, Rushmeier y Piatko 1997, LBNL-39882, <https://radsite.lbl.gov/radiance/papers/lbnl39882/tonemap.pdf>; revista, DOI 10.1109/2945.646233.
- Pattanaik et al. 1998, SIGGRAPH, DOI 10.1145/280814.280922.
- Jensen et al. 2001, SIGGRAPH, DOI 10.1145/383259.383306 (solo el pasaje de tono).
- Mantiuk, Daly y Kerofsky 2008, DOI 10.1145/1360612.1360667, <https://www.cl.cam.ac.uk/~rkm38/pdfs/mantiuk08datm.pdf>.
- Kirk y O'Brien 2011, *ACM TOG* 30(4), DOI 10.1145/1964921.1964937.
- Wanat y Mantiuk 2014, DOI 10.1145/2601097.2601150, <https://www.cl.cam.ac.uk/~rkm38/pdfs/wanat14lum_retargeting.pdf>.
- Ashraf y Mantiuk 2024, CIC 32, 64-69, DOI 10.2352/CIC.2024.32.1.13, <https://www.cl.cam.ac.uk/~rkm38/pdfs/ashraf2024_contrast_matching_luminance.pdf>.
- Ashraf et al. 2019, póster, <https://www.cl.cam.ac.uk/research/rainbow/projects/hdr-csf/pub/leeds2019.pdf>.
- Osaka 1980, *Perception & Psychophysics* 27(6), 519-523, DOI 10.3758/BF03198679.
- ITU-R BT.1886, BT.2100-3 y BT.2390-11, <https://www.itu.int/>; DICOM PS3.14 §7, <https://dicom.nema.org/medical/dicom/current/output/chtml/part14/chapter_7.html>.
- AAPM TG-270, <https://www.aapm.org/pubs/reports/RPT_270.pdf>; AAPM TG-18, <https://ils.unc.edu/bmh/pubs/AAPM-2005-TG18.pdf>.
- Stellarium, <https://github.com/Stellarium/stellarium>; telescope-sim, <https://github.com/campagnola/telescope-sim>. Consultados el 2027-01-02.
- Reinhard et al., *High Dynamic Range Imaging*, 2.ª ed., 2010; Clark, *Visual Astronomy of the Deep Sky*, 1990; Fairchild, *Color Appearance Models*, 3.ª ed., 2013; Hess, Sharpe y Nordby (eds.), *Night Vision: basic, clinical and applied aspects*, Cambridge University Press, 1990, ISBN 0 521 32736 9. Solo las páginas citadas.

Los textos tienen derechos de autor: ni los PDF ni sus páginas van al repo.
