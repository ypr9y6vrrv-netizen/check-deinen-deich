# Querschnitte durch die Hauptleuchte (t fest): Grundform blau, heutige Haut rot; Leuchtenrand als Punkte
import sys; sys.path[:0]=['gen','.']; import numpy as np, cv2
from geo import *; import lines as L, side
from shapely.geometry import Polygon, LineString
O=Polygon(sp(L.LAMP_O,.004)).buffer(0); A=[]; k=1900.; W,Hh=420,560
for t in np.linspace(.56,1.10,12):
    im=np.full((Hh,W,3),255,np.uint8); y=np.linspace(.53,.81,300); tt=np.full(300,t); g=O.intersection(LineString([(t,.4),(t,.95)])); ys=[g.bounds[1],g.bounds[3]] if not g.is_empty else []
    D=side.Dfen(tt,y); D0=side.Dfen(tt,y,0.); P=PATH.pos(tt,D,y); c0=D.max()+.01; f=lambda d,v: (int((d-c0)*k)+W-20,int((.815-v)*k)+10)
    for q,col in ((D0,(200,160,0)),(D,(0,0,220))): cv2.polylines(im,[np.array([f(a,b) for a,b in zip(q,y)])],False,col,1,cv2.LINE_AA)
    for v in ys: cv2.circle(im,f(float(side.Dfen(np.array([t]),np.array([v]))[0]),v),5,(200,0,200),-1)
    hy=np.interp(t,[q[0] for q in L.HGAP],[q[1] for q in L.HGAP]) if t>.852 else None
    if hy: cv2.circle(im,f(float(side.Dfen(np.array([t]),np.array([hy]))[0]),hy),5,(0,150,0),-1)
    cv2.putText(im,'t %.3f'%t,(10,540),0,.5,(0,0,0),1); A.append(cv2.copyMakeBorder(im,2,2,2,2,cv2.BORDER_CONSTANT))
cv2.imwrite('ma.png',np.vstack([np.hstack(A[i:i+6]) for i in range(0,12,6)]))
