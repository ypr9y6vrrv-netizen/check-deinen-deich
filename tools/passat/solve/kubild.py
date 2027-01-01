# gemessene Leuchtenkante (KU, rot), neue 3D-Kante (grün) und p02-Linie auf heutiger Haut (gelb) in p23 und p02
import sys; sys.path[:0]=['.','gen']; import numpy as np, cv2
from lampspitze3 import KU
from tri import C, project
from geo import *; import side, lines as L
W=np.load('lampkante3d.npz')['W']; lam=np.array(sp(L.LAMP_O,.004))[:,:2]; PL=PATH.pos(lam[:,0],side.Dfen(lam[:,0],lam[:,1]),lam[:,1]); A=[]
for ph,box,s in (('p23',(1790,840,1890,960),1),('p23',(50,840,150,960),-1),('p02',(760,500,960,600),1)):
    k=7 if ph=='p23' else 4; im=cv2.imread(f'ref/{ph}_3840.jpg'); x0,y0,x1,y1=box; a=im[y0*2:y1*2,x0*2:x1*2]; a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC); a=np.clip(a.astype(float)*1.5,0,255).astype(np.uint8); f=lambda q: (int((q[0]+.5-x0)*2*k),int((q[1]+.5-y0)*2*k))
    if ph=='p23':
        for q in KU['r' if s>0 else 'l']: cv2.circle(a,f(q),3,(0,0,255),-1)
    for w,c in ((W,(0,255,0)),(PL,(0,220,255))):
        for q in project(C[ph],w*np.array([s,1,1]))[0]: cv2.circle(a,f(q),2,c,-1)
    A.append(a)
h=max(a.shape[0] for a in A); cv2.imwrite('ma.png',np.hstack([cv2.copyMakeBorder(a,0,h-a.shape[0],0,6,cv2.BORDER_CONSTANT) for a in A]))
