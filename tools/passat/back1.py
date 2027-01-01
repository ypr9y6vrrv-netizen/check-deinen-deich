# Backen, Schritt 1: Teile zusammenführen, Mittellinie schließen, Punkte verschweißen, Normalen des Lacks und der Scheiben glätten
import sys, os, pickle, json; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H_)
import numpy as np
from scipy.spatial import cKDTree
W_ = os.path.join(H_, '..'); AUS = os.path.join(W_, 'back'); os.makedirs(AUS, exist_ok=True)
KAR = 's d g1 g2 l1 t m rd t2 rr l dk z1 z2 z3 z4 z5'.split(); RAD = ['rad_f', 'rad_r', 'rad_b', 'rad_b2', 'rad_s', 'rad_s2']
# Stoff -> Zeichengruppe im Spiel
GR = dict(paint='lack', glass='glas', lens='klar', clear='klar', lensR='rotglas', led='led', tail='rueck', tail2='rueck', tail3='rueck', red='brems', disp='disp', plateF='plateF', plateR='plateR')
nz = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
def lade(f):
    for k, L in pickle.load(open(os.path.join(W_, f + '.pkl'), 'rb')).g.items():
        for V, N, F, uv in L: yield k, np.asarray(V, float), nz(np.asarray(N, float)), np.asarray(F, int), None if uv is None else np.asarray(uv, float)
def schweissen(V, N, M, UV, F, ep=6e-5, cosn=np.cos(np.radians(1.2))):
    """Punkte im Abstand < ep auf denselben Ort legen; bei gleicher Normale und gleichem Stoff zu einem Punkt machen"""
    def gruppen(n, P): 
        r = np.arange(n)
        def f(a):
            while r[a] != a: r[a] = r[r[a]]; a = r[a]
            return a
        for a, b in P:
            x, y = f(a), f(b)
            if x != y: r[max(x, y)] = min(x, y)
        return np.array([f(a) for a in range(n)])
    P = cKDTree(V).query_pairs(ep, output_type='ndarray'); g = gruppen(len(V), P); V = V[g]
    m = ((N[P[:, 0]] * N[P[:, 1]]).sum(1) > cosn) & (M[P[:, 0]] == M[P[:, 1]]) & (np.abs(UV[P[:, 0]] - UV[P[:, 1]]).max(1) < 1e-3); h = gruppen(len(V), P[m])
    u, r = np.unique(h, return_inverse=True); F = r[F]; ok = (F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2]); return V[u], N[u], M[u], UV[u], F[ok]
def glatt(V, N, F, s, st, d=.004):
    """Normalen über die Nachbarschaft mitteln, nur über Flächen ähnlicher Neigung (Kanten bleiben scharf); die Form ändert sich nicht"""
    T = V[F]; c = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); A = np.linalg.norm(c, axis=1) / 2; rng = np.random.default_rng(1)
    k = np.floor(A / d ** 2 + rng.random(len(A))).astype(int); i = np.repeat(np.arange(len(F)), k); a, b = rng.random((2, len(i))); q = a + b > 1; a[q], b[q] = 1 - a[q], 1 - b[q]; w = np.c_[1 - a - b, a, b]
    P = (T[i] * w[:, :, None]).sum(1); Q = nz((N[F[i]] * w[:, :, None]).sum(1)); m = np.abs(P[:, 0]) < 3.2 * s; P, Q = np.r_[P, P[m] * [-1, 1, 1]], np.r_[Q, Q[m] * [-1, 1, 1]]
    t = cKDTree(P); R = N.copy()
    for j in range(0, len(V), 4000):
        L = t.query_ball_point(V[j:j + 4000], 3 * s, workers=4); n = np.array([len(l) for l in L]); z = np.concatenate([np.asarray(l, int) for l in L]) if n.sum() else np.zeros(0, int); o = np.repeat(np.arange(len(L)), n)
        for _ in range(2):
            ref = R[j:j + 4000][o]; e = ((P[z] - V[j:j + 4000][o]) ** 2).sum(1) / (2 * s * s) + (1 - np.clip((Q[z] * ref).sum(1), -1, 1)) / np.radians(st) ** 2; g = np.exp(-e)[:, None] * Q[z]
            S = np.zeros((len(L), 3)); [np.add.at(S[:, c_], o, g[:, c_]) for c_ in range(3)]; S += N[j:j + 4000] * .2; R[j:j + 4000] = nz(S)
    return R
def sammeln(teile, rad=False):
    G = {}
    for f in teile:
        for (m, sd), V, N, F, uv in lade(f):
            g = GR.get(m, 'stoff'); k = (g, sd); G.setdefault(k, []).append((m, V, N, F, uv))
            # Rückseite der Fensterzierleiste: dunkle Kopie, damit der Spalt darunter dunkel bleibt
            if f == 'out_s' and m == 'chrome': G.setdefault(('stoff', sd), []).append(('dark', V - N * 4e-4, -N, F[:, ::-1], uv))
    R = {}
    for k, L in G.items():
        n = np.cumsum([0] + [len(l[1]) for l in L]); V = np.concatenate([l[1] for l in L]); N = np.concatenate([l[2] for l in L]); F = np.concatenate([l[3] + a for l, a in zip(L, n)]); M = np.concatenate([np.full(len(l[1]), ST.setdefault(l[0], len(ST))) for l in L])
        UV = np.concatenate([np.zeros((len(l[1]), 2)) if l[4] is None or k[0] != 'disp' else l[4] for l in L])
        if k[1] == 'B': m = np.abs(V[:, 0]) < 8e-4; V[m, 0] = 0; q = m & (np.abs(N[:, 0]) < .12); N[q, 0] = 0; N = nz(N)
        R[k] = schweissen(V, N, M, UV, F); print(k, len(F), '->', len(R[k][4]), 'Dreiecke', len(R[k][0]), 'Punkte', flush=True)
    return R
if __name__ == '__main__':
    ST = {}; K = sammeln(['out_' + f for f in KAR]); W = {}
    for f in RAD: W[f] = {k: v for k, v in sammeln([f]).items()}
    for k in K:
        if k[0] in ('lack', 'glas', 'rotglas', 'klar'):
            V, N, M, UV, F = K[k]; s, st = (.016, 2.6) if k[0] == 'lack' else (.030, 4.); N2 = glatt(V, N, F, s, st); a = np.degrees(np.arccos(np.clip((N * N2).sum(1), -1, 1))); print(k, 'Normalen geglättet: Median %.2f°, 95%% %.2f°, max %.1f°' % (np.median(a), np.percentile(a, 95), a.max()), flush=True); K[k] = (V, N2, M, UV, F)
    B = []
    for name, D in [('kar', K)] + list(W.items()):
        for (g, sd), (V, N, M, UV, F) in D.items():
            n = f'{name}_{g}_{sd}'; np.concatenate([V, N, UV], 1).astype('<f4').tofile(f'{AUS}/{n}.vtx'); F.astype('<u4').tofile(f'{AUS}/{n}.idx'); M.astype('u1').tofile(f'{AUS}/{n}.mat'); B.append(dict(n=n, teil=name, g=g, s=sd))
    json.dump(dict(stoffe=list(ST), B=B), open(f'{AUS}/liste.json', 'w')); print('Stoffe', list(ST))
