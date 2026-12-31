# Türgriffe: Bügel in Wagenfarbe mit Kante auf der Charakterlinie, Endfugen, Trennlinie der Schlossabdeckung
from side import *
VT = PchipInterpolator([0, .02, .067, .148, .23, .29, .39, .475, .595, .675, .736, .817, .92, .98, 1], [-.0010, .0022, .0060, .0097, .0108, .0088, .0055, .0047, .0052, .0092, .0122, .0110, .0060, .0020, -.0010])
VB = PchipInterpolator([0, .010, .026, .067, .108, .19, .25, .31, .39, .51, .635, .695, .757, .84, .92, .968, .99, 1], [-.0150, -.0200, -.0246, -.0287, -.0307, -.0330, -.0325, -.0290, -.0275, -.0265, -.0295, -.0335, -.0354, -.0342, -.0315, -.0255, -.0195, -.0150])
HK = PchipInterpolator([0, .004, .012, .03, .12, .3, .5, .7, .88, .97, .988, .996, 1], [-.0030, .0040, .0078, .0100, .0138, .0172, .0182, .0172, .0138, .0100, .0078, .0040, -.0030])
LCK = (.745, .780)       # Anfang der Schlossabdeckung vorn / hinten
def bar_(a, b):
    s = np.r_[0, .003, .007, .014, .025, .04, .06, .09, np.linspace(.12, .88, 20), .91, .94, .96, .975, .986, .993, .997, 1]; t = a + (b - a) * s; k = TOR(t); vt, vb, h = VT(s), VB(s), HK(s); mid = np.clip((s - .20) / .06, 0, 1) * np.clip((.78 - s) / .06, 0, 1); hb = np.minimum(h, .0002 + .0022 * mid); e = np.maximum(-.0236, vb + .0030); g = np.minimum(1., np.maximum(vt, 1e-4) / .004)
    return t, k, [(vt, np.minimum(hb, 0) * 0 - .0040), (vt, hb), (vt * .55, hb + (h - hb) * .62), (.0016 * g, h - .0004), (0 * vt, h), (-.0013 + 0 * vt, h + .0001), (e * .5, h - .0002), (e, h - .0010), (e * .92 + vb * .08 - .0008, h - .0024), (vb, hb), (vb, 0 * h - .0040)]
def handles(out, q=1.):
    for a, b in HND:
        t, k, pr = bar_(a, b); G = np.array([ring(t, k + v, 0., True) + onorm(t, k) * h[:, None] for v, h in pr]); c = G.mean(0) - onorm(t, k) * .012
        grid(out, 'paint', G, sharp=(1, 9), ref=lambda g: g - c); grid(out, 'paint', np.array([G[-1], G[0]]), ref=lambda g: -np.broadcast_to(onorm(t, k), g.shape))
        # dunkle Fuge an beiden Enden
        s = np.linspace(0, 1, 400); T = a + (b - a) * s; up, dn = np.c_[T, TOR(T) + VT(s)], np.c_[T, TOR(T) + VB(s)]
        for P in (np.r_[up[(s < .045)][::-1], dn[s < .235]], np.r_[up[s > .965], dn[s > .775][::-1]]):
            P = resamp(P, 40, .03); n = nz(np.c_[-np.gradient(P[:, 1]), np.gradient(P[:, 0])]); m = P.mean(0); n *= np.sign(((P - m) * n).sum(1).mean()); w = np.minimum(1, np.minimum(np.arange(40), np.arange(40)[::-1]) / 5)[:, None]; A = ring(*(P - n * .0010).T, .0004, True); B = ring(*(P + n * .0022 * w).T, .0004, True); grid(out, 'dark', np.array([A, B]), ref=lambda g: np.broadcast_to(onorm(P[:, 0], P[:, 1]), g.shape))
        # Trennlinie der Schlossabdeckung auf der Vorderseite
        L_ = sp([(0, .0), (.006, -.0060), (.022, -.0150), (.048, -.0212), (.072, -.0236)], .002) + [LCK[a > 3.], 0]; u = L_[:, 0]; tt = a + (b - a) * u; o = np.array([1, 0.]); hh = HK(u) + np.interp(L_[:, 1], [-.0236, 0], [-.0010, 0]) + .0003; R = [ring(tt + d, TOR(tt) + L_[:, 1], 0., True) + onorm(tt, TOR(tt)) * hh[:, None] for d in (-.0005, .0005)]; grid(out, 'dark', np.array(R), ref=lambda g: np.broadcast_to(onorm(tt, tt), g.shape))
