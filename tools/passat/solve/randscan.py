# Kanten in p03 quer zur abgelesenen Linie nachmessen: Lack -> Kunststoff (Diffusorrand), Lack -> dunkle Linie (Unterkante), Sicke (stärkster Abfall)
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
from heckecke import DI3,UK3,SI3
from eckumriss import bild
im,k=bild('p03'); g=cv2.GaussianBlur(cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),.9)
def weg(P,ds):
    P=np.asarray(P,float)-.5; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.arange(2,s[-1]-1,ds); Q=np.c_[np.interp(u,s,P[:,0]),np.interp(u,s,P[:,1])]; T=np.gradient(Q,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; return Q,np.c_[-T[:,1],T[:,0]]
def scan(P,ds,w,art):
    Q,N=weg(P,ds); h=np.arange(-w,w+.01,.1); o=[]
    for q,n in zip(Q,N):
        n=n if n[1]>0 else -n; X=q+h[:,None]*n; a=cv2.remap(g,(X[:,0]*k+.5).astype(np.float32)[None],(X[:,1]*k+.5).astype(np.float32)[None],cv2.INTER_LINEAR)[0]
        if art=='halb': lo,hi=np.median(a[h>w-1.5]),np.median(a[h<-w+2]); th=(lo+hi)/2; j=np.where((a[:-1]>=th)&(a[1:]<th))[0]; e=h[j[np.argmin(abs(h[j]))]] if len(j) else np.nan
        elif art=='min': e=h[a.argmin()]
        else: e=h[np.gradient(np.convolve(np.pad(a,5,mode='edge'),np.ones(11)/11,'valid')).argmin()]
        o.append(e)
    o=np.array(o); from scipy.ndimage import median_filter; z=median_filter(o,5,mode='nearest'); return Q+z[:,None]*np.where(N[:,1:]>0,N,-N),z
if __name__=='__main__':
    R={}
    for n,P,ds,w,a in (('diffusor',DI3,4,5,'halb'),('unten',UK3,8,2.5,'min'),('sicke',SI3,7,4,'fall')): X,z=scan(P,ds,w,a); R[n]=X; print(n,' '.join('(%.1f,%.1f|%+.1f)'%(*x,e) for x,e in zip(X,z)))
    np.savez('randscan.npz',**R)
