# Kanten der hinteren Ecke aus p03 (Bildpunkte 1920) -> (t, y)
import sys,os; sys.path.append(os.path.abspath('.')); sys.path.insert(0,os.path.abspath('gen'))
import numpy as np
from tri import C, project
from rear import *
import sys as _s; RR=_s.modules['rear']
K=[(1102,476),(1095,500),(1088,520),(1083,540),(1077,560),(1073.5,574),(1078,583),(1087,594),(1100,608),(1115,621),(1130,631.5),(1145,638),(1160,641),(1180,642.5),(1200,643.2),(1250,644),(1300,643.8)]
B=[(1073.5,574),(1100,576.5),(1130,577),(1160,576.5),(1190,575),(1220,573.5),(1243,572.5)]; L3=[(1145,508.5),(1180,507.6),(1210,506.8),(1238,506)]
cam=C['p03']; t=np.linspace(4.9,5.62,900); q=np.linspace(-.06,.27,420); T,Q=np.meshgrid(t,q,indexing='ij'); X=RR._bp(T.ravel(),Q.ravel()).reshape(T.shape+(3,)); p=project(cam,X.reshape(-1,3))[0].reshape(T.shape+(2,))
for n,LL in (('K',K),('B',B),('L3',L3)):
    o=[]
    for s in LL: d=np.hypot(*(p-np.array(s)).transpose(2,0,1)); i=np.unravel_index(d.argmin(),d.shape); o.append((round(t[i[0]],4),round(float(X[i][1]),4),round(float(q[i[1]]),4)))
    print(n,o)
# Knick der Heckklappe an der Fuge
x=np.full(200,-.585); y=np.linspace(.70,.84,200); z=TAIL(x,y); s=np.gradient(z,y); print([(round(float(a),3),round(float(b),3)) for a,b in zip(y[::10],s[::10])])
print([ (k,FLD['tail'].bq[k](.585).round(4)) for k in range(len(FLD['tail'].bq))])
