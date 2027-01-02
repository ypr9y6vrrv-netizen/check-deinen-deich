# Ecken der Frontlippe am Radlauf räumlich aus p02 + p03 (Bildpunkte aus den Vergrößerungen abgelesen)
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import side as S, front as F
from tri import C, ray, project
PK=[('Ecke Stoßfänger unten',(942.1,816.0),(62.6,630.8)),('Lippe oben hinten',(938.6,819.8),(65.6,633.8)),('Lippe vorderste Ecke',(940.9,824.1),(64.1,637.2)),('Kante oben (dunkel)',(938.4,836.8),(66.2,645.6)),('Kante (heller Strich)',(937.6,838.7),(68.0,647.6))]
for n,a,b in PK:
    o1,d1=ray(C['p02'],np.array(a)); o2,d2=ray(C['p03'],np.array(b)); o1,d1,o2,d2=[np.ravel(v)[:3] for v in (o1,d1,o2,d2)]; d1/=np.linalg.norm(d1); d2/=np.linalg.norm(d2)
    w=o1-o2; A=np.array([[d1@d1,-d1@d2],[d1@d2,-d2@d2]]); s,t=np.linalg.solve(A,[-w@d1,-w@d2]); p,q=o1+s*d1,o2+t*d2; m=(p+q)/2; tt,DD=PATH.td(m[:1],m[2:]); t0=float(np.ravel(tt)[0]); D=float(np.ravel(DD)[0])
    T=np.array([t0]); Y=np.array([m[1]]); print('%-24s t %.4f y %.4f D %6.1f mm  Strahlabstand %.1f mm   Modell: Haut %.1f  Lippe %.1f'%(n,t0,m[1],D*1e3,np.linalg.norm(p-q)*1e3,S.Dfen(T,Y)[0]*1e3,F.Dlip(T,Y)[0]*1e3))
