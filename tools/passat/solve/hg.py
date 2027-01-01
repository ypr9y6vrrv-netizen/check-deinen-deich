import sys; sys.path.insert(0,'gen')
import numpy as np
from paar import *
from top import HOOD,hoodS; from side import *; import lines as L
np.set_printoptions(suppress=True,linewidth=170)
hg=sp(L.HGAP,.008); P=PATH.pos(hg[:,0],Dfen(hg[:,0],hg[:,1]),hg[:,1]); gp=[(-2.0015, .6895), (-1.9655, .73), (-1.945, .7365), (-1.898, .7440), (-1.799, .7606), (-1.70, .7738), (-1.601, .7835), (-1.502, .7935), (-1.439, .7985), (-1.304, .8020), (-1.205, .8035), (-1.133, .8030), (-1.088, .7993), (-1.034, .7894), (-1.007, .784), (-.9935, .775), (-.982, .7525)]; g=sp(gp,.004); G=np.c_[-g[:,1],HOOD(g[:,0],g[:,1]),g[:,0]]
for i in list(range(0,len(P),9))+list(range(len(P)-30,len(P),3)):
    p=P[i]; d=np.linalg.norm(G-p,axis=1); j=np.argmin(d); uv=project(C['p02'],p[None])[0][0]; ug=project(C['p02'],G[j][None])[0][0]; u0=project(C['p00'],(p*[-1,1,1])[None])[0][0]; print('t %.4f y %.4f'%tuple(hg[i]),p.round(4),'Haube dort %+.1f'%((float(HOOD(p[2],-p[0]))-p[1])*1000),'nächster Haubenrand %.1f mm'%(d[j]*1000),(G[j]-p).round(4),'p02',uv.round(1),ug.round(1),'p00',u0.round(1))
