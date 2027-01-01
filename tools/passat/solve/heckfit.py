# Untere Heckecke: Fläche D(t,y) unter der Leiste aus allen Linien und Umrissen (p02, p03, p12) gemeinsam bestimmen
import sys; sys.path.insert(0,'gen'); import numpy as np, json
from geo import *; import side as S, rear as R
from scipy.interpolate import RectBivariateSpline, CubicSpline
from scipy.optimize import least_squares
from tri import C, project
from heckecke import SI3,SI12,UK3,UK12,DI3,DI12,RA3,RA12,RA2
_u=np.load('eckunten.npz'); _a,_b=_u['p02'],_u['p12']; _a=_a[(_a[:,0]>=550)&(_a[:,0]<=607)]; U02=_a[:,[1,0]]; W02=np.where(U02[:,1]<576,1.6,.7); U12=_b[:,[1,0]]
px=lambda ph,P: np.array(project(C[ph],P)[0]).reshape(-1,2)
TK=np.array([4.60,4.66,4.72,4.80,4.88,4.96,5.04,5.11,5.18,5.26]); QK=np.array([0,.022,.044,.066,.088,.110,.140]); KT=np.array([4.80,4.90,5.0,5.06,5.12,5.20])
D00=lambda t: R.Dlw(t,R.ST2(t))+.0012
_r=np.load('eckradlauf.npz'); RA3,RA12=_r['p03'][::2],_r['p12']; SI3,SI12,UK3,UK12,DI3,DI12,RA2=(np.array(q,float)-.5 for q in (SI3,SI12,UK3,UK12,DI3,DI12,RA2)); _z=np.load('randscan.npz'); _nv=np.array([.63,.777]); SI3=np.r_[_z['sicke'][::1],[(1126.,769.6),(1134.,763.9),(1139.,760.3)]]; DI3=np.r_[[(1090.2,814.6)],_z['diffusor'][1::3],[(1164.8,758.4)]]+_nv*.5; UK3=np.array([(926.,817.5),(944,817.95),(976,817.95),(1008,817.95),(1040,817.95),(1064,817.9),(1080,817.2),DI3[0]])      # Kanten in p03 nachgemessen (randscan.py)
S3,A3=np.array(SI3,float),np.array(RA3,float); U3=np.array(UK3,float); B3=np.array(DI3,float)
pos=lambda t,D,y,s=1: PATH.pos(t,D,y)*[s,1,1]
def ab(P,L):                                                 # vorzeichenbehafteter Abstand der Punkte P von Linienzug L (Pixel)
    L=np.asarray(L,float); a,b=L[:-1],L[1:]; d=b-a; d[0]=d[0]; Q=P[:,None]; u=((Q-a)*d).sum(-1)/(d*d).sum(-1); lo=np.zeros(len(a)); lo[0]=-9; hi=np.ones(len(a)); hi[-1]=9; u=np.clip(u,lo,hi); v=Q-a-d*u[...,None]; r=np.hypot(v[...,0],v[...,1]); i=r.argmin(1); k=np.arange(len(P)); return r[i*0+k,i]*np.sign(d[i,0]*v[k,i,1]-d[i,1]*v[k,i,0])
SLT,SLY=np.meshgrid([4.68,4.74,4.81],[.365,.348,.331,.314,.297,.280],indexing='ij'); SLV=np.array([.18,.22,.28,.36,.43,.48])[None]   # Neigung aus der Helligkeit in p03 (schuerzelicht.py), unten durch die Umrisse ergänzt
class M:
    def __init__(s,x):
        n=len(TK)*(len(QK)-1); s.G=np.c_[D00(TK),D00(TK)[:,None]+x[:n].reshape(len(TK),-1)]; s.f=RectBivariateSpline(TK,QK,s.G,kx=3,ky=3); s.k=x[n:n+len(KT)]; s.o=x[n+len(KT):]; s.c=None; s.linien()
    def D(s,t,y):
        t,y=np.broadcast_arrays(np.asarray(t,float),np.asarray(y,float)); d=s.f.ev(t,np.clip(R.ST2(t)-y,-.005,.15))
        if s.c is not None: z=R._dist(s.c,t,y); k=np.interp(t,KT,s.k); d=d-k*(np.sqrt(np.minimum(z,0)**2+.0015**2)-.0015)*(z<0)
        return d
    def treff(s,L3,t,y):                                     # Sichtstrahlen aus p03 mit der Fläche schneiden
        for _ in range(7):
            e=1e-3; u=px('p03',pos(t,s.D(t,y),y)); a=(px('p03',pos(t+e,s.D(t+e,y),y))-u)/e; b=(px('p03',pos(t,s.D(t,y+e),y+e))-u)/e; r=L3-u; de=a[:,0]*b[:,1]-a[:,1]*b[:,0]; t=np.clip(t+np.clip((r[:,0]*b[:,1]-r[:,1]*b[:,0])/de,-.05,.05),4.58,5.32); y=np.clip(y+np.clip((a[:,0]*r[:,1]-a[:,1]*r[:,0])/de,-.03,.03),.22,.42)
        return t,y
    def linien(s):
        s3=S3[::1]; t,y=s.treff(s3,np.linspace(4.8,5.16,len(s3)),np.interp(np.linspace(4.8,5.16,len(s3)),*np.array(R.RIDGE)[:,:2].T)); c=np.c_[t,y]; c=c[np.argsort(c[:,0])]; d0=c[1]-c[0]; s.c=np.r_[[c[0]-d0/np.linalg.norm(d0)*.1],c,[c[-1]+(c[-1]-c[-2])*3]]; t,y=s.treff(s3,t,y); s.cr=(t,y)
        s.a=s.treff(A3,np.full(len(A3),4.665),np.linspace(.37,.265,len(A3))); s.b=s.treff(U3,np.linspace(4.69,5.08,len(U3)),np.linspace(.265,.298,len(U3))); s.d=s.treff(B3,np.linspace(5.09,5.22,len(B3)),np.linspace(.30,.398,len(B3)))
def netz(m,n=52):
    t=np.linspace(4.66,5.24,80); tb=np.r_[m.b[0],m.d[0][1:]]; yb=np.r_[m.b[1],m.d[1][1:]]; i=np.argsort(tb); lo=np.interp(t,tb[i],yb[i]); hi=R.ST2(t); a=np.linspace(0,1,n)[:,None]; Y=lo+(hi-lo)*a; T=np.broadcast_to(t,Y.shape); return T,Y,m.D(T,Y)
_t=np.linspace(4.66,5.30,65); _y=(R.ST2(_t)+(R.ST1(_t)-R.ST2(_t))*np.linspace(0,1,12)[:,None]); _T=np.broadcast_to(_t,_y.shape); STR=(_T,_y,R.Dlw(_T,_y)+.0002)
def umr(ph,s,teile,vv):
    E=np.concatenate([px(ph,pos(T.ravel(),D.ravel(),Y.ravel(),s)) for T,Y,D in teile]); o=[]
    for v in vv: w=1-np.abs(E[:,1]-v)/1.2; g=w>0; o.append((E[g,0]-3*(1-w[g])**2).max() if g.any() else 1500.)
    return np.array(o)
def res(x,teil=False):
    m=M(x); du2,du12,dv12=m.o; T=netz(m); r={}
    r['p02 Umriss']=(umr('p02',1,[T,STR],U02[:,1])+du2-U02[:,0])/W02
    r['p12 Umriss rechts']=(umr('p12',-1,[T,STR],U12[:,1])-.1-U12[:,0])/.7
    o=np.array([du12,dv12]); q=lambda z: px('p12',pos(z[0],m.D(*z),z[1]))+o
    r['p12 Unterkante']=ab(q(m.b)[1:-1],UK12)/1.5; r['p12 Radlauf']=ab(q(m.a),RA12)/.5; r['p12 Sicke']=ab(q(m.cr)[2:-1],SI12)/2; r['p12 Diffusor']=ab(q(m.d)[1:-1],DI12)/2
    r['p02 Radlauf']=ab(px('p02',pos(m.a[0],m.D(*m.a),m.a[1]))[2:]+[du2,0],RA2)/2
    if teil: return r,m
    G=m.G; g2=np.diff(np.diff(G,axis=1)/np.diff(QK),axis=1); Tn=(TK[1:]-TK[:-1]); h=np.diff(np.diff(G,axis=0)/Tn[:,None],axis=0)
    return np.r_[np.concatenate(list(r.values())),g2.ravel()/.30,h.ravel()/.12,np.diff(h,axis=1).ravel()/.06,np.diff(m.k)/.15,m.k[0]/.05,(m.k-.25)/.4,(m.o-[-2.2,1.3,-1.])/[.5,.2,.4],((m.D(SLT,SLY+.008)-m.D(SLT,SLY-.008))/.016-SLV).ravel()/.07]
def _sp(a): x,i,h=a; y=x+0; y[i]+=h; return res(y)
def jac(x):
    hs=np.where(np.arange(len(x))<len(TK)*(len(QK)-1),2e-4,np.where(np.arange(len(x))<len(x)-3,.01,.1)); r0=res(x); return np.array([(r-r0)/h for r,h in zip(POOL.map(_sp,[(x,i,h) for i,h in enumerate(hs)],chunksize=6),hs)]).T
if __name__=='__main__':
    import multiprocessing as mp; POOL=mp.get_context('fork').Pool(4)
    x0=np.r_[np.broadcast_to(-.36*QK[1:],(len(TK),len(QK)-1)).ravel(),np.array([0,.05,.2,.3,.3,.3]),-2.2,1.3,-1.]
    s=least_squares(res,x0,x_scale=np.r_[np.full(len(TK)*(len(QK)-1),.01),np.full(len(KT),.1),1,1,1],jac=jac,max_nfev=16,loss='soft_l1'); x=s.x; np.save('heckfit.npy',x); r,m=res(x,True); print('Kosten',s.cost.round(2),'Versatz p02 %.1f p12 %.1f %.1f'%tuple(m.o),'Knick',m.k.round(2))
    w={'p02 Umriss':W02,'p12 Umriss rechts':.7,'p12 Unterkante':1.5,'p12 Radlauf':.5,'p12 Sicke':2,'p12 Diffusor':2,'p02 Radlauf':2}
    import json; json.dump({'t':TK.tolist(),'q':QK.tolist(),'G':m.G.round(6).tolist(),'kt':KT.tolist(),'k':m.k.round(4).tolist(),'sicke':m.c.round(5).tolist(),**{n:np.c_[z].round(5).tolist() if 0 else np.array(z).T.round(5).tolist() for n,z in (('radlauf',m.a),('unten',m.b),('diffusor',m.d))}},open('gen/schuerze.json','w'))
    for k,v in r.items(): print('%-18s'%k,' '.join('%+.1f'%a for a in v*w[k]),'px')
    for n,z in (('Radlauf',m.a),('Unterkante',m.b),('Sicke',m.cr),('Diffusor',m.d)): print(n,' '.join('(%.3f,%.4f,%.1f)'%(a,b,c*1e3) for a,b,c in zip(*z,m.D(*z))))
    for t0 in (4.68,4.8,4.9,5.0,5.06,5.12,5.18): y=np.linspace(R.ST2(t0),.265,8); print('t %.2f'%t0,' '.join('%.3f:%.1f(%.1f)'%(a,b*1e3,c*1e3) for a,b,c in zip(y,m.D(np.full(8,t0),y),R.Dlap(np.full(8,t0),y))))
