# Abstand der Haut vom Sehstrahl des Kotflügelumrisses (p23, beide Seiten) und räumliche Lage der oberen Leuchtenkante (p02 x p23)
from lampspitze import *
z=np.load('p23kanten.npz'); k0=side.korr
def haut(mit):
    side.korr=k0 if mit else (lambda t,y: np.zeros(np.broadcast(t,y).shape))
    t,y=np.meshgrid(np.arange(.86,2.0,.008),np.arange(.50,.98,.006),indexing='ij'); P=PATH.pos(t,side.Dfen(t,y),y); A=np.gradient(P,axis=0); B=np.gradient(P,axis=1); N=np.cross(A,B); N/=np.linalg.norm(N,axis=-1)[...,None]; N*=np.sign((N*side.onorm(t.ravel(),y.ravel()).reshape(N.shape)).sum(-1))[...,None]; side.korr=k0; return t,y,P,N
def abstand(Q,s,H):
    t,y,P,N=H; m=np.array([s,1,1]); ey,d=ray(C['p23'],Q); ey=np.atleast_2d(ey)[0]*m; d=d*m; out=[]
    for a in d:
        w=P-ey; r=ey+a*(w@a)[...,None]-P; g=(r*N).sum(-1); i=np.unravel_index(np.argmin(g),g.shape); out.append((g[i]*1e3,t[i],y[i]))
    return np.array(out)
if __name__=='__main__':
    Ha,Hn=haut(False),haut(True)
    for k,s in (('l',-1),('r',1)):
        Q=z['s'+k]; a,b=abstand(Q,s,Ha),abstand(Q,s,Hn); print(k,'Umriss: px y | Abstand alt | neu mm | t y')
        for i in range(0,len(Q),3): print('   %.0f,%.0f  alt %+.1f  neu %+.1f   t %.3f y %.3f'%(*Q[i],a[i,0],b[i,0],b[i,1],b[i,2]))
    # obere Leuchtenkante
    lam=sp(L.LAMP_O,.004); i=(lam[:,1]>.735)&(lam[:,0]>.66); E=lam[i]; E=E[(E[:,0]>.70)][::6]; P=PATH.pos(E[:,0],side.Dfen(E[:,0],E[:,1]),E[:,1]); ey,d=ray(C['p02'],project(C['p02'],P)[0]); ey=np.atleast_2d(ey)[0]
    from shapely.geometry import LineString, Point
    print('Leuchtenkante (t,y): Verschiebung entlang p02-Strahl, so dass p23 passt: rechts / links (mm), Ort neu')
    for p,a,(t,y) in zip(P,d,E):
        s0=(p-ey)@a; u=np.arange(-.06,.061,.001); W=ey+a*(s0+u)[:,None]; r=[]
        for k,m in (('or_',1),('ol',-1)):
            ln=LineString(z[k]); uv=project(C['p23'],W*np.array([m,1,1]))[0]; dd=np.array([ln.distance(Point(q)) for q in uv]); j=int(dd.argmin()); r.append((u[j]*1e3,dd[j],dd[np.abs(u).argmin()]))
        m=np.mean([q[0] for q in r])/1e3; w=p+a*m; n=side.onorm(np.array([t]),np.array([y]))[0]; print('   %.3f %.3f  %+.0f (%.1f, jetzt %.1f px)  %+.0f (%.1f, jetzt %.1f px)   d=%s  nach außen %+.1f  x %.3f → %.3f'%(t,y,*r[0],*r[1],((w-p)*1e3).round(1),(w-p)@n*1e3,p[0],w[0]))
