# welches Teil liegt an einer Bildstelle vorn? treffer.py foto x y [x y ...]
import sys; sys.path.insert(0,'gen')
import numpy as np, pickle, glob
from tri import C, ray
ph=sys.argv[1]; Q=np.array(sys.argv[2:],float).reshape(-1,2); e,D=ray(C[ph],Q)
T=[]
for f in [f'out_{n}.pkl' for n in 's d g1 g2 l1 t m rd t2 rr l dk z1 z2 z3 z4 z5 z6'.split()]:
    try: o=pickle.load(open(f,'rb'))
    except FileNotFoundError: continue
    for k,L in o.g.items():
        for V,N,F,*_ in L: T.append((f,k,np.asarray(V,float),np.asarray(F)))
for q,d in zip(Q,D):
    R=[]
    for f,k,V,F in T:
        if 1:
            for m in ((1,-1) if k[1]=='B' else (1,) if k[1]=='C' else (1,)):
                W=V*[m,1,1]; a,b,c=W[F[:,0]],W[F[:,1]],W[F[:,2]]; u,v=b-a,c-a; h=np.cross(d,v); g=(u*h).sum(1); g[np.abs(g)<1e-15]=1e-15; s=e-a; x=(s*h).sum(1)/g; r=np.cross(s,u); y=(r@d)/g; t=(v*r).sum(1)/g; i=np.where((x>=0)&(y>=0)&(x+y<=1)&(t>.1))[0]
                for j in i: R.append((t[j],f,k,m,np.round(e+d*t[j],4).tolist(),'vorn' if (np.cross(u[j],v[j])@d)*m<0 else 'rück'))
    R.sort(key=lambda r:r[0]); print(q); [print('   %.3f'%r[0],*r[1:]) for r in R[:6]]
