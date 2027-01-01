import sys; sys.path.insert(0,'gen')
import numpy as np
from scipy.optimize import least_squares
from tri import C, project
from grill import VW_V, VW_W, plane3
V=np.array(VW_V); W=np.array(VW_W); print('V',V.round(4).tolist()); print('W',W.round(4).tolist())
pv=np.array([(1557.2,398.6),(1560.4,396.5),(1574.4,418.6),(1576.4,395.4),(1580.5,397.6),(1577.9,423.6),(1572.6,423.6)]); pw=np.array([(1548.3,415.5),(1549.7,409.8),(1567.9,441.3),(1572.7,426.0),(1577.9,425.8),(1583.4,440.3),(1590.9,406.4),(1594.0,412.6),(1583.5,451.6),(1575.8,430.7),(1567.8,452.5)])
ring=np.array([(1543.0,421),(1567.5,389.9),(1599.2,427),(1573.5,460.2),(1551,399.5),(1590,401),(1551.5,446),(1594,447)])
L=np.r_[V,W]; U=np.r_[pv,pw]
C0,u,v,n=plane3((0,.958,2.431),(0,.845,2.445),(0,.901,2.4385))
def fr(p):
    a=p[3]; n2=n*np.cos(a)+v*np.sin(a); v2=v*np.cos(a)-n*np.sin(a); return C0+[p[7],p[0],p[1]],u,v2,n2
def model(p):
    c,uu,vv,nn=fr(p); r=np.hypot(*L.T)*p[2]; h=p[4]*(1-(r/.0497)**2)+p[5]; X=c+np.outer(L[:,0]*p[2],uu)+np.outer(L[:,1]*p[2],vv)+np.outer(h,nn); return project(C['p03'],X)[0]
def rim(p):
    c,uu,vv,nn=fr(p); t=np.linspace(0,2*np.pi,181); X=c+p[6]*(np.outer(np.cos(t),uu)+np.outer(np.sin(t),vv)); q=project(C['p03'],X)[0]; d=np.sqrt(((ring[:,None]-q[None])**2).sum(2)); i=d.argmin(1); m=q.mean(0); return d[np.arange(len(ring)),i]*np.sign(np.linalg.norm(ring-m,axis=1)-np.linalg.norm(q[i]-m,axis=1))
f=lambda p: np.r_[(model(p)-U).ravel(),rim(p),(p[3])/.02,(p[7])/.0015]
r=least_squares(f,[0,0,1,0,.01,0,.0570,0],x_scale=[1e-3,1e-3,.02,.02,.003,.003,.001,.001]); p=r.x
print('dy %.1f dz %.1f mm  Maßstab %.3f  Kipp %.2f°  Wölbung %.1f mm  Grund %.1f mm  Randradius %.1f mm  dx %.1f'%(p[0]*1e3,p[1]*1e3,p[2],np.degrees(p[3]),p[4]*1e3,p[5]*1e3,p[6]*1e3,p[7]*1e3)); e=model(p)-U; print('Rest px',e.round(1).tolist()); print('Rand px',rim(p).round(2)); print('rms',np.sqrt((e**2).mean()))
