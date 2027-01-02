#!/bin/bash
# zusammenfügen, backen, ausdünnen, packen
cd ./
./mg.sh && ../venv/m/bin/python gen/back1.py > log_b1.txt && cp gen/duenn.mjs duenn.mjs && node duenn.mjs back 1 > log_b2.txt && ../venv/m/bin/python gen/back2.py /home/user/check-deinen-deich/src/vehicles/passat-mesh.js | tail -4
