# Gehäuse des VW-Zeichens im Grill (p02): Radius und Tiefe der hinteren Kante und der Leistenenden
import sys; sys.path.insert(0,'gen'); import numpy as np; from tri import C, ray, project
B=np.array([0,.616,-2.209]); T,U=np.array([0,.686,-2.193]),np.array([0,.545,-2.216]); v=(T-U)/np.linalg.norm(T-U); n=np.array([0,-v[2],v[1]]); n=n if n[2]<0 else -n; u=np.cross(v,n)
def kreis(Q,hs):
    e,d=ray(C['p02'],np.array(Q,float)); e=np.atleast_2d(e)[0]; o=[]
    for h in hs: c=B+n*h; s=((c-e)@n)/(d@n); X=e+d*s[:,None]-c; r=np.hypot(X@u,X@v); o.append((h,r.mean(),r.std(),r))
    return o
print('Gehäusekante rechts'); [print('   Tiefe %.0f mm  Radius %.1f ± %.1f  '%(-h*1e3,m*1e3,s*1e3),(r*1e3).round(1)) for h,m,s,r in kreis([(354,563),(362,577),(366.5,590),(367,600),(366.5,615),(363,627),(356,639),(347,648)],-np.array([10,20,30,40,50,60,70,80])*1e-3)]
print('Chromring außen'); [print('   Tiefe %.0f mm  Radius %.1f ± %.1f  '%(-h*1e3,m*1e3,s*1e3),(r*1e3).round(1)) for h,m,s,r in kreis([(330,562.5),(343,566.5),(353,578),(358,592),(358.5,606),(355,620),(347,634),(335,645),(322,649.5)],-np.array([-5,0,5,10])*1e-3)]
print('zweite Kante'); [print('   Tiefe %.0f mm  Radius %.1f ± %.1f  '%(-h*1e3,m*1e3,s*1e3),(r*1e3).round(1)) for h,m,s,r in kreis([(340,560),(350,567),(358,580),(362,594),(362,608)],-np.array([0,5,10,15,20,30])*1e-3)]
from grill import *
import grill as G
for nme,q,De in (('Leiste 2 oben',(371,592.5),DB[1]),('Leiste 2 unten',(369,601),DB[1]),('Leiste 3 oben',(367.5,624.5),DB[2]),('Leiste 3 unten',(362,633),DB[2])):
    e,d=ray(C['p02'],np.array([q],float)); e=np.atleast_2d(e)[0]; d=d[0]; s=np.linspace(2,9,70001); X=e+d*s[:,None]; t,D=PATH.td(X[::50,0],X[::50,2]); g=D-De(np.clip(t,.01,.6)); i=np.where((g[:-1]>0)&(g[1:]<=0))[0]; j=i[0]; w=g[j]/(g[j]-g[j+1]); P=X[::50][j]*(1-w)+X[::50][j+1]*w; tt,_=PATH.td(np.array([P[0]]),np.array([P[2]])); r=P-B; print(nme,'t %.4f y %.4f  x %.1f mm  Abstand von der Zeichenachse %.1f mm, Tiefe %.1f mm'%(tt[0],P[1],P[0]*1e3,np.hypot(r@u,r@v)*1e3,-(r@n)*1e3))
