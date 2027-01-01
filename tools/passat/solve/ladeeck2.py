# Ecke: scheinbare Fugenbreite in jedem Foto -> Lage der Stoßfängerkante relativ zur Klappenkante (quer q, heraus h)
import sys; sys.path.insert(0,'gen'); import numpy as np
from ladefit import *
L=np.load('ladeecke.npz'); T,n1,Nt=L['T'],L['n1'],L['Nt']; np.set_printoptions(linewidth=200,suppress=True,precision=2)
for y0 in (.80,.76,.73,.71,.695,.68,.67,.66,.65,.64,.63,.62,.612):
    k=np.where(T[:,1]>.603)[0]; i=k[abs(T[k,1]-y0).argmin()]; zeile=[]; A=[]; w=[]
    for ph,se,c0 in PH:
        X=z[ph+'_E']; a=pj(ph,np.array([T[i],T[min(i+1,299)],T[i]+n1[i]*1e-3,T[i]+Nt[i]*1e-3]),se); t=a[1]-a[0]; t/=np.linalg.norm(t); n=np.array([-t[1],t[0]]); n*=np.sign(n@(a[2]-a[0])); m=((X-a[0])@t); j=np.where(abs(m)<8)[0]
        if len(j)<2: continue
        d=np.interp(0,m[j][np.argsort(m[j])],((X[j]-a[0])@n)[np.argsort(m[j])]); A.append([n@(a[2]-a[0]),n@(a[3]-a[0])]); w.append(d); zeile.append('%s Abstand %+.1f px (je mm quer %.2f, heraus %+.2f)'%(ph,d,*A[-1]))
    A,w=np.array(A),np.array(w); lo=''
    if len(w)>=2:
        g=np.r_[A/.4,[[0,1/15.]]]; s=np.linalg.lstsq(g,np.r_[w/.4,0],rcond=None)[0]; lo='-> quer %.1f heraus %.1f mm, Rest %s'%(s[0],s[1],w-A@s)
    print('y %.3f'%T[i,1],' | '.join(zeile),lo)
