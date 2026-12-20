# Convenciones de documentación

Recoge cómo se escriben y ordenan los ADRs en este repo. Las reglas de código y
de prerregistro están en [`CODING_STANDARDS.md`](../CODING_STANDARDS.md); los
comandos y las PRs, en [`AGENTS.md`](../AGENTS.md).

## Proyecto

- Raíz de artefactos: `docs/` (lo marca el fichero `.docflow` de la raíz).
- Profundidad de la evaluación: express (retrofit con docflow, 2026-12-12).
- Idioma: castellano en todo (ADRs, commits, PRs).

## Ámbitos de los ADRs

- **Globales**, las decisiones que cruzan contextos: `docs/adr/`.
- **De módulo**: `<modulo>/docs/adr/` en `mapa/`, `registro/` y `simulador_ocular/`.
- Cada ámbito tiene su índice: [`docs/INDEX.md`](INDEX.md) para los globales,
  con enlaces a `<modulo>/docs/adr/README.md`. Al añadir o cambiar el estado de
  un ADR, actualiza el índice de su ámbito en el mismo commit.

## Nombre y numeración

- Fichero: `NNNN-slug-en-kebab.md`, con cuatro dígitos.
- La numeración es propia de cada directorio: `mapa/docs/adr/0001-…` y
  `registro/docs/adr/0001-…` son decisiones distintas. **Cita por ruta, no solo
  por número.**
- No se renumera nada. Los huecos y los números repetidos que ya existen (en el
  simulador, 0015, 0018 y 0030) se quedan como están; el índice los aclara.
  Uno nuevo lo para `scripts/test_adr_numeracion.js`: si otra rama cogió tu
  número antes de fusionar, toma el siguiente libre en tu rama.
- Una rama cuyo ADR cita SHAs revisados (prerregistro) se pone al día con
  `git merge origin/main`, no con rebase: el rebase reescribe esos SHA y deja
  la cita rota. Si la rama ya lleva fusionada otra PR que entró en main
  aplastada, `git rebase --onto origin/main <commit-de-esa-fusión>` evita
  repetir sus commits.
- Una subcarpeta `NNNN-tema/` junto al ADR guarda su prerregistro, sus informes
  y su veredicto.

## Forma de un ADR

- Título: `# NNNN · Frase que enuncia la decisión`.
- Cabecera: `Fecha: AAAA-MM-DD` y `Estado: <estado>`.
- Secciones: `## Contexto` y `## Decisión`, con las alternativas descartadas y
  el motivo de cada una. La definición de los términos va en el `CONTEXT.md` del
  módulo; el ADR guarda solo la razón.
- Estados en uso: `propuesto`, `aceptado`, `prerregistro`, `medido`,
  `ejecutado`, `cerrado`, `derogado`, y `enmendado por <ruta>` cuando otro ADR
  lo corrige. Un ADR no se amplía: se enmienda o se sustituye con otro.
- Las cifras y los prerregistros siguen [`CODING_STANDARDS.md`](../CODING_STANDARDS.md).

## Git

- Conventional Commits en castellano, con el número de issue: `docs(adr): … (#NNN)`.
- Integración por PR contra `main`, que está protegida; el cuerpo, con la
  plantilla de `.github/pull_request_template.md`.
- Puerta de verificación: `node scripts/bateria.js --rapida` (la que corre CI).
- Commits sin firmar; los de agente llevan `Co-Authored-By`.
- Un ADR es interno: su número y su título no aparecen en textos que vea el usuario.
