# Spiegelgehäuse aus Querschnitten entlang x (innen → Spitze), an fünf Umrisse angepasst
import sys, os, json; sys.path.append(os.getcwd())
import numpy as np; from tri import C, project; from scipy.optimize import least_squares; from scipy.interpolate import PchipInterpolator
from mirfit import OBS, hdist
OBS = {k: [(u + {'p03': 4.5, 'p12': 2.}.get(k, 0), v) for u, v in O] for k, O in OBS.items()}
XI, XO = -.845, -1.045; KS = np.array([0, .05, .16, .35, .55, .75, .90, .97, 1.]); nk = len(KS)
def unpack(q):
    c = PchipInterpolator(KS, q[:nk]); h = PchipInterpolator(KS, q[nk:2 * nk]); zr = np.polynomial.Polynomial(q[2 * nk:2 * nk + 3]); dep = PchipInterpolator(KS, q[2 * nk + 3:3 * nk + 3]); return c, h, zr, dep, q[3 * nk + 3:3 * nk + 9]
def build(q, S=None, M=21):
    S = np.r_[np.linspace(0, .05, 5)[:-1], np.linspace(.05, .9, 14)[:-1], np.linspace(.9, 1, 7)] if S is None else S; c, h, zr, dep, r = unpack(q); xi, xo, e1, e2, lean, up = r; x = xi + (xo - xi) * S; ph = np.linspace(-np.pi / 2, np.pi / 2, M); s, k = np.sin(ph), np.cos(ph); Y = np.sign(s) * np.abs(s) ** (2 / e1); Z = np.abs(k) ** (2 / e2)
    y = c(S)[:, None] + h(S)[:, None] * Y + up * Z * h(S)[:, None]; z = zr(S)[:, None] - dep(S)[:, None] * Z + lean * (y - 1.01); return np.stack([np.broadcast_to(x[:, None], y.shape), y, z], -1)
WK = np.array([.15, .5, 1, 1, 1, .5, .15])
def res(q, full=False):
    X = build(q).reshape(-1, 3); R = {}
    for ph, O in OBS.items(): uv, z = project(C[ph[:3]], X * ([-1, 1, 1] if ph[3:] else [1, 1, 1])); R[ph] = hdist(uv, O)
    if full: return R
    d2 = lambda a: (np.diff(np.diff(a) / np.diff(KS)) * .35)
    return np.concatenate([R['p02'], R['p02r'] * 1.5, R['p03'], R['p12'], d2(q[:nk] + q[nk:2 * nk]) * 30 * WK, d2(q[:nk] - q[nk:2 * nk]) * 30 * WK, d2(q[2 * nk + 3:3 * nk + 3])[1:-1] * 14, [(X[:, 0].min() + 1.0415) * 700, q[2 * nk + 2] * 40, (q[3 * nk + 5] - 2.4) * .3, (q[3 * nk + 6] - 2.2) * .3, q[3 * nk + 7] * 1, q[3 * nk + 8] * .5]])
if __name__ == '__main__':
    q0 = np.r_[np.full(nk, 1.01), [.045, .058, .064, .066, .064, .055, .040, .025, .010], [-.60, .04, 0.], [.06, .11, .115, .10, .08, .06, .045, .035, .03], [XI, XO, 2.3, 2.2, 0., 0.]]
    lo = np.r_[np.full(nk, .97), np.full(nk, .003), [-.75, -.1, -.1], np.full(nk, .01), [-.849, -1.055, 1.9, 1.7, -.3, -.4]]; hi = np.r_[np.full(nk, 1.05), np.full(nk, .09), [-.45, .25, .1], np.full(nk, .135), [-.838, -1.03, 4., 4., .5, .4]]
    s = least_squares(res, q0, bounds=(lo, hi), loss='soft_l1', f_scale=1., x_scale=np.r_[np.full(2 * nk, .01), [.03, .03, .03], np.full(nk, .02), [.01, .01, .3, .3, .1, .1]], max_nfev=32); q = s.x; R = res(q, True)
    print({k: (round(float(np.sqrt((v ** 2).mean())), 2), round(float(np.abs(v).max()), 1)) for k, v in R.items()}, 'px rms/max', s.nfev); c, h, zr, dep, r = unpack(q); print('s  ', KS); print('oben', np.round(c(KS) + h(KS), 4)); print('unten', np.round(c(KS) - h(KS), 4)); print('hinten', np.round(zr(KS), 4)); print('tief', np.round(dep(KS), 4)); print('innen/außen/e1/e2/Neigung/hoch', np.round(r, 4)); json.dump({'q': q.tolist(), 'glas': json.load(open('gen/mirror.json'))['glas']}, open('gen/mirror.json', 'w'))
