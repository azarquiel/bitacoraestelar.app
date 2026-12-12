# Bitácora Estelar

Cuaderno de observación astronómica visual en la web: registra lo que ves por el
ocular, sitúalo en un mapa de la Vía Láctea y simula antes cómo se verá con tu
equipo.

**En producción:** [bitacoraestelar.app](https://bitacoraestelar.app)

## Qué hace

- **Registro** — guarda cada observación (objeto, observador, telescopio, fecha,
  lugar) con sus entradas por aumento y sus bocetos. La altura y el azimut del
  objeto, del Sol y de la Luna se calculan solos. Importa y exporta en
  Open Astronomy Log (OAL, XML).
  → [`registro/README.md`](registro/README.md)
- **Mapa** — pinta cada objeto observado en su posición física real sobre la Vía
  Láctea, con zoom continuo del vecindario solar (3D) al Grupo Local. Las
  distancias salen de SIMBAD, VizieR, Open Astronomy Catalog y NED.
  → [`mapa/README.md`](mapa/README.md)
- **Simulador de ocular** — reproduce el campo de un objeto a través de un
  telescopio y ocular concretos: brillo, tamaño y color de las estrellas a partir
  de Gaia DR3, más imagen difusa de PS1/DSS para galaxias y nebulosas.
  → [`simulador_ocular/README.md`](simulador_ocular/README.md)

## Arquitectura

| Pieza | Tecnología | Dónde |
|---|---|---|
| Frontend | HTML + JavaScript nativo, sin bundler ni dependencias | `mapa/`, `registro/`, `simulador_ocular/`, `resources/` |
| Backend | Plugin de WordPress en PHP, API REST `/wp-json/bitacora/v1/*` | `resources/plugins/bitacora-registro/` |
| Base de datos | Tablas propias en MySQL (`{prefix}bitacora*`) vía `$wpdb` | — |
| Proxies de datos | PHP con caché: Gaia, PS1, DSS | `simulador_ocular/*.php` |
| Generadores de datos | Python, un script por catálogo | `scripts/gen_*.py` |

Los fragmentos `*-wordpress.html` se pegan en bloques HTML de WordPress; los JS y
CSS se suben por FTP. Mapa de contextos y vocabulario del dominio:
[`CONTEXT-MAP.md`](CONTEXT-MAP.md).

## Datos públicos

Sin sesión se pueden consultar:

```
https://bitacoraestelar.app/wp-json/bitacora/v1/objetos          # catálogo del mapa
https://bitacoraestelar.app/wp-json/bitacora/v1/resolver?q=M42   # resolver un objeto por nombre
```

## Desarrollo

Requisitos: Node.js, PHP 8.5 y Python 3 (solo para regenerar catálogos).

```bash
# Hook de pre-commit (sintaxis de JS, PHP y Python), una vez por clon
git config core.hooksPath .githooks

# Tests de frontend (lo que corre CI)
node scripts/bateria.js --rapida

# Tests de backend
for f in scripts/test_*.php; do php "$f" || echo "FALLA $f"; done
```

Cada `scripts/test_*` es un script suelto que sale con 0 si pasa; no hay
framework de tests.

## Documentación

- [`ARCHITECTURE.md`](ARCHITECTURE.md) — piezas del sistema, API, base de datos y flujos
- [`DATABASE_SCHEMA.md`](DATABASE_SCHEMA.md) — tablas, columnas e índices
- [`AGENTS.md`](AGENTS.md) — comandos, arquitectura y normas de PR
- [`CODING_STANDARDS.md`](CODING_STANDARDS.md) — estilo de código
- [`docs/INDEX.md`](docs/INDEX.md) — índice de decisiones de arquitectura (ADR)

## Contribuir

Issues y PRs en [GitHub](https://github.com/azarquiel/bitacoraestelar.app/issues).
Toda PR usa la plantilla de [`.github/pull_request_template.md`](.github/pull_request_template.md).

## Licencia

[GPL-3.0](LICENSE)
