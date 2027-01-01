# vorderer Fenstersteg (Dreiecksscheibe) räumlich: Mittellinie aus p02 mit der Mittellinie aus p03 schneiden
import sys; sys.path.insert(0,'gen')
import numpy as np
from tri import C, ray, project
from geo import td
from side import Dfen
L2=np.array([(1224.0,281),(1224.9,288.2),(1227.3,308),(1229.2,326.6),(1232.6,350)]); L3=np.array([(359.5,272),(351.8,290.3),(333.7,331.8),(318.3,370.3)])
e,D=ray(C['p02'],L2)
for p,d in zip(L2,D):
    k=np.linspace(7,11,4001); X=e+d*k[:,None]; uv=project(C['p03'],X)[0]; u=np.interp(uv[:,1],L3[:,1],L3[:,0]); i=int(np.argmin(np.abs(uv[:,0]-u))); P=X[i]; t,y,dd=(float(v[0]) for v in td(P[None])); print(p,'->',P.round(4),'t %.4f y %.4f Tiefe unter der Fensterfläche %.1f mm'%(t,y,(float(Dfen(np.array([t]),np.array([y]))[0])-dd)*1000),'p03',uv[i].round(1))
from glass import glassS, gdep
for t in (2.22,2.4,2.7,3.0,3.4,3.8,4.2):
    from glass import _ybot,_ytop
    a,b=float(_ybot(np.array([t]))[0]),float(_ytop(np.array([t]))[0]); y=np.linspace(a,b,7); X=glassS(np.full(7,t),y)[0]; ch=X[0]+(X[-1]-X[0])*((y-a)/(b-a))[:,None]; print('t %.2f y %.3f–%.3f  Glas-x %s  Bauch gegen Sehne %s mm  Tiefe %s'%(t,a,b,(-X[:,0]).round(3),((ch[:,0]-X[:,0])*1000).round(1),(gdep(np.full(7,t),y)*1000).round(1)))
