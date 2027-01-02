# Radlaufkante vorn im vorderen Viertel: dort sieht sie nur p02; das Herausstehen folgt aus dem Umriss in p23 (beide Seiten)
from lampspitze2 import *
from scipy.optimize import least_squares
UN={'l':[(39.8,941),(37.8,974.5),(35.5,1000),(33.5,1024),(32.2,1064),(32.4,1100)],'r':[(1892.6,942.3),(1894.9,957.4),(1897.3,976.4),(1898.7,995.3),(1899.7,1010.5),(1901.1,1029.4),(1902.5,1057.8)]}
U={k:fang(v,2.5) for k,v in UN.items()}; S={k:np.r_[z['s'+k],U[k]] for k in 'lr'}
for k in S: q=S[k]; S[k]=q[np.argsort(q[:,1])]
np.savez('p23umriss.npz',l=S['l'],r=S['r'])
side.korr=lambda t,y: np.zeros(np.broadcast(t,y).shape)
rk=np.load('radkante.npz'); q=rk['vorn']; mit=np.array([1.4905,.325]); g=(q[:,1]>.3)&(np.degrees(q[:,0])>=14)&(np.degrees(q[:,0])<=176); q=q[g]; th=q[:,0]; t0,y0=mit[0]+q[:,1]*np.cos(th),mit[1]+q[:,1]*np.sin(th); D0_=side.Dfen(t0,y0); P0=PATH.pos(t0,D0_+q[:,2],y0)
ey,d=ray(C['p02'],project(C['p02'],P0)[0]); ey=np.atleast_2d(ey)[0]
# Verschiebung entlang des p02-Strahls je Meter
kn=np.radians([14,40,70,95,105,115,125,135,145,155,165,176]); fest=np.degrees(kn)<100
def kurve(a): u=np.interp(th,kn,a); return P0+d*(u/1e3)[:,None]
def res(a,voll=False):
    a=np.where(fest,0,a); W=kurve(a); r=[]
    for k,s in (('l',-1),('r',1)):
        uv=project(C['p23'],W*np.array([s,1,1]))[0]; m=(np.degrees(th)>112)&(np.degrees(th)<158); uv=uv[m]; xs=np.interp(uv[:,1],S[k][:,1],S[k][:,0]); r.append(((uv[:,0]-xs)*s)[::3])
    if voll: return W,r
    return np.r_[np.arctan(r[0]/4)*4,np.arctan(r[1]/4)*4,np.diff(a,2)*.15]
if __name__=='__main__':
    for nm,a in (('bisher',np.zeros(len(kn))),('neu',least_squares(res,np.zeros(len(kn))).x)):
        W,r=res(a,True); m=(np.degrees(th)>112)&(np.degrees(th)<158); print(nm,'Versatz mm',a.round(1).tolist()); print('  links px ',r[0].round(1).tolist()); print('  rechts px',r[1].round(1).tolist())
    a=np.where(fest,0,a); W=kurve(a); out=[]
    for w in W:
        s=least_squares(lambda v: (PATH.pos(v[0],v[1],w[1])-w)[[0,2]]*1e3,[2.872+w[2],0.]); out.append((s.x[0],w[1],s.x[1]-float(side.Dfen(np.array([s.x[0]]),np.array([w[1]]))[0])))
    R=np.array(out); print('θ | t y δ mm | |x|'); 
    for i in range(0,len(R),8): print('  %.0f°  %.3f %.3f  %+.1f (bisher %+.1f)   |x| %.0f'%(np.degrees(th[i]),*R[i,:2],R[i,2]*1e3,q[i,2]*1e3,-W[i,0]*1e3))
    np.savez('radkante_v.npz',RV=R,th=th)
