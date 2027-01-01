# Schacht des Nebelscheinwerfers: Blende mit gerundeter Innenkante, Rückwand mit eingesetzter Leuchte, Lippe mit Knick (Linien aus p02, nebellinien.py)
from side import *
from lampr import deep
from scipy.spatial import cKDTree
_nb = {k: np.array(v) for k, v in json.load(open(os.path.join(HERE, 'nebel.json'))).items()}; EYEN = np.array([-4.99, 1.45, -7.94]); TL = .4215
def _pos(q, d):
    X, N = fend(q[:, 0], q[:, 1]); r = nz(X - EYEN); return X + r * (np.broadcast_to(d, len(q)) / np.maximum(-(r * N).sum(1), .3))[:, None]
def _dicht(P, h=.002): P = np.asarray(P)[:, :2]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; u = np.linspace(0, s[-1], max(2, int(s[-1] / h))); return np.c_[np.interp(u, s, P[:, 0]), np.interp(u, s, P[:, 1])]
def nebel(out, tol, bl, wt, glasboden=.085):
    """bl: innere Kante der lackierten Fase, wt: Lackkante unten (beide in Flächenkoordinaten)"""
    from scipy.interpolate import LinearNDInterpolator
    Q = {k: np.array(sp([tuple(p) for p in v], .004)) if k in ('e1', 'e2', 'c', 's2') else v for k, v in _nb.items()}; n = 150; H = .009; D0, D1, DR, DG = .0105, .0165, .0385, .0400
    e1, e2 = resamp(Q['e1'], n, .03), resamp(Q['e2'], n, .03); wt = wt[np.argsort(wt[:, 0])]; aus = bl[bl[:, 0] >= TL]; aus = aus[:np.argmax(aus[:, 1] < .3222) or None]
    # Blende: folgt der Haut, nach innen leicht ansteigend
    ka, ki = cKDTree(_dicht(aus)), cKDTree(_dicht(e1))
    def tiefe(t, y): q = np.stack([np.ravel(t), np.ravel(y)], -1); a, b = ka.query(q)[0], ki.query(q)[0]; return D0 + (D1 - D0) * a / (a + b + 1e-9)
    bd = Surf(lambda t, y: _pos(np.stack([np.ravel(t), np.ravel(y)], -1), tiefe(t, y)), onorm, h=6e-4); ecke = np.interp([.9385, .9300, .9205, .9120], wt[:, 0], wt[:, 1]); unten_ = np.c_[[.9385, .9300, .9205, .9120], ecke + .0004]; ke = e1 + .11 * (e2 - e1)
    patch(out, 'trich', bd, [(np.r_[aus, unten_, _nb['fuss'][::-1], ke[::-1], aus[:1]], 'k')], tol=tol * 1.3, ang=10, aniso=2.)
    # Ecke unten außen: die lackierte Fase läuft in die Lackkante aus
    be = np.array([(.9535, .3130)]); grid(out, 'paint', np.array([[_pos(np.array([p]), d)[0] for p, d in ((be[0], .0), ((.9486, .3146), .0036), ((.9440, .3168), .0052))], [_pos(np.array([p]), d)[0] for p, d in (((.9440, .3260), .0098), (aus[-1], .0105), ((.9385, ecke[0] + .0004), .0100))]]), ref=lambda g: np.broadcast_to(fend(np.array([.945]), np.array([.318]))[1][0], g.shape))
    # gerundete Innenkante, dahinter Wand bis hinter die Rückwand
    u = np.array([0, .2, .4, .58, .74, .87, .96, 1.]); G = [_pos(e1 + (e2 - e1) * v, D1 + H * (1 - np.sqrt(1 - (v * .985) ** 2))) for v in u] + [_pos(e2, DR + .012)]; m = fend(*((e1 + e2) / 2).T)[1]; grid(out, 'trich', np.array(G), sharp=(len(u) - 1,), ref=lambda g: np.broadcast_to(m, g.shape))
    # Rückwand mit Ausschnitt für die Leuchte
    PW = Polygon(np.r_[e2, Q['c'][::-1]]).buffer(0); PW = max(polys(PW), key=lambda p: p.area).buffer(.0045, join_style=2).buffer(0); gl = np.r_[Q['glas'], Q['glas'][:1]]; rw = deep(fend, DR, EYEN)
    patch(out, 'trich', rw, [(np.array(PW.exterior.coords), 'k')], holes=[[(gl, ('g', .0007, .0008, .007, 'lampD', 0))]], tol=tol * 1.6, ang=10)
    patch(out, 'clear', deep(fend, DG, EYEN), [(gl, 'k')], tol=tol * 2, ang=10); gd = _dicht(gl, .006); R = np.array([_pos(gd, DR + .004), _pos(gd, glasboden + .001)]); c0 = R[0].mean(0); grid(out, 'lampD', R, ref=lambda g: c0 - g)
    # Lippe: gerundete Vorderkante, flacher Teil, steilerer Teil bis zum Knick
    a = np.array([(TL, np.interp(TL, wt[:, 0], wt[:, 1]))]); pb = np.r_[a, wt[(wt[:, 0] > TL + .002) & (wt[:, 0] < .9105)]]; m_ = 130; pb, s2, c = (resamp(v, m_, .02) for v in (pb, Q['s2'], Q['c'])); hoch = np.array([0, .0013])
    L_ = [(pb, .0050), (pb + .07 * (s2 - pb), .0068), (pb + .5 * (s2 - pb), .0135), (s2, .0205), (s2 + .5 * (c - s2), .0280), (c - hoch, .0338), (c - .35 * hoch, .0350), (c, .0368), (c - 2.6 * hoch, .050)]
    G = np.array([_pos(q, d) for q, d in L_]); mr = np.array([-.35, .75, -.55]); grid(out, 'trich', G, sharp=(7,), ref=lambda g: np.broadcast_to(mr, g.shape))
    # Ablaufloch in der Lippe
    P = np.concatenate([q for q, _ in L_[:7]]); d = np.concatenate([np.full(m_, v) for _, v in L_[:7]]); fi = LinearNDInterpolator(P, d); lo = Surf(lambda t, y: _pos(np.stack([np.ravel(t), np.ravel(y)], -1), np.nan_to_num(fi(np.ravel(t), np.ravel(y)), nan=.0300)), onorm, h=8e-4); lq = np.r_[_nb['loch'], _nb['loch'][:1]]
    patch(out, 'liner', lo, [(lq, 'k')], tol=tol * 4, ang=5, off=.0007); cn = lq[:-1].mean(0); ga = np.array([lo(*(cn + (lq - cn) * s).T, h_, True) for s, h_ in ((1.0, .0007), (1.10, .0009), (1.30, .0000))]); nr = lo(np.array([cn[0]]), np.array([cn[1]]))[1][0]; grid(out, 'trich', ga, ref=lambda g: np.broadcast_to(nr, g.shape))
    return gl
