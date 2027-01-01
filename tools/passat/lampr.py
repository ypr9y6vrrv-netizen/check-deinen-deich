# Rückleuchten: Lichtscheibe, Rippenfeld, Umrissrahmen, Rückfahrlicht, klare Leiste
from rear import *
import json as _json
EYE3 = np.array([-5.32, 1.45, 9.02])     # Standpunkt des Vermessungsfotos: Innenteile liegen auf dessen Sehstrahlen
def deep(S, d, eye=EYE3):
    """Fläche in Tiefe d hinter S, so verschoben, dass sie vom Messfoto aus deckungsgleich bleibt"""
    def pos(a, b): P, n = S(a, b); r = nz(P - eye); return P + r * (d / np.maximum(-(r * n).sum(-1, keepdims=True), .3))
    return Surf(pos, S.ref)
def bar(out, mat, S, a, b, w, h=.0, side='B', n=2):
    """dünner Strich von a nach b in Flächenkoordinaten"""
    a, b = np.array(a, float), np.array(b, float); t = nz(b - a); o = np.array([-t[1], t[0]]) * w / 2; P = np.linspace(a, b, n); m = S(*P.T)[1]; grid(out, mat, np.array([S(*(P + o).T, h, True), S(*(P - o).T, h, True)]), side, ref=lambda g: np.broadcast_to(m, g.shape))
def frame4(out, mat, S, Q, w): Q = [np.array(q, float) for q in Q]; [bar(out, mat, S, p, q, w) for p, q in zip(Q, Q[1:] + Q[:1])]
def ribs(out, mat, S, q0, q1, r0, r1, n, amp, side='B', m=2, prof=((0, 0), (.55, 1), (1, 0))):
    """Rippenfeld zwischen den Linien q0→q1 (Rippenbeginn) und r0→r1 (Rippenende)"""
    q0, q1, r0, r1 = (np.array(v, float) for v in (q0, q1, r0, r1))
    for i in range(n):
        R = []
        for w, h in prof: u = (i + w) / n; a, b = q0 + (q1 - q0) * u, r0 + (r1 - r0) * u; P = np.linspace(a, b, m); X, N = S(*P.T); R.append(X + N * amp * h)
        grid(out, mat, np.array(R), side, sharp=tuple(range(1, len(prof) - 1)), ref=lambda g: np.broadcast_to(N, g.shape))
SPL = [(5.3106, 0.9934), (5.3162, 0.9870), (5.3203, 0.9800), (5.3228, 0.9720), (5.3249, 0.9640), (5.3280, 0.9545), (5.3306, 0.9447), (5.3329, 0.9350), (5.3352, 0.9253), (5.3374, 0.9155), (5.3395, 0.9057), (5.3416, 0.8960), (5.3437, 0.8862), (5.3457, 0.8765), (5.3475, 0.8668), (5.3493, 0.8528)]
def lampr(out, q=1.):
    tol = 3.2e-4 * q; tl = sp(L.TL_O, .006); T = Polygon(tl).buffer(0); sl = sp(SPL, .008); a, b = sl[0] - (sl[1] - sl[0]) * 3, sl[-1] + (sl[-1] - sl[-2]) * 3; cut = np.r_[[a], sl, [b]]
    # äußerer Teil auf der Seitenfläche, innerer Teil auf der Heckklappe
    big = lambda s: Polygon(np.r_[cut, [(5.35 + s, .75), (5.30 + s, 1.05)]]).buffer(0); outer = max(polys(T.intersection(big(-.6))), key=lambda p: p.area); inn = np.array(sp(LAMP_I, .006)); xs = TAILX(sl) if False else None
    def og(P, cutl):
        """Rand der Lichtscheibe: schmale Fuge zum Blech, breite dunkle Fuge an der Trennstelle"""
        c = np.array(P.exterior.coords)[:-1]; on = shapely.distance(LineString(cutl), shapely.points(c)) < 4e-5; k = np.where(on & ~np.roll(on, 1))[0][0]; c, on = np.roll(c, -k, 0), np.roll(on, -k); n = int(np.argmin(on)) if not on.all() else len(c)
        return [(c[:n], ('g', .0026, .0036, .014, 'lampD', 0)), (np.r_[c[n - 1:], c[:1]], ('g', .0016, .0032, .012, 'lampD', 0))]
    patch(out, 'lensR', fend, og(outer, cut), creases=[(FLD['ring'].line(5, 4.98, 5.33, 40, o), 0) for o in (-.0026, .0026)], aniso=1.6, tol=tol, ang=12)
    # innerer Umriss: Lampenkontur in der Klappe, Trennfuge zur Seitenleuchte als Gerade der Klappenkante
    sx = sp(SPLX, .006); li = np.r_[inn[1:-1], sx[::-1]]; Li = Polygon(li).buffer(0); patch(out, 'lensR', tailS, og(Li, sx), creases=[(FLD['tail'].line(2, .40, .6175, 30, o), 0) for o in (-.0026, .0026)], aniso=1.4, tol=tol, ang=12)
    # Rückwand
    for S, P in ((fend, outer), (tailS, Li)): patch(out, 'lampK', S, [(np.array(P.buffer(.001).exterior.coords), 'k')], tol=tol * 5, off=-.026, ang=8)
    # --- äußerer Teil: Rippenfeld, glatte Fläche darüber, dunkle Zone, schräger Balken
    A8, A14, A20 = deep(fend, .008), deep(fend, .013), deep(fend, .020)
    ribs(out, 'tail', A8, (5.0392, 0.8814), (4.9941, 0.9615), (5.0663, 0.8814), (5.1252, 0.9624), 18, .0035, m=4)
    patch(out, 'tail2', deep(fend, .005), [(np.array([(4.9946, 0.9640), (5.1264, 0.9645), (5.1601, 0.9835), (5.0452, 0.9845), (5.0222, 0.9800), (5.0021, 0.9705)]), 'k')], tol=tol * 3, ang=8)
    patch(out, 'lampD', A14, [(np.array([(5.0683, 0.8780), (5.0723, 0.8830), (5.1302, 0.9640), (5.1651, 0.9830), (5.1502, 0.9600), (5.1364, 0.8841), (5.1304, 0.8601), (5.0482, 0.8600), (5.0351, 0.8790)]), 'k')], tol=tol * 4, ang=6)
    patch(out, 'tail3', A14, [(np.array([(5.1484, 0.8931), (5.1654, 0.8931), (5.1772, 0.9500), (5.1602, 0.9560)]), 'k')], tol=tol * 4, ang=6)
    for Q in ([(5.1783, 0.8951), (5.1933, 0.8951), (5.1963, 0.9261), (5.1813, 0.9261)], [(5.2013, 0.8961), (5.2483, 0.8961), (5.2514, 0.9171), (5.2053, 0.9171)], [(5.2603, 0.8971), (5.3022, 0.8977), (5.3043, 0.9182), (5.2644, 0.9176)]): patch(out, 'tail3', A20, [(np.array(Q), 'k')], tol=tol * 4, ang=6)
    w = .0016
    frame4(out, 'tail', A8, [(5.1902, 0.9502), (5.2512, 0.9503), (5.2558, 0.9360), (5.2029, 0.9360)], w); frame4(out, 'tail', A8, [(5.2525, 0.9503), (5.3030, 0.9509), (5.3097, 0.9365), (5.2603, 0.9360)], w)
    # --- innerer Teil (Klappe): Koordinaten (|x|, y)
    B8, B14 = deep(tailS, .008), deep(tailS, .014)
    frame4(out, 'tail', B8, [(0.5770, 0.9524), (0.5310, 0.9523), (0.5248, 0.9373), (0.5709, 0.9374)], w); frame4(out, 'tail', B8, [(0.5296, 0.9523), (0.4877, 0.9519), (0.4818, 0.9374), (0.5238, 0.9373)], w)
    for x0, x1, k in ((0.5718, 0.5379, 9), (0.5279, 0.4888, 10)): ribs(out, 'lampW', B14, (x0, .8980), (x1, .8980), (x0 - .0010, .9210), (x1 - .0015, .9222), k, .0030)
    bar(out, 'lampD', B14, (0.5328, 0.8977), (0.5323, 0.9213), .0095)
    # klare Leiste unten: außen mit acht Feldern, innen spitz auslaufend, heller Strich an der Unterkante
    c0, c1, d0, d1 = (np.array(v) for v in ((5.1409, 0.8806), (5.3274, 0.8842), (5.1310, 0.8617), (5.3309, 0.8648))); L_ = lambda u, v: (c0 + (c1 - c0) * u) * (1 - v) + (d0 + (d1 - d0) * u) * v
    patch(out, 'lampW', A14, [(np.array([L_(0, .06), L_(1, .06), L_(1, .82), L_(0, .82)]), 'k')], tol=tol * 4, ang=6); bar(out, 'silver', A8, L_(0, .95), L_(1, .95), .0022, n=6)
    for i in range(8): patch(out, 'lampK', deep(fend, .0125), [(np.array([L_((i + a) / 8, b) for a, b in ((.36, .30), (.58, .30), (.58, .62), (.36, .62))]), 'k')], tol=1, ang=4)
    for i in range(9): bar(out, 'silver', deep(fend, .0120), L_(i / 8, .08), L_(i / 8, .80), .0014)
    tri = [(0.6009, 0.8848), (0.4772, 0.8872), (0.5277, 0.8682), (0.5583, 0.8643), (0.5988, 0.8638)]; patch(out, 'lampW', B14, [(np.array(tri), 'k')], tol=tol * 4, ang=6); [bar(out, 'silver', deep(tailS, .013), p, q, .0020) for p, q in zip(tri[1:], tri[2:])]
    for x0, y0, y1 in ((0.5885, 0.866, .884), (0.5744, 0.866, .884), (0.5602, 0.866, .884), (0.5460, 0.868, .884)): bar(out, 'silver', deep(tailS, .0128), (x0, y0), (x0 - .001, y1), .0014)
    ln = np.linspace; backing(out, fend, sl, .006, .012, mat='lampD')
