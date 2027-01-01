# alle Flächen entlang eines Sehstrahls am gebackenen Netz: durch.py foto x y [x y ...]
import sys,os,pickle; sys.path.append(os.path.abspath('.')); sys.path.insert(0,os.path.abspath('gen'))
import numpy as np
from tri import C, ray
from embreex import rtcore_scene as rs
from embreex.mesh_construction import TriangleMesh
o=pickle.load(open('out_bk.pkl','rb')); VV=[];FF=[];NM=[];n=0
for (m,s),L in o.g.items():
    for V,N,F,_ in L:
        for sx in ((1,-1) if s=='B' else (1,)): VV.append(V*[sx,1,1]);FF.append(F+n);NM+=[m]*len(F);n+=len(V)
V=np.concatenate(VV);F=np.concatenate(FF); s=rs.EmbreeScene(); TriangleMesh(s,V.astype(np.float32),F.astype(np.int32)); ph=sys.argv[1]
for px in np.array(sys.argv[2:],float).reshape(-1,2):
    e,d=ray(C[ph],[px]); O=np.atleast_2d(e).astype(float); t=0; out=[]
    for k in range(7):
        h=s.run((O+d*t).astype(np.float32),d.astype(np.float32),output=True); i=h['primID'][0]
        if i<0: break
        t+=h['tfar'][0]+2e-4; P=(O+d*t)[0]; out.append('%s(%.3f %.3f %.3f)'%(NM[i],*P))
    print(px.round(1),' | '.join(out))
