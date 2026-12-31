# wie rect.py, aber aufgehellt (Gamma + lokaler Kontrast): rectb.py aus surf a0 a1 b0 b1 mm fotos linien raster gamma
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rect import *
a = sys.argv; m, s = a[2].split('.'); M = importlib.import_module(m); S = getattr(M, s); lim = list(map(float, a[3:8])); g = float(a[11]); out = []
Ls = [(getattr(M, n, None) if hasattr(M, n) else getattr(M.L, n), (0, 0, 255)) for n in a[9].split(',') if a[9] != '-']
for ph in a[8].split(','):
    q = rect(S, *lim, ph, Ls, float(a[10])); l = cv2.cvtColor(q, cv2.COLOR_BGR2LAB); l[:, :, 0] = cv2.createCLAHE(2.5, (6, 12)).apply((255 * (l[:, :, 0] / 255.) ** g).astype(np.uint8)); out.append(np.pad(cv2.cvtColor(l, cv2.COLOR_LAB2BGR), ((0, 6), (0, 0), (0, 0))))
cv2.imwrite(a[1], np.concatenate(out))
