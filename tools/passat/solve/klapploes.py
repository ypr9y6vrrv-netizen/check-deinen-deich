# a(s) aus den Flanken (klappfit.py) lösen, 2D-Kameraversatz je Foto -> ladeecke.npz (T neu)
from klappfit import *
from scipy.interpolate import CubicSpline
from scipy.ndimage import gaussian_filter1d as G
T00,n00=T.copy(),n1.copy(); ges=np.zeros(300); l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(T,axis=0),axis=1))]
W_={('p03',1):.25,('p11',-1):.35,('p20',-1):.35,('p12',1):1.0,('p12',-1):1.0}
u=np.r_[np.linspace(0,.40,9),np.linspace(.415,l[-1],30)]
for it in range(3):
    D=[]
    for ph,se,sig,_ in V:
        r=flanke(ph,se,sig,T,n1,lo=-3 if it==0 else -2,hi=6.5 if it==0 else 3.); a=pj(ph,T,se); q=pj(ph,T+n1*1e-3,se); t=nz(np.gradient(a,axis=0)); nn=np.c_[-t[:,1],t[:,0]]; nn*=np.sign(((q-a)*nn).sum(1))[:,None]; k=np.isfinite(r[:,0]); D.append((k,r[:,0],r[:,1],nn,W_[ph,se]))
    def F(x,voll=False):
        f=CubicSpline(u,x[:39],bc_type='natural')(l); q=[]; R=[]
        for j,(k,r,m,nn,w) in enumerate(D): d=r[k]-f[k]*m[k]-nn[k]@x[39+2*j:41+2*j]; R.append((k,d)); z_=d/w; q.append(z_/np.sqrt(1+(z_/3)**2)*.45)
        if voll: return f,R
        h=np.diff(x[:39],2); q+=[h*np.r_[np.full(8,2.),np.full(29,.45)],x[39:]/np.r_[.35,.25,.8,.8,.8,.8,3,1.5,3,1.5],[x[1]-x[0]]]; return np.concatenate(q)
    s=least_squares(F,np.zeros(49),max_nfev=40); f,R=F(s.x,True); ges+=f
    T=T+n1*f[:,None]*1e-3; T[:,2]=TAIL(-T[:,0],T[:,1]) if T[0,0]<=0 and T[-1,0]<0 else T[:,2]; T[0,0]=0.; print('Durchgang',it,'größte Änderung %.2f mm'%abs(f).max(),'Versatz',s.x[39:].round(2)); 
    for (ph,se,_,_),(k,d) in zip(V,R): print('  ',ph,se,'n %d rms %.2f Median |d| %.2f'%(k.sum(),np.sqrt((d**2).mean()),np.median(abs(d))),d[::max(1,len(d)//14)])
print('gesamt quer [mm] bei (x,y)'); print(' '.join('(%.3f,%.3f):%+.1f'%(T00[i,0],T00[i,1],ges[i]) for i in range(0,300,10)))
tt=nz(np.gradient(T,axis=0)); e=1e-3; Nt=nz(np.c_[(TAIL(-T[:,0]+e,T[:,1])-TAIL(-T[:,0]-e,T[:,1]))/(2*e),-(TAIL(-T[:,0],T[:,1]+e)-TAIL(-T[:,0],T[:,1]-e))/(2*e),np.ones(300)]); nq=nz(np.cross(tt,Nt)); nq*=np.sign((nq*(T-[0,.9,2.4])).sum(1))[:,None]
kr=np.linalg.norm(np.diff(nz(np.diff(T,axis=0)),axis=0),axis=1)/np.linalg.norm(np.diff(T,axis=0),axis=1)[1:]; print('Krümmungsradius [mm]',(1e3/np.maximum(kr,1e-3))[150:290:6].round(0))
L=dict(np.load('ladeecke.npz')); L.update(T=T,n1=nq,Nt=Nt); np.savez('ladeecke.npz',**L)
