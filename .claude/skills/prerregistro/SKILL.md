---
name: prerregistro
description: Prerregistro de un ADR, nuevo o enmienda, revisado por un subagente limpio antes de correr nada. Usar al escribir o cambiar una regla, un listón, un umbral o un caso malo, dentro o fuera de /burn.
---

# prerregistro

Va antes del primer ajuste o corrida de lo prerregistrado. Una enmienda (umbral nuevo, referencia nueva, celdas fuera del juicio) es un prerregistro y sigue los mismos pasos, aunque llegue después de un rojo.

1. Número del ADR: `git fetch` y toma el siguiente libre de `origin/main` (el índice `docs/adr/README.md` lo dice). Otra rama puede haberlo cogido: `scripts/test_adr_citas.js` falla si se repite. Escribe el prerregistro en su ADR y haz un commit solo con él.
2. Lanza un subagente revisor con contexto limpio. Recibe el commit (`git show <sha>`), el ticket y `CODING_STANDARDS.md` § Prerregistros. Su tarea: contestar cada punto de esa sección con la cifra o la celda que lo demuestra, o marcarlo como hueco.
3. Cierra cada hueco en el prerregistro, con un commit nuevo, antes de correr nada. Si el hueco cambia la regla, el subagente revisa otra vez.
4. Anota en el ADR qué SHA se revisó y qué huecos se cerraron.

Listo cuando todos los puntos de la sección tienen respuesta y ninguno queda como hueco. Un umbral elegido después de ver datos se declara post-hoc en el ADR; aceptarlo es decisión del dueño, no del revisor.
