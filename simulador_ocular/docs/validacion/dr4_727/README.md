# dr4_727 — conservación del ADR 0048 en M5 y NGC 6397 (#727, ADR 0052)

Código: `scripts/harness_fusion_blending.js` de `main` en 4fb430f, sin tocar.

Conos (de #722, `dr4_722/`), SHA-256:

```
b714274691f6e3f22b08b71e098a42280efce18bc8b083030682b8f36811741b  dr4_722/ngc5904_dr3.csv
0bb377c386f33106aaec808d6766fc60fb0b9fa5f63a0aa57e9964703934b5e5  dr4_722/ngc5904_dr4.csv
664e4b7d8aa09afdb54616ffca188257e31a526ce1f40ec171aeb38df2051ece  dr4_722/ngc6397_dr3.csv
f89d93ddd7750fc5407909d9577fd72f70c1a50a6a628ef6943d24697e135251  dr4_722/ngc6397_dr4.csv
```

Órdenes (desde la raíz del repo; `V=simulador_ocular/docs/validacion`):

```
node scripts/harness_fusion_blending.js --cumulo 'NGC 5904' --gaia $V/dr4_722/ngc5904_dr3.csv --release dr3 --corte-g 99 --rmax-rh 2.03 --k 75  > $V/dr4_727/conservacion_ngc5904_dr3_k75.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 5904' --gaia $V/dr4_722/ngc5904_dr3.csv --release dr3 --corte-g 99 --rmax-rh 2.03 --k 1e9 > $V/dr4_727/conservacion_ngc5904_dr3_k1e9.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6397' --gaia $V/dr4_722/ngc6397_dr3.csv --release dr3 --corte-g 99 --rmax-rh 1.24 --k 75  > $V/dr4_727/conservacion_ngc6397_dr3_k75.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6397' --gaia $V/dr4_722/ngc6397_dr3.csv --release dr3 --corte-g 99 --rmax-rh 1.24 --k 1e9 > $V/dr4_727/conservacion_ngc6397_dr3_k1e9.txt
```

Tras el prerregistro revisado (8a18e32):

```
node scripts/harness_fusion_blending.js --cumulo 'NGC 5904' --gaia $V/dr4_722/ngc5904_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.03 --k 75 --q-ref 0.885 > $V/dr4_727/conservacion_ngc5904_dr4_k75.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6397' --gaia $V/dr4_722/ngc6397_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.24 --k 75 --q-ref 0.924 > $V/dr4_727/conservacion_ngc6397_dr4_k75.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 5904' --gaia $V/dr4_722/ngc5904_dr4.csv --release dr4 --corte-g 99 --rmax-rh 2.03 --k 1e9 > $V/dr4_727/conservacion_ngc5904_dr4_k1e9.txt
node scripts/harness_fusion_blending.js --cumulo 'NGC 6397' --gaia $V/dr4_722/ngc6397_dr4.csv --release dr4 --corte-g 99 --rmax-rh 1.24 --k 1e9 > $V/dr4_727/conservacion_ngc6397_dr4_k1e9.txt
```

Veredicto en el ADR 0052, «Medida».
