# Gegenprobe im Heckfoto p03: dort ist vom hinteren Teil des vorderen Radlaufs nur die Außenkante zu sehen
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
from geo import *; import side as S; from tri import C, project
import lines as Ln
im=cv2.cvtColor(cv2.imread('ref/p03_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32); ar=sp(Ln.ARF,.002); ar=ar[ar[:,0]>1.55]
def px(P): q=project(C['p03'],np.atleast_2d(P)); q=np.array(q[0]) if isinstance(q,tuple) else np.array(q); return q.reshape(-1,2) if q.shape[-1]==2 else q.T
neu=np.load('bogenkante2.npy'); neu=neu[np.argsort(-neu[:,1])]
P,N=S.fend(ar[:,0],ar[:,1]); alt=px(P-N*.0006); P,N=S.fend(neu[:,0],neu[:,1]); nn=px(P-N*.0006)
print('y     alt-Linie p03        neue Linie p03      Foto-Kante in dieser Zeile')
for (t,y,w),q in zip(neu,nn):
    xa=np.interp(q[1],alt[np.argsort(alt[:,1]),1],alt[np.argsort(alt[:,1]),0]); xs=np.arange(q[0]-10,q[0]+10,.25); v=cv2.remap(im,(xs*2+.5).astype(np.float32)[None],np.full((1,len(xs)),q[1]*2+.5,np.float32),cv2.INTER_LINEAR)[0]; g=np.gradient(np.convolve(v,np.ones(3)/3,'same')); j=2+np.argmax(np.abs(g[2:-2])); print('%.4f  %.1f %.1f   alt x %.1f   Foto %.1f    Profil %s'%(y,q[0],q[1],xa,xs[j],' '.join('%d'%a for a in v[::4])))
