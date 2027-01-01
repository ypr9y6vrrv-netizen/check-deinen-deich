#!/bin/bash
# nur zusammenführen (ohne Räder -> out_h.pkl, mit Rädern -> out_h2.pkl)
cd ./; ./mrgall.sh | tail -1 | cut -c1-60; ../venv/m/bin/python gen/mrg.py out_h2.pkl out_h.pkl out_rad.pkl | cut -c1-60
