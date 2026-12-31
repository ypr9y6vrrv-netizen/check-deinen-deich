import numpy as np; from mesh import Out; import mesh, side
H = mesh.hem
def hem(out, mat, X, n, B, r, wall, wmat, floor, sd, steps=2):
    if len(B) > 700:
        L = np.linalg.norm(X[B[:, 0]] - X[B[:, 1]], axis=1); m = (X[B[:, 0]] + X[B[:, 1]]) / 2; s = L < .002; print(mat, 'Kanten', len(B), 'kurz', s.sum(), 'Länge', L.sum().round(2)); h, ez, ey = np.histogram2d(m[s][:, 2], m[s][:, 1], bins=12); i = np.argsort(-h.ravel())[:6]; [print('   z', ez[k // 12].round(3), 'y', ey[k % 12].round(3), int(h.ravel()[k])) for k in i]
    return H(out, mat, X, n, B, r, wall, wmat, floor, sd, steps)
mesh.hem = hem; o = Out(); side.side(o, A=5, ang=10, As=16, q=1.5)
