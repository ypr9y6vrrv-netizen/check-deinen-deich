# Neigung der Lippenflächen aus der Helligkeit in p02 (Lichtmodell aus formlicht.py): Winkel gegen die Senkrechte -> Helligkeit
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import side as S, front as F
from tri import C, project, eye
def sh(n): x,y,z=n.T; return np.c_[0*x+1,x,y,z,x*y,y*z,x*z,x*x-z*z,3*y*y-1]
def sh3(n): x,y,z=n.T; return np.c_[sh(n),x*y*z,y*(5*y*y-3),x*(5*y*y-1),z*(5*y*y-1),y*(x*x-z*z),x*(x*x-3*z*z),z*(3*x*x-z*z)]
def feat(N,d): c=np.clip(-(N*d).sum(1),0,1); return np.c_[sh(N),sh3(d+2*c[:,None]*N)*(.04+.96*(1-c)**5)[:,None]]
z=np.load('formlicht.npz'); E=eye(C['p02'])
import cv2
im=cv2.cvtColor(cv2.imread('ref/p02_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(float); ent=lambda v: np.where(v/255<=.04045,v/255/12.92,((v/255+.055)/1.055)**2.4); ver=lambda l: 255*np.where(l<=.0031308,l*12.92,1.055*np.clip(l,1e-6,None)**(1/2.4)-.055)
L=np.load('lippefit.npz')
for t0 in (.72,.80,.88,.95,1.03):
    P=PATH.pos(np.array([t0]),np.array([.02]),np.array([.262]))[0]; n=S.onorm(np.array([t0]),np.array([0.]))[0]; d=(P-E)/np.linalg.norm(P-E); W=np.radians(np.arange(-60,76,7.5)); N=np.cos(W)[:,None]*n+np.sin(W)[:,None]*np.array([0,1.,0]); v=feat(N,np.broadcast_to(d,N.shape))@z['a_p02']; print('t %.2f'%t0,' '.join('%+.0f°:%.0f'%(np.degrees(w),q) for w,q in zip(W,ver(v) if v.max()<3 else v)))
