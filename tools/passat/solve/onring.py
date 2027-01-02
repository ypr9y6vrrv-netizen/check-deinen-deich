import numpy as np
from base import PATH; from tri import ray, C
def path_td(a, z):
    """schnell: (t,d) für viele Punkte über nächsten Pfadpunkt"""
    a, z = np.abs(a), np.asarray(z); d2 = (a[:, None] - PATH.c[None, ::4, 0]) ** 2 + (z[:, None] - PATH.c[None, ::4, 1]) ** 2; j = np.argmin(d2, 1) * 4; t = PATH.t[j]
    for _ in range(4): c, n = PATH.at(t); T = np.stack([-n[:, 1], n[:, 0]], 1); t = np.clip(t + ((np.stack([a, z], 1) - c) * T).sum(1), 0, PATH.len)
    c, n = PATH.at(t); return t, ((np.stack([a, z], 1) - c) * n).sum(1)
def hitring(ph, uv, D=0., mir=False, near=(4, 14)):
    """Sehstrahl mit Ringfläche d = D(t,y) schneiden -> (t, y, x, z)"""
    e, d = ray(C[ph], uv); out = []
    f = D if callable(D) else (lambda t, y: np.full(len(t), float(D)))
    for w in d:
        k = np.linspace(near[0] * .15 if ph == 'p20' else near[0], near[1] + (10 if ph == 'p12' else 0), 1500); P = e + w * k[:, None]; ok = (P[:, 0] < 0.0) if not mir else (P[:, 0] > 0); m = ok & (np.abs(P[:, 0]) < 1.2) & (np.abs(P[:, 2]) < 2.9) & (P[:, 1] > .05) & (P[:, 1] < 1.7)
        if m.sum() < 3: out.append([np.nan] * 4); continue
        k = k[m]; P = P[m]; t, dd = path_td(P[:, 0], P[:, 2]); g = dd - f(t, P[:, 1]); s = np.where((g[:-1] > 0) & (g[1:] <= 0))[0]
        if not len(s): out.append([np.nan] * 4); continue
        lo, hi = k[s[0]], k[s[0] + 1]
        for _ in range(18):
            q = (lo + hi) / 2; p = e + w * q; t, dd = path_td(p[None, 0], p[None, 2])
            if dd[0] - f(t, p[None, 1])[0] > 0: lo = q
            else: hi = q
        out.append([t[0], p[1], p[0], p[2]])
    return np.array(out)
