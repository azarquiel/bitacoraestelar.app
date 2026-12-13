# graphify en un clon nuevo

El grafo (`graphify-out/`), los hooks de Claude y los hooks de git son locales: no viajan con el repo. Sin ellos no se rompe nada; la regla de `CLAUDE.md` solo se aplica si existe `graphify-out/graph.json`.

Desde la raíz del repo, en una terminal normal (no en un worktree de Claude):

1. Instala graphify y comprueba con `which graphify`.
2. Construye el grafo: `/graphify` en Claude Code (solo AST, sin coste).
3. Hooks de Claude:
   ```
   graphify claude install
   ```
   Copia el bloque `hooks` que añadió a `.claude/settings.json` (lleva la ruta local del binario) a `.claude/settings.local.json`, y luego:
   ```
   git checkout -- .claude/settings.json CLAUDE.md
   rm .claude/settings.json.graphify-bak
   ```
4. Hooks de git (`core.hooksPath` apunta a `.githooks/`, que está versionado):
   ```
   graphify hook install
   printf '.githooks/post-*\n' >> .git/info/exclude
   rm .gitattributes
   ```
   `.gitattributes` solo trae un driver de merge para `graph.json`, que aquí no se versiona.

Comprobación: `git status --short` no muestra nada de `.claude/`, `.githooks/` ni `.gitattributes`.
