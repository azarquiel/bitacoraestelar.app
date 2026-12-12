# registro/ — instrucciones del módulo

> Convenciones globales: `../CLAUDE.md`. Aquí solo lo específico.
> En conflicto, prevalece este archivo.

## Qué es este módulo
Formularios (`*-wordpress.html`) para registrar, consultar, editar y borrar
observaciones. El backend es el plugin `resources/plugins/bitacora-registro`.

## Documentación
| Qué buscas | Dónde está |
|---|---|
| Contexto y vocabulario | `CONTEXT.md` |
| Uso y funcionamiento | `README.md` |
| Decisiones | `docs/adr/README.md` (numeración propia del módulo) |

## Convenciones locales
- ADRs en `docs/adr/`, numerados por directorio y citados por ruta (`../docs/CONVENTIONS.md`).
- Al tocar el plugin, sube su `Version:` (ver `../AGENTS.md` § Backend).

## Antes de tocar este módulo
1. Lee `CONTEXT.md` y los ADRs abiertos.
2. Crea un ADR antes de cambios estructurales.
3. Actualiza `docs/adr/README.md` al terminar.
