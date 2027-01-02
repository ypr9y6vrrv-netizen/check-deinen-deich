import json, os
# Dach, Dachrahmen mit A-Säule, Motorhaube, Frontscheibe
from side import *
UP = lambda a, b: np.broadcast_to(np.array([0, 1., 0]), np.shape(np.asarray(a, float) + 0) + (3,))
def _haube():
    """Haubenfeld an der hinteren Ecke auf die gemessene Fuge, den Knick der Kante und die Ecke ziehen"""
    import copy; m = M['fields']['hood']; f = copy.copy(FLD['hood']); z = f.s; R = np.array(m['rows'], float) / 1e5; D = np.array(m['D'], float) / 1e5; ss = lambda a: np.clip(a, 0, 1) ** 2 * (3 - 2 * np.clip(a, 0, 1)); hg = sp([q for q in L.HGAP if q[0] <= 1.8879], .004); P = PATH.pos(hg[:, 0], Dfen(hg[:, 0], hg[:, 1]), hg[:, 1]); P = P[np.argsort(P[:, 2])]; i0 = np.argmin(np.abs(z + 1.15)); pf = (D[i0, 20:28] - D[i0, 20]) / (D[i0, 27] - D[i0, 20]); x3o, y3o = R[3].copy(), D[:, 27].copy()
    # Kante aus p23 (beide Seiten), p02 und p00 räumlich bestimmt
    KX = PchipInterpolator([-1.551, -1.499, -1.447, -1.395, -1.343, -1.290, -1.238, -1.186, -1.134, -1.082, -1.030, -.9865, -.95], [.6945, .7047, .7142, .7236, .7327, .7411, .7485, .7550, .7610, .7663, .7710, .7742, .7765]); KY = PchipInterpolator([-1.499, -1.447, -1.395, -1.343, -1.290, -1.238, -1.186, -1.134, -1.082, -1.030, -.9865, -.95], [.9105, .9179, .9254, .9328, .9400, .9469, .9537, .9605, .9665, .9711, .9735, .9748])
    wx, wy = ss((z + 1.58) / .07), ss((z + 1.52) / .09); r2 = R[2] * (1 - wx) + KX(np.clip(z, -1.551, -.95)) * wx; F0 = FLD['hood']
    for i in np.where(wx > 0)[0]:
        q = np.linspace(0, 1, 11); xq = R[1][i] + (r2[i] - R[1][i]) * q; v = F0(np.full(11, z[i]), np.minimum(xq, R[2][i])); dy = (KY(np.clip(z[i], -1.499, -.95)) - v[-1]) * wy[i]; D[i, 10:21] = v + dy * q ** 2.2
    R[2] = r2; w = ss((z + 1.52) / .09); zk = np.minimum(z, P[-1, 2]); x3 = x3o * (1 - w) + np.interp(zk, P[:, 2], -P[:, 0]) * w; y3 = y3o * (1 - w) + np.interp(zk, P[:, 2], P[:, 1]) * w; b = z > P[-1, 2] - .003; x3 = np.maximum(x3, R[2] + .0025); y3 = np.where(b, D[:, 20] - .0032, np.minimum(y3, D[:, 20] - .0025)); R[3] = x3; R[4] = x3 + .06
    for i in np.where(w > 0)[0]: D[i, 20:28] = (D[i, 20] + (y3[i] - D[i, 20]) * pf) * w[i] + D[i, 20:28] * (1 - w[i]); D[i, 27:31] = y3[i] - np.linspace(0, .06, 4) * 1.35 * w[i] - (y3o[i] - np.array(m['D'][i][27:31]) / 1e5) * (1 - w[i])
    f.rows = R; f.bD, f.bq, j = [], [], 0
    for k, n in enumerate(f.sub): f.bD.append(RectBivariateSpline(f.s, np.linspace(0, 1, n + 1), D[:, j:j + n + 1], kx=3, ky=min(3, n), s=0)); f.bq.append(CubicSpline(f.s, R[k])); j += n
    f.bq.append(CubicSpline(f.s, R[-1])); return f
_HF = _haube(); HKE = [(0, -1.095), (.064, -1.0925), (.154, -1.079), (.28, -1.0655), (.433, -1.0475), (.559, -1.034), (.625, -1.0215), (.672, -1.0065), (.710, -.990), (.7398, -.9683)]      # Hinterkante im Grundriss
_he = sp(HKE, .01); HKZ = Fn(_he); _hy = PchipInterpolator([0, .064, .15, .25, .35, .45, .55, .60, .645, .672, .698, .722, .7398, .78], [.9960, .9958, .9947, .9935, .9925, .9917, .9915, .9918, .9925, .9935, .9945, .9950, .9952, .9952]); _hx = np.linspace(0, .7398, 75); _hd = CubicSpline(_hx, _hy(_hx) - _HF(HKZ(_hx), _hx))     # Kantenhöhe aus p02 und p00
def HOOD(z, x):
    z, x = np.broadcast_arrays(np.asarray(z, float), np.asarray(x, float)); xc = np.clip(x, 0, .7398); w = np.clip(1 - (HKZ(xc) - z) / .15, 0, 1); return _HF(z, x) + _hd(xc) * w * w * (3 - 2 * w) * np.clip(1 - (x - .7398) / .025, 0, 1)
HOOD.line = lambda *a: _HF.line(*a)
ROOF = FLD['roof']; WIND = FLD['wind']; TAIL = FLD['tail']
roofS = Surf(lambda z, x: np.stack(np.broadcast_arrays(-x, ROOF(z, np.abs(x)), z), -1), UP)
hoodS = Surf(lambda z, x: np.stack(np.broadcast_arrays(-x, HOOD(z, np.abs(x)), z), -1), UP)
windS = Surf(lambda x, z: np.stack(np.broadcast_arrays(-x, WIND(np.abs(x), z), z), -1), UP)
tailS = Surf(lambda x, y: np.stack(np.broadcast_arrays(-x, y, TAIL(np.abs(x), y)), -1), lambda a, b: np.broadcast_to(np.array([0, 0, 1.]), np.shape(np.asarray(a, float) + 0) + (3,)))
class Curve3:
    """glatte Raumkurve durch Punkte, Parameter nach Länge 0..1"""
    def __init__(s, P, smooth=0.): P = np.asarray(P, float); u = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s.len = u[-1]; s.t = splprep(P.T, u=u / u[-1], s=smooth, k=3)[0]
    def __call__(s, u, d=0): return np.stack(splev(u, s.t, der=d), -1)
# --- Rahmen: untere Kante P0(t) auf der Seitenfläche, obere Kante P1 auf Scheibe und Dach
_be = sp(L.CO, .01); _n = nz(np.c_[-np.gradient(_be[:, 1]), np.gradient(_be[:, 0])]); _bT = _be + _n * .0068; _bT = _bT[(_bT[:, 0] > 2.0448) & (_bT[:, 0] < 4.29)]
JL = [(4.30, 1.3712), (4.40, 1.3655), (4.50, 1.3585), (4.62, 1.3525), (4.75, 1.3495), (4.858, 1.3492)]
E0 = np.r_[[(2.0415, .9975)], _bT[::3], JL]; E0 = E0[np.argsort(E0[:, 0])]; E0y = PchipInterpolator(*E0[np.r_[True, np.diff(E0[:, 0]) > 1e-4]].T)
T0, T1 = 2.0415, 4.8605
we = CUR['wsEdge']; we = we[np.argsort(we[:, 2])]; _wT = nz(np.gradient(we, axis=0)); _wN = nz(np.cross(_wT, [1., 0, 0])); _wN *= np.sign(_wN[:, 1:2]); _wU = nz(np.cross(_wN, _wT)); _wU *= np.sign(-_wU[:, :1]); _wf = np.clip((-.292 - we[:, 2]) / .10, 0, 1); _wf = .45 + .55 * (_wf * _wf * (3 - 2 * _wf))[:, None]; _ws = np.linspace(-1, 1, len(we))[:, None]
WE1 = we + (_wU * (-15.8 + 7.7 * _ws) + _wN * (17.4 - 3.2 * _ws)) * 1e-3 * (.35 + .65 * _wf); WE2 = we + (_wU * (7.3 + 3.8 * _ws) + _wN * (5.7 - 1.5 * _ws)) * 1e-3 * _wf    # Wasserfangleiste: Innenkante / Säulenkante (aus p02, p23)
weX = PchipInterpolator(WE2[:, 2], -WE2[:, 0]); weY = PchipInterpolator(WE2[:, 2], WE2[:, 1])
RAILX = PchipInterpolator([-.293, -.25, -.19, -.15, 0, .3, .8, 1.3, 1.65, 1.856], [.6176, .5905, .563, .5475, .545, .550, .535, .505, .484, .500])
ZMAP = PchipInterpolator([2.0415, 2.30, 2.55, 2.72, 2.872, 3.4, 4.50, 4.8605], [-.862, -.566, -.293, -.150, 0., .528, 1.628, 1.856])
def upper(t):
    z = ZMAP(t); a = z < -.293; x = np.where(a, weX(np.clip(z, we[0, 2], -.293)), RAILX(np.clip(z, -.293, 1.856))); yr = ROOF(z, x); yw = weY(np.clip(z, we[0, 2], we[-1, 2])); w = np.clip((z + .36) / .10, 0, 1); w = w * w * (3 - 2 * w); return np.stack([-x, yw * (1 - w) + yr * w, z], -1), w
PKN = .235        # Knick der A-Säule (Anteil der Breite, aus p02)
def frame_raw(t, v):
    """v: 0 = Kante über dem Fensterchrom, .08 = Scheibenrand bzw. Reling"""
    t, v = np.broadcast_arrays(np.asarray(t, float), np.asarray(v, float)); sh = t.shape; t, v = t.ravel(), v.ravel(); tc = np.clip(t, T0, T1); y0 = E0y(tc); A = PATH.pos(tc, Dfen(tc, y0), y0); e = 2e-3; A2 = PATH.pos(tc, Dfen(tc, y0 + e), y0 + e); ta = (A2 - A) / e
    B, w = upper(tc); d = np.linalg.norm(B - A, axis=1, keepdims=True); x, z = -B[:, 0], B[:, 2]
    # Tangente quer: auf der Scheibe entlang x, auf dem Dach entlang x (jeweils nach innen)
    e = 3e-3; gw = np.stack([np.full(len(x), 1.), -(WIND(x, z) - WIND(x - e, z)) / e, 0 * x], 1); gr = np.stack([np.full(len(x), 1.), -(ROOF(z, x) - ROOF(z, x - e)) / e, 0 * x], 1); ch = nz(B - A); along = nz(upper(np.clip(tc + 1e-3, T0, T1))[0] - upper(np.clip(tc - 1e-3, T0, T1))[0])
    gw = nz(nz(gw - along * (gw * along).sum(1, keepdims=True)) * .72 + ch * .28); gr = nz(gr - along * (gr * along).sum(1, keepdims=True) * .6); tb = nz(gw * (1 - w[:, None]) + gr * w[:, None]); ta = nz(ta); al0 = nz(np.gradient(A, axis=0)) if len(A) > 2 else ta
    p = (v / .08)[:, None]; k = d * 1.0; pc = np.clip(p, 0, 1); H = (2 * pc ** 3 - 3 * pc ** 2 + 1) * A + (pc ** 3 - 2 * pc ** 2 + pc) * k * ta + (3 * pc ** 2 - 2 * pc ** 3) * B + (pc ** 3 - pc ** 2) * k * tb; H = H + np.minimum(p, 0) * k * ta + np.maximum(p - 1, 0) * k * tb
    wk = np.interp(t, [T0, 2.14, 2.30, 2.62, 2.86], [1, .85, .55, .40, 0])[:, None]; h_ = lambda c: (2 * c ** 3 - 3 * c ** 2 + 1) * A + (c ** 3 - 2 * c ** 2 + c) * k * ta + (3 * c ** 2 - 2 * c ** 3) * B + (c ** 3 - c ** 2) * k * tb; kn = h_(PKN); qq = np.clip((p - PKN) / (1 - PKN), 0, 1); eb = kn * (1 - qq) + B * qq; eb = eb + nz(h_((1 + PKN) / 2) - (kn + B) / 2) * (.0016 * 4 * qq * (1 - qq)); a_ = np.clip((p - PKN + .022) / .044, 0, 1); a_ = np.where(p < PKN + .022, a_ ** 2 * (3 - 2 * a_), 1.); ebn = np.where(p < PKN, kn + (kn - eb), eb); return (H + (eb - H) * wk * a_ * (p > PKN - .022) * (p < 1)).reshape(sh + (3,))
# hinteres Ende genau auf die gemessene Heckklappenfuge ziehen
_g = CUR['tgGapU']; _g = _g[(_g[:, 1] > 1.352)]; _ge = frame_raw(np.array([T1]), np.array([0.]))[0]; ENDC = Curve3(np.r_[[_ge], _g, [(-.518, 1.4068, 1.8606), (-.500, 1.4126, 1.8563)]], 2e-6); _v = np.linspace(0, .08, 41); _dl = CubicSpline(_v, ENDC(_v / .08) - frame_raw(np.full(41, T1), _v))
def frame_pos(t, v): t, v = np.broadcast_arrays(np.asarray(t, float), np.asarray(v, float)); w = np.clip((t - 4.42) / (T1 - 4.42), 0, 1.02)[..., None]; w = w * w * (3 - 2 * w); vc = np.clip(v, 0, .08); return frame_raw(t, v) + w * (_dl(vc) - _dl(0. * vc) * (1 - vc[..., None] / .08))
def fref(t, v): return np.stack([-np.ones(np.shape(t)), 1.2 * np.ones(np.shape(t)), 0 * np.asarray(t, float)], -1)
frameS = Surf(frame_pos, fref, h=2e-4)
WSIDE = [(0, -1.075), (.1, -1.066), (.3, -1.0436), (.5, -1.018), (.60, -1.0044), (.656, -.99), (.696, -.966), (.7176, -.9436), (.732, -.918), (.7396, -.882), (.7345, -.832), (.7145, -.744), (.6905, -.640), (.6665, -.528), (.6425, -.416), (.6185, -.304), (.608, -.287, 1), (.60, -.2896), (.56, -.3056), (.5, -.322), (.4, -.346), (.3, -.364), (.2, -.376), (.1, -.382), (0, -.383)]
FRIT = [(0, -.992), (.2, -.984), (.4, -.968), (.56, -.948), (.655, -.930), (.688, -.912), (.704, -.872), (.704, -.824), (.688, -.76), (.64, -.56), (.602, -.392), (.592, -.350), (.56, -.344), (.4, -.384), (.19, -.408, 1), (.08, -.50, 1), (.03, -.570), (0, -.575)]
def top(out, q=1.):
    tol = 2.8e-4 * q
    # Dachrahmen: an der A-Säule Fuge zur Scheibe, am Dach stoßen die Flächen glatt aneinander
    tc = 2.548; u = lambda a, b, n: np.linspace(a, b, n); lo = np.c_[u(T0, T1, 90), 0 * u(0, 1, 90)]; hi = lambda a, b, n: np.c_[u(a, b, n), np.full(n, .08)]
    ow = lo[lo[:, 0] < 4.45]; J_ = np.r_[lo[lo[:, 0] >= 4.44]]
    patch(out, 'paint', frameS, [(ow, ('g', .0015, .0)), (J_, 'k'), (np.array([(T1, 0), (T1, .08)]), ('g', .0018, .0035)), (hi(T1, tc, 60), 'k'), (hi(tc, T0, 40), ('g', .002, .0)), (np.array([(T0, .08), (T0, 0)]), 'g')], creases=[(np.c_[np.linspace(T0 + .008, 2.84, 60), np.full(60, (PKN + e_) * .08)], .0) for e_ in (-.022, .022)], aniso=5, tol=tol, ang=10)
    # Dach
    z1 = ZMAP(u(tc, T1, 60)); side_ = np.c_[z1, RAILX(z1) + .0015]; re = CUR['roofEnd']; rear = np.c_[re[:, 2], -re[:, 0]]; rear = rear[np.argsort(-rear[:, 1])]; ws = np.array([(z, x) for x, z in sp(WSIDE, .01) if z > -.45 and x < .6135]); ws = ws[np.argsort(ws[:, 1])]
    patch(out, 'paint', roofS, [(ws + [.004, 0], ('g', .002, .0)), (side_, 'k'), (rear[rear[:, 1] < .502], 'g'), (np.array([(rear[-1][0], 0.), (ws[0][0], 0.)]), 'k')], aniso=2.2, tol=tol, ang=14)
    # Motorhaube (Fugenbreite entlang der geneigten Fläche gemessen: Inset entlang der Seitenkante)
    hf = [(-2.123, 0), (-2.123, .30), (-2.1225, .44), (-2.1185, .505), (-2.096, .55), (-2.051, .622), (-2.0015, .6895), (-1.9655, .73), (-1.945, .7365)]; _hh = sp([q for q in L.HGAP if .860 < q[0] <= 1.8879], .006); _hp = PATH.pos(_hh[:, 0], Dfen(_hh[:, 0], _hh[:, 1]), _hh[:, 1]); gp = np.r_[np.c_[_hp[:, 2], -_hp[:, 0]], np.array([(-.9683, .7398)])]; _nn = hoodS(gp[:, 0], gp[:, 1])[1]; gp = gp + np.c_[0 * gp[:, 0], np.r_[.00355 * (1 - np.clip(_nn[:-1, 1] / np.hypot(_nn[:-1, 0], _nn[:-1, 1]), .3, 1)), 0]]; _hk = _he[::-1, ::-1]; hf = [q for q in hf if q[0] < _hp[0, 2] - .012] + [tuple(gp[0])]
    cr = HOOD.line(2, -2.115, -.99, 60); patch(out, 'paint', hoodS, [(sp(hf, .008), ('g', .0042, .001, .012, 'dark', 0)), (gp, 'g'), (_hk, ('g', .0018, -.0036, .012)), (np.array([(-1.095, 0), (-2.123, 0)]), 'k')], creases=[(np.c_[cr[:, 0], cr[:, 1] + o], 0) for o in (-.005, 0, .005)], aniso=2., tol=tol, ang=12)
    # Frontscheibe: schwarzer Rand und klares Glas
    w = sp(WSIDE, .012); f = sp(FRIT, .012); wo = np.r_[w, [w[0]]]
    patch(out, 'gloss', windS, [(w, 'k'), (np.r_[[w[-1]], f[::-1][:1]], 'k'), (f[::-1], 'k'), (np.r_[f[:1], w[:1]], 'k')], aniso=1.4, tol=tol, off=-.0035, ang=14)
    patch(out, 'glass', windS, [(f, 'k'), (np.r_[f[-1:], f[:1]], 'k')], aniso=1.4, tol=tol * 1.5, off=-.0035, ang=14)
    # Gummilippe zwischen Scheibe und Blech, dunkler Grund
    e = w[(w[:, 1] > -.96)]; X, n = windS(e[:, 0], e[:, 1], -.0045); sweep(out, 'seal', X, n, [(-.0045, 0), (-.003, .0018), (.0035, .0012), (.006, -.006)], 'B')
    leiste(out)
_K02 = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kam02.json')))
def LEISTE_INNEN(uv, h):
    """Bildpunkte von p02 auf die um h angehobene Scheibe legen"""
    x = (uv - _K02['c']) / _K02['f']; y = x.copy()
    for _ in range(3): y = x / (1 + _K02['k'] * (y ** 2).sum(1))[:, None]
    d = np.c_[y, np.ones(len(y))] @ np.array(_K02['R']); e = np.array(_K02['e']); s = np.full(len(y), (-.9 - e[2]) / 1.); s = (-.92 - e[2]) / d[:, 2]
    for _ in range(30):
        g = lambda s: (e + d * s[:, None])[:, 1] - WIND(np.abs((e + d * s[:, None])[:, 0]), (e + d * s[:, None])[:, 2]) - h * 1.12; f = g(s); s = s - np.clip(f / ((g(s + 1e-4) - f) / 1e-4), -.05, .05)
    return e + d * s[:, None]
def leiste(out):
    """erhabene Wasserfangleiste zwischen Scheibe und A-Säule, läuft an der Haubenecke aus"""
    A, B = Curve3(WE2), Curve3(WE1); u = np.linspace(.03, 1.0, 40); P, Q = A(u), B(u); o = P[:, 1] > 1.046; P, Q = P[o], Q[o]; u = u[o]; W = Q - P; w = np.linalg.norm(W, axis=1); W = nz(W); M = nz(np.cross(nz(np.gradient(P, axis=0)), W)); M *= np.sign(M[:, 1:2]); k = np.clip((1 - u) / .10, .25, 1)
    fl = [(0, .0004, -.0040), (0, .0004, -.0003), (.25, 0, .0004), (.55, 0, .0008), (1, -.0068, .0004)]; gr = [(-.0068, .0004), (-.0061, -.0008), (-.0053, .0002), (-.0032, .0012), (-.0010, .0006), (0, -.0016), (.0002, -.0070), (-.0012, -.0200)]
    grid(out, 'trim', np.array([P + W * (a * w + b)[:, None] + M * (h * k)[:, None] for a, b, h in fl]), sharp=(1,), ref=lambda g: np.broadcast_to(M, g.shape))
    # Auslauf: Grat folgt dem Scheibenrand (p02, helle Linie), Knicklinie trifft den Kotflügelrand kurz vor der Haubenecke
    hg = lambda p: (p[1] - WIND(abs(p[0]), p[2])) / 1.12; m = 18; q0, p0 = Q[0], P[0]; h0 = hg(q0)
    rs = lambda g, n: np.array([PchipInterpolator(np.r_[0, np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=1))], g[:, i])(np.linspace(0, np.linalg.norm(np.diff(g, axis=0), axis=1).sum(), n)) for i in range(3)]).T
    uv = np.array([(1114.5, 334.8), (1119, 332.4), (1124, 329.8), (1130, 326), (1135, 322.6), (1140, 318.3), (1144, 313.8), (1148, 307.4), (1152, 300.2)], float); g = LEISTE_INNEN(uv, np.linspace(.0026, h0, len(uv))); g = np.r_[g[g[:, 1] < q0[1] - .006], [q0]]; qe = rs(g, m)
    tq = nz(np.gradient(np.r_[qe, Q[1:3]], axis=0))[:m]; e = 2e-3; ng = nz(np.stack([-(WIND(np.abs(qe[:, 0]) + e, qe[:, 2]) - WIND(np.abs(qe[:, 0]) - e, qe[:, 2])) / (2 * e) * np.sign(qe[:, 0]), np.ones(m), -(WIND(np.abs(qe[:, 0]), qe[:, 2] + e) - WIND(np.abs(qe[:, 0]), qe[:, 2] - e)) / (2 * e)], 1)); We = nz(np.cross(tq, ng)); We *= np.sign((We * W[0]).sum(1))[:, None]; f = np.linspace(0, 1, m)[:, None]; f = f * f * (3 - 2 * f); Me = nz(ng * (1 - f) + M[0] * f); We = nz(We * (1 - f) + W[0] * f); kk = np.r_[np.linspace(.35, 1, m) * k[0], k[1:]]
    QQ, WW, MM = np.r_[qe, Q[1:]], np.r_[We, W[1:]], np.r_[Me, M[1:]]; kk = np.r_[np.linspace(.35, 1, m - 1) * k[0], k[:1], k[1:]]; bb = np.r_[np.linspace(.55, 1, m - 1), np.ones(len(Q))]; GR = np.array([QQ + WW * (b * bb)[:, None] + MM * (h * kk)[:, None] for b, h in gr]); grid(out, 'trim', GR, sharp=(3 - 2, 5), ref=lambda g: np.broadcast_to(MM, g.shape))
    E = np.array([r[0] for r in GR]); grid(out, 'trim', [E, np.broadcast_to(E.mean(0) - nz(QQ[1] - QQ[0]) * .001, E.shape)], ref=-nz(QQ[1] - QQ[0]))
    # Fläche zwischen Kotflügelrand, Haubenkante und Grat: ein Streifen mit Knicklinie
    hr = np.array(L.RIM3)[::-1]; uo = np.linspace(-.02, .2, 60); ho = A(uo)[::-1]; ho = ho[(ho[:, 1] < p0[1] - .001) & (ho[:, 1] > 1.0345)]; hr = np.r_[[p0], ho, hr]; hx = np.linspace(.7385, .7065, 6); hh = np.c_[-hx, HOOD(HKZ(hx), hx) - .0045, HKZ(hx) + .0005]; ra = rs(hr, 60) - [0, .0006, 0]; a_, b_ = project02(ra), None; i = np.argmin(np.abs(a_[:, 0] - 1129.5)); innen = QQ[:m] + WW[:m] * (-.0068 * bb[:m, None]) + MM[:m] * (.0004 * kk[:m, None]); j0 = innen[-1]; from scipy.interpolate import LinearNDInterpolator as LN; n = 24; Ra, Ri = rs(np.r_[ra, hh], 60), rs(innen[::-1], 60); ww = np.linspace(0, 1, 30)[:, None, None]; RR = Ra * (1 - ww) + Ri * ww; cr = LN(project02(RR.reshape(-1, 3)), RR.reshape(-1, 3))(np.array([(1132, 340.2), (1135, 337), (1140, 331), (1145, 325), (1150, 317.5), (1155, 307.5), (1159, 299)], float)); cr = cr[np.isfinite(cr[:, 0])]; cr = np.r_[[ra[i]], cr[cr[:, 1] < j0[1] - .003], [j0]]
    C_ = rs(cr, n); R_ = rs(ra[:i + 1], n)[::-1]; grid(out, 'trim', [R_ - [0, .004, 0], R_, R_ * .5 + C_ * .5 + [0, .0004, 0], C_, C_ - [0, .0012, 0]], sharp=(1, 3), ref=[-.2, 1., 0])
    un = np.r_[rs(np.r_[ra[i:], hh], n)[::-1]][::1]; I_ = rs(innen, n); D_ = np.r_[un, C_[1:] - [0, .0012, 0]]; d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(D_, axis=0), axis=1))]; wi = np.linspace(0, 1, 2 * n) ** 1.0; D_ = np.array([np.interp(wi * d[-1], d, D_[:, q]) for q in range(3)]).T; I_ = rs(innen, 2 * n); grid(out, 'trim', [D_, D_ * .5 + I_ * .5, I_], ref=[-.2, 1., 0])
def project02(P):
    c = (np.asarray(P, float) - _K02['e']) @ np.array(_K02['R']).T; q = c[:, :2] / c[:, 2:]; return q * (1 + _K02['k'] * (q ** 2).sum(1))[:, None] * _K02['f'] + _K02['c']