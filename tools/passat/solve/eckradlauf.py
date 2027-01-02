# Hintere Radlaufkante in p12 (links) und p03: Bildkante dunkel->hell gegen die Kante im Modell (Haut, Leiste, Schürze)
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
from geo import *; import side as S, rear as R, lines as L
from tri import C, project
from eckumriss import bild, px
def kante(ph,vv,f,w=7):
    im,k=bild(ph); g=cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32); g=cv2.GaussianBlur(g,(0,0),.45*k); o=[]
    for v in vv:
        x0=f(v); xs=np.arange(x0-w,x0+w,.05); a=cv2.remap(g,(xs*k+(k-1)/2).astype(np.float32)[None],np.full((1,len(xs)),v*k+(k-1)/2,np.float32),cv2.INTER_LINEAR)[0]; lo=np.median(a[xs<x0-4]); hi=np.median(a[xs>x0+4]); th=(lo+hi)/2; j=np.where((a[:-1]<th)&(a[1:]>=th))[0]; o.append(xs[j[np.argmin(abs(xs[j]-x0))]] if len(j) else np.nan)
    return np.array(o)
def modell(ph,off=0.):
    a=np.array([q[:2] for q in sp(L.ARR2,.004)]); a=a[(a[:,1]<.60)&(a[:,0]>4.2)]; D=np.where(a[:,1]>.4075,S.Dfen(a[:,0],a[:,1])+R.dEck(a[:,0],a[:,1]),np.where(a[:,1]>.3735,R.Dlw(a[:,0],a[:,1]),R.Dlap(a[:,0],a[:,1]))); u=px(ph,PATH.pos(a[:,0],D,a[:,1])); return a,D,u
if __name__=='__main__':
    for ph,vv in (('p12',np.arange(800,971,6.)),('p03',np.arange(630,818,6.))):
        a,D,u=modell(ph); i=np.argsort(u[:,1]); f=lambda v: np.interp(v,u[i,1],u[i,0]); e=kante(ph,vv,lambda v:f(v)+(max(0,(v-917)/5.3)*.8 if ph=='p12' else 0),9 if ph=='p12' else 7); print(ph,' '.join('%.0f:%+.1f(y%.2f)'%(v,x-f(v),np.interp(v,u[i,1],a[i,1])) for v,x in zip(vv,e)))
