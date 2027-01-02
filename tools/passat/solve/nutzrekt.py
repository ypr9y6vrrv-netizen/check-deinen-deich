# Nutzerfoto auf Seite und Heckklappe entzerren (aus dem Originalbild, 348 x 167)
import sys; sys.path.insert(0,'gen')
import numpy as np, cv2
from ba import project
from rear import *
K=1920/348.; a=cv2.imread('foto.png'); cam=np.load(sys.argv[1] if len(sys.argv)>1 else 'kam_uu.npy')
def rekt(P): uv=(project(cam,P.reshape(-1,3))[0]+.5)/K-.5; uv=uv.reshape(P.shape[:2]+(2,)).astype(np.float32); return cv2.remap(a,uv[...,0],uv[...,1],cv2.INTER_LANCZOS4)
def gitter(c,x,y,mm,st,sgn=1):
    for v in np.arange(np.ceil(min(x)/st)*st,max(x)+1e-9,st): X=int(abs(v-x[0])/mm); cv2.line(c,(X,0),(X,8),(0,255,255),1); cv2.putText(c,'%.2f'%v,(X+2,20),0,.4,(0,255,255),1)
    for v in np.arange(np.ceil(min(y)/st)*st,max(y)+1e-9,st): Y=int((y[0]-v)/mm); cv2.line(c,(0,Y),(8,Y),(0,255,255),1); cv2.putText(c,'%.2f'%v,(10,Y+4),0,.4,(0,255,255),1)
    return c
if __name__=='__main__':
    mm=.0015; t=np.arange(1.90,3.90,mm); y=np.arange(.92,.52,-mm); T,Y=np.meshgrid(t,y); S=rekt(PATH.pos(T.ravel(),Dfen(T.ravel(),Y.ravel()),Y.ravel()).reshape(T.shape+(3,))); cv2.imwrite('us.png',gitter(S,t,y,mm,.05))
    mm=.0008; x=np.arange(-.62,.40,mm); y=np.arange(1.04,.64,-mm); X,Y=np.meshgrid(x,y); H=rekt(tailS(-X.ravel(),Y.ravel(),0,True).reshape(X.shape+(3,))); cv2.imwrite('uh.png',gitter(H,x,y,mm,.05))
    np.save('us.npy',S)
