from front import *; sys_ = __import__('sys'); sys_.path.append('/tmp/claude-0/s/647633779765/scratchpad/passat')
from tri import C, ray
import front as FR
from scipy.interpolate import UnivariateSpline
def UnivariateSpline_(K): i = np.argsort(K[:, 0]); return lambda t: np.interp(t, K[i, 0], K[i, 1])
def isect(uv, Dfun, ph='p02'):
    e, d = ray(C[ph], uv); out = []
    for v in d:
        lo = None; s = np.linspace(4.5, 11, 6500); P = e.ravel() + v * s[:, None]; m = P[:, 0] < .0
        t, dd = PATH.td(P[:, 0], P[:, 2]); f = dd - Dfun(t, P[:, 1]); i = np.where((f[:-1] > 0) & (f[1:] <= 0) & (t[1:] < 1.2) & (P[1:, 1] > .1) & (P[1:, 1] < .4))[0]
        if not len(i): out.append((np.nan, np.nan)); continue
        i = i[0]; w = f[i] / (f[i] - f[i + 1]); q = P[i] * (1 - w) + P[i + 1] * w; tt = PATH.td(q[:1], q[2:3])[0][0] * (1 if q[0] < 0 else -1); out.append((tt, q[1]))
    return np.array(out)
if __name__ == '__main__':
    np.set_printoptions(suppress=True, precision=4, linewidth=160)
    r1 = FLD['ring'].bq[1]; x = [180, 220, 260, 300, 340, 380, 420, 460, 500, 540, 580, 620, 660, 700]
    top = [826.6, 831.4, 835.8, 840.2, 843.6, 847.0, 850.6, 853.4, 856.0, 857.4, 857.4, 856.4, 855.4, 854.2]; mid = [833.1, 838., 842.4, 846.2, 850., 853.6, 857., 859.8, 862.2, 863.6, 863.5, 862.6, 861.4, 860.2]
    cre = [836.6, 841.4, 845.8, 850.2, 854., 857.5, 861., 864., 866.8, 868.3, 868.6, 867.9, 866.9, 865.7]; bot = [836.6, 841.4, 845.8, 850.2, 854., 857.5, 861., 864., 867.2, 870., 876.4, 883.8, 890.4, 896.2]
    S0 = PchipInterpolator([0, .65, .75, .85, 1.0, 1.1], [.79, .79, .78, .75, .56, .50]); Dt = lambda t, y: FR._dt(np.abs(t)); Dm = lambda t, y: Dt(t, y) + .0065; Dk = lambda t, y: Dt(t, y) + .0060
    f = lambda P, D: isect(np.c_[x, P], D); A, B, K = f(top, Dt), f(mid, Dm), f(cre, Dk); kf = Fn(np.c_[np.abs(K[8:, 0]), K[8:, 1]]) if 0 else UnivariateSpline_(K); E = f(bot, lambda t, y: Dk(t, y) + S0(np.abs(t)) * np.minimum(0, y - kf(t)))
    for n, P in (('oben', A), ('mitte', B), ('knick', K), ('unten', E)): print(n, [(round(float(a), 4), round(float(b), 4)) for a, b in P])
