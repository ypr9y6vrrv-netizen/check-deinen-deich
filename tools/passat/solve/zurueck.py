# gebackene Netze wieder als Out-Objekt (für sh.sh, zebra.py)
import sys; sys.path.insert(0,'gen')
import json, numpy as np, pickle; from mesh import Out
L=json.load(open('back/liste.json')); o=Out(); e=('v2','i2','m2') if len(sys.argv)<3 else ('vtx','idx','mat')
for q in L['B']:
    if q['teil']!='kar': continue
    V=np.fromfile(f"back/{q['n']}.{e[0]}",'<f4').reshape(-1,8); F=np.fromfile(f"back/{q['n']}.{e[1]}",'<u4').reshape(-1,3).astype(int); M=np.fromfile(f"back/{q['n']}.{e[2]}",'u1')
    for m in np.unique(M): f=F[M[F[:,0]]==m]; o.add(L['stoffe'][m],V[:,:3],V[:,3:6],f,q['s'],V[:,6:])
pickle.dump(o,open(sys.argv[1],'wb')); print(sum(o.tris().values()))
