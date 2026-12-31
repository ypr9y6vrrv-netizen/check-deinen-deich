# Dach, Dachrahmen mit A-Säule, Motorhaube, Frontscheibe
from side import *
UP = lambda a, b: np.broadcast_to(np.array([0, 1., 0]), np.shape(np.asarray(a, float) + 0) + (3,))
HOOD = FLD['hood']; ROOF = FLD['roof']; WIND = FLD['wind']; TAIL = FLD['tail']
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
def frame_raw(t, v):
    """v: 0 = Kante über dem Fensterchrom, .08 = Scheibenrand bzw. Reling"""
    t, v = np.broadcast_arrays(np.asarray(t, float), np.asarray(v, float)); sh = t.shape; t, v = t.ravel(), v.ravel(); tc = np.clip(t, T0, T1); y0 = E0y(tc); A = PATH.pos(tc, Dfen(tc, y0), y0); e = 2e-3; A2 = PATH.pos(tc, Dfen(tc, y0 + e), y0 + e); ta = (A2 - A) / e
    B, w = upper(tc); d = np.linalg.norm(B - A, axis=1, keepdims=True); x, z = -B[:, 0], B[:, 2]
    # Tangente quer: auf der Scheibe entlang x, auf dem Dach entlang x (jeweils nach innen)
    e = 3e-3; gw = np.stack([np.full(len(x), 1.), -(WIND(x, z) - WIND(x - e, z)) / e, 0 * x], 1); gr = np.stack([np.full(len(x), 1.), -(ROOF(z, x) - ROOF(z, x - e)) / e, 0 * x], 1); ch = nz(B - A); along = nz(upper(np.clip(tc + 1e-3, T0, T1))[0] - upper(np.clip(tc - 1e-3, T0, T1))[0])
    gw = nz(nz(gw - along * (gw * along).sum(1, keepdims=True)) * .72 + ch * .28); gr = nz(gr - along * (gr * along).sum(1, keepdims=True) * .6); tb = nz(gw * (1 - w[:, None]) + gr * w[:, None]); ta = nz(ta); al0 = nz(np.gradient(A, axis=0)) if len(A) > 2 else ta
    p = (v / .08)[:, None]; k = d * 1.0; pc = np.clip(p, 0, 1); H = (2 * pc ** 3 - 3 * pc ** 2 + 1) * A + (pc ** 3 - 2 * pc ** 2 + pc) * k * ta + (3 * pc ** 2 - 2 * pc ** 3) * B + (pc ** 3 - pc ** 2) * k * tb; H = H + np.minimum(p, 0) * k * ta + np.maximum(p - 1, 0) * k * tb + 0; return H.reshape(sh + (3,))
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
    patch(out, 'paint', frameS, [(ow, ('g', .0015, .0)), (J_, 'k'), (np.array([(T1, 0), (T1, .08)]), ('g', .0018, .0035)), (hi(T1, tc, 60), 'k'), (hi(tc, T0, 40), ('g', .002, .0)), (np.array([(T0, .08), (T0, 0)]), 'g')], aniso=5, tol=tol, ang=10)
    # Dach
    z1 = ZMAP(u(tc, T1, 60)); side_ = np.c_[z1, RAILX(z1) + .0015]; re = CUR['roofEnd']; rear = np.c_[re[:, 2], -re[:, 0]]; rear = rear[np.argsort(-rear[:, 1])]; ws = np.array([(z, x) for x, z in sp(WSIDE, .01) if z > -.45 and x < .6135]); ws = ws[np.argsort(ws[:, 1])]
    patch(out, 'paint', roofS, [(ws + [.004, 0], ('g', .002, .0)), (side_, 'k'), (rear[rear[:, 1] < .502], 'g'), (np.array([(rear[-1][0], 0.), (ws[0][0], 0.)]), 'k')], aniso=2.2, tol=tol, ang=14)
    # Motorhaube
    hf = [(-2.123, 0), (-2.123, .30), (-2.1225, .44), (-2.1185, .505), (-2.096, .55), (-2.051, .622), (-2.0015, .6895), (-1.9655, .73), (-1.945, .7365)]; gp = [(-1.945, .7365), (-1.898, .7440), (-1.799, .7606), (-1.70, .7738), (-1.601, .7835), (-1.502, .7935), (-1.439, .7985), (-1.304, .8020), (-1.205, .8035), (-1.133, .8030), (-1.088, .7993), (-1.034, .7894), (-1.007, .784), (-.9935, .775), (-.982, .7525), (-.980, .736), (-.984, .724), (-1.007, .712), (-1.019, .685), (-1.025, .64), (-1.034, .559), (-1.0475, .433), (-1.0655, .28), (-1.079, .154), (-1.0925, .064), (-1.095, 0)]
    cr = FLD['hood'].line(2, -2.115, -.99, 60); patch(out, 'paint', hoodS, [(sp(hf, .008), ('g', .0042, .001, .012, 'dark', 0)), (sp(gp, .008), 'g'), (np.array([(-1.095, 0), (-2.123, 0)]), 'k')], creases=[(np.c_[cr[:, 0], cr[:, 1] + o], 0) for o in (-.005, 0, .005)], aniso=2., tol=tol, ang=12)
    # Frontscheibe: schwarzer Rand und klares Glas
    w = sp(WSIDE, .012); f = sp(FRIT, .012); wo = np.r_[w, [w[0]]]
    patch(out, 'gloss', windS, [(w, 'k'), (np.r_[[w[-1]], f[::-1][:1]], 'k'), (f[::-1], 'k'), (np.r_[f[:1], w[:1]], 'k')], aniso=1.4, tol=tol, off=-.0035, ang=14)
    patch(out, 'glass', windS, [(f, 'k'), (np.r_[f[-1:], f[:1]], 'k')], aniso=1.4, tol=tol * 1.5, off=-.0035, ang=14)
    # Gummilippe zwischen Scheibe und Blech, dunkler Grund
    e = w[(w[:, 1] > -.96)]; X, n = windS(e[:, 0], e[:, 1], -.0045); sweep(out, 'seal', X, n, [(-.0045, 0), (-.003, .0018), (.0035, .0012), (.006, -.006)], 'B')
    leiste(out)
def leiste(out):
    """erhabene Wasserfangleiste zwischen Scheibe und A-Säule"""
    A, B = Curve3(WE2), Curve3(WE1); u = np.linspace(-.012, 1.0, 40); P, Q = A(u), B(u); T = nz(A(u, 1)); W = Q - P; w = np.linalg.norm(W, axis=1); W = nz(W); M = nz(np.cross(T, W)); M *= np.sign(M[:, 1:2]); k = np.clip((1 - u) / .10, .25, 1)
    pr = [(0, .0004, -.0040), (0, .0004, -.0003), (.25, 0, .0004), (.55, 0, .0008), (1, -.0068, .0004), (1, -.0061, -.0008), (1, -.0053, .0002), (1, -.0032, .0012), (1, -.0010, .0006), (1, 0, -.0016), (1, .0002, -.0070), (1, -.0012, -.0200)]
    grid(out, 'trim', np.array([P + W * (a * w + b)[:, None] + M * (h * k)[:, None] for a, b, h in pr]), sharp=(1, 5, 9), ref=lambda g: np.broadcast_to(M, g.shape))
