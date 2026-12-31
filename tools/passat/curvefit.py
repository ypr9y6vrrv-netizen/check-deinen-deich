# Raumkurve P(s) aus Kantenzügen in mehreren Fotos: kleinste Summe der Abstände Projektion ↔ gelesene Kante
import sys, os; sys.path.append(os.getcwd())
import numpy as np; from tri import C, project; from scipy.optimize import least_squares; from scipy.interpolate import CubicSpline
def pdist(P, Q):
    """Vorzeichenabstand der Punkte P zum Linienzug Q (nur wo der Fußpunkt innerhalb liegt)"""
    A, B = Q[:-1], Q[1:]; d = B - A; w = P[:, None] - A[None]; t = (w * d).sum(-1) / (d * d).sum(-1); tc = np.clip(t, 0, 1); e = w - tc[..., None] * d; r = np.linalg.norm(e, axis=-1); i = r.argmin(1); k = np.arange(len(P)); cr = d[i, 0] * w[k, i, 1] - d[i, 1] * w[k, i, 0]; return r[k, i] * np.sign(cr)
def fit(obs, zk, x0, smooth=20., n=80):
    """obs: {foto: punkte}; foto mit '+' = rechte Seite; Kurve x(z), y(z) mit Stützstellen zk"""
    zk = np.asarray(zk, float); z = np.linspace(zk[0], zk[-1], n); cur = lambda q: np.c_[CubicSpline(zk, q[:len(zk)])(z), CubicSpline(zk, q[len(zk):])(z), z]
    def res(q, full=False):
        P = cur(q); R = {}
        for ph, O in obs.items(): uv, _ = project(C[ph[:3]], P * ([-1, 1, 1] if '+' in ph else [1, 1, 1])); R[ph] = pdist(np.array(O, float), uv)
        if full: return R
        dd = [np.diff(np.diff(q[k:k + len(zk)]) / np.diff(zk)) for k in (0, len(zk))]; return np.concatenate([*R.values(), np.concatenate(dd) * smooth])
    s = least_squares(res, np.asarray(x0, float).T.ravel(), x_scale=.01, loss='soft_l1'); return cur(s.x), res(s.x, True), s.x.reshape(2, -1).T
