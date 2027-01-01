#!/bin/bash
# alles.sh: sämtliche Teile neu bauen (vier gleichzeitig), danach zusammenführen
cd ./gen
cat > ../teile.txt <<'T'
out_s side.side glass.glass
out_rr rear.rear
out_t top.top
out_g1 front.front
out_t2 tail.tailgate
out_l1 lampf.lampf
out_g2 grill.grill
out_l lampr.lampr
out_m mirror.mirror
out_d handle.handles
out_rd roofd.rails roofd.antenna
out_dk deco.heckdeko
out_z1 under.under
out_z2 under.back
out_z3 vorn.alle
out_z4 schrift.alle
out_z5 innen.alle
out_rad rad.test
T
bau() { n=$1; shift; s=$(date +%s); timeout 600 ../../venv/m/bin/python run.py ../$n.pkl $@ > ../log_$n.txt 2>&1; echo "$n $(( $(date +%s)-s )) s $(tail -1 ../log_$n.txt | grep -oE 'gesamt [0-9]+' || tail -2 ../log_$n.txt | cut -c1-200)"; }
export -f bau; grep -E "${1:-.}" ../teile.txt | OPENBLAS_NUM_THREADS=1 xargs -P 4 -L 1 bash -c 'bau "$@"' _
cd .. && ./mrgall.sh 2>&1 | tail -1 | cut -c1-200
