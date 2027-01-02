# Haube, Frontscheibe, Dach, Heckklappe als Höhenfelder durch die Messlinien
from skin import *
def ip(P, a, b): P = P[np.argsort(P[:, a])]; k = np.r_[True, np.diff(P[:, a]) > 1e-4]; return PchipInterpolator(P[k, a], P[k, b], extrapolate=True)
def pins(f, P, s, name, a, b, c): P = np.atleast_2d(np.array(P, float)); Q = np.abs(P[:, 0]); V = [Q, P[:, 1], P[:, 2]]; f.pin(V[a], V[b], V[c], s, name)
def hood(quiet=False, mu=14., extra=()):
    z = np.linspace(-2.17, -.96, 122); cr = R['crease']; HG = R['hoodGap']; HG = HG[HG[:, 2] < -1.07]
    cx = PchipInterpolator(np.r_[-2.2, cr[:, 2]], np.r_[.468, -cr[:, 0]], extrapolate=True)(z); gz = np.r_[-2.2, -2.1, HG[1:, 2], -.95]; gx = PchipInterpolator(gz, np.r_[.60, .67, -HG[1:, 0], .82])(z); gx = np.maximum(gx, cx + .022)
    rows = np.array([0 * z, cx * .5, cx, gx, gx + .06]); f = Field(z, rows, [10, 10, 7, 3], np.array([0 * z, 0 * z, step(z, -2.3, 0), 0 * z, 0 * z])); f.bend(mu)
    pins(f, cr, .0012, 'crease', 2, 0, 1); pins(f, HG[1:], .0015, 'gap', 2, 0, 1); pins(f, R['hoodCor'], .003, 'corner', 2, 0, 1); pins(f, R['hoodF'], .003, 'front', 2, 0, 1); pins(f, R['cowl'], .0025, 'cowl', 2, 0, 1)
    f.slope(z, 0, 0 * z, .004, 1)
    for P, s in extra: pins(f, P, s, 'mitte', 2, 0, 1)
    return f.solve(quiet=quiet)
WT = [(0, 1.367, -.385), (.2, 1.365, -.379), (.4, 1.357, -.356), (.6, 1.337, -.309)]
def wind(quiet=False, mu=20.):
    x = np.linspace(0, .80, 81); lo = PchipInterpolator([0, .3, .6, .75, .8], [-1.16, -1.13, -1.04, -.96, -.93])(x); hi = PchipInterpolator([0, .3, .6, .8], [-.33, -.31, -.25, -.16])(x)
    f = Field(x, np.array([lo, (lo + hi) / 2, hi]), [14, 14], np.zeros((3, 81))); f.bend(mu, ws=.6)
    pins(f, R['wsEdge'], .002, 'wsEdge', 0, 2, 1); pins(f, WT, .003, 'oben', 0, 2, 1); pins(f, R['cowl'][R['cowl'][:, 0] > -.72] + [0, -.012, .012], .006, 'cowl', 0, 2, 1); f.slope(x[:1], 0, [0], 1, 1)
    for i in range(29): f._add(np.array([[i, f.nv + i]]), np.array([[-1, 1.]]) / .0004, 0.)
    return f.solve(quiet=quiet)
ROOFC = [(0, 1.478, 0.), (0, 1.486, .2), (0, 1.4895, .5), (0, 1.4885, .8), (0, 1.484, 1.05), (0, 1.473, 1.35), (0, 1.456, 1.65)]
def roof(quiet=False, mu=14., rc=None):
    z = np.linspace(-.42, 2.0, 122); ct = R['chrTop']; e = np.r_[[(-.625, 1.33, -.32)], [(-.667, 1.33, -.19)], ct, [(-.60, 1.345, 1.7), (-.588, 1.33, 1.9)]]; ex = PchipInterpolator(np.r_[-.45, e[:, 2], 2.05], np.r_[.60, -e[:, 0], .56])(z)
    rl = R['railB']; rx = PchipInterpolator([-.45, -.15, .3, .8, 1.3, 1.8, 2.05], [.50, .535, .550, .535, .505, .474, .46])(z)
    f = Field(z, np.array([0 * z, rx * .5, rx, ex, ex + .03]), [8, 8, 8, 2], np.zeros((5, len(z)))); f.bend(mu)
    pins(f, ct, .002, 'chrom', 2, 0, 1); pins(f, WT, .003, 'scheibe', 2, 0, 1); pins(f, ROOFC if rc is None else rc, .003, 'mitte', 2, 0, 1); q = rl.copy(); q[:, 0] = -np.interp(q[:, 2], z, rx); q[:, 1] -= .003; pins(f, q, .004, 'reling', 2, 0, 1); pins(f, R['roofEnd'], .002, 'ende', 2, 0, 1)
    f.slope(z, 0, 0 * z, .004, 1); f.slope(z[z > .1], 3, -1.05 + 0 * z[z > .1], .12, -1); return f.solve(quiet=quiet)
def zeichen():
    """Blech rund um das VW-Zeichen (Rand liegt 1 mm vor dem Blech) und unter dem Schriftzug (Buchstaben 3 mm stark), aus p03 und p11 räumlich bestimmt"""
    a = np.linspace(-np.pi / 2, np.pi / 2, 9); C0, T, B = np.array([0, .9002, 2.4404]), np.array([0, .958, 2.431]), np.array([0, .845, 2.445]); v = (T - B) / np.linalg.norm(T - B); k = np.radians(.85); n = np.array([0, -v[2], v[1]]); v = v * np.cos(k) - n * np.sin(k); n = np.array([0, -v[2], v[1]])
    r = C0 - n * .0010 + .0585 * (np.cos(a)[:, None] * np.array([1., 0, 0]) + np.sin(a)[:, None] * v); q = np.array([(.0347, .8310, 2.4513), (.0708, .8317, 2.4500), (.1014, .8307, 2.4493), (.1252, .8310, 2.4478), (.0346, .8148, 2.4518), (.0585, .8146, 2.4501), (.0830, .8148, 2.4498), (.1215, .8140, 2.4474)]) - [0, 0, .003]
    return np.r_[r, q]
def trenn_ring():
    """Ringfläche auf der Trennfuge der Rückleuchte: dort müssen Klappe und Seitenteil bündig sein"""
    r = pickle.load(open('ring.pkl', 'rb')); S = np.array([(5.3106, .9934), (5.3180, .9850), (5.3225, .9771), (5.3240, .9700), (5.3262, .9600), (5.3290, .9450), (5.3320, .9300), (5.3360, .9100), (5.3400, .8900), (5.3440, .8700), (5.3478, .8560)]); import re
    L = np.array(eval(re.search(r'^SPL *= *(\[.*?\])', open('gen/lampr.py').read(), re.M).group(1))); o = np.argsort(L[:, 1]); y = np.r_[np.linspace(.856, .96, 8), .9665, .972, .9771, .982, .988, .9934]; t = np.interp(y, L[o, 1], L[o, 0]); return PATH.pos(t, r.val(t, y), y) * [-1, 1, 1]
def tail(quiet=False, mu=14.):
    x = np.linspace(0, .75, 76); gb = PchipInterpolator([0, .194, .389, .583, .75], [1.048, 1.046, 1.046, 1.049, 1.052])(x); cr = PchipInterpolator([0, .3, .6, .75], [.803, .802, .800, .798])(x)
    kn = PchipInterpolator([0, .35, .50, .6176, .75], [.9795, .9795, .9785, .9775, .9765])(x)
    f = Field(x, np.array([0 * x + .57, cr, kn, gb, 0 * x + 1.40]), [12, 10, 5, 18], np.array([0 * x, 0 * x + 1, 0 * x + 1, 0 * x + .9, 0 * x])); f.bend(mu)
    P = lambda k, s, n: pins(f, k, s, n, 0, 1, 2)
    S3 = {n: np.array(v) for n, v in json.load(open('sym3.json')).items()}
    for n, lo in (('fuge o', .0015), ('fuge u', .0018), ('fuge m', .0025), ('kante', .0015), ('kante m', .0030)):
        for v in S3[n][::2]: f.pin(v[:1], v[1:2], v[2:3], max(lo, v[3]), n)
    P([E['creG']], .002, 'leuchte'); P([q for q in json.load(open('sym_split.json')) if q[1] < .93], .0018, 'trennfuge'); P(trenn_ring(), .0015, 'ring/fuge'); B = np.array(json.load(open('sym_lampe.json'))[1]); [f.pin(v[:1], v[1:2], v[2:3] + .0012, max(.0018, 1.0 * w), 'lampe') for v, w in zip(B[::3], np.interp(np.arange(len(B))[::3], [0, 20, 30, 59], [.006, .002, .0018, .0025]))]; P(R['creR'][1:], .003, 'knick'); P(R['glBot'][np.abs(R['glBot'][:, 0]) < .56], .003, 'glas u'); P(R['tgGapU'], .003, 'spalt o'); P(zeichen(), .0015, 'zeichen'); P([E['recT']], .002, 'mulde')
    P([(0, 1.36, 2.03), (.3, 1.36, 2.01)], .02, 'glas o'); f.slope(x[:1], 0, [0], 1, 1)
    for i in range(f.nv): f._add(np.array([[i, f.nv + i]]), np.array([[-1, 1.]]) / .0004, 0.)
    return f.solve(quiet=quiet)
from scipy.optimize import least_squares
def hood_c():
    """Haubenmitte aus den Umrissen in p02 und p08"""
    from contour import touch
    zs = [-1.95, -1.75, -1.5, -1.28]; xr = lambda z: np.interp(z, [-2.1, -1.96, -1.5, -1.0], [.5, .72, .79, .76])
    f0 = hood(quiet=True); h0 = f0.val(np.array(zs), np.zeros(4))
    def run(h, quiet=True): return hood(quiet=quiet, extra=[([(0, y, z) for y, z in zip(h, zs)], .002)])
    def res(h, full=False):
        f = run(h); A = [touch(lambda z, x: f.val(z, x), t, (-2.10, -1.06), xr, n=16) for t in ('hs08|p08', 'hs02|p02')]
        if full: print('  Umriss Haube mm', [np.round(a[:, 3] * 1000, 1).tolist() for a in A])
        r = np.zeros(32); g = np.concatenate([a[:, 3] for a in A]) * 1000; r[:len(g)] = g; return np.r_[r, (h - h0) / .02]
    s = least_squares(res, h0, loss='soft_l1', f_scale=2, diff_step=.004, max_nfev=6); print('  Mitte vorher', h0.round(3), 'nachher', s.x.round(3)); res(s.x, True); return run(s.x, False)
def roof_c():
    """Dachmitte (glatte Kurve durch 4 Höhen) aus den Umrissen in p02 und p03"""
    from contour import touch
    zs = np.array([.05, .6, 1.15, 1.72]); h0 = np.array([1.462, 1.478, 1.474, 1.452]); zz = np.linspace(.05, 1.72, 9)
    def run(h, quiet=True): y = CubicSpline(zs, h, bc_type='natural')(zz); return roof(quiet=quiet, rc=[(0, a, z) for a, z in zip(y, zz)] + [(.3, a - .0105, z) for a, z in zip(y, zz)])
    def res(h, full=False):
        f = run(h); A = [touch(lambda z, x: f.val(z, x), t, (-.36, 1.75), .50, sel=s, n=9) for t, s in (('rs02|p02', lambda u: u > 1085), ('rs03a|p03', None), ('rs03b|p03', None))]
        if full: print('  Umriss Dach mm', [np.round(a[:, 3] * 1000, 1).tolist() for a in A if len(a)])
        r = np.zeros(27); g = np.concatenate([a[:, 3] for a in A if len(a)]) * 1000; r[:len(g)] = g; return np.r_[r, (h - h0) / .02]
    s = least_squares(res, h0, loss='soft_l1', f_scale=2, diff_step=.003, max_nfev=5); print('  Mitte', dict(zip(zs, s.x.round(3)))); res(s.x, True); return run(s.x, False)
if __name__ == '__main__':
    import sys
    ALL = dict(ring=ring_c, hood=hood, wind=wind, roof=roof_c, tail=tail)
    try: q = pickle.load(open('skin.pkl', 'rb'))
    except Exception: q = {}
    for n in sys.argv[1:] or ALL: print(n); q[n] = ALL[n]()
    pickle.dump(q, open('skin.pkl', 'wb'))
    h = q['hood']; zz = np.arange(-2.12, -1.0, .1); print('Haube Mitte', h.val(zz, 0 * zz).round(3), '\n .3', h.val(zz, 0 * zz + .3).round(3)); r = q['roof']; zz = np.arange(-.4, 1.95, .2); print('Dach', r.val(zz, 0 * zz).round(3), r.val(zz, 0 * zz + .4).round(3)); w = q['wind']; zz = np.arange(-1.1, -.35, .1); print('Scheibe', w.val(0 * zz, zz).round(3), w.val(0 * zz + .5, zz).round(3)); t = q['tail']; yy = np.arange(.6, 1.4, .05); print('Heck', t.val(0 * yy, yy).round(3), t.val(0 * yy + .5, yy).round(3))
