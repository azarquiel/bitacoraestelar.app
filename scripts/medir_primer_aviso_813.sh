#!/bin/bash
# Línea base #813: tiempo hasta el primer 202 y hasta el 200 final de un cono denso en frío.
# Uso: medir_primer_aviso_813.sh <etiqueta> <ra> <dec>   (rad=0.5 mag=19.5 desde=15, como el simulador)
B="https://bitacoraestelar.app/wp-content/uploads/bitacora/gaia_proxy.php"
et=$1; ra=$2; dec=$3
U="$B?ra=$ra&dec=$dec&rad=0.5&mag=19.5&desde=15"
t0=$(date +%s); primero=""
echo "== $et $U  inicio $(date '+%F %T')"
while :; do
  out=$(curl -s -o "$TMPDIR/lb_body" -w '%{http_code} %{time_total}' --max-time 400 "$U")
  t=$(( $(date +%s) - t0 )); code=${out%% *}
  if [ "$code" = 200 ]; then
    rel=$(grep -o '"release":"[a-z0-9]*"' "$TMPDIR/lb_body" | head -1); bytes=$(wc -c < "$TMPDIR/lb_body" | tr -d ' ')
    echo "$t s  http 200  $rel  $bytes B  (curl ${out#* } s)"; echo "RESUMEN $et primer202=${primero:-ninguno} final=$t $rel"; break
  elif [ "$code" = 202 ]; then
    [ -z "$primero" ] && primero=$t
    echo "$t s  http 202  $(cat "$TMPDIR/lb_body")  (curl ${out#* } s)"
  else
    echo "$t s  http $code  $(head -c 200 "$TMPDIR/lb_body")  (curl ${out#* } s)"; echo "RESUMEN $et primer202=${primero:-ninguno} final=FALLO_$code"; break
  fi
  [ $t -gt 1500 ] && { echo "RESUMEN $et primer202=${primero:-ninguno} final=PLAZO"; break; }
  sleep 10
done
