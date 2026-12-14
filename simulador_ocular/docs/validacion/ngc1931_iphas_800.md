# NGC 1931: forma del parche IPHAS en el runtime (#800)

Generado por `scripts/spike_ngc1931_iphas.js` (montaje de producción) y `scripts/spike_ngc1931_iphas.py` (regla del ADR 0058 con sus enmiendas 1–3), según el prerregistro del ADR 0059 del simulador.

## Datos

- Textura publicada: `scripts/fixtures/dso/NGC1931.73d30f9a.png`, 519×519 px a 0.4994″/px; fila 4.32′, mag_v 10.1.
- Cielo y σ del sidecar (anillo 4–6′ del CCD): 42.000 y 5.9304; cielo del recorte 42.000.
- Gaia DR4 pineada: `scripts/fixtures/gaia/gaia_ngc1931.csv`, 389 estrellas; disco fijo de 3″ (enmienda 1).
- Fondo de la medida 0: el anclaje ya restó el cielo. Referencia: r_eq 22.0″ (corrida 4 del 0058).

## Juicio

- **Textura publicada:** r_eq = 21.65″ (razón 0.984), pico 1.52e-08 en (182, 255), toca borde: no, huecos: ninguno → PASA.
- Predicción (±1″ del recorte en coma flotante): flotante r_eq = 21.65″ (razón 0.984), pico 1.52e-08 en (182, 255), toca borde: no, huecos: ninguno → PASA; diferencia 0.00″ → cumplida.
- Caso malo, reescalado 0,6×: razón 0.627, huecos ninguno → rechaza.
- Informativo, cielo del marco (sin vecino): r_eq = 21.48″ (razón 0.976), pico 1.7e-08 en (182, 255), toca borde: no, huecos: ninguno → PASA; signo previsto «menor»: cumplido.

## Potencia: barrido de reescalado

| k | r_eq (″) | razón | huecos | juicio | esperado |
|---|---|---|---|---|---|
| 0.50 | 11.78 | 0.535 | 0 | rechaza | rechaza |
| 0.55 | 12.76 | 0.580 | 0 | rechaza | rechaza |
| 0.60 | 13.79 | 0.627 | 0 | rechaza | rechaza |
| 0.65 | 14.79 | 0.672 | 0 | rechaza | rechaza |
| 0.70 | 15.76 | 0.717 | 0 | acepta | sin juicio |
| 0.75 | 16.76 | 0.762 | 0 | acepta | acepta |
| 0.80 | 17.74 | 0.806 | 0 | acepta | acepta |
| 0.85 | 18.72 | 0.851 | 0 | acepta | acepta |
| 0.90 | 19.70 | 0.896 | 0 | acepta | acepta |
| 0.95 | 20.67 | 0.939 | 0 | acepta | acepta |
| 1.00 | 21.65 | 0.984 | 0 | acepta | acepta |
| 1.05 | 22.63 | 1.029 | 0 | acepta | acepta |
| 1.10 | 23.61 | 1.073 | 0 | acepta | acepta |
| 1.15 | 24.57 | 1.117 | 0 | acepta | acepta |
| 1.20 | 25.57 | 1.162 | 0 | acepta | acepta |
| 1.25 | 26.53 | 1.206 | 0 | acepta | acepta |
| 1.30 | 27.53 | 1.251 | 0 | acepta | sin juicio |
| 1.35 | 28.52 | 1.296 | 0 | acepta | rechaza |
| 1.40 | 29.48 | 1.340 | 0 | rechaza | rechaza |
| 1.45 | 30.46 | 1.384 | 0 | rechaza | rechaza |
| 1.50 | 31.42 | 1.428 | 0 | rechaza | rechaza |

Barrido: 1 desacuerdo(s) con lo esperado.

## Resultado

**NO PASA: NGC 1931 sigue como en `main` y se reabre el #800.**
