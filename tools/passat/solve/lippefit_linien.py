# Bildlinien der Frontlippe (Anfang von lippefit.py)
# Frontlippe räumlich: Tiefe D(t) der vier Kanten (oben, Ende der hellen Oberseite, Zierrille, unten) aus p02-Linien, p03-Linien und p03-Umriss -> lippefit.npz
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import side as S, front as F
from tri import C, project
from scipy.optimize import least_squares
from scipy.ndimage import median_filter, gaussian_filter1d
px=lambda ph,P: np.array(project(C[ph],P)[0]).reshape(-1,2)
R=np.load('lippescan.npy'); Z=np.load('lippe02.npz'); z3=np.load('lippe3.npz')
def linie(col,x0,x1,erg,n,lim=1.2):
    """Abtastwerte aus p02 säubern; außerhalb des gemessenen Bereichs gilt die bisherige Linie"""
    g=(R[:,0]>=x0)&(R[:,0]<=x1)&np.isfinite(R[:,col]); x,y=R[g,0],R[g,col]; m=median_filter(y,5,mode='nearest'); k=abs(y-m)<lim; x,y=x[k],y[k]; a=Z[n][:,2:]; v=a[a[:,0]<x[0]-12]; return np.r_[v,np.c_[x,y],np.array(erg,float).reshape(-1,2)]
P2={'top':linie(1,600,932,[(938.6,819.8)],'top'),'mid':linie(3,690,934,[(940.9,824.9)],'mid'),'ril':None,'bot':linie(6,600,915,[(920.4,883.7)],'bot')}
g=(R[:,0]>=720)&(R[:,0]<=934); st=np.c_[R[g,0],(R[g,4]+R[g,5])/2]; a=Z['cre'][:,2:]; P2['ril']=np.r_[a[a[:,0]<700]-[0,.55],st,[(937.9,837.7)]]      # Grenze dunkel/hell in der Rille
for k in P2: q=P2[k]; i=np.argsort(q[:,0]); q=q[i]; P2[k]=np.c_[q[:,0],q[:,1]]
