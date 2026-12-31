# Querschnitte des Rings zeichnen: sec.py aus t1,t2,... y0 y1
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from side import *; import cv2
a = sys.argv; ts = list(map(float, a[2].split(','))); y0, y1 = float(a[3]), float(a[4]); k = 900; H = int((y1 - y0) * k); W = 330; im = np.full((H, W * len(ts), 3), 255, np.uint8)
F = FLD['ring']
for i, t in enumerate(ts):
    y = np.linspace(y0, y1, 800); D = Dfen(np.full(800, t), y); m = np.c_[W * i + 230 + (D - 0) * k, H - (y - y0) * k]; cv2.polylines(im, [np.int32(m * 8)], False, (0, 0, 200), 1, cv2.LINE_AA, 3); cv2.line(im, (W * i + 230, 0), (W * i + 230, H), (220, 220, 220), 1); cv2.putText(im, f't={t}', (W * i + 8, 16), 0, .5, (0, 0, 0), 1)
    for j, q in enumerate(F.bq): yy = float(q(t)); d = float(F(np.array([t]), np.array([yy]))[0]); cv2.circle(im, (int(W * i + 230 + d * k), int(H - (yy - y0) * k)), 3, (0, 140, 0), -1); cv2.putText(im, f'{j} {yy:.3f} {d*1000:.0f}', (W * i + 236 if d < .04 else W * i + 100, int(H - (yy - y0) * k) + 4), 0, .36, (0, 120, 0), 1)
for q in np.arange(np.ceil(y0 / .05) * .05, y1, .05): h = int(H - (q - y0) * k); cv2.line(im, (0, h), (W * len(ts), h), (235, 235, 235), 1); cv2.putText(im, f'{q:.2f}', (2, h - 2), 0, .33, (150, 150, 150), 1)
cv2.imwrite(a[1], im)
