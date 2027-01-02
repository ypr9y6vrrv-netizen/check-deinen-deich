# Wasserkasten zwischen Haube und Scheibe, auslaufende Wasserfangleiste an der Haubenecke, Scheibenwischer
from top import *
from mesh import *
import lines as L
_w = sp(WSIDE, .006); _iz = np.argmax(_w[:, 0]); _wl = _w[:_iz + 1]                     # Scheibenunterkante bis zur breitesten Stelle
ZL = lambda x: np.interp(np.abs(x), _wl[:, 0], _wl[:, 1])
def rand(n=40):
    """Innenrand von Kotflügelzipfel bis zur Haubenecke, räumlich (linke Seite, von oben nach unten)"""
    return np.array(L.RIM3)[::-1]
def kasten(out):
    n = 90; x = np.r_[np.linspace(0, .62, 50), np.linspace(.635, .7398, 16)]; h = np.c_[-x, HOOD(HKZ(x), x), HKZ(x)]; r = np.array(L.RIM3)[1:] + [0, -.0006, 0]; r = np.r_[[h[-1]], r]
    s = _wl.copy(); gl = np.c_[-s[:, 0], WIND(s[:, 0], s[:, 1]), s[:, 1]]; gl = gl[gl[:, 2] < -.862]                       # Scheibenrand bis zur Säule
    def rs(P, m): d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; q = np.linspace(0, d[-1], m); return np.array([np.interp(q, d, P[:, i]) for i in range(3)]).T
    vo = np.r_[h[:-1], r]; A = rs(vo, n) ; B = rs(gl, n); A[:, 0] = np.minimum(A[:, 0], 0); q = nz(B - A + 1e-9); q[:, 1] = 0; q = nz(q); u_ = np.linspace(0, 1, n); tief = np.interp(u_, [0, .72, .86, 1], [.022, .020, .018, .016])[:, None]; Y = np.array([0, 1., 0]); ab = np.interp(u_, [0, .68, .78, 1], [.0060, .0060, .0100, .0100])[:, None]
    i_ = -A[:, 0] < .722; i_[np.argmax(~i_):] = False; A, B, q, tief, ab, u_ = A[i_], B[i_], q[i_], tief[i_], ab[i_], u_[i_]     # dahinter deckt die Wasserfangleiste
    grid(out, 'matt', [A - q * .010 - Y * (ab + tief * .6), A - q * .0015 - Y * (ab + tief), A * .45 + B * .55 - Y * tief, B + q * .004 - Y * np.interp(u_, [0, .8, .9, 1], [.0042, .0042, .010, .012])[:, None], B + q * .018 - Y * .0015], 'B', sharp=(1, 2), ref=[0, 1., 0])
# --- Scheibenwischer (Gleichlauf, Ruhelage; Ausleger links bei x = −.62 und mittig bei x = −.065 gelagert; Blattspitze rechts bei x = .682)
def _gp(x, dz, h):
    """Punkt neben der Scheibenunterkante: dz nach hinten von der Kante, h über der (verlängerten) Scheibe"""
    x = np.asarray(x, float); z = ZL(np.minimum(np.abs(x), .66)) + dz; return np.c_[x, WIND(np.abs(x), np.maximum(z, ZL(np.abs(x)))) - .0 + h + np.minimum(z - ZL(np.abs(x)), 0) * .45, z]
def wischer(out):
    Y = np.array([0, .90, -.44])
    def blatt(x0, x1, dz, h):
        x = np.linspace(x0, x1, 26); e = np.clip(np.minimum((x - x0), (x1 - x)) / .03, .55, 1)[:, None]; P = _gp(x, dz, h); grid(out, 'seal', [P + [0, -.0115, .004], P + [0, -.0050, .0035]], 'C', ref=[0, .3, -1.]); f = lambda a, b: P + np.array([0, a, b]) * e
        grid(out, 'matt', [f(-.0052, -.0035), f(-.0030, -.0045), f(.0000, .0020), f(-.0022, .0075), f(-.0055, .0080)], 'C', sharp=(1, 2, 3), ref=[0, 1., -.2])
        for i, sg in ((0, -1.), (-1, 1.)): E = np.array([f(a, b)[i] for a, b in ((-.0052, -.0035), (-.0030, -.0045), (0, .0020), (-.0022, .0075), (-.0055, .0080))]); grid(out, 'matt', [E, np.broadcast_to(E.mean(0), E.shape)], 'C', ref=[sg, 0, 0])
    def arm(x, dz, h, b, d):
        P = np.array([_gp(np.array([a]), q, r)[0] for a, q, r in zip(x, dz, h)]); u = np.linspace(0, 1, 30); k = np.linspace(0, 1, len(x)); P = np.array([PchipInterpolator(k, P[:, i])(u) for i in range(3)]).T; b = np.interp(u, k, b)[:, None]; d = np.interp(u, k, d)[:, None]; Z = np.array([0, .30, .95]); N = np.array([0, .95, -.30])
        g = [P - Z * b * .5 - N * d, P - Z * b * .5 - N * d * .25, P - Z * b * .28, P + Z * b * .28, P + Z * b * .5 - N * d * .25, P + Z * b * .5 - N * d]; grid(out, 'matt', g, 'C', sharp=(1, 2, 3, 4), ref=N)
        for i, sg in ((0, -1.), (-1, 1.)): E = np.array([q[i] for q in g]); grid(out, 'matt', [E, np.broadcast_to(E.mean(0), E.shape)], 'C', ref=[sg, 0, 0])
    def nabe(x, dz, h, r):
        c = _gp(np.array([x]), dz, h)[0]; revolve(out, 'matt', [(r, -.014), (r, -.002), (r * .86, .0008), (r * .45, .0018), (0, .0020)], c, [0, .93, -.36], [1., 0, 0], 20, 'C')
    # Beifahrerseite
    blatt(.285, .6835, .0045, .0062); arm([-.065, .05, .25, .44, .5437], [-.006, -.004, -.002, .002, .006], [.0045, .0040, .0050, .0102, .0074], [.022, .020, .017, .019, .016], [.012, .010, .008, .010, .009])
    nabe(-.0630, -.002, .0055, .0165)
    # Fahrerseite
    blatt(-.350, .262, -.0045, .0018); arm([-.620, -.50, -.30, -.10, .010], [-.004, -.006, -.008, -.008, -.006], [-.0030, -.0002, .0016, .0024, .0020], [.022, .020, .017, .019, .016], [.012, .010, .008, .010, .009])
    nabe(-.6170, .001, -.0016, .0165)
def haubenfuge(out):
    """dunkler Streifen unter der seitlichen Haubenfuge bis zur Haubenecke"""
    from side import fend
    P = np.array([q[:2] for q in L.HGAP if 1.0 < q[0] <= 1.8879]); backing(out, fend, P, w=.0125, d=.0105, n=40)
    K = np.array([(-.7945, .9340, -1.078), (-.7860, .9520, -1.040), (-.7775, .9690, -.998), (-.7650, .9800, -.975), (-.7480, .9900, -.960)]); n = np.array([(-.75, .62, -.1), (-.72, .68, -.1), (-.6, .78, -.1), (-.4, .9, -.1), (-.3, .95, -.1)]); t = nz(np.gradient(K, axis=0)); b = nz(np.cross(t, n)); C = K - nz(n) * .0125; grid(out, 'dark', [C - b * .016, C, C + b * .016], 'B', ref=(-.6, .8, 0))
def alle(out, q=1.): kasten(out); haubenfuge(out); wischer(out)
