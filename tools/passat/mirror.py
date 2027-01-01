# Außenspiegel: Gehäuse aus gemessenen Querschnitten, Kappe in Wagenfarbe, Blinkerstreifen, schwarze Unterschale, Fuß, Glas
from side import *; import json, os
from numpy.polynomial import Polynomial as _Po
_J = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mirror.json'))); _q = np.array(_J['q']); KS = np.array([0, .05, .16, .35, .55, .75, .90, .97, 1.]); nk = len(KS); _r = _q[3 * nk + 3:3 * nk + 9]
_c, _h, _zr, _dep = PchipInterpolator(KS, _q[:nk]), PchipInterpolator(KS, _q[nk:2 * nk]), _Po(_q[2 * nk:2 * nk + 3]), PchipInterpolator(KS, _q[2 * nk + 3:3 * nk + 3])
def shell(s, w, off=0.):
    """s: innen 0 … Spitze 1, w: -1 unten hinten … 0 vorn … 1 oben hinten"""
    s, w = np.broadcast_arrays(np.asarray(s, float), np.asarray(w, float)); xi, xo, e1, e2, lean, up = _r; ph = w * np.pi / 2; S_, K = np.sin(ph), np.cos(ph); Y = np.sign(S_) * np.abs(S_) ** (2 / e1); Z = np.abs(K) ** (2 / e2); h = _h(s); y = _c(s) + h * Y + up * Z * h; z = _zr(s) - _dep(s) * Z + lean * (y - 1.01); return np.stack([xi + (xo - xi) * s, y, z], -1)
YS = PchipInterpolator([-1.06, -1.04, -1.0, -.95, -.90, -.86, -.83], [.997, .993, .983, .978, .9765, .979, .981])      # Unterkante Kappe
def wsplit(s, dy=0.):
    """w der Trennlinie: Höhe y = YS + dy auf der Vorderseite"""
    s = np.atleast_1d(s); lo, hi = np.full(s.shape, -.98), np.full(s.shape, .98)
    for _ in range(40): m = (lo + hi) / 2; P = shell(s, m); f = P[:, 1] < YS(P[:, 0]) + dy; lo, hi = np.where(f, m, lo), np.where(f, hi, m)
    return (lo + hi) / 2
def rs3(P, n): P = np.asarray(P, float); u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, u[-1], n); return np.stack([np.interp(t, u, P[:, j]) for j in range(3)], 1)
def kappenrand(out, ot):
    """Lackierter Rand der Kappe, von hinten neben dem schwarzen Rahmen sichtbar; nach vorn versetzt, damit der Umriss von vorn bleibt"""
    ot = np.roll(ot, -int(np.argmin(ot[:, 1])), axis=0); c = ot[:, :2].mean(0); d = ot[:, :2] - c; n = d / np.linalg.norm(d, axis=1)[:, None]; s_ = (ot[:, 0] - _r[0]) / (_r[1] - _r[0])
    weich = lambda v, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
    o = np.minimum((.012 * weich(n[:, 0] * np.sign(_r[1] - _r[0]), .2, .85) + .0042 * weich(n[:, 1], .3, .9) * weich(s_, .15, .45)) * weich(n[:, 1], -.4, 0.), .014)
    g_ = np.exp(-.5 * (np.arange(-9, 10) / 3.5) ** 2); o = np.convolve(np.pad(o, 9, 'edge'), g_ / g_.sum(), 'valid'); i = np.where(o > .0003)[0]; i0, i1 = max(i[0] - 1, 0), min(i[-1] + 1, len(o) - 1); G = []
    for f, z in ((0., .0004), (.72, -.006), (1., -.018), (.72, -.032), (-.3, -.043)):
        P = ot.copy(); P[:, :2] += n * (o * f)[:, None]; P[:, 2] += z; G.append(P[i0:i1 + 1])
    m = np.r_[c, ot[:, 2].mean() - .018]; grid(out, 'paint', np.array(G), ref=lambda g: g - m)
def mirror(out, q=1.):
    sg = np.r_[0, .008, .02, .035, .05, np.linspace(.08, .90, max(8, int(16 / q))), .93, .955, .975, .99, 1.]; C0 = shell(np.array([.45]), np.array([0.]))[0] + [0, 0, .05]; ref = lambda g: g - C0
    ws = wsplit(sg); g_ = .0022
    def area(mat, a, b, n, sharp=(), inn=0.):
        W = a[:, None] + (b - a)[:, None] * np.linspace(0, 1, n)[None]; G = shell(sg[:, None], W); nn = nz(np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1))); grid(out, mat, G.transpose(1, 0, 2), sharp=sharp, ref=ref)
    we_ = wsplit(sg, g_); wk = wsplit(sg, .0168); one = np.ones(len(sg)); low = lambda P: P - .0007 * nz(P - C0)     # unteres Band minimal zurückgesetzt
    B_ = np.array([low(shell(sg, we_ + (wk - we_) * f)) for f in (0, .5, 1.)] + [shell(sg, wk + .006)]); grid(out, 'paint', B_, sharp=(2,), ref=ref)
    area('paint', wk + .006, one, 14); area('dark', ws - .004, we_ + .004, 2); area('matt', -one, ws, 13)
    # Stirnflächen: innen schwarz/Lack, an der Spitze in Kappe, Blinker und Unterschale geteilt
    for s0 in (0., 1.):
        w0, w1 = wsplit([s0])[0], wsplit([s0], .0165)[0]
        for a, b, mt in ((-1, w0, 'matt'), (w0, w1, 'paint' if s0 == 0 else 'lampW'), (w1, 1, 'paint')): w = np.linspace(a, b, 8); R = shell(s0, w); Q = R.copy(); Q[:, 2] = np.maximum(R[:, 2], _zr(s0) - .002); grid(out, mt, np.array([R, Q]), ref=lambda g: np.broadcast_to(np.array([1. if s0 == 0 else -1., 0, 0]), g.shape))
    # Blinkerstreifen: klares Band auf der Kappe
    k = np.r_[np.linspace(.31, .39, 9), np.linspace(.41, 1., 20)]; lo = wsplit(k, .0024); hi = wsplit(k, .0165); f = np.clip((k - .31) / .075, 0, 1); hi = lo + (hi - lo) * np.sqrt(np.maximum(f * (2 - f), .002)); G = []
    for a, o in ((0, -.0010), (0, .0006), (.12, .0013), (.5, .0016), (.88, .0013), (1, .0006), (1, -.0010)): P = shell(k, lo + (hi - lo) * a); e = 1e-3; k1 = np.minimum(k + e, 1.); n = nz(np.cross(shell(k1, lo + (hi - lo) * a) - shell(k1 - 2 * e, lo + (hi - lo) * a), shell(k, lo + (hi - lo) * a + e) - P)); n *= np.sign((n * (P - C0)).sum(1))[:, None]; G.append(P + n * o)
    grid(out, 'lampW', np.array(G), sharp=(1, 5), ref=ref)
    # Blende um das Glas: Ring am hinteren Rand, Glas etwas zurückgesetzt
    ot = np.r_[shell(sg, 1.), shell(1., np.linspace(1, -1, 13))[1:-1], shell(sg[::-1], -1.), shell(0., np.linspace(-1, 1, 13))[1:-1]]; ot = np.c_[ot[:, :2], _zr((ot[:, 0] - _r[0]) / (_r[1] - _r[0]))]; ot = rs3(np.r_[ot, ot[:1]], 121)[:-1]
    kappenrand(out, ot)
    g = _J['glas']
    g = np.array(g); g = np.c_[sp(np.r_[g[:, :2], g[:1, :2]], .004), np.zeros(len(sp(np.r_[g[:, :2], g[:1, :2]], .004)))][:-1]; g[:, 2] = _zr((g[:, 0] - _r[0]) / (_r[1] - _r[0])) - .012; c = g.mean(0); an = lambda P: np.arctan2(P[:, 1] - c[1], P[:, 0] - c[0]); o = np.argsort(an(ot)); i = np.argsort(an(g)); ot, g = ot[o], g[i]; th = np.linspace(-np.pi, np.pi, 73)[:-1]; per = lambda P: np.stack([np.interp(th, an(P), P[:, j], period=2 * np.pi) for j in range(3)], 1); ot, g = per(ot), per(g)
    zv = np.array([0, 0, 1.]); mid = ot + (g - ot) * .75; rows = [ot, ot + zv * .0022 + (g - ot) * .10, ot + (g - ot) * .55 + zv * .0012, g + (ot - g) * .10 + zv * .004, g + zv * 0]; cl = lambda P: np.r_[P, P[:1]]
    grid(out, 'matt', np.array([cl(r) for r in rows]), sharp=(3,), ref=lambda G: np.broadcast_to(zv, G.shape)); # gewölbtes Spiegelglas (Halbmesser 1,3 m): Normalen aus der Kugel, nicht aus den Dreiecken
    th2 = np.linspace(-np.pi, np.pi, 73); R = np.linspace(1, 0, 7); W = np.array([cl(c + (g - c) * r + zv * (.0006 if r > .99 else 0)) for r in R[:-1]]); d = W - c; W[..., 2] += -.0008 - .5 * (d[..., 0] ** 2 + d[..., 1] ** 2) / 1.3 + .5 * ((g - c)[:, :2] ** 2).sum(1).max() / 1.3
    V = np.r_[W.reshape(-1, 3), [W[-1].mean(0)]]; N = nz(np.c_[(V - c)[:, 0] / 1.3, (V - c)[:, 1] / 1.3, np.ones(len(V))] + [0, 0, 0]); tilt = nz(np.cross(*(lambda q: (q[1] - q[0], q[2] - q[0]))(g[[0, 24, 48]]))); tilt = tilt * np.sign(tilt[2]); N = nz(N + np.r_[tilt[:2] / tilt[2], 0]); k = W.shape[1]; F = []
    for i in range(len(W) - 1):
        for j in range(k - 1): a_, b_ = i * k + j, (i + 1) * k + j; F += [(a_, a_ + 1, b_ + 1), (a_, b_ + 1, b_)]
    F += [((len(W) - 1) * k + j, (len(W) - 1) * k + j + 1, len(V) - 1) for j in range(k - 1)]; F = np.array(F); q_ = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); m_ = (q_ * N[F[:, 0]]).sum(1) < 0; F[m_] = F[m_][:, ::-1]; out.add('mglas', V, N, F)
    # Fuß: von der Tür zur Unterschale
    K = sp([(2.1135, .931), (2.1225, .905), (2.140, .8975), (2.160, .8965), (2.172, .905), (2.1745, .935), (2.167, .9555), (2.136, .9575), (2.1135, .931)], .006); K = resamp(K, 41); A = fend(K[:, 0], K[:, 1], -.004, True); A2 = fend(K[:, 0], K[:, 1], .004, True); c2 = A2.mean(0)
    d2 = A2 - c2; a_ = np.arctan2(d2[:, 1], d2[:, 2]); B0 = np.array([-.877, .9530, -.706]); B = B0 + np.cos(a_)[:, None] * np.array([-.004, .004, .037]) + np.sin(a_)[:, None] * np.array([.026, .010, 0.]); R = [A]
    for f in np.linspace(0, 1, 8): R.append(A2 * (1 - f) + B * f)
    cf = np.array(R).mean((0, 1)); grid(out, 'matt', np.array(R), ref=lambda G: G - G.mean(1, keepdims=True), sharp=(1,))
