# Netzbau: Flächenstücke mit umgelegten Rändern, Profile entlang von Linien, Drehkörper
import numpy as np, triangle as tr, shapely
from shapely.geometry import Polygon, LineString, MultiPolygon, MultiLineString, Point
from shapely.ops import unary_union
nz = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
class Out:
    """gesammelte Dreiecke je Stoff; side: B = beidseitig gespiegelt, C = einmal wie angegeben, R = nur rechts (links beschrieben)"""
    def __init__(s): s.g = {}
    def add(s, mat, V, N, F, side='B', uv=None):
        V, N, F = np.asarray(V, float).reshape(-1, 3), np.asarray(N, float).reshape(-1, 3), np.asarray(F, int).reshape(-1, 3)
        if not len(F): return
        if side == 'R': V, N, F, side = V * [-1, 1, 1], N * [-1, 1, 1], F[:, ::-1], 'C'
        u = np.unique(F); r = -np.ones(len(V), int); r[u] = np.arange(len(u)); s.g.setdefault((mat, side), []).append((V[u], N[u], r[F], None if uv is None else np.asarray(uv, float).reshape(-1, 2)[u]))
    def tris(s): return {k: sum(len(q[2]) for q in v) * (2 if k[1] == 'B' else 1) for k, v in s.g.items()}
def simplify_line(P, tol=1e-4): return np.array(LineString(P).simplify(tol).coords)
def polys(g):
    if g.is_empty: return []
    return [q for q in getattr(g, 'geoms', [g]) if isinstance(q, Polygon) and q.area > 1e-7]
class Surf:
    """Fläche P(s,q) mit Normale nach außen (aus feinen Differenzen)"""
    def __init__(s, pos, ref, h=5e-5): s.pos, s.ref, s.h = pos, ref, h
    def __call__(s, a, b, off=0., fast=False):
        a, b = np.asarray(a, float), np.asarray(b, float); h = s.h; P = s.pos(a, b)
        if fast and np.ndim(off) == 0 and off == 0: return P
        n = nz(np.cross(s.pos(a + h, b) - s.pos(a - h, b), s.pos(a, b + h) - s.pos(a, b - h))); n = n * np.where((n * s.ref(a, b)).sum(-1, keepdims=True) < 0, -1, 1); P = P + n * off; return P if fast else (P, n)
def fine(S, Q, tol, off, lmax=.16, it=7):
    """Linienzug im Parameterraum so weit teilen, dass die Sehnen nah genug an der Fläche liegen"""
    Q = np.asarray(Q, float)
    for _ in range(it):
        M = (Q[1:] + Q[:-1]) / 2; X = S(np.r_[Q[:, 0], M[:, 0]], np.r_[Q[:, 1], M[:, 1]], off, True); A, m = X[:len(Q)], X[len(Q):]; bad = (np.linalg.norm(m - (A[1:] + A[:-1]) / 2, axis=1) > tol) | (np.linalg.norm(A[1:] - A[:-1], axis=1) > lmax)
        if not bad.any(): break
        i = np.where(bad)[0]; Q = np.insert(Q, i + 1, M[i], axis=0)
    return Q
def metrik(S, l, h, off=0., st=.0025):
    """Streifen um die Linie l, dessen halbe Breite h in der Fläche (nicht in den Parametern) gemessen ist: (Streifen, Stellen entlang l, halbe Breiten in Parametern)"""
    C = np.array(l.coords); s0 = np.r_[0, np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]; s = np.unique(np.r_[s0, np.linspace(0, s0[-1], max(2, int(s0[-1] / st)))]); s = s[np.r_[True, np.diff(s) > 2e-6]]; Q = np.c_[np.interp(s, s0, C[:, 0]), np.interp(s, s0, C[:, 1])]
    d = np.diff(Q, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; T = np.r_[d[:1], d[:-1] + d[1:], d[-1:]]; T /= np.maximum(np.linalg.norm(T, axis=1), 1e-9)[:, None]; N = np.c_[-T[:, 1], T[:, 0]]; e = 4e-4
    X = lambda R: S(R[:, 0], R[:, 1], off, True); jt, jn = (X(Q + T * e) - X(Q - T * e)) / (2 * e), (X(Q + N * e) - X(Q - N * e)) / (2 * e); w = h / np.maximum(np.linalg.norm(np.cross(jn, jt), axis=1) / np.linalg.norm(jt, axis=1), .5)
    k = np.exp(-((s[:, None] - s[None]) / .004) ** 2 / 2); w = (k * w).sum(1) / k.sum(1)      # leicht geglättet, damit die Kante ruhig bleibt
    knick = np.r_[True, (d[:-1] * d[1:]).sum(1) < .97, True]; A, B = Q + N * w[:, None], Q - N * w[:, None]
    return unary_union([Polygon([A[i], A[i + 1], B[i + 1], B[i]]).buffer(1e-7) for i in range(len(Q) - 1)] + [Point(q).buffer(r_) for q, r_ in zip(Q[knick], w[knick])]), s, w
def patch(out, mat, S, outer, holes=(), creases=(), aniso=1., tol=2.5e-4, off=0., gap=.0035, r=.0018, wall=.009, wmat='dark', floor=0., side='B', steps=1, hmax=None, uv=None, clip=None, ang=18, flip=False, simp=2.2e-4, ntol=1.8, hmin=.004):
    """Flächenstück. outer/holes: Liste von (Punkte, Art); Art 'g' = Fuge mit umgelegtem Rand, 'k' = glatte Kante ohne Umschlag, ('g', radius, spalt) für eigene Maße"""
    segs = []; ring = lambda L: np.concatenate([np.asarray(p, float)[:, :2] for p, *_ in L]); kind = lambda k: (k if isinstance(k, tuple) else (k, r, gap))
    P0 = Polygon(ring(outer), [ring(h) for h in holes]).buffer(0)
    for L in [outer, *holes]:
        for p, *k in L: k = kind(k[0] if k else 'g'); segs.append((LineString(np.asarray(p, float)[:, :2]), k))
    if clip is not None: P0 = P0.intersection(clip)
    mk = {i: metrik(S, l, k[2] / 2 + k[1], off) for i, (l, k) in enumerate(segs) if k[0] == 'm'}      # 'm' = wie 'g', aber Maße in der (schrägen) Fläche
    cut = [l.buffer(k[2] / 2 + k[1]) for l, k in segs if k[0] == 'g' and k[2] / 2 + k[1] > 0] + [q[0] for q in mk.values()]
    P1 = P0.difference(unary_union(cut)) if cut else P0; sc = np.array([1 / aniso, 1.])
    for poly in polys(P1.simplify(simp)):
        LS, H = [], []
        def loop(R):
            R = np.array(R.coords)[:-1]; keep = np.linalg.norm(R - np.roll(R, 1, 0), axis=1) > 1e-5; R = R[keep]; LS.append(LineString(fine(S, np.r_[R, R[:1]], tol, off)))
        loop(poly.exterior)
        for h in poly.interiors: loop(h); H.append(Polygon(h).representative_point().coords[0])
        nb = len(LS)
        for c, w in creases:
            c = LineString(np.asarray(c, float)[:, :2]).simplify(simp)
            for l in ([c] if not w else [c.offset_curve(w), c.offset_curve(-w)]):
                g = l.intersection(poly.buffer(1e-4))
                for q in getattr(g, 'geoms', [g]):
                    if q.is_empty or q.length < .004: continue
                    LS.append(LineString(fine(S, np.array(q.coords), tol, off)))
        # alle Zwangslinien sauber an ihren Schnittpunkten teilen
        if len(LS) > nb: U = shapely.union_all(LS, grid_size=2e-5); U = [np.array(g.coords) for g in getattr(U, 'geoms', [U])]
        else: U = [np.array(g.coords) for g in LS]
        ix, V, E = {}, [], set(); pb = poly.buffer(5e-5)
        def vid(p):
            k = (round(p[0], 6), round(p[1], 6))
            if k not in ix: ix[k] = len(V); V.append(p)
            return ix[k]
        for g in U:
            for p, r_ in zip(g[:-1], g[1:]):
                if len(LS) > nb and not pb.contains(Point((p + r_) / 2)): continue
                i, j = vid(p), vid(r_)
                if i != j: E.add((min(i, j), max(i, j)))
        d = dict(vertices=np.array(V) * sc, segments=np.array(sorted(E)))
        if H: d['holes'] = np.array(H) * sc
        T = tr.triangulate(d, f'pq{ang}')
        for it in range(7):
            v = T['vertices'] / sc; f = T['triangles']; X = S(v[:, 0], v[:, 1], off, True); m = [(v[f[:, i]] + v[f[:, (i + 1) % 3]]) / 2 for i in range(3)] + [v[f].mean(1)]; e = np.zeros(len(f)); s_ = [(X[f[:, i]] + X[f[:, (i + 1) % 3]]) / 2 for i in range(3)] + [X[f].mean(1)]
            nv = S(v[:, 0], v[:, 1], off)[1]; nm = [(nv[f[:, i]] + nv[f[:, (i + 1) % 3]]) for i in range(3)] + [nv[f].sum(1)]; le = np.sqrt(np.abs(np.linalg.norm(np.cross(X[f[:, 1]] - X[f[:, 0]], X[f[:, 2]] - X[f[:, 0]]), axis=1)))
            for a, b, nn in zip(m, s_, nm): Xm, nt = S(a[:, 0], a[:, 1], off); e = np.maximum(e, np.linalg.norm(Xm - b, axis=1)); e = np.maximum(e, tol * np.degrees(np.arccos(np.clip((nz(nn) * nt).sum(1), -1, 1))) / (ntol * np.maximum(1, .02 / np.maximum(le, 1e-4))))
            A = np.abs(np.cross(np.c_[(v[f[:, 1]] - v[f[:, 0]]) * sc, np.zeros(len(f))], np.c_[(v[f[:, 2]] - v[f[:, 0]]) * sc, np.zeros(len(f))])[:, 2]) / 2; bad = (e > tol) & (le > hmin)
            if hmax: bad |= A > hmax ** 2 / 2 / aniso
            if not bad.any() or it == 6: break
            T = tr.triangulate(dict(vertices=T['vertices'], segments=T['segments'], triangles=f, triangle_max_area=np.where(bad, A / np.clip(e / tol, 2, 6), -1)[:, None], **({'holes': d['holes']} if H else {})), f'rpq{ang}a')
        v = T['vertices'] / sc; f = T['triangles'].astype(int); X, n = S(v[:, 0], v[:, 1], off); g = np.cross(X[f[:, 1]] - X[f[:, 0]], X[f[:, 2]] - X[f[:, 0]]); w = (g * n[f].mean(1)).sum(1) < 0; f[w] = f[w][:, ::-1]
        if flip: out.add(mat, X, -n, f[:, ::-1], side, None if uv is None else uv(v)); continue
        out.add(mat, X, n, f, side, None if uv is None else uv(v))
        # Rand: umgelegte Kante, dunkle Wand, Boden
        e = np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); key = {tuple(q) for q in e.tolist()}; B = np.array([q for q in e.tolist() if (q[1], q[0]) not in key])
        md = (v[B[:, 0]] + v[B[:, 1]]) / 2; best = np.full(len(B), 1e9); kd = np.zeros(len(B), int)
        for i, (l, k) in enumerate(segs): dd = np.array([l.distance(Point(p)) for p in md]) - (np.interp([l.project(Point(p)) for p in md], *mk[i][1:]) if i in mk else k[2] / 2 + k[1] if k[0] == 'g' else 0); q = np.abs(dd) < best - 1e-7; best[q] = np.abs(dd)[q]; kd[q] = i
        for rk in {segs[i][1] for i in kd}:
            if rk[0] not in 'gm': continue
            b = B[[segs[i][1] == rk for i in kd]]; hem(out, mat, X, n, b, rk[1], wall if len(rk) < 4 else rk[3], wmat if len(rk) < 5 else rk[4], floor if len(rk) < 6 else rk[5], side, steps, v)
def hem(out, mat, X, n, B, r, wall, wmat, floor, side, steps=2, uv=None):
    """Rand entlang der gerichteten Kanten B (Fläche links davon) um 90 Grad nach innen legen"""
    d = nz(X[B[:, 1]] - X[B[:, 0]]); o = np.zeros_like(X); oe = nz(np.cross(d, (n[B[:, 0]] + n[B[:, 1]]) / 2)); np.add.at(o, B[:, 0], oe); np.add.at(o, B[:, 1], oe); u = np.unique(B); ix = -np.ones(len(X), int); ix[u] = np.arange(len(u)); P, N, O = X[u], n[u], nz(o[u] - n[u] * (o[u] * n[u]).sum(1, keepdims=True)); e = ix[B]; m = len(u)
    # Gehrung an Ecken
    c = np.ones(m); q = np.minimum(1.6, 1 / np.maximum((O[e[:, 0]] * oe).sum(1), .3)); np.maximum.at(c, e[:, 0], q); q = np.minimum(1.6, 1 / np.maximum((O[e[:, 1]] * oe).sum(1), .3)); np.maximum.at(c, e[:, 1], q); c = c[:, None]
    Vs, Ns = [P], [N]
    if r > 0:
        for i in range(1, steps + 1): a = np.pi / 2 * i / steps; Vs.append(P + O * c * r * np.sin(a) - N * r * (1 - np.cos(a))); Ns.append(nz(N * np.cos(a) + O * np.sin(a)))
        out.add(mat, np.concatenate(Vs), np.concatenate(Ns), quads(e, m, steps), side)
    if callable(wall): wall = np.asarray(wall(uv[u]), float)[:, None]      # Wandtiefe je Ort
    if np.max(wall) > 0:
        W = [Vs[-1], Vs[-1] - N * wall]; NN = [O, O]
        out.add(wmat, np.concatenate(W), np.concatenate(NN), quads(e, m, 1), side)
        if floor: W2 = [W[1], W[1] + O * c * floor]; out.add(wmat, np.concatenate(W2), np.concatenate([N, N]), quads(e, m, 1), side)
def quads(e, m, k): F = []; [F.extend([np.c_[e[:, 1] + i * m, e[:, 0] + i * m, e[:, 0] + (i + 1) * m], np.c_[e[:, 1] + i * m, e[:, 0] + (i + 1) * m, e[:, 1] + (i + 1) * m]]) for i in range(k)]; return np.concatenate(F)
def grid(out, mat, G, side='B', sharp=(), flip=False, ref=None, closed=False, uv=None, wrap=False, tol=0):
    """Fläche aus Punktreihen G (Reihen × Punkte × 3); sharp = Reihen mit harter Kante; ref = grobe Außenrichtung"""
    G = np.asarray(G, float); cuts = [0] + sorted(i for i in sharp if 0 < i < len(G) - 1) + [len(G) - 1]
    for a, b in zip(cuts, cuts[1:]):
        g = G[a:b + 1]; r, c = g.shape[:2]
        du = np.gradient(g, axis=1) if not closed else (np.roll(g, -1, 1) - np.roll(g, 1, 1)); dv = np.gradient(g, axis=0) if r > 1 else 0 * g
        if wrap and len(cuts) == 2: dv = np.roll(g, -1, 0) - np.roll(g, 1, 0); dv[0] = dv[-1] = g[1] - g[-2]
        n = np.cross(du, dv); bad = np.linalg.norm(n, axis=2) < 1e-13
        if bad.any():
            q = nz(n); 
            for i, j in zip(*np.where(bad)): w = q[max(i - 1, 0):i + 2, max(j - 1, 0):j + 2].reshape(-1, 3); n[i, j] = w.sum(0)
        n = nz(n); f = 1
        if ref is not None: R = ref if callable(ref) else (lambda p: np.asarray(ref, float)); f = np.sign((n * R(g)).sum(-1).mean()) or 1
        if flip: f = -f
        i = np.arange(r * c).reshape(r, c); j = np.roll(i, -1, 1) if closed else i[:, 1:]; i = i if closed else i[:, :-1]; F = np.r_[np.c_[i[:-1].ravel(), j[:-1].ravel(), i[1:].ravel()], np.c_[j[:-1].ravel(), j[1:].ravel(), i[1:].ravel()]]
        if f < 0: F = F[:, ::-1]
        V = g.reshape(-1, 3); A = np.linalg.norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]), axis=1); out.add(mat, V, n.reshape(-1, 3) * f, F[A > 1e-12], side, None if uv is None else np.asarray(uv)[a:b + 1].reshape(-1, 2))
def frame(P, N, closed=False):
    P, N = np.asarray(P, float), np.asarray(N, float); T = nz(np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else nz(np.gradient(P, axis=0)); N = np.broadcast_to(N, P.shape); N = nz(N - T * (N * T).sum(1, keepdims=True)); return T, N, np.cross(T, N)
def sweep(out, mat, P, N, prof, side='B', closed=False, ring=False, caps=True, ang=35, scale=None, flip=False):
    """Profil [(quer, hoch)] entlang P mit Hochrichtung N; Kanten schärfer als ang bleiben hart"""
    prof = np.asarray(prof, float); T, N, B = frame(P, N, closed); sc = np.ones((len(P), 2)) if scale is None else np.asarray(scale, float).reshape(len(P), -1) * np.ones((1, 2)); Q = prof if not ring else np.r_[prof, prof[:1]]
    G = np.array([P + B * (q[0] * sc[:, :1]) + N * (q[1] * sc[:, 1:]) for q in Q]); d = nz(np.diff(Q, axis=0)); cs = [i for i in range(1, len(Q) - 1) if d[i] @ d[i - 1] < np.cos(np.radians(ang))]; mid = prof.mean(0)
    # Umlaufsinn: Normale vom Profilinneren weg
    ar = np.sum(Q[:-1, 0] * Q[1:, 1] - Q[1:, 0] * Q[:-1, 1]) if ring else None
    cut = [0] + cs + [len(Q) - 1]
    for a, b in zip(cut, cut[1:]):
        g = G[a:b + 1]; e = nz(np.diff(Q[a:b + 1], axis=0)); en = np.stack([e[:, 1], -e[:, 0]], 1); vn = np.zeros((b - a + 1, 2)); vn[:-1] += en; vn[1:] += en
        if ring and a == 0 and b == len(Q) - 1: vn[0] = vn[-1] = en[0] + en[-1]
        vn = nz(vn); s = -1 if (ring and ar < 0) != flip else 1
        nn = (B[None] * vn[:, None, :1] + N[None] * vn[:, None, 1:]) * s; r, c = g.shape[:2]; i = np.arange(r * c).reshape(r, c); j = np.roll(i, -1, 1) if closed else i[:, 1:]; i = i if closed else i[:, :-1]; F = np.r_[np.c_[i[:-1].ravel(), j[:-1].ravel(), i[1:].ravel()], np.c_[j[:-1].ravel(), j[1:].ravel(), i[1:].ravel()]]; V = g.reshape(-1, 3); nn = nn.reshape(-1, 3); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); w = (fn * nn[F[:, 0]]).sum(1) < 0; F[w] = F[w][:, ::-1]; A = np.linalg.norm(fn, axis=1); out.add(mat, V, nn, F[A > 1e-13], side)
    if caps and ring and not closed:
        t = tr.triangulate(dict(vertices=prof, segments=np.c_[np.arange(len(prof)), np.roll(np.arange(len(prof)), -1)]), 'p'); f = t['triangles'].astype(int); vv = t['vertices']
        for e, sg in ((0, -1), (-1, 1)):
            V = P[e] + B[e] * (vv[:, :1] * sc[e, 0]) + N[e] * (vv[:, 1:] * sc[e, 1]); n = np.broadcast_to(T[e] * sg, V.shape); q = f.copy(); w = (np.cross(V[q[:, 1]] - V[q[:, 0]], V[q[:, 2]] - V[q[:, 0]]) @ (T[e] * sg)) < 0; q[w] = q[w][:, ::-1]; out.add(mat, V, n, q, side)
def revolve(out, mat, prof, C, ax, up, seg=48, side='B', a0=0., a1=2 * np.pi, ang=35, flip=False):
    """Drehkörper: Profil [(Radius, Höhe entlang ax)] um C"""
    ax = nz(np.asarray(ax, float)); u = nz(np.asarray(up, float) - ax * (np.asarray(up, float) @ ax)); w = np.cross(ax, u); full = abs(a1 - a0 - 2 * np.pi) < 1e-6; th = np.linspace(a0, a1, seg + 1); D = np.cos(th)[:, None] * u + np.sin(th)[:, None] * w; prof = np.asarray(prof, float); d = nz(np.diff(prof, axis=0)); cs = [i for i in range(1, len(prof) - 1) if d[i] @ d[i - 1] < np.cos(np.radians(ang))]; cut = [0] + cs + [len(prof) - 1]
    for a, b in zip(cut, cut[1:]):
        p = prof[a:b + 1]; e = nz(np.diff(p, axis=0)); en = np.stack([-e[:, 1], e[:, 0]], 1) * (-1 if flip else 1); vn = np.zeros_like(p); vn[:-1] += en; vn[1:] += en; vn = nz(vn); V = np.asarray(C, float) + D[None] * p[:, None, :1] + ax * p[:, None, 1:]; N = D[None] * vn[:, None, :1] + ax * vn[:, None, 1:]; r, c = V.shape[:2]; i = np.arange(r * c).reshape(r, c); F = np.r_[np.c_[i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, :-1].ravel()], np.c_[i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel()]]; V, N = V.reshape(-1, 3), N.reshape(-1, 3); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); q = (fn * N[F].mean(1)).sum(1) < 0; F[q] = F[q][:, ::-1]; out.add(mat, V, N, F[np.linalg.norm(fn, axis=1) > 1e-13], side)
def plate(out, mat, pts, h0, h1, to3, side='B', holes=(), bevel=0., bmat=None):
    """Ebene Kontur (2D) von h0 bis h1 ausziehen; to3(xy, h) -> 3D"""
    pg = Polygon(pts, holes).buffer(0); top = pg.buffer(-bevel) if bevel else pg
    for q in polys(top):
        R = [np.array(q.exterior.coords)[:-1]] + [np.array(h.coords)[:-1] for h in q.interiors]; V = np.concatenate(R); E = []; n0 = 0
        for r in R: E.append(np.c_[np.arange(len(r)), np.roll(np.arange(len(r)), -1)] + n0); n0 += len(r)
        d = dict(vertices=V, segments=np.concatenate(E))
        if q.interiors: d['holes'] = np.array([Polygon(h).representative_point().coords[0] for h in q.interiors])
        t = tr.triangulate(d, 'p'); f = t['triangles'].astype(int); X = to3(t['vertices'], h1); n = to3(t['vertices'], h1 + 1e-4) - X; n = nz(n); g = (np.cross(X[f[:, 1]] - X[f[:, 0]], X[f[:, 2]] - X[f[:, 0]]) * n[f[:, 0]]).sum(1) < 0; f[g] = f[g][:, ::-1]; out.add(mat, X, n, f, side)
    def wall(R, sgn):
        R = np.array(R.coords)[:-1]; m = len(R); e = np.roll(R, -1, 0) - R; o = nz(np.c_[e[:, 1], -e[:, 0]]) * sgn
        inn = np.array([np.array(LineString([a, b]).interpolate(.5, normalized=True).coords[0]) for a, b in zip(R, np.roll(R, -1, 0))])
        for lv in ([(0, h0, 0, h1 - bevel), (0, h1 - bevel, bevel, h1)] if bevel else [(0, h0, 0, h1)]):
            A0, A1 = to3(R - o * 0, lv[1]), to3(np.roll(R, -1, 0), lv[1]); k = lv[2]
            vo = nz(o + np.roll(o, 1, 0)); vo = vo / np.maximum((vo * o).sum(1, keepdims=True), .4); Rk = R - vo * k; B0, B1 = to3(Rk, lv[3]), to3(np.roll(Rk, -1, 0), lv[3]); V = np.concatenate([A0, A1, B0, B1]); n = np.cross(A1 - A0, B0 - A0); c = to3(R + o * 1e-3, lv[1]) - A0; n = nz(n) * np.sign((n * c).sum(1, keepdims=True) + 1e-15); i = np.arange(m); F = np.r_[np.c_[i, i + m, i + 2 * m], np.c_[i + m, i + 3 * m, i + 2 * m]]; N = np.tile(n, (4, 1)); w = (np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) * N[F[:, 0]]).sum(1) < 0; F[w] = F[w][:, ::-1]; out.add(bmat or mat, V, N, F, side)
    for q in polys(pg):
        ccw = q.exterior.is_ccw; wall(q.exterior, 1 if ccw else -1)
        for h in q.interiors: wall(h, -1 if h.is_ccw else 1)
def resamp(P, n, k=.06):
    """Linienzug auf n Punkte: Schritte nach Länge plus Drehung, damit Ecken zweier paralleler Linien zueinander finden"""
    P = np.asarray([p[:2] for p in P], float); d = np.diff(P, axis=0); l = np.linalg.norm(d, axis=1); a = np.arctan2(d[:, 1], d[:, 0]); da = np.abs((np.diff(a) + np.pi) % (2 * np.pi) - np.pi); w = l.copy(); w[:-1] += da * k / 2; w[1:] += da * k / 2; s = np.r_[0, np.cumsum(w)]; t = np.linspace(0, s[-1], n); return np.c_[np.interp(t, s, P[:, 0]), np.interp(t, s, P[:, 1])]
def strip(out, mat, S, A, B, prof, n=80, side='B', sharp=(), k=.06, uv=None, ends=0.):
    """Leiste auf der Fläche S zwischen den Linien A und B; prof = [(Anteil von A nach B, Höhe über der Fläche)]; ends = Tiefe der Stirnseiten"""
    A, B = resamp(A, n, k), resamp(B, n, k); R = []; m = S(*((A + B) / 2).T)[1]
    for w, h in prof: q = A + (B - A) * w; P, _ = S(q[:, 0], q[:, 1]); R.append(P + m * h)
    R = np.array(R); grid(out, mat, R, side, sharp, ref=lambda g: np.broadcast_to(m, g.shape), uv=uv)
    if ends:
        for e in (0, -1):
            c = R[:, e]; t = nz(R[:, 0] - R[:, 1]).mean(0) if e == 0 else nz(R[:, -1] - R[:, -2]).mean(0); lo = c - m[e] * ends; G = np.array([c, lo]); grid(out, mat, G, side, ref=t)
    return R
class Rund:
    """Fläche mit gerundeten Kanten: Normale über +-w quer zu den Kantenzügen stetig gedreht"""
    def __init__(s, S, K): s.S, s.K = S, K
    def __call__(s, t, q, off=0., fast=False):
        if fast: return s.S(t, q, off, True)
        P, N = s.S(t, q, off); t, q = np.broadcast_arrays(np.asarray(t, float), np.asarray(q, float)); sh = t.shape; X = np.c_[t.ravel(), q.ravel()]; N = N.reshape(-1, 3).copy()
        for L_, w in s.K:
            A, D = L_[:-1], np.diff(L_, axis=0); u = np.clip(((X[:, None] - A) * D).sum(-1) / (D * D).sum(-1), 0, 1); C = A + D * u[..., None]; r = np.linalg.norm(X[:, None] - C, axis=-1); j = r.argmin(1); i = np.where(r[np.arange(len(X)), j] < w)[0]
            if not len(i): continue
            j = j[i]; c = C[i, j]; n = nz(np.c_[-D[j, 1], D[j, 0]]); v = X[i] - c; d = (v * n).sum(1); ok = np.abs(np.linalg.norm(v, axis=1) - np.abs(d)) < 1e-4; i, c, n, d = i[ok], c[ok], n[ok], d[ok]; m = ((d + w) / (2 * w))[:, None]; a, b = (s.S(*(c + n * k * w).T)[1] for k in (-1, 1)); N[i] = nz(a * (1 - m) + b * m)
        return P, N.reshape(sh + (3,))
def backing(out, S, P, w=.006, d=.0085, n=None, mat='dark', side='B'):
    """dunkler Streifen hinter einer Fuge, damit man nicht hindurchsieht"""
    P = np.asarray([p[:2] for p in P], float); L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); Q = resamp(P, n or max(3, int(L / .035)), .03); t = nz(np.gradient(Q, axis=0)); o = np.c_[-t[:, 1], t[:, 0]]; A, B = Q + o * w, Q - o * w; m = S(Q[:, 0], Q[:, 1])[1]; grid(out, mat, np.array([S(q[:, 0], q[:, 1], 0, True) - m * d for q in (A, B)]), side, ref=lambda g: np.broadcast_to(m, g.shape))
