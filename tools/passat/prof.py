# zählt Dreiecke je Flächenstück
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mesh, importlib, traceback, numpy as np
o = mesh.patch; rec = []
def pp(out, mat, S, outer, *a, **k):
    n0 = sum(len(x[2]) for v in out.g.values() for x in v); r = o(out, mat, S, outer, *a, **k); n1 = sum(len(x[2]) for v in out.g.values() for x in v); f = traceback.extract_stack()[-2]; P = np.concatenate([np.asarray(p, float)[:, :2] for p, *_ in outer]); rec.append((n1 - n0, mat, f.name, f.lineno, P.min(0).round(2).tolist(), P.max(0).round(2).tolist())); return r
mesh.patch = pp; m, f = sys.argv[1].split('.'); M = importlib.import_module(m)
for x in ('side', 'top', 'glass', 'tail', 'rear', m):
    if x in sys.modules: sys.modules[x].patch = pp
q = float(sys.argv[2]) if len(sys.argv) > 2 else 1.; out = mesh.Out(); getattr(M, f)(out, q)
for r in sorted(rec, reverse=True)[:14]: print(r)
print(out.tris())
