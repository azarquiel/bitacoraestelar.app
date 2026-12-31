# Context Map — Bitácora Estelar

Repo multi-contexto. Lee solo el CONTEXT.md del contexto que tocas, más este raíz si el término no está allí.

## Contextos

- **Sistema (raíz)** → `CONTEXT.md`
  Términos compartidos por varios contextos: modelo de color Gaia, equipo del observador, resolvedor de objeto por nombre. Decisiones sistema-wide (formato OAL, dominio `bitacoraestelar.app`) en `docs/adr/` (hoy: ADR 0032, el equipo se comparte por flota entera, que cruza flota y registro).

- **Registro** (`registro/`) → `registro/CONTEXT.md`
  Observación → entrada → imagen, base, viaje interestelar, astrometría de la sesión, cielo (SQM/IR).

- **Mapa** (`mapa/`) → `mapa/CONTEXT.md`
  Objeto del mapa, clasificación (`tipo`+color), distancia al Sol, ruta de un viaje, vecindario solar.

- **Simulador óptico** (`simulador_ocular/`) → `simulador_ocular/CONTEXT.md`
  Cadena fotométrica, modelo de cúmulos (crowding, SBF), cadena de la placa, capa de imagen difusa y su textura DSO, adquisición y caché de Gaia/PS1/DSS, escala del dibujo, pares dobles. Decisiones propias en `simulador_ocular/docs/adr/`.

- **Backend WordPress** (`resources/plugins/bitacora-registro/`) — sin CONTEXT.md propio: implementa las reglas de Registro y Mapa (tablas `{prefix}bitacora*`, API `/wp-json/bitacora/v1/*`); su vocabulario ya vive en esos dos ficheros.

## Glosario compartido

Un término lo define el CONTEXT.md del contexto que lo POSEE; los demás lo enlazan con `[[nombre]]` sin redefinirlo. Si un término se usa en 2+ contextos sin dueño claro (p. ej. modelo de color Gaia), vive en el `CONTEXT.md` raíz.

## ADRs

`docs/adr/` en raíz es para decisiones de sistema (cruzan contexto). Decisiones de un solo contexto viven en `<contexto>/docs/adr/`: `simulador_ocular/docs/adr/`, con las de fotometría, modelo de cúmulos, adquisición de Gaia y textura DSO (numeración con tres pares repetidos, 0015, 0018 y 0030: cítalos por ruta, no solo por número; índice por temas en `simulador_ocular/docs/adr/README.md`); `registro/docs/adr/`, con las del puente OAL (dónde vive el cielo, identidad de una observación, quién escribe el dialecto, qué papel tiene un LLM); y `mapa/docs/adr/`, con las de las campañas de observación, la clasificación por OpenNGC y los datos públicos como fichero. Antes de decidir algo en un contexto, revisa sus ADRs; si tu cambio contradice uno, dilo explícito en vez de pisarlo en silencio.
