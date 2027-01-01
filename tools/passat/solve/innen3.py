# Kamera des Cockpitfotos p39 aus Lenkrad (bekannte Lage) und spiegelgleichen Punktpaaren
import sys; sys.path.insert(0,'gen')
import numpy as np, json
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull
from innen2 import ring, dist
L0=np.array([-.3655,.911,-.501]); W,H=1920,1440
def cam(q):
    cx,cy,cz,yaw,pit,rol,f=q; cy_,sy=np.cos(yaw),np.sin(yaw); fw=np.array([sy*np.cos(pit),-np.sin(pit),-cy_*np.cos(pit)]); r=np.array([cy_,0,sy]); d=np.cross(fw,r); c,s=np.cos(rol),np.sin(rol); r,d=r*c+d*s,-r*s+d*c; return np.array([cx,cy,cz]),np.stack([r,d,fw]),f
def proj(q,P): e,R,f=cam(q); v=(np.asarray(P,float)-e)@R.T; return v[...,:2]/v[...,2:]*f+[W/2,H/2]
def strahl(q,u): e,R,f=cam(q); d=np.c_[(np.atleast_2d(u)-[W/2,H/2])/f,np.ones(len(np.atleast_2d(u)))]@R; return e,d
# Umriss des Kranzes oben und seitlich
K=np.array([(62,640),(68,560),(90,490),(130,425),(190,373),(260,345),(330,334),(400,333),(470,342),(540,368),(610,418),(665,490),(695,560),(703,630),(692,700),(80,740)],float)
PA=[((775,563),(1165,563)),((862,852),(1090,852)),((884,962),(1068,960)),((843,1000),(1115,1000)),((897,1160),(1076,1160)),((97,345),(1650,335))]
def F(q,voll=False):
    c=q[:7]; a=q[7]; P=ring([*L0,a]); U=proj(c,P); h=ConvexHull(U); r=[dist(K,U[h.vertices])]
    for i,(l,m) in enumerate(PA): w,y,z=q[8+3*i:11+3*i]; X=np.array([(-w,y,z),(w,y,z)]); r.append((proj(c,X)-np.array([l,m],float)).ravel()*(1 if i<5 else .15))
    pr=[(q[6]-1440)/30,(q[7]-np.radians(20))/np.radians(3),(q[8+15]-.655)/.02*3,(q[9+15]-.985)/.02*3,(q[10+15]+.86)/.03*3,q[5]/.01]; return np.r_[np.concatenate(r),pr]
if __name__=='__main__':
    x0=np.r_[-.1,1.25,.25,0,.45,0,1440,np.radians(20)]; 
    for w,y,z in ((.12,.9,-.6),(.07,.75,-.55),(.05,.6,-.3),(.08,.58,-.3),(.06,.55,-.1),(.655,.985,-.86)): x0=np.r_[x0,w,y,z]
    s=least_squares(F,x0,x_scale=np.r_[.05,.05,.05,.02,.02,.01,50,.05,np.tile([.02,.05,.05],6)],loss='soft_l1',max_nfev=400); q=s.x; np.set_printoptions(suppress=True,precision=3,linewidth=150)
    print('Kamera',q[:3],'Gier %.1f Nick %.1f Roll %.1f'%tuple(np.degrees(q[3:6])),'f %.0f'%q[6],'Kranzneigung %.1f'%np.degrees(q[7]),'Kosten',s.cost); print(q[8:].reshape(-1,3)); print('Reste',s.fun[:16].round(1),s.fun[16:40].round(1)); np.save('kam39.npy',q[:7])
