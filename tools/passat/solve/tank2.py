import sys,os,json; sys.path.insert(0,os.path.abspath('gen'))
import numpy as np
from tri import C,project,ray
from side import ring, PATH
from tank import O
from geo import sp
from shapely.geometry import LineString, Point, Polygon
q24=lambda X,Y:(4.10+X*.4e-3,1.03-(Y-481)*.4e-3)
P24=[q24(*p) for p in [(800,523),(840,540),(870,560),(895,585),(910,610),(920,635),(925,660)]]; P24u=[q24(*p) for p in [(870,715),(845,740),(820,765),(800,795),(780,820),(755,845),(720,870)]]; L24=[q24(*p) for p in [(255,700),(285,660),(305,630),(335,600),(370,573),(410,552),(450,541)]]; L24u=[q24(*p) for p in [(232,730),(217,765),(222,810),(235,845),(260,880),(300,895)]]
poly=Polygon(sp(O+[O[0]],1.5)); ol=LineString(poly.exterior.coords); R=[]
for nm,S in (('rechts oben',P24),('rechts unten',P24u),('links oben',L24),('links unten',L24u)):
    S=np.array(S); X=ring(S[:,0],S[:,1],0,True)*[-1,1,1]; uv=project(C['p24'],X)[0]; e,d=ray(C['p24'],uv); d=d/np.abs(d[:,:1]); print(nm)
    for x,w,s in zip(X,d,S):
        dk=np.linspace(-.035,.035,281); Q=x+w*dk[:,None]; v=project(C['p20'],Q)[0]; g=np.array([(-1 if poly.contains(Point(p)) else 1)*ol.distance(Point(p)) for p in v]); i=np.where(np.diff(np.sign(g))!=0)[0]
        if not len(i): print('  kein Schnitt',s.round(4),'Abstand px',round(float(np.abs(g).min()),1)); continue
        i=i[np.argmin(abs(dk[i]))]; a=dk[i]+(dk[i+1]-dk[i])*g[i]/(g[i]-g[i+1]); q=x+w*a; t,dd=PATH.td(q[0],q[2]); D0=PATH.td(*(lambda z:(z[0,0],z[0,2]))(ring(t,np.array([q[1]]),0,True)))[1]; print('  p24 (%.3f,%.3f) -> t %.4f y %.4f d %.4f  Abweichung zum Modell %+.1f mm'%(*s,t[0],q[1],dd[0],(dd[0]-D0[0])*1000)); R.append([float(t[0]),float(q[1]),float(dd[0]),float(dd[0]-D0[0])])
json.dump(R,open('tank.json','w'))
