# simulador_ocular/ — instrucciones del módulo

> Convenciones globales: `../CLAUDE.md`. Aquí solo lo específico.
> En conflicto, prevalece este archivo.

## Qué es este módulo
Simula cómo se ve un objeto por un telescopio y un ocular concretos: campo,
brillo y color de las estrellas (Gaia). Funciona en el navegador, sin sesión.

## Documentación
| Qué buscas | Dónde está |
|---|---|
| Contexto y vocabulario | `CONTEXT.md` |
| Uso y funcionamiento | `README.md` |
| Decisiones | `docs/adr/README.md` (numeración propia; hay números repetidos) |
| Notas | `docs/notas/` |
| Especificaciones | `docs/especificaciones/` |
| Experimentos, iteraciones y validación | `docs/experimentos/`, `docs/iteraciones/`, `docs/validacion/` |
| Referencias bibliográficas | `docs/referencias/` |

## Convenciones locales
- ADRs en `docs/adr/`, numerados por directorio y citados por ruta (`../docs/CONVENTIONS.md`).
- Prerregistros: skill `prerregistro` y reglas en `../CODING_STANDARDS.md`.
- PS1 (stacks 3π) resta el fondo a escala de ~150–200″ (Waters+2020, §3.7): sirve para la forma de objetos más pequeños, pero no para el brillo absoluto de una nebulosa o galaxia extensa, que pierde el borde (#701, `docs/notas/brillo-visual-hii-sin-magnitud.md`).

## Antes de tocar este módulo
1. Lee `CONTEXT.md` y los ADRs abiertos.
2. Crea un ADR antes de cambios estructurales.
3. Actualiza `docs/adr/README.md` al terminar.
