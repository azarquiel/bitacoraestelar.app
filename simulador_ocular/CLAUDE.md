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

## Antes de tocar este módulo
1. Lee `CONTEXT.md` y los ADRs abiertos.
2. Crea un ADR antes de cambios estructurales.
3. Actualiza `docs/adr/README.md` al terminar.
