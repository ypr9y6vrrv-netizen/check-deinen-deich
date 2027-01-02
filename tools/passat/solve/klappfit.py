# Klappenkante T im Bogen: innere Flanke der dunklen Fuge (halbe Helligkeit) in p03, p11, p20, p12 -> Querversatz a(s)
import sys; sys.path[:0]=['.','gen']; import numpy as np, cv2
from ladefit import *
from eckumriss import bild
L=np.load('ladeecke.npz'); T,n1=L['T'],L['n1']; np.set_printoptions(linewidth=220,suppress=True,precision=1)
V=(('p03',1,.5,.30),('p11',-1,.4,.35),('p20',-1,.4,.35),('p12',1,.4,.8),('p12',-1,.4,.8)); B={}
def flanke(ph,se,sig,T=T,n1=n1,lo=-3.,hi=6.5,w=4):
    if ph not in B: im,k=bild(ph); B[ph]=(cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32),k)
    g,k=B[ph]; g=cv2.GaussianBlur(g,(0,0),sig) if sig else g; H_,W_=g.shape; off=.5 if k>1 else 0; n=len(T); s=np.arange(-9,12.01,.1); a=pj(ph,T,se); q=pj(ph,T+n1*1e-3,se); t=np.gradient(a,axis=0); t/=np.linalg.norm(t,axis=1)[:,None]; nn=np.c_[-t[:,1],t[:,0]]; m=((q-a)*nn).sum(1); sg=np.sign(m); nn*=sg[:,None]; m=abs(m)
    X=a[:,None]+s[None,:,None]*nn[:,None]; ok=(X[...,0].min(1)*k>1)&(X[...,0].max(1)*k<W_-3)&(X[...,1].max(1)*k<H_-3); P=cv2.remap(g,(X[...,0]*k+off).astype(np.float32),(X[...,1]*k+off).astype(np.float32),cv2.INTER_CUBIC); r=np.full((n,3),np.nan)
    for i in range(n):
        j=slice(max(0,i-w),i+w+1)
        if not ok[j].all(): continue
        p=np.median(P[j],0); f=(s>lo)&(s<hi); o=np.where(f)[0]; i0=o[p[f].argmin()]; 
        # erste tiefe Stelle von innen her (nicht das globale Minimum weiter außen)
        li=np.median(p[(s>s[i0]-7)&(s<s[i0]-3)]); mn=p[i0]; th=(li+mn)/2; c=np.where((p[:-1]>=th)&(p[1:]<th)&(s[:-1]<=s[i0])&(s[:-1]>lo-3))[0]
        if not len(c) or li-mn<(12 if ph!='p12' else 4): continue
        c=c[-1]; r[i]=s[c]+.1*(p[c]-th)/(p[c]-p[c+1]),m[i],li-mn
    return r
if __name__=='__main__':
    R=[flanke(ph,se,sig) for ph,se,sig,_ in V]; l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(T,axis=0),axis=1))]; print(len(T),'Länge',l[-1])
    for i in range(0,len(T),max(1,len(T)//60)): print('%3d x %.3f y %.3f'%(i,T[i,0],T[i,1]),' | '.join('%s %5.1f px = %5.1f mm (%.2f)'%(v[0],r[i,0],r[i,0]/r[i,1],r[i,1]) for v,r in zip(V,R)))
