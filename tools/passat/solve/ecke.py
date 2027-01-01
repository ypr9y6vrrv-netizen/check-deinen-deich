# hintere Haubenecke, Windlauf: Punkte aus p02 (links) und p00 (rechts, gespiegelt) räumlich schneiden
import sys; sys.path.insert(0,'gen')
import numpy as np
from tri import C, ray, project
def zwei(pa,uva,pb,uvb):
    """linker Punkt in Foto pa, spiegelgleicher rechter Punkt in Foto pb"""
    e,d=ray(C[pa],uva); f,g=ray(C[pb],uvb); m=np.array([-1,1,1.]); f=f*m; w=g[0]*m; d=d[0]; A=np.array([[1,-d@w],[d@w,-1]]); s=np.linalg.solve(A,[(f-e)@d,(f-e)@w]); P=e+d*s[0]; Q=f+w*s[1]; return (P+Q)/2,np.linalg.norm(P-Q)*1000
if __name__=='__main__':
    from top import hoodS,HOOD,WIND
    from geo import PATH
    for name,a,b in (('Ecke Haube/Scheibe',(1123.5,344.5),(1077,286.5)),('Knick Kante',(1135,357.7),(1074.3,299.)),('Säule oben',(1157,322),(1036.5,272.5)),('Säule unten',(1182.5,339.5),(1020,283.5))):
        P,e=zwei('p02',a,'p00',b); x,y,z=P; t,d,_=PATH.td(P[None]) if 0 else (0,0,0); print('%-22s %s Abstand %.1f mm | Haube dort y %.4f Scheibe y %.4f'%(name,P.round(4),e,float(HOOD(z,abs(x))),float(WIND(abs(x),z))), 'p02',project(C['p02'],P[None])[0][0].round(1),'p00',project(C['p00'],(P*[-1,1,1])[None])[0][0].round(1))
