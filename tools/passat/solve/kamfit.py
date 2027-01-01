# Kamera eines Fotos an viele vermessene Linien der Karosserie anpassen (Punkt-zu-Linie), Abweichungen je Linie ausgeben
import sys; sys.path.insert(0,'gen')
import numpy as np, cv2, os
from scipy.optimize import least_squares
from scipy.ndimage import gaussian_filter, map_coordinates
from ba import project, eye
def mir(X,s): return X*[s,1,1]
def curves():
    """Name -> (3D-Punkte links, Modus, 3D-Punkte daneben (für das Vorzeichen))"""
    import lines as L, json
    from tail import TAIL,GAPL,SPLX,LAMP_I,CUR,ring,sp,tailS
    from side import FLD
    D={}; P2=lambda q: tailS(np.array(q)[:,0],np.array(q)[:,1],0,True)
    off=lambda q,d: (lambda q,t: q+np.c_[t[:,1],-t[:,0]]*d)(q,(lambda g: g/np.linalg.norm(g,axis=1)[:,None])(np.gradient(q,axis=0)))
    g=sp(GAPL,.015); D['Klappenfuge']=(P2(g),'dark',None)
    s=sp(SPLX,.010); D['Trennfuge']=(P2(s),'dark',None)
    li=sp(LAMP_I,.008)[1:-1]; D['Leuchte innen']=(P2(off(li,.0016)),'edge',P2(off(li,.006)))
    tl=sp(L.TL_O,.008); R3=lambda q: ring(q[:,0],q[:,1],0,True)
    m=(tl[:,0]<5.30)&(tl[:,1]>.97); q=tl[m]; D['Leuchte oben']=(R3(q+[0,.0016]),'edge',R3(q+[0,.006]))
    m=(tl[:,0]<5.34)&(tl[:,0]>5.06)&(tl[:,1]<.855); q=tl[m]; D['Leuchte unten']=(R3(q-[0,.0016]),'edge',R3(q-[0,.006]))
    G=CUR['tgGapU']; G=G[np.argsort(G[:,1])]; yy=np.arange(1.006,1.40,.012); D['Klappenfuge oben']=(np.c_[np.interp(yy,G[:,1],G[:,0]),yy,np.interp(yy,G[:,1],G[:,2])],'dark',None)
    q=sp(L.SEAMR,.012); D['Stossfaengernaht']=(R3(q),'dark',None)
    T=np.array([v[:2] for v in json.load(open('tank.json'))]); D['Tankklappe']=(R3(np.r_[T,T[:1]]),'dark','R')
    for k in ('gapC','gapB'):
        c=CUR.get(k); 
        if c is None: continue
        c=np.array(c); D[k]=(R3(c[(c[:,1]<1.02)&(c[:,1]>.40)][::2]) if c.shape[1]==2 else c,'dark',None)
    return D
def image(ph):
    f=[g for g in (f'ref/{ph}_3840.jpg',f'ref/{ph}_1920.jpg') if os.path.exists(g)][0]; a=cv2.imread(f).astype(np.float32); return a.mean(2),a.shape[1]/1920
def match(I,k,cam,X,mode,Y,win,sm=.7):
    uv=project(cam,X)[0]; t=np.gradient(uv,axis=0); ln=np.linalg.norm(t,axis=1); t/=ln[:,None]+1e-9; n=np.c_[-t[:,1],t[:,0]]
    if Y is not None: n*=np.sign(((project(cam,Y)[0]-uv)*n).sum(1))[:,None]
    s=np.arange(-win,win+1e-6,.2); G=gaussian_filter(I,sm*k); h,w=I.shape; d=[];c=[]
    for p,m in zip(uv,n):
        q=(p+m*s[:,None]+.5)*k-.5
        if (q<2).any() or (q[:,0]>w-3).any() or (q[:,1]>h-3).any(): d.append(0); c.append(0); continue
        v=map_coordinates(G,[q[:,1],q[:,0]],order=1)
        if mode=='dark':
            r=int(2.2/.2); L=np.array([v[max(0,i-r):i+1].max() for i in range(len(v))]); R=np.array([v[i:i+r+1].max() for i in range(len(v))]); e=np.minimum(L,R)-v
        else: e=np.gradient(v,.2)*2
        e=e-np.abs(s)*e.max()*.05; i=int(np.argmax(e)); d.append(s[i]); c.append(max(e[i],0) if 0<i<len(s)-1 else 0)
    return uv,n,np.array(d),np.array(c)
def fit(ph,cam,sides,use,wins=(14,9,6,4,4),cmin=6,prior=None,verbose=True):
    I,k=image(ph); D=curves(); cam=np.array(cam,float); lo=None
    for w in wins:
        M=[]
        for nm,sd in use:
            X,mode,Y=D[nm]; X=mir(X,sd); Y=mir(Y,sd) if isinstance(Y,np.ndarray) else None; uv,n,d,c=match(I,k,cam,X,mode,Y,w); o=c>cmin; M.append((nm,sd,X[o],uv[o]+n[o]*d[o][:,None],n[o],d[o],o))
        XA=np.concatenate([m[2] for m in M]); UA=np.concatenate([m[3] for m in M]); NA=np.concatenate([m[4] for m in M]); WA=np.concatenate([np.full(len(m[2]),1/np.sqrt(max(len(m[2]),1))) for m in M])
        pr=(lambda q: np.zeros(0)) if prior is None else prior
        f=lambda q: np.r_[((project(q,XA)[0]-UA)*NA).sum(1)*WA*4,pr(q)]
        r=least_squares(f,cam,x_scale=[.02,.02,.02,.05,.05,.05,50,20,20,.02],loss='soft_l1',f_scale=1.); cam=r.x
    e=((project(cam,XA)[0]-UA)*NA).sum(1); i=0
    if verbose:
        print(ph,'f %.0f c %.0f %.0f k1 %.3f'%tuple(cam[6:10]),'Auge',eye(cam).round(3))
        for m in M: n=len(m[2]); q=e[i:i+n]; i+=n; print('  %-18s %+d  n %3d  Mittel %+.2f  rms %.2f px  |'%(m[0],m[1],n,q.mean() if n else 0,np.sqrt((q**2).mean()) if n else 0),' '.join('%+.1f'%v for v in q[::max(1,n//12)]))
    return cam,M
if __name__=='__main__':
    print({k:(len(v[0]),v[0].min(0).round(2).tolist(),v[0].max(0).round(2).tolist()) for k,v in curves().items()})
