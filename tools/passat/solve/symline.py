import os
# Symmetrische Linie auf dem Heck räumlich bestimmen: links und rechts, aus mehreren Fotos
import sys,json; sys.path.insert(0,'gen')
import numpy as np, cv2
from scipy.ndimage import map_coordinates, gaussian_filter1d
from scipy.optimize import least_squares
from tri import C,project
from hilf import tailM, lowM
from geo import sp
IM={}
def img(p):
    if p not in IM: IM[p]=cv2.cvtColor(cv2.imread(f'ref/{p}_1920.jpg'),cv2.COLOR_BGR2GRAY).astype(float)
    return IM[p]
C['p11']=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'kam_p11.npy'))
def resample(P,n):
    P=np.asarray(P,float)[:,:2]; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.linspace(0,s[-1],n); Q=np.c_[np.interp(u,s,P[:,0]),np.interp(u,s,P[:,1])]; t=np.gradient(Q,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]; return Q,np.c_[t[:,1],-t[:,0]],t,u
def find(p,side,Q,N,T,S,mode='dark',w=.014,pre=0.,sig=.0012,L=.008):
    """Lage der Linie quer zur Sollkurve (m) auf der Fläche S; mode dark | edge+ | edge- (heller nach außen / nach innen)"""
    d=.0003; e=np.arange(-w,w+1e-9,d); v=0
    for k in np.linspace(-L/2,L/2,7):
        q=Q[:,None]+N[:,None]*(e[None,:,None]+pre)+T[:,None]*k; X=S((q[...,0]*side).ravel(),q[...,1].ravel(),0.,True); uv=project(C[p],X)[0]; v=v+map_coordinates(img(p),[uv[:,1],uv[:,0]],order=1,mode='nearest').reshape(len(Q),len(e))
    v=v/7; sg=sig/d
    if mode=='dark': g=-(gaussian_filter1d(v,sg,axis=1)-gaussian_filter1d(v,sg*4,axis=1))
    else: g=gaussian_filter1d(v,sg,axis=1,order=1)*(1 if mode=='edge+' else -1)
    i=np.argmax(g,axis=1); return e[i]+pre,g[np.arange(len(g)),i]
def solve(P,photos,S=tailM,mode='dark',n=40,w=.014,pre={},off={},so=.5,sz=2e4,se=1e4,zs=None,zw=0.,show=True,name='',drop=(),thr=0.):
    Q,N,T,u=resample(P,n); z0=S(Q[:,0],Q[:,1],0.,True)[:,2]; OB=[]
    for p in photos:
        for s in (-1,1):
            if (p,s) in drop: continue
            e,g=find(p,s,Q,N,T,S,mode if not isinstance(mode,dict) else mode[p],w,pre.get((p,s),0.)); q=Q+N*e[:,None]; uv=project(C[p],S(q[:,0]*s,q[:,1],0.,True))[0]; uv=np.c_[gaussian_filter1d(uv[:,0],1),gaussian_filter1d(uv[:,1],1)] if 0 else uv; t=np.gradient(uv,axis=0); t=np.c_[gaussian_filter1d(t[:,0],2),gaussian_filter1d(t[:,1],2)]; t/=np.linalg.norm(t,axis=1)[:,None]; OB.append((p,s,e,g,uv,t,g>thr))
    def F(q,full=False):
        e,z=q[:n],q[n:2*n]; o=dict(zip(photos,q[2*n:].reshape(-1,2))); X=np.c_[Q+N*e[:,None],z]; R=[]
        for p,s,_,_,L,t,ok in OB: uv=project(C[p],X*[s,1,1])[0]+o[p]; d=uv-L; R.append((-d[:,0]*t[:,1]+d[:,1]*t[:,0])*ok)
        if full: return R
        k=[np.concatenate(R),np.diff(z,3)*sz*(n/30)**3*.3,np.diff(e,3)*se*(n/30)**3*.3]+[(o[p]-np.array(off.get(p,(0,0))))/so for p in photos]
        if zw: k.append((z-z0)*zw)
        return np.concatenate([np.ravel(a) for a in k])
    r=least_squares(F,np.r_[np.zeros(n),z0,np.concatenate([off.get(p,(0,0)) for p in photos]).astype(float)],x_scale='jac',loss='soft_l1'); e,z=r.x[:n],r.x[n:2*n]; J=r.jac; H=np.linalg.pinv(J.T@J); sgz=np.sqrt(np.diag(H))[n:2*n]; R=F(r.x,True)
    if show:
        print(name,'Versatz',r.x[2*n:].round(2).tolist(),'rms px',[(o[0],'L' if o[1]<0 else 'R',round(float(np.sqrt((v[o[6]]**2).mean())),2)) for o,v in zip(OB,R)])
        for i in np.linspace(0,n-1,12).astype(int): print('  (%.4f,%.4f) quer %+.1f mm  z %.4f ±%.1f  Fläche %+.1f mm   Lesungen '%(*Q[i],e[i]*1000,z[i],sgz[i]*1000,(z[i]-z0[i])*1000),' '.join('%s%s %+.1f(%.0f)'%(o[0],'L' if o[1]<0 else 'R',o[2][i]*1000,o[3][i]) for o in OB))
    return np.c_[Q+N*e[:,None],z],sgz
if __name__=='__main__':
    from tail import GAPL
    G=np.array(GAPL)[:,:2]; P,s=solve(G[G[:,1]>.598],['p03','p12'],name='Klappenfuge',n=50,w=.016)
    json.dump([P.tolist(),s.tolist()],open('sym_gap.json','w'))
