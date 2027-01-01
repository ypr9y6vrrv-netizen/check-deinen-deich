# Türfugen neu vermessen: dunkle Linie in p02 und p03 auf Bruchteile eines Pixels suchen und auf die Haut legen
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2, side; from geo import *; import lines as L; sys.path.append('.'); from tri import C, project, ray
from scipy.ndimage import map_coordinates, gaussian_filter1d; from scipy.optimize import least_squares; from scipy.interpolate import CubicSpline, PchipInterpolator
def auf(ph,Q,start):
    """Bildpunkte → (t,y) auf der Haut (Newton, vektorisiert)"""
    e,d=ray(C[ph],Q); e=np.atleast_2d(e)[0]; a,b=start.T.copy(); h=5e-4; P=lambda a,b: PATH.pos(a,side.Dring(a,b),b)
    for _ in range(9):
        X=P(a,b); w=X-e; w-= (w*d).sum(1)[:,None]*d; A=np.stack([(P(a+h,b)-P(a-h,b))/(2*h),(P(a,b+h)-P(a,b-h))/(2*h),d],-1); s=np.linalg.solve(A,-w[...,None])[:,:2,0]; a,b=a+np.clip(s[:,0],-.02,.02),b+np.clip(s[:,1],-.02,.02)
    return np.c_[a,b]
def linie(ph,G,win=7.,sm=1.5,breit=1.0):
    """G = Linie (t,y); sucht quer dazu den dunkelsten Punkt (gegen örtlichen Helligkeitsverlauf), glatter Weg durch dynamische Programmierung"""
    I=cv2.cvtColor(cv2.imread(f'ref/{ph}_3840.jpg'),cv2.COLOR_BGR2GRAY).astype(np.float32); P=PATH.pos(G[:,0],side.Dring(G[:,0],G[:,1]),G[:,1]); uv=project(C[ph],P)[0]; T=np.gradient(uv,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; N=np.c_[-T[:,1],T[:,0]]; u=np.arange(-win,win+.01,.25)
    w=uv[:,None]+N[:,None]*u[None,:,None]; V=map_coordinates(I,[(w[...,1]+.5)*2-.5,(w[...,0]+.5)*2-.5],order=1,mode='nearest'); k=int(1.6/.25); hi=np.minimum(np.roll(V,k,1),np.roll(V,-k,1)); g=np.clip(hi-V,0,60); g[:,:k]=0; g[:,-k:]=0; g=cv2.GaussianBlur(g.astype(np.float32),(0,0),sigmaX=.8,sigmaY=sm)
    n,m=g.shape; B=np.zeros((n,m)); Z=np.zeros((n,m),int); B[0]=g[0]
    for i in range(1,n):
        c=np.stack([np.r_[np.full(max(j,0),-1e9),B[i-1][:m-max(j,0)]][:m] if j>=0 else np.r_[B[i-1][-j:],np.full(-j,-1e9)] for j in (-2,-1,0,1,2)])-np.array([6,2,0,2,6])[:,None]; q=c.argmax(0); B[i]=c.max(0)+g[i]; Z[i]=np.array([-2,-1,0,1,2])[q]
    j=int(B[-1].argmax()); p=[j]
    for i in range(n-1,0,-1): j=j-Z[i,j]; p.append(j)
    p=np.array(p[::-1]); s=u[p]; val=g[np.arange(n),p]
    for i in range(n):        # Schwerpunkt der dunklen Linie
        q=slice(max(p[i]-4,0),p[i]+5); ww=g[i,q]; s[i]=(u[q]*ww).sum()/max(ww.sum(),1e-6) if ww.sum()>1 else s[i]
    return uv+N*s[:,None],val
if __name__=='__main__':
    Gg={'A':(side.GA,.385,.922),'B':(side.GB,.36,.99),'C':(side.GC,.40,1.035)}
    oben={'A':[(1.9738,.9171),(1.9646,.8981),(1.9592,.8813),(1.9525,.8629),(1.9483,.8461),(1.9457,.8310),(1.9463,.8182),(1.9428,.8089),(1.9426,.7984),(1.9420,.7845),(1.9405,.7624)]}
    for k,(G,y0,y1) in Gg.items():
        G=np.asarray(G,float)[:,:2]; G=G[np.argsort(G[:,1])]; yy=np.arange(y0,y1,.003); t=np.interp(yy,G[:,1],G[:,0])
        if k in oben: o=np.array(oben[k])[::-1]; m=yy>o[0,1]; t[m]=np.interp(yy[m],o[:,1],o[:,0])
        g=np.c_[t,yy]; R={}
        for ph in ('p02','p03'):
            uv,val=linie(ph,g); R[ph]=(auf(ph,uv,g),val)
        print('Fuge',k,'  y | bisher t | p02 | p03 (Differenz mm, Deutlichkeit)')
        for i in range(0,len(yy),9): print('   %.3f  %.4f  p02 %+.1f (%.0f)   p03 %+.1f (%.0f)'%(yy[i],np.interp(yy[i],G[:,1],G[:,0]),(np.interp(yy[i],R['p02'][0][:,1],R['p02'][0][:,0])-np.interp(yy[i],G[:,1],G[:,0]))*1e3,R['p02'][1][i],(np.interp(yy[i],R['p03'][0][:,1],R['p03'][0][:,0])-np.interp(yy[i],G[:,1],G[:,0]))*1e3,R['p03'][1][i]))
        np.savez(f'fuge_{k}.npz',alt=G,p02=np.c_[R['p02'][0],R['p02'][1]],p03=np.c_[R['p03'][0],R['p03'][1]])
