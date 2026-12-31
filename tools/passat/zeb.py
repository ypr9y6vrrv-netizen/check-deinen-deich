import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.append('/tmp/claude-0/s/647633779765/scratchpad/passat')
import numpy as np, cv2, pickle, mesh, view
from view import *
def orth(out, name, eye, look, w, h, k, zebra=False, up=(0, 1, 0)):
    """Parallelansicht der Netze"""
    S = Scene(); O = pickle.load(open(out, 'rb'))
    for (m, sd), L in O.g.items():
        for V, N, F, uv in L: S.add(V, F, N, m, sd == 'B')
    S.build(); eye, look = np.array(eye, float), np.array(look, float); f = look - eye; f /= np.linalg.norm(f); r = np.cross(f, up); r /= np.linalg.norm(r); u = np.cross(r, f); W, H = int(w * k), int(h * k); X, Y = np.meshgrid((np.arange(W) + .5) / k - w / 2, h / 2 - (np.arange(H) + .5) / k); o = eye + X.ravel()[:, None] * r + Y.ravel()[:, None] * u; d = np.broadcast_to(f, o.shape)
    q, a, b, t = S.cast(o, d); hit = q >= 0; q = q[hit]; T = S.f[q]; a, b = a[hit][:, None], b[hit][:, None]; n = S.nr[T[:, 0]] * (1 - a - b) + S.nr[T[:, 1]] * a + S.nr[T[:, 2]] * b; n /= np.linalg.norm(n, axis=1, keepdims=True); dh = d[hit]; n[(n * dh).sum(1) > 0] *= -1; R = dh - 2 * (n * dh).sum(1)[:, None] * n
    if zebra: g = (np.sin(np.arctan2(R[:, 1], np.hypot(R[:, 0], R[:, 2])) * 45) > 0) * .55 + .2; col = np.repeat(g[:, None], 3, 1); m = S.m[q] != S.names.index('paint'); col[m] *= .3
    else: c = np.array([MAT.get(x, (.5, .5, .5)) for x in S.names])[S.m[q]]; E = env(R)[:, None]; L = np.array([.35, .85, -.25]); L /= np.linalg.norm(L); fr = .05 + .95 * (1 - np.clip(-(n * dh).sum(1), 0, 1)) ** 5; col = c * (.35 + .25 * n[:, 1] + .55 * np.clip(n @ L, 0, 1))[:, None] + fr[:, None] * E
    img = np.ones((W * H, 3)) * .85; img[hit] = col; cv2.imwrite(name, (np.clip(img.reshape(H, W, 3)[:, :, ::-1], 0, 1) ** (1 / 1.6) * 255).astype(np.uint8))
if __name__ == '__main__': orth('/tmp/claude-0/s/647633779765/scratchpad/passat/out.pkl', sys.argv[1], (-6, 1.6, .2), (0, .75, .2), 4.7, 1.45, 330, zebra=len(sys.argv) > 2)
