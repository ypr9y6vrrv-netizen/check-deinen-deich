# dichtes Raster der hinteren Stoßfängerecke: dicht.py ziel.pkl  (zeigt die Fläche selbst, ohne Vereinfachung)
import sys,os,pickle; sys.path.insert(0,os.path.abspath('gen')); Z=os.path.abspath(sys.argv[1]); os.chdir('gen')
import numpy as np
from rear import *
import rear
t=np.linspace(4.95,5.62,420); q=np.linspace(-.06,.255,300); T,Q=np.meshgrid(t,q,indexing='ij'); S=rear.bmpS; X=np.array([S(T[i],Q[i])[0] for i in range(len(t))]); N=np.array([S(T[i],Q[i])[1] for i in range(len(t))])
n=len(q); F=[]; I,J=np.meshgrid(np.arange(len(t)-1),np.arange(n-1),indexing='ij'); a=(I*n+J).ravel(); F=np.r_[np.c_[a,a+n,a+n+1],np.c_[a,a+n+1,a+1]]
V=X.reshape(-1,3); nn=N.reshape(-1,3); c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); F=F if (c*nn[F[:,0]]).sum()>0 else F[:,::-1]
from mesh import Out
o=Out(); o.add('paint',V,nn,F,'B'); pickle.dump(o,open(Z,'wb')); print(len(F))
