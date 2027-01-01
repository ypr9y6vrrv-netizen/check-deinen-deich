# dunkle Linie (Fuge) subpixelgenau verfolgen: Vorgabezug -> Schwerpunkt der Dunkelheit quer zur Linie, in Koordinaten der 1920er Fassung (Ganzzahl = Pixelmitte)
import cv2, numpy as np, os
def bild(ph):
    f=next(f for f in ('ref/%s_3840.jpg'%ph,'ref/%s_1920.jpg'%ph) if os.path.exists(f)); im=cv2.imread(f).astype(np.float32); im=(im/255)**2.2; g=.2126*im[...,2]+.7152*im[...,1]+.0722*im[...,0]; s=im.shape[1]/1920.; return g,s
def kette(Q,ds):
    Q=np.asarray(Q,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; n=max(2,int(s[-1]/ds)); u=np.linspace(0,s[-1],n); return np.c_[np.interp(u,s,Q[:,0]),np.interp(u,s,Q[:,1])]
def spur(ph,Q,ds=1.5,w=4.,it=3,glatt=2.,hell=False,mit=5,log=False):
    """w = halbe Suchbreite in px (1920). Gibt Nx3: x,y,Kontrast"""
    g,s=bild(ph); P=kette(Q,ds); g=cv2.GaussianBlur(g,(0,0),.6)
    from scipy.ndimage import gaussian_filter1d as G
    for k in range(it):
        T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[-T[:,1],T[:,0]]; ww=w if k==0 else w*.7; o=np.linspace(-ww,ww,81); X=P[:,None]+N[:,None]*o[None,:,None]; q=(X*s+(s-1)/2).astype(np.float32); v=cv2.remap(g,q[...,0],q[...,1],cv2.INTER_CUBIC)
        # längs der Linie mitteln
        if mit>1: v=G(v,mit/2.5/ds if mit/2.5/ds>.3 else .3,axis=0)
        if hell: v=-v
        # Grundhelligkeit: gerade Verbindung der beiden Seitenmaxima
        mi=v.argmin(1); r=[]; 
        for i in range(len(P)):
            a=v[i]; m=mi[i]; lo=a[:m+1].max() if m>0 else a[0]; hi=a[m:].max(); th=a[m]+.5*(min(lo,hi)-a[m]); 
            j=m
            while j>0 and a[j]<th: j-=1
            l=j+(a[j]-th)/max(a[j]-a[j+1],1e-9) if a[j]>=th and j<len(a)-1 else j
            j=m
            while j<len(a)-1 and a[j]<th: j+=1
            h=j-(a[j]-th)/max(a[j]-a[j-1],1e-9) if a[j]>=th and j>0 else j
            r.append(((l+h)/2,(h-l),min(lo,hi)-a[m]))
        r=np.array(r); d=np.interp(r[:,0],np.arange(81),o); br=r[:,1]*(o[1]-o[0]); c=r[:,2]
        P0=P; P=P+N*d[:,None]
        if k<it-1:
            P=np.c_[G(P[:,0],glatt),G(P[:,1],glatt)]
    return np.c_[P,c,br]
