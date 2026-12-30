# Esquema de base de datos — Bitácora Estelar

Tablas propias en MySQL, creadas por el plugin
`resources/plugins/bitacora-registro/` con `dbDelta` en
`bitacora_crear_tabla()` (`bitacora-registro.php`). No usan `wp_posts` ni
metadatos de WordPress: son SQL estándar, portables.

- **Prefijo:** el de WordPress (`{prefix}`); en producción, `dgrh_`.
- **Fuente de verdad:** el `CREATE TABLE` de `bitacora_crear_tabla()`. Si este
  documento y el código discrepan, manda el código.
- **Migraciones:** al subir la cabecera `Version:` del plugin,
  `bitacora_comprobar_version()` vuelve a pasar `dbDelta` y
  `bitacora_asegurar_columna()` añade las columnas que falten. Sin subir la
  versión, producción no cambia de esquema.
- **Usuarios:** `usuario_id` es el ID de la cuenta de WordPress (`wp_users.ID`).
  No hay claves foráneas declaradas; la integridad la mantiene el plugin.

## Diagrama

```mermaid
erDiagram
    bitacora_viajes ||--o{ bitacora_observaciones : "viaje_id"
    bitacora_observaciones ||--o{ bitacora_entradas : "observacion_id"
    bitacora_entradas ||--o{ bitacora_imagenes : "entrada_id"
    bitacora_observaciones ||--o| bitacora_fichas : "observacion_id"
    bitacora_observadores ||--o{ bitacora_observaciones : "observador_id"
    bitacora_bases ||--o{ bitacora_viajes : "base_id"
    bitacora_bases ||--o{ bitacora_base_compartida : "base_id"
    bitacora_viajes ||--o{ bitacora_viaje_tripulacion : "viaje_id"
    bitacora_observadores ||--o{ bitacora_viaje_tripulacion : "observador_id"
    bitacora_objetos ||..o{ bitacora_observaciones : "slug = objeto"
```

`bitacora_objetos` no se enlaza por ID: comparte el **slug** del objeto
(`NGC 6826` → `ngc6826`, regla única en `bitacora-slug.php`). Las tablas de
equipo (telescopios, oculares, auxiliares, equipo compartido) cuelgan del
usuario, no de la observación: la observación guarda el telescopio como texto.

## Registro de observaciones

### `bitacora_observaciones`

Una fila = un objeto mirado por alguien en un momento. M42 y M43 la misma noche
son dos filas.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | bigint unsigned, PK | |
| `objeto` | varchar(64) | Slug del objeto; enlaza con `bitacora_objetos.slug` |
| `objeto_etiqueta` | varchar(255) | Nombre tal como se muestra |
| `tipo` | varchar(16) | Cómo se identificó: `messier`, `carbono`, `otro`. **No** es el tipo del objeto del mapa |
| `num` | smallint | Número de catálogo (p. ej. Messier) |
| `ra`, `decl` | double | Coordenadas ecuatoriales |
| `observador` | varchar(160) | Texto: quién miró (puede ser invitado sin cuenta) |
| `telescopio` | varchar(160) | Texto libre del tubo usado |
| `fecha_observacion` | varchar(32) | `YYYY-MM-DD` |
| `default_index` | smallint | Qué entrada abre la ficha del mapa |
| `origen` | varchar(16) | `formulario`, `oal` (importada) o `legacy` (migrada) |
| `oal_id` | varchar(64) | Clave usuario + noche + objeto; evita duplicados al reimportar OAL |
| `clave_idem` | varchar(64) | Clave de idempotencia del formulario: un reintento no crea otra fila |
| `observador_id` | bigint unsigned | → `bitacora_observadores.id` |
| `usuario_id` | bigint unsigned | Cuenta dueña; la única que edita o borra |
| `base_id` | bigint unsigned | → `bitacora_bases.id` |
| `viaje_id` | bigint unsigned | → `bitacora_viajes.id` |
| `creado_en`, `actualizado_en` | datetime | |
| `borrada_en` | datetime | Borrado lógico (papelera restaurable); las consultas la filtran |

Índices: `objeto`, `usuario_id`, `observador_id`, `borrada_en`,
`activas (borrada_en, creado_en)`, `base_activas (base_id, borrada_en)`,
`viaje_id`, `oal_id (usuario_id, oal_id)`, único `clave_idem (usuario_id, clave_idem)`.

### `bitacora_entradas`

Lo visto a un aumento. Cambiar de ocular añade entrada, no observación.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | bigint unsigned, PK | |
| `observacion_id` | bigint unsigned | → `bitacora_observaciones.id` (índice) |
| `orden` | smallint | Orden dentro de la observación |
| `aumento` | double | Tope de validación 10000 |
| `campo_real` | double | Grados; tope 10 |
| `pupila_salida` | double | mm; tope 15 |
| `boton`, `titulo` | varchar(160) | Texto de la pestaña y título |
| `descripcion` | longtext | |
| `imagen_id` | bigint unsigned | Adjunto de WordPress |
| `imagen_url` | varchar(255) | |
| `creado_en` | datetime | |

### `bitacora_imagenes`

Imágenes de cada entrada.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | bigint unsigned, PK | |
| `entrada_id` | bigint unsigned | → `bitacora_entradas.id` (índice) |
| `orden` | smallint | |
| `tipo` | varchar(16) | `principal` (boceto/foto; varias = pestañas) o `anexo` (apoyo a la descripción) |
| `imagen_id` | bigint unsigned | Adjunto de WordPress |
| `imagen_url` | varchar(255) | |
| `etiqueta` | varchar(255) | Pestaña («sin filtro», «con filtro») o título del anexo |
| `pos` | varchar(16) | Posición del anexo: `left` / `right` |
| `origen` | varchar(16) | `subida` (foto o boceto) o `simulada` (generada con el simulador) |
| `creado_en` | datetime | |

### `bitacora_fichas`

Astrometría de la sesión para la ficha imprimible. 1:1 con la observación.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | bigint unsigned, PK | |
| `observacion_id` | bigint unsigned | Único |
| `ra`, `decl` | double | |
| `fecha_hora_local` | varchar(32) | |
| `fecha_hora_utc` | datetime | |
| `lat`, `lon` | double | Lugar de observación |
| `obj_alt`, `obj_az` | double | Altura y azimut del objeto (calculados) |
| `sun_alt`, `moon_alt` | double | Altura del Sol y de la Luna |
| `sqm` | double | Brillo del cielo (mag/arcsec²) |
| `ir` | double | Lectura IR del cielo: cuanto más negativa, más transparente |
| `temp` | double | Temperatura |
| `pdf` | varchar(255) | |
| `lugar` | varchar(255) | |
| `fecha` | varchar(64) | Fecha en texto |
| `creado_en`, `actualizado_en` | datetime | |

## Salidas y lugares

### `bitacora_viajes`

El «viaje interestelar»: la salida de un usuario una noche desde una base. Lo
común a esa noche (cielo, crónica) vive aquí, no en cada observación.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | bigint unsigned, PK | |
| `usuario_id` | bigint unsigned | |
| `observador_id` | bigint unsigned | |
| `base_id` | bigint unsigned | `0` = sin lugar (no `NULL`: MySQL admite varios `NULL` en un índice único) |
| `noche` | date | |
| `nombre` | varchar(160) | |
| `comienzo`, `fin` | varchar(8) | Hora |
| `cielo_sqm`, `cielo_ir` | double | |
| `cielo_bortle` | tinyint | 1–9 |
| `seeing` | tinyint | 1–5 |
| `meteo` | varchar(255) | |
| `cronica` | longtext | |
| `imagen_url` | varchar(255) | |
| `creado_en`, `actualizado_en` | datetime | |

Índices: único `viaje (usuario_id, noche, base_id)`, `noche`, `base_id`. El
telescopio no forma parte de la identidad: cambiar de tubo no parte la salida.

### `bitacora_viaje_tripulacion`

Con quién se salió esa noche. Un compañero puede constar sin haber registrado
nada; si registró, tiene su propio viaje.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | bigint unsigned, PK | |
| `viaje_id` | bigint unsigned | |
| `observador_id` | bigint unsigned | Índice |
| `creado_en` | datetime | |

Único `viaje_observador (viaje_id, observador_id)`.

### `bitacora_bases`

Lugares de observación reutilizables; fuente única de ubicación.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | bigint unsigned, PK | |
| `usuario_id` | bigint unsigned | Índice |
| `nombre` | varchar(160) | |
| `lat`, `lon` | double | |
| `altitud_m` | double | |
| `tz` | varchar(64) | Zona horaria IANA |
| `visibilidad` | varchar(16) | `privada` (por defecto), `publica` o `seleccionada` |
| `creado_en`, `actualizado_en` | datetime | |

### `bitacora_base_compartida`

Usuarios con acceso de solo lectura a una base `seleccionada`.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | bigint unsigned, PK | |
| `base_id` | bigint unsigned | |
| `usuario_id` | bigint unsigned | |
| `creado_en` | datetime | |

Único `base_usuario (base_id, usuario_id)`.

## Equipo

`bitacora_telescopios`, `bitacora_oculares` y `bitacora_auxiliares` siguen la
misma convención: `usuario_id NULL` = catálogo global (semilla común);
`usuario_id` con valor = equipo personal de ese usuario. Todas tienen `id` (PK),
`usuario_id` (índice), `notas` varchar(255), `creado_en` y `actualizado_en`.

### `bitacora_telescopios`

| Columna | Tipo | Notas |
|---|---|---|
| `vendor` | varchar(96) | Fabricante |
| `modelo`, `nombre` | varchar(160) | |
| `optica` | varchar(64) | Tipo óptico |
| `apertura_mm`, `focal_mm` | double | Bastan para aumentos y pupila |
| `f_ratio` | double | |

### `bitacora_oculares`

| Columna | Tipo | Notas |
|---|---|---|
| `vendor` | varchar(96) | |
| `modelo` | varchar(160) | |
| `focal_mm` | double | |
| `campo_aparente` | double | Grados |
| `barril_mm` | double | |

### `bitacora_auxiliares`

Barlow, reductores, Powermate, aplanadores.

| Columna | Tipo | Notas |
|---|---|---|
| `vendor` | varchar(96) | |
| `nombre` | varchar(160) | |
| `factor` | double | Multiplica la focal: >1 Barlow, <1 reductor, vacío = 1 |
| `extension_mm` | double | Informativo |

### `bitacora_equipo_compartido`

El propietario deja elegir toda su flota al destinatario (solo lectura). Se
comparte la flota entera, no piezas sueltas (ADR 0032 en `docs/adr/`).

| Columna | Tipo | Notas |
|---|---|---|
| `id` | bigint unsigned, PK | |
| `propietario_id` | bigint unsigned | |
| `destinatario_id` | bigint unsigned | Índice |
| `creado_en` | datetime | |

Único `propietario_destinatario (propietario_id, destinatario_id)`. Si una pieza
de una observación es «prestada» se deduce al leer (`bitacora-equipo-prestado.php`),
no se guarda.

## Mapa y observadores

### `bitacora_objetos`

Objetos pintados en el mapa. Metadato de representación, independiente de las
observaciones. Lo crea `bitacora_asegurar_objeto_mapa()` al registrar, editar o
importar; los huecos se rellenan con `bitacora_objetos_backfill()`.

| Columna | Tipo | Notas |
|---|---|---|
| `id` | bigint unsigned, PK | |
| `slug` | varchar(64) | Único |
| `num` | smallint | |
| `nombre` | varchar(255) | |
| `etiqueta` | varchar(64) | Rótulo en el mapa |
| `color` | varchar(16) | |
| `ficha` | varchar(64) | |
| `coords_texto` | varchar(255) | |
| `top_x`, `top_y` | double | Posición en la vista cenital |
| `edge_x`, `edge_y` | double | Posición en la vista de canto |
| `gal_l`, `gal_b` | double | Coordenadas galácticas |
| `dist_al` | double | Distancia al Sol en años luz |
| `bp_rp` | double | Índice de color Gaia |
| `tipo` | varchar(16) | Categoría de `bitacora_clasificar_objeto()` |
| `morph` | varchar(32) | Morfología |
| `sp_type` | varchar(32) | Tipo espectral de SIMBAD (color si falta `bp_rp`) |
| `creado_en`, `actualizado_en` | datetime | |

### `bitacora_observadores`

| Columna | Tipo | Notas |
|---|---|---|
| `id` | bigint unsigned, PK | |
| `clave` | varchar(96) | Única |
| `nombre` | varchar(160) | |
| `equipo` | varchar(160) | |
| `usuario_id` | bigint unsigned | Cuenta de WordPress, si la tiene |
| `feed_rss_url` | varchar(255) | |
| `creado_en`, `actualizado_en` | datetime | |

## Más

- Vocabulario y reglas de negocio: [`registro/CONTEXT.md`](registro/CONTEXT.md),
  [`mapa/CONTEXT.md`](mapa/CONTEXT.md).
- Validación de lo que entra por la API: `bitacora_validar_datos()`; test
  `scripts/test_validacion_servidor.php`.
- Semillas iniciales: `resources/plugins/bitacora-registro/datos/*.json`.
