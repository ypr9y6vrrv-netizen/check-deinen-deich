# Spiegelpaar: dieselbe (symmetrische) Linie links in Foto A und rechts in Foto B -> Raumkurve auf der linken Seite
import sys; sys.path.insert(0,'gen')
import numpy as np, cv2, os
from scipy.ndimage import gaussian_filter1d, map_coordinates
from tri import C, ray, project
from geo import sp
_I={}
def bild(ph):
    if ph not in _I:
        f=f'ref/{ph}_3840.jpg'; k=2. if os.path.exists(f) else 1.; _I[ph]=(cv2.cvtColor(cv2.imread(f if k==2 else f'ref/{ph}_1920.jpg'),cv2.COLOR_BGR2GRAY).astype(float),k)
    return _I[ph]
def fein(ph,pts,w=3.,sg=.7,mode='dark',step=1.,smooth=1.5):
    """Linienzug auf die dunkle Linie (dark), helle Linie (light) oder Kante (edge+: links der Laufrichtung heller) ziehen"""
    P=sp([tuple(p)+((1,) if 0 else ()) for p in pts],step); t=np.gradient(P,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]; n=np.c_[t[:,1],-t[:,0]]; d=.1; e=np.arange(-w,w+1e-9,d); I,k=bild(ph); v=0
    for q in np.linspace(-1,1,5): U=P[:,None]+n[:,None]*e[None,:,None]+t[:,None]*q; v=v+map_coordinates(I,[(U[...,1]+.5)*k-.5,(U[...,0]+.5)*k-.5],order=1)
    v/=5
    if mode in('dark','light'): g=(gaussian_filter1d(v,sg/d,axis=1)-gaussian_filter1d(v,sg*4/d,axis=1))*(-1 if mode=='dark' else 1)
    else: g=gaussian_filter1d(v,sg/d,axis=1,order=1)*(1 if mode=='edge+' else -1)
    i=np.argmax(g,axis=1); o=e[i]; o=gaussian_filter1d(o,smooth) if smooth else o; return P+n*o[:,None],g[np.arange(len(g)),i]
def raum(pa,La,pb,Lb,n=40,T=(4,16),mir=True,rand=1.):
    La,Lb=np.asarray(La,float),np.asarray(Lb,float); L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(La,axis=0),axis=1))]; q=np.linspace(L[0]+rand,L[-1]-rand,n); P=np.c_[np.interp(q,L,La[:,0]),np.interp(q,L,La[:,1])]; e,d=ray(C[pa],P); m=np.array([-1,1,1.]) if mir else np.ones(3); O=[]
    for p,dd in zip(P,d):
        t=np.linspace(*T,1500); X=e+dd*t[:,None]; uv=project(C[pb],X*m)[0]; A,B=Lb[:-1],Lb[1:]; best=(1e9,None)
        # Schnitt der Epipolarlinie mit dem Linienzug
        D=np.linalg.norm(uv[:,None]-Lb[None],axis=2); i,j=np.unravel_index(np.argmin(D),D.shape); lo,hi=max(0,j-2),min(len(Lb)-1,j+2); seg=Lb[lo:hi+1]; f=np.linspace(0,len(seg)-1,400); S=np.c_[np.interp(f,np.arange(len(seg)),seg[:,0]),np.interp(f,np.arange(len(seg)),seg[:,1])]; a=max(0,i-30); b=min(len(t),i+30); D=np.linalg.norm(uv[a:b,None]-S[None],axis=2); i2,j2=np.unravel_index(np.argmin(D),D.shape); O.append(np.r_[e+dd*t[a+i2],D[i2,j2]])
    O=np.array(O); O[O[:,3]>1.5,:3]=np.nan; return O
if __name__=='__main__':
    from top import HOOD,hoodS; from side import *
    np.set_printoptions(suppress=True,linewidth=160)
    a,ga=fein('p02',[(1135,358.5),(1134.5,363),(1133,369),(1130.5,377),(1126,386),(1121,392.5),(1114,397.5),(1104,402),(1090,406.3),(1075,410.5),(1050,417.5),(1020,425.5),(980,436.5)],w=2.5)
    b,gb=fein('p00',[(1074.8,300),(1077,303),(1082,309),(1087.5,314.5),(1094,319.5),(1101,324),(1110,327.5),(1120,329.5),(1140,332),(1160,334.3),(1200,339),(1250,346)],w=2.5)
    O=raum('p02',a,'p00',b,26); 
    for p in O:
        if np.isnan(p[0]): print('--'); continue
        t,y,d=[float(np.ravel(v)[0]) for v in td(p[None,:3])] if 1 else 0; print(p[:3].round(4),'Abw px %.2f'%p[3],'Haube %+.1f mm'%((p[1]-float(HOOD(p[2],-p[0])))*1000),'t %.4f y %.4f d %.4f  Kotflügel %+.1f mm'%(t,y,d,(d-float(Dfen(np.array([t]),np.array([y]))[0]))*1000))
