# Haubenkante räumlich aus p23 (beide Seiten), p02 (links) und p00 (rechts)
import sys; sys.path.insert(0,'gen')
import numpy as np, cv2, json
import top as T
from top import *
from tri import C, project
from fuge import abst
from paar import fein
from scipy.optimize import least_squares
from scipy.ndimage import map_coordinates, gaussian_filter1d, median_filter
from scipy.interpolate import CubicSpline, UnivariateSpline
np.set_printoptions(suppress=True,linewidth=170,precision=4)
def kante(ph,pts,w=2.,k=2,step=1.5,glatt=8):
    """Linie auf den stärksten Farbsprung ziehen, dann glätten"""
    im=cv2.imread(f'ref/{ph}_3840.jpg').astype(float); P=sp([tuple(p) for p in pts],step); t=nz(np.gradient(P,axis=0)); n=np.c_[t[:,1],-t[:,0]]; e=np.arange(-w-1.5,w+1.6,.1); v=0
    for q in np.linspace(-2.5,2.5,11): U=P[:,None]+n[:,None]*e[None,:,None]+t[:,None]*q; v=v+np.stack([map_coordinates(im[...,c],[(U[...,1]+.5)*k-.5,(U[...,0]+.5)*k-.5],order=1) for c in range(3)],-1)
    g=np.abs(gaussian_filter1d(v/11,6,axis=1,order=1)).sum(-1); m=(np.abs(e)<=w); g=g*m; i=g.argmax(1); o=e[i]; a=g.max(1); o=median_filter(o,9,mode='nearest'); s=np.arange(len(o)); f=UnivariateSpline(s,o,w=np.clip(a/np.median(a),.2,2),s=len(o)*.05); return P+n*f(s)[:,None],o-f(s)
li=[(1625.3,532),(1635.3,554.5),(1644.5,579.5),(1649,594.5),(1653.5,614.5),(1657.8,637),(1661.5,662),(1663.3,682),(1664.3,702),(1664.5,719.5),(1663.3,742),(1661,762),(1659,779.5),(1656,799.5),(1651.5,824.5),(1647,844.5),(1642.8,862),(1637.8,882),(1631.5,904.5),(1624,927),(1617,944.5)]
# rechte Seite: aus dem zweiten Bild abgelesen (Ursprung 259,502; Faktor 4; Versatz 734)
re=[(852,170),(838,230),(826,290),(818,350),(813,430),(810,520),(809,620),(812,700),(820,770),(833,850),(848,930),(864,1010),(884,1090),(908,1170),(935,1255),(960,1330),(985,1400),(1015,1490),(1050,1590),(1085,1680),(1120,1770),(1160,1870)]; re=[(259+(a-734)/4,502+b/4) for a,b in re]
p02=[(718.9,490),(737.1,480.7),(761.4,469.3),(775.7,462.9),(797.1,454.3),(825.7,444),(851.4,436.8),(880,428.2),(907.1,418.7),(935.7,410.1),(964.3,401.6),(992.9,393.7),(1021.4,386.3),(1050,379.1),(1067.5,374.4),(1080,371.3),(1090,368.7),(1102,365.4),(1115,361.6),(1124,359.7),(1133,358)]
p00=[(1077.5,298.6),(1102.9,300.6),(1128.6,302.9),(1160,307.2),(1188.6,311.2),(1217.1,315),(1245.7,318.9),(1274.3,322.4),(1300,326)]
if __name__=='__main__':
    L,rl=kante('p23',li); R,rr=kante('p23',re); A,ga=fein('p02',p02,w=1.2,step=1,mode='light',sg=.5); B,gb=fein('p00',p00,w=1.2,step=1,mode='light',sg=.6)
    print('Streuung p23 links %.2f rechts %.2f px'%(rl.std(),rr.std())); M1=np.array([-1,1,1.]); M0=np.ones(3)
    K=T._HF.line(2,-2.11,-.988,120); nk=12; zk=np.linspace(-2.02,-.9865,nk); xk=np.interp(zk,K[:,0],K[:,1]); X0=np.r_[-xk,HOOD(zk,xk)]; z=np.linspace(-2.02,-.9865,120)
    def F(q,aus=False):
        x,y=CubicSpline(zk,q[:nk])(z),CubicSpline(zk,q[nk:2*nk])(z); P=np.c_[x,y,z]; o=q[2*nk:]
        def r(ph,M,L,off=(0,0)):
            uv=project(C[ph],P*M)[0]; lo,hi=L.min(0)-1,L.max(0)+1; ax=1 if ph=='p23' else 0; m=(uv[:,ax]>lo[ax])&(uv[:,ax]<hi[ax]); d=abst(uv+off,L); return np.where(m,d,0)
        rs=[r('p23',M0,L,(o[0],o[1])),r('p23',M1,R,(o[0],o[1])),r('p02',M0,A,(0,o[2])),r('p00',M1,B,(0,o[3]))]
        return (P,rs) if aus else np.r_[rs[0]/.5,rs[1]/.5,rs[2]/.4,rs[3]/.4,np.diff(q[:nk]-X0[:nk],3)/.003,np.diff(q[nk:2*nk]-X0[nk:],3)/.002,(q[nk:2*nk]-X0[nk:])/.02,np.repeat(o/np.array([.5,1.,.6,.8]),6)[:24],(x[-1]+.7742)/.0004,(y[-1]-.9735)/.0004]
    _,r0=F(np.r_[X0,0,0,0,0],True); print('Modell bisher rms px: p23 li %.2f re %.2f  p02 %.2f  p00 %.2f'%tuple(np.sqrt((a[a!=0]**2).mean()) for a in r0)); print(' Verlauf p23 li',r0[0][::10].round(1),'\n         p23 re',r0[1][::10].round(1),'\n         p02',r0[2][::10].round(1))
    s=least_squares(F,np.r_[X0,0,0,0,0],loss='soft_l1',x_scale=np.r_[np.full(2*nk,.01),1,1,1,1]); P,r1=F(s.x,True); print('nachher rms px: p23 li %.2f re %.2f  p02 %.2f  p00 %.2f'%tuple(np.sqrt((a[a!=0]**2).mean()) for a in r1),'Versatz p23 u %.2f v %.2f, p02 v %.2f, p00 v %.2f'%tuple(s.x[2*nk:])); x=np.interp(P[:,2],K[:,0],K[:,1]); print('   z        x(neu)   y(neu)   x(alt)   dx mm   y-Feld an der neuen Stelle -> dy mm'); print(np.c_[P[:,2],-P[:,0],P[:,1],x,(-P[:,0]-x)*1000,(P[:,1]-HOOD(P[:,2],-P[:,0]))*1000][::6])
    np.save('hkante.npy',P)
