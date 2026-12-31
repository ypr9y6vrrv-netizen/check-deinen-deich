import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rect import *; from mesh import Surf, nz
def plane(T, B, C):
    T, B, C = map(np.array, (T, B, C)); v = nz((T - B).astype(float)); c = np.array(C, float)
    return Surf(lambda a, b: np.stack(np.broadcast_arrays(-np.asarray(a, float), c[1] + v[1] * np.asarray(b, float), c[2] + v[2] * np.asarray(b, float)), -1), lambda a, b: np.broadcast_to([0, 0, np.sign(c[2])], np.shape(np.asarray(a) + 0.) + (3,)))
bF = plane((0, .686, -2.193), (0, .545, -2.216), (0, .616, -2.209)); bR = plane((0, .958, 2.431), (0, .845, 2.445), (0, .901, 2.4385))
if __name__ == '__main__':
    I = [rect(bF, -.09, .09, -.09, .09, .28, p, (), .02) for p in ('p02', 'p00', 'p23')]; J = [rect(bR, -.075, .075, -.075, .075, .24, p, (), .02) for p in ('p03', 'p12', 'p20')]
    n = max(q.shape[0] for q in I + J); f = lambda q: np.pad(q, ((0, n - q.shape[0]), (0, n - q.shape[1] + 6), (0, 0))); cv2.imwrite(sys.argv[1], np.concatenate([np.concatenate([f(q) for q in K], 1) for K in (I, J)]))
