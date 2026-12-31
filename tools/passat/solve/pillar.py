# A-Säule: wahre Lage (t,y,D) der Chrom-Außenkante aus vier Fotos
from line3 import *; import json
from scipy.interpolate import PchipInterpolator
A = [(1.985, .950), (2.05, .991), (2.10, 1.031), (2.15, 1.073), (2.20, 1.113), (2.25, 1.146), (2.30, 1.173), (2.40, 1.2215), (2.50, 1.2665), (2.60, 1.304), (2.70, 1.3345), (2.80, 1.355), (2.90, 1.3685), (3.0, 1.376), (3.13, 1.381)]
Q, N, U, K, u, e, r = solve('ring', A, ['p02', 'p24', 'p00', 'p08'], half=(-.012, .013), kind='down')
E = PchipInterpolator([1.98, 2.05, 2.10, 2.16, 2.22, 2.30, 2.40, 2.50, 2.60, 2.70, 2.85, 3.0, 3.17], np.array([-3, -3, -6, -13, -18, -17, -15.5, -15.5, -15.5, -13.5, -9, -4.5, 0]) / 1000)
e2 = E(Q[:, 0]); w = np.array([1, .5, .7, .4])[:, None]; u2 = ((U - e2 * K) * w).sum(0) / w.sum(0); u2 = gaussian_filter1d(u2, 5); P = Q + N * u2[:, None]; D = SK['ring'].val(Q[:, 0], Q[:, 1]) + e2
print('Rest je Foto mm', [np.round((U[k] - u2 - e2 * K[k])[::20] * 1000, 1).tolist() for k in range(4)])
m = P[:, 0] < 2.80; json.dump(np.c_[P[m], D[m]][::4].tolist(), open('pillar.json', 'w')); print(np.c_[P[m], D[m] + .916][::20].round(4).tolist())
