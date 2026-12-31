# Linie aus zwei Bildern: links in Bild a (x<0), rechts in Bild b (x>0) – je |x| ein Punkt (y,z)
import numpy as np
from tri import C, project
from scipy.optimize import least_squares
def dist(P, uv): P = np.asarray(P, float); A, B = P[:-1], P[1:]; d = B - A; u = np.clip(((uv - A) * d).sum(1) / (d * d).sum(1), 0, 1); r = uv - A - d * u[:, None]; i = (r ** 2).sum(1).argmin(); n = np.array([-d[i, 1], d[i, 0]]) / np.linalg.norm(d[i]); return r[i] @ n
def two(obs, var, vals, g0, scale=.01):
    """obs: [(Bild, Linienzug, Vorzeichen von x, Gewicht)], var: 'x'|'y'|'z' = feste Koordinate"""
    out = []; k = 'xyz'.index(var); fr = [i for i in range(3) if i != k]; q0 = np.array([g0[i] for i in fr], float)
    for v in vals:
        def P(q, s): p = np.zeros(3); p[k] = v; p[fr] = q; p[0] *= s; return p[None]
        r = least_squares(lambda q: [w * dist(L, project(C[n], P(q, s))[0][0]) for n, L, s, w in obs], q0, x_scale=scale); p = P(r.x, 1)[0]; out.append([*p, np.abs(r.fun).max()]); q0 = r.x
    return np.array(out)
if __name__ == '__main__':
    np.set_printoptions(suppress=True, precision=3, linewidth=180)
    a = [(1160, 135), (1150, 137), (1140, 140.5), (1130, 145), (1120, 151), (1110, 157.5), (1100, 166)]; b = [(840, 119.5), (868.8, 127), (885, 136), (903.3, 147), (920, 159), (935.5, 171), (945, 181)]
    print('Rand Lack/schwarz', two([('p03', a, -1, 1), ('p20', b, 1, 1)], 'x', np.arange(.44, .60, .02), (0, 1.39, 2.0)))
    g3 = [(1103, 120), (1099, 130), (1096.5, 143), (1097, 153), (1100, 166), (1102, 180), (1106, 200), (1110.5, 220), (1114.5, 245)]; g20 = [(945, 118), (950, 130), (953, 143), (956.5, 157), (952, 172), (947, 190), (942, 215), (935, 250)]
    print('Heckklappenfuge oben', two([('p03', g3, -1, 1), ('p20', g20, 1, 1)], 'y', np.arange(1.41, 1.24, -.02), (.53, 1.4, 1.87)))
    r3 = [(1105, 119.5), (1130, 114.5), (1160, 108.5), (1190, 103), (1220, 99.5)]
