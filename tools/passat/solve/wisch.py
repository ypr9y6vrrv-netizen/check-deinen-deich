# Heckwischer: Punkte aus p03 und p11 räumlich schneiden; Höhe über der Scheibe
import sys; sys.path.insert(0,'gen')
import numpy as np
from tri import C, ray, project
from tail import TAIL
def X2(a,b):
    e,d=ray(C['p03'],[a]); f,g=ray(C['p11'],[b]); d,g=d[0],g[0]; w=e-f; A=np.array([[d@d,-d@g],[d@g,-g@g]]); s=np.linalg.solve(A,[-(w@d),-(w@g)]); P,Q=e+d*s[0],f+g*s[1]; return (P+Q)/2,np.linalg.norm(P-Q)*1000
for n,a,b in (('Quadrat',(1640.5,300),(576,487.5)),('Armspitze',(1657.5,305),(614,496)),('Blattkappe oben r',(1713,303),(730,498.5)),('Blattkappe oben l',(1702.5,302),(716,498)),('Naht oben r',(1562,297.8),(430,473)),('Naht Ecke',(1565.2,304.6),(427,483)),('Kappe oben l',(1528,297),(397,466)),('Blatt unten r',(1708,313),(733,517)),('Armende unten',(1652,309.8),(606,498))):
    P,g=X2(a,b); z=float(TAIL(abs(P[0]),P[1])); dx=(float(TAIL(abs(P[0]),P[1]+.001))-z)/.001; print('%-18s x %.4f y %.4f z %.4f  Strahlabstand %.1f mm  Höhe über Scheibe %.1f mm'%(n,*P,g,(P[2]-z)/np.hypot(1,dx)*1000))
