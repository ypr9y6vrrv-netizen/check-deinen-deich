# Wie breit ist der Spalt am Scheinwerfer im fertigen Netz? Abstand der Kanten von der Linie, in der Fläche und senkrecht dazu, und in p23
import sys; sys.path[:0]=['gen','.']; import numpy as np, pickle
from geo import *; import side, lines as L
from tri import C, project
from scipy.spatial import cKDTree
out=pickle.load(open(sys.argv[1] if len(sys.argv)>1 else 'out_h.pkl','rb'))
lam=np.array(sp(L.LAMP_O,.002))[:,:2]; P=PATH.pos(lam[:,0],side.Dfen(lam[:,0],lam[:,1]),lam[:,1]); N=side.fend(lam[:,0],lam[:,1])[1].copy(); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N-=T*(N*T).sum(1)[:,None]; N/=np.linalg.norm(N,axis=1)[:,None]; Q=np.cross(N,T); mi=P.mean(0); Q*=np.sign(np.median(((P-mi)*Q).sum(1)))      # Q zeigt vom Glas weg
tr=cKDTree(P); res={}
for (m,sd),LL in out.g.items():
    for V,Nn,F,uv in LL:
        V=np.asarray(V); d,i=tr.query(V); k=(d<.0085)
        if k.sum()<5: continue
        e=V[k]-P[i[k]]; q=(e*Q[i[k]]).sum(1); n=(e*N[i[k]]).sum(1); res.setdefault(m,[]).append(np.c_[i[k],q*1e3,n*1e3,np.abs((np.asarray(Nn)[k]*N[i[k]]).sum(1))])
for m in res: res[m]=np.vstack(res[m])
for t0 in (.90,.95,1.0,1.05,1.09):
    j=int(np.argmin(np.hypot(lam[:,0]-t0,(lam[:,1]-np.interp(t0,[.9,1.1],[.745,.757]))*3)))
    print('t',t0,'y',lam[j,1].round(3))
    for m,a in res.items():
        b=a[abs(a[:,0]-j)<4]
        if len(b): 
            o=np.argsort(b[:,1]); b=b[o]; print('   ',m,' '.join('(%.1f|%.1f)'%(r[1],r[2]) for r in b[::max(1,len(b)//9)]))
