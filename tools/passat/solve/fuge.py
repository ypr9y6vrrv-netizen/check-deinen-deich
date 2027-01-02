# Haubenfuge um den Bogen: p02 links + p00 rechts, glatte Raumkurve
import sys,json; sys.path.insert(0,'gen')
import numpy as np
from scipy.optimize import least_squares
from scipy.interpolate import CubicSpline
from tri import C, project
from geo import sp, PATH
from paar import fein
A,ga=fein('p02',[(1134.8,359),(1135,364),(1134,370),(1131.5,377),(1128.5,384),(1125,390),(1121,394.5),(1115,398.5),(1107,402),(1095,406.2),(1080,410.7),(1060,417),(1048,420.3),(1020,428.3),(990,436.3)],w=1.5,step=.5); B,gb=fein('p00',[(1076,302),(1078,305),(1083,311),(1088,316),(1093,320.3),(1098,323.7),(1103,326),(1110,328.3),(1120,330.2),(1135,332),(1155,334.5),(1175,337),(1200,340.2),(1230,344.4),(1260,348.8)],w=1.5,step=.5)
MIR=np.array([-1,1,1.])
def abst(uv,L):
    d=uv[:,None]-L[None]; i=np.argmin((d**2).sum(2),1); i=np.clip(i,1,len(L)-2); t=L[i+1]-L[i-1]; t/=np.linalg.norm(t,axis=1)[:,None]; d=uv-L[i]; return -d[:,0]*t[:,1]+d[:,1]*t[:,0]
def loese(off,nk=10,steif=.006,z1=-1.36):
    Bo=B+np.c_[np.interp(B[:,0],[1075,1130],[off[0],off[1]]),0*B[:,0]+off[2]]
    from side import HG3
    return None
if __name__=='__main__':
    from side import *; import lines as L
    np.set_printoptions(suppress=True,linewidth=170,precision=4)
    hg=sp([q for q in L.HGAP if q[0]<1.9],.004); P=PATH.pos(hg[:,0],Dfen(hg[:,0],hg[:,1]),hg[:,1]); P=P[(P[:,2]>-1.37)&(P[:,2]<-.984)]; P=P[np.argsort(-P[:,2])]
    d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; nk=11; u=np.linspace(0,d[-1],nk); X0=np.array([np.interp(u,d,P[:,i]) for i in range(3)]).T; s=np.linspace(0,d[-1],70)
    ua=project(C['p02'],P)[0]; ub=project(C['p00'],P*MIR)[0]; print('bisher: p02 Abst',abst(ua,A)[::8].round(1),'\n        p00 Abst',abst(ub,B)[::8].round(1))
    for off in ((-.84,0,-.45),(0,0,0),(-.84,-.84,-.45)):
        Bo=B+np.c_[np.interp(B[:,0],[1075,1130],[off[0],off[1]]),0*B[:,0]+off[2]]
        def F(q,aus=False):
            K=CubicSpline(u,q.reshape(nk,3),bc_type='natural'); Q=K(s); a=abst(project(C['p02'],Q)[0],A); b=abst(project(C['p00'],Q*MIR)[0],Bo); return (Q,a,b) if aus else np.r_[a*2,b*2,(np.diff(q.reshape(nk,3)-X0,2,axis=0)/.004).ravel(),((q.reshape(nk,3)-X0)/.02).ravel()]
        r=least_squares(F,X0.ravel(),loss='soft_l1'); Q,a,b=F(r.x,True); t,y,dd=td(Q); print('Versatz',off,'rms p02 %.2f p00 %.2f'%(np.sqrt((a**2).mean()),np.sqrt((b**2).mean()))); print(np.c_[Q,t,y,(dd-Dfen(t,y))*1000][::6])
