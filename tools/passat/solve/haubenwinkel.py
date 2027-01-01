# Flächenneigung beiderseits der Haubenfuge (Haube aus dem fertigen Netz, Kotflügel aus der Haut)
import sys; sys.path.insert(0,'gen'); import numpy as np, pickle; import side; from geo import *; import lines as L
from scipy.spatial import cKDTree
o=pickle.load(open('out_t.pkl','rb')); V=[];N=[]
for (m,sd),G in o.g.items():
    if m!='paint': continue
    for v,n,f,uv in G: V.append(v); N.append(n)
V=np.concatenate(V); N=np.concatenate(N); g=(V[:,0]<0)&(V[:,1]<1.02)&(V[:,2]<-.8); V,N=V[g],N[g]; kd=cKDTree(V)
for q in np.array(sp(L.HGAP,.03)):
    t,y=q[:2]
    if t>1.85: break
    h=.004; D=lambda a,b: PATH.pos(np.array([a]),side.Dfen(np.array([a]),np.array([b])),np.array([b]))[0]
    y2=y-.012; A=(D(t+h,y2)-D(t-h,y2)); B=(D(t,y2+h)-D(t,y2-h)); n=np.cross(A,B); n/=np.linalg.norm(n); n*=np.sign(-n[0]); p=D(t,y)+[0,.006,0]; d,i=kd.query(p,k=40); w=np.exp(-(d/.012)**2); nb=(N[i]*w[:,None]).sum(0); nb/=np.linalg.norm(nb); print('t %.3f y %.3f  Kotflügel n %s   Haube n %s  (Abstand %.0f mm)  Winkel %.1f°'%(t,y,n.round(2),nb.round(2),d[0]*1e3,np.degrees(np.arccos(np.clip(n@nb,-1,1)))))
