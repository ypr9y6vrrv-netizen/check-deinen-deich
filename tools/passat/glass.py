# Fensterrahmen in Chrom, Seitenscheiben, schwarze Säulenblenden
from top import *
from shapely.affinity import scale as _sc
CIp = np.array([p[:2] for p in L.CI]); CIR = np.array([p[:2] for p in L.CIR]); BUp = np.array([p[:2] for p in L.BU])
_top = np.r_[CIp[CIp[:, 0] < 4.40], CIR]; _bot = BUp[BUp[:, 0] < 4.47]; DLO = np.r_[_top, _bot[::-1]]; DLOp = Polygon(DLO).buffer(0)
_ytop = Fn(np.r_[CIp[CIp[:, 0] < 4.40], CIR[(CIR[:, 1] > 1.1425)]]); _ybot = Fn(np.r_[BUp[BUp[:, 0] < 4.45], [(4.4813, 1.0745), (4.607, 1.0795), (4.70, 1.113), (4.7305, 1.1335)]])
_kb = PchipInterpolator([1.9, 2.05, 2.2, 2.4, 2.6, 2.9, 3.2], [.022, .025, .0285, .0265, .0210, .0140, .0126]); _kt = PchipInterpolator([1.9, 2.1, 2.35, 4.9], [.018, .016, .0126, .0126])
def gdep(t, y):
    """Tiefe der Scheibe unter der Rahmenfläche; vorn (Dreiecksscheibe) gerade Mantellinie mit natürlicher Wölbung (Radius 2,5 m), dahinter aus den Säulenlinien in p02/p03"""
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); a, b = _ybot(t), np.maximum(_ytop(t), _ybot(t) + .05); w = (y - a) / (b - a); wc = np.clip(w, -.35, 1.25); xa, xb = Dfen(t, a) - _kb(np.clip(t, 1.9, 3.2)), Dfen(t, b) - _kt(np.clip(t, 1.9, 4.9)); g = xa + (xb - xa) * wc + 4 * (b - a) ** 2 / 20. * wc * (1 - wc)
    v = np.clip(2 * w - 1, -1, 1); lo = np.interp(t, [2.2, 2.6, 3.3, 3.85], [.025, .0126, .0126, .0185]); alt = .0048 + (.0126 - .0048) * np.maximum(v, 0) ** 2 + (lo - .0048) * np.minimum(v, 0) ** 2; k = np.clip((t - 2.70) / .35, 0, 1); k = k * k * (3 - 2 * k); return (Dfen(t, y) - g) * (1 - k) + alt * k
glassS = Surf(lambda t, y: PATH.pos(t, Dfen(t, y) - gdep(t, y), y), onorm)
def quad(l, r):
    """Fläche zwischen zwei von oben nach unten laufenden Linien, über Rahmenober- und -unterkante hinaus verlängert"""
    def ext(P): P = np.array(P, float); a, b = P[0] - P[1], P[-1] - P[-2]; return np.r_[[P[0] + a / np.linalg.norm(a) * .35], P, [P[-1] + b / np.linalg.norm(b) * .35]]
    return np.r_[ext(l), ext(r)[::-1]]
B1 = [(3.1025, 1.35), (3.082, 1.275), (3.060, 1.20), (3.039, 1.125), (3.0175, 1.05)]; B2 = [(3.167, 1.35), (3.154, 1.275), (3.138, 1.20), (3.1195, 1.125), (3.0985, 1.05)]; B3 = [(3.224, 1.35), (3.2145, 1.275), (3.2025, 1.20), (3.191, 1.125), (3.179, 1.05)]
D1 = [(3.878, 1.35), (3.8655, 1.275), (3.8555, 1.20), (3.849, 1.125), (3.843, 1.05)]; D2 = [(3.904, 1.35), (3.891, 1.275), (3.8795, 1.20), (3.873, 1.125), (3.867, 1.05)]
F1 = [(3.936, 1.35), (3.956, 1.30), (3.9725, 1.25), (3.99, 1.20), (4.003, 1.15), (4.015, 1.10), (4.025, 1.05)]; C1 = [(4.006, 1.35), (4.024, 1.275), (4.043, 1.20), (4.065, 1.125), (4.089, 1.05)]; Q1 = [(4.085, 1.345), (4.095, 1.30), (4.1275, 1.20), (4.150, 1.10), (4.158, 1.05)]
# vorderer Steg: Mittellinie aus p02 und p03 räumlich bestimmt (t, y, Tiefe), auf die Scheibentiefe umgerechnet
_S = [(2.2895, 1.120, .0385), (2.2795, 1.0903, .0388), (2.2757, 1.0776, .0396), (2.2638, 1.0427, .0401), (2.2523, 1.0100, .0420), (2.2400, .965, .0460)]; _c = [(t - .012 - 1.33 * (d - float(gdep(np.array([2.25]), np.array([y]))[0])), y) for t, y, d in _S]; A1 = [(a - .0145, b) for a, b in _c]; A2 = [(a + .0145, b) for a, b in _c]
sh = lambda P, d: [(a + d, b) for a, b in P]
def glass(out, q=1.):
    tol = 3e-4 * q; S = fend
    # --- Chromleisten: oben, hintere Ecke, Fensterlinie; Stoßstellen als feine Fugen
    pr = [(0, -.0035), (0, .0004), (.10, .0020), (.30, .0030), (.55, .0033), (.80, .0026), (.95, .0010), (1, -.0006), (1, -.0075)]
    CO, CI, BL, BU = (sp(getattr(L, k), .012) for k in ('CO', 'CI', 'BL', 'BU')); CR, CRI = sp(L.COR, .004), sp(L.CIR, .004)
    for P, F in ((CR, BL), (CRI, BU)):    # gemessene Fensterlinie und gelesene Ecke gehen glatt ineinander über
        m = P[:, 1] < 1.12; d = np.interp(P[m, 0], F[:, 0], F[:, 1]) - P[m, 1]; P[m, 1] += np.where(P[m, 0] < 4.54, d, (np.interp(4.54, F[:, 0], F[:, 1]) - np.interp(4.54, P[m][:, 0][::-1], P[m][:, 1][::-1])) * np.clip((4.70 - P[m, 0]) / .16, 0, 1) ** 2)
    seg = lambda P, a, b: P[(P[:, 0] > a) & (P[:, 0] < b)]; g = .0006
    # die zur Scheibe gewandte Flanke ist die schwarze Dichtung, sonst blitzt von innen ein Chromfaden
    def run(A, B, n, inv=False): strip(out, 'chrome', S, A, B, pr[:8], n=n, sharp=(1,), ends=.004); strip(out, 'seal', S, A, B, pr[7:], n=n)
    top_ = lambda a, b, n: run(seg(CO, a, b), seg(CI, a, b), n); run(np.r_[[(1.9790, .9412)], seg(CO, 1.98, 3.17 - g)], np.r_[[(1.9918, .9422)], seg(CI, 1.98, 3.17 - g)], 48); top_(3.17 + g, 4.045 - g, 14)
    A = np.r_[seg(CO, 4.045 + g, 4.40), CR[CR[:, 0] > 4.45][:0], CR]; i = np.argmax(A[:, 0]); A = np.r_[seg(CO, 4.045 + g, 4.44), CR]; B = np.r_[seg(CI, 4.045 + g, 4.41), CRI]
    bl = seg(BL, 4.115 + g, 4.476); bu = seg(BU, 4.115 + g, 4.476); A = np.r_[A, bl[::-1]]; B = np.r_[B, bu[::-1]]; run(A, B, 74)
    pb = [(0, -.004), (0, .0008), (.10, .0024), (.35, .0036), (.65, .0036), (.90, .0022), (1, .0002), (1, -.0085)]
    BLv, BUv = np.r_[[(1.9755, .9302)], BL], np.r_[[(1.9755, .9422)], BU]
    for a, b, n in ((1.97, 3.073 - g, 25), (3.073 + g, 4.115 - g, 22)): strip(out, 'chrome', S, seg(BLv, a, b), seg(BUv, a, b), pb[:7], n=n, sharp=(1,), ends=.008); strip(out, 'seal', S, seg(BLv, a, b), seg(BUv, a, b), pb[6:], n=n)
    n_ = lambda P: nz(np.c_[-np.gradient(P[:, 1]), np.gradient(P[:, 0])]); C_ = np.r_[[(1.9790, .9412)], seg(CO, 1.985, 4.44), CR]; strip(out, 'seal', S, C_ + n_(C_) * .0085, C_ - n_(C_) * .0015, [(0, -.006), (.12, -.0032), (.5, -.0026), (1, -.0026)], n=110)
    for a, b, k in ((1.974, 3.10, 24), (3.05, 4.13, 24), (4.10, 4.476, 10)): e = seg(BLv, a, b); strip(out, 'dark', S, e + [0, .003], e - [0, .0045], [(0, -.0045), (1, -.0075)], n=k)
    # --- Gummi rundum innen
    def inset(P, d, s=1): P = np.asarray(P, float); n = nz(np.c_[-np.gradient(P[:, 1]), np.gradient(P[:, 0])]) * s; return P + n * d
    ps = [(0, -.004), (.35, -.0035), (.8, -.0055), (1, -.0100), (1, -.016)]
    it = np.r_[[(1.9900, .9410)], seg(CI, 1.99, 4.41), CRI]; strip(out, 'seal', S, it, inset(it, .0062, -1), ps, n=96); ib = seg(BU, 1.99, 4.476); strip(out, 'seal', S, ib, inset(ib, .0058, 1), ps, n=40)
    # --- Glas
    _bu = np.r_[[(1.9755, .9422)], BUp[BUp[:, 0] < 4.40]]; UNT = shapely.union_all([DLOp.buffer(-.002), Polygon(np.r_[_bu + [0, .012], (_bu - [0, .024])[::-1]]).buffer(0)])      # Glas reicht unter die untere Chromleiste
    gl = lambda l, r, F=UNT: Polygon(quad(l, r)).buffer(0).intersection(F)
    def put(mat, P, off=0., q=1.):
        for p in polys(P): patch(out, mat, glassS, [(np.array(p.exterior.coords), 'k')], aniso=1.6, tol=tol * q * (2.2 if mat == 'glass' else 1.4), off=off, ang=10, ntol=3.2)
    far0, far1 = [(1.90, 1.40), (1.90, .90)], [(4.85, 1.40), (4.85, 1.0)]; blk = 0.0016
    u_ = .004; put('glass', gl(far0, sh(A1, u_))); put('glass', gl(sh(A2, -u_), sh(B1, u_))); put('glass', gl(sh(B3, -u_), sh(D1, u_))); put('glass', gl(sh(D2, -u_), sh(F1, u_))); put('glass', gl(sh(Q1, -u_), far1))
    # --- schwarze Blenden (Klavierlack) mit Türfugen
    put('gloss', gl(A1, A2), blk); put('gloss', gl(B1, sh(B2, -.0022)), blk); put('gloss', gl(sh(B2, .0022), B3), blk); put('gloss', gl(D1, D2), blk); put('gloss', gl(F1, sh(C1, -.0022)), .0003); put('gloss', gl(sh(C1, .0022), Q1), .0003)
    put('dark', gl(sh(B2, -.02), sh(B2, .02)), -.007, 3); put('dark', gl(sh(C1, -.02), sh(C1, .02)), -.007, 3)
    # Innenseite der Säulen, damit man von innen und schräg nichts Offenes sieht
    for l, r in ((B1, B3), (F1, Q1), (D1, D2), (A1, A2)):
        for p in polys(gl(l, r)): patch(out, 'inner', glassS, [(np.array(p.exterior.coords), 'k')], tol=tol * 4, off=-.012, ang=5, flip=True)
