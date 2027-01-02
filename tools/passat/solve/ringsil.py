# Umriss der Ringfläche je Foto (äußerster Bildpunkt je Bildzeile)
import sys; sys.path.insert(0,'gen')
import numpy as np
from tri import C, project
from geo import PATH, FLD
def ringsil(ph, side, vs, t0=4.5, t1=5.6, y0=.45, y1=1.0, D=None, far='auto'):
    t,y=np.meshgrid(np.linspace(t0,t1,500),np.linspace(y0,y1,400)); d=(D or (lambda a,b: FLD['ring'](a,b)))(t.ravel(),y.ravel()); P=PATH.pos(t.ravel(),d,y.ravel())*[side,1,1]; uv=project(C[ph],P)[0]; out=[]
    sg=-1 if (ph,side) in (('p11',1),('p12',1),('p03',1),('p02',-1)) else 1
    for v in vs:
        m=np.abs(uv[:,1]-v)<1.2; 
        if not m.any(): out.append(np.nan); continue
        u=uv[m]; i=np.argsort(sg*u[:,0])[-12:]; out.append(float(np.median(u[i,0])))
    return np.array(out)
if __name__=='__main__':
    for ph,s,vs in (('p11',1,range(650,1000,25)),('p03',-1,range(440,640,20)),('p12',-1,range(665,900,20))): print(ph,[(v,round(u,1)) for v,u in zip(vs,ringsil(ph,s,vs))])
