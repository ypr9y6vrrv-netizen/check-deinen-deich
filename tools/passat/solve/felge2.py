# 1. Ring (helle Hornkante gegen dunklen Reifen) je Rad einpassen  2. Winkellage und Tiefenprofil über Fünffach-Symmetrie
import numpy as np, cv2
from felge import *
from scipy.optimize import minimize
TH=np.linspace(0,2*np.pi,180,endpoint=False)
def I(q,rr,im): u,v=punkte(q,np.full(len(TH),rr),TH,np.zeros(3)); return map_coordinates(G[im],[v,u],order=3,prefilter=False)
def ringwert(p,w,Q0):
    q=Q0.copy(); q[0]+=p[0]; q[1]+=p[1]; q[2]+=p[2]*.02; q[3]+=p[3]*.03; q[4]=p[4]*.05; q[5]=p[5]*.05; im=ST[w][0]
    a=np.minimum(I(q,R0-.005,im),160)-np.minimum(I(q,R0+.007,im),160); return -np.tanh(a/60).mean()+.004*(p[3]**2*.3+(p[4]-2)**2*.2+p[5]**2*.3)
def ring():
    Q=start(); out=[]
    for w in range(4):
        b=None
        for s0 in ((0,0,0,0,2,0),(1,1,0,1,2,-1),(-1,1,1,-1,2,1),(0,-1,-1,0,3,0)):
            m=minimize(ringwert,np.array(s0,float),args=(w,Q[w]),method='Nelder-Mead',options=dict(maxiter=500,xatol=.01,fatol=1e-5)); b=m if b is None or m.fun<b.fun else b
        p=b.x; q=Q[w].copy(); q[0]+=p[0]; q[1]+=p[1]; q[2]+=p[2]*.02; q[3]+=p[3]*.03; q[4]=p[4]*.05; q[5]=p[5]*.05; out.append(q); print('Rad',w,'Güte %.3f'%b.fun,q.round(3))
    return np.array(out)
if __name__=='__main__':
    Q=ring(); np.save('felgering.npy',Q)
