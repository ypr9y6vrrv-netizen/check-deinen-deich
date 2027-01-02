# LED-Hauptscheinwerfer: Lichtscheibe, Blende, Tagfahrlicht mit Zähnen, drei Reflektorkammern, Chromlinie, Blinker
from front import *
from shapely.geometry import box
dp2 = lambda d, S=None: deep(S or fendU, d, EYE2)      # Linien der Leuchte sind in Koordinaten des Messfotos angegeben
import json as _json, os as _os
SCH = _json.load(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'schein.json')))      # Umrisse aus dem Messfoto (scheinbild.py)
DRLO = Fn([(.523, .6938), (.55, .6969), (.70, .7114), (.80, .7224), (.90, .7309), (1.0, .7386), (1.10, .7454), (1.120, .7448)]); DRLU = Fn([(.523, .6890), (.55, .6918), (.70, .7054), (.80, .7165), (.90, .7258), (1.0, .7343), (1.10, .7420), (1.120, .7442)])
TEETH = [[(.5740, .6922), (.6460, .6990), (.6400, .6914), (.5800, .6867)], [(.7210, .7062), (.7910, .7140), (.7845, .7071), (.7270, .7020)], [(.8610, .7208), (.9420, .7282), (.9350, .7190), (.8695, .7148)]]
W1 = [(.5380, .6882), (.70, .7042), (.80, .7150), (.90, .7245), (1.0, .7325), (1.0360, .7350), (.9985, .6612), (.90, .6512), (.80, .6424), (.70, .6320), (.6080, .6212), (.5180, .6560)]
W2 = [(.6150, .6130), (.70, .6240), (.80, .6345), (.90, .6440), (1.0, .6530), (1.0120, .6490), (.9850, .6320), (.95, .6205), (.895, .6130), (.80, .6015), (.70, .5895), (.6830, .5862)]
CL = Fn([(.592, .6158), (.595, .6165), (.70, .6285), (.80, .6391), (.90, .6480), (1.0, .6574), (1.0260, .6592)])
_re = [tuple(v) for v in SCH['re']]; W1 = W1[:5] + [_re[1], _re[2], _re[3]] + W1[6:]      # Öffnung reicht rechts bis an die dunkle Endkammer
def quadp(out, mat, S, Q, tol=1.5e-3, off=0., side='B'): patch(out, mat, S, [(np.array([*Q, Q[0]], float), 'k')], tol=tol, ang=5, off=off, side=side)
def rim(out, mat, W, d0, d1, w=0.):
    """Wand am Rand einer Öffnung von Tiefe d0 bis d1"""
    P = np.array([*W, W[0]], float); P = resamp(P, max(24, len(W) * 3), .02); A, B = dp2(d0)(*P.T, 0., True), dp2(d1)(*P.T, 0., True); c = A.mean(0); n = nz(np.cross(np.gradient(A, axis=0), B - A)); grid(out, mat, np.array([A, B]), ref=lambda g: c - g)
def lampf(out, q=1.):
    tol = 3e-4 * q; O = sp(L.LAMP_O, .005); PO = Polygon(O).buffer(0); led, mir = 'led', 'mirror'
    patch(out, 'lens', fend, [(O, ('m', .0008, .0026, .014, 'lampD', 0))], creases=rows(5, .545, 1.04, .0026), tol=tol * 1.6, ang=12, aniso=1.5, simp=4e-4)
    # Rahmen: schwarze Blende mit zwei Öffnungen, Wände, Rückwand
    w1, w2 = Polygon(W1), Polygon(W2); bz = PO.buffer(-.0012); patch(out, 'lampB', dp2(.0150), [(np.array(bz.exterior.coords), 'k')], [[(np.array([*W1, W1[0]]), 'k')], [(np.array([*W2, W2[0]]), 'k')]], tol=1e-3, ang=8, ntol=7, simp=6e-4); rim(out, 'lampD', O, .004, .017)
    rim(out, 'lampG', W1, .015, .072); rim(out, 'lampD', W2, .015, .060); patch(out, 'lampG', dp2(.072), [(np.array(w1.buffer(.004).exterior.coords), 'k')], tol=3e-3, ang=5, ntol=9); patch(out, 'lampD', dp2(.060), [(np.array(w2.buffer(.003).exterior.coords), 'k')], tol=2e-3, ang=5)
    # Tagfahrlicht mit drei Zähnen
    x = np.r_[ln(.523, 1.09, 40), ln(1.10, 1.1195, 4)]; A, B = np.c_[x, DRLO(x)], np.c_[x, DRLU(x)]; R = []
    for w, d in ((0, .0125), (.06, .0100), (.35, .0088), (.65, .0088), (.94, .0100), (1, .0125)): Q = A + (B - A) * w; R.append(dp2(d)(Q[:, 0], Q[:, 1], 0., True))
    grid(out, led, np.array(R), sharp=(1, 4), ref=lambda g: onorm(np.broadcast_to(x, g.shape[:2]), 0 * g[..., 0]))
    fl = lambda mat, d, P, t_=1.5e-3: flaeche(out, mat, dp2(d), P, t_, 5); st = lambda mat, d, P, w: linie(out, mat, dp2(d), P, w); mi = lambda P, a, b: [tuple(np.array(P[a]) * (1 - v) + np.array(P[b]) * v) for v in (.52,)][0]
    for k_, Q in enumerate(SCH['zahn']): m0, m1 = mi(Q, 0, 3), mi(Q, 1, 2); fl('comb', .0128, [Q[0], Q[1], m1, m0]); fl(led, .0125, [m0, m1, Q[2], Q[3]])
    # vordere Winkellinie, Facetten links
    st('white', .0190, SCH['winkel'], .0022); st('white', .0190, rs(SCH['winkel2'], 4), .0021); st('silver', .0190, SCH['winkel3'], .0016); st('silver', .0200, rs(SCH['winkel4'], 4), .0011)
    fl('lampG', .0300, SCH['p4']); fl('comb', .0400, SCH['p1']); fl('comb', .0420, SCH['p2']); fl('lampK2', .0520, SCH['p3']); fl('comb', .0505, SCH['p3h'])
    # drei Reflektorkammern: gerippte Platte, glatter Spiegel mit gebogenem Rand, Glas, dunkler schräger Steg
    for n_ in '123': fl('lampG', .0440, SCH['f' + n_]); schale(out, mir, dp2(.0425), SCH['l' + n_], SCH['r' + n_], .020, EYE2, 12, 7)
    for k_, d_ in (('z1', .0405), ('z2', .0405), ('z3', .0405)): [st('lampK2', d_, rs(Q, 6), .0009) for Q in SCH[k_]]
    for Q in SCH['d1']: fl('lampK2', .0400, Q)
    fl('comb', .0380, SCH['g1']); st('silver', .0375, rs([SCH['g1'][0], SCH['g1'][1]], 2), .0010); st('silver', .0375, rs([SCH['g1'][1], SCH['g1'][3]], 4), .0009); fl('lampS', .0300, SCH['s1'])
    fl('comb', .0380, SCH['g2']); fl('lampS', .0385, SCH['h2']); fl('comb', .0378, SCH['t2']); fl('lampS', .0300, SCH['s2'])
    fl('comb', .0380, SCH['g3']); [fl('lampS', .0385, Q) for Q in SCH['h3']]
    fl('lampS', .0290, SCH['re']); fl('lampK2', .0285, SCH['rei']); [st('comb', .0280, rs(SCH[k_], 5), .0010) for k_ in ('rel1', 'rel2', 'rel3')]
    # Chromlinie
    x = ln(.592, 1.0258, 34); c = CL(x); h = np.interp(x, [.592, .600, 1.018, 1.0258], [.0004, .0027, .0025, .0004]); R = [dp2(d)(x, c + h * k, 0., True) for k, d in ((-1, .0150), (-.8, .0112), (0, .0100), (.8, .0112), (1, .0150))]; grid(out, 'chrome', np.array(R), sharp=(1, 3), ref=lambda g: onorm(np.broadcast_to(x, g.shape[:2]), 0 * g[..., 0]))
    # Blinker: Wabenfeld, zwei Prismenfelder, Lampe mit Fassung, dunkle Stege, Prismenkante
    quadp(out, 'lampK2', dp2(.0500), [(.6400, .6140), (.8100, .6330), (.8000, .5990), (.6850, .5865)]); quadp(out, 'lampG', dp2(.0420), [(.7990, .6300), (1.0050, .6500), (.9700, .6290), (.7990, .6010)])
    bW = np.array(SCH['bW']); rippenfeld(out, 'comb', dp2(.0380), bW[[0, 4, 3]], bW[[1, 2, 2]], 8, .0012, ((0, 0), (.5, 1), (.62, 0))); rippenfeld(out, 'silver', dp2(.0345), SCH['bV1'][0], SCH['bV1'][1], 12, .0018); rippenfeld(out, 'silver', dp2(.0345), SCH['bV2'][0], SCH['bV2'][1], 16, .0016)
    fl('lampK2', .0365, SCH['bR']); rippenfeld(out, 'silver', dp2(.0355), SCH['bP'][:2], SCH['bP'][:1:-1], 20, .0012); [st('silver', .0340, rs([SCH['bR'][a], SCH['bR'][b]], 3), .0010) for a, b in ((0, 1), (1, 2), (2, 3), (3, 0))]
    fl('amber', .0300, SCH['bAm']); fl('lampD', .0306, SCH['bFa'])
    for Q in (SCH['bSt'], [(.8569, .6365), (.8706, .6380), (.8928, .6198), (.8793, .6176)], [(.9312, .6430), (.9397, .6440), (.9540, .6287), (.9449, .6254)]): fl('lampD', .0320, Q)
    b0 = np.array([SCH['bPr'][0], *SCH['bPr'][1:], (.9515, .6303)])
    for p, q_ in zip(b0, b0[1:]):
        m = max(3, int(np.hypot(*(q_ - p)) / .0042)); [bar(out, 'lampW', dp2(.0240), p + (q_ - p) * (i + .18) / m, p + (q_ - p) * (i + .82) / m, .0022) for i in range(m)]
