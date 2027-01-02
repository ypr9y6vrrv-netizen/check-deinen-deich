# Bündelausgleich: Kameras (p02, p03 …) und 3D-Punkte gemeinsam aus abgelesenen Bildpunkten.
# Welt: x rechts, y oben, z nach hinten (vorn = -z), Ursprung Mitte Radstand auf der Straße.
import numpy as np, json, sys
WB = 2.786
def rot(r):
    t = np.linalg.norm(r)
    if t < 1e-9: return np.eye(3)
    k = r / t; K = np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def project(cam, X):
    # cam: rx ry rz tx ty tz f cx cy k1 ; Kamera schaut +z, y nach unten
    R = rot(cam[:3]); P = X @ R.T + cam[3:6]; z = P[:, 2]
    x, y = P[:, 0] / z, P[:, 1] / z; r2 = x * x + y * y; d = 1 + cam[9] * r2
    return np.stack([cam[6] * x * d + cam[7], cam[6] * y * d + cam[8]], 1), z
def look(eye, at, f, cx, cy):
    eye, at = np.array(eye, float), np.array(at, float); w = at - eye; w /= np.linalg.norm(w)
    r = np.cross(w, [0, 1, 0]); r /= np.linalg.norm(r); d = np.cross(w, r)   # rechts, unten, vorwärts
    R = np.stack([r, d, w]); t = -R @ eye
    from scipy.spatial.transform import Rotation
    return np.concatenate([Rotation.from_matrix(R).as_rotvec(), t, [f, cx, cy, 0]])
def eye(cam): return -rot(cam[:3]).T @ cam[3:6]
