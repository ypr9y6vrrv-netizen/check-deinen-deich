# Haubenkante nahe dem Knick: Lage aus p02-Sehstrahl und Kantenhöhe
import sys; sys.path.insert(0,'gen')
import numpy as np
from tri import C, ray, project
from paar import fein
from geo import FLD
f=FLD['hood']; z=f.s; x2=f.rows[2]; y2=np.array([float(f.raw(np.array([a]),np.array([b]))[0]) for a,b in zip(z,x2)])
P=np.array([(1030,385.5),(1050,379.5),(1067.5,374.7),(1080,371.2),(1090,368.5),(1102,365.1),(1115,361.5),(1124,359.7),(1133,358.)]); P=np.repeat(P,6,0)
e,d=ray(C['p02'],P[::6])
for p,dd in zip(P[::6],d):
    T=np.linspace(5,11,4000); X=e+dd*T[:,None]; r=X[:,1]-np.interp(X[:,2],z,y2); r[(X[:,2]<-1.6)|(X[:,2]>-.97)]=9; i=np.argmin(np.abs(r)); q=X[i]; print(p.round(1),q.round(4),'x2 alt %.4f  neu-alt %+.1f mm'%(np.interp(q[2],z,x2),(-q[0]-np.interp(q[2],z,x2))*1000), 'p00',project(C['p00'],(q*[-1,1,1])[None])[0][0].round(1))
