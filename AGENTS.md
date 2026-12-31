# Bitácora Estelar — instrucciones para cualquier agente

Este fichero lo lee cualquier agente (Claude Code lo importa desde `CLAUDE.md`).
Lo específico de Claude va en `CLAUDE.md`.

## Comandos

- Tests Frontend (Node 26, la versión que usa CI; con una sin `--allow-net`, `--rapida` no arranca): `node scripts/bateria.js --rapida` (lo que corre CI); `node scripts/bateria.js` incluye los lentos; `--rapida` cierra la red: un test que necesite una imagen o una respuesta la lee de `scripts/fixtures/`; un test suelto: `node scripts/test_<nombre>.js`.
- Tests Backend (PHP): `for f in scripts/test_*.php; do php "$f" || echo "FALLA $f"; done`; sintaxis con `php -l`.
- Hook de pre-commit (sintaxis de lo preparado: JS, PHP, Python; citas de un ADR preparado): `.githooks/pre-commit`; se activa una vez por clon con `git config core.hooksPath .githooks`.
- Datos (Python): un generador por catálogo, `python3 scripts/gen_<catálogo>.py`. No hay generador global.
- Rojos conocidos: `ESPERADOS` en `scripts/bateria.js`, cada uno con su issue. `main` tiene que estar en verde salvo esos. Un rojo nuevo se arregla o se registra ahí con ticket; nunca se ignora. Nunca `gh pr merge --admin` ni push directo a `main` para saltarse un check: `main` está protegida y esos dos atajos son los únicos que la esquivan.

- Prerregistros y cifras de un ADR, al escribirlos o revisarlos: reglas en `CODING_STANDARDS.md` (caso malo, potencia, grados de libertad, forma frente a amplitud, signo predicho, alcance, origen de cada cifra).

## Arquitectura y estilo

### Backend (WordPress & PHP)
- Ubicación: el plugin WordPress vive en `resources/plugins/bitacora-registro`; los proxys PHP del simulador, en `simulador_ocular/*.php`; `mapa/datos-publico.php` sirve los datos públicos del mapa sin WordPress y se sube a `/wp-content/uploads/bitacora/` (`mapa/docs/adr/0003-los-datos-publicos-son-un-fichero.md`).
- Base de Datos: nombres de tabla vía `bitacora_nombre_tabla*()` y `bitacora_equipo_tabla()` en el plugin. Usa `$wpdb`. Prefijo de tablas en producción: `dgrh_` (`dgrh_bitacora_observaciones`, `dgrh_bitacora_entradas`...). Base de datos: `mdgboybv_yfbj1`.
- API: Endpoints REST bajo el namespace `/wp-json/bitacora/v1/*`.
- Producción: El dominio base es `bitacoraestelar.app`.
- **Versión del plugin**: al modificar el plugin, sube el número en la cabecera `Version:` de `bitacora-registro.php`. Es el único sitio: la constante `BITACORA_VERSION` se lee de ahí (`get_file_data`) y es la que dispara la migración automática de esquema (`bitacora_comprobar_version()` en `plugins_loaded`). Sin subirla, las columnas/tablas nuevas no se crean en producción y las peticiones que las usan fallan con 500.
- **Ficheros del plugin**: `bitacora-registro.php` (esquema, rutas REST y manejadores) carga el resto con `require_once`: `bitacora-catalogos.php` (SIMBAD, Gaia, VizieR, OAC, NED), `bitacora-ficha-docx.php`, `bitacora-admin.php` (escritorio y semillas), `bitacora-oal.php`, `bitacora-viaje.php`, `bitacora-distancia.php`, `bitacora-slug.php`, `bitacora-equipo-prestado.php`. Al desplegar se suben TODOS: si falta uno, el plugin entero cae con un fatal.

### Frontend (Vanilla Web)
- Sin Bundlers: No uses `npm`, `webpack`, `vite` ni dependencias externas. Es JS/HTML nativo.
- Estado Global: Módulos expuestos en el objeto `window` (ej: `window.BitacoraGaiaColor`).
- Enrutamiento/Páginas:
  - `mapa/` -> Lógica del mapa celeste.
  - `simulador_ocular/` -> Simulador de óptica.
  - `registro/*-wordpress.html` -> Formularios de registro integrados.

### Integraciones y Datos Externos
- Formato de entrada/salida para observaciones: Open Astronomy Log (OAL) en XML.
- APIs Astronómicas consultadas: SIMBAD, VizieR, Gaia, NED, Open Astronomy Catalog y Pan-STARRS (PS1 para imágenes).
- NED saturado contesta 503 o un 200 con un VOTable `name="Error"`: no se apunta como «sin medida», se repite, por turnos entre objetos. Si repite siempre `Unknown error`, puede que el objeto no tenga medidas o que el nombre lleve a otra entrada: compruébalo con otro nombre (#886).
- La ESA en modo síncrono (`gea.esac.esa.int/tap-server/tap/sync`) corta en 50.000 filas sin avisar si la petición no lleva `MAXREC`, pida lo que pida el `TOP`: manda siempre `MAXREC` y, si llegan tantas filas como ese número, que falle (#896).
- Límite de PS1 para el brillo de objetos extensos: `simulador_ocular/CLAUDE.md`.
- Credenciales de ESA (cadena DR4 de `simulador_ocular/gaia_proxy.php`): `esa_gaia.ini` con `usuario=` y `clave=`, creado a mano en el servidor fuera de la raíz web (directorio padre de `DOCUMENT_ROOT`, `~/.config/bitacora/` o la ruta de `BITACORA_ESA_INI`). Nunca en el repo ni en la raíz web. Sin él, la cadena va de AIP DR4 (sin cuenta, #726) a GAVO DR4 (#870), sin pasar por ESA.

Reglas de frontend (selectores, bucle de render, caché de APIs): `CODING_STANDARDS.md` § Frontend.

## Pull requests

Toda PR lleva el cuerpo de `.github/pull_request_template.md` completado por quien la abre, sin esperar a que lo rellene una persona:

1. Copia la plantilla y escribe «Qué cambia».
2. En «Conocimiento», marca `[x]` las dos casillas y contesta cada una:
   - **ADR:** si el cambio toma una decisión difícil de revertir, escribe el ADR (ver «Domain docs») y pon su ruta; si no, «no aplica: motivo».
   - **Lección:** si hubo un error que se puede repetir, fíjalo con un test (mejor) o con una línea en este fichero, y pon su ruta; si no, «no aplica: motivo».
3. Comprueba en local: `node scripts/plantilla_pr.js cuerpo.md`.
4. Crea la PR con `gh pr create --body-file cuerpo.md`. Nunca con `--fill`: se salta la plantilla y el job «Plantilla de PR» sale rojo.

## Agent skills

### Issue tracker

Issues live in GitHub Issues (`azarquiel/bitacoraestelar.app`), via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Domain docs

Multi-context: `CONTEXT-MAP.md` at the repo root points to one `CONTEXT.md` per context (`registro/`, `mapa/`, `simulador_ocular/`); root `docs/adr/` for system-wide decisions, `<context>/docs/adr/` for context-scoped ones. See `docs/agents/domain.md`. Índice de los ADR del simulador: `simulador_ocular/docs/adr/README.md`. Índice de todos los ámbitos: `docs/INDEX.md`; reglas de ADRs: `docs/CONVENTIONS.md`.
