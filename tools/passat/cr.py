# Ausschnitt eines Fotos vergrößern: cr.py foto x0 y0 x1 y1 k aus [gamma] [raster]
import sys, cv2, numpy as np, os
a = sys.argv; ph = a[1]; x0, y0, x1, y1, k = map(float, a[2:7]); g = float(a[8]) if len(a) > 8 else 1.; st = float(a[9]) if len(a) > 9 else 20
p = f'/tmp/claude-0/s/647633779765/scratchpad/passat/ref/{ph}_3840.jpg'; q = 2.
if not os.path.exists(p): p = p.replace('3840', '1920'); q = 1.
im = cv2.imread(p); m = cv2.warpAffine(im, np.float32([[k / q, 0, -x0 * k], [0, k / q, -y0 * k]]), (int((x1 - x0) * k), int((y1 - y0) * k)), flags=cv2.INTER_CUBIC); m = (np.clip(m / 255., 0, 1) ** (1 / g) * 255).astype(np.uint8)
for x in np.arange(np.ceil(x0 / st) * st, x1, st): X = int((x - x0) * k); cv2.line(m, (X, 0), (X, 7), (0, 255, 255), 1); cv2.putText(m, f'{x:g}', (X + 2, 12), 0, .38, (0, 255, 255), 1)
for y in np.arange(np.ceil(y0 / st) * st, y1, st): Y = int((y - y0) * k); cv2.line(m, (0, Y), (7, Y), (0, 255, 255), 1); cv2.putText(m, f'{y:g}', (9, Y + 4), 0, .38, (0, 255, 255), 1)
cv2.imwrite(a[7], m); print(m.shape)
