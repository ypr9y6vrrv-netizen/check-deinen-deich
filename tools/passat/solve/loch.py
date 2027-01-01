# Löcher im Innenraum: Strahlen von innen, die weder Scheibe noch Blech treffen -> loch.py [out_h.pkl]
import sys; sys.path.insert(0,'gen')
import numpy as np, pickle
from scipy.cluster.vq import kmeans2
from scipy.spatial import cKDTree
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
o=pickle.load(open(sys.argv[1] if len(sys.argv)>1 else 'out_h.pkl','rb')); VV=[];FF=[];MM=[];n=0
for (m,s),L in o.g.items():
    for V,N,F,*_ in L:
        for sg in ((1,-1) if s=='B' else (1,)): VV.append(V*[sg,1,1]); FF.append(F+n); MM+=[m]*len(F); n+=len(V)
V=np.concatenate(VV).astype(np.float32);F=np.concatenate(FF).astype(np.int32);M=np.array(MM); s=rs.EmbreeScene(); TriangleMesh(s,V,F); rng=np.random.default_rng(1); K=1500000
P=np.c_[rng.uniform(-.55,.55,K),rng.uniform(.75,1.28,K),rng.uniform(-.45,2.0,K)]; D=rng.normal(size=(K,3)); D/=np.linalg.norm(D,axis=1,keepdims=True)
h=s.run(P.astype(np.float32),D.astype(np.float32),output=True); f=h['primID']<0; print('ohne Treffer',f.sum(),'von',K)
# Austrittsstelle: Schnitt mit einer Hülle |x|=.80 / y=1.40 / z=-.9, 2.35 / y=.3
a,d=P[f],D[f]; t=np.min([np.where(d[:,0]>0,(.80-a[:,0])/d[:,0],(-.80-a[:,0])/d[:,0]),np.where(d[:,1]>0,(1.42-a[:,1])/d[:,1],(.30-a[:,1])/d[:,1]),np.where(d[:,2]>0,(2.35-a[:,2])/d[:,2],(-1.0-a[:,2])/d[:,2])],axis=0); X=a+d*t[:,None]; X[:,0]=np.abs(X[:,0])
q=np.round(X/.06).astype(int); u,c=np.unique(q,axis=0,return_counts=True); i=np.argsort(-c)[:24]; [print(c[j],(u[j]*.06).round(2)) for j in i]
# dazu: erste Treffer auf Rückseiten von Lack (durchsichtig im alten Aufbau)
