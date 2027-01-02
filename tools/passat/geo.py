# Flächen: Grundriss-Pfad, Höhenfelder mit Merkmalsreihen, Hilfskurven
import json, os, numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator, RectBivariateSpline, splprep, splev
HERE = os.path.dirname(os.path.abspath(__file__)); M = json.load(open(os.path.join(HERE, 'measured.json')))
CUR = {k: np.array(v, float) for k, v in M['curves'].items()}; PT = {k: np.array(v, float) for k, v in M['points'].items()}
class Path:
    """Glatter Grundriss (a=|x|, z) von vorn Mitte bis hinten Mitte; t = Bogenlänge"""
    def __init__(s, pts, smooth=2e-5, n=2400):
        P = np.array(pts, float); m = np.array([-1, 1.]); Q = np.r_[(P[1:4] * m)[::-1], P, (P[-4:-1] * m)[::-1]]
        tck, u = splprep(Q.T, s=smooth * len(Q), k=5); C = np.array(splev(np.linspace(0, 1, 40000), tck)).T; i = np.where(C[:, 0] >= 0)[0]; C = C[i[0]:i[-1] + 1]
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; s.len = L[-1]; s.t = np.linspace(0, s.len, n); s.c = np.c_[np.interp(s.t, L, C[:, 0]), np.interp(s.t, L, C[:, 1])]
        T = np.gradient(s.c, s.t, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); s.nrm = np.c_[-T[:, 1], T[:, 0]] * -1; s.nrm *= np.sign(s.nrm[n // 2, 0]); s.nrm[0] = (0, -1); s.nrm[-1] = (0, 1)
        s.sa, s.sz, s.na, s.nz = (CubicSpline(s.t, v) for v in (s.c[:, 0], s.c[:, 1], s.nrm[:, 0], s.nrm[:, 1]))
    def at(s, t): return np.stack([s.sa(t), s.sz(t)], -1), np.stack([s.na(t), s.nz(t)], -1)
    def td(s, a, z):
        """(|x|, z) -> (t, d)"""
        a, z = np.abs(np.atleast_1d(a)).astype(float), np.atleast_1d(z).astype(float); j = np.argmin((a[:, None] - s.c[None, ::4, 0]) ** 2 + (z[:, None] - s.c[None, ::4, 1]) ** 2, 1) * 4; t = s.t[j]
        for _ in range(5): c, n = s.at(t); T = np.stack([-n[:, 1], n[:, 0]], 1); t = np.clip(t + ((np.stack([a, z], 1) - c) * T).sum(1), 0, s.len)
        c, n = s.at(t); return t, ((np.stack([a, z], 1) - c) * n).sum(1)
    def pos(s, t, d, y): c, n = s.at(t); return np.stack([-(c[..., 0] + n[..., 0] * d), np.broadcast_to(y, np.shape(c[..., 0])), c[..., 1] + n[..., 1] * d], -1)
class Field:
    """Höhenfeld D(s,q); fil = {Reihe: halbe Breite}: Knickreihen werden als kleine Rundung ausgeführt"""
    def __init__(f, m, fil=None):
        f.s = np.linspace(*m['s'][:2], m['s'][2]); f.rows = np.array(m['rows']) / 1e5; f.sub = m['sub']; D = np.array(m['D']) / 1e5; f.bD, f.bq, j, f.fil = [], [], 0, fil or {}
        for k, n in enumerate(f.sub): f.bD.append(RectBivariateSpline(f.s, np.linspace(0, 1, n + 1), D[:, j:j + n + 1], kx=3, ky=min(3, n), s=0)); f.bq.append(CubicSpline(f.s, f.rows[k])); j += n
        f.bq.append(CubicSpline(f.s, f.rows[-1]))
    def raw(f, s, q):
        Q = np.array([c(s) for c in f.bq]); b = np.clip((q[None] >= Q).sum(0) - 1, 0, len(f.sub) - 1); D = np.zeros(len(s))
        for k in range(len(f.sub)):
            m = b == k
            if m.any(): q0, q1 = Q[k][m], Q[k + 1][m]; w = (q[m] - q0) / (q1 - q0); wc = np.clip(w, 0, 1); D[m] = f.bD[k].ev(s[m], wc) + (f.bD[k].ev(s[m], wc, dy=1) * (w - wc) if ((w < 0) | (w > 1)).any() else 0)
        return D
    def __call__(f, s, q):
        s, q = np.broadcast_arrays(np.asarray(s, float), np.asarray(q, float)); sh = s.shape; s, q = np.clip(s.ravel(), f.s[0], f.s[-1]), q.ravel(); D = f.raw(s, q)
        for k, w in f.fil.items():
            u = q - f.bq[k](s); m = np.abs(u) < w
            if m.any():
                a, c, e = s[m], f.bq[k](s[m]), w * .08; p0, p1 = f.raw(a, c - w), f.raw(a, c + w); m0, m1 = (p0 - f.raw(a, c - w - e)) / e * 2 * w, (f.raw(a, c + w + e) - p1) / e * 2 * w; v = (u[m] + w) / (2 * w); D[m] = (2 * v ** 3 - 3 * v ** 2 + 1) * p0 + (v ** 3 - 2 * v ** 2 + v) * m0 + (3 * v ** 2 - 2 * v ** 3) * p1 + (v ** 3 - v ** 2) * m1
        return D.reshape(sh)
    def line(f, k, a, b, n=80, off=0.): s = np.linspace(a, b, n); return np.c_[s, f.bq[k](s) + off]
def fold(t, y):
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); out = np.zeros(t.shape)
    for P, J, w, rho in M['folds']:
        P, J = np.array(P), np.array(J, float); lo, hi = P.min(0) - w * 1.3, P.max(0) + w * 1.3; m = (t > lo[0]) & (t < hi[0]) & (y > lo[1]) & (y < hi[1])
        if not m.any(): continue
        Q = np.stack([t[m], y[m]], -1)[:, None]; A, B = P[None, :-1], P[None, 1:]; d = B - A; u = np.clip(((Q - A) * d).sum(-1) / (d * d).sum(-1), 0, 1); r = np.linalg.norm(Q - A - d * u[..., None], axis=-1); i = r.argmin(1); k = np.arange(len(i)); j = J[i] * (1 - u[k, i]) + J[i + 1] * u[k, i]; s = np.sqrt(r[k, i] ** 2 + rho ** 2) - rho; out[m] += j * w / 4 * np.clip(1 - s / w, 0, 1) ** 2
    return out
PATH = Path(M['plan']); L = PATH.len; FIL = {'ring': {2: .007, 3: .0035, 4: .007, 5: .0026, 6: .002}, 'hood': {2: .005}, 'tail': {1: .0022, 2: .002}}; FLD = {k: Field(v, FIL.get(k)) for k, v in M['fields'].items()}
def td(P): P = np.atleast_2d(np.asarray(P, float)); t, d = PATH.td(P[:, 0], P[:, 2]); return t, P[:, 1], d
def ty(P): t, y, d = td(P); return np.c_[t, y]
class Fn:
    """monotone Kurve y(x), außerhalb konstant"""
    def __init__(s, P): P = np.asarray(P, float); P = P[np.argsort(P[:, 0])]; k = np.r_[True, np.diff(P[:, 0]) > 1e-5]; s.x, s.y = P[k, 0], P[k, 1]; s.f = PchipInterpolator(s.x, s.y)
    def __call__(s, t): return s.f(np.clip(t, s.x[0], s.x[-1]))
    def pts(s, a, b, n=60): t = np.linspace(a, b, n); return np.c_[t, s(t)]
def sp(P, step=.004, closed=False):
    """glatter Linienzug durch Punkte; Punkte mit drittem Wert sind Ecken (zentripetale Catmull-Rom-Kurve)"""
    P = [tuple(p) for p in P]; P = [p for i, p in enumerate(P) if not i or np.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 1e-6]; out = []; cuts = [0] + [i for i in range(1, len(P) - 1) if len(P[i]) > 2] + [len(P) - 1]
    for a, b in zip(cuts, cuts[1:]):
        Q = np.array([p[:2] for p in P[a:b + 1]], float)
        if len(Q) == 2: n = max(1, int(np.ceil(np.linalg.norm(Q[1] - Q[0]) / .05))); C = Q[0] + (Q[1] - Q[0]) * np.linspace(0, 1, n + 1)[:, None]
        else:
            u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1) ** .5)]; T = np.zeros_like(Q); d = np.diff(Q, axis=0) / np.diff(u)[:, None]; h = np.diff(u); T[1:-1] = (d[:-1] * h[1:, None] + d[1:] * h[:-1, None]) / (h[1:] + h[:-1])[:, None]; T[0], T[-1] = 1.5 * d[0] - .5 * T[1], 1.5 * d[-1] - .5 * T[-2]; C = []
            for i in range(len(Q) - 1): n = max(2, int(np.ceil(np.linalg.norm(Q[i + 1] - Q[i]) / step))); w = np.linspace(0, 1, n + 1)[:-1, None]; H = h[i]; C.append((2 * w ** 3 - 3 * w ** 2 + 1) * Q[i] + (w ** 3 - 2 * w ** 2 + w) * H * T[i] + (-2 * w ** 3 + 3 * w ** 2) * Q[i + 1] + (w ** 3 - w ** 2) * H * T[i + 1])
            C = np.r_[np.concatenate(C), Q[-1:]]
        out.append(C if not out else C[1:])
    return np.concatenate(out)
