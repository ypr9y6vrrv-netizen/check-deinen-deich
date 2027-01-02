# Unterseite und Innenhaut: Bodenplatte, Radhäuser, Endschalldämpfer, dunkle Haut hinter allen Fugen
from rear import *; import front as F_, rear as R_
ln = np.linspace
def floorS(z): return np.interp(z, [-2.25, -1.95, -1.0, 1.0, 1.75, 2.0, 2.45], [.236, .208, .210, .222, .290, .322, .326])
ARCH = ([(1.8690, .192), (1.8664, .2297), (1.8640, .2519), (1.8612, .2725), (1.8588, .2929)] + L.ARF + L.ARF2[1:] + [tuple(q) for q in F_._lq['ae'][1::4]], [(3.8665, .236), (3.8700, .2620), (3.8711, .300), (3.8711, .3363), (3.8750, .3580)] + L.ARR + L.ARR2[1:])
def _rand(P):
    """Punkte der Radlaufkante auf der jeweils sichtbaren Fläche, mit Normale und Tiefe des lackierten Umschlags"""
    t, y = P[:, 0], P[:, 1]; X, N = np.zeros((len(P), 3)), np.zeros((len(P), 3)); S_ = Surf(lambda t, y: PATH.pos(t, Dfen(t, y), y), onorm); lw = Surf(lambda t, y: PATH.pos(t, R_.Dlw(t, y), y), onorm)
    for m, f in (((t < 1.3) & (y < .285), F_.lipS), ((t > 4.6) & (y < .374), R_.lapS), ((t > 4.6) & (y >= .374) & (y < .409), lw)):
        if m.any(): X[m], N[m] = f(t[m], y[m])
    m = (X == 0).all(1); X[m], N[m] = S_(t[m], y[m])
    tief = np.where(t < 1.48, np.interp(y, [.560, .595], [.0088, .0044]), np.where(t < 2.4, np.interp(y, [.415, .425, .565, .605], [.0035, .0104, .0104, .0044]), np.where(t < 4.27, .0038, np.interp(y, [.600, .650], [.0073, .0038])))); return X, N, tief
def liner(out, P, zc, xi, yc=.345):
    """Radhausschale: vom Ende der umgelegten Radlaufkante nach innen auf einen Zylinder, innen geschlossen"""
    from scipy.ndimage import gaussian_filter1d as gf
    P = sp(P, .012); X, N, tf = _rand(P); n = onorm(P[:, 0], P[:, 1]); gl = lambda a: gf(a, 1.3, axis=0, mode='nearest'); A = gl(X - N * tf[:, None]); a = np.unwrap(np.arctan2(A[:, 1] - yc, A[:, 2] - zc)); A = A + np.c_[0 * a, np.sin(a) * .0006, np.cos(a) * .0006]; r0 = np.hypot(A[:, 1] - yc, A[:, 2] - zc); B = A - n * .032; B[:, 0] = np.minimum(B[:, 0], -.846); R = [A, B]      # ebener Rand, 36 mm breit (p02)
    for x, r in ((.835, .400), (.77, .408), (.66, .410), (xi + .03, .408), (xi, .385), (xi, .20), (xi, .02)): w = 1. if x < .8 else .6; rr = r0 * (1 - w) + np.maximum(r, r0) * w if x > .7 else np.full(len(a), r); R.append(np.c_[np.full(len(a), -x), yc + np.sin(a) * rr, zc + np.cos(a) * rr])
    c = np.array([-.80, yc, zc]); grid(out, 'liner', np.array(R), sharp=(1, 6), ref=lambda g: c - g); return A, B
def under(out, q=1.):
    # --- Bodenplatte innerhalb des Umrisses, Radhäuser ausgespart
    t = ln(0, TE, 220); d = np.zeros(220); f, s, r = t < 1.082, (t > 1.875) & (t < 3.90), t > 4.69; d[f] = F_.Dlip(t[f], F_.LBOT(t[f])) - .027; d[s] = dSCU(t[s]) - .003; rb = Fn([tuple(p) for p in R_.UNT[:-1]] + DBOT); d[r] = np.where(t[r] < DBOT[0][0], R_.Dlap(t[r], rb(t[r])), R_.Ddif(t[r], rb(t[r]))) - .014; m = f | s | r; d = np.interp(t, t[m], d[m]); c, n = PATH.at(t); O = c + n * d[:, None]
    pg = Polygon(np.r_[O, [(0, O[-1, 1]), (0, O[0, 1])]]).buffer(0); hz = lambda zc, xi: Polygon([(xi, zc - .40), (1, zc - .40), (1, zc + .40), (xi, zc + .40)]); pg = pg.difference(hz(-1.393, .47)).difference(hz(1.393, .56)); fl = Surf(lambda x, z: np.stack([-np.asarray(x, float), floorS(z), np.asarray(z, float)], -1), lambda a, b: np.broadcast_to([0, -1., 0], np.shape(np.asarray(a, float) + 0) + (3,)))
    for p in polys(pg): patch(out, 'dark', fl, [(np.array(p.exterior.coords), 'k')], tol=6e-3, ang=5, ntol=90, simp=2e-3)
    A, B = liner(out, ARCH[0], -1.393, .47); liner(out, ARCH[1], 1.393, .56)
    # Schrauben der Radhausschale hinten im vorderen Radlauf (Lage und Größe aus p02)
    for y, tief, r in ((.4065, .0197, .0105), (.2656, .0106, .0105), (.2804, .0066, .0050)):
        g = np.where(A[:, 2] > -1.393)[0]; i = g[np.argmin(np.abs(A[g, 1] - y))]; i = min(max(i, 1), len(A) - 2); f = (y - A[i, 1]) / (A[i + 1, 1] - A[i - 1, 1]); p = A[i] + (A[i + 1] - A[i - 1]) * f; e = nz(B[i] - A[i]); m = nz(np.cross(A[i + 1] - A[i - 1], e)); m = m * np.sign(m @ (np.array([p[0], .345, -1.393]) - p))
        revolve(out, 'matt', [(r, .0000), (r, .0014), (r * .75, .0024), (r * .28, .0026), (r * .22, .0008), (0, .0008)], p + e * (tief - .0035), m, np.array([0, 1., 0]), seg=16, side='B', flip=True)
    # --- Endschalldämpfer quer hinten links (Umriss aus p03), Rohr nach vorn
    u = ln(-1, 1, 15); w = np.sqrt(np.maximum(0, 1 - np.abs(u) ** 5)); th = ln(0, 2 * np.pi, 25); G = np.array([np.c_[np.full(25, -.553 + .205 * a), .345 + np.sin(th) * .112 * b, 2.035 + np.cos(th) * .165 * b] for a, b in zip(u, w)]); grid(out, 'muff', G, 'C', ref=lambda g: g - np.array([-.553, .345, 2.035])); 
    P = np.array([(-.40, .34, 1.95), (-.20, .335, 1.80), (-.06, .30, 1.45), (-.03, .255, .9), (-.03, .245, -.6)]); k = Curve3(P); th = ln(0, 2 * np.pi, 11); sweep(out, 'muff', k(ln(0, 1, 16)), [0, 1., 0], np.c_[np.cos(th), np.sin(th)][:-1] * .030, 'C', ring=True, caps=False, ang=60)
    # Achsträger als einfache Balken
    for z, y, x, h in ((1.36, .30, .52, .045), (-1.30, .245, .46, .035)): X = np.array([(-x, y, z), (x, y, z)]); sweep(out, 'dark', X, [0, 1., 0], [(-.07, -h), (.07, -h), (.07, h), (-.07, h)], 'C', ring=True)
def back(out, q=1.):
    """dunkle Innenhaut 30 mm hinter dem Blech; Öffnungen für Leuchten, Grill, Nebelleuchte, Radläufe und Fenster"""
    N = 90; lo = [(0, .430), (.53, .430), (.62, .470), (.88, .482), (.938, .40), (.968, .300), (1.07, .300)]; A = [(t, y) for t, y in lo] + [(1.07, .55), (1.30, .74), (1.48, .765), (1.66, .74), (1.875, .55), (1.90, .295)] + [(t, float(LEI(t)) - .045) for t in ln(1.95, 3.83, 20)] + [(3.845, .33), (3.84, .50), (3.95, .67), (4.10, .75), (4.26, .775), (4.42, .75), (4.56, .66), (4.67, .50), (4.72, .31), (5.0, .315), (5.06, .33), (5.16, .405), (5.25, .445), (TE, .455)]
    up = [(TE, .690), (5.42, .690), (5.30, .835), (5.03, .838), (4.945, .955), (4.985, .985), (5.03, 1.02), (4.99, 1.13), (4.90, 1.32), (4.64, 1.345), (4.66, 1.27), (4.80, 1.145), (4.76, 1.09), (4.62, 1.045)] + [(t, float(BLf(t)) - .012) for t in ln(4.55, 2.14, 26)] + [(2.02, .955), (1.90, .935), (1.855, .925)] + [(t, y + .004) for t, y, *_ in L.HGAP[::-1] if t < 1.85] + [(.845, .735), (1.13, .768), (1.155, .745), (1.04, .638), (.99, .612), (.845, .592), (.69, .566), (.66, .525), (0, .522)]
    wz = lambda v, a, b: (lambda x: x * x * (3 - 2 * x))(np.clip((v - a) / (b - a), 0, 1))     # hinter der Heckklappenmulde tiefer liegen, sonst ragt die Innenhaut vor das Blech
    S = Surf(lambda t, y: PATH.pos(t, Dfen(t, np.clip(y, .30, 1.34)) - .060 * wz(t, 5.33, 5.42) * wz(y, .50, .56), y), onorm); patch(out, 'dark', S, [(np.array(A + up), 'k')], tol=4e-3, ang=5, ntol=90, hmin=.04, simp=1e-3, off=-.030, creases=[(np.array([(a, .46), (a, .83)]), 0) for a in (5.33, 5.375, 5.42)] + [(np.array([(5.30, a), (TE - .002, a)]), 0) for a in (.50, .53, .56)])
    # unter der Haube und hinter der Heckklappe
    z = ln(-2.105, -1.035, 14); xg = np.interp(z, [-2.105, -2.05, -1.95, -1.80, -1.60, -1.30, -1.14, -1.035], [.55, .62, .735, .76, .784, .795, .785, .755]); w = ln(0, 1, 7); ho, hs = np.interp(z, [-1.86, -1.66], [.012, .030]), np.interp(z, [-1.86, -1.66], [0, 1.6]); G = np.array([np.c_[-(xg + .022 * hs / 1.6) * a, HOOD(z, np.minimum((xg + .022 * hs / 1.6) * a, xg - .004)) - ho - np.maximum(0, (xg + .022) * a - xg) * hs, z] for a in w]); grid(out, 'dark', G, ref=(0, 1, 0))
    y = ln(.50, 1.045, 9); G = np.array([np.c_[-.67 * a + 0 * y, y, TAIL(.60 * a, np.clip(y, .60, 1.04)) - .075 - .05 * max(0, a - .8) / .2] for a in ln(0, 1, 6)]); grid(out, 'dark', G, ref=(0, 0, 1))
    # Front: Abschluss hinter Grill und Stoßfänger
