# Fuge Haube/Kotflügel räumlich: Mittellinie in p02 (links), p23 (beide Seiten), p00 (rechts) verfolgen und als Raumkurve x(z), y(z) ausgleichen
import sys; sys.path[:0]=['gen','.']
import numpy as np
from spur2 import *
from scipy.optimize import least_squares
from scipy.interpolate import CubicSpline
from geo import *; import lines as L, side
from tri import C, project
def messen():
    S={}
    S['p02',-1]=spur('p02',[(790.5,533),(800,526),(820,513.5),(840,501.5),(860,490.5),(884,479),(910,467.5),(940,455.5),(980,441.5),(1010,431),(1040,422),(1070,412.8),(1090,406.5),(1100,402.8),(1108,399),(1114,395),(1119,390),(1124,382),(1128,374),(1131,366),(1133,360)],w=3)
    S['p23',-1]=spur('p23',[(1723.5,658),(1737,681),(1752,710),(1768,742),(1781,772),(1790,796),(1797,820),(1800,840),(1802.5,870),(1804.5,900),(1804.3,918)],w=3)
    S['p23',1]=spur('p23',[(194.5,680.5),(192,684),(178,716),(166,748),(157.5,780),(153,810),(149.5,840),(147.5,880),(149.5,900),(153,922)],w=3)
    S['p00',1]=spur('p00',[(1100,324.5),(1130,328.8),(1180,336.3),(1230,344.2),(1280,353),(1320,361.7),(1360,371),(1400,382.5),(1430,392.5),(1448,399.5)],w=3)
    return S
if __name__=='__main__':
    S=messen()
    for k,v in S.items(): print(k,len(v),'Breite',np.median(v[:,3]).round(2),'Kontrast',np.percentile(v[:,2],[5,50]).round(3))
    h=np.array([q[:2] for q in L.HGAP if q[0]<1.89]); P=PATH.pos(h[:,0],side.Dfen(h[:,0],h[:,1]),h[:,1])
    # Kurve über Bogenlänge: 3 Koordinaten je Stützstelle, Verschiebung nur quer zur alten Linie
    s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; kn=np.r_[np.linspace(0,s[-1]-.20,13),np.linspace(s[-1]-.20,s[-1],9)[1:]]; Pk=np.c_[[np.interp(kn,s,P[:,i]) for i in range(3)]].T; u=np.linspace(0,s[-1],900)
    T=np.gradient(Pk,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; a=np.cross(T,[0,1.,0]); a/=np.linalg.norm(a,axis=1)[:,None]; b=np.cross(a,T)
    nk=len(kn); off={('p02',-1):.6,('p23',-1):1.2,('p23',1):1.2,('p00',1):1.2}; ks=list(S)
    Ps=CubicSpline(s,P)(u)
    def kurve(q): d=a*q[:nk,None]+b*q[nk:2*nk,None]; return Ps+CubicSpline(kn,d)(u)*1e-3
    from scipy.spatial import cKDTree
    def rest(q,ph,se,M,o):
        uv=project(C[ph],kurve(q)*[-se*-1 if False else (1 if se<0 else -1),1,1])[0]+o; d,i=cKDTree(uv).query(M[:,:2]); i=np.clip(i,1,len(uv)-2); t=uv[i+1]-uv[i-1]; t/=np.linalg.norm(t,axis=1)[:,None]; w=M[:,:2]-uv[i]; return w[:,0]*-t[:,1]+w[:,1]*t[:,0], i
    def F(q,voll=False):
        R=[]; I={}
        for j,k in enumerate(ks):
            o=q[2*nk+2*j:2*nk+2*j+2]; r,i=rest(q,*k,S[k],o); w=1/np.sqrt(len(r))*6; R.append(np.arctan(r/1.5)*1.5/.4*w); R.append(o/off[k]); I[k]=(r,i)
        dd=np.r_[np.diff(q[:nk],2),np.diff(q[nk:2*nk],2)]; R.append(dd*.25); R.append(q[:2*nk]*.01)
        return np.concatenate(R) if not voll else I
    r=least_squares(F,np.zeros(2*nk+2*len(ks)),x_scale=1.); q=r.x; I=F(q,True); print('Kosten',round(r.cost,2))
    for j,k in enumerate(ks): print(k,'Versatz',q[2*nk+2*j:2*nk+2*j+2].round(2),'Rest rms %.2f max %.2f px'%(np.sqrt(np.mean(I[k][0]**2)),abs(I[k][0]).max()))
    K=kurve(q); t,D=PATH.td(K[:,0],K[:,2]); De=side.Dfen(t,K[:,1]); 
    for i in range(0,900,45): print('s %.3f  P alt %s neu %s  quer %+.1f hoch %+.1f mm | t %.3f y %.4f D %+.4f Haut %+.1f mm'%(u[i],Ps[i].round(4),K[i].round(4),np.interp(u[i],kn,q[:nk]),np.interp(u[i],kn,q[nk:2*nk]),t[i],K[i,1],D[i],(D[i]-De[i])*1e3))
    np.savez('haubfuge.npz',K=K,t=t,D=D,u=u,o=q[2*nk:])
