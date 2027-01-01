# Radlaufkanten räumlich aus den Abtastpunkten von bogenscan.py; Vergleich mit Modellfläche und bisheriger Linie
import sys; sys.path.insert(0,'gen'); import numpy as np
import fugeC2 as F; from geo import *; import side as S
from rear import bmpS, y2q, lapS
def rein(E,q=3.0):
    g=np.isfinite(E[:,0]); E=E[g]; 
    for _ in range(3):
        m=np.array([np.median(E[max(0,i-3):i+4],0) for i in range(len(E))]); E=E[np.linalg.norm(E-m,axis=1)<q*3]
    return E
def glatt(E,k=2): return np.array([E[max(0,i-k):i+k+1].mean(0) if k<=i<len(E)-k else E[i] for i in range(len(E))])
for nm in ('vorn','hinten','hh'):
    z=np.load('bogenscan_%s.npz'%nm); g2=np.isfinite(z['E2'][:,0]); g3=np.isfinite(z['E3'][:,0]); A,B=z['E2'],z['E3']
    if nm=='vorn': B=np.where(z['Q'][:,1:]>.57,B,np.nan)
    if nm=='hinten': A=np.where(z['Q'][:,1:]>.385,A,np.nan); B=np.where(z['Q'][:,1:]>.385,B,np.nan)
    A,B=glatt(rein(A)),glatt(rein(B)); n=max(8,len(A)//3); t,y,D,l=F.raum(A,B,n,900); np.save('bogen3d_%s.npy'%nm,np.c_[t,y,D,l]); print('---',nm)
    for a,b,c,d in zip(t,y,D,l):
        m=float(S.Dfen(np.array([a]),np.array([b]))[0]); ex=''
        if a>4.48: q=bmpS(np.array([a]),np.array([y2q(np.array([a]),np.array([b]))[0]])); P=q[0]; tt,dd=PATH.td(P[:,0],P[:,2]); ex='  Stoßfänger D %.1f'%(dd[0]*1e3)
        print('t %.4f y %.4f D %.1f  Haut %.1f%s   Strahl %.2f mm%s'%(a,b,c*1e3,m*1e3,ex,d,'' if d<.8 else '   (ungültig)'))
