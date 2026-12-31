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
SPL = [(5.3025, .9966), (5.3110, .9905), (5.3205, .9795), (5.3340, .9160), (5.3475, .8521)]
def lampr(out, q=1.):
    tol = 3.2e-4 * q; tl = sp(L.TL_O, .006); T = Polygon(tl).buffer(0); sl = sp(SPL, .008); a, b = sl[0] - (sl[1] - sl[0]) * 3, sl[-1] + (sl[-1] - sl[-2]) * 3; cut = np.r_[[a], sl, [b]]
    # äußerer Teil auf der Seitenfläche, innerer Teil auf der Heckklappe
    big = lambda s: Polygon(np.r_[cut, [(5.35 + s, .75), (5.30 + s, 1.05)]]).buffer(0); outer = max(polys(T.intersection(big(-.6))), key=lambda p: p.area); inn = np.array(sp(LAMP_I, .006)); xs = TAILX(sl) if False else None
    og = lambda P: [(np.array(P.exterior.coords), ('g', .0016, .0032, .012, 'lampD', 0))]
    patch(out, 'lensR', fend, og(outer), creases=[(FLD['ring'].line(5, 4.98, 5.33, 40, o), 0) for o in (-.0026, .0026)], aniso=1.6, tol=tol, ang=12)
    # innerer Umriss: Lampenkontur in der Klappe, Trennfuge zur Seitenleuchte als Gerade der Klappenkante
    li = np.r_[[(.6120, .9966)], inn[1:-1], [(.6072, .8515)]]; Li = Polygon(li).buffer(0); patch(out, 'lensR', tailS, og(Li), aniso=1.4, tol=tol, ang=12)
    # Rückwand
    for S, P in ((fend, outer), (tailS, Li)): patch(out, 'lampK', S, [(np.array(P.buffer(.001).exterior.coords), 'k')], tol=tol * 5, off=-.026, ang=8)
    # --- äußerer Teil: Rippenfeld, glatte Fläche darüber, dunkle Zone, schräger Balken
    A8, A14, A20 = deep(fend, .008), deep(fend, .013), deep(fend, .020)
    ribs(out, 'tail', A8, (5.039, .8814), (4.994, .9615), (5.066, .8814), (5.125, .9624), 18, .0035, m=4)
    patch(out, 'tail2', deep(fend, .005), [(np.array([(4.9945, .9640), (5.1262, .9645), (5.1600, .9835), (5.0450, .9845), (5.0220, .9800), (5.0020, .9705)]), 'k')], tol=tol * 3, ang=8)
    patch(out, 'lampD', A14, [(np.array([(5.0680, .8780), (5.0720, .8830), (5.1300, .9640), (5.1650, .9830), (5.1500, .9600), (5.1360, .8840), (5.1300, .8600), (5.0480, .8600), (5.0350, .8790)]), 'k')], tol=tol * 4, ang=6)
    patch(out, 'tail3', A14, [(np.array([(5.1480, .8930), (5.1650, .8930), (5.1770, .9500), (5.1600, .9560)]), 'k')], tol=tol * 4, ang=6)
    for Q in ([(5.1780, .8950), (5.1930, .8950), (5.1960, .9260), (5.1810, .9260)], [(5.2010, .8960), (5.2480, .8960), (5.2510, .9170), (5.2050, .9170)], [(5.2600, .8970), (5.3020, .8975), (5.3040, .9180), (5.2640, .9175)]): patch(out, 'tail3', A20, [(np.array(Q), 'k')], tol=tol * 4, ang=6)
    w = .0016
    frame4(out, 'tail', A8, [(5.1900, .9502), (5.2508, .9502), (5.2553, .9359), (5.2026, .9359)], w); frame4(out, 'tail', A8, [(5.2521, .9502), (5.3025, .9506), (5.3093, .9362), (5.2598, .9359)], w)
    # --- innerer Teil (Klappe): Koordinaten (|x|, y)
    B8, B14 = deep(tailS, .008), deep(tailS, .014)
    frame4(out, 'tail', B8, [(.5775, .9525), (.5325, .9525), (.5265, .9375), (.5720, .9375)], w); frame4(out, 'tail', B8, [(.5310, .9525), (.4885, .9520), (.4830, .9375), (.5255, .9375)], w)
    for x0, x1, k in ((.5735, .5400, 9), (.5300, .4910, 10)): ribs(out, 'lampW', B14, (x0, .8980), (x1, .8980), (x0 - .0010, .9210), (x1 - .0015, .9222), k, .0030)
    bar(out, 'lampD', B14, (.5350, .8980), (.5342, .9215), .0095)
    # klare Leiste unten: außen mit acht Feldern, innen spitz auslaufend, heller Strich an der Unterkante
    c0, c1, d0, d1 = (np.array(v) for v in ((5.1405, .8805), (5.3273, .8841), (5.1306, .8616), (5.3309, .8648))); L_ = lambda u, v: (c0 + (c1 - c0) * u) * (1 - v) + (d0 + (d1 - d0) * u) * v
    patch(out, 'lampW', A14, [(np.array([L_(0, .06), L_(1, .06), L_(1, .82), L_(0, .82)]), 'k')], tol=tol * 4, ang=6); bar(out, 'silver', A8, L_(0, .95), L_(1, .95), .0022, n=6)
    for i in range(8): patch(out, 'lampK', deep(fend, .0125), [(np.array([L_((i + a) / 8, b) for a, b in ((.36, .30), (.58, .30), (.58, .62), (.36, .62))]), 'k')], tol=1, ang=4)
    for i in range(9): bar(out, 'silver', deep(fend, .0120), L_(i / 8, .08), L_(i / 8, .80), .0014)
    tri = [(.6025, .8850), (.4800, .8875), (.5300, .8685), (.5600, .8645), (.6000, .8640)]; patch(out, 'lampW', B14, [(np.array(tri), 'k')], tol=tol * 4, ang=6); [bar(out, 'silver', deep(tailS, .013), p, q, .0020) for p, q in zip(tri[1:], tri[2:])]
    for x0, y0, y1 in ((.590, .866, .884), (.576, .866, .884), (.562, .866, .884), (.548, .868, .884)): bar(out, 'silver', deep(tailS, .0128), (x0, y0), (x0 - .001, y1), .0014)
    ln = np.linspace; backing(out, fend, sl, .006, .012, mat='lampD')
