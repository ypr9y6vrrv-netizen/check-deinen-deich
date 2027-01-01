# Kante der Frontlippe am Radlauf in p02 abtasten und mit der neuen Lippenfläche schneiden; übrige Linien des unteren Stoßfängers auf die neue Haut umrechnen -> gen/lippe.json
import sys,json; sys.path.insert(0,'gen'); import numpy as np, cv2
d=json.load(open('gen/lippe.json')); d.setdefault('ae',[[1.095,.2823],[1.085,.18]]); json.dump(d,open('gen/lippe.json','w'))
from geo import *; import side as S, front as F
from tri import C, project
im=cv2.GaussianBlur(cv2.cvtColor(cv2.imread('ref/p02_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),.6)
px=lambda P: np.array(project(C['p02'],P)[0]).reshape(-1,2)
def auf(f,uv,g,n=''):
    q=np.array(g,float).copy(); h=2e-4; uv=np.asarray(uv,float)
    for _ in range(25):
        a=px(f(q[:,0],q[:,1])); b=(px(f(q[:,0]+h,q[:,1]))-a)/h; c=(px(f(q[:,0],q[:,1]+h))-a)/h; r=uv-a; D=b[:,0]*c[:,1]-b[:,1]*c[:,0]; s=np.c_[(r[:,0]*c[:,1]-r[:,1]*c[:,0])/D,(b[:,0]*r[:,1]-b[:,1]*r[:,0])/D]; q+=np.clip(s,-.006,.006)*.8
    print('  ',n,'Restfehler %.3f px'%np.abs(uv-px(f(q[:,0],q[:,1]))).max()); return q
K=[]
for r in np.arange(821.5,883.1,1.):
    x0=np.interp(r,[820,824,837,850,862,874,884],[939,941,938,934,929.5,924.5,920]); xs=np.arange(x0-6,x0+6,.05); v=cv2.remap(im,(xs*2+.5).astype(np.float32)[None],np.full((1,len(xs)),r*2+.5,np.float32),cv2.INTER_LINEAR)[0]; hi=np.median(v[xs<x0-3]); lo=np.min(v[(xs>x0-1)&(xs<x0+4)]); th=.5*(hi+lo); j=np.where((v[:-1]>=th)&(v[1:]<th)&(xs[:-1]>x0-3))[0]; K.append((xs[j[0]] if len(j) else np.nan,r))
K=np.array(K); K=K[np.isfinite(K[:,0])]; print('Kante p02:',K[::6].round(1).tolist())
lip=lambda t,y: PATH.pos(t,F.Dlip(t,y),y); haut=lambda t,y: PATH.pos(t,S.Dfen(t,y),y)
uv=np.r_[[(938.6,819.9)],K,[(920.4,883.7)]]; q=auf(lip,uv,np.c_[np.interp(uv[:,1],[820,884],[1.095,1.085]),np.interp(uv[:,1],[820,838,884],[.2823,.2525,.1795])],'Kante'); ae=q[::3] if (len(q)-1)%3==0 else np.r_[q[::3],q[-1:]]; d['ae']=ae.round(5).tolist(); print('ae',ae[::4].round(4).tolist())
Z=np.load('lippe02.npz')
for n in ('gro','wbot','wtop','bevo','blko'):
    z=Z[n].copy()
    if n=='gro': uv=np.array([(876.,834.2),(880,832.6),(886,831.2),(892,830.1),(898,828.8),(904,827.6),(910,826.2),(916,824.7),(922,823.2),(928,821.6),(934,819.9),(942.0,817.7)]); uv=np.r_[z[:1,2:],uv]; z=np.c_[np.interp(uv[:,0],z[:,2],z[:,0]),np.interp(uv[:,0],z[:,2],z[:,1]),uv]      # dunkelste Zeile der Fuge in p02
    w=auf(haut,z[:,2:],z[:,:2],n)
    if n in ('wbot','wtop','bevo','blko'): i=z[:,0]<.02; w[i]=z[i,:2]; w[:,0]=np.where(z[:,0]<.5,z[:,0],w[:,0]); w[:,1]=np.where(z[:,0]<.5,z[:,1],w[:,1])
    d[n]=w.round(5).tolist(); print('   ',n,'max Verschiebung %.1f mm'%(1e3*np.abs(w-z[:,:2]).max()),w[-2:].round(4).tolist())
json.dump(d,open('gen/lippe.json','w'))
