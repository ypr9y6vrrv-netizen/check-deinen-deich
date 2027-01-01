# Seite: Türen, Kotflügel, Seitenteil, Schweller, Fensterrahmen, Scheiben, Dach, Haube
from geo import *; from mesh import *; import lines as L
from scipy.interpolate import RegularGridInterpolator, PchipInterpolator
P2 = lambda Q: np.asarray([p[:2] for p in Q], float)
def sdf(line, closed_by, lo, hi, h=.0025):
    """Abstand zur Linie (innen positiv) als glattes Raster"""
    a, b = np.arange(lo[0], hi[0], h), np.arange(lo[1], hi[1], h); Q = np.stack(np.meshgrid(a, b, indexing='ij'), -1).reshape(-1, 2); P = P2(line); A, B = P[:-1], P[1:]; d = np.full(len(Q), 9.)
    for p, q in zip(A, B): u = np.clip(((Q - p) @ (q - p)) / ((q - p) @ (q - p)), 0, 1); d = np.minimum(d, np.linalg.norm(Q - p - u[:, None] * (q - p), axis=1))
    G = np.r_[P, P2(closed_by)]; ins = np.zeros(len(Q), bool)
    for p, q in zip(G, np.roll(G, -1, 0)): c = (p[1] > Q[:, 1]) != (q[1] > Q[:, 1]); ins ^= c & (Q[:, 0] < (q[0] - p[0]) * (Q[:, 1] - p[1]) / (q[1] - p[1] + 1e-15) + p[0])
    return RectBivariateSpline(a, b, np.where(ins, d, -d).reshape(len(a), len(b)), kx=2, ky=2, s=0), (a[0], a[-1], b[0], b[-1])
# Feinform: aus der Schattierung zweier Fotos bestimmte Korrektur der Haut (solve/formlicht.py) und räumlich vermessene Radlaufkanten (solve/radkante2.py)
_fo = np.load(os.path.join(HERE, 'form.npz')); _fK = RectBivariateSpline(_fo['tg'], _fo['yg'], _fo['K'] * 1e-5, kx=3, ky=3, s=0); _kz = np.r_[0, np.cumsum(_fo['kz'])]
BF = sdf(_fo['RV'][::-1, :2], [(1.06, .25), (1.94, .25)], (.94, .25), (2.02, .86)); BR = sdf(_fo['RH'][::-1, :2], [(3.80, .25), (4.75, .25)], (3.70, .25), (4.84, .90))
def _rampe(s, w): return np.where(s <= -w, 0, np.where(s >= w, s, (s + w) ** 2 / (4 * w)))
def _hut(l, kn, J): return np.interp(l, kn, J)
def _korr0(t, y):
    """glatter Anteil + Knickkanten (Neigungssprung J längs der Kante)"""
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); tg, yg = _fo['tg'], _fo['yg']; out = np.zeros(t.shape); m = (t > tg[0]) & (t < tg[-1])
    if not m.any(): return out
    a, b = t[m], y[m]; K = _fK.ev(a, np.clip(b, yg[0], yg[-1])) * np.clip((1.10 - b) / .04, 0, 1) * (lambda u: u * u * (3 - 2 * u))(np.clip((a - tg[0]) / .030, 0, 1))
    from scipy.spatial import cKDTree
    for k, (f, (a0, a1, b0, b1)), R in ((0, BF, _fo['RV']), (1, BR, _fo['RH'])):
        g = np.where((a > a0) & (a < a1) & (b > b0) & (b < b1))[0]
        if not len(g): continue
        s = f.ev(a[g], b[g]); g, s = g[s > -.004], s[s > -.004]
        if not len(g): continue
        P = sp(R[:, :2], .004); lb = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; l = lb[cKDTree(P).query(np.c_[a[g], b[g]], k=1)[1]]; q = slice(_kz[k], _kz[k + 1]); K[g] += _rampe(np.minimum(s, .09), .004) * np.interp(l, _fo['kn'][q], _fo['J'][q])
    q = slice(_kz[2], _kz[3]); kn = _fo['kn'][q]; s = TOR(np.clip(a, 1.7, 4.93)) - b; g = (s > -.0035) & (s < .06) & (a > kn[0]) & (a < kn[-1]); u = np.clip((a[g] - kn[0]) / .07, 0, 1); K[g] += _rampe(s[g], .0035) * np.clip((.06 - s[g]) / .03, 0, 1) * u * u * (3 - 2 * u) * (lambda v: v * v * (3 - 2 * v))(np.clip((kn[-1] - a[g]) / .07, 0, 1)) * np.interp(a[g], kn, _fo['J'][q])
    out[m] = K; return out
_KE, _KA = 5.050, 5.110      # hier endet die Messung; bis zur hinteren Ecke läuft die Korrektur ohne Knick aus
def korr(t, y):
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); K = _korr0(np.minimum(t, _KE), y); m = t > _KE
    if not m.any(): return K
    a, b, h, w = t[m], y[m], .012, _KA - _KE; k0 = K[m]; k1 = np.clip((k0 - _korr0(np.full(a.shape, _KE - h), b)) / h, -.05, .05); u = np.clip((a - _KE) / w, 0, 1); K = np.array(K); K[m] = k0 * (1 - u * u * (3 - 2 * u)) + k1 * w * u * (1 - u) ** 2; return K
_q = FLD['ring'].line(5, 1.7, 4.9, 400, 0); TOR = Fn(np.asarray(_q))      # Charakterlinie
BLf = Fn(L.BL + [(4.55, 1.0660), (4.61, 1.0685)]); KAN, LEI, KNI, SCO, SCU = (Fn(ty(CUR[k])) for k in ('kan', 'lei', 'kni', 'sco', 'scu'))
dfn = lambda k: Fn(np.c_[td(CUR[k])[0], td(CUR[k])[2]])
dLEI, dKNI, dSCO, dSCU_ = (dfn(k) for k in ('lei', 'kni', 'sco', 'scu')); _dS = PchipInterpolator([1.80, 1.87, 2.5, 3.04, 3.6, 3.87, 3.95], np.array([3.6, 3.6, 1.5, 0., 2.5, 5.5, 5.5]) * 1e-3)
dSCU = lambda t: dSCU_(t) + _dS(np.clip(t, 1.80, 3.95)); SPA = .0030       # Schweller: ebene Fläche mit Neigung .535, Oberkante SPA über SCO (an den Fugen A, B, C und beiden Enden aus p02/p03 räumlich bestimmt)
dSPA = lambda t: dSCU(t) + .535 * (SCO(t) + SPA - SCU(t))
_ha, _hr = np.array(L.HKA), np.array(L.HRA); HKY, HKD, HRY, HRD = Fn(_ha[:, :2]), Fn(_ha[:, ::2]), Fn(_hr[:, :2]), Fn(_hr[:, ::2])
def spitze(t, y, w=.0022):
    """Oberseite der Kotflügelspitze zwischen Haube, Scheibe und A-Säule: flache Fläche über einer Kante"""
    k, e = HKY(t), HKD(t); b = np.maximum(HRY(t) - k, .012); u = y - k; g = (HRD(t) - e) / b; r = np.where(u <= -w, 0, np.where(u >= w, u, (u + w) ** 2 / (4 * w))); m = np.clip((t - 1.870) / .012, 0, 1) * np.clip((2.10 - t) / .04, 0, 1); return m * (e * np.exp(-(np.minimum(u, 0) / .030) ** 2) + g * np.minimum(r, b * 1.35))
_lp = json.load(open(os.path.join(HERE, 'lippe.json'))); _un = PchipInterpolator(*np.array(_lp['unten']).T)
def unten(t, y):
    """unterster Streifen des vorderen Stoßfängers (unterhalb der aus der Schattierung bestimmten Form): Umriss aus dem Heckfoto"""
    u = np.clip((.345 - y) / .055, 0, 1); return _un(np.clip(t, .5, 1.12)) * u * u * (3 - 2 * u) * (t < 1.12)
_hgt = np.array([q[:2] for q in L.HGAP if q[0] <= 1.89]); _hgy = PchipInterpolator(_hgt[:, 0], _hgt[:, 1])
def Dfen(t, y, form=1.):
    """Haut ohne Türkanten-Rolle; form=0: ohne die aus der Schattierung bestimmte Feinform"""
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); D = FLD['ring'](t, y) + fold(t, y) + (korr(t, y) * form + unten(t, y) if form else 0.); m = (t > 1.87) & (t < 2.10) & (y > .90) & (y < 1.08)
    if m.any(): D = D.copy(); D[m] += spitze(t[m], y[m])
    o = (t > 1.70) & (t < 1.887) & (y > .86)        # am Bogen der Haubenfuge 4 mm flacher (aus p02, p00 und p23)
    if o.any(): D = D.copy(); q = np.clip((y[o] - _hgy(t[o]) + .045) / .045, 0, 1); D[o] -= .004 * np.interp(t[o], [1.70, 1.76, 1.80, 1.86, 1.887], [0, .5, 1, 1, 0]) * q * q * (3 - 2 * q)
    k = KAN(t); u = np.clip((k - .0012 - y) / .015, 0, 1.4); w = np.clip((t - 1.90) / .03, 0, 1) * np.clip((3.80 - t) / .03, 0, 1); return D - w * .0045 * u ** 1.3
def Dring(t, y):
    """mit nach innen gerollter Oberkante der Türen"""
    b = BLf(t); return Dfen(t, y) - np.clip((4.60 - t) / .15, 0, 1) * .0028 * np.clip((y - (b - .013)) / .013, 0, 1.3) ** 2 * np.clip((b + .06 - y) / .05, 0, 1)
def onorm(t, y): c, n = PATH.at(t); return np.stack([-n[..., 0], 0 * n[..., 0], n[..., 1]], -1)
ring = Surf(lambda t, y: PATH.pos(t, Dring(t, y), y), onorm); fend = Surf(lambda t, y: PATH.pos(t, Dfen(t, y), y), onorm)
# Linien der Front sind auf den Sehstrahlen des vorderen Messfotos vermessen: Ort auf der Haut mit Feinform nachführen
EYEV = np.array([-4.99, 1.45, -7.94])
def um(t, y, n=7):
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); sh = t.shape; t, y = t.ravel().copy(), y.ravel().copy(); g = np.where((t > .80) & (t < 1.45) & (y > .33) & (y < .90))[0]
    if len(g):
        a, b = t[g], y[g]; r = PATH.pos(a, Dfen(a, b, 0.), b) - EYEV; r /= np.linalg.norm(r, axis=1)[:, None]; h = 5e-4; P = lambda a, b: PATH.pos(a, Dfen(a, b), b)
        for _ in range(n):
            X = P(a, b); d = X - EYEV; d -= (d * r).sum(1)[:, None] * r; A = np.stack([(P(a + h, b) - P(a - h, b)) / (2 * h), (P(a, b + h) - P(a, b - h)) / (2 * h), r], -1); s = np.linalg.solve(A, -d[..., None])[:, :2, 0]; s = np.clip(s, -.012, .012) * (.8 if _ < 3 else 1.); a, b = a + s[:, 0], b + s[:, 1]
        t[g], y[g] = a, b
    return t.reshape(sh), y.reshape(sh)
def umL(P, step=.008):
    """Linienzug mit Eckenkennung nachführen (vorher verdichtet)"""
    P = [tuple(p) for p in P]; cuts = [0] + [i for i in range(1, len(P) - 1) if len(P[i]) > 2] + [len(P) - 1]; out = []
    for a, b in zip(cuts, cuts[1:]):
        Q = sp([p[:2] for p in P[a:b + 1]], step); Q = np.stack(um(*np.asarray(Q)[:, :2].T), -1); q = [tuple(v) for v in Q.tolist()]; q[0] = (*q[0][:2], 1) if len(P[a]) > 2 else q[0]; out = q if not out else out[:-1] + q
    if len(P[-1]) > 2: out[-1] = (*out[-1][:2], 1)
    return out
_orig = {k: getattr(L, k) for k in ('LAMP_O', 'SEAMF')}; L.LAMP_O, L.SEAMF = umL(L.LAMP_O, .010), umL(L.SEAMF, .010)
_ug = np.arange(.790, 1.170, .003), np.arange(.585, .775, .003); _uG = np.meshgrid(*_ug, indexing='ij'); _uD = [RectBivariateSpline(*_ug, q - g, kx=3, ky=3, s=0) for q, g in zip(um(*_uG), _uG)]
def umS(t, y):
    """um() aus einer vorab berechneten Tafel"""
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); m = np.clip((t - .795) / .010, 0, 1); a, b = np.clip(t, _ug[0][0], _ug[0][-1]), np.clip(y, _ug[1][0], _ug[1][-1]); return t + _uD[0].ev(a, b) * m, y + _uD[1].ev(a, b) * m
fendU = Surf(lambda t, y: (lambda a, b: PATH.pos(a, Dfen(a, b), b))(*umS(t, y)), lambda t, y: onorm(umS(t, y)[0], y), h=2e-4)      # Haut in den Koordinaten des Messfotos
# Griffmulden in den Türen (Lage aus p02 und p03 gemittelt)
HND = [(2.7735, 3.0200), (3.7695, 4.0200)]      # Griff vorn / hinten: Anfang und Ende (t)
REC = [(2.8950, .8700), (3.8865, .9172)]        # Mitte der Mulden
def recO(i, r=1., n=64): th = np.linspace(0, 2 * np.pi, n + 1); c, s = np.cos(th), np.sin(th); e = 2 / 2.3; x = .0675 * r * np.sign(c) * np.abs(c) ** e; return np.c_[REC[i][0] + x, REC[i][1] + x * .030 + .0433 * r * np.sign(s) * np.abs(s) ** e]
def recess(out, i):
    R = []
    for r, d in ((1.03, .0016), (1.004, .0), (.992, .0001), (.972, .0010), (.950, .0030), (.925, .0062), (.88, .0104), (.80, .0148), (.68, .0184), (.52, .0208), (.34, .0222), (.16, .0228), (.0, .0230)): q = recO(i, max(r, 1e-4)); R.append(ring(q[:, 0], q[:, 1], -d, True))
    grid(out, 'paint', np.array(R), ref=lambda g: np.broadcast_to(onorm(np.array([REC[i][0]]), np.array([REC[i][1]]))[0], g.shape))
# Leiste und Schweller: stückweise gerade Querschnitte mit gerundeten Kanten
def _stufen(y, K):
    s = [(b[1] - a[1]) / (b[0] - a[0]) for a, b in zip(K, K[1:])]; D = K[0][1] + s[0] * (y - K[0][0])
    for (yk, _, w), s0, s1 in zip(K[1:-1], s, s[1:]): u = y - yk; D = D + (s1 - s0) * np.where(u <= -w, 0, np.where(u >= w, u, (u + w) ** 2 / (4 * w)))
    return D
def Dlow(t, y, st=0.):
    """Schweller und Leiste unter den Türen: ebene Schwellerfläche, Leistenunterseite, Knick KNI, schmale Fase bis zur Nut; st = Überstand der Leiste am vorderen Ende"""
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); return _stufen(y, [(SCU(t), dSCU(t), 0), (SCO(t) + SPA, dSPA(t) + st * np.interp(t, [1.86, 2.1], [.0035, 0]), .008), (KNI(t), dKNI(t), .0019), (LEI(t) - .0040, dLEI(t) + .0021, .0014), (LEI(t) + .0070, dLEI(t) - .0050, .0)])
low = Surf(lambda t, y: PATH.pos(t, Dlow(t, y), y), onorm); leiste = Surf(lambda t, y: PATH.pos(t, Dlow(t, y, 1.), y), onorm)
_fu = json.load(open(os.path.join(HERE, 'fugen.json')))      # Türfugen, aus zwei Fotos räumlich bestimmt (solve/fugen3d.py)
def _fuge(alt, neu):
    alt, neu = np.asarray(alt, float)[:, :2], np.array(neu); lo, hi = neu[:, 1].min(), neu[:, 1].max(); return np.r_[alt[alt[:, 1] < lo - .004], neu, alt[alt[:, 1] > hi + .004]]
GA, GB, GC = (_fuge(CUR['gap' + k], _fu[k]) for k in 'ABC')
rng = lambda G, a, b: [tuple(p) for p in G if a < p[1] < b]
line = lambda f, a, b, n=60, off=0.: np.c_[np.linspace(a, b, n), f(np.linspace(a, b, n)) + off]
rows = lambda k, a, b, w, n=90: [(FLD['ring'].line(k, a, b, n, o), 0) for o in ((-w, 0, w) if w else (0,))]
TANK = [(4.4395,1.0079), (4.4308,1.012), (4.4193,1.0138), (4.3985,1.0145), (4.3586,1.0135), (4.3184,1.0119), (4.2904,1.01), (4.2712,1.0065), (4.2553,1.0003), (4.2389,0.9894), (4.2236,0.9773), (4.2095,0.9643), (4.1997,0.953), (4.1953,0.9458), (4.1942,0.9415), (4.1937,0.9328), (4.1922,0.9203), (4.1911,0.9083), (4.194,0.8973), (4.1957,0.8832), (4.1988,0.874), (4.2054,0.8677), (4.2172,0.8638), (4.2369,0.8626), (4.2731,0.8635), (4.3144,0.865), (4.3438,0.8664), (4.3658,0.8685), (4.3841,0.873), (4.3979,0.8794), (4.4105,0.8897), (4.4233,0.9039), (4.4368,0.9205), (4.4479,0.9299), (4.452,0.9401), (4.4534,0.9522), (4.451,0.9618), (4.4498,0.9734), (4.4487,0.9878), (4.4469,0.9981)]
NUT = lambda t: LEI(t) + np.interp(t, [2.05, 3.04, 3.66], [.0058, .0066, .0070])      # Mitte der Nut zwischen Türunterkante und Leiste (p02 und p03, nutkante.py)
E1 = lambda t: LEI(t) + np.interp(t, [2.05, 3.04, 3.66], [.0096, .0108, .0119])      # untere Kante von Kotflügel und Türen; darunter eine schräge Lackfläche bis an die Leiste (p02, p03)
def unterseite(out, a, b, n):
    t = np.linspace(a, b, n); yo, yu = E1(t), NUT(t) - .0009; D0, D1 = Dfen(t, yo + .0003), Dlow(t, NUT(t) - .0026, 1.) + .0006; P = [PATH.pos(t, D0 - .0002, yo + .0005), PATH.pos(t, Dfen(t, yo) - .0003, yo - .0003), PATH.pos(t, D1, yu), PATH.pos(t, D1 - .0012, yu - .0004), PATH.pos(t, D1 - .016, yu + .002)]
    R = lambda g: onorm(t, 0 * t)[None] + [0, -.8, 0]; grid(out, 'paint', np.array(P[1:3]), ref=R); grid(out, 'dark', np.array(P[2:]), sharp=(1,), ref=R)
UMF = lambda q: np.interp(q[:, 1], [.42, .565, .605], [.0085, .0085, .0022])      # Tiefe des lackierten Umschlags am vorderen Radlauf (p02, p03)
def side(out, q=1., A=6., ang=8, As=16.):
    tol = 2.8e-4 * q; pk = dict(aniso=A, tol=tol, ang=ang); gr = NUT; nu = ('g', .0040, .0025, .010, 'paint', 0)      # Mitte der Nut unter der Türkante; Türunterkante mit 4 mm Rundung
    _g = rng(GA, .35, .925); ga = sp(_g[:-10:4] + _g[-10::2] + [(1.9742, .9285)], .006); ga = ga[np.argsort(ga[:, 1])]; gal = sp(L.GA_LOW, .004); _g = rng(GB, .34, .992); gb = sp(_g[:-12:3] + _g[-12::2] + [(3.0905, BLf(3.0905) - .001)], .006); gb = gb[np.argsort(gb[:, 1])]; gcl = sp(L.GC_LOW, .004); gc = sp(rng(GC, .39, 1.04)[::3] + [(4.1095, BLf(4.1095) - .001)], .006); gc = gc[np.argsort(gc[:, 1])]
    cut = lambda P, y0, y1: np.array([p for p in P if y0 < p[1] < y1])
    be = sp(L.CO, .01); n = nz(np.c_[-np.gradient(be[:, 1]), np.gradient(be[:, 0])]); bodyT = be + n * .0068; bodyT = bodyT[bodyT[:, 0] > 2.0448]    # Blechkante über dem Chrom
    # --- Kotflügel vorn
    k0 = E1(1.9597); arF = sp(L.ARF, .006); lam = sp(L.LAMP_O, .004); i0 = np.argmin(np.hypot(*(lam - (.852, .7425)).T)); i1 = np.argmin(np.hypot(*(lam - np.array(L.SEAMF[0][:2])).T)); hg = sp(L.HGAP, .008); aps = sp(L.APS, .004); fr = np.r_[[aps[-1]], [(2.0418, .9965)], (be + n * .0068)[(be[:, 0] < 2.048)][::-1], [(1.9742, .9285)]]
    _af = np.r_[[(1.8556, E1(1.8556))], arF[1:]]; _ia = np.argmax(_af[:, 1] >= .4212)      # lackierter Umschlag nur oberhalb von 0,42 m, darunter reicht die schwarze Radhausschale bis an die Kante (p02)
    top = np.r_[ga[::-1], cut(gal, k0, .352)]; _kt = np.linspace(1.882, 2.045, 40); _ih = np.argmin(np.hypot(*(hg - (1.9070, .9946)).T))
    patch(out, 'paint', fend, [(hg[:_ih + 1], 'g'), (hg[_ih:], ('g', .0015, -.0030)), (aps, 'g'), (fr, 'g'), (top, 'g'), (line(E1, 1.9598, 1.8556, 12), 'k'), (_af[:_ia + 1], ('g', .0008, 0., .030, 'liner', 0)), (_af[_ia:], ('g', .0025, 0., UMF, 'paint', 0)), (sp(L.SEAMF[::-1], .01), 'g'), (np.r_[lam[i0:i1 + 1][::-1]], ('m', .0011, .0026))], creases=rows(5, 1.62, 1.97, .0026) + rows(1, 1.93, 1.96, 0) + [(np.c_[_kt, HKY(_kt) + o], 0) for o in (-.0022, .0022)] + [(LineString(sp(L.BANDF, .008)).offset_curve(o).coords, 0) for o in (-.0042, 0., .0042)], **{**pk, 'aniso': 1.7})
    # --- Türen
    dt = lambda a, b, n=40: line(BLf, a, b, n, -.0016)
    patch(out, 'paint', ring, [(top[::-1], 'g'), (dt(1.9742, 3.0905), ('g', .0015, .0015)), (gb[::-1][gb[::-1][:, 1] > E1(3.04)], 'g'), (line(E1, 3.0387, 1.9598, 30), 'k')], holes=[[(recO(0), 'k')]], creases=rows(5, 1.96, 3.06, .0026) + rows(1, 1.95, 3.045, .0012) + [(line(BLf, 1.97, 3.06, 40, -.0135), 0)], **pk)
    c1 = cut(gcl, gr(3.7218), .3880); gcu = np.r_[c1[::-1], gc]; gcu = gcu[np.argsort(gcu[:, 1])]
    patch(out, 'paint', ring, [(gb[gb[:, 1] > E1(3.04)], 'g'), (dt(3.0905, 4.1095), ('g', .0015, .0015)), (gcu[gcu[:, 1] > E1(3.7218)][::-1], 'g'), (line(E1, 3.7218, 3.0387, 20), 'k')], holes=[[(recO(1), 'k')]], creases=rows(5, 3.03, 4.13, .0026) + rows(1, 3.03, 3.75, .0012) + [(line(BLf, 3.06, 4.13, 40, -.0135), 0)], **pk)
    recess(out, 0); recess(out, 1); unterseite(out, 1.8575, 1.9576, 8); unterseite(out, 1.9620, 3.0365, 40); unterseite(out, 3.0409, 3.7196, 28)
    # --- Seitenteil hinten
    cor = sp(L.COR, .006); n2 = nz(np.c_[-np.gradient(cor[:, 1]), np.gradient(cor[:, 0])]); rear = cor + n2 * .0058; tgu = ty(CUR['tgGapU']); tgu = tgu[np.argsort(tgu[:, 1])]; tl = sp(L.TL_O, .005); j0, j1, j2 = (np.argmin(np.hypot(*(tl - p).T)) for p in ((4.967, .9615), (5.1775, .999), (5.045, .848)))
    lamp = np.r_[tl[j0:j1 + 1][::-1], tl[j2:][::-1][:-1] if False else np.zeros((0, 2)), tl[j2:][::-1]]; arR = sp(L.ARR, .006); tg = tgu[(tgu[:, 1] > .9995) & (tgu[:, 1] < 1.352)]
    J = sp([(4.30, 1.3712), (4.40, 1.3655), (4.50, 1.3585), (4.62, 1.3525), (4.75, 1.3495), (4.8605, 1.3492)], .02)
    ow = np.r_[dt(4.1095, 4.46, 14), rear[::-1][:-1]]; k = np.argmin(np.abs(rear[:, 0] - 4.50)); ow = np.r_[dt(4.1095, 4.46, 14), rear[k:][::-1]]
    # Umriss der Tankklappe (nur rechts), aus p20 und p24 räumlich gemessen; echte Fuge
    fq = [(gcu, 'g'), (ow, ('g', .0015, .0015)), (np.r_[[ow[-1]], J[J[:, 0] > ow[-1][0] + .01]], 'k'), (tg[::-1], 'g'), (lamp, 'g'), (sp(L.SEAMR[::-1], .008), 'g'), (arR[::-1], ('g', .0025, 0., .0016, 'paint', 0)), (line(gr, 3.8777, 3.7218, 10), nu)]; fc = rows(5, 4.10, 4.96, .0026) + rows(1, 3.715, 3.875, .0012) + [(LineString(sp(L.BANDR, .008)).offset_curve(o).coords, 0) for o in (-.0042, 0., .0042)]; fl = sp(TANK + TANK[:1], .005)
    patch(out, 'paint', ring, fq, creases=fc, side='C', **{**pk, 'aniso': 1.7})
    patch(out, 'paint', ring, fq, holes=[[(fl, ('g', .0013, .0030))]], creases=fc, side='R', **{**pk, 'aniso': 1.7}); patch(out, 'paint', ring, [(fl, ('g', .0013, .0030))], creases=rows(5, 4.18, 4.46, .0026), side='R', **{**pk, 'aniso': 1.7})
    # --- Leiste an Kotflügel und Türen, Schweller mit Seitenteil
    tp = lambda a, b, n=30: line(NUT, a, b, n); ht = ('g', .0014, .0025, .018, 'paint', 0); bt = lambda a, b, n=30: line(SCO, a, b, n, .0052); st = lambda t: SCO(t) + .0030; hk = ('g', .0014, .0030); hl = ('g', .0014, .002); lk = dict(aniso=As, tol=tol, r=.0014, gap=.003, ang=ang)      # Spalt zwischen Türleiste und Schweller: 5 mm sichtbar (p02, p03)
    cr = lambda a, b: [(line(KNI, a, b, 40, o), 0) for o in (-.0019, 0, .0019)] + [(line(LEI, a, b, 40, o), 0) for o in (-.0054, -.0026)]
    gl, gm = cut(gal, SCO(1.989) + .0054, NUT(1.959) - .0001), cut(sp(L.GB_LOW, .004), SCO(3.0438) + .0054, NUT(3.039) - .0001); gq = cut(gcl, 0, NUT(3.7207) - .0001)
    nq = nz(np.c_[-np.gradient(gq[:, 1]), np.gradient(gq[:, 0])]); nq *= np.where(nq @ [-.6, .8] < 0, -1, 1)[:, None]; wq = np.clip((.345 - gq[:, 1]) / .02, 0, 1)[:, None]; gt, gs = gq + nq * wq * .0010, gq - nq * wq * .0012
    vo = sp([(1.8636, SCO(1.8636) + .0052), (1.8632, .2519), (1.8620, .2588), (1.8610, .2656), (1.8600, .2725), (1.8598, .2792), (1.8587, .2861), (1.8579, .2929), (1.8583, .2995), (1.8597, .3048), (1.8600, NUT(1.86))], .005); fl_ = ('g', .002, 0., .03, 'liner', 0)
    patch(out, 'paint', leiste, [(tp(1.8600, 1.9593, 8), ht), (gl, hk), (bt(1.9893, 1.8636, 8), hl), (vo, fl_)], creases=cr(1.85, 2.0), **lk)
    patch(out, 'paint', leiste, [(gl[::-1], hk), (tp(1.9593, 3.0390), ht), (gm[::-1] if gm[0, 1] < gm[-1, 1] else gm, hk), (bt(3.0438, 1.9893), hl)], creases=cr(1.95, 3.048), **lk)
    patch(out, 'paint', leiste, [(gm if gm[0, 1] < gm[-1, 1] else gm[::-1], hk), (tp(3.0390, 3.7207, 24), ht), (gt, hk), (bt(3.6400, 3.0438, 24), hl)], creases=cr(3.03, 3.73), **lk)
    ae = [(3.8750, NUT(3.875)), (3.8757, .3625), (3.8741, .3537), (3.8724, .3450), (3.8711, .3363), (3.8711, .3276), (3.8712, .3187), (3.8711, .3101), (3.8711, .2927), (3.8708, .2761), (3.8700, .2620), (3.8685, .2520), (3.8665, SCU(3.866) + .0008)]
    va = [(1.8675, SCU(1.8675) + .0008), (1.8675, .2209), (1.8664, .2297), (1.8655, .2356), (1.8643, .2417), (1.8640, st(1.864))]
    patch(out, 'paint', low, [(line(st, 1.8640, 3.6400, 44), ('g', .0022, .001)), (gs[::-1], hk), (tp(3.7207, 3.8750, 6), ('g', .0014, .0025, .018, 'dark', 0)), (sp(ae, .006), fl_), (line(SCU, 3.8665, 1.8675, 40, .0008), ('g', .004, 0., .03, 'paint', 0)), (sp(va, .006), fl_)], creases=cr(3.63, 3.875), **lk)
    return dict(bodyT=bodyT, J=J, be=be)
