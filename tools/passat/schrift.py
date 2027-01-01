# Beschriftung als Geometrie: HILTI (Tür, Heckklappe), Telefonnummer und Internetadresse (Fondtür)
from tail import *
from side import ring, Dring
from mesh import *
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
import os
# Buchstabenproportionen des Schriftzugs (Anteile der Breite bzw. Höhe), aus dem Nutzerfoto ausgeglichen
S_, G_, LE, TB, TS, HU, HO, LH, TU, HW = .078, .017, .649, .579, .707, .275, .751, .480, .539, .136
def hilti_form():
    b = lambda u0, u1, v0=0., v1=1.: box(u0, v0, u1, v1); i0 = 2 * S_ + HW + G_; l0 = i0 + S_ + G_; i2 = 1 - S_
    return [unary_union([b(0, S_), b(S_ - 1e-6, S_ + HW + 1e-6, HU, HO), b(S_ + HW, 2 * S_ + HW)]), b(i0, i0 + S_), unary_union([b(l0, l0 + S_), b(l0, LE, 0, LH)]), unary_union([b(TB, .905, TU, 1), b(TS, TS + S_)]), b(i2, 1)]
def schrift(out, S, formen, lage, mat='white', off=.0006, side='C', tol=3e-4, simp=1e-5, hmax=None):
    """formen: Flächen in (u, v); lage(u, v) -> Flächenkoordinaten"""
    for p in formen:
        for g in (p.geoms if hasattr(p, 'geoms') else [p]):
            f = lambda r: np.stack(lage(*np.array(r.coords).T), 1)
            patch(out, mat, S, [(f(g.exterior), 'k')], holes=[[(f(h), 'k')] for h in g.interiors], off=off, side=side, tol=tol, simp=simp, hmin=.002, ang=30, ntol=8)
def zeichen(text, datei='/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', n=4):
    """Umrisse eines Texts, auf Breite 1 und Ziffern-/Oberlängenhöhe 1 gebracht"""
    from fontTools.ttLib import TTFont; from fontTools.pens.recordingPen import DecomposingRecordingPen
    F = TTFont(datei); gs, cm = F.getGlyphSet(), F.getBestCmap(); x = 0; P = []
    for c in text:
        g = cm[ord(c)]; pen = DecomposingRecordingPen(gs); gs[g].draw(pen); R = []; cur = None
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'qCurveTo':
                a = list(a); p0 = cur[-1]
                for k in range(len(a) - 1):
                    c1 = a[k]; e = a[k + 1] if k == len(a) - 2 else ((a[k][0] + a[k + 1][0]) / 2, (a[k][1] + a[k + 1][1]) / 2)
                    for s in np.linspace(0, 1, n + 1)[1:]: cur.append(((1 - s) ** 2 * p0[0] + 2 * s * (1 - s) * c1[0] + s * s * e[0], (1 - s) ** 2 * p0[1] + 2 * s * (1 - s) * c1[1] + s * s * e[1]))
                    p0 = e
            elif op == 'closePath': R.append(Polygon(cur).buffer(0))
        R.sort(key=lambda q: -q.area); A = None
        for q in R: A = q if A is None else (A.difference(q) if A.contains(q.representative_point()) else A.union(q))
        if A is not None: P.append((A, x))
        x += gs[g].width
    from shapely.affinity import affine_transform
    Q = [affine_transform(a, [1, 0, 0, 1, dx, 0]) for a, dx in P]; x0 = min(q.bounds[0] for q in Q); x1 = max(q.bounds[2] for q in Q); y1 = max(q.bounds[3] for q in Q); return [affine_transform(q, [1 / (x1 - x0), 0, 0, 1 / y1, -x0 / (x1 - x0), 0]) for q in Q]
def leiste_(t0, y0, B, H, m): return lambda u, v: (t0 + np.asarray(u) * B, y0 + m * np.asarray(u) * B + np.asarray(v) * H)
def rechts(t0, y0, B, H, m): return lambda u, v: (t0 + B - np.asarray(u) * B, y0 + m * (B - np.asarray(u) * B) + np.asarray(v) * H)     # rechte Fahrzeugseite: Text läuft nach vorn
def alle(out, q=1.):
    F = hilti_form(); T1_, T2_ = zeichen('0800-888 55 22'), zeichen('www.hilti.de')
    for fo, a in ((F, (2.0055, .5754, .9463, .1346, .0606)), (T1_, (3.2180, .7302, .5627, .0559, .0423)), (T2_, (3.2215, .6553, .4710, .0495, .0557))):
        schrift(out, ring, fo, leiste_(*a)); schrift(out, ring, fo, rechts(*a), side='R')
    schrift(out, tailS, F, lambda u, v: (.5368 - np.asarray(u) * .2285, .8094 + .0060 * np.asarray(u) * .2285 + np.asarray(v) * .0335), off=.0006)
