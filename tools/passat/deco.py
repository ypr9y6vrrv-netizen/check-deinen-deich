# Heck-Anbauteile: VW-Zeichen, Schriftzug, Kennzeichen mit Halter, Heckscheibenwischer
from tail import *
from grill import plane3, VW_W
def rr(x, y0, y1, r, n=6):
    """Rechteck mit runden Ecken, halbe Breite x"""
    return np.array(Polygon([(-x, y0), (x, y0), (x, y1), (-x, y1)]).buffer(-r, join_style=2).buffer(r, quad_segs=n).exterior.coords)[:-1]
# --- Schriftzug PASSAT: Striche in mm ab der linken unteren Ecke jedes Buchstabens
def _arc(c, r, a0, a1, n=7): a = np.radians(np.linspace(a0, a1, n)); return [(c[0] + r * np.cos(v), c[1] + r * np.sin(v)) for v in a]
def letters():
    P = [[(1.9, 0), (1.9, 15.6), (19, 15.6)] + _arc((19, 12.4), 3.2, 90, 0) + _arc((19, 9), 3.2, 0, -90) + [(1.9, 5.8)]]
    A = [[(.6, 0), (11.6, 15.6), (15.0, 15.6), (26.6, 0)], [(6.2, 5.6), (21.4, 5.6)]]
    S = [[(24.0, 15.7), (5.2, 15.7)] + _arc((5.0, 12.6), 3.1, 90, 262) + [(20.4, 7.9)] + _arc((20.2, 4.8), 3.0, 82, -90) + [(.8, 1.8)]]
    T = [[(0, 15.4), (26.3, 15.4)], [(13.15, 15.4), (13.15, 0)]]
    return P, A, S, T
def schrift(out):
    P, A, S, T = letters(); y0, H = .8143, 17.4
    for L, c, w, w0 in ((P, -.1140, .0240, 24.1), (A, -.0694, .0264, 27.2), (S, -.0230, .0245, 24.9), (S, .0237, .0245, 24.9), (A, .0707, .0264, 27.2), (T, .1138, .0263, 26.3)):
        g = unary_union([LineString(s).buffer(1.9, cap_style=2, join_style=1, quad_segs=3) for s in L]).intersection(Polygon([(-1, 0), (30, 0), (30, H), (-1, H)])); g = g.buffer(-.12).buffer(.12, quad_segs=2)
        f = lambda R: np.array([(-(c + (x / w0 - .5) * w), y0 + y * 1e-3) for x, y in np.array(R.coords)])
        for q in polys(g): patch(out, 'chrome', tailS, [(f(q.exterior), ('g', .0011, 0, .0030, 'chrome', 0))], holes=[[(f(h), ('g', .0009, 0, .0030, 'chrome', 0))] for h in q.interiors], off=.0032, side='C', tol=2e-4, ang=14)
def zeichen(out):
    """VW-Zeichen hinten: nach außen gewölbte Scheibe (8,6 mm), Rand fast bündig im Blech; aus p03 und p11 bestimmt"""
    C, u, v, n = plane3((0, .958, 2.431), (0, .845, 2.445), (0, .901, 2.4385)); k = np.radians(.85); C = C + [0, -.0008, .0019]; n, v = n * np.cos(k) + v * np.sin(k), v * np.cos(k) - n * np.sin(k)
    dish = lambda r: .0014 + .0086 * (1 - (np.asarray(r, float) / .0497) ** 2); rv = lambda P, mat, seg=56: revolve(out, mat, P, C, n, v, seg=seg, side='C', ang=50, flip=True)
    rv([(.0572, -.0060), (.0572, -.0008), (.0568, -.0001), (.0549, -.0004), (.0542, -.0022)], 'gloss'); rv([(.0543, -.0024), (.0542, -.0004), (.0535, .0010), (.0520, .0021), (.0504, .0028), (.0498, .0024), (.0495, dish(.0495) - .0008)], 'chrome'); rv([(r, dish(r)) for r in np.linspace(.0496, 0, 9)], 'gloss')
    S = Surf(lambda a, b, h=0.: C + np.multiply.outer(a, u) + np.multiply.outer(b, v) + np.multiply.outer(dish(np.hypot(a, b)) + h, n), lambda a, b: np.broadcast_to(n, np.shape(np.asarray(a, float) + 0) + (3,)))
    V = [(-.0245, .0432), (-.0153, .0473), (0, .0108), (.0153, .0473), (.0245, .0432), (.0050, .0025), (-.0050, .0025)]
    for P in (V, VW_W): q = Polygon(np.array(P) * 1.027).buffer(-.0004, join_style=2).buffer(.0004, quad_segs=2); patch(out, 'chrome', S, [(np.array(q.exterior.coords), ('g', .0005, 0., .0012, 'chrome', 0))], tol=2.2e-4, off=.0007, side='C', ang=12)
def kennzeichen(out):
    """Kennzeichen hinten: schwarzer Halter mit unterer Leiste, Schild 520 × 110"""
    T, B = np.array([0, .776, 2.403]), np.array([0, .649, 2.422]); v = nz(T - B); n = nz(np.array([0, -v[2], v[1]])); n = n * np.sign(n[2]); to = lambda q, h: B + np.multiply.outer(np.asarray(q)[:, 0], [1., 0, 0]) + np.multiply.outer((np.asarray(q)[:, 1] - B[1]) / v[1], v) + n * h
    plate(out, 'gloss', rr(.2685, .6462, .7822, .007), -.014, -.0006, to, 'C', bevel=.002); plate(out, 'gloss', rr(.2700, .6462, .6675, .005), -.006, .0016, to, 'C', bevel=.0018)
    X = np.array([(-.260, .6685), (.260, .6685), (.260, .7785), (-.260, .7785)]); V = to(X, .0009); out.add('plateR', V, np.tile(n, (4, 1)), [[0, 1, 2], [0, 2, 3]], 'C', [(0, 0), (1, 0), (1, 1), (0, 1)])
from lampr import EYE3
# --- Heckscheibenwischer: (x nach rechts, y), h = Höhe über der Scheibe
def G(P, h):
    """Raumpunkt mit den Koordinaten (x, y), der um h (senkrecht gemessen) vor der Scheibe liegt"""
    P = np.asarray(P, float); x, y = np.abs(P[:, 0]), P[:, 1]; d = 1e-3; z = TAIL(x, y); w = np.sqrt(1 + ((TAIL(x + d, y) - z) / d) ** 2 + ((TAIL(x, y + d) - z) / d) ** 2); return np.c_[P, z + np.broadcast_to(h, len(P)) * w]
def R3(P, h0, h1):
    """wie G(P, h0), dann auf dem Sehstrahl des Messfotos p03 verschoben, bis die Höhe über der Scheibe h1 beträgt"""
    P = np.asarray(P, float); n = len(P); h1 = np.broadcast_to(np.asarray(h1, float), n); X = G(P, h0); r = nz(X - EYE3); k = np.zeros(n)
    def hoehe(Q): x, y, d = np.abs(Q[:, 0]), Q[:, 1], 1e-3; z = TAIL(x, y); w = np.sqrt(1 + ((TAIL(x + d, y) - z) / d) ** 2 + ((TAIL(x, y + d) - z) / d) ** 2); return (Q[:, 2] - z) / w
    for _ in range(12): Q = X + r * k[:, None]; f = hoehe(Q) - h1; k = k - f / ((hoehe(Q + r * 1e-3) - h1 - f) / 1e-3)
    return X + r * k[:, None]
def wischer(out):
    """Höhen über der Scheibe aus p03 und p11 räumlich bestimmt: Naht 37/34 mm, Arm über dem Blatt 27 mm, Armspitze 18 mm, Blattkappe 15–19 mm"""
    L = lambda P, n, k=.02: resamp(np.array(P, float), n, k); up = lambda g: tailS(-g[..., 0], g[..., 1])[1]; H = lambda u, *v: np.interp(u, np.linspace(0, 1, len(v)), np.array(v) / 1000.)
    # Gummifuß auf der Scheibe
    f = [(-.0200, 1.0905), (-.0472, 1.0719), (-.0578, 1.0643), (-.0624, 1.0520), (.0660, 1.0520), (.0600, 1.0650), (.0480, 1.0740), (.0300, 1.0905)]; patch(out, 'seal', tailS, [(np.array([(-x, y) for x, y in f]), ('g', .0015, 0, .002, 'seal', 0))], off=.0022, side='C', tol=6e-4)
    # Kappe: gewölbt, links rund auslaufend
    n = 20; u = np.linspace(0, 1, n); lo = L([(-.0283, 1.0895), (-.0343, 1.0838), (-.0366, 1.0779), (-.0343, 1.0719), (-.0278, 1.0681), (-.0147, 1.0663), (.0063, 1.0670), (.0256, 1.0699), (.0366, 1.0724)], n); ri = L([(-.0151, 1.1087), (-.0149, 1.0987), (-.0110, 1.0917), (-.0031, 1.0890), (.0161, 1.0898), (.0364, 1.0920), (.0420, 1.0922)], n); to = L([(-.0120, 1.1090), (-.0080, 1.1086), (.0082, 1.1081), (.0295, 1.1076), (.0398, 1.1066)], n)
    LO_, RI_, TO_ = R3(lo, .012, H(u, 14, 13, 12, 14, 17)), R3(ri, .030, H(u, 29.5, 29, 30, 32, 34)), R3(to, .025, H(u, 30.5, 33, 35.5, 36.8, 37.3)); N = up(RI_); M = LO_ * .45 + RI_ * .55 + N * .0035; K = RI_ * .5 + TO_ * .5 + N * H(u, 0, 1.2, 1.4, 1.2, .8)[:, None]
    FU = G(LO_[:, :2] + nz(LO_[:, :2] - [.0060, 1.0850]) * .0006, .0024); BK = TO_ - N * (H(u, 30.5, 33, 35.5, 36.8, 37.3) - .004)[:, None] + [0, .0020, 0]; HK = TO_ - N * .004 + [0, .0022, 0]
    grid(out, 'matt', [FU, LO_, M, RI_, K, TO_, HK, BK], 'C', sharp=(1,), ref=lambda g: up(g)); E0 = np.array([FU[0], LO_[0], M[0], RI_[0], TO_[0], HK[0], BK[0]]); grid(out, 'matt', [E0, np.broadcast_to(E0.mean(0), E0.shape)], 'C', ref=[-1., .2, 0])
    # Arm: untere Kante, Grat, obere Kante
    n = 20; u = np.linspace(0, 1, n); al = L([(.0366, 1.0724), (.0781, 1.0759), (.1386, 1.0781), (.1987, 1.0778), (.2526, 1.0766), (.2720, 1.0788), (.2808, 1.0826)], n); ar = L([(.0420, 1.0921), (.0711, 1.0920), (.1021, 1.0920), (.1639, 1.0913), (.2259, 1.0885), (.2668, 1.0851), (.2826, 1.0834)], n); au = L([(.0398, 1.1066), (.0902, 1.1064), (.1494, 1.1047), (.2091, 1.1013), (.2547, 1.0980), (.2784, 1.0940), (.2838, 1.0856)], n)
    AL = R3(al, np.linspace(.0120, .0160, n), H(u, 17, 16.5, 16.5, 16, 14.5)); AR = R3(ar, np.linspace(.0300, .0185, n), H(u, 34, 32.8, 31.6, 29.6, 27, 21)); AU = R3(au, np.linspace(.0258, .0165, n), H(u, 37.3, 35.4, 33.2, 30.3, 27, 20)); N = up(AR)
    grid(out, 'matt', [AL - N * .0055 + [0, .0016, 0], AL, AL * .4 + AR * .6 + N * .0012, AR, (AR + AU) / 2 + N * .0008, AU, AU - N * .009 + [0, .0016, 0]], 'C', sharp=(1, 3, 5), ref=up); e = [AL[-1], AR[-1], AU[-1], AU[-1] - N[-1] * .009, AL[-1] - N[-1] * .0055]; grid(out, 'matt', [np.array(e + e[:1]), np.broadcast_to(np.mean(e, 0), (6, 3))], 'C', ref=[1., 0, .2])
    # kleine Tasten am Arm (Blattverriegelung)
    for a, b, w0, w1 in ((.795, .825, .30, .72), (.915, .965, .18, .80)):
        g = lambda A, t: np.array([np.interp(t, u, A[:, i]) for i in range(3)]).T; t_ = np.array([a, b]); P0, P1 = g(AR, t_), g(AU, t_); nn = up(P0); grid(out, 'seal', [P0 * (1 - w) + P1 * w + nn * .0013 for w in (w0, w1)], 'C', ref=lambda q: up(q))
    # Wischblatt: Gummi, Spoilerkante, Rücken
    n = 14; x = np.linspace(.0950, .4070, n); yr = np.interp(x, [.095, .2701, .3937, .4153], [1.0750, 1.0713, 1.0680, 1.0668]); ye = 1.0816 - .0250 * (x - .2798); yt = 1.0875 - .0365 * (x - .2857); q = lambda y: np.c_[x, y]
    grid(out, 'seal', [G(q(yr), .0004), G(q(yr + .0016), .0050), R3(q(ye - .0006), .0072, .0100)], 'C', sharp=(1,), ref=[0, -1., .5]); grid(out, 'matt', [R3(q(ye), .0066, .0095), R3(q(ye), .0092, .0125), R3(q(yt), .0160, .0200), R3(q(yt + .0006), .0150, .0178), R3(q(yt + .0006), .0150, .0178) - up(G(q(yt), .01)) * .012], 'C', sharp=(1, 2, 3), ref=lambda g: up(g))
    cap = np.array([(.3987, 1.0782), (.4037, 1.0858), (.4150, 1.0856), (.4221, 1.0845), (.4203, 1.0784), (.4143, 1.0746), (.4050, 1.0745)]); R = np.r_[cap, cap[:1]]; c = cap.mean(0); nR = up(G(R, .01)); grid(out, 'matt', [R3(R, .013, .0188) - nR * .0115 - [0, .0015, 0], R3(R, .013, .0188), R3(c + (R - c) * .80, .0172, .0215), R3(c + (R - c) * .01, .0178, .0220)], 'C', sharp=(1,), ref=lambda g: nz(g - G(c[None], .006)[0]))
def heckdeko(out, q=1.): zeichen(out); schrift(out); kennzeichen(out); wischer(out)
