# Kamera des Nutzerfotos an lange Kanten des Modells anpassen (1 Nutzerbildpunkt = 5,517)
import sys; sys.path.insert(0,'gen')
import numpy as np
from kamfit import match, project, eye, image
from scipy.optimize import least_squares
from rear import *; import lines as L
K=1920/348.; I,k=image('uu')
R3=lambda q,d=0.: PATH.pos(np.array(q)[:,0],Dfen(np.array(q)[:,0],np.array(q)[:,1])+d,np.array(q)[:,1]); T3=lambda q: tailS(np.array(q)[:,0],np.array(q)[:,1],0,True)
def side(q,o,d=0.):
    q=np.array([p[:2] for p in q],float); t=np.gradient(q,axis=0); n=np.c_[-t[:,1],t[:,0]]; n/=np.linalg.norm(n,axis=1)[:,None]; return q+n*o
D={}
q=np.array([p for p in sp(L.BL,.05) if 2.3<p[0]<4.05]); D['Brüstung']=(R3(q-[0,.004]),R3(q-[0,.03]))
q=np.array([p for p in sp(L.CO,.03) if 2.45<p[0]<4.3]); D['Dachkante Fenster']=(R3(q+[0,.006]),R3(q+[0,.03]))
q=sp(L.COR,.02); D['Fenster hinten']=(R3(side(q,.005)),R3(side(q,.03)))
q=sp(L.ARR,.02)[3:-1]; D['Radlauf h']=(R3(q),R3(q+[0,.03])); q=sp(L.ARF,.02)[6:]; D['Radlauf v']=(R3(q),R3(q+[0,.03]))
x=np.linspace(-.62,.60,40); D['Heckscheibe unten']=(T3(np.c_[x,np.full(40,1.0490)]),T3(np.c_[x,np.full(40,1.02)]))
tl=sp(L.TL_O,.012); m=(tl[:,0]>5.0)&(tl[:,0]<5.3)&(tl[:,1]>.97); D['Leuchte oben']=(R3(tl[m]),R3(tl[m]+[0,.03])); m=(tl[:,0]<5.3)&(tl[:,0]>5.06)&(tl[:,1]<.86); D['Leuchte unten']=(R3(tl[m]),R3(tl[m]-[0,.03])); m=(tl[:,0]<5.045)&(tl[:,1]<.95)&(tl[:,1]>.86); D['Leuchte vorn']=(R3(tl[m]),R3(tl[m]-[.03,.012]))
q=np.array([(t,.0) for t in np.linspace(5.24,TE,30)]); q=np.c_[q[:,0],ST1(q[:,0])]; P=R3(q); P2_=R3(q+[0,.03]); D['Stoßf./Diffusor']=(P,P2_)
V=np.array([[-0.26,0.6686,2.42],[0.26,0.6686,2.42],[0.26,0.7786,2.4035],[-0.26,0.7786,2.4035]]); u=np.linspace(.08,.92,16)[:,None]; c=V.mean(0)
for n_,a,b in (('Kz unten',0,1),('Kz rechts',1,2),('Kz oben',2,3)): D[n_]=(V[a]+(V[b]-V[a])*u,(V[a]+(V[b]-V[a])*u)*.9+c*.1)
cam=np.load('kam_uu.npy'); cam[9]=0; c0=cam.copy()
for w in (11,9,7,6,6):
    M=[]
    for nm,(X,Y) in D.items(): uv,n,d,cc=match(I,k,cam,X,'edge',Y,w,sm=2.2); o=cc>1.2; M.append((nm,X[o],uv[o]+n[o]*d[o][:,None],n[o]))
    XA=np.concatenate([m[1] for m in M]); UA=np.concatenate([m[2] for m in M]); NA=np.concatenate([m[3] for m in M]); WA=np.concatenate([np.full(len(m[1]),1/np.sqrt(max(len(m[1]),1))) for m in M])
    f=lambda q: np.r_[((project(q,XA)[0]-UA)*NA).sum(1)*WA*2,(q[7]-960)/25,(q[8]-460)/25,q[9]/.001]; cam=least_squares(f,cam,x_scale=[.02,.02,.02,.05,.05,.05,50,20,20,.02],loss='soft_l1',f_scale=1.).x
e=((project(cam,XA)[0]-UA)*NA).sum(1); i=0; print('f %.0f c %.0f %.0f k1 %.3f'%tuple(cam[6:10]),'Auge',eye(cam).round(3))
for m in M: n=len(m[1]); q=e[i:i+n]; i+=n; print('  %-18s n %3d Mittel %+.2f rms %.2f Nutzerpunkte |'%(m[0],n,q.mean()/K if n else 0,np.sqrt((q**2).mean())/K if n else 0),' '.join('%+.1f'%(v/K) for v in q[::max(1,n//10)]))
np.save('kam_uu2.npy',cam)
