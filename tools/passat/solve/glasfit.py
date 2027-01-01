# Seitenscheiben als eine glatte Tonnenfläche x(z,y): Randtiefen aus dem Rahmen, Steglage aus p02+p03
import sys; sys.path.insert(0,'gen')
import numpy as np
from tri import C, ray, project
from geo import td, PATH
from side import Dfen
from glass import _ybot,_ytop,gdep
def steg(du):
    L2=np.array([(1224.0,281),(1224.9,288.2),(1227.3,308),(1229.2,326.6),(1232.6,350)]); L3=np.array([(359.5,272),(351.8,290.3),(333.7,331.8),(318.3,370.3)])+[du,0]; e,D=ray(C['p02'],L2); O=[]
    for p,d in zip(L2,D):
        k=np.linspace(7,11,4001); X=e+d*k[:,None]; uv=project(C['p03'],X)[0]; u=np.interp(uv[:,1],L3[:,1],L3[:,0]); O.append(X[int(np.argmin(np.abs(uv[:,0]-u)))])
    return np.array(O)
for du in (0,4.5):
    S=steg(du); t,y,d=td(S); print('du',du,'Tiefe',((Dfen(t,y)-d)*1000).round(1),'t',t.round(3),'x',(-S[:,0]).round(4),'y',y.round(3))
S=steg(4.5); P=lambda t,y,dep: PATH.pos(t,Dfen(t,y)-dep,y)
tt=np.linspace(2.35,4.30,24); top=P(tt,_ytop(tt),np.full(24,.0126)); tb=np.linspace(2.02,4.35,26); bot=P(tb,_ybot(tb),np.full(26,.021)); mid=P(np.linspace(3.1,4.2,10),(_ybot(np.linspace(3.1,4.2,10))+_ytop(np.linspace(3.1,4.2,10)))/2,np.full(10,.008))
A=np.r_[top,bot,mid,S]; w=np.r_[np.full(24,1/.004),np.full(26,1/.006),np.full(10,1/.008),np.full(len(S),1/.006)]
B=lambda Q: np.c_[np.ones(len(Q)),Q[:,1]-1.2,(Q[:,1]-1.2)**2,Q[:,2],Q[:,2]**2,Q[:,2]**3,(Q[:,1]-1.2)*Q[:,2],(Q[:,1]-1.2)*Q[:,2]**2]
c=np.linalg.lstsq(B(A)*w[:,None],-A[:,0]*w,rcond=None)[0]; r=(B(A)@c+A[:,0])*1000; print('Koeff',c.round(5).tolist()); print('oben',r[:24].round(1).tolist()); print('unten',r[24:50].round(1).tolist()); print('Mitte',r[50:60].round(1).tolist()); print('Steg',r[60:].round(1).tolist()); print('Krümmungsradius quer',1/(2*abs(c[2])))
print('--- feste Wölbung')
for R_ in (1.8,2.5,4.0):
    c2=-1/(2*R_); m=np.r_[np.ones(60,bool),np.zeros(len(S),bool)]; m[:3]=False; m[24:30]=False; Bm=np.delete(B(A),2,1); y=-A[:,0]-c2*(A[:,1]-1.2)**2; c=np.linalg.lstsq((Bm*w[:,None])[m],(y*w)[m],rcond=None)[0]; r=(Bm@c-y)*1000
    print('R',R_,'Koeff',c.round(5).tolist()); print(' oben',r[:24:3].round(1).tolist(),'unten',r[24:50:3].round(1).tolist(),'Mitte',r[50:60:3].round(1).tolist(),'Steg',r[60:].round(1).tolist())
