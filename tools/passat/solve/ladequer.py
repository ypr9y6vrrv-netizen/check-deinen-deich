# Querschnitt der Ladekante in der Mitte: E und T bezogen auf die Schulterkante S (Höhen im Bild je Foto)
import sys; sys.path.insert(0,'gen'); import numpy as np
from ladefit import *
from scipy.interpolate import UnivariateSpline as US
def kurve(X,s):
    X=X[np.isfinite(X).all(1)]; X=X[np.argsort(X[:,0])]; u=X[:,0]; k=np.r_[True,np.diff(u)>.3]; X=X[k]; f=US(X[:,0],X[:,1],s=len(X)*s*s); assert np.isfinite(f(X[:,0])).all(),'Spline'; return f
K={}; B={}
for ph,se,_ in PH:
    for l in 'SET':
        X=z[ph+'_'+l]; 
        if l in 'ET': X=X[(X[:,0]>1372)] if ph=='p03' else X[X[:,0]<(655 if ph=='p11' else 500)]
        K[ph,l]=kurve(X,.25); B[ph,l]=(X[:,0].min(),X[:,0].max())
S=z['PS']; S=S[np.argsort(S[:,0])]; Sx=lambda x: np.array([x]+[np.interp(x,S[:,0],S[:,i]) for i in (1,2)])
np.set_printoptions(linewidth=200,suppress=True,precision=1)
for x0 in np.r_[-.45:.46:.05]:
    zeile=[]; A={'E':[],'T':[]}; 
    for l in 'ET':
        eq=[]
        for ph,se,_ in PH:
            # linke Hälfte (x<0) in p03 direkt; rechte Hälfte gespiegelt in p11/p20
            x=x0 if ph=='p03' else x0; P=Sx(x)*[1,1,1]; pr=lambda Q,ph=ph: np.array(project(C[ph],np.array([Q]))[0]).ravel(); a=pr(P)
            if not (B[ph,'S'][0]-2<a[0]<B[ph,'S'][1]+2): continue
            dv=K[ph,'S'](a[0])-a[1]; eq.append((ph,pr,dv))
        def res(p,voll=False):
            r=[]; 
            for ph,pr,dv in eq:
                q=pr([x0,p[0],p[1]]); ok=B[ph,l][0]-2<q[0]<B[ph,l][1]+2; r.append((K[ph,l](q[0])-(q[1]+dv)) if ok else np.nan)
            r=np.array(r); return r if voll else np.nan_to_num(r)
        s=Sx(x0); h=least_squares(res,[s[1]+.01,s[2]-(.02 if l=='E' else .085)],x_scale=.001); r=res(h.x,True); n=np.isfinite(r).sum(); A[l]=((h.x[0]-s[1])*1e3,(s[2]-h.x[1])*1e3,r,n)
    print('x %+.2f'%x0,' | '.join('%s über S %+5.1f vor S %5.1f  Rest %s (%d)'%(l,*A[l][:2],A[l][2],A[l][3]) for l in 'ET'), '| Modell T über S %+.1f vor S %.1f'%((np.interp(-abs(x0),z['PT'][::-1,0] if z['PT'][0,0]>z['PT'][-1,0] else z['PT'][:,0],z['PT'][::-1,1] if z['PT'][0,0]>z['PT'][-1,0] else z['PT'][:,1])-Sx(x0)[1])*1e3,(Sx(x0)[2]-np.interp(-abs(x0),z['PT'][::-1,0] if z['PT'][0,0]>z['PT'][-1,0] else z['PT'][:,0],z['PT'][::-1,2] if z['PT'][0,0]>z['PT'][-1,0] else z['PT'][:,2]))*1e3))
