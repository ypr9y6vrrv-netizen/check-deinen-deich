# Unterkante der Lichtscheibe in p23 (beide Seiten): Linie auf der Haut (rot), 3 und 6 mm tiefer (gelb, grün)
import sys, os; HELL=float(os.environ.get('HELL',1.6)); sys.path[:0]=['gen','.']; import numpy as np, cv2
from geo import *; import side, lines as L
from tri import C, project
lam=np.array(sp(L.LAMP_O,.002))[:,:2]; A=[]
for s,box in ((1,(1480,1060,1800,1180)),(-1,(150,1060,470,1180))):
    x0,y0,x1,y1=box; k=3.; im=cv2.imread('ref/p23_3840.jpg')[y0*2:y1*2,x0*2:x1*2]; a=np.clip(cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC).astype(float)*HELL,0,255).astype(np.uint8); b=a.copy()
    for dd,c in ((0,(0,0,255)),(-.003,(0,220,255)),(-.006,(0,255,0))):
        P=PATH.pos(lam[:,0],side.Dfen(lam[:,0],lam[:,1])+dd,lam[:,1])*[s,1,1]
        for q in project(C['p23'],P)[0]: cv2.circle(b,(int((q[0]+.5-x0)*2*k),int((q[1]+.5-y0)*2*k)),1,c,-1)
    A+=[a,b]
cv2.imwrite('ma.png',np.vstack(A)); print(A[0].shape)
