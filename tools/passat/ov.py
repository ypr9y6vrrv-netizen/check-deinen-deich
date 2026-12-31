# Linien (3D) auf Foto legen: ov.py aus foto x0 y0 x1 y1 k modul:ausdruck;...   Ausdruck liefert Nx3-Punkte
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.append('/tmp/claude-0/s/647633779765/scratchpad/passat')
import numpy as np, cv2; from side import *; from top import *
from tri import C, project
def ov(ph, box, k, Ls, both=True):
    x0, y0, x1, y1 = box; p = f'/tmp/claude-0/s/647633779765/scratchpad/passat/ref/{ph}_3840.jpg'; q = 2.
    if not os.path.exists(p): p = p.replace('3840', '1920'); q = 1.
    im = cv2.imread(p); a = cv2.warpAffine(im, np.float32([[k / q, 0, -x0 * k], [0, k / q, -y0 * k]]), (int((x1 - x0) * k), int((y1 - y0) * k)), flags=cv2.INTER_CUBIC); col = [(0, 0, 255), (0, 220, 0), (255, 80, 0), (220, 0, 220), (0, 170, 255), (200, 200, 0)]
    for i, P in enumerate(Ls):
        for m in ((1, -1) if both else (1,)): uv, _ = project(C[ph], np.asarray(P) * [m, 1, 1]); cv2.polylines(a, [np.int32((uv - [x0, y0]) * k * 8)], False, col[i % 6], 1, cv2.LINE_AA, 3)
    st = 20 if (x1 - x0) < 500 else 50
    for x in range(int(x0 // st + 1) * st, int(x1), st): cv2.putText(a, str(x), (int((x - x0) * k), 11), 0, .38, (0, 255, 255), 1); cv2.line(a, (int((x - x0) * k), 0), (int((x - x0) * k), 5), (0, 255, 255), 1)
    for y in range(int(y0 // st + 1) * st, int(y1), st): cv2.putText(a, str(y), (2, int((y - y0) * k) + 4), 0, .38, (0, 255, 255), 1)
    return a
r3 = lambda P: ring(*np.array([p[:2] for p in P]).T, 0., True)
if __name__ == '__main__':
    a = sys.argv; Ls = [eval(e) for e in ' '.join(a[8:]).split(';')]; cv2.imwrite(a[1], ov(a[2], tuple(map(float, a[3:7])), float(a[7]), Ls))
