Fecha: 2026-12-31
Estado: aceptado; enmendado por [ADR 0074](0074-preregistro-el-centro-de-una-galaxia-va-en-su-nucleo.md) y [ADR 0077](0077-preregistro-el-centro-de-una-galaxia-tambien-puede-venir-de-icrf2.md) (#924): de los centros a más de 4″ del núcleo, diez se corrigen en los datos
Enmienda a: [ADR 0037](0037-el-anclaje-se-mide-en-la-apertura-del-objeto.md) (en galaxias, la suma que fija `k` ya no cuenta las estrellas que se quedan)
Ticket #915. Toca producción: `resources/js/bitacora-ps1.js`.

# 0073 · La luz de una galaxia se ancla sin contar las estrellas que se quedan en la foto

## Contexto

`ps1AnclarACatalogo` multiplica la foto de PS1 por una escala `k` para que su luz sume la magnitud V del catálogo.
`ps1QuitarEstrellas` deja en la foto las estrellas que el equipo ve y que caen dentro de la isofota de 25 mag/″² de la
galaxia. Su luz entraba en la suma, `k` salía baja y la galaxia perdía brillo, el mismo factor en todos los píxeles.
La escala de la mezcla con el perfil (`ps1EscalaMezcla`) contaba las mismas estrellas y repetía el error.

## Decisión

**La luz que se reparte es la de la galaxia sola.** Las sumas del anclaje (la del parche y la de la apertura del [0037](0037-el-anclaje-se-mide-en-la-apertura-del-objeto.md)) y
la escala de la mezcla se miden en una copia de la foto sin las estrellas que se quedan (`ps1FotoSinEstrellas`). La foto
que se pinta es la de siempre, con sus estrellas, multiplicada por la `k` nueva.

- **Solo cambia la escala.** Cielo, σ, suelo, corte y huecos salen de la misma foto que antes.
- **La copia se rellena como se rellena una estrella quitada:** por isofotas de la propia galaxia. Donde no hay
  isofota que copiar (la estrella tapa el núcleo), se pone el perfil del catálogo ajustado a lo que sí se ve.
- **El relleno nunca pasa de la foto.** En cada píxel la foto trae la galaxia y la estrella juntas, así que la galaxia
  sola no puede tener más luz que las dos. Sin este tope, un bulbo que el catálogo da y la foto no enseña metía luz
  inventada en la suma y apagaba la galaxia (NGC 536).
- **Un solo veredicto** sobre qué estrella se queda, `ps1SeConserva`, para el borrado, la capa de estrellas y el anclaje
  ([0070](0070-preregistro-el-centro-de-una-galaxia-no-se-borra.md)). La fuente de Gaia a 4″ o
  menos del centro del catálogo se tiene por núcleo: su luz es de la galaxia y sigue contando.
- **Solo galaxias.** Las nebulosas (`clase`) no cambian ni un píxel: su nivel está calibrado aparte ([0056](0056-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md)).

### Alternativas descartadas

- **Restar el flujo que da la G de Gaia.** PS1 satura las estrellas brillantes: en la foto hay menos luz que la de su G,
  y restar la de Gaia quitaría luz a la galaxia. La columna «frente a su G» de la medida lo enseña.
- **No contar los píxeles de la estrella, sin rellenar.** Pierde la luz de la galaxia que hay detrás; cuando la máscara
  tapa el núcleo es la mayor parte.
- **Rellenar todo con el perfil del catálogo.** La foto conoce mejor la forma que el perfil; este entra solo donde ella
  no llega.

## Lo medido

Cifras de `simulador_ocular/docs/validacion/anclaje_sin_estrellas_915.txt` (`scripts/spike_915_catalogo.js`, estrellas de
Gaia DR4, cielo de 21,5) y de `scripts/test_anclaje_estrellas.js`.

- **Con una galaxia sintética de brillo conocido**, la luz sin la estrella queda a un 1 % de la del catálogo, y a un
  3,5 % cuando la estrella tapa el núcleo. Antes perdía entre el 42 y el 94 %: el test imprime las dos cifras.
- **Las ocho del ticket recuperan lo que perdían:** lo de antes por lo de ahora da entre 0,98 y 1,05.
- **No eran ocho.** Con 300 mm 120x cambian 1029 de las 3877 galaxias con foto (mediana ×1,28; 196 al menos ×2) y con
  80 mm 30x, 203 (mediana ×1,84). La mayor es ESO 548- 81, ×16,0, con el 62,9 % de su luz tapada por estrellas: es la
  cifra que más depende del relleno.
- **Catorce cambian sin tener estrella en su isofota**, por una que se queda en la de una galaxia vecina del mismo campo.

## Consecuencias

- **El brillo de una galaxia casi no depende ya del equipo.** Antes, a más abertura, más estrellas dentro de la suma y
  galaxia más tenue.
- **La estrella que se queda sube con la misma `k`** que la galaxia, porque la foto tiene una sola escala. No sale con el
  brillo de su G: la mediana sale a +0,43 mag con 80 mm y a −0,10 con 300 mm, y con 300 mm
  155 galaxias la dan a más de 1 mag. Corregirlo pide pintarla en la capa de estrellas, y qué estrellas se quedan en la foto
  está fuera de este ticket.
- **Un núcleo a más de 4″ del centro del catálogo se toma por estrella**, y la galaxia sale con luz de más si el equipo
  lo alcanza. Pasa en al menos doce con 300 mm 120x (con más apertura, sin medir), por el centro del RC3: UGC 6132 ×5,1,
  NGC 5548 ×2,2, NGC 4151 y A 0738+49 ×1,9, donde tocaba ×1. Con 80 mm no sobra luz en ninguna, pero el núcleo se borra
  de la foto, como ya pasaba antes de este ADR. Se quita corrigiendo esos centros en los datos, como hizo el #867 con los
  redondeados, no con otro radio: a esa distancia también hay estrellas de verdad. Va en el #924, que suma NGC 4026 y
  NGC 2470 (ADR 0070).
- **Un nudo o una región HII** que Gaia dé como fuente también sale de la suma: el veredicto no distingue.
- **Si la magnitud del catálogo ya incluía la estrella**, la galaxia sale más brillante de lo que es. El catálogo no lo
  dice, y no se corrige.
- El golden de difusos se recaptura (R8). Se monta sin límite de magnitud, así que enseña el caso peor.
