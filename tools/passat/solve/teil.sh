#!/bin/bash
# teil.sh "out_s|out_g1": einzelne Teile neu bauen und zusammenführen (ohne Räder)
cd ./gen
bau() { n=$1; shift; s=$(date +%s); timeout 600 ../../venv/m/bin/python run.py ../$n.pkl $@ > ../log_$n.txt 2>&1; echo "$n $(( $(date +%s)-s )) s $(tail -1 ../log_$n.txt | cut -c1-120)"; }
export -f bau; grep -E "^($1) " ../teile.txt | OPENBLAS_NUM_THREADS=1 xargs -P 4 -L 1 bash -c 'bau "$@"' _
cd .. && ./mrgall.sh 2>&1 | tail -1 | cut -c1-120
