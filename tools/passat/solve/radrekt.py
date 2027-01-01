# Räder entzerren: Ebene x = -X0 um die Nabe, 1.4 px/mm
import sys, cv2, numpy as np
from tri import C, project
def rekt(ph, zc, X0, yc=.322, R=.36, k=1400., rot=0., hi=True):
    im=cv2.imread(f'ref/{ph}_3840.jpg') if hi else cv2.imread(f'ref/{ph}_1920.jpg'); s=2. if hi else 1.
    n=int(2*R*k); a=(np.arange(n)+.5)/k-R; gx,gy=np.meshgrid(a,-a); c,s_=np.cos(rot),np.sin(rot); u=gx*c-gy*s_; v=gx*s_+gy*c
    X=np.stack([np.full(u.size,-X0),yc+v.ravel(),zc+u.ravel()],1); uv=project(C[ph],X)[0].astype(np.float32).reshape(n,n,2)*s+(s-1)/2; return cv2.remap(im,uv[...,0],uv[...,1],cv2.INTER_CUBIC)
if __name__=='__main__':
    J=[('p02',-1.393),('p02',1.393),('p03',-1.393),('p03',1.393)]; x0=float(sys.argv[1]) if len(sys.argv)>1 else .885; I=[rekt(p,z,x0) for p,z in J]
    for i,(p,z) in zip(I,J): cv2.putText(i,f'{p} {"v" if z<0 else "h"}',(10,40),0,1.2,(0,0,255),2); cv2.line(i,(504,484),(504,524),(0,0,255),1); cv2.line(i,(484,504),(524,504),(0,0,255),1)
    cv2.imwrite('rad.png',np.concatenate([np.concatenate(I[:2],1),np.concatenate(I[2:],1)],0))
