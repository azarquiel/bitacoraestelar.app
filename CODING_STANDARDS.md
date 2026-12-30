# Estándares de código

Los aplica quien revisa: el eje Standards de `/code-review`, y el revisor del
prerregistro de `/burn`. AGENTS.md apunta aquí. Fuera de esta lista, cada
hallazgo es de criterio, no una violación.

## Prerregistros

Un prerregistro fija la regla, los listones y los casos malos **antes** de
correr nada. Se revisa sobre su propio commit, antes del ajuste: después ya
no se puede cambiar. Cada punto se contesta con la cifra o la celda que lo
demuestra.

- **Caso malo rechazado.** Cada listón con tolerancia estadística rechaza el
  fallo que busca. Antes de fijarlo, calcula qué valor daría el caso malo
  (p. ej. un doble conteo completo) y comprueba que el listón no lo deja
  pasar. Ver el ADR 0039, criterio 3
  (`simulador_ocular/docs/adr/0039-la-fusion-del-blending-en-globulares.md`).
- **Potencia en todo el rango libre.** Si un parámetro se ajusta dentro de
  un intervalo, el caso malo se sigue rechazando en los extremos de ese
  intervalo, no solo en el valor de partida. En #636, con Δ = 2 el caso malo
  de B daba 9,8 y pasaba el listón de 10.
  El barrido va al paso de la rejilla de datos, no a unos pocos puntos: en
  #674 se probó el umbral en 2,5 / 3 / 3,5 / 4 px y el caso malo pasaba entre
  3,68 y 3,90 px.
- **Referencia no degenerada.** Si el listón divide por una celda de
  referencia (ΣF₀, M₀), esa celda no puede ser la única juzgada: contra sí
  misma da 1 por construcción. La regla fija un mínimo de celdas juzgadas por
  combinación y dice qué pasa si no se alcanza. En #674, con una sola celda
  `main` salía verde (la regla de la PR #675 exige 2).
- **Grados de libertad ajustados.** Restar g.l. por un parámetro exige
  ajustarlo con esos mismos datos dentro de la prueba. Si el parámetro viene
  fijado de fuera, no se restan sus g.l. En #636, el χ²_forma restaba 2 por
  (k′, Δ) fijados con la Tabla A.1.
- **Forma separada de la amplitud.** Una prueba que dice medir la forma deja
  libre la amplitud (normalización o k′) con los datos que juzga. Si no, lo
  que rechaza es la suma de las dos. En #636, el rechazo solo se confirmó
  como forma al ajustar (k′, Δ) a M13 (`spike_636_amplitud.js`).
- **Signo predicho.** Para cada hipótesis que la historia prueba o propone
  como siguiente, el prerregistro escribe qué signo deja en cada celda del
  patrón observado, antes de ajustar. Una hipótesis con el signo contrario se
  descarta sin ajustarla. En #636, NB2 sube P₀ donde λ es grande, justo
  donde el catálogo sale bajo.
- **Alcance.** Un listón prerregistrado mide solo dentro del alcance de la
  historia. Si la historia deja algo fuera (un rango, un régimen), el
  conjunto sobre el que se juzga también lo deja fuera, por escrito. En
  #634, el sesgo A suspendió por celdas G > 19 que la historia no tocaba.
  Si el alcance deja dos leyes donde un ADR pide una (p. ej. ADR 0007), la
  issue de deuda (`deuda-tecnica`) se abre al escribir el prerregistro, y el
  ADR la cita. En #780 la ley nueva cubrió solo el globular y la deuda (#786)
  no nació hasta el cierre.
- **Controles del mismo régimen.** Los controles comparten con las filas que
  se juzgan el modo de fallo que se teme: tamaño, entorno y tipo de luz. Si no
  pueden compartirlo, el listón no habla de esas filas. En #701, 40 galaxias
  fuera del plano galáctico y de hasta 104″ calibraron PS1 para HII de la Vía
  Láctea. No podían ver la resta de fondo de PS1 ni la nebulosa en el vacío, y
  NGC 2359 salió 5,9 mag más débil.
- **Juez que no supone la constante.** Si se barre una constante de la ley y el
  juez usa esa misma constante, el barrido mueve las dos a la vez o se juzga
  con uno que no la use. Con el juez fijo en el valor elegido, los demás
  valores fallan por construcción. En #856 el barrido del reflejo de la
  pantalla rechazó 0,0025 con un juez fijo en 0,01; con los dos en 0,0025
  cumple 8 de 8 (enmienda del ADR
  `simulador_ocular/docs/adr/0069-preregistro-parche-comprimido-en-el-hueco.md`).
- **Control nulo medido.** La banda nula de un control sale de una corrida
  de ese mismo control, con su fichero en `docs/validacion/`. No vale una
  estimación ni una medida contra otra referencia. En #807 (3), condición 7,
  la nula ≈ 0 ± 0,03 venía de rama frente a árbitro y el control comparaba
  con el lienzo pintado desde el centro: salió de −3,77 a +1,45
  (`pixel_807.txt`).

## Frontend

- **Selectores:** se cachean. En `registro/`, los eventos van por delegación.
- **Bucle de render:** `requestAnimationFrame` en `mapa/` y `simulador_ocular/`. Para repetir trabajo en el tiempo, `requestAnimationFrame` o un `setTimeout` que se reprograma; `setInterval` no entra.
- **APIs astronómicas:** cada respuesta se guarda en una caché en una variable de `window` y se reutiliza antes de volver a pedirla.
- **Tema de WordPress:** en local no está, y cambia la página: no deja partir el texto de los botones (`white-space:nowrap`) y en el móvil quita 70 px por lado. Un cambio de maquetación se mira con el tema puesto (la página de producción con el CSS de la rama inyectado) a 375 y a 1280 px (#865).

## Cifras de un ADR

Cada cifra sale de un fichero versionado (`docs/validacion/`, un test o un
`scripts/spike_*.js`), nunca de `.scratch/`, que está en `.gitignore`. Si
sale de un commit revertido, el ADR da su SHA y la orden exacta, con la ruta
desde la raíz y la redirección al fichero (#624, #636).
