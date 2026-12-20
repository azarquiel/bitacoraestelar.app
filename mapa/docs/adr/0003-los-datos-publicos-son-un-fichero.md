# 0003 · Los datos públicos del mapa son un fichero servido sin WordPress

Fecha: 2026-12-20
Estado: aceptado

## Contexto

`mapa.html` cargaba `/wp-json/bitacora/v1/datos.js` como `<script>` síncrono.
El manejador releía toda la base en cada visita y respondía con `no-store`,
porque mezclaba datos públicos con `OBSERVADOR_ACTIVO` y `SESION_INICIADA`,
que son por usuario (#825).

Medido en producción con `curl` (primer byte). Salida completa y origen de
cada cifra de este ADR: [`../validacion/datos_js_825.txt`](../validacion/datos_js_825.txt).

| Qué | Cuándo | Primer byte |
|---|---|---|
| `datos.js` | 2026-12-20, medición del ticket | 11,8 · 3,2 · 8,9 · 16,5 s |
| `datos.js` | 2026-12-20 ~22:20, 5 intentos | 1,08 – 1,94 s |
| `/wp-json/` (raíz, sin consultas del plugin) | misma tanda, 3 intentos | 1,07 – 1,97 s |
| `/wp-json/bitacora/v1/objetos` | misma tanda, 3 intentos | 0,89 – 1,40 s |
| fichero estático de `uploads/bitacora/` | misma tanda, 3 intentos | 0,05 – 0,07 s |
| `datos-publico.php`, ya desplegado | 2026-12-20 ~23:10, 5 intentos | 0,06 – 0,08 s |
| `sesion.js`, ya desplegado | misma tanda, 5 intentos | 1,03 – 1,41 s |

El reparto PHP/consultas es una inferencia, no una traza: la raíz de
`/wp-json/` tarda lo mismo que `datos.js`, así que con el servidor tranquilo
casi todo el tiempo es el arranque de WordPress y las consultas pesan poco.
Los picos de 3-16 s no se reprodujeron en la segunda tanda.

Consecuencia: una caché que se sirva desde la ruta REST (un transient) no
baja de ~1 s. La parte pública tiene que salir sin cargar WordPress.

## Decisión

1. **La parte pública es un fichero**, `uploads/bitacora/datos-publico.js`,
   que escribe el plugin (`bitacora_datos_publico_regenerar`).
2. **Lo sirve `datos-publico.php`**, PHP suelto sin WordPress, con
   `Cache-Control: no-cache` y ETag (304 si no cambió). No se enlaza el `.js`
   directo: esa carpeta responde `max-age=604800` y un cambio tardaría una
   semana en verse.
3. **La parte por usuario va aparte**, en `/wp-json/bitacora/v1/sesion.js`,
   con `nocache_headers()` como antes.
4. **Se invalida en un solo punto**: el filtro `query` de WordPress. Cualquier
   escritura en una tabla `bitacora_*` apunta rehacer el fichero en `shutdown`,
   ya con el COMMIT hecho. No hay caducidad, así que el fichero se borra
   antes de rehacerlo: si la regeneración muere, no queda uno viejo, y sin
   fichero `datos-publico.php` redirige a `datos.js`. Una marca
   (`datos-publico.js.marca`) impide publicar lo leído antes de otra escritura.
5. **`/datos.js` sigue existiendo**: lee la base, repone el fichero si nadie
   más lo está haciendo y emite las dos partes. Es el respaldo, lo que usa un `mapa.html` antiguo y la
   forma manual de rehacer la caché.

## Alternativas descartadas

- **Transient servido por la ruta REST.** No cumple ≤ 1 s: el suelo es el
  arranque de WordPress.
- **Invalidar a mano en cada manejador.** Hay 91 escrituras repartidas
  en tres ficheros, y el fichero depende también de objetos, observadores y
  telescopios. Sin caducidad, un sitio olvidado es un dato viejo para siempre.
- **Borrar y regenerar en la siguiente visita.** El primer visitante tras
  cada escritura pagaría la regeneración; la paga quien escribe.

## Consecuencias

- Una escritura en tablas `bitacora_*` hecha fuera de WordPress (phpMyAdmin)
  no rehace el fichero: hay que abrir `/wp-json/bitacora/v1/datos.js`.
- Toda petición que escribe en esas tablas paga una regeneración al cierre,
  también las que no cambian lo que ve el mapa (equipo, bases).
- El mapa sigue esperando a `sesion.js`, que arranca WordPress (~1 s).
  Quitar esa espera exige que la app lea la sesión de forma asíncrona (#833).
- Despliegue: `datos-publico.php` va a `/wp-content/uploads/bitacora/`.
