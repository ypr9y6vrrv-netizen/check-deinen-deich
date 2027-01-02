# Dachreling und Antenne
from top import *
_R = json.load(open(os.path.join(HERE, 'rail.json'))); _z = np.array(_R['z']); _rx = CubicSpline(_z, _R['xc'], extrapolate=True); RXC = lambda z: np.where(np.asarray(z) < 1.72, _rx(np.minimum(z, 1.72)), float(_rx(1.72)) - .050 * (np.asarray(z) - 1.72)); RYT = CubicSpline(_z, _R['yT'], extrapolate=True); RYG = CubicSpline(_z, _R['yG'], extrapolate=True)
ZA, ZE = -.1250, 1.7840                 # Spitzen vorn / hinten auf dem Dach
XI, XO = .0150, .0104                   # Innenwand / Außenkante neben der Mittellinie
TIPA = [(-.1250, 1.4052), (-.1111, 1.4162), (-.0844, 1.4288), (-.0508, 1.4390), (-.0125, 1.4463), (.0289, 1.4508), (.0703, 1.4550), (.1107, 1.4588)]; TIPE = [(1.5000, 1.4681), (1.5500, 1.4655), (1.6041, 1.4625), (1.6588, 1.4582), (1.6982, 1.4525), (1.7229, 1.4463), (1.7461, 1.4388), (1.7674, 1.4302), (1.7840, 1.4228)]
GA = [(-.125, 1.3800), (-.0850, 1.3998), (-.0520, 1.4143), (-.0168, 1.4240), (.0210, 1.4320), (.0623, 1.4374), (.1031, 1.4412)]; GE = [(1.4550, 1.4527), (1.5444, 1.4481), (1.6018, 1.4445), (1.6572, 1.4392), (1.6837, 1.4347), (1.7085, 1.4290), (1.7331, 1.4231), (1.7477, 1.4191), (1.7880, 1.4060)]
GL = PchipInterpolator(*np.array(GA + [(z, float(RYG(z))) for z in np.linspace(.16, 1.40, 24)] + GE).T)
def rails(out, q=1.):
    zz = np.unique(np.r_[ZA, ZA + .0012, ZA + .003, ZA + .006, ZA + .010, ZA + .0145, ZA + .020, np.linspace(ZA + .028, .05, 11), np.linspace(.05, 1.62, 28), np.linspace(1.62, ZE - .03, 12), ZE - .021, ZE - .015, ZE - .0105, ZE - .0062, ZE - .003, ZE - .0012, ZE])
    top = PchipInterpolator(*np.array(TIPA + [(z, float(RYT(z))) for z in np.linspace(.17, 1.45, 26)] + TIPE).T); N = len(zz)
    xi = RXC(zz) - XI; xo = RXC(zz) + XO; w = xo - xi; e = np.clip(np.minimum((zz - ZA) / .020, (ZE - zz) / .021), 0, 1); w = w * np.sqrt(1 - (1 - e) ** 2).clip(.03); xo = xi + w; rI, rO = ROOF(zz, xi), ROOF(zz, xo); yT = np.maximum(top(zz), rI + .0012); yG = np.minimum(np.maximum(GL(zz), rO), yT - .0008)
    web = np.clip((GL(zz) - rO - .0012) / .003, 0, 1)              # 0 = Fuß liegt auf, 1 = Sockel sichtbar
    f = np.minimum(1, w / .0262); r = .0042 * f; P = [(xi, rI - .003)]; h = np.minimum(yT - rI, .0042) * .999
    for a in np.linspace(180, 97, 5): a = np.radians(a); P.append((xi + r * (1 + np.cos(a)), yT - h * (1 - np.sin(a))))
    x0, y0 = P[-1]; t0, t1 = np.tan(np.radians(-11.)), np.tan(np.radians(-76.)); dy = yG - y0; dx = xo - x0; cx = (dy - t1 * dx) / (t0 - t1); bad = (cx < .15 * dx) | (cx > .95 * dx); cx = np.where(bad, .6 * dx, cx); cy = np.where(bad, .1 * dy, t0 * cx); k0 = len(P)
    for u in np.linspace(0, 1, 11)[1:]: P.append((x0 + 2 * u * (1 - u) * cx + u * u * dx, y0 + 2 * u * (1 - u) * cy + u * u * dy))
    P += [(xo - .0006 * f, yG - .0009 * web), (xo - .0026 * web * f, yG - .0016 * web)]
    G = np.array([np.stack([-a, b * np.ones(N), zz], -1) for a, b in P]); c = np.stack([-(xi + xo) / 2, (rI + yT) / 2 - .004, zz], -1); grid(out, 'matt', G, sharp=(k0 + 10,), ref=lambda g: g - c)
    # Fuge, Sockel, Dichtung auf dem Dach
    m = np.where(web > 0)[0]; m = slice(m[0], m[-1] + 1); S = [(xo - .0026 * web, yG - .0016 * web), (xo - .0026 * web, yG - .0030 * web), (xo - .0010 * web, yG - .0034 * web), (xo - .0006 * web, np.maximum(rO + .0030, rO)), (xo - .0012 * web, rO + .0026), (xo - .0012 * web, rO - .002)]
    G = np.array([np.stack([-a, np.minimum(b, yG), zz], -1)[m] for a, b in S]); rf = lambda g: np.broadcast_to([-1., .25, 0], g.shape); grid(out, 'black', G[:3], ref=rf); grid(out, 'matt', G[2:4], ref=rf); grid(out, 'black', G[3:], ref=rf)
    # schwarzer Dichtrand um die Füße
    for s in (slice(1, 20), slice(N - 20, N - 1)):
        q_ = np.c_[xo, zz][s]; t = np.gradient(q_, axis=0); n = nz(np.c_[t[:, 1], -t[:, 0]]); n *= np.sign(n[:, :1] + 1e-9); o = q_ + n * .0009; y1 = ROOF(o[:, 1], o[:, 0]); y2 = ROOF(q_[:, 1], q_[:, 0]); grid(out, 'black', np.array([np.c_[-o[:, 0], y1 - .002, o[:, 1]], np.c_[-o[:, 0], y1 + .0021, o[:, 1]], np.c_[-q_[:, 0], y2 + .0026, q_[:, 1]]]), ref=lambda g: np.broadcast_to([-1., .6, 0], g.shape))
# Antenne: Fuß mit flach ansteigender Kuppel, Finne mit ebener Rückseite
def antenna(out, q=1.):
    n = 44; th = np.linspace(0, 2 * np.pi, n, endpoint=False); R = []; roof = lambda g: ROOF(g[:, 2], np.abs(g[:, 0]))
    def ring(zc, a, b, y=None, h=0.): g = np.stack([b * np.cos(th), np.zeros(n), zc + a * np.sin(th)], -1); g[:, 1] = y if y is not None else roof(g) + h; return g
    for zc, a, b, y, h in ((1.6310, .0636, .0305, None, -.003), (1.6310, .0636, .0305, None, .0050), (1.6311, .0628, .0297, None, .0056), (1.6312, .0622, .0293, None, .0056), (1.6313, .0622, .0293, None, .0064), (1.6335, .0598, .0296, 1.4690, 0), (1.6345, .0584, .0291, 1.4725, 0), (1.6358, .0560, .0279, 1.4761, 0), (1.6395, .0492, .0243, 1.4808, 0), (1.6465, .0385, .0193, 1.4842, 0), (1.6560, .0230, .0135, 1.4860, 0), (1.6600, .0010, .0008, 1.4863, 0)):
        g = ring(zc, a, b, None, h); k = 1.4725
        if y is not None: w = np.clip((1.4812 - y) / .0112, 0, 1); g[:, 1] = y + w * (roof(g) - ROOF(1.6315, 0.)) * .55
        R.append(g)
    grid(out, 'matt', np.array(R), 'C', sharp=(1, 3, 4), closed=True, ref=lambda g: g - np.array([0, 1.44, 1.6335]))
    F = np.array([(1.6120, 1.4830), (1.6290, 1.4862), (1.6385, 1.4905), (1.6455, 1.4975), (1.6530, 1.5060), (1.6605, 1.5155), (1.6665, 1.5225), (1.6712, 1.5262), (1.6770, 1.5282)]); y = np.r_[1.480, 1.484, 1.4868, 1.491, 1.4975, 1.505, 1.512, 1.518, 1.5225, 1.5254, 1.5272, 1.5282]; f = PchipInterpolator(F[:, 1], F[:, 0]); zf = f(np.clip(y, F[0, 1], 1.5282)); zr = np.interp(y, [1.48, 1.4868, 1.5225, 1.5262, 1.5282], [1.6745, 1.6735, 1.6815, 1.6820, 1.6795]); hw = np.interp(y, [1.480, 1.484, 1.4868, 1.491, 1.4975, 1.518, 1.5225, 1.5254, 1.5272, 1.5282], [.0160, .0140, .0124, .0108, .0098, .0062, .0052, .0041, .0026, .0006]); L = []
    for i in range(len(y)): u = np.linspace(0, 1, 12); a = hw[i] * (1 - (1 - u) ** 2.2) ** .62; L.append(np.c_[-a, np.full(12, y[i]), zf[i] + (zr[i] - zf[i]) * u])
    G = np.array(L); grid(out, 'matt', G, 'C', ref=(-1, .2, 0)); grid(out, 'matt', G * [-1, 1, 1], 'C', ref=(1, .2, 0))
    w = np.array([-1, -.86, -.72, .72, .86, 1]); d = np.array([0, -.0003, -.0016, -.0016, -.0003, 0]); B = np.array([np.c_[w * hw[i], np.full(6, y[i]), zr[i] + d] for i in range(len(y))]); grid(out, 'matt', B, 'C', ref=(0, 0, 1)); grid(out, 'black', B[1:10, [1, 2]] + [0, 0, .0004], 'C', ref=(0, 0, 1)); grid(out, 'black', B[1:10, [3, 4]] + [0, 0, .0004], 'C', ref=(0, 0, 1))
