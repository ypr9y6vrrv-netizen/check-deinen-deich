# Innenraum: Sitze, Armaturentafel, Lenkrad, Mittelkonsole, Türverkleidungen, Säulen- und Himmelverkleidung
# Lagen aus Fotos: Kopfstützenstäbe und Lenkrad aus zwei Ansichten trianguliert, Tafel aus der gelösten Cockpitkamera
from glass import *
from mesh import *
from grill import VW_V, VW_W
from top import tailS, WIND, ROOF, WSIDE
from scipy.interpolate import PchipInterpolator as PI
import vorn
X_, Y_, Z_ = np.eye(3); HELL, DUNKEL, SITZ, SILBER, TEPP = 'iHell', 'iDunkel', 'iSitz', 'iSilber', 'iTeppich'
def hoch(c, p): return np.sign(c) * np.abs(c) ** p
def polster(out, mat, C, E1, E2, w, h, p=.5, n=32, side='B', form=None, rund=(.0, .0), q=.5):
    """gepolsterter Körper: Querschnittsringe um die Mitten C, Querachse E1, Dickenachse E2, halbe Breite w, halbe Dicke h"""
    C = np.asarray(C, float); m = len(C); E1 = np.broadcast_to(E1, C.shape); E2 = np.broadcast_to(E2, C.shape); w, h = np.broadcast_to(w, m).astype(float), np.broadcast_to(h, m).astype(float); T = nz(np.gradient(C, axis=0)); R = []; th = np.linspace(0, 2 * np.pi, n, endpoint=False) + .0001
    def ring(i, e=0., d=0.):
        a, b = max(w[i] - e, 1e-4), max(h[i] - e, 1e-4); x, y = a * hoch(np.cos(th), p), b * hoch(np.sin(th), q); f = 0 if form is None else form(x / a, y / b, i / (m - 1)) * np.clip(1 - e / (h[i] + 1e-9), 0, 1); return C[i] + E1[i] * x[:, None] + E2[i] * (y + f)[:, None] + T[i] * d
    for k in (1., .8, .5, .22): 
        if rund[0]: R.append(ring(0, rund[0] * (1 - np.sqrt(1 - k * k)), -rund[0] * k))
    R += [ring(i) for i in range(m)]
    for k in (.22, .5, .8, 1.):
        if rund[1]: R.append(ring(m - 1, rund[1] * (1 - np.sqrt(1 - k * k)), rund[1] * k))
    R = np.array(R); M0, M1 = R[0].mean(0), R[-1].mean(0); G = np.concatenate([[M0 * .999 + R[0] * .001], R, [M1 * .999 + R[-1] * .001]]); c0 = G.mean((0, 1)); s_ = lambda g: nz(g - g.mean(1, keepdims=True)); grid(out, mat, G, side, closed=True, sharp=(1, len(G) - 2) if not (rund[0] and rund[1]) else (), ref=lambda g: np.where(np.abs(g - g.mean(1, keepdims=True)).sum(-1, keepdims=True) > .004, g - g.mean(1, keepdims=True), (g.mean(1, keepdims=True) - c0)))
def weich(v, a, b): x = np.clip((v - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def sitze(out):
    x0 = -.370
    # Lehne: Stäbe der Kopfstütze bei z = .287, Lehnenoberkante y = 1.087
    y = np.array([.47, .55, .65, .75, .85, .95, 1.02, 1.055, 1.075, 1.086]); z = np.array([.075, .100, .135, .170, .205, .238, .262, .275, .282, .286]); C = np.c_[np.full(10, x0), y, z]; T = nz(np.gradient(C, axis=0)); N = np.c_[0 * y, T[:, 2], -T[:, 1]]
    fl = lambda u, v, s: np.where(v > 0, (.042 * weich(np.abs(u), .55, .86) * np.interp(s, [0, .15, .5, .75, .9, 1], [.5, .9, 1, .55, .1, 0]) - .006 * (1 - weich(np.abs(u), .1, .6))) * np.clip(v * 2, 0, 1), 0)
    polster(out, SITZ, C, X_, N, [.235, .246, .256, .262, .262, .254, .242, .222, .190, .120], [.050, .058, .060, .060, .056, .050, .045, .040, .032, .014], p=.45, n=40, form=fl)
    # Kopfstütze mit zwei Stäben, Mitte aus p02/p03
    y = np.array([1.137, 1.142, 1.155, 1.18, 1.23, 1.28, 1.31, 1.325, 1.332]); z = .287 - .030 * (y - 1.137) / .195 - .006; C = np.c_[np.full(9, x0), y, z]
    polster(out, SITZ, C, X_, -Z_, [.055, .105, .126, .133, .134, .130, .118, .092, .045], [.020, .036, .044, .047, .046, .042, .036, .027, .012], p=.5, n=32)
    for s in (-.0755, .0755): sweep(out, 'chrome', np.array([(x0 + s, 1.070, .281), (x0 + s, 1.150, .287)]), np.array([Z_, Z_]), [(.006 * np.cos(a), .006 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 8, endpoint=False)], ring=True, caps=False, ang=60)
    # Sitzkissen
    z = np.array([.14, .05, -.05, -.15, -.25, -.34, -.40, -.435]); to = np.array([.505, .515, .525, .537, .550, .560, .556, .535]); h = np.array([.060, .065, .065, .065, .065, .060, .050, .030]); C = np.c_[np.full(8, x0), to - h, z]
    fk = lambda u, v, s: np.where(v > 0, (.034 * weich(np.abs(u), .58, .86) * np.interp(s, [0, .2, .6, .85, 1], [.4, 1, 1, .4, 0]) - .005 * (1 - weich(np.abs(u), .1, .6))) * np.clip(v * 2, 0, 1), 0)
    polster(out, SITZ, C, X_, Y_, [.235, .250, .260, .262, .262, .258, .250, .232], h, p=.42, n=36, form=fk, rund=(0, .02))
    polster(out, DUNKEL, np.array([(x0, .405, .16), (x0, .405, -.10), (x0, .42, -.34)]), X_, Y_, [.255, .262, .245], [.055, .055, .035], p=.3, n=20); polster(out, TEPP, np.array([(x0, .33, .12), (x0, .33, -.30)]), X_, Y_, .20, .05, p=.2, n=12)
    # Rückbank: durchgehendes Kissen, geteilte Lehne, drei Kopfstützen
    x = np.array([-.680, -.640, -.50, -.36, -.22, -.12, 0]); to = np.array([.520, .548, .548, .543, .552, .566, .570]); polster(out, SITZ, np.c_[x, to - .06, np.full(7, 1.135)], Z_, Y_, [.18, .20, .215, .215, .215, .205, .200], .06, p=.45, n=28)
    L0, L1 = np.array([0, .53, 1.305]), np.array([0, 1.058, 1.478]); e = nz(L1 - L0); nn = np.array([0, e[2], -e[1]]); m = (L0 + L1) / 2; k = np.array([.235, .258, .264, .264, .262, .258, .258]); C = np.c_[x, np.zeros(7), np.zeros(7)] + m; polster(out, SITZ, C, e, nn, k, [.040, .060, .058, .054, .060, .062, .062], p=.42, n=32)
    for xk, yo, sd in ((-.305, 1.170, 'B'), (0, 1.120, 'C')):
        y = yo - np.array([.125, .118, .100, .060, .030, .012, 0]); polster(out, SITZ, np.c_[np.full(7, xk), y, 1.492 + .05 * (y - 1.05)], X_, -Z_, np.array([.08, .115, .128, .130, .122, .100, .055]), [.02, .034, .040, .040, .034, .024, .010], n=28, side=sd)
def gurt(out):
    # Gurte der Vordersitze: vom Umlenkpunkt an der B-Säule zum Schwellerende
    for P in ([(-.655, 1.235, .315), (-.660, 1.10, .30), (-.668, .80, .255), (-.672, .48, .215)],): P = np.array(P); u = np.linspace(0, 1, 12); k = np.linspace(0, 1, 4); Q = np.array([PI(k, P[:, i])(u) for i in range(3)]).T; sweep(out, 'seal', Q, np.broadcast_to(np.array([.96, .2, 0.]), Q.shape), [(-.023, 0), (.023, 0), (.023, .0016), (-.023, .0016)], ring=True)

def platte2(out, mat, P, h0, h1, to3, side='B', bevel=0., **kw):
    """Platte mit Vorder- und Rückseite"""
    plate(out, mat, P, h0, h1, to3, side, bevel=bevel, **kw); plate(out, mat, P, -h0 - 1e-5, -h0, lambda p, h: to3(p, -h), side)
def doppelt(out, mat, G, side='B', ref=(1., 0, 0), **kw):
    """Verkleidung: innen sichtbar, außen (durch die Scheibe) dunkel"""
    v = nz(np.asarray(ref, float)) * -.0016; grid(out, mat, G, side, ref=ref, **kw); grid(out, DUNKEL, [np.asarray(g) + v for g in G], side, ref=tuple(-np.asarray(ref, float)), **kw)
# --- Armaturentafel -------------------------------------------------------------------------------------------------------
LACK, ANZ = 'gloss', 'disp'
HXY = np.array([(-.640, 1.006), (-.600, 1.008), (-.565, 1.022), (-.538, 1.040), (-.506, 1.054), (-.474, 1.064), (-.431, 1.071), (-.388, 1.074), (-.345, 1.072), (-.302, 1.069), (-.247, 1.059), (-.192, 1.042), (-.147, 1.024), (-.114, 1.016), (-.070, 1.009), (-.030, 1.006)])
def hutze(x): return np.where((x > HXY[0, 0]) & (x < HXY[-1, 0]), PI(HXY[:, 0], HXY[:, 1])(np.clip(x, HXY[0, 0], HXY[-1, 0])), 1.006) - 1.006
def flach(out, mat, pts, z, d=.004, side='C', n=(0, 0, 1.), bevel=.0012, **kw):
    """ebene Platte in der x-y-Ebene, Vorderseite bei z(x,y), zum Fahrer hin"""
    f = z if callable(z) else (lambda x, y: np.full(np.shape(x), z)); plate(out, mat, np.array(pts), -d, 0., lambda p, h: np.c_[p[:, 0], p[:, 1], f(p[:, 0], p[:, 1]) + h], side, bevel=bevel, **kw)
def leisten(P, r): return np.array(Polygon(P).buffer(-r, join_style=2).buffer(r, quad_segs=3).exterior.coords)[:-1]
def tafel(out):
    x = np.r_[np.linspace(-.735, -.65, 5), np.linspace(-.62, -.04, 30), np.linspace(.0, .735, 14)]; b = hutze(x); s = weich(b, .002, .035); zs = vorn.ZL(x) + .020; ys = WIND(np.abs(x), vorn.ZL(x) + .020) - .012; ab = .012 * np.clip((np.abs(x) - .60) / .135, 0, 1) ** 2; F = lambda z, y: np.c_[x, np.broadcast_to(y, x.shape) - ab, np.broadcast_to(z, x.shape)]
    ze = -.648 + .034 * s; grid(out, DUNKEL, [F(zs, ys), F(-.90, np.minimum(1.004, ys)), F(-.85, 1.005 + .22 * b), F(-.79, 1.009 + .72 * b), F(-.735, 1.007 + .985 * b), F(-.69, 1.003 + b * 1.02), F(ze - .016, .9995 + b * 1.02), F(ze - .004, .9970 + b * 1.00), F(ze, .9925 + b * .98), F(ze - .004, .9885 + b * .95), F(ze - .014, .9870 + b * .93)], 'C', ref=Y_)
    # Hutzenmulde bis zum Kombiinstrument: vorderer Rand -> Blende
    i = np.where((x > -.575) & (x < -.100))[0]; xo, yo, zo = x[i], .9870 + b[i] * .93, ze[i] - .014; k = (xo + .340) / .235; xb = -.340 + k * .178; yb = np.minimum(1.011, .955 + .062 * (1 - np.abs(k) ** 3.2)); O = np.r_[np.c_[xo, yo, zo], [(-.108, .905, -.640), (-.20, .888, -.632), (-.34, .885, -.628), (-.48, .888, -.632), (-.566, .905, -.640)]]; I = np.r_[np.c_[xb, yb, np.full(len(i), -.702)], [(-.178, .905, -.700), (-.22, .8895, -.698), (-.34, .888, -.697), (-.46, .8895, -.698), (-.502, .905, -.700)]]
    c = np.array([-.34, .95, -.60]); mI = np.array([-.340, .950, -.7035]); grid(out, DUNKEL, [O, I * .55 + O * .45, I, mI + (I - mI) * [.95, .95, 0]], 'C', closed=True, ref=lambda g: c - g); bl = leisten(np.r_[I[:, :2]], .004); flach(out, LACK, bl, -.702); flach(out, ANZ, leisten([(-.462, .897), (-.218, .897), (-.212, .975), (-.240, .999), (-.440, .999), (-.468, .975)], .006), -.7005, .001, bevel=0, bmat=None)
    out.g[(ANZ, 'C')][-1] = out.g[(ANZ, 'C')][-1][:3] + (np.c_[(out.g[(ANZ, 'C')][-1][0][:, 0] + .470) / .260 * .5, (out.g[(ANZ, 'C')][-1][0][:, 1] - .895) / .108],)
    # Lüftungsband mit drei Chromstäben, Dekorleiste
    for a, e in ((-.722, -.548), (-.128, .668)):
        X = np.linspace(a, e, 10); g = lambda z, y: np.c_[X, np.full(10, y), np.full(10, z)]; hb = hutze(X); grid(out, LACK, [np.c_[X, .9880 + .93 * hb, -.661 + .034 * weich(hb, .002, .035)], np.c_[X, .983 + .9 * hb, np.full(10, -.690)], g(-.694, .955), g(-.645, .9445)], 'C', sharp=(1, 2), ref=Z_)
        for yy in (.9565, .9685, .9805): grid(out, DUNKEL, [g(-.688, yy + .001), g(-.654, yy + .0016), g(-.654, yy - .0016), g(-.688, yy - .001)], 'C', sharp=(1, 2), ref=lambda q, yy=yy: np.stack([0 * q[..., 0], (q[..., 1] - yy) * 300, 0 * q[..., 0] + .4], -1)); grid(out, SILBER, [g(-.6540, yy + .0017), g(-.6525, yy + .0010), g(-.6525, yy - .0010), g(-.6540, yy - .0017)], 'C', ref=Z_)
        for xs in ((a, a + .008), (e - .008, e)) + (((.040, .052), (.090, .102)) if a > -.2 else ()): flach(out, LACK, [(xs[0], .9455), (xs[1], .9455), (xs[1], .9875), (xs[0], .9875)], -.6500, .030)
    for X, lo in ((np.linspace(-.712, -.556, 8), None), (np.r_[np.linspace(-.120, .168, 10), np.linspace(.19, .708, 12)], 1)):
        yu = np.full(len(X), .899) if lo is None else np.interp(X, [-.135, -.115, .150, .180], [.899, .9075, .9075, .899]); g = lambda z, y: np.c_[X, np.broadcast_to(y, X.shape), np.broadcast_to(z, X.shape)]; grid(out, SILBER, [g(-.648, .9440), g(-.6405, .9432), g(-.6370, .938), g(-.6330, .921), g(-.6340, yu + .006), g(-.6375, yu + .0005), g(-.645, yu)], 'C', sharp=(1,), ref=Z_)
    # Unterteil links (Knieraum) und rechts (Handschuhfach)
    R = lambda X, P, **kw: grid(out, DUNKEL, [np.c_[X, np.full(len(X), y), np.full(len(X), z)] for z, y in P], 'C', ref=(0, -.2, 1.), **kw)
    R(np.linspace(.172, .722, 12), [(-.642, .8985), (-.622, .890), (-.604, .862), (-.590, .825), (-.585, .790), (-.590, .735), (-.606, .690), (-.640, .655), (-.700, .630)]); R(np.linspace(-.722, -.142, 12), [(-.642, .8985), (-.632, .885), (-.622, .850), (-.612, .800), (-.612, .740), (-.628, .680), (-.660, .645), (-.720, .625)])
    gl = np.array([(.215, .727), (.255, .852), (.690, .852), (.690, .735)]); zg = lambda x, y: np.interp(y, [.655, .690, .735, .790, .825, .862], [-.640, -.606, -.590, -.585, -.590, -.604]) + .0012; L_ = np.array(LineString(np.r_[gl, gl[:1]]).segmentize(.05).coords); sweep(out, 'seal', np.c_[L_, zg(L_[:, 0], L_[:, 1])], np.broadcast_to(Z_, (len(L_), 3)), [(-.0011, -.002), (.0011, -.002), (.0011, .0002), (-.0011, .0002)], 'C', ring=True, caps=False); flach(out, LACK, leisten([(.300, .822), (.352, .822), (.352, .836), (.300, .836)], .003), lambda x, y: zg(x, y) + .001, .003)
    # Mittelteil: schwarze Blende mit Bildschirm und Klimabedienung, graue Flanken
    zc = lambda x, y: np.interp(y, [.600, .655, .735, .760, .906], [-.560, -.606, -.632, -.640, -.648]); P = [(-.120, .9070), (.145, .9070), (.1690, .8850), (.1640, .8600), (.1130, .6050), (-.0950, .6050), (-.1460, .8600), (-.1510, .8850)]; P = np.array(LineString(P + P[:1]).segmentize(.03).coords)[:-1]; S = Surf(lambda a, b, h=0.: np.stack([a, b, zc(a, b) + h], -1), lambda a, b: np.broadcast_to(nz(np.array([0, .25, 1.])), np.shape(np.asarray(a, float) + 0) + (3,))); patch(out, LACK, S, [(P, 'k')], side='C', tol=6e-4, hmin=.01)
    bs = leisten([(-.110, .752), (.141, .752), (.1465, .902), (-.1155, .902)], .005); flach(out, SILBER, bs, lambda x, y: zc(x, y) + .0030, .004, bevel=0); bs = leisten([(-.1088, .7533), (.1398, .7533), (.1452, .9007), (-.1142, .9007)], .004); flach(out, ANZ, bs, lambda x, y: zc(x, y) + .0034, .0006, bevel=0); q = out.g[(ANZ, 'C')][-1]
    for j, q in enumerate(out.g[(ANZ, 'C')]):
        if q[3] is None: out.g[(ANZ, 'C')][j] = q[:3] + (np.c_[.5 + (q[0][:, 0] + .1142) / .2594 * .5, (q[0][:, 1] - .7533) / .1474],)
    for y0, y1, h in ((.700, .727, .1), (.655, .690, .08)): flach(out, DUNKEL, leisten([(-.087 + (.727 - y0) * .2, y0), (.126 - (.727 - y0) * .2, y0), (.126 - (.727 - y1) * .2, y1), (-.087 + (.727 - y1) * .2, y1)], .004), lambda x, y: zc(x, y) + .0030, .004)
    zr = lambda y: np.interp(y, [.630, .655, .690, .735, .790, .825, .862, .890, .8985], [-.700, -.640, -.606, -.590, -.585, -.590, -.604, -.622, -.642]); zl = lambda y: np.interp(y, [.625, .645, .680, .740, .800, .850, .885, .8985], [-.720, -.660, -.628, -.612, -.612, -.622, -.632, -.642])
    for sg, zk in ((-1, zl), (1, zr)):
        yy = np.array([.9070, .8985, .8850, .8600, .825, .79, .74, .69, .655, .63, .605]); xi = np.interp(yy, [.605, .8600, .8850, .9070], [.1130, .1640, .1690, .145] if sg > 0 else [-.0950, -.1460, -.1510, -.120]); zz = zc(0, yy); xa = np.interp(yy, [.605, .66, .72, .80, .87, .907], [.026, .027, .030, .034, .030, .012]) * sg; zo = np.maximum(zk(yy) + .0015, zz + .008)
        g = [np.c_[xi, yy, zz + .0005], np.c_[xi + .004 * sg, yy, zz + .0075], np.c_[xi + xa * .5, yy, (zz + .0075 + zo) / 2 + .002], np.c_[xi + xa, yy, zo], np.c_[xi + xa + .004 * sg, yy, zo - .006], np.c_[xi + xa + .006 * sg, yy, np.full(11, -.74)]]; grid(out, DUNKEL, g, 'C', sharp=(1, 4), ref=(sg * .3, 0, 1.))
    for sg in (-1, 1): z = np.array([-1.02, -.95, -.84]); grid(out, DUNKEL, [np.c_[np.full(3, x), np.full(3, y), z] for x, y in ((-.700, .28), (-.705, .60), (-.735, .96))], 'B', ref=(1., 0, 0)) if sg < 0 else None
    # Anschlussflächen bis zum Boden: Spritzwand, Teppich, Tunnel
    X = np.linspace(-.735, .735, 9); grid(out, TEPP, [np.c_[X, np.full(9, y), np.full(9, z)] for z, y in ((-.700, .632), (-.900, .60), (-.985, .48), (-.960, .37), (-.80, .300), (-.45, .285), (.30, .285), (.95, .285), (1.05, .33), (1.10, .46))], 'C', ref=(0, 1., .5))
def lenkrad(out):
    C = np.array([-.3645, .911, -.501]); ta = np.radians(20.); n = np.array([0, np.sin(ta), np.cos(ta)]); u = np.array([0, np.cos(ta), -np.sin(ta)]); W = lambda p, h=0.: C + np.multiply.outer(np.asarray(p, float)[..., 0], X_) + np.multiply.outer(np.asarray(p, float)[..., 1], u) + np.multiply.outer(np.zeros(np.shape(p)[:-1]) + h, n)
    a = np.linspace(0, 2 * np.pi, 56, endpoint=False); R = .1695; p = np.c_[R * np.sin(a), R * np.cos(a)]; t = np.clip((-p[:, 1] - .135) / .0345, 0, 1); p[:, 1] = np.where(p[:, 1] < -.135, -.135 - .024 * np.sin(t * np.pi / 2), p[:, 1]); prf = [(.0152 * np.cos(v), .0165 * np.sin(v)) for v in np.linspace(0, 2 * np.pi, 11)[:-1]]; sweep(out, DUNKEL, W(p), np.broadcast_to(n, (56, 3)), prf, 'C', closed=True, ring=True, caps=False, ang=60)
    # Prallkissen, gewölbt
    H = np.array([(0, 50), (25, 49.5), (55, 43), (76, 26), (82, 2), (72, -25), (48, -60), (28, -78), (0, -83)]) * 1e-3; H = np.r_[H, H[-2:0:-1] * [-1, 1]]; H = np.array(Polygon(H).buffer(-.006).buffer(.006, quad_segs=3).segmentize(.014).exterior.coords)[:-1]; G = [W(H * k, h) for k, h in ((.02, -.052), (.90, -.052), (1.00, -.050), (1.00, -.030), (.985, -.0245), (.94, -.0205), (.80, -.0155), (.5, -.0115), (.2, -.0100), (.02, -.0100))]; grid(out, DUNKEL, G, 'C', closed=True, ref=lambda g: g - (C - n * .09))
    S = Surf(lambda a_, b_, h=0.: W(np.stack([a_, b_], -1), -.0098 - 3. * (a_ ** 2 + b_ ** 2) + 0 * a_), lambda a_, b_: np.broadcast_to(n, np.shape(np.asarray(a_, float) + 0) + (3,)))
    revolve(out, 'chrome', [(.0238, -.0125), (.0236, -.0098), (.0226, -.0092), (.0214, -.0098), (.0213, -.0125)], C, n, u, seg=28, side='C', ang=50, flip=True)
    for P in (VW_V, VW_W): patch(out, 'chrome', S, [(np.array(P) * .43, 'k')], off=.0006, side='C', tol=5e-4, hmin=.006)
    for m in (1, -1):
        M_ = lambda P: np.array(P, float) * [m, 1] * 1e-3; w = M_([(66, 17), (112, 8), (150, -26), (126, -45), (70, -45)]); k1 = M_([(70, 13), (110, 4), (143, -24), (118, -33), (70, -33)]); pl = lambda mat, P, h0, h1, bv=.0015: platte2(out, mat, P, h0, h1, lambda q, h: W(q, h), 'C', bevel=bv); pl(SILBER, w, -.034, -.0245); pl(LACK, k1, -.030, -.0225)
        b = M_([(60, -44), (76, -38), (36, -140), (24, -140), (20, -126)]); pl(SILBER, b, -.036, -.0265)
    platte2(out, SILBER, np.array([(-26, -128), (26, -128), (34, -146), (-34, -146)]) * 1e-3, -.036, -.0265, lambda q, h: W(q, h), 'C', bevel=.0015)
    polster(out, DUNKEL, np.array([C - n * .045, C - n * .07, C - n * .12 - Y_ * .005, C - n * .17 - Y_ * .012]), X_, u, [.046, .056, .060, .060], [.036, .046, .050, .050], p=.45, n=20, side='C')
    for m, l in ((-1, .150), (1, .150)): q = np.array([(m * .05, .018), (m * .10, .024), (m * l, .026)]); sweep(out, LACK, W(q, -.085), np.broadcast_to(u, (3, 3)), [(-.006, -.009), (.006, -.009), (.006, .009), (-.006, .009)], 'C', ring=True)
def konsole(out):
    z = np.array([-.60, -.56, -.50, -.42, -.34, -.26, -.18, -.145, -.135, -.10, .02, .12, .17, .195, .20]); y = np.array([.640, .612, .606, .604, .602, .600, .600, .604, .672, .694, .702, .700, .690, .660, .600]); w = np.array([.112, .110, .108, .107, .106, .106, .106, .106, .083, .083, .083, .083, .082, .080, .078]); G = []
    for xk, dy in ((-1, None), (-1, -.05), (-1, -.010), (-.94, -.0015), (-.80, 0), (.80, 0), (.94, -.0015), (1, -.010), (1, -.05), (1, None)): G.append(np.c_[w * xk * (1.06 if dy is None else 1), np.full(15, .30) if dy is None else y + dy, z])
    grid(out, DUNKEL, G, 'C', ref=lambda g: g - g.mean((0, 1)) * [1, 0, 1] - [0, .40, 0]); E = np.array([q[-1] for q in G]); grid(out, DUNKEL, [E, np.broadcast_to([0, .45, .20], E.shape)], 'C', ref=Z_)
    hx = lambda x, yz, h=0.: np.c_[x, np.interp(yz, z, y) + h, yz]; f = lambda p, h: hx(p[:, 0], p[:, 1], h); plate(out, LACK, leisten([(-.092, -.585), (.092, -.585), (.092, -.400), (.070, -.372), (-.070, -.372), (-.092, -.400)], .01), -.002, .0025, f, 'C', bevel=.001)
    r_ = lambda a: np.array(Polygon([(-.055 + a, -.575 + a), (.055 - a, -.575 + a), (.055 - a, -.415 - a), (.040 - a, -.395 - a), (-.040 + a, -.395 - a), (-.055 + a, -.415 - a)]).exterior.coords)[:-1]; plate(out, SILBER, r_(0), .002, .0040, f, 'C', holes=[r_(.0022)[::-1]])
    c = np.array([.004, .606, -.470]); k = np.array([.10, 1., .06]); k = k / np.linalg.norm(k); polster(out, DUNKEL, np.array([c, c + k * .020, c + k * .045, c + k * .070, c + k * .088]), X_, Z_, [.034, .030, .022, .016, .014], [.050, .042, .027, .018, .015], p=.8, n=16, side='C'); polster(out, DUNKEL, np.array([c + k * .086, c + k * .10, c + k * .135, c + k * .165, c + k * .180, c + k * .187]), X_, Z_, [.0125, .015, .0165, .0175, .0150, .008], [.016, .021, .024, .025, .021, .011], p=.7, n=18, side='C'); plate(out, SILBER, np.array([(-.010, .095), (.010, .095), (.013, .165), (.009, .182), (-.009, .182), (-.013, .165)]), .016, .0255, lambda p, h: c + np.multiply.outer(p[:, 1], k) + np.multiply.outer(p[:, 0], X_) + np.multiply.outer(np.full(len(p), h), Z_), 'C', bevel=.002)
    plate(out, 'seal', np.array([(-.070, -.335), (.075, -.335), (.075, -.165), (-.070, -.165)]), -.002, .0015, f, 'C'); plate(out, DUNKEL, np.array([(-.016, -.325), (.072, -.325), (.072, -.168), (-.016, -.168)]), 0, .0035, f, 'C', bevel=.001); plate(out, SILBER, np.array([(-.012, -.332), (.068, -.332), (.068, -.322), (-.012, -.322)]), 0, .0065, f, 'C', bevel=.001); plate(out, SILBER, np.array([(-.064, -.318), (-.030, -.318), (-.030, -.300), (-.064, -.300)]), 0, .0060, f, 'C', bevel=.001)
# --- Türen, Säulen, Himmel ------------------------------------------------------------------------------------------------
GURT = lambda z: np.interp(z, [-.872, -.752, -.672, -.572, -.372, .198, .628, 1.228, 1.728], [.9443, .9531, .9582, .965, .9777, 1.0106, 1.0315, 1.0578, 1.079]) - .0015
def radhaus(G):
    # Punkte der Türverkleidung aus dem hinteren Radhaus schieben
    G = np.array(G, float); c = np.array((.335, 1.393)); d = G[..., 1:] - c; l = np.linalg.norm(d, axis=-1); m = l < .445; G[m, 1:] = c + d[m] / l[m][:, None] * .445; return G
def tueren(out):
    for z0, z1, n in ((-.865, .185, 16), (.300, 1.215, 14)):
        z = np.linspace(z0, z1, n); by = GURT(z); k = by - .985; xg = np.array([glassS(np.array([a + 2.872]), np.array([b]), -.018)[0][0] for a, b in zip(z, by)]); xg = np.ravel(xg)[:0] if False else np.array([np.ravel(glassS(np.array([a + 2.872]), np.array([b]), -.008))[0] for a, b in zip(z, by)]); X0 = np.maximum(xg, -.790)
        r = lambda x, y, f=1.: np.c_[np.broadcast_to(x, n) , np.broadcast_to(y, n) + k * f, z]
        a_ = weich(np.minimum(z - z0, z1 - z), .05, .22); arm = -.700 + .060 * a_
        grid(out, DUNKEL, [r(X0, .985), r(X0 + .010, .9905), r(X0 + .026, .986), r(X0 + .036, .972), r(-.735, .938, .8), r(-.726, .912, .6)], 'B', ref=(1., .3, 0)); grid(out, SILBER, [r(-.726, .912, .6), r(-.7195, .9085, .6), r(-.7185, .890, .5), r(-.7235, .874, .5)], 'B', ref=(1., 0, 0))
        grid(out, DUNKEL, radhaus([r(-.7235, .874, .5), r(-.716, .850, .4), r(-.708, .800, .2), r(-.704, .762, 0), r(arm - .010, .742, 0), r(arm, .730, 0), r(arm - .004, .700, 0), r(-.690, .655, 0), r(-.700, .600, 0), r(-.706, .48, 0), r(-.690, .470, 0), r(-.680, .40, 0), r(-.706, .33, 0), r(-.735, .31, 0)]), 'B', sharp=(3, 9), ref=(1., .2, 0))
        # Türöffner und Zuziehgriff
        zg = z0 + (.34 if z0 < 0 else .25); sweep(out, SILBER, np.array([(-.708, .812, zg - .06), (-.694, .815, zg - .045), (-.692, .816, zg + .03), (-.708, .813, zg + .05)]), np.broadcast_to(X_, (4, 3)), [(-.006, -.002), (.006, -.002), (.006, .002), (-.006, .002)], ring=True)
def schacht(out):
    import lines as L; BU = sp(L.BU, .012); f = lambda z: np.interp(z + 2.872, BU[:, 0], BU[:, 1]) - .0012
    for z0, z1, n in ((-.880, 1.235, 60),):
        z = np.linspace(z0, z1, n); a = bahn(z + 2.872, f(z), .0006); b = a.copy(); b[:, 0] = np.maximum(a[:, 0] + .008, -.786) + .006; b[:, 1] = GURT(z) + .0006; grid(out, 'seal', [a, a * .5 + b * .5 + [0, .0004, 0], b, b + [.004, -.012, 0]], 'B', sharp=(2,), ref=(.2, 1., 0))
    z = np.linspace(1.17, 1.95, 30); a = bahn(z + 2.872, np.minimum(f(z), GURT(z) + .0006), .0006); by = np.interp(z, [1.20, 1.45, 1.75, 1.95, 2.20], [1.0555, 1.064, 1.078, 1.085, 1.030]); b = bahn(z + 2.872, by, .020); b[:, 1] = by + .0005; grid(out, 'seal', [a, b], 'B', ref=(.2, 1., 0))
def bahn(t, y, d): return np.array([np.ravel(glassS(np.array([a]), np.array([b]), -c)[0]) for a, b, c in zip(*np.broadcast_arrays(t, y, d))])
def saeulen(out):
    ym = np.array([.60, .80, .95, 1.0, 1.05, 1.125, 1.20, 1.275, 1.335]); 
    # B-Säule: oben hell, unten dunkel
    def saeule(y, tc, h, mat, tief=.052): hh = np.broadcast_to(h, len(y)); G = []; [G.append(bahn(tc + hh * u, y, d)) for u, d in ((-1, .016), (-.97, .030), (-.80, tief - .006), (-.4, tief), (.4, tief), (.80, tief - .006), (.97, .030), (1, .016))]; doppelt(out, mat, G)
    y = np.array([.97, 1.0, 1.05, 1.125, 1.20, 1.275, 1.34, 1.372]); tb = np.interp(y, [1.05, 1.125, 1.20, 1.275, 1.35, 1.38], [3.098, 3.115, 3.131, 3.148, 3.163, 3.1695]) + np.where(y < 1.05, (y - 1.05) * .22, 0); saeule(y, tb, np.interp(y, [.97, 1.34], [.082, .064]), HELL)
    yb = np.array([.33, .45, .60, .80, .92, .985]); zb = np.interp(yb, [.33, .985], [.215, .228]); hb = np.interp(yb, [.33, .6, .985], [.125, .095, .085]); xb = np.interp(yb, [.33, .6, .92, .985], [-.705, -.702, -.722, -.735]); grid(out, DUNKEL, [np.c_[xb - .05, yb, zb - hb], np.c_[xb, yb, zb - hb * .85], np.c_[xb + .010, yb, zb], np.c_[xb, yb, zb + hb * .85], np.c_[xb - .05, yb, zb + hb]], 'B', ref=(1., 0, 0))
    # Umlenkpunkt des Gurts
    flach_ = lambda P, h0, h1, mat: plate(out, mat, np.array(P), h0, h1, lambda p, h: np.c_[-.668 + h + (p[:, 1] - 1.2) * .46, p[:, 1], p[:, 0]], 'B', bevel=.002); flach_([(.290, 1.215), (.335, 1.215), (.335, 1.262), (.290, 1.262)], .0, .016, DUNKEL)
    # C-Säule
    y = np.array([1.02, 1.05, 1.125, 1.20, 1.275, 1.335, 1.366]); tc = np.interp(y, [1.05, 1.37], [4.005, 3.984]); saeule(y, tc, np.interp(y, [1.02, 1.335], [.150, .100]), HELL, .056)
    # D-Säule: vom hinteren Seitenfenster zur Hecköffnung
    y = np.array([1.03, 1.08, 1.14, 1.20, 1.26, 1.31, 1.345]); tq = np.interp(y, [1.03, 1.10, 1.20, 1.30, 1.345], [4.80, 4.805, 4.80, 4.745, 4.70]); A_ = bahn(tq - .030, y, .018); B_ = bahn(tq + .02, y, .050); T_ = np.array([np.ravel(tailS(np.array([.545 if b < 1.2 else .545 - (b - 1.2) * .35]), np.array([b]))[0]) for b in y]); T_[:, 0] = -np.abs(T_[:, 0]); E_ = T_ + [.030, -.004, -.045]; M_ = (B_ + E_) / 2 + [.018, 0, .004]; doppelt(out, HELL, [A_, B_, M_, E_, T_ + [.012, 0, -.020]], 'B', ref=(1., 0, -.2))
    # A-Säule
    y = np.array([.99, 1.03, 1.08, 1.13, 1.18, 1.23, 1.28, 1.315]); tt = np.linspace(2.05, 2.62, 58); E = np.array([np.ravel(T_f(a)) for a in tt]); e = np.array([np.interp(y, E[:, 1], E[:, j]) for j in range(3)]).T; e[:, 1] = y; w_ = sp(WSIDE, .006); w_ = w_[(w_[:, 1] > -.95) & (np.abs(w_[:, 0]) > .612)]; w_ = w_[np.argsort(w_[:, 1])]; yw = WIND(w_[:, 0], w_[:, 1]); i = yw > .985; ws = np.array([-np.interp(y, yw[i], w_[i, 0]), y, np.interp(y, yw[i], w_[i, 1])]).T
    a = e + [.014, -.012, .004]; b = ws + [.034, -.020, .012]; doppelt(out, HELL, [e + [.004, -.004, .012], a, a * .70 + b * .30 + [.030, -.012, .016], a * .35 + b * .65 + [.034, -.014, .014], b, ws + [.016, -.006, .002]], 'B', ref=(1., -.2, .6))
def T_f(t): import top; return top.frame_pos(np.array([t]), np.array([0.]))
def himmel(out):
    sv = np.r_[0, .15, .4, .7, 1]; zh = np.r_[np.linspace(-.17, 1.90, 16), 1.945]; G = []
    for q in (0, .15, .30, .42, .50, .545, 'a', 'b', 'c', 'd'):
        k = q if not isinstance(q, str) else .56; zf = np.interp(k, [0, .19, .40, .56], [-.412, -.404, -.374, -.334]); z = np.r_[zf + (-.24 - zf) * sv, zh]; z = z + np.where(z > 1.8, (1 - (k / .55) ** 2) * .035 * (z - 1.8) / .145, 0) * (k < .55); e = np.array([np.ravel(T_f(c + 2.872)) for c in np.clip(z, -.345, 1.94)]); w0 = np.r_[1 - sv ** 2, np.zeros(len(zh))]; ax = np.abs(e[:, 0])
        if not isinstance(q, str): w = np.minimum(q, ax - .075); yr = ROOF(np.clip(z, -.38, 1.98), w) - .030; yg = WIND(w, np.minimum(z, -.33)) - .006; G.append(np.c_[-w, np.where(z < -.235, yg * w0 + yr * (1 - w0), yr), z])
        elif q == 'd': yy = e[:, 1] - .050 * (.10 + .90 * weich(z, -.345, -.16)); G.append(np.c_[-np.array([np.abs(bahn(np.array([c + 2.872]), np.array([d]), np.array([.005]))[0][0]) for c, d in zip(np.clip(z, -.34, 1.94), yy)]), yy, z])
        else: dx, dy = [v * (u_ + (1 - u_) * weich(z, -.345, -.16)) for v, u_ in zip(*dict(a=((.045, .016), (.30, .55)), b=((.028, .034), (.28, .22)), c=((.014, .044), (.3, .10)))[q])]; G.append(np.c_[-(ax - dx), e[:, 1] - dy, z])
    grid(out, HELL, G, 'B', ref=-Y_); grid(out, DUNKEL, [g + [-.0012, .0012, 0] for g in G[-4:]], 'B', ref=(-.5, 1., 0))
    # Sonnenblenden, Dachkonsole mit Leseleuchten
    f = lambda p, h: np.c_[-p[:, 0], ROOF(p[:, 1], p[:, 0]) - .032 - h, p[:, 1]]; platte2(out, HELL, leisten([(.110, -.315), (.495, -.300), (.480, -.150), (.110, -.160)], .02), 0, .016, f, 'B', bevel=.004); platte2(out, HELL, leisten([(-.080, -.330), (.080, -.330), (.090, -.105), (-.090, -.105)], .012), 0, .020, lambda p, h: np.c_[p[:, 0], ROOF(p[:, 1], np.abs(p[:, 0])) - .030 - h, p[:, 1]], 'C', bevel=.004); [plate(out, 'clear', leisten([(a, -.250), (a + .045, -.250), (a + .045, -.190), (a, -.190)], .006), .018, .0215, lambda p, h: np.c_[p[:, 0], ROOF(p[:, 1], np.abs(p[:, 0])) - .030 - h, p[:, 1]], 'C', bevel=.001) for a in (-.062, .017)]
    # Innenspiegel mit Fuß, Gehäuse für Kamera und Regensensor an der Frontscheibe
    c = np.array([-.022, 1.240, -.468]); g = np.radians(12.); r = np.array([np.cos(g), 0, -np.sin(g)]) ; nm = np.array([np.sin(g), -.06, np.cos(g)]); nm = nz(nm); r = np.array([nm[2], 0, -nm[0]]); r = nz(r); uu_ = np.cross(nm, r); P = leisten([(-.118, -.022), (-.108, -.032), (.108, -.032), (.118, -.020), (.116, .030), (-.116, .030)], .012); w3 = lambda p, h: c + np.multiply.outer(p[:, 0], r) + np.multiply.outer(p[:, 1], uu_) + np.multiply.outer(np.full(len(p), h), nm); platte2(out, 'matt', P, -.030, .002, w3, 'C', bevel=.004); plate(out, 'mglas', P * .955, .0015, .0026, w3, 'C')
    sweep(out, 'matt', np.array([c - nm * .025, (-.012, 1.262, -.505), (0, 1.285, -.525)]), np.broadcast_to(X_, (3, 3)), [(.011 * np.cos(a), .011 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 9)[:-1]], 'C', ring=True, caps=False, ang=60)
    fw = lambda p, h: np.c_[p[:, 0], WIND(np.abs(p[:, 0]), p[:, 1]) - .004 - h * .88, p[:, 1] + h * .47]; plate(out, 'matt', leisten([(-.072, -.500), (.072, -.500), (.083, -.376), (-.083, -.376)], .014), 0, .030, fw, 'C', bevel=.008)
def laderaum(out):
    # Laderaumrollo, Seitenverkleidung, Ladekante
    X = np.linspace(-.62, .62, 7); grid(out, DUNKEL, [np.c_[X, np.full(7, y), np.full(7, z)] for z, y in ((1.520, .972), (1.530, .984), (1.90, .986), (2.285, .984), (2.292, .972))], 'C', ref=Y_); sweep(out, DUNKEL, np.array([(-.625, .985, 1.555), (.625, .985, 1.555)]), np.array([Y_, Y_]), [(.030 * np.cos(a), .026 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 13)[:-1]], 'C', ring=True)
    z = np.linspace(1.20, 2.20, 14); by = np.interp(z, [1.20, 1.45, 1.75, 1.95, 2.20], [1.0555, 1.064, 1.078, 1.085, 1.030]); xs = np.array([np.ravel(glassS(np.array([min(a + 2.872, 4.84)]), np.array([b]), -.016))[0] for a, b in zip(z, by)]); xs = np.maximum(xs, -.80) + np.clip(z - 1.97, 0, 1) * .45; g = lambda dx, y: np.c_[dx, y, z]; grid(out, DUNKEL, [g(xs, by), g(xs + .020, by + .004), g(xs * .45 + .55 * -.64, by - .010), g(np.full(14, -.636), by - .022), g(np.full(14, -.622), np.full(14, .965)), g(np.full(14, -.600), np.full(14, .90)), g(np.full(14, -.560), np.full(14, .62)), g(np.full(14, -.555), np.full(14, .56))], 'B', ref=(1., .6, 0))
    X = np.linspace(-.57, .57, 5); grid(out, TEPP, [np.c_[X, np.full(5, y), np.full(5, z)] for z, y in ((1.14, .46), (1.40, .58), (2.30, .58))], 'C', sharp=(1,), ref=(0, 1., -.1)); grid(out, TEPP, [np.c_[X, np.full(5, y), np.full(5, z)] for z, y in ((1.385, .56), (1.545, .97))], 'C', ref=(0, .1, 1.))
def seitenteil(out):
    # Verkleidung zwischen Rücksitzlehne und hinterer Tür
    y1 = 1.0555; xs = np.ravel(glassS(np.array([4.072]), np.array([y1]), -.016))[0]; P = np.array([(xs, y1), (xs + .020, y1 + .004), (xs * .45 + .55 * -.64, y1 - .010), (-.636, y1 - .022), (-.622, .965), (-.600, .90), (-.560, .62), (-.555, .50)]); G = []
    for z in (1.205, 1.16, 1.11, 1.06, 1.02): s_ = weich(1.205 - z, 0, .185); G.append(np.c_[P[:, 0] * (1 - s_) + np.array([xs, xs + .012, -.735, -.722, -.715, -.712, -.706, -.70]) * s_, P[:, 1] - np.array([0, 0, .002, .004, .01, .02, .03, .0]) * s_, np.full(8, z)])
    doppelt(out, DUNKEL, G, 'B', ref=(1., .2, -.4))
def alle(out):
    for f in (sitze, gurt, tafel, lenkrad, konsole, tueren, schacht, saeulen, himmel, laderaum, seitenteil): f(out)
