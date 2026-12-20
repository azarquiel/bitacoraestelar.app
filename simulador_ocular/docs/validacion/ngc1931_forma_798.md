# NGC 1931: regla de forma PS1 frente a IPHAS (#798)

Generado por `scripts/spike_ngc1931_forma.py` con la regla del ADR 0058 del simulador.
Las cifras de las secciones «Diagnóstico» salen de `scripts/spike_ngc1931_forma_diag.py`.

## Datos

- PS1 g: 519×519 px a 0.4995″/px, lado 4.32′, celdas 2/2.
- Gaia DR3 (gaia.dr3lite, GAVO), cono 3,1′: 578 estrellas con G.
- IPHAS r598669-1: fondo (mediana anillo 4–6′) = 42.00; cobertura del anillo 56 %.
- IPHAS reproyectado: 29281 píxeles NaN de 269361.
- Estrellas tapadas en la rejilla: 407 (sin anillo útil: 100).

## Referencia IPHAS

- r_eq = 13.4″, pico 795.5 cuentas en (155, 283), toca borde: False, huecos: [].

## Casos malos (antes de mirar PS1)

- (a) disco de 6″ al fondo en el pico: razón 0.688, huecos [] → rechaza.
- (b) reescalado 0,6×: razón 0.813, huecos [] → ACEPTA (mal).

## Potencia

| escala | razón | acepta | esperado |
|---|---|---|---|
| 0.50 | 0.753 | sí | no |
| 0.55 | 0.791 | sí | no |
| 0.60 | 0.813 | sí | no |
| 0.65 | 0.761 | sí | no |
| 0.70 | 0.790 | sí | sí |
| 0.75 | 0.820 | sí | sí |
| 0.80 | 0.856 | sí | sí |
| 0.85 | 0.893 | sí | sí |
| 0.90 | 0.929 | sí | sí |
| 0.95 | 0.965 | sí | sí |
| 1.00 | 1.000 | sí | sí |
| 1.05 | 1.039 | sí | sí |
| 1.10 | 1.076 | sí | sí |
| 1.15 | 1.115 | sí | sí |
| 1.20 | 1.156 | sí | sí |
| 1.25 | 1.195 | sí | sí |
| 1.30 | 1.233 | sí | sí |
| 1.35 | 1.271 | sí | no |
| 1.40 | 1.312 | no | no |
| 1.45 | 1.351 | no | no |
| 1.50 | 1.385 | no | no |

Desacuerdos fuera del paso de tolerancia: 3.

| radio hueco (″) | huecos (px) | ve hueco |
|---|---|---|
| 1.0 | [] | no |
| 1.5 | [] | no |
| 2.0 | [] | no |
| 2.5 | [] | no |
| 3.0 | [] | no |
| 3.5 | [] | no |
| 4.0 | [] | no |
| 4.5 | [] | no |
| 5.0 | [] | no |
| 5.5 | [] | no |
| 6.0 | [] | no |
| 6.5 | [] | no |
| 7.0 | [] | no |
| 7.5 | [] | no |
| 8.0 | [] | no |

Radio mínimo de hueco que la regla ve: ninguno.

**La regla no pasa sus controles: no se aplica a PS1.**

---

Corrida 1 (2026-12-14), regla tal como la fijó el prerregistro revisado
(commits e38f253, 550fd5e, y la cita de cifras siguiente). PS1 no se midió.

## Diagnóstico de la corrida 1 (sin mirar PS1)

- Registro IPHAS→rejilla PS1 correcto: las 10 Gaia más brillantes caen a ≤1 px
  del máximo local en 8 casos, a 3 px en uno.
- La máscara de estrellas se come el núcleo: tapa el 67 % de los píxeles a
  < 43″ (r_e) del centro y el 34 % a < 1,5′. Hay cinco estrellas de G 11–14 a
  menos de 22″ del centro, con discos de 13–29″ (`ps1RadioMascaraAs`). De los
  discos de la rejilla, 100 no tienen anillo r–2r libre y se quedan sin
  rellenar.
- Por eso el pico cae a 53″ del centro, en un resto de nebulosa, con
  r_eq = 13″ frente a r_e = 43″ del catálogo. Así el caso (b) sale dentro de
  ±30 %, el (a) no deja hueco y la regla no ve huecos de 1 a 8″.
- Origen: la desviación declarada en el paso 2 (tapar toda estrella con relleno
  plano). Producción no lo hace así: conserva entera la fuente que cae dentro de
  la escena (`ps1QuitarEstrellas`, `resources/js/bitacora-ps1.js:549`). Pero
  copiar eso tampoco sirve para esta regla, porque entonces el pico al 50 % es
  una estrella del cúmulo y no la nebulosa.
- Dos filas de Gaia sin G (en (184, 256) y (53, 258) px) quedan fuera de la
  máscara. El ADR no dice qué hacer con ellas. No mueven el pico.

Conclusión: en un Cl+N con estrellas brillantes sobre el núcleo, la regla
«contorno al 50 % del pico» no se puede juzgar tal como está fijada. Cambiarla
ahora sería post-hoc respecto a los controles de IPHAS. Decide el dueño
del ticket.

- Corrida 1 repetida con `--corrida1`, idéntica: la distancia del pico a la estrella de G < 14 más cercana era 26,0″.

---

# NGC 1931: regla de forma PS1 frente a IPHAS (#798)

Generado por `scripts/spike_ngc1931_forma.py` con la regla del ADR 0058 del simulador (enmienda 1, disco fijo de 3″).

## Datos

- PS1 g: 519×519 px a 0.4995″/px, lado 4.32′, celdas 2/2.
- Gaia DR3 (gaia.dr3lite, GAVO), cono 3,1′: 580 estrellas con G.
- IPHAS r598669-1: fondo (mediana anillo 4–6′) = 42.00; cobertura del anillo 56 %.
- IPHAS reproyectado: 29281 píxeles NaN de 269361.
- Estrellas tapadas en la rejilla: 410 (sin anillo útil: 10).

## Referencia IPHAS

- r_eq = 22.0″, pico 1183.7 cuentas en (167, 270), toca borde: False, huecos: [].
- Distancia del pico a la estrella de G < 14 más cercana: 22.4″ (degenerada si < 6″).

## Casos malos (antes de mirar PS1)

- (a) disco de 6″ al fondo en el pico: razón 0.983, huecos [] → ACEPTA (mal).
- (b) reescalado 0,6×: razón 0.641, huecos [] → rechaza.

## Potencia

| escala | razón | acepta | esperado |
|---|---|---|---|
| 0.50 | 0.549 | no | no |
| 0.55 | 0.595 | no | no |
| 0.60 | 0.641 | no | no |
| 0.65 | 0.686 | no | no |
| 0.70 | 0.731 | sí | sí |
| 0.75 | 0.776 | sí | sí |
| 0.80 | 0.821 | sí | sí |
| 0.85 | 0.866 | sí | sí |
| 0.90 | 0.911 | sí | sí |
| 0.95 | 0.956 | sí | sí |
| 1.00 | 1.000 | sí | sí |
| 1.05 | 1.047 | sí | sí |
| 1.10 | 1.092 | sí | sí |
| 1.15 | 1.137 | sí | sí |
| 1.20 | 1.183 | sí | sí |
| 1.25 | 1.228 | sí | sí |
| 1.30 | 1.273 | sí | sí |
| 1.35 | 1.317 | no | no |
| 1.40 | 1.362 | no | no |
| 1.45 | 1.407 | no | no |
| 1.50 | 1.451 | no | no |

Desacuerdos fuera del paso de tolerancia: 0.

| radio hueco (″) | huecos (px) | ve hueco |
|---|---|---|
| 1.0 | [] | no |
| 1.5 | [] | no |
| 2.0 | [] | no |
| 2.5 | [22] | sí |
| 3.0 | [73] | sí |
| 3.5 | [128] | sí |
| 4.0 | [203] | sí |
| 4.5 | [298] | sí |
| 5.0 | [] | no |
| 5.5 | [] | no |
| 6.0 | [] | no |
| 6.5 | [] | no |
| 7.0 | [] | no |
| 7.5 | [] | no |
| 8.0 | [] | no |

Radio mínimo de hueco que la regla ve: 2.5″.

**La regla no pasa sus controles: no se aplica a PS1.**

---

Corrida 2 (2026-12-14), con la Enmienda 1 del ADR 0058 revisada antes de
correr (commits 0467fa6 y siguiente). PS1 no se midió.

## Diagnóstico de la corrida 2 (sin mirar PS1)

- El control de tamaño pasa: el reescalado 0,6× queda fuera (razón 0,641) y
  el barrido 0,50–1,50 no tiene ningún desacuerdo.
- El control de hueco falla: el disco de 6″ en el pico no se ve. El barrido
  ve huecos de 2,5″ a 4,5″ y deja de verlos de 5″ en adelante.
- Causa: el hueco es real (su centro queda al 2–14 % del umbral), pero el pico
  de IPHAS está cerca del borde del contorno. Un disco de 5″ o más abre el
  contorno hacia fuera y queda como entrante, no encerrado. El paso 7 solo
  cuenta regiones encerradas. El pico nuevo cae a 18″ y r_eq apenas cambia
  (21,6–22,6″ frente a 22,0″).
- Según la Enmienda 1 no hay segunda enmienda: el criterio de forma queda no
  cumplido y decide el dueño.


---

# NGC 1931: regla de forma PS1 frente a IPHAS (#798)

Generado por `scripts/spike_ngc1931_forma.py` con la regla del ADR 0058 del simulador (enmiendas 1 y 2, disco de 3″ y hueco por envolvente convexa).

## Datos

- PS1 g: 519×519 px a 0.4995″/px, lado 4.32′, celdas 2/2.
- Gaia DR3 (gaia.dr3lite, GAVO), cono 3,1′: 580 estrellas con G.
- IPHAS r598669-1: fondo (mediana anillo 4–6′) = 42.00; cobertura del anillo 56 %.
- IPHAS reproyectado: 29281 píxeles NaN de 269361.
- Estrellas tapadas en la rejilla: 410 (sin anillo útil: 10).

## Referencia IPHAS

- r_eq = 22.0″, pico 1183.7 cuentas en (167, 270), toca borde: False, huecos: [51, 31].
- Distancia del pico a la estrella de G < 14 más cercana: 22.4″ (degenerada si < 6″).

**Referencia degenerada: la regla no se juzga.**

---

Corrida 3 (2026-12-14), con la Enmienda 2 revisada y sus huecos cerrados
antes de correr. PS1 no se juzgó (ver la fuga declarada en el ADR).

- La referencia IPHAS sin tocar ya tiene dos entrantes de 51 y 31 px dentro
  de la envolvente convexa y a menos de r_eq del pico. La nebulosa es
  irregular de por sí. Según la Enmienda 2, eso hace la referencia degenerada
  y la regla no se juzga.
- Era el riesgo que la cuarta revisión dio como no bloqueante: 16 px son unos
  4″², y una concavidad natural basta para dejar la regla sin juzgar.
- Criterio de forma: no cumplido. Decide el dueño.


---

# NGC 1931: regla de forma PS1 frente a IPHAS (#798)

Generado por `scripts/spike_ngc1931_forma.py` con la regla del ADR 0058 del simulador (enmiendas 1–3, disco de 3″, hueco por envolvente convexa y hondo (≤ 0,5 × umbral)).

## Datos

- PS1 g: 519×519 px a 0.4995″/px, lado 4.32′, celdas 2/2.
- Gaia DR3 (gaia.dr3lite, GAVO), cono 3,1′: 580 estrellas con G.
- IPHAS r598669-1: fondo (mediana anillo 4–6′) = 42.00; cobertura del anillo 56 %.
- IPHAS reproyectado: 29281 píxeles NaN de 269361.
- Estrellas tapadas en la rejilla: 410 (sin anillo útil: 10).

## Referencia IPHAS

- r_eq = 22.0″, pico 1183.7 cuentas en (167, 270), toca borde: False, huecos: [].
- Distancia del pico a la estrella de G < 14 más cercana: 22.4″ (degenerada si < 6″).

## Casos malos (antes de mirar PS1)

- (a) disco de 6″ al fondo en el pico: razón 0.983, huecos [642] → rechaza.
- (b) reescalado 0,6×: razón 0.641, huecos [] → rechaza.

## Potencia

| escala | razón | acepta | esperado |
|---|---|---|---|
| 0.50 | 0.549 | no | no |
| 0.55 | 0.595 | no | no |
| 0.60 | 0.641 | no | no |
| 0.65 | 0.686 | no | no |
| 0.70 | 0.731 | sí | sí |
| 0.75 | 0.776 | sí | sí |
| 0.80 | 0.821 | sí | sí |
| 0.85 | 0.866 | sí | sí |
| 0.90 | 0.911 | sí | sí |
| 0.95 | 0.956 | sí | sí |
| 1.00 | 1.000 | sí | sí |
| 1.05 | 1.047 | sí | sí |
| 1.10 | 1.092 | sí | sí |
| 1.15 | 1.137 | sí | sí |
| 1.20 | 1.183 | sí | sí |
| 1.25 | 1.228 | sí | sí |
| 1.30 | 1.273 | sí | sí |
| 1.35 | 1.317 | no | no |
| 1.40 | 1.362 | no | no |
| 1.45 | 1.407 | no | no |
| 1.50 | 1.451 | no | no |

Desacuerdos fuera del paso de tolerancia: 0.

| radio hueco (″) | huecos (px) | ve hueco |
|---|---|---|
| 1.0 | [] | no |
| 1.5 | [] | no |
| 2.0 | [] | no |
| 2.5 | [] | no |
| 3.0 | [] | no |
| 3.5 | [128] | sí |
| 4.0 | [203] | sí |
| 4.5 | [298] | sí |
| 5.0 | [477] | sí |
| 5.5 | [560] | sí |
| 6.0 | [642] | sí |
| 6.5 | [742] | sí |
| 7.0 | [838] | sí |
| 7.5 | [919] | sí |
| 8.0 | [1000] | sí |

Radio mínimo de hueco que la regla ve: 3.5″.

## PS1

- NaN en el parche: 88; estrellas tapadas 410 (sin anillo útil: 0); fondo del marco (ps1Cielo) -8.871.
- r_eq = 10.7″, pico 18696.980 en (222, 262), toca borde: False, huecos: [].
- Razón r_eq(PS1)/r_eq(IPHAS) = 0.487 (signo predicho < 1: sí).

## Veredicto

**Sale IPHAS: no hay camino de entrega, decide el dueño.**

---

Corrida 4 (2026-12-14), con la Enmienda 3 revisada y sus huecos cerrados
antes de correr. Es la última enmienda.

- Pasan todos los controles: (a) ve el hueco de 6″, (b) rechaza el 0,6×,
  el barrido de tamaño no tiene ningún desacuerdo y el barrido de hueco ve
  todos los radios de 3,5″ a 8″.
- PS1: r_eq = 10,7″ frente a 22,0″ de IPHAS, razón 0,487, fuera de ±30 %.
  El signo es el predicho. **Veredicto de la regla: sale IPHAS.** No hay
  camino de entrega de IPHAS, así que el criterio de forma queda no cumplido
  y decide el dueño.
- Diagnóstico (dato, no criterio, mirado después del veredicto): el pico de
  PS1 está a 0,4″ de una estrella de G = 17,6 y a 3,0″ (el borde del disco)
  de una de G = 11,3. El contorno de PS1 parece el ala de esa estrella, no la
  nebulosa. El pico de IPHAS está a 27,8″ de él. Es el lado prudente: la regla
  rechaza.
