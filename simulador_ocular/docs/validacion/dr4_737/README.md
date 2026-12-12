# dr4_737 · c por release (#737, ADR 0053)

Órdenes, desde la raíz del repo (`V = simulador_ocular/docs/validacion`):

- `guarda.txt`: `node scripts/spike_737_guarda.js --k 1,10,20,21,22,23,24,25,26,27,28,29,30,35,40,50,55,60,65,70,75`
  (HST en `~/datos-externos/hst722`, conos de `dr4_722/`).
- `conservacion_m13_dr4_k1.txt`: `node scripts/harness_fusion_blending.js --cumulo 'NGC 6205' --gaia $V/dr4_684/m13_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.13 --k 1 --q-ref 0.950`
- `conservacion_ngc6752_dr4_k1.txt`: `node scripts/harness_fusion_blending.js --cumulo 'NGC 6752' --gaia $V/dr4_684/ngc6752_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.88 --k 1 --q-ref 0.908`

Los dos k = 1 se corrieron antes del cableado por release (sobre b0b5b29 + ADR 0053): entonces
`--k` movía el k único, el mismo que mueve hoy en un cono DR4.
