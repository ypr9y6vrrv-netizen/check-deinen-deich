# Ecke der Heckklappe: Klappenkante T (auf TAIL) und Stoßfängerkante E im Raum; Kamera-Versatz aus Schulterkante und senkrechter Fuge
import sys; sys.path.insert(0,'gen'); import numpy as np
from ladefit import *
T0=z['PT']; T0=T0 if T0[0,1]<T0[-1,1] else T0[::-1]; T0,_=rs(T0,300); tt=nz(np.gradient(T0,axis=0)); e=1e-3; Nt=nz(np.c_[(TAIL(-T0[:,0]+e,T0[:,1])-TAIL(-T0[:,0]-e,T0[:,1]))/(2*e),-(TAIL(-T0[:,0],T0[:,1]+e)-TAIL(-T0[:,0],T0[:,1]-e))/(2*e),np.ones(300)]); n1=nz(np.cross(tt,Nt)); n1*=np.sign((n1*(T0-[0,.9,2.4])).sum(1))[:,None]
# Anfang für E: vom Ende der geraden Ladekante (x -.46) hinauf bis y .74, 4 mm außerhalb der Klappenkante
S=z['PS']; S=S[np.argsort(S[:,0])]; x=np.linspace(-.36,-.47,30); g=np.c_[x,np.interp(x,S[:,0],S[:,1])+.012,np.interp(x,S[:,0],S[:,2])-.008]; k=(T0[:,1]>.625)&(T0[:,1]<.745); E0,_=rs(np.r_[g,T0[k]+n1[k]*.004+Nt[k]*.003],220); te=nz(np.gradient(E0,axis=0)); je=np.linalg.norm(E0[:,None]-T0[None],axis=2).argmin(1); f1=nz(n1[je]-(n1[je]*te).sum(1)[:,None]*te); f2=nz(np.cross(te,f1)); f2*=np.sign(f2[:,2])[:,None]
KT,KE=Kurve(T0,n1,Nt,18),Kurve(E0,f1,f2,16); ecke=lambda ph,X: {'p03':(X[:,0]<1400),'p11':(X[:,0]>600),'p20':(X[:,0]>470)}[ph]
M={}
for ph,se,c0 in PH:
    X=z[ph+'_E']; M['E',ph]=X[ecke(ph,X)]; M['T',ph]=z[ph+'_T']
def bilder(x):
    a,b=x[:36].copy(),x[36:68]; a[18:]*=1; o=x[68:].reshape(3,2); P,Q=KT(a*1e-3),KE(b*1e-3); r={}
    for (ph,se,c0),v in zip(PH,o):
        for l,K in (('T',P),('E',Q)): r[l,ph]=abst(M[l,ph]-v,pj(ph,K,se),np.array(c0))[0]
    return r,P,Q
def F(x):
    r,_,_=bilder(x); q=[]
    for (l,ph),d in r.items(): d=d/{'p03':.35,'p11':.5,'p20':.5}[ph]; q.append(d/np.sqrt(1+(d/3)**2)*np.sqrt(50/len(d)))
    a,b=x[:36],x[36:68]; q+=[np.diff(a[:18],2)*1.0,a[:18]*.1,np.diff(a[18:],2)*3,a[18:]*1.,np.diff(b[:16],2)*.5,np.diff(b[16:],2)*.5,b*.04,(x[68:].reshape(3,2)/[[.2,.2],[.7,.5],[.7,.5]]).ravel()]; return np.concatenate(q)
s=least_squares(F,np.zeros(74),max_nfev=20); r,P,Q=bilder(s.x); np.set_printoptions(linewidth=200,suppress=True,precision=1); print('Kosten %.1f'%(s.fun**2).sum(),'Versatz',s.x[68:].round(2))
for k,d in r.items(): print(k,'rms %.2f'%np.sqrt((d**2).mean()),d[::max(1,len(d)//12)])
print('T quer, + außen [mm] bei y',' '.join('%.3f:%+.1f'%(np.interp(u,KT.u,T0[:,1]),v) for u,v in zip(KT.k,s.x[:18]))); print('T Tiefe',s.x[18:36])
print('E quer/heraus'); print(s.x[36:52]); print(s.x[52:68])
for i in range(0,220,11): d=np.linalg.norm(P-Q[i],axis=1); m=d.argmin(); v=Q[i]-P[m]; print('E',(Q[i]*1e3).round(1),'zur Klappenkante: Abstand %.1f, quer %.1f, heraus %.1f mm'%(d[m]*1e3,(v@n1[m])*1e3,(v@Nt[m])*1e3),'| altes Modell in t,y:',np.round(td(Q[i][None])[0][0],3),'D %.1f mm'%(td(Q[i][None])[2][0]*1e3))
np.savez('ladeecke.npz',T=P,E=Q,n1=n1,Nt=Nt)
