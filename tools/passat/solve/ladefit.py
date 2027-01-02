# Räumliche Lage der Klappenkante T, der Ladekante E (Rinne/Fase) und der Schulterkante S aus p03, p11, p20
import sys; sys.path.insert(0,'gen'); import numpy as np
from geo import *; import rear as R_; from rear import *
from tri import C, project
from scipy.optimize import least_squares
z=np.load('ladescan.npz'); PH=(('p03',1,(1500,450)),('p11',-1,(400,700)),('p20',-1,(250,600)))
pj=lambda ph,P,seite: np.array(project(C[ph],np.asarray(P)*[seite,1,1])[0]).reshape(-1,2)
def abst(X,L,c0):
    """vorzeichenbehafteter Abstand der Punkte X vom Linienzug L (positiv = außen, von c0 weg)"""
    A,B=L[:-1],L[1:]; d=B-A; l=(d*d).sum(1); u=np.clip(((X[:,None]-A)*d).sum(-1)/l,0,1); q=A+u[...,None]*d; r=X[:,None]-q; e=np.hypot(r[...,0],r[...,1]); i=e.argmin(1); k=np.arange(len(X)); n=np.c_[-d[i,1],d[i,0]]; n/=np.linalg.norm(n,axis=1)[:,None]; n*=np.sign(((q[k,i]-c0)*n).sum(1))[:,None]; return (r[k,i]*n).sum(1),i,u[k,i]
def rs(P,n): s=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; u=np.linspace(0,s[-1],n); return np.stack([np.interp(u,s,P[:,i]) for i in range(3)],1),u
def achsen(P):
    t=nz(np.gradient(P,axis=0)); up=np.array([0,1.,0]); ba=np.array([0,0,1.])
    return t
class Kurve:
    """Grundkurve P (Mitte -> Ecke, linke Seite) mit Verschiebungen a, b in zwei Richtungen quer zur Kurve"""
    def __init__(s,P,e1,e2,nk): s.P,s.e1,s.e2=P,nz(e1),nz(e2); s.u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; s.k=np.linspace(0,s.u[-1],nk); s.n=nk
    def __call__(s,p):
        from scipy.interpolate import CubicSpline as CS
        a,b=CS(s.k,p[:s.n],bc_type='natural')(s.u),CS(s.k,p[s.n:],bc_type='natural')(s.u); return s.P+a[:,None]*s.e1+b[:,None]*s.e2
def ganz(P): return np.r_[P[::-1],(P*[-1,1,1])[1:]]      # Ecke links … Mitte … Ecke rechts; Seite wird beim Projizieren gespiegelt
if __name__=='__main__':
    T0=z['PT']; T0=T0[np.argsort(-np.arange(len(T0)))] if abs(T0[0,0])>abs(T0[-1,0]) else T0; T0,_=rs(T0,260); tt=nz(np.gradient(T0,axis=0)); e=1e-3; Nt=nz(np.c_[(TAIL(-T0[:,0]+e,T0[:,1])-TAIL(-T0[:,0]-e,T0[:,1]))/(2*e),-(TAIL(-T0[:,0],T0[:,1]+e)-TAIL(-T0[:,0],T0[:,1]-e))/(2*e),np.ones(260)]); n1=nz(np.cross(tt,Nt)); n1*=np.sign((n1*(T0-[0,.9,2.4])).sum(1))[:,None]
    # Anfangskurve E: Mitte 11 mm über und 14 mm vor der Schulterkante, in der Ecke 4 mm außerhalb der Klappenkante
    t=np.linspace(TE,5.49,120); P=bmpS(t,np.zeros(120))[0]; w=ss(5.66,5.50,t); m1=P+np.c_[0*t,.011+0*t,-.014+0*t]; j=abs(T0[:,0][None]-P[:,0][:,None]).argmin(1); m2=T0[j]+n1[j]*.006; A=m1*(1-w)[:,None]+m2*w[:,None]; j0=j[-1]; B=T0[j0+1:]+n1[j0+1:]*.004; E0,_=rs(np.r_[A,B],260); te=nz(np.gradient(E0,axis=0)); up=np.array([0,1.,0]); f1=nz(np.cross(te,np.cross(up,te)))      # f1 ~ nach oben quer zur Kurve; f2 ~ nach hinten
    je=abs(np.linalg.norm(E0[:,None]-T0[None],axis=2)).argmin(1); f1=nz(-n1[je]-((-n1[je])*te).sum(1)[:,None]*te); f2=nz(np.cross(te,f1)); f2*=np.sign(f2[:,2])[:,None]
    S0=np.r_[z['PS'][z['PS'][:,0]<=0][::-1]]; S0=S0 if abs(S0[0,0])<abs(S0[-1,0]) else S0[::-1]; S0,_=rs(S0,200); ts=nz(np.gradient(S0,axis=0)); g1=np.tile([0,1.,0],(200,1)); g2=nz(np.cross(ts,g1)); g2*=np.sign(g2[:,2])[:,None]
    KT,KE,KS=Kurve(T0,n1,Nt,16),Kurve(E0,f1,f2,20),Kurve(S0,g1,g2,8); NT,NE,NS=32,40,16; M={(l,ph):z[ph+'_'+l][::2] for l in 'TES' for ph,_,_ in PH}
    def zerl(x): return x[:NT],x[NT:NT+NE],x[NT+NE:NT+NE+NS],x[NT+NE+NS:].reshape(3,4)
    def bilder(x):
        a,b,c,o=zerl(x); K=dict(T=KT(a*1e-3),E=KE(b*1e-3),S=KS(c*1e-3)); r={}
        for (ph,se,c0),v in zip(PH,o):
            for l,P in K.items(): X=M[l,ph]; zz=X-np.array(c0)-[0,250]; Y=X-np.c_[v[0]+v[2]*zz[:,0]/300-v[3]*zz[:,1]/300,v[1]+v[2]*zz[:,1]/300+v[3]*zz[:,0]/300]; r[l,ph]=abst(Y,pj(ph,ganz(P),se),np.array(c0))[0]
        return r
    def F(x):
        a,b,c,o=zerl(x); r=bilder(x); q=[]
        for (l,ph),d in r.items(): s_={'p03':.35,'p11':.5,'p20':.6}[ph]; d=d/s_; q.append(d/np.sqrt(1+(d/3)**2)*np.sqrt(60/len(d)))
        for v,n,w1,w0,wb in ((a,16,.8,.15,.5),(b,20,.35,.03,.03),(c,8,3.,1.,1.)): q+= [np.diff(v[:n],2)*w1,np.diff(v[n:],2)*w1,v[:n]*w0,v[n:]*wb]
        q.append((o/[[.3,.3,.15,.15],[1.2,1.2,.8,.8],[1.2,1.2,.8,.8]]).ravel()); return np.concatenate(q)
    x=np.zeros(NT+NE+NS+12); s=least_squares(F,x,method='trf',x_scale=1.,max_nfev=25); x=s.x; a,b,c,o=zerl(x); r=bilder(x); np.set_printoptions(linewidth=220,suppress=True,precision=1)
    print('Kosten %.1f -> %.1f'%((F(np.zeros_like(x))**2).sum(),(s.fun**2).sum())); print('Kamera-Versatz (du dv Maßstab Drehung je 300 px)\n',o.round(2))
    for k,d in r.items(): print(k,'Rest px rms %.2f'%np.sqrt((d**2).mean()),d[::max(1,len(d)//14)].round(1))
    print('T quer (außen)',a[:16],'\nT Tiefe',a[16:]); P=KT(a*1e-3); Q=KE(b*1e-3); S_=KS(c*1e-3); print('S hoch',c[:8],'S Tiefe',c[8:])
    print('E: x y z mm | S gleicher x-Lage | T'); 
    for i in range(0,260,13): k=abs(S_[:,0]-Q[i,0]).argmin(); m=abs(P[:,0]-Q[i,0]).argmin() if Q[i,1]<.62 else np.linalg.norm(P-Q[i],axis=1).argmin(); print((Q[i]*1e3).round(1),'| über S %+.1f vor S %.1f | T über E %+.1f, T vor E %.1f, Abstand %.1f'%((Q[i,1]-S_[k,1])*1e3,(S_[k,2]-Q[i,2])*1e3,(P[m,1]-Q[i,1])*1e3,(Q[i,2]-P[m,2])*1e3,np.linalg.norm(P[m]-Q[i])*1e3))
    np.savez('ladefit.npz',T=P,E=Q,S=S_,o=o)
