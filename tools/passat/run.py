import sys, time, pickle, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mesh import Out; import importlib
t0 = time.time(); out = Out(); st = {}
for n in sys.argv[2:]:
    m, f = n.split('.'); r = getattr(importlib.import_module(m), f)(out) ; st[n] = r; print(n, round(time.time() - t0, 1), 's')
pickle.dump(out, open(sys.argv[1], 'wb')); print({k: v for k, v in out.tris().items()}, 'gesamt', sum(out.tris().values()))
