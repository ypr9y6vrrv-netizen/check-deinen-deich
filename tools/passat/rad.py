# Rad: Leichtmetallfelge 6,5J × 16 mit fünf Doppelspeichen, Reifen 215/60 R16, Bremsscheibe und Sattel
# Radachsen: x quer in der Radebene, y oben, z nach außen (0 = Außenfläche des Felgenhorns)
from mesh import *
from grill import VW_V, VW_W
from scipy.interpolate import PchipInterpolator as PI
K = 1.016                                                        # Ring im Foto 215,5 mm angenommen, tatsächlich 219 mm (Lochkreis 112 bestätigt)
Yk = np.array([44, 60, 80, 100, 120, 135, 150, 165, 180, 198.])
XL = np.array([17.5, 15, 15, 16.5, 20, 24.5, 27.5, 30, 33, 36.5]); X2 = np.array([17.5, 15, 15, 16.5, 26, 33, 37.5, 40, 42.5, 45.5])
X1 = np.array([22.5, 28, 33, 37.5, 45, 52, 59.5, 64, 67.5, 70.]); XR = np.array([27, 35.5, 44, 48.5, 54, 58, 60.5, 64, 67.5, 70.])
Z2 = np.array([-14.5, -12.5, -10.5, -8.2, -5.4, -4, -3, -2.2, -1.5, -1.]); Z1 = np.array([-13, -10.5, -8, -6, -5.2, -5.6, -7, -7.6, -7.4, -5.5])
ZL = np.array([-14.5, -12.5, -10.5, -8.2, -8.6, -9.2, -9.2, -8.6, -8, -6.5]); ZR = np.array([-19, -17.5, -15.5, -12.5, -9.6, -8., -7.4, -7.6, -7.4, -5.5])
def linie(X, Z, y): return np.stack([PI(Yk, X)(y), y, PI(Yk, Z)(y)], 1) * [K, K, 1]
def drehz(P, a): c, s = np.cos(a), np.sin(a); P = np.asarray(P, float); return np.stack([P[..., 0] * c - P[..., 1] * s, P[..., 0] * s + P[..., 1] * c, P[..., 2]], -1)
def verteilt(out, mat, G, sharp=(), ref=(0, 0, 1.), spiegel=True, **kw):
    """Punktreihen in mm fünfmal (und gespiegelt) auf das Rad verteilen"""
    G = np.asarray(G, float) * 1e-3
    for m in ((1, -1) if spiegel else (1,)):
        for k in range(5): a = 2 * np.pi * k / 5; g = drehz(G * [m, 1, 1], a); rf = drehz(np.asarray(ref, float) * [m, 1, 1], a) if not callable(ref) else (lambda p, a=a, m=m: drehz(ref(drehz(p, -a) * [m, 1, 1]) * [m, 1, 1], a)); grid(out, mat, g, 'C', sharp=sharp, ref=rf, **kw)
def rund(A, B, C, w):
    """Ersatz der Kante B zwischen A und C durch zwei Linien (kleine Rundung)"""
    a = np.linalg.norm(A - B, axis=1, keepdims=True); c = np.linalg.norm(C - B, axis=1, keepdims=True); da, dc = np.minimum(w, a * .33), np.minimum(w, c * .33); return B + (A - B) / (a + 1e-9) * da, B + (C - B) / (c + 1e-9) * dc
RI = 210.2                                                       # Innenkante der Hornfläche (mm); dort laufen die Speichen ein
def speichen(out):
    T36 = np.tan(np.pi / 5); t = np.r_[np.linspace(0, .46, 10), np.linspace(.50, .70, 6), np.linspace(.75, 1, 7)]
    def f(X, Z, ze, sg=0):
        """Längslinie einer Speiche: von der Nabe bis auf die Innenkante des Horns"""
        y1 = 198.; [0 for _ in range(1)]
        for _ in range(12): x = PI(Yk, X)(min(y1, 198)) + (y1 - min(y1, 198)) * .1; y1 = np.sqrt((RI / K) ** 2 - x * x)
        y = 39 + (y1 - 39) * t; yc = np.clip(y, 44, 198); P = linie(X, Z, yc) + np.c_[(y - np.minimum(y, 198)) * .1 * K, (y - yc) * K, 0 * y]; w = np.clip((t - .86) / .14, 0, 1); P[:, 2] = P[:, 2] * (1 - w) + ze * w; return P, y
    (L, yl), (A, _), (B, _), (R, yr) = f(XL, ZL, -4.2), f(X2, Z2, -.9), f(X1, Z1, -3.4), f(XR, ZR, -4.2); q = t[:, None]
    for P in (L, A, B, R): m = P[:, 0] > P[:, 1] * T36 - .15; P[m, 0] = P[m, 1] * T36 - .15      # Nachbarpaar stößt an der 36°-Linie an
    tief = -30 + 9 * t; LB = np.c_[L[:, 0] - 2.6, L[:, 1], tief]; RB = np.c_[R[:, 0] + np.where(R[:, 0] < R[:, 1] * T36 - .5, 3.2, 0), R[:, 1], tief]
    l0, l1 = rund(LB, L, A, .7); a0, a1 = rund(L, A, B, .9); b0, b1 = rund(A, B, R, .9); r0, r1 = rund(B, R, RB, .7)
    verteilt(out, 'rim', [LB, l0, l1, a0, a1, b0, b1, r0, r1, RB], ref=lambda g: np.where(np.arange(len(g))[:, None, None] < 1, [-1., 0, .2], np.where(np.arange(len(g))[:, None, None] > len(g) - 2, [1., 0, .2], [0, 0, 1.])))
def felge(out):
    C0 = np.zeros(3); Z, Y = np.array([0, 0, 1.]), np.array([0, 1., 0]); rv = lambda P, mat, seg, **kw: revolve(out, mat, P, C0, Z, Y, seg=seg, side='C', **kw)
    # Horn, Innenwand, Felgenbett
    rv([(.2203, -.0115), (.2203, -.0050), (.2195, -.0020), (.2178, -.0005), (.2150, 0), (.2112, -.0006), (.2096, -.0018), (.2086, -.0045), (.2062, -.0200), (.2010, -.0330), (.1900, -.0430), (.1840, -.0560), (.1838, -.1560), (.1990, -.1680), (.2190, -.1760)], 'rim', 72, ang=70, flip=True)
    # Nabe: Scheibe mit Schraubenlöchern, Kragen um den Deckel
    th = np.linspace(0, 2 * np.pi, 60, endpoint=False); ring = lambda r, z: (np.stack([r * np.sin(th), r * np.cos(th), 0 * th + z], 1))
    pg = Polygon(ring(.0640, 0)[:, :2], [ring(.0360, 0)[::-1, :2]])
    for k in range(5): a = 2 * np.pi * k / 5; pg = pg.difference(Point(-.0560 * np.sin(a), .0560 * np.cos(a)).buffer(.0125, quad_segs=5))
    plate(out, 'rim', np.array(pg.exterior.coords), -.034, -.030, lambda p, h: np.c_[p, np.full(len(p), h)], 'C', holes=[np.array(h.coords) for h in pg.interiors])
    rv([(.0640, -.0300), (.0688, -.0352), (.0722, -.0500), (.0730, -.0800)], 'rim', 40, flip=True)
    rv([(.0440, -.0305), (.0432, -.0175), (.0418, -.0158), (.0372, -.0150), (.0362, -.0160), (.0360, -.0200)], 'rim', 40, ang=50, flip=True)
    rv([(.0362, -.0200), (.0340, -.0200), (.0338, -.0150)], 'dark', 32, flip=True); rv([(.0338, -.0190), (.0336, -.0132), (.0322, -.0118), (.0300, -.0116), (.0298, -.0126)], 'chrome', 36, ang=50, flip=True); rv([(.0299, -.0125), (.0150, -.0112), (0, -.0108)], 'gloss', 32, flip=True)
    S = Surf(lambda a, b, h=0.: np.stack([a, b, -.0108 - .0017 * (np.hypot(a, b) / .0299) ** 2 + 0 * a], -1), lambda a, b: np.broadcast_to(Z, np.shape(np.asarray(a, float) + 0) + (3,)))
    for P in (VW_V, VW_W): patch(out, 'chrome', S, [(np.array(P) * .585, 'k')], off=.0006, side='C', tol=5e-4, hmin=.006)
    for k in range(5):
        a = 2 * np.pi * k / 5; c = np.array([-.0560 * np.sin(a), .0560 * np.cos(a), 0]); revolve(out, 'dark', [(.0125, -.0300), (.0125, -.0420)], c, Z, Y, seg=14, side='C'); revolve(out, 'bolzen', [(.0105, -.0420), (.0100, -.0290), (.0086, -.0276), (.0052, -.0276), (.0050, -.0330), (0, -.0330)], c, Z, Y, seg=12, side='C', ang=40, flip=True)
def ventil(out): a = np.radians(36); revolve(out, 'seal', [(.0045, -.030), (.0042, -.006), (.0030, -.004), (0, -.004)], np.array([-.190 * np.sin(a), .190 * np.cos(a), 0]), np.array([.25 * np.sin(a), -.25 * np.cos(a), .97]), np.array([0, 1., 0]), seg=8, side='C', flip=True)
def reifen(out, seg=72):
    C0 = np.zeros(3); Z, Y = np.array([0, 0, 1.]), np.array([0, 1., 0]); m = -.0825                                                  # Radmitte liegt 82,5 mm hinter dem Horn
    fl = [(.2165, .0790), (.2200, .0850), (.2262, .0925), (.2290, .0928), (.2300, .0950), (.2390, .1020), (.2410, .1016), (.2425, .1034), (.2600, .1085), (.2740, .1100), (.2765, .1092), (.2785, .1096), (.2920, .1068), (.3040, .1005), (.3130, .0915), (.3195, .0850), (.3245, .0780)]
    tr_ = [(.3270, .0700), (.3290, .0585), (.3225, .0560), (.3225, .0490), (.3303, .0465), (.3318, .0210), (.3240, .0190), (.3240, .0100), (.3322, .0080), (.3322, 0)]
    h = fl + tr_; inn = tr_[-2::-1] + [(.3245, .0780), (.3130, .0915), (.2920, .1068), (.2740, .1100), (.2425, .1034), (.2290, .0928), (.2165, .0790)]; pr = [(r, m + z) for r, z in h] + [(r, m - z) for r, z in inn]; revolve(out, 'tire', pr, C0, Z, Y, seg=seg, side='C', ang=32)
def alle(out, q=1.): speichen(out); felge(out); ventil(out)
def scheibe(out, R=.156):
    """Bremsscheibe mit Topf (dreht mit)"""
    C0 = np.zeros(3); Z, Y = np.array([0, 0, 1.]), np.array([0, 1., 0]); revolve(out, 'disc', [(R, -.0790), (R, -.0560), (R - .0015, -.0545), (.1000, -.0545), (.0990, -.0500), (.0960, -.0440), (.0780, -.0420), (.0760, -.0400), (.0370, -.0400)], C0, Z, Y, seg=48, side='C', ang=30, flip=True)
def sattel(out, R=.156, w=.34, hinten=False):
    """Schwimmsattel: Brücke über die Scheibe und Finger davor; Mitte bei Winkel 0 = nach vorn (+x im Radsystem), wird beim Einbau gedreht"""
    a = np.linspace(-w, w, 15); e = (1 - np.clip((np.abs(a) / w - .72) / .28, 0, 1) ** 2 * .55); pr = [(R - .050, -.0530, 0), (R - .048, -.0490, 1), (R - .010, -.0455, 1), (R + .006, -.0470, 1), (R + .016, -.0560, 1), (R + .017, -.0900, 1), (R + .010, -.1120, 1), (R - .052, -.1150, 0)]
    G = np.array([[((rr - R) * (e[i] if rr > R or True else 1) + R) * np.array([np.cos(t), np.sin(t), 0]) + [0, 0, z * 1.] for i, t in enumerate(a)] for rr, z, _ in pr]); grid(out, 'sattel', G, 'C', sharp=(1, 4), ref=lambda g: np.stack([g[..., 0] * 0 + .4 * g[..., 0] / R, .4 * g[..., 1] / R, 0 * g[..., 0] + 1.], -1) * 1.)
    for s_ in (0, -1): P = G[:, s_]; c = P.mean(0); V = np.concatenate([P, c[None]]); n = np.cross(P[2] - P[0], P[4] - P[0]); t = np.array([-np.sin(a[s_]), np.cos(a[s_]), 0]) * (-1 if s_ == 0 else 1); n = nz(n); n = n * np.sign(n @ t); F = np.array([[i, i + 1, len(P)] for i in range(len(P) - 1)]); q = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) @ n < 0; F[q] = F[q][:, ::-1]; out.add('sattel', V, np.broadcast_to(n, V.shape).copy(), F, 'C')
SPUR = (1.584, 1.568); AX = 1.393; HUB = .322
def einbauen(out, hoch=(0., 0.), lenk=0., dreh=(0., 0.)):
    """Alle vier Räder ans Auto setzen"""
    import pickle
    for i, (sp, z) in enumerate(zip(SPUR, (-AX, AX))):
        o = Out(); alle(o); reifen(o); R = (.156, .136)[i]; scheibe(o, R); s_ = Out(); sattel(s_, R)
        for sd in (-1, 1):
            for q, dr in ((o, dreh[i]), (s_, (0., 0.)[i])):
                for (m, _), L in q.g.items():
                    for V, N, F, uv in L:
                        def T(P, pos):
                            P = drehz(P, dr) if q is o else drehz(P, 0 if (sd > 0) == (i == 1) else np.pi)          # Sattel vorn hinter, hinten vor der Achse
                            X = np.stack([P[..., 2] * sd, P[..., 1], -P[..., 0] * sd], -1)
                            return X + [sd * (sp / 2 + .0825), HUB + hoch[i], z] if pos else X
                        out.add(m, T(V, True), T(N, False), F, 'C', uv)
def test(out): einbauen(out)
def test_uu(out): einbauen(out, hoch=(0., 0.))
def scheibe2(out): scheibe(out, .136)
def sattel2(out): sattel(out, .136)
