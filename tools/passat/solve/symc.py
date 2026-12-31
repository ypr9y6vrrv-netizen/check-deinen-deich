# symmetrische Kurve aus einem einzigen Bild: linker und rechter Teil sind Spiegelbilder
import numpy as np, cv2, sys
from tri import C, project
from scipy.optimize import least_squares
def edge(name, pts, half=6, up=8, sign=0):
    """Linienzug auf die stärkste Helligkeitskante quer zur Linie ziehen"""
    im = cv2.GaussianBlur(cv2.cvtColor(cv2.imread(f'ref/{name}_1920.jpg'), cv2.COLOR_BGR2GRAY).astype(np.float32), (0, 0), 1.0); P = np.array(pts, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; s = np.arange(0, L[-1], 5.); Q = np.c_[np.interp(s, L, P[:, 0]), np.interp(s, L, P[:, 1])]; T = np.gradient(Q, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); N = np.c_[-T[:, 1], T[:, 0]]; h = np.arange(-half, half + .01, 1 / up); X = Q[:, None] + N[:, None] * h[None, :, None]; I = cv2.remap(im, X[..., 0].astype(np.float32), X[..., 1].astype(np.float32), cv2.INTER_CUBIC); G = np.gradient(I, axis=1) * (sign if sign else 1); G = np.abs(G) if not sign else G; G = G * np.exp(-(h / half) ** 2 * .7)
    j = G.argmax(1); return Q + N * h[j][:, None], G.max(1)
def solve(name, Lp, Rp, xs, y0=1.4, z0=1.98):
    """Lp: Linienzug links (x<0), Rp rechts, je als Bildpunkte; Ergebnis (x,y,z)"""
    cam = C[name]; out = []
    def dist(P, uv): A, B = P[:-1], P[1:]; d = B - A; u = np.clip(((uv - A) * d).sum(1) / (d * d).sum(1), 0, 1); r = uv - A - d * u[:, None]; i = (r ** 2).sum(1).argmin(); n = np.array([-d[i, 1], d[i, 0]]) / np.linalg.norm(d[i]); return r[i] @ n
    for x in xs:
        f = lambda q: [dist(Lp, project(cam, np.array([[-x, q[0], q[1]]]))[0][0]), dist(Rp, project(cam, np.array([[x, q[0], q[1]]]))[0][0])]; r = least_squares(f, [y0, z0], x_scale=.01, loss='soft_l1', f_scale=2); out.append((x, *r.x, np.abs(r.fun).max())); y0, z0 = r.x
    return np.array(out)
if __name__ == '__main__':
    np.set_printoptions(suppress=True, precision=3, linewidth=180)
    top = [(316, 97), (330, 90), (360, 85), (400, 81), (460, 79), (500, 79.5), (560, 81), (620, 84), (680, 88), (740, 96), (800, 107), (840, 116), (860, 122), (880, 133), (900, 145), (920, 160), (940, 177)]
    E, g = edge('p20', top, 5); print('p20 Kante', E[::8].round(1).tolist()); S = solve('p20', E, E, np.arange(0, .56, .05), 1.42, 1.98); print('p20 Hinterkante oben (x,y,z,Fehler)\n', S)
    lo = [(1160, 152), (1200, 146), (1240, 142), (1300, 138), (1360, 135), (1420, 134), (1480, 134), (1540, 135), (1600, 140), (1617, 146)]
    E, g = edge('p03', lo, 4); print('p03 Kante', E[::8].round(1).tolist()); S = solve('p03', E, E, np.arange(0, .47, .05), 1.37, 2.0); print('p03 Unterkante Blende\n', S)
    bl_t = [(1283, 126), (1290, 121), (1310, 117), (1340, 115.5), (1380, 114.5), (1420, 114), (1460, 114), (1500, 114.5), (1520, 116)]; bl_b = [(1282, 134), (1300, 133.5), (1350, 131.5), (1400, 130.5), (1450, 130), (1500, 130), (1518, 130)]
    for n, l in (('oben', bl_t), ('unten', bl_b)): E, g = edge('p03', l, 3); S = solve('p03', E, E, np.arange(0, .24, .05), 1.39, 2.0); print('Bremsleuchte', n, '\n', S)
