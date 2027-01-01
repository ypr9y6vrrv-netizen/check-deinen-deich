# Streifenlicht auf dem Lack: zebra.py out.pkl "name|eye|look|w|h|k" ...
import sys; sys.path.insert(0,'gen')
import zeb
f=lambda s:[float(x) for x in s.split(',')]
for j in sys.argv[2:]:
    n,e,l,w,h,k=j.split('|'); zeb.orth(sys.argv[1], n, f(e), f(l), float(w), float(h), float(k), zebra=True)
