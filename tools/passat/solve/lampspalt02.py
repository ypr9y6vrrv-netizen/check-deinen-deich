# Spalt um den Scheinwerfer in p02: Lackkante und Glaskante quer zur heutigen Linie LAMP_O
import sys; sys.path[:0]=['gen','.']; import numpy as np, cv2
from geo import *; import side, lines as L
from tri import C, project
lam=np.array(sp(L.LAMP_O,.002))[:,:2]; P=PATH.pos(lam[:,0],side.Dfen(lam[:,0],lam[:,1]),lam[:,1]); uv=project(C['p02'],P)[0]
im=cv2.imread('ref/p02_3840.jpg'); A=[]
for box in ((790,508,830,540),(840,505,880,537),(900,500,940,532),(925,515,965,547),(905,560,945,592)):
    x0,y0,x1,y1=box; k=8; a=im[y0*2:y1*2,x0*2:x1*2]; a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_NEAREST)
    for q in uv: cv2.circle(a,(int((q[0]+.5-x0)*2*k),int((q[1]+.5-y0)*2*k)),2,(0,0,255),-1)
    A.append(a)
cv2.imwrite('ma.png',np.vstack([np.hstack(A[:3]),np.hstack(A[3:]+[np.zeros_like(A[0])])]))
g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype(np.float32); T=np.gradient(uv,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[T[:,1],-T[:,0]]; o=np.arange(-5,5.01,.1); mi=uv.mean(0)
for i in range(0,len(uv),12):
    t,y=lam[i]
    if not (.70<t<1.14 and y>.64): continue
    n=N[i]*np.sign(N[i]@(uv[i]-mi)); q=uv[i]+n*o[:,None]; v=cv2.remap(g,np.float32(q[:,0]*2+.5)[None],np.float32(q[:,1]*2+.5)[None],cv2.INTER_LINEAR)[0]; hell=np.median(v[-12:]); j=int(v[20:80].argmin())+20; tief=v[j]; h=(hell+tief)/2; w=np.where(v[j:]>h)[0]; pa=o[j+w[0]] if len(w) else np.nan; w2=np.where(v[:j][::-1]>tief+12)[0]; gl=o[j-w2[0]] if len(w2) else np.nan
    print('t %.3f y %.3f  dunkelste %.1f (%.0f)  Lackkante %+.1f px  Glaskante %+.1f px  Lack %.0f Glas %.0f'%(t,y,o[j],tief,pa,gl,hell,np.median(v[:12])))
