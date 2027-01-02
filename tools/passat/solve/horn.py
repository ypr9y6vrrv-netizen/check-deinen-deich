# Kotflügelspitze zwischen Haube, Scheibe und A-Säule: Kanten aus p02 (links) und p00 (rechts) räumlich
import sys; sys.path.insert(0,'gen')
from paar import *
from side import *; import lines as L
np.set_printoptions(suppress=True,linewidth=170)
def zeig(name,O):
    print(name)
    for p in O:
        if np.isnan(p[0]): print('  --'); continue
        t,y,d=[float(np.ravel(v)[0]) for v in td(p[None,:3])]; print('  ',p[:3].round(4),'px %.2f'%p[3],'t %.4f y %.4f  Fläche %+.1f mm'%(t,y,(d-float(Dfen(np.array([t]),np.array([y]))[0]))*1000))
a,_=fein('p02',[(1124.5,344.3),(1130,342.6),(1140,339),(1150,332),(1156.5,322.5)],w=2.5,mode='edge+'); a2,_=fein('p02',[(1124.5,344.3),(1130,342.6),(1140,339),(1150,332),(1156.5,322.5)],w=2.5,mode='edge-'); print('p02 Versatz edge+/-',a[::6].round(1).tolist(),a2[::6].round(1).tolist())
b,g=fein('p00',[(1076.5,286.6),(1065,286),(1055,283),(1045,278),(1037,272.8)],w=2.5,mode='edge+'); b2,g2=fein('p00',[(1076.5,286.6),(1065,286),(1055,283),(1045,278),(1037,272.8)],w=2.5,mode='edge-'); print('p00',b[::6].round(1).tolist(),g[::6].round(0),b2[::6].round(1).tolist(),g2[::6].round(0))
zeig('Scheibenkante (von Hand)',raum('p02',sp([(1123.5,344.5),(1130,342.6),(1140,339),(1150,332),(1157,322)],1.),'p00',sp([(1077,286.5),(1065,286),(1055,283),(1045,278),(1036.5,272.5)],1.),12))
zeig('Scheibenkante (gezogen)',raum('p02',a2,'p00',b,12)); 
c,_=fein('p02',[(1157.5,322.3),(1167,326.5),(1176,331.5),(1182.5,339.5)],w=2); d,_=fein('p00',[(1036,272.8),(1028,277.5),(1020,283.5)],w=2,mode='light'); print(c[::5].round(1).tolist(),d[::5].round(1).tolist())
zeig('A-Säulen-Fuge',raum('p02',c,'p00',d,10))
e,_=fein('p02',[(1124,345.5),(1129,351),(1134.5,357)],w=2); f,_=fein('p00',[(1076.8,288),(1075.6,293),(1074.5,298)],w=2); print(e[::4].round(1).tolist(),f[::3].round(1).tolist())
zeig('Haubenecke',raum('p02',e,'p00',f,8))
