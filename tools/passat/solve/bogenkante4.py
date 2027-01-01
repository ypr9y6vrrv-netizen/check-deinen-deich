# Radlaufkante aus p03 (Außenkante) und p02 (innere Kante des Umschlags) zusammenführen
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2, json
from scipy.optimize import least_squares
from geo import *; import side as S; from tri import C, project
import lines as Ln
im=cv2.cvtColor(cv2.imread('ref/p03_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32)
def px(ph,P): q=project(C[ph],np.atleast_2d(P)); q=np.array(q[0]) if isinstance(q,tuple) else np.array(q); return q.reshape(-1,2) if q.shape[-1]==2 else q.T
def kante(r,x):
    xs=np.arange(x-9,x+9,.125); v=cv2.remap(im,(xs*2+.5).astype(np.float32)[None],np.full((1,len(xs)),r*2+.5,np.float32),cv2.INTER_LINEAR)[0]; k=np.where((v[:-1]<105)&(v[1:]>=105))[0]; j=k[np.argmin(np.abs(xs[k]-x))] if 0 else k[-1]; return xs[j]+(105-v[j])/(v[j+1]-v[j])*.125
ar=sp(Ln.ARF,.002); ar=ar[ar[:,0]>1.55]; neu=np.load('bogenkante2.npy'); xi={556:1146.0,564:1152.9,572:1158.4,580:1160.8,590:1164.9,600:1168.8,610:1172.2,620:1175.3,630:1177.8,640:1180.0,650:1181.7,660:1183.3,670:1184.3,678:1185.1}; xo={556:1148.5,564:1155.2,572:1160.7,580:1165.5,590:1170.1,600:1174.3,610:1178.3,620:1180.6,630:1183.0,640:1185.1,650:1186.7,660:1188.0,670:1188.9,678:1189.6}
erg=[]
for (r,x),(t0,y0,w0) in zip(xi.items(),neu):
    # Außenkante: t bei festem y aus p03
    t=t0
    for _ in range(8):
        P,N=S.fend(np.array([t]),np.array([y0])); q=px('p03',P-N*.0006)[0]; P2,N2=S.fend(np.array([t+.001]),np.array([y0])); q2=px('p03',P2-N2*.0006)[0]; t+=(kante(q[1],q[0])-q[0])/((q2[0]-q[0])/.001)
    # Tiefe des Umschlags: Punkt der Innenkante in Zeile r, y frei
    P,N=S.fend(np.array([t]),np.array([y0])); N=N[0]
    f=lambda v:(px('p02',S.fend(np.array([t+v[1]*(0)]),np.array([y0+v[1]]))[0]-N*v[0])[0]-np.array([x,r]))
    s=least_squares(f,[.008,0.],x_scale=[.01,.01]).x; q=px('p02',P-N*.0009)[0]; xoo=np.interp(q[1],list(xo),list(xo.values())); erg.append((t,y0,s[0])); print('y %.4f  t %.4f (p02 allein %.4f)   Tiefe der Innenkante %.1f mm   Rundungsmitte p02 %.1f, Foto %.1f'%(y0,t,t0,s[0]*1e3,q[0],xoo))
np.save('bogenkante4.npy',np.array(erg))
