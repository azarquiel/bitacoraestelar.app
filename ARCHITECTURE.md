# Arquitectura — Bitácora Estelar

Vista de conjunto del sistema. El detalle de cada parte vive en su módulo
(`registro/`, `mapa/`, `simulador_ocular/`) y el vocabulario del dominio en
[`CONTEXT-MAP.md`](CONTEXT-MAP.md).

## Visión general

Una web WordPress ([bitacoraestelar.app](https://bitacoraestelar.app)) aloja
tres aplicaciones de JavaScript nativo y un plugin PHP que les da datos:

```mermaid
flowchart LR
    subgraph Navegador
        R[Registro<br/>registro/]
        M[Mapa<br/>mapa/]
        S[Simulador de ocular<br/>simulador_ocular/]
        C[Compartidos<br/>resources/js/]
    end

    subgraph Servidor["Servidor (WordPress + PHP)"]
        P[Plugin bitacora-registro<br/>/wp-json/bitacora/v1/*]
        DB[(MySQL<br/>tablas bitacora_*)]
        X[Proxies con caché<br/>gaia · ps1 · dss]
    end

    subgraph Externos["Servicios astronómicos"]
        SIMBAD & VizieR & NED & OAC[Open Astronomy Catalog]
        GAIA[Gaia ARI / AIP / ESA / GAVO / CDS]
        PS1[Pan-STARRS] & DSS
    end

    R --> P
    M --> P
    S --> X
    S --> P
    R & M & S --> C
    P --> DB
    P --> SIMBAD & VizieR & NED & OAC
    X --> GAIA & PS1 & DSS
```

## Piezas

### Frontend (`mapa/`, `registro/`, `simulador_ocular/`, `resources/js/`)

- **Sin build:** HTML + JS nativo, sin `npm` ni dependencias. Lo que hay en el
  repo es lo que se sirve.
- **Módulos en `window`:** cada fichero expone un global (`window.BitacoraGaiaColor`,
  `window.BitacoraGaiaRender`…). El orden de carga lo dan las etiquetas `<script>`.
- **Integración en WordPress:** los fragmentos `*-wordpress.html` se pegan en
  bloques HTML de páginas; los `.js` y `.css` se suben por FTP a
  `wp-content/uploads/bitacora/`.
- **Código compartido** (`resources/js/`): modelo de color Gaia
  (`bitacora-gaia-color.js`), render de estrellas (`bitacora-gaia-render.js`),
  astrometría (`bitacora-astro.js`), equipo (`bitacora-equipo.js`), cúmulos y PS1.
  Fuente única: el mapa y el simulador pintan la misma estrella con el mismo color.

| Aplicación | Entrada | Qué hace |
|---|---|---|
| Registro | `registro/*-wordpress.html` + `registro/resources/js/` | Formularios de observación, flota (telescopios, oculares), bases, viajes, import/export OAL |
| Mapa | `mapa/mapa.html` + `mapa/js/via-lactea-*.js` | Vía Láctea con los objetos observados; escena 3D del vecindario solar y atlas del Grupo Local |
| Simulador | `simulador_ocular/ocular-wordpress.html` + `simulador_ocular/resources/js/` | Campo visto por un telescopio y ocular concretos, con Gaia, PS1/DSS y catálogos locales |

Reglas de frontend (selectores, bucle de render, caché de APIs):
[`CODING_STANDARDS.md`](CODING_STANDARDS.md).

### Backend (`resources/plugins/bitacora-registro/`)

Plugin de WordPress. `bitacora-registro.php` define esquema, rutas REST y
manejadores; carga el resto con `require_once`:

| Fichero | Responsabilidad |
|---|---|
| `bitacora-registro.php` | Esquema, migraciones, rutas REST, validación |
| `bitacora-catalogos.php` | Consultas a SIMBAD, Gaia, VizieR, OAC y NED (caché 30 días) |
| `bitacora-distancia.php` | Regla pura de distancia al Sol (escalera de fuentes) |
| `bitacora-oal.php` | Importación/exportación Open Astronomy Log |
| `bitacora-viaje.php` | Viajes (salidas de observación) y tripulación |
| `bitacora-equipo-prestado.php` | Regla pura: si una pieza de equipo de una observación es prestada |
| `bitacora-ficha-docx.php` | Ficha de observación en Word |
| `bitacora-slug.php` | Regla única nombre de objeto → slug (`NGC 6826` → `ngc6826`) |
| `bitacora-admin.php` | Panel de administración y semillas (`datos/*.json`) |

Si falta uno al desplegar, el plugin entero cae con un error fatal.

**Versión y migraciones:** la cabecera `Version:` de `bitacora-registro.php` es la
única fuente. Al cambiar, `bitacora_comprobar_version()` (en `plugins_loaded`)
crea las columnas y tablas nuevas. Sin subir la versión, el esquema de producción
no cambia.

### API REST (`/wp-json/bitacora/v1/`)

| Grupo | Rutas |
|---|---|
| Observaciones | `/observaciones`, `/observaciones/{id}`, `…/restaurar`, `…/ficha`, `…/ficha-datos` |
| Objetos del mapa | `/objetos`, `/resolver`, `/coordenadas`, `/datos.js`, `/sesion.js` |
| Observadores | `/observadores`, `/observadores/{clave}/episodios` |
| Equipo | `/equipo`, `/equipo/catalogo`, `/equipo/{telescopio\|ocular\|auxiliar}[/{id}]`, `/equipo/compartir` |
| Bases | `/bases`, `/bases/{id}`, `…/salud`, `…/compartir` |
| Viajes | `/viajes`, `/viajes/{id}`, `/viajes/de-la-noche`, `…/tripulacion` |
| OAL | `/importar-oal`, `/estado-oal`, `/estado-oal-de` |

`/objetos`, `/datos.js`, `/sesion.js`, `/resolver` y `/coordenadas` son públicos; lo que escribe exige sesión de
WordPress y solo el dueño (`usuario_id`) edita o borra.

### Base de datos

Tablas propias en MySQL, con prefijo de WordPress (`{prefix}`), sin usar
`wp_posts` ni metadatos: los datos son SQL estándar y portables.

| Tabla | Contenido |
|---|---|
| `bitacora_observaciones` | Una observación = un objeto mirado por alguien en un momento |
| `bitacora_entradas` | Lo visto a un aumento (ocular, campo, descripción) |
| `bitacora_imagenes` | Bocetos e imágenes de cada entrada |
| `bitacora_fichas` | Datos de ficha (astrometría) |
| `bitacora_objetos` | Objetos pintados en el mapa (coordenadas, distancia, tipo, color) |
| `bitacora_observadores` | Catálogo de observadores |
| `bitacora_telescopios`, `bitacora_oculares`, `bitacora_auxiliares` | Flota de cada usuario |
| `bitacora_equipo_compartido` | Flota compartida con otros usuarios |
| `bitacora_bases`, `bitacora_base_compartida` | Lugares de observación |
| `bitacora_viajes`, `bitacora_viaje_tripulacion` | Salidas de observación y quién fue |

Jerarquía: **observación → entrada → imagen**. Lo común a una noche (lugar,
cielo, crónica) vive en el viaje. Borrar marca `borrada_en` (papelera), no
elimina la fila. Detalle: [`registro/CONTEXT.md`](registro/CONTEXT.md).

### Proxies de datos (`simulador_ocular/*.php`)

Scripts PHP sueltos, fuera del plugin, que esquivan CORS y descargan a los
servicios públicos con caché LRU en disco (`bitacora-cache-lru.php`):

- `gaia_proxy.php` — Gaia con failover: DR4 en ARI, AIP, ESA y GAVO (credenciales de ESA en
  `esa_gaia.ini`, fuera de la raíz web), DR3 en CDS.
- `ps1-proxy.php` — parche FITS de Pan-STARRS (ps1cutouts, STScI) para galaxias.
- `dss-proxy.php` — placas del Digitized Sky Survey.

### Datos generados (`scripts/gen_*.py`)

Los catálogos del simulador (`*-datos.js`: globulares de Harris, estrellas de
carbono, dobles, brillantes de Hipparcos, texturas DSO…) se generan offline con
un script Python por catálogo y se versionan ya generados. No hay generador
global.

## Flujos principales

**Registrar una observación.** El formulario envía `POST /observaciones`;
`bitacora_validar_datos` comprueba los campos; el servidor deduce el viaje de la
noche y llama a `bitacora_asegurar_objeto_mapa()`, que resuelve el objeto en
SIMBAD y su distancia por la escalera de fuentes. Si no hay distancia, la
observación se guarda igual y el formulario la pide a mano.

**Ver el mapa.** `mapa.html` carga `datos-publico.php` (los datos del visor, un fichero que el plugin rehace al escribir: `mapa/docs/adr/0003-los-datos-publicos-son-un-fichero.md`) y `/sesion.js` (quién mira)
y coloca cada objeto por sus coordenadas galácticas y su distancia. El buscador
usa `/resolver` para objetos que aún no están en el mapa.

**Simular un ocular.** El simulador pide estrellas a `gaia_proxy.php` (con caché
en disco), añade las brillantes que Gaia satura desde un catálogo local y, para
objetos extensos, la imagen de `ps1-proxy.php` o `dss-proxy.php`. La fotometría y
el tamaño de cada estrella dependen de apertura, aumento, campo y cielo.

**Ida y vuelta OAL.** Exportar → editar en otra herramienta → `POST /importar-oal`.
La clave `oal_id` (usuario + noche + objeto) evita duplicados al reimportar.

## Pruebas y CI

- Tests como scripts sueltos (`scripts/test_*.js`, `scripts/test_*.php`): cada uno
  sale con 0 si pasa. Sin framework.
- `node scripts/bateria.js --rapida` corre los de Node; los rojos conocidos se
  listan en `ESPERADOS` con su issue.
- GitHub Actions (`.github/workflows/`): `tests.yml` (PHP y Node en cada PR),
  `bateria-completa.yml` (semanal sobre `main`, incluye los lentos), `plantilla-pr.yml` (cuerpo de PR).

## Decisiones

Las decisiones de arquitectura se registran como ADR:

- Sistema: [`docs/adr/`](docs/adr/)
- Por módulo: `registro/docs/adr/`, `mapa/docs/adr/`, `simulador_ocular/docs/adr/`
- Índice global: [`docs/INDEX.md`](docs/INDEX.md)
