# mehrere Teilergebnisse zusammenführen: mrg.py aus teil1 teil2 ...
import sys, os, pickle; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from mesh import Out
o = Out()
for f in sys.argv[2:]:
    for k, L in pickle.load(open(f, 'rb')).g.items(): o.g.setdefault(k, []).extend(L)
pickle.dump(o, open(sys.argv[1], 'wb')); print(sum(o.tris().values()))
