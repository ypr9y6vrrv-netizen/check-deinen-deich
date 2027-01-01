# Seite: Türen, Kotflügel, Seitenteil, Schweller, Fensterrahmen, Scheiben, Dach, Haube
from geo import *; from mesh import *; import lines as L
from scipy.interpolate import RegularGridInterpolator
P2 = lambda Q: np.asarray([p[:2] for p in Q], float)
def sdf(line, closed_by, lo, hi, h=.0025):
    """Abstand zur Linie (innen positiv) als glattes Raster"""
    a, b = np.arange(lo[0], hi[0], h), np.arange(lo[1], hi[1], h); Q = np.stack(np.meshgrid(a, b, indexing='ij'), -1).reshape(-1, 2); P = P2(line); A, B = P[:-1], P[1:]; d = np.full(len(Q), 9.)
    for p, q in zip(A, B): u = np.clip(((Q - p) @ (q - p)) / ((q - p) @ (q - p)), 0, 1); d = np.minimum(d, np.linalg.norm(Q - p - u[:, None] * (q - p), axis=1))
    G = np.r_[P, P2(closed_by)]; ins = np.zeros(len(Q), bool)
    for p, q in zip(G, np.roll(G, -1, 0)): c = (p[1] > Q[:, 1]) != (q[1] > Q[:, 1]); ins ^= c & (Q[:, 0] < (q[0] - p[0]) * (Q[:, 1] - p[1]) / (q[1] - p[1] + 1e-15) + p[0])
    return RectBivariateSpline(a, b, np.where(ins, d, -d).reshape(len(a), len(b)), kx=2, ky=2, s=0), (a[0], a[-1], b[0], b[-1])
BF = sdf(sp(L.BANDF, .01), [(1.94, .30), (1.05, .30)], (.98, .27), (2.02, .86)); BR = sdf(sp(L.BANDR, .01), [(4.72, .30), (3.775, .30)], (3.70, .27), (4.82, .88))
def band(t, y, h=.0013, w=.007):
    out = np.zeros(np.shape(t))
    for f, (a0, a1, b0, b1) in (BF, BR):
        m = (t > a0) & (t < a1) & (y > b0) & (y < b1)
        if m.any(): s = f.ev(t[m], y[m]); u = np.clip((s + w / 2) / w, 0, 1); k = 3 * u ** 2 - 2 * u ** 3; edge = np.clip(np.minimum.reduce([(t[m] - a0), (a1 - t[m]), (b1 - y[m])]) / .04, 0, 1); out[m] += h * k * edge - h * (1 - k) * np.exp(np.minimum(s, 0) / .04) * edge
    return out
BLf = Fn(L.BL + [(4.55, 1.0660), (4.61, 1.0685)]); KAN, LEI, KNI, SCO, SCU = (Fn(ty(CUR[k])) for k in ('kan', 'lei', 'kni', 'sco', 'scu'))
dfn = lambda k: Fn(np.c_[td(CUR[k])[0], td(CUR[k])[2]])
dLEI, dKNI, dSCO, dSCU = (dfn(k) for k in ('lei', 'kni', 'sco', 'scu'))
_ha, _hr = np.array(L.HKA), np.array(L.HRA); HKY, HKD, HRY, HRD = Fn(_ha[:, :2]), Fn(_ha[:, ::2]), Fn(_hr[:, :2]), Fn(_hr[:, ::2])
def spitze(t, y, w=.0022):
    """Oberseite der Kotflügelspitze zwischen Haube, Scheibe und A-Säule: flache Fläche über einer Kante"""
    k, e = HKY(t), HKD(t); b = np.maximum(HRY(t) - k, .012); u = y - k; g = (HRD(t) - e) / b; r = np.where(u <= -w, 0, np.where(u >= w, u, (u + w) ** 2 / (4 * w))); m = np.clip((t - 1.870) / .012, 0, 1) * np.clip((2.10 - t) / .04, 0, 1); return m * (e * np.exp(-(np.minimum(u, 0) / .030) ** 2) + g * np.minimum(r, b * 1.35))
from scipy.interpolate import PchipInterpolator
_hgt = np.array([q[:2] for q in L.HGAP if q[0] <= 1.89]); _hgy = PchipInterpolator(_hgt[:, 0], _hgt[:, 1])
def Dfen(t, y):
    """Haut ohne Türkanten-Rolle"""
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); D = FLD['ring'](t, y) + fold(t, y) + band(t, y); m = (t > 1.87) & (t < 2.10) & (y > .90) & (y < 1.08)
    if m.any(): D = D.copy(); D[m] += spitze(t[m], y[m])
    o = (t > 1.70) & (t < 1.887) & (y > .86)        # am Bogen der Haubenfuge 4 mm flacher (aus p02, p00 und p23)
    if o.any(): D = D.copy(); q = np.clip((y[o] - _hgy(t[o]) + .045) / .045, 0, 1); D[o] -= .004 * np.interp(t[o], [1.70, 1.76, 1.80, 1.86, 1.887], [0, .5, 1, 1, 0]) * q * q * (3 - 2 * q)
    k = KAN(t); u = np.clip((k - .0012 - y) / .015, 0, 1.4); w = np.clip((t - 1.90) / .03, 0, 1) * np.clip((3.80 - t) / .03, 0, 1); return D - w * .0045 * u ** 1.3
def Dring(t, y):
    """mit nach innen gerollter Oberkante der Türen"""
    b = BLf(t); return Dfen(t, y) - np.clip((4.60 - t) / .15, 0, 1) * .0028 * np.clip((y - (b - .013)) / .013, 0, 1.3) ** 2 * np.clip((b + .06 - y) / .05, 0, 1)
def onorm(t, y): c, n = PATH.at(t); return np.stack([-n[..., 0], 0 * n[..., 0], n[..., 1]], -1)
ring = Surf(lambda t, y: PATH.pos(t, Dring(t, y), y), onorm); fend = Surf(lambda t, y: PATH.pos(t, Dfen(t, y), y), onorm)
# Griffmulden in den Türen (Lage aus p02 und p03 gemittelt)
_q = FLD['ring'].line(5, 1.7, 4.9, 400, 0); TOR = Fn(np.asarray(_q))      # Charakterlinie
HND = [(2.7735, 3.0200), (3.7695, 4.0200)]      # Griff vorn / hinten: Anfang und Ende (t)
REC = [(2.8950, .8700), (3.8865, .9172)]        # Mitte der Mulden
def recO(i, r=1., n=64): th = np.linspace(0, 2 * np.pi, n + 1); c, s = np.cos(th), np.sin(th); e = 2 / 2.3; x = .0675 * r * np.sign(c) * np.abs(c) ** e; return np.c_[REC[i][0] + x, REC[i][1] + x * .030 + .0433 * r * np.sign(s) * np.abs(s) ** e]
def recess(out, i):
    R = []
    for r, d in ((1.03, .0016), (1.004, .0), (.992, .0001), (.972, .0010), (.950, .0030), (.925, .0062), (.88, .0104), (.80, .0148), (.68, .0184), (.52, .0208), (.34, .0222), (.16, .0228), (.0, .0230)): q = recO(i, max(r, 1e-4)); R.append(ring(q[:, 0], q[:, 1], -d, True))
    grid(out, 'paint', np.array(R), ref=lambda g: np.broadcast_to(onorm(np.array([REC[i][0]]), np.array([REC[i][1]]))[0], g.shape))
# Leiste und Schweller: stückweise gerade Querschnitte mit gerundeten Kanten
def Dlow(t, y):
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); K = [(SCU(t), dSCU(t), 0), (SCO(t) + .001, dSCO(t), .004), (KNI(t), dKNI(t), .0019), (LEI(t) - .0052, dLEI(t), .0016), (LEI(t) + .0048, dLEI(t) - .0095, .0)]
    s = [(b[1] - a[1]) / (b[0] - a[0]) for a, b in zip(K, K[1:])]; D = K[0][1] + s[0] * (y - K[0][0])
    for (yk, _, w), s0, s1 in zip(K[1:-1], s, s[1:]): u = y - yk; D = D + (s1 - s0) * np.where(u <= -w, 0, np.where(u >= w, u, (u + w) ** 2 / (4 * w)))
    return D
low = Surf(lambda t, y: PATH.pos(t, Dlow(t, y), y), onorm)
GA, GB, GC = (CUR[k] for k in ('gapA', 'gapB', 'gapC'))
rng = lambda G, a, b: [tuple(p) for p in G if a < p[1] < b]
line = lambda f, a, b, n=60, off=0.: np.c_[np.linspace(a, b, n), f(np.linspace(a, b, n)) + off]
rows = lambda k, a, b, w, n=90: [(FLD['ring'].line(k, a, b, n, o), 0) for o in ((-w, 0, w) if w else (0,))]
TANK = [(4.4395,1.0079), (4.4308,1.012), (4.4193,1.0138), (4.3985,1.0145), (4.3586,1.0135), (4.3184,1.0119), (4.2904,1.01), (4.2712,1.0065), (4.2553,1.0003), (4.2389,0.9894), (4.2236,0.9773), (4.2095,0.9643), (4.1997,0.953), (4.1953,0.9458), (4.1942,0.9415), (4.1937,0.9328), (4.1922,0.9203), (4.1911,0.9083), (4.194,0.8973), (4.1957,0.8832), (4.1988,0.874), (4.2054,0.8677), (4.2172,0.8638), (4.2369,0.8626), (4.2731,0.8635), (4.3144,0.865), (4.3438,0.8664), (4.3658,0.8685), (4.3841,0.873), (4.3979,0.8794), (4.4105,0.8897), (4.4233,0.9039), (4.4368,0.9205), (4.4479,0.9299), (4.452,0.9401), (4.4534,0.9522), (4.451,0.9618), (4.4498,0.9734), (4.4487,0.9878), (4.4469,0.9981)]
def side(out, q=1., A=6., ang=8, As=16.):
    tol = 2.8e-4 * q; pk = dict(aniso=A, tol=tol, ang=ang); gr = lambda t: LEI(t) + .0062      # Grund der Nut unter der Türkante
    ga = sp(rng(GA, .35, .925)[::4] + [(1.9695, .9285)], .01); ga = ga[np.argsort(ga[:, 1])]; gal = sp(L.GA_LOW, .004); gb = np.array(rng(GB, .29, .999))[::3]; gb = np.r_[gb, [(3.0612, BLf(3.0612) - .001)]]; gcl = sp(L.GC_LOW, .004); gc = np.array(rng(GC, .39, 1.04))[::3]; gc = np.r_[gc, [(4.1245, BLf(4.1245) - .001)]]
    cut = lambda P, y0, y1: np.array([p for p in P if y0 < p[1] < y1])
    be = sp(L.CO, .01); n = nz(np.c_[-np.gradient(be[:, 1]), np.gradient(be[:, 0])]); bodyT = be + n * .0068; bodyT = bodyT[bodyT[:, 0] > 2.0448]    # Blechkante über dem Chrom
    # --- Kotflügel vorn
    k0 = gr(1.9555); arF = sp(L.ARF, .006); lam = sp(L.LAMP_O, .004); i0 = np.argmin(np.hypot(*(lam - (.852, .7425)).T)); i1 = np.argmin(np.hypot(*(lam - (1.036, .6535)).T)); hg = sp(L.HGAP, .008); aps = sp(L.APS, .004); fr = np.r_[[aps[-1]], [(2.0418, .9965)], (be + n * .0068)[(be[:, 0] < 2.048)][::-1], [(1.9695, .9285)]]
    top = np.r_[ga[::-1], cut(gal, k0, .352)]; _kt = np.linspace(1.882, 2.045, 40); _ih = np.argmin(np.hypot(*(hg - (1.9070, .9946)).T))
    patch(out, 'paint', fend, [(hg[:_ih + 1], 'g'), (hg[_ih:], ('g', .0015, -.0030)), (aps, 'g'), (fr, 'g'), (top, 'g'), (line(gr, 1.9555, 1.8580, 12), ('g', .002, .002)), (np.r_[[(1.8580, gr(1.858))], arF[1:]], ('g', .003, 0., .022, 'paint', 0)), (sp(L.SEAMF[::-1], .01), 'g'), (np.r_[lam[i0:i1 + 1][::-1]], 'g')], creases=rows(5, 1.62, 1.97, .0026) + rows(1, 1.93, 1.96, 0) + [(np.c_[_kt, HKY(_kt) + o], 0) for o in (-.0022, .0022)] + [(LineString(sp(L.BANDF, .008)).offset_curve(o).coords, 0) for o in (-.0035, .0035)], **{**pk, 'aniso': 1.7})
    # --- Türen
    dt = lambda a, b, n=40: line(BLf, a, b, n, -.0016)
    patch(out, 'paint', ring, [(top[::-1], 'g'), (dt(1.9695, 3.0612), ('g', .0015, .0015)), (gb[::-1][gb[::-1][:, 1] > gr(3.04)], 'g'), (line(gr, 3.0405, 1.9555, 30), ('g', .002, .002))], holes=[[(recO(0), 'k')]], creases=rows(5, 1.96, 3.06, .0026) + rows(1, 1.95, 3.045, .0012) + [(line(BLf, 1.97, 3.06, 40, -.0135), 0)], **pk)
    c1 = cut(gcl, gr(3.716), .3865); gcu = np.r_[c1[::-1], gc]; gcu = gcu[np.argsort(gcu[:, 1])]
    patch(out, 'paint', ring, [(gb[gb[:, 1] > gr(3.04)], 'g'), (dt(3.0612, 4.1245), ('g', .0015, .0015)), (gcu[::-1], 'g'), (line(gr, 3.715, 3.0405, 20), ('g', .002, .002))], holes=[[(recO(1), 'k')]], creases=rows(5, 3.03, 4.13, .0026) + rows(1, 3.03, 3.75, .0012) + [(line(BLf, 3.06, 4.13, 40, -.0135), 0)], **pk)
    recess(out, 0); recess(out, 1)
    # --- Seitenteil hinten
    cor = sp(L.COR, .006); n2 = nz(np.c_[-np.gradient(cor[:, 1]), np.gradient(cor[:, 0])]); rear = cor + n2 * .0058; tgu = ty(CUR['tgGapU']); tgu = tgu[np.argsort(tgu[:, 1])]; tl = sp(L.TL_O, .005); j0, j1, j2 = (np.argmin(np.hypot(*(tl - p).T)) for p in ((4.967, .9615), (5.1775, .999), (5.045, .848)))
    lamp = np.r_[tl[j0:j1 + 1][::-1], tl[j2:][::-1][:-1] if False else np.zeros((0, 2)), tl[j2:][::-1]]; arR = sp(L.ARR, .006); tg = tgu[(tgu[:, 1] > .9995) & (tgu[:, 1] < 1.352)]
    J = sp([(4.30, 1.3712), (4.40, 1.3655), (4.50, 1.3585), (4.62, 1.3525), (4.75, 1.3495), (4.8605, 1.3492)], .02)
    ow = np.r_[dt(4.1245, 4.46, 14), rear[::-1][:-1]]; k = np.argmin(np.abs(rear[:, 0] - 4.50)); ow = np.r_[dt(4.1245, 4.46, 14), rear[k:][::-1]]
    # Umriss der Tankklappe (nur rechts), aus p20 und p24 räumlich gemessen; echte Fuge
    fq = [(gcu, 'g'), (ow, ('g', .0015, .0015)), (np.r_[[ow[-1]], J[J[:, 0] > ow[-1][0] + .01]], 'k'), (tg[::-1], 'g'), (lamp, 'g'), (sp(L.SEAMR[::-1], .008), 'g'), (arR[::-1], ('g', .003, 0., .022, 'paint', 0)), (line(gr, 3.8777, 3.716, 10), ('g', .002, .002))]; fc = rows(5, 4.10, 4.96, .0026) + rows(1, 3.715, 3.78, .0012) + [(LineString(sp(L.BANDR, .008)).offset_curve(o).coords, 0) for o in (-.0035, .0035)]; fl = sp(TANK + TANK[:1], .005)
    patch(out, 'paint', ring, fq, creases=fc, side='C', **{**pk, 'aniso': 1.7})
    patch(out, 'paint', ring, fq, holes=[[(fl, ('g', .0013, .0030))]], creases=fc, side='R', **{**pk, 'aniso': 1.7}); patch(out, 'paint', ring, [(fl, ('g', .0013, .0030))], creases=rows(5, 4.18, 4.46, .0026), side='R', **{**pk, 'aniso': 1.7})
    # --- Leiste an Kotflügel und Türen, Schweller mit Seitenteil
    tp = lambda a, b, n=30: line(LEI, a, b, n, .0040); bt = lambda a, b, n=30: line(SCO, a, b, n); hk = ('g', .0014, .0030); hl = ('g', .0014, .002); gl = cut(gal, 0, LEI(1.956) + .0042); lk = dict(aniso=As, tol=tol, r=.0014, gap=.003, ang=ang)
    cr = lambda a, b: [(line(KNI, a, b, 40, o), 0) for o in (-.0019, 0, .0019)] + [(line(LEI, a, b, 40, o), 0) for o in (-.0068, -.0036)]
    patch(out, 'paint', low, [(tp(1.858, 1.9555, 8), hl), (gl, hk), (bt(1.9985, 1.885, 8), hl), (sp([(1.885, .2508), (1.8845, .262), (1.8800, .2775), (1.8720, .2930), (1.858, .3095)], .005), ('g', .002, 0., .02, 'paint', 0))], creases=cr(1.85, 2.0), **lk)
    patch(out, 'paint', low, [(gl[::-1], hk), (tp(1.9555, 3.0405), hl), (np.array([(3.0405, LEI(3.04) + .004), (3.0405, SCO(3.04))]), hk), (bt(3.0405, 1.9985), hl)], creases=cr(1.95, 3.045), **lk)
    gq = cut(gcl, 0, LEI(3.71) + .0042); patch(out, 'paint', low, [(np.array([(3.0405, SCO(3.04)), (3.0405, LEI(3.04) + .004)]), hk), (tp(3.0405, 3.714, 24), hl), (gq, hk), (bt(3.6280, 3.0405, 24), hl)], creases=cr(3.03, 3.72), **lk)
    st = lambda t: SCO(t) - .0055; pq = np.r_[[(1.8777, st(1.878))], line(st, 1.90, 3.612, 40), [(3.628, .2945)], sp([(3.645, .2985), (3.6600, .3125), (3.6750, .3300), (3.6950, .3485), (3.7075, .3575), (3.7200, LEI(3.72) + .004)], .006)]
    ae = [(3.8745, LEI(3.874) + .004), (3.8737, .349), (3.8715, .33), (3.871, .3113), (3.8735, .296), (3.879, .2817), (3.888, .264), (3.8955, .2495), (3.8985, SCU(3.89) + .0008)]
    patch(out, 'paint', low, [(pq, ('g', .0022, .001)), (tp(3.72, 3.8745, 6), hl), (sp(ae, .006), ('g', .002, 0., .02, 'paint', 0)), (line(SCU, 3.8985, 1.869, 40, .0008), ('g', .004, 0., .03, 'paint', 0)), (np.array([(1.869, SCU(1.87) + .0008), (1.8777, st(1.878))]), ('g', .002, 0., .02, 'paint', 0))], creases=cr(3.66, 3.875), **lk)
    return dict(bodyT=bodyT, J=J, be=be)
