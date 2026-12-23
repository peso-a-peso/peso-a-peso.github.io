#!/bin/bash
# Corre todas las pruebas de la web contra una copia local del sitio. Uso: bash tests/web/correr-todo.sh
# Necesita Node y Playwright con Chromium (npm install dentro de tests/web).
cd "$(dirname "$0")"
PORT=8770
curl -s -o /dev/null 127.0.0.1:$PORT || { (cd ../.. && python3 -m http.server $PORT --bind 127.0.0.1 >/dev/null 2>&1 &); sleep 1; }
mkdir -p logs; rm -f logs/*.log
timeout 1200 node audit.js $PORT out/audit > logs/audit.log 2>&1 &
for f in volumen extremos corrupto ventanas fechas maraton mono; do timeout 900 node stress.js $PORT $f > logs/stress-$f.log 2>&1 & done
for t in sitio a11y sec bk perf banners desk repro3 v4; do timeout 300 node $t.js > logs/$t.log 2>&1 & done
timeout 200 node parser.js "me regalaron 5000" "me pagaron 80 mil" "super 12500" "nafta 30 lucas ayer con debito" \
  "cobre 20000 efectivo" "tele 300 mil en 12 cuotas" "pan 100 28/02/2027" "super 2500 15/03" "pan 100 hace 3 dias" > logs/parser.log 2>&1 &
wait
for f in logs/*.log; do echo "=== $f"; tail -n 70 "$f"; done
