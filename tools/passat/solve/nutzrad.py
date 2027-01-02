import sys; sys.path.insert(0,'gen')
import numpy as np, cv2
from nutzrekt import rekt, project, cam, K, a
def rad(zc,X0=.885,yc=.322,R=.34,mm=.001,dz=0.,dy=0.):
    n=int(2*R/mm); g=(np.arange(n)+.5)*mm-R; u,v=np.meshgrid(g,-g); return rekt(np.stack([np.full(u.shape,-X0),yc+dy+v,zc+dz+u],-1))
I=[]
for zc in (-1.393,1.393):
    i=rad(zc); cv2.line(i,(340,330),(340,350),(0,255,255),1); cv2.line(i,(330,340),(350,340),(0,255,255),1)
    for r in (.203,.22,.332): cv2.circle(i,(340,340),int(r*1000),(0,255,255),1)
    I.append(i)
cv2.imwrite('ur.png',np.concatenate(I,1))
