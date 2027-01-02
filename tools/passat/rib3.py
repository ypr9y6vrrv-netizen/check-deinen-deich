import sys, os; sys.path.append(os.getcwd())
from tri import C, project; import numpy as np; from scipy.optimize import least_squares
R = {1: dict(p02=[(418.6, 574.1), (415.7, 591.1), (413, 604.8), (409.5, 621.8), (407.3, 636.6), (405, 653.6)], p00=[(1690.2, 415.7), (1693.6, 428.2), (1697, 433.9), (1699.3, 449.8), (1701.6, 460), (1703.9, 472.5)]),
     2: dict(p02=[(499.3, 575.2), (495.9, 593.4), (491.4, 603.6), (485.7, 625.2), (482.3, 635.5), (477.7, 655.9)], p00=[(1645.5, 419), (1651.1, 432.7), (1653.9, 440.7), (1659.1, 455.5), (1661.8, 463.4), (1666.4, 477)])}
P23 = {1: [(1000 + 453 / 2.5, 960 + 300 / 2.5), (1000 + 448 / 2.5, 960 + 382 / 2.5), (1000 + 440 / 2.5, 960 + 460 / 2.5), (1000 + 433 / 2.5, 960 + 535 / 2.5), (1000 + 424 / 2.5, 960 + 615 / 2.5), (1000 + 416 / 2.5, 960 + 683 / 2.5)], 2: [(1000 + 932 / 2.5, 960 + 282 / 2.5), (1000 + 912 / 2.5, 960 + 362 / 2.5), (1000 + 890 / 2.5, 960 + 440 / 2.5), (1000 + 875 / 2.5, 960 + 516 / 2.5), (1000 + 857 / 2.5, 960 + 598 / 2.5), (1000 + 843 / 2.5, 960 + 662 / 2.5)]}
yy = np.linspace(.50, .74, 121)
def res(q, O):
    X = np.stack([q[0] + q[1] * (yy - .61), yy, q[2] + q[3] * (yy - .61)], 1); r = []
    for ph, L in O.items():
        uv, _ = project(C[ph], X * ([-1, 1, 1] if ph == 'p00' else [1, 1, 1])); L = np.array(L); r.append((np.interp(-L[:, 1], -uv[:, 1][::1], uv[:, 0]) if uv[0, 1] > uv[-1, 1] else np.interp(L[:, 1], uv[:, 1], uv[:, 0])) - L[:, 0])
    return np.concatenate(r)
import sys, os; sys.path.insert(0, os.path.abspath('gen'))
from geo import PATH
for k in (1, 2):
    for nm, O in (('p02+p00', R[k]), ('alle', {**R[k], 'p23': P23[k]})):
        s = least_squares(res, [-.15 * k, 0, -2.16, 0], args=(O,), loss='soft_l1'); q = s.x; print(k, nm, np.round(q, 4), 'rms px', round(float(np.sqrt((res(q, O) ** 2).mean())), 2), 'je Foto', [round(float(np.abs(res(q, {p: L})).mean()), 1) for p, L in {**R[k], 'p23': P23[k]}.items()])
        for y in (.67, .61, .55): t, d = PATH.td(abs(q[0] + q[1] * (y - .61)), q[2] + q[3] * (y - .61)); print('   y', y, 't %.4f D %.1f' % (t[0], d[0] * 1000))
