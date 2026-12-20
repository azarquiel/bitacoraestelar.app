#!/bin/bash
# Línea base #813: 3 repeticiones por campo (M6, M7, núcleo de M13), en serie.
# Cada repetición desplaza dec para no dar en la caché (cuantización 0,001°).
# Uso: medir_primer_aviso_813_todas.sh <base>   (desplazamientos base+0,002·rep)
# La corrida del 2026-12-20 usó base 0.011 (0,013 / 0,015 / 0,017): esos conos
# ya están en caché, así que repetirla con la misma base mide aciertos.
d=$(dirname "$0")
base=${1:?falta la base del desplazamiento, p. ej. 0.031}
for rep in 1 2 3; do
  off=$(echo "$base + 0.002 * $rep" | bc)
  "$d/medir_primer_aviso_813.sh" "M6-r$rep"  265.069 $(echo "-32.253 + $off" | bc)
  "$d/medir_primer_aviso_813.sh" "M7-r$rep"  268.463 $(echo "-34.793 + $off" | bc)
  "$d/medir_primer_aviso_813.sh" "M13-r$rep" 250.423 $(echo "36.461 + $off" | bc)
done
