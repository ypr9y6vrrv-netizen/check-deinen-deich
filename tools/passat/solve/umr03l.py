# Umriss der Lichtscheibe im Heckfoto p03 (Zeilen 420-468): äußerste Stelle, an der der Hintergrund endet (Sättigung + Helligkeit)
import cv2, numpy as np
from scipy.ndimage import median_filter, gaussian_filter1d
im=cv2.imread('ref/p03_3840.jpg').astype(np.float32)/255; lin=cv2.GaussianBlur(im**2.2,(0,0),.7); g=lambda u,v: cv2.remap(lin,(np.float32(u)*2+.5),(np.float32(v)*2+.5),cv2.INTER_LINEAR)
V0=np.array([(81,418.2),(79.3,420.5),(76,423),(72.6,426.5),(70.4,430),(69,434),(67.9,438),(66.6,442),(65.6,447),(64.9,452),(64.3,458),(63.7,464),(63.2,470),(61.2,476),(59.3,482),(57.6,488),(56.3,494),(54.8,502)])
s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(V0,axis=0),axis=1))]; u=np.arange(0,s[-1],.7); P=np.c_[np.interp(u,s,V0[:,0]),np.interp(u,s,V0[:,1])]
for it in range(2):
    T=np.gradient(gaussian_filter1d(P,2,axis=0),axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[-T[:,1],T[:,0]]; N*=-np.sign(N[:,0])[:,None]      # nach links außen
    o=np.arange(7,-4.01,-.1); X=P[:,None]+N[:,None]*o[None,:,None]; q=g(X[...,0],X[...,1]); ch=q/np.maximum(q.sum(-1,keepdims=True),1e-4); b=ch[...,0]      # Blauanteil: Hintergrund fast 0, Scheibe deutlich darüber
    d=[]
    for a in b:
        hg=np.median(a[:30]); inn=np.percentile(a[60:],70); th=hg+.5*(inn-hg); w=np.where(a>th)[0]; w=w[w>15]; d.append(o[w[0]]+.1*(a[w[0]]-th)/(a[w[0]]-a[w[0]-1]+1e-9) if len(w) else np.nan)
    d=np.array(d); k=np.isfinite(d); d=np.interp(u,u[k],d[k]); P=P+N*gaussian_filter1d(median_filter(d,9),1.5)[:,None]
v=np.arange(420,501,1.); j=np.argsort(P[:,1]); x=np.interp(v,P[j,1],P[j,0]); U=np.load('umriss03.npy'); U=U[np.isfinite(U[:,0])]; w=(v>=472)&(v<=498); dx=np.interp(v[w],U[:,1],U[:,0])-x[w]; print('Versatz zum bisherigen Umriss darunter',dx.round(2).tolist()); off=float(np.median(dx)); np.save('umriss03l.npy',np.c_[x+off,v][v<469]); print(np.c_[x,v][::4].round(2).tolist())
x0,y0,x1,y1=54,412,100,474; a=np.clip((im[y0*2:y1*2,x0*2:x1*2]-.25)/.7,0,1)*255; a=cv2.resize(a.astype(np.uint8),None,fx=10,fy=10,interpolation=cv2.INTER_CUBIC)
for p,q in np.r_[np.c_[x,v]]: cv2.circle(a,(int((p+.5-x0)*20),int((q+.5-y0)*20)),2,(0,0,255),-1)
U=np.load('umriss03.npy')
for p,q in U[np.isfinite(U[:,0])]: cv2.circle(a,(int((p+.5-x0)*20),int((q+.5-y0)*20)),2,(255,0,0),-1)
cv2.imwrite('ma.png',a)
