# Punkt räumlich aus symmetrischen Ablesungen: sympt("name", (foto, ±1, u, v), ...)
import sys; sys.path.insert(0,'gen')
import numpy as np
from scipy.optimize import least_squares
from tri import C, project
from geo import td, FLD
from tail import TAIL
OFF={'p12':(1.3,.4)}
def sympt(name,*obs,x0=(.6,.95,2.3),show=True):
    def F(X): return np.concatenate([project(C[p],np.array([[X[0]*s,X[1],X[2]]]))[0][0]+OFF.get(p,(0,0))-[u,v] for p,s,u,v in obs])
    r=least_squares(F,x0,loss='soft_l1'); J=r.jac; S=np.sqrt(np.diag(np.linalg.inv(J.T@J)))*1000; X=r.x; t,y,d=(float(v[0]) for v in td(np.array([[-X[0],X[1],X[2]]])))
    if show: print('%-16s x %.4f y %.4f z %.4f (±%.1f %.1f %.1f mm/px)  t %.4f d %+.4f  Ring %+.1f  Klappe %+.1f mm  Reste %s'%(name,*X,*S,t,d,(d-float(FLD['ring'](np.array([t]),np.array([y]))[0]))*1000,(X[2]-float(TAIL(X[0],X[1])))*1000,F(X).round(1).tolist()))
    return X
if __name__=='__main__':
    sympt('Kante/Trennf.',('p03',-1,1219.3,391.5),('p03',1,1812.2,360.2),('p11',-1,60.7,555.7),('p11',1,875.5,605.5))
    sympt('ohne p11R',('p03',-1,1219.3,391.5),('p03',1,1812.2,360.2),('p11',-1,60.7,555.7))
    sympt('ohne p11',('p03',-1,1219.3,391.5),('p03',1,1812.2,360.2))
    sympt('Trennf. oben',('p03',-1,1213.5,381),('p03',1,1804.5,350.8),('p11',-1,69.6,538.6),('p11',1,881.5,591.5))
    sympt('Blechecke oben',('p03',1,1816.7,343.9),('p11',-1,60.7,531.4))
