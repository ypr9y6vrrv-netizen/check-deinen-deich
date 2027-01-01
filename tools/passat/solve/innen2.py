# Lenkrad aus p02 und p03 einpassen: Ring (Ø außen 370 mm), Mitte und Neigung frei
import sys; sys.path.insert(0,'gen')
import numpy as np
from tri import C, project
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull
A=np.array([(1045,284),(1056,279),(1066,277.2),(1078,277.2),(1090,280),(1104,286),(1118,295),(1130,305)],float)
B=np.array([(457,322),(461,311),(468,300),(476,292),(486,285),(497,280),(503,278)],float)
def ring(q,R=.1695,r=.0155,n=120,m=10):
    x,y,z,a=q; f=np.linspace(0,2*np.pi,n,endpoint=False)[:,None]; g=np.linspace(0,2*np.pi,m,endpoint=False)[None]; u=np.array([0,np.cos(a),-np.sin(a)]); w=np.array([0,np.sin(a),np.cos(a)]); e=np.array([1.,0,0])
    rr=R+r*np.cos(g); P=(rr*np.cos(f))[...,None]*u+(rr*np.sin(f))[...,None]*e+(r*np.sin(g)*np.ones_like(f))[...,None]*w; return P.reshape(-1,3)+[x,y,z]
def hull(ph,P):
    U=project(C[ph],P)[0]; H=ConvexHull(U); return U[H.vertices]
def dist(Q,H):
    a=H; b=np.roll(H,-1,0); d=b-a; n=np.c_[d[:,1],-d[:,0]]; n/=np.linalg.norm(n,axis=1)[:,None]; s=((Q[:,None]-a[None])*n[None]).sum(-1); return s.max(1)
def F(q): P=ring(q); return np.r_[dist(A,hull('p02',P)),dist(B,hull('p03',P))]
if __name__=="__main__":
  for a0 in (.3,.45,.6):
      s=least_squares(F,[-.37,1.0,-.33,a0],x_scale=[.01,.01,.01,.05],diff_step=1e-4,bounds=([-.42,.7,-.7,.1],[-.32,1.2,0,.9])); print('Mitte',s.x[:3].round(4),'Neigung %.1f°'%np.degrees(s.x[3]),'Fehler px',s.fun.round(1))
