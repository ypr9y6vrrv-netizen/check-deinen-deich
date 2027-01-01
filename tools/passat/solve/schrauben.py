# Lage der Schrauben und der Knicklinie der Radhausschale hinten im vorderen Radlauf (p02): Ebene quer durch die Kante
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import side as S; from tri import C, ray, project
import lines as Ln
ar=sp(Ln.ARF,.004)
for nm,q in (('Schraube oben',(1181,690)),('Schraube unten',(1179,769)),('Loch',(1185,761)),('Knick oben',(1175.5,690)),('Knick unten',(1175,760)),('Flanschende innen',(1184.3,679)),('Flansch innen y600',(1170,600)),('Flansch innen y640',(1179,640)),('Schale oben links',(1176,650))):
    e,d=ray(C['p02'],np.array([q],float)); e=np.atleast_2d(e)[0]; d=d[0]
    # z der Kante bei dieser Höhe suchen (iterativ)
    y=.40
    for _ in range(30):
        t=np.interp(y,ar[:,1],ar[:,0]) if y>.3095 else 1.866
        z=PATH.pos(np.array([t]),np.array([0.]),np.array([y]))[0,2]+.004
        s=(z-e[2])/d[2]; X=e+d*s; y=X[1]
    xk=S.fend(np.array([t]),np.array([max(y,.32)]))[0][0,0]
    print('%-20s x %.1f  y %.1f  z %.1f   nach innen ab Haut %.1f mm'%(nm,X[0]*1e3,y*1e3,X[2]*1e3,(X[0]-xk)*1e3))
