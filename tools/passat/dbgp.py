# findet das Flächenstück, bei dem triangle abstürzt
import sys, os, faulthandler; faulthandler.enable(); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mesh, importlib, traceback
o = mesh.patch
def pp(out, mat, S, outer, *a, **k): f = traceback.extract_stack()[-2]; print(mat, f.name, f.lineno, flush=True); return o(out, mat, S, outer, *a, **k)
mesh.patch = pp; m, f = sys.argv[1].split('.'); M = importlib.import_module(m)
for x in ('side', 'top', 'glass', 'tail', 'rear', 'lampr', 'front', m):
    if x in sys.modules: sys.modules[x].patch = pp
getattr(M, f)(mesh.Out())
