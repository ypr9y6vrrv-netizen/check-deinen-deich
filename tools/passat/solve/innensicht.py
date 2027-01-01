# Welche Chromflächen sieht man von innen? Strahlen aus dem Innenraum nach außen durch die Seitenscheiben
import sys; sys.path.insert(0,'gen')
import numpy as np, pickle
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
o=pickle.load(open('out_bk.pkl','rb')); VV=[];FF=[];MM=[];n=0
for (m,s),L in o.g.items():
    if m in ('glass','lens','clear','lensR'): continue
    for V,N,F,*_ in L:
        for sg in ((1,-1) if s=='B' else (1,)):
            VV.append(V*[sg,1,1]); FF.append((F if sg>0 else F[:,::-1])+n); MM+= [(m,sg)]*len(F); n+=len(V)
V=np.concatenate(VV);F=np.concatenate(FF);M=np.array([a for a,b in MM]); T=V[F]; N=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-15
s=rs.EmbreeScene(); TriangleMesh(s,V.astype(np.float32),F.astype(np.int32)); rng=np.random.default_rng(0); K=400000
P=np.c_[rng.uniform(-.35,.35,K),rng.uniform(1.05,1.30,K),rng.uniform(-.3,1.9,K)]; Z=np.c_[np.sign(rng.uniform(-1,1,K))*rng.uniform(.70,.84,K),rng.uniform(.98,1.36,K),rng.uniform(-.9,2.0,K)]; D=Z-P; D/=np.linalg.norm(D,axis=1,keepdims=True)
h=s.run(P.astype(np.float32),D.astype(np.float32),output=True); i=h['primID']; q=(i>=0); c=q&(np.isin(M[np.maximum(i,0)],['chrome','paint','gloss'])); H=P+D*h['tfar'][:,None]
for m in ('chrome','gloss','paint'):
    k=q&(M[np.maximum(i,0)]==m); f=(N[np.maximum(i,0)]*D).sum(1)<0; print(m,k.sum(),'davon Vorderseite',(k&f).sum()); 
    for g in (True,False):
        w=k&(f==g)
        if w.sum(): X=H[w]; nn=N[i[w]]; nn[:,0]*=np.sign(X[:,0]); print('   vorn' if g else '   rück','y %.3f..%.3f Median %.3f'%(X[:,1].min(),X[:,1].max(),np.median(X[:,1])),'z %.2f..%.2f'%(X[:,2].min(),X[:,2].max()),'Normale (außen,oben,hinten) Mittel',nn.mean(0).round(2))
k=q&(M[np.maximum(i,0)]=='chrome')&((N[np.maximum(i,0)]*D).sum(1)<0); X=H[k]; 
for a in np.arange(-.8,2,.2): w=(X[:,2]>a)&(X[:,2]<a+.2); w.any() and print('%.1f'%a, w.sum(), 'y',np.percentile(X[w,1],[5,50,95]).round(4), '|x|',np.percentile(np.abs(X[w,0]),[5,50,95]).round(4))
