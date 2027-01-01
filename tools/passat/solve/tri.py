# 3D-Kurven aus zwei verfolgten Linienzügen: zu jedem Punkt der einen Linie die Epipolarlinie mit der anderen schneiden
import numpy as np, json, pickle, sys
from ba import *
S = pickle.load(open('s2.pkl', 'rb')); C = S['C']; X = S['X']
import os as _os
C['p11'] = np.load(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'kam_p11.npy'))
_u = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'kam_uu.npy')
if _os.path.exists(_u): C['uu'] = np.load(_u)      # Nutzerfoto, 5,517-fach vergrößert
_u = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'kam_p39.npy')
if _os.path.exists(_u): C['p39'] = np.load(_u)     # Cockpitfoto
_u = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'kam_p23.npy')
if _os.path.exists(_u): C['p23'] = np.load(_u)     # Frontfoto, mit Verzeichnung und Symmetrie nachbestimmt (kam23b.py)
def ray(cam, uv):
    uv = np.atleast_2d(uv); x = (uv - cam[7:9]) / cam[6]; r2 = (x ** 2).sum(1)
    for _ in range(3): x = (uv - cam[7:9]) / cam[6] / (1 + cam[9] * (x ** 2).sum(1))[:, None]
    d = np.c_[x, np.ones(len(x))] @ rot(cam[:3]); return eye(cam), d / np.linalg.norm(d, axis=1, keepdims=True)
def curve3(a, La, b, Lb, n=40):
    La, Lb = np.array(La), np.array(Lb); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(La, axis=0), axis=1))]; q = np.linspace(L[0] + 1, L[-1] - 1, n)
    P = np.c_[np.interp(q, L, La[:, 0]), np.interp(q, L, La[:, 1])]; ea, da = ray(a, P); eb = eye(b); out = []
    for p, d in zip(P, da):
        # Punkte auf dem Sehstrahl in Bild b abbilden -> Epipolargerade
        T = np.linspace(4, 14, 400); uv, z = project(b, ea + d * T[:, None]); best = None
        # Schnitt der abgebildeten Strecke mit Lb
        dx = uv[None, :, :] - Lb[:, None, :]; D = (dx ** 2).sum(2); i = np.argmin(D.min(1)); j = np.argmin(D[i])
        if D[i, j] > 9: out.append([np.nan] * 3); continue
        # Feinschnitt
        e, f = ray(b, Lb[i]); w = f[0]; A = np.array([[d @ d, -d @ w], [d @ w, -w @ w]]); s = np.linalg.solve(A, [(e - ea) @ d, (e - ea) @ w]); out.append(((ea + d * s[0]) + (e + w * s[1])) / 2)
    return np.array(out)
if __name__ == '__main__':
    R = json.load(open('traced.json')); np.set_printoptions(suppress=True, linewidth=150)
    for g in ('gapA', 'gapB', 'gapC'):
        c = curve3(C['p03'], R[g + '|p03'], C['p02'], R[g + '|p02'], 26); print(g); print(np.round(c, 3).tolist())
