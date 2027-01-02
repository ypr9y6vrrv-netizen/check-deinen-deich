# Haubenkante (Sicke): Modell gegen p02- und p00-Ablesung; dazu Lösung auf der Haubenhöhe
import sys; sys.path.insert(0,'gen')
import numpy as np
import top as T
from top import *
from tri import C, project, ray
from fuge import abst
from paar import fein
from scipy.optimize import least_squares
np.set_printoptions(suppress=True,linewidth=170,precision=4)
A,ga=fein('p02',[(880,428.5),(920,417.5),(960,405),(1000,394),(1030,385.5),(1050,379.5),(1067.5,374.7),(1080,371.2),(1090,368.5),(1102,365.1),(1115,361.5),(1124,359.7),(1133,358)],w=1.5,step=1,mode='light',sg=.6)
B=sp([(1077.5,298.5),(1109.5,301.5),(1123.5,302.5),(1139.5,305),(1165,307.8)],1.)
z=np.linspace(-1.60,-.99,14); K=T._HF.line(2,-1.62,-.988,80); xk=np.interp(z,K[:,0],K[:,1]); P=np.c_[-xk,HOOD(z,xk),z]; a=abst(project(C['p02'],P)[0],A); b=abst(project(C['p00'],P*[-1,1,1])[0],B+[0,-.45])
print('Modell: z, x, y, p02-Abstand px, p00-Abstand px'); print(np.c_[z,xk,P[:,1],a,b])
# auf der Haubenfläche den Punkt suchen, der p02 trifft
e,d=ray(C['p02'],A); R=[]
for q,D in zip(A[::12],d[::12]):
    s=np.linspace(6,9.5,7000); X=e+D*s[:,None]; f=X[:,1]-HOOD(np.clip(X[:,2],-2.1,-.98),np.clip(-X[:,0],0,.79)); i=np.where(f[1:]*f[:-1]<=0)[0]; 
    if len(i): R.append(np.r_[q,X[i[0]]])
R=np.array(R); R=R[R[:,4]>-1.9]; xm=np.interp(R[:,4],K[:,0],K[:,1]); print('p02-Strahl auf Haubenfläche: u v x y z  Modellkante x'); print(np.c_[R,xm,(xm+R[:,2])*1000])
