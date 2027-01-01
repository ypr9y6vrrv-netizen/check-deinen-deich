#!/bin/bash
# sh.sh out.pkl breite "jobs" "jobs" ... -> ma.png (Montage aller Bilder)
cd /tmp/claude-0/s/647633779765/scratchpad/passat; O=$PWD/$1; B=$2; shift 2; n=0; L=""
for j in "$@"; do IFS='/' read -ra A <<< "$j"; J=""; for a in "${A[@]}"; do n=$((n+1)); J="$J${J:+ / }$(echo $a) t$n.png"; L="$L t$n.png"; done; (OUT=$O HIDE=${HIDE:-lens,lensR} timeout 100 ../venv/m/bin/python gen/show.py "$J" 2>&1 | grep -iE "error|Trace" ) & done; wait
../venv/m/bin/python gen/quad.py ma.png $B $L
