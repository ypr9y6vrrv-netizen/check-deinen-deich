# Umriss des vorderen Stoßfängers im Heckfoto p03: Bildkante je Zeile, Vergleich mit dem Modell und Lage des Berührpunkts
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
from geo import *; import side as S; from tri import C, project
im=cv2.imread('ref/p03_3840.jpg').astype(np.float32); b=im[...,0]; g=cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32)
def kante(r,x0,x1):
    xs=np.arange(x0,x1,.125); f=lambda c:cv2.remap(c,(xs*2+.5).astype(np.float32)[None],np.full((1,len(xs)),r*2+.5,np.float32),cv2.INTER_LINEAR)[0]; v=f(b) if r<520 else f(g); hi=np.quantile(v,.95); lo=np.median(v[:16]); th=(hi+lo)/2; k=np.where((v[:-1]<th)&(v[1:]>=th))[0]
    if not len(k): return np.nan
    j=k[0]; return xs[j]+(th-v[j])/(v[j+1]-v[j])*.125
t=np.arange(.80,1.10,.004); y=np.arange(.30,.64,.004); T,Y=np.meshgrid(t,y,indexing='ij'); P=PATH.pos(T,S.Dfen(T,Y),Y).reshape(-1,3); q=np.array(project(C['p03'],P)[0]).reshape(-1,2); R=[]
for r in np.arange(470,628,2.):
    i=np.where(np.abs(q[:,1]-r)<1.3)[0]
    if not len(i): continue
    j=i[np.argmin(q[i,0])]; x=kante(r,q[j,0]-9,q[j,0]+9); R.append((x,r)); print('Zeile %d  Foto %.1f  Modell %.1f  (%+.1f px)   Berührpunkt t %.3f y %.3f'%(r,x,q[j,0],q[j,0]-x,T.ravel()[j],Y.ravel()[j])) if r%12==4 else None
np.save('umriss03.npy',np.array(R))
