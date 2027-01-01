# Winkellage und Tiefenprofil über die Fünffach-Symmetrie; Ring aus felgering.npy
import numpy as np, cv2
from felge import *
Q=np.load('felgering.npy'); W=np.array([1.,.6,1.,.55])
def sek(q,d,im): u,v=punkte(q,r,t0+k5+q[6],d); return map_coordinates(G[im],[v,u],order=3,prefilter=False)
if __name__=='__main__':
    np.set_printoptions(suppress=True,precision=3,linewidth=150)
    # 1. Tiefe: je Rad Symmetrie der fünf Sektoren über konstante Tiefe abtasten
    for w in range(4):
        L=[]
        for d0 in np.arange(0,.095,.01):
            V=norm(sek(Q[w],np.array([d0,0,0]),ST[w][0])); m=V.mean(2); L.append(m.var())
        print('Rad',w,'Gleichheit der Sektoren je Tiefe 0…90 mm',np.round(L,2))
