# oberes Ende der Fuge B aus abgelesenen Punkten in p02 und p03: Lage t(y) und Tiefe
from fugeA import *
A=np.array([(1475.5,313.9),(1481.0,318.5),(1482,322),(1482.8,327),(1483.7,332),(1485,337),(1486.6,342),(1489.3,348),(1492.3,354),(1495.5,360),(1498,365),(1499.7,369)]); B=np.array([(495.3,341.3),(488,346.2),(484.8,351),(482.3,355),(479.3,360),(476,365),(472.2,370),(468,375),(465,378.7)])
def kette(Q,n=40): s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; return np.c_[np.interp(np.linspace(0,s[-1],n),s,Q[:,0]),np.interp(np.linspace(0,s[-1],n),s,Q[:,1])]
a,b=kette(A),kette(B); ea,da=ray(C['p02'],a); eb,db=ray(C['p03'],b); ea,eb=np.atleast_2d(ea)[0],np.atleast_2d(eb)[0]
# jeden Strahl aus p02 mit der Kurve aus p03 schneiden (kürzester Abstand der Strahlen)
R=[]
for i in range(len(a)):
    w=ea-eb; best=None
    for j in range(len(b)):
        M=np.array([[da[i]@da[i],-da[i]@db[j]],[da[i]@db[j],-db[j]@db[j]]]); s=np.linalg.solve(M,[-w@da[i],-w@db[j]]); X,Y=ea+da[i]*s[0],eb+db[j]*s[1]; d=np.linalg.norm(X-Y)
        if best is None or d<best[0]: best=(d,(X+Y)/2,X[1]-Y[1])
    R.append(np.r_[best[1],best[0]*1e3])
R=np.array(R); t,D=PATH.td(R[:,0],R[:,2]); y=R[:,1]; Dr,Df=side.Dring(t,y),side.Dfen(t,y); G=np.asarray(side.GB,float)
for i in range(0,len(t),3): print('y %.4f t %.4f  D %.4f  Tür %.4f (Unterschied %+.1f mm, ohne Rundung %+.1f)  Strahlabstand %.1f mm   Linie jetzt %.4f'%(y[i],t[i],D[i],Dr[i],(D[i]-Dr[i])*1e3,(D[i]-Df[i])*1e3,R[i,3],np.interp(y[i],G[:,1],G[:,0])))
print('BLf(3.06..3.09)',side.BLf(np.array([3.06,3.075,3.09])))
np.savez('fugeB2.npz',t=t,y=y,D=D)
