# Foto auf eine Fläche entzerren: rect.py aus modul.fläche a0 a1 b0 b1 mm fotos [linien] [raster]; foto mit '+' = rechte Fahrzeugseite
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.append('/tmp/claude-0/s/647633779765/scratchpad/passat')
import numpy as np, cv2, importlib, geo
def rect(S, a0, a1, b0, b1, mm, ph, Ls=(), grid=.05, off=0., flip=True, side=1):
    from tri import C, project
    n = ph.rstrip('+'); p = f'/tmp/claude-0/s/647633779765/scratchpad/passat/ref/{n}_3840.jpg'; k = 2.
    if not os.path.exists(p): p = p.replace('3840', '1920'); k = 1.
    im = cv2.imread(p); w, h = int((a1 - a0) * 1000 / mm), int((b1 - b0) * 1000 / mm); A, B = np.meshgrid(a0 + (np.arange(w) + .5) * mm / 1000, (b1 - (np.arange(h) + .5) * mm / 1000) if flip else b0 + (np.arange(h) + .5) * mm / 1000)
    X = S(A.ravel(), B.ravel(), off, True).copy(); X = X * [-1, 1, 1] if ph.endswith('+') else X; uv, z = project(C[n], X); uv = (uv + .5) * k - .5; o = cv2.remap(im, uv[:, 0].reshape(h, w).astype(np.float32), uv[:, 1].reshape(h, w).astype(np.float32), cv2.INTER_CUBIC)
    px = lambda q: np.c_[(np.asarray(q)[:, 0] - a0) * 1000 / mm, ((b1 - np.asarray(q)[:, 1]) if flip else (np.asarray(q)[:, 1] - b0)) * 1000 / mm]
    for P, c in Ls: cv2.polylines(o, [np.int32(px(np.asarray([p[:2] for p in P])) * 8)], False, c, 1, cv2.LINE_AA, 3)
    for i in range(int(np.ceil(a0 / grid - 1e-6)), int(a1 / grid) + 1): x = int((i * grid - a0) * 1000 / mm); cv2.line(o, (x, 0), (x, 8), (0, 255, 255), 1); cv2.putText(o, f'{i * grid:.2f}', (x + 2, 12), 0, .38, (0, 255, 255), 1); cv2.line(o, (x, h - 5), (x, h), (0, 255, 255), 1)
    for i in range(int(np.ceil(b0 / grid - 1e-6)), int(b1 / grid) + 1): y = int(((b1 - i * grid) if flip else (i * grid - b0)) * 1000 / mm); cv2.line(o, (0, y), (8, y), (0, 255, 255), 1); cv2.putText(o, f'{i * grid:.2f}', (10, y + 4), 0, .38, (0, 255, 255), 1); cv2.line(o, (w - 5, y), (w, y), (0, 255, 255), 1)
    cv2.putText(o, ph, (w - 50, h - 8), 0, .45, (0, 255, 0), 1); return o
if __name__ == '__main__':
    a = sys.argv; m, s = a[2].split('.'); M = importlib.import_module(m); S = getattr(M, s); lim = list(map(float, a[3:8])); col = [(0, 0, 255), (0, 200, 0), (255, 80, 0), (200, 0, 200), (0, 160, 255), (160, 160, 0)]; Ls = [(getattr(M, n, None) if hasattr(M, n) else getattr(M.L, n), col[i % 6]) for i, n in enumerate(a[9].split(',') if len(a) > 9 and a[9] != '-' else [])]; g = float(a[10]) if len(a) > 10 else .05; vert = len(a) > 11 and a[11] == 'h'
    I = [rect(S, *lim, ph, Ls, g) for ph in a[8].split(',')]; cv2.imwrite(a[1], np.concatenate([np.pad(q, ((0, 0), (0, 6), (0, 0))) if vert else np.pad(q, ((0, 6), (0, 0), (0, 0))) for q in I], 1 if vert else 0)); print(I[0].shape)
