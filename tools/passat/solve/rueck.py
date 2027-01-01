# Rückseiten im Rad finden: Material und Ort der getroffenen Rückseiten
import sys; sys.path.insert(0,'gen')
import numpy as np
from radbild import *
S=szene(['rad_f.pkl','rad_r.pkl','rad_b.pkl'])
n=420; g=(np.arange(n)+.5)/n*.5-.25
for nm,d in (('vorn',(0,0,-1)),('links',(.6,0,-.8)),('rechts',(-.6,0,-.8)),('oben',(0,-.5,-.85))):
    d=np.array(d,float); d/=np.linalg.norm(d); r=np.cross(d,[0,1,0]); r/=np.linalg.norm(r); u=np.cross(r,d); A,B=np.meshgrid(g,g); o=-d*1+A[...,None]*r+B[...,None]*u; o=o.reshape(-1,3); D=np.broadcast_to(d,o.shape).copy(); f,a,b,t=S.cast(o,D); h=f>=0; T=S.f[f[h]]; gn=np.cross(S.v[T[:,1]]-S.v[T[:,0]],S.v[T[:,2]]-S.v[T[:,0]]); bk=(gn*d).sum(1)>0; X=o[h][bk]+d*t[h][bk][:,None]; m=S.m[f[h]][bk]
    print(nm,'Rückseiten',bk.sum(),'von',h.sum(),{S.names[i]:int((m==i).sum()) for i in np.unique(m)})
    for i in np.unique(m): q=X[m==i]; print('   ',S.names[i],'r',np.hypot(q[:,0],q[:,1]).min().round(4),np.hypot(q[:,0],q[:,1]).max().round(4),'z',q[:,2].min().round(4),q[:,2].max().round(4))
