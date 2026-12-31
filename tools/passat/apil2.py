import re; src = open('gen/apil.py').read().split('zk =')[0]; exec(src); import geo
w = np.asarray(geo.CUR['wsEdge'], float)[:, :3]; print(w.shape); T = np.gradient(w, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; N = np.cross(T, [1., 0, 0]); N /= np.linalg.norm(N, axis=1)[:, None]; N *= np.sign(N[:, 1:2]); U = np.cross(N, T); U *= np.sign(-U[:, :1])   # N hoch-vorn (Scheibennormale), U nach außen
E1b = {k: v for k, v in E1.items() if k != 'p02+'}; E0 = {'p02+': E1['p02+']}
for n, E in (('Innenkante ohne p02+', E1b), ('Säulenkante', E2)):
    def f(q, full=False):
        s = np.linspace(-1, 1, len(w))[:, None]; P = w + U * (q[0] + q[1] * s) + N * (q[2] + q[3] * s); R = {k: pdist(np.array(O), project(C[k[:3]], P * ([-1, 1, 1] if '+' in k else [1, 1, 1]))[0]) for k, O in E.items()}
        return R if full else np.concatenate([*R.values(), np.array(q) * [10, 150, 10, 150]])
    print(n, 'ohne', {k: np.round(v, 1).tolist() for k, v in f([0, 0, 0, 0], True).items()}); s = least_squares(f, [0., 0, 0, 0], x_scale=.01, loss='soft_l1'); print('  außen', np.round(s.x[:2] * 1000, 1), 'hoch', np.round(s.x[2:] * 1000, 1), 'mm', {k: np.round(v, 1).tolist() for k, v in f(s.x, True).items()})

    Ps = (w + U * (s.x[0] + s.x[1] * np.linspace(-1, 1, len(w))[:, None]) + N * (s.x[2] + s.x[3] * np.linspace(-1, 1, len(w))[:, None])); print('   p02+ schwarze Linie zu dieser Kante', np.round(pdist(np.array(E1['p02+']), project(C['p02'], Ps * [-1, 1, 1])[0]), 1).tolist())
from top import *; s = np.linspace(-1, 1, len(w))[:, None]
P1 = w + U * (-15.8 + 7.7 * s) * 1e-3 + N * (17.4 - 3.2 * s) * 1e-3; P2 = w + U * (7.3 + 3.8 * s) * 1e-3 + N * (5.7 - 1.5 * s) * 1e-3
for n, P in (('wsEdge', w), ('E1', P1), ('E2', P2)):
    x, z = -P[:, 0], P[:, 2]; g, nn = windS(x, z); print(n, 'über Scheibe (senkrecht) mm', np.round(((P - g) * nn).sum(1) * 1000, 1)[::3].tolist(), 'Punkte', np.round(P[::4], 4).tolist())
print('Breite E1-E2', np.round(np.linalg.norm(P1 - P2, axis=1) * 1000, 1)[::4])
for a in (.60, .65, .68, .70, .72): print(a, np.round(WIND(a, np.array([-.8, -.6, -.4])), 4))
