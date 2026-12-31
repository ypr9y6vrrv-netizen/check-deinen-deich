# Heckklappe mit Kennzeichenmulde, Heckscheibe, Dachspoiler
from top import *
CREASE = PchipInterpolator([0, .10, .30, .5325, .60, .70], [.8025, .8023, .8015, .7990, .7978, .7965])
LAMP_I = [(.6225, .9972, 1), (.60, .9962), (.55, .9932), (.50, .9893), (.45, .9858), (.418, .9835), (.4075, .9800), (.4005, .9715), (.388, .945), (.3775, .920), (.3757, .9125), (.3785, .905), (.389, .9005), (.430, .8890), (.50, .871), (.55, .8565), (.58, .8525), (.6085, .8515, 1)]      # Leuchte in der Klappe
GAPL = [(.6085, .8515), (.6050, .815), (.6035, .80), (.6025, .75), (.6000, .705), (.5965, .690), (.5890, .678), (.575, .6665), (.54, .6470), (.50, .6245), (.475, .6115), (.455, .6045), (.43, .6020), (.40, .6012), (.20, .5995), (0, .5965)]
def Fz(x, y):
    """Boden der Mulde: nach unten auslaufend, zu den Seiten mitgewölbt"""
    c = np.interp(y, [.6265, .65, .70, .75, .79, .81], [.150, .092, .048, .018, 0, 0]); return 2.4125 - .140 * (y - .626) - c * x ** 2
def zlow(x, y, k=.0045):
    x = np.abs(x); a, b = TAIL(x, y), Fz(x, y) + np.maximum(0, .6265 - y) * 2 + np.maximum(0, x - .5) * .15; h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)
lowT = Surf(lambda x, y: np.stack(np.broadcast_arrays(-x, y, zlow(x, y)), -1), tailS.ref)
glE = [(.6625, 1.0555, 1), (.6395, 1.106), (.6110, 1.1725), (.5835, 1.2375), (.5650, 1.281), (.5565, 1.301), (.549, 1.3150), (.538, 1.3320, 1)]      # Rand des Heckfensters
def tailgate(out, q=1.):
    tol = 2.8e-4 * q; A = np.arange; ln = lambda a, b, n: np.linspace(a, b, n); G = CUR['tgGapU']; gx = PchipInterpolator(G[:, 1], -G[:, 0])
    # --- Oberteil bis zur Kante
    top_ = np.array([(0, 1.0485), (.20, 1.0486), (.45, 1.0490), (.60, 1.0498), (gx(1.0502), 1.0502)]); sg = np.array([(gx(y), y) for y in ln(1.0502, .9995, 8)]); t = np.linspace(5.19, 5.3025, 14); tl = sp(L.TL_O, .005); m = (tl[:, 0] > 5.18) & (tl[:, 0] < 5.3025) & (tl[:, 1] > .98); X = ring(tl[m, 0], tl[m, 1], 0, True); le = np.c_[-X[:, 0], X[:, 1]]; li = sp(LAMP_I, .005); le = np.r_[[(gx(.9995), .9992)], le, li]; gl = sp(GAPL, .006); xc = ln(0, .5375, 40); cr = np.c_[xc, CREASE(xc)]; xk = np.interp(CREASE(.6034), gl[::-1][:, 1], gl[::-1][:, 0]) if 0 else .6034; cr2 = np.array([(.5375, CREASE(.5375)), (.57, CREASE(.57)), (xk, CREASE(xk))]); gu = gl[gl[:, 1] > CREASE(.6034)]
    patch(out, 'paint', tailS, [(top_, 'g'), (sg, 'g'), (le, 'g'), (np.r_[gu, [(xk, CREASE(xk))]], 'g'), (cr2[::-1], 'k'), (cr[::-1], ('g', .0022, .0, .0)), (np.array([(0, CREASE(0)), (0, 1.0485)]), 'k')], creases=[(np.c_[ln(0, .41, 20), np.full(20, .979 + o)], 0) for o in (-.004, .004)], aniso=2.4, tol=tol, ang=12)
    # Unterseite der Kante über dem Kennzeichen
    xs = ln(0, .5375, 48); yc = CREASE(xs); z0 = TAIL(xs, yc) - .0022; z1 = np.minimum(zlow(xs, yc - .0022), z0 - 1e-4); r = np.array([np.c_[-xs, yc - .0022, z0], np.c_[-xs, yc - .0030, z1 + .004], np.c_[-xs, yc - .0060, z1 + .0004], np.c_[-xs, yc - .0085, zlow(xs, yc - .0085)]]); grid(out, 'paint', r, 'B', sharp=(), ref=(0, -1, .1))
    # --- Unterteil mit Mulde
    lo = gl[gl[:, 1] < CREASE(.6034)]; crl = np.r_[np.c_[xs, yc - .0085][:-1], [(.5375, CREASE(.5375) - .0085), (.5375, CREASE(.5375))]]
    patch(out, 'paint', lowT, [(crl, 'k'), (cr2, 'k'), (np.r_[[(xk, CREASE(xk))], lo], 'g'), (np.array([(0, .5965), (0, CREASE(0) - .0085)]), 'k')], aniso=1.6, tol=tol, ang=14)
    # --- Heckscheibe: schwarzer Rand, klares Feld
    e = sp(glE, .01); gb = np.c_[ln(0, .6625, 24), np.interp(ln(0, .6625, 24), [0, .6625], [1.0525, 1.0555])]; _x = ln(.538, 0, 18); tp = np.c_[_x, np.interp(_x, [p[0] for p in LO], [p[1] for p in LO]) - .0045]; o = np.r_[gb[:-1], e, tp[1:]]; fi = sp([(0, 1.335), (.20, 1.3345), (.36, 1.3330), (.42, 1.3305), (.465, 1.3215), (.495, 1.306), (.5135, 1.281), (.55, 1.2030), (.587, 1.112), (.588, 1.0955), (.577, 1.081), (.55, 1.0735), (.497, 1.0715), (.10, 1.0715), (.075, 1.0745), (.059, 1.0830), (.050, 1.0925), (0, 1.0935)], .01)
    ga = Surf(lambda x, y: np.stack(np.broadcast_arrays(-x, y, TAIL(np.abs(x), y) - .0025), -1), tailS.ref)
    patch(out, 'gloss', ga, [(o, 'k'), (fi, 'k'), (np.array([(0, 1.0935), (0, 1.0525)]), 'k')], aniso=1.3, tol=tol * 1.3); patch(out, 'glass', ga, [(fi, 'k'), (np.array([(0, 1.0935), (0, 1.335)]), 'k')], aniso=1.3, tol=tol * 1.3)
    strip(out, 'dark', tailS, np.c_[ln(0, .69, 20), np.full(20, 1.0465)], np.c_[ln(0, .67, 20), np.full(20, 1.0565)], [(0, -.010), (.35, -.010), (1, -.0045)], n=20)
    spoiler(out, tol)
E_ = [(0, 1.4195, 2.0375), (.10, 1.4185, 2.0362), (.20, 1.4148, 2.0325), (.30, 1.4090, 2.0260), (.40, 1.4000, 2.0165), (.45, 1.3925, 2.0095), (.480, 1.3860, 2.0035)]
B_ = [(.497, 1.3807, 1.9993), (.5081, 1.3795, 1.9994), (.5205, 1.3770, 1.9967), (.5342, 1.3718, 1.9908), (.5481, 1.3645, 1.9823), (.5609, 1.3552, 1.9714), (.5722, 1.3440, 1.9583), (.5821, 1.3300, 1.9427)]
LO = [(0, 1.3725, 2.0170), (.10, 1.3722, 2.0160), (.20, 1.3695, 2.0105), (.30, 1.3660, 2.0020), (.35, 1.3625, 1.9955), (.40, 1.3585, 1.9880), (.45, 1.3535, 1.9790), (.485, 1.3480, 1.9720), (.517, 1.3410, 1.9645)]
def spoiler(out, tol):
    ln = lambda a, b, n: np.linspace(a, b, n); mir = lambda P: np.r_[(np.array(P)[1:4] * [-1, 1, 1])[::-1], np.array(P)]; neg = lambda P: P * [-1, 1, 1]
    def cx(P, xs): P = mir(P); return np.c_[xs, UnivariateSplineX(P[:, 0], P[:, 1])(xs), UnivariateSplineX(P[:, 0], P[:, 2])(xs)]
    from scipy.interpolate import UnivariateSpline; UnivariateSplineX = lambda a, b: UnivariateSpline(a, b, s=len(a) * 4e-7, k=3)
    # Fugenlinie vorn: Dachende, dann an der D-Säule hinab bis zum Treffpunkt
    re = CUR['roofEnd']; re = re[np.argsort(-re[:, 0])]; G = CUR['tgGapU']; G = G[(G[:, 1] > 1.334)][::-1]; c0 = Curve3(np.r_[re * [-1, 1, 1], [(.518, 1.4068, 1.8606)], G * [-1, 1, 1], [(.5821, 1.3300, 1.9427)]], 1.5e-6); c1 = Curve3(np.r_[E_, B_], 1.5e-6)
    # Entsprechung: gleiche |x| bis zur Ecke, danach gemeinsam auslaufend
    w = np.r_[ln(0, .80, 22)[:-1], ln(.80, 1, 22)]; us = ln(0, 1, 400); x0, x1 = c0(us)[:, 0], c1(us)[:, 0]; X0, X1 = .500, .4970; f0 = np.where(w < .8, np.interp(w / .8 * X0, x0, us), np.interp((w - .8) / .2, [0, 1], [np.interp(X0, x0, us), 1])); f1 = np.where(w < .8, np.interp(w / .8 * X1, x1, us), np.interp((w - .8) / .2, [0, 1], [np.interp(X1, x1, us), 1]))
    P0, P1 = c0(f0), c1(f1); P0[0, 0] = P1[0, 0] = 0; d = np.linalg.norm(P1 - P0, axis=1, keepdims=True); ch = nz(P1 - P0 + 1e-9); e = .004; tr_ = np.stack([0 * w, (ROOF(P0[:, 2], P0[:, 0]) - ROOF(P0[:, 2] - e, P0[:, 0])) / e, 1 + 0 * w], 1); k = np.clip((.86 - w) / .12, 0, 1)[:, None]; Ta = nz(nz(tr_) * k + ch * (1 - k)); Tb = nz(np.stack([ch[:, 0], ch[:, 1] - .10, ch[:, 2]], 1))
    H = lambda p: (2 * p ** 3 - 3 * p ** 2 + 1) * P0 + (p ** 3 - 2 * p ** 2 + p) * d * Ta + (3 * p ** 2 - 2 * p ** 3) * P1 + (p ** 3 - p ** 2) * d * Tb
    n0 = nz(np.cross(np.gradient(P0, axis=0), Ta)); n0 *= np.sign((n0 @ [0, 1, .1]))[:, None]; g = np.minimum(.00355, d * .3); r = .0018; rows = [P0 + Ta * (g - r) - n0 * .010]; J = P0 + Ta * g
    # Oberseite mit umgelegter Vorderkante
    R = [J - Ta * r * np.sin(a) - n0 * r * (1 - np.cos(a)) for a in (np.pi / 2, np.pi / 4)] + [H(np.maximum(p, g / np.maximum(d, 1e-6) * (1 - p))) if p < .5 else H(p) for p in (0., .08, .2, .4, .6, .78, .90)]
    fz = lambda x: cx(LO, x); xm = P1[:, 0]; face = xm <= .4975; q = fz(np.minimum(xm, .517)); dn = np.where(face[:, None], q - P1, 0); dn = np.where(face[:, None], nz(dn + 1e-9), 0)
    r2 = np.minimum(.0075, d * .15); V = P1 + nz(P1 - H(.95)) * r2 * .28 + np.where(face[:, None], [0, .0012, 0], 0); A_ = P1 - nz(P1 - H(.93)) * r2; i = np.where(~face)[0]; nB = nz(np.cross(np.gradient(P1, axis=0), P1 - H(.93))); nB *= np.sign(nB @ [0, 1, .3])[:, None]; dn[i] = nz(-nB[i] * .9 - nz(P1[i] - H(.93)[i]) * .45); B_2 = P1 + dn * r2
    for s in (0, .25, .5, .75, 1): R.append((1 - s) ** 2 * A_ + 2 * s * (1 - s) * V + s * s * B_2)
    R = np.array([np.where(np.isfinite(a), a, P0) for a in R]); grid(out, 'paint', neg(R), 'B', ref=lambda g_: np.broadcast_to([0, .8, .6], g_.shape)); grid(out, 'dark', neg(np.array([rows[0], R[0]])), 'B', ref=lambda g_: np.broadcast_to(-Ta * [-1, 1, 1], g_.shape))
    # Blende hinten, Unterkante, Unterseite bis zur Scheibe
    m = np.where(face)[0]; top_ = B_2[m]; lo = fz(np.minimum(xm[m] * (.517 / .497), .517)); F = [top_ + (lo - top_) * s for s in (0, .3, .6, .93)]; un = np.stack([lo[:, 0], lo[:, 1] - .0035, lo[:, 2] - .010], 1); F += [lo + [0, -.0006, -.0006], lo + [0, -.0022, -.0035]]; grid(out, 'paint', neg(np.array(F)), 'B', ref=(0, -.3, 1))
    gzl = np.stack([lo[:, 0], lo[:, 1] - .010, TAIL(lo[:, 0], lo[:, 1] - .010) - .002], 1); a = lo + [0, -.0022, -.0035]; grid(out, 'black', neg(np.array([a, a * .5 + gzl * .5 + [0, .001, 0], gzl])), 'B', ref=(0, -1, 0))
    # dritte Bremsleuchte
    bt, bb = B_2[m], lo; fs = Surf(lambda x, v: neg_(np.stack([np.interp(x, xm[m], bt[:, i] + 0 * bt[:, i]) * 0 + (np.interp(x, bt[:, 0], bt[:, i]) * (1 - v / .05) + np.interp(x, lo[:, 0], lo[:, i]) * (v / .05)) for i in range(3)], -1)), lambda a, b: np.broadcast_to(np.array([0, 0, 1.]), np.shape(np.asarray(a, float) + 0) + (3,))); neg_ = lambda P: P * [-1, 1, 1]
    def yv(x, y): a, b = np.interp(x, bt[:, 0], bt[:, 1]), np.interp(x, lo[:, 0], lo[:, 1]); return (a - y) / (a - b) * .05
    bl = sp([(0, 1.4080), (.15, 1.4062), (.205, 1.4050), (.235, 1.4015), (.2505, 1.3950), (.2585, 1.3862), (.2580, 1.3805), (.2500, 1.3777), (.15, 1.3788), (0, 1.3802)], .006); bv = np.array([(x, yv(x, y)) for x, y in bl]); patch(out, 'red', fs, [(bv, ('g', .0012, .0, .004, 'dark', 0)), (np.array([bv[-1], bv[0]]), 'k')], tol=tol * 1.5, off=.0011, ang=14)
    rim = Polygon(bv).buffer(.0016).intersection(Polygon([(0, -1), (1, -1), (1, 1), (0, 1)])); patch(out, 'dark', fs, [(np.array(rim.exterior.coords), 'k')], tol=tol * 3, off=.0004, ang=5)
    # --- schwarze Seitenleiste neben der Scheibe, oben als Finne bis zur Spoilerspitze
    G = CUR['tgGapU'] * [-1, 1, 1]; G = G[(G[:, 1] < 1.345)]; Gy = PchipInterpolator(G[:, 1], G); k = 26; s_ = ln(0, 1, k); O = Gy(1.0525 + s_ * (1.3290 - 1.0525)); ge = sp(glE, .004); ge = ge[(ge[:, 1] < 1.3012)]; li = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ge, axis=0), axis=1))]; I = np.c_[np.interp(s_, li / li[-1], ge[:, 0]), np.interp(s_, li / li[-1], ge[:, 1])]; I = np.c_[I, TAIL(I[:, 0], I[:, 1])]
    def loft(O, I, prof, sharp, cap=0):
        n = nz(np.cross(np.gradient(O, axis=0) + np.gradient(I, axis=0), O - I)); n *= np.sign(n @ [.3, .3, 1.])[:, None]; w = np.linalg.norm(O - I, axis=1, keepdims=True); z = np.clip(w / .02, 0, 1); grid(out, 'gloss', neg(np.array([O + (I - O) * a + n * h * (z if h > 0 else 1) for a, h in prof])), 'B', sharp=sharp, ref=lambda g_: np.broadcast_to(n * [-1, 1, 1], g_.shape))
    pr = [(.045, -.010), (.045, -.0008), (.09, .0004), (.32, .0022), (.50, .0028), (.56, .0022), (.62, .0004), (.96, -.0012), (1, -.0030), (1, -.012)]; loft(O, I, pr, (1, 5, 8))
    B3 = np.array(B_)[::-1]; O2 = np.r_[O[-1:], B3[1:]]; I2 = np.array([I[-1], (.5475, 1.3130, 1.9480), (.5370, 1.3245, 1.9540), (.5285, 1.3335, 1.9600), (.5170, 1.3410, 1.9645), (.5110, 1.3520, 1.9745), (.5040, 1.3660, 1.9870), (.4968, 1.3798, 1.9990)]); ar = lambda P, m=24: (lambda L_: np.stack([np.interp(ln(0, 1, m), L_ / L_[-1], P[:, i]) for i in range(3)], 1))(np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    loft(ar(O2), ar(I2), [(.03, -.008), (.03, -.0004), (.08, .0004), (.32, .0014), (.50, .0014), (.58, .0002), (.96, -.0010), (1, -.0020), (1, -.008)], (1, 4, 7))
