# Backen, Schritt 3: Umgebungsverdeckung je Eckpunkt (Strahlenverfolgung) und kompakt packen -> src/vehicles/passat-mesh.js
import sys, os, re, json, zlib, base64; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H_)
import numpy as np
from scipy.stats import qmc
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
AUS = os.path.join(H_, '..', 'back'); L = json.load(open(AUS + '/liste.json')); ST = L['stoffe']; ZIEL = sys.argv[1]
lies = lambda n: (np.fromfile(f'{AUS}/{n}.v2', '<f4').reshape(-1, 8).astype(float), np.fromfile(f'{AUS}/{n}.i2', '<u4').reshape(-1, 3).astype(int), np.fromfile(f'{AUS}/{n}.m2', 'u1'))
T = {q['n']: (q, *lies(q['n'])) for q in L['B']}; KLAR = ('glas', 'klar', 'rotglas'); nz = lambda v: v / (np.linalg.norm(v, axis=-1, keepdims=True) + 1e-12)
SPUR, AX, HUB = (1.584, 1.568), 1.393, .322
def netz(V, F, n, S): S[0].append(V); S[1].append(F + n[0]); n[0] += len(V)
def szene(S): s = rs.EmbreeScene(); TriangleMesh(s, np.concatenate(S[0]).astype(np.float32), np.concatenate(S[1]).astype(np.int32)); return s
def wagen(S, n):
    for q, V, F, M in T.values():
        if q['teil'] != 'kar' or q['g'] in KLAR: continue
        netz(V[:, :3], F, n, S)
        if q['s'] == 'B': netz(V[:, :3] * [-1, 1, 1], F[:, ::-1], n, S)
def drehz(P, a): c, s = np.cos(a), np.sin(a); return np.stack([P[..., 0] * c - P[..., 1] * s, P[..., 0] * s + P[..., 1] * c, P[..., 2]], -1)
def setz(P, sd, i, pos=True): X = np.stack([P[..., 2] * sd, P[..., 1], -P[..., 0] * sd], -1); return X + [sd * (SPUR[i] / 2 + .0825), HUB, (-AX, AX)[i]] if pos else X
RT = lambda i: ['rad_f', 'rad_r', ('rad_b', 'rad_b2')[i]]
def rad(S, n, i, sd, phi):
    for t in RT(i): _, V, F, M = T[t + '_stoff_C']; netz(setz(drehz(V[:, :3], phi), sd, i), F if sd > 0 else F[:, ::-1], n, S)
    _, V, F, M = T[('rad_s', 'rad_s2')[i] + '_stoff_C']; netz(setz(drehz(V[:, :3], 0 if (sd > 0) == (i == 1) else np.pi), sd, i), F, n, S)
def boden(o, d):
    """Licht vom Boden: unter dem Wagen dunkel, nach außen heller"""
    t = np.where(d[:, 1] < -1e-3, o[:, 1] / np.maximum(-d[:, 1], 1e-3), 0); g = o + d * t[:, None]; a = np.hypot(np.maximum(np.abs(g[:, 0]) - .88, 0), np.maximum(np.maximum(-2.2 - g[:, 2], g[:, 2] - 2.45), 0)); x = np.clip(a / 1.1, 0, 1); return np.where(d[:, 1] < -1e-3, .12 + .88 * x * x * (3 - 2 * x), 1.)
def verdeckung(s, P, N, n=256, ab=.0011, weit=3.):
    """Anteil des ungehindert einfallenden Umgebungslichts (cosinusgewichtet)"""
    U = qmc.Sobol(2, seed=7).random(n); r = np.sqrt(U[:, 0]); R = np.zeros(len(P)); rng = np.random.default_rng(3); sh = rng.random(len(P)) * 2 * np.pi
    a = np.where(np.abs(N[:, 1:2]) < .9, [[0, 1., 0]], [[1., 0, 0]]); t = nz(np.cross(a, N)); b = np.cross(N, t); B = max(1, 400000 // n)
    for j in range(0, len(P), B):
        k = slice(j, j + B); w = U[:, 1][None] * 2 * np.pi + sh[k][:, None]; d = (t[k][:, None] * (r * np.cos(w))[..., None] + b[k][:, None] * (r * np.sin(w))[..., None] + N[k][:, None] * np.sqrt(np.maximum(1 - U[:, 0], 1e-6))[None, :, None]).reshape(-1, 3); o = np.repeat(P[k] + N[k] * ab, n, 0) + d * 2e-4
        h = s.run(o.astype(np.float32), d.astype(np.float32), output=True); f = (h['primID'] < 0) | (h['tfar'] > weit); R[k] = (f * boden(o, d)).reshape(-1, n).mean(1)
    return R
S, n = ([], []), [0]; wagen(S, n); [rad(S, n, i, sd, .2) for i in (0, 1) for sd in (1, -1)]; sz = szene(S); AO = {}
for k, (q, V, F, M) in T.items():
    if q['teil'] == 'kar' and q['g'] not in KLAR: AO[k] = verdeckung(sz, V[:, :3], nz(V[:, 3:6]), 1024 if q['g'] == 'lack' else 256)
# Gehäuse der Rückleuchte: gleichmäßiges Licht statt Schattenflecken je Eckpunkt
for k, (q, V, F, M) in T.items():
    if k in AO and q['teil'] == 'kar' and q['g'] in ('stoff', 'rueck'):
        for n_, w_ in (('lampK', .50), ('lampKi', .52), ('lampKd', .45), ('tail3', .55), ('tail2', .80), ('lampW2', .85), ('lampG', .75)):
            if n_ in ST: m = (M == ST.index(n_)) & (V[:, 2] > 1.9); AO[k][m] = w_
        for n_, w_ in (('comb', .66), ('lampG', .60), ('lampK2', .58), ('lampS', .50), ('silver', .76), ('mirror', .70), ('lampB', .62), ('white', .95)):
            if n_ in ST: m = (M == ST.index(n_)) & (V[:, 2] < -1.70); AO[k][m] = w_
        if 'trich' in ST: m = M == ST.index('trich'); AO[k][m] = .46 + .06 * AO[k][m]
# Hinter Kennzeichenhalter und Schild liegende Lackpunkte wären fast schwarz gebacken und würden als Flecken über große Dreiecke verschmieren
for k, (q, V, F, M) in T.items():
    if k in AO and 'paint' in ST:
        m = (M == ST.index('paint')) & (np.abs(V[:, 2]) > 2.15) & (np.abs(V[:, 0]) < .40) & (V[:, 1] > np.where(V[:, 2] > 0, .66, .34)) & (V[:, 1] < np.where(V[:, 2] > 0, .84, .58)); AO[k][m] = np.maximum(AO[k][m], .74)
K = 6
for t, ii in (('rad_f', (0, 1)), ('rad_r', (0, 1)), ('rad_b', (0,)), ('rad_b2', (1,)), ('rad_s', (0,)), ('rad_s2', (1,))):
    _, V, F, M = T[t + '_stoff_C']; A = np.zeros(len(V)); ph = [0.] if 'rad_s' in t else np.arange(K) * 2 * np.pi / K + .1
    for i in ii:
        for p in ph: S, n = ([], []), [0]; wagen(S, n); rad(S, n, i, 1, p); w = p if 'rad_s' not in t else (0 if i == 1 else np.pi); A += verdeckung(szene(S), setz(drehz(V[:, :3], w), 1, i), setz(drehz(nz(V[:, 3:6]), w), 1, i, False), 128 if 'rad_s' not in t else 256) / len(ph) / len(ii)
    AO[t + '_stoff_C'] = A
# ---- packen
zz = lambda d: np.where(d < 0, -2 * d - 1, 2 * d).astype(np.int64); by = []; lg = 0
def puts(a): global lg; a = np.asarray(a, np.uint8).tobytes(); by.append(a); lg += len(a)
def delta(a, zwei): z = zz((np.diff(np.r_[0, a.astype(np.int64)]) + 32768) % 65536 - 32768); assert z.max() < 65536 and (zwei or z.max() < 256), z.max(); puts(z & 255); zwei and puts(z >> 8)
def okt(N, b):
    N = N / np.abs(N).sum(1, keepdims=True); x, y = N[:, 0], N[:, 1]; m = N[:, 2] < 0; sx, sy = np.where(x >= 0, 1, -1), np.where(y >= 0, 1, -1); q = (1 << (b - 1)) - 1; u = np.c_[np.where(m, (1 - np.abs(y)) * sx, x), np.where(m, (1 - np.abs(x)) * sy, y)]
    # beste Rundung suchen
    f = np.floor(u * q); best, err = None, None
    for i in (0, 1):
        for j in (0, 1):
            c = np.clip(f + [i, j], -q, q); w = c / q; z = 1 - np.abs(w).sum(1); t = np.maximum(-z, 0); D = nz(np.c_[w[:, 0] - np.where(w[:, 0] >= 0, 1, -1) * t, w[:, 1] - np.where(w[:, 1] >= 0, 1, -1) * t, z]); e = ((D - nz(N)) ** 2).sum(1)
            if best is None: best, err = c.copy(), e
            else: m = e < err; best[m], err = c[m], np.minimum(err, e)
    return best.astype(int), np.degrees(np.sqrt(err.max()))
P = []; anz = [0, 0]
for k, (q, V, F, M) in T.items():
    if q['g'] in ('plateF', 'plateR'): continue
    st = 5e-5 if q['teil'] != 'kar' else 1e-4; b = 14 if q['g'] in ('lack', 'glas', 'klar', 'rotglas') else 10; X = np.round(V[:, :3] / st).astype(int); assert np.abs(X).max() < 32767; e = dict(n=q['teil'] if q['teil'] != 'kar' else q['g'], b=int(q['s'] == 'B'), v=len(V), f=len(F), s=st, q=b, o=lg); [delta(X[:, c], True) for c in range(3)]; O, er = okt(V[:, 3:6], b); [delta(O[:, c], True) for c in (0, 1)]
    if k in AO: e['a'] = 1; puts(np.diff(np.r_[0, np.round(np.clip(AO[k], 0, 1) * 255).astype(int)]) & 255)
    if q['g'] in ('stoff', 'rueck'): e['m'] = 1; puts(M)
    if q['g'] == 'disp': e['u'] = 1; [delta(np.round(V[:, 6 + c] * 4096).astype(int), True) for c in (0, 1)]
    hi, B = 0, bytearray()
    for i in F.ravel():
        c = hi - int(i); assert c >= 0
        if c == 0: hi += 1
        while c > 127: B.append(c & 127 | 128); c >>= 7
        B.append(c)
    e['i'] = len(B); puts(np.frombuffer(bytes(B), np.uint8)); P.append(e); anz[0] += len(F) * (1 + e['b']); anz[1] += len(V) * (1 + e['b'])
roh = b''.join(by); z = zlib.compress(roh, 9); pl = {q['g']: np.round(V[:, :3], 5).tolist() for q, V, F, M in T.values() if q['g'] in ('plateF', 'plateR')}
open(ZIEL, 'w').write('// Erzeugt von tools/passat/gen: VW Passat Variant B8 (2019), aus Messfotos rekonstruiert; Netzdaten (Lage 0,1 mm, Normalen, Verdeckung, Stoffe), nicht von Hand ändern\n' + 'export const STOFFE = ' + json.dumps(ST).replace('"', "'") + ';\nexport const TEILE = ' + re.sub(r'"(\w+)":', r'\1:', json.dumps(P, separators=(',', ':'))).replace('"', "'") + ';\nexport const SCHILD = ' + json.dumps(pl, separators=(',', ':')).replace('"', '') + ';\nexport const DATEN = \'' + base64.b64encode(z).decode() + "';\n")
print('Dreiecke', anz[0], 'Punkte', anz[1], 'roh', len(roh), 'gepackt', len(z), 'Datei', os.path.getsize(ZIEL)); [print(k, 'Verdeckung Median %.2f min %.2f max %.2f' % (np.median(a), a.min(), a.max())) for k, a in AO.items()]
