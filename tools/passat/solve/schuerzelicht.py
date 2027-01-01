# Neigung der unteren Heckschürze aus der Helligkeit in p03 (Lichtmodell formlicht.npz)
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
from geo import *; import side as S, rear as R
from tri import C, project, eye
def sh(n): x,y,z=n.T; return np.c_[0*x+1,x,y,z,x*y,y*z,x*z,x*x-z*z,3*y*y-1]
def sh3(n): x,y,z=n.T; return np.c_[sh(n),x*y*z,y*(5*y*y-3),x*(5*y*y-1),z*(5*y*y-1),y*(x*x-z*z),x*(x*x-3*z*z),z*(3*x*x-z*z)]
def feat(N,d): c=np.clip(-(N*d).sum(1),0,1); return np.c_[sh(N),sh3(d+2*c[:,None]*N)*(.04+.96*(1-c)**5)[:,None]]
px=lambda ph,P: np.array(project(C[ph],P)[0]).reshape(-1,2)
z=np.load('formlicht.npz'); E=eye(C['p03']); a=z['a_p03']
import re; s=open('formlicht.py').read(); i=s.find("z['L']"); 
im=cv2.cvtColor(cv2.imread('ref/p03_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(float); im=cv2.GaussianBlur(im,(0,0),2)
q=np.load('sch_p03.npz'); print({k:q[k].shape for k in q.files if q[k].ndim}); L=q['L']; print('L Bereich',np.nanmin(L[L>0]),np.nanmax(L))
ver=lambda l: 255*np.where(l<=.0031308,l*12.92,1.055*np.clip(l,1e-6,None)**(1/2.4)-.055)
for t0 in (4.70,4.80,4.90,5.0,5.06):
    y2=float(R.ST2(t0)); yb=np.interp(t0,[4.6935,4.80,4.90,5.0,5.0815],[.2645,.2725,.2822,.2912,.2985]); ys=np.linspace(y2-.012,yb+.006,7); D=R.Dlap(np.full(7,t0),ys); P=PATH.pos(np.full(7,t0),D,ys); u=px('p03',P); g=[im[int(round(v*2)),int(round(x*2))] for x,v in u]
    n=S.onorm(np.array([t0]),np.array([.3]))[0]; d=(P[3]-E)/np.linalg.norm(P[3]-E); W=np.radians(np.arange(-45,16,7.5)); N=np.cos(W)[:,None]*n+np.sin(W)[:,None]*np.array([0,1.,0]); v=feat(N,np.broadcast_to(d,N.shape))@a
    print('t %.2f  Foto von oben nach unten: %s   Modell: %s'%(t0,' '.join('%.0f'%w for w in g),' '.join('%+.0f°:%.0f'%(np.degrees(w),ver(b)) for w,b in zip(W,v))))
