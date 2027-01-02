# Höhe der Schulterkante in mehreren Fotos auf einer Fläche: crease.py messdatei
import sys,os,json; sys.path.insert(0,os.path.abspath('gen'))
import numpy as np, cv2
from scipy.ndimage import map_coordinates, gaussian_filter1d
from tri import C,project
import geo
from side import ring, FLD
T=np.arange(*(map(float,sys.argv[1:4]) if len(sys.argv)>3 else (4.15,4.98,.05))); O={}
for ph,sg in (('p02',-1),('p03',-1),('p12',-1),('p20',1),('p24',1),('p08',1)):
    im=cv2.cvtColor(cv2.imread(f'ref/{ph}_1920.jpg'),cv2.COLOR_BGR2GRAY).astype(float); r=[]
    for t in T:
        y0=FLD["ring"].line(5,t,t,1)[0,1]; y=np.arange(y0-.02,y0+.02,.0005); v=0
        for dt in np.linspace(-.012,.012,13):
            X=ring(np.full(len(y),t+dt),y,0,True)*[(-1 if sg>0 else 1),1,1]; uv=project(C[ph],X)[0]; v=v+map_coordinates(im,[uv[:,1],uv[:,0]],order=1,mode='nearest')
        g=np.gradient(gaussian_filter1d(v/13,2)); i=np.argmax(g*(1 if ph!='p08' else 1)); r.append((y[i],g[i]))
    O[ph]=np.array(r)
print('t     Modell  '+'  '.join(f'{p:>13}' for p in O))
for i,t in enumerate(T): print('%.2f  %.4f '%(t,FLD['ring'].line(5,t,t,1)[0,1]),'  '.join('%.4f (%4.1f)'%tuple(O[p][i]) for p in O))
