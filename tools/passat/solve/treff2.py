# wie treffer.py, aber am gebackenen Netz: treff2.py foto x y [x y ...]
import sys; sys.path.insert(0,'gen')
import numpy as np, pickle
from tri import C, ray
ph=sys.argv[1]; Q=np.array(sys.argv[2:],float).reshape(-1,2); e,D=ray(C[ph],Q); o=pickle.load(open('out_bk.pkl','rb')); T=[(k,np.asarray(V,float),np.asarray(F)) for k,L in o.g.items() for V,N,F,*_ in L]
for q,d in zip(Q,D):
    R=[]
    for k,V,F in T:
        for m in ((1,-1) if k[1]=='B' else (1,)):
            W=V*[m,1,1]; a,b,c=W[F[:,0]],W[F[:,1]],W[F[:,2]]; u,v=b-a,c-a; h=np.cross(d,v); g=(u*h).sum(1); g[np.abs(g)<1e-15]=1e-15; s=e-a; x=(s*h).sum(1)/g; r=np.cross(s,u); y=(r@d)/g; t=(v*r).sum(1)/g
            for j in np.where((x>=0)&(y>=0)&(x+y<=1)&(t>.1))[0]: R.append((t[j],k,m,np.round(e+d*t[j],4).tolist(),'vorn' if (np.cross(u[j],v[j])@d)*m<0 else 'rück'))
    R.sort(key=lambda r:r[0]); print(q); [print('   %.4f'%r[0],*r[1:]) for r in R[:5]]
