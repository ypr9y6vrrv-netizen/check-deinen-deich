import sys; sys.path.insert(0,'gen'); import numpy as np; from grill import *; from tri import C, project
for (ta,da),(tb,db) in RIB:
    for y in (.6665,.616,.566):
        w=(y-.55)/.12; t=tb+(ta-tb)*w; P=PATH.pos(np.array([t]),np.array([db+(da-db)*w]),np.array([y]))[0]; e=onorm(np.array([t]),np.array([0]))[0]; s=np.array([e[2],0,-e[0]]); a,b=project(C['p02'],np.stack([P-s*.0019,P+s*.0019]))[0]; print('Steg y %.3f: Mitte Bild (%.1f,%.1f) → Ausschnitt (%.0f,%.0f); 3,8 mm = %.2f px = %.1f Ausschnitt-px'%(y,*((a+b)/2),((a+b)/2-[330,520])[0]*6.326,((a+b)/2-[330,520])[1]*6.326,np.linalg.norm(a-b),np.linalg.norm(a-b)*6.326))
