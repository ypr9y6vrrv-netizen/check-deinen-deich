# Linien des Diffusors: im Foto p03 gemessen, auf die geänderte Fläche übertragen
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import side as S, rear as R
from tri import C, project
px=lambda P: np.array(project(C['p03'],P)[0]).reshape(-1,2)
def neu(P):
    P=np.array([p[:2] for p in P],float); z=px(PATH.pos(P[:,0],R.Ddif0(P[:,0],P[:,1]),P[:,1])); t,y=P[:,0]+0,P[:,1]+0; f=lambda t,y: px(PATH.pos(t,R.Ddif(t,y),y)); e=1e-4
    for _ in range(12): u=f(t,y); a=(f(t+e,y)-u)/e; b=(f(t,y+e)-u)/e; r=z-u; d=a[:,0]*b[:,1]-a[:,1]*b[:,0]; t=t+(r[:,0]*b[:,1]-r[:,1]*b[:,0])/d; y=y+(a[:,0]*r[:,1]-a[:,1]*r[:,0])/d
    return np.c_[t,y]
if __name__=='__main__':
    for n in ('REFL','EXH','CEN','DBOT'):
        o=getattr(R,n); q=neu(o); print(n+' =','['+', '.join('(%.4f, %.4f%s)'%(a,b,', 1' if len(p)>2 else '') for (a,b),p in zip(q,o))+']')
