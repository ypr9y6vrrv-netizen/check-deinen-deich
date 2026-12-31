# Chromrahmen: Außen- und Innenkante entlang des ganzen Fensterbands aus den Fotos (Fläche fest)
from line3 import *; import json
np.set_printoptions(suppress=True, precision=1, linewidth=230)
pl = np.array(json.load(open('pillar.json')))[:, :2]
W = {'p02': 1., 'p03': 1., 'p24': .5, 'p00': .6, 'p20': .7}
def avg(P, phs, kind, half, out, step=.004):
    Q, N = path(P, step); U, pics = [], []
    for ph in phs:
        im, o = strip('ring', ph, Q, N, half, .5); u, q = track(im, o, kind); u = gaussian_filter1d(u, 4); U.append(u); v = im.transpose(1, 0, 2)[::-1].copy(); [cv2.circle(v, (i, int(round((o[-1] - u[i]) / .0005))), 0, (0, 0, 255), -1) for i in range(len(u))]; pics.append(np.pad(cv2.resize(v, None, fx=3, fy=3, interpolation=0), ((0, 6), (0, 0), (0, 0))))
    U = np.array(U); w = np.array([W[p] for p in phs])[:, None] * np.ones(U.shape); m = (U * w).sum(0) / w.sum(0)
    for _ in range(8): r = U - m; k = w / (1 + (r / .002) ** 2); m = (U * k).sum(0) / k.sum(0)
    cv2.imwrite(out, np.concatenate(pics)); [print(p, (U[i] * 1000)[::max(1, len(m) // 18)]) for i, p in enumerate(phs)]; m = gaussian_filter1d(m, 6); return Q + N * m[:, None]
TOP = np.r_[pl[:-3], [(2.80, 1.358), (2.90, 1.3695), (3.0, 1.3765), (3.13, 1.3815), (3.3, 1.3855), (3.6, 1.3865), (3.8, 1.383), (4.0, 1.377), (4.2, 1.369), (4.35, 1.361), (4.45, 1.3535)]]
BEL = [(1.985, .9345), (2.10, .940), (2.26, .951), (2.58, .971), (2.902, .990), (3.224, 1.007), (3.543, 1.022), (3.861, 1.036), (4.18, 1.048), (4.4, 1.054), (4.55, 1.060)]
if __name__ == '__main__':
    import sys
    R = {}
    if sys.argv[1] == 'o': R['CO'] = avg(TOP, ['p02', 'p03', 'p24'], 'down', (-.008, .008), 'w_o.png')
    if sys.argv[1] == 'i': R['CI'] = avg(TOP, ['p02', 'p03', 'p24'], 'up', (-.022, -.006), 'w_i.png')
    if sys.argv[1] == 'b': R['BL'] = avg(BEL, ['p02', 'p03', 'p24'], 'up', (-.006, .010), 'w_b.png')
    if sys.argv[1] == 'c': R['BU'] = avg(BEL, ['p02', 'p03', 'p24'], 'down', (.006, .024), 'w_c.png')
    for k, v in R.items(): json.dump(v.round(5).tolist(), open(f'win_{k}.json', 'w')); print(k, v[::25].round(4).tolist())
