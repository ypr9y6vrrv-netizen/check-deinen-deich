# Querschnitte der Kotflügelspitze (t fest): Grundform, heutige Haut, gemessene Lampenkante und Fuge
import sys; sys.path[:0]=['gen','.']; import numpy as np, cv2
from geo import *; import lines as L, side
H=np.load('haubfuge.npz'); lk=np.load('lampkante3d.npz')['neu']
n=12; W,Hh=420,420; k=3000.; A=[]
ts=np.linspace(.87,1.31,n)
for t in ts:
    im=np.full((Hh,W,3),255,np.uint8); yl=np.interp(t,lk[:22,0],lk[:22,1]) if t<1.07 else .70; yg=np.interp(t,H['t'],H['K'][:,1]); Dg=np.interp(t,H['t'],H['D']); y=np.linspace(yl-.01,yg+.006,200); tt=np.full(200,t)
    c0,c1=Dg-.006,yg+.008
    f=lambda D,y: (int((D-c0)*k)+10,int((c1-y)*k)+10)
    for form,col in ((0.,(200,160,0)),(1.,(0,0,220))):
        D=side.Dfen(tt,y,form); q=np.array([f(a,b) for a,b in zip(D,y)]); cv2.polylines(im,[q],False,col,1,cv2.LINE_AA)
    cv2.circle(im,f(Dg,yg),4,(0,150,0),-1)
    if t<1.07: cv2.circle(im,f(np.interp(t,lk[:22,0],lk[:22,2]),yl),4,(200,0,200),-1)
    cv2.putText(im,'t %.3f'%t,(250,20),0,.5,(0,0,0),1); A.append(cv2.copyMakeBorder(im,2,2,2,2,cv2.BORDER_CONSTANT))
cv2.imwrite('ma.png',np.vstack([np.hstack(A[i:i+4]) for i in range(0,n,4)]))
