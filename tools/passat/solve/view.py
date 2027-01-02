# Prüfansicht: Strahlenverfolgung (Embree) mit den gelösten Kameras, Lack-Spiegelung, Kantenüberlagerung auf dem Foto
import numpy as np, cv2, pickle, os
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
from tri import ray, C as CAM
MAT = {'paint': (.62, .02, .05), 'glass': (.05, .06, .07), 'black': (.03, .03, .035), 'chrome': (.75, .77, .8), 'red': (.45, .01, .02), 'lens': (.5, .52, .55), 'tire': (.05, .05, .055), 'rim': (.6, .62, .65), 'dark': (.015, .015, .018), 'white': (.9, .9, .9), 'amber': (.8, .35, .05)}
class Scene:
    def __init__(s): s.V, s.F, s.N, s.M, s.names, s.n = [], [], [], [], [], 0
    def add(s, V, F, N=None, mat='paint', mirror=True):
        V, F = np.asarray(V, float), np.asarray(F, int)
        if not len(F): return
        if N is None: N = vnormals(V, F)
        for m in ((1, -1) if mirror else (1,)):
            if mat not in s.names: s.names.append(mat)
            s.V.append(V * [m, 1, 1]); s.N.append(N * [m, 1, 1]); s.F.append((F if m > 0 else F[:, ::-1]) + s.n); s.M.append(np.full(len(F), s.names.index(mat))); s.n += len(V)
    def build(s): s.v, s.f, s.nr, s.m = np.concatenate(s.V), np.concatenate(s.F), np.concatenate(s.N), np.concatenate(s.M); s.sc = rs.EmbreeScene(); TriangleMesh(s.sc, s.v.astype(np.float32), s.f.astype(np.int32)); return s
    def cast(s, o, d): h = s.sc.run(o.astype(np.float32), d.astype(np.float32), output=True); return h['primID'], h['u'], h['v'], h['tfar']
def vnormals(V, F): n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], n) for i in range(3)]; return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def env(r):
    """Studio: heller Himmel, Lichtbänder, dunkler Boden"""
    y = r[:, 1]; a = np.arctan2(r[:, 0], r[:, 2]); sky = np.clip(.55 + .5 * y, 0, 1.1); g = np.where(y > 0, sky, .16 + .1 * np.exp(y * 6)); g = np.where((y > .04) & (y < .16), .28, g); g += np.where((y > .55) & (y < .7) & (np.abs(np.sin(a * 2)) < .8), .7, 0); return g
def render(S, cam, x0, y0, x1, y1, k=1., zebra=False):
    w, h = int((x1 - x0) * k), int((y1 - y0) * k); uu, vv = np.meshgrid(x0 + (np.arange(w) + .5) / k, y0 + (np.arange(h) + .5) / k); e, d = ray(cam, np.c_[uu.ravel(), vv.ravel()]); o = np.broadcast_to(e, d.shape)
    f, u, v, t = S.cast(o, d); hit = f >= 0; img = np.ones((len(d), 3)) * .82; N = np.zeros((len(d), 3)); mid = np.full(len(d), -1); q = f[hit]; T = S.f[q]; a, b = u[hit][:, None], v[hit][:, None]
    n = S.nr[T[:, 0]] * (1 - a - b) + S.nr[T[:, 1]] * a + S.nr[T[:, 2]] * b; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; dh = d[hit]; back = (n * dh).sum(1) > 0; n[back] *= -1
    c = np.array([MAT.get(x, (.5, .5, .5)) for x in S.names])[S.m[q]]; r = dh - 2 * (n * dh).sum(1)[:, None] * n; fr = .05 + .95 * (1 - np.clip(-(n * dh).sum(1), 0, 1)) ** 5; L = np.array([.35, .85, -.25]); L /= np.linalg.norm(L); dif = .35 + .25 * n[:, 1] + .55 * np.clip(n @ L, 0, 1)
    metal = np.isin(S.m[q], [i for i, x in enumerate(S.names) if x in ('chrome', 'rim')]); matt = np.isin(S.m[q], [i for i, x in enumerate(S.names) if x in ('tire', 'black')])
    if zebra: g = (np.sin(r[:, 1] * 40) > 0).astype(float); col = np.repeat(g[:, None], 3, 1) * .9
    else: E = env(r)[:, None]; col = np.where(metal[:, None], c * E * 1.1, c * dif[:, None] + np.where(matt, .15, 1.)[:, None] * fr[:, None] * E)
    if os.environ.get('RUECK'): gn = np.cross(S.v[T[:, 1]] - S.v[T[:, 0]], S.v[T[:, 2]] - S.v[T[:, 0]]); zw = np.isin(S.m[q], [i for i, x in enumerate(S.names) if x in ('gloss', 'black', 'seal', 'matt', 'dark', 'liner', 'inner', 'trim', 'lampD', 'lampK', 'lampK2', 'lampG', 'lampW', 'led', 'comb', 'silver', 'tail', 'tail2', 'tail3', 'glass', 'clear', 'lens', 'mglas')]); col[((gn * dh).sum(1) > 0) & ~zw] = (0, 1, 0); g_ = ((gn * dh).sum(1) > 0) & ~zw; X_ = o[hit][g_] + dh[g_] * t[hit][g_][:, None]; m_ = S.m[q][g_]; print('RUECKLISTE', cam if isinstance(cam, str) else '', {S.names[i]: (int((m_ == i).sum()), np.median(X_[m_ == i], 0).round(3).tolist()) for i in np.unique(m_)})
    img[hit] = col; N[hit] = n; mid[hit] = S.m[q]; dep = np.where(hit, t, 50.); return (np.clip(img, 0, 1) ** (1 / 1.6)).reshape(h, w, 3), N.reshape(h, w, 3), mid.reshape(h, w), dep.reshape(h, w)
def edges(N, mid, dep):
    e = np.zeros(mid.shape, bool)
    for ax in (0, 1): q = np.abs(np.diff(dep, axis=ax)) > .03; m = np.diff(mid, axis=ax) != 0; n = (np.diff(N, axis=ax) ** 2).sum(2) > .05; z = q | m | n; pad = [(0, 0), (0, 0)]; pad[ax] = (0, 1); e |= np.pad(z, pad)
    return e
def photo(ph, x0, y0, x1, y1, k): im = cv2.imread(f'ref/{ph}_1920.jpg'); M = np.float32([[k, 0, -x0 * k], [0, k, -y0 * k]]); return cv2.warpAffine(im, M, (int((x1 - x0) * k), int((y1 - y0) * k)), flags=cv2.INTER_CUBIC)
def lines(im, ph, Ls, x0, y0, k, col=(0, 0, 255), th=1, mirror=True):
    from ba import project
    for P in Ls:
        for m in ((1, -1) if mirror else (1,)): uv, z = project(CAM[ph], np.asarray(P) * [m, 1, 1]); cv2.polylines(im, [np.int32((uv - [x0, y0]) * k * 8)], False, col, th, cv2.LINE_AA, 3)
def compare(S, ph, box, k, out, zebra=False, stack='v', Ls=()):
    img, N, mid, dep = render(S, CAM[ph], *box, k, zebra); im = (img[:, :, ::-1] * 255).astype(np.uint8); p = photo(ph, *box, k); q = p.copy(); q[edges(N, mid, dep)] = (0, 0, 255); lines(q, ph, Ls, box[0], box[1], k, (0, 220, 0)); cv2.imwrite(out, np.concatenate([im, q], 0 if stack == 'v' else 1))
