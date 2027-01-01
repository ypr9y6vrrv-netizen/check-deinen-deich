# unteres Ende der Fuge C (hintere Tür / Schweller) aus p02 und p03
from fugeA import *
def kette(Q,n=40): Q=np.array(Q,float); s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; return np.c_[np.interp(np.linspace(0,s[-1],n),s,Q[:,0]),np.interp(np.linspace(0,s[-1],n),s,Q[:,1])]
def raum(A,B,n=60,m=400):
    a,b=kette(A,n),kette(B,m); ea,da=ray(C['p02'],a); eb,db=ray(C['p03'],b); ea,eb=np.atleast_2d(ea)[0],np.atleast_2d(eb)[0]; w=ea-eb; R=[]
    for i in range(n):
        d=da[i]; c=db@d; aa=d@d; bb=(db*db).sum(1); p=-w@d; q=-(db@w); det=-aa*bb+c*c; s=(p*-bb+c*q)/det; u=(aa*q-c*p)/det; X=ea+d*s[:,None]; Y=eb+db*u[:,None]; l=np.linalg.norm(X-Y,axis=1); j=l.argmin(); R.append(np.r_[(X[j]+Y[j])/2,l[j]*1e3])
    R=np.array(R); t,D=PATH.td(R[:,0],R[:,2]); return t,R[:,1],D,R[:,3]
if __name__=='__main__':
    A=[(1651.3,608.3),(1652.2,611.5),(1650.2,617),(1647.2,623.9),(1642.2,629.4),(1637.8,634.7),(1633.3,638.9),(1628.9,641.9),(1623.3,644.4)]; B=[(622.9,704.6),(620.5,708),(619.3,713),(617.8,719.7),(617.3,725),(617,730),(616,734),(613,735.6),(603,734)]
    t,y,D,l=raum(A,B); Dl=side.Dlow(t,y)
    for i in range(0,len(t),4): print('t %.4f y %.4f D %.4f  Leiste %.4f (%+.1f mm)  Strahlabstand %.1f'%(t[i],y[i],D[i],Dl[i],(D[i]-Dl[i])*1e3,l[i]))
    print('SCO(3.62,3.65,3.7)',side.SCO(np.array([3.62,3.65,3.7])),'LEI',side.LEI(np.array([3.62,3.65,3.7,3.72])))
