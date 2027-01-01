# Höhe der hinteren Haubenkante aus p02 (links) und p00 (rechts) für gegebene Grundrisslinie z_e(x)
import sys; sys.path.insert(0,'gen')
import numpy as np
from tri import C, ray, project
from haubkante import spalte
from geo import sp
from top import HOOD
np.set_printoptions(suppress=True,linewidth=170,precision=4)
he=np.array([(.064,-1.0925),(.154,-1.079),(.28,-1.0655),(.433,-1.0475),(.559,-1.034),(.625,-1.0215),(.672,-1.0065),(.710,-.990),(.7398,-.9683)]); he=sp([tuple(q) for q in he],.005); xe,ze=he.T
def hoehe(ph,s,off=(0,0)):
    """s=-1 linke Seite, +1 rechte Seite: y(x) so, dass die Kante auf der Bildlinie liegt"""
    P=np.c_[s*xe,HOOD(ze,xe),ze]; uv=project(C[ph],P)[0]; r,g=spalte(ph,uv[:,0],lambda x: np.interp(x,*(uv[np.argsort(uv[:,0])].T)),w=4,sign=1); D=P.copy(); D[:,1]+=.005; uv2=project(C[ph],D)[0]; k=(uv2[:,1]-uv[:,1])/.005; return P[:,1]+(r+off[1]-uv[:,1])/k,g,r-uv[:,1]
if __name__=='__main__':
    a,ga,ra=hoehe('p02',-1); b,gb,rb=hoehe('p02',1); c,gc,rc=hoehe('p00',1,(0,-.5)); 
    for i in range(0,len(xe),6): print('x %.3f z %.4f  Feld %.4f | p02 links %.4f (%+.1f, %.0f)  p02 rechts %.4f (%+.1f, %.0f)  p00 rechts %.4f (%+.1f, %.0f)'%(xe[i],ze[i],HOOD(ze[i],xe[i]),a[i],ra[i],ga[i],b[i],rb[i],gb[i],c[i],rc[i],gc[i]))
