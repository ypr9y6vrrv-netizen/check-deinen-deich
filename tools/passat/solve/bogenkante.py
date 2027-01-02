# Kante des vorderen Radlaufs hinten (p02, Zeilen 560-745): Übergang schwarz -> Lack, daraus t der Linie je Höhe
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
from geo import *; import side as S; from tri import C, ray, project
import lines as Ln
im=cv2.cvtColor(cv2.imread('ref/p02_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(float); ar=sp(Ln.ARF,.004); ar=ar[ar[:,0]>1.6]
def modell(t,y):      # sichtbare Grenze: Ende der 3-mm-Rundung
    P,N=S.fend(np.atleast_1d(t),np.atleast_1d(y)); return project(C['p02'],P-N*.003)
pr=modell(ar[:,0],ar[:,1]); pr=np.array(pr[0]) if isinstance(pr,tuple) else np.array(pr); pr=pr if pr.shape[0]==len(ar) else pr.T
print(' Zeile  Foto x  Modell x  Unterschied')
o=[]
for r in np.arange(568,746,6.):
    i=np.argsort(pr[:,1]); xm=np.interp(r,pr[i,1],pr[i,0]); ym=np.interp(r,pr[i,1],ar[i,1]); tm=np.interp(r,pr[i,1],ar[i,0])
    xs=np.arange(xm-14,xm+10,.25); v=cv2.remap(im.astype(np.float32),(xs*2+.5).astype(np.float32)[None],np.full((1,len(xs)),r*2+.5,np.float32),cv2.INTER_LINEAR)[0]; v=np.convolve(v,np.ones(3)/3,'same')
    k=np.where((v[:-1]<105)&(v[1:]>=105))[0]
    if len(k): j=k[-1] if r>684 else k[-1]; xf=xs[j]+(105-v[j])/(v[j+1]-v[j])*.25; o.append((r,xf,xm,tm,ym)); print('%6.0f %8.2f %8.2f %6.2f    t %.4f y %.4f'%(r,xf,xm,xf-xm,tm,ym))
o=np.array(o); h=.001
for r,xf,xm,tm,ym in o[o[:,0]>684]:
    q=modell(tm+h,ym); q=np.ravel(np.array(q[0]) if isinstance(q,tuple) else np.array(q)); p=modell(tm,ym); p=np.ravel(np.array(p[0]) if isinstance(p,tuple) else np.array(p)); print('y %.4f  neues t %.4f'%(ym,tm+(xf-xm)/((q[0]-p[0])/h)))
