# Spiegelgehäuse: Rand (eben) + Wölbung nach vorn, an die Umrisse in vier Fotos angepasst (linker Spiegel, rechte Fotos gespiegelt)
import sys, os, json; sys.path.append(os.getcwd())
import numpy as np; from tri import C, project; from scipy.optimize import least_squares; from scipy.spatial import ConvexHull
from scipy.interpolate import CubicSpline
OBS = {'p02': [(1236, 350), (1234.5, 340), (1236, 330), (1241, 320), (1247, 310), (1255, 303), (1263, 297), (1272, 294), (1285, 292.5), (1300, 292.8), (1320, 294), (1335, 296), (1350, 300), (1362, 306), (1372, 313), (1381, 321), (1387, 328), (1389, 332), (1388, 337), (1385, 344), (1380, 351), (1373, 357), (1365, 361), (1350, 364.5), (1330, 367), (1305, 369.5), (1285, 371.5)],
       'p02r': [(460, 324), (457, 318), (455, 312), (457, 305), (462, 297), (470, 288), (480, 281), (490, 278), (500, 276.5), (510, 276)],
       'p03': [(194, 329), (196, 322), (200, 314), (206, 307), (213, 301), (222, 296), (232, 292.5), (245, 290.5), (258, 289.5), (270, 290), (276, 293), (280, 299), (282, 308), (283, 320), (282.5, 335), (281, 345), (277, 352), (270, 356), (262, 357.5), (250, 357), (235, 355.5), (222, 353), (213, 349), (206, 344), (200, 337), (196, 333)],
       'p12': [(389, 565), (395, 555), (405, 546), (415, 540), (425, 536.5), (440, 534), (455, 533.5), (468, 533.5), (474, 536), (478, 543), (479.5, 555), (480, 565), (479, 572), (466, 595.5), (455, 595), (440, 594), (425, 593), (415, 591), (406, 587), (399, 581), (394, 574), (391, 570)]}
K = 20; TH = np.linspace(0, 2 * np.pi, K, endpoint=False); NT, NS = 72, 14
def build(q, nt=NT, ns=NS):
    C0 = q[:3]; yaw, pit, dep, px, py, e1, e2 = q[3:10]; rho = q[10:10 + K]; n = np.array([np.sin(yaw) * np.cos(pit), np.sin(pit), -np.cos(yaw) * np.cos(pit)]); u = np.cross([0, 1., 0], n); u /= np.linalg.norm(u); v = np.cross(n, u)     # n zeigt nach vorn, u quer, v hoch
    th = np.linspace(0, 2 * np.pi, nt, endpoint=False); r = CubicSpline(np.r_[TH, 2 * np.pi], np.r_[rho, rho[:1]], bc_type='periodic')(th); s = np.sin(np.linspace(0, np.pi / 2, ns)); k = (1 - s ** e1) ** (1 / e2)
    a, b = r * np.cos(th), r * np.sin(th); P = C0 + (k[:, None] * a + s[:, None] * px)[..., None] * u + (k[:, None] * b + s[:, None] * py)[..., None] * v + (s * dep)[:, None, None] * n; return P, (n, u, v)
def hdist(uv, O):
    h = uv[ConvexHull(uv).vertices]; A, B = h, np.roll(h, -1, 0); d = B - A; O = np.array(O, float); w = O[:, None] - A[None]; t = np.clip((w * d).sum(-1) / (d * d).sum(-1), 0, 1); e = w - t[..., None] * d; r = np.linalg.norm(e, axis=-1); i = r.argmin(1); cr = d[i, 0] * w[np.arange(len(O)), i, 1] - d[i, 1] * w[np.arange(len(O)), i, 0]; return r[np.arange(len(O)), i] * np.sign(cr)
def res(q, full=False):
    P, _ = build(q); X = P.reshape(-1, 3); R = {}
    for ph, O in OBS.items(): uv, z = project(C[ph[:3]], X * ([-1, 1, 1] if ph[3:] else [1, 1, 1])); R[ph] = hdist(uv, O)
    if full: return R
    rho = q[10:10 + K]; sm = (np.roll(rho, 1) + np.roll(rho, -1) - 2 * rho) * 60; return np.concatenate([*(R.values()), sm, [(q[8]) * 5, (q[4]) * 3, (q[8 + 0] - 0) * 0, (q[8] * 0)], (q[8:10] - [2.2, 2.2]) * .3, [(X[:, 0].min() + 1.0415) * 400]])
if __name__ == '__main__':
    a, b = .097, .064; r0 = 1 / np.sqrt((np.cos(TH) / a) ** 2 + (np.sin(TH) / b) ** 2); q0 = np.r_[[-.955, 1.02, -.60], [.10, 0., .11, 0., 0., 2., 2.], r0]
    lo = np.r_[[-1.05, .95, -.75], [-.6, -.4, .04, -.06, -.05, 1.3, 1.3], np.full(K, .03)]; hi = np.r_[[-.85, 1.1, -.45], [.8, .4, .22, .06, .05, 4., 4.], np.full(K, .16)]
    s = least_squares(res, q0, bounds=(lo, hi), loss='soft_l1', f_scale=1., x_scale=np.r_[np.full(3, .05), [.2, .2, .05, .03, .03, .5, .5], np.full(K, .02)]); q = s.x; R = res(q, True)
    print({k: (round(float(np.sqrt((v ** 2).mean())), 2), round(float(np.abs(v).max()), 1)) for k, v in R.items()}, 'px rms/max'); print('Mitte', np.round(q[:3], 4), 'Drehung', np.round(np.degrees(q[3:5]), 1), 'Tiefe', round(q[5], 4), 'Pol', np.round(q[6:8], 4), 'Exp', np.round(q[8:10], 2)); P, _ = build(q); print('x', P[..., 0].min().round(4), P[..., 0].max().round(4), 'y', P[..., 1].min().round(4), P[..., 1].max().round(4), 'z', P[..., 2].min().round(4), P[..., 2].max().round(4)); json.dump(q.tolist(), open('gen/mirror.json', 'w'))
