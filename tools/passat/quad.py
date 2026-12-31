# vier Bilder nebeneinander: quad.py aus.png breite a.png b.png ...
import cv2, sys, numpy as np
w = int(sys.argv[2]); I = [cv2.imread(f) for f in sys.argv[3:]]; I = [cv2.resize(q, None, fx=w / q.shape[1], fy=w / q.shape[1], interpolation=cv2.INTER_AREA) for q in I]; rows = []
for i in range(0, len(I), 2):
    r = I[i:i + 2]; H = max(q.shape[0] for q in r); r = [cv2.copyMakeBorder(q, 0, H - q.shape[0], 0, 6, cv2.BORDER_CONSTANT) for q in r]; r = np.concatenate(r, 1); rows.append(cv2.copyMakeBorder(r, 0, 6, 0, 2 * (w + 6) - r.shape[1], cv2.BORDER_CONSTANT))
cv2.imwrite(sys.argv[1], np.concatenate(rows, 0))
