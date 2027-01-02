# Rückleuchten: Lichtscheibe, Rippenfeld, Umrissrahmen, Rückfahrlicht, klare Leiste
from rear import *
import json as _json, os as _os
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
# Lichtscheibe: ohne den Blechknick der Stoßfängerecke, Kante auf den Verlauf im Messfoto gelegt
_sk = _json.load(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'rueck.json'))); _ka, _ki = np.array(_sk['kante']), np.array(_sk['ikante']); _ki = _ki[np.argsort(_ki[:, 0])]
_kl5, _kl2 = FLD['ring'].bq[5], FLD['tail'].bq[2]; KY = lambda t: np.interp(t, _ka[:, 0], _ka[:, 1]); KYI = lambda x: np.interp(x, _ki[:, 0], _ki[:, 1])
def _warp(y, yn, ya):
    """yn = neue, ya = alte Lage der Kante: stetig gestauchte Höhe"""
    o = np.where(y >= yn, yn + .018, yn - .018); u = np.clip((y - o) / (yn - o), 0, 1); return y + (ya - yn) * u * u * (3 - 2 * u)
def _DL(t, y): t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); yw = _warp(y, KY(t), _kl5(t)); return Dfen(t, yw) - fold(t, yw)
linsA = Surf(lambda t, y: PATH.pos(t, _DL(t, y), y), onorm)
def _pi(x, y): x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); ax = np.abs(x); P = tailS.pos(x, _warp(y, KYI(ax), _kl2(ax))); P = np.array(P); P[..., 1] = y; return P
linsI = Surf(_pi, tailS.ref)
RP = ((0, 0), (.20, .9), (.55, 1), (.86, .55), (1, 0))
def rs(P, n): P = np.asarray(P, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; q = np.linspace(0, L[-1], n); return np.c_[np.interp(q, L, P[:, 0]), np.interp(q, L, P[:, 1])]
def flaeche(out, mat, S, P, tol=1.5e-3, a=6): P = np.asarray(P, float); patch(out, mat, S, [(np.r_[P, P[:1]], 'k')], tol=tol, ang=a)
def linie(out, mat, S, P, w):
    """gleichmäßig breiter Strich entlang eines Linienzugs"""
    P = np.asarray(P, float); t = nz(np.gradient(P, axis=0)); o = np.c_[-t[:, 1], t[:, 0]] * w / 2; m = S(*P.T)[1]; grid(out, mat, np.array([S(*(P + o).T, 0., True), S(*(P - o).T, 0., True)]), 'B', ref=lambda g: np.broadcast_to(m, g.shape))
def rippenfeld(out, mat, S, A, B, n, amp, prof=RP, m=3):
    """Rippen zwischen zwei gekrümmten Rändern A und B; die Rippen laufen von A nach B"""
    hi = lambda P, u: np.array([np.interp(u, np.linspace(0, 1, len(P)), P[:, 0]), np.interp(u, np.linspace(0, 1, len(P)), P[:, 1])]); A, B = rs(A, 60), rs(B, 60)
    for i in range(n):
        G = []
        for w, h in prof: u = (i + .06 + w * .88) / n; X, N = S(*np.linspace(hi(A, u), hi(B, u), m).T); G.append(X + N * amp * h)
        grid(out, mat, np.array(G), 'B', ref=lambda g: np.broadcast_to(N, g.shape))
def schale(out, mat, S, A, B, tiefe, eye, nu=12, nv=8, form=.6):
    """glatter Spiegel zwischen linkem Rand A und rechtem Rand B (jeweils von oben nach unten), in der Mitte tiefer"""
    A, B = rs(A, nv + 1), rs(B, nv + 1); U = np.linspace(0, 1, nu + 1); G = []
    for k in range(nv + 1): q = A[k] + (B[k] - A[k]) * U[:, None]; X = S(*q.T, 0., True); v = k / nv; G.append(X + nz(X - eye) * (tiefe * np.sin(np.pi * U) ** form * (1 - .6 * (2 * v - 1) ** 2))[:, None])
    m = S(*((A[nv // 2] + B[nv // 2]) / 2)[:, None])[1][0]; grid(out, mat, np.array(G), 'B', ref=lambda g: np.broadcast_to(m, g.shape))
# Rückwand: gerade Verlängerung der Hauptfläche, damit sie sich unter der Lichtkante nicht faltet
def _gerade(f, a, y): d0, d1 = f(a, np.full(np.shape(a), .872)), f(a, np.full(np.shape(a), .935)); return np.minimum(d0 + (d1 - d0) * (y - .872) / .063 - .026, f(a, y) - .010)
_ba = lambda a, b: np.broadcast_arrays(np.asarray(a, float), np.asarray(b, float))
wandA = Surf(lambda t, y: (lambda t, y: PATH.pos(t, _gerade(lambda a, b: Dfen(a, b) - fold(a, b), t, y), y))(*_ba(t, y)), onorm)
def _wi(x, y):
    x, y = _ba(x, y); P = np.array(tailS.pos(x, y)); P[..., 2] = _gerade(lambda a, b: tailS.pos(a, b)[..., 2], x, y); return P
wandI = Surf(_wi, tailS.ref)
def lampr(out, q=1.):
    tol = 3.2e-4 * q; tl = sp(L.TL_O, .006); T = Polygon(tl).buffer(0); sl = sp(SPL, .008); a, b = sl[0] - (sl[1] - sl[0]) * 3, sl[-1] + (sl[-1] - sl[-2]) * 3; cut = np.r_[[a], sl, [b]]
    # äußerer Teil auf der Seitenfläche, innerer Teil auf der Heckklappe
    big = lambda s: Polygon(np.r_[cut, [(5.35 + s, .75), (5.30 + s, 1.05)]]).buffer(0); outer = max(polys(T.intersection(big(-.6))), key=lambda p: p.area); inn = np.array(sp(LAMP_I, .006)); xs = TAILX(sl) if False else None
    def og(P, cutl):
        """Rand der Lichtscheibe: schmale Fuge zum Blech, breite dunkle Fuge an der Trennstelle"""
        c = np.array(P.exterior.coords)[:-1]; on = shapely.distance(LineString(cutl), shapely.points(c)) < 4e-5; k = np.where(on & ~np.roll(on, 1))[0][0]; c, on = np.roll(c, -k, 0), np.roll(on, -k); n = int(np.argmin(on)) if not on.all() else len(c)
        return [(c[:n], ('g', .0026, .0036, .014, 'lampD', 0)), (np.r_[c[n - 1:], c[:1]], ('g', .0016, .0032, .012, 'lampD', 0))]
    kt = np.linspace(4.955, 5.345, 130); patch(out, 'lensR', linsA, og(outer, cut), creases=[(np.c_[kt, KY(kt) + o], 0) for o in (-.0030, -.0011, .0011, .0030)], aniso=1.3, tol=tol * .3, ang=14, ntol=.9, simp=8e-5, hmin=.0012)
    # innerer Umriss: Lampenkontur in der Klappe, Trennfuge zur Seitenleuchte als Gerade der Klappenkante
    sx = sp(SPLX, .006); li = np.r_[inn[1:-1], sx[::-1]]; Li = Polygon(li).buffer(0); kx = np.linspace(.384, .62, 70); patch(out, 'lensR', linsI, og(Li, sx), creases=[(np.c_[kx, KYI(kx) + o], 0) for o in (-.0026, -.0010, .0010, .0026)], aniso=1.3, tol=tol * .3, ang=14, ntol=.9, simp=8e-5, hmin=.0012)
    # Rückwand
    for S, P, m_ in ((wandA, outer, 'lampK'), (wandI, Li, 'lampKi')): patch(out, m_, S, [(np.array(P.buffer(.001).exterior.coords), 'k')], tol=tol * 5, ang=8)
    # --- Innenleben: alle Umrisse aus dem Messfoto (rueckbild.py), nach Tiefe gestaffelt
    R = {k: (np.array(v) if k not in ('rahmen', 'irahmen', 'linien', 'felder', 'ifeld') else [np.array(q) for q in v]) for k, v in _json.load(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'rueck.json'))).items()}
    fl = lambda mat, S, d, P, tl=4, a=6: flaeche(out, mat, deep(S, d), P, tol * tl, a); strich = lambda mat, S, d, P, w: linie(out, mat, deep(S, d), P, w); rippen = lambda mat, S, d, A, B, n, amp, prof=RP: rippenfeld(out, mat, deep(S, d), A, B, n, amp, prof)
    # außen: Glut hinter dem Rippenfeld, 24 Rippen, helle Fläche darüber, schwarze Zone mit Lichtkante
    fl('lampKd', fend, .0235, R['nacht']); fl('tail3', fend, .0125, np.r_[R['ribL'], R['ribR'][::-1]]); rippen('tail', fend, .0085, R['ribL'], R['ribR'], 24, .0026); fl('tail2', fend, .005, R['hell']); fl('tail3', fend, .0118, R['glut']); fl('lampD', fend, .0135, R['schwarz']); strich('lampK2', fend, .0130, R['bogen'], .0011)
    # Winkel und gerippte Blöcke
    fl('lampK', fend, .0165, R['bar1']); strich('tail3', fend, .0160, R['bar1u'], .0022)
    for k, d, n, m_ in (('bar2', .0185, 9, 'lampK'), ('block3', .0190, 5, 'tail3'), ('block4', .0190, 5, 'tail3')): Q = R[k]; fl('lampK', fend, d + .0022, Q); rippen(m_, fend, d, Q[[0, 3]], Q[[1, 2]], n, .0016)
    for Q in R['rahmen'][:2]: [strich('tail', fend, .008, rs(np.array([a_, b_]), 2), .0017) for a_, b_ in zip(Q, np.roll(Q, -1, 0))]
    strich('tail3', fend, .0078, R['rahmen'][2], .0012)
    # klare Leiste: sechs Felder mit Leuchtdiode, heller Strich unten und rechts
    F_ = R['felder']
    for A_, B_ in zip(F_[:-1], F_[1:]):
        q = lambda u, v: (A_[0] * (1 - u) + B_[0] * u) * (1 - v) + (A_[1] * (1 - u) + B_[1] * u) * v; fl('lampG', fend, .0150, [q(.02, .03), q(.46, .03), q(.40, .93), q(.02, .93)], 40, 4); fl('lampW2', fend, .0143, [q(.46, .03), q(.985, .03), q(.985, .93), q(.40, .93)], 40, 4); [strich('lampK2', fend, .0138, [q(u, .10), q(u - .01, .88)], .0009) for u in (.03, .20, .72, .90)]
    au = R['auge'] - R['auge'].mean(0)
    for c_ in R['augen']: fl('white', fend, .0128, c_ + au, 99, 4); strich('lampK2', fend, .0124, np.array([c_ - [.0036, 0], c_ + [.0036, 0]]), .0007)
    strich('white', fend, .0080, rs(R['weiss'], 8), .0024); strich('white', fend, .0080, R['weissr'], .0018); strich('lampW2', fend, .0080, rs(R['rosa'], 6), .0008)
    fl('tail3', fend, .0120, R['ecke']); strich('tail', fend, .0080, R['eckl'], .0015); strich('tail', fend, .0110, R['ecks'], .0009)
    # Klappenteil: Rahmen, Rückfahrlicht als ein Block mit grauer Mitte, feine Querlinien, spitz auslaufende klare Leiste
    for Q in R['irahmen']: [strich('tail', tailS, .008, rs(np.array([a_, b_]), 2), .0017) for a_, b_ in zip(Q, np.roll(Q, -1, 0))]
    for k, n in (('rf1', 17), ('rf2', 18)):
        Q = R[k]; fl('lampG', tailS, .0158, Q, 40, 4); D_ = deep(tailS, .0138)
        for i in range(n):
            G = []
            for w, h in ((0, 0), (.42, 1), (.84, 0)): u = (i + w) / n; a_, b_ = Q[0] + (Q[1] - Q[0]) * u, Q[3] + (Q[2] - Q[3]) * u; X, N = D_(*np.array([a_, b_]).T); G.append(X + N * .0016 * h)
            grid(out, 'lampW', np.array(G), 'B', sharp=(1,), ref=lambda g: np.broadcast_to(N, g.shape))
    fl('lampK2', tailS, .0140, R['rfm'], 40, 4); fl('lampG', tailS, .0135, R['rfmh'], 40, 4); fl('lampW2', tailS, .0140, R['rfr'], 40, 4); strich('tail', tailS, .0130, R['rfl'], .0010)
    for Q in R['linien']: strich('lampK', tailS, .0200, rs(Q, 3), .0011)
    strich('lampK', tailS, .0195, R['senk'], .0011); strich('lampK', tailS, .0195, R['teil'], .0008)
    fl('lampG', tailS, .0150, R['istreif']); [strich('lampK2', tailS, .0143, Q, .0016) for Q in R['ifeld']]; [fl('white', tailS, .0135, c_ + au * [-1, 1], 99, 4) for c_ in R['iaugen']]; fl('white', tailS, .0125, R['iweiss']); strich('white', tailS, .0120, rs(R['ioben'], 6), .0014)
    ln = np.linspace; backing(out, fend, sl, .006, .012, mat='lampD')
