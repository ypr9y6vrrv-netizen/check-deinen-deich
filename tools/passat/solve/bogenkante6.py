# Radlaufkante unten (y .42-.31) räumlich aus p02 und p03
import sys; sys.path.insert(0,'gen'); import numpy as np, cv2
import fugeC2 as F; from geo import *; import side as S
def zeilen(ph,x,rows,a,b,thr):
    im=cv2.cvtColor(cv2.imread('ref/%s_3840.jpg'%ph),cv2.COLOR_BGR2GRAY).astype(np.float32); o=[]
    for r in rows:
        xs=np.arange(x-a,x+b,.125); v=cv2.remap(im,(xs*2+.5).astype(np.float32)[None],np.full((1,len(xs)),r*2+.5,np.float32),cv2.INTER_LINEAR)[0]; k=np.where((v[:-1]<thr)&(v[1:]>=thr))[0]
        if len(k): j=k[np.argmin(np.abs(xs[k]-x))]; x=xs[j]+(thr-v[j])/(v[j+1]-v[j])*.125; o.append((x,r))
    return np.array(o)
B=zeilen('p03',186.9,np.arange(582,668,1.5),4,5,105); print('p03',B[::6].round(1).tolist()); A=zeilen('p02',1189.6,np.arange(686,744,2.),4,4,85); print('p02',A[::4].round(1).tolist())
R=np.array(F.raum(A,B,18,500)).T; np.save('bogenkante6.npy',R)
for t,y,D,l in R: print('   t %.4f y %.4f  D %.1f mm   Modellhaut %.1f mm   Strahlabstand %.2f mm'%(t,y,D*1e3,float(S.Dfen(np.array([t]),np.array([y]))[0])*1e3,l))
