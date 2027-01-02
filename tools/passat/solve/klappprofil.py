# Helligkeitsprofil quer zur Klappenunterkante: Foto gegen Modellkanten (T = Sichtkante der Klappe laut lade.json)
import sys; sys.path[:0]=['.','gen']; import numpy as np, cv2, json
from ladefit import *
from eckumriss import bild
LD=json.load(open('gen/lade.json')); T=np.array(LD['T']); E=np.array(LD['E']); np.set_printoptions(linewidth=220,suppress=True,precision=1)
for ph,se,c0 in PH:
    im,k=bild(ph); g=cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2GRAY).astype(np.float32); H_,W_=g.shape; off=.5 if k>1 else 0; print(ph,'Bildfaktor',k)
    for x0 in (-.42,-.35,-.28,-.2,-.1,-.02):
        i=abs(T[:,0]-x0).argmin() if T[0,0]<0 else 0; kk=np.where(T[:,1]<.615)[0]; i=kk[abs(T[kk,0]-x0).argmin()]; s=np.arange(-6,10.01,.5); pr=[]
        for j in range(max(0,i-3),min(len(T)-1,i+4)):
            a=pj(ph,np.array([T[j],T[j+1]]),se); t=a[1]-a[0]; t/=np.linalg.norm(t); n=np.array([-t[1],t[0]]); n*=np.sign(n[1]); X=a[0]+s[:,None]*n
            if X.min()<0 or (X[:,0]*k).max()>W_-2 or (X[:,1]*k).max()>H_-2: break
            pr.append(cv2.remap(g,(X[:,0]*k+off).astype(np.float32)[None],(X[:,1]*k+off).astype(np.float32)[None],cv2.INTER_LINEAR)[0])
        if len(pr): p=np.median(pr,0); print(' x %.2f y %.4f px(%.0f,%.0f) von -6 bis +10 px (+ = nach unten):'%(T[i,0],T[i,1],*pj(ph,T[i:i+1],se)[0]),p.round(0).astype(int))
