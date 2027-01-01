# Heckstoßfänger mit Ladekante, Leiste, Diffusor, Blenden und Rückstrahler
from tail import *; from tail import _LD
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
F3 = FLD['ring'].bq[3]
# Außenkante des Stoßfängers an der Heckklappe, in einem Zug von der Leuchte bis zur Mitte: oben 4 mm neben der Klappenkante, zur Ecke hin freistehend, unten Kante der Ladefläche (lade.json)
def _kante():
    from scipy.ndimage import gaussian_filter1d as G1
    T = np.array(_LD['T']); T = T[T[:, 1].argsort()]; T = T[T[:, 1] > .655]; g = np.array(GAPL[:2])[::-1] + [-.00175, 0]; T = np.r_[T, np.c_[-g[:, 0], g[:, 1], TAIL(g[:, 0], g[:, 1])]]; T = np.r_[T, [T[-1] + (T[-1] - T[-2]) * .6]]
    f = np.r_[0, np.cumsum(np.linalg.norm(np.diff(T, axis=0), axis=1))]; u = np.arange(0, f[-1], .0015); T = np.stack([G1(np.interp(u, f, T[:, i]), 2, mode='nearest') for i in range(3)], 1); s = nz(np.gradient(T, axis=0)); e = 1e-3
    N = nz(np.c_[(TAIL(-T[:, 0] + e, T[:, 1]) - TAIL(-T[:, 0] - e, T[:, 1])) / (2 * e), -(TAIL(-T[:, 0], T[:, 1] + e) - TAIL(-T[:, 0], T[:, 1] - e)) / (2 * e), np.ones(len(T))]); n = nz(np.cross(s, N)); n *= np.sign(-n[:, :1]); n = nz(G1(n, 4, axis=0, mode='nearest')); A = T + n * .0040; A = A[np.r_[True, np.diff(np.maximum.accumulate(A[:, 1])) > 0]]
    E = np.array(_LD['E'])[::-1]; k = E[:, 1] < .66; h = np.linspace(.66, .8526, 130); m = np.stack([np.interp(h, E[k.argmin() - 3:, 1], E[k.argmin() - 3:, i]) for i in range(3)], 1); a = np.stack([np.interp(h, A[:, 1], A[:, i]) for i in range(3)], 1); w = ss(.668, .700, h)[:, None]; Q = np.r_[E[k], m * (1 - w) + a * w]
    f = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; u = np.r_[np.linspace(0, .40, 60), np.arange(.402, f[-1], .002), f[-1]]; Q = np.stack([np.interp(u, f, Q[:, i]) for i in range(3)], 1); q = G1(Q, 2, axis=0, mode='nearest'); q[0] = Q[0]; q[-1] = Q[-1]; t, y, d = td(q[::-1]); k = np.r_[True, np.diff(np.maximum.accumulate(t)) > 1e-5]; return t[k], y[k], d[k]
_t, _y, _d = _kante(); _ob = _y > .69; gapD = lambda y: np.interp(y, _y[_ob][::-1], _d[_ob][::-1]); gapT = lambda y: np.interp(y, _y[_ob][::-1], _t[_ob][::-1]); TS = float(gapT(.697)); _k = _t > TS + 1e-5; _GT, _GY, _GD = np.r_[TS, _t[_k]], np.r_[.697, _y[_k]], np.r_[float(gapD(.697)), _d[_k]]
TE = PATH.len; QH = .11
# weiche Fortsetzung der Schulter nach hinten: Abweichung der Fuge wird nach unten hin über t verschliffen
_u = np.linspace(5.10, TE + .20, 1200); _uc = np.minimum(_u, 2 * TE - _u); _dlT = gapD(np.array([.697])) - Dfen(gapT(np.array([.697])), np.array([.697]))
_kl = lambda t: ss(5.205, 5.352, t); _Eg = np.where(_uc > TS, np.interp(_uc, _GT, _GD) - (Dfen(_uc, np.full(1200, .697)) + _dlT * _kl(_uc)), 0.); _Yg = np.where(_uc > TS, np.interp(_uc, _GT, _GY) - .697, 0.)
_A2 = {k: __import__('scipy.interpolate', fromlist=['x']).PchipInterpolator(_u, F).antiderivative(2) for k, F in (('Y', _Yg), ('E', _Eg))}
def _avg(F, t, w):
    """Mittel von F um t mit dreieckiger Gewichtung der halben Breite w (genau über die zweite Stammfunktion)"""
    w = np.maximum(w, 3e-3); f = _A2['Y' if F is _Yg else 'E']; return (f(t + w) - 2 * f(t) + f(t - w)) / w ** 2
def clampsoft(u, k=.16): return np.where(u < 1 - k, u, np.where(u > 1 + k, 1., u - (u - 1 + k) ** 2 / (4 * k)))
def shell(t, q):
    """(t, q) -> (y, D); q = Höhe unter der Schulterkante, darüber 0…QH bis zur weichen Falte bzw. Heckklappenfuge"""
    t, q = np.broadcast_arrays(np.asarray(t, float), np.asarray(q, float)); yc = F3(t); v = np.clip(q / QH, 0, None); w = .075 * np.clip(1 - v, 0, 1); v1 = np.minimum(v, 1); dy = _avg(_Yg, t, w) * v1; e = _avg(_Eg, t, w) * v1 ** 1.0
    y = np.where(q <= 0, yc + q, np.where(v <= 1, yc + v1 * (.697 - yc) + dy, .697 + (q - QH) + dy)); yr = np.where(q <= 0, yc + q, np.where(v <= 1, yc + v1 * (.697 - yc), .697 + (q - QH))); D = Dfen(t, yr); yy = np.maximum(yr, .697); dl = gapD(yy) - Dfen(gapT(yy), yy); u = (yr - yc) / (.697 - yc); return y, D + np.where(q > 0, dl * clampsoft(np.maximum(u, 0)) * _kl(t) + e, 0)
def y2q(t, y):
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); yc = F3(t); q = np.where(y <= yc, y - yc, np.where(y < .697, (y - yc) / (.697 - yc) * QH, y - .697 + QH)); m = (t > 5.29) & (y > yc)
    if m.any():
        lo, hi = np.zeros(m.sum()), np.full(m.sum(), .30)
        for _ in range(40): mi = (lo + hi) / 2; k = shell(t[m], mi)[0] < y[m]; lo = np.where(k, mi, lo); hi = np.where(k, hi, mi)
        q = q + 0.; q[m] = lo
    return q
# Oberteil über der Schulterkante als glattes Raster, Kante selbst als Rundung zwischen beiden Teilen
_tg = np.r_[np.linspace(4.44, 5.28, 70), np.linspace(5.28, 5.50, 64)[1:], np.linspace(5.50, TE + .03, 52)[1:]]; _qg = np.r_[np.linspace(0, QH, 22), np.linspace(QH, .275, 26)[1:]]; _TT, _QQ = np.meshgrid(_tg, _qg, indexing='ij'); _uy, _uD = shell(np.minimum(_TT, 2 * TE - _TT), _QQ + 1e-5); _sy = RectBivariateSpline(_tg, _qg, _uy, s=0); _sD = RectBivariateSpline(_tg, _qg, _uD, s=len(_tg) * len(_qg) * (1.5e-4) ** 2)
# Hintere Ecke: glatte Flächen zwischen den im Foto gemessenen Kanten (Plattenausgleich mit Gelenken an den Kanten)
KKA = np.array([(5.1262, .290), (5.1228, .275), (5.1194, .2582), (5.1085, .2204), (5.0982, .1889), (5.0885, .1566), (5.0783, .1251), (5.0735, .1080), (5.0738, .1000), (5.0826, .0873), (5.0994, .0700), (5.1242, .0479), (5.1507, .0274), (5.1771, .0109), (5.2027, .0010), (5.2268, -.0020), (5.2580, -.0030), (5.2900, -.0028), (5.3677, -.0012), (5.4478, 0), (5.70, 0), (TE + .05, 0)])
KKB = np.array([(5.0737, .1030), (5.1178, .0995), (5.1675, .0985), (5.2172, .1000), (5.2676, .1015), (5.3189, .1030), (5.3605, .1045), (5.3720, .1060)]); KKC = np.array([(5.1939, .2078), (5.2524, .2094), (5.3036, .2098), (5.3525, .2103), (5.3600, .2103)])
def _dpl(P, t, q):
    A, B = P[:-1], P[1:]; d = B - A; Q = np.stack([t, q], -1)[..., None, :]; u = np.clip(((Q - A) * d).sum(-1) / (d * d).sum(-1), 0, 1); return np.linalg.norm(Q - A - d * u[..., None], axis=-1).min(-1)
def _heckglatt(h=.0025):
    import hashlib, os, scipy.sparse as sps; from scipy.sparse.linalg import spsolve; from scipy.ndimage import gaussian_filter
    t = np.arange(4.60, TE + .03, h); q = np.arange(-.11, .2801, h); T, Q = np.meshgrid(t, q, indexing='ij'); n, m = T.shape; Tm = np.minimum(T, 2 * TE - T); D0 = np.where(Q <= 0, Dfen(Tm, F3(Tm) + np.minimum(Q, 0)), shell(Tm, np.maximum(Q, 0) + 1e-5)[1])
    key = hashlib.md5(np.round(D0, 6).tobytes() + KKA.tobytes() + KKB.tobytes() + KKC.tobytes() + b'v5').hexdigest(); fn = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'heckglatt.npz')
    if os.path.exists(fn):
        z = np.load(fn)
        if str(z['key']) == key: return t, q, z['D'], D0
    def cross(A, B):       # schneidet die Gitterkante A-B eine der Kanten? -> Nummer, Lage
        hit = np.full(len(A), -1); lam = np.zeros(len(A))
        for k, P in enumerate((KKA, KKB, KKC)):
            for a, b in zip(P[:-1], P[1:]):
                i = np.where((np.minimum(A, B) <= np.maximum(a, b) + 1e-9).all(1) & (np.maximum(A, B) >= np.minimum(a, b) - 1e-9).all(1))[0]
                if not len(i): continue
                r, s_ = B[i] - A[i], b - a; den = r[:, 0] * s_[1] - r[:, 1] * s_[0]; w = a - A[i]; den = np.where(np.abs(den) < 1e-15, np.nan, den); u = (w[:, 0] * s_[1] - w[:, 1] * s_[0]) / den; v = (w[:, 0] * r[:, 1] - w[:, 1] * r[:, 0]) / den; ok = (u >= 0) & (u < 1) & (v >= 0) & (v <= 1); hit[i[ok]] = k; lam[i[ok]] = u[ok]
        return hit, lam
    G = np.stack([T, Q], -1); ix = np.arange(n * m).reshape(n, m); cx, lx = (x.reshape(n - 1, m) for x in cross(G[:-1].reshape(-1, 2), G[1:].reshape(-1, 2))); cy, ly = (x.reshape(n, m - 1) for x in cross(G[:, :-1].reshape(-1, 2), G[:, 1:].reshape(-1, 2)))
    lam = 2. + 4000. * ss(4.86, 5.02, Tm) ; wd = np.where((Tm > TS) & (Q > QH + .006), .02, 1.); R, C, V, r = [], [], [], 0
    def add(cols, vals, w):
        nonlocal r
        k = len(w); R.append(np.tile(np.arange(r, r + k), len(cols))); C.append(np.concatenate(cols)); V.append(np.concatenate([np.broadcast_to(v, k) * w for v in vals])); r += k
    eps = np.array([.0, .10, .0])      # Rest-Biegesteife über Kante / weiche Falte / auslaufende Kante
    for ax, (c, l) in enumerate(((cx, lx), (cy, ly))):
        I = ix if ax == 0 else ix.T; c, l = (c, l) if ax == 0 else (c.T, l.T); L = lam if ax == 0 else lam.T; a, b, d = I[:-2], I[1:-1], I[2:]; k = np.maximum(c[:-1], c[1:]); w = np.sqrt(L[1:-1]) * np.where(k < 0, 1., eps[k])
        if True: f = (k == 2); tt = (T if ax == 0 else T.T)[1:-1]; w = np.where(f, np.sqrt(L[1:-1]) * (1 - ss(5.19, 5.25, tt)), w)
        g = w.ravel() > 0; add([a.ravel()[g], b.ravel()[g], d.ravel()[g]], [1., -2., 1.], w.ravel()[g])
        # Gelenk: beide Seiten treffen sich auf der Kante
        i, j = np.where(c[1:-1] >= 0); i += 1; u = l[i, j]; f = np.full(len(i), 60.); add([I[i, j], I[i - 1, j], I[i + 1, j], I[i + 2, j]], [1 + u, -u, -(2 - u), 1 - u], f)
    k = np.maximum.reduce([cx[:, :-1], cx[:, 1:], cy[:-1], cy[1:]]); w = np.sqrt(2 * lam[:-1, :-1]) * np.where(k < 0, 1., eps[k]); g = w.ravel() > 0; add([ix[:-1, :-1].ravel()[g], ix[1:, :-1].ravel()[g], ix[:-1, 1:].ravel()[g], ix[1:, 1:].ravel()[g]], [1., -1., -1., 1.], w.ravel()[g])
    A = sps.csr_matrix((np.concatenate(V), (np.concatenate(R), np.concatenate(C))), shape=(r, n * m)); N = (A.T @ A + sps.diags(wd.ravel())).tocsc(); x = spsolve(N, wd.ravel() * D0.ravel(), permc_spec='MMD_AT_PLUS_A').reshape(n, m)
    g1, g2, g3 = (gaussian_filter(x, v, mode='nearest') for v in (.9, 2.6, 1.7)); w = np.exp(-(_dpl(KKB, T, Q) / .011) ** 2) * ss(.004, .020, _dpl(KKA, T, Q)); x = g1 + (g2 - g1) * w; w3 = np.exp(-(Q / .012) ** 4) * ss(5.30, 5.55, Tm); x = x + (g3 - x) * w3
    u = Q - np.interp(T, KKC[:, 0], KKC[:, 1]); x = x - .5 * .080 * ss(5.185, 5.335, T) * (np.sqrt(u * u + .0012 ** 2) - .0012) * np.clip(1 - np.abs(u) / .055, 0, 1) ** 2; np.savez_compressed(fn, D=x, key=key); return t, q, x, D0
_ht, _hq, _hD, _hD0 = _heckglatt(); _FD = RectBivariateSpline(_ht, _hq, _hD, s=0)
import json as _js, os as _os; _ek = _js.load(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'ecke.json'))); _ekf = RectBivariateSpline(np.linspace(4.78, 5.48, 141), np.linspace(.395, .850, 183), (lambda a, b, G: __import__('scipy.interpolate', fromlist=['x']).CubicSpline(b, __import__('scipy.interpolate', fromlist=['x']).CubicSpline(a, G, axis=0, bc_type='natural')(np.linspace(4.78, 5.48, 141)), axis=1, bc_type='natural')(np.linspace(.395, .850, 183)))(np.array(_ek['t']), np.array(_ek['y']), np.array(_ek['D'])), s=0)
def dEck(t, y): t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); t = np.minimum(t, 2 * TE - t); return np.where((t > 4.78) & (t < 5.48) & (y > .395) & (y < .850), _ekf.ev(t, y), 0.)      # Hintere Ecke: Umrisse in p02, p12, p03 (eckkorr.py)
def _DH(t, q, alt, y): w = ss(4.66, 4.78, t) * ss(-.105, -.060, q); return alt + (_FD.ev(t, q) - alt) * w + dEck(t, y)
_up = lambda t, q: (lambda y: PATH.pos(t, _DH(t, q, _sD.ev(t, q), y), y))(_sy.ev(t, q)); _lo = lambda t, q: (lambda y: PATH.pos(t, _DH(t, q, Dfen(t, y), y), y))(F3(t) + q)
RS = lambda t: .0036 + .0034 * ss(5.30, 5.55, t)
def _bp(t, q):
    t, q = (x.ravel() + 0. for x in np.broadcast_arrays(np.asarray(t, float), np.asarray(q, float))); sh_ = np.broadcast(np.asarray(t), np.asarray(q)).shape; P = np.zeros((len(t), 3)); r = RS(t); a, b = q <= -r, q >= r; c = ~a & ~b
    dr = t > 4.86; c &= ~dr; a = np.where(dr, q <= 0, a); b = np.where(dr, q > 0, b)
    if a.any(): P[a] = _lo(t[a], q[a])
    if b.any(): P[b] = _up(t[b], q[b])
    if c.any(): T, R, e = t[c], r[c], 4e-4; A, B = _lo(T, -R), _up(T, R); k = (2 * R)[:, None]; m0, m1 = (A - _lo(T, -R - e)) / e * k, (_up(T, R + e) - B) / e * k; v = ((q[c] + R) / (2 * R))[:, None]; P[c] = (2 * v ** 3 - 3 * v ** 2 + 1) * A + (v ** 3 - 2 * v ** 2 + v) * m0 + (3 * v ** 2 - 2 * v ** 3) * B + (v ** 3 - v ** 2) * m1
    return P
def _bpn(t, q): sh_ = np.broadcast(np.asarray(t, float), np.asarray(q, float)).shape; return _bp(t, q).reshape(sh_ + (3,))
bmpS = Surf(_bpn, lambda t, q: onorm(t, q) + [0, .6, 0])
_sq = _js.load(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'schuerze.json')))      # heckfit.py
ST1 = Fn([(4.6525, .4065), (4.75, .4128), (4.85, .4185), (5.0, .4278), (5.15, .4342), (5.25, .4370), (5.315, .4387), (5.466, .4425), (5.674, .4452), (5.88, .4455), (TE, .4450)]); ST2 = Fn([(4.6525, .3740), (4.75, .3792), (4.85, .3840), (5.0, .3938), (5.15, .4000), (5.2275, .4038), (5.25, .4045)])
STB = Fn([(5.2275, .4038), (5.25, .4160), (5.2645, .4212), (5.2775, .4245), (5.375, .4290), (5.518, .4330), (5.625, .4335), (5.75, .4345), (TE, .4345)])      # Unterkante der Leiste über Rückstrahler und Diffusor
REFL = [(5.2361, 0.3982, 1), (5.2480, 0.4086), (5.2602, 0.4170), (5.2761, 0.4210), (5.3093, 0.4229), (5.3755, 0.4256), (5.5185, 0.4303), (5.6240, 0.4312, 1), (5.6190, 0.4205), (5.6120, 0.4150), (5.6030, 0.4122), (5.5056, 0.4088), (5.3755, 0.4036), (5.2361, 0.3982, 1)]
EXH = [(5.2293, 0.3428), (5.2329, 0.3493), (5.2513, 0.3798), (5.2588, 0.3880), (5.2692, 0.3916), (5.3755, 0.3935), (5.5403, 0.3954), (5.5498, 0.3934), (5.5483, 0.3884), (5.5208, 0.3587), (5.5120, 0.3506), (5.5001, 0.3460), (5.3758, 0.3404), (5.2392, 0.3384), (5.2293, 0.3428)]
CEN = [(TE, .3965), (5.75, .3965), (5.628, .3960), (5.6190, .3945), (5.6120, .3900), (5.5800, .3520), (5.5760, .3465), (5.5800, .3430), (5.75, .3440), (TE, .3440)]
DBOT = [tuple(_sq["diffusor"][0])] + [(5.1991, 0.3026), (5.3096, 0.3079), (5.3950, 0.3119), (5.5053, 0.3084), (5.6000, 0.3100), (5.7500, 0.3120), (6.0085, 0.3130)]
# Fläche unter der Leiste: gerade Querschnitte, aus dem Ring abgegriffen
_tl = np.linspace(4.62, TE + .03, 60); _tm = np.minimum(_tl, 2 * TE - _tl); _d1, _d0 = Dfen(_tm, np.full(60, .408)), Dfen(_tm, np.full(60, .300)); from scipy.interpolate import UnivariateSpline as _US; _s1, _s0 = (_US(_tl, d, s=60 * (2.5e-4) ** 2) for d in (_d1, _d0))
def Dlw(t, y): t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); a, b = _s1(t), _s0(t); return b + (a - b) * (y - .300) / .108
def _dist(P, t, y):
    P = np.asarray([p[:2] for p in P], float); Q = np.stack([t, y], -1)[..., None, :]; A, B = P[:-1], P[1:]; d = B - A; u = np.clip(((Q - A) * d).sum(-1) / (d * d).sum(-1), 0, 1); v = Q - A - d * u[..., None]; r = np.linalg.norm(v, axis=-1); i = r.argmin(-1); g = lambda M: np.take_along_axis(M, i[..., None], -1)[..., 0]; s = np.sign(d[..., 0] * v[..., 1] - d[..., 1] * v[..., 0]); return g(r) * g(s)
_sf = RectBivariateSpline(np.array(_sq['t']), np.array(_sq['q']), np.array(_sq['G']), kx=3, ky=3)      # heckfit.py
RIDGE = [tuple(p) for p in _sq['sicke'][1:-1] if p[0] > 4.83]; DIFL = [tuple(p) for p in _sq['diffusor']]; UNT = np.array(_sq['unten']); RAD = np.array(_sq['radlauf'])
def Dlap(t, y):
    """Schürze unter der Leiste: glatte Fläche, unterhalb der Sicke abgeknickt (aus p02, p03, p12)"""
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); z = np.minimum(_dist(_sq['sicke'], t, y), 0); k = np.interp(t, _sq['kt'], _sq['k']); return _sf.ev(t, np.clip(ST2(t) - y, -.005, .15)) - k * (np.sqrt(z * z + .0015 ** 2) - .0015)
lapS = Surf(lambda t, y: PATH.pos(t, Dlap(t, y), y), onorm)
def Ddif0(t, y): t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); return Dlw(t, y) - .0012 + .0035 * ss(.352, .338, y) * ss(5.50, 5.60, t) - .006 * ss(.330, .312, y)
_dy = np.linspace(DIFL[0][1], DIFL[-1][1], 25); _dt = np.interp(_dy, [p[1] for p in DIFL], [p[0] for p in DIFL]); _dk = np.array(_US(_dy, Dlap(_dt, _dy) - .0012 - Ddif0(_dt, _dy), s=25 * .0006 ** 2)(_dy))
def Ddif(t, y): t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); return Ddif0(t, y) + np.interp(y, _dy, _dk) * (1 - ss(5.27, 5.60, np.minimum(t, 2 * TE - t)))      # Anschluss an die gemessene Ecke
difS = Surf(lambda t, y: PATH.pos(t, Ddif(t, y), y), onorm)
def pocket(out, S, O, depth, shrink, wall, back, n=60, side='B', drop=(0, 0), r=.0015, cap=True, rows=()):
    """Vertiefung: Rand abgerundet, schräge Wand, Rückwand"""
    O = resamp(O, n, .02); c = O[:-1].mean(0); X, N = S(O[:, 0], O[:, 1]); pg = Polygon(O).buffer(0); I = O + 0.
    t = nz(np.roll(O[:-1], -1, 0) - np.roll(O[:-1], 1, 0)); nn = np.c_[-t[:, 1], t[:, 0]]; nn *= 1 if Polygon(O).exterior.is_ccw else -1; nn = np.r_[nn, nn[:1]]
    def lv(d, s): q = O + nn * s; q = q + (np.array(drop) * (d / depth)); return S(q[:, 0], q[:, 1], -d, True)
    R = [lv(0, 0), lv(r * .3, r * .5), lv(r, r)] + [lv(d, s) for d, s in rows] + [lv(depth, shrink)]; ce = X.mean(0) - N.mean(0) * depth * .3; grid(out, wall, np.array(R), side, ref=lambda g: ce - g)
    if cap:
        q = O + nn * shrink + np.array(drop); b = Polygon(q).buffer(0)
        for p in polys(b): patch(out, back, S, [(np.array(p.exterior.coords), 'k')], tol=2e-3, off=-depth, ang=5, side=side)
circ = lambda c, r, n=20, rot=0.: np.c_[c[0] + r * np.cos(np.linspace(0, 2 * np.pi, n + 1) + rot), c[1] + r * np.sin(np.linspace(0, 2 * np.pi, n + 1) + rot)]
def ringdecal(out, mat, S, c, r0, r1, off=.0005, side='B', n=20):
    a, b = circ(c, r0, n), circ(c, r1, n); G = np.array([S(q[:, 0], q[:, 1], off, True) for q in (a, b)]); N = S(np.array([c[0]]), np.array([c[1]]))[1][0]; grid(out, mat, G, side, ref=N)
def rinne(out):
    """Kante zur Heckklappe: Rundung, dann oben die Fugenwand, unten die fast ebene Ladekante bis unter die Klappe. -> Rand des Hauptteils in (t, q)"""
    from scipy.ndimage import gaussian_filter1d as G1
    k = _y < .8490; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(PATH.pos(_t, _d, _y), axis=0), axis=1))]; lc = np.interp(.62, _y[::-1], l[::-1]); la = float(np.interp(.8490, _y[::-1], l[::-1])); lm = float(np.interp(5.56, _t, l)); u = np.r_[np.linspace(la, lm, int((lm - la) / .0034)), np.linspace(lm, l[-1], 44)[1:]]; t, y = np.interp(u, l, _t), np.interp(u, l, _y); n = len(t); q = np.where(t > TS, QH, 0.); m = t <= TS; q[m] = y2q(t[m], y[m]); V = bmpS(t, q)[0]; V[-1, 0] = 0
    T = np.array(_LD['T']); gg = np.array(GAPL[:2])[::-1] + [-.00175, 0]; T = np.r_[T[T[:, 1] < .836], np.c_[-gg[:, 0], gg[:, 1], TAIL(gg[:, 0], gg[:, 1])]]; e = 1e-3; Nt = nz(np.c_[(TAIL(-T[:, 0] + e, T[:, 1]) - TAIL(-T[:, 0] - e, T[:, 1])) / (2 * e), -(TAIL(-T[:, 0], T[:, 1] + e) - TAIL(-T[:, 0], T[:, 1] - e)) / (2 * e), np.ones(len(T))]); n1 = nz(np.cross(nz(np.gradient(T, axis=0)), Nt)); n1 *= np.sign((n1 * (T - [0, .9, 2.4])).sum(1))[:, None]; n1 = nz(G1(n1, 3, axis=0, mode='nearest'))
    # Gegenstück auf der Klappenkante: in Heckansicht nächster Punkt (die Klappe schließt nach vorn)
    a, b = T[:-1, :2], np.diff(T[:, :2], axis=0); v = np.clip(((V[:, None, :2] - a) * b).sum(-1) / (b * b).sum(-1), 0, 1); r = np.linalg.norm(V[:, None, :2] - a - v[..., None] * b, axis=-1); j = r.argmin(1); jf = G1(j + v[np.arange(n), j], 1.5, mode='nearest'); jf[-1] = 0
    pick = lambda A: np.stack([np.interp(jf, np.arange(len(T)), A[:, i]) for i in range(3)], 1); Tj, nj, Nj = pick(T), nz(pick(n1)), nz(pick(Nt)); c = .0030 + .0010 * ss(.615, .655, Tj[:, 1]); M_ = Tj + nj * c[:, None]; M_[-1, 0] = 0; b = nz(G1(nz(M_ - V - Nj * .016), 1.5, axis=0, mode='nearest')); b[-1, 0] = 0; b = nz(b); L_ = ((M_ - V) * b).sum(1)
    # Rand der Fläche so weit vor der Kante, dass die Rundung (Radius 2,3 mm) tangential anschließt
    e = 3e-4; Xt, Xq = (bmpS(t + e, q)[0] - bmpS(t - e, q)[0]) / (2 * e), (V - bmpS(t, q - e)[0]) / e; Xq[-1, 0] = 0; s = nz(np.gradient(V, axis=0)); o = nz(np.cross(s, nz(np.cross(Xt, Xq)))); o *= np.sign((o * ([0, .9, 2.4] - V)).sum(1))[:, None]; th = np.arccos(np.clip((o * b).sum(1), -1, 1)); dr = np.maximum(G1(.0023 * np.tan(np.clip(th, .2, 1.8) / 2), 2), .0006)
    p = np.array([np.linalg.lstsq(np.c_[Xt[i], Xq[i]], -dr[i] * o[i], rcond=None)[0] for i in range(n)]); p = G1(p, 1.5, axis=0, mode='nearest'); p[-1, 0] = 0; t0, q0 = t + p[:, 0], q + p[:, 1]; P0, N0 = bmpS(t0, q0); P0[-1, 0] = 0; k_ = (1 + .0012 / dr)[:, None]; PU = bmpS(t + p[:, 0] * k_[:, 0], q + p[:, 1] * k_[:, 0])[0] - N0 * .00012; PU[-1, 0] = 0
    X = lambda l: V + b * np.asarray(l)[:, None]; B = X(dr); lp = np.maximum(dr + .0006, L_ - .005); le = np.maximum(L_, dr) + .012; rf = lambda g_: np.broadcast_to(-nj + .5 * Nj, g_.shape)
    grid(out, 'paint', np.array([PU, P0] + [(1 - v) ** 2 * P0 + 2 * v * (1 - v) * V + v * v * B for v in (.25, .5, .75, 1.)] + [X(dr + (lp - dr) * v) for v in (.25, .5, .75, 1.)]), ref=rf); grid(out, 'dark', np.array([X(lp), X(lp + .004), X(le), X(le) - [0, .02, 0] * ss(.66, .62, y)[:, None] - Nj * .004]), ref=rf); return np.c_[t0, q0]
class Rund:
    """Fläche mit gerundeten Kanten: Normale über +-w quer zu den Kantenzügen stetig gedreht"""
    def __init__(s, S, K): s.S, s.K = S, K
    def __call__(s, t, q, off=0., fast=False):
        if fast: return s.S(t, q, off, True)
        P, N = s.S(t, q, off); t, q = np.broadcast_arrays(np.asarray(t, float), np.asarray(q, float)); sh = t.shape; X = np.c_[t.ravel(), q.ravel()]; N = N.reshape(-1, 3).copy()
        for L_, w in s.K:
            A, D = L_[:-1], np.diff(L_, axis=0); u = np.clip(((X[:, None] - A) * D).sum(-1) / (D * D).sum(-1), 0, 1); C = A + D * u[..., None]; r = np.linalg.norm(X[:, None] - C, axis=-1); j = r.argmin(1); i = np.where(r[np.arange(len(X)), j] < w)[0]
            if not len(i): continue
            j = j[i]; c = C[i, j]; n = nz(np.c_[-D[j, 1], D[j, 0]]); v = X[i] - c; d = (v * n).sum(1); ok = np.abs(np.linalg.norm(v, axis=1) - np.abs(d)) < 1e-4; i, c, n, d = i[ok], c[ok], n[ok], d[ok]; m = ((d + w) / (2 * w))[:, None]; a, b = (s.S(*(c + n * k * w).T)[1] for k in (-1, 1)); N[i] = nz(a * (1 - m) + b * m)
        return P, N.reshape(sh + (3,))
def rear(out, q=1.):
    tol = 2.8e-4 * q; ln = np.linspace; pk = dict(tol=tol, ang=12)
    tq = lambda P: (lambda A: np.c_[A[:, 0], y2q(A[:, 0], A[:, 1])])(np.asarray([p[:2] for p in P], float))
    # --- Hauptteil
    seam = sp(L.SEAMR, .006); ar = sp(L.ARR2, .008); tl = sp(L.TL_O, .006); lb = tl[(tl[:, 0] > 5.046) & (tl[:, 0] < 5.3490) & (tl[:, 1] < .8542)]; lb = lb[np.argsort(lb[:, 0])]; lq = rinne(out)
    s1 = np.c_[ln(4.6530, TE, 70), ST1(ln(4.6530, TE, 70))]; ar1 = ar[ar[:, 1] > .4075]; bc = [(4.7145, .4460), (4.7185, .4300), (4.7300, .4240), (4.80, .4262), (4.95, .4372), (5.10, .4490)]
    cr = lambda o: (np.c_[ln(5.02, TE, 60), np.full(60, o)], 0); fo = np.array(M['folds'][0][0])
    _kl = np.r_[0, np.cumsum(np.linalg.norm(np.diff(KKA[1:], axis=0), axis=1))]; _kt = ln(0, _kl[-1], 150)
    patch(out, 'paint', Rund(bmpS, [(KKB, .006), (KKC, .003), (KKA[1:], .0026)]), [(tq(seam), 'g'), (np.r_[tq(lb), tq([(5.3493, .8526)])], 'g'), (np.r_[tq([(5.3493, .8526)]), lq], 'k'), (np.array([lq[-1], (TE, float(ST1(TE) - F3(TE)))]), 'k'), (tq(s1[::-1]), ('g', .0022, .0008, .008, 'dark', 0)), (tq(ar1[::-1]), ('g', .0025, 0., lambda q: np.interp(np.where(q[:, 1] <= 0, F3(q[:, 0]) + q[:, 1], F3(q[:, 0]) + q[:, 1] / QH * (.697 - F3(q[:, 0]))), [.600, .650], [.0052, .0016]), 'paint', 0))], creases=[(np.array(LineString(np.c_[_kt, np.interp(_kt, _kl, KKA[1:, 0]), np.interp(_kt, _kl, KKA[1:, 1])][:, 1:]).offset_curve(o).coords), 0) for o in (-.0088, -.0048, -.0026, 0., .0026, .0048, .0088)] + [(KKB[1:-1] + [0, o], 0) for o in (-.011, -.006, 0., .006, .011)] + [(KKC[:-1] + [0, o], 0) for o in (-.003, 0., .003)] + [(tq(LineString(sp(L.BANDR, .008)).offset_curve(o).coords), 0) for o in (-.0035, .0035)], aniso=1.8, **pk)
    # --- Leiste
    t0, t1 = 4.6530, 5.2275; e = ln(t0, t1, 44); tb = ln(t1, TE, 50); up = np.c_[ln(t0, TE, 90), ST1(ln(t0, TE, 90)) - .0028]; dn = np.r_[np.c_[e, ST2(e)], np.c_[tb[1:], STB(tb[1:])]]
    patch(out, 'paint', Surf(lambda t, y: PATH.pos(t, Dlw(t, y) + .0002, y), onorm), [(up, ('g', .0026, .0)), (np.array([up[-1], dn[-1]]), 'k'), (dn[::-1], ('g', .0014, .0006)), (np.array([dn[0], up[0]]), ('g', .0020, 0., .0055, 'paint', 0))], aniso=8, **pk)
    # --- Schürze seitlich
    ar2 = np.r_[[(4.6545, .3730)], RAD[RAD[:, 1] < .368]]; bo = sp([(*RAD[-1], 1)] + [tuple(p) for p in UNT[1:-1]] + [(*DIFL[0], 1)], .01)
    patch(out, 'paint', lapS, [(np.c_[e, ST2(e) - .0004], ('g', .0022, .0004)), (np.array(DIFL)[::-1], ('g', .0010, .0008)), (bo[::-1], ('g', .0012, 0., lambda q: np.interp(q[:, 0], [4.672, 4.71], [.0050, .0100]), 'paint', 0)), (ar2[::-1], ('g', .0025, 0., .0055, 'paint', 0))], creases=[(np.array(RIDGE), 0)], aniso=1.5, **pk)
    # schmale Unterlippe unter der Schürze (in p03 als helles Band unter einer dunklen Linie)
    bq = resamp(bo, 74, .02); bq = bq[bq[:, 0] > 4.679]; w_ = ss(4.669, 4.715, bq[:, 0]) * (1 - ss(5.045, 5.076, bq[:, 0])); Db = Dlap(bq[:, 0], bq[:, 1]); mo = onorm(bq[:, 0], bq[:, 1]); lp = lambda rs: np.array([PATH.pos(bq[:, 0], Db - a, bq[:, 1] - b * w_ - .0004) for a, b in rs])
    grid(out, 'dark', lp([(.0110, -.0070), (.0065, -.0010), (.0052, .0008), (.0040, .0016), (.0024, .0016)]), ref=lambda g_: np.broadcast_to(mo, g_.shape)); grid(out, 'paint', lp([(.0040, .0014), (.0027, .0015), (.0021, .0021), (.0021, .0042), (.0029, .0054), (.0045, .0060), (.0110, .0060)]), ref=lambda g_: np.broadcast_to(mo - [0, .4, 0], g_.shape))
    # --- Diffusor
    ex = sp(EXH, .006); ce = sp(CEN, .008); rf = sp(REFL, .008); td_ = ln(5.6245, TE, 30); topd = np.r_[np.array(DIFL)[-1:], [(5.2385, .3995)], rf[np.argmin(rf[:, 0] < 5.62) if 0 else 0:0]]
    lowR = rf[np.argmax(rf[:, 0]):]; lowR = np.r_[lowR[::-1]]; o = np.r_[[DIFL[-1]], lowR, np.c_[td_, STB(td_) - .0006], [(TE, .3965)], ce[1:-1], [(TE, .3440), (TE, .3130)], sp(DBOT, .012)[::-1][1:], np.array(DIFL)[1:-1]]
    patch(out, 'matt', difS, [(o[:1 + len(lowR) + 30], ('g', .001, .0012)), (ce, 'k'), (np.array([(TE, .3440), (TE, .3130)]), 'k'), (sp(DBOT, .012)[::-1], ('g', .003, 0., .02, 'matt', 0)), (np.array(DIFL), ('g', .0010, .0008))], holes=[[(ex, 'k')]], aniso=2.5, **pk)
    pocket(out, difS, ex, .050, .010, 'matt', 'black', n=44, drop=(.004, .003))
    N_ = nz(np.roll(ex[:-1], -1, 0) - np.roll(ex[:-1], 1, 0)); N_ = np.c_[N_[:, 1], -N_[:, 0]] * (1 if Polygon(ex).exterior.is_ccw else -1); wd = np.where(ex[:-1, 1] > .392, .0035, np.where(ex[:-1, 0] > 5.505, .021, np.where(ex[:-1, 0] < 5.262, .0085, .0085))); wd = np.array([np.mean(np.take(wd, range(i - 2, i + 3), mode='wrap')) for i in range(len(wd))]); ou = ex[:-1] + N_ * wd[:, None]; A, B = np.r_[ex[:-1], ex[:1]], np.r_[ou, ou[:1]]
    m = difS(*A.T)[1]; R = [];
    for w, h in [(0, -.002), (0, .0014), (.12, .0026), (.60, .0030), (.90, .0020), (1, -.0006)]: Q = A + (B - A) * w; R.append(difS(Q[:, 0], Q[:, 1], 0, True) + m * h)
    grid(out, 'matt', np.array(R), sharp=(1,), ref=lambda g_: np.broadcast_to(m, g_.shape))
    # mittlere Vertiefung: Oberkante überhängend, Stufe, Unterlippe
    lft = np.array([(5.6190, .3945), (5.6120, .3900), (5.5800, .3520), (5.5760, .3465), (5.5800, .3430)]); rows = [(.3965, 0), (.3950, -.003), (.3925, -.030), (.3640, -.024), (.3600, -.011), (.3490, -.006), (.3465, -.0008), (.3440, .0)]; G = []
    for y, h in rows: x0 = float(np.interp(y, [.3430, .3465, .3520, .3900, .3945, .3965], [5.5800, 5.5760, 5.5800, 5.6120, 5.6190, 5.6280])); ts = np.r_[x0, x0 + .004, x0 + .012, ln(x0 + .04, TE, 10)]; hh = np.r_[0, h * .6, np.full(11, h)]; G.append(PATH.pos(ts, Ddif(ts, np.full(13, y if y > .35 else y)) + hh, np.full(13, y)))
    grid(out, 'matt', np.array(G), sharp=(1, 2, 3, 4, 5), ref=lambda g_: onorm(np.full(g_.shape[:2], 5.8), np.full(g_.shape[:2], .35)))
    # --- Rückstrahler
    patch(out, 'reflex', difS, [(rf, ('g', .0010, .0008))], off=.0004, aniso=3, uv=lambda v: np.c_[v[:, 0] * 100, v[:, 1] * 100], **pk)
    x_ = ln(4.655, TE, 50); lwS = Surf(lambda t, y: PATH.pos(t, Dlw(t, y), y), onorm); backing(out, lwS, np.c_[x_, ST1(x_) - .001], .0055, .0075); e1, e2 = e[e < 5.17], e[e > 5.15]; backing(out, lwS, np.c_[e1, ST2(e1)], .004, .006); backing(out, lwS, np.c_[e2, ST2(e2)], .004, .015); _dl = resamp(np.array(DIFL), 40, .03)[3:]; backing(out, difS, _dl, .005, .007, n=24); backing(out, difS, np.r_[[DIFL[-1]], rf[1:14]], .006, .008); backing(out, difS, rf[::3], .004, .007)
    # --- Parksensoren und Abschleppöse (nur rechts)
    for c in ((5.232, .56), (5.690, .562)): cq = (c[0], float(y2q(np.array(c[0]), np.array(c[1])))); ringdecal(out, 'dark', bmpS, cq, .0082, .0093, n=18)
    cq = (5.498, float(y2q(np.array(5.498), np.array(.49)))); ringdecal(out, 'dark', bmpS, cq, .0243, .0253, side='R', n=28)
