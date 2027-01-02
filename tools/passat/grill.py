# Kühlergrill: vier Chromleisten, Stege, Rückwand, VW-Zeichen (vorn und hinten)
from front import *
def onD(ta, ya, Df, S=None, eye=EYE2):
    """im Messfoto gelesene Punkte (Koordinaten auf der Haut) auf den Sehstrahlen bis zum Abstand Df verschieben"""
    ta, ya = np.broadcast_arrays(np.asarray(ta, float), np.asarray(ya, float)); P, _ = (S or fend)(ta, ya); r = nz(P - eye); s = np.zeros(len(P))
    for _ in range(14):
        Q = P + r * s[:, None]; t, d = PATH.td(Q[:, 0], Q[:, 2]); c, n = PATH.at(t); g = -(r[:, 0] * -n[:, 0] + r[:, 2] * n[:, 1]); D = Df(t) if callable(Df) else Df; s = s + np.clip((d - D) / np.maximum(g, .3), -.05, .05)
    return P + r * s[:, None]
DB = [Fn([(0, -.0690), (.10, -.0705), (.20, -.0750), (.27, -.0745), (.35, -.0700), (.42, -.0610), (.50, -.0470), (.56, -.0380)]), Fn([(.03, -.0805), (.06, -.0816), (.20, -.0860), (.27, -.0857), (.35, -.0820), (.42, -.0740), (.48, -.0620), (.52, -.0540)]), Fn([(.03, -.0735), (.07, -.0750), (.17, -.0764), (.25, -.0730), (.33, -.0650), (.40, -.0550), (.445, -.0480), (.50, -.0420), (.585, -.0335), (.62, -.0310)])]
# abgelesene Kanten im Messfoto: (unten, Knick, oben)
B1 = (Fn([(0, .6758), (.10, .6766), (.20, .6781), (.30, .6799), (.36, .6812), (.42, .6832), (.46, .6848), (.52, .6872)]), Fn([(0, .6830), (.10, .6836), (.20, .6848), (.30, .6862), (.36, .6872), (.42, .6896), (.46, .6917), (.52, .6942)]), Fn([(0, .7008), (.18, .7016), (.315, .7049), (.45, .7090), (.5355, .7120)]))
B2 = (Fn([(.055, .6287), (.10, .6286), (.20, .6299), (.30, .6319), (.36, .6328), (.44, .6342), (.48, .6362), (.50, .6385)]), Fn([(.055, .6338), (.20, .6352), (.30, .6370), (.36, .6382), (.44, .6400), (.48, .6416), (.50, .6393)]), Fn([(.055, .6392), (.10, .6399), (.20, .6409), (.30, .6424), (.36, .6438), (.44, .6460), (.4800, .6470), (.50, .6393)]))
B3 = (Fn([(.068, .5800), (.20, .5808), (.30, .5822), (.36, .5837), (.40, .5846), (.445, .5855), (.47, .5876), (.50, .5923), (.55, .6014), (.587, .6055)]), Fn([(.068, .5848), (.20, .5862), (.30, .5878), (.40, .5898), (.445, .5908), (.47, .5930), (.50, .5976), (.55, .6063), (.5655, .6092), (.587, .6060)]), Fn([(.068, .5903), (.20, .5919), (.30, .5937), (.36, .5948), (.40, .5956), (.445, .5968), (.47, .5985), (.50, .6028), (.55, .6112), (.5655, .6139), (.587, .6064)]))
B4 = (Fn([(0, .5318), (.10, .5326), (.20, .5333), (.30, .5339), (.36, .5356), (.4332, .5368), (.46, .5402), (.50, .5466), (.55, .5562), (.60, .5660), (.64, .5716), (.676, .5742)]), Fn([(0, .5352), (.10, .5362), (.20, .5390), (.30, .5400), (.36, .5416), (.435, .5430), (.46, .5472), (.50, .5540), (.55, .5626), (.60, .5710), (.645, .5779), (.676, .5746)]), Fn([(0, .5385), (.10, .5413), (.20, .5452), (.30, .5467), (.36, .5481), (.437, .5497), (.46, .5534), (.50, .5606), (.55, .5689), (.60, .5772), (.6516, .5838), (.676, .5752)]))
RIB = [((.1555, -.0950), (.1426, -.0738)), ((.3246, -.0874), (.2912, -.0682)), ((0.4916, -0.064), (0.4367, -0.0477))]      # Vorderkante der Stege bei y = .67 und .55 (aus drei Fotos trianguliert)
def bars(out):
    def row(f, D, tb, ns):
        """Punktreihe einer Leistenkante; tb = Teilpunkte im Messfoto (None = Fahrzeugmitte), ns = Punkte je Abschnitt"""
        tb = list(tb)
        if tb[0] is None: d = ln(-.09, .03, 40); x = onD(d, f(d), D)[:, 0]; tb[0] = float(np.interp(0, -x, d))
        t = np.concatenate([ln(a, b, n + 1)[(i > 0):] for i, (a, b, n) in enumerate(zip(tb, tb[1:], ns))]); P = onD(t, f(t), D); return P
    mix = lambda f, g, w, o=0.: (lambda t: f(t) * (1 - w) + g(t) * w + o); off = lambda D, o: (lambda t: D(t) + o); N_ = lambda g: np.broadcast_to([-.25, .5, -1.], g.shape); hor = lambda P: onorm(PATH.td(P[:, 0], P[:, 2])[0], P[:, 1]); fx = lambda P: P * [0, 1, 1] if 0 else P
    # Leiste 1 bis zur Haubenkante
    Dh = Fn([(0, -.1205), (.30, -.1090), (.42, -.0930), (.52, -.0750), (.56, -.0690)]); ns = (36,); lo = row(B1[0], off(DB[0], -.0012), (None, .5040), ns); m0 = row(mix(B1[0], B1[1], .8), DB[0], (None, .5100), ns); m1 = row(mix(B1[1], B1[1], 0, .0012), off(DB[0], -.0030), (None, .5125), ns); bk = row(B1[2], Dh, (None, .5350), ns); un = lo - hor(lo) * .009
    for P in (un, lo, m0, m1, bk): P[0, 0] = 0
    grid(out, 'chrome', np.array([un, lo, m0, m1, m1 - hor(m1) * .0012]), sharp=(1, 3), ref=(-.25, .5, -1)); g0 = m1 - hor(m1) * .0009; grid(out, 'gloss', np.array([g0 - hor(g0) * .002 - [0, .0006, 0], g0, g0 * .55 + bk * .45 + [0, .0004, 0], bk]), sharp=(1,), ref=(-.25, .5, -1)); grid(out, 'dark', np.array([bk, bk - hor(bk) * .03 - [0, .006, 0]]), ref=(0, .3, -1)); grid(out, 'black', np.array([un, un - hor(un) * .06 + [0, .004, 0]]), ref=(0, -1, 0))
    def bar_(tl, tm, tu, B, D, de, ns, dp, inner=True):
        lo, mi, up = B; F0 = row(lo, off(D, -.0012), tl, ns); F1 = row(mix(mi, lo, .22), D, tm, ns); F2 = row(mix(mi, up, .16), off(D, -.0016), tm, ns); BK = row(up, off(D, -de), tu, ns); un = F0 - hor(F0) * .009 - [0, .0004, 0]; L_ = (un, F0, F1, F2, BK)
        if tl[0] is None:
            for P in L_: P[0, 0] = 0
        grid(out, 'chrome', np.array(L_), sharp=(1,), ref=N_)
        if inner: P = np.array([x[0] for x in L_]); c = P.mean(0); grid(out, 'chrome', np.array([P, np.repeat(c[None] + [.0015, 0, 0], len(P), 0)]), ref=(1, 0, 0))
        e = hor(BK); m = len(BK); a = np.minimum(1, (m - 1 - np.arange(m)) / 6 + .2)[:, None]; grid(out, 'black', np.array([BK - [0, .0002, 0], BK - e * .014 * a + [0, .0008, 0], BK - e * dp * a + [0, .0030, 0]]), ref=(0, 1, 0))
        if inner: grid(out, 'black', np.array([un, un - e * (dp + .01) * a + [0, .001, 0]]), ref=(0, -1, 0))
    bar_((.0612, .47, .4990), (.0630, .478, .4990), (.0662, .4800, .4990), B2, DB[1], .020, (26, 3), .050)
    bar_((.0521, .445, .555, .5865), (.0565, .445, .562, .5865), (.0638, .445, .5655, .5865), B3, DB[2], .020, (24, 7, 3), .058)
    bar_((None, .4332, .640, .6760), (None, .4350, .645, .6760), (None, .4370, .6516, .6760), B4, lambda t_: Dfen(t_, B4[1](t_)) - .0010, .012, (26, 12, 3), .070, False)
    # Rückwand (unter dem Scheinwerfer nur bis zu dessen Unterkante)
    Db_ = Fn([(0, -.150), (.30, -.150), (.45, -.130), (.60, -.110), (.72, -.095)]); top_ = lambda t: np.interp(t, [0, .500, .535, .60, .69, .72], [.705, .705, .628, .604, .578, .570]); tt = np.unique(np.r_[ln(0, .72, 40), .500, .535]); w = ln(0, 1, 3)
    grid(out, 'black', np.array([PATH.pos(tt, Db_(tt), .525 + (top_(tt) - .525) * a) for a in w]), ref=(0, 0, -1))
    # Stege: zwei dünne Kanten im Abstand von 6,2 mm, dazwischen ein dunkler Spalt
    for (ta, da), (tb, db) in RIB:
        for y0, y1 in ((.6850, .6480), (.6325, .6000), (.5815, .5515)):
            y = np.array([y0, y1]); w = (y - .55) / .12; t = tb + (ta - tb) * w; P = PATH.pos(t, db + (da - db) * w, y); e = onorm(t, 0 * t); s = np.stack([e[:, 2], 0 * t, -e[:, 0]], 1); b_ = .0005
            for m_ in (-.0031, .0031):
                Q = P + s * m_; grid(out, 'lampK2', np.array([Q - s * b_ - e * .0008, Q - s * b_ * .5, Q + s * b_ * .5, Q + s * b_ - e * .0008]), ref=(-.2, 0, -1))
                for sg in (-1, 1): R = Q + s * b_ * sg - e * .0008; grid(out, 'black', np.array([R, R - e * .050]), ref=s[0] * sg)
            grid(out, 'black', np.array([P - s * .0031 - e * .018, P + s * .0031 - e * .018]), ref=(-.2, 0, -1))
VW_V = [(-.0245, .0432), (-.0153, .0473), (0, .0135), (.0153, .0473), (.0245, .0432), (.0050, .0025), (-.0050, .0025)]
VW_W = [(-.0459, .0190), (-.0413, .0276), (-.0156, -.0243), (-.0050, -.0010), (.0050, -.0010), (.0156, -.0243), (.0413, .0276), (.0459, .0190), (.0158, -.0425), (0, -.0105), (-.0158, -.0425)]
def plane3(T, B, C):
    T, B, C = (np.array(v, float) for v in (T, B, C)); v = nz(T - B); n = nz(np.array([0, -v[2], v[1]])) * (-1 if C[2] < 0 else 1); n = n * np.sign(n[2] * C[2]); u = np.array([1., 0, 0]) if C[2] < 0 else np.array([-1., 0, 0]); return C, u * -1, v, n
def emblem(out, fr, k, dish, front):
    """VW-Zeichen: fr = (Mitte, rechts, hoch, Normale) von außen gesehen; k = Maßstab; dish(r) = Höhe der Grundfläche"""
    C, u, v, n = fr; pos = lambda a, b, h=0.: C + np.multiply.outer(a, u) + np.multiply.outer(b, v) + np.multiply.outer(dish(np.hypot(a, b)) + h, n); S = Surf(pos, lambda a, b: np.broadcast_to(n, np.shape(np.asarray(a, float) + 0) + (3,)))
    ro, ri = .0565 * k, .0497 * k; rr = lambda P, mat, seg=56, **kw: revolve(out, mat, P, C, n, v, seg=seg, side='C', **kw)
    rr([(ro + .0002, -.004), (ro, .0004), (ro - .0009, .0020), (ro * .52 + ri * .48, .0028), (ri + .0010, .0021), (ri, .0006), (ri - .0002, dish(ri) - .001)], 'chrome', ang=50, flip=True)
    rr([(r, dish(r)) for r in (ri, ri * .86, ri * .66, ri * .44, ri * .22, 0)], 'gloss', seg=40, flip=True)
    for P in (VW_V, VW_W): Q = np.array(P) * k; q = Polygon(Q).buffer(-.0004, join_style=2).buffer(.0004, quad_segs=2); patch(out, 'chrome', S, [(np.array(q.exterior.coords), ('g', .0005, 0., .0014, 'chrome', 0))], tol=2.2e-4, off=.0011 if not front else .0007, side='C', ang=12)
def grill(out, q=1.):
    bars(out); fr = plane3((0, .686, -2.193), (0, .545, -2.216), (0, .616, -2.209)); k = 1.183; dish = lambda r: .0036 * (1 - np.minimum(np.asarray(r, float) / .0588, 1) ** 2) + .0002; emblem(out, fr, k, dish, True)
    C, u, v, n = fr; revolve(out, 'gloss', [(.0590, -.070), (.0600, -.0215), (.0618, -.0185), (.0715, -.0165), (.0735, -.0140), (.0738, -.0090), (.0734, -.0035), (.0720, -.0010), (.0705, -.0006), (.0670, -.0018), (.0662, -.006)], C, n, v, seg=56, side='C', ang=50, flip=True)
    # Ansatz des Zeichenträgers im Grill: feine helle Kante (p02: 40 mm tief, Radius 73,5 mm)
    revolve(out, 'lampK2', [(.0760, -.0412), (.0742, -.0402), (.0732, -.0396), (.0726, -.0404)], C, n, v, seg=48, side='C', flip=True); revolve(out, 'black', [(.0730, -.0404), (.0600, -.0404)], C, n, v, seg=32, side='C', flip=True)
