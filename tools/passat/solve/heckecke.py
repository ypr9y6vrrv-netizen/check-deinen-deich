# Untere Ecke des Heckstoßfängers: Sicke, Unterkante, Diffusorgrenze und Radlaufkante aus je zwei Fotos räumlich schneiden
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import side as S, rear as R
from fugeC2 import kette
from tri import C, ray, project
def raum2(pa,A,pb,B,n=14,m=1200):
    a,b=kette(A,n),kette(B,m); ea,da=ray(C[pa],a); eb,db=ray(C[pb],b); ea,eb=np.atleast_2d(ea)[0],np.atleast_2d(eb)[0]; w=ea-eb; Z=[]
    for i in range(n):
        d=da[i]; c=db@d; aa=d@d; bb=(db*db).sum(1); p=-w@d; q=-(db@w); det=-aa*bb+c*c; s=(p*-bb+c*q)/det; u=(aa*q-c*p)/det; X=ea+d*s[:,None]; Y=eb+db*u[:,None]; l=np.linalg.norm(X-Y,axis=1); j=l.argmin(); Z.append(np.r_[(X[j]+Y[j])/2,l[j]*1e3])
    Z=np.array(Z); t,D=PATH.td(Z[:,0],Z[:,2]); return np.c_[t,Z[:,1],D,Z[:,3]]
SI3=[(962,806.6),(985,806.3),(1010,806),(1035,805.8),(1055,805.2),(1066,803.8),(1075,801),(1083,796.8),(1090,791.8),(1100,785),(1110,778.2),(1120,771.8)]
SI12=[(724,961.5),(735,960),(745,958.5),(755,957),(762,955.9),(768,953),(773,948.5),(778,943.5),(784.5,937)]
UK3=[(926.5,818),(960,818.3),(1006,818.5),(1040,818.4),(1060,818.3),(1078,817.3),(1089,815.6)]
UK12=[(706.5,970.5),(712,972),(740,969.3),(768,965.8),(780,961.5)]
UK2=[(1813,609),(1822,600.9),(1830,593.2),(1838,585.6),(1847.5,575.5)]
DI3=[(1091,815.3),(1100,808.5),(1120,793),(1140,777.5),(1160,761.8),(1165,758)]; DI12=[(785.5,962),(796,949.5),(806,937),(815,925.5),(826,912)]
RA3=[(900.9,755),(903,763),(906.3,773),(910,782),(913.8,791),(918,800),(922.3,809),(926.5,818)]; RA12=[(681.8,917.5),(684,925),(687,933),(693,946),(700,959),(706,969.8)]; RA2=[(1827.4,564.8),(1826.6,568),(1825.6,573),(1824.4,578),(1822.7,584),(1820.5,591),(1817.6,598),(1814.6,605)]
def zeig(n,Z):
    print('---',n)
    for t,y,D,l in Z: T,Y=np.array([t]),np.array([y]); print('  t %.3f y %.4f D %6.1f  Strahl %4.1f   Modell %.1f'%(t,y,D*1e3,l,R.Dlap(T,Y)[0]*1e3))
if __name__=='__main__':
    zeig('Sicke p03+p12',raum2('p03',SI3,'p12',SI12)); zeig('Unterkante p03+p12',raum2('p03',UK3,'p12',UK12)); zeig('Unterkante p03+p02',raum2('p02',UK2,'p03',UK3)); zeig('Diffusorgrenze p03+p12',raum2('p03',DI3,'p12',DI12,10)); zeig('Radlaufkante p03+p12',raum2('p03',RA3,'p12',RA12,10)); zeig('Radlaufkante p03+p02',raum2('p02',RA2,'p03',RA3,10))
