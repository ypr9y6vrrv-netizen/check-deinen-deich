import sys; sys.path.insert(0,'gen')
import numpy as np, cv2
from tri import C, project
from grill import VW_V, VW_W, plane3
from tail import TAIL, CREASE
C['p11']=np.load('p11_cam2.npy')
p=dict(dy=-.0008,dz=.0019,s=1.027,a=np.radians(.85),h0=.0086,hb=.0014,R=.0572)
C0,u,v,n=plane3((0,.958,2.431),(0,.845,2.445),(0,.901,2.4385)); c=C0+[0,p['dy'],p['dz']]; nn=n*np.cos(p['a'])+v*np.sin(p['a']); vv=v*np.cos(p['a'])-n*np.sin(p['a'])
def E(L,h=None): L=np.asarray(L,float)*p['s']; r=np.hypot(*L.T); H=p['h0']*(1-(r/.0497)**2)+p['hb'] if h is None else h; return c+np.outer(L[:,0],u)+np.outer(L[:,1],vv)+np.outer(np.broadcast_to(H,len(L)),nn)
def dens(P,n=20): P=np.array(P,float); P=np.r_[P,P[:1]]; return np.concatenate([np.linspace(a,b,n,endpoint=False) for a,b in zip(P,P[1:])]+[P[-1:]])
t=np.linspace(0,2*np.pi,91); rim=c+p['R']*(np.outer(np.cos(t),u)+np.outer(np.sin(t),vv))
x=np.linspace(-.30,.30,61); cr=np.c_[x,CREASE(np.abs(x)),TAIL(np.abs(x),CREASE(np.abs(x)))]
foot=np.c_[rim[:,0],rim[:,1],TAIL(np.abs(rim[:,0]),rim[:,1])]
def draw(ph,x0,y0,x1,y1,k,f):
    im=cv2.imread(f'ref/{ph}_1920.jpg')[y0:y1,x0:x1]; im=cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC)
    for L,co in ((E(dens(VW_V)),(0,0,255)),(E(dens(VW_W)),(0,0,255)),(rim,(0,255,0)),(cr,(0,255,255)),(foot,(255,128,0))): q=(project(C[ph],L)[0]-[x0,y0]+.5)*k; cv2.polylines(im,[np.int32(q*8)],False,co,1,cv2.LINE_AA,3)
    for g in range(0,x1-x0,20): cv2.putText(im,str(x0+g),(int(g*k),10),0,.4,(0,0,255),1)
    for g in range(0,y1-y0,20): cv2.putText(im,str(y0+g),(0,int(g*k)+4),0,.4,(0,0,255),1)
    cv2.imwrite(f,im)
if __name__=='__main__': draw('p11',270,590,480,740,6,'c1.png'); draw('p03',1500,380,1630,500,7,'c2.png')
