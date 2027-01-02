# Flächenwerkzeuge: Grundriss-Pfad, geglättete Fläche mit Knickreihen (dünne Platte auf krummlinigem Gitter)
import numpy as np, json, pickle
import scipy.sparse as sp, scipy.sparse.linalg as sla
from scipy.linalg import solveh_banded
from scipy.interpolate import PchipInterpolator, CubicSpline, splprep, splev, RectBivariateSpline
from ba import *

class Path:
    """Glatter Grundriss (a=|x|, z) von vorn Mitte bis hinten Mitte; t = Bogenlänge, N = Außennormale."""
    def __init__(s, pts, smooth=2e-5, n=2400):
        P = np.array(pts, float); m = np.array([-1, 1.])
        Q = np.r_[(P[1:4] * m)[::-1], P, (P[-4:-1] * m)[::-1]]                       # an der Mitte gespiegelt fortsetzen
        tck, u = splprep(Q.T, s=smooth * len(Q), k=5); uu = np.linspace(0, 1, 40000); C = np.array(splev(uu, tck)).T
        i0 = np.where(C[:, 0] >= 0)[0][0]; i1 = np.where(C[:, 0] >= 0)[0][-1]; C = C[i0:i1 + 1]
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; s.len = L[-1]; s.t = np.linspace(0, s.len, n)
        s.c = np.c_[np.interp(s.t, L, C[:, 0]), np.interp(s.t, L, C[:, 1])]; T = np.gradient(s.c, s.t, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
        s.nrm = np.c_[-T[:, 1], T[:, 0]] * -1; k = n // 2; s.nrm *= np.sign(s.nrm[k, 0]); s.nrm[0] = (0, -1); s.nrm[-1] = (0, 1)
        s.sa, s.sz = CubicSpline(s.t, s.c[:, 0]), CubicSpline(s.t, s.c[:, 1]); s.na, s.nz = CubicSpline(s.t, s.nrm[:, 0]), CubicSpline(s.t, s.nrm[:, 1])
    def at(s, t): return np.stack([s.sa(t), s.sz(t)], -1), np.stack([s.na(t), s.nz(t)], -1)
    def inv(s, a, z):
        """(a,z) -> (t, d): Fußpunkt auf dem Pfad"""
        a, z = np.atleast_1d(np.abs(a)).astype(float), np.atleast_1d(z).astype(float); out = np.zeros((len(a), 2))
        for i, (p, q) in enumerate(zip(a, z)):
            j = np.argmin((s.c[:, 0] - p) ** 2 + (s.c[:, 1] - q) ** 2); t = s.t[j]
            for _ in range(6):
                c, n = s.at(t); r = np.array([p, q]) - c; e = -(-r[0] * n[1] + r[1] * n[0]) * 1.0; T = np.array([-n[1], n[0]]); t = np.clip(t + r @ T * .8, 0, s.len)
            c, n = s.at(t); out[i] = t, (np.array([p, q]) - c) @ n
        return out
    def pos(s, t, d, y): c, n = s.at(t); return np.stack([-(c[..., 0] + n[..., 0] * d), y, c[..., 1] + n[..., 1] * d], -1)

class Field:
    """Skalares Feld D(s, v) auf Gitter s_i × Reihen v_j mit bekannter Quer-Koordinate q(s,v); kleinste Biegung, Knickreihen frei."""
    def __init__(f, s, rows, sub, crease):
        # rows: (nr, ns) Quer-Koordinate der Hauptreihen; sub: Unterteilungen je Band; crease: (nr, ns) 0..1 Knickstärke
        f.s = s; f.rows = np.array(rows, float); f.sub = sub; q = []; f.j = [0]; cr = []
        for k, n in enumerate(sub):
            w = np.linspace(0, 1, n + 1)[:-1]
            for i, a in enumerate(w): q.append(f.rows[k] * (1 - a) + f.rows[k + 1] * a); cr.append(crease[k] if i == 0 else np.zeros(len(s)))
            f.j.append(f.j[-1] + n)
        q.append(f.rows[-1]); cr.append(np.zeros(len(s))); f.q = np.array(q).T; f.cr = np.array(cr).T; f.ns, f.nv = f.q.shape
        if (np.diff(f.q, axis=1) <= 0).any(): i, j = np.where(np.diff(f.q, axis=1) <= 0); print('Reihen kreuzen sich bei s', s[i[:6]], 'Reihe', j[:6])
        f.R, f.C, f.V, f.B, f.m = [], [], [], [], 0
    def _add(f, idx, val, b, ok=None):
        # idx (n,k), val (n,k), b (n)
        n, k = idx.shape; r = np.repeat(np.arange(n) + f.m, k); f.R.append(r); f.C.append(idx.ravel()); f.V.append(np.broadcast_to(val, (n, k)).ravel()); f.B.append(np.broadcast_to(b, n)); f.m += n
    def bend(f, mu=10., ws=1., wq=1., wc=1., mask=None):
        ns, nv = f.ns, f.nv; I = np.arange(ns * nv).reshape(ns, nv); h = np.diff(f.s).mean(); hq = np.diff(f.q, axis=1); m = np.sqrt(mu)
        W = np.ones((ns, nv)) if mask is None else np.sqrt(mask)
        hh = np.empty((ns, nv)); hh[:, 1:-1] = (hq[:, 1:] + hq[:, :-1]) / 2; hh[:, 0] = hq[:, 0] / 2; hh[:, -1] = hq[:, -1] / 2
        w = (m * ws * np.sqrt(h * hh[1:-1]) / h ** 2 * W[1:-1]).ravel(); f._add(np.stack([I[:-2], I[1:-1], I[2:]], -1).reshape(-1, 3), np.stack([w, -2 * w, w], -1), 0.)
        a, b = hq[:, 1:], hq[:, :-1]; g = 2 / (a + b); w = m * wq * np.sqrt(h * (a + b) / 2) * (1 - f.cr[:, 1:-1]) * W[:, 1:-1]
        f._add(np.stack([I[:, :-2], I[:, 1:-1], I[:, 2:]], -1).reshape(-1, 3), np.stack([w * g / b, -w * g * (1 / a + 1 / b), w * g / a], -1).reshape(-1, 3), 0.)
        hc = (hq[1:] + hq[:-1]) / 2; w = (m * wc * np.sqrt(2 * h * hc) / (h * hc) * W[1:, 1:]).ravel()
        f._add(np.stack([I[:-1, :-1], I[1:, :-1], I[:-1, 1:], I[1:, 1:]], -1).reshape(-1, 4), np.stack([w, -w, -w, w], -1), 0.)
    def fair(f, lam):
        """Krümmungsänderung längs der Reihen klein halten (dritte Ableitung), lam je s-Lage"""
        ns, nv = f.ns, f.nv; I = np.arange(ns * nv).reshape(ns, nv); h = np.diff(f.s).mean(); hq = np.diff(f.q, axis=1); hh = np.empty((ns, nv)); hh[:, 1:-1] = (hq[:, 1:] + hq[:, :-1]) / 2; hh[:, 0] = hq[:, 0] / 2; hh[:, -1] = hq[:, -1] / 2
        w = (np.sqrt((lam[1:-2] + lam[2:-1]) / 2 * h * (hh[1:-2] + hh[2:-1]).T / 2).T / h ** 3).ravel(); f._add(np.stack([I[:-3], I[1:-2], I[2:-1], I[3:]], -1).reshape(-1, 4), np.stack([-w, 3 * w, -3 * w, w], -1), 0.)
    def loc(f, s, q):
        """Lage im Gitter: Zellen-Indizes und Gewichte"""
        s, q = np.atleast_1d(s).astype(float), np.atleast_1d(q).astype(float); i = np.clip(np.searchsorted(f.s, s) - 1, 0, f.ns - 2); a = np.clip((s - f.s[i]) / (f.s[i + 1] - f.s[i]), 0, 1); J = np.zeros((len(s), 4), int); W = np.zeros((len(s), 4)); ok = np.ones(len(s), bool)
        for n in range(len(s)):
            c = f.q[i[n]] * (1 - a[n]) + f.q[i[n] + 1] * a[n]; j = int(np.clip(np.searchsorted(c, q[n]) - 1, 0, f.nv - 2)); b = (q[n] - c[j]) / (c[j + 1] - c[j]); ok[n] = -.6 < b < 1.6; b = np.clip(b, 0, 1)
            J[n] = [i[n] * f.nv + j, (i[n] + 1) * f.nv + j, i[n] * f.nv + j + 1, (i[n] + 1) * f.nv + j + 1]; W[n] = [(1 - a[n]) * (1 - b), a[n] * (1 - b), (1 - a[n]) * b, a[n] * b]
        return J, W, ok
    def pin(f, s, q, d, sig, name=''):
        J, W, ok = f.loc(s, q); d = np.broadcast_to(np.asarray(d, float), len(J)); sig = np.broadcast_to(np.asarray(sig, float), len(J)); f.pins = getattr(f, 'pins', []); f.pins.append((name, J, W, d, ok, np.atleast_1d(s) * np.ones(len(J)), np.atleast_1d(q) * np.ones(len(J)), sig))
    def slope(f, s, row, k, sig, side):
        """Steigung dD/dq an einer Hauptreihe (side +1 darüber, -1 darunter)"""
        i = np.clip(np.round((np.atleast_1d(s) - f.s[0]) / (f.s[1] - f.s[0])).astype(int), 0, f.ns - 1); j = f.j[row]; a, b = (j, j + 1) if side > 0 else (j - 1, j); h = f.q[i, b] - f.q[i, a]; w = 1 / sig
        f._add(np.stack([i * f.nv + a, i * f.nv + b], -1), np.stack([-w / h, w / h], -1), np.asarray(k) * w)
    def solve(f, iters=3, scale=1.0, quiet=False):
        n0 = (list(f.R), list(f.C), list(f.V), list(f.B), f.m); wt = [np.ones(len(p[1])) for p in f.pins]
        for it in range(iters):
            f.R, f.C, f.V, f.B, f.m = list(n0[0]), list(n0[1]), list(n0[2]), list(n0[3]), n0[4]
            for (name, J, W, d, ok, s, q, sig), w in zip(f.pins, wt): k = ok; f._add(J[k], W[k] * (w[k] / sig[k])[:, None], d[k] * w[k] / sig[k])
            A = sp.csr_matrix((np.concatenate(f.V), (np.concatenate(f.R), np.concatenate(f.C))), (f.m, f.ns * f.nv)); b = np.concatenate(f.B); N = sp.tril(A.T @ A + 1e-9 * sp.eye(A.shape[1])).tocoo(); bw = int((N.row - N.col).max()); ab = np.zeros((bw + 1, A.shape[1])); ab[N.row - N.col, N.col] = N.data; x = solveh_banded(ab, A.T @ b, lower=True, overwrite_ab=True, check_finite=False); f.D = x.reshape(f.ns, f.nv)
            wt = []
            for name, J, W, d, ok, s, q, sig in f.pins: e = ((x[J] * W).sum(1) - d); wt.append(1 / (1 + (e / (3 * sig)) ** 2) ** .5)
        if not quiet:
            for (name, J, W, d, ok, s, q, sig) in f.pins:
                e = ((x[J] * W).sum(1) - d)[ok] * 1000
                if len(e): i = np.argmax(np.abs(e)); print(f'  {name:9s} n{len(e):3d} rms {np.sqrt((e ** 2).mean()):5.2f} max {e[i]:6.2f} mm bei s {s[ok][i]:.3f} q {q[ok][i]:.3f}' + (f'  ({(~ok).sum()} außerhalb)' if (~ok).any() else ''))
        f.fit(); return f
    def fit(f):
        """Splines je Band (zwischen Hauptreihen): D und q"""
        f.bD, f.bq = [], []
        for k, n in enumerate(f.sub):
            w = np.linspace(0, 1, n + 1); a, b = f.j[k], f.j[k + 1] + 1; f.bD.append(RectBivariateSpline(f.s, w, f.D[:, a:b], kx=3, ky=min(3, n), s=0)); f.bq.append(CubicSpline(f.s, f.rows[k]))
        f.bq.append(CubicSpline(f.s, f.rows[-1]))
    def band(f, s, q):
        Q = np.array([c(s) for c in f.bq]); return np.clip((q[None] >= Q).sum(0) - 1, 0, len(f.sub) - 1)
    def val(f, s, q, band=None, der=False):
        s, q = np.asarray(s, float), np.asarray(q, float); sh = np.broadcast(s, q).shape; s, q = np.broadcast_to(s, sh).ravel(), np.broadcast_to(q, sh).ravel(); s = np.clip(s, f.s[0], f.s[-1]); b = f.band(s, q) if band is None else np.broadcast_to(band, sh).ravel(); D = np.zeros(len(s)); Ds, Dq = np.zeros(len(s)), np.zeros(len(s))
        for k in range(len(f.sub)):
            m = b == k
            if not m.any(): continue
            q0, q1 = f.bq[k](s[m]), f.bq[k + 1](s[m]); h = q1 - q0; w = (q[m] - q0) / h; wc = np.clip(w, 0, 1); D[m] = f.bD[k].ev(s[m], wc); dw = f.bD[k].ev(s[m], wc, dy=1); D[m] += dw * (w - wc)
            if der: e = f.bD[k].ev(s[m], wc, dx=1); q0s, q1s = f.bq[k](s[m], 1), f.bq[k + 1](s[m], 1); Dq[m] = dw / h; Ds[m] = e - dw / h * (q0s + w * (q1s - q0s))
        return (D.reshape(sh), Ds.reshape(sh), Dq.reshape(sh)) if der else D.reshape(sh)
def smooth_curve(P, n=200, s=0.):
    P = np.array(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; q = np.linspace(0, L[-1], n); return np.stack([PchipInterpolator(L, P[:, i])(q) for i in range(P.shape[1])], 1)
# Falten: Knicke quer zu den Reihen (hintere Stoßfängerecke) als feste Zusatzform; das Feld rechnet nur den glatten Rest
FOLDS = [([(5.29, .5915), (5.235, .5945), (5.19, .602), (5.145, .625), (5.10, .655), (5.076, .678), (5.066, .70), (5.073, .73), (5.087, .775), (5.103, .82), (5.118, .86)], [0, .35, .62, .66, .62, .52, .46, .44, .40, .34, .0], .075, .006)]
def fold(t, y):
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); out = np.zeros(t.shape)
    for P, J, w, rho in FOLDS:
        P, J = np.array(P), np.array(J, float); m = (np.abs(t - 5.15) < .3) & (y > .45) & (y < .98)
        if not m.any(): continue
        Q = np.stack([t[m], y[m]], -1)[:, None]; A, B = P[None, :-1], P[None, 1:]; d = B - A; u = np.clip(((Q - A) * d).sum(-1) / (d * d).sum(-1), 0, 1); r = np.linalg.norm(Q - A - d * u[..., None], axis=-1); i = r.argmin(1); k = np.arange(len(i)); j = J[i] * (1 - u[k, i]) + J[i + 1] * u[k, i]; s = np.sqrt(r[k, i] ** 2 + rho ** 2) - rho; out[m] += j * w / 4 * np.clip(1 - s / w, 0, 1) ** 2
    return out
class FoldField(Field):
    def pin(f, s, q, d, sig, name=''): super().pin(s, q, np.asarray(d, float) - fold(s, q), sig, name)
    def val(f, s, q, band=None, der=False):
        r = super().val(s, q, band, der)
        if not der: return r + fold(s, q)
        h = 2e-4; s, q = np.asarray(s, float), np.asarray(q, float); return r[0] + fold(s, q), r[1] + (fold(s + h, q) - fold(s - h, q)) / 2 / h, r[2] + (fold(s, q + h) - fold(s, q - h)) / 2 / h
