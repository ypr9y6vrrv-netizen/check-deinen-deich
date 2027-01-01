# Kotflügelspitze: glatte Raumkurven aus Bildlinien von p02 (links) und p00 (rechts gespiegelt) ausgleichen
import sys,json; sys.path.insert(0,'gen')
import numpy as np
from scipy.optimize import least_squares
from scipy.interpolate import CubicSpline
from tri import C, project
from geo import sp, PATH
LI={'rand':([(1124,344.8),(1130.5,343.3),(1137.2,341.3),(1143,338.8),(1148,335.4),(1152.2,330.8),(1155.5,325.8),(1157.8,322.7)],[(1076.7,287.1),(1070.8,286.7),(1062.5,286.5),(1055.8,285.2),(1050,282.5),(1043.3,277.5),(1036.9,272.7)]),
 'saeule':([(1157.8,322.7),(1164.7,326.25),(1171.3,330),(1177.2,332.9),(1180,335.4),(1182,337.9)],[(1036.9,272.7),(1030.8,275.8),(1025.8,279.2),(1021.7,282.1),(1019.2,284.2),(1017.1,287.1)]),
 'ecke':([(1123.2,344.8),(1126.3,348.3),(1130.5,352.9),(1134.25,356.7),(1135,357.9)],[(1077.1,287.1),(1075.8,290.8),(1075.2,295),(1074.6,297.9)]),
 'kante':([(1135.9,357.9),(1143,355.8),(1151.3,353.3),(1159.7,350),(1166.3,345.8),(1171.3,340.8),(1175.5,335.8),(1176.75,333.75)],[(1074,297.9),(1064.2,296.5),(1055.8,295.8),(1047.5,294.6),(1039.2,291.7),(1030.8,287.5),(1025.8,283.75),(1022.5,281.7)])}
S0={'rand':[(-.742,.994,-.973),(-.740,1.027,-.861)],'saeule':[(-.740,1.0284,-.8516),(-.772,1.005,-.834)],'ecke':[(-.7425,.994,-.973),(-.7744,.974,-.989)],'kante':[(-.7744,.974,-.989),(-.764,1.0135,-.838)]}
def abst(uv,L):
    d=uv[:,None]-L[None]; i=np.argmin((d**2).sum(2),1); i=np.clip(i,1,len(L)-2); t=L[i+1]-L[i-1]; t/=np.linalg.norm(t,axis=1)[:,None]; d=uv-L[i]; return -d[:,0]*t[:,1]+d[:,1]*t[:,0]
MIR=np.array([-1,1,1.]); V={}
def loese(k,nk=5,steif=.02,off=(0,0,0),laut=True):
    A,B=sp(LI[k][0],.25),sp(LI[k][1],.25); B=B+np.c_[off[0]+off[1]*(B[:,0]-1047)/30,0*B[:,0]+off[2]]; a,b=map(np.array,S0[k]); u=np.linspace(0,1,nk); X0=a+(b-a)*u[:,None]; s=np.linspace(0,1,25)
    def F(q,aus=False):
        K=CubicSpline(u,q.reshape(nk,3),bc_type='natural'); P=K(s); ua=project(C['p02'],P)[0]; ub=project(C['p00'],P*MIR)[0]; r=[abst(ua,A),abst(ub,B),np.r_[ua[0]-A[0],ua[-1]-A[-1],ub[0]-B[0],ub[-1]-B[-1]]*.7]
        return (P,r) if aus else np.r_[np.concatenate(r),(np.diff(q.reshape(nk,3),2,axis=0)/steif).ravel()]
    r=least_squares(F,X0.ravel(),loss='soft_l1'); P,e=F(r.x,True); laut and print('%-7s rms p02 %.2f p00 %.2f  Enden %s'%(k,np.sqrt((e[0]**2).mean()),np.sqrt((e[1]**2).mean()),np.round(e[2]/.7,1))); return P
if __name__=='__main__':
    np.set_printoptions(suppress=True,linewidth=170)
    from side import *
    def rest(o):
        d=[]
        for k,i in (('saeule',(-1,-3)),('kante',(0,2)),('ecke',(-1,-3))):
            P=loese(k,off=(o[0],o[1],o[2]),laut=False)[list(i)]; t,y,q=td(P); d.append((q-Dfen(t,y))*1000)
        return np.r_[np.concatenate(d)/3,np.array(o)/1.5]
    o=least_squares(rest,[0,0,0.],diff_step=.05,x_scale=1.).x; print('Versatz p00',o.round(2),'Rest mm',(rest(o)[:6]*3).round(1))
    for k in LI:
        P=loese(k,off=o); t,y,d=td(P); D=(d-Dfen(t,y))*1000; V[k]=P.tolist(); print(np.c_[P,t,y,D][::3].round(4))
    json.dump(V,open('horn.json','w'))
    from top import frame_pos,T0
    v=np.linspace(0,.08,6); print('Rahmen unten',frame_pos(T0,v).round(4).tolist())
