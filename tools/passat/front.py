# Frontstoßfänger, Lippe, unterer Grill, Nebelleuchten, Kennzeichenhalter
from lampr import *; from scipy.interpolate import UnivariateSpline as _US
EYE2 = np.array([-4.99, 1.45, -7.94]); ln = np.linspace
dp2 = lambda d, S=None: deep(S or fend, d, EYE2)       # d > 0: hinter der Haut, auf den Sehstrahlen des vorderen Messfotos
BTOP = Fn([(0, .5310), (.182, .5315), (.35, .5325), (.4358, .5340), (.5736, .5573), (.6724, .5722), (.690, .5758)])        # Oberkante Stoßfänger unter dem Grill
GROOVE = [(.9595, .2764), (.975, .2764), (1.0, .2785), (1.054, .2882), (1.0915, .2911)]                                       # Fuge Stoßfänger / Lippe
WBOT = Fn([(0, .3500), (.25, .3510), (.405, .3520), (.45, .3420), (.4995, .3288), (.55, .3150), (.60, .2961), (.65, .2827), (.70, .2756), (.75, .2722), (.80, .2730), (.949, .2768), (.9595, .2764)])     # Unterkante der lackierten Spange
WTOP = [(.9475, .3150), (.9398, .3192), (.9154, .3180), (.85, .3159), (.802, .3138), (.76, .3134), (.735, .3150), (.70, .3243), (.65, .3394), (.60, .3520), (.575, .3575), (.54, .3625), (.495, .3680), (.432, .3715), (.281, .3715), (0, .3715)]
BEVO = [(0, .4110), (.281, .4110), (.40, .4100), (.477, .4110), (.52, .4205), (.55, .4310), (.60, .4423), (.65, .4495), (.75, .4549), (.85, .4625), (.869, .4612), (.886, .4528), (.9007, .4360), (.925, .3850), (.9430, .3400), (.9535, .3130)]      # Beginn der Fase oben und außen
BLKO = [(0, .4040), (.281, .4040), (.40, .4022), (.477, .4022), (.52, .4095), (.55, .4179), (.60, .4276), (.65, .4343), (.75, .4419), (.85, .4507), (.869, .4499), (.886, .4423), (.8965, .4297), (.9112, .3982), (.9238, .3667), (.9364, .3373), (.9414, .3215)]
_lq = json.load(open(os.path.join(HERE, 'lippe.json')))      # Frontlippe: Kanten (t, Höhe, Tiefe) räumlich aus p02 + p03 (solve/lippefit.py, solve/lippebau.py)
LTOP, LMID, LCRE, LBOT = (Fn([q[:2] for q in _lq[k]]) for k in ('top', 'mid', 'ril', 'bot')); _DT, _DM, _DR, _DB = (Fn([q[::2] for q in _lq[k]]) for k in ('top', 'mid', 'ril', 'bot')); _RG = Fn(_lq['rille'])      # Oberkante, Ende der hellen Oberseite, Zierrille, Unterkante
RIO, RIU = .0030, .0021      # Höhe der dunklen und der hellen Flanke der Zierrille
def _knick(u, w): return np.where(u <= -w, 0, np.where(u >= w, u, (u + w) ** 2 / (4 * w)))
def Dlip(t, y):
    """Lippe: helle Oberseite, geneigte Fläche, Zierrille, darunter schräg nach hinten"""
    t, y = np.broadcast_arrays(np.asarray(t, float), np.asarray(y, float)); a, m, c, b, Dt, Dm, Dr, Db, g = (f(t) for f in (LTOP, LMID, LCRE, LBOT, _DT, _DM, _DR, _DB, _RG)); s0, s1, s2 = (Dr - Db) / (c - b), (Dm - Dr) / (m - c), (Dt - Dm) / (a - m); u = y - c; x = np.clip((y - b) / (c - b), 0, 1)
    D = Dr + s0 * u + (s1 - s0) * _knick(u, .0020 - .0012 * g) + (s2 - s1) * _knick(y - m, .0014 + .0008 * g) + .0052 * np.clip((c - b - .01) / .05, 0, 1) * x * (1 - x); w = .0005
    return D - .0034 * g * ((_knick(u + RIU, w) - _knick(u, w)) / RIU - (_knick(u, w) - _knick(u - RIO, w)) / RIO)
GROOVE, WTOP, BEVO, BLKO = ([tuple(q) for q in _lq[k]] for k in ('gro', 'wtop', 'bevo', 'blko')); WBOT = Fn(_lq['wbot'])      # Linien des unteren Stoßfängers, auf die gemessene Haut umgerechnet (solve/lippekante.py)
lipS = Surf(lambda t, y: PATH.pos(t, Dlip(t, y), y), onorm)
def loft2(out, mat, S, A, B, prof, n=40, side='B', sharp=(), k=.03, eye=EYE2, ref=None, uv=None):
    """Band zwischen zwei Linien in Flächenkoordinaten; prof = [(Anteil, Tiefe)], Tiefe auf den Sehstrahlen des Fotos"""
    A, B = resamp(A, n, k), resamp(B, n, k); R = []
    for w, d in prof: q = A + (B - A) * w; d = np.broadcast_to(d, len(q)); X, N = S(q[:, 0], q[:, 1]); r = nz(X - eye); R.append(X + r * (d / np.maximum(-(r * N).sum(1), .3))[:, None])
    m = S(*((A + B) / 2).T)[1]; grid(out, mat, np.array(R), side, sharp, ref=ref or (lambda g: np.broadcast_to(m, g.shape)), uv=uv); return np.array(R)
FOGL = [(.5790, .3970, 1), (.62, .3985), (.66, .4000), (.75, .4048), (.848, .4100, 1), (.8570, .3790), (.8666, .3375, 1), (.80, .3355), (.76, .3375), (.72, .3470), (.66, .3624), (.62, .3685), (.5987, .3765), (.5830, .3880), (.5790, .3970, 1)]
UMB = lambda q: np.interp(q[:, 1], [.560, .595], [.0068, .0022])      # Tiefe des lackierten Umschlags: unten breiter (p03)
def front(out, q=1.):
    tol = 2.8e-4 * q; pk = dict(tol=tol, ang=12); F = FLD['ring']; lam = sp(L.LAMP_O, .005); i0 = np.argmin(np.hypot(*(lam - (1.031, .6497)).T)); i1 = np.argmin(np.hypot(*(lam - (.678, .5758)).T)); lb = lam[i0:i1 + 1][::-1]
    bt = np.c_[ln(0, .6765, 40), BTOP(ln(0, .6765, 40))]; w = WBOT.pts(0, GROOVE[0][0], 60); w[-1] = GROOVE[0]; wt = sp(WTOP, .008); bo = sp(BEVO, .008); ar = sp(L.ARF2, .008); ar = np.r_[ar[(ar[:, 1] > GROOVE[-1][1] + .006)], [GROOVE[-1]]]
    # --- lackierter Hauptteil mit Spange unter dem Kennzeichen
    cr = lambda k, a, b, o=0.: (F.line(k, a, b, 60, o), 0)
    patch(out, 'paint', fend, [(bt, ('g', .002, .001)), (lb, 'g'), (sp(L.SEAMF, .01), 'g'), (ar, ('g', .0025, 0., UMB, 'paint', 0)), (np.array(GROOVE)[::-1], ('g', .0034, .0010, .010, 'dark', 0)), (w[::-1], ('g', .0035, 0., .012, 'dark', 0)), (np.array([(0, .350), (0, .3715)]), 'k'), (wt[::-1], ('g', .0035, 0., .014, 'dark', 0)), (np.array([WTOP[0], BEVO[-1]]), 'k'), (bo[::-1], 'k'), (np.array([(0, .411), (0, .531)]), 'k')], creases=[cr(3, 0, .82, o) for o in (-.0035, 0, .0035)] + [cr(3, .82, 1.2)] + [(LineString(sp(L.BANDF, .008)).offset_curve(o).coords, 0) for o in (-.0035, .0035)], aniso=1.7, **pk)
    # Fase zur schwarzen Öffnung
    loft2(out, 'paint', fend, bo, sp(BLKO, .008), [(0, 0), (.12, .0006), (.88, .0085), (1, .0105), (1, .024)], n=84, sharp=(3,))
    # --- Lippe
    ae = np.array(_lq['ae']); x = ln(0, ae[0, 0], 90); lt = np.c_[x, LTOP(x) + .0008 * np.clip((x - .5) / .1, 0, 1)]; lt[-1] = ae[0] + [0, .0008]; lbo = LBOT.pts(0, ae[-1, 0], 60); lbo[-1] = ae[-1]
    patch(out, 'paint', lipS, [(lt, ('g', .0016, .0004, .012, 'dark', 0)), (ae, ('g', .0025, 0., .0068, 'paint', 0)), (lbo[::-1], ('g', .0014, 0., .02, 'matt', 0)), (np.array([(0, .2244), (0, .2424)]), 'k')], creases=[(LCRE.pts(.02, 1.092, 60) + [0, o], 0) for o in (-RIU, 0, RIO)] + [(LMID.pts(0, 1.092, 60) + [0, o], 0) for o in (-.0021, .0021)], aniso=5, **pk)
    # schwarze Unterlippe aus Kunststoff
    lbk = lbo; loft2(out, 'matt', lipS, lbk + [0, .0030], lbk - [0, .0046], [(0, .0024), (.75, .0022), (1, .0034), (1, .030)], n=60, sharp=(2,), k=0)
    backing(out, fend, GROOVE, .006, .010); backing(out, fend, bt, .008, .008); backing(out, fend, lam[i0 - 40:i1 + 1], .007, .012); backing(out, fend, L.SEAMF, .006, .009)
    # --- schwarze Öffnung: Nebelleuchte im Trichter, Schlitz bis hinter das Kennzeichen
    seg = lambda P, a, b: P[(P[:, 0] >= a) & (P[:, 0] <= b)]; bl = sp(BLKO, .006); j = np.argmin(np.hypot(*(bl - (.869, .4499)).T)); topO = np.r_[[(.528, .4118)], bl[:j + 1][bl[:j + 1, 0] > .530]]; outO = bl[j:]; botO = wt[wt[:, 0] > .528]; fg = sp(FOGL, .006); a_, b_ = (int(np.argmin(np.hypot(*(fg - p).T))) for p in ((.848, .410), (.8666, .3375)))
    topI = np.r_[[(.548, .3930)], fg[:a_ + 1]]; rgtI = fg[a_:b_ + 1]; botI = np.r_[fg[b_:][::1], [(.548, .3860)]]
    loft2(out, 'trich', fend, topO, topI, [(0, .0105), (.06, .012), (.90, .034), (1, .038), (1, .046)], n=40, sharp=(3,))
    loft2(out, 'trich', fend, botO, botI, [(0, .0060), (.06, .0075), (.45, .020), (.92, .036), (1, .038), (1, .046)], n=44, sharp=(4,))
    R0 = np.array([(.8870, .4170), (.8960, .4080), (.9040, .3860), (.9120, .3590), (.9180, .3300)]); R1 = np.array([(.8640, .4110), (.8660, .4075), (.8760, .3860), (.8880, .3580), (.8985, .3290)]); loft2(out, 'trich', fend, outO, R1, [(0, .0105), (.06, .012), (.93, .030), (1, .033), (1, .062)], n=26, sharp=(3,)); loft2(out, 'trich', fend, np.array([(.869, .4499), (.8640, .4110)]), np.array([(.856, .4500), (.848, .4100)]), [(0, .012), (1, .012)], n=2) if 0 else None
    loft2(out, 'trich', fend, R1, rgtI, [(0, .062), (1, .052)], n=16); loft2(out, 'trich', fend, np.array([(.8985, .3290), (.9400, .3200)]), np.array([(.8666, .3375), (.8600, .3160)]), [(0, .033), (1, .036)], n=6)
    # Glas, Reflektor und Rippenbereiche
    G = fg[:-1]; pg = Polygon(G).buffer(0); patch(out, 'clear', dp2(.040), [(fg, 'k')], tol=tol * 2, ang=10); cut = lambda *Q: max(polys(pg.intersection(Polygon(Q)).buffer(-.0003)), key=lambda p: p.area)
    dpk = dict(tol=tol * 5, ang=5); patch(out, 'lampD', dp2(.085), [(np.array(pg.buffer(.012).exterior.coords), 'k')], **dpk)
    import json as _json, os as _os; SC = _json.load(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'schein.json'))); fl = lambda mat, d, P, t_=1.5e-3: flaeche(out, mat, dp2(d), P, t_, 5); st = lambda mat, d, P, w: linie(out, mat, dp2(d), P, w); rf = lambda mat, d, A, B, n, amp, prof=RP: rippenfeld(out, mat, dp2(d), A, B, n, amp, prof)
    # links waagerechte Rippen, glatter Steg, Kammer mit Facetten, Lampenkappe mit Strebe, Finne, senkrecht gerippter Spiegel, unten Rippenband
    fl('lampK2', .0475, [SC['nL'][0][0], SC['nL'][1][0], SC['nL'][1][1], SC['nL'][0][1]]); rf('lampG', .0455, SC['nL'][0], SC['nL'][1], 16, .0016); fl('lampG', .0440, SC['nB'])
    fl('lampK2', .0740, SC['nO']); fl('comb', .0735, [SC['nO'][0], SC['nV1'][0][1], SC['nV1'][1][1], SC['nO'][4]]); [fl('lampD', .0725, Q) for Q in SC['nF1']]; [fl('silver', .0720, Q) for Q in SC['nH1']]; rf('silver', .0700, SC['nV1'][0], SC['nV1'][1], 7, .0030); fl('lampD', .0690, SC['nD1'])
    rf('comb', .0680, SC['nV2'][0], SC['nV2'][1], 24, .0016); fl('lampD', .0560, SC['nK']); fl('lampK2', .0520, SC['nS']); fl('lampG', .0480, SC['nFin']); st('comb', .0470, rs([SC['nFin'][0], SC['nFin'][8], SC['nFin'][7], SC['nFin'][6]], 7), .0016)
    fl('comb', .0690, SC['nT']); rf('silver', .0680, SC['nV3'][0], SC['nV3'][1], 22, .0016); fl('lampG', .0685, [SC['nT'][1], SC['nV4'][0][1], SC['nV4'][1][1], SC['nV4'][1][0]]); rf('comb', .0670, SC['nV4'][0], SC['nV4'][1], 8, .0014); fl('lampD', .0650, SC['nSp'])
    fl('lampK2', .0500, SC['nU']); fl('lampG', .0455, SC['nR']); st('lampD', .0450, SC['nRl'], .0012); st('silver', .0440, rs(SC['nLi'], 6), .0014)
    fl('lampK2', .0475, np.r_[np.array(SC['nRu'][0]), [SC['nLu'][-1]], np.array(SC['nRu'][1])[::-1]]); rf('lampG', .0455, SC['nRu'][0], SC['nRu'][1], 7, .0018); st('silver', .0440, rs(SC['nLu'], 9), .0013)
    ringdecal(out, 'black', dp2(.0205), (.6046, .3580), .0, .0042, off=.0006, n=12)
    # Schlitz: Rückwand, Böden, zwei Stege
    st, sb = seg(bl, 0, .528), seg(wt, 0, .528)[::-1]; st = np.r_[st, [(.528, .4118)]]; loft2(out, 'matt', fend, st, np.c_[st[:, 0], np.interp(st[:, 0], [0, .54], [.401, .403])], [(0, .0105), (1, .055)], n=16, ref=lambda g: np.broadcast_to([0, -1., 0], g.shape)); loft2(out, 'matt', fend, sb, np.c_[sb[:, 0], sb[:, 1] + .006], [(0, .004), (1, .055)], n=16, ref=lambda g: np.broadcast_to([0, 1., 0], g.shape)); loft2(out, 'black', fend, np.array([(0, .409), (.52, .413), (.66, .440)]), np.array([(0, .365), (.52, .356), (.66, .330)]), [(0, .055), (1, .055)], n=14)
    for t0 in (.417, .530): loft2(out, 'matt', fend, np.array([(t0, .4040), (t0 + .004, .4042)]), np.array([(t0 + .003, .3650), (t0 + .007, .3650)]), [(0, .024), (1, .024)], n=2); loft2(out, 'matt', fend, np.array([(t0 + .004, .4040), (t0 + .003, .4040)]), np.array([(t0 + .007, .3650), (t0 + .006, .3650)]), [(0, .024), (1, .050)], n=2)
    lowgrille(out, tol, fend); plateF(out)
    for c in ((.3024, .466), (.793, .518)): ringdecal(out, 'dark', fend, c, .0078, .0089, n=18)
    tw = sp([(.4536, .505), (.4600, .5062), (.5200, .5070), (.5265, .5060), (.5270, .5020), (.5190, .4640), (.5150, .4565), (.5080, .4530), (.4500, .4395), (.4455, .4385), (.4440, .4430), (.4500, .4860), (.4536, .505)], .008); strip(out, 'dark', fend, tw, tw * .985 + tw[:-1].mean(0) * .015, [(0, .0005), (1, .0005)], n=40, side='R')
def bowl(out, mat, S, Q, depth, nu, nv, facet=0, side='B', eye=EYE2):
    """gewölbter Spiegel zwischen vier Ecken (oben links, oben rechts, unten rechts, unten links)"""
    A, B, C, D_ = (np.array(v, float) for v in Q); U, V = ln(0, 1, nu + 1), ln(0, 1, nv + 1); G = []
    for v in V:
        a, b = A + (D_ - A) * v, B + (C - B) * v; q = a + (b - a) * U[:, None]; X, N = S(q[:, 0], q[:, 1]); r = nz(X - eye); d = depth * (1 - (2 * U - 1) ** 2) ** .6 * (1 - .75 * (2 * v - 1) ** 2) + (.0025 * (np.arange(nu + 1) % 2) if facet else 0); G.append(X + r * d[:, None])
    m = S(*((A + C) / 2)[:, None])[1][0]; grid(out, mat, np.array(G), side, ref=lambda g: np.broadcast_to(m, g.shape))
def lowgrille(out, tol, S):
    """unterer Lufteinlass: Rahmen, Lamellen mit Chromleiste, Stege"""
    x = np.r_[ln(0, .4125, 20), ln(.4126, .955, 24)]; up, lo = np.c_[x, WBOT(x)], np.c_[x, LTOP(x)]; d = np.interp(x, [0, .4125, .4126, .70, .80, .955], [.095, .095, .036, .034, .026, .010]); dn = lambda f: d * f
    grid_ = lambda A, B, prof, mat, ref, n=44: loft2(out, mat, S, A, B, prof, n=n, ref=ref, k=0)
    A = np.c_[x, WBOT(x) - .0005]; B = np.c_[x, LTOP(x) + .001]; Dp = lambda P, d_: (lambda X, N: X + nz(X - EYE2) * (d_ / np.maximum(-(nz(X - EYE2) * N).sum(1), .3))[:, None])(S(P[:, 0], P[:, 1])[0], onorm(P[:, 0], P[:, 1]))
    grid(out, 'matt', np.array([Dp(A + [0, .003], 0 * x + .003), Dp(A - [0, .001], dn(1.))]), ref=(0, -1, 0)); grid(out, 'matt', np.array([Dp(B - [0, .0035], 0 * x + .0035), Dp(B + [0, .0005], 0 * x + .006), Dp(B + np.c_[0 * x, .010 * np.minimum(1, (A - B)[:, 1] / .05)], dn(1.))]), ref=(0, 1, 0)); [grid(out, m_, np.array([Dp((A + [0, .012])[i], (d + .002)[i]), Dp((B - [0, .004])[i], (d + .002)[i])]), ref=(-.4, 0, -1)) for m_, i in (('black', slice(0, 20)), ('matt', slice(20, None)))]
    e_ = lambda v, d_: Dp(np.array([(.4125, v)]), np.array([d_]))[0]; ya, yb = float(WBOT(.4125)) + .012, float(LTOP(.4125)) - .004; grid(out, 'matt', np.array([[e_(ya, .036), e_(ya, .097)], [e_(yb, .036), e_(yb, .097)]]), ref=(1, 0, 0))
    # mittlere Lamelle mit Chromstreifen
    c = np.array([(0, .3040), (.14, .3040), (.28, .3050), (.42, .3065), (.55, .3080), (.574, .3048)]); xs = ln(0, .5765, 40); yc = np.interp(xs, c[:, 0], c[:, 1]); h = np.interp(xs, [0, .50, .5765], [.0030, .0026, .0004]); P = lambda dy, dd: Dp(np.c_[xs, yc + dy], np.broadcast_to(dd, 40)); PD = np.interp(xs, [0, .41, .415, .58], [.075, .075, .037, .036])
    R = [P(-h, .020), P(-h, .0135), P(-h * .2, .0125), P(h * .6, .0130), P(h, .0145), P(h, .021)]; grid(out, 'chrome', np.array(R), sharp=(1, 4), ref=(-.3, 0, -1)); grid(out, 'matt', np.array([P(h, .0200), P(h + .004, PD)]), ref=(0, 1, 0)); grid(out, 'matt', np.array([P(-h, .0200), P(-h - .003, PD)]), ref=(0, -1, 0))
    # Stege
    for y0, y1, ts in ((.3485, .3085, (.0250, .1580, .2900, .4110)), (.3010, .2560, (.0210, .1530, .2870, .4090, .5280, .6500))):
        for t in ts:
            a = min(y0, float(WBOT(t)) - .001); b = max(y1, float(LTOP(t)) + .003)
            if a - b < .012: continue
            q = lambda t_, y_, dd: Dp(np.array([(t_, y_)]), np.array([dd]))[0]; f = [[q(t - .0018, a, .030), q(t + .0018, a, .030)], [q(t - .0018, b, .026), q(t + .0018, b, .026)]]; grid(out, 'matt', np.array(f), ref=(-.3, 0, -1))
            for s in (-1, 1): grid(out, 'matt', np.array([[q(t + .0018 * s, a, .030), q(t + .0018 * s, a, .080 if t < .42 else .038)], [q(t + .0018 * s, b, .026), q(t + .0018 * s, b, .080 if t < .42 else .038)]]), ref=(-s, 0, 0))
def plateF(out, z=-2.2855):
    """vorderes Kennzeichen mit schwarzem Halter"""
    to = lambda p, h: np.c_[-p[:, 0], p[:, 1], np.full(len(p), z) + (p[:, 1] - .42) * -.02 - h]; rr = lambda x, y0, y1, r: np.array(Polygon([(-x + r, y0 + r), (x - r, y0 + r), (x - r, y1 - r), (-x + r, y1 - r)]).buffer(r, quad_segs=3).exterior.coords)[:-1]
    plate(out, 'gloss', rr(.2660, .3540, .4905, .008), -.020, .0, to, 'C', bevel=.0025); X = np.array([(-.260, .3790), (.260, .3790), (.260, .4870), (-.260, .4870)]); V = to(X, .0012); out.add('plateF', V, np.tile([0, 0, -1.], (4, 1)), [[0, 1, 2], [0, 2, 3]], 'C', [(0, 0), (1, 0), (1, 1), (0, 1)])
