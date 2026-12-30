# La norma sRGB (IEC 61966-2-1): lo que usa el simulador

Fecha: 2026-12-30. Estado: resumen de lectura, sin cambios en producción. Origen: #856, enmienda del
[ADR 0069](../adr/0069-preregistro-parche-comprimido-en-el-hueco.md).

Está escrita para no tener que volver a la norma, que es de pago y tiene derechos de autor: aquí van sus cifras y fórmulas
con palabras propias. El PDF no se sube al repo.

**Edición leída:** BS EN 61966-2-1:2000, que se declara idéntica a IEC 61966-2-1:1999 con la enmienda 1 de 2003. **Sin leer:** la
corrección de 2014 (COR1). Leídos los apartados 3, 4 y 5 y los anexos D y E.

## Pantalla y sala de referencia (apartado 4)

| Qué | Valor |
|---|---|
| Blanco de la pantalla | 80 cd/m², D65 (x 0,3127, y 0,3290) |
| Respuesta de la pantalla (ec. 1) | luz = código^2,2, sin desplazamiento del negro |
| Primarios R, G, B (x, y), los de ITU-R BT.709-3 | (0,64, 0,33), (0,30, 0,60), (0,15, 0,06) |
| Fondo en la pantalla y campo próximo (unos 2° alrededor) | 20 % del blanco, 16 cd/m², D65 |
| Entorno, fuera de la pantalla | 20 % del ambiente, 4,1 cd/m², D50 (x 0,3457, y 0,3585) |
| Luz ambiente, medida en el plano de la pantalla | 64 lx, D50 |
| Reflejo de la pantalla («veiling glare») | 0,2 cd/m² |
| Observador | CIE 1931, 2° |

La pantalla de referencia es un tubo de rayos catódicos. El reflejo es solo el difuso: la norma pide al menos 45° entre la luz, la
pantalla y la mirada para que no haya brillo especular.

**Ninguna de estas condiciones es la del ocular.** El simulador pinta un campo casi negro, no un fondo del 20 %.

## Codificación (apartado 5)

`V` es el código entre 255 y `L` la luz relativa, de 0 a 1, por canal. Negro en 0 y blanco en 255.

| Sentido | Tramo lineal | Resto |
|---|---|---|
| Código a luz (ec. 5 y 6) | V ≤ 0,04045: L = V / 12,92 | L = ((V + 0,055) / 1,055)^2,4 |
| Luz a código (ec. 9 y 10) | L ≤ 0,0031308: V = 12,92 · L | V = 1,055 · L^(1/2,4) − 0,055 |

Después, código = redondeo(255 · V). Lo que sale de 0-1 se recorta.

De RGB lineal a XYZ (ec. 7) y al revés (ec. 8). La fila de Y es la luminancia:

```
X   0,4124  0,3576  0,1805   R        R    3,2406 −1,5372 −0,4986   X
Y = 0,2126  0,7152  0,0722 · G        G = −0,9689  1,8758  0,0415 · Y
Z   0,0193  0,1192  0,9505   B        B    0,0557 −0,2040  1,0570   Z
```

- **En el simulador:** `codigoSRGB` y `luzSRGB` (`resources/js/bitacora-gaia-render.js`) y `sRGBenc`
  (`resources/js/bitacora-gaia-color.js`) usan estas constantes. Los 256 códigos vuelven a sí mismos al pasar por las dos primeras.
- **El tramo lineal llega hasta 10 DN.** Ahí cae el cielo a pupilas pequeñas.
- **La norma se contradice a propósito en el negro.** Su pantalla responde con 2,2 puro y su codificación lleva tramo lineal; lo
  reconoce y lo acepta. En una pantalla de 2,2 puro lo oscuro sale más negro de lo que calcula el simulador:

  | Código | Luz por la codificación | Luz con 2,2 puro |
  |---|---|---|
  | 1 | 0,00030 | 0,000005 |
  | 4 | 0,0012 | 0,00011 |
  | 21 | 0,0075 | 0,0041 |

- **Los valores codificados no llevan el reflejo dentro.** La norma los define como medidos en el cristal y sin reflejo apreciable.
  Quien quiera contarlo lo suma aparte (anexo E).

## El reflejo (4.2 f, anexos D y E)

Para una pantalla mate, en fracción de su blanco:

    ρ = E · R / (π · L_blanco)

con `E` la luz ambiente en lux, `R` la reflectancia difusa de la pantalla y `L_blanco` en cd/m².

| Caso | E | R | Reflejo | ρ con blanco de 80 cd/m² |
|---|---|---|---|---|
| Referencia (4.2) | 64 lx | 1 % | 0,2 cd/m² | 0,0025 |
| Oficina típica (anexo D, informativo) | 350 lx | 5 % | 5,57 cd/m² | 0,07 |

- **El «1 %» y el «5 %» del anexo D no son fracción del blanco.** El anexo los llama reflejo («veiling glare»), pero las cifras solo
  cuadran si son la reflectancia. Es una deducción, y así sale la fórmula de arriba: la norma no la escribe. La apoyan dos cosas:
  da la reflectancia típica como 5,0 %, y la ec. E.1 multiplica el reflejo por la luz del ambiente, no por el blanco de la pantalla.
- **El 1 % del blanco es de la propuesta de 1996** (https://www.w3.org/Graphics/Color/sRGB.html), no de la norma. De ahí viene
  `FOT.REFLEJO_PANTALLA = 0,01`. Por qué se mantiene: enmienda del ADR 0069.
- **El anexo D recomienda usar la sala de referencia** casi siempre, también en una oficina: con el reflejo de la oficina se pierde
  el detalle de las sombras en 8 bits por canal.
- **Anexo E (informativo):** luz en el cristal = luz codificada + reflejo · ambiente (ec. E.1), y la resta para deshacerlo (ec.
  E.2). Es el primero de tres pasos; los otros son el modelo de apariencia CIECAM97s y reescalar el negro y el blanco. Avisa de que
  hacer solo el primero no da la apariencia del color. El simulador hace solo ese, y para conservar el contraste, no el color.

## Lo que no está resumido aquí

Si hace falta algo de esto, hay que ir a la norma:

- Anexo A: por qué evita la palabra «gamma». Anexo B: compatibilidad con ITU-R BT.709. Anexo C: guía de uso y paletas.
- Anexo F (normativo, de 2003): sYCC. Anexo G: gama ampliada, bg-sRGB y bg-sYCC. Anexo H: paso a CIELAB.
- La definición de «veiling glare», que la norma deja a ISO 3664.
