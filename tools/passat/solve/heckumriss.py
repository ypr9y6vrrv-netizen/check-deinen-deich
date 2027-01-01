# Umriss der unteren Heckecke: Modell gegen Foto (p02 links, p12 rechts) als Funktion der Bildzeile
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import side as S, rear as R
from tri import C, project
px=lambda ph,P: np.array(project(C[ph],P)[0]).reshape(-1,2)
U02=np.array([(1862,536.5),(1859.6,543),(1857.7,550),(1855.5,560),(1850.3,570),(1848.6,575),(1845,580),(1840.9,585),(1835.5,590),(1829.5,595),(1824,600),(1818,605),(1813.6,609)])
U12=np.array([(1601,880),(1599,885),(1598.5,890),(1598,900),(1595.5,910),(1592,920),(1588.5,927),(1587.5,935),(1586.5,940),(1583.5,946),(1580,951),(1574.5,955)])
t=np.linspace(4.66,5.30,161); Tb=[4.6935,4.80,4.90,5.0,5.0815,5.20,5.31]; Yb=[.2645,.2725,.2822,.2912,.2985,.3030,.3085]
def flaeche(f,y0,y1,n=80):
    a=np.linspace(0,1,n)[:,None]; lo=y0(t)[None]; hi=y1(t)[None]; Y=lo+(hi-lo)*a; T=np.broadcast_to(t,Y.shape); return T,Y,f(T,Y)
def umriss(ph,s,teile,vv):
    E=[]
    for T,Y,D in teile: u=px(ph,(PATH.pos(T,D,Y)*[s,1,1]).reshape(-1,3)); E.append(np.c_[u,T.ravel(),Y.ravel()])
    E=np.concatenate(E); o=[]
    for v in vv: m=E[abs(E[:,1]-v)<.6]; o.append(m[m[:,0].argmax()] if len(m) else [np.nan]*4)
    return np.array(o)
if __name__=='__main__':
    yb=lambda x: np.interp(x,Tb,Yb); teile=[flaeche(R.Dlap,yb,R.ST2),flaeche(R.Dlw,R.ST2,R.ST1),flaeche(S.Dfen,lambda x:R.ST1(x)+.004,lambda x:R.ST1(x)+.1)]
    for ph,s,U in (('p02',1,U02),('p12',-1,U12)):
        M=umriss(ph,s,teile,U[:,1]); print(ph); [print('  Zeile %.1f  Foto %.1f  Modell %.1f (t %.2f y %.3f)  Differenz %+.1f px'%(v,u,m[0],m[2],m[3],m[0]-u)) for (u,v),m in zip(U,M)]
