#!/bin/bash
# Rad neu bauen und in den Vorschau-Ansichten zeigen
W=${1:-02}; cd ./gen
for j in "rad_f rad.alle" "rad_r rad.reifen" "rad_b rad.scheibe"; do set -- $j; (timeout 60 ../../venv/m/bin/python run.py ../$1.pkl $2 2>&1 | tail -3 | cut -c1-300) & done; wait
cd ..; ../venv/m/bin/python radbild.py rad_f.pkl,rad_r.pkl,rad_b.pkl $W
