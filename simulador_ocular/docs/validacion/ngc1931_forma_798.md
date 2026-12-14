# NGC 1931: regla de forma PS1 frente a IPHAS (#798)

Generado por `scripts/spike_ngc1931_forma.py` con la regla del ADR 0058 del simulador.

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
