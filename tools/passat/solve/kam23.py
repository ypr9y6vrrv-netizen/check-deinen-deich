# Kamera p23 für vorgegebene Verzeichnung neu an die Passpunkte anpassen: kam23.py k1 -> /dev/shm/kam23_<k1>.npy
import sys; sys.path[:0]=['gen','.']; import numpy as np
from scipy.optimize import least_squares
from obs import table
from tri import C,X,project,eye
T=[t for t in table() if t[0]=='p23']; P=np.array([X[t[1]]*np.array([t[2],1,1]) for t in T]); U=np.array([t[3:] for t in T],float)
W=np.array([.15 if t[1] in('hlOut','gapHood') else 1. for t in T])      # Randpunkte hängen selbst an p23: fast ohne Gewicht
def passe(k1):
    c0=C['p23'].copy(); c0[9]=k1
    f=lambda q: np.r_[((project(np.r_[q,k1],P)[0]-U)*W[:,None]).ravel()/1.5,(q[7]-960)/250,(q[8]-823)/250]
    r=least_squares(f,c0[:9],x_scale=[.02,.02,.02,.05,.05,.05,50,20,20],loss='soft_l1'); c=np.r_[r.x,k1]; e=project(c,P)[0]-U; return c,e,r.cost
if __name__=='__main__':
    for k1 in (-.008,-.03,-.05,-.07,-.09):
        c,e,co=passe(k1); g=W>.5; print('k1 %.3f Kosten %.2f f %.0f c %.0f %.0f Auge %s  rms innen %.2f  Rand %s'%(k1,co,c[6],c[7],c[8],eye(c).round(3),np.sqrt((e[g]**2).sum(1).mean()),e[~g].round(1).tolist())); np.save('/dev/shm/kam23_%+.3f.npy'%k1,c)
