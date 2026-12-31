# was liegt hinter einem Bildpunkt? pix.py foto u,v u,v ...  (alle Treffer der Reihe nach: Material, Teil, Tiefe, Ort)
import sys, os, pickle, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from tri import C, ray
out = pickle.load(open(os.environ.get('OUT', 'out_h.pkl'), 'rb')); T = []
for (m, sd), L in out.g.items():
    for i, (V, N, F, uv) in enumerate(L):
        for s in ([1, -1] if sd == 'B' else [1]): T.append((m, sd, i, s, (V * [s, 1, 1])[F]))
for q in sys.argv[2:]:
    uv = np.array([[float(x) for x in q.split(',')]]); e, d = ray(C[sys.argv[1]], uv); d = d[0]; R = []
    for m, sd, i, s, P in T:
        a, b, c = P[:, 0], P[:, 1], P[:, 2]; e1, e2 = b - a, c - a; h = np.cross(d, e2); det = (e1 * h).sum(1); ok = np.abs(det) > 1e-12; f = np.where(ok, 1 / np.where(ok, det, 1), 0); sv = e - a; u = f * (sv * h).sum(1); Q = np.cross(sv, e1); v = f * (Q @ d); t = f * (e2 * Q).sum(1); k = ok & (u >= -1e-6) & (v >= -1e-6) & (u + v <= 1 + 1e-6) & (t > .1)
        for j in np.where(k)[0]: R.append((t[j], m, i, s, float((np.cross(e1[j], e2[j]) @ d) > 0)))
    R.sort(); t0 = R[0][0] if R else 0; print(q, '|', ' '.join(f"{m}#{i}{'' if s > 0 else 'r'}{'(R)' if b else ''}+{(t - t0) * 1000:.0f}" for t, m, i, s, b in R[:9]), '|', (e + d * t0).ravel().round(3))
