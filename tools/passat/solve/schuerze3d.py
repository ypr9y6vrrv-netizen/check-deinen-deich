# Untere Heckschürze: Kante am Radlauf und Unterkante räumlich aus p02 + p03; Umriss in p02 gegen das Modell
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
from geo import *; import side as S, rear as R
import fugeC2 as FC
from tri import C, project
px=lambda ph,P: np.array(project(C[ph],P)[0]).reshape(-1,2)
# Kante am Radlauf in p03: Zeilenweise Übergang Blech -> Reifen
im=cv2.GaussianBlur(cv2.cvtColor(cv2.imread('ref/p03_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),.6); K=[]
for r in np.arange(737.5,817.6,2.):
    x0=np.interp(r,[736,740,752,755,763,773,782,791,800,809,818],[897.3,896.8,900.4,900.9,903,906.3,910,913.8,918,922.3,926.5]); xs=np.arange(x0-5,x0+6,.05); v=cv2.remap(im,(xs*2+.5).astype(np.float32)[None],np.full((1,len(xs)),r*2+.5,np.float32),cv2.INTER_LINEAR)[0]; th=.5*(np.median(v[xs>x0+3])+v[(xs<x0+1)].min()); j=np.where((v[:-1]<th)&(v[1:]>=th))[0]; j=j[np.argmin(abs(xs[j]-x0))] if len(j) else None; K.append((xs[j] if j is not None else np.nan,r))
K=np.array(K); K=K[np.isfinite(K[:,0])]
E2=[(1828.9,554.5),(1828.2,560),(1827.4,564.8),(1826.6,568),(1825.6,573),(1824.4,578),(1822.7,584),(1820.5,591),(1817.6,598),(1814.6,605)]      # Ecke Blech/Umschlag in p02 (abgelesen)
q=np.array(FC.raum(E2,K,16,1200)).T; np.save('schuerze3d.npy',q)
for a,b,c,d in q: t,y=np.array([a]),np.array([b]); print('t %.4f y %.4f D %.1f Strahl %.1f   Haut %.1f Leiste %.1f Schürze %.1f'%(a,b,c*1e3,d,S.Dfen(t,y)[0]*1e3,R.Dlw(t,y)[0]*1e3,R.Dlap(t,y)[0]*1e3))
