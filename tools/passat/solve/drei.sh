cd ./
for v in "z1.png|-5,1.6,-3.2|-.85,.85,-1.15|1.1|.7|900" "z2.png|-7,1.5,0.1|-.85,.75,0.1|4.9|1.5|330" "z3.png|-4,1.7,6|-.85,.85,1.9|1.5|1.0|660"; do (../venv/m/bin/python zebra.py $1 "$v" 2>&1 | tail -3) & done; wait; ../venv/m/bin/python - <<'E2'
import cv2,numpy as np
a=[cv2.imread(f'z{i}.png') for i in (1,2,3)]
W=1600; a=[cv2.resize(x,(W,int(x.shape[0]*W/x.shape[1])),interpolation=cv2.INTER_AREA) for x in a]
cv2.imwrite('ma.png',np.vstack(a))
E2
