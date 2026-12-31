Analiza los archivos modificados recientemente en el repositorio (revisa `git status` y `git diff --name-only`).

Para cada archivo en JavaScript, PHP, HTML o Python:
1. Usa los diagnósticos LSP que aparecen tras editar y la herramienta LSP (`findReferences`, `goToDefinition`) para detectar errores de sintaxis, tipos incompatibles, variables o importaciones sin usar y llamadas a funciones obsoletas.
2. Verifica que los cambios en PHP no rompan contratos o respuestas consumidas por el frontend en JavaScript.
3. Si encuentras problemas, aplica las correcciones directamente y vuelve a consultar los diagnósticos LSP hasta dejar el archivo limpio.
4. Al finalizar, entrega un resumen breve con los archivos auditados y los fallos corregidos.
