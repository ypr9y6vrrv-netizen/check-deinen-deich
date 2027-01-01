import sys,os; sys.path.insert(0,os.path.abspath('gen'))
import numpy as np, cv2, glob
from scipy.ndimage import map_coordinates, gaussian_filter, spline_filter
_I={}
def img(ph):
    if ph not in _I:
        f=[g for g in (f'ref/{ph}_3840.jpg',f'ref/{ph}_3840.png',f'ref/{ph}_1920.jpg') if os.path.exists(g)][0]; I=cv2.imread(f).astype(np.float32); _I[ph]=(spline_filter(gaussian_filter(I.mean(2),.8*I.shape[1]/3840+.3),order=3,output=np.float32),I.shape[1]/1920)
    return _I[ph]
def snap(ph,L,sign,win=3.,nrm=None):
    """Punkte L (u,v) auf die stärkste Kante (sign: +1 = nach unten heller, -1 = nach unten dunkler) entlang der Normalen ziehen"""
    G,k=img(ph); L=np.array(L,float); t=np.gradient(L,axis=0); t/=np.linalg.norm(t,axis=1,keepdims=True); n=np.c_[-t[:,1],t[:,0]]; n*=np.sign(n[:,1:2]+1e-9); s=np.arange(-win,win+.01,.1); out=[]
    for p,m in zip(L,n):
        q=p+m*s[:,None]; v=map_coordinates(G,[(q[:,1]+.5)*k-.5,(q[:,0]+.5)*k-.5],order=3,mode='nearest',prefilter=False); g=np.gradient(v,s)*sign; i=int(np.argmax(g-np.abs(s)*g.max()*.06)); d=s[i]
        if 0<i<len(s)-1: a,b,c=g[i-1:i+2]; d+=.1*.5*(a-c)/(a-2*b+c) if abs(a-2*b+c)>1e-9 else 0
        out.append([*(p+m*d),g[i],d])
    return np.array(out)
def dens(L,step=6.): L=np.array(L,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; n=int(s[-1]/step)+1; from scipy.interpolate import PchipInterpolator as P; t=np.linspace(0,s[-1],n); return np.c_[P(s,L[:,0])(t),P(s,L[:,1])(t)]
