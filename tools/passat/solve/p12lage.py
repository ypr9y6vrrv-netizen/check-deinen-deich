# örtlicher Versatz in p12: Türfugen A, B, C und Radlaufkanten (dunkel innen) gegen die Raumlinien
import sys; sys.path[:0]=['gen','.']; import numpy as np, cv2
from spur2 import *; from geo import *; import side
from tri import C,project
def quer(ph,P,w=4.,fuge=True,glatt=.5,se=-1,innen=None):
    """gemessene Lage quer zur projizierten Linie: Fuge (dunkle Linie) oder Kante (hell/dunkel)"""
    g,s=bild(ph); g=cv2.GaussianBlur(g,(0,0),glatt); P=P*[1 if se<0 else -1,1,1]; u=project(C[ph],P)[0]; T=np.gradient(u,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9; N=np.c_[-T[:,1],T[:,0]]; o=np.arange(-w,w+.01,.1); X=u[:,None]+N[:,None]*o[None,:,None]; q=(X*s+(s-1)/2).astype(np.float32); v=cv2.remap(g,q[...,0],q[...,1],cv2.INTER_LINEAR); r=np.full(len(u),np.nan); c=np.zeros(len(u))
    for i,a in enumerate(v):
        if fuge:
            j=a.argmin(); lo=a[:j+1].max(); hi=a[j:].max(); th=(a[j]+min(lo,hi))/2; c[i]=(min(lo,hi)-a[j])/max(min(lo,hi),1e-6)
            if c[i]<.06 or j in (0,len(a)-1): continue
            l=j
            while l>0 and a[l]<th: l-=1
            h=j
            while h<len(a)-1 and a[h]<th: h+=1
            r[i]=(o[l]+(th-a[l])/(a[l+1]-a[l]-1e-12)*.1+o[h]-(th-a[h])/(a[h-1]-a[h]-1e-12)*.1)/2
        else:
            A,B=np.median(a[:10]),np.median(a[-10:]); th=(A+B)/2; w_=np.where((a[:-1]-th)*(a[1:]-th)<=0)[0]; c[i]=abs(A-B)
            if len(w_) and c[i]>.03: k=w_[np.argmin(abs(o[w_]))]; r[i]=o[k]+.1*(th-a[k])/(a[k+1]-a[k]+1e-12)
    return u,N,r,c
if __name__=='__main__':
    F3=np.load('fugen3d.npz'); _bf=np.load('bogenfit.npz')
    for ph in ('p12','p03','p02'):
        for k in 'ABC':
            A=F3[k]; A=A[(A[:,1]>.42)&(A[:,1]<.90)]; A=A[np.argsort(A[:,1])]; y=np.linspace(A[0,1],A[-1,1],60); t=np.interp(y,A[:,1],A[:,0]); D=side.Dfen(t,y); P=PATH.pos(t,D,y); u,N,r,c=quer(ph,P); dx=r*N[:,0]; print(ph,k,'z %.2f'%P[:,2].mean(),'waagerechter Versatz Foto-Modell',[round(float(np.nanmedian(dx[i:i+12])),2) if np.isfinite(dx[i:i+12]).any() else None for i in range(0,60,12)])
        for k in ('vorn','hinten'):
            q=_bf[k]; q=q[np.argsort(q[:,0])] if False else q; P=PATH.pos(q[:,0],q[:,2],q[:,1]); u,N,r,c=quer(ph,P,fuge=False); n=len(P); print(ph,'Radlauf',k,[(round(float(P[i:i+n//10,2].mean()),2),round(float(P[i:i+n//10,1].mean()),2),round(float(np.nanmedian((r*N[:,0])[i:i+n//10])),1),round(float(np.nanmedian((r*N[:,1])[i:i+n//10])),1)) for i in range(0,n-n//10+1,n//10)])
