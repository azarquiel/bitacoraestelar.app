# dr4_737 · c por release (#737, ADR 0053)

Órdenes, desde la raíz del repo (`V = simulador_ocular/docs/validacion`):

- `guarda.txt`: `node scripts/spike_737_guarda.js --k 1,10,20,21,22,23,24,25,26,27,28,29,30,35,40,50,55,60,65,70,75`
  (HST en `~/datos-externos/hst722`, conos de `dr4_722/`).
- `conservacion_m13_dr4_k1.txt`: `node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $V/dr4_684/m13_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.13 --k 1 --q-ref 0.950`
- `conservacion_ngc6752_dr4_k1.txt`: `node scripts/harness_fusion_blending.js --cumulo 'NGC 6752' --gaia $V/dr4_684/ngc6752_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.88 --k 1 --q-ref 0.908`

Los dos k = 1 se corrieron antes del cableado por release (sobre b0b5b29 + ADR 0053): entonces
`--k` movía el k único, el mismo que mueve hoy en un cono DR4.

## Ajuste y juicio (sobre cc5abd0)

- `ajuste.txt`: resumen de la regla, k = 75…52, con las órdenes del ADR 0053 «Regla de ajuste»;
  `conservacion_m13_dr4_k56.txt`, `conservacion_m13_dr4_k57.txt` y
  `conservacion_ngc6752_dr4_k56.txt` son esas corridas completas.
- `conservacion_ngc5904_dr4_k56.txt` y `conservacion_ngc6397_dr4_k56.txt`: la orden de juicio del
  ADR (sin `--k`), con `gaiaCrowdingKDr4: 56` en `resources/js/bitacora-cumulos.js`.
- `conservacion_ngc5904_dr4_k1.txt`: `node scripts/harness_fusion_blending.js --cumulo 'NGC 5904' --gaia $V/dr4_722/ngc5904_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.03 --k 1 --q-ref 0.885`
- `guarda_k56.txt`: `node scripts/spike_737_guarda.js --k 56` (la guarda en el k ajustado).

## DR3 intacto (criterio 4)

- `intacto.txt`: SHA-256 de las cuatro corridas DR3 k = 75 nuevas (órdenes de `dr4_684/` y
  `dr4_727/README.md`, `--release dr3 --k 75`) y de M5 DR4 sin `--k` con `gaiaCrowdingKDr4 = 75`,
  frente a sus ficheros versionados. Las cinco salen IGUAL.
