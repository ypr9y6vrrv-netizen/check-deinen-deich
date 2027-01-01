#!/bin/bash
# st.sh "teil=mod.f mod.f" ... baut Teile parallel: st.sh out_rd "roofd.rails roofd.antenna"
cd /tmp/claude-0/s/647633779765/scratchpad/passat/gen
while [ $# -gt 1 ]; do (timeout 110 ../../venv/m/bin/python run.py ../$1.pkl $2 2>&1 | tail -4 | cut -c1-600) & shift 2; done; wait
