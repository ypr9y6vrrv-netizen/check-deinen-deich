# Kotflügelumriss in p23 neu: von außen kommend der erste Abfall unter die Hintergrundhelligkeit (auch der Spiegelstreifen gehört zum Wagen)
import cv2, numpy as np
im=cv2.imread('ref/p23_3840.jpg').astype(np.float32)/255; L=(im**2.2)@np.array([.0722,.7152,.2126],np.float32); L=cv2.GaussianBlur(L,(0,0),.8)
V={'l':[(193.,656),(174.5,680),(157.1,700.4),(151.1,707.1),(140,717.9),(130,728.6),(121.4,738.6),(113.6,747.9),(107.9,755),(101.4,763.6),(94.3,772.1),(90.4,777.9),(82,792),(74,808),(67.5,825),(62.5,840)],
   'r':[(1738,672),(1752,692),(1760.7,700),(1770,710),(1780,719.3),(1789.3,728.6),(1798.6,738.6),(1807.1,747.1),(1817.9,758.6),(1826,768),(1832.1,775.7)]}
out={}; A=[]
for k,Q in V.items():
    Q=np.array(Q); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; u=np.arange(0,s[-1],1.5); P=np.c_[np.interp(u,s,Q[:,0]),np.interp(u,s,Q[:,1])]
    for it in range(2):
        T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[T[:,1],-T[:,0]]; N*=np.sign(N[:,0]*(-1 if k=='l' else 1))[:,None]      # nach außen
        o=np.arange(9,-5.01,-.1); X=P[:,None]+N[:,None]*o[None,:,None]; q=X*2+.5; v=cv2.remap(L,q[...,0].astype(np.float32),q[...,1].astype(np.float32),cv2.INTER_LINEAR); d=[]
        for a in v:
            hg=np.median(a[:45]); th=.80*hg; w=np.where(a<th)[0]; w=w[w>20]; d.append(o[w[0]]+.1*(th-a[w[0]])/(a[w[0]-1]-a[w[0]]+1e-9) if len(w) else np.nan)
        d=np.array(d); g=np.isfinite(d); d=np.interp(u[:len(d)],u[:len(d)][g],d[g]); from scipy.ndimage import median_filter,gaussian_filter1d; d=gaussian_filter1d(median_filter(d,9),1.5); P=P+N*d[:,None]
    out[k]=P[np.argsort(P[:,1])]; x0,y0,x1,y1=(50,650,210,850) if k=='l' else (1700,650,1860,850); a=im[y0*2:y1*2,x0*2:x1*2]; a=np.clip((a-.45)/.5,0,1)*255; a=cv2.resize(a.astype(np.uint8),None,fx=3,fy=3,interpolation=cv2.INTER_CUBIC)
    for x,y in P: cv2.circle(a,(int((x+.5-x0)*6),int((y+.5-y0)*6)),1,(0,255,0),-1)
    A.append(a)
np.savez('p23umriss2.npz',**out); cv2.imwrite('/dev/shm/h10.png',np.hstack(A)); print({k:v[::12].round(1).tolist() for k,v in out.items()})
