from scipy.interpolate import UnivariateSpline
# Außenhaut des Passat aus den Messwerten: Ringfläche (Stoßfänger, Kotflügel, Türen, Seitenteil, Seitenscheiben)
from base import *; from dat import *; from onring import path_td
np.set_printoptions(suppress=True, precision=3, linewidth=170)
def td(P): P = np.atleast_2d(P); t, d = path_td(P[:, 0], P[:, 2]); return t, P[:, 1], d
R['tor'][:, 1] += .0011 * np.interp(td(R['tor'])[0], [4.1, 4.2, 4.6, 4.75], [0, 1, 1, 0])   # Schulterkante über dem Hinterrad (Mittel aus p03, p12, p20)
def rowfn(pts, extra=()):
    """y(t) einer Reihe aus 3D-Punkten und (t,y)-Paaren"""
    q = [np.c_[td(p)[0], td(p)[1]] for p in pts if len(p)] + ([np.array(extra, float)] if len(extra) else []); q = np.concatenate(q); q = q[np.argsort(q[:, 0])]; k = np.r_[True, np.diff(q[:, 0]) > .004]; q = q[k]; return PchipInterpolator(q[:, 0], q[:, 1], extrapolate=False), q
def step(t, a, b, w=.05): return 1 / (1 + np.exp(-(t - a) / w * 4)) * (1 / (1 + np.exp((t - b) / w * 4)))
TT = np.linspace(0, PATH.len, 301); L = PATH.len; zt = lambda z: float(td([[-.914, 0, z]])[0][0])
g = lambda f, t: f(np.clip(t, f.x[0], f.x[-1]))
# ---- Reihen y(t) -----------------------------------------------------------------------------------------------------
rA, _ = rowfn([R['scu'][1:-1]], [(0, .2244), (.20, .2266), (.405, .2293), (.45, .2253), (.50, .2127), (.55, .2071), (.60, .1974), (.65, .1882), (.682, .184), (.7516, .1827), (.85, .1806), (.949, .1777), (1.05, .1769), (1.081, .1798), (4.60, .262), (4.8, .264), (5.0, .27), (5.17, .285), (5.35, .30), (5.6, .312), (L, .318)])
rB, _ = rowfn([R['lipT'][::-1][::3], R['kan'][::3], R['strT'][5::3]], [(1.088, .284)])
rC, _ = rowfn([R['bumpC'][::-1][::2], R['rbE'][11::3]], [(1.3, .61), (1.7, .60), (2.4, .585), (3.0, .585), (3.8, .60), (4.4, .60), (4.9, .592), (5.1, .592), (5.2, .592)])
LK = json.load(open('lampkante.json'))
rD, _ = rowfn([R['g4'][::-1][:-3:3], R['tor'][::2]], [(.68, .578), (.86, .612), (1.033, .652), (1.25, .70)] + [(float(t), float(y)) for t, y, _ in LK[::4]] + [(5.3225, .9771), (5.40, .9745), (L, .97)])
rG, _ = rowfn([R['fog'][8:23]], [(0, .394), (.18, .3935), (.33, .395), (.41, .398), (.98, .42), (1.05, .418), (1.4, .42), (2., .424), (2.6, .4475), (3.03, .4625), (3.4, .479), (3.6, .484), (3.8, .487), (4.1, .49), (4.6, .49), (L, .49)])
hg = R['hoodGap'][2:22]
rE, _ = rowfn([R['hoodF'][::-1][::3], hg[::3], R['belt2'][::3]], [(.53, .712), (.66, .733), (1.80, .924), (1.87, .929), (5.0, 1.075), (5.3, 1.08), (L, 1.08)])
rF, _ = rowfn([], [(0, .86), (.9, .95), (1.3, 1.06), (1.94, 1.17), (2.3, 1.30), (2.7, 1.40), (3.1, 1.435), (3.6, 1.438), (4.2, 1.43), (4.6, 1.42), (4.9, 1.41), (5.3, 1.38), (L, 1.35)])
ROWS = [g(f, TT) for f in (rA, rB, rG, rC, rD, rE, rF)]; und = np.minimum(np.interp(TT, [0, 1.6, 1.9, 3, 4.1, 5, L], [.028, .028, .026, .030, .032, .030, .030]), .45 * (ROWS[4] - ROWS[3])); ROWS.insert(4, ROWS[4] - und); ROWS = np.array(ROWS); SUB = [10, 12, 7, 10, 4, 11, 20]
CREASE = np.array([0 * TT, step(TT, -1, 1.02) + step(TT, 1.80, 3.98, .02) + step(TT, 4.55, 9), step(TT, -1, .98, .05) + .9 * step(TT, 1.95, 3.70, .08), step(TT, -1, 1.05, .1) + step(TT, 5.24, 9, .05), .8 * step(TT, 1.75, 4.95, .08), step(TT, -1, .95, .08) + step(TT, 1.72, 5.40, .06), step(TT, -1, .52, .02) + step(TT, 1.90, 4.42, .02), 0 * TT]).clip(0, 1)
b2 = lambda *q: [(1700 + (x - 484) / 2.6, 380 + y / 2.6) for x, y in q]; b3 = lambda *q: [(40 + (x - 1060) / 2.4, 480 + y / 2.4) for x, y in q]; A8 = lambda *q: [(1060 + x / 2.5, 660 + y / 2.5) for x, y in q]
# Umrisse (Foto, rechte Wagenseite?, Bildpunkte)
SL = json.load(open('silL.json'))
SIL = {'hr03': ('p03', 1, [q for q in SL['p03 Blech'][1] if q[1] < 712][::2] + b2((914, 700), (914, 740), (893, 830), (885, 870))),
       'hl11': ('p11', 0, [(38.9, 654), (40.4, 666), (41.7, 690), (42.9, 706), (43.9, 720), (45.4, 735), (47.2, 750), (49.2, 764), (47, 780), (42.8, 792), (38.4, 804), (34, 815), (30, 826), (26.6, 836), (23.6, 845), (21.9, 855), (21.3, 870), (22.1, 882), (23.1, 894), (25.1, 906)]),
       'hr03l': ('p03', 1, [(1820, 347.2), (1824.5, 349.2), (1829, 351.4), (1833.5, 354.3), (1837, 357), (1839.6, 363), (1840, 380), (1840.2, 400), (1840.6, 415), (1841, 430)]),
       'hl11l': ('p11', 0, [(55, 532.8), (50, 535.6), (45, 538.9), (41, 541.6), (37.4, 545.5), (37.1, 552), (37.2, 565), (37.4, 580), (37.8, 600), (38.3, 620), (39.0, 638)]),
       'hr12l': ('p12', 1, [(1561, 583.5), (1565, 588), (1569, 593), (1572, 597.5), (1573.8, 603), (1574.6, 610), (1575.8, 619.4), (1577.7, 627.5), (1579.2, 635.7), (1581.2, 643.8), (1583.2, 653)]),
       'hr12': ('p12', 1, None), 'hr12u': ('p12', 1, None),
       'vr02': ('p02', 1, b3((1135, 255), (1120, 275), (1112, 310), (1108, 350), (1098, 400), (1090, 440), (1092, 480), (1095, 530), (1103, 580), (1112, 640), (1113, 700), (1120, 755))), 'vl08': ('p08', 0, A8((2045, 392), (2062, 410), (2070, 470), (2080, 520), (2085, 560), (2084, 610), (2070, 690), (2063, 850)))}
def touch_ring(f, name, n=14):
    from tri import ray, C as CAM
    ph, right, L = SIL[name]; L = np.array(L if L else TRC[{'hr12': 'sil12|p12', 'hr12u': 'sil12u|p12'}[name]]); L = L if len(L) <= n else L[np.linspace(3, len(L) - 4, n).astype(int)]; e, d = ray(CAM[ph], L); out = []
    for w in d:
        k0 = np.linalg.norm(np.array([.85 if right else -.85, .7, 2.1 if name[0] == 'h' else -2.]) - e); k = np.linspace(k0 - .9, k0 + .9, 1800); P = e + w * k[:, None]; m = ((P[:, 0] > .3) if right else (P[:, 0] < -.3)) & (np.abs(P[:, 0]) < 1.1) & (np.abs(P[:, 2]) > 1.5) & (np.abs(P[:, 2]) < 2.7) & ((P[:, 2] > 0) == (name[0] == 'h')) & (P[:, 1] > .16)
        if m.sum() < 5: continue
        P = P[m]; t, dd = path_td(P[:, 0], P[:, 2]); g = dd - f.val(t, P[:, 1]); i = np.argmin(g)
        if 0 < i < len(g) - 1: out.append([t[i], P[i, 1], dd[i], g[i]])
    return np.array(out)
TRC = json.load(open('traced.json'))
def ring_c(it=6):
    ex = {}
    for k in range(it):
        f = ring(quiet=k < it - 1, extra=ex); new = {n: touch_ring(f, n) for n in SIL}
        ex = {n: (a if n not in ex or len(ex[n]) != len(a) else np.c_[(a[:, :3] + ex[n][:, :3]) / 2, a[:, 3]]) for n, a in new.items() if len(a)}
        if k in (0, it - 1): [print('  Umriss', n, 'mm', np.round(a[:, 3] * 1000).astype(int).tolist()) for n, a in new.items() if len(a)]
    return f
GOFF = {'A': -.0015, 'B': .003, 'C': -.005}   # absolute Tiefe je Fuge: amtliche Breite 1832 mm, bauchige Seite
# hinten nach oben hin ohne Abzug: Türgriff und Mulde liegen in p02, p03 und p12 übereinstimmend weiter außen
goff = lambda k, y: GOFF[k] if k != 'C' else float(np.interp(y, [.66, .84], [-.0046, -.0002]))
GAPS = {k: [v[0], v[1], [d + goff(k, y) for d, y in zip(v[3], v[0])]] for k, v in json.load(open('gapx.json')).items()}
GRIFF = [(3.8865, .9602, .8544), (3.822, .940, .8655), (3.945, .946, .8610), (3.860, .8755, .8738), (3.915, .8755, .8742), (3.775, .915, .8725), (4.018, .922, .8705)]
KEY = [rB, rG, rC, lambda t: rD(t) - np.interp(t, [1.6, 1.9, 3, 4.1], [.028, .026, .030, .032]), rD, rE]
def prof(f, G, a, sig=.004):
    """Querschnitt bei t=a aus den gemessenen Schnitten A, B, C (Höhen über die Merkmalslinien angeglichen)"""
    kn = lambda t: np.array([float(k(np.clip(t, k.x[0], k.x[-1]) if hasattr(k, 'x') else t)) for k in KEY]); u = np.linspace(.04, 4.9, 46); D = []
    for k in ('AB' if a < 3.05 else 'BC'):
        t, y, x = G[k]; o = np.argsort(y); ya = np.array([np.interp(q, np.arange(6), kn(np.interp(.6, y[o], t[o]) if q < 3 else np.interp(.9, y[o], t[o]))) for q in u]); D.append(np.interp(ya, y[o], gaussian_filter1d(x[o], 6)))
    ya = np.interp(u, np.arange(6), kn(a)); tg = [np.interp(ya, G[k][1][np.argsort(G[k][1])], G[k][0][np.argsort(G[k][1])]) for k in ('AB' if a < 3.05 else 'BC')]
    # Anteil je Höhe (die Fugen laufen schräg) und Wölbung der Tür in der Draufsicht (Pfeilhöhe aus Charakterlinie, Brüstung und Griffen)
    w = np.clip((a - tg[0]) / (tg[1] - tg[0]), 0, 1.15); yc = kn(a)[4]; sg = np.interp(ya, [.36, .5, .65, yc - .03, yc, 1.03], [0, .0025, .0040, .0050, .0060, .0024] if a > 3.05 else [0, .0012, .0020, .0022, .0024, .0018])
    d = D[0] * (1 - w) + D[1] * w + 4 * sg * w * (1 - w); f.pin(np.full(len(u), a), ya, d, sig * (2.5 if a > 3.7 else 1), 'schnitt')
from scipy.ndimage import gaussian_filter1d
def ring(quiet=False, mu=12., extra={}):
    f = FoldField(TT, ROWS, SUB, CREASE); f.bend(mu); f.fair(np.interp(TT, [0, 1.0, 1.35, 1.75, 2.05, 4.25, 4.55, 4.9, 5.1, L], [.002, .002, .05, .5, 60, 60, 1., .05, .002, .002]))
    def pin(P, s, name): t, y, d = td(P); f.pin(t, y, d, s, name)
    G = {k: (np.array(v[1]), np.array(v[0]), np.array(v[2])) for k, v in GAPS.items()}
    a, y, d = td(R['tor']); d = d + PchipInterpolator([1.6, 1.955, 3.05, 4.095, 4.6], [0, -.0015, .003, .0039, 0])(np.clip(a, 1.6, 4.6)); m = (a < 4.13) | (a > 4.80); f.pin(a[m], y[m], d[m], np.where((a > 2.05) & (a < 4.0) & (np.abs(a - 3.05) > .13), .006, .0025)[m], 'tornado')
    # Seitenteil hinten: Rand des Tankdeckels, aus p20 und p24 räumlich bestimmt
    q = np.array(json.load(open('tank.json'))); q = q[1:] if q[0, 1] > 1.01 else q; f.pin(q[:, 0], q[:, 1], q[:, 2], .0022, 'tank')
    b2 = R['belt2'].copy(); b2[:, 0] = np.interp(b2[:, 2], [-.93, -.5, 0, 9], [-.817, -.8215, -.8185, -.8185]) * (b2[:, 2] < 0) + b2[:, 0] * (b2[:, 2] >= 0); pin(b2, .003, 'belt'); pin(R['hoodGap'][R['hoodGap'][:, 2] < -1.07], .002, 'hoodGap'); 
    for k in 'ABC':
        a, y, x = G[k]; m = np.ones(len(a), bool)
        for q in {'A': [(0, .322), (.823, .858)], 'B': [(0, .322), (.344, .357)], 'C': [(0, .384)]}[k]: m &= ~((y > q[0]) & (y < q[1]))
        f.pin(a[m][::14], y[m][::14], gaussian_filter1d(x, 10)[m][::14], .0030, 'gap' + k)
    a, y, x = np.array(GRIFF).T; pin(np.c_[-x, y, a - 2.872], .0012, 'griffH')
    # Querschnitt der Türen zwischen den Fugen: Reihenprofil glatt überblenden
    for a in (2.15, 2.4, 2.65, 2.85, 3.25, 3.45, 3.62, 3.80, 3.95):
        prof(f, G, a)
    rb = R['rbE'][td(R['rbE'])[0] > 5.24]; pin(rb, np.interp(td(rb)[0], [5.24, 5.45, 5.65], [.006, .004, .0015]), 'rbEdge'); pin(R['strT'][6:], .006, 'strT'); pin(R['kan'], .002, 'kante'); pin(R['scu'], .003, 'sillU')
    pin(R['fog'][1:], .003, 'fog'); pin([X[k] for k in ('seamF', 'seamR', 'hlOut', 'hlBot', 'tlOut', 'tlTop', 'tlBot')], .002, 'Punkte'); pin([E[k] for k in ('sensO', 'towUL', 'towLR', 'hlLowOut')], .003, 'Punkte2'); pin([X['hlInTop'], X['hlTip'], X['gapHood']], .003, 'Lampe')
    pin([X['sensI'], E['reflIT'], E['reflO'], [-.510, .484, 2.468]], .002, 'heck')
    # Grundriss vorn (Gesamtlänge) und Kanten vorn
    t, y, d = td(np.array([[-a, .47, z] for a, z in PLAN])); f.pin(t, np.interp(t, [0, 1.1], [.475, .52]), d, .004, 'plan')
    bc = R['bumpC'].copy(); k = np.interp(-bc[:, 0], [0, .45, .7], [.040, .012, 0]); bc[:, 2] += k; pin(bc, .008, 'bumpC')
    g4 = R['g4'][2:].copy(); pin(g4, .006, 'g4'); pin(R['hoodF'], .004, 'hoodF')
    lt = R['lipT'].copy(); lt = lt[lt[:, 0] > -.87]; t, y, d = td(lt); f.pin(t, y, d, .006, 'lipT'); pin([E['lipArchT'], E['lipKink1'], E['wingEnd']], .004, 'lipE'); pin(R['fog'][23:], .02, 'x')
    f.pin(np.linspace(0, 1.05, 12), g(rA, np.linspace(0, 1.05, 12)) + 1e-4, np.interp(np.linspace(0, 1.05, 12), [0, .5, 1.05], [-.050, -.050, -.034]), .008, 'lipB')
    f.pin(np.linspace(4.62, L, 12), g(rA, np.linspace(4.62, L, 12)) + 1e-4, np.interp(np.linspace(4.62, L, 12), [4.6, 5.0, 5.4, L], [-.045, -.045, -.035, -.03]), .008, 'difB')
    # Radläufe: Lage der Kante quer
    for k, zc in (('archF', -1.393), ('archR', 1.393)):
        P, c = F[k]; P = P[c > 1]; pin(P, .004, k)
    # Seitenscheiben und Dachkante
    ct = R['chrTop'].copy(); ct = ct[td(ct)[0] > 2.82]; ct[:, 0] += np.interp(td(ct)[0], [2.8, 3.0, 3.17], [.009, .004, 0]); pin(ct, .002, 'chromO'); pa = np.array(json.load(open('pillar.json'))); f.pin(pa[:, 0], pa[:, 1], pa[:, 2], .002, 'chromA'); tg = R['tgGapU']; pin(tg, .002, 'tgGapU')
    for n, a in extra.items(): f.pin(a[:, 0], a[:, 1], a[:, 2], {'hr03': .0015, 'hl11': .003, 'hr03l': .0015, 'hl11l': .0025, 'hr12l': .002}.get(n, .003), n)
    lk = np.array(LK); f.pin(lk[:, 0], lk[:, 1], lk[:, 2], .003, 'leuchtenkante')
    # Klappenfuge: dieselben Raumpunkte wie auf der Heckklappe
    q = np.array(json.load(open('sym_split.json'))); pin(q * [-1, 1, 1], .0018, 'leuchtenfuge'); S3 = json.load(open('sym3.json')); q = np.array(S3['fuge o'])[1::3, :3]; pin(q * [-1, 1, 1], .0025, 'klappenfuge')
    return f.solve(quiet=quiet, iters=2 if quiet else 3)
if __name__ == '__main__':
    import time; t0 = time.time(); f = ring_c(); print('Zeit', round(time.time() - t0, 1)); pickle.dump(f, open('ring.pkl', 'wb'))
    for nm, z in (('A', -.92), ('B', .16), ('C', 1.0), ('Kotfl', -1.393), ('hinten', 1.6), ('Säule', 1.9)):
        t = zt(z); y = np.r_[np.arange(.2, 1.44, .05)]; d, _, _ = f.val(np.full(len(y), t), y, der=True); print(nm, ' '.join(f'{b:.2f}:{(.916 + a) * 1000:.0f}' for a, b in zip(d, y)))
    for nm, t in (('vorn0', 0), ('vorn.3', .3), ('vorn.5', .5), ('Lampe .7', .7), ('Ecke .9', .9)): y = np.arange(.15, .84, .04); d = f.val(np.full(len(y), t), y); print(nm, ' '.join(f'{b:.2f}:{a * 1000:.0f}' for a, b in zip(d, y)))
    for nm, t in (('heck0', L), ('heck.35', L - .35), ('ecke', 5.3), ('ecke2', 5.0), ('ecke3', 4.8)): y = np.arange(.28, 1.05, .04); d = f.val(np.full(len(y), t), y); print(nm, ' '.join(f'{b:.2f}:{a * 1000:.0f}' for a, b in zip(d, y)))
