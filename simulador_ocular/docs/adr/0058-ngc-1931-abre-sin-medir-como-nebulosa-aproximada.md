# 0058 · NGC 1931 se abre sin medir, como nebulosa aproximada

Fecha: 2026-12-14
Estado: prerregistro (regla de forma fijada antes de mirar los píxeles)
Ticket: #798
Enmienda a: [0056](0056-preregistro-la-magnitud-de-un-cl-n-no-es-luz-de-sus-estrellas.md) (solo para una fila)

## Contexto

El ADR 0056 dejó la clase `Cl+N` fuera de la capa PS1: el control C falló
(3 de 8) y NGC 1931 dio f_neta = 0,09 con σ_f = 0,66, una fracción de luz
nebular que no se puede medir. Entre sus alternativas descartadas está
**«Abrir la clase sin medir»**, porque rompía su AC4 (no contar dos veces la
luz de las estrellas) a ciegas.

El #785 intentó medir NGC 1931 en PS1 g con máscara (m = 11,26, σ 0,50) y el
control NGC 1952 se desvió 0,92 mag contra 0,5 permitidas: tampoco hay medida.

## Decisión

NGC 1931 entra en la capa PS1 **sin medir su brillo**, por decisión de
producto del dueño (#798): el observador ve una nebulosa donde la hay, en vez
del cúmulo solo, y la interfaz le avisa de que es aproximada.

- **Por qué ahora, si el 0056 lo descartó.** El 0056 lo descartó como regla de
  clase y sin aviso. Aquí es una fila con nombre, y el error se le dice al
  observador en pantalla («Nebulosa aproximada…», `#sim-aviso`, y «≈» en la
  lectura de brillo). El riesgo deja de ser silencioso.
- **Alcance.** Una fila, NGC 1931. La clase `Cl+N` sigue cerrada: no entra en
  `PS1_CLASES_DIFUSAS`. La excepción es una lista de un elemento
  (`PS1_CLN_APROXIMADAS` en `resources/js/bitacora-ps1.js`), y
  `scripts/test_nebulosas_emision_reflexion.js` falla si entra otra fila.
- **Brillo.** La mag_v del catálogo (10,1) entera. **Doble conteo**: esa
  magnitud incluye estrellas que Gaia ya pinta. Con la f_neta = 0,09 del 0056
  el exceso sería del orden de 0,1 mag, pero σ_f = 0,66 no lo acota. No se
  corrige: es lo que el aviso dice.
- **Revertir.** Quitar `'NGC1931'` de `PS1_CLN_APROXIMADAS`. El aviso y el «≈»
  dependen de esa lista y desaparecen con ella.
- **Sin imagen** (proxy caído, sur, lo que sea): solo estrellas de Gaia, sin
  error en consola y sin el aviso de aproximada.

## Prerregistro: de qué imagen sale la forma

El ticket fija la regla; aquí se le quitan los grados de libertad antes de
mirar.

### Imágenes

- **PS1**: la que pintaría el simulador. NGC 1931 no tiene fila en el
  manifiesto de texturas, así que llega por el proxy en vivo: banda g, centro
  (82,85563, 34,24656), lado 6·r_e = 6·43,2″ = 4,32′, salida
  ⌈4,32·60/0,5⌉ = 519 px (0,5″/px). Se baja con `scripts/lib_bajar_parche.js`
  (réplica de `ps1-proxy.php`).
- **IPHAS Hα**: el CCD r598669-1 (A++, 2007, 0,333″/px) que identificó
  `simulador_ocular/docs/investigacion/cln-halpha-788.md` (rama
  `research/cln-halpha-788`). Se reproyecta a la rejilla del parche PS1
  (WCS de cada FITS, interpolación bilineal).

### Medida, igual para las dos

1. **Fondo.** PS1: la ley del marco (`ps1Cielo`: mediana del borde del 6 %),
   que es lo que usa el simulador con un parche sin sidecar. IPHAS: mediana
   del anillo 4–6′ en el CCD completo (IPHAS no resta el cielo; el #788 vio
   que el perfil llega al cielo a 4–5′).
2. **Estrellas.** Disco de radio `ps1RadioMascaraAs(G)` alrededor de cada
   estrella de Gaia DR3 del cono de 3,1′ (la diagonal del parche); los
   píxeles enmascarados son NaN. Misma máscara en las dos imágenes.
3. **Suavizado.** Convolución gaussiana normalizada (σ = 2″ = 4 px) que
   ignora los NaN: suave(dato·w)/suave(w).
4. **Pico.** Máximo del suavizado menos fondo dentro de 1,5′ del centro de
   catálogo (el parche llega a 2,16′; así el pico no cae en el borde).
5. **Contorno.** Píxeles con valor ≥ 0,5·pico; la componente conexa
   (vecindad 8) que contiene el pico. Los píxeles enmascarados rodeados por
   ella cuentan como dentro.
6. **Tamaño.** Radio equivalente r_eq = √(área/π) de la componente con los
   huecos rellenos.
7. **Hueco en el centro.** Región de píxeles no enmascarados por debajo del
   50 %, encerrada por la componente (relleno de huecos menos componente),
   de área ≥ 16 px (≈ π·FWHM² con FWHM 1,1″ a 0,5″/px), con algún píxel a
   menos de r_eq del pico.

### Regla

Se acepta PS1 si **|r_eq(PS1)/r_eq(IPHAS) − 1| ≤ 0,30 y PS1 no tiene hueco
en el centro**. Si no, la forma sale de IPHAS.

- **Si sale IPHAS**: no hay camino de entrega (ni proxy ni fila de texturas
  para IPHAS). La implementación para y lo decide el dueño; no se improvisa
  otro pipeline en el mismo ticket.
- **Si IPHAS no se puede leer o bajar**: la regla no se puede juzgar. No se
  acepta PS1 a ojo; el criterio queda no cumplido.
- **Referencia degenerada**: si el contorno IPHAS mide r_eq < 2,2″ (2 FWHM)
  o toca el borde del parche, la regla tampoco se puede juzgar (mismo trato).

### Puntos de `CODING_STANDARDS.md` § Prerregistros

- **Caso malo rechazado.** Dos imágenes sintéticas en el mismo script, antes
  de los datos: (a) el IPHAS reproyectado con un disco central de 3″ puesto a
  cero, que debe dar «hueco»; (b) el IPHAS reescalado a 0,6× en radio, que
  debe dar razón fuera de ±30 %. Si la regla acepta cualquiera de las dos, no
  se aplica a los datos.
- **Potencia.** Barrido del IPHAS reescalado en radio de 0,50× a 1,50×, paso
  0,05: la regla debe aceptar exactamente el tramo con |razón − 1| ≤ 0,30
  (tolerancia de un paso por la discretización en píxeles).
- **Referencia no degenerada.** La condición de r_eq y borde de arriba.
- **Grados de libertad.** Todos los de la lista están fijados aquí (fondo,
  máscara, σ, radio del pico, umbral 0,5, vecindad, área mínima de hueco,
  ±30 %). El ±30 % y el «sin hueco» vienen del ticket; los demás, de leyes
  ya en producción (`ps1Cielo`, `ps1RadioMascaraAs`) o del #788 (anillo
  4–6′). Ninguno se toca tras ver datos; si alguno se toca, se declara
  post-hoc aquí y lo acepta el dueño.
- **Forma separada de la amplitud.** La regla mira solo el contorno
  normalizado al pico; el brillo sale de mag_v y no de la imagen.
- **Signo predicho.** r_eq(PS1) < r_eq(IPHAS): la ley del marco toma un fondo
  más alto (el borde del parche, a 2,16′, aún tiene nebulosa: el #788 da
  51 cuentas a 2–3′ contra 39,7 de cielo) y la g de banda ancha la dominan las
  estrellas enmascaradas. Se espera dentro de ±30 % con confianza baja.
- **Alcance.** Una fila; no es una ley de clase, así que no hay segunda ley
  ni issue de deuda por ella.
- **Controles del mismo régimen.** No hay: la regla decide la imagen de una
  fila, no valida una ley para más objetos. Los casos malos sintéticos hacen
  de control de la propia regla.

### Lo que ya se sabía antes de fijar la regla

- El perfil radial IPHAS de NGC 1931 (#788, medianas por anillo): 0–0,5′
  379, 1–2′ 110, 2–3′ 51, 3–4′ 45, 4–5′ 43, 6–8′ 40; cielo 39,67.
- La fotometría PS1 g con máscara del #785. Ninguna imagen PS1 de NGC 1931
  se ha mirado para este ticket.

### Dónde quedan las cifras

Script `scripts/spike_ngc1931_forma.py`; resultado en
`simulador_ocular/docs/validacion/ngc1931_forma_798.md`.
