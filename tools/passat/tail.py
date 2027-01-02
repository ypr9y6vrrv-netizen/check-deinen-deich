# Heckklappe mit Kennzeichenmulde, Heckscheibe, Dachspoiler
from top import *
CREASE = PchipInterpolator([0, .10, .30, .5325, .60, .70], [.8025, .8023, .8015, .7990, .7978, .7965])
LAMP_I = [(.6124, .9934, 1), (0.5968, 0.9931), (0.5798, 0.9923), (0.5628, 0.9916), (0.5459, 0.9909), (0.5289, 0.9900), (0.5119, 0.9890), (0.4950, 0.9880), (0.4780, 0.9869), (0.4610, 0.9856), (0.4441, 0.9842), (0.4272, 0.9831), (0.4110, 0.9800), (0.4005, 0.9685), (0.3930, 0.9534), (0.3858, 0.9380), (0.3789, 0.9225), (0.3777, 0.9066), (0.3926, 0.8994), (0.4089, 0.8945), (0.4252, 0.8900), (0.4416, 0.8854), (0.4580, 0.8809), (0.4744, 0.8765), (0.4909, 0.8723), (0.5073, 0.8679), (0.5236, 0.8633), (0.5400, 0.8589), (0.5567, 0.8556), (0.5735, 0.8538), (0.5905, 0.8527), (0.5972, 0.8525), (.6064, .8528, 1)]      # Leuchte in der Klappe
SPLX = [(0.6124, 0.9934), (0.6117, 0.9870), (0.6120, 0.9800), (0.6134, 0.9720), (0.6142, 0.9640), (0.6138, 0.9545), (0.6133, 0.9447), (0.6127, 0.9350), (0.6120, 0.9253), (0.6112, 0.9155), (0.6104, 0.9057), (0.6095, 0.8960), (0.6087, 0.8862), (0.6079, 0.8765), (0.6071, 0.8668), (0.6064, 0.8528)]      # Trennfuge Klappe/Seitenleuchte (|x|, y)
GAPL = [(0.6064, 0.8515), (0.6060, 0.8478), (0.6041, 0.8255), (0.6015, 0.8022), (0.5986, 0.7783), (0.5960, 0.7544), (0.5938, 0.7309), (0.5903, 0.7082), (0.5824, 0.6868), (0.5687, 0.6677), (0.5517, 0.6514), (0.5330, 0.6374), (0.5130, 0.6243), (0.4919, 0.6130), (0.4701, 0.6057), (0.4475, 0.6021), (0.4244, 0.6007), (0.4008, 0.5998), (0.3771, 0.5995), (0.3532, 0.5993), (0.3294, 0.5991), (0.3057, 0.5990), (0.2820, 0.5988), (0.2585, 0.5986), (0.2350, 0.5984), (0.2115, 0.5982), (0.1881, 0.5980), (0.1647, 0.5979), (0.1413, 0.5977), (0.1178, 0.5976), (0.0943, 0.5976), (0.0708, 0.5975), (0.0472, 0.5975), (0.0235, 0.5975), (0.0000, 0.5976)]      # Klappenfuge, links/rechts gemittelt und räumlich bestimmt
import json as _js, os as _os
_LD = _js.load(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'lade.json')))      # Klappenkante T und Ladekante E im Raum (ladebau.py, aus p03, p11, p20)
def _gapneu():
    T = np.array(_LD['T'])[:, :2] * [-1, 1]; t = np.gradient(T, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]; n = np.c_[-t[:, 1], t[:, 0]]; n = np.where(((T - [.2, .9]) * n).sum(1)[:, None] > 0, n, -n); g = (T + n * .00175)[::-1]; g = g[(g[:, 1] < .834) & (g[:, 0] > .002)]; return GAPL[:2] + [tuple(p) for p in g[::4]] + [(0., float(T[0, 1] - .00175))]
GAPL = _gapneu()
KANTE = [(0.5381, 0.7990), (0.5284, 0.7899), (0.5171, 0.7794), (0.5061, 0.7691), (0.4951, 0.7589), (0.4842, 0.7489), (0.4733, 0.7389), (0.4625, 0.7289), (0.4515, 0.7188), (0.4405, 0.7086), (0.4293, 0.6983), (0.4179, 0.6882), (0.4062, 0.6781), (0.3943, 0.6685), (0.3821, 0.6594), (0.3695, 0.6513), (0.3565, 0.6444), (0.3430, 0.6390), (0.3292, 0.6349), (0.3150, 0.6319), (0.3005, 0.6299), (0.2858, 0.6287), (0.2709, 0.6281), (0.2558, 0.6278), (0.2407, 0.6279), (0.2255, 0.6279), (0.2103, 0.6280), (0.1951, 0.6280), (0.1799, 0.6280), (0.1648, 0.6279), (0.1497, 0.6278), (0.1347, 0.6277), (0.1197, 0.6276), (0.1048, 0.6274), (0.0898, 0.6273), (0.0749, 0.6272), (0.0600, 0.6271), (0.0451, 0.6270), (0.0301, 0.6269), (0.0151, 0.6269), (0.0000, 0.6269)]      # umlaufende Kante der Kennzeichenmulde
import shapely
from scipy.interpolate import RBFInterpolator
def _mulde():
    """Muldenboden: dünne Platte, die an der Kante genau auf der Außenhaut liegt und in der Mitte parallel zum Kennzeichen läuft"""
    k = sp(KANTE, .008); g = LineString(sp(KANTE, .002)); m = np.c_[np.zeros(9), np.linspace(.643, .795, 9)]; z0 = float(TAIL(0., KANTE[-1][1])); P = np.r_[np.c_[k, TAIL(k[:, 0], k[:, 1])], np.c_[m, z0 + (KANTE[-1][1] - m[:, 1]) * .1496]]; P = np.r_[P, P[P[:, 0] > 1e-6] * [-1, 1, 1]]
    f = RBFInterpolator(P[:, :2], P[:, 2], kernel='thin_plate_spline'); po = Polygon(np.r_[sp(KANTE, .002), [(-.02, KANTE[-1][1]), (-.02, .82), (.5379, .82)]]).buffer(0); shapely.prepare(po)
    # Neigungssprung an der Kante, für den sauberen Übergang
    s = np.linspace(0, g.length, 60); q = np.array([g.interpolate(v).coords[0] for v in s]); t = np.gradient(q, axis=0); n = np.c_[t[:, 1], -t[:, 0]]; n /= np.linalg.norm(n, axis=1)[:, None]; i = q + n * .012; i[shapely.contains_xy(po, i[:, 0], i[:, 1]) == False] = (q - n * .012)[shapely.contains_xy(po, i[:, 0], i[:, 1]) == False]; i[:, 0] = np.abs(i[:, 0]); G = np.maximum(.03, (TAIL(i[:, 0], i[:, 1]) - f(i)) / .012)
    return f, g, po, s, G
FL, KLINE, KPOLY, _ks, _kg = _mulde()
def zlow(x, y, k=.0009):
    x, y = np.broadcast_arrays(np.abs(np.asarray(x, float)), np.asarray(y, float)); sh = x.shape; x, y = x.ravel(), y.ravel(); T = np.asarray(TAIL(x, y), float); p = shapely.points(x, y); ins = shapely.contains_xy(KPOLY, x, y); d = shapely.distance(KLINE, p); D = np.where(ins, T - FL(np.c_[x, y]), -np.interp(shapely.line_locate_point(KLINE, p), _ks, _kg) * d)
    return (T - np.where(D >= k, D, np.where(D <= -k, 0, (D + k) ** 2 / (4 * k)))).reshape(sh)
lowT = Surf(lambda x, y: np.stack(np.broadcast_arrays(-x, y, zlow(x, y)), -1), tailS.ref)
glE = [(.6625, 1.0555, 1), (.6395, 1.106), (.6110, 1.1725), (.5835, 1.2375), (.5650, 1.281), (.5565, 1.301), (.549, 1.3150), (.538, 1.3320, 1)]      # Rand des Heckfensters
def tailgate(out, q=1.):
    tol = 2.8e-4 * q; A = np.arange; ln = lambda a, b, n: np.linspace(a, b, n); G = CUR['tgGapU']; gx = PchipInterpolator(G[:, 1], -G[:, 0])
    # --- Oberteil bis zur Kante
    top_ = np.array([(0, 1.0485), (.20, 1.0486), (.45, 1.0490), (.60, 1.0498), (gx(1.0502), 1.0502)]); sg = np.array([(gx(y), y) for y in ln(1.0502, .9995, 8)]); t = np.linspace(5.19, 5.3100, 14); tl = sp(L.TL_O, .005); m = (tl[:, 0] > 5.18) & (tl[:, 0] < 5.3100) & (tl[:, 1] > .98); X = ring(tl[m, 0], tl[m, 1], 0, True); le = np.c_[-X[:, 0], X[:, 1]]; li = sp(LAMP_I, .005); le = np.r_[[(gx(.9995), .9992)], le, li]; gl = sp(GAPL, .006); xc = ln(0, .5375, 40); cr = np.c_[xc, CREASE(xc)]; xk = float(np.interp(CREASE(.601), gl[::-1][:, 1], gl[::-1][:, 0])); cr2 = np.array([(.5375, CREASE(.5375)), (.57, CREASE(.57)), (xk, CREASE(xk))]); gu = gl[gl[:, 1] > CREASE(xk) + .002]
    patch(out, 'paint', tailS, [(top_, 'g'), (sg, 'g'), (le, 'g'), (np.r_[gu, [(xk, CREASE(xk))]], 'g'), (cr2[::-1], 'k'), (cr[::-1], ('g', .0022, .0, .0)), (np.array([(0, CREASE(0)), (0, 1.0485)]), 'k')], creases=[(FLD['tail'].line(2, 0, .41, 30, o), 0) for o in (-.004, .004)], aniso=2.4, tol=tol, ang=12)
    # Unterseite der Kante über dem Kennzeichen
    xs = ln(0, .5375, 48); yc = CREASE(xs); z0 = TAIL(xs, yc) - .0022; z1 = np.minimum(zlow(xs, yc - .0022), z0 - 1e-4); r = np.array([np.c_[-xs, yc - .0022, z0], np.c_[-xs, yc - .0030, z1 + .004], np.c_[-xs, yc - .0060, z1 + .0004], np.c_[-xs, yc - .0085, zlow(xs, yc - .0085)]]); grid(out, 'paint', r, 'B', sharp=(), ref=(0, -1, .1))
    # --- Unterteil mit Mulde
    lo = gl[gl[:, 1] < CREASE(xk) - .002]; crl = np.r_[np.c_[xs, yc - .0085][:-1], [(.5375, CREASE(.5375) - .0085), (.5375, CREASE(.5375))]]
    lowR = Rund(lowT, [(np.array([p[:2] for p in sp(KANTE, .006)]), .0036)]); patch(out, 'paint', lowR, [(crl, 'k'), (cr2, 'k'), (np.r_[[(xk, CREASE(xk))], lo], 'g'), (np.array([(0, GAPL[-1][1]), (0, CREASE(0) - .0085)]), 'k')], creases=[(sp(KANTE, .006), .0036), (sp(KANTE, .006), 0)], aniso=1.6, tol=tol, ang=14)
    # --- Heckscheibe: schwarzer Rand, klares Feld
    e = sp(glE, .01); gb = np.c_[ln(0, .6625, 24), np.interp(ln(0, .6625, 24), [0, .6625], [1.0525, 1.0555])]; _x = ln(.538, 0, 18); tp = np.c_[_x, np.interp(_x, [p[0] for p in LO], [p[1] for p in LO]) - .0045]; o = np.r_[gb[:-1], e, tp[1:]]; fi = sp([(0, 1.335), (.20, 1.3345), (.36, 1.3330), (.42, 1.3305), (.465, 1.3215), (.495, 1.306), (.5135, 1.281), (.55, 1.2030), (.587, 1.112), (.588, 1.0955), (.577, 1.081), (.55, 1.0735), (.497, 1.0715), (.10, 1.0715), (.075, 1.0745), (.059, 1.0830), (.050, 1.0925), (0, 1.0935)], .01)
    ga = Surf(lambda x, y: np.stack(np.broadcast_arrays(-x, y, TAIL(np.abs(x), y) - .0025), -1), tailS.ref)
    patch(out, 'gloss', ga, [(o, 'k'), (fi, 'k'), (np.array([(0, 1.0935), (0, 1.0525)]), 'k')], aniso=1.3, tol=tol * 1.3); patch(out, 'glass', ga, [(fi, 'k'), (np.array([(0, 1.0935), (0, 1.335)]), 'k')], aniso=1.3, tol=tol * 1.3)
    strip(out, 'dark', tailS, np.c_[ln(0, .69, 20), np.full(20, 1.0465)], np.c_[ln(0, .67, 20), np.full(20, 1.0565)], [(0, -.010), (.35, -.010), (1, -.0045)], n=20)
    spoiler(out, tol)
E_ = [(0, 1.4195, 2.0375), (.10, 1.4185, 2.0362), (.20, 1.4148, 2.0325), (.30, 1.4090, 2.0260), (.40, 1.4000, 2.0165), (.45, 1.3925, 2.0095), (.480, 1.3860, 2.0035)]
B_ = [(.497, 1.3807, 1.9993), (.5081, 1.3795, 1.9994), (.5205, 1.3770, 1.9967), (.5342, 1.3718, 1.9908), (.5481, 1.3645, 1.9823), (.5609, 1.3552, 1.9714), (.5722, 1.3440, 1.9583), (.5821, 1.3300, 1.9427)]
LO = [(0, 1.3725, 2.0170), (.10, 1.3722, 2.0160), (.20, 1.3695, 2.0105), (.30, 1.3660, 2.0020), (.35, 1.3625, 1.9955), (.40, 1.3585, 1.9880), (.45, 1.3535, 1.9790), (.485, 1.3480, 1.9720), (.517, 1.3410, 1.9645)]
def spoiler(out, tol):
    ln = lambda a, b, n: np.linspace(a, b, n); mir = lambda P: np.r_[(np.array(P)[1:4] * [-1, 1, 1])[::-1], np.array(P)]; neg = lambda P: P * [-1, 1, 1]
    def cx(P, xs): P = mir(P); return np.c_[xs, UnivariateSplineX(P[:, 0], P[:, 1])(xs), UnivariateSplineX(P[:, 0], P[:, 2])(xs)]
    from scipy.interpolate import UnivariateSpline; UnivariateSplineX = lambda a, b: UnivariateSpline(a, b, s=len(a) * 4e-7, k=3)
    # Fugenlinie vorn: Dachende, dann an der D-Säule hinab bis zum Treffpunkt
    re = CUR['roofEnd']; re = re[np.argsort(-re[:, 0])]; G = CUR['tgGapU']; G = G[(G[:, 1] > 1.334)][::-1]; c0 = Curve3(np.r_[re * [-1, 1, 1], [(.518, 1.4068, 1.8606)], G * [-1, 1, 1], [(.5821, 1.3300, 1.9427)]], 1.5e-6); c1 = Curve3(np.r_[E_, B_], 1.5e-6)
    # Entsprechung: gleiche |x| bis zur Ecke, danach gemeinsam auslaufend
    w = np.r_[ln(0, .80, 22)[:-1], ln(.80, 1, 22)]; us = ln(0, 1, 400); x0, x1 = c0(us)[:, 0], c1(us)[:, 0]; X0, X1 = .500, .4970; f0 = np.where(w < .8, np.interp(w / .8 * X0, x0, us), np.interp((w - .8) / .2, [0, 1], [np.interp(X0, x0, us), 1])); f1 = np.where(w < .8, np.interp(w / .8 * X1, x1, us), np.interp((w - .8) / .2, [0, 1], [np.interp(X1, x1, us), 1]))
    P0, P1 = c0(f0), c1(f1); P0[0, 0] = P1[0, 0] = 0; d = np.linalg.norm(P1 - P0, axis=1, keepdims=True); ch = nz(P1 - P0 + 1e-9); e = .004; tr_ = np.stack([0 * w, (ROOF(P0[:, 2], P0[:, 0]) - ROOF(P0[:, 2] - e, P0[:, 0])) / e, 1 + 0 * w], 1); k = np.clip((.86 - w) / .12, 0, 1)[:, None]; Ta = nz(nz(tr_) * k + ch * (1 - k)); Tb = nz(np.stack([ch[:, 0], ch[:, 1] - .10, ch[:, 2]], 1))
    H = lambda p: (2 * p ** 3 - 3 * p ** 2 + 1) * P0 + (p ** 3 - 2 * p ** 2 + p) * d * Ta + (3 * p ** 2 - 2 * p ** 3) * P1 + (p ** 3 - p ** 2) * d * Tb
    n0 = nz(np.cross(np.gradient(P0, axis=0), Ta)); n0 *= np.sign((n0 @ [0, 1, .1]))[:, None]; g = np.minimum(.00355, d * .3); r = .0018; rows = [P0 + Ta * (g - r) - n0 * .010]; J = P0 + Ta * g
    # Oberseite mit umgelegter Vorderkante
    R = [J - Ta * r * np.sin(a) - n0 * r * (1 - np.cos(a)) for a in (np.pi / 2, np.pi / 4)] + [H(np.maximum(p, g / np.maximum(d, 1e-6) * (1 - p))) if p < .5 else H(p) for p in (0., .08, .2, .4, .6, .78, .90)]
    fz = lambda x: cx(LO, x); xm = P1[:, 0]; face = xm <= .4975; q = fz(np.minimum(xm, .517)); dn = np.where(face[:, None], q - P1, 0); dn = np.where(face[:, None], nz(dn + 1e-9), 0)
    r2 = np.minimum(.0075, d * .15); V = P1 + nz(P1 - H(.95)) * r2 * .28 + np.where(face[:, None], [0, .0012, 0], 0); A_ = P1 - nz(P1 - H(.93)) * r2; i = np.where(~face)[0]; nB = nz(np.cross(np.gradient(P1, axis=0), P1 - H(.93))); nB *= np.sign(nB @ [0, 1, .3])[:, None]; dn[i] = nz(-nB[i] * .9 - nz(P1[i] - H(.93)[i]) * .45); B_2 = P1 + dn * r2
    for s in (0, .25, .5, .75, 1): R.append((1 - s) ** 2 * A_ + 2 * s * (1 - s) * V + s * s * B_2)
    R = np.array([np.where(np.isfinite(a), a, P0) for a in R]); grid(out, 'paint', neg(R), 'B', ref=lambda g_: np.broadcast_to([0, .8, .6], g_.shape)); grid(out, 'dark', neg(np.array([rows[0], R[0]])), 'B', ref=lambda g_: np.broadcast_to(-Ta * [-1, 1, 1], g_.shape))
    # Blende hinten, Unterkante, Unterseite bis zur Scheibe
    m = np.where(face)[0]; top_ = B_2[m]; lo = fz(np.minimum(xm[m] * (.517 / .497), .517)); F = [top_ + (lo - top_) * s for s in (0, .3, .6, .93)]; un = np.stack([lo[:, 0], lo[:, 1] - .0035, lo[:, 2] - .010], 1); F += [lo + [0, -.0006, -.0006], lo + [0, -.0022, -.0035]]; grid(out, 'paint', neg(np.array(F)), 'B', ref=(0, -.3, 1))
    gzl = np.stack([lo[:, 0], lo[:, 1] - .010, TAIL(lo[:, 0], lo[:, 1] - .010) - .002], 1); a = lo + [0, -.0022, -.0035]; grid(out, 'black', neg(np.array([a, a * .5 + gzl * .5 + [0, .001, 0], gzl])), 'B', ref=(0, -1, 0))
    # dritte Bremsleuchte
    bt, bb = B_2[m], lo; fs = Surf(lambda x, v: neg_(np.stack([np.interp(x, xm[m], bt[:, i] + 0 * bt[:, i]) * 0 + (np.interp(x, bt[:, 0], bt[:, i]) * (1 - v / .05) + np.interp(x, lo[:, 0], lo[:, i]) * (v / .05)) for i in range(3)], -1)), lambda a, b: np.broadcast_to(np.array([0, 0, 1.]), np.shape(np.asarray(a, float) + 0) + (3,))); neg_ = lambda P: P * [-1, 1, 1]
    def yv(x, y): a, b = np.interp(x, bt[:, 0], bt[:, 1]), np.interp(x, lo[:, 0], lo[:, 1]); return (a - y) / (a - b) * .05
    bl = sp([(0, 1.4080), (.15, 1.4062), (.205, 1.4050), (.235, 1.4015), (.2505, 1.3950), (.2585, 1.3862), (.2580, 1.3805), (.2500, 1.3777), (.15, 1.3788), (0, 1.3802)], .006); bv = np.array([(x, yv(x, y)) for x, y in bl]); patch(out, 'red', fs, [(bv, ('g', .0012, .0, .004, 'dark', 0)), (np.array([bv[-1], bv[0]]), 'k')], tol=tol * 1.5, off=.0011, ang=14)
    rim = Polygon(bv).buffer(.0016).intersection(Polygon([(0, -1), (1, -1), (1, 1), (0, 1)])); patch(out, 'dark', fs, [(np.array(rim.exterior.coords), 'k')], tol=tol * 3, off=.0004, ang=5)
    # --- schwarze Seitenleiste neben der Scheibe, oben als Finne bis zur Spoilerspitze
    G = CUR['tgGapU'] * [-1, 1, 1]; G = G[(G[:, 1] < 1.345)]; Gy = PchipInterpolator(G[:, 1], G); k = 26; s_ = ln(0, 1, k); O = Gy(1.0525 + s_ * (1.3290 - 1.0525)); ge = sp(glE, .004); ge = ge[(ge[:, 1] < 1.3012)]; li = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ge, axis=0), axis=1))]; I = np.c_[np.interp(s_, li / li[-1], ge[:, 0]), np.interp(s_, li / li[-1], ge[:, 1])]; I = np.c_[I, TAIL(I[:, 0], I[:, 1])]
    def loft(O, I, prof, sharp, cap=0):
        n = nz(np.cross(np.gradient(O, axis=0) + np.gradient(I, axis=0), O - I)); n *= np.sign(n @ [.3, .3, 1.])[:, None]; w = np.linalg.norm(O - I, axis=1, keepdims=True); z = np.clip(w / .02, 0, 1); grid(out, 'gloss', neg(np.array([O + (I - O) * a + n * h * (z if h > 0 else 1) for a, h in prof])), 'B', sharp=sharp, ref=lambda g_: np.broadcast_to(n * [-1, 1, 1], g_.shape))
    pr = [(.045, -.010), (.045, -.0008), (.09, .0004), (.32, .0022), (.50, .0028), (.56, .0022), (.62, .0004), (.96, -.0012), (1, -.0030), (1, -.012)]; loft(O, I, pr, (1, 5, 8))
    B3 = np.array(B_)[::-1]; O2 = np.r_[O[-1:], B3[1:]]; I2 = np.array([I[-1], (.5475, 1.3130, 1.9480), (.5370, 1.3245, 1.9540), (.5285, 1.3335, 1.9600), (.5170, 1.3410, 1.9645), (.5110, 1.3520, 1.9745), (.5040, 1.3660, 1.9870), (.4968, 1.3798, 1.9990)]); ar = lambda P, m=24: (lambda L_: np.stack([np.interp(ln(0, 1, m), L_ / L_[-1], P[:, i]) for i in range(3)], 1))(np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    loft(ar(O2), ar(I2), [(.03, -.008), (.03, -.0004), (.08, .0004), (.32, .0014), (.50, .0014), (.58, .0002), (.96, -.0010), (1, -.0020), (1, -.008)], (1, 4, 7))
