# Innenraumpunkte aus p02 + p03 triangulieren (Strahlen kürzester Abstand)
import sys; sys.path.insert(0,'gen')
import numpy as np
from tri import C, ray
def tri2(a,qa,b,qb,ma=1,mb=1):
    e1,d1=ray(C[a],np.array([qa],float)); e2,d2=ray(C[b],np.array([qb],float)); e1,e2=np.ravel(e1),np.ravel(e2); d1,d2=d1[0],d2[0]
    if ma<0: e1=e1*[-1,1,1]; d1=d1*[-1,1,1]
    if mb<0: e2=e2*[-1,1,1]; d2=d2*[-1,1,1]
    A=np.stack([d1,-d2],1); s=np.linalg.lstsq(A,e2-e1,rcond=None)[0]; p,q=e1+d1*s[0],e2+d2*s[1]; return (p+q)/2,np.linalg.norm(p-q)*1000
if __name__=='__main__':
    np.set_printoptions(suppress=True,precision=3)
    for n,a,b in (('Kopfstützenstab außen oben',(1326,232),(682,266.5)),('Stab innen oben',(1259.5,232),(749,265.5)),('Stab außen unten',(1327,262),(682,289)),('Stab innen unten',(1260,262),(749,287))):
        p,d=tri2('p02',a,'p03',b); print(n,p,'Abstand %.1f mm'%d)
