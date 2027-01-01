# Radlauf vorn, hintere Hälfte: Linie (t,y) und Breite des lackierten Umschlags aus den Zeilenprofilen (p02)
import sys; sys.path.insert(0,'gen'); import numpy as np
from scipy.optimize import brentq
from geo import *; import side as S; from tri import C, project
import lines as Ln
ar=sp(Ln.ARF,.002); ar=ar[ar[:,0]>1.60]; d=np.gradient(ar,axis=0); d/=np.linalg.norm(d,axis=1)[:,None]
def px(P): q=project(C['p02'],np.atleast_2d(P)); q=np.array(q[0]) if isinstance(q,tuple) else np.array(q); return q.reshape(-1,2) if q.shape[-1]==2 else q.T
def lage(t,y,o,h):    # Punkt o mm in der Haut vor der Linie (Richtung Radmitte negativ), h mm unter der Haut
    P,N=S.fend(np.array([t]),np.array([y])); return P-N*h
xo={556:1148.5,564:1155.2,572:1160.7,580:1165.5,590:1170.1,600:1174.3,610:1178.3,620:1180.6,630:1183.0,640:1185.1,650:1186.7,660:1188.0,670:1188.9,678:1189.6}
xi={556:1146.0,564:1152.9,572:1158.4,580:1160.8,590:1164.9,600:1168.8,610:1172.2,620:1175.3,630:1177.8,640:1180.0,650:1181.7,660:1183.3,670:1184.3,678:1185.1}
neu=[]
for r in xo:
    # y der Linie in dieser Zeile, dann t so, dass der Punkt (Rundungsmitte) auf x_o liegt
    def f(dt,y):
        t=np.interp(y,ar[::-1,1] if ar[0,1]>ar[-1,1] else ar[:,1],ar[::-1,0] if ar[0,1]>ar[-1,1] else ar[:,0])+dt; return t
    y=.5; dt=0.
    for _ in range(25):
        t=f(dt,y); p=px(lage(t,y,0,.0009))[0]; py=px(lage(t,y+.001,0,.0009))[0]; pt=px(lage(t+.001,y,0,.0009))[0]
        J=np.c_[(pt-p)/.001,(py-p)/.001]; s=np.linalg.solve(J,np.array([xo[r],r])-p); dt+=s[0]-(f(0,y+s[1])-f(0,y)); y+=s[1]
    t=f(dt,y); P,N=S.fend(np.array([t]),np.array([y]))
    w=brentq(lambda h:px(P-N*h)[0][0]+0*h-xi[r],-.005,.06) if 1 else 0
    neu.append((t,y,w)); print('Zeile %d: Linie t %.4f (bisher %.4f, %+.1f mm)  y %.4f   Umschlag bis %.1f mm Tiefe'%(r,t,f(0,y),dt*1e3,y,w*1e3))
np.save('bogenkante2.npy',np.array(neu))
