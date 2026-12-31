# Drahtgitter eines Netzes von der Seite: wire.py aus (y,z)-Bereich
import sys, cv2, numpy as np; from mesh import Out; import side
o = Out(); side.side(o, A=5, ang=10, As=16, q=1.5); z0, z1, y0, y1 = map(float, sys.argv[2:6]); k = 1500 / (z1 - z0); im = np.full((int((y1 - y0) * k), 1500, 3), 255, np.uint8)
for V, N, F, uv in o.g[('paint', 'B')]:
    if len(F) > 1500: print(len(F), 'z', V[:, 2].min().round(2), V[:, 2].max().round(2), 'y', V[:, 1].min().round(2), V[:, 1].max().round(2))
    p = np.c_[(V[:, 2] - z0) * k, (y1 - V[:, 1]) * k]; cv2.polylines(im, [np.int32(p[f] * 8) for f in F], True, (0, 0, 0), 1, cv2.LINE_AA, 3)
cv2.imwrite(sys.argv[1], im)
