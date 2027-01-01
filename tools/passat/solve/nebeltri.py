# Nebelscheinwerfer: Punkte aus p02 und gespiegeltem p00 räumlich bestimmen; Tiefe gegenüber der Haut auf dem Sehstrahl von p02
import sys; sys.path[:0]=['gen','.']; import numpy as np
from geo import *; import side, lines as L
from tri import C, project, ray
from scipy.optimize import brentq
PT={'Glas aussen oben':((800.5,754.0),(1469.,563.6)),'Glas aussen unten':((816.3,797.6),(1456.3,597.6)),'Glas innen Spitze':((630.2,764.6),(1584.5,562.0)),'Loch':((645.9,788.7),(1574.6,580.5)),
 'E1 Fuss':((837.7,801.2),(1440.3,603.6)),'E2 Fuss':((832.7,803.3),(1446.0,602.6)),'Rueckwand Ecke unten':((820.3,806.5),(1454.3,604.3)),'Steg oben':((600.,763.5),(1606.3,558.5)),'Steg unten':((599.,781.),(1606.8,571.5)),
 'E1 Bogen':((818.,756.),(1452.5,566.5)),'E1 Mitte':((830.2,783.3),(1444.5,589.)),'E2 Mitte':((822.5,780.),(1450.3,584.5))}
def strahl(ph,uv,m=1):
    e,d=ray(C[ph],np.array([uv],float)); e=np.atleast_2d(e)[0]*[m,1,1]; d=np.atleast_2d(d)[0]*[m,1,1]; return e,d/np.linalg.norm(d)
if __name__=='__main__':
    for k,(a,b) in PT.items():
        e1,d1=strahl('p02',a); e2,d2=strahl('p00',b,-1); A=np.c_[d1,-d2]; s=np.linalg.lstsq(A,e2-e1,rcond=None)[0]; X1,X2=e1+d1*s[0],e2+d2*s[1]; X=X1; r=np.linalg.norm(X1-X2)*1e3
        f=lambda u: (lambda P: (lambda t,D: float(np.ravel(D)[0]-side.Dfen(np.ravel(t),np.array([P[1]]))[0]))(*side.PATH.td(np.array([P[0]]),np.array([P[2]]))))(e1+d1*u)
        try: u0=brentq(f,s[0]-.16,s[0]+.10); tief=(s[0]-u0)*1e3
        except Exception as ex: tief=float('nan')
        t,D=side.PATH.td(np.array([X[0]]),np.array([X[2]])); print('%-22s Punkt %s  Strahlabstand %.1f mm  Tiefe auf dem Sehstrahl %.1f mm  t %.3f'%(k,np.round(X,4).tolist(),r,tief,float(np.ravel(t)[0])))
