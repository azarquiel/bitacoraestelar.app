# Corrección: estado del simulador el 23 de diciembre de 2026

Esta nota prevalece sobre `necesidades_del_simulador.md` donde se contradigan. Aquella se escribió
desde el commit `27f15fb` (22 de diciembre). Lo que sigue se leyó con `git show` en commits
posteriores.

## Ya en `main` y en producción (#843, PR #845, commit `3be76e6`)

Fuentes: ADR `simulador_ocular/docs/adr/0065-el-banco-del-globular-se-sirve-de-gaia-dr4.md` en
`origin/main` y comentario de cierre del #843.

- Los 143 globulares se dibujan con **Gaia DR4**, no con DR3.
- El banco ocupa 1,400 GB. Su presupuesto sube de 1,25 a 1,75 GB.
- El exceso de luz del núcleo ya está en producción, declarado y aceptado por el dueño. Cociente
  entre la luz dibujada y la del modelo: M13 1,218 (tope 1,155), M5 1,146 (tope 1,102), 47 Tuc 1,202
  y ω Cen 1,196 (estos dos, sin tope fijado).
- ω Cen y 47 Tuc también se exceden con DR4. Con DR3 daban 0,787 y 0,940.

## En una rama, sin decidir (#842, commits `bca2420` y `50f6889`)

Fuente: prerregistro
`simulador_ocular/docs/adr/0066-preregistro-los-globulares-dr4-dibujan-todas-sus-filas.md` en
`origin/worktree-842-dr4-sin-inventar`. Estado: en revisión, sin veredicto.

- Propuesta: dibujar todas las filas de DR4 con G y no inventar ninguna estrella.
- Medida previa contra **HST** en 12 globulares, G 12-18: 35 de 36 anillos quedan entre 0,8 y 1,2.
  Se sale 47 Tuc en 0-30″, con 1,209 ± 0,015.
- HST ya es la referencia de esos 12 y de los tres reservados para el veredicto: NGC 6388, NGC 6441
  y M54.
- Queda abierto el centro, los 5″ interiores: falta luz en M2 (0,546 ± 0,129) y M3 (0,734 ± 0,129);
  sobra en 47 Tuc (1,268 ± 0,051) y M5 (1,257 ± 0,093). Va al #846.
- El propio prerregistro dice que HST pierde gigantes saturadas; las suple con Gaia DR3.

## Imágenes de PS1

- PS1 no sirve recortes FITS estos días (#848, commit `bc6e1f6`, en `main`).
- Hay un respaldo a HiPS en `ps1-proxy.php` (#849, commit `62e3850`), en la rama
  `worktree-ps1-respaldo-hips`, sin fusionar en `main` cuando se escribió esta nota.

## Qué implica (inferencia)

- El problema de los núcleos ya tiene una solución candidata con Gaia y una referencia con HST. Un
  catálogo nuevo solo aportaría donde HST no llegue o en lo que HST no resuelva.
- El exceso de M13 y M5 no es un hueco a la espera de datos: es la mezcla de filas reales e
  inventadas que el #842 propone quitar.
