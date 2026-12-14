@AGENTS.md

# Solo para Claude Code

Lo común a cualquier agente (comandos, arquitectura, PRs) está en `AGENTS.md`, importado arriba.

## Módulos

| Módulo              | Enrutador                                                  |
| ------------------- | ---------------------------------------------------------- |
| `mapa/`             | [`mapa/CLAUDE.md`](mapa/CLAUDE.md)                         |
| `registro/`         | [`registro/CLAUDE.md`](registro/CLAUDE.md)                 |
| `simulador_ocular/` | [`simulador_ocular/CLAUDE.md`](simulador_ocular/CLAUDE.md) |

Índice de ADRs de todos los ámbitos: [`docs/INDEX.md`](docs/INDEX.md).

## Estilo de sesión

En este proyecto, usar en cada sesión:

- skill `caveman` en modo **full** (`/caveman full`)
- skill `ponytail` en modo **ultra** (`/ponytail ultra`)

`i-have-adhd` no se lista: su plugin la inyecta solo en cada arranque.

## Worktrees

En un worktree aislado, una llamada que contiene `git` no lleva nada más: ni otra orden (`cd`, `grep`, `shasum`…), ni `;`, `&&`, tuberías, bucles o `$(...)`. El guardián rechaza la llamada entera («too complex to verify»). Forma segura: `git -C <ruta-del-worktree> <suborden>`, sola. Lo demás va en otra llamada, sin `git`.

## LSP

- Antes de renombrar o cambiar parámetros en código compartido: `findReferences`.
- Tras editar `.js`, `.php`, `.html` o `.py`: mira los diagnósticos del fichero editado. Un error nuevo se arregla; los previos no son tuyos.
- JS va con `checkJs: false`: con `true` salen ~5800 errores (sobre todo `window.X` y `require`). Para tipar un fichero, añádele `// @ts-check` y déjalo limpio.

## Ejecución de scripts y pruebas rápidas (Node/Bash)

- Para pruebas o diagnósticos cortos en Node.js, ejecuta el código directamente con `node -e "..."` o heredoc (`node <<'EOF'`) en lugar de escribir archivos temporales en disco.
- Si es imprescindible crear un archivo temporal para probar algo, créalo dentro de una carpeta temporal del proyecto actual (por ejemplo `./.tmp/`) y elimínalo al terminar; nunca escribas en `~/.claude/jobs` ni en rutas fuera del directorio de trabajo.

## Uso de Graphify (Prioridad Máxima)

**REGLA**: Antes de usar `grep`, `find`, `ls` o leer archivos individuales para entender la arquitectura, el impacto de un cambio o las dependencias, **DEBES** usar primero las herramientas de Graphify.

1. **Consulta inicial obligatoria**: Para cualquier pregunta sobre la estructura del código, empieza llamando a `list_repositories` o `query_graph` en Graphify.
2. **Navegación basada en el grafo**: Si Graphify devuelve una lista de nodos y rutas, usa esa información para decidir qué archivos leer. No leas archivos al azar.
3. **Verificación**: Si Graphify no responde o los resultados no son concluyentes, entonces y solo entonces, puedes recurrir a la búsqueda de texto tradicional (`grep`).

Una pregunta de código va primero al grafo y luego a `grep`/`Read`: `graphify def|callers|callees|importers|tests|outline NOMBRE` para dar con un `fichero:línea`; `graphify query "<pregunta>"` para ver qué ficheros toca una funcionalidad; `graphify section "<título>"` para leer un apartado de un .md. Tras editar código: `graphify update .` (solo AST, sin coste). Los hooks que lo recuerdan van en `.claude/settings.local.json`, nunca en `settings.json`: llevan la ruta local del binario. Instalación en un clon nuevo: `docs/agents/graphify.md`.
