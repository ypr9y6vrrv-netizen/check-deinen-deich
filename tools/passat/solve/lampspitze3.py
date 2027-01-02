# ganze obere und äußere Leuchtenkante räumlich: Sehstrahl p02 x Kante p23 (beide Seiten), glatt längs der Kante
from lampspitze2 import *
from scipy.optimize import least_squares
A_={'l':[(84.2,852.3),(80.5,852.8),(78.1,858.9),(75.7,868.4),(74.3,877.9),(72.4,889.2),(70.0,902),(66.3,915),(63.4,925.2),(60.6,944.2),(58.7,963.1),(58.0,977.3),(57.9,991.5),(58.2,1005.7),(59.6,1019.9),(63.4,1030.5),(67.2,1041.7)],
    'r':[(1853.3,849),(1855.6,849.9),(1857.5,853.3),(1859.4,858),(1863.2,864.6),(1865.6,873.1),(1866.5,881.7),(1867.5,891.1),(1870.3,905.3),(1873.6,918.6),(1877.4,932.8),(1880.1,948.9),(1881.7,963.1),(1882.3,977.3),(1882.2,991.5),(1881.2,1005.7),(1878.4,1022.8),(1874.6,1035.1)]}
KU={k:np.r_[z['o'+('l' if k=='l' else 'r_')][::-1],np.array(A_[k])] for k in 'lr'}
O02=np.zeros(2); O23={'l':np.zeros(2),'r':np.zeros(2)}      # der örtliche Versatz in p02 steckt schon in LAMP_O (lampneu3.py)
if __name__=='__main__':
    lam=np.array(sp(L.LAMP_O,.004)); a0=np.argmin(np.hypot(*(lam-(.852,.7425)).T)); a1=np.argmin(np.hypot(*(lam-np.array(L.SEAMF[0][:2])).T)); E=lam[a0:a1+1][::3]; n=len(E); print(n,'Punkte')
    P=PATH.pos(E[:,0],side.Dfen(E[:,0],E[:,1]),E[:,1]); ey,d=ray(C['p02'],project(C['p02'],P)[0]-O02); ey=np.atleast_2d(ey)[0]; P=ey+d*((P-ey)*d).sum(1)[:,None]
    def dichte(Q): q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; s=np.linspace(0,q[-1],1200); return np.c_[np.interp(s,q,Q[:,0]),np.interp(s,q,Q[:,1])]
    from scipy.spatial import cKDTree
    KD={k:dichte(v) for k,v in KU.items()}; TR={k:cKDTree(v) for k,v in KD.items()}; NO={}
    for k,v in KD.items(): t_=np.gradient(v,axis=0); t_/=np.linalg.norm(t_,axis=1)[:,None]; NO[k]=np.c_[-t_[:,1],t_[:,0]]
    # Kamera p23 darf sich um Bruchteile verschieben (gemeinsamer Versatz je Seite klein)
    def res(x,voll=False):
        u=x[:n]/1e3; W=P+d*u[:,None]; r=[]
        for k,m in (('r',1),('l',-1)):
            uv=project(C['p23'],W*np.array([m,1,1]))[0]+O23[k]; i=TR[k].query(uv)[1]; r.append(((uv-KD[k][i])*NO[k][i]).sum(1))
        if voll: return u,W,r
        b=x[:n]; return np.r_[np.arctan(r[0]/3)*3,np.arctan(r[1]/3)*3,(b[2:]-2*b[1:-1]+b[:-2])*.8,np.diff(b)*.05]
    x0=np.zeros(n); best=None
    for st in (0,-10,-20):
        s=least_squares(res,x0+st); best=s if best is None or s.cost<best.cost else best
    u,W,r=res(best.x,True); print('Kosten',round(best.cost,2))
    from scipy.optimize import minimize
    out=[]
    for i in range(n):
        # (t,y,D) des neuen Ortes
        f=lambda q: PATH.pos(q[0],q[1],W[i,1])-W[i]; t,y=E[i]; D=float(side.Dfen(np.array([t]),np.array([y]))[0]); s=least_squares(lambda q: f(q)[[0,2]]*1e3,[t,D]); D0=float(side.Dfen(np.array([s.x[0]]),np.array([W[i,1]]))[0]); out.append((s.x[0],W[i,1],s.x[1],D0))
        if i%2==0: print('   t %.3f y %.3f  Strahl %+.1f mm  Rest r %+.1f l %+.1f px  → t %.3f y %.3f  Haut %+.1f mm'%(t,y,u[i]*1e3,r[0][i],r[1][i],s.x[0],W[i,1],(s.x[1]-D0)*1e3))
    np.savez('lampkante3d.npz',E=E,neu=np.array(out),W=W)
