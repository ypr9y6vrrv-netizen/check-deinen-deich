# Kanten an der Ladekante subpixelgenau: E (Rinne -> Fase), S (Fase -> Heckfläche), T (Klappenkante: Lack -> Fuge)
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
from eckumriss import bild
H={'p03':dict(E=[(1246,576.5),(1254,584),(1262,590),(1272,596.5),(1283,603.5),(1290,607.2),(1300,612.7),(1310,618),(1317,621.5),(1325,625.8),(1330,628),(1340,631.2),(1350,632.8),(1360,633.3),(1370,633.2),(1390,632.3),(1420,630.6),(1450,628.6),(1490,626.4),(1530,624.2)]),
   'p11':dict(E=[(210,904.5),(240,909.5),(270,914.5),(300,919.7),(330,923.5),(360,927),(400,933.3),(440,938.6),(480,943.8),(520,949),(560,953.3),(580,955.2),(600,957.2),(620,959.7),(640,961.5),(660,962.7),(680,963),(690,962.5),(700,960.5),(710,958.2),(720,954.5),(730,950.6),(740,945.5),(750,939.5),(755,936.5),(762,931.5),(775,922.5),(790,910.5),(800,903.8),(808,899),(818,890.5),(826,882.5)]),
   'p20':dict(E=[(130,753),(160,773),(200,796),(240,813.5),(280,830),(320,845),(360,858.5),(400,871.5),(430,882.2),(440,885),(450,888.7),(460,892),(470,895),(480,898),(490,900.5),(500,902.8),(510,904.2),(520,904.3),(530,903.5),(540,901.5),(550,899),(560,895.5),(570,891),(580,885.5),(590,880),(600,874.3),(610,868.7),(620,863.2),(630,857.8),(640,852.5),(650,846.5),(655,842.5),(660,837),(665,831)])}
def weg(P,ds,c0=None):
    P=np.asarray(P,float)-.5; s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.arange(1,s[-1]-.5,ds); Q=np.c_[np.interp(u,s,P[:,0]),np.interp(u,s,P[:,1])]; from scipy.ndimage import gaussian_filter1d as G
    T=np.c_[G(np.gradient(Q[:,0]),2),G(np.gradient(Q[:,1]),2)]; T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[-T[:,1],T[:,0]]; return Q,np.where(((Q-c0)*N).sum(1)[:,None]>0,N,-N) if c0 is not None else np.where(N[:,1:]>0,N,-N)
def scan(ph,P,ds=3,w=3.,vz=+1,sg=.6,tol=(.9,.35),c0=None):
    """stärkster Anstieg (vz=+1: nach unten/außen heller) quer zur Linie; drei Durchgänge mit immer engerem Fenster, Lage als Schwerpunkt des Anstiegs"""
    from scipy.interpolate import UnivariateSpline as US
    im,k=bild(ph); g=cv2.GaussianBlur(cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32),(0,0),sg*k if k>1 else sg); off=.5 if k>1 else 0.; P=np.asarray(P,float)
    for it,(b,t_) in enumerate(((w,tol[0]),(1.6,tol[1]),(1.3,tol[1]))):
        Q,N=weg(P,ds,c0); h=np.arange(-b-1,b+1.01,.05); o=[]; c=[]
        for q,n in zip(Q,N):
            X=q+h[:,None]*n; a=cv2.remap(g,(X[:,0]*k+off).astype(np.float32)[None],(X[:,1]*k+off).astype(np.float32)[None],cv2.INTER_CUBIC)[0]; d=vz*np.gradient(a)/.05; i=np.where(abs(h)<=b,d,-1e9).argmax(); m=(abs(h-h[i])<=1.0)*np.clip(d,0,None); o.append((m*h).sum()/max(m.sum(),1e-9)); c.append(d[i])
        o=np.array(o); c=np.array(c); s_=np.arange(len(o))*ds; W=np.clip(c/np.median(c),.05,1.5); z=o
        for _ in range(8): f=US(s_,o,w=np.sqrt(W),s=len(o)*t_**2*.25); r=np.abs(o-f(s_)); W=np.clip(c/np.median(c),.05,1.5)/(1+(r/t_)**2)**2
        z=f(s_); X=Q+z[:,None]*N; ok=r<t_*1.5; P=X+.5
    return X,c,z,ok
if __name__=='__main__':
    from geo import *; import rear as R_; from rear import *; from tri import C, project
    pj=lambda ph,P,seite: np.array(project(C[ph],np.asarray(P)*[seite,1,1])[0]).reshape(-1,2)
    g=sp(GAPL,.004); g=g[(g[:,1]<.84)]; T_=np.gradient(g,axis=0); T_/=np.linalg.norm(T_,axis=1)[:,None]; n=np.c_[-T_[:,1],T_[:,0]]; n*=np.sign(n[len(n)//3,0]); n=np.where(((g-[.2,.9])*n).sum(1)[:,None]>0,n,-n); a=g-n*.00175; PT=np.c_[-a[:,0],a[:,1],TAIL(a[:,0],a[:,1])]; R={'PT':PT}
    for ph,se,c0 in (('p03',1,(1500,450)),('p11',-1,(400,700)),('p20',-1,(250,600))):
        X,c,z,ok=scan(ph,H[ph]['E'],c0=np.array(c0)); R[ph+'_E']=X[ok]; print(ph,'E',len(X),'gültig',ok.sum(),'Kontrast %.0f'%np.median(c))
        q=pj(ph,PT,se); m=(q[:,0]>5)&(q[:,0]<1910); X,c,z,ok=scan(ph,q[m]+.5,vz=-1,c0=np.array(c0),w=4.); ok&=c>.45*np.median(c)
        if ph=='p03': ok&=(X[:,0]<1250)|(X[:,0]>1322)
        R[ph+'_T']=X[ok]; W=weg(q[m]+.5,3,np.array(c0))[0]; from scipy.spatial import cKDTree; d=cKDTree(pj(ph,PT,se)).query(X)[0]; print(ph,'T',len(X),'gültig',ok.sum(),'Kontrast %.0f'%np.median(c),' Abweichung zur Modellkante px:',' '.join('%.0f,%.0f:%.1f%s'%(*x,e,'' if o else '!') for x,e,o in zip(X[::8],d[::8],ok[::8])))
    np.savez('ladescan.npz',**R)
    # Schulterkante S (Fase hell -> Heckfläche dunkler), Start auf der Modelllinie
    R=dict(np.load('ladescan.npz')); t=np.linspace(5.40,2*TE-5.40,700); tm=np.minimum(t,2*TE-t); P=np.c_[bmpS(tm,np.zeros(700))[0]]; P[:,0]*=np.where(t>TE,-1,1); R['PS']=P
    for ph,se,c0 in (('p03',1,(1500,450)),('p11',-1,(400,700)),('p20',-1,(250,600))):
        q=pj(ph,P,se); m=(q[:,0]>40)&(q[:,0]<1900)&(q[:,1]<bild(ph)[0].shape[0]/bild(ph)[1]-12); q=q[m]; X,c,z,ok=scan(ph,q+.5,vz=-1,w=6.,c0=np.array(c0),ds=6); ok&=c>.4*np.median(c); R[ph+'_S']=X[ok]; print(ph,'S',len(X),'gültig',ok.sum(),'Kontrast %.0f'%np.median(c),' '.join('%.0f,%.1f%s'%(*x,'' if o else '!') for x,o in zip(X[::9],ok[::9])))
    np.savez('ladescan.npz',**R)
